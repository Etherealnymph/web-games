'use strict';
Object.assign(SB,(()=>{
  const {T,V,earthGeo:G,clamp,waterways:W,followPath:follow}=SB;
  const towards=(a,b)=>Math.atan2(-G.wrap(b.x-a.x),a.z-b.z);
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const approach=(a,b,n)=>a+clamp(b-a,-n,n);
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  const up=new V(0,1,0);
  function chevrons(scene){
    const b=new SB.models.Batch();
    for(const s of [-1,1])b.box(.58*s,0,0,.34,.038,1.72,0x7dffde,0,s*.77);
    const m=new T.InstancedMesh(b.geo(),new T.MeshBasicMaterial({vertexColors:true}),14);
    m.frustumCulled=false;scene.add(m);
    const dummy=new T.Object3D();
    return (feet,route,height)=>{
      m.visible=!!route&&(route.kind==='road'||route.kind==='water'||route.onFoot);
      if(!m.visible)return;
      m.count=0;
      const {points,i}=route;let a=feet,d=5;
      for(let j=i;j<points.length&&m.count<14;j++){
        const next=points[j],len=distance(a,next);
        if(next.motion)break;
        while(d<len&&m.count<14){
          const dx=(next.x-a.x)/len,dz=(next.z-a.z)/len,x=a.x+d*dx,z=a.z+d*dz;
          const y=height(x,z)??0;
          const slope=Math.atan2((height(x+dx,z+dz)??y)-(height(x-dx,z-dz)??y),2);
          dummy.position.set(x,y+.17,z);
          dummy.rotation.set(slope,towards(a,next),0,'YXZ');
          dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);
          d+=9;
        }
        d-=len;a=next;
      }
      m.instanceMatrix.needsUpdate=true;
    };
  }
  // Curved boat wake. Store stern positions in global double precision,
  // then send only local metre offsets to the renderer's floating origin.
  function sternWake(scene){
    const n=34,history=Array.from({length:n+1},()=>new V());
    const geom=new T.BufferGeometry(),uvs=[],faces=[];
    const pos=new T.BufferAttribute(new Float32Array((n+1)*6),3);
    for(let j=0;j<=n;j++){
      const a=2*j;
      uvs.push(-1,j/n,1,j/n);
      if(j<n)faces.push(a,a+1,a+2,a+1,a+3,a+2);
    }
    geom.setIndex(faces);geom.setAttribute('position',pos);geom.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,depthWrite:false,transparent:true,
      uniforms:{time:{value:0},alpha:{value:0},light:{value:1}},
      vertexShader:`varying vec2 at;
        void main(){
          at=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 at;
        uniform float time,alpha,light;
        void main(){
          float phase=at.y*47.-time*6.;
          float crest=sin(phase+at.x*4.)+.52*sin(phase*1.82-at.x*10.);
          float x=abs(at.x+.012*crest);
          float sides=1.-smoothstep(.006,.162,abs(x-.783+.025*crest));
          float wash=1.-smoothstep(.02,.78,x);
          float foam=sin(at.x*32.+2.*crest+phase)+cos(at.y*133.+crest*3.-time*14.);
          float fade=(1.-smoothstep(.08,1.,at.y))*smoothstep(0.,.09,at.y);
          float air=(sides*(.67+.24*crest)+wash*(.17+.18*foam))*.78;
          gl_FragColor=vec4(vec3(.77,.966,.97)*light,fade*alpha*max(air,0.));
        }`
    });
    const mesh=new T.Mesh(geom,mat);
    mesh.name='船尾浪';mesh.frustumCulled=false;mesh.visible=false;
    mat.forceSinglePass=true;scene.add(mesh);
    let used=0;
    const v=new V();
    return (feet,yaw,speed,time)=>{
      mesh.visible=speed>1;
      if(!mesh.visible){used=0;return;}
      mat.uniforms.time.value=time%3600;
      mat.uniforms.alpha.value=clamp((speed-1)/7,0,1);
      mat.uniforms.light.value=1-.53*SB.solar.night;
      const u=Math.sin(yaw),w=Math.cos(yaw),stretch=clamp(speed*.064,.42,1.57);
      v.set(feet.x+u*1.45,feet.y+.045,feet.z+w*1.45);
      const step=.56*stretch;
      let gap=v.distanceTo(history[0]);
      if(!used||gap>step*n||Math.abs(v.y-history[0].y)>.17){
        for(let i=0;i<=n;i++)history[i].set(v.x+u*step*i,v.y,v.z+w*step*i);
        used=used?n:1;gap=0;
      }
      while(gap>step){
        const next=history.pop().copy(history[0]).lerp(v,step/gap);
        history.unshift(next);gap-=step;used++;
      }
      mesh.position.copy(v);
      let dx=u,dz=w;
      for(let j=0;j<=n;j++){
        const pt=history[j],before=history[Math.max(0,j-1)],after=history[Math.min(n,j+1)];
        const a=after.x-before.x,b=after.z-before.z,d=Math.hypot(a,b);
        if(d>.01){dx=a/d;dz=b/d;}
        const width=1.45+j*.127*stretch;
        const x=pt.x-v.x-dx*gap,z=pt.z-v.z-dz*gap;
        pos.setXYZ(j*2,x-dz*width,0,z+dx*width);
        pos.setXYZ(j*2+1,x+dz*width,0,z-dx*width);
      }
      pos.needsUpdate=true;
      geom.setDrawRange(0,6*Math.min(used,n));
    };
  }
  function earthWorld(body,buildings,compact,initial,notify,records={},journey={}){
    const scene=new T.Scene(),roads=SB.earthRoads(),feet=new V();
    SB.railNetwork();
    const stream=SB.surfaceStream(scene,body,buildings,compact,roads,journey),guide=chevrons(scene);
    const roadPlan=SB.accessPlanner(stream,roads,compact);
    const car=SB.vehicleModel('car'),plane=SB.vehicleModel('plane'),ship=SB.vehicleModel('boat');
    const heli=SB.vehicleModel('helicopter'),sky=stream.airway;
    scene.add(car.root,plane.root,ship.root,heli.root);
    const beam=new T.SpotLight(0xfff2d3,0,55,.51,.64,.34);
    beam.name='夜间前照灯';scene.add(beam,beam.target);
    function headlights(){
      const flying=mode==='plane',dark=SB.solar.night;
      beam.visible=dark>.025&&(mode==='car'||flying&&air<36||mode==='ship');
      if(!beam.visible)return;
      const ax=-Math.sin(bearing),az=-Math.cos(bearing),r=flying&&fixed?5:1.95;
      beam.position.set(feet.x+ax*r,feet.y+(flying?2.55:1.01),feet.z+az*r);
      beam.target.position.set(feet.x+ax*21,feet.y-1.52+Math.sin(grade)*20,feet.z+az*21);
      beam.distance=flying?55:34;
      beam.intensity=(flying?8.3:4.5)*dark;
    }
    const wake=sternWake(scene);
    const shade=new T.Mesh(new T.CircleGeometry(1,24).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color:0x092136,transparent:true,depthWrite:false,opacity:.28}));
    scene.add(shade);
    const step=new V(),previous=new V(),chase=new V();
    let train=null,chosenStock=null,tram,ride,service=null;
    let mode='walk',air=0,bearing=0,speed=0,velocity=0,route=null,cruise=false,first=false;
    const paces=[1,4,16,64,256,1024,4096];
    let pace=1;
    function travelPace(){
      if(ride?.native){tourRate();return true;}
      if(route?.onFoot){pace=pace===1?2:pace===2?4:1;msg('步行导航 ×'+pace);return true;}
      if(!cruise||!route||!['road','air','water'].includes(route.kind))return false;
      pace=paces[(paces.indexOf(pace)+1)%paces.length];
      msg(pace===1?'已恢复常速':'自动巡航 ×'+pace+' · 转弯、进站和靠岸时自动减速');
      return true;
    }
    let constant=0,crossSlope=0,contactDelay=0,trafficHit=false;
    let fixed=false,strip=null,phase='',flare=0;
    const grounded=()=>['ready','roll','parked','rollout'].includes(phase);
    const phaseLabel=()=>({ready:'跑道待飞',roll:'起飞滑跑',climb:'初始爬升',approach:'对准跑道',
      flare:'进近着陆',rollout:'落地滑跑',parked:'已停稳',fly:'巡航'})[phase]||(waiting?'垂直降落':'直升机');
    let reroute=0,stuck=0,bank=0,grade=0,clock=0,shore=null,waiting=false,climbing=false;
    const msg=(text,time)=>notify?.(text,time);
    const trial=SB.timeTrial(scene,records,msg,journey);
    const area=()=>stream.area;
    const home=()=>area()?.id==='home'?stream.local:null;
    const support=(x,z,r)=>mode==='boat'&&area()?.course?
      stream.local.floor(x-area().x,z-area().z,r):stream.floor(x,z,r,mode==='walk'?feet.y:0);
    const above=(x,z)=>support(x,z,.23);
    const clear=(x,z,r=.28)=>support(x,z,r)!==null;
    const onSea=()=>stream.waterAt(feet.x,feet.z,mode==='ship');
    const mast=ship.root.getObjectByName('radioMast');
    let barge;
    const gardenBoat=()=>['PARK','LAKE'].includes(area()?.monument?.key);
    function huafang(){
      const root=new T.Group();
      const body=new T.Mesh(SB.unpackSurvey(SB.streetModels.barge),
        new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
      body.rotation.y=-Math.PI/2;body.scale.setScalar(.478);
      body.castShadow=body.receiveShadow=true;root.add(body);scene.add(root);
      root.name='洛神赋图 · 画舫';
      return {root,update(dt,v,turn){
        root.rotation.z=.007*Math.sin(clock*1.54)+.024*turn;
      }};
    }
    function floatBoat(restore=false){
      mode='ship';air=0;feet.y=stream.waterLevel(feet.x,feet.z);
      const q=W.closest(feet.x,feet.z,65);
      if(!restore&&q&&q.d<=q.radius+11){
        const axis=q.edge.fairway?.edge;
        bearing=axis?Math.atan2(-axis.dx,-axis.dz):q.bearing;
      }
    }
    function hull(x,z,yaw){
      if(!stream.waterAt(x,z,true))return false;
      // Test bow, stern and freeboard as well as the centre. River quays
      // and bridge abutments cannot be crossed by swinging the hull.
      const ux=Math.cos(yaw),uz=-Math.sin(yaw);
      for(const [u,v] of [[0,-2.79],[0,2.62],[1.27,.69],[-1.27,.69]]){
        if(!stream.waterAt(G.wrap(x+ux*u-uz*v),z+uz*u+ux*v,true))return false;
      }
      return !SB.railNetwork().clearance(x,z,1.52);
    }
    const harbour=()=>area()?.track!=null&&Math.abs(feet.z-area().z)<29&&Math.abs(feet.x-area().x)<20;
    const station=()=>train?train.station:
      area()?.lines&&Math.abs(feet.x-area().x)<102&&Math.abs(feet.z-area().z+25)<63?area():SB.railHalt(feet);
    const atPlatform=()=>mode==='train'&&train?.platformIndex>=0;
    function railPose(ds){
      const s=clamp(route.length-route.remaining+ds,0,route.length);
      const p=SB.sampleTrack(route,s);
      route.i=p.i;route.remaining=route.length-s;
      const a=SB.sampleTrack(route,s-5),b=SB.sampleTrack(route,s+5);
      bearing=towards(a,b);
      feet.set(p.x,p.y,p.z);
      return p.limit;
    }
    function openDoors(){
      if(train.walking){train.platform();return false;}
      const stop=station();
      if(!atPlatform()||!stop){msg('到站后才能下车 · 按 A 自动行驶');return false;}
      const point=train.alight();
      stream.refresh(point,0);
      const safe=stream.findPoint(point.x,point.z,.28,point.y);
      if(!safe||Math.abs(safe.y-point.y)>.53){msg('请稍候，站台尚未准备好');return false;}
      if(train.detail)SB.blendGround?.(null,384);
      // Back out through the same open vestibule. Leave the walking anchor
      // on solid pavement so input or a quick save works throughout.
      exitDoor=config.motion&&train.detail&&Math.hypot(safe.x-point.x,safe.z-point.z)<.16?
        {point,time:0}:null;
      stream.railway.handover?.(train,stop);
      train.dispose();train=null;
      feet.copy(safe);bearing=point.bearing;
      route=null;velocity=speed=0;first=waiting=cruise=false;mode='walk';
      return true;
    }
    // A station forecourt can itself be on a bridge. Only the actual
    // platform (or a terminal stair) is off limits to road vehicles.
    function onDeck(p,v){
      const a=SB.stationAccess(p);
      return v.y>a.base+.37;
    }
    let pendingTrain=null,liftRide=null,liftExit=null,walkCamera=null,exitDoor=null;
    function threshold(cam,door,k){
      cam.position.x-=Math.sin(door.bearing)*1.92*k;
      cam.position.z-=Math.cos(door.bearing)*1.92*k;
      cam.position.y+=.22*k;
    }
    function dropPassage(){
      if(pendingTrain){
        // Cancelling at a gate or in a lift releases the train to the
        // timetable. Do not remove it in front of waiting passengers.
        stream.railway.handover(pendingTrain,route.passage);
        pendingTrain.dispose();pendingTrain=null;
      }
      if(route?.passage){route=null;cruise=false;}
    }
    function stationWalk(p,side,leave=false,boarding=null){
      const path=SB.stationPath(p,feet,side,boarding?.door,stream.floor,leave);
      if(!path){
        msg('请沿地面标线走到站厅或站台，再选择进站或出站');return false;
      }
      route=path;route.boardTrain=boarding;
      velocity=speed=constant=stuck=0;pace=1;cruise=true;waiting=false;
      msg(path.name+' · 方向键接管，G 调步速');return true;
    }
    function elevator(selected){
      const p=station();
      if(!p||mode!=='walk'||liftRide)return false;
      dropPassage();
      const a=SB.stationAccess(p),{u,v}=a.local(feet.x,feet.z);
      const lift=a.lifts.find(l=>Math.abs(u-l.u)<3.7&&Math.abs(v-l.v)<1.72);
      const down=onDeck(p,feet);
      return stationWalk(p,lift?.s||selected||Math.sign(u)||1,down);
    }
    function startService(trip,saved={},auto=false){
      if(mode==='train'||liftRide)return false;
      const p=station();
      if(!p||mode!=='walk'||!trip)return false;
      dropPassage();
      let stock=saved.stock??chosenStock;
      const offer=!saved.key&&stream.railway.passenger(p,feet);
      if(offer&&offer.line.id===trip.line&&offer.forward!==trip.reverse&&(stock==null||offer.stock===stock)){
        saved={...saved,key:offer.key};stock=offer.stock;
      }
      const reserved=saved.key?stream.railway.reserve(saved.key):
        p===area()?stream.local?.parked?.userData.reserve(trip.line,stock):null;
      const next=SB.railJourney(scene,trip,compact,msg,{...saved,stock,reserved},SB.solar?.hour??9);
      // Reserve the actual consist in the Earth scene. The same rolling
      // stock, bogies and working doors remain in place after boarding.
      const door=next.platformDoor(saved.passenger?feet:null);
      const side=Math.sign(SB.stationAccess(p).local(door.x,door.z).u);
      if(!stationWalk(p,side,false,{trip,door,auto,passenger:saved.passenger})){
        if(reserved)stream.railway.handover(next,p);
        next.dispose();return false;
      }
      pendingTrain=next;
      return true;
    }
    function enterTrain(trip,active){
      train?.dispose();train=active;chosenStock=null;
      route=trip;mode='train';air=velocity=speed=bank=0;cruise=waiting=first=false;
      railPose(0);
    }
    function embark(target,restoreFrom=null,saved={}){
      const stop=restoreFrom||station(),trip=SB.trainTrip(stop,target,saved.sections);
      if(!trip||mode==='train'&&!restoreFrom&&!atPlatform())return false;
      if(!restoreFrom&&mode!=='train')return startService(trip,saved);
      if(train){
        // A new destination at a stop is a routing change. Keep the same
        // vehicle, driver's desk, passenger seat and weather.
        const {stock,weather,view,rate,seat}=train.save();
        saved={stock,weather,view,rate,seat,...saved};
        if(train.detail)SB.blendGround?.(null,train.survey.reverse===trip.reverse?350:770);
      }
      const reserved=train&&train.trip.trainId===saved.stock?train.releaseStock():undefined;
      enterTrain(trip,SB.railJourney(scene,trip,compact,msg,{stock:chosenStock,...saved,reserved},SB.solar?.hour??9));
      return true;
    }
    function rideService(){
      if(mode!=='walk'||route?.passage)return false;
      const p=stream.railway.passenger(station(),feet);
      if(!p)return false;
      const trip=SB.trainTrip(p.from,p.to,[[p.line.id,p.to.id]]);
      if(!startService(trip,{key:p.key,stock:p.stock,view:2,passenger:true},true))return false;
      pendingTrain.trip.dwell=Math.min(p.remaining,6);
      return true;
    }
    function atDoor(){
      const info=route.boardTrain;
      if(!info){
        const leave=route.leave;
        route=null;cruise=false;velocity=speed=0;
        msg(leave?'站前广场 · F 上车':'已到站台 · E 上车，5 出站');return;
      }
      const {trip,auto,passenger}=info;
      if(info.time==null)info.time=0;
      if(info.time<1.33)return;
      SB.blendGround?.(walkCamera);
      enterTrain(trip,pendingTrain);pendingTrain=null;cruise=auto;
      msg('已上车 · '+(passenger?'下一停靠站 ':'开往 ')+trip.name+
        (auto?' · A 接管，G 调倍率':' · W 牵引，S 制动，A 自动，L 选停站'),2900);
    }
    function walkStation(dt,boost){
      const rt=route;
      if(!cruise&&!liftRide){dropPassage();return;}
      let budget=dt*walkingPace(boost)*Math.min(pace,4);
      if(rt.i>=rt.points.length){
        const b=rt.boardTrain;
        if(b){
          b.time=(b.time||0)+dt;
          bearing+=angle(b.door.bearing-bearing)*Math.min(1,dt*6.4);
        }
        atDoor();return;
      }
      while(budget>1e-6){
        const goal=rt.points[rt.i];
        if(goal.motion){
          const m=liftRide=goal.motion,{to,duration,lift:l}=m;
          m.elapsed+=dt*Math.min(pace,2);liftFrame(m);
          rt.remaining=goal.left+Math.abs(to-feet.y);
          const next=rt.points[rt.i+1];
          if(next)bearing+=angle(towards(goal,next)-bearing)*Math.min(1,dt*3.8);
          if(m.elapsed<duration+.84)return;
          liftExit=l;liftRide=null;
          if(rt.cancel){dropPassage();return;}
          if(++rt.i===rt.points.length)atDoor();
          return;
        }
        const d=distance(feet,goal),n=Math.min(budget,d);
        if(d>.0005){
          bearing+=angle(towards(feet,goal)-bearing)*Math.min(1,dt*6.3);
          const ok=advance((goal.x-feet.x)*n/d,(goal.z-feet.z)*n/d,.28,false);
          if(!ok){
            if((rt.wait=(rt.wait||0)+dt)<1.9)return;
            dropPassage();msg('前方有障碍，请沿站内指示步行');return;
          }
          rt.wait=0;budget-=n;
        }
        const left=distance(feet,goal);
        rt.remaining=goal.left+left;
        if(left>.0005)return;
        if(++rt.i===rt.points.length){atDoor();return;}
      }
    }
    // Save the intent and lift phase, never the generated point list. Build
    // a fresh walk against live station walls and the reserved train on load.
    function passageSnapshot(){
      if(!route?.passage)return;
      const b=route.boardTrain;
      return {id:route.passage.id,side:route.side,leave:route.leave,pace,
        lift:liftRide?{s:liftRide.lift.s,down:liftRide.to<liftRide.from,elapsed:liftRide.elapsed,cancel:!!route.cancel}:undefined,
        board:b?{destination:b.trip.id,auto:!!b.auto,passenger:!!b.passenger,...pendingTrain.save(),
          dwell:pendingTrain.trip.dwell,time:b.time||0}:undefined};
    }
    function restorePassage(p,data){
      const stop=SB.stopById(data.id),a=SB.stationAccess(stop);
      const {side,leave,lift,board}=data;
      if(lift){
        const l=a.lifts.find(q=>q.s===lift.s);
        feet.copy(a.point(l.u,l.v,lift.down?a.top:a.base));
      }else{
        const safe=stream.findPoint(feet.x,feet.z,.28,p.y);
        if(!safe)return false;
        feet.copy(safe);
      }
      if(board){
        const trip=SB.trainTrip(stop,SB.stopById(board.destination),board.sections);
        if(!startService(trip,board,board.auto))return false;
        pendingTrain.trip.dwell=board.dwell;
        route.boardTrain.time=board.time;
      }else if(!stationWalk(stop,side,leave))return false;
      if(lift){
        const m=route.points[route.i]?.motion;
        if(!m||m.lift.s!==lift.s){
          dropPassage();return false;
        }
        m.elapsed=lift.elapsed;liftRide=m;route.cancel=lift.cancel;
        liftFrame(m);
      }
      pace=data.pace;
      return true;
    }
    function liftFrame(m){
      const {from,to,duration,lift:l}=m;
      const t=clamp((m.elapsed-.42)/duration,0,1);
      m.open=1-clamp(Math.min(m.elapsed,duration+.84-m.elapsed)/.42,0,1);
      m.face=(to>from)===(t<.5)?l.entry:l.exit;
      feet.y=from+(to-from)*t*t*(3-2*t);
    }
    function manualLift(){
      if(liftRide||route||mode!=='walk')return;
      const p=station();
      if(!p){liftExit=null;return;}
      const a=SB.stationAccess(p),{u,v}=a.local(feet.x,feet.z);
      for(const l of a.lifts){
        if(liftExit===l){
          if(Math.abs(u-l.u)>2.1||Math.abs(v-l.v)>1.8)liftExit=null;
          continue;
        }
        if(Math.abs(u-l.u)<.89&&Math.abs(v-l.v)<.73){elevator(l.s);return;}
      }
    }
    let bankX,bankY,bankZ,bankArea,bankRot,bankMode,bankExit;
    function coastline(){
      if(mode!=='walk'&&mode!=='ship')return null;
      if(feet.x===bankX&&feet.y===bankY&&feet.z===bankZ&&bankRot===bearing&&bankArea===stream.local&&bankMode===mode)return bankExit;
      bankX=feet.x;bankY=feet.y;bankZ=feet.z;bankRot=bearing;bankArea=stream.local;bankMode=mode;
      return bankExit=nearestShore();
    }
    function nearestShore(){
      if(area()&&!stream.local?.waterAt)return null;
      if(!area()&&mode==='walk'&&W.bank(feet.x,feet.z,true)>30&&G.land(feet.x,feet.z))return null;
      const {x:cx,z:cz}=feet,landing=SB.sightDock(area());
      if(landing){
        if(mode==='walk'&&feet.y>1.75)return null;
        if(mode==='walk'&&distance(feet,landing.walk)<3.1)return new V(landing.x,-.026,landing.z);
        if(mode==='ship'&&distance(feet,landing)<5.5)return new V(landing.walk.x,.12,landing.walk.z);
      }
      if(mode==='ship'){
        for(const q of W.quays){
          if(Math.hypot(cx-q.x,cz-q.z)<5.1||Math.hypot(cx-q.x-q.ux*(q.depth+1),cz-q.z-q.uz*(q.depth+1))<8.5)
            return new V(q.x+q.ux*(q.depth+1.86),.156,q.z+q.uz*(q.depth+1.86));
        }
        if(!area()&&W.bank(cx,cz,true)<-15)return null;
      }else{
        const q=W.pier(cx,cz);
        if(q&&Math.hypot(cx-q.x,cz-q.z)<17.5&&hull(q.x,q.z,W.closest(q.x,q.z)?.bearing||0))
          return new V(q.x,-.29,q.z);
      }
      for(const step of (area()?[4.6,6.35,8.15,10.55]:[4.6,6.35,8.15]))for(let i=0;i<16;i++){
        const a=bearing+i*Math.PI/8,x=G.wrap(feet.x-step*Math.sin(a)),z=feet.z-step*Math.cos(a);
        if(Math.abs(z)>G.pole||stream.waterAt(x,z)===(mode==='ship'))continue;
        if(mode==='walk'){
          const q=W.closest(x,z,90);
          if(hull(x,z,q?.bearing??a))return new V(x,stream.waterLevel(x,z),z);
          continue;
        }
        const y=above(x,z);
        if(y!=null&&y>-.26&&y<1.6&&!stream.waterAt(x,z,true))return new V(x,y,z);
      }
      return null;
    }
    function tourPose(){
      const {curve,length,place:where}=ride;
      const u=ride.s/length;
      const p=curve.getPointAt(u),next=curve.getPointAt((u+3/length)%1);
      feet.set(p.x+where.x,p.y+.21,p.z+where.z);
      bearing=towards(p,next);
      ride.tilt=clamp(Math.atan2(next.y-p.y,3),-.56,.56);
      if(ride.native)ride.sight=ride.native.pose(ride.s,ride.camera);
      if(ride.rail){
        ride.rail.track.userData.marker.value=ride.s;
        const sample=ride.rail.route.sample(ride.rail.route.driver.timeAt(ride.s));
        ride.sight=sample;
        if(ride.board){
          const a=ride.board,k=T.MathUtils.smoothstep(a.t,0,a.duration);
          feet.lerp(a.start,1-k);
          feet.y+=Math.sin(k*Math.PI)*a.height;
          if(a.t>=a.duration)ride.board=null;
        }
      }
      route.i=Math.min(route.points.length-1,Math.floor(u*(route.points.length-1))+1);
      route.remaining=length-ride.s;
    }
    function sightsee(saved){
      const local=stream.local?.ride;
      if(!local)return false;
      if(!tram){
        tram=SB.vehicleModel('train');tram.root.scale.setScalar(.38);scene.add(tram.root);
      }
      const place=area(),{length,curve,stops}=local;
      // Board on the nearest section of the loop. No return to the campus entrance.
      let s=saved?.tour||0;
      let board=null;
      if(!saved){
        let best=Infinity;
        for(let i=0;i<length;i+=2){
          const p=curve.getPointAt(i/length);
          const d=Math.hypot(p.x+place.x-feet.x,p.z+place.z-feet.z);
          if(d<best){best=d;s=i;}
        }
        if(local.rail){
          board={start:feet.clone(),t:0,duration:clamp(best/16,.88,4.6),height:Math.min(17,best*.29)};
        }else if(best>37){msg('靠近校园地图上的橙色轨道即可乘坐');return false;}
      }
      ride={place,curve,stops,length,s:s%length,board,rail:local.rail};
      if(local.platforms){
        local.platforms(stream.local.floor);
        ride.native=local;ride.camera=saved?.cab??0;
        local.motion.reset();
        if(!saved)local.motion.start();
        tourRate(0,saved?.rideRate??1);
      }
      route={kind:'campus',id:place.id,name:place.name,points:local.points,end:place.gate,length};
      mode='tour';air=velocity=speed=bank=0;cruise=!saved;waiting=false;first=saved?.first??true;
      tourPose();
      if(saved?.cloudStop)requestStop(saved.cloudStop);
      return true;
    }
    const tourSpeeds=[.5,1,1.5,2,50,80];
    function tourRate(step=1,value){
      if(!ride?.native)return;
      const driver=ride.native.driver;
      const k=tourSpeeds.indexOf(ride.rate??1);
      const rate=ride.rate=value??tourSpeeds[(k+step+tourSpeeds.length)%tourSpeeds.length];
      driver.fixed=rate>2;driver.assist=true;driver.mode=ride.camera;
      if(driver.fixed)driver.constant=rate;
      else driver.multiplier=rate;
      if(step)msg('观光车 · '+(driver.fixed?rate+' km/h':'原速 ×'+rate)+' · 弯道自动减速');
    }
    function requestStop(id){
      if(ride?.native){
        const {driver,motion}=ride.native;
        if(!id&&motion.pending){
          motion.cancel();ride.stop=null;msg('已取消预约，继续环游');return;
        }
        const stop=id&&ride.stops.find(o=>o.id===id);
        if(id&&!stop)return;
        motion.cancel();
        const pending=motion.request(driver.timeAt(ride.s),true,!cruise);
        if(stop){
          const chosen=motion.stops.find(a=>a.index===ride.stops.indexOf(stop));
          const gap=(chosen.d-ride.s+ride.length)%ride.length;
          Object.assign(pending,chosen,{ahead:gap<.05?0:gap});
        }
        ride.stop=ride.stops[pending.index];
        cruise=true;msg('已预约 · '+ride.stop.name+'　沿轨道 '+G.metres(pending.ahead));
        return;
      }
      if(!ride?.rail)return;
      const d=o=>(o.s-ride.s+ride.length)%ride.length;
      if(!id&&ride.stop){ride.stop=null;msg('已取消预约，继续沿轨道观光');return;}
      ride.stop=id?ride.stops.find(o=>o.id===id):
        ride.stops.filter(o=>d(o)>3).sort((a,b)=>d(a)-d(b))[0];
      if(ride.stop){cruise=true;msg('已预约下车 · '+ride.stop.name);}
    }
    function leaveTour(stop=null){
      const p=stop?stream.findPoint(ride.place.x+stop.x,ride.place.z+stop.z):stream.findPoint(feet.x,feet.z);
      if(!p){msg('这里没有下车空间，请沿轨道继续前进');return false;}
      SB.blendGround?.(null,540);
      if(stop){bearing=stop.yaw;msg('已到站 · '+stop.name+(stop.gap>12?'　距景点 '+G.metres(stop.gap):''));}
      feet.copy(p);route=null;ride=null;velocity=speed=0;first=waiting=cruise=false;mode='walk';
      return true;
    }
    function tourStep(fly,brake,boost,dt){
      if(ride.board){ride.board.t+=dt;tourPose();return;}
      if(ride.native){
        const {driver,motion}=ride.native;
        if(!dt){tourPose();return;}
        if(brake||fly<0||!(cruise||fly>0)){
          // Lift off and brake without snapping to the next waypoint.
          const v=approach(velocity,0,(brake?28:14)*dt);
          let d=(velocity+v)*dt*.5;
          const stop=motion.pending;
          if(stop){
            d=Math.min(d,stop.ahead);stop.ahead-=d;
            if(stop.ahead<.01){stop.ahead=0;stop.hold=.55;}
          }
          ride.s=(ride.s+d)%ride.length;
          velocity=motion.speed=v;
          if(!v)motion.start();
          tourPose();return;
        }
        const lap=motion.lap,prior=driver.fixed,assist=driver.assist,limit=driver.constant;
        if(boost){driver.fixed=true;driver.constant=112;driver.assist=false;}
        const at=motion.advance(driver.timeAt(ride.s),dt,true);
        if(boost){driver.fixed=prior;driver.assist=assist;driver.constant=limit;}
        ride.s=driver.distance(at);velocity=motion.speed;
        tourPose();
        if(lap!==motion.lap)msg('已环行一周 · N 预约下一站，E 就近下车');
        if(motion.landed){
          const stop=ride.stop;
          ride.stop=null;motion.landed=null;
          if(!leaveTour(stop))motion.start();
        }
        return;
      }
      let pace=13;
      if(ride.rail){
        const d=ride.rail.route.driver,t=d.timeAt(ride.s);
        pace=clamp((d.distance(Math.min(d.path.duration,t+.12))-ride.s)/.12,4,22);
      }
      const next=ride.stop?(ride.stop.s-ride.s+ride.length)%ride.length:Infinity;
      const desired=brake||fly<0?0:(cruise||fly>0)?Math.min(boost?31:pace,Math.max(3,Math.sqrt(next*20))):0;
      velocity=approach(velocity,desired,(brake?30:12)*dt);
      if(ride.stop&&next<=velocity*dt+.035){
        const station=ride.stop;ride.stop=null;
        if(leaveTour(station))return;
      }
      ride.s+=velocity*dt;
      if(ride.s>=ride.length){ride.s%=ride.length;msg('已环行一周 · E 就近下车');}
      tourPose();
    }
    function atCourse(){
      const a=area();
      return a?.track!=null&&stream.local&&feet.z<=a.z&&stream.local.floor(feet.x-a.x,feet.z-a.z,.25)!=null;
    }
    function onWaterway(){
      mode='boat';feet.y=air=0;first=false;
      bearing=-Math.atan(area().course.slope(area().z-feet.z));
      stream.local.brake();
    }
    function placeAt(p,saved){
      mode=saved?.mode||'walk';air=mode==='plane'?saved.air:0;
      bearing=saved?.bearing??(p.yaw||0);first=!!saved?.first;
      feet.set(G.wrap(p.x),0,clamp(p.z,-G.pole,G.pole));
      stream.refresh(feet,air);
      const a=area();
      if(saved?.passage&&restorePassage(p,saved.passage)){shore=coastline();return;}
      if(mode==='tour'&&sightsee(saved))return;
      if(mode==='train'){
        embark(SB.stopById(saved.target.id),SB.stopById(saved.rail.from),saved.rail);
        railPose(saved.rail.distance);first=!!saved.first;
        stream.refresh(feet,0);
        return;
      }
      if((!saved||mode==='boat')&&atCourse()){
        onWaterway();
      }else if(mode==='plane'){
        feet.y=air;
        fixed=!!(saved.fixed||saved.trial);
        strip=G.index.get(saved.runway);
        if(fixed){
          phase=strip&&SB.overRunway(strip,feet.x,feet.z)&&air<.45?
            (feet.z-strip.z>32?'ready':'parked'):'fly';
          if(grounded())air=feet.y=SB.runway(strip).ground;
        }
      }else{
        if(mode==='boat')mode='walk';
        const channel=!(p.y>5&&SB.railHalt(p))&&onSea()||(p.water||saved?.mode==='ship')&&stream.waterAt(feet.x,feet.z,true);
        let safe=channel?null:stream.findPoint(feet.x,feet.z,mode==='car'?.98:.28,p.y||0);
        if(!safe&&a)safe=stream.findPoint(a.gate.x,a.gate.z);
        if(channel){
          floatBoat(!!saved);
        }else if(!safe){
          mode='plane';air=32;feet.y=air;
        }else feet.copy(safe);
      }
      shore=coastline();
      if(saved?.trial){
        const s=saved.trial,course=stream.local?.trials?.[s.index];
        if(course?.mode===mode&&s.i<=course.points.length)trial.begin(stream,feet,course,s);
      }
      if(saved?.target){
        const t=saved.target;
        const site=!t.id&&G.at(t.x,t.z);
        let end=SB.stopById(t.id)||site?.spots?.concat(site.roadStops||[]).find(s=>s.x===t.x&&s.z===t.z)||t;
        if(t.floorKey)end=stream.local?.floors?.stops.get(t.floorKey)||end;
        if(end===t&&site?.monument&&mode==='car')end={...t,site,street:true,name:site.name+' · 街道'};
        if(end.circuit&&saved.sailingTo)end={...end,sailingTo:saved.sailingTo};
        const pier=end.quay||end.landing;
        if(saved.connection&&end.landing&&mode==='car')end=pier.start;
        if(saved.onFoot&&mode==='walk'&&stream.local?.walkTo)strollTo(end);
        else if(saved.boarding&&pier?.walk)walkPier(pier);
        else plan(end,mode==='plane'?'air':mode==='ship'?'water':'road',false);
        const c=saved.connection;
        if(route&&c){
          const landing=pier?.info?pier:undefined;
          if(landing)route.id=t.id;
          route.connection={kind:c.kind,target:SB.stopById(c.id)||c.point,landing};
        }
      }
    }
    function adoptFlight(provider){
      service=provider;
      route=null;trial.stop();first=cruise=waiting=climbing=false;velocity=speed=0;bank=0;
      fixed=true;strip=area()?.kind==='air'?area():null;
      phase=SB.overRunway(strip,feet.x,feet.z)&&feet.y<.4?'parked':'fly';
      if(!service)return;
      mode='plane';applyFlight(0,0,0,0,false,false);
      stream.refresh(feet,air);
    }
    function applyFlight(dt,turn,fly,rise,boost,brake){
      const s=service.step(dt,{turn,fly,rise,boost,brake});
      const r=sky.nearest(s.at);
      if(s.grounded&&SB.overRunway(r,s.at.x,s.at.z)){
        strip=r;phase='roll';s.at.y=SB.runway(r).ground;
      }else{
        phase='fly';
        if(s.at.y<170){
          const dx=G.wrap(s.at.x-feet.x),dz=s.at.z-feet.z;
          const high=Math.hypot(dx,dz)<140?sky.sweep(feet,dx,dz,9):sky.height(s.at.x,s.at.z,9);
          if(high>.36)s.at.y=Math.max(s.at.y,high+2.5+Math.abs(s.roll)*6);
        }
      }
      feet.copy(s.at);air=feet.y;
      bearing=-s.heading;bank=-s.roll;velocity=s.speed;
    }
    // A walk follows the surveyed paths and stairs in the current district.
    // It is also the final leg of a drive to a pedestrian-only site.
    function strollTo(target,planned){
      if(!stream.local?.walkTo||mode!=='car'&&mode!=='walk')return false;
      const points=planned||stream.local.walkTo(feet,target);
      if(!points?.length||distance(points.at(-1),target)>15||
        target.floorKey&&Math.abs(points.at(-1).y-target.y)>.45)return false;
      if(mode==='car'&&!change('walk'))return false;
      let next=0;
      const path=points.map(pt=>({x:pt.x,z:pt.z,y:pt.y}));
      if(distance(path[0],feet)>.01)path.unshift(feet.clone());
      if(path.length<2)return false;
      for(let i=path.length-1;i>=0;i--){
        if(path[i+1])next+=distance(path[i],path[i+1]);
        path[i].left=next;
      }
      route={kind:'walk',onFoot:true,spot:target,points:path,i:1,end:path.at(-1),
        name:target.name||'地图选点',length:next,remaining:next};
      cruise=true;waiting=false;manoeuvre=null;constant=velocity=stuck=0;pace=1;
      bearing=towards(feet,path[1]);
      return true;
    }
    function footStep(dt,boost){
      if(!cruise){route=null;return;}
      let budget=dt*walkingPace(boost)*Math.min(pace,4);
      while(budget>1e-6){
        const goal=route.points[route.i];
        const gap=distance(feet,goal),step=Math.min(budget,gap);
        const tolerance=.0004;
        if(gap>tolerance){
          const dir=towards(feet,goal);
          bearing+=angle(dir-bearing)*Math.min(1,dt*5.2);
          const dx=(goal.x-feet.x)*step/gap,dz=(goal.z-feet.z)*step/gap;
          const local=stream.local;
          if(local?.stepOnCampus&&Number.isFinite(goal.y)){
            local.stepOnCampus(feet,dx,dz);
          }else advance(dx,dz,.28,true);
          budget-=step;
        }
        const left=distance(feet,goal);
        if(left>tolerance&&left>=gap-.00001){
          if(!route.retried&&strollTo(route.spot)){route.retried=true;return;}
          const name=route.name;
          route=null;cruise=false;msg('前方无法通行 · 请步行绕行至 '+name);return;
        }
        route.remaining=left+goal.left;
        if(left>tolerance)break;
        if(++route.i===route.points.length){arrive();return;}
      }
    }
    function walkPier(pier,connection){
      const end=pier.walk,d=distance(feet,end);
      route={kind:'walk',id:'water-'+pier.port,boarding:true,connection,points:[feet.clone(),end],
        i:1,name:pier.name,end,length:d,remaining:d};
      cruise=true;bearing=towards(feet,end);
    }
    function change(next,yaw=0,rotor=false){
      if(liftRide){msg('电梯到层后即可换乘');return false;}
      if(route?.passage&&next!==mode)dropPassage();
      if(service)service.release();
      if(mode===next)return true;
      constant=0;
      if(mode==='train'){
        if(!openDoors())return false;
        if(next==='walk')return true;
      }
      if(mode==='tour'&&!leaveTour())return false;
      if(next==='tour')return sightsee();
      if(next==='train')return embark();
      if(next==='ship'||mode==='ship'&&next==='walk'){
        if(!shore){msg('请靠近岸边，或按 X 换乘飞机');return false;}
        bearing=towards(feet,shore);feet.copy(shore);
        if(next==='ship')floatBoat();
        route=null;
      }else if(next==='boat'){
        if(!harbour()||mode==='plane')return false;
        const a=area();
        feet.set(a.x,0,a.z-4);stream.local.brake();bearing=0;
      }else if(next==='plane'){
        if(mode==='walk')bearing=yaw;
        strip=!rotor&&area()?.kind==='air'?area():null;
        fixed=!!strip;phase=fixed?'ready':'';
        if(fixed){
          const r=SB.runway(strip);
          feet.set(r.x,r.ground,r.start);bearing=0;air=r.ground;climbing=false;
        }else{
          const pad=sky.pad(feet,36);
          if(pad.obstruction>1.4){msg('旋翼上方有障碍 · 请到开阔处登机');return false;}
          if(G.distance(pad,feet)>1)msg('已移到附近的直升机起降点');
          air=Math.max(1.45,pad.y+.7);feet.set(pad.x,air,pad.z);climbing=true;
        }
      }else if(mode==='boat'){
        if(!harbour()){msg('靠近起点码头可下船，或换乘飞机');return false;}
        const a=area();feet.set(a.x,.09,a.z+4);
        stream.local.brake();bearing=Math.PI;
      }else{
        if(mode==='ship'){msg('请先靠岸下船，或换乘飞机');return false;}
        if(onSea()&&mode!=='plane'){msg('请先靠岸再上车');return false;}
        if(mode==='plane'&&fixed&&!trial.run){
          if(phase==='rollout'||phase==='roll'&&velocity>1){msg('请等飞机停稳 · 空格制动');return false;}
          if(!grounded()){
            const airport=G.index.get(route?.id);
            const land=airport?.kind==='air'?airport:sky.nearest(feet);
            if(!plan(land,'air',true))return false;
            msg('返航至 '+land.name+' · 将自动进近和滑跑');return true;
          }
        }
        if(next==='car'&&mode==='walk'&&station()&&onDeck(station(),feet)){
          msg('请沿楼梯回到站前广场再上车');return false;
        }
        const ground=stream.floor(feet.x,feet.z,next==='car'?.98:.28,
          mode==='car'&&next==='walk'&&stream.local?.campus?feet.y:0);
        if(ground==null&&mode!=='plane'&&!onSea()&&!atCourse()){msg('这里空间不足，请移到开阔处');return false;}
        if(mode==='plane'&&(ground==null||onSea()||atCourse()||air-ground>5)){
          if(next==='walk'){
            if(trial.run){trial.stop();fixed=false;phase='';}
            return landRotor();
          }
          msg('请先降落再上车');return false;
        }
        feet.y=ground;
        if(mode==='walk'){
          const a=area(),leaving=a&&distance(a.gate,feet)<17;
          // A causeway or campus entrance faces into the destination. Start
          // on the visible road so accelerating drives past the welcome sign.
          bearing=route?heading():a?.span&&Math.abs(feet.z-a.z)>1360?(feet.z>a.z?0:Math.PI):leaving&&a.campus?a.campus.yaw||0:leaving&&a.precinct?.relief?0:
            leaving?(a.scroll||a.id==='bay'?Math.PI/2:Math.PI):yaw;
        }
      }
      if(next==='plane'||mode==='plane'||next==='boat'||mode==='boat'||route?.kind==='walk')route=null;
      if(next==='car'){
        const dir=parkingHeading(bearing);
        if(dir==null){msg('前后空间不足 · 请走到开阔路面再上车');return false;}
        bearing=dir;
      }
      const pier=mode==='car'&&next==='walk'&&!route&&W.quays.find(q=>q.walk&&G.distance(feet,W.index.get('water-'+q.port).station)<1.25);
      mode=next;air=mode==='plane'?air:0;cruise=waiting=first=false;
      if(pier)walkPier(pier);
      if(mode!=='plane'){phase='';fixed=false;strip=null;}
      velocity=speed=0;bank=0;return true;
    }
    function plan(target,kind,auto=false){
      const end=target.gate||target;
      if(kind==='water'){
        const trip=W.route(feet,target);
        if(!trip||trip.length<.55)return false;
        route=follow.prepare(trip);
      }else if(kind==='air'){
        if(fixed&&!trial.run){
          if(target.kind!=='air'){msg('固定翼飞机需要跑道 · 请在地球图点选机场');return false;}
          const r=SB.runway(target);
          const points=[feet.clone(),{x:r.x,z:r.z+336},{x:r.x,z:r.z+150},{x:r.x,z:r.touch},{x:r.x,z:r.stop}];
          if(grounded()||phase==='climb'){
            if(phase==='parked'||phase==='rollout'){
              msg('请停稳后下机，再开始下一段航程');return false;
            }
            points.splice(1,0,{x:feet.x,z:strip.z-159});
          }else phase='fly';
          const left=points.map(()=>0);
          for(let i=points.length-2;i>=0;i--)left[i]=left[i+1]+G.distance(points[i],points[i+1]);
          route={kind,id:target.id,points,left,i:1,length:left[0],remaining:left[0],name:target.name,end:points.at(-1)};
          cruise=auto;waiting=climbing=false;return true;
        }
        const d=G.distance(feet,end);
        route={kind,id:target.id,spot:target.site?target:null,end:{x:end.x,z:end.z},points:[{x:feet.x,z:feet.z},end],i:1,
          length:d,remaining:d,name:target.name||G.region(end)};
      }else{
        const path=roadPlan(feet,target);
        if(!path)return false;
        const trip=roads.roundBends(path);
        route=follow.prepare({...trip,kind,i:1,remaining:trip.length,name:target.name||(trip.gap>4?'附近路口':'地图选点')});
      }
      if(route.remaining<1){route=null;cruise=false;return false;}
      cruise=auto;waiting=climbing=false;stuck=0;reroute=0;return true;
    }
    function heading(){
      if(!route)return bearing;
      const p=route.points[route.i]||route.end;
      return route.kind==='air'?towards(feet,p):Math.atan2(feet.x-p.x,feet.z-p.z);
    }
    const sailingTo=()=>route?.kind==='water'?route.points[route.i]?.waypoint:undefined;
    function destination(){
      const end=route.spot||SB.stopById(route.id)||route.end;
      return end?.circuit?{...end,sailingTo:sailingTo()}:end;
    }
    function go(target,kind,yaw,option=null){
      if(liftRide)return false;
      if(route?.passage)dropPassage();
      pace=1;
      if(kind==='walk'){
        const dest=target.gate?{...target.gate,name:target.name,site:target}:target;
        const path=option?.points;
        if(strollTo(dest,path&&distance(feet,path[0])<.01?path:null)){
          msg('沿步道前往 '+route.name+' · G 调速，方向键接管');return true;
        }
        msg('当前位置没有连通的步道');return false;
      }
      if(option?.attraction&&kind==='water'){
        const q=option.pier,link={kind,target,landing:q};
        if(option.access.kind==='walk'){
          if(mode==='car'&&!change('walk',yaw))return false;
          if(mode!=='walk')return false;
          walkPier(q,link);
          msg('沿栈桥步行 · 到水边自动登艇');
        }else{
          if(!go(q.start,'road',yaw))return false;
          route.id='water-'+q.port;route.connection=link;
          msg('先到 '+q.name+' · R 自动驾驶，停车后步行换艇');
        }
        return true;
      }
      if(option?.access){
        const rail=kind==='rail',entry=rail?option.origin:option.pier;
        const connection={kind,target:rail?option.stop:target};
        const toPier=kind==='water'&&option.access.kind==='road';
        if(toPier&&mode==='car'&&G.distance(feet,entry.station)<1.25){
          if(!change('walk',yaw))return false;
          walkPier(entry.quay,connection);
          msg('沿栈桥步行 · 到水边自动换艇');
          return true;
        }
        if(!go(entry,rail||toPier?'road':'air',yaw))return false;
        route.connection=connection;
        msg(rail?'先驾车到 '+entry.name+' · R 自动驾驶，到站换乘列车':
          toPier?'先驾车到 '+entry.name+' · R 自动驾驶，沿栈桥换艇':
          '先飞往 '+entry.name+' · 水面着陆后换乘快艇');
        return true;
      }
      if(kind==='water'){
        if(mode!=='ship'&&(mode!=='walk'||!change('ship'))){
          msg('请在河岸按 E 上船，或在地球图选择水面降落');return false;
        }
        if(!plan(target,'water')){
          msg('这里没有连通的航道，请选择本水系或沿海航点');return false;
        }
        msg('航道已标出 · W / S 调速，A / D 掌舵，R 自动航行');return true;
      }
      if(kind==='rail'){
        target=option?.stop||target;
        if(mode==='car'&&!change('walk'))return false;
        if(mode==='walk'){
          const trip=SB.trainTrip(station(),target);
          return startService(trip,{view:option?.passenger?2:0,passenger:!!option?.passenger},!option?.manual);
        }
        if(!embark(target))return false;
        cruise=true;msg('开往 '+target.name+' · W / S 可接管列车');return true;
      }
      const fly=kind==='air';
      if(G.distance(feet,target.gate||target)<1){msg('已在目的地');return false;}
      if(!fly&&(mode==='plane'||mode==='ship')){msg('请先在陆地降落，或直接飞往目的地');return false;}
      if(!fly&&mode==='boat'&&!change('walk'))return false;
      if(!change(fly?'plane':'car',yaw,fly&&target.kind!=='air'))return false;
      if(fly&&trial.run){
        // Leave the ring course before planning so the autopilot receives
        // all the runway legs for the new flight.
        trial.stop();fixed=target.kind==='air';strip=null;phase=fixed?'fly':'';
      }
      if(!plan(target,kind,fly)){
        if(!fly)msg('没有可到达的公路，请改选路口或航线');
        return false;
      }
      trial.stop();
      manoeuvre=null;
      constant=0;if(fly&&!fixed)velocity=0;
      msg(fly?fixed?'自动滑跑和降落 · G 调倍速，方向键接管':'直升机已起飞 · G 调倍速，方向键接管':
        route.blocked?'请先手动驶回公路':'已设公路导航 · W 加速，A / D 转向，R 自动驾驶');
      return true;
    }
    function autopilot(){
      if(service){service.toggle();return;}
      if(trial.run){msg('计时挑战需要手动驾驶');return;}
      if(!route){msg('先在地球图上选择目的地');return;}
      constant=0;
      if(train?.walking)train.platform();
      if(mode==='train'&&train.ended){
        const {stock,weather,view,rate,seat}=train.save();
        embark(SB.stopById(route.from),null,{stock,weather,view,rate,seat});cruise=true;msg('已发车 · 返回 '+route.name);return;
      }
      if(mode==='walk'&&route.kind==='walk'){cancel();return;}
      if(mode==='walk'&&!change('car'))return;
      if(mode==='ship'&&!cruise&&(route.i!==1||distance(feet,route.points[0])>.1)&&!plan(destination(),'water')){
        msg('已离开航道，靠近蓝色航线后重试');return;
      }
      if(!cruise&&mode==='plane'){
        const link=route.connection;
        if(!plan(destination(),'air'))return;
        route.connection=link;
      }
      if(mode!=='plane'&&route.kind==='road'&&!cruise){
        const link=route.connection;
        if(!plan(destination(),'road'))return;
        route.connection=link;
        if(link?.landing)route.id='water-'+link.landing.port;
        manoeuvre=null;
      }
      cruise=!cruise;waiting=false;
      if(!cruise&&mode!=='train'&&mode!=='car'&&mode!=='ship')velocity=0;
      msg(cruise?'自动驾驶 · G 调倍速，方向键接管':'已接管 · 导航保留');
    }
    function cancel(){
      if(liftRide){route.cancel=true;msg('到层后结束导航');return;}
      if(route?.passage){dropPassage();msg('已切换为步行');return;}
      constant=0;
      if(service){service.release();return;}
      if(trial.run){trial.stop();msg('已退出计时挑战');return;}
      if(mode==='tour'){leaveTour();return;}
      if(mode==='train'){
        cruise=false;velocity=0;train.trip.v=0;train.trip.jerk=0;
        if(atPlatform())openDoors();else msg('列车已停车 · 按 A 继续行驶');
        return;
      }
      route=null;cruise=waiting=false;velocity=0;msg('导航已结束');
    }
    function arrive(){
      constant=0;
      const destination=route?.name,spot=route?.spot,transfer=route?.transfer,connection=route?.connection;
      const parking=route?.walkTo,boarding=route?.boarding;
      if(mode==='car'&&route?.foot&&spot&&cruise&&distance(feet,spot)>(spot.building?3:9)&&
        strollTo(spot,distance(feet,route.foot[0])<.0004?route.foot:null)){
        msg('已到停车点 · 步行 '+G.metres(route.length)+' 前往 '+spot.name);return;
      }
      if(route?.via){
        if(spot.site===area()&&plan(spot,'road',cruise)){
          velocity=0;
          msg('已进入 '+area().name+' · 继续前往 '+spot.name);
          return;
        }
        const gap=G.distance(feet,spot);
        route=null;cruise=waiting=false;velocity=0;
        msg(gap<5?'已抵达 '+spot.name:'已到入口，距'+spot.name+' '+G.metres(gap)+' · 建议下车步行');
        return;
      }
      route=null;cruise=waiting=false;velocity=0;
      if(mode==='plane'&&atCourse()){
        onWaterway();
      }else if(mode==='plane'&&onSea()){
        first=false;floatBoat();
      }else if(mode==='plane'){
        const clear=stream.findPoint(feet.x,feet.z);
        if(clear){feet.copy(clear);mode='walk';first=false;air=0;phase='';fixed=false;strip=null;}
        else{feet.y=air=92;msg('此处有障碍，已复飞');return;}
      }
      if(connection){
        const {kind,target}=connection;
        if(kind==='rail'&&mode==='car'&&station()&&change('walk')&&go(target,'rail',0))return;
        if(connection.landing&&mode==='car'&&distance(feet,connection.landing.start)<2.5&&change('walk')){
          walkPier(connection.landing,connection);
          msg('已停车 · 沿木栈桥步行换艇');
          return;
        }
        if(kind==='water'&&parking&&mode==='car'&&change('walk')&&route?.boarding){
          route.connection=connection;
          msg('已停车 · 沿栈桥步行，到水边换艇');
          return;
        }
        if(kind==='water'&&boarding&&mode==='walk'){
          shore=coastline();
          if(shore&&distance(feet,shore)<18)change('ship');
        }
        if(kind==='water'&&mode==='ship'&&go(target,'water',0)){
          cruise=true;msg((gardenBoat()?'已登画舫':'已换乘快艇')+' · 开往 '+route.name+'，方向键接管');return;
        }
        msg('已抵达 '+destination+' · 按 T 选择下一段路线');return;
      }
      if(transfer&&mode==='walk'){
        const d=distance(feet,transfer);
        let path=d>1&&d<48;
        for(let j=0;path&&j<=Math.ceil(d*2);j++){
          const u=j/Math.ceil(d*2);
          path=clear(feet.x+(transfer.x-feet.x)*u,feet.z+(transfer.z-feet.z)*u);
        }
        if(path){
          route={kind:'walk',points:[feet.clone(),transfer],i:1,name:destination,end:transfer,length:d,remaining:d};
          cruise=true;msg('已在空地着陆 · 步行 '+Math.round(d)+' m 到达入口，方向键接管');return;
        }
        if(d>1){msg('已在附近空地着陆，距目的地 '+G.metres(d));return;}
      }
      if(parking&&mode==='car')msg('已到 '+destination+' · F 下车沿栈桥步行，E 登艇');
      else if(boarding&&mode==='walk')msg('已到 '+destination+' · 按 E 登艇');
      else if(mode==='boat')msg('已降落在水道 · W / S 调速，A / D 操舵');
      else if(mode==='ship')msg('已抵达 '+(destination||'水面')+' · 靠岸按 E 下船');
      else if(mode==='car'&&spot&&G.distance(feet,spot)>4)
        msg('距'+spot.name+' '+G.metres(G.distance(feet,spot))+' · 按 F 下车步行');
      else if(destination)msg('已抵达 '+destination+(mode==='car'?' · F 下车':''));
      else msg('已降落');
    }
    function startTrial(){
      if(trial.run){cancel();return;}
      const course=trial.offer(stream,feet);
      if(!course||!change(course.mode))return false;
      route=null;climbing=cruise=waiting=false;velocity=bank=0;
      constant=0;
      trial.begin(stream,feet,course);
      if(mode==='plane'){fixed=true;phase='fly';strip=null;}
      bearing=towards(feet,trial.run.points[1]);
      return true;
    }
    // Sweep along both axes in short increments, including at maximum road speed.
    function advance(dx,dz,r,slide){
      const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.43));
      const ax=dx/count,az=dz/count;
      for(let j=0;j<count;j++){
        let x=G.wrap(feet.x+ax),z=clamp(feet.z+az,-G.pole,G.pole);
        let y=stream.floor(x,z,r,feet.y);
        const ok=()=>y!=null&&Math.abs(y-feet.y)<.52&&(y>5||!stream.waterAt(x,z))&&!stream.railway.occupied(x,y,z,r);
        if(!ok()&&slide){x=feet.x;y=stream.floor(x,z,r,feet.y);}
        if(!ok()&&slide){x=G.wrap(feet.x+ax);z=feet.z;y=stream.floor(x,z,r,feet.y);}
        if(!ok())return false;
        feet.set(x,y,z);
      }
      return true;
    }
    function updateRoad(dt){
      if(!route||route.kind!=='road')return;
      if(cruise)return;
      if(stuck>0){stuck=0;return;}
      const {points}=route;
      let p=points[route.i];
      while(p&&distance(feet,p)<(route.i===points.length-1?.48:5)){
        if(++route.i>=points.length){arrive();return;}
        p=points[route.i];
      }
      if(!p){arrive();return;}
      route.remaining=distance(feet,p)+p.left;
      reroute-=dt;
      if(!cruise&&reroute<=0){
        const a=points[route.i-1],dx=p.x-a.x,dz=p.z-a.z;
        const k=clamp(((feet.x-a.x)*dx+(feet.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
        if(Math.hypot(feet.x-a.x-k*dx,feet.z-a.z-k*dz)>13){
          const link=route.connection;
          if(plan(destination(),'road'))route.connection=link;
        }
        reroute=.65;
      }
    }
    function toggleSpeed(){
      if(mode!=='car')return;
      if(trial.run){msg('计时赛请手动控制车速');return;}
      if(constant){constant=0;msg('已取消定速');return;}
      if(velocity<-.1){msg('前进行驶时可开启定速');return;}
      cruise=false;
      constant=velocity>1?velocity:50/3.6;
      msg('定速 '+Math.round(constant*3.6)+' km/h · A / D 转向，S 或空格取消');
    }
    // Sweep the chassis, axles and both bumper corners, including during
    // rotation. Steering in front of a narrow opening cannot swing a corner
    // through a wall, a tree, a viaduct pier or over the edge of a bridge.
    const shape=[[0,-1.14,1.13],[0,1.14,1.13],
      [-.81,-1.94,.43],[.81,-1.94,.43],[-.81,1.94,.43],[.81,1.94,.43]];
    function carGround(x,z,a){
      const y=stream.floor(x,z,1.13);
      if(y==null||stream.waterAt(x,z))return null;
      const sn=Math.sin(a),cs=Math.cos(a);
      for(const [u,v,r] of shape){
        const sx=G.wrap(x+cs*u+sn*v),sz=z-sn*u+cs*v;
        const h=stream.floor(sx,sz,r);
        if(h==null||h<-.21&&stream.waterAt(sx,sz)||Math.abs(h-y)>.27+.21*Math.hypot(u,v))return null;
      }
      const yaw=mode==='car'?SB.steering(bank,velocity):0;
      for(const {pivot,w,front} of car.axles){
        const {x:u,z:v}=pivot.position;
        const edge=.171+(front?w.userData.radius*Math.abs(Math.sin(SB.wheelYaw(yaw,u))):0);
        const h=stream.floor(G.wrap(x+cs*u+sn*v),z-sn*u+cs*v,edge);
        if(h==null||Math.abs(h-y)>.63)return null;
      }
      return y;
    }
    // The body leans on a turn. Keep each contact patch on its own piece
    // of road without feeding suspension motion into the steering angle.
    function settleAxles(){
      const {root}=car,upY=Math.max(.85,Math.cos(grade)*Math.cos(root.rotation.z));
      for(const {pivot,w} of car.axles){
        const axle=pivot.position,r=w.userData.radius;
        step.set(axle.x,0,axle.z).applyQuaternion(root.quaternion);
        const h=above(G.wrap(feet.x+step.x),feet.z+step.z)??feet.y;
        axle.y=clamp((h+.005+r-root.position.y-step.y)/upY,r-.21,r+.21);
      }
    }
    // Dynamic traffic is checked only when entering or moving the car.
    // A passing saloon must not turn into a permanent obstruction in a plan.
    function onTraffic(x,y,z,a){
      const u=Math.sin(a)*1.15,v=Math.cos(a)*1.15;
      return stream.railway.occupied(x-u,y,z-v,1.26)||stream.railway.occupied(x+u,y,z+v,1.26);
    }
    function parkingHeading(a){
      for(const delta of [0,.33,-.33,.65,-.65,1.1,-1.1,Math.PI/2]){
        if(!onTraffic(feet.x,feet.y,feet.z,a+delta)&&carGround(feet.x,feet.z,a+delta)!=null)return a+delta;
      }
      return null;
    }
    function roll(dx,dz,turn){
      trafficHit=false;
      const d=Math.hypot(dx,dz),n=Math.max(1,Math.ceil((d+2.54*Math.abs(turn))/.38));
      const x0=feet.x,z0=feet.z,a0=bearing;
      for(let i=1;i<=n;i++){
        const u=i/n,x=G.wrap(x0+dx*u),z=clamp(z0+dz*u,-G.pole,G.pole),a=a0+turn*u;
        const y=carGround(x,z,a);
        trafficHit=y!=null&&onTraffic(x,y,z,a);
        if(y==null||Math.abs(y-feet.y)>.42||trafficHit){
          if(constant&&contactDelay<=0){msg('前方有障碍 · 定速已解除');contactDelay=2;}
          velocity=constant=0;return false;
        }
        if(!area()&&d>.01&&y-feet.y>.185*d/n+.0002){
          const fx=x-1.35*dx/d,fz=z-1.35*dz/d,back=above(fx,fz);
          if(back!=null&&y-back>.265&&back>-.19&&roads.nearest(x,z).d>9){
            if(contactDelay<=0){msg('坡度过大 · 沿缓坡或公路绕行');contactDelay=3;}
            velocity=constant=0;return false;
          }
        }
        bearing=a;feet.set(x,y,z);
      }
      return true;
    }
    // Reverse the wheel at the two changes of gear. Three tangent arcs
    // return the car to the same point with a new heading, useful on a
    // two-lane road where a full turn would extend beyond the shoulder.
    let manoeuvre=null;
    function turnAround(delta){
      const total=Math.abs(delta),sign=Math.sign(delta);
      for(const rounds of [1,2,3,4]){
        const half=total/(2*rounds),beta=Math.asin(Math.sin(half)*.5);
        for(const start of [1,-1]){
          const legs=[];
          let x=feet.x,z=feet.z,a=bearing,blocked=false;
          for(let j=0;j<rounds;j++){
            for(const [arc,reverse] of [[half-beta,false],[2*beta,true],[half-beta,false]]){
              const dir=reverse?-start:start,R=5.7;
              legs.push({dir,curvature:sign*dir/R,left:arc*R});
              const n=Math.ceil(arc*R/.13),rot=sign*arc/n;
              for(let k=0;k<n;k++){
                const d=dir*2*R*Math.sin(Math.abs(rot)*.5);
                x-=Math.sin(a+rot/2)*d;z-=Math.cos(a+rot/2)*d;a+=rot;
                if(carGround(x,z,a)==null){blocked=true;break;}
              }
              if(blocked)break;
            }
            if(blocked)break;
          }
          if(!blocked)return legs;
        }
      }
      return null;
    }
    // Back out of a cul-de-sac when even a multi-point turn would catch
    // the outside front corner. Trace the clear part of the route in
    // reverse, then re-evaluate where there is room for the turn.
    function reverseOut(){
      const q=follow.cursor(route,feet);
      const length=Math.min(q.left,11.5);
      if(length<.4)return;
      const goal=follow.ahead(q,length),aim=angle(towards(feet,goal)-bearing-Math.PI);
      if(Math.abs(aim)>.88)return;
      const steering=clamp(-2*Math.sin(aim)/length,-.175,.175);
      let best=0,leg;
      for(const curve of [steering,0,.064,-.064,.128,-.128,.177,-.177]){
        for(let d=.12;d<=length;d+=.12){
          const a=-d*curve,scale=Math.abs(a)<.0001?d:2*d*Math.sin(a*.5)/a;
          const x=G.wrap(feet.x+Math.sin(bearing+a*.5)*scale),z=feet.z+Math.cos(bearing+a*.5)*scale;
          const y=carGround(x,z,bearing+a);
          if(y==null||onTraffic(x,y,z,bearing+a))break;
          if(d<1.4)continue;
          const pt=follow.ahead(q,d);
          const score=d-distance(pt,{x,z})*2-4*Math.abs(angle(pt.yaw-bearing-a-Math.PI));
          if(score>best){
            best=score;leg={dir:-1,curvature:curve,left:d,parking:true};
          }
        }
      }
      if(leg)return [leg];
    }
    // Correct the path in confined districts using short, drivable arcs.
    // The centreline found by the public planner can clear a bollard while
    // the outside front corner of the car still clips it. Search in (x,z,yaw)
    // for a clear pose farther down the *same* route, allowing a reverse shunt.
    function leaveObstruction(){
      const start=follow.cursor(route,feet),span=Math.min(17,start.left);
      if(span<.18)return;
      const goals=[];
      for(let d=span;d>=Math.min(5,span);d-=1.6){
        const target=follow.ahead(start,d);
        goals.push({...target,d});
      }
      const queue=[],best=new Map(),step=1.14;
      const key=n=>Math.round((n.x-feet.x)*2.2)*32768+Math.round((n.z-feet.z)*2.2)*128+
        (Math.round(n.yaw*48/(2*Math.PI))%48+48)%48;
      function push(n){
        const id=key(n);
        if((best.get(id)??Infinity)<=n.cost)return;
        best.set(id,n.cost);
        let dist=Infinity,hit=null;
        for(const goal of goals){
          const gap=distance(goal,n),error=Math.abs(angle(goal.yaw-n.yaw));
          if(gap<.87&&error<.41&&n.cost>0){hit=goal;break;}
          dist=Math.min(dist,gap+error*2.9+span-goal.d);
        }
        if(hit){
          const legs=[];
          for(let p=n;p.prev;p=p.prev){
            const part=legs[0];
            if(part&&part.dir===p.dir&&part.curvature===p.curve)part.left+=step;
            else legs.unshift({dir:p.dir,curvature:p.curve,left:step,parking:true});
          }
          return legs;
        }
        n.score=n.cost+dist*1.47;
        let j=queue.length;
        while(j>0&&queue[(j-1)>>1].score>n.score){queue[j]=queue[(j-1)>>1];j=(j-1)>>1;}
        queue[j]=n;
      }
      function pop(){
        const n=queue[0],item=queue.pop();
        if(queue.length){
          let j=0;
          while(j*2+1<queue.length){
            let k=j*2+1;
            if(k+1<queue.length&&queue[k+1].score<queue[k].score)k++;
            if(queue[k].score>=item.score)break;
            queue[j]=queue[k];j=k;
          }
          queue[j]=item;
        }
        return n;
      }
      push({x:feet.x,z:feet.z,y:feet.y,yaw:bearing,cost:0});
      for(let n=0;n<1400&&queue.length;n++){
        const p=pop();
        if(p.cost>best.get(key(p))||p.cost>span*2.25+9)continue;
        for(const dir of [1,-1])for(const curve of [0,.095,-.095,.181,-.181]){
          let {x,z,y,yaw}=p,ok=true;
          // Match the bumper sweep of the slow parking manoeuvre. A
          // slanted courtyard wall can fall between coarser samples.
          const checks=15,rot=step*dir*curve/checks,d=curve?2*Math.sin(rot*.5)/curve:dir*step/checks;
          for(let i=0;i<checks;i++){
            x-=Math.sin(yaw+rot*.5)*d;z-=Math.cos(yaw+rot*.5)*d;yaw+=rot;
            const h=carGround(x,z,yaw);
            if(h==null||Math.abs(y-h)>.39||onTraffic(x,h,z,yaw)){ok=false;break;}
            y=h;
          }
          if(!ok)continue;
          const cost=p.cost+step*(dir<0?1.34:1)+(p.dir&&p.dir!==dir?1.84:0)+
            Math.abs(curve-(p.curve||0))*.71;
          const result=push({x,z,y,yaw,curve,dir,cost,prev:p});
          if(result)return result;
        }
      }
    }
    // Scan the swept front bumper along the steering arc before entering
    // a queue. Give traffic time to move before planning a reversing manoeuvre.
    function trafficGap(curve){
      if(!stream.railway.hasCars)return Infinity;
      const end=Math.min(40,2+velocity*velocity/24);
      const k=clamp(curve,-.202,.202);
      for(let d=.66;d<end&&Math.abs(k*d)<1.42;d+=.98){
        const t=k*d*.5,m=bearing+t,chord=Math.abs(t)>.0001?2*Math.sin(t)/k:d;
        const x=feet.x-Math.sin(m)*chord,z=feet.z-Math.cos(m)*chord;
        if(onTraffic(x,feet.y,z,m+t))return d;
      }
      return Infinity;
    }
    function driveAuto(h,boost){
      const action=follow.steer(route,feet,bearing,velocity);
      const {delta,curve,rem,final,done}=action;
      if(!manoeuvre&&done){arrive();return;}
      if(!manoeuvre&&Math.abs(delta)>1.15&&Math.abs(velocity)<.52){
        manoeuvre=turnAround(delta);
        if(!manoeuvre&&route.spot?.site?.campus&&Math.abs(delta)>2.3)manoeuvre=reverseOut();
      }
      const gear=manoeuvre?.[0];
      let goal=action.target;
      const local=route.spot&&!route.via;
      if(local){
        // Keep the car slow in a forecourt. A clear, straight bridge or
        // avenue has room to accelerate and brake before the next bend.
        const straight=Math.abs(delta)<.064?Math.max(0,distance(feet,route.points[route.i])-12):0;
        goal=Math.min(goal,7.8+Math.min(6.2,.24*straight));
      }
      if(boost&&goal>=37.9&&Math.abs(delta)<.09){
        const next=route.points[route.i];
        goal=Math.min(65,Math.sqrt(19*distance(feet,next)+next.limit**2));
      }
      if(!gear&&(route.delay||0)<3.5){
        const gap=trafficGap(curve);
        if(gap<Infinity){
          goal=Math.min(goal,Math.sqrt(24*Math.max(0,gap-1)));
          if(gap<1)route.delay=(route.delay||0)+h;
        }else route.delay=0;
      }
      if(!gear&&Math.abs(delta)>1.15&&Math.abs(velocity)>.52)goal=0;
      if(gear){
        const next=manoeuvre[1];
        const room=next?.dir===gear.dir?gear.left+next.left:gear.left;
        goal=gear.dir*Math.min(gear.parking?3.45:3.85,Math.sqrt(12*room)+.32);
      }
      velocity=approach(velocity,goal,h*(Math.abs(velocity)>Math.abs(goal)?19:10.2));
      let ds=velocity*h;
      if(gear)ds=gear.dir*Math.min(gear.left,Math.abs(ds));
      else if(final&&velocity>0)ds=Math.min(ds,rem);
      // Pure pursuit controls the steering rack. The same bicycle model
      // advances manual and automatic driving and drives both front tyres.
      const full=SB.steering(1,velocity);
      const desired=clamp(-Math.atan(2.743*(gear?gear.curvature:curve))/full,-1,1);
      bank=gear?desired:approach(bank,desired,h*(Math.abs(velocity)<6?8.8:5.5));
      const curvature=gear?gear.curvature:-Math.tan(SB.steering(bank,velocity))/2.743;
      const rot=ds*curvature,mid=bearing+rot*.5;
      const chord=Math.abs(rot)>.00001?2*Math.sin(rot*.5)/curvature:ds;
      if(!roll(-Math.sin(mid)*chord,-Math.cos(mid)*chord,rot)){
        velocity=0;
        if(trafficHit&&(route.delay||0)<3.5){route.delay=(route.delay||0)+h;return;}
        stuck+=h;
        if(route.spot&&G.distance(feet,route.spot)<16){arrive();return;}
        if(route.spot?.site?.campus&&distance(feet,route.end)<8&&strollTo(route.spot)){
          msg('已停在路边 · 沿步道前往 '+route.name);return;
        }
        // Re-plan from the actual pose if a shunt made progress but its
        // outside wheel met a kerb. Never retry at the same obstruction.
        const campus=route.spot?.site?.campus;
        const moved=route.lastBlock?distance(feet,route.lastBlock):Infinity;
        if(moved>2||campus&&route.shunts<3&&(moved>.44||Math.abs(angle(bearing-route.blockYaw))>.22)){
          route.shunts=moved>2?1:route.shunts+1;
          route.lastBlock=feet.clone();route.blockYaw=bearing;
          manoeuvre=leaveObstruction();
          if(manoeuvre){stuck=0;return;}
        }
        if(stuck>.16){
          // A long walking path is preferable to trying to drive through a
          // garden gate. Continue only when a complete foot route exists.
          if(campus&&distance(feet,route.spot)<270&&strollTo(route.spot)){
            msg('前方道路狭窄 · 已靠边停车，步行 '+G.metres(route.length)+' 到 '+route.name);return;
          }
          manoeuvre=null;cruise=false;stuck=0;
          msg('前方有障碍 · 请手动驶回公路');
        }
        return;
      }
      if(ds)stuck=0;
      if(route.delay&&velocity>2)route.delay=0;
      if(gear&&(gear.left-=Math.abs(ds))<.00001){
        if(gear.dir!==manoeuvre[1]?.dir)velocity=0;
        manoeuvre.shift();
        if(!manoeuvre.length)manoeuvre=null;
      }
    }
    function drive(turn,fly,brake,boost,dt){
      contactDelay-=dt;
      if(cruise&&route?.kind==='road'){
        const n=Math.ceil(dt/.034);
        for(let j=0;j<n&&cruise&&route?.kind==='road';j++)driveAuto(dt/n,boost);
      }else{
        manoeuvre=null;
        if(brake||fly<-.04)constant=0;
        const accel=fly*velocity<0?21:fly<0?8:boost?17:11;
        const limit=boost?66:37;
        velocity=brake?approach(velocity,0,dt*39):constant?approach(velocity,constant,dt*accel):Math.abs(fly)>.04?
          approach(velocity,fly*(fly<0?12:limit),dt*accel):approach(velocity,0,dt*6.9);
        bank+=(turn-bank)*(1-Math.exp(-dt*9));
        const ds=velocity*dt,rot=-ds*Math.tan(SB.steering(bank,velocity))/2.743;
        const a=bearing+rot*.5;
        if(ds)roll(-Math.sin(a)*ds,-Math.cos(a)*ds,rot);
      }
      updateRoad(dt);
    }
    function railDrive(fly,brake,boost,yaw,pitch,dt){
      const was=train.ended;
      const state=train.move(dt,cruise,fly,brake,boost,yaw,pitch,SB.solar?.hour??9);
      railPose(state.distance-(route.length-route.remaining));
      velocity=state.speed;
      if(state.finished){
        railPose(route.remaining);cruise=false;velocity=0;
        if(!was)msg('已抵达 '+route.name+' · E 下车，A 返程');
      }
    }
    function sail(turn,fly,brake,boost,dt){
      const count=Math.ceil(dt/.04),initial=bearing;
      for(let tick=0;tick<count;tick++){
        // Never hide an entire bend between frames at high passage rates.
        if(tick&&dt>.24&&Math.abs(bearing-initial)>.145)break;
        const h=dt/count,auto=cruise&&route?.kind==='water';
        let rot=0,ds;
        if(auto){
          const {curve,delta,rem,target,final,done}=follow.steer(route,feet,bearing,velocity);
          if(done){arrive();break;}
          const desired=Math.abs(delta)>1.04?Math.min(target,1.1):gardenBoat()?Math.min(target,9.8):target;
          velocity=approach(velocity,desired,h*(velocity>desired?16:8.2));
          ds=Math.min(velocity*h,final?rem:Infinity);
          rot=clamp(curve*ds,-1.69*h,1.69*h);
          if(Math.abs(delta)>1.25)rot=Math.sign(delta)*1.69*h;
          bank+=(clamp(-rot/h,-1,1)-bank)*(1-Math.exp(-h*7));
        }else{
          velocity=approach(velocity,brake?0:fly*(fly<0?9:gardenBoat()?(boost?22:12):boost?42:22),h*(brake?24:fly?9:4));
          bank+=(turn-bank)*(1-Math.exp(-h*4));
          rot=-bank*h*(velocity<-.6?-1:1)*1.34;ds=velocity*h;
        }
        const n=Math.max(1,Math.ceil(Math.abs(ds)/.51));
        for(let j=0;j<n;j++){
          const a=bearing+rot/(2*n),x=G.wrap(feet.x-Math.sin(a)*ds/n);
          const z=clamp(feet.z-Math.cos(a)*ds/n,-G.pole,G.pole);
          if(!hull(x,z,bearing+rot/n)){
            if(Math.abs(velocity)>2||auto)msg('前方是河岸或桥墩 · 倒车转舵，靠岸按 E 下船');
            if(hull(feet.x,feet.z,bearing+rot/n))bearing+=rot/n;
            velocity=0;cruise=false;return;
          }
          bearing+=rot/n;
          feet.set(x,stream.waterLevel(x,z),z);
        }
        if(!auto&&route?.kind==='water'){
          const q=follow.cursor(route,feet);
          if(q.error>20&&(reroute-=h)<=0){plan(destination(),'water');reroute=1;}
          if(route?.remaining<1.6){arrive();break;}
        }
      }
    }
    function landRotor(){
      const pad=sky.pad(feet,45);
      if(pad.obstruction>1.4){msg('下方没有安全空地 · 请换个降落点');return false;}
      const gap=G.distance(feet,pad);
      waiting=true;cruise=false;route=null;climbing=false;velocity=0;
      if(gap>.04){
        route={kind:'air',end:pad,i:1,points:[feet.clone(),pad],length:gap,remaining:gap,name:'附近空地',aligned:true};
        cruise=true;waiting=false;
      }
      msg(gap>1?'正在寻找附近空地降落':'正在垂直降落，方向键可中止');
      return true;
    }
    function moveAir(dx,dz,alt,dt,runway=false){
      // At low altitude account for the whole rotor/wing and the swept
      // trajectory. Hold short of an obstacle until the aircraft clears it.
      const extent=fixed?9.3:4.42;
      const free=runway||Math.min(alt,air)>185;
      const high=free?0:sky.sweep(feet,dx,dz,extent);
      const floor=high>.36?high+1.65+(fixed?6:2)*Math.abs(bank):0;
      if(floor&&air<floor){
        air=Math.min(2800,Math.max(air,Math.min(floor+.42,air+dt*(trial.run?38:67)),alt));velocity=0;
        return false;
      }
      feet.x=G.wrap(feet.x+dx);feet.z=clamp(feet.z+dz,-G.pole,G.pole);
      air=clamp(Math.max(floor,alt),0,2800);
      return true;
    }
    function runwayStep(fly,brake,dt){
      const r=SB.runway(strip);
      if(phase==='parked'){
        if(fly)msg('已停稳 · 按 X 下机后可再次登机');
        return;
      }
      bearing=bank=0;air=r.ground;
      if(phase==='rollout'){
        const left=Math.max(0,feet.z-r.stop);
        const v=Math.sqrt(2*6.9*left);
        velocity=approach(velocity,Math.min(v,39),dt*11);
        feet.z-=Math.min(left,velocity*dt);
        if(route)route.remaining=left;
        if(left<.1||velocity<.2){
          phase='parked';velocity=0;route=null;cruise=false;first=false;
          msg('已在 '+strip.name+' 停稳 · 按 X 下机');
        }
        return;
      }
      velocity=approach(velocity,brake||fly<0?0:fly>0||cruise?71:velocity,dt*(brake?45:38));
      phase=velocity>.01?'roll':'ready';
      feet.z-=Math.min(velocity*dt,Math.max(0,feet.z-r.z+91));
      if(velocity>=39){phase='climb';climbing=true;}
      else if(feet.z<=r.z-90.99){
        velocity=0;phase='parked';msg('滑跑距离不足 · X 下机后重新起飞');
      }
    }
    // Integrate the nose and displacement together. Slow into large turns
    // so a short leg can still be intercepted without circling its endpoint.
    function flyLeg(p,cap,turnRate,dt,y,runway=false){
      const d=G.distance(feet,p);
      const delta=d>.015?angle(towards(feet,p)-bearing):0;
      const gain=Math.abs(delta),swing=clamp(delta,-turnRate*dt,turnRate*dt);
      const dir=bearing+swing*.5;
      bearing+=swing;
      bank+=((runway?0:clamp(-delta*1.2,-1,1))-bank)*(1-Math.exp(-dt*5));
      const lock=gain<.003||d<.03;
      const limit=lock?cap:Math.min(cap,d*turnRate/(1.6*Math.max(.02,gain)));
      const ds=Math.min(d,Math.max(0,limit)*dt*(.32+.68*Math.max(0,Math.cos(delta))));
      const dx=lock&&d?G.wrap(p.x-feet.x)*ds/d:-Math.sin(dir)*ds;
      const dz=lock&&d?(p.z-feet.z)*ds/d:-Math.cos(dir)*ds;
      velocity=dt?ds/dt:0;
      if(!moveAir(dx,dz,y,dt,runway))return Infinity;
      return G.distance(feet,p);
    }
    function approachRunway(dt){
      const k=route.i,p=route.points[k],left=route.left[k],d=G.distance(feet,p);
      const end=route.points.length-1;
      let cap,alt,ground=false;
      if(k===end-1){
        phase='flare';ground=true;
        alt=SB.runway(G.index.get(route.id)).ground+Math.min(19,d*.216);
        cap=39+d*.135;bearing=bank=0;
      }else if(k===end-2){
        phase='approach';alt=19+d*.5;cap=Math.min(86,51+d*.21);
      }else if(phase==='climb'){
        cap=Math.min(110,velocity+dt*46);alt=118;
      }else{
        const travel=Math.max(0,route.length-left-d);
        alt=Math.min(2180,Math.max(133,route.length*.155),140+travel*.72,112+d*.57);
        cap=Math.min(Math.max(106,route.length/14),261,65+d*.49,115+travel*.47);
      }
      const y=approach(air,alt,dt*(phase==='climb'?55:Math.max(90,Math.abs(air-alt)*2.3+160)));
      const gap=flyLeg(p,cap,1.54,dt,y,ground);
      if(!Number.isFinite(gap))return;
      route.remaining=left+gap;
      if(gap<.025&&Math.abs(air-alt)<.5){
        if(phase==='climb')phase='fly';
        if(phase==='flare'){
          strip=G.index.get(route.id);phase='rollout';air=SB.runway(strip).ground;velocity=39;
        }
        route.i++;
      }
    }
    function flight(turn,fly,rise,brake,boost,dt){
      if(fixed&&!trial.run&&grounded()){
        runwayStep(fly,brake,dt);feet.y=air;return;
      }
      if(fixed&&!trial.run&&cruise&&route){
        approachRunway(dt);feet.y=air;return;
      }
      if(cruise&&route){
        if(!route.aligned&&G.distance(feet,route.end)<48&&air<146){
          const pad=sky.pad(route.end,32);
          if(pad.obstruction>1.4){cancel();msg('目的地没有安全起降点，请手动找空地');return;}
          route.aligned=true;
          if(G.distance(pad,route.end)>.1){
            route.transfer=route.end;route.end=pad;route.points[1]=pad;
          }
        }
        const d=G.distance(feet,route.end);
        const travel=Math.max(0,route.length-d);
        // Long-haul time compression only at altitude. The last kilometre is flown at approach speed.
        const ground=d<120?Math.max(0,above(feet.x,feet.z)||0):0;
        const alt=Math.min(2200,Math.max(64,route.length*.16),ground+64+travel*.62,ground+4+d*.52);
        const speedLimit=Math.min(Math.max(64,route.length/14),92,22+d*.47,42+travel*.36);
        const y=approach(air,alt,dt*Math.max(32,220+Math.max(0,air-alt)*1.6));
        flyLeg(route.end,air<32&&d>65?0:speedLimit,1.85,dt,y);
        route.remaining=G.distance(feet,route.end);
        if(route.remaining<.05&&air<ground+5&&route.aligned){
          stream.refresh(feet,air);arrive();
        }
      }else if(waiting){
        const ground=Math.max(0,above(feet.x,feet.z)||0);
        velocity=0;air=approach(air,ground+1.8,dt*Math.max(22,air*1.3));
        if(air<ground+2.2)arrive();
      }else{
        const race=trial.run;
        boost=trial.boost(boost,air,dt);
        const limit=race?(boost?76:42)+6*(race.rings?.burst||0):boost?650:126;
        const wing=fixed&&!race;
        const target=wing?Math.max(42,brake?42:fly*limit):Math.max(-.25,fly)*limit;
        velocity=brake&&!wing?0:approach(velocity,target,dt*(boost?245:88));
        if(wing&&phase!=='fly'&&(phase!=='climb'||air>61))phase='fly';
        if(wing&&phase==='climb'&&air<22)turn=0;
        bank+=(turn-bank)*(1-Math.exp(-dt*6));
        bearing-=bank*dt*(boost?.62:1.31);
        const dx=-Math.sin(bearing)*velocity*dt,dz=-Math.cos(bearing)*velocity*dt;
        const aligned=race&&!rise?approach(air,race.points[race.i].y,dt*32):air;
        if(rise||air>=92)climbing=false;
        if(wing&&phase==='climb')rise=1;
        const floor=Math.max(climbing?92:8,Math.max(0,above(feet.x,feet.z)||0)+4);
        const y=clamp(aligned+rise*dt*(boost&&!race?235:wing?56:49),Math.min(floor,air+dt*31),2800);
        moveAir(dx,dz,y,dt);
        if(route)route.remaining=wing?G.distance(feet,route.points[route.i])+route.left[route.i]:G.distance(feet,route.end);
        if(!wing&&route?.remaining<16){waiting=true;velocity=0;}
      }
      if(mode==='plane')feet.y=air;
    }
    let extension=1;
    function cameraPose(cam,yaw,pitch,dt){
      if(mode==='walk'){
        extension=1;
        cam.position.copy(feet);cam.position.y+=1.66;cam.rotation.set(pitch,yaw,0,'YXZ');return;
      }
      const flying=mode==='plane',rail=mode==='train';
      if(mode==='tour'){
        const view=first&&ride.sight;
        if(view&&ride.native){
          cam.position.set(ride.place.x+view.x,view.y,ride.place.z+view.z);
          cam.rotation.set(clamp(pitch+view.pitch,-1.49,1.49),view.yaw+yaw,view.roll,'YXZ');
          return;
        }
        cam.rotation.set(clamp(pitch+(view?view.pitch:ride.tilt*.62-(first?.13:.34)),-1.34,1.1),
          (view?view.yaw:bearing)+yaw,0,'YXZ');
        cam.position.copy(feet);
        if(first)cam.position.y+=1.18;
        else cam.position.add(chase.set(0,2.1,7.8).applyQuaternion(cam.quaternion));
        return;
      }
      if(mode==='ship'&&!first){
        const p=area(),u=feet.x-p?.x,v=feet.z-p?.z;
        const span=p?.id==='bay'?Math.abs(v-SB.models.town.bridge):
          p?.scroll?Math.abs(v-p.scroll.crossing):p?.city?Math.abs(u-([1,10].includes(p.profile)?0:33)):Infinity;
        const arch=p?.monument?.key==='PARK'&&SB.atArch(u,v);
        const under=arch||span<22||W.bridge(feet.x,feet.z,roads,19)>1;
        if(under){
          // Stay below the soffit. Passing a bridge should never put the
          // chase camera up onto its roadway and hide the player.
          const view=bearing+(arch?clamp(angle(yaw),-.13,.13):yaw);
          cam.rotation.set(clamp(pitch-.047,-.22,.32),view,0,'YXZ');
          const d=p?.scroll?2.76:8.1;
          cam.position.copy(feet).add(chase.set(0,0,d).applyAxisAngle(up,view));
          cam.position.y=feet.y+(p?.scroll?1.93:3.05);
          if(p?.scroll)cam.position.addScaledVector(chase.set(0,0,-1).applyAxisAngle(up,bearing),5.3);
          return;
        }
      }
      const tilt=clamp(pitch+grade*.72-(first?0:flying?.29:rail?.33:.193),-1.25,.65);
      cam.rotation.set(tilt,bearing+yaw,0,'YXZ');
      if(first){
        cam.position.set(0,rail?2.3:flying?1.48:1.44,rail?-4.2:flying?-2.39:-.77).applyAxisAngle(up,bearing).add(feet);
      }else if(rail){
        chase.set(9,4.1,28).applyQuaternion(cam.quaternion);
        cam.position.copy(feet).add(chase);
        cam.position.y=Math.max(feet.y+3.6,cam.position.y);
        cam.lookAt(feet.x,feet.y+1.8,feet.z);
      }else{
        const offset=flying?(fixed?16.5:12.9):mode==='ship'?12:7.99;
        chase.set(0,flying||mode==='ship'?3.16:1.7,offset).applyQuaternion(cam.quaternion);
        // Retract before a wall, then lift the eye above the vehicle. A
        // shortened horizontal boom alone would end up inside the rear seat.
        const target=flying?2.18:1.41,n=flying?16:19;
        const terminal=mode==='car'&&area()?.kind==='rail'?area():null;
        let free=1;
        if(!flying||air<185)for(let i=1;i<=n;i++){
          const t=i/n,u=G.wrap(feet.x+chase.x*t),v=feet.z+chase.z*t;
          // A lake is intentionally impassable to feet, but the camera
          // can pass above its surface. Treat only solid banks as walls.
          const h=flying?sky.height(u,v,.32):
            mode==='ship'&&stream.waterAt(u,v)?stream.waterLevel(u,v):stream.floor(u,v,.2);
          // The open doors are tall enough for a walker, but the chase
          // camera would enter the overhead signage as the vehicle turns.
          const door=terminal&&Math.abs(v-terminal.z+7.1)<.48&&Math.abs(u-terminal.x)<11.3;
          if(door||h==null||h+.26>feet.y+target+(Math.max(1.21,chase.y)-target)*t){
            free=Math.max(.015,(i-1.2)/n);break;
          }
        }
        extension=Math.min(free,dt?extension+dt*2.4:1);
        cam.position.copy(feet).addScaledVector(chase,extension);
        cam.position.y=Math.max(feet.y+(flying?1.2:1.15),cam.position.y);
        if(extension<.999){
          const clearance=flying?(fixed?10:7.4):3.5;
          const span=extension*Math.hypot(chase.x,chase.z);
          const lift=Math.sqrt(Math.max(0,clearance*clearance-span*span));
          cam.position.y=Math.max(cam.position.y,feet.y+target+lift);
          cam.lookAt(feet.x,feet.y+target,feet.z);
        }
        if(mode==='car'){
          let roof=sky.cameraRoof(feet,cam.position);
          // A low lintel near an already retracted camera may be in a
          // neighbouring height cell. Slide in until the view can clear
          // the roof of the car, keeping true low overhangs in force.
          if(extension<.58&&roof<feet.y+3){
            for(let i=1;i<=5;i++){
              const t=extension*(1-i*.18);
              step.copy(feet).addScaledVector(chase,t);
              const span=t*Math.hypot(chase.x,chase.z);
              step.y=feet.y+target+Math.sqrt(Math.max(1,12.25-span*span));
              const next=sky.cameraRoof(feet,step);
              if(next<feet.y+3)continue;
              cam.position.copy(step);roof=next;
              cam.lookAt(feet.x,feet.y+target,feet.z);break;
            }
          }
          if(cam.position.y>roof){
            cam.position.y=roof;
            cam.lookAt(feet.x,feet.y+target,feet.z);
          }
        }
      }
    }
    // The cursor follows the very same road or waterway as at normal speed.
    // Time compression is available only on a surveyed straight, and leaves a
    // full braking distance for the ordinary steering and collision solver.
    function longLeg(dt){
      if(!dt||pace<=4||velocity<28||manoeuvre||Math.abs(bank)>.025)return false;
      const car=mode==='car',leg=follow.cursor(route,feet);
      const span=leg.left-leg.next.left,margin=car?174:88;
      if(span<margin+8||leg.error>.15||Math.abs(angle(heading()-bearing))>.003)return false;
      const ahead=Math.min(span-margin,velocity*dt*pace);
      if(ahead<4)return false;
      const a=leg.hit,b=leg.next,f=ahead/span;
      const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
      if(car){
        if(route.spot&&!route.via||G.at(feet.x,feet.z,12)||G.at(x,z,12))return false;
        const road=roads.nearest(feet.x,feet.z);
        if(road.d>.3||!['highway','frontage','spur','scenic','quay'].includes(road.edge.kind))return false;
        if(trafficGap(0)<Infinity||onTraffic(x,feet.y,z,bearing))return false;
        // Any non-trivial bend, including the tangent of a motorway exit,
        // already has a control point. Don't cut across a district or quay.
        const end=roads.nearest(x,z);
        if(end.d>.3||G.at((feet.x+x)/2,(feet.z+z)/2,12))return false;
      }else if(!hull(x,z,bearing)||W.pier(x,z,3)||W.moored(x,z,4))return false;
      feet.x=x;feet.z=z;bearing=leg.pts[leg.i-1].yaw;bank=0;
      route.remaining=leg.left-ahead;
      return true;
    }
    function vehicleStep(turn,fly,rise,brake,boost,dt){
      const fast=cruise&&pace>1&&route&&!service;
      if(fast&&mode!=='plane'&&longLeg(dt))return true;
      if(mode==='plane'){
        if(fast){
          const gap=G.distance(feet,route.points[route.i]||route.end);
          // Retain the full runway roll and turn-in at either end of the trip.
          if(air>205&&(!fixed||phase==='fly')&&gap>1100&&Math.abs(angle(heading()-bearing))<.003)
            dt=Math.max(dt,Math.min(dt*pace,(gap-980)/(fixed?261:92)));
          else dt=Math.min(dt*Math.min(4,pace),.105);
        }
        flight(turn,fly,rise,brake,boost,dt);
      }else{
        const h=fast?Math.min(dt*Math.min(8,pace),.24):dt;
        if(mode==='car')drive(turn,fly,brake,boost,h);
        else{
          // Traverse bends with the ordinary helm and swept hull checks. The
          // final turn into a berth always plays at approach speed.
          const river=fast&&pace>=64&&route.remaining>184&&!G.at(feet.x,feet.z,56);
          sail(turn,fly,brake,boost,river?Math.min(dt*pace,1.48):h);
        }
      }
      return false;
    }
    function walk(cam,turn,fly,yaw,pitch,dt,boost=false,rise=0,brake=false){
      turn=clamp(turn,-1,1);fly=clamp(fly,-1,1);
      previous.copy(feet);clock+=dt;walkCamera=cam;
      if(liftRide){turn=fly=rise=0;brake=false;}
      if((cruise||waiting)&&(turn&&mode!=='train'&&mode!=='tour'||fly||rise||brake)){
        cruise=waiting=false;velocity=mode==='plane'&&!fixed?0:velocity;
      }
      let advanced=false;
      if(!cruise)pace=1;
      if(service)applyFlight(dt,turn,fly,rise,boost,brake);
      else if(mode==='car'||mode==='plane'||mode==='ship')advanced=vehicleStep(turn,fly,rise,brake,boost,dt);
      else if(mode==='walk'&&route?.passage)walkStation(dt,boost);
      else if(mode==='walk'&&route?.onFoot)footStep(dt,boost);
      else if(mode==='walk'&&route?.kind==='walk'){
        if(!cruise)route=null;
        else{
          const d=distance(feet,route.end),f=Math.min(d,dt*walkingPace(boost))/(d||1);
          advance((route.end.x-feet.x)*f,(route.end.z-feet.z)*f,.28,true);
          route.remaining=distance(feet,route.end);
          if(route.remaining<.02||dt>0&&route.remaining>=d)arrive();
        }
      }
      else if(mode==='train')railDrive(fly,brake,boost,yaw,pitch,dt);
      else if(mode==='tour')tourStep(fly,brake,boost,dt);
      else if(mode==='boat'){
        stream.steerBoat(feet,turn,fly,dt,boost,brake);
        bearing=-Math.atan(area().course.slope(area().z-feet.z));
      }
      else{
        bearing=yaw;
        step.set(turn,0,-fly).clampLength(0,1).multiplyScalar(walkingPace(boost)*dt).applyAxisAngle(up,yaw);
        if(step.lengthSq()){advance(step.x,step.z,.28,true);manualLift();}
        updateRoad(dt);
      }
      speed=liftRide&&dt?Math.abs(previous.y-feet.y)/dt:mode==='train'||mode==='tour'&&ride?.native?velocity:pace>1&&cruise?Math.abs(velocity):dt?G.distance(previous,feet)/dt:0;
      stream.refresh(feet,air);
      if(advanced)feet.y=mode==='ship'?stream.waterLevel(feet.x,feet.z):above(feet.x,feet.z)??feet.y;
      trial.tick(area(),mode,previous,feet,dt);
      shore=coastline();
      headlights();

      if(tram){
        tram.root.visible=mode==='tour'&&!first;
        if(tram.root.visible){
          tram.root.position.copy(feet);tram.root.rotation.set(ride.tilt,bearing,0,'YXZ');
          tram.update(dt,velocity,0);
        }
      }
      car.root.visible=mode==='car'&&!first;
      plane.root.visible=mode==='plane'&&fixed&&!first&&!service;
      heli.root.visible=mode==='plane'&&!fixed&&!first;
      const painted=mode==='ship'&&gardenBoat();
      if(painted&&!barge)barge=huafang();
      if(barge)barge.root.visible=painted&&!first;
      ship.root.visible=mode==='ship'&&!first&&!painted;
      if(ship.root.visible&&mast){
        const p=area();
        const low=p?.monument?.key==='PARK'?SB.atArch(feet.x-p.x,feet.z-p.z):p?.scroll?Math.abs(feet.z-p.z-p.scroll.crossing)<19:!!p?.city;
        mast.rotation.x=approach(mast.rotation.x,low?-1.6:0,dt?dt*5:2);
      }
      wake(feet,bearing,mode==='ship'&&!first?velocity:0,clock);
      if(mode==='train'){
        shade.visible=false;guide(feet,null,above);
        stream.tick(feet,mode,speed,yaw,pitch,train.detail?.cam||cam,dt,train);
        return;
      }
      const craft=mode==='car'?car:mode==='ship'?painted?barge:ship:fixed?plane:heli;
      if(mode==='car'){
        const dx=Math.sin(bearing)*1.46,dz=Math.cos(bearing)*1.46;
        const front=above(feet.x-dx,feet.z-dz)??feet.y;
        const back=above(feet.x+dx,feet.z+dz)??feet.y;
        const slope=clamp(Math.atan2(front-back,2.92),-.29,.29);
        grade+=angle(slope-grade)*(dt?1-Math.exp(-dt*19):1);
        const sn=Math.sin(bearing),cs=Math.cos(bearing);
        const right=above(feet.x+cs,feet.z-sn)??feet.y,left=above(feet.x-cs,feet.z+sn)??feet.y;
        crossSlope+=angle(clamp(Math.atan2(right-left,2),-.28,.28)-crossSlope)*(dt?1-Math.exp(-dt*18):1);
      }else grade=crossSlope=0;
      if(craft.root.visible){
        craft.root.position.copy(feet);
        craft.root.position.y+=mode==='plane'?craft.lift:mode==='ship'?Math.sin(clock*2)*.07-.12:.013;
        craft.root.rotation.order='YXZ';craft.root.rotation.y=bearing;
        flare+=((grounded()?0:fixed?clamp(Math.atan2(feet.y-previous.y,speed*dt+.02),-.23,.24):
          clamp(-velocity*.0013,-.14,.08))-flare)*(1-Math.exp(-dt*6));
        craft.root.rotation.x=mode==='plane'?(grounded()?0:phase==='flare'?.046*T.MathUtils.smoothstep(air,.15,1.8):flare):grade;
        craft.update(dt,velocity,bank,Math.sign(velocity)*speed*dt);
        if(mode==='car'){
          craft.root.rotation.z+=crossSlope;
          settleAxles();
        }
      }
      shade.visible=mode==='car'||mode==='plane'&&air<70;
      if(shade.visible){
        shade.scale.set(mode==='car'?1.39:4.8,1,mode==='car'?2.61:3.47);
        shade.position.set(feet.x,(above(feet.x,feet.z)??0)+.064,feet.z);
        shade.rotation.set(grade,bearing,0,'YXZ');
      }
      cameraPose(cam,yaw,pitch,dt);
      if(exitDoor){
        if(!config.motion||mode!=='walk'||distance(feet,exitDoor.point)>1.2||exitDoor.time>=1.19)exitDoor=null;
        else{
          exitDoor.time+=dt;
          const strength=1-T.MathUtils.smoothstep(exitDoor.time,.1,1.19);
          threshold(cam,exitDoor.point,strength*(1-T.MathUtils.smoothstep(distance(feet,exitDoor.point),.05,1.2)));
        }
      }
      if(pendingTrain){
        const b=route.boardTrain;
        if(b.time)threshold(cam,b.door,T.MathUtils.smoothstep(b.time,.39,1.33));
        pendingTrain.platformView(cam);
      }
      guide(feet,route,mode==='ship'?stream.waterLevel:above);
      stream.tick(feet,mode,speed,yaw,pitch,cam,dt,pendingTrain,bearing,liftRide);
    }
    function guidance(){
      if(trial.run)return trial.hint(feet,bearing);
      if(!route)return null;
      if(mode==='tour'){
        if(ride.native){
          const {motion}=ride.native;
          const next=motion.pending??motion.stops.find(o=>o.d>ride.s+1)??motion.stops[0];
          const d=motion.pending?.ahead??((next.d-ride.s+ride.length)%ride.length);
          return {instruction:motion.pending?(next.braking?'进站':'预约下车'):'途经',d,delta:0,
            name:next.name,remaining:d,detail:next.name+' · 第 '+motion.lap+' 圈'};
        }
        const a=ride.place,u=feet.x-a.x,v=feet.z-a.z;
        let spot,dist=Infinity;
        for(const p of ride.stops){
          const d=Math.hypot(p.x-u,p.z-v);
          if(d<dist){spot=p;dist=d;}
        }
        return {instruction:'附近',d:dist,delta:0,name:spot.name,remaining:route.remaining};
      }
      if(mode==='train')return train.hint();
      if(route.passage){
        const q=route.points[route.i],goal=q||route.end;
        const course=(q?.motion||!q)?bearing:heading();
        return {instruction:q?.label||'正在登车',d:Math.hypot(distance(feet,goal),goal.y-feet.y),
          delta:angle(course-bearing),course,remaining:route.remaining,name:route.name};
      }
      if(route.kind==='road'||route.kind==='water')return follow.turn(route,feet,bearing);
      const goal=route.points[route.i]||route.end;
      const d=distance(feet,goal),next=route.points[route.i+1];
      if(route.kind==='air'){
        const course=heading(),delta=angle(course-bearing);
        const degrees=String(Math.round(((-course*180/Math.PI)%360+360)%360)%360).padStart(3,'0');
        const moving=!fixed||phase==='fly';
        const instruction=!moving?phaseLabel():
          !fixed&&d<42?'垂直降落':fixed&&d<275?'进入进近航线':
          Math.abs(delta)>.27?(delta>0?'向左转向':'向右转向'):
          (cruise?'自动巡航':'保持航向')+' '+degrees+'°';
        return {instruction,d:G.range(feet,goal),course,delta,remaining:G.lengthOf(route,feet),
          name:route.connection?.kind==='water'?'换艇 · '+route.name:route.name};
      }
      const turn=next?angle(towards(goal,next)-heading()):0;
      const instruction=route.kind==='walk'?'步行':!next?(route.via?'进入街区':'抵达'):Math.abs(turn)<.33?'直行':turn>0?'左转':'右转';
      return {instruction,d,delta:angle(heading()-bearing),remaining:route.remaining,name:route.name};
    }
    function save(){
      const target=route?.passage?null:route?.connection?.landing?{id:'water-'+route.connection.landing.port}:route?.kind==='walk'&&!route.boarding&&!route.onFoot?null:route?.spot?{x:route.spot.x,z:route.spot.z,floorKey:route.spot.floorKey}:route?(route.id?{id:route.id}:route.end):null;
      const link=route?.connection;
      const connection=link?{kind:link.kind,id:link.target.id,
        point:link.target.id?undefined:{x:link.target.x,z:link.target.z}}:undefined;
      return {globe:2,campusVersion:1,passage:passageSnapshot(),mode,bearing,air,first,target,connection,sailingTo:sailingTo(),boarding:route?.boarding,onFoot:route?.passage?undefined:route?.onFoot,fixed:mode==='plane'&&fixed||undefined,
        runway:mode==='plane'&&strip?.id||undefined,
        rail:mode==='train'?{from:route.from,distance:route.length-route.remaining,...train.save()}:undefined,
        tour:mode==='tour'?ride.s:undefined,rideRate:ride?.rate,cab:ride?.camera,cloudStop:ride?.stop?.id,trial:trial.save()};
    }
    placeAt(initial,initial.saved);
    return {scene,body,feet,walk,above,clear,findPoint:stream.findPoint,chart:stream.chart,render(renderer,cam){return train?train.render(renderer,cam,stream):stream.render(renderer,cam);},
      change,go,autopilot,travelPace,get pace(){return pace;},cancel,save,guidance,startTrial,toggleSpeed,elevator,rideService,
      get platformTrain(){return mode==='walk'&&!route?.passage?stream.railway.passenger(station(),feet):null;},
      get constant(){return mode==='car'?constant:0;},
      get aircraft(){return fixed?'plane':'helicopter';},get airPhase(){return phase;},get airLabel(){return phaseLabel();},
      clearance(x,z,r){return sky.height(x,z,r);},
      acceptDesk(){if(train)cruise=train.trip.auto&&!train.ended&&!train.walking;},
      get railway(){return train;},get trackside(){return stream.railway;},get chosenStock(){return chosenStock;},
      chooseStock(line,dir){
        const q=SB.stockInfo(line,chosenStock);
        if(dir)chosenStock=(q.index+dir+q.size)%q.size;
        stream.local?.platformStock?.(line,chosenStock);
      },
      weatherRail(){if(train){const h=train.weather();if(SB.solar)SB.solar.hour=h;}},
      stroll(){if(train){cruise=false;train.platform();}},
      requestStop,tourRate,get tourSpeed(){return ride?.rate;},
      get tourView(){return ride?.native?first?ride.camera?'前向':'导览':'跟车':null;},
      get cloudStop(){return ride?.stop;},
      adoptFlight,get service(){return service;},get cockpit(){return first;},
      get trial(){return trial.run;},get course(){return trial.offer(stream,feet);},
      strollTo,
      preview(target){
        const leg=roadPlan(feet,target);
        if(!leg?.foot)return leg;
        const points=leg.points.concat(leg.foot.slice(1));
        return {...leg,lastCar:leg.points.length-1,points};
      },
      previewWater(target){return mode==='ship'||mode==='walk'&&shore?W.route(mode==='ship'?feet:shore,target):null;},
      waterAt:stream.waterAt,
      view(){
        if(['car','plane','ship','tour'].includes(mode))SB.blendGround?.(null,365);
        if(train)train.camera();
        else if(ride?.native){
          if(!first){first=true;ride.camera=0;}
          else if(!ride.camera)ride.camera=1;
          else first=false;
          ride.native.driver.mode=ride.camera;tourPose();
          msg('观光视角 · '+(first?ride.camera?'看向前方':'原作导览':'跟车'));
        }else if(['car','plane','ship','tour'].includes(mode))first=!first;
      },
      get station(){return mode==='train'&&!atPlatform()?null:station();},
      get shore(){return !!shore;},
      get riverName(){
        if(mode==='ship'||shore){
          const {x,z}=feet,quay=W.pier(x,z,5)||W.quays.find(p=>Math.hypot(p.x-x,p.z-z)<12);
          if(quay)return quay.port;
          const wide=W.shoreDepth(x,z)<=8;
          const q=W.closest(x,z,wide?1720:90);
          if(q&&(wide||q.d<=q.radius+8)&&q.name!=='支流')return q.name;
        }
      },
      get area(){return area();},get mode(){return mode;},get bearing(){return bearing;},get speed(){return speed;},get steer(){return bank;},
      get height(){return air;},get cruising(){return cruise;},get route(){return route;},get harbour(){return harbour();},
      get canBuild(){return !!home()&&mode==='walk'&&Math.max(Math.abs(feet.x-area().x),Math.abs(feet.z-area().z))<98;},
      get selected(){return home()?.selected||'';},get loaded(){return stream.count;},get stops(){return stream.local?.stops;},get local(){return stream.local;},
      halt(){velocity=speed=constant=0;cruise=waiting=false;},
      select(type){home()?.select(type);},findSite(yaw){return home()?.findSite(yaw);},
      place(yaw){
        const map=home();
        if(!map)return '请回到星落村建设';
        const error=map.place(yaw);
        if(!error)map.roofs=null;
        return error;
      },
      undo(){
        const map=home();
        if(!map?.undo())return false;
        map.roofs=null;return true;
      },
      dispose(){pendingTrain?.dispose();train?.dispose();stream.dispose();SB.disposeScene(scene);}
    };
  }
  return {earthWorld};
})());
