'use strict';
// Export from the six campus-ride sites, never from rendered screenshots.
// The street chart and the full scene use the same metre frame and GPS origin.
// HUST Campus Coaster © WangXizhe-dev (CC BY 4.0). Map data © OpenStreetMap
// contributors (ODbL 1.0). See README_cn.md and the source projects' notices.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../../../web-assets');
const dirs={uestc:'uestc-campus',zh1z:'zhuhai-no1',hust:'hust-coaster',
  shahe:'uestc-shahe',yuquan:'zju-yuquan',zijingang:'zju-zijingang'};
const shared=path.join(root,'campus-ride');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const source=(name,folder=shared)=>read(path.join(folder,name+'.js'));
const pack=bytes=>zlib.deflateRawSync(bytes,{level:9}).toString('base64');
const json=obj=>pack(Buffer.from(JSON.stringify(obj)));
const decompress=data=>zlib.gunzipSync(Buffer.from(data,'base64'));
const round=n=>Math.round(n*10)/10;
const short=n=>Math.round(n*1e7)/1e7;
const minify=code=>{
  const cli=path.join(path.dirname(process.execPath),'node_modules/npm/bin/npx-cli.js');
  const argv=['--yes','esbuild@0.28.2','--minify','--target=es2021','--charset=utf8'];
  const bundled=fs.existsSync(cli);
  const r=spawnSync(bundled?process.execPath:'npx',bundled?[cli,...argv]:argv,
    {windowsHide:true,encoding:'utf8',input:code,maxBuffer:4194304});
  if(r.error)throw r.error;
  if(r.status!==0)throw Error(r.stderr);
  return r.stdout.trim();
};
global.window=global;
global.THREE=require('../vendor/three.min.js');
for(const name of ['geometry','mobility','town','landmarks','architecture','doorways'])
  require(path.join(shared,name+'.js'));
Campus.build=(_world,_site,_progress,model)=>model;

// Two legacy plans are aligned to a facade, HUST has a measured affine
// transform, and the three newer map.json plans are already north-up.
function frame(id,dir,site){
  const [l,t,r,b]=site.range,cx=(l+r)/2,cz=(b+t)/2;
  let angle=0,lon,lat;
  if(id==='uestc'||id==='zh1z'){
    const plan=read(path.join(dir,'tools/plan.py'));
    const value=k=>plan.match(new RegExp(k+'=\\(([^)]+)'))[1].split(',').map(Number);
    const [x,z,dx,dz]=value('origin'),[u,v]=value('offset');
    angle=Number(plan.match(/angle=([-.\d]+)/)[1])*Math.PI/180;
    lon=x+(u+cx*Math.cos(angle)-cz*Math.sin(angle))/dx;
    lat=z-(v+cx*Math.sin(angle)+cz*Math.cos(angle))/dz;
  }else if(id==='hust'){
    // Inverse of tools/grounds.py campus_plan. Keep local lengths in metres.
    const a=95523.6674,b=-9450.3014,c=-10915.8155,d=-110336.393;
    angle=-Math.atan2(b,a);
    const x=cx-209.169223,z=cz-8.274542;
    lon=114.41+(x*d-z*c)/(a*d-b*c);
    lat=30.51+(z*a-x*b)/(a*d-b*c);
  }else{
    const [x,z]=JSON.parse(read(path.join(dir,'tools/map.json'))).origin;
    const a=z*Math.PI/180;
    lon=x+cx/(111412.84*Math.cos(a)-93.5*Math.cos(3*a)+.118*Math.cos(5*a));
    lat=z-cz/(111132.92-559.82*Math.cos(2*a)+1.175*Math.cos(4*a));
  }
  const s=Math.sin(angle),c=Math.cos(angle);
  const xy=(x,z)=>[round((x-cx)*c-(z-cz)*s),round((z-cz)*c+(x-cx)*s)];
  const rx=43+Math.ceil((r-l)/2*c+(b-t)/2*Math.abs(s));
  const north=42+Math.ceil((b-t)/2*c+(r-l)/2*Math.abs(s)),south=north;
  const [,,x,z,u,v]=site.chapters[0];
  const yaw=Math.atan2(x-u,z-v)-angle;
  const [gx,gz]=xy(x,z);
  // The Zhuhai gatehouse occupies the road immediately south of chapter
  // zero. Approach through its real east vehicle opening, not the booth.
  const entry=id==='zh1z'?xy(13.65,123.2):[round(gx+7*Math.sin(yaw)),round(gz+7*Math.cos(yaw))];
  const east=id==='yuquan';
  return {xy,data:{origin:[short(lon),short(lat)],axis:[cx,cz,short(angle)],
    entry,yaw:short(yaw),east,rx,north,south}};
}

