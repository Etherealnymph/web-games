"""Compile selected Natural Earth roads into the shared, offline Earth graph.

Python 3.11+, NumPy, SciPy, Shapely 2 and Node. Supply a local copy of
ne_10m_roads.geojson, or omit the filename to read the upstream release.
No browser or network service is needed to play the compiled game.
"""
import base64
from collections import defaultdict
import json
import math
from pathlib import Path
import struct
import subprocess
import sys
from urllib.request import urlopen
import zlib

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree, Delaunay
import shapely as sh

game=Path(__file__).resolve().parents[1]
url='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_roads.geojson'
# Load the real intersections and district windows. Exclude highways-data
# here so generation never depends on a previous build of this file.
scene="""
global.THREE=require('./vendor/three.min.js');
global.SB={T:THREE,V:THREE.Vector3,R:()=>()=>.5,clamp:THREE.MathUtils.clamp};
global.window=global;
for(const f of ['earth-models','districts','mini-data','game-cores','globe-data',
               'campus-data','scroll-data','landmarks','waterfront','geography','roads'])require('./'+f);
const ps=SB.earthGeo.places.map(p=>[p.id,p.name,p.x,p.z,p.rx,p.north,p.south]);
const roads=SB.earthRoads().edges.filter(e=>e.kind==='highway');
process.stdout.write(JSON.stringify([ps,roads.map(e=>[e.a.place.order,e.b.place.order,e.length])]));
"""
ps,base=json.loads(subprocess.check_output(['node','-e',scene],cwd=game))

def load_roads():
    data=json.loads(Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urlopen(url,timeout=120).read())
    for feature in data['features']:
        p,f=feature['properties'],feature['geometry']
        if p['featurecla']=='Ferry' or p['type'].startswith('Ferry'):continue
        lines=[f['coordinates']] if f['type']=='LineString' else f['coordinates']
        for line in lines:
            if len(line)>1:yield line

def road_net():
    lines=sh.simplify([sh.LineString(x) for x in load_roads()],.005)
    v,n=sh.get_coordinates(lines,return_index=True)
    xy,ids=np.unique(np.round(v,4),axis=0,return_inverse=True)
    ids=ids.ravel()
    edges=np.column_stack((ids[:-1],ids[1:]))[n[1:]==n[:-1]]
    return xy,edges

R=6371008.8*math.pi/180
xy,ids=road_net()
centers=np.array([[p[2]/R,-p[3]/R] for p in ps])
air=[i for i,p in enumerate(ps) if p[0].startswith('air-')]
byid={p[0]:i for i,p in enumerate(ps)}
pairs=set((min(a,b),max(a,b)) for a,b,d in base if d>58000)
# Additional paths to span lightly settled areas and bypass circuitous trees.
for tri in Delaunay(centers[air]).simplices:
    for i,j in zip(tri,np.roll(tri,-1)):
        a,b=sorted((air[i],air[j]))
        if .55<np.linalg.norm(centers[a]-centers[b])<27:pairs.add((a,b))
for route in ['SVO URC CTU KMG HAN','SVO VVO','SVO PEK','SVO HRB','IST URC','VIE SVO','WAW SVO','BER SVO','ARN HEL LED','JNB NBO','NBO LOS','DSS CMN','JFK SFO LAX JFK','DEL KMG','IST CAI','CAI NBO','MEX PTY','BOG LIM SCL','CMN CPT']:
    codes=route.split()
    for a,b in zip(codes,codes[1:]):pairs.add(tuple(sorted((byid['air-'+a],byid['air-'+b]))))
print('requests',len(pairs))
# The original route vectors sometimes miss a junction by a few km.
tree=cKDTree(xy)
extra=tree.query_pairs(.032,output_type='ndarray')
def pairwise(e):
    code=e[:,0].astype(np.int64)*len(xy)+e[:,1]
    _,k=np.unique(code,return_index=True)
    return e[k]
edges=pairwise(np.sort(ids,axis=1))
def distance(a,b):
    dx,dy=(a-b).T
    return np.hypot(dx*np.cos(np.deg2rad((a[:,1]+b[:,1])*.5)),dy)
def sparse(e,values):
    return csr_matrix((values,(e[:,0],e[:,1])),shape=(len(xy),len(xy)))
def network(e,scale=1):
    return sparse(e,distance(xy[e[:,0]],xy[e[:,1]])*scale)
graph=network(edges)
_,labels=connected_components(graph,directed=False)
extra=extra[labels[extra[:,0]]!=labels[extra[:,1]]]
graph+=network(extra,1.36)
_,labels=connected_components(graph,directed=False)
# Keep the main road systems, excluding isolated tracks near remote islands.
idx=np.where(np.bincount(labels)[labels]>88)[0]
distance_to_hub,indices=cKDTree(xy[idx]).query(centers)
indices=idx[indices]
covered=0;reachable=0;selected=set();links=set()
work=defaultdict(list)
for a,b in sorted(pairs):
    if max(distance_to_hub[a],distance_to_hub[b])>.41: continue
    covered+=1
    if labels[indices[a]]!=labels[indices[b]]:continue
    reachable+=1
    work[a].append(b)
