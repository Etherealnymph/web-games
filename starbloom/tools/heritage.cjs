'use strict';
// Compile Mini World's actual survey, not a scaled facade or screenshot.
// The browser uses the same polygon builder, window shader and road painter
// as ../mini-world. Only the local coordinates are translated.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const src=path.resolve(__dirname,'../../mini-world/js');
const load=name=>fs.readFileSync(path.join(src,name+'.js'),'utf8').replaceAll('\r','');
const part=(s,a,b)=>{
  const start=s.indexOf(a),end=s.indexOf(b,start+a.length);
  if(start<0||end<0)throw Error('Mini World source changed near '+a);
  return s.slice(start,end);
};
const layouts={
  // Native origin, playable bounds (west/east, north, south).
  forbidden:[8,0,1190,3040,533],
  beijing:[-234,518,1510,391,3410],
  changan:[0,0,1030,1362,1050],
  tokyo:[0,0,2290,2805,2810],
  washington:[5,2,2774,1920,1920]
};
const pack=bytes=>z.deflateRawSync(bytes,{level:9}).toString('base64');
const json=a=>pack(Buffer.from(JSON.stringify(a)));
const minified=new Map();
// A palace side street is split out of continuous extruded footprints.
// Cut just the passage, keeping the walls, eaves and courts on both sides.
const lanes=[[39,132,39,-132],[39,-123,13,-123],[13,-123,13,-379],[13,-379,-20,-379],[-20,-379,-20,-466],
  [-20,-466,-27,-466],[-27,-466,-27,-510],[39,11,-7,11],[39,-51,-9,-51],[13,-243,-20,-243],
  [13,-285,-21,-285],[13,-317,-21,-317],[13,-148,-20,-148]];