function area(r){
  let sum=0;
  for(let j=0,k=r.length-2;j<r.length;k=j,j+=2)sum+=r[k]*r[j+1]-r[j]*r[k+1];
  return Math.abs(sum)*.5;
}
// HUST provides a finished triangle mesh instead of a plan. Extract roof surfaces
// only for the small atlas and the distant silhouettes. The walkable map uses the source mesh.
function hustRoofs(xy,bounds,raw){
  const {rx,north,south}=bounds,n=6,grid=new Map();
  const decode=require(path.join(root,dirs.hust,'mesh.js'));
  const cross=(x,y,u,v)=>x*v-y*u;
  const roof=new Set([1,4,24,25,26,28,31,32,33,76,112]);
  decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),(p,color,idx,water)=>{
    if(water)return;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      if(!roof.has(color[idx[i]*4+3]))continue;
      const y=p[a+1];
      if(y<6||y>64||Math.abs(p[b+1]-y)>2||Math.abs(p[c+1]-y)>2)continue;
      const [ax,az,bx,bz,cx,cz]=[...xy(p[a],p[a+2]),...xy(p[b],p[b+2]),...xy(p[c],p[c+2])].map(v=>v/n);
      const det=cross(bx-ax,bz-az,cx-ax,cz-az);
      if(Math.abs(det)<.2)continue;
      const h=Math.min(7,Math.max(1,Math.round(y/7)));
      for(let v=Math.ceil(Math.min(az,bz,cz));v<=Math.max(az,bz,cz);v++)
        for(let u=Math.ceil(Math.min(ax,bx,cx));u<=Math.max(ax,bx,cx);u++){
          if(Math.abs(u*n)>rx-19||v*n< -north+21||v*n>south-22)continue;
          const d=cross(u-ax,v-az,cx-ax,cz-az)/det,e=cross(bx-ax,bz-az,u-ax,v-az)/det;
          if(d<0||e<0||d+e>1)continue;
          const k=v*4096+u;
          grid.set(k,Math.max(grid.get(k)||0,h));
        }
    }
  });
  const result=[];
  for(const k of Array.from(grid.keys()).sort((a,b)=>a-b)){
    if(!grid.has(k))continue;
    const h=grid.get(k),z=Math.round(k/4096),x=k-z*4096;
    let w=1,d=1;
    while(grid.get(k+w)===h)w++;
    next:for(;;d++)for(let i=0;i<w;i++)if(grid.get(k+i+d*4096)!==h)break next;
    for(let j=0;j<d;j++)for(let i=0;i<w;i++)grid.delete(k+i+j*4096);
    if(d*w<2)continue;
    const l=x*n-n/2,r=l+w*n,t=z*n-n/2,b=t+d*n;
    result.push([round(7*h),[l,t,r,t,r,b,l,b]]);
  }
  return result;
}

// Pack the original path, including the camera and banking vectors. Delta
// coding each channel avoids storing thousands of essentially equal floats.
function trip(hust,model,map,xy){
  const buf=decompress(hust?TourData.route:TourData.ride);
  const frames=hust?buf.readUInt32LE(0):buf.length/112;
  const source=new Float32Array(buf.buffer,buf.byteOffset+(hust?12:0),frames*28);
  const path=new Campus.Path(source,hust);
  if(model.sightLines)model.sightLines(path);
  else if(!hust)path.compose(model.cues||[]);
  const n=frames,bytes=Buffer.alloc(n*18*2),prev=[],a=map.tour=[];
  const base=path.frames[0].track.toArray();
  for(const [i,v] of path.frames.entries()){
    const x=v.track.clone().sub(path.frames[0].track).multiplyScalar(1000);
    const [dx,dy,dz]=v.p.clone().sub(v.track).multiplyScalar(1000).toArray();
    const vals=[...x.toArray(),v.dist*1000,...v.r.toArray().map(u=>u*32000),
      ...v.up.toArray().map(u=>u*32000),dx,dy,dz,...v.q.toArray().map(u=>u*32000),v.fov*10000];
    let k=0;
    for(const value of vals){
      const q=Math.round(value),d=q-(prev[k]||0),offset=k*n*2;
      if(k<=3&&Math.abs(d)>32767)throw Error('Non-continuous ride '+i+' '+k);
      bytes[offset+i]=d&255;bytes[offset+n+i]=(d>>8)&255;
      prev[k++]=q;
    }
    const [u,w]=xy(v.track.x,v.track.z);
    if(!i||i+1===n||Math.hypot(u-a.at(-3),w-a.at(-1))>6)a.push(u,round(v.track.y),w);
  }
  if(path.frames[0].f.dot(path.frames[0].r.clone().cross(path.frames[0].up))>0)map.flipped=true;
  map.motion={n,base,length:round(path.length),seconds:path.duration,data:pack(bytes)};
  if(hust){
    const extra=buf.subarray(12+frames*112);
    map.flora=[buf.readUInt32LE(4),buf.readUInt32LE(8),pack(extra)];
  }
  return path;
}

