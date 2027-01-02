'use strict';
// One persistent scene. District modules supply local meshes and collision samplers only.
// Close-up meshes are retired independently of the player, route, terrain and vehicle.
Object.assign(SB,(()=>{
  const {T,V,earthGeo:G,models:M}=SB;
  function outline(p){
    // Reuse actual footprints outside the detailed rendering radius. This
    // keeps a low terminal, a palace and a large city distinct on approach.
    const b=new M.MW.Batch(),rand=SB.R(p.order*217+502);
    const style=p.city?.architecture||(p.profile!=null?M.cities[p.profile]?.architecture:null);
    const colors=style?M.paintCity(style):{wall:0xc4cecc,roof:0x517280};
    const tall=style==='glass'||p.id==='tokyo'||p.id==='bay';
    function block(x,z,w,d,h,wall=colors.wall,roof=colors.roof){
      b.box(wall,x,h*.5-.2,z,w,h+.4,d);
      b.box(roof,x,h+.16,z,w+1.4,.48,d+1.4);
      if(h>8){
        const n=Math.min(5,Math.floor(h/4));
        for(let i=0;i<n;i++)b.box(0x5b788a,x,h*(i+.66)/n,z,w+.04,Math.min(2,h/(2*n)),d+.04);
      }
    }
    if(p.campus){
      for(const [h,a] of SB.campusChart(p).blocks){
        if(h<4.1||a.length<6)continue;
        const xs=a.filter((_,i)=>i%2===0),zs=a.filter((_,i)=>i%2!==0);
        const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),v=Math.max(...zs);
        if((r-l)*(v-t)>76)block((l+r)/2,(t+v)/2,r-l,v-t,h,0xc1aa90,0x837c71);
      }
    }else if(p.precinct){
      for(const [x,z,w,d,h] of p.precinct.lots)block(x,z,w,d,h);
      if(!p.precinct.native)for(const [x,z,w,d] of p.precinct.reserved)block(x,z,w,d,p.id==='tokyo'?71:p.id==='washington'?80:6);
      if(p.precinct.relief)b.box(0x418d93,0,0,p.precinct.classic?.park||0,288,.18,288);
    }else if(p.profile!=null){
      for(const [x,z,w,d,floors] of SB.districtLots(p))block(x,z,w,d,floors*3.35);
      if(p.id==='tokyo'||p.id==='washington')
        b.pillar(0xd6d3cb,0,0,-6,13,p.id==='tokyo'?324:149,.13,6);
      else if(p.id==='japan'){
        b.pillar(0x6986a3,0,0,-191,122,98,.1,12);
        b.pillar(0xf2f6ff,0,80,-191,34,21,.29,12);
      }else if(p.city){
        const {offset,focus,tilt}=SB.districtPlan(p);
        block(offset,focus,8,6,tilt>.2?27:10);
      }else block(0,-11,16,12,12);
    }else if(p.kind==='air'){
      b.box(0x576475,-66,-.19,0,24,.44,222);
      block(-24,-15,38,17,9,0xe5ebec);
      b.pillar(0xfff9e8,69,0,-17,4.3,20,.8,10);
      b.pillar(0x3e667f,69,18,-17,6,4,1.1,10);
      for(let j=-2;j<=2;j++)block(j*25+24,-83+rand()*13,17,18,7+rand()*16);
    }else if(p.monument){
      SB.sightOutline(p,b,block);
    }else if(p.kind==='rail'){
      b.box(0x77838a,0,7,-25,202,1.64,6);b.box(0x25bda5,0,12,-15,152,.81,10);
      block(0,-11,46,8,8);
      for(const s of [-1,1])block(s*39,-1,28,21,11);
      for(const lot of SB.stationLots(p))block(...lot);
    }else if(p.yards){
      for(const [,x] of p.yards){
        b.box(0x2c535d,x,1,0,80,2,66);
        for(const k of [-1,1])b.box(0xc88830,x+24*k,8,-59,5,16,7);
      }
    }else if(p.zone){
      for(const [,x,z,r] of p.zone.sites){
        b.pillar(0x7f9b69,x,-1,z,r||19,p.zone.courses?30:2,.9,10);
        b.pillar(0xdce1db,x,0,z,4,p.zone.courses?36:14,.82,8);
      }
    }else{
      const n=p.id==='bay'?83:p.id==='home'||p.track!=null||p.kind?5:22;
      for(let j=0;j<n;j++){
        const x=(rand()-.5)*p.rx*1.5,z=(rand()-.58)*168;
        block(x,z,13,9,4+rand()*(tall?41:11));
      }
      if(p.id==='bay')b.pillar(0xa1b8c2,155,0,-118,19,149,.13,10);
    }
    if(!b.p.length)b.box(0x55786d,0,-.4,0,2,.6,2);
    const m=b.build();m.matrixAutoUpdate=true;m.position.set(p.x,0,p.z);return m;
  }
  function nameplate(parent,p){
    const west=p.id==='bay'||!!p.scroll;
    const [ex,ez]=p.entry;
    const node=new T.Group();parent.add(node);
    node.position.set(west?-p.rx+11:p.campus?.east?p.rx-31:p.campus||p.precinct?.native?ex:0,0,west||p.campus?.east?ez:p.south-(p.campus?31:13));
    if(west)node.rotation.y=-Math.PI/2;
    else if(p.campus?.east)node.rotation.y=Math.PI/2;
    const b=new M.Batch(),length=Math.max(6,Math.min(12,p.name.length*1.29));
    for(const x of [-5.4,5.4])b.cyl(x,2.88,0,.11,.16,5.76,0x63747b,8);
    b.box(0,5.6,0,11.18,.2,.19,0x627784);
    b.box(0,5.73,0,length+.08,1.54,.2,0x284854);
    node.add(new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true})));
    SB.roadBoard(node,p.name,0,5.73,.112,0,length,1.48);
    SB.roadBoard(node,'↑  环城公路',0,5.73,-.112,Math.PI,length,1.48,'#26537a');
    if(p.track!=null){
      const pier=new M.Batch();
      pier.box(0,-.24,9,15,.92,21,0x776047);
      for(let i=0;i<21;i++)pier.box(0,.25,i-1,14.9,.07,.93,0xcf9c62);
      for(const s of [-1,1])for(let j=0;j<4;j++)pier.cyl(7*s,.34,j*5,.18,.23,1.7,0x78503a,8);
      parent.add(new T.Mesh(pier.geo(),new T.MeshLambertMaterial({vertexColors:true})));
    }
  }
  // The same timber deck, piling colours and road signs as the Tide Rush
  // starting quay. The sign faces both the channel and the shore approach.
  function jetty(q){
    const group=new T.Group(),b=new M.Batch();
    group.name=q.port;group.position.set(q.x,0,q.z);group.rotation.y=q.yaw;
    const a=q.depth,d=q.d,n=d-a;
    b.box(0,-.29,a+n/2,4.4,.72,n,0x755443);
    b.box(0,-.29,a+2.5,7.62,.72,5,0x674537);
    for(let i=0;i<n;i++){
      const w=i<5?7.7:4.5;
      for(let j=0;j<3;j++)b.box(0,.098,a+i+(j+.5)/3,w,.11,.317,[0xbd885d,0xdcb077,0xd69e65][(i+j)%3]);
      for(const s of [-1,1])b.box((w*.5-.23)*s,.16,a+i+.5,.09,.018,.98,0xffe3a5);
    }
    for(const s of [-1,1]){
      for(const t of [.45,4.62]){
        b.cyl(s*3.6,-.13,a+t,.17,.21,1.72,0x77543f,9);
        b.cyl(s*3.6,.67,a+t,.185,.185,.15,0xdde8dc,9);
      }
      for(let j=a+6;j<=d-1;j+=3){
        b.cyl(2.1*s,-.27,j,.084,.115,2.84,0x466776,8);
        b.cyl(2.1*s,1.17,j,.095,.095,.13,0xffd89d,8);
      }
      for(const h of [.64,1.07])b.box(2.1*s,h,(a+d+5)*.5,.082,.081,n-5,0xe1e5db);
      b.box(2.02*s,1.83,a+7,.18,3.62,.18,0x365264);
      b.box(2.06*s,3.95,a+7,.27,.27,.27,0xffefa5);
      b.box(2.02*s,2.9,a+8.1,.18,.13,2.38,0x365264);
    }
    b.box(0,3.34,a+7,4.47,1.03,.19,0x1a4853);
    b.box(0,3.97,a+7,5.22,.21,1.12,0x1e636a);
    b.box(0,3.93,a+8.2,4.68,.16,2.18,0x388389);
    group.add(new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true})));
    for(const side of [-1,1]){
      SB.roadBoard(group,q.name,0,3.34,a+7+side*.11,side>0?0:Math.PI,4.35,.91,'#146072');
      const ring=new T.Mesh(new T.TorusGeometry(.32,.075,6,16),new T.MeshLambertMaterial({color:0xf56b32}));
      ring.position.set(side*2.11,1.24,a+6.82);group.add(ring);
    }
    if(q.boat){
      // Preserve RailVista's hulls, rigging and rocking animation. Translate
      // the native water datum and turn the bow parallel to the river bank.
      const {Countryside:C}=SB.railVista(),{along,offset,wooden}=q.boat;
      const parent=new T.Group(),moving=[];
      parent.position.set(offset,-.29-C.WATER,along);
      group.add(parent);
      const line={earthFloor:()=>C.WATER-1,point:()=>({x:0,z:0})};
      C.boat({line,parent,moving,random:()=>.5},along,offset,wooden);
      parent.children[0].rotation.y=Math.sign(offset)*Math.PI/2;
      group.userData.rock=moving[0];
    }
    return group;
  }
  function releaseDock(root){
    if(root.userData.rock)SB.railVista().Forge.dispose(root);
    else{root.removeFromParent();SB.disposeScene(root);}
  }
  function surfaceStream(scene,body,buildings,compact,roads,journey={}){
    const nature=SB.earthScenery(scene,roads,compact),people=SB.pedestrians(scene,compact);
    const railway=SB.railDistricts(scene,nature,roads,compact);
    const docks=new Map();
    const active=new Map(),pending=new Map(),ghosts=new Map(),cam=new T.PerspectiveCamera(),local=new V(),origin=new V();
    let focus=null,elapsed=0,neighbours=[],lastX=Infinity,lastZ=Infinity,showDocks=false;
    function load(p,prepared){
      if(active.has(p))return active.get(p);
      const map=prepared||(p.id==='home'?SB.settlement(body,buildings,compact):SB.localMap(p,compact));
      if(p.precinct)SB.attachWorks(map,p,journey);
      const root=new T.Group();root.position.set(p.x,0,p.z);
      root.add(map.scene);
      // The city light rigs and horizon domes were designed for isolated scenes.
      // Use one sky and sun, while retaining emissive street lamps and animated water.
      map.scene.traverse(o=>{
        if(o.isLight&&!o.userData.fixture)o.visible=false;
        if(o.isMesh&&o.material?.isMeshLambertMaterial&&!o.material.transparent&&!o.isSkinnedMesh){
          o.receiveShadow=true;
          o.castShadow=!o.userData.cloud&&o.geometry?.type!=='SphereGeometry';
        }
        if(o.geometry?.type==='SphereGeometry'&&o.geometry.parameters.radius>600)o.visible=false;
        if(p.id==='bay'&&o.geometry?.attributes?.position.count===381)o.visible=false;
      });
      if(p.track!=null){
        map.scene.traverse(o=>{
          if(o.isMesh&&o.geometry?.type==='SphereGeometry'&&o.material?.isShaderMaterial)o.visible=false;
        });
        map.boat.visible=false;map.wake.visible=false;
      }
      const signs=new T.Group();root.add(signs);nameplate(signs,p);
      const item={p,map,root,drop(){
        scene.remove(root);map.dispose();SB.disposeScene(signs);root.clear();
      }};
      scene.add(root);active.set(p,item);return item;
    }
    function refresh(feet,air=0){
      const {x,z}=feet;
      SB.solar.locate(feet);
      focus=G.at(x,z);
      nature.refresh(feet,air,focus);
      railway.refresh(feet,air);
      const detailed=air<152;
      if(Math.abs(x-lastX)>170||Math.abs(z-lastZ)>170||showDocks!==(air<550)){
        showDocks=air<550;
        for(const q of SB.waterways.quays){
          const here=air<550&&Math.hypot(q.x-x,q.z-z)<735;
          if(here&&!docks.has(q)){
            const root=jetty(q);scene.add(root);docks.set(q,root);
          }else if(!here&&docks.has(q)){
            releaseDock(docks.get(q));docks.delete(q);
          }
        }
        const near=G.nearby(x,z,1650);
        for(const p of G.nearby(x,z,3470))if(p.monument&&p.monument.peak>80)near.add(p);
        for(const p of active.keys())near.add(p);
        for(const p of pending.keys())near.add(p);
        for(const p of ghosts.keys())near.add(p);
        neighbours=Array.from(near);lastX=x;lastZ=z;
      }
      const deadline=performance.now()+(compact?2.5:3.5);
      for(const p of neighbours){
        const d=Math.max(Math.abs(p.x-x)-p.rx,p.z-p.north-z,z-p.z-p.south);
        const item=active.get(p);
        const heavy=p.scroll||p.track!=null||p.id==='bay';
        const radius=p.outer?1230:p.campus?(compact?180:282):heavy?98:compact?106:155;
        const near=(detailed||p.precinct?.classic&&air<735||p.zone&&air<360||p.monument&&air<p.monument.peak+85)&&d<(item?radius+85:radius);
        const tall=p.monument&&p.monument.peak>80;
        const preview=air<850&&d<(tall?(compact?2280:3060):Math.min(1450,(compact?460:630)+air*1.75));
        const stage=!heavy&&p.id!=='home';
        if(stage&&!item&&d<radius+(p.campus?400:148)&&(air<300||near||p.monument&&air<p.monument.peak+85)){
          if(!pending.has(p))pending.set(p,SB.stageMap(p,compact));
          // Approaching on a road normally gives us several seconds to spread
          // out the work. A direct orbital landing needs the floor immediately.
          const ready=pending.get(p).advance(near&&d<32?Infinity:deadline);
          if(near&&ready){pending.delete(p);load(p,ready);}
        }else{
          if(pending.has(p)){pending.get(p).drop();pending.delete(p);}
          if(near&&!item)load(p);
        }
        if(!near&&item){item.drop();active.delete(p);}
        const full=active.has(p);
        if(full)active.get(p).map.stream?.(x-p.x,z-p.z);
        const ghost=ghosts.get(p);
        if(ghost&&(!preview||full)){
          scene.remove(ghost);ghosts.delete(p);SB.disposeScene(ghost);
        }else if(!ghost&&preview&&!full){
          const key=p.monument?.key;
          const m=key==='PVG'||key==='PEARL'||key==='CAN'?SB.riverSkyline(p):outline(p);
          ghosts.set(p,m);scene.add(m);
        }
      }
    }
    function floor(x,z,r=.28,fromY=0){
      if(focus?.outer||focus?.inset){
        const h=SB.londonBridge.floor(focus,x-focus.x,z-focus.z,r);
        if(h!==undefined)return h;
      }
      for(const [p,{map}] of active){
        if(!G.contains(p,x,z))continue;
        const u=x-p.x,v=z-p.z;
        if((Math.abs(u)>p.rx-5.4||v>p.south-5.4||v<5.4-p.north)&&!p.zone&&!p.outer){
          const deck=nature.floor(x,z,r);
          if(deck==null||deck>.1)return deck;
        }
        if(p.id==='home'){
          if(!map.clear(u,v,r,true))return null;
          return Math.abs(u)<2&&v>=-25&&v<1?.15:.03;
        }
        if(p.track!=null){
          if(v<0&&v>-p.course.length&&Math.abs(u-p.course.center(-v))<55)return null;
          return Math.abs(u)<7.5&&v>=-1.5&&v<19.5?.29:.09;
        }
        if(p.id==='bay'&&(Math.abs(u)>413||v>334||v< -354))return .08;
        if(p.scroll){
          if(u<=p.entry[0]&&Math.abs(v-p.entry[1])<3.8)return .21;
          const b=M.ink.boundsFor(p.scroll);
          if(Math.abs(u)>b.x-2||Math.abs(v)>b.z-2)return .09;
        }
        return p.kind==='rail'||p.campus?map.floor(u,v,r,fromY):map.floor(u,v,r);
      }
      if(r<=.4){
        const p=SB.railHalt({x,z,y:fromY});
        if(p){
          const a=SB.stationAccess(p),{u,v}=a.local(x,z);
          const h=a.passage(u,v,r,fromY);
          if(h!==undefined)return h;
        }
      }
      if(r&&railway.clearance(x,z,r))return null;
      return nature.floor(x,z,r);
    }
    function findPoint(x,z,r=.28,fromY=0){
      for(let j=0;j<410;j++){
        const radius=j?Math.sqrt(j)*.94:0;
        const u=x+Math.sin(j*2.4)*radius,v=z+Math.cos(j*2.4)*radius;
        const y=floor(u,v,r,fromY);
        if(y!=null)return new V(u,y,v);
      }
      return null;
    }
    function waterAt(x,z,under=false){
      const p=G.at(x,z);
      if(p){
        const u=x-p.x,v=z-p.z;
        const map=active.get(p)?.map;
        if(!map)return SB.waterways.localWater(x,z,under);
        if(!map.waterAt?.(u,v,under))return false;
        if(!under&&(Math.abs(u)>p.rx-5.4||v>p.south-5.4||v<5.4-p.north)&&nature.floor(x,z)>.04)return false;
        return true;
      }
      if(!under){
        const station=SB.railHalt({x,z,y:0});
        if(station){
          const a=SB.stationAccess(station),{u,v}=a.local(x,z);
          if(a.inside(u,v,-.13))return false;
        }
      }
      return nature.flooded(x,z,under);
    }
    function waterLevel(x,z){
      const p=G.at(x,z);
      return p?.monument&&!p.span?-.026:p?.id==='bay'?SB.bayLevel(z-p.z):p?.scroll?-.43:p?.precinct?.native?.032:p?.precinct?.relief&&z-p.z>=(p.precinct.classic?.park||0)-144?-.08:-.29;
    }
    function tick(feet,mode,speed,yaw,pitch,camera,dt,train=null,bearing=yaw,motion){
      elapsed+=dt;
      for(const dock of docks.values())dock.userData.rock?.(elapsed);
      const item=active.get(focus);
      for(const m of ghosts.values())if(m.userData.dusk)m.userData.dusk.value=SB.solar.night;
      for(const {map,p} of active.values()){
        // The embankment and Westminster remain in view from each other.
        // Keep their clock hands and wheel moving across the district seam.
        map.animateSite?.(elapsed,mode==='tour'&&focus===p,feet,mode);
        if(map.parked){
          map.concourse?.(feet,motion);
          const {stock}=map.parked.userData;
          if(stock)stock.visible=!train||Math.hypot(feet.x-p.x,feet.z-p.z+25)>410;
          if(focus===p)map.parked.userData.animate?.(elapsed);
        }
      }
      // Use a local camera for the imported metres-based animation and mirror shaders.
      if(item){
        const {p,map}=item;
        local.copy(feet).sub(item.root.position);
        map.airfield?.update(dt,local,mode==='car'?2.62:mode==='walk'?.31:0);
        map.launchpad?.illuminate();
        map.channel?.(local.x,local.z,mode==='ship');
        if(p.id==='home'){
          map.feet.copy(local);
          if(map.selected)map.walk(cam,0,0,yaw,pitch,0);
        }
        if(map.update){
          cam.copy(camera);cam.position.sub(item.root.position);
          if(p.track!=null){
            const riding=mode==='boat';
            if(!riding)local.set(0,0,-4);
            map.update(elapsed,cam,local,riding?yaw:0,pitch,speed);
            map.boat.visible=riding||Math.abs(feet.z-p.z)<150;
            if(!riding)map.wake.visible=false;
            else{camera.position.copy(cam.position).add(item.root.position);camera.quaternion.copy(cam.quaternion);}
          }else map.update(elapsed,cam,local,yaw,pitch,speed);
        }
      }
      railway.frame(feet,mode,camera,dt,train,active,bearing,motion);
      people.frame(item,feet,mode,speed,dt,camera,docks);
      nature.frame(camera,dt);
    }
    function steerBoat(feet,turn,fly,dt,boost,brake){
      const item=active.get(focus);
      if(!item?.map.steer)return;
      local.copy(feet).sub(item.root.position);
      item.map.steer(local,turn,fly,dt,boost,brake);
      feet.copy(local).add(item.root.position);
    }
    // A floating render origin preserves millimetre details even on the other side of Earth.
    // Logical coordinates (including cameras used by combat and saves) always remain global.
    function render(renderer,camera){
      const room=active.get(focus)?.map.roomView;
      if(room)return room(renderer,camera,exterior);
      return exterior(renderer,camera);
    }
    function exterior(renderer,camera){
      const item=active.get(focus);
      for(const {map} of active.values())map.paint?.(camera);
      if(item)origin.copy(item.root.position);
      else origin.set(Math.floor(camera.position.x/128)*128,0,Math.floor(camera.position.z/128)*128);
      // Aerial shots need more depth precision for paving, water and quays.
      // Keep the original near plane in the cab, on foot and at street height.
      const near=camera.near;
      const aerial=item?.p.monument&&camera.position.y>28&&
        Math.max(Math.abs(camera.position.x-item.p.x),Math.abs(camera.position.z-item.p.z))>60;
      if(aerial){
        camera.near=Math.min(3.8,Math.max(near,(camera.position.y-28)*.012));
        camera.updateProjectionMatrix();
      }
      const shadow=renderer.shadowMap,previous=shadow.enabled;
      const cast=nature.daylight(camera,item);
      scene.position.copy(origin).negate();camera.position.sub(origin);
      try{
        scene.updateMatrixWorld();
        item?.map.reflect?.(renderer,camera);
        shadow.enabled=cast;
        renderer.render(scene,camera);
      }finally{
        shadow.enabled=previous;
        if(aerial){camera.near=near;camera.updateProjectionMatrix();}
        scene.position.setScalar(0);camera.position.add(origin);camera.updateMatrixWorld();
      }
    }
    function dispose(){
      for(const job of pending.values())job.drop();
      pending.clear();
      for(const root of docks.values())releaseDock(root);
      docks.clear();
      for(const item of active.values())item.drop();
      active.clear();
      for(const m of ghosts.values()){scene.remove(m);SB.disposeScene(m);}
      ghosts.clear();railway.dispose();people.dispose();nature.dispose();
    }
    return {refresh,render,dispose,tick,railway,frame:cam=>nature.frame(cam,0),steerBoat,floor,waterAt,waterLevel,findPoint,airway:SB.airway(active,nature,roads,railway),chart:nature.chart,
      get area(){return focus;},get local(){return active.get(focus)?.map;},get count(){return active.size;}};
  }
  return {surfaceStream};
})());
