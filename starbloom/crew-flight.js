'use strict';
Object.assign(SB,(()=>{
  const {T,V,clamp}=SB,pi=Math.PI,$=id=>document.getElementById(id);
  const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
  const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const channels=['cz2','falcon','sls'];
  function crewLaunch(p){
    const {type}=p.launch;
    if(!channels.includes(type))return null;
    const cabin=SB.crewCabin(type);
    const axis=new V(),lens=new T.Quaternion(),turn=new T.Quaternion(),euler=new T.Euler();
    let inside=true,lookX=0,lookY=0;
    function fly(g,pad,cam,time,rise,stage){
      const {root,height}=pad.rocket;
      if(!cabin.stage.parent)g.scene.add(cabin.stage);
      cabin.stage.visible=inside;
      cabin.stage.scale.x=clamp(cam.aspect*1.26,.51,1);
      root.visible=!inside;
      if(!inside)return;
      const top=height*(type==='cz2'?.833:type==='sls'?.865:.949);
      axis.set(0,top,0).applyQuaternion(root.quaternion).add(root.position);
      const d=Math.max(0,time);
      // Follow the real capsule centre. The side window looks past the
      // service tower and tips up to the horizon during the gravity turn.
      const a=smooth(d,1,10.5),rot=root.rotation.z;
      cam.position.set(p.x+axis.x,axis.y,p.z+axis.z);
      lens.setFromEuler(euler.set(-.415+.515*a,pi*.73-.46*a,rot*.42,'YXZ'));
      cabin.stage.position.copy(cam.position);cabin.stage.quaternion.copy(lens);
      turn.setFromEuler(euler.set(lookY,lookX,0,'YXZ'));
      cam.quaternion.copy(lens).multiply(turn);
      cabin.readout('ASCENT',stage,Math.round(rise)+' m',Math.round(4.2*d+.6*d*d)+' m/s  ·  T'+(time<0?'':' +')+time.toFixed(1),d/10.6);
    }
    return {cabin,fly,get inside(){return inside;},swap(){inside=!inside;lookX=lookY=0;},
      turn(x,y){lookX=clamp(lookX-x*.004,-.54,.54);lookY=clamp(lookY-y*.004,-.39,.5);},
      detach(pad,reuse){
        pad.rocket.root.visible=true;
        cabin.stage.removeFromParent();
        if(!reuse)SB.disposeScene(cabin.stage);
      }};
  }

  function dockingLog(p,log){
    if(!log?.dockings||!['jiuquan','rift'].includes(p?.id))return '';
    const total=p.id==='rift'?5:4;
    let n=0;
    for(let i=0;i<total;i++)if((log.inspection||0)&1<<i)n++;
    return '对接 '+log.dockings+' 次 · 手动 '+(log.manualDocks||0)+' 次 · 巡检 '+n+' / '+total;
  }
  function crewFlight(track,cabin,cue,saved=null,log={}){
    const china=track.id==='tiangong',vessel=china?'神舟':'载人龙',plan=SB.stationLayout(china);
    const model=track.model,{port,hull,visitor}=model.userData;
    const root=new T.Group();root.name=vessel+' · 交会与对接';
    root.position.copy(model.position).add(port);track.rig.add(root);visitor.visible=false;
    const eye=new T.Object3D(),ship=SB.crewShip(root,china),portRing=SB.dockingPort(root);
    root.add(cabin.stage);cabin.stage.rotation.set(0,pi,0);
    const craft=new V(china?3.65:-4.32,china?-1.82:2.08,-84);
    const speed=new V(),person=new V(0,0,1.32),drift=new V(),target=new V(),thrust=new V();
    const aim=new V(),step=new V(),nav=new V();
    let mode='approach',auto=true,external=false,clock=0,elapsed=0,lastWarning=-20;
    let yaw=0,pitch=0,bearing=0,tilt=0,az=-.418,el=.289,range=19;
    let interior=null,route=null,done=0,activity=null,near=null,flash='',flashUntil=0;
    let latch=null,releaseFrom=null,releaseYaw=0,releasePitch=0;
    const roll=new T.Quaternion(),look=new T.Matrix4(),up=new V(0,1,0);
    const touch=matchMedia('(pointer:coarse), (max-width:700px)');
    const link=document.querySelector('[data-act="downlink"]');
    link.textContent='查看地球图';
    const ui=$('ui'),deck=$('crewDeck'),guide=$('crewGuide'),scope=$('crewReticle');
    const dist=()=>Math.max(0,-craft.z),error=()=>Math.hypot(craft.x,craft.y);
    const approach=()=>mode==='approach'||mode==='separate';
    const onboard=()=>mode==='inside'||mode==='enter'||mode==='return';
    const all=plan.stations.length,complete=()=>plan.stations.reduce((k,_,i)=>k+((done>>i)&1),0);
    const stations=plan.stations.concat(plan.home);
    const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
    function event(text,secs=3){
      flash=text;flashUntil=clock+secs;lastHud=-1;
    }
    function orientation(y=0,p=0){bearing=y;tilt=p;}
    function centre(){yaw=bearing=0;pitch=tilt=0;az=-.418;el=.289;range=19;}
    function drag(x,y){
      if(external){az=clamp(az+x*.005,-1.34,1.34);el=clamp(el+y*.005,-.68,1.22);return;}
      const limit=mode==='inside'?Infinity:.717;
      bearing=clamp(bearing-x*.0045,-limit,limit);
      tilt=clamp(tilt-y*.0045,mode==='inside'?-1.558:-.62,mode==='inside'?1.53:.62);
    }
    function change(next){mode=next;elapsed=0;thrust.setScalar(0);flashUntil=0;activity=null;route=null;}
    function exterior(){
      if(mode==='enter'||mode==='return')return;
      external=!external;
      if(!external&&mode!=='inside')centre();
    }
    function action(){
      if(mode==='approach'){
        auto=!auto;centre();
        event(auto?'自动对接已接管姿态与接近速度':touch.matches?'摇杆前后与横移，＋ / − 升降':'手动驾驶 · W / S 前后，A / D 横移，E / Q 升降',2.8);
      }else if(mode==='docked'){
        if(!interior)interior=SB.stationInterior(root,china,plan);
        external=false;centre();change('enter');cue('hatch');
      }else if(mode==='inside'){
        if(external)external=false;
        if(near===plan.home){returnSeat();return;}
        if(near){
          if(distance(near,person)>.39){guideTo(near);return;}
          route=null;drift.setScalar(0);
          orientation(near.look,near.window?-1.19:-.015);
          const id=plan.stations.indexOf(near);
          if(done&(1<<id)){event(near.desc);return;}
          activity={p:near,i:id,remaining:1.8};cue('switch');
        }else guideTo();
      }
    }
    function returnSeat(){
      if(mode!=='inside')return;
      if(distance(person,plan.home)>.58){guideTo(plan.home);return;}
      external=false;releaseFrom=person.clone();releaseYaw=yaw;releasePitch=pitch;change('return');cue('hatch');
    }
    function separate(){
      if(mode!=='docked')return;
      auto=false;centre();speed.set(0,0,-.77);change('separate');cue('release');
    }
    function guideTo(place){
      if(mode!=='inside')return;
      if(route&&!place){route=null;event('已切换为自由漂浮');return;}
      external=false;
      const post=place||plan.stations.find((_,i)=>!(done&(1<<i)))||plan.home;
      route={post,list:plan.path(person,post)};
      drift.setScalar(0);
      activity=null;flashUntil=0;
    }
    function brake(){
      if(!['inside','approach'].includes(mode))return;
      auto=false;route=null;speed.setScalar(0);drift.setScalar(0);
      event(mode==='inside'?'已停止漂浮':'相对速度归零',1.5);
    }
    function pilot(dt,u,v,w,braking,boost){
      const r=dist(),err=error();
      if((u||v||w||braking)&&auto){auto=false;event(touch.matches?'手动接管 · 点自动对接可恢复':'手动接管 · R 可恢复自动对接',1.9);}
      // A bounded closing speed, an offset-dependent hold point and
      // separate lateral jets make the final metres controllable on touch.
      const limit=Math.min(.198+.252*r,2.44+.143*r,8.9);
      const lateral=clamp(r*.064+.111,.153,2.28)*(boost?1.6:1);
      if(auto){
        const cap=Math.min(limit,Math.sqrt(3.1*r)+.024);
        target.set(clamp(-craft.x*1.07,-2.42,2.42),clamp(-craft.y*1.07,-2.42,2.42),err>.068+r*.208?0:cap);
      }else target.set(-u*lateral,w*lateral,v>0?v*limit:v*Math.max(1.32,limit));
      if(braking)target.setScalar(0);
      const decay=braking?10:auto?4.1:4.8;
      thrust.copy(target).sub(speed).multiplyScalar(decay);
      const amt=1-Math.exp(-decay*dt);
      speed.lerp(target,amt);
      craft.addScaledVector(speed,dt);
      craft.x=clamp(craft.x,-22,22);craft.y=clamp(craft.y,-18,18);craft.z=Math.max(-197,craft.z);
      const off=error(),rate=Math.hypot(speed.x,speed.y);
      const hold=off>9.8?23:off>4.5?7:off>.93?2.42:off>.133?.79:rate>.154||speed.z>.32?.118:0;
      if(hold>0&&dist()<hold){
        // Brake outside the port when the translation axes are misaligned.
        // Never snap the vessel sideways to the centre of the docking cone.
        if(speed.z>0)craft.z-=speed.z*dt;
        speed.z=Math.min(speed.z,-Math.min(.68,(hold-dist())*2+.027));
        if(!auto&&clock-lastWarning>2.8){lastWarning=clock;event('偏差过大 · 对准绿色靶标再前进',2.6);}
      }else if(craft.z>-.07&&hold===0&&speed.z>=0){
        latch=craft.clone();speed.setScalar(0);thrust.setScalar(0);change('capture');cue('contact');
      }
    }
    function walk(dt,u,v,w,braking,boost){
      const hands=!!(u||v||w||braking);
      if(hands){route=null;activity=null;}
      if(route){
        const {list,post}=route;
        const next=list[0];
        step.subVectors(next,person);
        const d=step.length();
        if(d<.027){
          person.copy(next);
          if(list.length>1)list.shift();
          else{
            route=null;
            if(post===plan.home)returnSeat();
            else{orientation(post.look,post.window?-1.19:-.015);event(post.name+(touch.matches?' · 点击':' · 按 I ')+post.task,2.7);}
          }
        }else{
          const heading=Math.atan2(step.x,step.z);
          if(Math.hypot(step.x,step.z)>.03)orientation(heading,-.03);
          const speed=(boost?6.21:3.82)*clamp(.29+Math.cos(yaw-heading),.21,1);
          person.addScaledVector(step,Math.min(1,Math.min(speed,.58+3.7*d)*dt/d));
        }
      }else{
        const s=Math.sin(yaw),c=Math.cos(yaw);
        // Positive screen right is -x when facing into the station.
        target.set(s*v-c*u,w,c*v+s*u).clampLength(0,1).multiplyScalar(boost?4.53:2.51);
        if(braking)target.setScalar(0);
        drift.lerp(target,1-Math.exp(-dt*(braking?28:hands?8.65:4.83)));
        for(const k of ['x','z','y']){
          aim.copy(person);aim[k]+=drift[k]*dt;
          if(plan.free(aim.x,aim.y,aim.z))person.copy(aim);else drift[k]=0;
        }
      }
      near=null;
      let range=1.19;
      for(const p of stations)if(distance(p,person)<range){near=p;range=distance(p,person);}
      if(activity){
        activity.remaining-=dt;
        if(activity.remaining<=0){
          const post=activity.p;
          done|=1<<activity.i;activity=null;
          log.inspection=(log.inspection||0)|done;
          event(post.desc+(complete()===all?' · 本次巡检已完成':''),3.8);
          cue('switch');
        }
      }
    }
    function stepMotion(dt,u,v,w,braking,boost){
      clock+=dt;elapsed+=dt;
      if(mode==='approach')pilot(dt,u,v,w,braking,boost);
      else if(mode==='separate'){
        speed.z=Math.max(-3,speed.z-.61*dt);thrust.z=-.6;
        craft.z+=speed.z*dt;
        if(dist()>18){change('approach');event('飞船已撤离 · R 再次自动对接');}
      }else if(mode==='capture'){
        craft.copy(latch).multiplyScalar(1-smooth(elapsed,0,1.81));
        if(elapsed>1.85){
          change('docked');cue('latch');
          log.dockings=(log.dockings||0)+1;
          if(!auto)log.manualDocks=(log.manualDocks||0)+1;
          event((auto?'自动':'手动')+'对接完成 · 气压已平衡，可以开舱',4);
        }
      }else if(mode==='enter'){
        if(elapsed>=3.08){person.set(0,0,1.67);change('inside');event('点击舱图前往实验舱，或自由漂浮',3.4);}
      }else if(mode==='return'){
        if(elapsed>3.67){centre();change('docked');cue('latch');event('舱门已锁闭 · X 可分离');}
      }else if(mode==='inside')walk(dt,u,v,w,braking,boost);
      const k=1-Math.exp(-dt*(route?5.79:9));
      yaw=angle(yaw+angle(bearing-yaw)*k);pitch+=(tilt-pitch)*k;
    }
    function pose(){
      const cabinMode=!external&&(!onboard()||mode==='enter'&&elapsed<.61||mode==='return'&&elapsed>3.14);
      const indoor=onboard()&&!external;
      cabin.stage.visible=cabinMode;
      const aspect=innerWidth/innerHeight;
      cabin.stage.scale.x=clamp(aspect*1.26,.51,1);
      hull.visible=portRing.visible=!indoor;
      ship.root.visible=external;
      ship.root.position.copy(craft);
      ship.thrust(thrust,clock);
      cabin.stage.position.copy(craft);cabin.stage.position.z-=2.64;
      if(interior){
        interior.root.visible=indoor;
        if(indoor)interior.update(clock,done,mode==='enter'?smooth(elapsed,.3,1.23):mode==='return'?1-smooth(elapsed,2.57,3.52):1);
      }
      eye.position.copy(cabin.stage.position);
      eye.rotation.set(pitch,pi+yaw,0,'YXZ');
      if(external){
        const inside=mode==='inside';
        const len=(inside?range*(china?1.8:2.72):range)/clamp(aspect*1.2,.63,1);
        aim.set(craft.x*.86,craft.y*.86,inside?plan.end*.38:craft.z-1.32+clamp(-craft.z*.36,0,8));
        const a=(az+(inside?.19:0))*Math.min(1,aspect);
        eye.position.set(Math.sin(a)*Math.cos(el),Math.sin(el),-Math.cos(a)*Math.cos(el)).multiplyScalar(len).add(aim);
        eye.quaternion.setFromRotationMatrix(look.lookAt(eye.position,aim,up));
      }else if(mode==='enter'){
        eye.position.z+=4.31*smooth(elapsed,.64,3.08);
      }else if(mode==='inside')eye.position.copy(person);
      else if(mode==='return'){
        const k=smooth(elapsed,.37,2.97),p=smooth(elapsed,0,1.16);
        eye.position.lerp(releaseFrom,1-k);
        eye.rotation.set(releasePitch*(1-p),pi+angle(releaseYaw)*(1-p),0,'YXZ');
      }
    }
    // Navigation uses the same metric coordinates as the passage walls.
    // Small numbered targets stay tappable at phone widths.
    const ctx=deck.getContext('2d'),scale=china?5.23:4.35;
    const X=x=>(china?95:84)-x*scale,Y=z=>(china?119:222)-z*scale;
    // Keep text away from nodes and leave a touch target on each label.
    const tags=china?[[35,80],[154,80],[143,51],[45,27],[95,142]]:
      [[156,174],[34,173],[137,147],[133,37],[31,112],[86,243]];
    const markers=stations.map((p,i)=>{
      const [tx,ty]=tags[i],x=X(p.x),y=Y(p.z);
      const tag=p===plan.home?'飞船':p.window&&china?'对地窗':p.name.replace(/号?实验舱|号服务舱|核心舱|号$/,'');
      return {p,x,y,tx,ty,tag,half:Math.max(18,tag.length*6.5)};
    });
    let deckKey='',lastHud=-1;
    function diagram(){
      const key=[Math.round(person.x*8),Math.round(person.z*8),Math.round(yaw*16),done,route?.post.name].join('/');
      if(key===deckKey)return;
      deckKey=key;
      const c=ctx,h=china?155:257;
      if(deck.height!==2*h)deck.height=2*h;
      c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,190,h);c.lineCap='round';
      for(const wide of [true,false]){
        c.lineWidth=wide?16:12;c.strokeStyle=wide?'#87a8be':'#314b61';
        c.beginPath();c.moveTo(X(0),Y(-.34));c.lineTo(X(0),Y(plan.end));
        for(const n of plan.nodes){c.moveTo(X(n.left),Y(n.z));c.lineTo(X(-n.right),Y(n.z));}
        c.stroke();
      }
      if(route){
        c.strokeStyle='#63f5ce';c.lineWidth=2;c.beginPath();c.moveTo(X(person.x),Y(person.z));
        for(const p of route.list)c.lineTo(X(p.x),Y(p.z));
        c.stroke();
      }
      c.font='bold 13px "Microsoft YaHei",system-ui';c.textAlign='center';c.textBaseline='middle';
      c.strokeStyle='#90afc9';c.lineWidth=1.1;
      for(const {x,y,tx,ty} of markers){
        c.beginPath();c.moveTo(x,y);c.lineTo(x+(tx-x)*.72,y+(ty-y)*.72);c.stroke();
      }
      for(const [i,{p,x,y,tx,ty,tag}] of markers.entries()){
        const colour=route?.post===p?'#ffe092':done&1<<i?'#6befcc':'#eff6ff';
        c.beginPath();c.arc(x,y,9.2,0,pi*2);
        c.fillStyle=colour;c.fill();
        c.fillStyle='#0c2743';c.fillText(i===all?'F':i+1,x,y);
        c.lineJoin='round';c.strokeStyle='#10283b';c.lineWidth=4.8;
        c.strokeText(tag,tx,ty,59);c.fillStyle=colour;c.fillText(tag,tx,ty,59);
      }
      c.save();c.translate(X(person.x),Y(person.z));c.rotate(-yaw);
      c.beginPath();c.moveTo(0,-8);c.lineTo(5,6);c.lineTo(0,3.5);c.lineTo(-5,6);c.closePath();
      c.fillStyle='#ffba58';c.strokeStyle='#132738';c.lineWidth=2;c.stroke();c.fill();c.restore();
    }
    deck.onclick=e=>{
      const rect=deck.getBoundingClientRect(),x=(e.clientX-rect.left)*190/rect.width,
        y=(e.clientY-rect.top)*deck.height/(2*rect.height);
      let post,dist=25;
      for(const {p,x:px,y:py,tx,ty,half} of markers){
        if(Math.abs(tx-x)<half+6&&Math.abs(ty-y)<12){post=p;break;}
        const d=Math.hypot(px-x,py-y);
        if(d<dist){post=p;dist=d;}
      }
      if(post)guideTo(post);
    };
    const name=$('satName'),info=$('satDetail'),title=$('crewHeadline'),caption=$('crewHint');
    guide.hidden=$('crewKeys').hidden=false;
    const button=a=>document.querySelector('[data-act="crew'+a+'"]');
    const act=button('Main'),view=button('View'),next=button('Next'),back=button('Back'),exit=button('Exit'),free=button('Free');
    const label=(elem,text)=>{
      if(text&&touch.matches&&elem.parentNode===$('crewKeys'))text=text.replace(/ [RIFXUVL]$/,'');
      elem.hidden=!text;
      if(text&&elem.textContent!==text)elem.textContent=text;
    };
    const fmt=n=>n.toFixed(Math.abs(n)<9.98?2:1);
    function hud(){
      const pilotMode=mode==='approach',inside=mode==='inside',berth=mode==='docked';
      scope.hidden=!pilotMode||external;
      if(!scope.hidden){
        nav.copy(eye.position).negate().applyQuaternion(roll.copy(eye.quaternion).invert());
        const f=innerHeight*.5/Math.tan((innerWidth/innerHeight<.96?36:32)*pi/180)/Math.max(.1,-nav.z);
        const x=clamp(nav.x*f,-.39*innerWidth,.39*innerWidth),y=clamp(-nav.y*f,-innerHeight*.26,innerHeight*.26);
        scope.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
        scope.dataset.aligned=error()<.13?'1':'0';
      }
      if(inside)diagram();
      if(ui.dataset.crew===mode&&clock-lastHud<.07)return;
      lastHud=clock;ui.dataset.crew=mode;
      const status=({capture:'对接锁紧中',docked:'已对接',enter:'正在开舱',return:'返回驾驶舱',separate:'正在撤离'})[mode];
      const r=fmt(dist())+' m',rate=fmt(speed.z)+' m/s',err=fmt(error())+' m';
      const mobile=touch.matches;
      link.hidden=!(inside&&near?.window&&!route&&!external);
      const dx=Math.abs(craft.x)>.088?(craft.x>0?mobile?'右移 ':'D 右移 ':mobile?'左移 ':'A 左移 ')+fmt(Math.abs(craft.x))+' m':'';
      const dy=Math.abs(craft.y)>.088?(craft.y<0?mobile?'＋ 升高 ':'E 升高 ':mobile?'− 降低 ':'Q 降低 ')+fmt(Math.abs(craft.y))+' m':'';
      const hint=[dx,dy].filter(Boolean).join('　')||(mobile?'已对准 · 轻推摇杆缓慢接近':'已对准 · W 缓慢接近');
      label(name,track.name+(inside?' · '+plan.name(person):' · '+vessel));
      label(info,!link.hidden?'':inside?'舱内巡检　'+complete()+' / '+all+'　·　拖动环视':
        pilotMode||mode==='separate'?'相距 '+r+'　相对速度 '+rate+'　偏差 '+err:status);
      const pilotText=auto?'自动对接':'手动对接';
      if(cabin.stage.visible)cabin.readout(pilotMode?'RNDZ':mode==='separate'?'DEPART':'LOCK',
        status||pilotText,r,rate+'   /   '+err,1-dist()/84,craft.x,craft.y,speed.z);
      let head=pilotMode?auto?'自动接近前向对接口':hint:status;
      let note=pilotMode?'W / S 前后　A / D 横移　E / Q 升降　空格制动　C 回正':berth?'I 进入空间站　X 脱离对接':mode==='enter'?'正在通过对接通道':'';
      if(inside){
        const spot=route?.post||near;
        head=route?'前往'+(route.post===plan.home?'飞船':spot.name)+'　'+fmt(distance(person,spot))+' m':
          activity?activity.p.task+'　'+Math.round(100*(1-activity.remaining/1.8))+'%':
          spot?spot.task:complete()===all?(mobile?'巡检完成 · 可返回飞船':'巡检完成 · F 返回飞船'):
          mobile?'摇杆漂浮 · 点击舱图导航':'自由漂浮 · R 前往下一处';
        note='WASD 移动　E / Q 升降　空格停稳　点击舱图可导航';
      }
      label(title,clock<flashUntil?flash:head);label(caption,note);
      deck.hidden=!inside;
      label(act,pilotMode?auto?'手动驾驶 R':'自动对接 R':berth?'开舱进入 I':
        inside&&!route&&!activity&&near?near===plan.home?'返回驾驶舱 I':near.task+' I':'');
      label(next,inside?(route?'停止导航 R':complete()===all?'导航回舱 R':'下一处 R'):'');
      label(back,inside&&route?.post!==plan.home?'回飞船 F':berth?'分离 X':'');
      label(view,mode==='enter'||mode==='return'?'':external?'第一视角 V':'舱外 V');
      label(free,pilotMode||berth?'自由飞行 U':'');
      label(exit,'返回地面 L');
    }
    if(saved){
      ({mode,auto,external,done,yaw,pitch,az,el,range}=saved);
      orientation(yaw,pitch);
      craft.fromArray(saved.craft);speed.fromArray(saved.speed);
      if(mode==='inside'){
        interior=SB.stationInterior(root,china,plan);
        person.fromArray(saved.person);
      }
    }
    function update(dt,u,v,w,boost,braking){
      const n=Math.max(1,Math.ceil(dt*32));
      for(let i=0;i<n;i++)stepMotion(dt/n,clamp(u,-1,1),clamp(v,-1,1),w,braking,boost);
      pose();hud();
    }
    function save(){
      const m=mode==='enter'?'inside':['capture','return'].includes(mode)?'docked':mode;
      return {track:china?0:1,mode:m,auto,external,done,yaw,pitch,az,el,range,
        craft:approach()?craft.toArray():[0,0,0],speed:approach()?speed.toArray():[0,0,0],
        person:mode==='enter'?[0,0,1.67]:person.toArray()};
    }
    return {root,eye,craft,speed,person,plan,update,action,exterior,drag,guideTo,returnSeat,separate,brake,centre,save,
      main(){if(mode==='inside'&&route)route=null;else action();},
      next(){if(mode==='inside')guideTo();else if(mode==='approach')action();},
      back(){if(mode==='inside')returnSeat();else separate();},
      zoom(k){if(external)range=clamp(range*k,10.3,66);},
      get mode(){return mode;},get external(){return external;},get done(){return done;},get auto(){return auto;},
      get route(){return route;},get near(){return near;},
      dispose(){
        deck.onclick=null;scope.hidden=guide.hidden=deck.hidden=$('crewKeys').hidden=true;
        visitor.visible=hull.visible=true;
        root.removeFromParent();SB.disposeScene(root);
        delete ui.dataset.crew;info.hidden=false;link.hidden=true;
      }};
  }

  function validCrew(c){
    const valid=(a,n)=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=n);
    if(!c||![0,1].includes(c.track)||!['approach','separate','docked','inside'].includes(c.mode)||
      !valid(c.person,60)||!valid(c.craft,198)||!valid(c.speed,10)||typeof c.auto!=='boolean'||typeof c.external!=='boolean'||
      ![c.yaw,c.pitch,c.az,c.el,c.range].every(Number.isFinite)||c.range<10.3||c.range>66||Math.abs(c.yaw)>pi||
      Math.abs(c.pitch)>1.57||Math.abs(c.az)>1.34||Math.abs(c.el)>1.22)return false;
    const plan=SB.stationLayout(!c.track);
    return plan.free(...c.person)&&Number.isInteger(c.done)&&c.done>=0&&c.done<(1<<plan.stations.length)&&
      c.craft[2]<=0&&Math.abs(c.craft[0])<=22&&Math.abs(c.craft[1])<=18&&
      (c.mode==='approach'||c.mode==='separate'||c.craft.every(n=>n===0)&&c.speed.every(n=>n===0));
  }
  return {crewLaunch,crewFlight,validCrew,dockingLog};
})());
