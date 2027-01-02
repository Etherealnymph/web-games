'use strict';
// One minute of local solar time per second of play. Meridian crossings remain
// continuous, including in fast flight. Dialogs and the map pause this clock.
Object.assign(SB,(()=>{
  const {T,V,earthGeo:G}=SB,day=h=>((h%24)+24)%24;
  const clock=h=>{
    const mins=Math.floor(day(h)*60);
    return [Math.floor(mins/60),mins%60].map(k=>String(k).padStart(2,'0')).join(':');
  };
  const meridian=p=>G.wrap(p.x)/(G.scale*15);
  let utc=1.25,offset=0;
  const solar={
    get utc(){return utc;},set utc(h){utc=day(h);},
    get hour(){return day(utc+offset);},set hour(h){utc=day(h-offset);},
    advance(dt){utc=day(utc+dt/60);},
    locate(feet){offset=meridian(feet);},
    get text(){return clock(utc+offset);},
    timeAt(p){return clock(utc+meridian(p));},
    // The simulator permits setting local time from a cab. Project that
    // same noon meridian onto the rotating Earth, also after a saved trip.
    illuminate(spin,light){
      const angle=spin+(12-utc)*Math.PI/12;
      light.set(Math.sin(angle),0,Math.cos(angle));
    },
    get elevation(){return -Math.cos(this.hour*Math.PI/12);},
    get night(){return 1-T.MathUtils.smoothstep(this.elevation,-.22,.15);}
  };

  // Cluster sub-pixel details on the original articulated mesh. Preserve
  // material boundaries and the joints used by the source walk cycle.
  function distantPart(g){
    const {position:p,color:c}=g.attributes,lookup=new Map(),id=new Uint16Array(p.count);
    const positions=[],colors=[],faces=[],idx=g.index.array,weight=[];
    const q=x=>Math.round(x*17);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const r=c.getX(i),a=c.getY(i),b=c.getZ(i);
      const key=(q(x)*256*256+q(y)*256+q(z))*32768+Math.floor(r*24)*1024+Math.floor(a*24)*32+Math.floor(b*24);
      let j=lookup.get(key);
      if(j==null){
        j=weight.length;lookup.set(key,j);positions.push(x,y,z);weight.push(1);colors.push(r,a,b);
      }else{
        const w=++weight[j],v=j*3;
        positions[v]+=(x-positions[v])/w;positions[v+1]+=(y-positions[v+1])/w;positions[v+2]+=(z-positions[v+2])/w;
      }
      id[i]=j;
    }
    for(let i=0;i<idx.length;i+=3){
      const a=id[idx[i]],b=id[idx[i+1]],c=id[idx[i+2]];
      if(a!==b&&a!==c&&b!==c)faces.push(a,b,c);
    }
    const part=new T.BufferGeometry();
    part.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    part.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    part.setIndex(faces);part.computeVertexNormals();
    return part;
  }
  // One copy of the original Emberfall civilian rig per wardrobe. Limbs and
  // bodies share instanced draw calls, but each walker keeps an independent gait.
  function pedestrians(scene,compact){
    const {Ember:E,Isles:I}=SB.games;
    const layer=new T.Group(),rigs=[],count=compact?16:36,out=new V();
    layer.name='街区行人';scene.add(layer);
    let paths=[],district=null,anchor=null,phase=0,ready=false;
    // A single instanced contact pass keeps feet grounded on roads and stairs.
    const discs=new T.InstancedMesh(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({transparent:true,opacity:.26,color:0x1b2740,depthWrite:false}),count);
    discs.instanceMatrix.setUsage(T.DynamicDrawUsage);discs.frustumCulled=false;
    const shadow=new T.Matrix4(),view=new T.Matrix4(),lens=new T.Frustum(),probe=new T.Sphere(new V(),1.19);
    layer.add(discs);
    function makeRigs(){
      const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      for(let i=0;i<6;i++){
        const actor=E.figure(0,i),parts=[];
        actor.traverse(o=>{
          if(!o.isMesh)return;
          const levels=[o.geometry,distantPart(o.geometry)].map(geometry=>{
            const copies=new T.InstancedMesh(geometry,material,Math.ceil(count/6));
            copies.frustumCulled=false;copies.count=0;copies.visible=false;
            copies.instanceMatrix.setUsage(T.DynamicDrawUsage);
            layer.add(copies);return copies;
          });
          parts.push({o,levels,joint:o.userData.joint});
        });
        rigs.push({actor,parts,scale:actor.scale.x});
      }
      ready=true;
    }
    function lay(p,map,local){
      district=p;anchor=local.clone();paths=[];layer.position.set(p.x,0,p.z);
      const rnd=SB.R((p.order+1)*98411+Math.round(local.x/60)*517+Math.round(local.z/60));
      const rail=p.kind==='rail',airport=p.kind==='air',city=!!p.city;
      const n=map.native?.world.pedestrians?Math.round(count*.53):rail||airport||city||p.campus||p.monument?count:p.id==='home'?Math.min(18,count):Math.ceil(count*.63);
      const span=p.span&&Math.abs(local.z)<1367;
      const rampart=p.monument?.key==='PEK'&&Math.abs(local.x)<122&&Math.abs(local.z-SB.wallBend(local.x))<4;
      const sydney=p.monument?.key==='SYD',bridge=sydney&&SB.harbourDeck(local.x,local.z);
      const london=p.inset||p.outer,thames=london&&SB.londonBridge.at(p,local.x,local.z,16);
      const lanes=p.monument&&!p.span&&(p.accessLanes??=SB.sightLanes(p));
      const inPark=(x,z)=>{
        if(Math.abs(x)>p.rx-7||z<7-p.north||z>p.south-7)return false;
        if(rail&&z>=39.5){
          const u=Math.abs(x);
          if(u<5.14||u>11.22&&u<57&&z<62)return false;
        }
        if(airport&&(x< -39||Math.abs(z-12)<10&&x< -6||Math.hypot(x,z-30)<5.35))return false;
        if(p.span&&Math.abs(z)<1367&&(Math.abs(x)<10.4||Math.abs(x)>12.6))return false;
        if(lanes&&SB.onLane(lanes,x,z,5.12))return false;
        if(map.sidewalk&&!map.sidewalk(x,z)&&map.onRoad(x,z,-.48))return false;
        if(london){
          const bridge=SB.londonBridge.at(p,x,z,2);
          if(bridge&&Math.abs(bridge.side)<9.69)return false;
          if(bridge&&Math.abs(bridge.side)>12.33)return false;
        }
        if(sydney){
          if(SB.quayRoad(x,z,.18))return false;
          const deck=SB.harbourDeck(x,z);
          if(deck&&deck.v<14.15&&deck.v> -22)return false;
        }
        if(p.launch&&Math.hypot(x-p.launch.x,z-p.launch.z)<35)return false;
        if(Math.abs(x-p.entry[0])<3.5&&z>p.entry[1]-1)return false;
        if(city&&Math.abs(z-p.entry[1])<3.7)return false;
        if(Math.hypot(x-local.x,z-local.z)<3.1)return false;
        if(p.id==='home')return map.clear(x,z,.42,true)?.04:false;
        const y=map.floor(x,z,.42);
        if(y==null||y<-.15||map.waterAt?.(x,z))return false;
        if(map.floors?.whenNear({x:p.x+x,y,z:p.z+z}))return false;
        return y;
      };
      for(let attempt=0;attempt<n*12&&paths.length<n;attempt++){
        const i=paths.length,side=attempt%2?1:-1;
        let x=local.x+side*(3.3+rnd()*48),z=local.z+(rnd()-.52)*68;
        let yaw=Math.floor(4*rnd())*Math.PI/2;
        if(attempt<n*3){
          if(i%3!==2){
            x=local.x+side*(4.2+rnd()*6.1);z=local.z+(rnd()-.58)*42;
            yaw=rnd()>.5?Math.PI:0;
          }else{z=local.z+side*(4.3+rnd()*9);yaw=side*Math.PI/2;}
        }
        if(rail&&local.z>16&&i<Math.ceil(n*.56)&&attempt<5*n){
          x=side*(5.59+rnd()*4.16);z=local.z+(rnd()-.57)*78;
          yaw=side>0?0:Math.PI;
        }
        // The Golden Gate deck has two narrow pavements. Keep walkers
        // moving along the railings instead of crossing both car lanes.
        if(p.id==='earth'&&local.z>p.entry[1]-22&&i<10&&attempt<4*n){
          x=side*(4.14+rnd()*.74);z=local.z+(rnd()-.51)*52;yaw=side>0?0:Math.PI;
        }
        if(span&&i<Math.min(12,n)&&attempt<n*3){
          x=side*(10.71+rnd()*1.31);z=local.z+(rnd()-.5)*110;
          yaw=side>0?Math.PI:0;
        }
        if(rampart&&i<12&&attempt<n*5){
          x=SB.clamp(local.x+(rnd()-.5)*116,-119,119);
          z=SB.wallBend(x)+side*(.79+rnd()*.86);
          yaw=-Math.atan2(1,(SB.wallBend(x+1)-SB.wallBend(x-1))*.5)+(side>0?0:Math.PI);
        }
        if(bridge&&i<Math.min(15,n)&&attempt<n*4){
          const along=bridge.s+(rnd()-.5)*108;
          const q=SB.harbourPoint(along,Math.abs(Math.abs(along)-296)<19?14.83:18+rnd()*2.16);
          x=q.x;z=q.z;yaw=q.yaw+(side>0?0:Math.PI);
        }
        if(thames&&i<Math.min(12,n)&&attempt<n*4){
          const u=thames.x+(rnd()-.5)*124,a=p.outer||p;
          x=u+a.x-p.x;z=SB.londonBridge.z(u)+a.z-p.z+side*(10.04+rnd()*1.88);
          yaw=-Math.atan2(1,13/398)+(side>0?0:Math.PI);
        }
        if(p.monument?.key==='PEK'&&Math.abs(z-SB.wallBend(x))<4.5&&(!rampart||i>=12||attempt>=n*5))continue;
        if(paths.some(q=>Math.hypot(q.x-x,q.z-z)<2.2))continue;
        const y=inPark(x,z);
        if(y===false)continue;
        const dx=-Math.sin(yaw),dz=-Math.cos(yaw),h=[y];
        const length=6+Math.floor(15*rnd());
        for(let m=1;m<=length;m++){
          const a=x+dx*m,b=z+dz*m,top=inPark(a,b);
          if(top===false||Math.abs(top-h.at(-1))>.18)break;
          h.push(top);
        }
        if(h.length<4&&attempt<n*5)continue;
        const limit=h.length-1;
        paths.push({x,y,z,h,limit,dx,dz,yaw,rate:.8+rnd()*.76,phase:rnd()*(limit+1)*2,
          scale:.92+rnd()*.13,rig:i%6});
      }
    }
    // Separate walking lanes leave the centre of the boarding ramp free.
    // Keep the same people in view while the player steps off the boat.
    function pierWalk(q){
      paths=[];district=q;anchor=null;layer.position.set(q.x,0,q.z);
      const rng=SB.R(Math.round(q.x)^Math.round(q.z));
      const rows=Math.min(5,Math.max(1,Math.floor((q.d-q.depth)/17)));
      for(let i=0;i<rows;i++)for(const side of [-1,1]){
        const span=(q.d-q.depth-6)/rows;
        const dist=q.depth+3+span*i,t=side*(1.13+rng()*.22);
        const x=dist*q.ux+t*q.uz,z=dist*q.uz-t*q.ux,limit=Math.floor(span-2);
        if(limit<3)continue;
        paths.push({x,z,h:new Array(limit+1).fill(.156),limit,dx:q.ux,dz:q.uz,
          yaw:Math.atan2(-q.ux,-q.uz),rate:.77+rng()*.56,phase:rng()*2*limit,
          scale:.94+rng()*.12,rig:paths.length%6});
      }
    }
    function frame(site,feet,mode,speed,dt,camera,docks){
      let p=site?.p;
      if(!p&&docks?.size&&(mode==='ship'||mode==='walk'||mode==='car')){
        let best=115;
        for(const q of docks.keys()){
          const d=Math.hypot(feet.x-q.x-q.ux*q.d*.5,feet.z-q.z-q.uz*q.d*.5);
          if(d<best){best=d;p=q;}
        }
      }
      const dock=p&&!site;
      layer.visible=!!p&&mode!=='plane'&&mode!=='boat'&&(mode!=='ship'||dock||p.monument&&feet.y<1&&site.map.waterAt)&&mode!=='train'&&
        p.track==null&&!p.scroll&&!p.zone&&!p.yards&&!['chip','wafer','signal','field','front'].includes(p.kind);
      if(!layer.visible)return;
      if(dock&&district!==p)pierWalk(p);
      const local=out.copy(feet).sub(dock?layer.position:site.root.position);
      // Passengers can still see the visitors on the quay and the bridge.
      // Skip the entire crowd update when the launch is out on open water.
      if(!dock&&mode==='ship'&&site.map.waterAt(local.x,local.z)){
        let coast=false;
        for(let k=0;k<12&&!coast;k++)
          coast=!site.map.waterAt(local.x+Math.sin(k*.523599)*49,local.z+Math.cos(k*.523599)*49);
        if(!coast){layer.visible=false;return;}
      }
      if(!ready)makeRigs();
      if(!dock&&(district!==p||Math.hypot(local.x-anchor.x,local.z-anchor.z)>55))lay(p,site.map,local);
      phase+=dt*Number(config.people);
      camera.updateMatrixWorld();
      lens.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for(const rig of rigs)for(const {levels} of rig.parts)for(const copies of levels)copies.count=0;
      discs.count=0;
      const n=Math.round(paths.length*(1-solar.night*.45));
      layer.userData.residents=n;
      for(let k=0;k<n;k++){
        const a=paths[k],{actor,parts,scale}=rigs[a.rig],length=a.limit;
        const clock=(phase*a.rate+a.phase)%((length+1)*2),reverse=clock>=length+1;
        const at=reverse?clock-length-1:clock,u=reverse?Math.max(0,length-at):Math.min(at,length);
        const j=Math.floor(u),f=u-j;
        const x=a.x+u*a.dx,z=a.z+u*a.dz,y=a.h[j]+((a.h[j+1]??a.h[j])-a.h[j])*f;
        const range=Math.hypot(local.x-x,local.z-z);
        if(range>85)continue;
        probe.center.set(p.x+x,y+.91,p.z+z);
        if(!lens.intersectsSphere(probe))continue;
        const level=probe.center.distanceToSquared(camera.position)<(compact?56:111)?0:1;
        const walking=at<length&&length>1;
        const limb=walking?Math.sin(u*4.84):0;
        actor.scale.setScalar(scale*a.scale);
        actor.rotation.y=a.yaw+(reverse?Math.PI:0)+Math.PI*T.MathUtils.smoothstep(at,length,length+1);
        actor.position.set(x,y+.022+Math.abs(limb)*.018,z);
        // Give passing travellers room without forcing them to brake for a crowd.
        if(range<(mode==='car'?5:1.15)){
          const away=mode==='car'?3.15:1.05;
          const dist=Math.max(.01,range),move=Math.max(0,away-range);
          if(move){
            const u=x+(x-local.x)/dist*move,v=z+(z-local.z)/dist*move;
            const height=dock?(SB.waterways.pier(p.x+u,p.z+v,-.47)?.156:null):p.id==='home'?(site.map.clear(u,v,.42,true)?.04:null):site.map.floor(u,v,.42);
            if(height==null||Math.abs(height-y)>.49||range<.02)continue;
            actor.position.set(u,height+.024,v);
          }
        }
        for(const {o,joint} of parts)if(joint)o.rotation.x=I.pose(joint,(reverse?-u:u)*4.84,walking?.85:0);
        actor.updateMatrixWorld(true);
        const pos=actor.position;
        shadow.makeScale(.41*a.scale,1,.31*a.scale).setPosition(pos.x,y+.022,pos.z);
        discs.setMatrixAt(discs.count++,shadow);
        for(const {o,levels} of parts){
          const copies=levels[level];
          copies.setMatrixAt(copies.count++,o.matrixWorld);
        }
      }
      discs.visible=!!discs.count;
      if(discs.count)discs.instanceMatrix.needsUpdate=true;
      for(const rig of rigs)for(const {levels} of rig.parts)for(const copies of levels){
        copies.visible=!!copies.count;if(copies.count)copies.instanceMatrix.needsUpdate=true;
      }
    }
    return {frame,dispose(){scene.remove(layer);SB.disposeScene(layer);paths=[];rigs.length=0;}};
  }
  return {solar,pedestrians};
})());
