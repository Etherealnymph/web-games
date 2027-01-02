'use strict';
// Campus Ride's native architecture and materials share Earth's camera, depth
// buffer and clock. Local coordinates keep window mouldings stable at 120° E.
Object.assign(SB,(()=>{
  const {T,V,clamp}=SB;
  const charts=new WeakMap(),downloads=new WeakMap();
  // Dynamic classic scripts keep local file://, HTTP and the single-file
  // build on one path. Only a real visit or a map selection needs these.
  function warmCampus(p){
    const db=p.campus;
    if(!db.detailFile||db.detail)return Promise.resolve(db.detail);
    if(!downloads.has(db)){
      const script=document.createElement('script');
      script.src=db.detailFile;
      downloads.set(db,new Promise(resolve=>{
        script.onload=script.onerror=()=>{
          script.remove();
          downloads.delete(db);
          if(!db.detail)console.warn('未载入校园细节，下次进入时重试',db.detailFile);
          resolve(db.detail);
        };
      }));
      document.head.appendChild(script);
    }
    return downloads.get(db);
  }
  const unpack=bytes=>SB.unzipSurvey(bytes);
  const decode=bytes=>JSON.parse(new TextDecoder().decode(unpack(bytes)));
  function campusChart(p){
    if(!charts.has(p))charts.set(p,decode(p.campus.chart));
    return charts.get(p);
  }
  function readRide(C,map){
    const {n,base,seconds,data}=map.motion,bytes=unpack(data);
    const path=Object.create(C.Path.prototype),frames=[],v=new Int32Array(18);
    for(let j=0;j<n;j++){
      for(let i=0;i<18;i++){
        const k=i*n*2+j;
        const d=(bytes[k]|bytes[k+n]<<8)<<16>>16;
        v[i]=i<4?v[i]+d:(v[i]+d)<<16>>16;
      }
      const track=new V(v[0]*.001+base[0],v[1]*.001+base[1],v[2]*.001+base[2]);
      const r=new V(v[4],v[5],v[6]).normalize(),up=new V(v[7],v[8],v[9]).normalize();
      const f=new V().crossVectors(r,up).normalize().multiplyScalar(map.flipped?1:-1);
      const p=new V(v[10],v[11],v[12]).multiplyScalar(.001).add(track);
      const q=new T.Quaternion(v[13],v[14],v[15],v[16]).normalize();
      frames.push({track,r,up,f,q,p,fov:v[17]/10000,t:j*seconds/(n-1),dist:v[3]/1000});
    }
    const rate=(n-1)/seconds;
    for(let i=0;i<n;i++){
      const first=Math.max(0,i-1),last=Math.min(i+1,n-1);
      frames[i].speed=(frames[last].dist-frames[first].dist)*rate/(last-first);
    }
    return Object.assign(path,{frames,duration:seconds,rate,closed:true,length:frames.at(-1).dist});
  }

  function hustGround(C,map){
    const [w0,h0,land0]=map.walk,mask=unpack(w0);
    const [x,z,,,k,w,h]=new Float32Array(mask.buffer,mask.byteOffset,8);
    const samples=unpack(h0),heights=new Int16Array(samples.buffer,samples.byteOffset,samples.length/2);
    const field=Object.assign(Object.create(C.Ground.prototype),{x,z,k,w,h,circles:new Set(),vals:mask.subarray(32),
      terrain:{height:heights,stride:w/2},
      level(u,v){
        const a=clamp((u-x)*k/2-.25,0,w/2-1.001),b=clamp((v-z)*k/2-.25,0,h/2-1.001);
        const i=(b|0)*w/2+(a|0),d=a%1,e=b%1;
        return ((heights[i]*(1-d)+heights[i+1]*d)*(1-e)+(heights[i+w/2]*(1-d)+heights[i+w/2+1]*d)*e)/16;
      }
    });
    const land=C.readLand(unpack(land0).buffer,field);
    const [m,l,content]=map.flora,extra=unpack(content);
    return {field,land,flora:new Float32Array(extra.buffer,extra.byteOffset,m*7),
      actor:new Float32Array(extra.buffer,extra.byteOffset+28*m,l*5)};
  }

  // The source tags and index order survive the spatial repack. Decoding
  // into the final buffers avoids uploading the distant half of HUST.
  function decodeMesh(world,page){
    const ref=page[4];
    const bytes=unpack(typeof ref==='number'?world.detail.pages[ref]:ref),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    let cursor=0;
    while(cursor<bytes.length){
      const n=v.getUint32(cursor,true),m=v.getUint32(cursor+4,true);
      const pos=new Float32Array(3*n),ink=new Uint8Array(n*4),indices=new Uint16Array(m);
      for(let k=0;k<3;k++){
        const low=v.getFloat32(cursor+8+k*4,true),step=v.getFloat32(cursor+20+k*4,true);
        const start=cursor+32+2*n*k;
        for(let j=0,last=0;j<n;j++){
          last=(last+bytes[start+j]+(bytes[start+j+n]<<8))&65535;
          pos[j*3+k]=low+last*step;
        }
      }
      for(let k=0;k<4;k++)for(let j=0;j<n;j++)ink[j*4+k]=bytes[cursor+32+n*(k+6)+j];
      const start=cursor+32+10*n;
      for(let j=0,last=0;j<m;j++){
        indices[j]=last=(last+bytes[start+j]+(bytes[start+j+m]<<8))&65535;
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(pos,3));
      g.setAttribute('ink',new T.BufferAttribute(ink,4,true));
      g.setIndex(new T.BufferAttribute(indices,1));
      world.add(g,page[3]===1?'water':'solid',[0,820,940,295,550][page[3]]);
      cursor=start+2*m;
    }
  }
  function materials(w,C,shaders){
    const {site,axis:[, ,angle],compact,limits,direction}=w;
    const rnd=C.rng(727),noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rnd()*256),256,256);
    noise.wrapT=noise.wrapS=T.RepeatWrapping;
    noise.generateMipmaps=true;noise.minFilter=T.LinearMipmapLinearFilter;
    noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
    const u=w.u;
    const params={
      now:0,sun:new V(...site.sun).normalize(),grit:noise,weather:new T.Vector4(0,0,0,0),
      lightPhase:new T.Vector2(),dawn:0,seasons:new T.Vector4(0,.16,.84,0),
      mist:site.mist||1,clearView:0,detailed:!compact,pass:0,waterHeight:0,
      occlusion:null,canopy:null,twigs:null,aoBounds:new T.Vector4(),
      lampMap:null,lampSpace:new T.Vector4(),castMap:null,mapBounds:new T.Vector4(),
      entrySlide:new T.Vector4(),lake:null,waterProject:new T.Matrix4(),mirrors:false,paneReflection:0,eyeLocal:new V(),
      earthAxis:new T.Vector4(w.axis[0],w.axis[1],Math.cos(angle),Math.sin(angle)),
      boundary:limits,apron:direction
    };
    for(const k in params)u[k]={value:params[k]};
    const make=(fragmentShader,defines={})=>new T.ShaderMaterial({vertexShader:shaders.vs,
      fragmentShader,defines,uniforms:u,side:T.DoubleSide});
    w.mat={solid:make(shaders.fs),leaf:make(shaders.fs,{GROVE:1}),
      branches:make(shaders.fs,{GROVE:1,BRANCHES:1}),water:make(shaders.waterFs)};
    if(site.rooms)w.mat.net=Object.assign(make(shaders.netFs),{transparent:true,depthWrite:false,forceSinglePass:true});
  }

  function* campusScene(p,scene,compact){
    const db=p.campus,[cx,cz,angle]=db.axis,cos=Math.cos(angle),sin=Math.sin(angle);
    const data=decode(db.source);
    const root=new T.Group(),labels=new T.Group();
    const [ax,az]=db.entry;
    const limits=new T.Vector4(p.rx-7,p.south-7,p.corner?.x-8||1e5,p.corner?.z-8||1e5);
    const direction=new T.Vector4(ax,az,db.east?1:0,db.east?0:1);
    const eye=new V(),grid=new Map(),cells=[],tiles=[],moving=[];
    const north=(x,z)=>sin*(x-cx)+cos*(z-cz);
    const east=(x,z)=>cos*(x-cx)-sin*(z-cz);
    const localX=(x,z)=>x*cos+z*sin+cx,localZ=(x,z)=>z*cos-x*sin+cz;
    function inside(x,z,r=0){
      return Math.abs(x)<limits.x-r&&Math.abs(z)<limits.y-r&&(x<limits.z-r||z<limits.w-r);
    }
    function lane(x,z,r){
      // On the school side the actual security gate narrows the opening.
      // Do not override the native step grid around the gatehouse.
      if(db.school&&z<az+17){
        const d=z-az;
        return d>=7.56&&Math.abs(x-ax)<Math.min(r,2.62+.194*(d-7.56));
      }
      return db.east?x>=ax-1&&Math.abs(z-az)<r:z>=az-1&&Math.abs(x-ax)<r;
    }
    const height=db.pages?0:.16;
    root.position.set(-cos*cx+sin*cz,height,-cos*cz-sin*cx);
    root.rotation.y=-angle;root.name='校园实景 · '+p.name;
    root.add(labels);scene.add(root);
    let C,path,forest,batch,time=0,disposed=false,onRide=false;
    const cell=(i,j)=>i*8192+j;
    const world={
      site:data.site,axis:db.axis,compact,limits,direction,unpack,decode,
      fetchDetail:warmCampus(p),get detail(){return db.detail;},
      school:db.school,items:[],level:compact?0:1,visible(){},
      cam:new T.PerspectiveCamera(),traveller:new V(),walkTime:0,
      scene:root,labels,u:{},animating:[],gl:{capabilities:{maxTextureSize:compact?768:1280}},
      surfaces(job){
        // Surface maps decode in parallel with landscaping. Aborting a
        // staged district must never resurrect a released texture array.
        job.then(tex=>{
          if(!tex)return;
          if(disposed){tex.dispose();return;}
          world.u.swatches.value=tex;world.u.ready.value=true;
        }).catch(err=>{if(!disposed)console.warn('校园纹理加载失败',err);});
      },
      includes:(x,z,r)=>inside(east(x,z),north(x,z),r),
      approach:(x,z,r)=>lane(east(x,z),north(x,z),r),
      buildable(a){
        const outer=a[0];
        for(let j=0;j<outer.length;j+=2){
          const x=east(outer[j],outer[j+1]),z=north(outer[j],outer[j+1]);
          if(!inside(x,z,1)||lane(x,z,6.6))return false;
        }
        return true;
      },
      lowerTrack(j){
        const u=Math.floor(j.x/13),v=Math.floor(j.z/13);
        for(let x=u-1;x<=u+1;x++)for(let z=v-1;z<=v+1;z++){
          const list=grid.get(cell(x,z));
          if(list)for(const a of list)if(a.y<j.y-2.65&&(a.x-j.x)**2+(a.z-j.z)**2<6.4)return true;
        }
        return false;
      },
      open(lib,shaders){
        C=lib;materials(world,C,shaders);
        path=world.path=readRide(C,db);
        for(const {track:v} of path.frames){
          const key=cell(Math.floor(v.x/13),Math.floor(v.z/13));
          if(!grid.has(key))grid.set(key,[]);
          grid.get(key).push(v);
        }
      },
      hust:lib=>hustGround(lib,db),
      add(g,kind='solid',range=825,group){
        const mesh=new T.Mesh(g,world.mat[kind]||world.mat.solid);
        mesh.userData.kind=kind;mesh.userData.group=group;
        if(kind==='walker'){
          mesh.visible=false;mesh.name='校园行人';root.add(mesh);return mesh;
        }
        if(group==='waterfowl'){
          moving.push(mesh);root.add(mesh);return mesh;
        }
        if(!g.boundingSphere)g.computeBoundingSphere();
        const {center:v,radius:r}=g.boundingSphere;
        if(!world.includes(v.x,v.z,-r)){g.dispose();return mesh;}
        if(group==='rail')range=Math.min(range,640);
        const item={mesh,x:v.x,z:v.z,r,range:Math.min(range*(compact?.58:.82),compact?485:780)};
        mesh.matrixAutoUpdate=false;mesh.visible=false;
        if(batch)batch.push(item);
        else cells.push(item);
        root.add(mesh);
        return mesh;
      },
      foothill(points,indices){
        const geometry=new T.BufferGeometry(),ink=new Uint8Array(points.length/3*4);
        for(let i=0;i<ink.length;i+=4){ink[i]=87;ink[i+1]=123;ink[i+2]=67;ink[i+3]=10;}
        geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
        geometry.setAttribute('ink',new T.BufferAttribute(ink,4,true));geometry.setIndex(indices);
        world.add(geometry,'solid',1430);
      },
      plant(grove){forest=grove;grove.B.flush();},
    };
    // The limits of a campus survey seldom reach the surrounding public
    // road. Continue the same tree species and keep the through lane clear.
    function boulevard(field){
      const length=db.east?p.rx-ax:p.south-az,treeRow=new Map();
      const along=(x,z)=>db.east?x-ax:z-az,across=(x,z)=>db.east?az-z:x-ax;
      const interval=12.5;
      for(const t of forest.trees){
        const u=east(t.x,t.z),v=north(t.x,t.z),d=along(u,v),s=across(u,v);
        if(d>0&&Math.abs(Math.abs(s)-8.84)<4.8)treeRow.set(Math.round(d/interval)*Math.sign(s),true);
      }
      const garden=new Set();
      for(let i=db.pages?5:3;i*interval<length-31;i++)for(const side of [-1,1]){
        if(treeRow.has(side*i))continue;
        const d=i*interval,s=side*8.84;
        const u=ax+(db.east?d:s),v=az+(db.east?-s:d),x=localX(u,v),z=localZ(u,v);
        if(!inside(u,v,4))continue;
        const index=field.index(x,z);
        const vacant=index<0||db.pages&&field.vals[index]===0;
        if(!vacant&&(field.vals[index]!==27||field.grid))continue;
        const base=vacant?.012:field.level(x,z);
        if(!Number.isFinite(base)||Math.abs(base)>.41)continue;
        if(forest.proximity(x,z)[0]<7.1)continue;
        const phase=i*17.83+side*9;
        const type=p.id==='zh1z'?11:i%6===1?2:db.pages?0:6;
        forest.trees.push({x,z,type,h:7.64+Math.cos(phase)*.86,w:.86,base:base-.06,
          yaw:phase,avenue:true,rich:true,dist:26});
        if(!vacant)field.stump(x,z,.45);
        garden.add(i*side);
      }
      return (x,z,r)=>{
        const s=across(x,z),d=along(x,z);
        if(d<0||Math.abs(Math.abs(s)-8.84)>r+.32)return false;
        const i=Math.round(d/interval);
        return garden.has(i*Math.sign(s))&&Math.hypot(Math.abs(s)-8.84,d-i*interval)<r+.32;
      };
    }
    let ready=false;
    function dispose(){
      if(disposed)return;
      disposed=world.cancelled=true;
      grid.clear();tiles.length=cells.length=moving.length=0;
      for(const {value} of Object.values(world.u))if(value?.isTexture)value.dispose();
      for(const mat of Object.values(world.mat||{}))mat.dispose();
      for(const mat of world.campusMaterials||[])mat.dispose();
      for(const m of world.items)if(m.isInstancedMesh)m.dispose();
      SB.disposeScene(scene);
    }
    try{
      const {field}=yield* SB.campusForge(p.id,world,data);
      const u=world.u,trees=forest.trees;
      const planted=boulevard(field);
      yield;
      u.canopy.value=C.crowns(world);
      yield;
      C.bakeGround(world,field,trees);
      yield;
      if(SB.solar.night>.01)world.lamps();
      yield;
      // Small projected canopies and wall shadows complement the native AO
      // bake. One map covers the whole campus and never needs a shadow pass.
      const size=compact?768:1280,res=Math.min(1.14,size/Math.max(field.w,field.h)*field.k);
      const mask=C.canvas(Math.ceil(field.w*res/field.k),Math.ceil(field.h*res/field.k));
      const c=mask.getContext('2d'),sun=u.sun.value;
      c.fillStyle='black';c.fillRect(0,0,mask.width,mask.height);
      c.setTransform(res,0,0,res,-field.x*res,-field.z*res);
      c.fillStyle='#8f8f8f';
      for(const [id,tag,,h,base,rings] of data.plan.blocks||[]){
        if(base>2||tag==='roof'||tag==='canopy'||!world.buildable(rings))continue;
        const a=rings[0];if(a.length<6)continue;
        const d=Math.min(h||9,40)*.63,dx=d*sun.x,dz=d*sun.z;
        c.beginPath();
        for(let i=0;i<a.length;i+=2)c.lineTo(a[i]-dx,a[i+1]-dz);
        c.closePath();c.fill();
        for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
          c.beginPath();c.moveTo(a[j],a[j+1]);c.lineTo(a[i],a[i+1]);c.lineTo(a[i]-dx,a[i+1]-dz);
          c.lineTo(a[j]-dx,a[j+1]-dz);c.closePath();c.fill();
        }
      }
      c.fillStyle='#737373';
      // Use exactly the original grove's trunk, crown, species and planting.
      // Small clusters are baked into meshes only when their terrain is near.
      const spans=new Map();
      for(let i=0;i<trees.length;i++){
        if(!(i%1350))yield;
        const tree=trees[i],{x,z,h,w}=tree;
        if(!world.includes(x,z,1)||world.approach(x,z,5.9))continue;
        if(h>2.6){
          c.beginPath();c.arc(x-h*sun.x*.56,z-h*sun.z*.56,h*.26*w,0,Math.PI*2);c.fill();
        }
        const a=Math.floor(x/82),b=Math.floor(z/82),key=cell(a,b);
        if(!spans.has(key))spans.set(key,{x:a*82+41,z:b*82+41,r:58,trees:[],range:compact?122:206,seed:key});
        spans.get(key).trees.push(tree);
      }
      forest.idx.clear();forest.outer=null;forest.occupied.clear();
      u.castMap.value=new T.CanvasTexture(mask);u.castMap.value.flipY=false;
      u.mapBounds.value.set(field.x,field.z,res/mask.width,res/mask.height);
      for(const item of spans.values())tiles.push(item);
      for(const page of db.pages||[]){
        const [x,z,r,k]=page;
        tiles.push({x,z,r,page,range:[0,660,785,274,438][k]*(compact?.71:1)});
      }
      yield;
      // The attraction's rail is ride-only in the original. A tile spans
      // about 105 m. Keep RailVista and the road network visible as usual.
      for(let i=0;i*.94<path.length;i+=112){
        const v=path.rail(Math.min(path.length,(i+56)*.94)).p;
        tiles.push({track:i,x:v.x,z:v.z,r:55,range:compact?120:195});
      }
      const driver=new C.Carriage(path);
      const ride={
        length:path.length,driver,
        stops:db.spots.map(([name,x,z,yaw,s,note],i)=>({name,x,z,yaw,s,note,id:p.id+'-'+i})),
        // Chapters are camera cues. A distant view across a lake is not
        // a platform. Snap the *stop*, never the passenger, onto dry land.
        platforms(floor){
          if(this.motion)return;
          const candidates=[];
          for(const {track:v,dist:d} of path.frames){
            if(candidates.length&&d-candidates.at(-1).s<1.1)continue;
            const x=east(v.x,v.z),z=north(v.x,v.z);
            if(!inside(x,z,2)||floor(x,z,.48)==null)continue;
            candidates.push({x,z,s:d});
          }
          const length=path.length,used=[];
          const arc=(a,b)=>Math.min(Math.abs(a-b),length-Math.abs(a-b));
          for(const stop of this.stops){
            let cost=Infinity,landing;
            for(const c of candidates){
              const d=Math.hypot(c.x-stop.x,c.z-stop.z);
              const score=d+arc(c.s,stop.s)*.025;
              if(score>=cost||used.some(s=>arc(c.s,s)<12))continue;
              landing=c;cost=score;
            }
            if(!landing)throw Error('校园轨道没有可用站位 '+stop.name);
            stop.spot={x:stop.x,z:stop.z};
            stop.gap=Math.hypot(stop.x-landing.x,stop.z-landing.z);
            if(stop.gap>6)stop.yaw=Math.atan2(landing.x-stop.x,landing.z-stop.z);
            Object.assign(stop,landing);used.push(stop.s);
          }
          const motion=this.motion=new C.TourMotion(driver,this.stops.map(stop=>[stop.name,driver.timeAt(stop.s)]));
          motion.stops.sort((a,b)=>a.d-b.d);
        },
        curve:{getPointAt(f){
          const v=path.rail(f*path.length).p;
          return v.set(east(v.x,v.z),v.y+height,north(v.x,v.z));
        }},
        pose(d,camera=0){
          const t=driver.timeAt(d),{p:v,q,fov}=driver.pose(t,camera);
          const e=new T.Euler().setFromQuaternion(q,'YXZ');
          return {x:east(v.x,v.z),y:v.y+height,z:north(v.x,v.z),yaw:e.y-angle,pitch:e.x,
            roll:clamp(e.z,-.45,.45),fov};
        },
        points:[]
      };
      const atlas=campusChart(p);
      for(let i=0;i<atlas.tour.length;i+=3)ride.points.push({x:p.x+atlas.tour[i],z:p.z+atlas.tour[i+2]});
      const native={field,inside,localX,localZ,east,north,height,lane,root,world,trees,atlas,cells,planted};
      const turn=root.quaternion.clone().invert();
      let lastX=NaN,lastZ=NaN,nextTile=0;
      // Re-evaluate the queue even if the player is standing still.
      if(db.pages&&!db.detail)world.fetchDetail.then(()=>{lastX=NaN;});
      const pending=[];
      function updateItem(item){
        const {mesh,x,z,r,range}=item;
        const d=(x-eye.x)**2+(z-eye.z)**2;
        mesh.visible=d<(range+r)**2;
        const detail=mesh.userData.detail;
        if(mesh.visible&&detail)mesh.geometry.setDrawRange(0,detail[d>(compact?104:173)**2?0:d>81**2||compact?1:2]);
      }
      function load(t){
        batch=t.items=[];
        if(t.track!=null)world.tracks(t.track,t.track+112);
        else if(t.page)decodeMesh(world,t.page);
        else{
          const g=Object.create(forest);
          g.trees=t.trees;g.B=new C.Draw(world);g.rnd=C.rng(6341+t.seed);
          g.drawTile();
        }
        batch=null;
      }
      function paint(camera){
        const x=camera.position.x-p.x,z=camera.position.z-p.z;
        eye.set(localX(x,z),camera.position.y-height,localZ(x,z));
        u.eyeLocal.value.copy(eye);u.now.value=time;
        if(world.cam){
          const cam=world.cam;
          cam.position.copy(eye);
          cam.quaternion.copy(camera.quaternion).premultiply(turn);
          cam.aspect=camera.aspect;cam.projectionMatrix.copy(camera.projectionMatrix);
          cam.updateMatrixWorld(true);
          if(world.school)world.visible(cam,0,800,onRide);
        }
        u.clearView.value=T.MathUtils.smoothstep(eye.y,6,85);
        const {night,hour,elevation}=SB.solar;
        const sunset=(1-night)*(1-T.MathUtils.smoothstep(elevation,.05,.47));
        u.lightPhase.value.set(hour>=12?sunset:0,night);u.dawn.value=hour<12?sunset:0;
        if(night>.01&&world.lamps&&!u.lampMap.value)world.lamps();
        for(const ob of moving)ob.visible=Math.hypot(ob.userData.x-eye.x,ob.userData.z-eye.z)<178;
        for(const animate of world.animating)animate(eye,time);
        const changed=!Number.isFinite(lastX)||Math.hypot(eye.x-lastX,eye.z-lastZ)>5.25;
        if(changed){
          lastX=eye.x;lastZ=eye.z;
          pending.length=nextTile=0;
          for(const m of cells)updateItem(m);
          for(const t of tiles){
            t.distance=t.track!=null&&!onRide?Infinity:Math.hypot(t.x-eye.x,t.z-eye.z)-t.r;
            if(!t.items){
              if(t.distance<t.range&&(db.detail||typeof t.page?.[4]!=='number'))pending.push(t);
              continue;
            }
            if(t.distance>t.range+105){
              for(const {mesh} of t.items){root.remove(mesh);mesh.geometry.dispose();}
              t.items=null;
            }else for(const m of t.items)updateItem(m);
          }
          pending.sort((a,b)=>a.distance+(a.page?0:39)-b.distance-(b.page?0:39));
        }
        if(nextTile===pending.length)return;
        const start=performance.now();
        while(nextTile<pending.length){
          const t=pending[nextTile++];
          load(t);for(const item of t.items)updateItem(item);
          if(t.distance>18&&performance.now()-start>(compact?2.8:4.75))break;
        }
      }
      function animateSite(seconds,riding=false,feet,mode){
        world.walkTime+=(seconds-time)*Number(config.people);
        time=seconds;
        world.riding=riding;world.driving=mode==='car';world.airborne=mode==='plane';
        if(feet){
          const x=feet.x-p.x,z=feet.z-p.z;
          world.traveller.set(localX(x,z),feet.y-height,localZ(x,z));
        }
        if(u.openGate&&feet){
          const d=Math.hypot(feet.x-p.x-ax,feet.z-p.z-az-6);
          u.openGate.value=1-T.MathUtils.smoothstep(d,12,34);
        }
        if(riding!==onRide){onRide=riding;lastX=NaN;}
      }
      ready=true;
      return {scene,ride,stops:ride.stops,native,paint,animateSite,dispose,spawn:p.entry};
    }finally{
      if(!ready)dispose();
    }
  }
  return {campusChart,campusScene,warmCampus};
})());
