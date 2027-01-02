'use strict';
// Native RailVista rolling stock, bogies, interior, control and cameras, all in
// the same geographical space and frame of reference as Earth vehicles.
Object.assign(SB,(()=>{
  const {T,clamp,earthGeo:G}=SB;
  const routeFor=(R,id)=>R.routes.findIndex(r=>r.id===id);
  // Reuse the actual station builders on the elevated approach visible from
  // the road. There is room for the first 200 metres of stock at this scale.
  function stationStock(p,route=p.lines[0],stock){
    const {Rail:R,RollingStock,Forge,RailWay}=SB.railVista(),{Scatter}=Forge;
    const main=new T.Group(),plan=routeFor(R,route.style||route.id);
    const t=new R.Trip({route:plan,train:stockInfo(route,stock).index,start:1,
      stop:route.a===p?0:route.stops.length-1,reverse:route.b===p});
    const line=t.track,base=t.d;
    main.name='云岫列车 / '+p.name;
    const survey=route.trips[+(route.b===p)];
    const west=survey.points[1].x<survey.points[0].x;
    main.rotation.y=west?Math.PI/2:-Math.PI/2;main.position.set(west?-60:60,SB.railPlatform,-25);
    if(route.link)line.station=()=>p.name.replace(/站$/,'');
    const point=line.point=(s,side=0,up=0)=>({x:side,y:up,z:base-s,yaw:0,sn:0,cs:1,grade:0});
    const moving=[];
    for(const start of [-160,0]){
      const c={line,trip:t,route:t.route,d:base+start,stationSpan:start?160:40,flipHouse:!west,
        kind:'station',detail:true,fine:false,powered:['emu','electric'].includes(t.train.type),
        random:R.rng(p.order+423),blocks:new Scatter(),lights:new Scatter(),
        moving,point,parent:main,snow:false};
      RailWay.roadbed(c);RailWay.platform(c);
      c.blocks.bake(main,false);c.lights.bake(main,false,Forge.bulbs);
    }
    let set=new RollingStock.Train(main,t);
    set.pose(base,0);
    for(const car of set.cars)if(car.shift+car.L*.5>160)car.root.visible=false;
    set.lantern.visible=false;main.userData.stock=set.root;main.userData.line=route;
    // The static platform and its lights stay in this local group. The
    // waiting consist is reparented and posed on the same surveyed rails.
    main.userData.reserve=(line,index)=>{
      if(!set?.root.visible||line!==route.id||index!=null&&index!==t.trainId)return;
      const stock=set;set=null;
      main.userData.stock=null;
      stock.root.removeFromParent();
      return stock;
    };
    main.userData.animate=time=>{for(const update of moving)update(time);};
    main.userData.release=()=>Forge.dispose(main);
    return main;
  }
  function stockInfo(line,id){
    const {Rail:R}=SB.railVista();
    const route=R.routes[routeFor(R,line.style||line.id)];
    const index=R.trains[id]?id:route.featured;
    return {index,train:R.trains[index],size:R.trains.length};
  }
  // RailVista uses +yaw to the right, Earth uses the camera's Y rotation.
  // Both systems use metres. Transform every wheel, lens and mast through the
  // actual survey, with a short straight extension inside a terminal.
  function railPoint(route,s,side=0,up=0){
    const edge=clamp(s,0,route.length),p=SB.sampleTrack(route,edge);
    const a=SB.sampleTrack(route,edge-2.4),b=SB.sampleTrack(route,edge+2.4);
    const yaw=Math.atan2(b.x-a.x,a.z-b.z),sn=Math.sin(yaw),cs=Math.cos(yaw);
    const tail=s-edge,grade=(b.y-a.y)/Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z));
    return {x:p.x+sn*tail+cs*side,y:p.y+up,z:p.z-cs*tail+sn*side,yaw,cs,sn,grade};
  }
  const railStyle=id=>SB.railNetwork().tracks.find(p=>p.id===id);
  function railJourney(scene,route,compact,notify,state={},hour=9){
    const api=SB.railVista(),{Rail:R,PlatformWalk}=api;
    const line=railStyle(route.line),id=routeFor(R,line.style||line.id);
    let {marks,legs}=route,last=marks.length-1;
    const t=new R.Trip({route:id,train:stockInfo(line,state.stock).index,
      start:1,mode:2,hour,timeScale:0,weather:state.weather});
    const rates=[.5,1,2,4,8,16,64,256,1024];
    let rate=rates.includes(state.rate)||state.rate===.5?state.rate:1,view=R.cameras[state.view]?state.view:0;
    let passenger=!!state.passenger,world=null,walk=!!state.walking,dtView=0,oldYaw=null,oldPitch=0;
    let part=-1,survey,section,base=0,waiting,seat=state.seat;
    const lead=60;
    const at=i=>marks[clamp(i,0,last)];
    const pos=()=>at(t.next-1);
    const ended=()=>t.next>last&&t.open;
    const onPlatform=()=>t.open&&t.atPlatform;
    // Original drive physics and desk use a marker and a distance to the next
    // stop. On Earth each inter-station distance comes from the actual track.
    t.origin=0;t.next=1;t.d=clamp(state.distance||0,0,route.length);
    while(t.next<=last&&at(t.next).s<=t.d+.001)t.next++;
    const stopped=Math.abs(t.d-pos().s)<.02;
    if(stopped)t.d=pos().s;
    t.open=stopped&&state.open!==false||t.next>last;
    t.dwell=t.open?5.2:0;t.doors=t.open?1:0;
    t.reverseD=t.d+720;t.total=t.d;
    t.stopAt=()=>pos().s;
    if(!t.open)walk=false;
    const track=t.track,dispatch=SB.railDispatch(route,t,state,notify);
    Object.defineProperties(t,{
      remaining:{get(){return Math.max(0,dispatch.goal.s-t.d);}},
      goal:{get(){return dispatch.goal.p.name.replace(/站$/,'');}},
      stationIndex:{get(){return t.next-1;}},
      atPlatform:{get(){return Math.abs(t.d-pos().s)<=12.01&&t.v<.015;}},
      direction:{get(){return legs[part]?.reverse?-1:1;}},
      terminus:{get(){return route.name.replace(/站$/,'');}}
    });
    track.station=i=>at(i).p.name.replace(/站$/,'');
    const openSky={bridge:820,bank:1140,mouth:1e6,exit:1e6+260};
    track.section=()=>openSky;
    track.kind=d=>Math.min(Math.abs(d-pos().s),Math.abs(at(t.next).s-d))<32?'station':'field';
    track.point=(d,side=0,up=0)=>railPoint(survey,d+base+lead,side,up);
    track.slope=d=>clamp(track.point(d).grade,-.015,.015);
    track.elev=d=>track.point(d).y;
    track.turn=d=>track.point(d).yaw;
    track.earthFloor=(d,x)=>{
      const p=track.point(d,x);
      return Math.abs(x)<6?p.y-1.1:SB.railLandHeight?.(p.x,p.z)??0;
    };
    track.limit=d=>Math.min(t.route.limit,dispatch.limit(d));
    function changeLine(dir,index){
      if(!dispatch.choose(dir,index))return false;
      ({marks,legs}=route);last=marks.length-1;part=-1;follow();return true;
    }
    function follow(){
      // A change of running direction is allowed only while stopped at a
      // junction. Use the adjoining section behind a train leaving a halt.
      const next=at(t.open&&t.next>1?t.next-1:t.next).part;
      if(next!==part){
        if(world&&at(t.next-1).reverse&&Math.abs(at(t.next-1).s-t.d)<.5)SB.blendGround?.(null,810);
        part=next;
        const leg=legs[part];
        section=railStyle(leg.line);
        survey=section.trips[+leg.reverse];
        const oldCruise=Math.min(t.top,t.route.limit)*.9;
        const normal=t.cruise>=oldCruise;
        t.route=track.route=R.routes[routeFor(R,section.style||section.id)];
        if(normal)t.cruise=Math.round(Math.min(t.top,t.route.limit)*.92);
      }
      // Convert the geodesic odometer to an offset on the active drawing.
      // Axles and camera offsets remain at their original metre spacing.
      const leg=legs[part],s=clamp(t.d-leg.begin,0,leg.length);
      const pts=leg.points,i=SB.sampleTrack(leg,s).i,a=pts[i-1],b=pts[i];
      base=a.plane+(b.plane-a.plane)*(s-a.s)/(b.s-a.s)-t.d;
    }
    follow();
    function startWalk(){
      const w=new PlatformWalk(t,world.view),short=pos().p.halt;
      w.head=t.d+(short?37:33);w.tail=t.d-(short?159:155);
      w.at=clamp(w.at,w.tail,w.head);
      return w;
    }
    function platform(){
      if(!onPlatform()){notify('列车停稳、车门打开后可到站台散步');return;}
      if(world)SB.blendGround?.(null,490);
      walk=!walk;
      if(world)world.view.walk=walk?startWalk():null;
      notify(walk?'站台 · W / S 沿站台行走，拖动环顾，E 上车':'已上车 · W 手动发车，A 自动行车');
    }
    function camera(index){
      if(walk){platform();return;}
      if(world&&view!==index)SB.blendGround?.(null,340);
      view=index??(view+1)%R.cameras.length;
      world?.view.change(view);notify(R.cameras[view]+' · '+t.train.fullName,1550);
    }
    function weather(){
      t.setWeather((t.weather+1)%R.weather.length);dispatch.reset();
      notify('沿线天气 · '+R.weather[t.weather]);return t.hour;
    }
    function pace(desk=false){
      const choices=rates;
      rate=choices[(choices.indexOf(rate)+1)%choices.length];
      notify('列车时间倍率 ×'+rate);return rate;
    }
    function mode(auto){
      if(t.auto!==auto)t.switchControl();
    }
    function move(dt,auto,fly,brake,boost,yaw,pitch,clock){
      if(world){
        if(oldYaw!==null)world.view.drag(-Math.atan2(Math.sin(yaw-oldYaw),Math.cos(yaw-oldYaw))*191,(oldPitch-pitch)*199,true);
        if(walk)world.view.walk.keys.set('drive',fly*walkingPace(boost)/3.2);
      }
      oldYaw=yaw;oldPitch=pitch;
      dtView+=dt;t.setHour(clock);
      const dwell=onPlatform();
      mode(auto&&!walk&&!ended());
      if(!walk&&!ended()){
        if(fly>.04&&t.open||!passenger&&t.auto&&t.open&&t.d===0)t.depart();
        if(!t.open)passenger=false;
        if(fly&&!auto&&!t.open)t.setNotch(Math.round(8*fly));
      }
      if(brake&&!t.emergency&&!walk&&!t.open)t.stopNow();
      const requested=boost?Math.max(16,rate):rate;
      const gap=t.remaining;
      // An accelerated journey slows near points the driver may want to
      // operate, and leaves time to disembark once the doors have opened.
      const fork=!dwell&&!ended()&&requested>16&&dispatch.junction();
      const factor=walk||ended()?1:dwell?Math.min(rate,2):
        Math.min(requested,fork?16:1024,gap<48?4:gap<260?16:gap<1200?64:gap<6000?256:1024);
      let left=dt*factor;
      while(left>1e-7){
        const d=Math.min(factor>=64&&!t.open&&t.remaining>500?.2:.055,left);left-=d;
        dispatch.manualStop();
        const hold=walk||ended()||!auto&&t.open;
        const stop=dispatch.goal.s;
        // Preserve the original manual lever setting until the protection
        // curve is reached. Emergency braking always has priority.
        let protect=false;
        if(!t.auto&&!hold&&!t.open&&!t.emergency&&t.effort>=0){
          const safe=t.targetSpeed();
          protect=t.remaining<.35&&t.v>.08||t.v>safe+.04&&safe<t.cruise/3.6-.1;
        }
        const wasOpen=t.open;
        if(protect)t.mode=0;
        if(d>.055)t.integrate(d,hold);else t.tick(d,hold);
        if(protect)t.mode=2;
        if(!t.open&&t.next<=last&&t.d>=stop){t.d=stop;t.arrived();}
        if(!t.open)dispatch.passed();
        for(const event of t.take()){
          SB.soundRailEvent?.(event);
          if(event.type!=='arrived')continue;
          // Native manual stops allow 12 m of error. Snap only the station
          // marker used by the timetable when the safety brake has engaged.
          t.d=pos().s;dispatch.schedule();left=0;
          if(!ended()){
            const line=pos().change&&railStyle(pos().change);
            notify('到站 · '+t.location+(line?'　接续 '+line.name:'')+'　E 下车，F4 站台散步',3200);
          }
        }
        follow();
        if(wasOpen&&!t.open&&factor>4)break;
      }
      return {distance:t.d,speed:t.v,finished:ended()};
    }
    function stage(){
      if(!waiting){
        const layer=new T.Group();layer.fog=scene.fog;layer.name='云岫列车 / '+line.name;scene.add(layer);
        const stock=state.reserved||new api.RollingStock.Train(layer,t);
        if(state.reserved){layer.add(stock.root);stock.trip=t;state.reserved=null;}
        stock.pose(t.d,SB.solar.night);
        for(const c of stock.cars)if(t.d+base+lead-c.shift-c.L*.5< -101)c.root.visible=false;
        stock.lantern.visible=false;
        waiting={layer,stock};
      }
      return waiting;
    }
    // Pick an actual sliding leaf on the coach being boarded. Locomotives
    // without passenger doors use their access steps beside the driving cab.
    function platformDoor(at){
      const stock=(world?world.train:stage().stock);
      let best,cost=Infinity;
      for(const [i,car] of stock.cars.entries())for(const leaf of car.doors){
        const shift=car.shift+(car.flip?-1:1)*leaf.userData.along;
        if(shift>150)continue;
        const q=track.point(t.d-shift,-6.47,1.023);
        const own=world?.view.car??seat??1;
        const d=at?Math.hypot(at.x-q.x,at.z-q.z):Math.abs(shift-(view===2?stock.cars[own]?.shift||0:0));
        if(d<cost){best=q;cost=d;if(at)seat=i;}
      }
      const q=best||track.point(t.d-3+t.train.length*.5,-6.47,1.023);
      return {...q,bearing:-q.yaw-Math.PI*.5};
    }
    function prepare(eye){
      if(!world){
        const {layer,stock}=stage();waiting=null;
        const cam=new T.PerspectiveCamera(53,eye.aspect,.067,eye.far);
        const lens=new api.TravelCamera(layer,t,stock,cam);
        const smoke=api.AirAndSmoke(layer,t,stock,compact?'low':'auto');
        world={scene:layer,cam,view:lens,smoke,train:stock,renderer:null};
        if(Number.isInteger(seat)&&stock.cars[seat]?.number){
          lens.car=seat;lens.flip=stock.cars[seat].flip;
        }
        lens.change(view);if(walk)lens.walk=startWalk();
      }
      const {cam,view:lens,train:stock}=world;
      if(cam.aspect!==eye.aspect||cam.far!==eye.far){
        cam.aspect=eye.aspect;cam.far=eye.far;cam.updateProjectionMatrix();
      }
      const dt=Math.min(.12,dtView);dtView=0;
      api.prefs.calm=!config.motion;
      const lamps=SB.solar.night;
      stock.pose(t.d,lamps);
      lens.deckHeight=SB.driverDesk?.prepare(t,lens,eye)||0;
      lens.update(dt,api.prefs.calm);
      // Keep the original driver's cab, passenger seats, bogie, platform and
      // exterior cameras, while both roads and railway stay live in the scene.
      const ext=lens.effective;
      const dist=cam.position.distanceTo(stock.head.position);
      api.RailWay.nearEye.value=ext===0||ext===9?Math.min(43,.935*dist):[3,4,5,8,11].includes(ext)?9:0;
      for(const [i,c] of stock.cars.entries()){
        if(t.d+base+lead-c.shift-c.L*.5< -101)c.root.visible=false;
        if(!walk&&(ext===1&&i===0||ext===2&&i===lens.car))c.root.visible=false;
      }
      stock.trim(cam);
      world.smoke.update(dt,{lamps,wet:+t.wet},cam,0);
      return cam;
    }
    function render(renderer,eye,stream){
      const cam=prepare(eye);world.renderer=renderer;
      stream.frame(cam);
      stream.render(renderer,cam);
      SB.driverDesk?.render(renderer,t,world.view);
    }
    function hint(){
      const end=ended(),stop=onPlatform(),goal=dispatch.goal;
      const remaining=Math.max(0,route.length-t.d);
      // Read the actual alignment in the direction of travel. At a junction,
      // announce the connecting service while stopped, before leaving the yard.
      const now=track.point(t.d),ahead=Math.min(t.remaining,Math.max(40,Math.min(145,4*t.v)));
      const course=-now.yaw,delta=now.yaw-track.point(t.d+ahead).yaw;
      const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
      const change=stop?pos().change:goal.change;
      const next=change&&railStyle(change);
      const info=next?'接续 '+next.name:'终点 '+route.name+' · '+SB.earthGeo.metres(remaining);
      const passing=t.next<dispatch.next,near=at(t.next);
      const line=end?'':(passing?'途经 ':'下一停靠 ')+near.p.name+' · '+G.metres(Math.max(0,near.s-t.d))+(passing?' 不停靠':'');
      if(stop||end)return {line,passing,instruction:walk?'站台散步':(end?'终点 ':'停靠 ')+pos().p.name,
        d:0,delta:0,course,remaining,name:route.name,detail:end?'E 下车 · A 返程':info};
      const bend=Math.abs(turn)>.28&&ahead>10;
      const d=t.remaining;
      const instruction=goal.p.name+' · '+(d<35?'进站':next?'换线':bend?turn>0?'左弯':'右弯':SB.cardinal(course)+'行');
      return {instruction,d,delta:bend?turn:0,course,remaining,name:route.name,line:passing?line:null,passing,detail:info};
    }
    function dispose(){
      if(waiting){api.Forge.dispose(waiting.layer);waiting=null;}
      if(!world)return;
      SB.driverDesk?.stop(t);
      api.RailWay.nearEye.value=0;
      api.Forge.dispose(world.scene);world=null;
    }
    return {move,render,dispose,camera,weather,pace,platform,trip:t,mode,dispatch,changeLine,platformDoor,
      get length(){return world?.train.setLength||waiting?.stock.setLength||26*(t.train.cars+2);},
      releaseStock(){
        const stock=world?.train||waiting?.stock;
        if(stock)stock.root.removeFromParent();
        return stock;
      },
      platformView(cam){waiting?.stock.trim(cam);},
      alight(){
        if(!onPlatform())return null;
        const q=platformDoor();
        return {...q,bearing:-q.yaw-Math.PI*.5};
      },
      get view(){return walk?'站台':R.cameras[view];},get walking(){return walk;},
      get platformIndex(){return onPlatform()?t.stationIndex:-1;},get station(){return onPlatform()?pos().p:null;},get ended(){return ended();},
      get section(){return section;},get survey(){return survey;},get anchor(){return t.d+base+lead;},
      get position(){return t.d;},
      get remaining(){return route.length-t.d;},get rate(){return rate;},get weatherName(){return R.weather[t.weather];},
      get detail(){return world;},get platformName(){return onPlatform()?t.location:null;},
      save(){return {stock:t.trainId,weather:t.weather,view,rate,walking:walk,open:t.open,seat:world?.view.car??seat,
        calls:dispatch.save(),sections:route.sections};},
      hint
    };
  }
  return {railJourney,stockInfo,stationStock,railPoint};
})());
