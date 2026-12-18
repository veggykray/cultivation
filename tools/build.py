"""Cultivation geodata build. Reproducible: python3 build.py
Sources (all Open Government Licence v3.0):
 - ONS Local Authority Districts (Dec 2013, generalised) via github.com/martinjc/UK-GeoJSON (lad.json)
 - OS Open Names (Apr 2026) road features + ONSPD, as bundled in npm uk-address-lookup@0.1.0
 - Historic England NHLE list entries 1273056,1133928,1277385,1420396 (NGR read from list entry pages, 2026-12-18)
"""
import json,gzip,collections,hashlib,statistics,re,math,datetime
import shapely
from shapely.geometry import shape,Point,LineString,mapping
from shapely.prepared import prep
from shapely.ops import unary_union
import pyproj
T=pyproj.Transformer.from_crs(4326,27700,always_xy=True).transform
CFG=json.load(open('region_config.json'))
lad=json.load(open('/home/claude/raw/lad.json'))
lads={f['properties']['LAD13NM']:shapely.transform(shape(f['geometry']),lambda a:__import__('numpy').array([T(x,y) for x,y in a])) for f in lad['features'] if f['properties']['LAD13NM'] in('Calderdale','Kirklees','Bradford','Leeds','Wakefield')}
cal,kir=lads['Calderdale'],lads['Kirklees']
d=json.load(gzip.open('/home/claude/npmdata/package/data/uk-address.json.gz'))
towns=d['towns']
bbox=(385000,400000,432000,440000)
S=[]
for s in d['streets']:
  e,n=s[5],s[6]
  if bbox[0]<e<bbox[2] and bbox[1]<n<bbox[3]: S.append((s[0],towns[s[1]],e,n))
pc,pk=prep(cal),prep(kir)
def dist_of(e,n):
  p=Point(e,n)
  return 'Calderdale' if pc.contains(p) else 'Kirklees' if pk.contains(p) else None
S=[(nm,tw,e,n,dist_of(e,n)) for nm,tw,e,n in S]
def med(pts): return (statistics.median(p[0] for p in pts),statistics.median(p[1] for p in pts))
hud=med([(e,n) for nm,tw,e,n,ds in S if tw=='Huddersfield' and ds=='Kirklees'])
ell=med([(e,n) for nm,tw,e,n,ds in S if tw=='Elland' and ds=='Calderdale'])
fp=CFG['huddersfield_footprint']
foot=Point(*hud).buffer(fp['radius_m'],64).union(LineString([hud,ell]).buffer(fp['corridor_half_width_m'])).intersection(kir)
region=unary_union([cal,foot])
pr=prep(region)
inS=[s for s in S if pr.contains(Point(s[2],s[3]))]
print('streets in region',len(inS),'hud centroid',hud,'elland',ell)
# settlements: OS Open Names populated-place attribution
grp=collections.defaultdict(list)
for nm,tw,e,n,ds in inS:
  if tw in('Calderdale','Kirklees','Bradford'): continue
  grp[(tw,ds)].append((e,n))
sett={}
def sid(name,ds): return re.sub(r'[^a-z0-9]+','-',(name+'-'+ds).lower()).strip('-')
for (tw,ds),pts in grp.items():
  e,n=med(pts)
  sett[sid(tw,ds)]=dict(id=sid(tw,ds),name=tw,district=ds,E=round(e),N=round(n),streets=len(pts),source='OS Open Names populated place (street attribution)',confidence='high' if len(pts)>=5 else 'medium')
# audit list from creator brief + street-name derivation for names absent as populated places
audit=CFG['audit_names']
gaps=[]
for name in audit:
  ds_guess=None
  nk=name.lower().replace(' ','')
  have=[v for v in sett.values() if v['name'].lower().replace(' ','')==nk or v['name'].lower().replace(' ','').startswith(nk)]
  if have:
    for v in have: v.setdefault('aliases',[]).append(name) if v['name'].lower()!=name.lower() else None
    continue
  key=name.lower().replace(' ','')
  pts=[(e,n,ds) for nm,tw,e,n,ds in inS if key in nm.lower().replace(' ','')]
  if len(pts)>=2:
    e,n=med([(p[0],p[1]) for p in pts])
    ds=collections.Counter(p[2] for p in pts).most_common(1)[0][0]
    # keep only if cluster is tight-ish (median distance < 1.5km)
    spread=statistics.median(math.hypot(p[0]-e,p[1]-n) for p in pts)
    if spread<1500:
      sett[sid(name,ds)]=dict(id=sid(name,ds),name=name,district=ds,E=round(e),N=round(n),streets=len(pts),source='Approximate: median of OS Open Names roads named after the place',confidence='low',needsReview=True)
      continue
  gaps.append(name)