// Store HUST as independent spatial pages. Keep the original indexed
// triangles, water and material tags. Only visible pages are inflated.
function university(map,db,route){
  const raw=decompress(TourData.campus);
  const skin=Campus.skinHust(route),omit=Campus.homesFilter(db);
  const pages=new Map(),airspace=require('./campus-airspace.cjs')(map,pack,0);
  const decode=require(path.join(root,dirs.hust,'mesh.js'));
  decode(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),(p,a,ix,water)=>{
    if(!water){omit(p,a,ix);skin(p,a,ix);}
    const n=p.length/3,m=ix.length,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<p.length;i++){const k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i]);}
    const x=(lo[0]+hi[0])/2,z=(lo[2]+hi[2])/2,r=.5*Math.hypot(hi[0]-lo[0],hi[2]-lo[2]);
    if(!Number.isFinite(r)||lo[0]>2320||hi[0]<-1320||lo[2]>166||hi[2]<-2638)return;
    // Apply the stock draw ranges, but keep low-detail ground visible above the city.
    const range=water?1:a[3]===10?2:m>4900?3:4;
    if(!water)airspace.record(p,ix);
    const key=[Math.floor(x/128),Math.floor(z/128),range].join('/');
    if(!pages.has(key))pages.set(key,{items:[],x,z,r,range});
    const bucket=pages.get(key);
    bucket.r=Math.max(bucket.r,r+Math.hypot(bucket.x-x,bucket.z-z));
    const bytes=Buffer.allocUnsafe(32+n*10+m*2);
    bytes.writeUInt32LE(n,0);bytes.writeUInt32LE(m,4);
    for(let k=0;k<3;k++){
      const step=Math.max((hi[k]-lo[k])/65535,k===1?.002:.008);
      bytes.writeFloatLE(lo[k],8+k*4);bytes.writeFloatLE(step,20+k*4);
      let last=0;
      for(let j=0;j<n;j++){
        const q=Math.round((p[j*3+k]-lo[k])/step),d=q-last,off=32+2*k*n;
        bytes[off+j]=d&255;bytes[off+n+j]=(d>>8)&255;
        last=q;
      }
    }
    for(let k=0;k<4;k++)for(let j=0;j<n;j++)bytes[32+(6+k)*n+j]=a[j*4+k];
    for(let j=0,last=0;j<m;j++){
      const d=ix[j]-last;last=ix[j];
      bytes[32+10*n+j]=d&255;bytes[32+10*n+m+j]=(d>>8)&255;
    }
    bucket.items.push(bytes);
  });
  airspace.finish();
  map.pages=Array.from(pages.values(),({x,z,r,range,items})=>[round(x),round(z),Math.ceil(r)+1,range,pack(Buffer.concat(items))]);
  const walk=decompress(TourData.paths),n=walk.readFloatLE(28);
  const h=32+3*n;
  // The airborne editor's landing bitmask is not used on Earth.
  const end=h+20+walk.readFloatLE(h+12)*walk.readFloatLE(h+16)*2;
  const heights=new Int16Array(walk.buffer,walk.byteOffset+32+n,n);
  const w=walk.readFloatLE(20),elevation=Buffer.alloc(n/2);
  // Original material mask at full resolution. Average the smooth hill heights
  // separately to leave space for the buildings when the player is on foot.
  let j=0;
  for(let v=0;v<n;v+=2*w)for(let u=0;u<w;u+=2){
    const i=v+u;
    elevation.writeInt16LE(Math.round((heights[i]+heights[i+1]+heights[i+w]+heights[i+w+1])/4),j);j+=2;
  }
  map.walk=[pack(walk.subarray(0,32+n)),pack(elevation),pack(walk.subarray(h,end))];
  return raw;
}

