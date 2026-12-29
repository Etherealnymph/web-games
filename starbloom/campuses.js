'use strict';
// One plan drives the walkable meshes, lake/bridge collision, campus guide and atlas.
Object.assign(SB,(()=>{
  const {T,V,models:{MW}}=SB;
  function campusPlan(c,p,k){
    const {water,grass,roads,blocks,tour}=p.campus;
    function path(a){
      c.beginPath();
      for(let j=0;j<a.length;j+=2)c.lineTo(a[j],a[j+1]);
    }
    c.fillStyle='#36655a';c.fillRect(-p.rx,-p.north,p.rx*2,p.north+p.south);
    for(const [sports,a] of grass){path(a);c.fillStyle=sports?'#73945d':'#287063';c.fill();}
    for(const a of water){path(a);c.fillStyle='#14799d';c.fill();}
    for(const [size,a] of roads){
      if(k<.28&&size<2)continue;
      path(a);c.strokeStyle=size<2?'#9cbaa376':'#9cbaa3c2';c.lineWidth=Math.max(size,.7/k);c.stroke();
    }
    for(const [h,a] of blocks){path(a);c.fillStyle=h>10?'#afc5c0':'#7e9995';c.fill();}
    c.beginPath();
    for(let j=0;j<tour.length;j+=3)c.lineTo(tour[j],tour[j+2]);
    c.strokeStyle='#ffca8d';c.lineWidth=1.25/k;c.stroke();
  }
  function texture(){
    const c=document.createElement('canvas');c.width=c.height=128;
    const g=c.getContext('2d');
    g.fillStyle='#e8e9ed';g.fillRect(0,0,128,128);
    g.fillStyle='#fff';g.fillRect(0,118,128,10);
    g.fillStyle='#526574';g.fillRect(14,17,100,73);
    g.fillStyle='#70909e';g.fillRect(18,21,92,65);
    g.fillStyle='#aec9db';g.fillRect(18,21,92,14);
    g.fillStyle='#f0f3ef';g.fillRect(60,13,5,81);
    g.fillStyle='#babdbd';g.fillRect(12,91,104,7);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex;
  }
  function segmentDistance(x,z,a,b,u,v){
    const dx=u-a,dz=v-b,k=SB.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
    return (x-a-k*dx)**2+(z-b-k*dz)**2;
  }
  function occupied(a,x,z,r){
    let inside=false;
    for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
      const u=a[i],v=a[i+1],s=a[j],t=a[j+1];
      if((v>z)!==(t>z)&&x<(s-u)*(z-v)/(t-v)+u)inside=!inside;
      if(r&&segmentDistance(x,z,u,v,s,t)<r*r)return true;
    }
    return inside;
  }
  function* campusSections(p,scene){
    const b=new MW.Batch(),db=p.campus,rng=SB.R(741+p.order);
    const {entry:[,gate],blocks,water,roads,grass,spots,tour}=db;
    const grid=new Map(),streets=new Map(),scale=12,cell=(i,j)=>i*4096+j;
    const terraces={positions:[],colors:[],uv:[],indices:[]},facades={positions:[],colors:[],uv:[],indices:[]};
    function reserve(a,h){
      const xs=a.filter((_,i)=>i%2===0),zs=a.filter((_,i)=>i%2!==0);
      const left=Math.floor((Math.min(...xs)-6)/scale),right=Math.floor((Math.max(...xs)+6)/scale);
      const top=Math.floor((Math.min(...zs)-6)/scale),bottom=Math.floor((Math.max(...zs)+6)/scale);
      const item={h,a};
      for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
        const key=cell(i,j);
        if(!grid.has(key))grid.set(key,[]);
        grid.get(key).push(item);
      }
    }
    function height(x,z,r){
      const candidates=grid.get(cell(Math.floor(x/scale),Math.floor(z/scale)));
      let high=0,wet=false;
      if(candidates)for(const {h,a} of candidates){
        if(!occupied(a,x,z,r))continue;
        if(h<0)wet=true;else high=Math.max(high,h);
      }
      return high|| (wet?-1:0);
    }
    function noteRoad(a,b,c,d,w){
      const pad=w/2+1,x1=Math.floor((Math.max(a,c)+pad)/scale),z1=Math.floor((Math.max(b,d)+pad)/scale);
      const part={a,b,c,d,w};
      for(let i=Math.floor((Math.min(a,c)-pad)/scale);i<=x1;i++){
        for(let j=Math.floor((Math.min(b,d)-pad)/scale);j<=z1;j++){
          const k=cell(i,j);
          if(!streets.has(k))streets.set(k,[]);
          streets.get(k).push(part);
        }
      }
    }
    function onRoad(x,z,r=0){
      const parts=streets.get(cell(Math.floor(x/scale),Math.floor(z/scale)));
      if(parts)for(const {a,b,c,d,w} of parts){
        if(w/2>r&&segmentDistance(x,z,a,b,c,d)<(w/2-r)**2)return true;
      }
      return false;
    }
    function floor(x,z,r){
      if(Math.abs(x)<4.2&&z>=gate-17)return .09;
      if(Math.abs(z-(gate-14))<.84+r&&Math.abs(Math.abs(x)-6.9)<.8+r)return null;
      const h=height(x,z,r);
      if(h>0)return null;
      if(h<0)return onRoad(x,z,r)?.08:null;
      return .045;
    }
    const col=new T.Color();
    function vertex(batch,x,y,z,u=0,v=0){
      batch.positions.push(x,y,z);batch.colors.push(col.r,col.g,col.b);batch.uv.push(u,v);
    }
    function roof(a,y,color){
      const poly=[];
      for(let i=0;i<a.length;i+=2)poly.push(new T.Vector2(a[i],a[i+1]));
      if(poly.length<3)return;
      const triangles=T.ShapeUtils.triangulateShape(poly,[]);
      col.setHex(color);
      const k=terraces.positions.length/3;
      for(const v of poly)vertex(terraces,v.x,y,v.y);
      for(const [i,j,m] of triangles)terraces.indices.push(k+i,k+m,k+j);
    }
    function build(batch,map){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(batch.colors,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
      geo.setIndex(batch.indices);geo.computeVertexNormals();
      const m=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide}));scene.add(m);
    }
    b.box(0x8dbb73,0,-.55,(p.south-p.north)/2,p.rx*2-1,1.1,p.north+p.south-1);
    for(const [sport,a] of grass)roof(a,.007+rng()*.008,sport?0x6eac64:0x74a863);
    for(const a of water){roof(a,.021,0x3395a6);reserve(a,-1);}
    const q=new T.Quaternion(),axis=new V(0,1,0);
    for(const [id,[size,a]] of roads.entries()){
      if(id%28===0)yield;
      const path=size<2,col=path?0xd7c6a6:size>4?0x717c83:0xa6a59b;
      const y=.035+size*.003;
      for(let i=2;i<a.length;i+=2){
        const dx=a[i]-a[i-2],dz=a[i+1]-a[i-1];
        // Compression makes a few real bridges narrower than a vehicle.
        // Widen those spans for the road mesh and collision sampler together.
        const length=Math.hypot(dx,dz),steps=Math.ceil(length/3);
        let w=size;
        if(size<4.7)for(let j=0;j<=steps;j++){
          const t=j/(steps||1);
          if(height(a[i]-dx*t,a[i+1]-dz*t,2.45)<0){w=4.7;break;}
        }
        noteRoad(a[i-2],a[i-1],a[i],a[i+1],w);
        q.setFromAxisAngle(axis,Math.atan2(dx,dz));
        b.box(col,a[i]-dx/2,w>size?.069:y,a[i+1]-dz/2,w,.02,length+w*.55,q);
      }
    }
    const walls=p.id==='zh1z'?[0xdde4ed,0xf8eee5,0xc9e0e7,0xfffafa]:[0xf1e5ce,0xf6dcc9,0xd8e3de,0xe7c4a4];
    for(const [id,[h,a]] of blocks.entries()){
      if(id%48===0)yield;
      roof(a,h,h>9?0x98a8ad:0xad6953);reserve(a,h);
      col.setHex(walls[Math.floor(rng()*walls.length)]);
      for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
        const x=a[i],z=a[i+1],u=a[j],v=a[j+1],k=facades.positions.length/3;
        const w=Math.max(1,Math.round(Math.hypot(u-x,v-z)/2.37)),n=Math.max(1,Math.round(h/2.88));
        if(x===u&&z===v)continue;
        vertex(facades,x,0,z);vertex(facades,u,0,v,w,0);
        vertex(facades,x,h,z,0,n);vertex(facades,u,h,v,w,n);
        facades.indices.push(k,k+1,k+2,k+2,k+1,k+3);
      }
    }
    yield;
    build(terraces,null);build(facades,texture());
    yield;
    // A clear entrance boulevard connects the campus path network to the bypass.
    b.box(0xbfc6bc,0,.062,gate-9,18,.024,40);
    const gateColor=p.id==='yuquan'?0x776859:p.id==='zh1z'?0xbeced4:0x91483b;
    for(const sign of [-1,1]){
      b.box(gateColor,sign*6.9,2.45,gate-14,1.58,4.9,1.55);
      b.box(0xefe9d6,sign*6.9,4.88,gate-14,2.04,.3,2.1);
      for(let j=0;j<9;j++){
        const z=gate+9-j*5;
        b.pillar(0x725344,sign*9,0,z,.17,3.46,.78,6);
        b.pillar(j%3?0x547243:0xb1a548,sign*9,2.53,z,2.14,3.84,.16,8);
      }
    }
    b.box(gateColor,0,4.86,gate-14,16.84,1.17,1.5);
    SB.roadBoard(scene,p.name,0,4.91,gate-13.235,0,8.55,1.14,'#65352c');
    const stops=spots.map(([name,x,z,yaw])=>({name,x,z,yaw}));
    for(const [i,s] of stops.entries()){
      if(i%5===0)yield;
      if(!i||!floor(s.x,s.z,.52))continue;
      b.pillar(0x36575b,s.x-1.2,0,s.z,.083,2.4,1,6);
      SB.roadBoard(scene,s.name,s.x-1.2,2.28,s.z,s.yaw,3.5,.79);
    }
    for(let j=0;j<730;j++){
      if(j%36===0)yield;
      const x=(rng()*2-1)*(p.rx-14),z=rng()*(p.north+p.south-28)-p.north+14;
      if(Math.abs(x)<15&&z>gate-42||height(x,z,2)!==0)continue;
      if(roads.some(([w,a])=>{
        for(let i=2;i<a.length;i+=2)if(segmentDistance(x,z,a[i-2],a[i-1],a[i],a[i+1])<(w/2+.8)**2)return true;
        return false;
      }))continue;
      const h=2.6+rng()*3.6;
      b.pillar(0x73604f,x,-.05,z,.17,h*.65,.74,5);
      b.pillar(j%4?0x467946:0x93ab47,x,h*.43,z,h*.37,h*.76,.17,7);
    }
    // Sample the source coaster's trajectory. Raise it locally to clear roofs
    // after map compression and smooth the approach to each high point.
    const samples=[];
    for(let j=0;j<tour.length;j+=3){
      if(j%360===0)yield;
      const x=tour[j],z=tour[j+2];
      samples.push(new V(x,Math.max(7.6,tour[j+1],height(x,z,4)+3.6),z));
    }
    const count=samples.length;
    for(let d=1;d<=6;d++)for(let i=0;i<count;i++){
      const v=samples[i];
      for(const j of [1,-1])v.y=Math.max(v.y,samples[(i+j*d+count)%count].y-d*1.46);
    }
    const curve=new T.CatmullRomCurve3(samples,true);
    curve.arcLengthDivisions=count*3;
    const length=curve.getLength(),steps=Math.ceil(length/3.2);
    const points=[];
    function rails(v,tangent){
      const h=.54/Math.max(.00001,Math.hypot(tangent.x,tangent.z));
      return [-h,h].map(k=>[v.x-k*tangent.z,v.y,v.z+k*tangent.x]);
    }
    let prior=rails(curve.getPointAt(0),curve.getTangentAt(0));
    for(let j=1;j<=steps;j++){
      if(j%65===0)yield;
      const v=curve.getPointAt(j/steps),pair=rails(v,curve.getTangentAt(j/steps));
      points.push({x:p.x+v.x,z:p.z+v.z});
      for(let i=0;i<2;i++)b.line(0xde7138,prior[i],pair[i],.102,6);
      b.line(0xffb65b,pair[0],pair[1],.092,5);
      if(j%5===0&&Math.hypot(v.x,v.z-gate)>19&&height(v.x,v.z,.4)===0){
        b.pillar(0x667e80,v.x,0,v.z,.169,v.y,.8,6);
        for(const side of pair)b.line(0x677581,[v.x,v.y-1.5,v.z],side,.098,5);
      }
      prior=pair;
    }
    yield;
    scene.add(b.build());
    points.unshift(points.at(-1));
    const ride={length,curve,stops,points};
    return {scene,stops,floor,ride,onRoad,spawn:p.entry,dispose:()=>SB.disposeScene(scene)};
  }
  return {campusSections,campusPlan};
})());