print('settlements',len(sett),'gaps',gaps)
# anchors from road points
def bad_road(nm): return bool(re.match(r'^(M\d|A\d+$|B\d+$)',nm)) or 'Motorway' in nm or 'Slip' in nm
words1=["Weeping","Lantern","Hollow","Ashen","Drowned","Whispering","Crooked","Ember","Iron","Gallows-free","Moth","Pale","Sunken","Lost","Rook","Thorn","Cinder","Hidden","Mossed","Bell"]
words2=["Stile","Gate","Cairn","Hearth","Mark","Threshold","Lamp","Seam","Wellspring","Archway","Waymark","Ledger","Ring","Fold","Lintel","Spindle","Loom","Shuttle","Bobbin","Veil"]
def hname(s,i):
  h=int(hashlib.sha1(s.encode()).hexdigest(),16)
  return 'The '+words1[h%len(words1)]+' '+words2[(h//97)%len(words2)]
cell=CFG['anchor_grid_m']
cells={}
for nm,tw,e,n,ds in inS:
  if bad_road(nm): continue
  k=(int(e//cell),int(n//cell))
  # prefer point nearest cell centre
  cx,cy=(k[0]+.5)*cell,(k[1]+.5)*cell
  dd=math.hypot(e-cx,n-cy)
  if k not in cells or dd<cells[k][0]: cells[k]=(dd,nm,tw,e,n,ds)
setts=list(sett.values())
def nearest_sett(e,n):
  return min(setts,key=lambda s:math.hypot(s['E']-e,s['N']-n))
anchors=[]
for k,(dd,nm,tw,e,n,ds) in sorted(cells.items()):
  st=nearest_sett(e,n)
  aid='a-%d-%d'%(e,n)
  anchors.append(dict(id=aid,name=hname(aid,0),near=nm,settlement=st['id'],district=ds,E=e,N=n,radius=CFG['default_radius_m'],kind='road',status='candidate',source='OS Open Names road feature point'))
# ensure every settlement has at least one anchor: nearest road point to settlement centroid
have=collections.Counter(a['settlement'] for a in anchors)
for s in setts:
  if have[s['id']]: continue
  cand=min((x for x in inS if not bad_road(x[0])),key=lambda x:math.hypot(x[2]-s['E'],x[3]-s['N']))
  nm,tw,e,n,ds=cand
  if math.hypot(e-s['E'],n-s['N'])>1500: continue
  aid='a-%d-%d'%(e,n)
  if any(a['id']==aid for a in anchors): continue
  anchors.append(dict(id=aid,name=hname(aid,0),near=nm,settlement=s['id'],district=ds,E=e,N=n,radius=CFG['default_radius_m'],kind='road',status='candidate',source='OS Open Names road feature point'))
bnd=region.boundary
anchors=[a for a in anchors if bnd.distance(Point(a['E'],a['N']))>60]
print('anchors',len(anchors))
# heritage smoke records
her=[]
for h in CFG['nhle_smoke']:
  e,n=h['E'],h['N']; ds=dist_of(e,n); inr=pr.contains(Point(e,n))
  cand=min((x for x in inS if not bad_road(x[0])),key=lambda x:math.hypot(x[2]-e,x[3]-n))
  her.append(dict(h,district=ds,inRegion=inr,publicAccess='unreviewed',nearestRoad=cand[0],nearestRoadE=cand[2],nearestRoadN=cand[3],nearestRoadDist=round(math.hypot(cand[2]-e,cand[3]-n))))
def rings(g,tol):
  g=g.simplify(tol)
  polys=[g] if g.geom_type=='Polygon' else list(g.geoms)
  return [[[round(x),round(y)] for x,y in p.exterior.coords] for p in polys if p.area>1e5]
draw=[(round(e/10)*10,round(n/10)*10) for nm,tw,e,n,ds in S if ds in('Calderdale','Kirklees')]
out=dict(meta=dict(generated=datetime.date.today().isoformat(),crs='EPSG:27700 (British National Grid, metres)',regionVersion=CFG['version'],
 sources=[dict(name='ONS Local Authority Districts (December 2013) generalised boundaries',via='github.com/martinjc/UK-GeoJSON lad.json',licence='Open Government Licence v3.0',attribution='Contains National Statistics data © Crown copyright and database right 2013'),
  dict(name='OS Open Names (April 2026) road features',via='npm uk-address-lookup@0.1.0',licence='Open Government Licence v3.0',attribution='Contains OS data © Crown copyright and database right 2026'),
  dict(name='Historic England National Heritage List for England',via='list entry pages, read 2026-12-18',licence='Open Government Licence v3.0 (check NHLE terms)',attribution='© Historic England 2026')],
 counts=dict(streetsInRegion=len(inS),settlements=len(sett),anchors=len(anchors),heritage=len(her),auditGaps=len(gaps)),
 hudCentroid=[round(hud[0]),round(hud[1])],ellandCentroid=[round(ell[0]),round(ell[1])]),
 regions=dict(calderdale=rings(cal,25),hudFootprint=rings(foot,25),kirklees=rings(kir,40)),
 config=CFG,
 streets=[c for p in draw for c in p],
 settlements=sorted(sett.values(),key=lambda s:-s['streets']),
 auditGaps=gaps,anchors=anchors,heritage=her,
 futureTests=CFG['future_tests'])
import os;os.makedirs('/home/claude/app/data',exist_ok=True)
json.dump(out,open('/home/claude/app/data/geo.json','w'),separators=(',',':'))
print('bytes',os.path.getsize('/home/claude/app/data/geo.json'),out['meta']['counts'])
