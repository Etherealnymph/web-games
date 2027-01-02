'use strict';
(()=>{
const {T,V,clamp}=SB,$=id=>document.getElementById(id);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(64,1,.052,400);
const surface=$('sky'),loading=$('loading'),ui=$('ui'),sheet=$('sheet'),content=$('content');
const compact=matchMedia('(pointer:coarse)').matches||innerWidth<700;
let renderer;
try{
  renderer=new T.WebGLRenderer({canvas:surface,antialias:!compact,preserveDrawingBuffer:false,powerPreference:'high-performance',alpha:false});
}catch{
  loading.querySelector('span').textContent='需要支持 WebGL 的浏览器。请打开硬件加速后再试。';return;
}
renderer.outputColorSpace=T.SRGBColorSpace;
// Keep the light levels of the original r152 worlds. RailVista uses r160 lighting.
renderer.useLegacyLights=true;
scene.fog=new T.Fog(0x9e86c6,12,63);
const {places,waypoint}=SB;
const pos=new V(),base=new V(),vel=new V(),wish=new V(),origin=new V();
const systems=SB.systems(scene,compact);
const traffic=SB.orbitalTraffic(scene,systems);
const space=SB.universe(scene),flora=SB.field(scene,config.quality==='low'||(config.quality==='auto'&&compact)),animals=SB.creatures(scene,compact,systems);
const layers=SB.layers(scene,compact);
const label=SB.wordmark();scene.add(label);
let targetYaw=0,targetPitch=0,yaw=0,pitch=0,auto=false,autotime=0,joystick=[0,0],pressed=new Set(),speedBoost=0;
let t=0,prev=0,place=0,stamp=0,reset=true,shot=false,first=true,noticeTimer,qualityMult=1,portrait=false;
let soundContext=null,mix=null,ambient=[];
// Copy only the outgoing frame, and only when a lens or world changes.
// The new camera is already live while this short dissolve runs.
let dissolving=null;
function clearDissolve(layer){
  if(dissolving===layer)dissolving=null;
  layer.remove();layer.width=layer.height=1;
}
function dissolve(draw,duration=580){
  if(!config.motion||document.hidden||sheet.open||!stamp||surface.width<2)return;
  draw();
  const layer=document.createElement('canvas');
  layer.width=surface.width;layer.height=surface.height;
  layer.getContext('2d').drawImage(surface,0,0);
  layer.className='viewHandover';layer.setAttribute('aria-hidden','true');
  if(dissolving)clearDissolve(dissolving);
  surface.after(layer);dissolving=layer;
  // Start after the destination's first full frame. On a cold district
  // decoding terrain can otherwise consume the whole fade, leaving a cut.
  layer.reveal=()=>{
    layer.reveal=null;
    const fade=layer.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-in-out',fill:'forwards'});
    fade.onfinish=fade.oncancel=()=>clearDissolve(layer);
  };
}
SB.blendGround=(eye,duration)=>{
  if(!groundWorld?.render)return;
  const lens=arrival?.live?arrival.cam:eye||cam;
  dissolve(()=>groundWorld.render(renderer,lens),duration);
  arrival=null;
};
const call=name=>document.querySelector('[data-act="'+name+'"]');
function size(){
  cam.aspect=innerWidth/innerHeight;portrait=cam.aspect<.96;
  cam.fov=portrait?72:64;cam.updateProjectionMatrix();label.fit(cam);
  const cap=config.quality==='high'?2:config.quality==='low'?.8:compact?1.33:1.5;
  renderer.setPixelRatio(Math.min(cap,devicePixelRatio||1,2450/Math.max(innerWidth,innerHeight))*qualityMult);
  renderer.setSize(innerWidth,innerHeight,false);
}
function popup(text,duration=2500){
  clearTimeout(noticeTimer);$('notice').textContent=text;$('notice').hidden=false;
  noticeTimer=setTimeout(()=>$('notice').hidden=true,duration);
}
function release(){
  SB.driverDesk?.unhold();
  clearStick();orbit=null;meet.helm.stopInput();pressed.clear();speedBoost=0;
}
const atlas=SB.atlas(scene,compact,systems);
const weather=SB.weather(scene,compact),bridge=SB.bridge(scene,systems);
const passage=SB.passage(scene,systems,compact),palaces=SB.palaces(scene,systems),verse=SB.poetry($('verse'));
const prior=new V(),normal=new V(),forward=new V();
let animalTime=0,peopleTime=0,landed=null;
const meet=SB.companions(scene,cam,pos,vel,{
  guard:systems.guard,
  turn(y,p,snap){
    if(!snap)yaw=y+Math.atan2(Math.sin(yaw-y),Math.cos(yaw-y));
    targetYaw=y;targetPitch=p;
    if(snap){yaw=y;pitch=p;}
  },
  angles:()=>[yaw,pitch],
  halt(){release();vel.set(0,0,0);setAuto(false);},
  chime,notice:popup,visit,jump,choose,guide:()=>choose('wild')
});
let countdown=null,crew=null;
let groundWorld=null,anchor=null,buildings={},anchorVector=new V();
let combat=null,cleared=new Set(),liberated=new Set(),records={};
let field=null,journal={};
function endFight(){
  combat?.dispose();combat=null;$('aim').hidden=true;
}
function toggleFight(){
  if(!onEarth()||groundWorld.selected||!groundWorld.area||!['walk','boat'].includes(groundWorld.mode))return;
  if(combat)endFight();
  else{
    field?.release();combat=SB.patrol(groundWorld,cam);$('aim').hidden=false;
    combat.place=groundWorld.area.id;
    popup('点击星晶或瞄准后按空格，在护盾耗尽前击退 6 枚',3400);
  }
  localControls(groundWorld.body,true);
}
function fire(x,y){
  if(combat?.fire(x,y))chime();
}
const earthAtlas=$('earthAtlas'),geo=SB.earthGeo;
const onEarth=()=>groundWorld?.body.id==='ocean';
const footprint=o=>geo.fromOrbit(normal.copy(pos).sub(o.world).normalize(),o.spin*t);
const touchdown=$('touchdown'),mark=new V(),sphere=new T.Sphere(),ray=new T.Ray();
let pinned=null,aiming=false,lastEarth=null,lastTap=0,arrival=null,departing=null;
// Follow the rotating subpoint all the way in. This borrows the displayed
// Earth group and its lights. Ground assets can stream under this camera,
// even on a jump from an orbital observatory to another hemisphere.
function globeApproach(o,direct){
  if(!config.motion||o.id!=='ocean'||!o.g.visible)return null;
  const from=cam.position.clone().sub(o.g.position),r=o.g.scale.x;
  const distance=from.length()/r;
  if(direct&&distance<1.06)return null;
  const use=direct&&distance<4;
  return {o,start:use?from.normalize():null,q:use?cam.quaternion.clone():null,
    height:use?distance-1:.459,axis:new V(),sun:new V(),time:0};
}
function globeLens(dt){
  const a=arrival?.globe;
  if(!a)return false;
  const {o,start,axis,sun}=a,g=groundWorld,lens=arrival.cam;
  const interrupt=pressed.size||joystick[0]||joystick[1]||g.route||g.mode!==arrival.mode||
    g.selected||field?.busy||countdown||!config.motion||orbit;
  const draw=()=>renderer.render(o.g,lens);
  if(interrupt||a.time>1.08){
    if(a.time)dissolve(draw,interrupt?212:632);
    arrival.globe=null;
    return false;
  }
  const s=a.time/1.08,spin=t*o.spin;
  a.time+=Math.min(dt,.093);
  geo.toOrbit(g.feet,spin,axis);
  if(start)axis.lerp(start,1-T.MathUtils.smoothstep(s,0,.65)).normalize();
  const k=T.MathUtils.smoothstep(s,.067,1);
  const r=o.g.scale.x*(1+.032+(a.height-.032)*Math.exp(-5.35*k));
  lens.position.copy(o.g.position).addScaledVector(axis,r);
  lens.rotation.set(-Math.asin(clamp(axis.y,-1,1)),Math.atan2(axis.x,axis.z),0,'YXZ');
  if(a.q)lens.quaternion.slerp(a.q,1-T.MathUtils.smoothstep(s,0,.33));
  lens.fov=cam.fov;lens.aspect=cam.aspect;lens.near=.044;lens.far=400;
  lens.updateProjectionMatrix();lens.updateMatrixWorld();
  SB.solar.illuminate(spin,sun);o.tick(t,sun,o.spin);
  draw();
  return true;
}
// Use the ground world's own terrain throughout the final approach. Only
// the lens moves. A save or a steering input always uses the real position.
function settleView(globe=null){
  const g=groundWorld;
  if(!onEarth()||!config.motion||!['walk','ship','boat'].includes(g.mode))return;
  const {x,z}=cam.position;
  if(g.clearance(x,z,.69)>cam.position.y-.22)return;
  arrival={cam:cam.clone(),time:0,mode:g.mode,live:false,globe};
}
function groundLens(dt){
  if(!arrival)return cam;
  const g=groundWorld,a=arrival;
  const takeOver=pressed.size||joystick[0]||joystick[1]||g.route||g.mode!==a.mode;
  if(a.live)a.time+=Math.min(dt,.23)*(takeOver?4.5:1);
  if(!config.motion||a.time>=2.16||g.selected||field?.busy||countdown){
    arrival=null;return cam;
  }
  a.live=true;
  const lens=a.cam.copy(cam,false);
  const progress=T.MathUtils.smoothstep(a.time,0,2.16);
  const h=3.47*Math.expm1((1-progress)*4.18);
  lens.position.y+=h;
  lens.rotation.x=cam.rotation.x-(Math.atan2(h,42)+cam.rotation.x*T.MathUtils.smoothstep(h,0,17));
  lens.near=Math.max(cam.near,h*.007);
  lens.updateProjectionMatrix();lens.updateMatrixWorld();
  return lens;
}
function resetTouchdown(){
  pinned=null;aiming=false;touchdown.hidden=true;
}
// Intersect the exact displayed sphere. Subtract its current rotation just
// once, so a selected longitude stays fixed even as Earth turns underneath.
function spherePoint(o,u=0,v=0){
  cam.updateMatrixWorld();
  ray.origin.copy(cam.position);
  ray.direction.set(u,v,.5).unproject(cam).sub(cam.position).normalize();
  sphere.set(o.g.position,o.g.scale.x);
  if(!ray.intersectSphere(sphere,mark))return null;
  return geo.fromOrbit(mark.sub(sphere.center).normalize(),o.spin*t);
}
const landingPoint=o=>pinned||footprint(o);
function turnEarth(o,dx,dy){
  // Orbit around the planet rather than rotating the view off the disc. The
  // point under the reticle can now travel across either edge of the map.
  const d=pos.distanceTo(o.world),v=normal.copy(pos).sub(o.world).normalize();
  const gain=clamp(2*Math.tan(cam.fov*Math.PI/360)*(d/o.radius-1)/innerHeight,.0012,.013);
  const lon=Math.atan2(v.x,v.z)-dx*gain,lat=clamp(Math.asin(clamp(v.y,-1,1))+dy*gain,-Math.PI/2,Math.PI/2);
  hold(o);pinned=null;aiming=true;
  anchorVector.set(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat)).multiplyScalar(d);
  pos.copy(o.world).add(anchorVector);
  targetYaw=yaw=lon;targetPitch=pitch=-lat;
}
function displayPoint(o){
  const at=landingPoint(o);
  geo.toOrbit(at,o.spin*t,mark).multiplyScalar(o.g.scale.x).add(o.g.position);
  cam.updateMatrixWorld();mark.project(cam);
  const x=(1+mark.x)*innerWidth/2,y=(1-mark.y)*innerHeight/2;
  touchdown.hidden=mark.z>1||mark.z<-1||x<0||x>innerWidth||y<0||y>innerHeight;
  if(!touchdown.hidden){
    touchdown.style.left=x+'px';touchdown.style.top=y+'px';
    const edge=Math.min(innerWidth/2,122);
    touchdown.style.setProperty('--offset',clamp(x,edge,innerWidth-edge)-x+'px');
    touchdown.classList.toggle('above',y>innerHeight-122);
    const text=(pinned?'已选 · ':aiming?'落点 · ':'点球面选址 · ')+geo.describe(at)+
        (pinned||aiming?'　'+SB.solar.timeAt(at):'')+
      (pinned||aiming?'\n'+geo.format(at):'');
    if(touchdown.lastElementChild.textContent!==text)touchdown.lastElementChild.textContent=text;
  }
  return at;
}
function landHere(){
  const {body:o,gap}=systems.closest(pos);
  if(groundWorld||meet.occupied()||gap>=3.5*o.radius)return;
  const globe=globeApproach(o,true);
  if(o.id==='ocean'&&(pinned||aiming)){
    const at=landingPoint(o);
    pos.copy(o.world).addScaledVector(geo.toOrbit(at,o.spin*t),o.radius+.55);
  }
  dissolve(()=>renderer.render(scene,cam),globe?285:825);
  land(o);settleView(globe);
}
function board(kind){
  if(!onEarth()||groundWorld.selected||combat)return;
  field?.release();
  const g=groundWorld,before=g.mode;
  if(kind==='tour'&&before!=='walk'&&before!=='tour')return;
  if(kind==='train'&&before!=='train'&&before!=='walk')return;
  if(kind==='boat'&&(before==='ship'||g.shore))kind='ship';
  if(kind==='boat'&&before!=='boat'&&!g.harbour)return;
  if(kind==='car'&&before!=='car'&&before!=='walk')return;
  const next=before===kind?'walk':kind;
  if(next==='train'&&g.route?.passage){g.cancel();return;}
  if(next==='train'&&g.platformTrain){
    if(!g.rideService())return;
  }else if(next==='train'&&field?.name==='rail'){
    // Use the timetable selection for E and the touch button as well as
    // the activity panel. Interchanges can serve several lines.
    if(!field.command(0)||g.mode!=='train'&&!g.route?.passage)return;
  }else if(!g.change(next,yaw))return;
  setAuto(false);release();
  if(!g.route?.passage){targetYaw=yaw=g.mode==='walk'?g.bearing:0;targetPitch=pitch=0;}
  if(before!==g.mode){
    if(!['train','tour'].includes(before)&&g.mode!=='train')SB.blendGround(cam,g.mode==='tour'?625:395);
    popup(({car:'W / S 加减速 · A / D 转向 · Z 定速 · 空格刹车 · F 下车',plane:g.aircraft==='plane'?'按住 W 加速滑跑 · E / Q 升降 · X 返航 · T 选机场':'W / S 前后 · A / D 转向 · E / Q 升降 · X 垂直降落',
      train:'开往 '+g.route?.name+(g.cruising?' · 已上车，G 调倍率，A 接管':' · W / S 调档，A 自动，L 选停站'),
      tour:g.area?.scroll?'画卷云轨 · 拖动环视，V 切换视角，E 就近下车':'校园观光 · N 预约下车，V 切换视角，G 调速，E 就近下车',
      walk:g.route?.boarding?'沿栈桥前往登船点 · 方向键接管，E 登艇':'步行游览 · T 地球图',boat:'W / S 进退 · A / D 操舵 · 码头按 E 下船',ship:'驾驶快艇 · 靠岸按 E 下船，X 飞机'})[g.mode],3100);
  }
  stepGround(0,0,0);
}
function trial(){
  if(!onEarth()||combat||groundWorld.selected)return;
  field?.release();
  if(groundWorld.startTrial()){
    release();setAuto(false);targetYaw=yaw=targetPitch=pitch=0;
  }
  stepGround(0,0,0);
}
function drive(){
  if(!onEarth()||combat||groundWorld.selected)return;
  release();setAuto(false);groundWorld.autopilot();
  targetYaw=yaw=targetPitch=pitch=0;stepGround(0,0,0);
}
function itinerary(focusPoint){
  if(groundWorld&&!onEarth()||groundWorld?.selected||earthAtlas.open)return;
  const body=systems.items.find(o=>o.id==='ocean'),near=systems.closest(pos);
  // Browsing Earth from deep space does not change the current flight.
  const remote=!groundWorld&&(near.body!==body||near.gap>=3.5*body.radius||meet.occupied());
  release();$('notice').hidden=true;
  const orbit=traffic.groundTrack(t);
  SB.openEarthMap({
    focusPoint:focusPoint?.site?focusPoint:null,
    current:groundWorld?.feet||orbit?.current||(remote?lastEarth||geo.index.get('home').gate:landingPoint(body)),
    orbit,crewed:!!crew,world:groundWorld,cleared,liberated,journal,goal:field?.objective,
    select(target,kind,option){
      release();setAuto(false);
      if(kind==='land'){
        const at=target.gate||target;
        dissolve(()=>renderer.render(scene,cam),487);
        if(remote)jump('ocean');
        const globe=globeApproach(body,false);
        pos.copy(body.world).addScaledVector(geo.toOrbit(at,t*body.spin),body.radius+.55);
        land(body,null,target.water?{...at,water:true}:null);settleView(globe);
      }else if(kind==='cancel'){
        groundWorld.cancel();stepGround(0,0,0);
      }else{
        endFight();
        field?.release();
        const before=groundWorld.mode;
        if(groundWorld.go(target,kind,yaw,option)){
          if(before!==groundWorld.mode&&!['train','tour'].includes(before)&&groundWorld.mode!=='train')SB.blendGround(cam,480);
          targetYaw=yaw=groundWorld.mode==='walk'?groundWorld.bearing:0;targetPitch=pitch=0;
        }
        stepGround(0,0,0);
      }
    }
  });
}
const upAxis=new V(0,1,0),localActions=$('localActions');
let controlsState='';
function localControls(o,available){
  const g=groundWorld,walking=!!g,building=!!g?.selected,earth=onEarth(),mode=g?.mode;
  const mobile=earth&&['car','plane','ship','train','tour'].includes(mode);
  const inside=!!g?.local?.roomView||!!g?.local?.inBuilding;
  const passage=!!g?.route?.passage;
  const platform=mode==='walk'&&!!g.station&&g.feet.y>SB.stationAccess(g.station).base+.37;
  const key=[o.id,inside,passage,platform,walking,available,!!anchor,!!pinned,aiming,building,!!combat,g?.area?.id,mode,g?.harbour,g?.shore,g?.canBuild,g?.cruising,
    !!g?.route,g?.station?.id,g?.platformTrain?.to.id,g?.route?.remaining===0,g?.course?.name,!!g?.trial,g?.service?.military,
    !!g?.constant,g?.pace,g?.airPhase,g?.aircraft,traffic.index,!!crew].join(':');
  if(key===controlsState)return;
  controlsState=key;
  localActions.hidden=!walking&&!available||!!traffic.active;
  const pad=g?.local?.launchpad;
  call('observe').hidden=walking?!pad||mode!=='walk'||building||!!combat:!available||o.id!=='ocean';
  call('observe').textContent=pad?'发射火箭':'观测航天器';
  call('anchor').hidden=walking||!available||!!o.arc;
  call('anchor').textContent=anchor?'解除停驻':'停驻';
  call('anchor').setAttribute('aria-pressed',String(!!anchor));
  call('land').hidden=walking||!SB.canLand(o);
  call('land').textContent=o.id==='ocean'?(pinned?'降落到选点':aiming?'在此降落':'就地降落'):'登陆建设';
  call('earth').hidden=building||o.id!=='ocean'||!walking&&!available;
  call('earthQuick').hidden=walking||!!crew||o.id==='ocean'&&available&&!traffic.active;
  call('earth').textContent=walking?'地球图':'选降落点';
  call('fight').hidden=!earth||building||!g.area||mobile;
  call('fight').textContent=combat?'结束作战':g?.area?.city?'星晶':'作战';
  call('build').hidden=!walking||building||earth&&!g.canBuild||!!combat;
  call('place').hidden=call('cancelBuild').hidden=!building;
  call('launch').hidden=!walking||building;
  call('car').hidden=!earth||building||!!combat||mode!=='car'&&mode!=='walk';
  call('car').textContent=mode==='car'?'下车':g?.station?'驾驶汽车':'上车';
  call('plane').hidden=!earth||building||!!combat||mode==='train';
  call('plane').textContent=mode==='plane'?(g.aircraft==='helicopter'||g.trial?'降落':
    ['parked','ready'].includes(g.airPhase)?'下机':g.airPhase==='rollout'?'滑跑中':'返航降落'):g?.area?.kind==='air'?'上飞机':'直升机';
  call('boat').hidden=!earth||building||!!combat||!g.harbour&&!g.shore||mode==='plane';
  call('boat').textContent=mode==='boat'||mode==='ship'?'下船':'登艇';
  call('train').hidden=!earth||building||!!combat||!g.station||mode!=='train'&&mode!=='walk';
  call('train').textContent=mode==='train'?'下车':g?.route?.passage?'结束引导':g?.platformTrain?'登车 · '+g.platformTrain.to.name:'乘列车';
  call('tour').hidden=!earth||!g?.local?.ride||!!combat||mode!=='tour'&&mode!=='walk';
  call('tour').textContent=mode==='tour'?'下车':g?.area?.scroll?'乘云轨':'校园观光';
  call('trial').hidden=!g?.course&&!g?.trial||!!combat||building;
  call('trial').textContent=g?.trial?'退出计时':g?.course?.mode==='plane'?'穿环竞速':g?.course?.name||'计时挑战';
  if(passage||platform){
    for(const k of ['car','plane','trial','fight','build'])call(k).hidden=true;
  }
  if(inside){
    for(const k of ['car','plane','boat','tour','train','trial','fight','launch'])call(k).hidden=true;
  }
  $('navigator').hidden=inside||!earth||building||!!combat;
  const credit=$('groundCredit');
  const surveyed=g?.area?.precinct?.native||g?.area?.monument&&!g.area.span||
    earth&&g&&g.height<680&&SB.nearBanks(g.feet.x,g.feet.z);
  credit.hidden=!g?.area?.campus&&!surveyed;
  if(!credit.hidden)credit.textContent='© OpenStreetMap contributors'+(g.area?.id==='hust'?' · WangXizhe-dev':surveyed?' · OpenMapTiles / OpenFreeMap':'');
  $('vehicleKeys').hidden=!earth||building||!!combat||!mobile&&!g?.route||passage&&field?.name==='rail';
  call('holdSpeed').hidden=mode!=='car'||!!g?.trial;
  if(mode==='car'){
    call('holdSpeed').textContent=g.constant?'定速 '+Math.round(g.constant*3.6):'定速';
    call('holdSpeed').setAttribute('aria-pressed',String(!!g.constant));
  }
  call('drive').hidden=!g?.route;
  call('travelPace').hidden=!g?.cruising||!['road','water','air','walk'].includes(g?.route?.kind);
  if(!call('travelPace').hidden)call('travelPace').textContent='倍速 ×'+g.pace;
  call('stopRoute').hidden=!g?.route||mode==='train'||mode==='tour';
  call('drive').textContent=g?.cruising?'接管':mode==='train'&&!g.route.remaining?'返程':'自动驾驶';
  call('driverView').hidden=!mobile;
  $('pedals').hidden=!mobile;
  const pedal=$('pedals').querySelector('[data-hold=Space]');
  pedal.textContent=g?.service?.military?'开火':mode==='plane'&&g?.aircraft==='helicopter'?'悬停':'刹车';
  pedal.hidden=!!g?.service&&!g.service.military;
  $('pedals').querySelector('[data-hold=KeyE]').setAttribute('aria-label',g?.service?'加油门':'爬升');
  $('pedals').querySelector('[data-hold=KeyQ]').setAttribute('aria-label',g?.service?'减油门':'下降');
  call('auto').hidden=earth;
  if(earth)ui.dataset.vehicle=mode;else delete ui.dataset.vehicle;
}
function dismissWelcome(){
  const card=$('welcome');
  if(card.hidden)return;
  card.hidden=true;
  for(const event of ['pointerdown','keydown','wheel'])removeEventListener(event,welcomeInput,true);
}
function welcomeInput(e){
  if(e.key==='Tab'||e.key==='Shift'||e.target.closest?.('#welcome'))return;
  dismissWelcome();
}
function forgetSurface(){
  departing=arrival=null;
  if(!first)dismissWelcome();
  stopCountdown();leaveSat(false);
  lastTap=0;
  field?.dispose();field=null;
  resetTouchdown();
  if(onEarth())lastEarth={x:groundWorld.feet.x,z:groundWorld.feet.z};
  if(groundWorld){
    endFight();cam.far=400;cam.updateProjectionMatrix();groundWorld.dispose();groundWorld=null;
    delete ui.dataset.ground;delete ui.dataset.vehicle;controlsState='';
    $('navigator').hidden=$('vehicleKeys').hidden=$('pedals').hidden=$('groundCredit').hidden=true;
    call('auto').hidden=false;
  }
  anchor=null;localActions.hidden=true;
}
function hold(o){
  departing=null;
  if(!o||o.id!=='ocean')resetTouchdown();
  anchor=o;vel.setScalar(0);
  if(o)anchorVector.copy(pos).sub(o.world);
}
function toggleAnchor(){
  if(groundWorld||meet.occupied())return;
  const {body,gap}=systems.closest(pos);
  if(body.arc||gap>body.radius*4.5)return;
  setAuto(false);release();hold(anchor?null:body);
  localControls(body,true);
}
function stay(dt){
  if(departing){
    // The subpoint keeps rotating with Earth. Projection and picking both
    // use the actual current orbital radius, even halfway up.
    const f=config.motion?clamp((departing.time+=dt)/1.35,0,1):1;
    anchorVector.setLength(anchor.radius*(1.18+.62*T.MathUtils.smoothstep(f,0,1)));
    if(f===1)departing=null;
  }
  const angle=anchor.spin*dt;
  anchorVector.applyAxisAngle(upAxis,angle);
  pos.copy(anchor.world).add(anchorVector);
  if(!groundWorld){yaw+=angle;targetYaw+=angle;}
}
// Use the same sightline for a descent from orbit and for an automatic flight.
// Manual landings and restored journeys keep their existing heading.
let quayView;
function waterView(g){
  // Open on the opposite skyline at a city mooring. The first control
  // input restores the bow view unless the player has already looked around.
  const q=SB.waterways.quays.find(q=>geo.distance(q,g.feet)<5);
  if(!q)return;
  const towers=Array.from(geo.nearby(q.x,q.z,1600)).filter(p=>p.monument?.peak>=200&&geo.distance(p,q)<1840);
  if(!towers.length)return;
  let x=0,z=0,tilt=0;
  for(const p of towers){
    x+=q.x-p.x;z+=q.z-p.z;
    tilt=Math.max(tilt,Math.atan2(p.monument.peak,geo.distance(p,q)));
  }
  const angle=Math.atan2(x,z)-g.bearing;
  targetYaw=yaw=Math.atan2(Math.sin(angle),Math.cos(angle));
  targetPitch=pitch=Math.min(.41,tilt*.47);
  quayView={yaw,pitch};
}
function arrivalView(g){
  const a=g.area;
  let heading=a?.id==='bay'||a?.scroll?-Math.PI/2:0,tilt=0;
  if(a?.zone&&!a.zone.courses){
    const [,x,z]=a.zone.sites[0];
    heading=Math.atan2(g.feet.x-a.x-x,g.feet.z-a.z-z);
  }
  if(a?.city){
    const {offset,focus,tilt:angle}=SB.districtPlan(a);
    const dx=g.feet.x-a.x-offset,dz=g.feet.z-a.z-focus;
    if(Math.hypot(dx,dz)>3){
      heading=Math.atan2(dx,dz);
      tilt=angle*Math.min(1,28/Math.hypot(dx,dz));
    }
  }else if(a?.campus?.axis){
    const spot=a.spots.reduce((near,q)=>geo.distance(q,g.feet)<geo.distance(near,g.feet)?q:near);
    const dx=g.feet.x-spot.tx,dz=g.feet.z-spot.tz;
    heading=Math.atan2(dx,dz);
    tilt=clamp(Math.atan2(spot.lookY-g.feet.y-1.66,Math.max(3,Math.hypot(dx,dz))),-.29,.4);
    if(geo.distance(g.feet,a.gate)<11)tilt=Math.max(.065,tilt);
  }else if(a?.launch){
    const dx=g.feet.x-a.x-a.launch.x,dz=g.feet.z-a.z-a.launch.z;
    heading=Math.atan2(dx,dz);
    tilt=Math.min(.6,.49*Math.atan2((g.local?.launchpad?.rocket?.height||60)+4,Math.hypot(dx,dz)));
  }else if(a?.monument){
    const spot=a.spots.reduce((best,q)=>geo.distance(q,g.feet)<geo.distance(best,g.feet)?q:best);
    const focus=SB.sightFocal(a,a.spots.indexOf(spot));
    const dx=g.feet.x-a.x-focus.x,dz=g.feet.z-a.z-focus.z;
    heading=Math.atan2(dx,dz);
    tilt=a.span?.13:Math.min(.62,.48*Math.atan2(focus.height,Math.hypot(dx,dz)));
  }else if(a?.id==='tokyo'||a?.id==='washington')tilt=.33;
  else if(a?.kind==='rail')tilt=.152;
  else if(a?.kind==='air'||a?.zone?.courses?.length)tilt=.11;
  targetYaw=yaw=heading;targetPitch=pitch=tilt;
}
function land(o=systems.closest(pos).body,restore=null,selectedLanding=null){
  if(!SB.canLand(o)||groundWorld)return;
  arrival=null;
  leaveSat(false);
  quayView=null;
  lastTap=0;
  resetTouchdown();
  release();setAuto(false);meet.enter(null,systems.items);
  if(!restore){
    normal.copy(pos).sub(o.world).normalize();
    pos.copy(o.world).addScaledVector(normal,o.radius+.55);
    targetYaw=yaw=0;targetPitch=pitch=-.06;
  }
  hold(o);landed=o;
  const list=buildings[o.id]??=[];
  if(o.id==='ocean'){
    let initial=selectedLanding||footprint(o);
    if(restore){
      const [x,y,z]=restore.feet;
      const p=geo.index.get(restore.area||'home');
      // Older saves recorded coordinates relative to the selected settlement or waterway.
      initial=restore.earth?{x,y,z,saved:restore.earth}:{x:x+p.x,z:z+p.z,
        saved:{mode:p.track==null?'walk':'boat',air:0,bearing:yaw}};
    }
    groundWorld=SB.earthWorld(o,list,compact,initial,popup,records,journal);
    field=SB.playfield(groundWorld,cam,{notify:popup,liberated,journal,compact,
      board,trial,build:buildMenu,atlas:itinerary,clearInput:release,steer(a,b=0){targetYaw=yaw=a;targetPitch=pitch=b;},chime});
    if(!restore&&groundWorld.mode==='walk')arrivalView(groundWorld);
    if(!restore&&groundWorld.mode==='ship')waterView(groundWorld);
  }else{
    groundWorld=SB.settlement(o,list,compact);
    if(restore)groundWorld.restore(restore.feet);
  }
  ui.dataset.ground=o.id;
  $('notice').hidden=true;
  stepGround(0,0,0);
  if(!restore)popup(onEarth()?(geo.describe(groundWorld.feet))+
    (groundWorld.mode==='boat'?' · 水道巡航　W / S 调速　A / D 操舵':groundWorld.mode==='ship'?' · 快艇航行　E 靠岸下船　X 飞机':groundWorld.mode==='plane'?' · 空中悬停，按 T 选择航线':' · T 地球图　F 上车　X 飞机'):o.name+' · 步行游览　按 B 建设，L 升空',3100);
}
let lastHud=0;
function stepGround(dt,turn,fly,rise=0,boost=false){
  stay(dt);
  const g=groundWorld,mode=g.mode,airRoute=mode==='plane'&&g.route?.kind==='air';
  if(mode==='boat'){
    targetYaw=clamp(targetYaw,-1.06,1.06);targetPitch=clamp(targetPitch,-.67,.2);
  }
  if(quayView){
    if(mode!=='ship'||targetYaw!==quayView.yaw||targetPitch!==quayView.pitch)quayView=null;
    else if(turn||fly||g.speed>.1){
      targetYaw=targetPitch=0;quayView=null;
    }
  }
  const input={turn,fly,rise,boost,brake:pressed.has('Space'),shoot:pressed.has('KeyJ'),yaw,pitch};
  const taken=field?.busy&&!g.service;
  g.walk(cam,taken?0:turn,taken?0:fly,yaw,pitch,dt,!taken&&boost,taken?0:rise,!taken&&input.brake);
  field?.tick(dt,input,!!combat||!!g.selected||!!g.trial);
  const {body,feet,speed,selected,area}=g;
  if(g.route?.onFoot&&g.cruising){
    targetYaw=g.bearing;
    yaw+=Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw))*Math.min(1,dt*5);
  }
  if(mode==='walk'&&g.mode==='train')targetYaw=yaw=targetPitch=pitch=0;
  if(mode==='walk'&&g.mode==='ship')targetYaw=yaw=targetPitch=pitch=0;
  if(mode!==g.mode&&g.mode==='walk'){
    targetYaw=yaw=g.bearing;targetPitch=pitch=0;
    if((airRoute&&area)||(mode==='tour'&&area?.campus))arrivalView(g);
    cam.rotation.set(pitch,yaw,0,'YXZ');
  }
  if(onEarth()){
    const far=g.mode==='plane'?(g.height>600?16800:4200):area?.track!=null?4600:area?.span?3550:SB.nearBanks(feet.x,feet.z,1160)?3660:area?.monument||area?.id==='bay'?2300:1260;
    if(cam.far!==far){cam.far=far;cam.updateProjectionMatrix();}
    // Track the road journey on the rotating sphere, including after loading an old save.
    geo.toOrbit(feet,t*body.spin,anchorVector).multiplyScalar(body.radius+.55);
    pos.copy(body.world).add(anchorVector);
    if(selected&&!g.canBuild)g.select('');
    if(!dt||t-lastHud>.075||t<lastHud){SB.drawRadar(g,field?.objective);lastHud=t;}
    // At 16× a train can travel several car lengths between minimap repaints.
    else if(g.mode==='train')SB.drawGuidance(g);
  }
  if(combat){
    const result=combat.tick(dt);
    if(result||combat.place!==area?.id){
      if(result==='win')cleared.add(combat.place);
      endFight();popup(result==='win'?'守护成功 · 已收集本站印记':result?'护盾耗尽 · 可重新挑战':'已离开守护范围');
    }
  }
  localControls(body,true);
  const label=({walk:'步行',car:'驾驶',plane:g.airLabel,boat:'航行',ship:'快艇',train:'列车',tour:'观光车'})[g.mode]||'步行';
  $('conditions').textContent=(g.railway?.platformName||g.station?.name||g.riverName||area?.name||(onEarth()?geo.vistaAt(feet)?.name||geo.climate(feet.x,feet.z).name:body.name))+' · '+(combat?combat.status:selected?SB.plans[selected][0]:g.constant?'定速行驶':g.route?.onFoot?'步行导航':g.cruising?'自动驾驶':label);
  $('speedNow').textContent=['car','plane','train'].includes(g.mode)?Math.round(speed*3.6)+' km/h':speed.toFixed(2)+' m/s';
  $('coords').textContent=selected?'绿色可放置 · 红色需换位置':onEarth()?
    SB.solar.text+'  ·  '+(g.mode==='plane'?'高度 '+Math.round(g.height)+' m　':'')+geo.format(feet):
    '东 '+Math.round(feet.x)+' m　北 '+Math.round(-feet.z)+' m';
  const poem=area?(area.scroll?'入画':area.track!=null?'水路':area.city?'山河':'地球'):body.id==='ocean'?'地球':body.id==='moon'?'月球':'星球';
  verse.update(poem,t,!selected&&!combat&&!g.route&&!g.trial&&!g.riverName);
}
function ascend(){
  if(!groundWorld)return;
  const earth=onEarth();
  if(groundWorld.render)SB.blendGround(cam,740);
  else dissolve(()=>renderer.render(groundWorld.scene,cam),720);
  launch();
  if(earth&&config.motion){
    departing={time:0};move(0);
  }
}
function launch(){
  if(!groundWorld)return;
  const o=groundWorld.body,here=onEarth()?geo.toOrbit(groundWorld.feet,t*o.spin):null;
  release();setAuto(false);forgetSurface();
  if(here){
    pos.copy(o.world).addScaledVector(here,o.radius*1.8);
    targetYaw=yaw=Math.atan2(here.x,here.z);targetPitch=pitch=-Math.asin(here.y);
  }else arrive(o);
  hold(o);landed=null;reset=true;
  move(0);popup('已在 '+o.name+' 上空停驻，移动即可继续飞行');
}
function liftoff(){
  const g=groundWorld,pad=g?.local?.launchpad;
  if(!pad||countdown)return;
  if(g.mode!=='walk'||g.trial||combat||field?.busy){popup('请先步行到发射场，结束当前任务');return;}
  if(g.route)g.cancel();
  release();setAuto(false);g.halt();SB.blendGround(cam);
  countdown={pad,clock:-4,capsule:SB.crewLaunch(g.area)};
  ui.dataset.launch='true';$('launchStatus').hidden=false;
  call('launchView').hidden=!countdown.capsule;
  $('notice').hidden=true;
  $('launchVehicle').textContent=pad.vehicle+' · '+pad.payload;
  advanceLaunch(0);
}
function launchView(){
  if(!countdown?.capsule)return;
  SB.blendGround(cam,395);
  countdown.capsule.swap();advanceLaunch(0);
}
function stopCountdown(reuse=false){
  if(!countdown)return;
  countdown.capsule?.detach(countdown.pad,reuse);
  countdown.pad.reset();countdown=null;
  delete ui.dataset.launch;$('launchStatus').hidden=true;delete $('launchStatus').dataset.cabin;
  release();
  if(groundWorld)stepGround(0,0,0);
}
function crewCue(kind){
  if(!mix||!config.sound||soundContext.state!=='running')return;
  const air=kind==='hatch'||kind==='release',click=kind==='switch';
  const ac=soundContext,src=ac.createBufferSource(),gain=ac.createGain(),filter=ac.createBiquadFilter();
  const duration=air?.93:click?.092:.286;
  const buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*duration),ac.sampleRate),wave=buf.getChannelData(0);
  for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1;
  const start=ac.currentTime;
  src.buffer=buf;filter.type=air?'bandpass':'lowpass';
  filter.frequency.setValueAtTime(air?2400:click?1750:520,start);
  filter.frequency.exponentialRampToValueAtTime(air?509:click?509:85,start+duration);
  gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(air?.21:click?.39:1.26,start+(air?.057:.003));
  gain.gain.exponentialRampToValueAtTime(.001,start+duration);
  src.connect(filter);filter.connect(gain);gain.connect(mix);src.start();
}
function startCrew(i,cabin,saved=null,external=false){
  release();setAuto(false);hold(null);resetTouchdown();
  traffic.follow(i);
  const pad=i?'rift':'jiuquan';
  crew=SB.crewFlight(traffic.active,cabin,crewCue,saved,journal[pad]??={});
  if(!saved&&external)crew.exterior();
  cam.near=.0028;cam.updateProjectionMatrix();
  ui.dataset.observing='true';$('orbitTools').hidden=false;$('notice').hidden=true;
  move(0);
}
function crewView(){
  if(!crew||['return','enter'].includes(crew.mode))return;
  dissolve(()=>renderer.render(scene,cam),385);
  crew.exterior();move(0);
}
function endCrew(){
  if(!crew)return;
  const earth=systems.items.find(o=>o.id==='ocean');
  const at=geo.index.get(traffic.index?'rift':'jiuquan').gate;
  dissolve(()=>renderer.render(scene,cam),594);
  const globe=globeApproach(earth,false);
  pos.copy(earth.world).addScaledVector(geo.toOrbit(at,t*earth.spin),earth.radius+.55);
  land(earth,null,at);settleView(globe);
}
function finishLaunch(){
  if(!countdown)return;
  const {capsule,pad:{target,payload}}=countdown;
  const dock=!!capsule&&(target===0||target===1);
  SB.blendGround(cam,947);
  stopCountdown(dock);launch();
  if(dock)return startCrew(target,capsule.cabin,null,!capsule.inside);
  if(target<0)jump('moon');else viewSat(target);
  popup(target<0?'抵达月球上空':payload+' · 伴飞观测，拖动环视');
}
function advanceLaunch(dt){
  const {pad,capsule}=countdown;
  countdown.clock+=dt;
  if(countdown.clock>10.6){finishLaunch();return;}
  stepGround(dt,0,0);
  const {rise,stage}=pad.fly(countdown.clock,cam);
  if(capsule){
    capsule.fly(groundWorld,pad,cam,countdown.clock,rise,stage);
    if($('launchStatus').hasAttribute('data-cabin')!==capsule.inside)$('launchStatus').toggleAttribute('data-cabin',capsule.inside);
    const btn=call('launchView'),label=capsule.inside?'舱外视角 V':'宇航员视角 V';
    if(btn.textContent!==label)btn.textContent=label;
  }
  $('launchStage').textContent=stage+(rise>0?'   ·   '+Math.round(rise)+' m':'');
}
function viewSat(i){
  if(groundWorld||meet.occupied())return;
  const {body,gap}=systems.closest(pos);
  if(body.id!=='ocean'||gap>body.radius*3.5)return;
  resetTouchdown();release();setAuto(false);hold(null);speedBoost=0;
  traffic.follow(i);
  const a=traffic.active;
  $('satName').textContent=a.name;$('satDetail').textContent=a.detail;
  $('orbitTools').hidden=false;ui.dataset.observing='true';
  move(0);
}
function leaveSat(pause=true){
  if(!traffic.active)return;
  if(crew){
    if(pause)dissolve(()=>renderer.render(scene,cam));
    crew.dispose();crew=null;release();
    cam.near=.052;cam.updateProjectionMatrix();
    if(pause){
      // Continue freely just outside the hull.
      const a=traffic.active,earth=systems.items.find(o=>o.id==='ocean');
      const off=forward.set(.19,.36,-1).normalize().applyQuaternion(a.q);
      pos.copy(earth.world).add(a.center).addScaledVector(off,1.27*a.size);
      cam.quaternion.setFromUnitVectors(normal.set(0,0,1),off);
    }
  }
  traffic.leave();$('orbitTools').hidden=true;delete ui.dataset.observing;
  const e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ');
  targetYaw=yaw=e.y;targetPitch=pitch=e.x;
  if(pause)hold(systems.items.find(o=>o.id==='ocean'));
}
function observe(){
  if(groundWorld){if(onEarth()&&groundWorld.local?.launchpad)liftoff();return;}
  if(traffic.active){leaveSat();return;}
  viewSat(0);
}
function buildMenu(){
  if(!groundWorld?.select||combat||onEarth()&&!groundWorld.canBuild)return;
  const list=buildings[groundWorld.body.id];
  modal('建设 · '+groundWorld.body.name,
    '<p>在空地上放置建筑。拖动视角调整方向，绿色表示可以放置。已建 '+list.length+' / 100</p>'+
    (groundWorld.body.id==='ocean'?'':'<p>河道和石路每格 6 米，走到旁边可继续拼接。面向河道架桥，从桥面通行。</p>')+
    Object.entries(SB.plans).filter(([k])=>groundWorld.body.id!=='ocean'||!SB.infrastructure[k]).map(([kind,[name]])=>'<button data-act="plan-'+kind+'">'+name+'</button>').join('')+
    (list.length?'<button data-act="undoBuild">撤销上次建设</button>':''));
}
function selectPlan(kind){
  if(!groundWorld?.select||combat||onEarth()&&kind&&!groundWorld.canBuild)return;
  if(sheet.open)sheet.close();
  groundWorld.select(kind);
  if(kind){
    const site=groundWorld.findSite(yaw);
    targetPitch=-.19;targetYaw=site??yaw;
    if(site==null)popup(kind==='bridge'?'走到没有架桥的河道旁再试':'附近空间不足 · 请走到空地，等标记变绿再放置');
    else $('notice').hidden=true;
  }
  localControls(groundWorld.body,true);
}
function placeBuilding(){
  if(!groundWorld?.selected)return;
  const msg=groundWorld.place(yaw);
  if(msg)return popup(msg);
  targetPitch=.025;chime();popup('已建成'+SB.plans[groundWorld.selected][0]);selectPlan('');
}
function snapshot(){
  return {format:'starbloom-journey',version:1,clocks:[t,animalTime,peopleTime],utc:SB.solar.utc,
    pos:pos.toArray(),angles:groundWorld?[yaw,pitch]:[cam.rotation.y,cam.rotation.x],anchor:anchor?.id||null,
    crew:crew?.save(),journal,cleared:[...cleared],liberated:[...liberated],records:{...records},ground:groundWorld?{area:groundWorld.area?.id,id:groundWorld.body.id,
      earth:groundWorld.save?.(),feet:(field?.session?.savePoint||groundWorld.feet).toArray()}:null,
    avatar:config.avatar,bridge:bridge.save(),palace:palaces.save(),weather:weather.seed,buildings};
}
function loadSnapshot(text){
  const data=SB.readJourney(text,systems);
  SB.solar.utc=data.utc??(1.25+data.clocks[0]/60);
  records=data.records||{};journal=data.journal||{};
  release();setAuto(false);meet.enter(null,systems.items);forgetSurface();
  [t,animalTime,peopleTime]=data.clocks;systems.update(t);
  cleared=new Set(data.cleared);liberated=new Set(data.liberated);buildings=data.buildings;config.avatar=data.avatar;remember();meet.changeAvatar();
  weather.restore(data.weather);bridge.restore(data.bridge);palaces.restore(data.palace);
  atlas.enter('',0,origin,null,portrait,animalTime,peopleTime);
  pos.fromArray(data.pos);systems.guard(pos,vel);
  targetYaw=yaw=data.angles[0];targetPitch=pitch=data.angles[1];
  const o=systems.items.find(b=>b.id===data.anchor);
  hold(o||null);landed=null;reset=true;place=0;
  if(data.ground)land(o,data.ground);
  else if(data.crew)startCrew(data.crew.track,SB.crewCabin(data.crew.track?'falcon':'cz2'),data.crew);
  if(sheet.open)sheet.close();
  move(0);popup('已恢复旅行进度');
}
const deviceJourney=window.parent!==window&&window.ArcadeStyle?.exportJourney&&window.ArcadeStyle?.importJourney?window.ArcadeStyle:null;
function importFailed(){
  const hint=$('saveHint');
  if(hint)hint.textContent='无法读取该存档，请选择由 Star Sea 导出的 JSON 文件。';
  else popup('存档无效');
}
if(deviceJourney)addEventListener('message',e=>{
  if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='starbloom-load')return;
  try{
    if(typeof e.data.bytes!=='string'||e.data.bytes.length>1333336)throw Error();
    const bytes=Uint8Array.from(atob(e.data.bytes),c=>c.charCodeAt(0));
    loadSnapshot(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }catch{importFailed();}
});
$('loadJourney').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    if(file.size>1000000)throw Error();
    loadSnapshot(await file.text());
  }catch{importFailed();}
});