graph=graph+graph.T
print('attached',covered,'same landmass',reachable,'sources',len(work),flush=True)
total=0
for kk,(a,ends) in enumerate(work.items()):
    source=indices[a]
    dist,pred=dijkstra(graph,directed=True,indices=source,return_predecessors=True)
    for b in ends:
        target=indices[b]
        if source==target or not math.isfinite(dist[target]):continue
        chord=distance(centers[[a]],centers[[b]])[0]
        if dist[target]>2.46*chord+.8:continue
        selected.add(a);selected.add(b)
        path=[target]
        while path[-1]!=source:path.append(int(pred[path[-1]]))
        for i,j in zip(path,path[1:]):links.add((min(i,j),max(i,j)))
        total+=1
    if kk%100==99:print('Processed',kk+1,'sources',flush=True)
print('used',total,len(selected),len(links),flush=True)

# A short game bridge from the existing White Cliffs district meets
# both onward roads at the nearest road vertex on the opposite coast.
coast=byid['front0']
french=idx[cKDTree(xy[idx]).query([1.86,50.95])[1]]
dist,pred=dijkstra(graph,directed=True,indices=french,return_predecessors=True)
for code in ['air-CDG','air-BRU']:
    i=byid[code]
    if not np.isfinite(dist[indices[i]]):continue
    selected.update((coast,i))
    j=indices[i]
    while j!=french:
        n=int(pred[j]);links.add((min(j,n),max(j,n)))
        j=n
    j=indices[coast];links.add((min(j,french),max(j,french)))

def merge(links,selected,indices,xy):
    graph=defaultdict(set)
    for a,b in links:
        graph[a].add(b)
        graph[b].add(a)
    for i in selected:
        v=int(indices[i])
        graph[v].add(-1-int(i))
        graph[-1-int(i)].add(v)
    endpoints={v for v,branches in graph.items() if len(branches)!=2}
    def coords(v):
        if v<0:return ps[-1-v][2:4]
        x,z=xy[v]
        return round(x*R),round(-z*R)
    def chains():
        used=set()
        for a in sorted(endpoints):
            for b in sorted(graph[a]):
                if (a,b) in used:continue
                v=[a,b]
                while v[-1] not in endpoints:
                    w,=graph[v[-1]]-{v[-2]}
                    v.append(w)
                used.add((v[-1],v[-2]))
                if a!=v[-1]:yield [coords(i) for i in v]
    return list(chains())

def compress(lines,tolerance):
    buildings=[sh.box(x-w-104,z-n-104,x+w+104,z+s+104) for _,_,x,z,w,n,s,*_ in ps]
    index=sh.STRtree(buildings)
    centres={(x,z):-i-1 for i,(_,_,x,z,*_) in enumerate(ps)}
    nodes=[]
    def vertex(q):
        key=tuple(q)
        if key not in centres:
            lots=index.query(sh.Point(q),predicate='intersects')
            if not len(lots):
                centres[key]=len(nodes)
                nodes.append(list(map(int,q)))
            else:centres[key]=-1-int(min(lots))
        return centres[key]
    def tidy(i):
        if i<0 and ps[-i-1][0]=='sight-BELL':return -1-byid['sight-LHR']
        return int(i)
    paths=sh.simplify([sh.LineString(row) for row in lines],tolerance,preserve_topology=False)
    raw=set()
    for path in paths:
        prev=None
        for p in path.coords:
            i=tidy(vertex(p))
            if prev is not None and prev!=i:raw.add(tuple(sorted((prev,i))))
            prev=i
    # Link at the existing perimeter if a bend or a simplified chord
    # enters a district. Never pave across the original scene geometry.
    def position(i):
        return nodes[i] if i>=0 else ps[-1-i][2:4]
    result=set()
    for a,b in sorted(raw):
        segment=sh.LineString([position(a),position(b)])
        mid=[tidy(-int(n)-1) for n in index.query(segment,predicate='intersects')]
        mid=sorted(set(mid)-{a,b},key=lambda i:segment.project(sh.Point(position(i))))
        for p,q in zip([a,*mid],[*mid,b]):
            if p!=q:result.add(tuple(sorted((p,q))))
    return nodes,sorted(result)

# Store IDs for the endpoints rather than relying on district order.
# Bends use signed metre coordinates. A negative index denotes an anchor.
lines=merge(links,selected,indices,xy)
bends,pairs=compress(lines,4400)
anchors=sorted({-1-i for pair in pairs for i in pair if i<0})
key={-1-i:-1-k for k,i in enumerate(anchors)}
names=[ps[i][0] for i in anchors]
if max(len(bends),len(anchors))>=32768:raise ValueError('Increase the road index width')
buf=bytearray(struct.pack('<I',len(bends)))
for point in bends:buf.extend(struct.pack('<ii',*point))
for a,b in pairs:buf.extend(struct.pack('<hh',key.get(a,a),key.get(b,b)))
data=base64.b64encode(zlib.compress(buf,9,wbits=-15)).decode('ascii')
header="// Generated by tools/highways.py. Natural Earth 1:10m Roads (public domain) and game approaches.\n'use strict';\n"
out=game/'highways-data.js'
out.write_text(header+'SB.highways='+json.dumps([names,data],separators=(',',':'))+';\n',encoding='utf8')
print(len(names),'anchors,',len(bends),'bends,',len(pairs),'links,',out.stat().st_size,'bytes')
