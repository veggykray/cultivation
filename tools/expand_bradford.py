"""Expand the playable map east to Bradford, the campaign boss town.

Reads OSM XML map tiles and the ONS Bradford district polygon, then writes
updated regions, settlements, waterways, roads and railways into data/geo.json.
Keeps existing Calderdale / Huddersfield geometry and appends the Bradford sheet.
"""
import json, math, os, sys, xml.etree.ElementTree as ET
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import unary_union, transform as shp_transform
from shapely.validation import make_valid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO_PATH = os.path.join(ROOT, 'data', 'geo.json')
LAD_PATH = sys.argv[2] if len(sys.argv) > 2 else '/tmp/osm-bradford/lad.json'
OSM_DIR = sys.argv[1] if len(sys.argv) > 1 else '/tmp/osm-bradford/tiles'
T = Transformer.from_crs(4326, 27700, always_xy=True)

# City of Bradford from the Calderdale edge through Saltaire and Undercliffe.
EXPAND = dict(minE=409200, maxE=420800, minN=427400, maxN=439400)


def bng(lat, lon):
    e, n = T.transform(lon, lat)
    return e, n


def rings_of(geom, tol):
    geom = make_valid(geom).simplify(tol, preserve_topology=True)
    polys = [geom] if geom.geom_type == 'Polygon' else [g for g in getattr(geom, 'geoms', []) if g.geom_type == 'Polygon']
    out = []
    for p in polys:
        if p.area < 8e4:
            continue
        out.append([[int(round(x)), int(round(y))] for x, y in p.exterior.coords])
    return out


def poly_from_rings(rings):
    geoms = []
    for ring in rings:
        if len(ring) >= 4:
            geoms.append(make_valid(Polygon(ring)))
    return unary_union(geoms) if geoms else Polygon()


def load_osm(osm_dir):
    nodes = {}
    ways = []
    places = []
    for fn in sorted(os.listdir(osm_dir)):
        if not fn.endswith('.osm'):
            continue
        path = os.path.join(osm_dir, fn)
        local_nodes = {}
        for _ev, el in ET.iterparse(path, events=('end',)):
            if el.tag == 'node':
                lat, lon = float(el.get('lat')), float(el.get('lon'))
                local_nodes[el.get('id')] = (lat, lon)
                tags = {t.get('k'): t.get('v') for t in el.findall('tag')}
                if tags.get('place') in ('city', 'town', 'village', 'suburb', 'hamlet') and tags.get('name'):
                    places.append((tags['name'], tags['place'], lat, lon))
                el.clear()
            elif el.tag == 'way':
                tags = {t.get('k'): t.get('v') for t in el.findall('tag')}
                nds = [n.get('ref') for n in el.findall('nd')]
                pts = []
                for ref in nds:
                    if ref in local_nodes:
                        lat, lon = local_nodes[ref]
                        pts.append(bng(lat, lon))
                    elif ref in nodes:
                        pts.append(nodes[ref])
                if len(pts) >= 2:
                    ways.append((tags, pts))
                el.clear()
            elif el.tag in ('relation',):
                el.clear()
        for nid, (lat, lon) in local_nodes.items():
            nodes[nid] = bng(lat, lon)
    return ways, places


def water_meta(tags):
    name = tags.get('name') or ''
    ww = tags.get('waterway')
    if ww == 'river' and any(k in name for k in ('Aire', 'Calder', 'Beck')):
        return {'id': name.lower().replace(' ', '-'), 'name': name, 'kind': 'river'}
    if ww == 'canal' and any(k in name for k in ('Leeds', 'Liverpool', 'Bradford')):
        kind_name = name.replace(' & ', ' and ')
        return {'id': kind_name.lower().replace(' ', '-'), 'name': name, 'kind': 'canal'}
    if ww in ('river', 'stream') and 'Bradford Beck' in name:
        return {'id': 'bradford-beck', 'name': 'Bradford Beck', 'kind': 'river'}
    return None


def road_meta(tags):
    hw = tags.get('highway')
    if hw in ('motorway', 'trunk', 'primary'):
        return {'class': 'main', 'name': tags.get('name') or tags.get('ref') or ''}
    if hw == 'secondary':
        return {'class': 'minor', 'name': tags.get('name') or tags.get('ref') or ''}
    return None


def rail_meta(tags):
    if tags.get('railway') != 'rail':
        return None
    if tags.get('service') in ('yard', 'siding', 'spur'):
        return None
    if tags.get('usage') == 'industrial':
        return None
    return {'name': tags.get('name') or '', 'kind': 'rail'}


def clip_lines(ways, classify, simplify_m, clip_box, keep_if):
    out = []
    seen = set()
    for tags, pts in ways:
        meta = classify(tags)
        if not meta:
            continue
        line = LineString(pts)
        clipped = line.intersection(clip_box)
        if clipped.is_empty:
            continue
        parts = [clipped] if clipped.geom_type == 'LineString' else list(getattr(clipped, 'geoms', []))
        for g in parts:
            if g.geom_type != 'LineString' or g.length < 40:
                continue
            coords = list(g.coords)
            if not keep_if(coords):
                continue
            simp = g.simplify(simplify_m, preserve_topology=True)
            rec = dict(meta)
            rec['pts'] = [[int(round(x)), int(round(y))] for x, y in simp.coords]
            if len(rec['pts']) < 2:
                continue
            key = (rec.get('name'), rec.get('class'), rec.get('kind'), tuple(map(tuple, rec['pts'][:2])), tuple(rec['pts'][-1]))
            if key in seen:
                continue
            seen.add(key)
            out.append(rec)
    return out


