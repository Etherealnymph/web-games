"""Bake the playable streets surrounding the landmarks. No network is used at runtime.

The source layers and feature encoding match Mini World's tools/atlas.py.
Run with Python 3, mapbox-vector-tile, Shapely 2 and requests. Use a scratch
folder for the vector tiles, optionally outside the checkout.
"""
import argparse
import ast
from base64 import b64encode
from concurrent.futures import ThreadPoolExecutor
import json
import math
from pathlib import Path
import subprocess
import time
import threading
import zlib

import mapbox_vector_tile
import requests
import numpy as np
from PIL import Image
from shapely import clip_by_rect
from shapely.affinity import affine_transform
from shapely.geometry import box, shape, LineString
from shapely.ops import unary_union


game=Path(__file__).resolve().parents[1]
source=game.parent/'mini-world'/'tools'/'atlas.py'
# Reuse the selection and polygon simplifier. Importing the command-line
# script directly would run its unrelated terrain exporter.
functions={'xy','category','coords','add','pieces','grid'}
tree=ast.parse(source.read_text(encoding='utf8'))
tree.body=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in functions]
if len(tree.body)!=len(functions):
    raise RuntimeError('Check Mini World cartography interface')
exec(compile(tree,str(source),'exec'))

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('cache',type=Path)
parser.add_argument('--fetch',action='store_true',help='download missing tiles')
parser.add_argument('--only',default='',help='comma-separated site codes, for inspection only')
parser.add_argument('--output',type=Path)
parser.add_argument('--banks',action='store_true',help='bake riverside streets from quay locations and watercourses')
parser.add_argument('--terrain-only',action='store_true',help='refresh just the distant terrain in a previous full export')
args=parser.parse_args()
folder=args.cache
meta=folder/'planet.json'
headers={'User-Agent':'StarbloomEarth/1.0 (local offline game builder)'}


connections=threading.local()


def fetch(target,url):
    if target.is_file():
        return
    if not args.fetch:
        raise FileNotFoundError(target)
    for attempt in range(4):
        try:
            if not hasattr(connections,'session'):connections.session=requests.Session()
            res=connections.session.get(url,headers=headers,timeout=35)
            res.raise_for_status()
            if not res.content or res.content[:1]==b'<':
                raise ValueError('No map data')
            tmp=target.with_suffix(target.suffix+'.partial')
            tmp.write_bytes(res.content)
            tmp.replace(target)
            return
        except (requests.RequestException,ValueError):
            if attempt==3:
                raise
            time.sleep(2**attempt)


def manifest():
    js="""global.THREE=require('./vendor/three.min.js');
    global.SB={T:THREE,V:THREE.Vector3,R:()=>()=>.5,clamp:THREE.MathUtils.clamp};
    global.window=global;
    for(const f of ['earth-models','districts','mini-data','game-cores','globe-data',
      'campus-data','scroll-data','landmarks','waterfront','geography'])require('./'+f);
    console.log(JSON.stringify(SB.earthGeo.places.filter(p=>p.monument&&!p.span).map(
      p=>[p.monument.key,p.lon,p.lat,p.rx,p.north,p.south,
       p.spots.map(q=>[q.x-p.x,q.z-p.z])])));"""
    rows=json.loads(subprocess.check_output(['node','-e',js],cwd=game))
    return [p for p in rows if not args.only or p[0] in args.only.split(',')]


# Keep plate carrée coordinates identical to roads, boat routes and GPS.
degree=math.pi*6371008.8/180
def coverage(place):
    _,lon,lat,w,n,s,_=place
    a,b=xy(lon-w/degree,lat+n/degree,14)
    c,d=xy(lon+w/degree,lat-s/degree,14)
    for x in range(a,c+1):
        for y in range(b,d+1):
            yield x,y


def filename(x,y):
    return folder/f'14-{x}-{y}.pbf'


