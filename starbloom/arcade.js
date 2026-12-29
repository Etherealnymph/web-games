'use strict';
// Physical trainers above the Wenchang range and Cape Canaveral. The board,
// ships and launch pads exist in Earth space, even while they are idle.
Object.assign(SB.siteGames,(()=>{
  const {T,V,clamp,games:{Lander,Flight:F,LunaTerrain,RW,Fleet}}=SB;
  const up=new V(0,1,0);
  function lunar(s){
    const {g}=s;
    let id=0,terrain,site,flight,running=false,active=false,time=0,autostart=true,hold=0;
    let tape,plans=null,probes=0,replay=false,credited=false;
    const rig=Lander.build();s.root.add(rig);
    // Horizontal scale matches the relief sampled in tools/zones.cjs.
    const k=1/16,v=.13,origin=new V(60,3.73,-34);
    rig.scale.setScalar(.28);
    const exhaust=s.ball(0xffb332,0,-2.2,0,.67,1,.67,rig,true);
    const target=s.ring(0x76fff1,60,3.82,-34,1);
    const cross=s.group(60,3.92,-34);
    s.box(0xfafbe7,0,0,0,2.4,.04,.065,cross,true);
    s.box(0xfafbe7,0,0,0,.065,.04,2.4,cross,true);
    const path=s.line(0xaad8ff,.07);
    const oldPath=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xff9262,transparent:true,opacity:.84}));
    const ghost=s.ball(0xff9262,0,0,0,.44,.44,.44,s.root,true);
    s.root.add(oldPath);oldPath.visible=ghost.visible=false;
    const location=(b,q=new V())=>q.set(b.x*k,(b.y-F.BASE)*v+F.BASE*rig.scale.y,b.z*k).add(origin);
    const relief=g.local.scene.getObjectByName('moon-relief');
    function setup(){
      site=F.sites[id];terrain=LunaTerrain.create(site);
      tape=new SB.games.FlightTape(site,terrain);
      tape.setAuto(autostart);flight=tape.now;
      plans=null;credited=replay=ghost.visible=oldPath.visible=false;
      hold=time=0;running=false;target.scale.setScalar(k*site.radius);
      if(relief){
        const geo=relief.geometry,pos=geo.attributes.position;
        for(let i=0;i<pos.count;i++){
          pos.setY(i,3.4+terrain.height(pos.getX(i)/k,pos.getZ(i)/k)*v);
        }
        pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
      }
    }
    setup();
    function release(){active=running=false;plans=null;path(null);}
    function search(){
      // A small time budget per frame leaves the map and manual override responsive.
      const until=performance.now()+3;
      do{
        const {done,value}=plans.next();
        if(!done){probes=value;continue;}
        plans=null;
        if(!value||!tape.applyRescue(value)){s.notify('没有找到安全接管点，按 6 回退 5 秒');return;}
        const c=tape.comparison;
        const samples=c.frames.slice(tape.position).filter((_,i)=>i%12===0).map(b=>location(b));
        samples.push(location(c.frames.at(-1)));
        oldPath.geometry.dispose();oldPath.geometry=new T.BufferGeometry().setFromPoints(samples);
        flight=tape.now;plans=null;running=true;time=0;
        s.notify('完成救援规划 · 橙线是上一次轨迹，保留原有故障');
        return;
      }while(performance.now()<until);
    }
    function act(i){
      if(plans){plans=null;s.notify('已停止救援规划');return;}
      if(i===0){
        if(flight.end)setup();
        active=true;running=!running;g.halt();s.steer(0);
      }else if(i===1){
        tape.setAuto(!flight.auto);autostart=flight.auto;replay=false;
        if(!flight.auto)s.notify('WASD 调姿　E / Q 主推力　空格悬停');
      }else if(i===2){
        if(running){tape.fork();F.control(flight,true);flight.burnUntil=flight.tick+420;replay=false;}
        else {id=(id+1)%F.sites.length;setup();}
      }else if(i===3){
        if(flight.end){plans=tape.rescuePlans();probes=0;replay=false;}
        else if(!flight.auto)hold=2;
        else {tape.disturb();replay=false;}
      }else if(i===4){
        if(flight.end){
          tape.seek(0);flight=tape.now;hold=time=0;replay=running=true;
        }else setup();
        active=true;g.halt();
      }
      else if(i===5)release();
      else if(i===6){
        tape.undo(5);flight=tape.now;hold=time=0;replay=running=false;active=true;
        s.notify('已回退至 '+flight.t.toFixed(1)+' s · 切换制导或按 I 继续');
      }
    }
    function update(dt,input){
      if(plans)search();
      if(running){
        time+=dt;
        const steps=Math.floor(time/F.DT);
        if(steps){
          time-=steps*F.DT;
          const manual=!flight.auto||replay;
          const controls=manual?{x:input.turn,z:-input.fly,thrust:input.rise,hold:input.brake||hold>0}:{};
          if(controls.x||controls.z||controls.thrust||controls.hold)replay=false;
          tape.advance(steps,controls);flight=tape.now;hold-=steps*F.DT;
        }
        if(flight.end){
          running=replay=false;
          if(flight.end.status==='success'){
            if(!credited){
              credited=true;s.history['flag'+id]=1;
              s.win(site.name+' · 软着陆 · 误差 '+flight.end.error.toFixed(1)+' m',
                Math.max(1,1000-100*flight.end.error-15*flight.end.speed+2*flight.fuel));
            }
          }else s.notify(site.name+' · '+(flight.end.status==='crash'?'着陆过快':'偏离着陆区')+' · 可规划救援或回退 5 秒');
        }
      }
      const b=flight,pos=location(b,rig.position);
      const other=tape.comparison?.frames;
      ghost.visible=oldPath.visible=!!other&&active;
      if(ghost.visible)location(other[Math.min(tape.position,other.length-1)],ghost.position);
      rig.quaternion.setFromUnitVectors(up,new V(b.tx,1,b.tz).normalize());
      exhaust.visible=running&&b.power>.04;
      exhaust.scale.y=b.power*(4.6+.27*Math.sin(s.time*46));exhaust.position.y=-2-exhaust.scale.y*.5;
      path(running&&F.altitude(b,terrain)>9?pos:null,origin);
      if(active){
        const d=clamp(F.altitude(b,terrain)*.15,2.7,17);
        const a=.67+input.yaw;
        const eye=pos.clone().add(new V(Math.sin(a)*d,d*.56+1.5,Math.cos(a)*d));
        s.look(eye,pos.clone().lerp(origin,.33));
      }
    }
    function hud(){
      const b=flight,end=b.end,alt=Math.max(0,F.altitude(b,terrain));
      if(plans)return {title:'近月点 · 寻找接管点',value:probes+' 次',tip:'保留故障，试算不同接管时间和推力',actions:['停止试算']};
      const status=replay?'回放':end?end.status==='success'?'软着陆':end.status==='crash'?'硬着陆':'偏离':
        running?F.phase(b):active?'暂停':site.difficulty;
      return {title:'近月点 · '+site.name,value:status,ratio:b.fuel/site.fuel,color:'#ffd98a',
        tip:'高度 '+alt.toFixed(1)+' m　垂速 '+b.vy.toFixed(1)+' m/s　燃料 '+Math.ceil(b.fuel)+' kg\n'+
          (b.auto?'自动制导　误差 '+F.distance(b).toFixed(1)+' m':'WASD 调姿　E / Q 推力 '+Math.round(100*b.power)+'%'),
        actions:[end?'重试':running?'暂停':active?'继续':'下降',end?null:b.auto?'手动':'自动',running?'抬升避险':'换场地',
          running?b.auto?'模拟故障':'悬停':end&&end.status!=='success'?'规划救援':null,
          active?end?'回放':'复位':null,active?'回地面':null,active&&b.tick?'回退 5s':null]};
    }
    return {act,tick:update,hud,release,get busy(){return active;},get state(){return flight;}};
  }
  function space(s){
    const {g}=s,k=.2;
    let game,active=false,finished=false,auto=true,shoot=0,launch=false,lastX=0,lastY=0,carrier;
    const protagonist=Fleet.fighter('ace');
    protagonist.scale.setScalar(k);s.root.add(protagonist);
    const ships=new Map(),flashes=[],bolts=[],beams=[];
    const ring=s.ring(0x72ffff,0,0,0,1,s.root,false);
    let next=0;
    function position(v){return new V(v.x*k,105+v.y*k,v.z*k);}
    function reset(){
      game=new RW.Battle({difficulty:0});finished=false;launch=false;shoot=0;
      for(const a of flashes)a.life=0;
    }
    reset();
    function release(){active=false;shoot=0;}
    function activate(){
      g.halt();s.steer(0);lastX=lastY=0;active=true;
    }
    function act(i){
      if(game.phase==='upgrade'&&i<game.choices.length){game.selectUpgrade(game.choices[i].id);return;}
      if(i===0){
        if(finished)reset();
        if(!active)activate();
        shoot=1.6;
      }else if(i===1){launch=true;game.track();}
      else if(i===2)game.dash(1,0);
      else if(i===3)game.pulse();
      else if(i===4)auto=!auto;
      else if(i===5)release();
      else if(i===6){reset();activate();}
    }
    function ray(a,b){
      if(flashes.length<20)flashes.push({show:s.line(0xffd58a,.095)});
      const fx=flashes[next++%flashes.length];fx.life=.11;fx.show(position(a),position(b));
    }
    function display(dt){
      const p=game.player,at=position(p.pos);
      protagonist.position.copy(at);protagonist.quaternion.copy(p.q);
      for(const [e,obj] of ships)if(!game.enemies.includes(e)){
        s.root.remove(obj);SB.disposeScene(obj);ships.delete(e);
      }
      let best=null,cost=Infinity;
      for(const e of game.enemies){
        let obj=ships.get(e);
        if(!obj){
          obj=e.kind==='node'||e.kind==='core'?Fleet.weakPoint(e.kind==='core'):Fleet.fighter(e.kind);
          obj.scale.setScalar(k);ships.set(e,obj);s.root.add(obj);
        }
        obj.position.copy(position(e.pos));
        obj.lookAt(at);obj.rotateY(Math.PI);obj.rotateZ(e.roll||0);
        const gap=e.pos.clone().sub(p.pos),angle=gap.angleTo(p.dir),d=angle+gap.length()*.00023;
        if(game.canHit(e)&&d<cost){cost=d;best=e;}
      }
      if(game.boss){
        if(!carrier){carrier=Fleet.capital();carrier.scale.setScalar(k);s.root.add(carrier);}
        carrier.position.copy(position(game.boss.pos));carrier.quaternion.copy(game.boss.q);
      }
      if(carrier)carrier.visible=!!game.boss;
      for(const a of flashes)if((a.life-=dt)<=0)a.show(null);
      for(let j=0;j<Math.max(game.rounds.length,bolts.length);j++){
        const r=game.rounds[j];
        const o=bolts[j]??=s.ball(0xff694b,0,0,0,.46,.46,.46,s.root,true);
        o.visible=!!r;
        if(r)o.position.copy(position(r.pos));
      }
      for(let j=0;j<Math.max(game.beams.length,beams.length);j++){
        const b=game.beams[j],line=beams[j]??=s.line(0xff624e,.4);
        line(b?position(b.origin):null,b?position(b.end):null);
      }
      ring.visible=active&&!!best;
      if(best){ring.position.copy(position(best.pos));ring.scale.setScalar(k*best.r*1.38);ring.quaternion.copy(s.cam.quaternion);}
      if(active){
        const eye=at.clone().addScaledVector(p.dir,-7.6).addScaledVector(p.up,2.15);
        s.look(eye,at.clone().addScaledVector(p.dir,23));
      }
    }
    function tick(dt,input){
      if(active&&!finished){
        const dx=lastX-input.yaw,dy=lastY-input.pitch;
        lastX=input.yaw;lastY=input.pitch;
        const moved=Math.abs(dx)+Math.abs(dy)>.002;
        let t=dt;
        while(t>0){
          const h=Math.min(t,1/75);t-=h;
          if(auto&&!moved&&game.phase==='combat'&&game.snap<.01)game.track();
          game.tick(h,{dx:dx*h/dt,dy:dy*h/dt,x:input.turn,z:input.fly,y:input.rise,
            boost:input.boost,fire:input.brake||shoot>0||auto,missile:launch,tap:launch});
          shoot-=h;launch=false;
          for(const e of game.drain()){
            if(e.type==='fire'&&e.pos&&e.end)ray(e.pos,e.end);
            if(e.type==='clear')s.notify('航区清理完成 · 选择装备升级');
          }
        }
        if(game.phase==='victory'||game.phase==='defeat'){
          finished=true;
          if(game.phase==='victory')s.win('Riftwing · 作战完成',game.score);
          else s.notify('机体受损 · 可重新出击');
        }
      }
      display(dt);
    }
    function hud(){
      const b=game,u=b.player;
      if(b.phase==='upgrade')return {title:'战机整备',value:'第 '+b.stage+' 区',tip:'选择一项升级继续追击',
        actions:[...b.choices.map(q=>q.title),null,null,'回地面']};
      return {title:'Riftwing · 第 '+b.stage+' 区',value:finished?b.phase==='victory'?'胜利':'战损':b.score+' 分',
        ratio:(u.hull+u.shield)/175,color:'#87d8ff',
        tip:active?'机体 '+Math.ceil(u.hull)+'　护盾 '+Math.ceil(u.shield)+'　剩余 '+b.remaining+' 架\n拖动瞄准　WASD 飞行　E / Q 升降':
          '发射场上空 · 追击敌机，击破母舰弱点',
        actions:active?[finished?'重试':'开火','导弹 '+u.missiles,'闪避','脉冲',auto?'手动':'自动','回地面','重置']:['升空追击']};
    }
    return {tick,act,hud,release,get busy(){return active;},get state(){return game;},
      tap(u,v){
        if(!active||game.phase!=='combat')return false;
        const hit=s.pick(u,v,Array.from(ships.values()));
        if(hit)for(const [e,m] of ships)if(m===hit){game.tracked=e;game.snap=1;}
        shoot=.8;return true;
      }};
  }
  // Neon Rush uses the eight real road gates in both directions. Return
  // legs add low beams and give the skimmer a chance to repair its shield.
  function race(s){
    const {g}=s,ship=SB.games.neon(s.root),cfg=ship.settings;
    const cores=g.stops.map(({x,z},j)=>({x,z,
      block:x?-x:j%4?6.4:-6.4,token:g.local.scene.getObjectByName('neon-core-'+j)}));
    const beams=cores.map(({x,z},i)=>{
      const a=s.group(0,0,z);
      s.box(0xff7191,0,2.04,0,18,1.14,.45,a,true);
      for(let i=-4;i<=4;i++)s.box(0x58345a,2*i,2.02,.27,.76,.76,.17,a);
      a.visible=false;return a;
    });
    let r,turn=0,fly=0;
    function reset(){
      r={lap:0,x:0,z:32,lane:1,vy:0,h:0,slide:0,speed:cfg.startSpeed,score:0,combo:0,
        shield:1,boost:0,energy:25,coins:0,stage:0,hit:0,time:0,ready:true,finished:false};
      for(const a of cores)a.token.visible=true;
      beams.forEach(a=>a.visible=false);
      ship.root.visible=ship.shadow.visible=false;
    }
    reset();
    function release(){reset();s.steer(0);}
    function move(direction){r.lane=clamp(r.lane+direction,0,2);}
    function act(i){
      if(i===6){release();return;}
      if(i===0&&(r.ready||r.finished)){
        reset();r.ready=false;g.halt();s.steer(0);
        ship.root.visible=ship.shadow.visible=true;
        return;
      }
      if(i===0&&r.h===0&&!r.slide)r.vy=cfg.jumpSpeed;
      if(i===1)move(-1);
      if(i===2)move(1);
      if(i===3&&r.h<.05&&r.vy<=0)r.slide=cfg.slideTime;
      if(i===4&&r.energy>=25&&!r.boost){r.boost=1.55;r.energy-=25;}
      if(i===5&&r.finished)reset();
    }
    function finish(won){
      r.finished=true;r.won=won;
      if(won)s.win('霓虹疾驰 · 完成折返 · '+r.coins+' 颗能量核心',r.score);
      else s.notify('护盾耗尽 · 再试一次');
    }
    function collect(a){
      if(!a.token.visible)return;
      a.token.visible=false;r.coins++;r.combo++;
      r.energy=Math.min(100,r.energy+14);r.score+=70+10*r.combo;
      if(r.combo%4===0)r.shield=1;s.chime();
    }
    function tick(dt,input){
      for(const a of cores)a.token.rotation.y=s.time*2;
      if(r.ready){
        for(const a of cores)if(s.dist(a.x,a.z)<2.7)collect(a);
        if(r.coins===cores.length){s.win('收齐八枚核心',r.score);reset();}
        return;
      }
      if(!r.finished){
        if(Math.abs(input.turn)>.44&&Math.abs(turn)<.44)move(Math.sign(input.turn));
        if(Math.abs(input.fly)>.4&&Math.abs(fly)<.4)act(input.fly>0?0:3);
        turn=input.turn;fly=input.fly;
        if(input.boost)act(4);
        let t=dt;
        while(t>0&&!r.finished){
          const h=Math.min(t,1/90);t-=h;r.time+=h;
          const sign=r.lap%2?1:-1;
          r.x=T.MathUtils.damp(r.x,(r.lane-1)*6.4,14,h);
          r.vy-=cfg.gravity*h;r.h=Math.max(0,r.h+h*r.vy);
          if(!r.h)r.vy=0;
          r.boost=Math.max(0,r.boost-h);r.slide=Math.max(0,r.slide-h);r.hit=Math.max(0,r.hit-h);
          r.speed=Math.min(cfg.maxSpeed,cfg.startSpeed+r.time*.53)*(r.boost?cfg.boostFactor:1);
          r.z+=sign*r.speed*h;r.score+=h*r.speed;
          const i=sign<0?r.stage:7-r.stage,a=cores[i];
          if(a&&(r.z-a.z)*sign>=0){
            if(Math.abs(a.x-r.x)<2.6)collect(a);else r.combo=0;
            if(!r.boost&&((Math.abs(a.block-r.x)<2.36&&r.h<1.19)||(beams[i].visible&&!r.slide))){
              if(!r.shield){finish(false);break;}
              r.hit=.72;r.shield=0;r.combo=0;
            }
            r.stage++;
          }
          if(sign<0?r.z< -111:r.z>32){
            if(++r.lap>=3){finish(true);break;}
            r.stage=0;r.shield=1;r.lane=2-r.lane;
            for(const [j,a] of cores.entries()){a.token.visible=true;beams[j].visible=(j+r.lap)%4===0;}
          }
        }
      }
      const sign=r.lap%2?1:-1;
      ship.root.position.set(r.x,cfg.baseY+r.h-(r.slide?.64:0),r.z);
      ship.root.rotation.set(0,sign>0?Math.PI:0,((r.lane-1)*6.4-r.x)*.051);
      ship.visual.scale.y=r.slide?.44:1;
      ship.shadow.position.set(r.x,.1,r.z+.1);
      ship.shield.visible=!!(r.shield||r.boost);
      ship.shield.material.uniforms.uOpacity.value=r.boost?.93:.26;
      if(!r.finished){
        const eye=new V(r.x*.64,4.6+r.h*.37,r.z-sign*11);
        s.look(eye,new V(r.x*.56,1.1,r.z+sign*12));
      }
    }
    function hud(){
      if(r.ready)return {title:'霓虹疾驰',value:r.coins+' / 8',tip:'步行或驾车收集核心，也可驾驶悬浮艇折返三程。',actions:['驾驶悬浮艇']};
      return {title:'霓虹疾驰 · '+(r.finished?r.won?'完赛':'碰撞':(r.lap+1)+' / 3'),value:Math.floor(r.score)+' 分',
        tip:'核心 '+r.coins+'　护盾 '+r.shield+'　A / D 换道，W 跳跃，S 下滑',ratio:r.energy/100,color:'#ff94c2',
        actions:r.finished?['重跑',null,null,null,null,'回地面']:['跳跃','向左','向右','下滑','冲刺',null,'回地面'],disabled:r.energy<25?[4]:[]};
    }
    return {act,tick,hud,release,get busy(){return !r.ready;},get state(){return r;},
      key(code,repeat){
        if(r.ready)return false;
        const i=({KeyA:1,ArrowLeft:1,KeyD:2,ArrowRight:2,KeyW:0,ArrowUp:0,Space:0,KeyS:3,ArrowDown:3})[code];
        if(i==null)return false;
        if(!repeat)act(i);
        return true;
      },dispose(){for(const a of cores)a.token.visible=true;}};
  }
  return {lunar,space,race};
})());