function travel(i,id,readNow=false){
  forgetSurface();
  place=(i+places.length)%places.length;
  const mode=places[place][5];
  release();vel.set(0,0,0);landed=null;$('notice').hidden=true;
  origin.copy(waypoint(place,systems));
  const {focus,view,angles}=atlas.enter(mode,place,origin,id,portrait,animalTime,peopleTime);
  meet.enter(focus,systems.items);
  pos.copy(origin).add(view);
  targetYaw=yaw=angles.yaw;targetPitch=pitch=angles.pitch;
  if(mode==='solar')arrive(systems.gas);
  if(id==='qixi'&&bridge.found){
    pos.copy(bridge.view());cam.quaternion.copy(bridge.g.quaternion);
    const angles=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ');
    targetYaw=yaw=angles.y;targetPitch=pitch=angles.x-.06;
    meet.enter(bridge.a,systems.items);
  }
  reset=true;autotime=0;
  if(readNow&&(focus?.story||id==='qixi'))meet.read(id==='qixi'?bridge.a:focus);
  move(0);
}
function arrive(o){
  const hole=o.kind==='BLACK'||o.kind==='WHITE';
  const d=o.radius*(hole?4.1:o.id==='gas'?3.65:1.95)*(portrait?1.42:1);
  if(o.id==='ocean'){
    const n=geo.toOrbit(lastEarth||geo.index.get('home').gate,t*o.spin);
    pos.copy(o.world).addScaledVector(n,d);
    targetYaw=yaw=Math.atan2(n.x,n.z);targetPitch=pitch=-Math.asin(n.y);return;
  }
  const sunward=systems.sun.world.clone().sub(o.world);
  const facing=o.parent?Math.atan2(sunward.x,sunward.z)+.68:0;
  // Keep the arrival on the lit side and away from passing moons.
  for(let i=0;i<18;i++){
    const a=facing+(i%2?1:-1)*Math.ceil(i/2)*.3;
    const tilt=hole?.18:o.id==='gas'&&i<10?.31:.79;
    pos.set(Math.sin(a)*Math.cos(tilt),Math.sin(tilt),Math.cos(a)*Math.cos(tilt)).multiplyScalar(d).add(o.world);
    targetYaw=yaw=a;targetPitch=pitch=-tilt;
    if(systems.closest(pos).body===o)break;
  }
}
function jump(id,inspect=false){
  const o=systems.items.find(o=>o.id===id);
  if(!o)return;
  forgetSurface();
  if(sheet.open)sheet.close();
  setAuto(false);release();vel.set(0,0,0);landed=null;$('notice').hidden=true;
  atlas.enter('',0,origin,null,portrait,animalTime,peopleTime);
  meet.enter(null,systems.items);
  arrive(o);reset=true;
  if(inspect)meet.inspect(o);
  move(0);chime();
}
function visit(id,readNow=false){
  if(id==='qixi')return bridge.found&&warp(0,id,readNow);
  const mode=SB.wild[id]?'wild':['kuafu','houyi','nuwa'].includes(id)?'myth':'moon';
  warp(places.findIndex(p=>p[5]===mode),id,readNow);
}
function move(dt){
  const has=k=>+pressed.has(k);
  dt=SB.driverDesk?.tick(dt)??dt;
  SB.solar.advance(dt*(SB.driverDesk?.timeRate??60)/60);
  t+=dt;animalTime+=dt*Number(config.animal);peopleTime+=dt*Number(config.people);
  prior.copy(pos);systems.update(t);
  const turn=has('KeyD')+has('ArrowRight')-has('KeyA')-has('ArrowLeft')+joystick[0];
  const drive=clamp(has('KeyW')+has('ArrowUp')-has('KeyS')-has('ArrowDown'),-1,1);
  const fly=drive-joystick[1]+(auto?.37:0)+speedBoost;
  const rise=has('KeyE')-has('KeyQ');
  const boost=has('ShiftLeft')||has('ShiftRight');
  if(countdown){advanceLaunch(dt);return;}
  if(groundWorld){
    const k=1-Math.exp(-dt*9);
    yaw+=(targetYaw-yaw)*k;pitch+=(targetPitch-pitch)*k;
    speedBoost=0;
    stepGround(dt,turn,fly,rise,boost);return;
  }
  if(crew)crew.update(dt,turn,fly,rise,boost,pressed.has('Space'));
  else if(traffic.active&&(turn||fly||rise||boost||meet.occupied()))leaveSat(false);
  if(anchor&&(turn||fly||rise||boost||meet.occupied()))hold(null);
  if(!crew)meet.helm.drive(dt,turn,rise-joystick[1],drive,boost);
  // Keep new encounters within sight in deep space, without retiring a ridden visitor.
  const locked=meet.locked&&!meet.helm.manual;
  if(reset){cam.rotation.set(pitch,yaw,0,'YXZ');verse.reset();}
  const nearest=systems.closest(pos);
  const exclusion=nearest.body.radius;
  const visibility=nearest.body.arc?1:T.MathUtils.smoothstep(nearest.gap,.82*exclusion+18,1.48*exclusion+36);
  const cast=atlas.update(animalTime,peopleTime,pos,cam,locked,meet.mount,dt,visibility);
  bridge.update(pos,cam,peopleTime,dt,reset,locked);
  if(bridge.target)cast.push(bridge.target);
  const shoals=animals.update(pos,animalTime,portrait,reset,locked||animals.targets.includes(meet.mount),animals.targets.includes(meet.mount)?1:visibility);
  if(auto){
    autotime+=dt;targetYaw+=dt*.065*Math.sin(autotime*.16);
    targetPitch=.044+.052*Math.sin(autotime*.28);
  }else if(meet.steering&&!meet.helm.manual){
    targetYaw-=turn*dt*1.94;targetPitch=clamp(targetPitch+(rise+fly)*dt*1.59,-1.46,1.46);
  }
  const d=1-Math.exp(-dt*9);
  yaw+=(targetYaw-yaw)*d;pitch+=(targetPitch-pitch)*d;
  if(traffic.active){
    traffic.pose(pos,cam,t,crew);vel.setScalar(0);
  }else if(anchor){
    stay(dt);cam.rotation.set(pitch,yaw,0,'YXZ');
  }else if(!meet.follow(dt,animalTime,yaw,pitch,portrait)){
    cam.rotation.set(pitch,yaw,0,'YXZ');
    speedBoost*=Math.exp(-dt*4);
    wish.set(turn,0,-fly).applyQuaternion(cam.quaternion);wish.y+=rise;
    if(wish.length()>1)wish.normalize();
    wish.multiplyScalar(Math.min(SB.lightSpeed,(boost?32:5.2)*Number(config.speed)));
    if(nearest.body.id==='ocean'&&nearest.gap<3*nearest.body.radius&&!wish.lengthSq()&&!boost){
      yaw+=dt*nearest.body.spin;targetYaw+=dt*nearest.body.spin;
    }
    systems.fly(pos,vel,wish,dt,boost);
  }
  systems.guard(pos,vel);
  const entry=systems.black;
  if(pos.distanceTo(entry.world)<entry.radius+.8||(meet.mount&&meet.mount.world.distanceTo(entry.world)<entry.radius+meet.mount.hit+1)){
    setAuto(false);release();meet.enter(null,systems.items);anchor=landed=null;
    normal.copy(pos).sub(entry.world).normalize();
    pos.copy(systems.white.world).addScaledVector(normal,systems.white.radius+3);
    vel.copy(normal).multiplyScalar(20);
    targetYaw=yaw=Math.atan2(-normal.x,-normal.z);targetPitch=pitch=Math.asin(clamp(normal.y,-.999,.999));
    reset=true;move(0);popup('穿过夜渊 · 从白洞晨曦涌出',3600);
    surface.animate?.([{opacity:.06},{opacity:1}],{duration:1300});return;
  }
  base.set(Math.floor(pos.x/25)*25,Math.floor(pos.y/25)*25,Math.floor(pos.z/25)*25);
  cam.position.copy(pos).sub(base);
  if(config.motion&&!meet.occupied()&&!anchor&&!traffic.active)cam.position.y+=Math.sin(t*.62)*.039;
  space(cam,t,renderer.getPixelRatio(),Math.sin(pos.x*.0017)+Math.cos(pos.z*.001));
  const clearSky=!!traffic.active||nearest.body.id==='ocean'&&nearest.gap<nearest.body.radius*1.54;
  flora.tick(pos,base,t,systems,clearSky);
  systems.render(pos,base,t);traffic.paint(pos,base,t,!!crew);passage.update(pos,base,t);
  const palace=palaces.update(pos,cam,base,dt,reset,locked);
  bridge.render(base);atlas.render(base);animals.render(base);meet.render(base);meet.update(cast,shoals,dt);
  layers(pos,base,t,renderer.getPixelRatio(),clearSky);
  const sky=weather.update(pos,t,renderer.getPixelRatio(),dt,clearSky);
  // The entire ring stays at infinity. Looking around never rotates it.
  label.position.copy(cam.position);
  label.visible=config.sign&&!traffic.active&&$('welcome').hidden;
  const {body:o,gap}=systems.closest(pos);
  const close=gap<o.radius*(o.arc?5.8:3.5),ground=gap<.72;
  const projected=o.id==='ocean'&&close&&!meet.occupied()&&!traffic.active?displayPoint(o):null;
  if(!projected)resetTouchdown();
  localControls(o,close&&!meet.occupied()&&!o.arc);
  if(traffic.active){
    if(crew){
      if(crew.near?.window&&crew.mode==='inside'&&(!dt||stamp%4===0)){
        const point=geo.fromOrbit(traffic.active.up,o.spin*t);
        const {lon,lat}=geo.coordinates(point.x,point.z);
        call('downlink').textContent=geo.region(point)+'　'+Math.abs(lat).toFixed(1)+'°'+(lat<0?'S':'N')+
          ' '+Math.abs(lon).toFixed(1)+'°'+(lon<0?'W':'E')+'　地球图 ↗';
      }
      reset=false;return;
    }
    $('speedNow').textContent='伴飞观测';
    $('conditions').textContent='近地轨道';
    $('coords').textContent='拖动环视 · 滚轮缩放 · U 自由飞行';
    reset=false;return;
  }
  const event=bridge.target?'鹊桥':palace?'宫阙':close&&o.arc?(o===systems.black?'黑洞':'白洞'):sky.endsWith('雨')?'雨':sky||
    (close?(o.id==='moon'?'月球':o.kind==='STELLAR'?'恒星':'星球'):'星野');
  verse.update(event,t,!meet.occupied());
  if(!ground)landed=null;
  else if(!landed&&!meet.occupied()){
    if(o.id==='ocean'&&!boost){dissolve(()=>renderer.render(scene,cam),784);land(o);settleView();return;}
    landed=o;
    if(!o.arc&&!boost)hold(o);
    normal.copy(pos).sub(o.world).normalize();
    cam.getWorldDirection(forward);
    if(forward.dot(normal)<-.68&&!boost){
      // Look along the meridian, keeping the local horizon horizontal.
      forward.set(0,-1,0).addScaledVector(normal,normal.y);
      if(forward.lengthSq()<.001)forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
      forward.normalize().addScaledVector(normal,-.12).normalize();
      const offset=Math.atan2(-forward.x,-forward.z)-yaw;
      targetYaw=yaw+Math.atan2(Math.sin(offset),Math.cos(offset));
      targetPitch=Math.asin(clamp(forward.y,-.997,.997));
    }
    popup(o.name+' · '+(o.kind==='GAS'||o.kind==='RINGED'?'云顶':o.kind==='STELLAR'?'光球层':o.kind==='BLACK'?'视界外缘':'近地飞行')+'　按住 Shift / ⇧ 脱离',3800);
  }
  if(stamp%5===0||!dt||ground){
    const speed=meet.helm.manual?meet.mount.course.speed:meet.occupied()&&dt?pos.distanceTo(prior)/dt:vel.length();
    $('speedNow').textContent=Math.round(speed*SB.km).toLocaleString('en-US')+' km/s';
    $('conditions').textContent=[close?o.name:palace,sky].filter(Boolean).join(' · ');
    $('coords').textContent=projected?'落点 '+geo.describe(projected)+' · '+geo.format(projected):anchor?'相对停驻 · 移动解除':close?(ground?'按住 ⇧ 脱离':(o.kind==='WHITE'?'斥力':'引力')+' · '+SB.distance(gap)):'距太阳 '+SB.distance(pos.distanceTo(systems.sun.world));
  }
  reset=false;
}
function animate(now){
  const real=prev?(now-prev)/1000:0,dt=Math.min(.1,real);prev=now;
  const reading=earthAtlas.open||field?.session?.building?.studying;
  SB.soundBed?.update(onEarth()?groundWorld:null,cam,!!reading||sheet.open);
  if(!document.hidden&&!reading){
    if(!sheet.open)move(dt);
    if(groundWorld?.render){
      if(!globeLens(real))groundWorld.render(renderer,groundLens(real));
    }
    else renderer.render(groundWorld?.scene||scene,cam);
    dissolving?.reveal?.();
    if(shot){shot=false;saveImage();}
    if(config.quality==='auto'&&stamp>4&&stamp<65&&!sheet.open){
      costs.push(real);
      if(costs.length===26){
        const avg=costs.sort((a,b)=>a-b)[17];
        const factor=avg>.086?.59:avg>.052?.78:1;
        if(factor!==1){qualityMult=factor;size();}
      }
    }
    if(first){
      first=false;loading.style.opacity=0;loading.style.pointerEvents='none';
      setTimeout(()=>loading.hidden=true,740);
    }
    stamp++;
  }
  requestAnimationFrame(animate);
}
const costs=[];

