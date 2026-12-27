"""Replace procedural road anchors with verified pre-1940 buildings and historic POIs.

Reads data/real-buildings.json and data/real-pois.json, converts WGS84 to EPSG:27700
with pyproj, and writes anchors, waterways and roads into data/geo.json.

Optional OSM extracts (Overpass JSON) may be passed as:
  python3 tools/place_real_buildings.py --water /tmp/osm/water.json --roads /tmp/osm/roads.json
If those files are omitted, existing geo.waterways / geo.roads are kept.
"""
import argparse, json, math, os
from pyproj import Transformer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEO_PATH = os.path.join(ROOT, 'data', 'geo.json')
BLD_PATH = os.path.join(ROOT, 'data', 'real-buildings.json')
POI_PATH = os.path.join(ROOT, 'data', 'real-pois.json')
T = Transformer.from_crs(4326, 27700, always_xy=True)

TYPE_NEAR = {
    'church': 'Church',
    'mill': 'Historic Mill',
    'town_hall': 'Town Hall',
    'graveyard': 'Victorian Graveyard',
    'masonic': 'Masonic Hall',
    'woods': 'Woods',
    'castle': 'Castle & Tower',
    'manor': 'Historic Manor',
}


def point_in_rings(E, N, rings):
    inside = False
    for ring in rings:
        for i in range(len(ring)):
            j = i - 1
            xi, yi = ring[i]
            xj, yj = ring[j]
            if ((yi > N) != (yj > N)) and (E < (xj - xi) * (N - yi) / ((yj - yi) or 1e-12) + xi):
                inside = not inside
    return inside


def playable_rings(geo):
    regions = geo['regions']
    return (regions.get('calderdale') or []) + (regions.get('hudFootprint') or []) + (regions.get('bradford') or [])


def district_of(E, N, geo):
    if point_in_rings(E, N, geo['regions']['calderdale']):
        return 'Calderdale'
    if point_in_rings(E, N, geo['regions']['hudFootprint']):
        return 'Kirklees'
    if point_in_rings(E, N, geo['regions'].get('bradford') or []):
        return 'Bradford'
    return None


def match_settlement(town, E, N, district, settlements):
    named = [s for s in settlements if s['name'].lower() == town.lower()]
    if named:
        same = [s for s in named if s['district'] == district] or named
        return min(same, key=lambda s: math.hypot(s['E'] - E, s['N'] - N))
    pool = [s for s in settlements if s['district'] == district] or settlements
    return min(pool, key=lambda s: math.hypot(s['E'] - E, s['N'] - N))


def build_anchors(geo, buildings, pois=None):
    region = playable_rings(geo)
    anchors = []
    rows = [(b, 'b-', 'Historic England / verified pre-1940 landmark') for b in buildings]
    for p in pois or []:
        rows.append((p, 'p-', 'Verified Calderdale and Huddersfield historic landmark'))
    for b, prefix, source in rows:
        e, n = T.transform(b['lng'], b['lat'])
        E, N = int(round(e)), int(round(n))
        if not point_in_rings(E, N, region):
            raise SystemExit(f"{b['id']} ({E},{N}) sits outside the playable polygons")
        district = district_of(E, N, geo)
        if district not in ('Calderdale', 'Kirklees', 'Bradford'):
            raise SystemExit(f"{b['id']} has no district")
        sett = match_settlement(b['town'], E, N, district, geo['settlements'])
        kind = b['category']
        label = TYPE_NEAR[kind]
        anchors.append({
            'id': prefix + b['id'],
            'name': b['name'],
            'category': kind,
            'kind': kind,
            'town': b['town'],
            'built': b['built'],
            'note': b['note'],
            'E': E,
            'N': N,
            'radius': 100,
            'settlement': sett['id'],
            'district': district,
            'near': f"{b['town']} · {label} · {b['built']}",
            'status': 'verified',
            'source': source,
        })
    ids = [a['id'] for a in anchors]
    if len(ids) != len(set(ids)):
        raise SystemExit('duplicate building ids')
    return anchors