def bradford_district():
    data = json.load(open(LAD_PATH))
    feat = next(f for f in data['features'] if (f.get('properties') or {}).get('LAD13NM') == 'Bradford')
    geom = shape(feat['geometry'])
    return shp_transform(lambda x, y, z=None: T.transform(x, y), geom)


def settlement_id(name):
    return name.lower().replace('&', 'and').replace("'", '').replace(',', '').replace('  ', ' ').strip().replace(' ', '-') + '-bradford'


def main():
    geo = json.load(open(GEO_PATH))
    ways, places = load_osm(OSM_DIR)
    print('osm ways', len(ways), 'places', len(places))

    play = poly_from_rings(geo['regions']['calderdale'] + geo['regions']['hudFootprint'])
    district = bradford_district()
    expand_box = box(EXPAND['minE'], EXPAND['minN'], EXPAND['maxE'], EXPAND['maxN'])
    bradford = make_valid(district.intersection(expand_box).difference(play.buffer(8)))
    # Keep a short neck toward Calderdale so the parchment does not leave Bradford as an island.
    neck = play.buffer(900).intersection(expand_box).intersection(district.buffer(200))
    bradford = make_valid(unary_union([bradford, neck]).difference(play.buffer(4)))
    geo['regions']['bradford'] = rings_of(bradford, 28)
    print('bradford rings', len(geo['regions']['bradford']),
          'pts', sum(len(r) for r in geo['regions']['bradford']))

    old = play.buffer(40)
    clip_box = expand_box.buffer(400)

    def outside_old(coords):
        return any(not old.contains(Point(x, y)) for x, y in coords)

    new_water = clip_lines(ways, water_meta, 18, clip_box, outside_old)
    new_roads = clip_lines(ways, road_meta, 42, clip_box, outside_old)
    new_rails = clip_lines(ways, rail_meta, 28, clip_box, outside_old)
    geo['waterways'] = (geo.get('waterways') or []) + new_water
    geo['roads'] = (geo.get('roads') or []) + new_roads
    geo['railways'] = (geo.get('railways') or []) + new_rails
    print('added water', len(new_water), 'roads', len(new_roads), 'rails', len(new_rails))

    have = {(s['name'].lower(), s['district']) for s in geo['settlements']}
    have_names = {s['name'].lower() for s in geo['settlements']}
    playable = poly_from_rings(geo['regions']['calderdale'] + geo['regions']['hudFootprint'] + geo['regions']['bradford'])
    road_pts = [p for r in geo['roads'] for p in r['pts']]
    added = 0
    seen_place = set()
    rank = {'city': 0, 'town': 1, 'village': 2, 'suburb': 3, 'hamlet': 4}
    places_sorted = sorted(places, key=lambda p: rank.get(p[1], 9))
    for name, kind, lat, lon in places_sorted:
        key = name.lower()
        if key in seen_place:
            continue
        e, n = bng(lat, lon)
        if not playable.buffer(80).contains(Point(e, n)):
            continue
        if not district.buffer(40).contains(Point(e, n)):
            continue
        if key in have_names:
            seen_place.add(key)
            continue
        if kind not in ('city', 'town', 'village', 'suburb'):
            continue
        streets = sum(1 for x, y in road_pts if math.hypot(x - e, y - n) < 900)
        if kind == 'city':
            streets = max(streets, 400)
        elif kind == 'town':
            streets = max(streets, 80)
        elif kind == 'village':
            streets = max(streets, 8)
        elif kind == 'suburb':
            streets = max(streets, 12)
        geo['settlements'].append({
            'id': settlement_id(name),
            'name': name,
            'district': 'Bradford',
            'E': int(round(e)),
            'N': int(round(n)),
            'streets': int(streets),
            'source': 'OpenStreetMap populated place',
            'confidence': 'high' if kind in ('city', 'town', 'village') else 'medium',
        })
        have.add((key, 'Bradford'))
        have_names.add(key)
        seen_place.add(key)
        added += 1
    geo['settlements'].sort(key=lambda s: -s['streets'])
    print('added settlements', added, 'total', len(geo['settlements']))
    print('bradford settlement', [s for s in geo['settlements'] if s['name'] == 'Bradford'])

    counts = geo['meta'].setdefault('counts', {})
    counts['settlements'] = len(geo['settlements'])
    counts['waterways'] = len(geo['waterways'])
    counts['roads'] = len(geo['roads'])
    counts['railways'] = len(geo['railways'])
    geo['meta']['generated'] = '2026-12-27'
    geo['meta']['regionVersion'] = 'bradford-2026-12-27.1'
    sources = geo['meta'].setdefault('sources', [])
    extra = {
        'name': 'OpenStreetMap Bradford expansion extract',
        'via': 'OSM map API tiles and ONS LAD Bradford polygon for the city, Saltaire and the Calderdale corridor',
        'licence': 'Open Database Licence (ODbL); ONS boundaries OGL v3.0',
        'attribution': '© OpenStreetMap contributors; Contains National Statistics data © Crown copyright',
    }
    if extra['name'] not in {s.get('name') for s in sources}:
        sources.append(extra)

    json.dump(geo, open(GEO_PATH, 'w'), separators=(',', ':'))
    print('bytes', os.path.getsize(GEO_PATH))
    xs = [p[0] for r in geo['regions']['bradford'] for p in r]
    ys = [p[1] for r in geo['regions']['bradford'] for p in r]
    print('bradford E', min(xs), max(xs), 'N', min(ys), max(ys))


if __name__ == '__main__':
    main()
