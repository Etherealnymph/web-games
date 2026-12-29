'use strict';
// Field games inherit Earth-space transforms from the streamed district. Their
// rules run at the original fixed tick, independent of GPU refresh rate.
Object.assign(SB.siteGames,(()=>{
  const {games:{Ember:E,Isles:I,Field:B,Models:M},T,V,clamp}=SB;
  const blue=0x4cbaff,red=0xff6847,gold=0xffce63,teal=0x64ffe6;
  function fixed(rate=30){
    let time=0;
    const step=1/rate;
    return (dt,advance)=>{
      time+=Math.min(dt,.25);
      while(time>=step){advance(step);time-=step;}
    };
  }
  function flag(s,x,z,name,h=8){
    const y=s.floor(x,z);
    const g=s.group(x,y,z);
    s.tube(0x4a616f,0,h*.5,0,.21,h,.21,g);
    const pennant=s.box(gold,1.62,h-.8,0,3.24,1.59,.12,g,true);
    pennant.material=pennant.material.clone();
    const mark=s.ring(gold,0,.2,0,4.3,g);
    mark.material=mark.material.clone();
    SB.roadBoard(g,name,0,h+1,0,0,6,1.47,'#174753');
    return {g,mark,paint(owner,active){
      const tint=owner===1?blue:owner===-1?red:gold;
      pennant.material.color.setHex(tint);
      mark.material.color.setHex(active?teal:tint);
      mark.scale.setScalar(active?5+Math.sin(s.time*3)*.56:3.8);
      pennant.rotation.y=Math.sin(s.time*3+x)*.11;
    }};
  }
  function volleys(s){
    const beams=Array.from({length:16},(_,i)=>{
      const show=s.line(i%2?0xffb464:0x8bedff,.085);show(null);
      return {age:0,show};
    });
    let next=0;
    return {fire(a,b){
      const m=beams[next++%beams.length];m.age=.18;m.show(a,b);
    },tick(dt){for(const m of beams)if(m.age>0&&(m.age-=dt)<=0)m.show(null);}};
  }
  function soldiers(s,count,scale=1){
    const temp=new T.Object3D(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const parts=[1,-1].flatMap(side=>[0,1].map(step=>{
      const mesh=new T.InstancedMesh(E.marcher(side,step,1,0),mat,count);
      mesh.count=0;mesh.frustumCulled=false;s.root.add(mesh);return mesh;
    }));
    return {start(){for(const m of parts)m.count=0;},
      add(side,x,y,z,angle,phase){
        const m=parts[(side===1?0:2)+(phase&1)];if(m.count>=count)return;
        temp.position.set(x,y,z);temp.rotation.set(0,angle,0);temp.scale.setScalar(scale);temp.updateMatrix();
        m.setMatrixAt(m.count++,temp.matrix);
      },finish(){for(const m of parts)if(m.count)m.instanceMatrix.needsUpdate=true;}};
  }
  function siege(s){
    const {p,g,notify}=s,tick=fixed(),force=soldiers(s,130),effects=volleys(s);
    const create=()=>new E.Battle(p.profile,p.city.seed);
    let game=create(),focus=0,watch=false,ladder=false,raised=0,last=-1,finished=false;
    const doors=SB.cityGates.map(([x,z,yaw],i)=>({x,z,yaw,...flag(s,x+Math.cos(yaw)*5.6,z-Math.sin(yaw)*5.6,game.army.fronts[i].name,11.8)}));
    // Preserve the four-front siege while folding the original 5 km city
    // footprint onto the local north, east, west and south boulevards.
    function street(index,u,v){
      const {x,z,yaw}=doors[index],cs=Math.cos(yaw),sn=Math.sin(yaw);
      return new V(x+u*cs+v*sn,0,z-u*sn+v*cs);
    }
    function nearest(){
      let best=Infinity,index=0;
      doors.forEach((d,j)=>{const gap=s.dist(d.x,d.z);if(gap<best){best=gap;index=j;}});
      return {best,index};
    }
    function command(){
      if(game.phase==='done'){game=create();finished=false;}
      if(game.phase==='ready'){
        game.order();notify('四路推进 · 靠近城门可登梯，点守军或按 I 支援');
      }else{
        const f=game.army.fronts[focus];
        if(game.p.special>0){notify('支援准备中 · '+Math.ceil(game.p.special)+' 秒');return;}
        game.p.special=2.6;
        game.army.pushGate(game,focus,9);
        game.army.drain(-1,focus,18);
        const src=watch?street(focus,2,14):s.here(),to=street(focus,0,-3);
        src.y+=1.6;to.y=2.1;effects.fire(src,to);
        game.stats.personal++;notify(f.name+' · 支援已抵达');
      }
    }
    function release(){watch=ladder=false;raised=0;}
    function act(i){
      if(i===0)command();
      if(i===1){
        focus=(focus+1)%4;
        if(game.phase==='active')for(let j=0;j<game.army.brigades.length;j++){
          if(game.army.brigades[j].gate===focus)game.army.command(game,'突破',j);
        }
      }
      if(i===2){
        const k=game.stats.hired%3;
        if(!game.recruit(k))notify('补给或编制已达上限');
        else notify('已增援'+E.classes[k].name);
      }
      if(i===3){watch=!watch;ladder=false;g.halt();}
      if(i===4){
        const {best,index}=nearest();
        if(ladder){release();return;}
        if(best>15||g.mode!=='walk'){notify('步行靠近城门后可以登梯');return;}
        focus=index;ladder=true;watch=false;g.halt();
      }
    }
    function update(dt){
      const at=nearest();
      if(!watch&&!ladder&&at.best<13)focus=at.index;
      tick(dt,h=>{
        game.events.length=0;
        if(game.phase!=='done')game.step(h);
        if(game.phase==='done'&&!finished){
          finished=true;release();
          if(game.won){
            s.liberated.add(p.id);s.win(p.name+' · 已攻克，印记已记入全图',180-Math.floor(game.time));
          }else notify('守军稳住了城墙 · 可重新集结');
        }
      });
      effects.tick(dt);force.start();
      for(const [i,d] of doors.entries()){
        const a=game.army.fronts[i];
        d.paint(a.progress>=100?1:-1,focus===i);
        const push=a.progress/100,advanced=a.depth/E.half;
        for(let k=0;k<24;k++){
          const side=k<15?1:-1,j=k%15;
          if(side<0&&push>j/10+.28)continue;
          const offset=(j%3-1)*1.37+Math.sin(j*97)*.26;
          const v=side>0?15+(j/3|0)*3.8-push*19-advanced*28:-3-(j/3|0)*3-push*11;
          const q=street(i,offset,v);
          force.add(side,q.x,.13,q.z,d.yaw+(side<0?Math.PI:0),game.phase==='active'?(s.time*5+j|0):0);
        }
        if(game.phase==='active'&&a.progress<100&&last!==Math.floor(game.time*3)){
          const a=street(i,-1,12),b=street(i,.5,-4);a.y=1.4;b.y=2;
          effects.fire(a,b);
        }
      }
      last=Math.floor(game.time*3);
      for(const [i,u] of game.units.entries()){
        if(u.hp<=0)continue;
        const q=street(focus,clamp(u.x*.44,-2.8,2.8),clamp(u.z*.6,-53,38));
        force.add(u.side,q.x,.13,q.z,doors[focus].yaw+(u.side<0?Math.PI:0),s.time*5+i|0);
      }
      force.finish();
      if(watch){
        const a=street(focus,24,64),b=street(focus,0,-6);
        a.y=45;b.y=1.3;s.look(a,b);
      }else if(ladder){
        raised=Math.min(1,raised+dt/3);
        const a=street(focus,-3.2,3.5),b=street(focus,0,-18);
        a.y=1.6+raised*10.1;b.y=5;s.look(a,b);
      }
    }
    function hud(){
      const f=game.army.fronts[focus],done=game.phase==='done',ready=game.phase==='ready';
      const taken=s.liberated.has(p.id);
      const status=ready?(taken?'已攻克':'待命'):done?(game.won?'胜利':'失守'):Math.ceil(180-game.time)+' s';
      return {title:'烽火山河 · '+f.name,value:status,ratio:game.capture/100,color:'#ffd488',
        tip:ready?p.city.landmark+' · '+game.friends+' 名近卫，K 全军推进':
          '破门 '+Math.floor(f.progress)+'%　占领 '+Math.floor(game.capture)+'%　军资 '+Math.floor(game.budget),
        actions:[done?'再战':ready?'全军推进':'支援城门','换防线','增援',watch?'平视':'俯瞰',ladder?'下梯':nearest().best<15&&g.mode==='walk'?'登梯':null]};
    }
    return {tick:update,hud,act,release,get state(){return game;},get busy(){return watch||ladder;},
      get goal(){
        const q=p.spots[1+focus];
        return game.phase==='active'||focus?{x:q.x-p.x,z:q.z-p.z,name:q.name}:null;
      },
      tap(u,v){
        if(game.phase!=='active')return false;
        const q=s.ground(u,v);if(q)focus=doors.reduce((k,d,i)=>Math.hypot(d.x-q.x,d.z-q.z)<Math.hypot(doors[k].x-q.x,doors[k].z-q.z)?i:k,0);
        command();return true;
      },key(code,repeat){
        if(code==='KeyE'&&(ladder||nearest().best<15&&g.mode==='walk')){if(!repeat)act(4);return true;}
        if(code==='KeyG'||code==='KeyQ'){if(!repeat)act(code==='KeyG'?3:0);return true;}
        return false;
      }};
  }
  function isles(s){
    const {g,p,notify}=s,index=Number(p.id.at(-1)),scale=1.86;
    const create=()=>I.create(index,1),step=fixed(40);
    let game=create(),target=2,choice=0,watch=false,planning=true,end=false,old=-1;
    const types=[0,3,6,12,18,24,26,31,1,2,4,5,7,8,9,10,11,13,14,15,16,17,19,20,21,22,23,25,27,28,29,30,32,33,34,35];
    const flags=game.map.nodes.map(m=>flag(s,m.x*scale,m.z*scale,m.name,11));
    const actors=new Map(),effects=volleys(s);
    function deploy(){
      if(game.ended){game=create();end=false;planning=true;return;}
      const result=I.order(game,types[choice],1,target);
      if(result.err){notify(result.err);return;}
      planning=false;notify(result.u.def.name+' → '+game.map.nodes[target].name);
    }
    function act(i){
      if(i===0)deploy();
      else if(i===1)target=target%3+1;
      else if(i===2)choice=(choice+1)%types.length;
      else if(i===3){watch=!watch;g.halt();}
      else if(i===4){
        planning=false;
        for(const u of game.army)if(u.side===1)I.move(game,u,target);
        notify('全队前往 '+game.map.nodes[target].name);
      }else if(i===5){
        planning=false;
        if(!I.ability(game,game.cooldown[0]>0?1:0,target))notify('技能正在恢复');
      }
    }
    function update(dt){
      const q=s.here(),near=I.closest(game.map,q.x/scale,q.z/scale,a=>!a.home);
      if(!watch&&Math.hypot(q.x-near.x*scale,q.z-near.z*scale)<14){
        if(old!==near.i){old=target=near.i;act(4);}
        near.boost[0]=game.time+2;
      }else old=-1;
      if(!planning&&!game.ended)step(dt,h=>{game.events.length=0;I.step(game,h);});
      if(game.ended&&!end){
        end=true;watch=false;
        if(game.ended===1)s.win('占领成功 · '+p.name,game.score[0]);
        else notify('对方先达到目标分数 · 可重新部署');
      }
      effects.tick(dt);
      for(const m of game.map.nodes)flags[m.i].paint(m.owner,m.i===target);
      for(const [u,o] of actors)if(!game.army.includes(u)){
        s.root.remove(o);SB.disposeScene(o);actors.delete(u);
      }
      for(const u of game.army){
        let body=actors.get(u);
        if(!body){
          body=I.model(u.def,u.side);body.scale.setScalar(1.23);actors.set(u,body);s.root.add(body);
        }
        const x=u.x*scale,z=u.z*scale,air=u.def.kind==='air',sea=u.def.kind==='sea';
        const y=air?15+u.uid%4+Math.sin(s.time*1.5):sea?.22:s.floor(x,z);
        body.position.set(x,y,z);body.rotation.y=u.yaw;
        if(u.def.id===0||u.def.branch===5)I.animate(body,s.time,!!u.route.length,air);
        if(u.flash>0&&dt){
          const other=game.army.find(a=>a.side!==u.side&&I.dist(u,a)<34);
          if(other)effects.fire(new V(x,y+1,z),new V(other.x*scale,1.2,other.z*scale));
        }
      }
      if(watch)s.look(new V(0,Math.max(295,250/s.cam.aspect),125),new V(0,0,0));
    }
    function hud(){
      const m=game.map.nodes[target],def=I.units[types[choice]];
      return {title:'群岛前线 · '+m.name,value:Math.floor(game.score[0])+' ∶ '+Math.floor(game.score[1]),
        ratio:game.score[0]/game.map.goal,tip:game.ended?'战斗结束 · 目标 '+game.map.goal+' 分':
          '补给 '+Math.floor(game.supply[0])+'　'+def.name+' −'+def.cost+'\n走到据点集结，也可俯瞰点选岛屿',
        actions:[game.ended?'重设':'部署','换据点','换兵种',watch?'平视':'俯瞰','全军集结',game.cooldown[0]>0?'空投':'加固']};
    }
    return {tick:update,hud,act,get state(){return game;},get busy(){return watch;},release(){watch=false;},
      tap(u,v){const q=s.ground(u,v);if(!q)return false;
        const m=I.closest(game.map,q.x/scale,q.z/scale,n=>!n.home);
        if(Math.hypot(q.x/scale-m.x,q.z/scale-m.z)>m.r+9)return false;
        target=m.i;deploy();return true;
      }};
  }
  // Infantry, the visitor's own car and the five Breakwater vehicles all share
  // the original capture points. On foot the Earth controller owns movement.
  function battle(s){
    const {p,g}=s,map=Number(p.id.at(-1)),k=.4,step=fixed(40),fx=volleys(s);
    const create=()=>new B.Battle({map,rule:map===0?3:0,level:1,tickets:350,size:15});
    const rides=[[1,4,5],[2,1,4],[3,1,5]][map];
    const makers=[M.infantry,M.tank,M.plane,M.disc,M.landingCraft,M.truck];
    let game=create(),actor=game.human(0,0,0),relay=false,active=false,ended=false;
    let fire=0,lock=null,ride=0,role=0,point=game.sector>=0?game.sector:2;
    const models=new Map(),flags=game.points.map(a=>flag(s,a.x*k,a.z*k,a.name,9));
    const sight=s.ring(0xff9174,0,0,0,1.15,s.root,false);
    sight.visible=false;
    const at=(x,z)=>s.floor(x*k,z*k);
    function sync(){
      const q=s.here();
      actor.x=clamp(q.x/k,-1000,1000);actor.z=clamp(q.z/k,-1000,1000);
      actor.y=Math.max(0,B.ground(actor.x,actor.z,map));
      actor.yaw=-g.bearing;actor.pitch=0;actor.landing=actor.drop=0;
    }
    sync();
    function assume(id){
      relay=!!id;
      const {kills,deaths,points,spent}=actor;
      actor=game.human(0,role,id);
      Object.assign(actor,{kills,deaths,points,spent});
      if(relay){active=true;g.halt();if(id===1||id===5)sync();}
      else sync();
      lock=null;
    }
    function closest(){
      const base=actor.yaw;
      let score=Infinity,best=null;
      for(const a of game.units){
        if(a.team===actor.team||a.hp<=0)continue;
        const d=Math.hypot(a.x-actor.x,a.z-actor.z);
        const angle=Math.abs(B.wrap(Math.atan2(a.x-actor.x,actor.z-a.z)-base));
        const cost=d+angle*40;
        if(cost<score&&angle<1.26){score=cost;best=a;}
      }
      return best;
    }
    function act(i){
      if(game.winner>=0){
        game=create();actor=game.human(0,role,0);sync();
        ended=relay=active=false;fire=0;lock=null;point=game.sector>=0?game.sector:2;
      }
      if(i===0){active=true;fire=.5;}
      if(i===1){
        if(relay){assume(0);ride=(ride+1)%rides.length;return;}
        assume(rides[ride]);
      }
      if(i===2){point=(point+1)%5;actor.orders=point;active=true;}
      if(i===3){game.action(actor,'squad');active=true;}
      if(i===4){game.action(actor,actor.ride?'repair':'grenade');active=true;}
      if(i===5){
        if(relay){game.action(actor,actor.ride===1?'gun':'reload');return;}
        role=(role+1)%4;assume(0);
      }
      if(i===6){if(relay)assume(0);active=false;fire=0;lock=null;}
    }
    function update(dt,input){
      if(!relay)sync();
      const goal=game.points[point];
      if(s.dist(k*goal.x,k*goal.z)<9&&!ended)active=true;
      if(active&&game.winner<0)step(dt,h=>{
        game.events.length=0;
        let yaw=relay?actor.yaw:-(g.bearing+(g.mode==='car'?input.yaw:0)),pitch=input.pitch;
        if(relay){
          if(actor.ride!==2)yaw+=input.turn*h*1.92;
          pitch=clamp(input.pitch+input.rise*.56,-.75,.75);
        }
        if(!lock||lock.hp<=0||!fire)lock=closest();
        const attack=fire>0||relay&&input.brake;
        if(lock&&attack){
          const dx=lock.x-actor.x,dz=lock.z-actor.z;
          const aim=Math.atan2(dx,-dz);
          if(!relay||Math.abs(B.wrap(aim-yaw))<.38){
            yaw=aim;pitch=Math.atan2(lock.y+B.eyeHeight(lock)*.75-actor.y-B.eyeHeight(actor),Math.hypot(dx,dz));
          }
        }
        fire=Math.max(0,fire-h);
        game.step(h,{0:{yaw,pitch,point,aim:true,fire:attack,fast:input.boost,
          f:relay?input.fly:0,s:relay&&actor.ride===2?input.turn:0}});
        for(const e of game.events){
          if(e.type==='shot')fx.fire(
            new V(e.x0*k,Math.max(at(e.x0,e.z0)+.62,e.y0*k),e.z0*k),
            new V(e.x*k,Math.max(at(e.x,e.z)+.38,e.y*k),e.z*k));
          if(e.type==='advance'){point=e.i;s.notify('突破成功 · 向'+game.points[point].name+'推进');}
        }
      });
      if(game.winner>=0&&!ended){
        ended=true;relay=active=false;
        if(!game.winner)s.win('潮汐战线 · 我方取胜',actor.kills+Math.floor(game.scores[0]));
        else s.notify('战线收缩 · 可重新集结');
      }
      fx.tick(dt);sight.visible=false;
      for(const a of game.points)flags[a.i].paint(a.owner<0?0:a.owner?-1:1,a.i===point);
      for(const a of game.units){
        let o=models.get(a.id);
        const vehicle=a.landing?4:a.ride;
        if(o&&o.userData.ride!==vehicle){
          s.root.remove(o);SB.disposeScene(o);models.delete(a.id);o=null;
        }
        if(!o){
          o=makers[vehicle](a.team);o.scale.setScalar(k*1.33);
          o.userData.ride=vehicle;models.set(a.id,o);s.root.add(o);
        }
        o.visible=a.hp>0&&(a!==actor||relay);
        const y=Math.max(at(a.x,a.z),B.airborne(a.ride)||a.drop||a.landing?a.y*k:-2);
        o.position.set(a.x*k,y,a.z*k);
        o.rotation.set(a.pitch*(B.airborne(a.ride)?1:0),-a.yaw,a.roll,'YXZ');
        if(a===lock&&o.visible){
          sight.visible=true;sight.position.copy(o.position);sight.position.y+=1;
          sight.quaternion.copy(s.cam.quaternion);
        }
      }
      if(relay){
        const q=models.get(0).position,a=actor.yaw;
        const look=new V(Math.sin(a),Math.sin(actor.pitch)*.38,-Math.cos(a));
        const eye=q.clone().addScaledVector(look,-7);eye.y+=3.6;
        const target=q.clone().addScaledVector(look,12);target.y+=1;
        s.look(eye,target);
      }
    }
    function hud(){
      const v=game.points[point],d=Math.round(Math.hypot(v.x-actor.x,v.z-actor.z)*k);
      return {title:'潮汐战线 · '+v.name,value:Math.ceil(game.scores[0])+' ∶ '+Math.ceil(game.scores[1]),
        ratio:actor.hp/(B.rides[actor.ride].hp||100),color:'#99e0ff',
        tip:ended?(game.winner?'战线失守':'我方胜利')+' · 击破 '+actor.kills:
          (relay?'WASD 驾驶　Q / E 俯仰':B.loadouts[role].name+'　目标 '+d+' m')+
          '　'+(actor.hp<=0?'复归 '+Math.ceil(actor.respawn)+'s':'生命 '+Math.ceil(actor.hp)+'　弹药 '+actor.ammo),
        actions:[ended?'再次集结':'开火',relay?'回到地面':B.rides[rides[ride]].name,'换目标','呼叫小队',
          actor.ride?B.groundVehicle(actor.ride)?'修理':null:'投掷',relay?actor.ride===1?'换炮':'装填':'换兵种',active?'停战':null]};
    }
    return {tick:update,act,hud,get state(){return game;},get busy(){return relay;},release(){if(relay)assume(0);},
      tap(u,v){
        const list=game.units.filter(a=>a.team&&a.hp>0);
        const hit=s.pick(u,v,list.map(a=>models.get(a.id)));
        if(hit)lock=list.find(a=>models.get(a.id)===hit);
        if(hit||active){act(0);return true;}
        return false;
      }};
  }
  return {siege,isles,battle};
})());