function compile(id,folder){
  const dir=path.join(root,folder);
  global.TourData={};
  require(path.join(dir,'site.js'));
  const site=global.site,hust=id==='hust',zh=id==='zh1z';
  const asset=name=>require(path.join(dir,'assets',name+'.js'));
  if(hust)for(const name of ['hust-campus','hust-grounds','hust-route','paths'])asset(name);
  else {
    asset('plan');asset('ride');
    if(id==='yuquan'||zh)asset('relief');
    if(zh)for(const name of ['district','supports','campus','finishes','walking'])asset(name);
  }
  const scripts=Array.from(read(path.join(dir,'index.html')).matchAll(/<script\b[^>]*?\bsrc="([^"?]+)\.js/g),r=>r[1]);
  const tail=scripts.slice(scripts.indexOf(hust?'assets/hust-grounds':'../campus-ride/landmarks')+1,
    scripts.indexOf('../campus-ride/service')).filter(s=>!s.startsWith('../')&&!s.startsWith('assets/'));
  if(!tail.length)throw Error('Missing model scripts for '+folder);
  let model={};
  if(zh){
    const code=source('campus',dir);
    // Reuse the source's authored sight lines when exporting the rail camera.
    const sightLines=new Function('C',code.slice(code.indexOf('  const cues'),code.indexOf('  function connect'))+'\nreturn sightLines');
    model.sightLines=sightLines(Campus);
  }else{
    for(const name of tail)require(path.join(dir,name+'.js'));
    if(!hust)model=global.loadCampus();
  }
  const {xy,data:map}=frame(id,dir,site);
  const db=hust?TourData.grounds:zh?ZhDistrict:CampusPlan;
  if(zh)db.blocks=db.blocks.filter(([i])=>!CampusPlan.blocks.some(b=>b[0]===i));
  // Keep the source plan isolated from navigation state, including named
  // doorways and sightlines used by the campus builders.
  const route=trip(hust,model,map,xy);
  if(hust)db.canopy=pack(decompress(db.canopy));
  const {script,note,date,chapters,...metadata}=site;
  if(zh)require('./zhuhai.cjs').pack({map,pack,json,source,dir,route});
  map.source=json({site:{...metadata,chapters},plan:db,hills:TourData.hills,supports:TourData.supports});
  const {rx,north,south,entry}=map;
  const inside=(x,z)=>Math.abs(x)<rx-17&&z> -north+16&&z<south-16;
  function line(raw,step=.45){
    const a=[];
    for(let j=0;j<raw.length;j+=2){
      const [x,z]=xy(raw[j],raw[j+1]);
      if(!inside(x,z))continue;
      if(!a.length||Math.hypot(x-a.at(-2),z-a.at(-1))>=step)a.push(x,z);
    }
    return a;
  }
  const small={roads:[],water:[],grass:[],blocks:[]};
  if(hust)small.blocks=hustRoofs(xy,map,university(map,db,route));
  else for(const [,tag,,h,base,rings] of zh?[...db.blocks,...CampusPlan.blocks]:db.blocks){
    if(['roof','canopy'].includes(tag)||base>3)continue;
    const p=line(rings[0]);
    if(p.length>=6&&area(p)>7&&area(p)<57000)small.blocks.push([round(h>2?h:8),p]);
  }
  for(const road of hust?db.trails:db.roads){
    const width=hust?road[0]:road[2],raw=hust?road[1]:road[4];
    if(!hust&&road[1]==='canal')continue;
    let pts=[];
    function save(){if(pts.length>=4)small.roads.push([round(width),pts]);pts=[];}
    for(let j=0;j<raw.length;j+=2){
      const [x,z]=xy(raw[j],raw[j+1]);
      if(!inside(x,z)){save();continue;}
      if(!pts.length||Math.hypot(x-pts.at(-2),z-pts.at(-1))>1)pts.push(x,z);
    }
    save();
  }
  if(hust){
    small.water.push(line(db.lake));
    for(const [,a] of db.avenues)small.roads.push([3.2,line(a)]);
  }else for(const [,type,rings] of db.grounds){
    if(!['water','soccer','basketball','running','pitch','wood','forest','grass','meadow','tennis'].includes(type))continue;
    const p=line(rings[0],1);
    if(p.length<6||area(p)<15||area(p)>340000)continue;
    if(type==='water')small.water.push(p);
    else small.grass.push([['soccer','basketball','running','pitch','tennis'].includes(type)?1:0,p]);
  }
  map.spots=chapters.map(([name,t,x,z,u,v,description,h])=>{
    const [a,b]=xy(x,z),[c,d]=xy(u,v);
    if(!inside(a,b))throw Error('Outside campus: '+name);
    return [name,a,b,short(Math.atan2(a-c,b-d)),round(route.get(t).dist),description,c,d,h||3.6];
  });
  // Preserve the source's door numbers and catalogue indices, apart
  // from the numbered stops on the ride. Door nodes are not stations.
  const hall=source('indoors');
  const lessons=new Function(hall.slice(hall.indexOf('  const lessons'),hall.indexOf('  function nearby'))+'return rooms;')();
  const rooms=lessons(site)||[],catalogue=chapters.concat(site.places||[]);
  const entries=map.entries=[];
  for(const r of rooms){
    const [i,title,x,z,yaw,kind]=r,[u,v]=xy(x,z);
    if(!inside(u,v))continue;
    entries.push([title,u,v,i,kind||'classroom',short(yaw-map.axis[2])]);
  }
  for(let i=chapters.length;i<catalogue.length;i++){
    if(rooms.some(r=>r[0]===i))continue;
    const [name,,x,z,u,v]=catalogue[i],[a,b]=xy(x,z);
    if(inside(a,b))entries.push([name,a,b,i,'',short(Math.atan2(x-u,z-v)-map.axis[2])]);
  }
  // In browsers the atlas expands only when the campus is seen on screen.
  if(zh){
    const {grid,ground}=map.school,raw=k=>zlib.inflateRawSync(Buffer.from(ground[k],'base64'));
    const array=(k,T)=>{const v=raw(k);return new T(v.buffer,v.byteOffset,v.length/T.BYTES_PER_ELEMENT);};
    // The school compiler has already verified and loaded its footing code.
    const f=new ZhCampus.Footing(grid,array(0,Uint32Array),array(1,Uint16Array));
    const pixels=new Uint8Array(f.w*f.d/16);
    f.outdoor(new Int16Array(pixels.length),pixels);
    // Store the map separately. Consulting the atlas never instantiates
    // the stair graph or any of the 3D materials.
    const w=f.w/8,h=f.d/8,roads=new Uint8Array(w*h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)roads[j*w+i]=pixels[4*j*w+2*i];
    small.surface=[w,h,8/f.res,f.x0,f.z0,pack(roads)];
  }
  small.tour=map.tour;delete map.tour;
  map.chart=json(small);
  console.log(id,map.origin,entry,small.blocks.length,'footprints',small.roads.length,'roads',map.spots.length,
    'stops',round(route.length),'m',map.pages?.length||0,'mesh pages',JSON.stringify(map).length,'bytes');
  return {id,data:map,code:zh?require('./zhuhai.cjs').model(name=>source(name,dir)):tail.filter(f=>f!=='hust').map(f=>source(f,dir)).join('\n')};
}