def load_osm_lines(path, classify, simplify_m, min_len=40):
    from shapely.geometry import LineString, box
    geo = json.load(open(GEO_PATH))
    pts = [p for ring in playable_rings(geo) for p in ring]
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    bb = box(min(xs) - 400, min(ys) - 400, max(xs) + 400, max(ys) + 400)
    data = json.load(open(path))
    out = []
    for el in data.get('elements', []):
        tags = el.get('tags') or {}
        meta = classify(tags)
        if not meta:
            continue
        geom = el.get('geometry') or []
        if len(geom) < 2:
            continue
        coords = [T.transform(p['lon'], p['lat']) for p in geom]
        line = LineString(coords)
        clipped = line.intersection(bb)
        if clipped.is_empty:
            continue
        parts = [clipped] if clipped.geom_type == 'LineString' else list(getattr(clipped, 'geoms', []))
        for g in parts:
            if g.geom_type != 'LineString' or g.length < min_len:
                continue
            simp = g.simplify(simplify_m, preserve_topology=True)
            pts = [[int(round(x)), int(round(y))] for x, y in simp.coords]
            if len(pts) < 2:
                continue
            rec = dict(meta)
            rec['pts'] = pts
            out.append(rec)
    return out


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
    if hw in ('trunk', 'primary'):
        return {'class': 'main', 'name': tags.get('name') or tags.get('ref') or ''}
    if hw == 'secondary':
        return {'class': 'minor', 'name': tags.get('name') or tags.get('ref') or ''}
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--water')
    ap.add_argument('--roads')
    args = ap.parse_args()
    geo = json.load(open(GEO_PATH))
    src = json.load(open(BLD_PATH))
    pois = json.load(open(POI_PATH)).get('pois', []) if os.path.exists(POI_PATH) else []
    anchors = build_anchors(geo, src['buildings'], pois)
    geo['anchors'] = anchors
    if args.water:
        geo['waterways'] = load_osm_lines(args.water, water_meta, 18)
    if args.roads:
        geo['roads'] = load_osm_lines(args.roads, road_meta, 42)
    geo['meta']['counts']['anchors'] = len(anchors)
    geo['meta']['counts']['buildings'] = sum(1 for a in anchors if a['id'].startswith('b-'))
    geo['meta']['counts']['pois'] = sum(1 for a in anchors if a['id'].startswith('p-'))
    if geo.get('waterways'):
        geo['meta']['counts']['waterways'] = len(geo['waterways'])
    if geo.get('roads'):
        geo['meta']['counts']['roads'] = len(geo['roads'])
    sources = geo['meta'].setdefault('sources', [])
    names = {s.get('name') for s in sources}
    extra = [
        {
            'name': 'Verified pre-1940 Calderdale and Huddersfield landmarks',
            'via': 'data/real-buildings.json (Historic England listings and local landmark checks)',
            'licence': 'Open Government Licence v3.0 where Historic England listing data is used',
            'attribution': 'Building names, dates and notes compiled from Historic England / verified pre-1940 landmarks',
        },
        {
            'name': 'Verified Calderdale and Huddersfield historic woods, castles and manors',
            'via': 'data/real-pois.json (Historic England listings and local landmark checks)',
            'licence': 'Open Government Licence v3.0 where Historic England listing data is used',
            'attribution': 'Place names, dates and notes compiled from Historic England / verified historic landmarks',
        },
        {
            'name': 'OpenStreetMap waterways and roads',
            'via': 'Overpass API extract, simplified to British National Grid',
            'licence': 'Open Database Licence (ODbL)',
            'attribution': '© OpenStreetMap contributors',
        },
    ]
    for s in extra:
        if s['name'] not in names:
            sources.append(s)
    json.dump(geo, open(GEO_PATH, 'w'), separators=(',', ':'))
    print('anchors', len(anchors), 'bytes', os.path.getsize(GEO_PATH))
    cats = {}
    for a in anchors:
        cats[a['category']] = cats.get(a['category'], 0) + 1
    print('categories', cats)
    if geo.get('waterways'):
        print('waterways', len(geo['waterways']))
    if geo.get('roads'):
        print('roads', len(geo['roads']))


if __name__ == '__main__':
    main()
