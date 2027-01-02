'use strict';
Object.assign(SB,(()=>{
  const {T,V,models:{town,ink,notesByRiver,Tide},clamp}=SB;
  function bay(){
    const scene=new T.Scene(),world=town.createWorld(scene);
    scene.traverse(m=>{if(m.isLight)m.intensity/=Math.PI;});
    function floor(x,z,r){
      const y=world.floorAt(x,z);
      return world.blocked(x,z,r,y)?null:y;
    }
    // The original harbour is 4.56 m below the river outside. Connect
    // both ends with a short sloping water surface using its own shader.
    const ocean=scene.children.find(m=>m.isMesh&&m.geometry.parameters?.width===3200);
    if(ocean){
      const geo=new T.PlaneGeometry(108,790,1,158),points=geo.attributes.position;
      for(let i=0;i<points.count;i++)points.setZ(i,SB.bayLevel(-points.getY(i))+4.85);
      geo.computeVertexNormals();ocean.geometry.dispose();ocean.geometry=geo;
    }
    const waterAt=(x,z,under)=>Math.abs(x)<52&&(Math.abs(z-town.bridge)>10||
      under&&Math.abs(Math.abs(x)-31)>2.95);
    return {scene,waterAt,stops:town.landmarks.map(p=>({...p,
      name:p.id==='spire'?'云台塔下':p.name,
      yaw:({post:2.04,garden:1.05,bridge:-Math.PI/2,spire:-Math.PI/2})[p.id],
      pitch:p.id==='spire'?.62:0})),spawn:[town.spawn.x,town.spawn.z],yaw:town.spawn.yaw,floor,
      update:(t,cam)=>world.update(t,cam,false),dispose:()=>SB.disposeScene(scene)};
  }
  // The original mountain silhouettes, riverbanks and water were built to fill the
  // entire horizon. Taper the outer slopes and cut a pass for the western road.
  function fitScroll(scene,config){
    const {x,z}=ink.boundsFor(config),w=x+20,h=z+26;
    const leaves=new Map();
    scene.traverse(m=>{
      const g=m.geometry;
      if(!g)return;
      if(m.isInstancedMesh){
        // Foliage made up most of the original scroll's triangles at driving distance.
        if(g.type==='SphereGeometry'&&m.count>600&&g.parameters.widthSegments>7){
          if(!leaves.has(g))leaves.set(g,new T.SphereGeometry(1,7,5));
          m.geometry=leaves.get(g);
        }
        return;
      }
      if(g.type==='PlaneGeometry'&&g.parameters.height>1000){
        if(g.parameters.width>1000)m.scale.set(2*w/g.parameters.width,2*h/g.parameters.height,1);
        else{
          const pos=g.attributes.position;
          for(let j=0;j<pos.count;j++)pos.setY(j,clamp(pos.getY(j),-h,h));
        }
      }
      if(g.type!=='BufferGeometry')return;
      g.computeBoundingBox();
      const box=g.boundingBox,pos=g.attributes.position;
      if(box.min.z>-h&&box.max.z<h&&box.min.x>-w&&box.max.x<w)return;
      for(let j=0;j<pos.count;j++){
        const u=pos.getX(j),v=pos.getZ(j);
        pos.setX(j,clamp(u,-w,w));pos.setZ(j,clamp(v,-h,h));
      }
      g.computeBoundingBox();g.computeBoundingSphere();g.computeVertexNormals();
    });
    return ()=>leaves.forEach(geo=>geo.dispose());
  }
  function painting(config){
    const world=ink.buildScroll(config,notesByRiver(config,ink.riverCenter,ink.riverWidth));
    world.boat.visible=false;world.light(0);
    const release=fitScroll(world.scene,config),place=SB.earthIndex.get(config.id);
    const rail=new SB.models.Rail(config,world),track=rail.route;
    rail.show(true);
    // Route samples are the original eye positions. The carriage rides 1.63 m below them.
    const curve={getPointAt(u){
      const {point}=track.sample(track.driver.timeAt(u*track.length));
      point.y-=1.63;return point;
    }};
    const points=[],steps=Math.ceil(track.length/3);
    for(let j=0;j<=steps;j++){
      const v=curve.getPointAt((j%steps)/steps);
      points.push({x:place.x+v.x,z:place.z+v.z});
    }
    world.scene.traverse(m=>{if(m.isLight)m.intensity/=Math.PI;});
    const bound=ink.boundsFor(config),z0=config.crossing,x0=ink.riverCenter(config,z0);
    function floor(x,z,r){
      if(Math.abs(x)>bound.x-r||Math.abs(z)>bound.z-r)return null;
      const y=ink.groundAt(config,x,z);
      if(y===null)return null;
      const onBridge=ink.bridgeY(config,x,z)!==null;
      if(onBridge&&Math.abs(z-z0)>(config.id==='luoshen'?1.52:3.35)-r)return null;
      if(!onBridge&&Math.abs(x-ink.riverCenter(config,z))<ink.riverWidth(config,z)+r)return null;
      const pass=x<0&&Math.abs(z-z0)<6-r;
      if(!pass&&!onBridge&&config.id!=='qingming'){
        const h=world.terrain;
        if(Math.hypot(h(x-.33,z)-h(x+.33,z),h(x,z-.33)-h(x,z+.33))>.58)return null;
      }
      if(world.solids.some(o=>y<o.h&&Math.abs(o.x-x)<o.w/2+r&&Math.abs(o.z-z)<o.d/2+r))return null;
      return world.pedestrianBlocked(x,y,z,r)?null:y;
    }
    const stops=rail.stops.map(q=>{
      const [x,z,u,v,pitch]=q.pose;
      return {id:q.id,name:q.name,x,z,yaw:Math.atan2(x-u,z-v),pitch,s:track.driver.distance(q.t)};
    });
    const ride={length:track.length,curve,points,stops,rail};
    const waterAt=(x,z,under)=>{
      const d=Math.abs(x-ink.riverCenter(config,z)),gap=ink.riverWidth(config,z)-d;
      if(gap<1.2)return false;
      const bridge=ink.bridgeY(config,x,z);
      return bridge==null||under&&bridge>1.84;
    };
    return {scene:world.scene,stops,ride,waterAt,rooms:world.rooms,docks:world.docks,ferry:world.boat,
      spawn:[x0-ink.riverWidth(config,z0)*.78,z0],yaw:-Math.PI/2,floor,
      update(t,cam,feet){
        cam.updateMatrixWorld();
        world.animate(t,false,world.boat.visible?world.boat:null,cam.position,feet,cam);
      },
      dispose(){release();world.dispose();}};
  }

  // The shore, bridge, shader inputs and boat all use Tide Rush's metre coordinates.
  function cruise(id){
    const scene=new T.Scene(),path=Tide.course(id),u=Tide.uniforms();
    Tide.lighting(u,path);
    const world=Tide.build(scene,u,path),boat=Tide.boat(u),wake=Tide.wake(u,true);
    const geo=new T.PlaneGeometry(1,1,90,138),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const f=.5-p.getY(i);p.setXYZ(i,p.getX(i)*(144+1500*f**3),0,21-f*54-1600*f**4);
    }
    const sea=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,vertexShader:Tide.shaders.seaVertex,
      fragmentShader:Tide.shaders.seaFragment,side:T.DoubleSide}));
    sea.frustumCulled=false;
    scene.add(sea,boat.root,wake.root);
    const mirror=new T.PerspectiveCamera(),flip=new T.Matrix4().makeScale(1,-1,1);
    const reflection=new T.WebGLRenderTarget(480,270);
    u.reflection.value=reflection.texture;
    const floor=(x,z,r)=>z>0||z< -path.length||Math.abs(x-path.center(-z))>path.width(-z)-11-r?null:0;
    let throttle=0,race=null,props=null,jetTime=0;
    const racers=[];
    // Construct the other hulls once, only when a race is requested.
    function begin(at){
      if(!props){
        props=Tide.courseProps(path,world);
        for(const [i,color] of [0x76e4d3,0x3780ff,0xffc13b,0xcf6bff,0xe44f3d].entries()){
          const other=Tide.boat(u,color,['38','19','65','34','11'][i],false),foam=Tide.wake(u,false);
          racers.push({other,foam});scene.add(other.root,foam.root);
        }
      }
      race=SB.games.Tide.start(path);throttle=jetTime=0;
      const offset=clamp(at,0,path.length-1);
      // Landing halfway up the fjord starts a sprint from that spot.
      for(const b of [race.player,...race.rivals])b.s+=offset;
      race.gate=path.gates.filter(a=>a.s<offset).length;
      race.nextRamp=path.ramps.filter(a=>a.s<offset).length;
      race.start=offset;race.first=race.gate;
    }
    function stop(){
      race=null;throttle=jetTime=0;props?.update(0,false,0);
      racers.forEach(({other,foam})=>{other.root.visible=foam.root.visible=false;});
    }
    function paintRacer(b,body,spray,time,lift=0){
      const angle=-Math.atan(path.slope(b.s)+b.side/Math.max(b.speed,17));
      body.root.position.set(path.center(b.s)+b.x,b.h+lift+.05+Math.sin(time*3.7)*.05,-b.s);
      body.root.rotation.set(.024+.001*b.speed+(b.h>.1?b.up*.018:0)+lift*.062,angle,
        b.roll+(b.spin||0)+.025*Math.cos(time*2.3),'YXZ');
      for(const jet of body.jets){
        jet.visible=!!b.boost;jet.scale.y=1.2+Math.sin(time*34)*.33;
      }
      spray.root.position.set(body.root.position.x,0,-b.s);spray.root.rotation.y=angle;
      spray.root.visible=b.speed>1&&b.h<1.83&&lift<1.1;
      spray.uniforms.speed.value=Math.min(1,b.speed/24);
      spray.uniforms.bend.value=b.side*.041;spray.uniforms.power.value=b.boost?1:0;
    }
    const direction=new V();
    function steer(feet,turn,fly,dt,boost,brake){
      if(race){
        let time=dt;
        while(time>0&&!race.done){
          const h=Math.min(time,1/90);time-=h;
          SB.games.Tide.step(race,{steer:turn,gas:fly>0,boost:boost||jetTime>0,brake:brake||fly<-.3},h);
          jetTime=Math.max(0,jetTime-h);
        }
        const b=race.player;
        feet.set(path.center(b.s)+b.x,b.h,-b.s);
        return;
      }
      throttle=Tide.damp(throttle,clamp(fly,-.45,1)*6,2.6,dt);
      direction.set(path.slope(-feet.z)*throttle+3*turn,0,-throttle).clampLength(0,6);
      const z=clamp(feet.z+direction.z*dt,-path.length,0);
      const width=path.width(-z)-11.5,center=path.center(-z);
      const x=clamp(feet.x+direction.x*dt,center-width,center+width);
      const delta=direction.set(x-feet.x,0,z-feet.z).clampLength(0,6*dt);
      if(floor(feet.x+delta.x,feet.z+delta.z,.3)!==null)feet.add(delta);
    }
    function update(t,cam,feet,yaw,pitch,speed){
      const {x,z}=feet,s=-z,a=-Math.atan(path.slope(s));
      u.time.value=t;world.update(s,t);sea.position.set(path.center(s),0,z);
      if(race){
        const b=race.player,ramp=path.ramps[race.nextRamp];
        const lift=ramp&&ramp.s-s<12&&ramp.s>=s&&Math.abs(b.x-ramp.x)<ramp.r?(12+s-ramp.s)*.16:0;
        props.update(s,true,race.gate);
        paintRacer(b,boat,wake,t,lift);
        u.hull.value.copy(boat.root.position);
        for(const [i,{other,foam}] of racers.entries()){
          const r=race.rivals[i];
          other.root.visible=foam.root.visible=!r.finish&&r.s>s-26&&r.s<s+350;
          if(other.root.visible)paintRacer(r,other,foam,t+i);
        }
        const dir=(path.center(s+31)-path.center(s-3))/34+b.side*.006;
        const offset=12.6+Math.max(0,1-cam.aspect/1.32)*5;
        cam.rotation.set(-.208+b.h*.009+pitch*.62,-Math.atan(dir)+yaw,b.roll*.13,'YXZ');
        cam.position.set(0,3,offset).applyQuaternion(cam.quaternion).add(feet);
        cam.position.y=Math.max(3,cam.position.y-b.h*.32);
        return;
      }
      boat.root.position.set(x,.05+Math.sin(t*2.1)*.059,z);
      boat.root.rotation.set(Math.sin(t*2)*.011,a,Math.cos(t*1.8)*.018,'YXZ');
      u.hull.value.copy(boat.root.position);
      for(const jet of boat.jets){
        jet.visible=throttle>.4;jet.material.opacity=Math.min(.62,speed*.11);
      }
      wake.root.position.set(x,0,z);wake.root.rotation.y=a;
      wake.root.visible=throttle>.6;wake.uniforms.speed.value=speed/9;
      cam.rotation.set(clamp(pitch-.11,-.78,.09),a+clamp(yaw,-1.06,1.06),0,'YXZ');
      cam.position.set(0,2.3,9.8).applyQuaternion(cam.quaternion).add(feet);
      cam.position.y=Math.max(2.3,cam.position.y);
    }
    function reflect(renderer,cam){
      cam.updateMatrixWorld();mirror.projectionMatrix.copy(cam.projectionMatrix);
      mirror.matrixWorld.multiplyMatrices(flip,cam.matrixWorld).multiply(flip);
      mirror.matrixWorld.decompose(mirror.position,mirror.quaternion,mirror.scale);
      sea.visible=false;renderer.setRenderTarget(reflection);renderer.render(scene,mirror);
      renderer.setRenderTarget(null);sea.visible=true;
    }
    const stops=[['启航点',0],['悬索桥',585],['峡湾中段',path.length*.5],['终点海湾',path.length-75]]
      .map(([name,s])=>({name,x:path.center(s),z:-s}));
    return {scene,stops,floor,steer,boat:boat.root,wake:wake.root,brake:stop,begin,boost(){jetTime=1.8;},get race(){return race;},spawn:[path.center(585),-585],update,reflect,
      dispose(){
        world.dispose();reflection.dispose();u.shore.value.dispose();u.grain.value.dispose();
        SB.disposeScene(scene);
      }};
  }
  // Work on a detached scene. No half-built geometry or collision grid is
  // visible to the traveller, even when they turn away during construction.
  function stageMap(area,compact=false){
    const scene=new T.Scene();
    const build=area.zone?SB.zoneSections:area.campus?SB.campusSections:
      area.precinct?SB.precinctSections:area.yards?SB.mistSections:area.monument?SB.sightSections:area.kind?SB.terminalSections:SB.districtSections;
    const sections=area.campus?build(area,scene,compact):build(area,scene);
    let map;
    function advance(deadline=Infinity){
      while(!map&&(deadline===Infinity||performance.now()<deadline)){
        const part=sections.next();
        if(part.done)map=part.value;
      }
      return map;
    }
    return {advance,drop(){
      if(map)map.dispose();
      else{sections.return();SB.disposeScene(scene);}
    }};
  }
  function localMap(area,compact=false){
    return area.scroll?painting(area.scroll):area.id==='bay'?bay():
      area.track!=null?cruise(area.track):stageMap(area,compact).advance();
  }
  return {localMap,stageMap};
})());
