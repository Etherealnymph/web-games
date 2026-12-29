'use strict';
// Starbloom has one user-controlled WebAudio context across orbit, a
// district, a moving train and its original control stand.
SB.earthAudio=function(ac,mix){
  const {waterways:W,earthGeo:G,clamp}=SB;
  const gain=(value,parent=mix)=>{
    const bus=ac.createGain();bus.gain.value=value;bus.connect(parent);return bus;
  };
  const space=gain(0),surface=gain(0),field=ac.createBiquadFilter();
  field.type='lowpass';field.frequency.value=13000;field.connect(surface);
  const marine=gain(0,surface),motion=gain(.85,surface),passby=gain(1.1,field);
  const {Marine,SFX}=SB.motionEffects;
  const engine=new Marine(ac,marine),sfx=new SFX();
  sfx.connect(ac,motion,engine.noise);
  const sounds={},outside={},loaded={};
  const levels=new WeakMap();
  function mixTo(param,value,seconds=.21){
    if(!Number.isFinite(value)||Math.abs(value-(levels.get(param)??Infinity))<.00035)return;
    levels.set(param,value);param.setTargetAtTime(value,ac.currentTime,seconds);
  }
  // Decode once, and never fetch from file:// or a neighbouring game.
  // The three unequal loops have crossfades baked into their endpoints.
  for(const [key,data] of Object.entries(SB.ambience)){
    const bus=outside[key]=gain(0,field);
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    loaded[key]=ac.decodeAudioData(bytes.buffer).then(buffer=>{
      const node=ac.createBufferSource();node.buffer=buffer;node.loop=true;
      node.connect(bus);node.start(0,buffer.duration*.17);
      sounds[key]=node;return buffer.duration;
    }).catch(()=>0);
  }
  const rush=engine.layer(passby,'noise','bandpass',.77);
  const wheel=engine.layer(passby,'motor');
  const air=engine.layer(motion,'noise','bandpass',.62);
  let rail,journey=null,t0=-100,lastStation=null,lastStep=0,prevDistance=Infinity;
  let lastTime=0,wasPaused=false;
  const cabinet=gain(1.6,surface);
  function railSound(){
    if(!rail){
      rail=new (SB.railVista().RailSound)();
      rail.start(ac,cabinet);
    }
    return rail;
  }
  function horn(value,trip){
    if(!value&&!rail)return;
    const s=railSound();
    if(value&&!s.enabled)s.start(ac,cabinet);
    s.horn(value,trip);
  }
  SB.soundRailEvent=event=>{
    if(rail?.enabled&&config.sound&&!document.hidden)rail.event(event.type);
  };
  function trains(g,cam,dt,off){
    const journeyNow=g?.railway,view=journeyNow?.detail;
    if(!journeyNow||off){
      if(rail?.enabled)rail.set(false);
      journey=null;
    }else if(view){
      const s=railSound();
      if(!s.enabled)s.start(ac,cabinet);
      const t=journeyNow.trip;
      if(journey!==journeyNow){
        s.joint=s.steam=t.d;journey=journeyNow;
      }
      s.update(t,view.view,{night:SB.solar.night,tunnel:0,wind:.045,flash:0},false);
    }
    // Sound follows the actual nearest rolling carriage, with the stereo
    // pan measured from the current camera. A distant service fades away.
    const near=g?.trackside.world.userData.nearest;
    let amp=0,pan=0,pitch=65;
    if(near&&!off&&near.d<230){
      const {d,source}=near,eye=view?.cam||cam;
      const m=eye.matrixWorld.elements;
      pan=clamp(((source.x-eye.position.x)*m[0]+(source.z-eye.position.z)*m[2])/Math.max(d,18),-.91,.91);
      const approach=dt>0&&prevDistance<240?clamp((prevDistance-d)/dt,-65,65):0;
      amp=(1-d/230)**2*(journeyNow?.walking?.76:journeyNow?.trip?.v>0?.56:.9);
      pitch=77+approach*.171;
    }
    prevDistance=near?.d??Infinity;
    rush(amp*.49,0,180+amp*650,pan,.13);
    wheel(amp*.109,pitch,270+amp*485,pan,.13);
  }
  function update(g,cam,paused,force=false){
    const t=ac.currentTime,dt=Math.min(.25,t-lastTime);
    const off=paused||!config.sound||document.hidden||!!SB.driverDesk?.paused;
    if(!force&&dt<.047&&wasPaused===off)return;
    lastTime=t;
    mixTo(space.gain,!off&&!g?1:0,off?.075:.62);
    mixTo(surface.gain,!off&&g?1:0,off?.05:.33);
    if(off&&wasPaused&&!force)return;
    wasPaused=off;
    trains(g,cam,dt,off);
    if(!g||off){sfx.stopLoops();lastStep=0;return;}
    const {feet,mode,speed,bearing,area}=g;
    const boat=mode==='ship'||mode==='boat',flying=mode==='plane',rolling=mode==='car';
    const ride=g.railway,inside=g.cockpit||[1,2].includes(ride?.detail?.view.effective);
    const height=flying?clamp(1-g.height/190,0,1):1;
    const day=1-SB.solar.night;
    if(t-t0>.16||area!==lastStation||force){
      lastStation=area;t0=t;
      let city=0;
      for(const p of G.nearby(feet.x,feet.z,280)){
        if(p.scroll||p.track!=null||p.id==='home'||p.zone||p.yards)continue;
        const d=Math.max(0,Math.abs(p.x-feet.x)-p.rx,feet.z-p.z-p.south,p.z-p.north-feet.z);
        city=Math.max(city,1-d/280);
      }
      const wet=boat||!area&&W.sea(feet.x,feet.z)?1:clamp(1-W.bank(feet.x,feet.z)/77,0,1);
      const cabin=inside?.43:1;
      const near=height*cabin,open=(1-.85*city)*(1-.82*wet);
      mixTo(outside.urban.gain,near*city*(.45+.25*day)*(1-.51*wet),.94);
      mixTo(outside.river.gain,near*wet*(boat?.74:.66),.51);
      mixTo(outside.grove.gain,near*(.17+.58*open)*(.31+.69*day),1.11);
      mixTo(field.frequency,inside?1960:11600,.27);
    }
    mixTo(marine.gain,boat?(inside?.61:.8):0,.22);
    if(boat)engine.update({speed,side:g.steer*20,h:0,boost:speed>33},area?.track||0);
    sfx.update({state:'playing',player:{pos:feet,yaw:bearing,inWater:boat},
      world:{mapSampleAt:()=>({surface:area?.scroll?'wood':area?'road':'grass'})},
      inVehicle:rolling||flying?{currentSpeed:Math.min(speed,190),speed:rolling?39:124,
        type:rolling?'car':g.aircraft==='helicopter'?'drone':'jet'}:null});
    if(mode==='walk'&&speed>.6){
      lastStep+=speed*dt;
      if(lastStep>(speed>5?1.76:1.08)){
        sfx.footstep(speed>5,.85);lastStep=0;
      }
    }else lastStep=0;
    const wind=clamp(flying?speed/160:rolling?speed/43:0,0,1);
    air((inside?.55:1)*(.25*wind+(flying?.06:0)),0,280+wind*940,0,.18);
  }
  return {update,horn,space,surface,loaded,outside,marine,motion,sfx,sounds,get rail(){return rail;}};
};
