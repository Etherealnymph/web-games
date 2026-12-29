'use strict';
// Native Mini World quarters share the player's scene, streets and sky.
// Only the high-detail tiles and nearby objects follow the camera.
Object.assign(SB,(()=>{
  const {T,MiniSurvey:{Survey,key,range,clearance},clamp}=SB;
  const cache=new Map(),decoder=new TextDecoder();
  let last;
  const rows=s=>JSON.parse(decoder.decode(SB.unzipSurvey(s)));
  function survey(p,db=p.precinct){
    if(cache.has(p)){
      const found=cache.get(p);
      // Panning over the neighbouring district must not evict the map
      // currently queried by the pedestrian and boat collision checks.
      if(last!==p){cache.delete(p);cache.set(p,found);last=p;}
      return found;
    }
    const [x,z]=db.origin;
    const keep=db.reserved.map(([u,v,w,d])=>[u+x,v+z,w,d]);
    const map=new Survey(p.id,rows(db.features),db.color,keep);
    if(cache.size===3)cache.delete(cache.keys().next().value);
    cache.set(p,map);last=p;
    return map;
  }
  function unpack({data,n,count}){
    const bytes=SB.unzipSurvey(data),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const xyz=new Float32Array(3*n),rgb=new Float32Array(3*n),faces=n>65535?new Uint32Array(count):new Uint16Array(count);
    for(let a=0;a<3;a++){
      let u=0;
      for(let j=0;j<n;j++){
        u+=view.getInt32((a*n+j)*4,true);
        xyz[j*3+a]=u/256;rgb[j*3+a]=(bytes[12*n+j*3+a]/255)**2;
      }
    }
    for(let i=0,k=0;i<count;i++){k+=view.getInt32(n*15+i*4,true);faces[i]=k;}
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.setIndex(new T.BufferAttribute(faces,1));g.computeVertexNormals();g.computeBoundingSphere();
    return g;
  }
  function cityPlan(c,p,k,db=p.precinct){
    const [ax,az]=db.origin;
    const map=survey(p,db),t=c.getTransform(),w=c.canvas.width,h=c.canvas.height,scale=t.a;
    const lx=Math.max(-p.rx,-t.e/scale),lz=Math.max(-p.north,-t.f/scale);
    const rx=Math.min(p.rx,(w-t.e)/scale),rz=Math.min(p.south,(h-t.f)/scale);
    if(lx>=rx||lz>=rz)return;
    c.save();c.beginPath();c.rect(lx,lz,rx-lx,rz-lz);c.clip();
    c.setTransform(1,0,0,1,0,0);
    let local=map.features;
    if((rx-lx)*(rz-lz)<2800000){
      const set=new Set();
      for(let i=Math.floor((lx+ax)/256);i<=Math.floor((rx+ax)/256);i++)
        for(let j=Math.floor((lz+az)/256);j<=Math.floor((rz+az)/256);j++){
          const part=map.tiles.get(key(i,j));
          if(part)for(const f of part)set.add(f);
        }
      local=set;
    }
    c.globalAlpha=.8;map.draw(c,local,scale,t.e-ax*scale,t.f-az*scale,w,h,true);
    c.restore();
    if(p.monument)return;
    c.fillStyle='#e7a557';
    for(const [u,v,a,b] of db.reserved)c.fillRect(u-a/2,v-b/2,a,b);
  }
  function streets(p,map,scene){
    const [ax,az]=p.precinct?.origin||[0,0],tiles=new Map(),queue=[];
    // The landmark renderer bakes the public walks and water into a shared
    // base layer. Only the visible native building meshes need paging there.
    const shellsOnly=!!p.monument;
    const l=ax-p.rx,r=ax+p.rx,n=az-p.north,s=az+p.south;
    let tx=NaN,tz=NaN;
    // A view across a harbour needs the far bank even before the player
    // boards a boat. Build houses by lot centre, starting with near facades.
    const blocks=new Map();
    if(shellsOnly)for(const f of map.houses){
      if(f.hidden)continue;
      const i=Math.floor(f.x/256),j=Math.floor(f.z/256),k=key(i,j);
      if(!blocks.has(k))blocks.set(k,{i,j});
    }
    function build(i,j){
      const X=i*256,Z=j*256,u=Math.max(l,X),v=Math.max(n,Z),w=Math.min(r,X+256)-u,d=Math.min(s,Z+256)-v;
      const items=map.tiles.get(key(i,j));
      if(!items?.length||w<=0||d<=0)return;
      let floor;
      if(!shellsOnly){
        const size=512,canvas=document.createElement('canvas');
        canvas.width=canvas.height=size;
        const c=canvas.getContext('2d',{alpha:false});
        c.fillStyle=map.baseColor;c.fillRect(0,0,size,size);
        map.draw(c,items,2,-X*2,-Z*2,size,size,false);
        const tex=new T.CanvasTexture(canvas);
        tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
        tex.repeat.set(w/256,d/256);tex.offset.set((u-X)/256,1-(v-Z+d)/256);
        floor=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:tex}));
        floor.position.set(u+w/2-ax,.028,v+d/2-az);
        floor.name='街区 · '+i+' / '+j;
        scene.add(floor);
      }
      const shells=map.buildings(i,j);
      if(shells){
        shells.position.add(new T.Vector3(-ax,-2.96,-az));
        shells.userData.cityShell=true;
        shells.castShadow=shells.receiveShadow=true;
        scene.add(shells);
      }
      tiles.set(key(i,j),{floor,shells});
    }
    function drop({floor,shells}){
      if(floor){floor.material.map.dispose();floor.material.dispose();floor.geometry.dispose();scene.remove(floor);}
      if(shells){scene.remove(shells);shells.geometry.dispose();}
    }
    return (x,z)=>{
      x+=ax;z+=az;
      const ci=Math.floor(x/128),cj=Math.floor(z/128);
      if(ci!==tx||cj!==tz){
        tx=ci;tz=cj;queue.length=0;
        const keep=new Set();
        if(shellsOnly){
          for(const [k,{i,j}] of blocks){
            const d=Math.hypot(i*256+128-x,j*256+128-z);
            if(!tiles.has(k))queue.push({i,j,d:Math.max(0,d-151)});
            keep.add(k);
          }
        }else for(let i=Math.floor((x-660)/256);i<=Math.floor((x+660)/256);i++)
          for(let j=Math.floor((z-660)/256);j<=Math.floor((z+660)/256);j++){
            const d=Math.hypot(Math.max(0,Math.abs(x-i*256-128)-128),Math.max(0,Math.abs(z-j*256-128)-128));
            if(d>610)continue;
            keep.add(key(i,j));
            if(!tiles.has(key(i,j)))queue.push({i,j,d});
          }
        queue.sort((a,b)=>b.d-a.d);
        for(const [k,part] of tiles)if(!keep.has(k)){drop(part);tiles.delete(k);}
      }
      const until=performance.now()+(shellsOnly?2.55:2);
      while(queue.length&&(queue.at(-1).d<170||performance.now()<until)){
        const {i,j}=queue.pop();build(i,j);
      }
    };
  }
  function* props(p,scene,solids){
    const db=p.precinct,groups=[],mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    for(const [name,encoded] of Object.entries(db.props)){
      const items=rows(encoded),mesh=new T.InstancedMesh(unpack(SB.streetModels[name]),mat,items.length);
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.name='街景 · '+name;mesh.frustumCulled=false;mesh.count=0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
      groups.push({mesh,items,r:range[name]||72});
      const size=clearance[name];
      if(size)for(const [a,b,y,s,,d] of items){
        const x=a/10,z=b/10;
        const cell=key(Math.floor(x/16),Math.floor(z/16));
        if(!solids.has(cell))solids.set(cell,[]);
        solids.get(cell).push({x,z,w:size[0]*Math.abs(s)/200,d:size[2]*d/200,y:y/100});
      }
      yield;
    }
    let lastX=Infinity,lastZ=Infinity;
    const t=new T.Matrix4();
    return (x,z)=>{
      if(Math.abs(x-lastX)+Math.abs(z-lastZ)<5)return;
      lastX=x;lastZ=z;
      for(const {mesh,items,r} of groups){
        let index=0;
        for(const [a,b,h,s,y,d] of items){
          const u=a/10,v=b/10;
          if((x-u)**2+(z-v)**2>r*r)continue;
          t.makeScale(s*.01,y*.01,Math.sign(s)*d*.01);t.setPosition(u,.048+h*.01,v);
          mesh.setMatrixAt(index++,t);
        }
        mesh.count=index;mesh.visible=index>0;
        if(index)mesh.instanceMatrix.needsUpdate=true;
      }
    };
  }
  // Extra details sit on the surveyed halls. Each riser is shared by the
  // visible stair and the ground sampler, including the north exit.
  function courts(p,scene){
    const db=p.precinct,stairs=[],sides=[];
    if(!db.halls?.length)return {stairs,sides};
    const b=new SB.models.Batch(),light=new SB.models.Batch();
    const stone=0xede5d2,wood=0x782519,gold=0xf3b74c,jade=0x175553;
    for(const [name,x,z,width,depth,gate] of db.halls){
      const front=depth/2+.5,w=width/2+.5;
      const sign=name.split(' · ').at(-1);
      const y=gate?9.74:8.34;
      const span=sign.length*1.12+1.18,h=1.86;
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=Math.round(512*h/span);
      const c=canvas.getContext('2d'),H=canvas.height;
      c.fillStyle='#132d3b';c.fillRect(0,0,512,H);
      c.strokeStyle='#e8b653';c.lineWidth=4;c.strokeRect(5,5,502,H-10);
      c.lineWidth=2;c.strokeRect(13,12,486,H-24);
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffdc86';
      c.font='bold '+Math.round(H*.61)+'px KaiTi, STKaiti, SimSun, serif';
      c.fillText(sign.split('').join(' '),256,H*.53,450);
      const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const plaque=new T.Mesh(new T.PlaneGeometry(span,h),new T.MeshBasicMaterial({map:tex}));
      plaque.name=sign+' · 匾额';plaque.position.set(x,y,z+front+.71);scene.add(plaque);
      b.box(x,y,z+front+.34,span+.21,h+.21,.68,wood);
      for(const s of [-1,1]){
        const side=z+s*front;
        for(const k of [-1,1]){
          const u=x+k*(gate?6.1:4.65),v=z+s*(front+1.19);
          const top=gate?11.7:10.94;
          b.cyl(u,top-.85,v,.036,.036,2.4,wood,6);
          light.ell(u,top-2.09,v,.51,.7,.51,0xff5932,9);
          for(const a of [-1,1])b.cyl(u,top-2.09+a*.62,v,.27,.26,.13,gold,10);
          b.cyl(u,top-2.98,v,.082,.12,.52,0xe9a236,6);
        }
        if(gate)continue;
        const face=side+s*.07;
        b.box(x,11.05,face,2*w,.41,.28,jade);
        for(const k of [10.7,11.37])b.box(x,k,face,2*w,.089,.31,gold);
        for(let n=0;n<2*w-.45;n+=1.15){
          const a=x-w+n+.46;
          b.box(a,11.06,side+s*.265,.49,.18,.11,0x66a08b);
        }
        for(let i=-w+2.5;i<w-1;i+=5){
          if(Math.abs(i)<2.64)continue;
          b.cyl(x+i,7.48,side+s*.27,.28,.31,8.98,0x902d20,10);
          for(const k of [3.24,10.34])b.cyl(x+i,k,side+s*.27,.36,.39,.23,k<4?stone:gold,10);
          b.box(x+i,10.03,side+s*.24,1.28,.22,1.17,jade);
          b.box(x+i,10.33,side+s*.24,2.15,.19,1.61,0xe1993f);
          const u=x+i+2.45;
          if(Math.abs(u)<3.42||u>w-1.7)continue;
          b.box(u,6.1,face,3.54,4.95,.18,wood);
          b.box(u,6.55,side+s*.204,3.19,3.35,.12,0x38434a);
          for(let j=-4;j<=4;j++)b.box(u+j*.34,6.55,side+s*.3,.062,3.41,.08,0xb16338);
          for(let j=-2;j<=2;j++)b.box(u,6.55+j*.58,side+s*.305,3.28,.061,.08,0xbd7742);
          b.box(u,4.27,side+s*.18,3.11,.85,.12,0x9c3a24);
        }
        stairs.push([x,side,s]);
        for(let k=0;k<18;k++){
          const top=3.063-k/6,q=(k+.5)*.51;
          b.box(x,top-.122,side+s*q,6.31,.244,.525,k%2?stone:0xe1dac6);
          for(const a of [-1,1]){
            const u=x+a*3.29;
            b.box(u,top+.04,side+s*q,.36,.39,.59,stone);
            if(k%3===0){
              b.box(u,top+.53,side+s*q,.34,1.01,.36,stone);
              b.ell(u,top+1.09,side+s*q,.23,.25,.23,stone,7);
            }
          }
        }
        for(const a of [-1,1]){
          const length=9.18;
          const u=x+a*3.29;
          b.box(u,2.41,side+s*length/2,.27,.22,9.71,stone,s*Math.atan2(3,length));
          sides.push([u,side+s*length*.5,.21,length*.5]);
          const n=Math.floor((w-4)/2.28);
          for(let j=0;j<n;j++){
            const xx=x+a*(4.5+j*2.28),v=side+s*2.71;
            b.box(xx,2.59,v,.29,1.1,.29,stone);
            b.box(xx+a*1.14,2.53,v,2.24,.54,.15,0xded3bd);
            b.box(xx+a*1.14,2.96,v,2.36,.17,.26,stone);
            b.ell(xx,3.18,v,.2,.23,.2,stone,7);
          }
        }
      }
    }
    scene.add(new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true})));
    if(light.p.length)scene.add(new T.Mesh(light.geo(),new T.MeshBasicMaterial({vertexColors:true})));
    return {stairs,sides};
  }
  function* heritageSections(p,scene){
    const db=p.precinct,[ax,az]=db.origin,map=survey(p),solids=new Map(),masonry=new Map();
    const base=new T.Mesh(new T.PlaneGeometry(2*p.rx,p.north+p.south).rotateX(-Math.PI/2),
      new T.MeshLambertMaterial({color:db.color}));
    base.position.set(0,.004,(p.south-p.north)/2);scene.add(base);
    const stops=db.spots.map(([name,x,z,u,v,note])=>({name,x,z,u,v,note}));
    yield;
    const wall=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    for(const data of db.meshes){
      const mat=data.name==='lit'?new T.MeshBasicMaterial({vertexColors:true}):
        data.name==='glass'?new T.MeshPhongMaterial({transparent:true,opacity:.57,vertexColors:true}):wall;
      const obj=new T.Mesh(unpack(data),mat);
      obj.name='Mini World · '+p.name+' / '+(data.name||'精细建筑');
      obj.position.set(-ax,-2.953,-az);scene.add(obj);yield;
    }
    const columns=rows(db.columns);
    for(const [a,b,bits] of columns)masonry.set(key(a,b),bits);
    const {stairs,sides}=courts(p,scene);
    const walls=sides.length;
    yield* SB.districtMonuments(p,scene,sides);
    const furnish=yield* props(p,scene,solids);
    const stream=streets(p,map,scene);
    function occupied(x,z,r){
      for(let i=Math.floor((x-r-1.75)/16);i<=Math.floor((x+r+1.75)/16);i++)
        for(let j=Math.floor((z-r-1.75)/16);j<=Math.floor((z+r+1.75)/16);j++){
          const list=solids.get(key(i,j));
          if(list)for(const q of list)if(Math.abs(q.x-x)<q.w+r&&Math.abs(q.z-z)<q.d+r)return true;
        }
      return false;
    }
    const boundary=(x,z)=>Math.abs(x)>p.rx-6||z>p.south-6||z<6-p.north;
    function waterAt(x,z){
      return !boundary(x,z)&&map.water(x+ax,z+az);
    }
    function floor(x,z,r=.28){
      if(boundary(x,z))return .076;
      const u=x+ax,v=z+az;
      if(map.structure(u,v,r)||map.water(u,v)||occupied(x,z,r))return null;
      for(const [a,b,w,d] of sides)if(Math.abs(x-a)<w+r&&Math.abs(z-b)<d+r)return null;
      for(const [a,b,s] of stairs){
        if(Math.abs(x-a)>3.12)continue;
        const d=(z-b)*s;
        if(d<0||d>=9.18)continue;
        if(r>.4)return null;
        return 3.064-Math.floor(d/.51)/6;
      }
      let level=0;
      for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)for(let j=Math.floor(z-r);j<=Math.floor(z+r);j++){
        const bits=masonry.get(key(i,j))||0;
        if(!bits)continue;
        if(r>.4&&(bits&7))return null;
        let h=0;
        while(h<4&&bits&(1<<h))h++;
        if(h>3||bits&(3<<h))return null;
        level=Math.max(h,level);
      }
      return .05+level;
    }
    // Query local columns. A 6000 m wide district need not allocate a second
    // district-sized array just to keep the camera under a single gateway.
    function roofs(x,z,r,low){
      let high=0,ceiling=Infinity;
      const house=map.structure(x+ax,z+az,r);
      if(house)high=house.h+6;
      for(const [a,b,w,d] of db.reserved){
        if(Math.abs(a-x)>w/2+r||Math.abs(b-z)>d/2+r)continue;
        const shape=db.details.find(([,u,v])=>u===a&&v===b);
        high=Math.max(high,shape?.[5]||(p.id==='tokyo'?334:p.id==='washington'?170:56));
        if(low&&!shape&&p.id!=='tokyo'&&p.id!=='washington')ceiling=Math.min(ceiling,low<6?6:11);
      }
      if(!low&&occupied(x,z,r))high=Math.max(high,13);
      return low?ceiling:high;
    }
    return {scene,stops,spawn:db.entry,driveTo:SB.streetRoute(p,map,columns,solids,floor,sides.slice(walls)),floor,waterAt,roofs,cover:roofs,
      onRoad:(x,z,r)=>map.onRoad(x+ax,z+az,r),
      stream(x,z){stream(x,z);furnish(x,z);},
      dispose(){SB.disposeScene(scene);map.sceneryMaterial.dispose();}};
  }
  return {heritageSections,cityPlan,unpackSurvey:unpack,survey,streetTiles:streets};
})());