def tiles(places):
    folder.mkdir(parents=True,exist_ok=True)
    fetch(meta,'https://tiles.openfreemap.org/planet')
    url=json.loads(meta.read_bytes())['tiles'][0]
    if not url.startswith('https://tiles.openfreemap.org/planet/'):
        raise ValueError('Check tiles endpoint')
    jobs=sorted(set(tile for place in places for tile in coverage(place)))
    print(len(jobs),'tiles',url,flush=True)
    def obtain(tile):
        x,y=tile
        fetch(filename(x,y),url.format(z=14,x=x,y=y))
    with ThreadPoolExecutor(max_workers=4) as pool:
        for i,_ in enumerate(pool.map(obtain,jobs),1):
            if i%20==0:print('Cache',i,flush=True)
    return url

# Reuse Mini World's Terrarium loader and sample the same projection as the
# cities. A 129 x 129 delta grid covers eleven kilometres around a mountain.
mountains={'PARK','LAKE','HKG','POTALA','PEK','CPT','GIG','LAX','HNL','CAI'}
d=folder
RELIEF={}
def relief(places):
    from base64 import b64decode
    extent=5632/degree
    level=11
    jobs=set()
    for key,lon,lat,*_ in places:
        if key not in mountains:
            continue
        RELIEF[key]=(lon,lat,extent,extent,level)
        a,b=xy(lon-extent,lat+extent,level)
        c,e=xy(lon+extent,lat-extent,level)
        jobs.update((x,y) for x in range(a,c+1) for y in range(b,e+1))
    def obtain(tile):
        x,y=tile
        fetch(d/f'h{level}-{x}-{y}.png',
              f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{level}/{x}/{y}.png')
    d.mkdir(parents=True,exist_ok=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(obtain,sorted(jobs)))
    result={}
    for key in RELIEF:
        tile=grid(key)
        raw=np.frombuffer(b64decode(tile['levels']),dtype='<i2').reshape(tile['height'],tile['width'])
        heights=np.maximum(raw[::4,::4],0).reshape(-1)
        delta=np.diff(heights,prepend=np.int16(0)).astype('<i2')
        result[key]=b64encode(zlib.compress(delta.tobytes(),level=9,wbits=-15)).decode('ascii')
        print(key,'elevations',int(heights.min()),int(heights.max()),len(result[key]),flush=True)
    return result


def extract(place):
    name,lon,lat,w,n,s,spots=place
    # Reserve a curb at the seam with the main road, the camera lay-bys
    # and a narrow access lane for cars joining the real street grid.
    border=box(9-w,9-n,w-9,s-9)
    entry=spots[0]
    corridor=[LineString([entry,(entry[0],s)])]
    for x,z in spots[1:]:
        corridor.append(LineString([entry,(x,entry[1]),(x,z)]))
    lift={'CDG':(35,56),'KUL':(-20,14),'DXB':(0,93)}.get(name)
    if lift:
        corridor.append(LineString([(lift[0],entry[1]),lift]))
    if name=='LHR':
        corridor.append(LineString([(19,92),(19,60)]))
        corridor.append(LineString([(-468,267.71),(51,284.66)]))
    if name=='BELL':
        corridor.append(LineString([(72,-28.29),(72,23)]))
        corridor.append(LineString([(72,-28.29),(182,-24.71)]))
    open_road=unary_union(corridor).buffer(9.2,quad_segs=3)
    # Westminster has its own detailed surface and collision layer.
    if name=='LHR':
        open_road=open_road.union(box(-723,113,-357,479))
    rows=[]
    wet=[]
    # Clip in MVT units, then project to local metres. Adjacent tiles
    # share their exact geodetic boundaries.
    zoom=2**14
    for x,y in coverage(place):
        raw=filename(x,y).read_bytes()
        data=mapbox_vector_tile.decode(raw,default_options={'y_coord_down':True})
        left=(x*360/zoom-180-lon)*degree
        def north(k):
            return (lat-math.degrees(math.atan(math.sinh(math.pi*(1-2*k/zoom)))))*degree
        top=north(y)
        width=degree*360/zoom
        depth=north(y+1)-top
        for layer in ['landuse','landcover','water','waterway','transportation','building']:
            if layer not in data:continue
            dim=data[layer]['extent']
            dx,dz=width/dim,depth/dim
            clip=(max(0,(-w-left)/dx),max(0,(-n-top)/dz),
                  min(dim,(w-left)/dx),min(dim,(s-top)/dz))
            if clip[2]<=clip[0] or clip[3]<=clip[1]:continue
            for f in data[layer]['features']:
                props=f['properties']
                kind=category(layer,props,14)
                if not kind:continue
                polygon=layer not in ('transportation','waterway')
                if layer=='building' and kind==295:
                    kind=min(675,round(props.get('render_height') or 295))
                geom=shape(f['geometry'])
                if geom.is_empty:continue
                # Skip distant features before GEOS clipping.
                l,t,r,b=geom.bounds
                if l>clip[2] or t>clip[3] or r<clip[0] or b<clip[1]:continue
                for part in pieces(clip_by_rect(geom,*clip)):
                    if polygon!=(part.geom_type=='Polygon'):continue
                    q=affine_transform(part,[dx,0,0,dz,left,top])
                    if not q.is_valid:q=q.buffer(0)
                    if layer=='water':
                        wet.append(q)
                        continue
                    if layer=='building':
                        if q.area<38 or q.area>98000:continue
                        if not border.contains(q):q=q.intersection(border)
                        if open_road.intersects(q):q=q.difference(open_road)
                    for v in pieces(q):
                        if polygon==(v.geom_type=='Polygon'):
                            add(rows,kind,v,1.2 if layer!='building' else .75,28)
    if wet:
        sea=unary_union(wet).buffer(.12).buffer(-.12).simplify(.62,preserve_topology=True)
        for v in pieces(sea):
            if v.geom_type=='Polygon':add(rows,'water',v,1.05,14)
    return rows


def urban_water(windows,regions):
    """Preserve the surveyed banks without breaking playable channel links.

    A 16 m signed distance field aligns with landscape.js. The polygon
    edges feed the large and small maps, including islands and side basins.
    The same exclusions keep the original game districts intact.
    """
    from shapely import intersects_xy, prepare, make_valid
    from scipy.ndimage import distance_transform_edt
    from collections import defaultdict
    # Each OSM tile is decoded once, even at overlapping survey borders.
    index=defaultdict(list)
    for a in windows:
        for tile in coverage(a):index[tile].append(a[0])
    waters=defaultdict(list)
    for x,y in sorted(index):
        data=mapbox_vector_tile.decode(filename(x,y).read_bytes(),default_options={'y_coord_down':True})
        layer=data.get('water')
        if not layer:continue
        dim=layer['extent']
        left=(x*360/16384-180)*degree
        def north(k):
            return -math.degrees(math.atan(math.sinh(math.pi*(1-2*k/16384))))*degree
        top=north(y)
        xscale=degree*360/(16384*dim)
        zscale=(north(y+1)-top)/dim
        for f in layer['features']:
            if f['properties'].get('class') not in ('river','canal','lake','water'):continue
            a=shape(f['geometry'])
            if a.is_empty or a.area*xscale*zscale<2500:continue
            if not a.is_valid:a=make_valid(a)
            g=clip_by_rect(a,0,0,dim,dim)
            if g.is_empty:continue
            q=affine_transform(g,[xscale,0,0,zscale,left,top]).buffer(0)
            for name in index[x,y]:waters[name].append(q)
    patches=[]
    for name,x,z,w,arcs,links,open_areas in regions:
        if not waters[name]:continue
        # Taper the survey back into the navigation fairway before the
        # edge of each window. Avoid a hard cutoff across the river.
        limit=box(x-w,z-w,x+w,z+w)
        available=unary_union(waters[name]).buffer(4).buffer(-4)
        axes=unary_union([LineString(line) for r,line in arcs])
        water=available.intersection(limit)
        reserved=unary_union([box(*p) for p in open_areas])
        radius=min(1380,w*.51) if name in ('九江港','南京港','武汉港','宜宾港','重庆港') else 630
        core=axes.intersection(limit.buffer(-radius-90))
        if core.is_empty:continue
        boundary=core.buffer(radius)
        # Keep islands. Small ponds with no river connection do not have
        # a boat route and must not turn a pavement into a parking pond.
        for part in pieces(water.intersection(boundary)):
            if part.geom_type=='Polygon' and part.area>8300 and part.distance(axes)<12:
                patches.append(part.difference(reserved))
    water=unary_union(patches).buffer(-5).buffer(5).simplify(4)
    bins=defaultdict(list)
    for p in pieces(water):
        if p.geom_type!='Polygon' or p.is_empty:continue
        a,b,c,d=p.bounds
        for i in range(math.floor((a-98)/1024),math.floor((c+98)/1024)+1):
            for j in range(math.floor((b-98)/1024),math.floor((d+98)/1024)+1):
                bins[i,j].append(p)
    payload={}
    def packed(src):
        return b64encode(zlib.compress(src,9,wbits=-15)).decode('ascii')
    # Oversampling by four keeps the field continuous across tile seams.
    for (i,j),parts in sorted(bins.items()):
        local=unary_union(parts)
        prepare(local)
        axis=np.arange(-112,1024+113,4)
        field=intersects_xy(local,i*1024+axis[None,:],j*1024+axis[:,None])
        if not field.any():continue
        distance=distance_transform_edt(~field)-distance_transform_edt(field)
        depth=(4*distance-2*np.sign(distance))[28:-28:4,28:-28:4]
        assert depth.shape==(65,65)
        if depth.min()>=83:continue
        payload[i*32768+j]=packed(depth.clip(-83,83).astype('i1').tobytes())
    def ring(line):
        return [round(v) for xy in line.coords for v in xy]
    shapes=[[ring(poly.exterior),*(ring(r) for r in poly.interiors)]
            for poly in pieces(water) if poly.geom_type=='Polygon' and not poly.is_empty]
    chart=packed(json.dumps(shapes,separators=(',',':')).encode('ascii'))
    print('Shore survey',len(payload),'height pages,',len(shapes),'polygons',round(water.area/1e6,2),'km²',flush=True)
    return water,payload,chart


def riverbanks():
    """Narrow, paged surveys along the playable river approaches."""
    from collections import defaultdict, Counter
    from shapely.prepared import prep
    # Follow the actual channels and pier locations, including any local
    # diversion around the existing Mini World & Emberfall grounds.
    js="""global.THREE=require('./vendor/three.min.js');
    global.SB={T:THREE,V:THREE.Vector3,R:()=>()=>.5,clamp:THREE.MathUtils.clamp};
    global.window=global;
    for(const f of ['earth-models','districts','mini-data','game-cores','globe-data',
      'campus-data','scroll-data','landmarks','waterfront','geography'])require('./'+f);
    const G=SB.earthGeo;G.land=()=>true;
    SB.floods=JSON.parse(require('fs').readFileSync(0,'utf8'));
    for(const f of ['highways-data','roads','rivers-data','waterways','station-access','railways'])require('./'+f);
    const W=SB.waterways,quays=W.quays,roads=SB.earthRoads(),net=SB.railNetwork();
    const pages=quays.filter(q=>!['黄河口','长江口','壶口','三峡'].includes(q.name)).map(q=>{
      const {x,z,name}=q,w=['星落村渡口','成都码头'].includes(name)?4310:
        ['外滩','广州码头','九江港','重庆港','南京港','宜宾港','武汉港'].includes(name)?3260:2250;
      const arcs=W.arcs.filter(a=>a.west<=x+w+400&&a.east>=x-w-400&&a.south>=z-w-400&&a.north<=z+w+400&&a.rank<7);
      const links=roads.nearby(x,z,w*1.55).map(e=>[[e.a.x,e.a.z],[e.b.x,e.b.z]]);
      for(const {line} of net.near(x,z,w*1.55)){
        const pts=line.points.filter(p=>Math.max(Math.abs(x-p.x),Math.abs(z-p.z))<w+1600);
        for(let i=1;i<pts.length;i++)if(pts[i].s-pts[i-1].s<1000)links.push(
          [[pts[i-1].x,pts[i-1].z],[pts[i].x,pts[i].z]]);
      }
      const open=[...G.nearby(x,z,w+400)].map(p=>[p.x-p.rx-12,p.z-p.north-12,p.x+p.rx+12,p.z+p.south+12]);
      return [name,x,z,w,arcs.map(a=>[a.radius,a.points.map(p=>[p.x,p.z])]),links,open];
    });
    console.log(JSON.stringify(pages));"""
    def prepared(heights):
        return json.loads(subprocess.check_output(['node','-e',js],cwd=game,
                          input=json.dumps(heights).encode('ascii')))
    regions=prepared({})
    windows=[[name,x/degree,-z/degree,w,w,w,[]] for name,x,z,w,*rest in regions]
    url=tiles(windows)
    surveyed,heights,chart=urban_water(windows,regions)
    # Recompute road spurs with the actual bank, then keep their bridge
    # approaches clear when clipping the city footprints.
    locations={name:(links,areas) for name,x,z,w,arcs,links,areas in prepared(heights)}
    zones=defaultdict(list)
    for a,(name,x,z,w,arcs,_,_) in zip(windows,regions):
        links,open_areas=locations[name]
        limit=box(x-w,z-w,x+w,z+w)
        banks=[]
        for radius,line in arcs:
            curve=LineString(line)
            banks.append(curve.buffer(radius+525,quad_segs=3))
        reserve=[LineString(v).buffer(13,quad_segs=3) for v in links]
        reserve.extend(box(*r) for r in open_areas)
        reserve.extend(LineString(line).buffer(r+21,quad_segs=4) for r,line in arcs)
        shore=surveyed.intersection(limit)
        if not shore.is_empty:
            reserve.append(shore.buffer(18))
            banks.append(shore.buffer(635))
        water=unary_union(banks).intersection(limit)
        dry=water.difference(unary_union(reserve))
        for tile in coverage(a):zones[tile].append(dry)
    pages=defaultdict(list)
    total=Counter()
    # Store each polygon once in its centre page. A one-cell margin on
    # queries covers even a footprint straddling the 1,024 metre boundary.
    size=1024
    for i,((x,y),regions) in enumerate(sorted(zones.items())):
        domain=unary_union(regions)
        if domain.is_empty:continue
        area=prep(domain)
        raw=filename(x,y).read_bytes()
        data=mapbox_vector_tile.decode(raw,default_options={'y_coord_down':True})
        zoom=2**14
        left=(x*360/zoom-180)*degree
        def north(k):
            return -math.degrees(math.atan(math.sinh(math.pi*(1-2*k/zoom))))*degree
        top=north(y)
        width=degree*360/zoom
        depth=north(y+1)-top
        for layer in ['building','transportation','landuse']:
            if layer not in data:continue
            dim=data[layer]['extent']
            dx,dz=width/dim,depth/dim
            for f in data[layer]['features']:
                props=f['properties']
                k=category(layer,props,14)
                house=isinstance(k,int)
                if not house and k not in ('avenue','street','lane','path','park','quad','pitch'):continue
                geom=shape(f['geometry'])
                if geom.is_empty:continue
                a,b,c,d=geom.bounds
                if a>=dim or b>=dim or c<=0 or d<=0:continue
                if not area.intersects(box(a*dx+left,b*dz+top,c*dx+left,d*dz+top)):continue
                for v in pieces(clip_by_rect(geom,0,0,dim,dim)):
                    q=affine_transform(v,[dx,0,0,dz,left,top])
                    if house:
                        if q.geom_type!='Polygon' or q.area<74 or not area.contains(q):continue
                        a,b,c,d=q.bounds
                        if max(c-a,d-b)>175:continue
                        ix,iz=math.floor((a+c)/2/size),math.floor((b+d)/2/size)
                        z0=affine_transform(q,[1,0,0,1,-ix*size,-iz*size])
                        add(pages[ix,iz],k,z0,1.28,74)
                        total['houses']+=1
                    else:
                        if not q.is_valid:q=q.buffer(0)
                        for part in pieces(q.intersection(domain)):
                            a,b,c,d=part.bounds
                            if not math.isfinite(a):continue
                            for ix in range(math.floor(a/size),math.floor(c/size)+1):
                                for iz in range(math.floor(b/size),math.floor(d/size)+1):
                                    cell=clip_by_rect(part,ix*size,iz*size,(ix+1)*size,(iz+1)*size)
                                    for item in pieces(cell):
                                        if (k in ('park','quad','pitch'))!=(item.geom_type=='Polygon'):continue
                                        z0=affine_transform(item,[1,0,0,1,-ix*size,-iz*size])
                                        add(pages[ix,iz],k,z0,2,240)
                                        total[k]+=1
        if i%10==0:print('Waterfront vectors',i+1,dict(total),flush=True)
    payload={}
    for (i,j),rows in sorted(pages.items()):
        if not rows:continue
        src=json.dumps(rows,separators=(',',':')).encode('ascii')
        payload[str(i*32768+j)]=b64encode(zlib.compress(src,9,wbits=-15)).decode('ascii')
    out=args.output or game/'riverbanks-data.js'
    out.write_text('// Map data © OpenStreetMap contributors, ODbL 1.0. OpenMapTiles / OpenFreeMap.\n'
                    '// '+url+'\nSB.floods='+json.dumps(heights,indent=1)+';\n'
                   'SB.riverShapes='+json.dumps(chart)+';\nSB.banks='+json.dumps(payload,indent=1)+';\n',encoding='utf8')
    print(len(windows),'quays,',len(payload),'pages,',dict(total),out.stat().st_size,'bytes')


if __name__=='__main__':
    if args.banks:
        riverbanks()
        raise SystemExit(0)
    places=manifest()
    terrain=relief(places)
    suffix='// Mapzen Terrain Tiles, USGS 3DEP / SRTM / GMTED2010 and NOAA ETOPO1. See README_cn.md.\n'
    suffix+='SB.hills='+json.dumps(terrain,indent=1)+';\n'
    if args.terrain_only:
        if args.only:
            raise ValueError('A full manifest is required for --terrain-only')
        out=args.output or game/'surroundings-data.js'
        content=out.read_text(encoding='utf8').split('// Mapzen Terrain Tiles,')[0]
        if not content.endswith('};\n') or 'SB.surroundings=' not in content:
            raise ValueError('Not a Starbloom streets export')
        out.write_text(content+suffix,encoding='utf8')
        raise SystemExit(0)
    url=tiles(places)
    result={}
    count=lots=0
    for site in places:
        data=extract(site)
        buildings=sum(isinstance(a[0],int) for a in data)
        src=json.dumps(data,separators=(',',':')).encode('ascii')
        blob=b64encode(zlib.compress(src,level=9,wbits=-15)).decode('ascii')
        result[site[0]]=blob
        count+=len(data)
        lots+=buildings
        print(site[0],len(data),buildings,len(blob),flush=True)
    if not args.only or args.output:
        out=args.output or game/'surroundings-data.js'
        out.write_text('// Map data © OpenStreetMap contributors, ODbL 1.0. OpenMapTiles / OpenFreeMap.\n'
                       '// '+url+'\nSB.surroundings='+json.dumps(result,indent=1)+';\n'+suffix,
                       encoding='utf8')
    print('Sites',len(result),'Features',count,'Buildings',lots,flush=True)
