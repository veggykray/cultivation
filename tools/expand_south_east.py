"""Expand the playable map south and east of Huddersfield.

Reads OSM XML tiles (Overpass/OSM map API extracts) and writes updated
regions, settlements, waterways, roads and railways into data/geo.json.
Keeps existing Calderdale / Huddersfield geometry and appends the new area.
"""
import json, math, os, sys, xml.etree.ElementTree as ET
from collections import defaultdict
from pyproj import Transformer
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from shapely.validation import make_valid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO_PATH = os.path.join(ROOT, 'data', 'geo.json')
OSM_DIR = sys.argv[1] if len(sys.argv) > 1 else '/tmp/osm-expand'
T = Transformer.from_crs(4326, 27700, always_xy=True)

# South and east of the old Huddersfield footprint.
EXPAND = dict(minE=408000, maxE=428200, minN=404400, maxN=427800)
OLD = dict(minE=388263, maxE=419640, minN=410857, maxN=436997)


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
    return unary_union(geoms)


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
    if ww == 'river' and any(k in name for k in ('Calder', 'Colne', 'Holme', 'Dearne', 'Spen')):
        return {'id': name.lower().replace(' ', '-'), 'name': name, 'kind': 'river'}
    if ww == 'canal' and any(k in name for k in ('Rochdale', 'Hebble', 'Huddersfield', 'Calder')):
        kind_name = name.replace(' & ', ' and ')
        return {'id': kind_name.lower().replace(' ', '-'), 'name': name, 'kind': 'canal'}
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
            if len(rec['pts']) >= 2:
                out.append(rec)
    return out


def outside_old(coords):
    return any(not (OLD['minE'] <= x <= OLD['maxE'] and OLD['minN'] <= y <= OLD['maxN']) for x, y in coords)


def settlement_id(name):
    return name.lower().replace('&', 'and').replace("'", '').replace(',', '').replace('  ', ' ').strip().replace(' ', '-') + '-kirklees'


def main():
    geo = json.load(open(GEO_PATH))
    ways, places = load_osm(OSM_DIR)
    print('osm ways', len(ways), 'places', len(places))

    kir = poly_from_rings(geo['regions']['kirklees'])
    foot = poly_from_rings(geo['regions']['hudFootprint'])
    expand_box = box(EXPAND['minE'], EXPAND['minN'], EXPAND['maxE'], EXPAND['maxN'])
    south_east = make_valid(kir.intersection(expand_box))
    new_foot = make_valid(unary_union([foot, south_east]))
    geo['regions']['hudFootprint'] = rings_of(new_foot, 28)
    geo['regions']['southEast'] = rings_of(south_east, 28)
    print('hudFootprint rings', len(geo['regions']['hudFootprint']),
          'pts', sum(len(r) for r in geo['regions']['hudFootprint']))

    clip_box = expand_box.buffer(400)
    new_water = clip_lines(ways, water_meta, 18, clip_box, outside_old)
    new_roads = clip_lines(ways, road_meta, 42, clip_box, outside_old)
    new_rails = clip_lines(ways, rail_meta, 28, clip_box, lambda coords: True)
    # Keep existing lines and append the new south/east stretches.
    geo['waterways'] = (geo.get('waterways') or []) + new_water
    geo['roads'] = (geo.get('roads') or []) + new_roads
    geo['railways'] = new_rails
    print('added water', len(new_water), 'roads', len(new_roads), 'rails', len(new_rails))

    have = {(s['name'].lower(), s['district']) for s in geo['settlements']}
    playable = poly_from_rings(geo['regions']['calderdale'] + geo['regions']['hudFootprint'])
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
        if (key, 'Kirklees') in have or (key, 'Calderdale') in have:
            seen_place.add(key)
            continue
        if kind not in ('city', 'town', 'village'):
            continue
        # already filtered to towns and villages for label density
        streets = sum(1 for x, y in road_pts if math.hypot(x - e, y - n) < 900)
        if kind == 'town':
            streets = max(streets, 80)
        elif kind == 'village':
            streets = max(streets, 8)
        geo['settlements'].append({
            'id': settlement_id(name),
            'name': name,
            'district': 'Kirklees',
            'E': int(round(e)),
            'N': int(round(n)),
            'streets': int(streets),
            'source': 'OpenStreetMap populated place',
            'confidence': 'high' if kind in ('city', 'town', 'village') else 'medium',
        })
        have.add((key, 'Kirklees'))
        seen_place.add(key)
        added += 1
    geo['settlements'].sort(key=lambda s: -s['streets'])
    print('added settlements', added, 'total', len(geo['settlements']))

    counts = geo['meta'].setdefault('counts', {})
    counts['settlements'] = len(geo['settlements'])
    counts['waterways'] = len(geo['waterways'])
    counts['roads'] = len(geo['roads'])
    counts['railways'] = len(geo['railways'])
    geo['meta']['generated'] = '2026-12-21'
    geo['meta']['regionVersion'] = 'south-east-2026-12-21.1'
    sources = geo['meta'].setdefault('sources', [])
    extra = {
        'name': 'OpenStreetMap south and east expansion extract',
        'via': 'OSM map API tiles for Holme Valley, Denby Dale, Mirfield, Dewsbury and Batley',
        'licence': 'Open Database Licence (ODbL)',
        'attribution': '© OpenStreetMap contributors',
    }
    if extra['name'] not in {s.get('name') for s in sources}:
        sources.append(extra)

    json.dump(geo, open(GEO_PATH, 'w'), separators=(',', ':'))
    print('bytes', os.path.getsize(GEO_PATH))
    xs = [p[0] for r in geo['regions']['hudFootprint'] for p in r]
    ys = [p[1] for r in geo['regions']['hudFootprint'] for p in r]
    print('hudFootprint E', min(xs), max(xs), 'N', min(ys), max(ys))


if __name__ == '__main__':
    main()