const passages=lanes.map(([a,b,x,z])=>[Math.min(a,x)-4,Math.min(b,z)-4,Math.max(a,x)+4,Math.max(b,z)+4]);
function trim(poly,dim,value,sign){
  const out=[];
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
    const a=(poly[j+dim]-value)*sign,b=(poly[i+dim]-value)*sign;
    if((a<0)!==(b<0)){
      const r=a/(a-b);
      out.push(poly[j]+r*(poly[i]-poly[j]),poly[j+1]+r*(poly[i+1]-poly[j+1]));
    }
    if(b>=0)out.push(poly[i],poly[i+1]);
  }
  return out;
}
function openLane(footprint){
  let pieces=[footprint];
  for(const [l,t,r,b] of passages){
    const next=[];
    for(const a of pieces){
      const u=a.filter((v,i)=>!(i%2)),v=a.filter((v,i)=>i%2);
      if(Math.max(...u)<=l||Math.min(...u)>=r||Math.max(...v)<=t||Math.min(...v)>=b){next.push(a);continue;}
      const m=trim(trim(a,0,l,1),0,r,-1);
      for(const f of [trim(a,0,l,-1),trim(a,0,r,1),trim(m,1,t,-1),trim(m,1,b,1)])if(f.length>=6)next.push(f);
    }
    pieces=next;
  }
  return pieces;
}
function nativeCode(){
  const c=load('cartography'),d=load('district');
  return [
    'SB.MiniSurvey=(()=>{const T=SB.T,MW={clamp:SB.clamp};',
    // Reuse the native coastline strip index on the long lake rings too.
    part(c,'  const widths=', '  function grid(').replace('let hit=inRing(f.rings[0],x,z);',`
    if(!r&&f.kind==='water'&&f.rings[0].length>=96){
      const rings=f.strips??=f.rings.map(a=>mask([a],12));
      if(!rings[0](x,z))return false;
      for(let i=1;i<rings.length;i++)if(rings[i](x,z))return false;
      return true;
    }
    let hit=inRing(f.rings[0],x,z);`),
    part(d,'  const clearance=', '  for(const name of MW.indoorProps'),
    'class Survey{constructor(id,features,baseColor,reserved){',
    'this.id=id;this.data={features};this.baseColor=baseColor;this.reserved=reserved;',
    "this.antique=id==='forbidden'||id==='changan';this.houses=[];this.features=[];",
    'this.tiles=new Map();this.wet=new Map();this.floors=new Map();this.terrain={heights:new Map()};',
    'this.configure();this.sceneryMaterial=this.terrain.sceneryMaterial=new T.MeshLambertMaterial({vertexColors:true});',
    part(c,'      this.sceneryMaterial.side=', '    _lot(){'),
    part(c,'    configure(){','    dryGrade(x,z){'),
    'dryGrade(){return 3;}',
    part(c,'    inside(f,x,z){','    sample(x,z){'),
    part(c,'    structure(x,z,r=', '    chart(ctx,scale,'),
    part(c,'    draw(ctx,rows,','    texture(mesh,cx,'),
    part(c,'    buildings(cx,cz){','  class AtlasTerrain'),
    'return {Survey,key,contains,clearance,range,widths};})();'
  ].join('\n');
}
// Axis-separated fixed-point deltas preserve millimetre details across
// kilometres, with no 16-bit wrap at the larger station and spire heights.
function geometry(list){
  let n=0,count=0;
  for(const m of list){n+=m.geometry.attributes.position.count;count+=m.geometry.index.count;}
  const buf=Buffer.alloc(n*15+count*4),prev=[0,0,0];
  let head=0,index=0,last=0;
  const byte=v=>Math.round(Math.sqrt(Math.min(1,Math.max(v,0)))*255);
  for(const m of list){
    const g=m.geometry,{position:v,color:c}=g.attributes,x=m.position.x,y=m.position.y,z=m.position.z;
    for(let i=0;i<v.count;i++){
      const coords=[v.getX(i)+x,v.getY(i)+y,v.getZ(i)+z];
      for(let a=0;a<3;a++){
        const value=Math.round(coords[a]*256);
        buf.writeInt32LE(value-prev[a],(a*n+head+i)*4);
        prev[a]=value;buf[12*n+(head+i)*3+a]=byte(c.array[i*3+a]);
      }
    }
    for(const k of g.index.array){
      const current=head+k;
      buf.writeInt32LE(current-last,15*n+index++*4);
      last=current;
    }
    head+=v.count;
  }
  return {n,count,data:pack(buf)};
}
const proto={};
// Reuse the models painted by the original Luoshen handscroll. Bake a
// single instance of each motif so the lakes need no extra runtime.
function riverModels(){
  const lua=load('luo-river');
  const body=part(lua,'  const MW=window.MW,','  function figure(')+
    part(lua,'  function willow(','  function crane(');
  const make=new Function('window','THREE',body+'return {Paint,willow,ship};');
  const {Paint,willow,ship}=make(global,THREE);
  let seed=419;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  for(const name of ['willow','cypress','barge']){
    const batch=new Paint();
    if(name==='barge')ship(batch);
    else willow(batch,random,name==='cypress');
    const mesh=batch.bake();
    proto[name]=geometry([mesh]);mesh.geometry.dispose();mesh.material.dispose();
  }
}
riverModels();
function bake(id,w){
  const [ax,az,rx,north,south]=layouts[id],m=w.terrain.map;
  const db={native:true,origin:[ax,az],bounds:[rx,north,south],color:m.baseColor,spots:[],lots:[],reserved:[],meshes:[],props:{}};
  const X=x=>x-ax,Z=z=>z-az;
  const inside=(x,z,pad=0)=>Math.abs(X(x))<=rx-pad&&Z(z)>pad-north&&Z(z)<south-pad;
  const [sx,,spawnZ]=w.meta.spawn,sz=spawnZ+({forbidden:44,beijing:47,changan:46,tokyo:53,washington:64}[id]);
  db.entry=[X(sx),Z(sz)];
  const drive=(x,z,pad=0)=>Math.abs(x-sx)<5.7+pad&&z>=sz-3-pad;
  const valid=(x,z)=>inside(x,z,7);
  const axis=(x,z)=>id==='forbidden'&&Math.abs(x-(8+.04*(z-430)))<8&&z> -545||
    id==='beijing'&&Math.abs(x-(-234+.04*(z-518)))<8&&z<1560||
    id==='changan'&&(Math.abs(x)<10&&z> -805||Math.abs(x-410)<7&&z< -796);
  const yard=(x,z)=>id==='forbidden'&&Math.abs(x)<85&&z> -391&&z<500||
    id==='beijing'&&Math.abs(x+235)<64&&z<710||
    id==='changan'&&Math.abs(x)<33&&z> -657;
  for(const a of w.meta.destinations){
    if(a.market||a.name.includes('考察站')||a.name.includes('观测点')||a.name.includes('游艇'))continue;
    if(!valid(a.x,a.z))continue;
    const [u,v]=a.anchor||[a.x,a.z];
    db.spots.push([a.name,X(a.x),Z(a.z),X(u),Z(v),a.description||'']);
  }
  for(const row of m.reserved)if(valid(row[0],row[1]))db.reserved.push([X(row[0]),Z(row[1]),row[2],row[3]]);
  // Anchor-only locations in the source (OSM footprints without
  // a detailed mesh). Keep the original anchor and add an open forecourt.
  const additions={
    '正阳门':[54,26,45,0,52],'天坛 · 祈年殿':[57,57,41,0,70],
    '景山':[103,82,59,0,71],'钟鼓楼':[52,108,46,0,92],
    '林肯纪念堂':[61,42,31,67,3],'杰斐逊纪念堂':[49,49,40,0,59],
    '国会大厦':[84,220,91,-104,0],'史密森城堡':[122,43,48,0,63],
    '东京站':[62,226,38,-86,0],'皇居外苑':[52,32,27,0,66],
    '银座':[46,36,43,-4,54],'西市':[83,49,10,0,44],'东市':[83,49,10,0,44]
  };
  db.details=[];
  function furnish(q){
    const [name,,,x,z]=q,detail=additions[name];
    if(!detail)return;
    const [w,d,h,u,v]=detail;
    q[1]=x+u;q[2]=z+v;
    db.details.push([name,x,z,w,d,h]);
    db.reserved.push([x,z,w,d]);
  }
  db.spots.forEach(furnish);
  const inDetail=(x,z,w=0,d=0)=>db.details.some(([,a,b,width,depth])=>
    Math.abs(X(x)-a)<(width+w)/2+1.6&&Math.abs(Z(z)-b)<(depth+d)/2+1.6);
  // The north and south sectors meet between the Meridian and Duan gates.
  // Keep one copy of the palace even where both source surveys include it.
  const features=[];
  function take(source,dx=0,dz=0,outer=false){
    for(const f of source.features){
      const x=f.x+dx,z=f.z+dz,house=typeof f.kind==='number';
      if(outer&&x>-545&&x<545&&z>-690&&z<660)continue;
      if(house){
        if(f.hidden||inDetail(x,z,f.w,f.d)||!inside(x,z,8)||Math.abs(X(x))+f.w/2>rx-6||Z(z)+f.d/2>south-6||Z(z)-f.d/2<6-north)continue;
        if(drive(x,z,f.w/2)&&z+f.d/2>sz-4&&Math.abs(x-sx)<6+f.w/2)continue;
        if(db.spots.some(([,u,v])=>Math.abs(x-ax-u)<f.w/2+3.8&&Math.abs(z-az-v)<f.d/2+3.8))continue;
      }else if(f.x1+dx<ax-rx||f.x0+dx>ax+rx||f.z1+dz<az-north||f.z0+dz>az+south)continue;
      const rings=dx||dz?f.rings.map(a=>a.map((u,i)=>u+(i%2?dz:dx))):f.rings;
      if(id==='forbidden'&&house&&x+f.w/2>-36&&x-f.w/2<45&&z+f.d/2> -520&&z-f.d/2<135){
        for(const piece of openLane(rings[0]))features.push([f.kind,piece]);
      }else features.push([f.kind,...rings]);
    }
  }
  if(id==='beijing')minified.set('north',m);
  if(id==='forbidden'){
    const other=minified.get('north');
    if(!other)throw Error('Compile Beijing before Forbidden City');
    for(const a of other.meta.destinations){
      if(!['景山','北海公园','钟鼓楼'].includes(a.name))continue;
      const x=a.x+264,z=a.z+484;
      if(valid(x,z)){
        db.spots.push([a.name,X(x),Z(z),X(x),Z(z),a.description||'']);furnish(db.spots.at(-1));
      }
    }
    take(other,264,484,true);
    minified.clear();
  }
  take(m);
  // Processional walks also bridge the Jinshui and palace moat.
  if(id==='forbidden')for(const line of lanes)features.push(['street',line]);
  if(id==='forbidden')features.push(['street',[8,az+south,8,422,-1,265,-7,51]],['street',[-7,51,-27,-540]]);
  if(id==='beijing')features.push(['street',[-234,580,-234,518,-244,333,-252,az-north]]);
  // The final approach and bridges are visible in the same road texture
  // sampled for walking, vehicle collision and the zoomed atlas.
  features.push(['street',[sx,sz-3,sx,az+south]]);
  db.features=json(features);
  for(const [x,z,a,b] of db.reserved)db.lots.push([x,z,a,b,id==='tokyo'?333:id==='washington'?169:14]);
  db.halls=[];
  for(const [x,z,w,d] of m.reserved){
    if(!valid(x,z)||!['forbidden','changan','beijing'].includes(id))continue;
    const s=db.spots.find(q=>q[3]===X(x)&&q[4]===Z(z));
    if(!s||s[0].endsWith('塔'))continue;
    db.halls.push([s[0],X(x)+.5,Z(z)+.5,w-9,d-12,s[0].endsWith('门')]);
  }
  const mesh=w.group.children.find(g=>g.isMesh);
  for(const [,x,z,,d,gate] of db.halls)if(!gate){
    for(const s of [-1,1])for(let a=-2;a<=2;a++){
      const k=w.key(x+ax-.5+a,7,z+az-.5+s*d/2);
      if(w.blocks.get(k)?.t===MW.BLOCK_TYPES.GLASS)w.blocks.delete(k);
    }
  }
  w.rebuildAllSync(512);
  const solid=[],lit=[],glass=[];
  if(id==='beijing'){
    // Cut only at the boundary shared with the other loaded district.
    const g=mesh.geometry,v=g.attributes.position,indices=[];
    for(let k=0;k<g.index.count;k+=3){
      const a=g.index.array[k];
      if(v.getZ(a)>az-north)indices.push(a,g.index.array[k+1],g.index.array[k+2]);
    }
    g.setIndex(indices);
  }
  db.meshes.push(geometry([mesh]));
  for(const {meshes} of w.chunks.values())for(const m of meshes){
    const g=m.geometry;
    if(!g.index?.count)continue;
    g.computeBoundingBox();
    const box=g.boundingBox;
    if(!inside(m.position.x+(box.min.x+box.max.x)/2,m.position.z+(box.min.z+box.max.z)/2))continue;
    (m.material.isMeshBasicMaterial?lit:m.material.transparent?glass:solid).push(m);
  }
  for(const [name,list] of Object.entries({solid,lit,glass}))if(list.length)db.meshes.push({...geometry(list),name});
  // Per-column native masonry. Retain the central doorways and stair treads
  // instead of placing an impenetrable rectangle around every landmark.
  const columns=new Map();
  for(const b of w.blocks.values()){
    if(!valid(b.x,b.z)||b.y<3||b.y>14||!w.isSolid(b.x,b.y,b.z))continue;
    const key=b.x*16384+b.z;
    if(!columns.has(key))columns.set(key,[X(b.x),Z(b.z),0]);
    columns.get(key)[2]|=1<<(b.y-3);
  }
  db.columns=json([...columns.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]));
  for(const [name,items] of w.district.parts){
    if(!proto[name])proto[name]=geometry([items.mesh]);
    const rows=[];
    for(const a of items){
      if(id==='forbidden'&&passages.some(([l,t,r,b])=>a.x>=l-1&&a.x<r+1&&a.z>t-1&&a.z<b+1))continue;
      if(!valid(a.x,a.z)||inDetail(a.x,a.z,2,2)||drive(a.x,a.z,1.4)||axis(a.x,a.z)&&!['desk','cup','jar','stool'].includes(name)||
        yard(a.x,a.z)&&['canopy','pine','bench','planter','meadow'].includes(name))continue;
      const height=Math.round((a.y-w.terrain.map.dryGrade(a.x,a.z))*100);
      const scale=Math.round(a.s*100);
      rows.push([Math.round(X(a.x)*10),Math.round(Z(a.z)*10),height,a.rotate?-scale:scale,Math.round(a.sy*100),Math.round(a.sz*100)]);
    }
    if(rows.length)db.props[name]=json(rows);
  }
  console.log(id,'native lots',features.filter(a=>typeof a[0]==='number').length,'features',features.length,'columns',columns.size,'stops',db.spots.length,'KB',Math.round(JSON.stringify(db).length/1024));
  return db;
}
module.exports={nativeCode,bake,proto,geometry};