let soundSleep=0;
function sound(gesture=true){
  const enabled=config.sound&&!document.hidden;
  if(gesture&&enabled&&window.AudioContext){
    if(!soundContext){
      const ac=soundContext=new AudioContext();
      mix=ac.createGain();mix.gain.value=0;
      const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-10;
      limiter.knee.value=6;limiter.ratio.value=5;limiter.attack.value=.005;
      mix.connect(limiter);limiter.connect(ac.destination);
      SB.soundBed=SB.earthAudio(ac,mix);
      for(const freq of [110,164.81,220.4,277.18,329.63]){
        const g=ac.createGain(),o=ac.createOscillator(),lfo=ac.createOscillator(),a=ac.createGain();
        g.gain.value=.036;lfo.frequency.value=.012+freq*.00016;a.gain.value=.025;
        lfo.connect(a);a.connect(g.gain);o.frequency.value=freq;
        o.connect(g);g.connect(SB.soundBed.space);o.start();lfo.start();ambient.push(o,lfo);
      }
    }
    if(soundContext.state==='suspended')soundContext.resume().catch(()=>{});
  }
  clearTimeout(soundSleep);
  if(mix){
    mix.gain.setTargetAtTime(enabled?.007*Number(config.volume):0,soundContext.currentTime,.038);
    SB.soundBed?.update(onEarth()?groundWorld:null,cam,earthAtlas.open||sheet.open,true);
    if(!enabled)soundSleep=setTimeout(()=>{
      if(!config.sound||document.hidden)soundContext.suspend().catch(()=>{});
    },220);
  }
  call('sound').setAttribute('aria-pressed',String(config.sound));
}
function chime(){
  if(!config.sound||!mix)return;
  const ac=soundContext,t=ac.currentTime;
  [523.25,659.25,783.99].forEach((freq,i)=>{
    const o=ac.createOscillator(),g=ac.createGain(),start=t+i*.16;
    o.frequency.value=freq;g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(.14,start+.045);
    g.gain.exponentialRampToValueAtTime(.00001,start+2.7);
    o.connect(g);g.connect(mix);o.start(start);o.stop(start+2.8);
  });
}
function setAuto(on){
  if(on&&meet.mount)return;
  if(on&&anchor&&!groundWorld)hold(null);
  if(on&&meet.occupied())meet.stop(true);
  auto=on;call('auto').setAttribute('aria-pressed',String(on));call('auto').querySelector('span').textContent=on?'停止漫游':'自动漫游';
  if(on){autotime=0;release();}
}
function saveImage(){
  surface.toBlob(blob=>{
    if(!blob)return popup('无法生成照片，请尝试降低画质。');
    const img=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=img;a.download='Star-Sea-'+Date.now()+'.png';
    a.click();setTimeout(()=>URL.revokeObjectURL(img),30000);
    popup('已生成无界面照片');
  },'image/png');
}
function modal(title,body){
  sheet.classList.remove('guide');
  release();
  content.innerHTML='<h2 id="sheet-title">'+title+'</h2><div class="sheet-body">'+body+'</div>';
  const done=content.querySelector('[data-act="close"]');
  sheet.classList.toggle('options',!!done);
  if(done){
    const bar=document.createElement('div');
    bar.className='sheet-actions';
    const full=content.querySelector('[data-act="full"]');
    if(full)bar.append(full);
    bar.append(done);
    content.append(bar);
  }
  if(!sheet.open)sheet.showModal();
}
function choose(tab='places'){
  const tabs={places:'全局地图',wild:'坐骑',myth:'神话'};
  const info={places:'在星图上选择天体，或从下方地标直接瞬移。',wild:'选择灵兽，靠近后点骑乘或按 F。骑上后可跟随动物，也可自己掌舵。',myth:'走近人物读故事，或点选月宫中的嫦娥、吴刚和玉兔。'};
  let body='<div class="guide-tabs">'+Object.entries(tabs).map(([key,name])=>
    '<button data-act="tab-'+key+'" aria-pressed="'+(tab===key)+'">'+name+'</button>').join('')+'</div>';
  const card=(act,i,name,sub)=>{
    if(i>=21&&act.startsWith('visit-')&&SB.wild[act.slice(6)])return '<button class="postcard newAnimal" data-act="'+act+'"><b>'+name+'</b><small>'+sub+'</small></button>';
    const style='background-position:'+(i%6)*20+'% '+Math.floor(i/6)*25+'%';
    return '<button class="postcard" data-act="'+act+'">'+
      '<i aria-hidden="true" style="'+style+'"></i><b>'+name+'</b><small>'+sub+'</small></button>';
  };
  body+='<p class="guide-note">'+info[tab]+'</p>';
  if(tab==='places'){
    if(!groundWorld||onEarth()&&!groundWorld.selected)body+='<button class="earthLink" data-act="globe">'+
      (onEarth()?'地球全图 · 规划行程':'地球全图 · 选择降落点')+'</button>';
    body+=SB.chart(pos,systems,bridge);
  }
  body+='<div class="cards">';
  if(tab==='places'){
    body+=places.map(([name],i)=>card('go'+i,i,name,SB.distance(pos.distanceTo(waypoint(i,systems))))).join('');
  }else{
    const wild=tab==='wild';
    body+=Object.entries(wild?SB.wild:SB.stories).filter(([id])=>id!=='qixi').map(([id,[name,sub]],i)=>
      card('visit-'+id,i+(wild?9:21),name,sub)).join('');
  }
  if(tab==='myth')body+='</div>'+(bridge.found?'<button data-act="visit-qixi">鹊桥 · 牛郎织女</button>':'<p>飞行途中有机会遇到鹊桥，发现后可以重访。</p>');
  else body+='</div>';
  modal('星图',body);
  sheet.classList.add('guide');
}
const settingValue=k=>k==='volume'?config.volume+'%':decimal(config[k]);
const decimal=n=>Number(n)===0?'暂停':Number(n).toFixed(2).replace(/\.?0+$/,'')+' ×';
function speedControl(key,label,min,max,step){
  return '<label class="pace">'+label+'<output for="'+key+'">'+settingValue(key)+'</output>'+
    '<input type="range" id="'+key+'" data-key="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+config[key]+'"></label>';
}
function resetSpeed(){
  for(const key of ['speed','stepSpeed','animal','people']){
    config[key]='1';$(key).value=1;$(key).parentNode.querySelector('output').textContent=decimal(1);
  }
  remember();
}
function settings(){
  const version=SB.release.version||'待确认',date=SB.release.published;
  function select(k,name,values){
    return '<label>'+name+'<select data-key="'+k+'">'+values.map(([v,n])=>'<option value="'+v+'" '+(config[k]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
  }
  const check=(k,n)=>'<label>'+n+'<input type="checkbox" data-key="'+k+'" '+(config[k]?'checked':'')+'></label>';
  modal('设置',select('avatar','骑乘主角',[['jade','青衣侠客 · 男'],['peach','桃花仙子 · 女'],['night','紫衣星使 · 女']])+
    '<p class="release-info"><span>版本号 '+version+'</span><span>更新日期 '+(date?'<time datetime="'+date+'">'+date+'</time>':'待确认')+'</span></p>'+
    '<button type="button" data-eth-update="Starbloom" data-installed="'+version+'">检查更新</button><div class="saveTools"><button data-act="export">导出进度</button><button data-act="import">导入进度</button></div>'+
    '<p id="saveHint">保存位置、载具、路线、关卡与纪录、工坊建筑、印记、角色、天气、时间、鹊桥和宫殿。读档后载具先停稳。骑乘、故事和进行中的战斗、实验、模拟飞行不保留中间状态。</p>'+
    check('poetry','场景诗词')+select('mode','界面外观',[['auto','跟随系统'],['light','日间'],['dark','夜间']])+
    select('font','字号',[['14','小'],['16','标准'],['18','大']])+select('width','默认窗口大小',[['small','紧凑'],['regular','标准'],['wide','铺满']])+
    select('quality','渲染画质',[['auto','自动'],['low','流畅'],['high','精细']])+
    speedControl('speed','太空飞行速度',.25,8,.25)+speedControl('stepSpeed','各星球步行与快跑',.5,3,.25)+
    speedControl('animal','动物与跟随速度',0,4,.1)+
    speedControl('people','人物动作速度',0,4,.1)+'<button data-act="resetSpeed">还原移动速度</button>'+
    check('sign','远空星光署名')+check('motion','风动、镜头起伏与转场')+check('sound','环境与载具音效')+speedControl('volume','游戏音量',0,100,1)+
    '<p><b>选落点</b>　拖动地球转到另一面，轻点球面锁定经纬度，按 L 降落。也可以直接按 T 从地球图选点。落地后按 T 查看全图，拖动平移，滚轮或双指缩放。按 L 从当前位置升空。</p>'+
    '<p><b>实地任务</b>　走进或开进任务区就会显示当地操作。I 执行首项操作，数字 1–6 对应其他操作，Esc 离开操控视角。点任务标题旁的减号可以收起面板。要尝试不同玩法，可在地球图搜索紫禁城、逐风群岛、芯片漫游、翡翠群岛或落日峡湾。</p>'+
    '<p><b>公路与换乘</b>　F 上下车，W / S 加减速，A / D 转向，空格刹车，Shift 加速。按 Z 定速，方向仍由你控制。R 自动驾驶或接管，G 调倍率，V 切换视角，C 回正镜头。E 在车站、校园和画卷乘车。</p>'+
    '<p><b>铁路</b>　车站按 5 搭电梯，站台按 E 上车。自动行车默认通过中间站，驾驶时按 N 预约下一站，L 打开站序选停站，接近岔路按 ← / → 选线。W / S 推拉手柄，X 回中，V 常用制动，B 急停，A 自动或接管，O 开关门。开门后按 E 下到站台，F4 站台散步。按 / 查看驾驶指南。</p>'+
    '<p><b>游览景点</b>　到达景点后按 I 取景。八达岭长城、颐和园或伦敦眼等地可以按 5 开始徒步、乘艇或登上观景台。任务栏会显示下一步。</p>'+
    '<p><b>水路</b>　T 选河流图层，可搜索锦江、长江、黄河和各地码头。在水面降落或近岸按 E 登船，W / S 调速，A / D 操舵，选好目的地后按 R 自动航行，靠岸按 E 下船。</p>'+
    '<p><b>飞行</b>　机场按 X 登机，按住 W 滑跑起飞，E / Q 升降，T 选降落机场，X 返航，停稳再按 X 下机。机场外按 X 乘直升机，空格悬停，X 垂直降落。</p>'+
    '<p><b>航天</b>　T 选航天图层，六处发射台可按 U 发射。地球上空按 U 近看天宫、国际空间站或卫星，拖动环视，滚轮缩放，方括号换目标，U 结束观测。地球每 24 分钟完成一次昼夜交替。</p>'+
    '<p>游戏光速上限 29,979 km/s。靠近天体按 G 停驻。各星球默认步行 5.6 m/s，按住 Shift 快跑 13 m/s，在星落村或其他可登陆星球按 B 建设，绿色时按 F 确认。按 J 挑战星晶，在山河城市按 K 发起攻城，按 Q 支援，梯脚按 E 攀登。</p>'+
    '<p>拖动环视，轻点悬浮花簇唤起涟漪。双击或按 H 隐藏界面，再次双击恢复。WASD 移动，Q 降低，E 升高，Shift 加速。接近天体会受到引力影响，松开方向键可自然下落。按住 Shift 或 ⇧ 可向外加速脱离。按 M 打开星图，按 F 骑乘、下骑或读故事，按 V 切换骑乘视角。点击左上角回到初始花园。</p>'+
    '<p><b>骑乘</b>　按 R 切换跟随动物和自由操控，自动记住选择。拖动环视，滚轮调节距离，按 C 将镜头回正。</p>'+
    '<p><b>自由操控</b>　左滑杆控制转向和升降，松开后沿当前航向平飞。右滑杆调速，点悬停或继续。键盘用 A / D 转向，Q / E 下降或爬升，W / S 调速，按住 Shift 加速，空格悬停或继续。自由操控速度独立于动物速度。</p>'+
    '<a target="_blank" rel="noopener noreferrer" href="https://etherealnymph.github.io/web-projects/index.html">作者 Etherealnymph ↗</a>'+
    (document.fullscreenEnabled?'<button data-act="full">切换全屏</button>':'')+'<button data-act="close">完成</button>');
}
function clean(){
  release();
  const hidden=ui.classList.toggle('clean');
  ui.inert=hidden;
  if(hidden)popup('双击画面或按 H 恢复界面',1900);
}
function warp(i,id,readNow=false){
  if(sheet.open)sheet.close();
  setAuto(false);travel(i,id,readNow);chime();
  surface.animate?.([{opacity:.24},{opacity:1}],{duration:620,easing:'ease-out'});
}
const actions={
  begin:dismissWelcome,startEarth:()=>{dismissWelcome();itinerary();},
  launchView,crewView,crewMain:()=>crew?.main(),crewNext:()=>crew?.next(),crewBack:()=>crew?.back(),crewExit:endCrew,crewFree:()=>leaveSat(),
  crewBrake:()=>{crew?.brake();if(crew)move(0);},crewCentre:()=>crew?.centre(),downlink:itinerary,
  observe,skipLaunch:()=>finishLaunch(),abortLaunch:()=>stopCountdown(),previousSat:()=>viewSat(traffic.index-1),nextSat:()=>viewSat(traffic.index+1),
  satNear:()=>traffic.magnify(.82),satFar:()=>traffic.magnify(1.22),leaveSat:()=>leaveSat(),
  earthQuick:itinerary,globe:()=>{sheet.close();itinerary();},
  car:()=>board('car'),plane:()=>board('plane'),boat:()=>board('boat'),train:()=>board('train'),
  tour:()=>board('tour'),trial,
  drive,travelPace:()=>groundWorld?.travelPace(),holdSpeed:()=>groundWorld?.toggleSpeed(),driverView:()=>groundWorld?.view(),stopRoute:()=>groundWorld?.cancel(),
  earth:itinerary,fight:toggleFight,anchor:toggleAnchor,land:landHere,launch:ascend,build:buildMenu,place:placeBuilding,cancelBuild:()=>selectPlan(''),
  undoBuild:()=>{const ok=groundWorld.undo();sheet.close();popup(ok?'已撤销上次建设':'请先走下木桥');},
  export:()=>deviceJourney?deviceJourney.exportJourney(JSON.stringify(snapshot())):SB.downloadJourney(snapshot()),
  import:()=>deviceJourney?deviceJourney.importJourney():$('loadJourney').click(),
  close:()=>sheet.close(),places:choose,settings,clean,home:()=>warp(0),
  next:()=>warp(place+1),prev:()=>warp(place-1),auto:()=>setAuto(!auto),
  sound:()=>{config.sound=!config.sound;sound();remember();chime();},
  photo:()=>{shot=true;},resetSpeed,
  follow:()=>meet.helm.mode(false,meet.seat),pilot:()=>meet.helm.mode(true,meet.seat),
  center:()=>meet.helm.center(meet.seat),brake:meet.helm.brake,
  meet:()=>meet.interact(),view:()=>meet.another(),stop:()=>meet.stop(),
  rewind:()=>meet.stepPage(-1),continue:()=>meet.stepPage(1),
  full:async()=>{try{sheet.close();if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{popup('当前窗口不支持全屏');}}
};
SB.driverDesk=SB.installRailDesk(()=>groundWorld,actions,popup);
content.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('g[data-act]')){
    e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
});
document.addEventListener('click',e=>{
  const what=e.target.closest('[data-act]')?.dataset.act;
  if(!what)return;
  if(e.detail&&e.target.closest('button')===document.activeElement)document.activeElement.blur();
  if(what.startsWith('plan-'))selectPlan(what.slice(5));
  else if(/^go\d+$/.test(what))warp(+what.slice(2));
  else if(what.startsWith('jump-'))jump(what.slice(5));
  else if(what.startsWith('tab-'))choose(what.slice(4));
  else if(what.startsWith('visit-'))visit(what.slice(6));
  else actions[what]?.();
});
content.addEventListener('input',e=>{
  if(e.target.id==='ephemeris')return SB.previewOrbits(e.target);
  if(e.target.id==='destinationSearch'){
    const query=e.target.value.trim().toLowerCase();
    let count=0;
    for(const button of content.querySelectorAll('.destinations button,.cards button')){
      button.hidden=!button.textContent.toLowerCase().includes(query);
      if(!button.hidden)count++;
    }
    $('emptySearch').hidden=count!==0;
    return;
  }
  const k=e.target.dataset.key;if(!k||e.target.type!=='range')return;
  config[k]=e.target.value;remember();
  e.target.parentNode.querySelector('output').textContent=settingValue(k);
  if(k==='volume')sound();
});
content.addEventListener('change',e=>{
  const k=e.target.dataset.key;if(!k)return;
  config[k]=e.target.type==='checkbox'?e.target.checked:e.target.value;remember();appearance();
  if(k==='quality'){qualityMult=1;costs.length=0;size();}
  if(k==='sound')sound();
  if(k==='avatar')meet.changeAvatar();
});
let orbit=null;
surface.addEventListener('pointerdown',e=>{
  if(e.button!==0||orbit||countdown&&!countdown.capsule?.inside)return;
  orbit={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};surface.setPointerCapture(e.pointerId);
  if(!groundWorld&&!meet.occupied()){
    const {body:o,gap}=systems.closest(pos);
    if(o.id==='ocean'&&gap<3.5*o.radius&&!traffic.active){
      const aim=spherePoint(o,e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
      if(aim){
        // A touch can last several frames during the climb. Pin the point
        // under the finger at contact, before the globe recedes any farther.
        orbit.globe=o;orbit.point=aim;departing=null;
      }
    }
  }
  if(config.sound&&soundContext?.state!=='running')sound();
});
surface.addEventListener('pointermove',e=>{
  if(!orbit||orbit.id!==e.pointerId)return;
  const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
  orbit.x=e.clientX;orbit.y=e.clientY;orbit.d+=Math.abs(dx)+Math.abs(dy);
  if(orbit.d>4){
    if(auto)setAuto(false);
    if(countdown)return countdown.capsule?.turn(dx,dy);
    if(crew)return crew.drag(dx,dy);
    if(traffic.active){traffic.turn(dx,dy);return;}
    if(orbit.globe&&!groundWorld){turnEarth(orbit.globe,dx,dy);return;}
    if(!crew&&!meet.steering)meet.manual();
    const gain=Math.min(.008,2.2/Math.min(innerWidth,innerHeight));
    targetYaw-=dx*gain;targetPitch=clamp(targetPitch-dy*gain,-1.52,1.52);
  }
});
const pointAt=(x,y)=>{
  if(traffic.active)return;
  if(groundWorld){
    if(!combat&&field?.tap(x,y))return;
    return fire(x/innerWidth*2-1,1-y/innerHeight*2);
  }
  if(!meet.occupied()){
    const {body:o,gap}=systems.closest(pos);
    const at=o.id==='ocean'&&gap<3.5*o.radius&&(orbit?.globe===o?orbit.point:spherePoint(o,x/innerWidth*2-1,1-y/innerHeight*2));
    // Preserve precise landing selection even if a satellite crosses the reticle.
    if(!at&&o.id==='ocean'&&gap<3.5*o.radius){
      cam.updateMatrixWorld();ray.origin.copy(cam.position);
      ray.direction.set(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize();
      const i=traffic.pick(ray);if(i>=0){viewSat(i);return;}
    }
    if(at){
      setAuto(false);release();hold(o);pinned=at;aiming=false;lastTap=0;
      displayPoint(o);localControls(o,true);
      $('coords').textContent='落点 '+geo.describe(at)+' · '+geo.format(at);
      popup('选点已锁定 · '+(compact?'点上方「降落到选点」':'按 L 降落')+'　拖动可转动地球');return;
    }
  }
  const direction=new V(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize();
  if(!ui.classList.contains('clean')&&meet.pick(direction))return;
  const p=flora.select(cam.position,direction,base);
  flora.burst(p,t);chime();
};
surface.addEventListener('pointerup',e=>{
  if(!orbit||e.pointerId!==orbit.id)return;
  if(orbit.d<6&&!countdown){
    const now=performance.now();
    if(!combat&&!field?.active&&lastTap&&now-lastTap<335){clean();lastTap=0;}else{lastTap=now;pointAt(e.clientX,e.clientY);}
  }
  orbit=null;
});
surface.addEventListener('lostpointercapture',()=>orbit=null);
surface.addEventListener('wheel',e=>{
  if(crew){e.preventDefault();crew.zoom(Math.exp(clamp(e.deltaY*.0017,-.36,.36)));return;}
  if(traffic.active){e.preventDefault();traffic.magnify(Math.exp(clamp(e.deltaY*.0017,-.36,.36)));return;}
  e.preventDefault();if(groundWorld?.mode==='train')return SB.driverDesk.zoom(e.deltaY);
  if(groundWorld)return;setAuto(false);if(meet.wheel(e.deltaY))return;meet.manual();speedBoost=clamp(speedBoost-e.deltaY*.012,-3,3);
},{passive:false});
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||sheet.open||earthAtlas.open||field?.session?.building?.studying||document.querySelector('dialog[data-release-check]'))return;
  if(countdown){
    if(e.code==='Escape')stopCountdown();
    if(e.code==='KeyU'&&!e.repeat)finishLaunch();
    if(e.code==='KeyV'&&!e.repeat)launchView();
    if(e.code==='KeyP')shot=true;
    return;
  }
  if(crew){
    if(['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space'].includes(e.code)){
      e.preventDefault();pressed.add(e.code);
      if(e.code==='Space'&&!e.repeat)crew.brake();
      return;
    }
    if(e.repeat)return;
    if(e.code==='KeyR')crew.next();
    else if(e.code==='KeyI')crew.main();
    else if(e.code==='KeyF'&&crew.mode==='inside')crew.returnSeat();
    else if(e.code==='KeyX')crew.separate();
    else if(e.code==='KeyV')crewView();
    else if(e.code==='KeyC')crew.centre();
    else if(e.code==='KeyT')itinerary();
    else if(e.code==='KeyL')endCrew();
    else if(e.code==='KeyP')shot=true;
    else if(e.code==='KeyH'||e.code==='Escape'&&ui.classList.contains('clean'))clean();
    else if(e.code==='KeyU'||e.code==='Escape')leaveSat();
    return;
  }
  if(groundWorld?.mode==='train'&&SB.driverDesk.key(e)){e.preventDefault();return;}
  if(e.code==='KeyT'&&!e.repeat)return itinerary();
  if(e.code==='KeyU'&&!e.repeat&&(!groundWorld||groundWorld.local?.launchpad))return observe();
  if(traffic.active){
    if(e.code==='Escape')return leaveSat();
    if(e.code==='BracketLeft'&&!e.repeat)return viewSat(traffic.index-1);
    if(e.code==='BracketRight'&&!e.repeat)return viewSat(traffic.index+1);
    if(e.code==='Equal'||e.code==='Minus')return traffic.magnify(e.code==='Equal'?.89:1.12);
  }
  if(onEarth()&&!combat&&!groundWorld.selected){
    if(field?.key(e)){e.preventDefault();return;}
    if(e.code==='Space'||e.code==='KeyJ'&&field?.name==='mistport'&&field.busy){
      e.preventDefault();pressed.add(e.code);return;
    }
    if(e.code==='KeyE'&&groundWorld.local?.ride&&['walk','tour'].includes(groundWorld.mode)){
      if(!e.repeat)board('tour');return;
    }
    if(e.code==='KeyE'&&(groundWorld.mode==='train'||groundWorld.station&&groundWorld.mode==='walk')){
      if(!e.repeat)board('train');return;
    }
    if(e.code==='KeyE'&&(groundWorld.harbour||groundWorld.shore||groundWorld.mode==='ship')&&groundWorld.mode!=='plane'){
      if(!e.repeat)board('boat');return;
    }
    if(!e.repeat){
      if(e.code==='KeyF')return board('car');
      if(e.code==='KeyX')return board('plane');
      if(e.code==='KeyY')return trial();
      if(e.code==='KeyV')return groundWorld.view();
      if(e.code==='KeyR')return drive();
      if(e.code==='KeyG'&&groundWorld.travelPace())return;
      if(e.code==='KeyZ'&&groundWorld.mode==='car')return groundWorld.toggleSpeed();
      if(e.code==='KeyC'&&groundWorld.mode!=='walk'){targetYaw=targetPitch=0;return;}
      if(e.code==='Escape'&&(groundWorld.route||groundWorld.trial)&&!ui.classList.contains('clean'))return groundWorld.cancel();
    }
  }
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ShiftLeft','ShiftRight'].includes(e.code)){
    e.preventDefault();if(!meet.steering||(!meet.mount&&e.code.startsWith('Shift')))meet.manual();pressed.add(e.code);if(auto)setAuto(false);return;
  }
  if(e.repeat)return;
  if(e.code==='KeyG')return toggleAnchor();
  if(e.code==='KeyL'){
    if(groundWorld)return ascend();
    landHere();
    return;
  }
  if(groundWorld){
    if(e.code==='KeyJ')return toggleFight();
    if(combat&&e.code==='Space'){e.preventDefault();return fire();}
    if(e.code==='KeyB')return buildMenu();
    if(e.code==='KeyF')return placeBuilding();
    if(e.code==='Escape'&&groundWorld.selected)return selectPlan('');
    if(e.code==='KeyV')return;
  }
  if(e.code==='KeyH'||e.code==='Escape'&&ui.classList.contains('clean'))clean();
  else if(e.code==='Escape')meet.stop();
  if(e.code==='KeyF')meet.interact();
  if(e.code==='KeyV')meet.another();
  if(e.code==='KeyR'&&meet.mount)meet.helm.mode(!meet.helm.manual,meet.seat);
  if(e.code==='KeyC'&&meet.mount)meet.helm.center(meet.seat);
  if(e.code==='KeyM')choose();
  if(e.code==='Home')warp(0);
  if(e.code==='KeyP')shot=true;
  if(e.code==='Space'&&!e.target.closest('button')){
    e.preventDefault();
    if(meet.mount)meet.helm.brake();else setAuto(!auto);
  }
});
addEventListener('keyup',e=>{
  SB.driverDesk?.up(e.code);
  pressed.delete(e.code);
  if(meet.helm.manual&&['KeyW','KeyS','ArrowUp','ArrowDown'].includes(e.code))meet.helm.save();
});
addEventListener('blur',release);
document.addEventListener('visibilitychange',()=>{release();sound(!!soundContext);prev=0;});
document.querySelectorAll('[data-hold]').forEach(btn=>{
  btn.onpointerdown=e=>{e.preventDefault();setAuto(false);if(!crew&&!meet.steering)meet.manual();btn.setPointerCapture(e.pointerId);pressed.add(btn.dataset.hold);};
  btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=()=>pressed.delete(btn.dataset.hold);
});
const joy=$('joy');
let stickId=null;
function clearStick(){
  if(stickId!==null&&joy.hasPointerCapture(stickId))joy.releasePointerCapture(stickId);
  stickId=null;joystick=[0,0];joy.firstElementChild.style.transform='';
}
function stick(e){
  if(stickId!==e.pointerId)return;
  const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const d=Math.max(r.width*.36,Math.hypot(x,y));
  const axis=v=>Math.sign(v)*Math.max(0,(Math.abs(v)-.085)/.915);
  joystick=meet.helm.manual?[axis(x/d),axis(y/d)]:[x/d,y/d];
  joy.firstElementChild.style.transform='translate('+x/d*r.width*.29+'px,'+y/d*r.width*.29+'px)';
}
joy.onpointerdown=e=>{
  if(stickId!==null||e.button!==0)return;
  e.preventDefault();setAuto(false);if(!crew&&!meet.steering)meet.manual();
  stickId=e.pointerId;joy.setPointerCapture(stickId);stick(e);
};
joy.onpointermove=stick;
joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(stickId===e.pointerId)clearStick();};
surface.addEventListener('webglcontextlost',e=>{e.preventDefault();popup('图形设备暂停，正在恢复…',6000);});
surface.addEventListener('webglcontextrestored',()=>{size();popup('渲染已恢复');});
if(window.self!==window.top)call('photo').hidden=true;
// Do not allocate any audio or try to autoplay on page load. A saved
// mute stays in force until the player explicitly re-enables sound.
function unlockEffects(e){
  if(!config.sound||e.target.closest?.('[data-act="sound"]')||soundContext?.state==='running')return;
  sound();
}
addEventListener('pointerdown',unlockEffects,true);addEventListener('keydown',unlockEffects,true);
size();travel(0);sound(false);
for(const event of ['pointerdown','keydown','wheel'])addEventListener(event,welcomeInput,{capture:true,passive:true});
addEventListener('resize',()=>{release();size();});
requestAnimationFrame(animate);
})();