const six=Object.entries(dirs).map(([key,dir])=>compile(key,dir));
const native=require('./campus-models.cjs')({source,six,root});
// Always include the walk masks, airspace, map, large buildings and ground.
// Fine pages and photographic materials are independent classic scripts so
// a local file copy works with normal browser security settings.
for(const {id,data} of six){
  let detail;
  if(data.school){
    const {images,parts}=data.school;
    detail={images,parts};
    delete data.school.images;
    delete data.school.parts;
  }else if(data.pages){
    const pages=[];
    for(const p of data.pages)if(p[3]>=3)p[4]=pages.push(p[4])-1;
    detail={pages};
  }else continue;
  data.detailFile='campus-'+id+'.js';
  const code='// Generated by tools/campuses.cjs. See README_cn.md for sources and licences.\n'+
    'SB.campusData.'+id+'.detail='+JSON.stringify(detail)+';\n';
  fs.writeFileSync(path.resolve(__dirname,'..',data.detailFile),code);
  console.log(data.detailFile,code.length,'bytes on demand');
}
const output=[
  '// Generated by tools/campuses.cjs from campus-ride and the six local campuses.',
  '// © OpenStreetMap contributors, ODbL 1.0. HUST © WangXizhe-dev, CC BY 4.0. See README_cn.md.',
  minify(native),
  'SB.campusData={',...six.map(({id,data})=>'  '+id+':'+JSON.stringify(data)+','),'};',''
].join('\n');
fs.writeFileSync(path.resolve(__dirname,'../campus-data.js'),output);
