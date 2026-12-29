'use strict';
// Map SkyArc's spherical flight state onto the same game-scale Earth used by
// the highways. The runway is wider than the regional map projection so the
// aircraft can taxi, take off and roll out on the actual local asphalt.
Object.assign(SB.siteGames,(()=>{
  const {V,T,earthGeo:G,games:{Air:A},clamp}=SB;
  const airport=a=>G.index.get('air-'+a.code);
  const field=a=>new V(airport(a).x-66,0,airport(a).z);
  function air(s){
    const {g,p,history}=s,home=A.hubs.find(a=>a.code===p.code);
    const destinations=A.hubs.filter(o=>o!==home&&airport(o)&&A.distance(home,o)>85000)
      .sort((a,b)=>A.distance(home,a)-A.distance(home,b));
    const jobs=[2,4,1,3,5,6,7,0];
    let task=0,plane=0,to=0,game=null,fleet=null,jet=null,wind=0,fast=true,fire=0;
    const foes=[],bullets=[],hoops=[],targets=[];
    const dest=()=>jobs[task]===4?home:destinations[to];
    const local=hub=>A.local(hub,game);
    function ground(q){
      const a=A.distance(home,q),b=A.distance(game.target,q);
      const base=a<=b?home:game.target;
      return base.alt*(1-T.MathUtils.smoothstep(Math.min(a,b),6000,27000));
    }
    function coordinates(q){
      const {target}=game,at=G.project(q.lon,q.lat);
      const a=A.distance(home,q),b=A.distance(target,q);
      const hub=a<=b?home:target,d=Math.min(a,b);
      // Ease into the geographically shifted airport when dense city blocks
      // share the same real longitude and latitude.
      let x=at.x,z=at.z;
      if(d<30000){
        const u=A.local(hub,q),runway=field(hub);
        const t=1-T.MathUtils.smoothstep(d,3500,30000);
        const scale=.063/(1+Math.max(0,d-1850)*.00015);
        x=G.wrap(x+G.wrap(runway.x+u.x*scale*(.138/.063)-x)*t);
        z+=(runway.z+u.z*scale-z)*t;
      }
      return new V(x,clamp(.091+(q.alt-ground(q))*.124,.091,2480),z);
    }
    function marker(q){return coordinates(q).sub(s.root.position);}
    function release(){
      if(!game)return;
      const grounded=game.grounded;
      g.adoptFlight(null);
      if(fleet){s.root.remove(fleet);SB.disposeScene(fleet);}
      foes.length=bullets.length=hoops.length=targets.length=0;
      fleet=jet=game=null;fire=0;
      if(grounded&&g.clear(g.feet.x,g.feet.z))g.change('walk',g.bearing);
      s.steer(g.mode==='plane'?0:g.bearing);
    }
    function toggle(){game?.toggleAP();}
    function step(dt,{turn,fly,rise,boost,brake}){
      const b=game;
      if(fast&&b.auto&&!b.exercise.intercept&&[0,2,4].includes(b.task)){
        const gap=A.distance(b,b.guidance);
        b.rate=b.grounded||gap<14000?4:gap<42000?16:gap<120000?64:gap<500000?256:1024;
      }
      b.tick(dt,{roll:turn,yaw:turn*.45,pitch:fly,power:rise,boost,fire:brake||fire>0},ground);
      fire=Math.max(0,fire-dt);
      return {at:coordinates(b),heading:b.heading,roll:b.grounded?0:b.roll,speed:b.speed,grounded:b.grounded};
    }
    function launch(){
      if(g.mode!=='walk'&&g.mode!=='car')return;
      const target=dest(),id=jobs[task];
      const auto=id===2||id===4;
      if(g.mode==='car')s.board('car');
      g.halt();s.steer(0);
      game=new A.Flight({from:home.idx,to:target.idx,plane,task:id,weather:wind,start:id>=5?1:0});
      fleet=s.group();
      jet=SB.vehicleModel('plane',plane);fleet.add(jet.root);
      if(auto)game.toggleAP();
      g.adoptFlight({from:p,step,release,toggle,military:id>=5||id===3||id===0,get destination(){return airport(target);}});
      s.notify(A.tasks[id].name+' · '+(auto?'自动驾驶，WASD 接管':A.tasks[id].brief));
    }
    function act(i){
      if(!game){
        if(i===0)launch();
        if(i===1)plane=(plane+1)%A.fleet.length;
        if(i===2)task=(task+1)%jobs.length;
        if(i===3)to=(to+1)%Math.min(12,destinations.length);
        if(i===4)wind=(wind+1)%A.weather.length;
        if(i===5)s.board('plane');
        if(i===6&&p.excursion&&g.go(G.index.get(p.excursion),'road',g.bearing))g.autopilot();
        return;
      }
      if(i===0)toggle();
      if(i===1)game.gear=!game.gear;
      if(i===2){fast=!fast;if(!fast)game.rate=1;}
      if(i===3){fire=.64;game.command('KeyF',ground);}
      if(i===4)game.command('KeyB',ground);
      if(i===5)g.view();
      if(i===6)release();
    }
    function update(dt){
      if(!game)return;
      const b=game,jetRoot=jet.root;
      jetRoot.position.copy(s.here());jetRoot.position.y+=jet.lift;
      const roll=b.grounded?0:b.roll;
      jetRoot.rotation.set(b.grounded?0:b.pitch,-b.heading,roll,'YXZ');jet.update(dt,b.speed,-roll);
      jet.gear.visible=!!(b.gear||b.grounded);
      jetRoot.rotation.z=roll;jetRoot.visible=!g.cockpit;
      for(let i=0;i<Math.max(b.enemies.length,foes.length);i++){
        const e=b.enemies[i],obj=foes[i]??=SB.vehicleModel('plane',2);
        if(!obj.root.parent)fleet.add(obj.root);
        obj.root.visible=!!e;
        if(e){
          obj.root.position.copy(marker(e));obj.root.rotation.set(e.pitch||0,-e.angle,e.bank||0,'YXZ');
          obj.update(dt,e.speed,e.bank||0);obj.root.scale.setScalar(.55);
        }
      }
      for(let i=0;i<Math.max(b.shots.length,bullets.length);i++){
        const e=b.shots[i],obj=bullets[i]??=s.ball(0xff973b,0,0,0,.56,.56,.56,fleet,true);
        obj.visible=!!e;if(e)obj.position.copy(marker(e));
      }
      for(const [i,e] of b.course.entries()){
        const m=hoops[i]??=s.ring(0xffdb65,0,0,0,e.radius*.061,fleet,false);
        m.visible=i>=b.job;m.position.copy(marker(e));
      }
      const goals=b.exercise.targets||[];
      for(let i=0;i<Math.max(goals.length,targets.length);i++){
        const e=goals[i],m=targets[i]??=s.ring(0xff6834,0,0,0,4.8,fleet);
        m.visible=!!e;if(e)m.position.copy(marker(e));
      }
      if(b.done){
        const landed=A.nearest(b),text=b.winner?'飞行完成 · '+landed.name+(b.touchdown?' · 接地 '+b.touchdown.score+' 分':''):b.note;
        if(b.winner){
          history['flag'+b.task]=1;
          s.win(text,b.touchdown?.score||b.banked||500);
        }else s.notify(text||'飞行结束');
        release();
      }
    }
    function hud(){
      if(!game){
        const t=dest(),name=A.tasks[jobs[task]].name;
        return {title:p.code+' · '+name,value:A.fleet[plane].name,
          tip:(jobs[task]===4?'本场进近':jobs[task]===2?'飞往 '+t.name+'　'+Math.round(A.distance(home,t)/1000)+' km':A.tasks[jobs[task]].brief),
          actions:['驾驶','换机型','换科目',jobs[task]===2?'换航线':null,
            ['晴空','薄雾','阵风','暮色','夜航'][wind],'自由飞行',p.excursion?'去'+G.index.get(p.excursion).name:null]};
      }
      const b=game,military=b.task>=5||b.task===3||b.task===0;
      return {title:'远空 · '+b.phase,value:'×'+b.rate+'　'+Math.round(b.speed*3.6)+' km/h',ratio:b.throttle,
        tip:(b.noteTime>0?b.note:'W / S 俯仰　A / D 滚转　E / Q 油门')+'\n'+
          (military?'耐久 '+Math.ceil(b.hp)+'　进度 '+b.job:b.target.name+'　'+(A.distance(b,b.target)/1000).toFixed(1)+' km')+
          '　高度 '+Math.round(b.alt-ground(b))+' m',
        actions:[b.auto?'接管':'自动',b.gear?'收轮':'放轮',fast?'常速':'加速',military?'开火':null,military?'投弹':null,'视角','自由飞行']};
    }
    return {tick:update,hud,act,release,dispose:release,get busy(){return !!game;},get state(){return game;},
      key(code,repeat){
        if(!game)return false;
        const i=({KeyG:1,KeyR:0,KeyV:5,KeyF:3,KeyB:4})[code];
        if(i==null)return false;
        if(!repeat)act(i);
        return true;
      }};
  }
  return {air};
})());
