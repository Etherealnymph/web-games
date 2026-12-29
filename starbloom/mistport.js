'use strict';
// The three Frontiers arenas are adjacent cargo yards in one Earth district.
// Each uses the same container geometry for free roaming, combat and the atlas.
Object.assign(SB,(()=>{
  const {T,V,models:M,clamp}=SB,core=SB.games.Mistport;
  const layouts=[0,1,2].map(i=>core.newGame(0,0,core.seedFor(i),0,i));
  const apron=48;
  function mistPlan(c,p,k){
    c.fillStyle='#758993';c.fillRect(-159,-71,318,132);
    c.fillStyle='#506169';c.fillRect(-154,apron-6,308,12);
    c.fillStyle='#f1d491';c.fillRect(-154,apron,308,Math.max(.25,.86/k));
    for(const [i,[,x]] of p.yards.entries()){
      c.fillStyle='#36586a';c.fillRect(x-40,-33,80,66);
      c.fillStyle='#c9773a';
      for(const b of layouts[i].walls)c.fillRect(x+b.x-b.w*.5-40,b.y-b.h*.5-33,b.w,b.h);
      c.fillStyle='#6decd0';
      const e=layouts[i].exit;c.fillRect(x+e.x-42,e.y-35,4,4);
      c.fillStyle='#ffd677';
      for(const t of layouts[i].stores)c.fillRect(x+t.x-41.4,t.y-34.4,2.8,2.8);
    }
  }
  function* mistSections(p,scene){
    const b=new M.Batch(),lit=new M.Batch(),blocks=[],yards=[];
    const obstacle=(x,z,w,d)=>blocks.push([x,z,w/2,d/2]);
    const pad=(x,z,w,d,h,c)=>b.box(x,h-.1,z,w,.2,d,c);
    pad(0,-5,318,132,.059,0x677883);
    pad(0,-43,306,11,.084,0x394b59);
    for(const x of [-52,52])pad(x,2.5,10,91,.086,0x444f5a);
    for(let x=-151;x<150;x+=7)pad(x,-43,3,.16,.092,0xffdda1);
    pad(0,apron,306,12,.084,0x4c565e);
    pad(0,70,12,44,.09,0x4c565e);
    for(let x=-151;x<150;x+=7)pad(x,apron,3,.16,.098,0xffdda1);
    for(let z=54;z<92;z+=7)pad(0,z, .16,3,.099,0xffdda1);
    // Open the original north/south and cross-aisle crash barriers at the gates.
    for(const [i,[name,dx]] of p.yards.entries()){
      const root=new T.Group(),layout=layouts[i];
      root.name='雾港行动 · '+name;root.position.set(dx-40,.08,-33);scene.add(root);
      const draw=core.yard(root,layout,config.quality==='high'?16:10);
      draw(layout,false);
      yards.push({x:dx,name,draw,layout,root});
      for(const a of layout.walls)obstacle(dx+a.x-40,a.y-33,a.w,a.h);
      for(const k of [-1,1]){
        for(const j of [-1,1]){
          obstacle(dx+23*j,33.28*k,34,.54);
          obstacle(dx+40.28*k,j*19,.56,28);
        }
        for(let z=-28;z<33;z+=11){
          obstacle(dx+44*k,z,2.6,2.5);obstacle(dx+44*k,z+3,2,2);
        }
        // Overhead gantry crane, trolley, wire ropes and suspended spreader.
        const x=dx+22*k;
        for(const a of [-1,1])for(const d of [-1,1]){
          const u=x+a*6,z=-58+d*6;
          obstacle(u,z,1.65,1.65);
          b.box(u,.87,z,1.65,1.67,1.65,0x3e5767);
          b.box(u,8.4,z,.97,16.6,.97,0xd98835);
          lit.box(u,17.3,z,.52,.34,.52,0xff7349);
        }
        for(const a of [-1,1]){
          b.box(x,16.35,-58+a*6,14,1.42,1.34,0xeda037);
          b.box(x+a*6,16.35,-57,1.53,1.25,33,0xe79233);
          b.box(x+a*3.79,12,-51,.11,7,.11,0x343f4b);
        }
        b.box(x,15.57,-51,13,1,3.1,0x455e79);
        b.box(x,8.21,-51,9,.7,2.7,0xe7a439);
        b.box(x+4,14.18,-51,2.6,2.3,2.4,0xe5eaed);
        b.box(x+4,14.5,-51,2.65,1.06,2.46,0x406477);
      }
      for(const a of [-1,1]){
        for(let j=-4;j<=4;j++)pad(dx+j*1.11,a*38.3,.61,2.42,.091,0xdce3d9);
        pad(dx,a*36.49,10.2,.17,.091,0xf7c35c);
      }
      yield;
    }
    scene.add(new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),
      new T.Mesh(lit.geo(),new T.MeshBasicMaterial({vertexColors:true})));
    function floor(x,z,r=.28){
      for(const [a,v,w,d] of blocks)if(Math.abs(x-a)<w+r&&Math.abs(z-v)<d+r)return null;
      if(Math.abs(z)<33)for(const q of yards)if(Math.abs(x-q.x)<40){
        if(q.active)break;
        for(const t of q.layout.stores)if(Math.abs(x-q.x+40-t.x)<1.12+r&&Math.abs(z+33-t.y)<.78+r)return null;
        for(const t of q.layout.bombs)if((x-q.x+40-t.x)**2+(z+33-t.y)**2<(.55+r)**2)return null;
      }
      return .09;
    }
    return {scene,yards,spawn:p.entry,floor,
      onRoad:(x,z,r)=>Math.abs(z-apron)<6+r&&Math.abs(x)<153||z>apron&&Math.abs(x)<6+r,
      driveTo(a,b){
        if(Math.min(a.z,b.z)<p.z+42||Math.max(Math.abs(a.x-p.x),Math.abs(b.x-p.x))>150)return;
        return [a,{x:a.x,z:p.z+apron},{x:b.x,z:p.z+apron},b].filter((q,i,t)=>!i||SB.earthGeo.distance(q,t[i-1])>.01);
      },dispose(){SB.disposeScene(scene);}};
  }

  function mistport(site){
    const {p,g}=site,{yards}=g.local;
    let car;
    let active=null,s=null,trip=[],mode=0,pick=0,trial=0,auto=true,zoom=0,burst=0;
    const sim={held:{},pressed:{},axis:()=>[0,0],mix:{track(){}},finish,
      notify:(msg,d=2)=>site.notify(msg,d*1000),sfx(name,pan=0){
        const bus=SB.soundBed?.sfx,fx=core.bank[name];
        if(!bus||!config.sound||!fx)return;
        const [a,b,t,gain,noise]=fx;
        pan=clamp(pan,-1,1);
        bus.tone(a,t,'triangle',gain,b,pan);
        if(noise)bus.noise(t,'bandpass',noise,gain*.67,pan);
      },
      impact(v){shake=Math.max(shake,v*.016);},
      label(q,t){if(typeof t==='string')site.notify(t,970);},
      pop(q,color,n){
        if(n<5||sparks.length>=25)return;
        sparks.push({x:q.x,y:q.y,c:parseInt(color.slice(1),16),t:.23});
      }};
    const sparks=[];
    let shake=0,goal=null,stepTime=0;
    const near=()=>yards.reduce((a,b)=>site.dist(a.x,apron)<site.dist(b.x,apron)?a:b);
    const hint=site.ring(0x69ffbf,0,.114,0,4.3);
    const warning=[0,1,2].map(()=>site.ring(0xff5137,0,.128,0,1));
    const guide=site.ring(0xffd569,0,.127,0,1.89);
    function deactivate(){
      if(!active)return;
      active.active=false;active.draw(active.layout,false);
      active=goal=null;
    }
    function release(){
      if(!s)return;
      if(car)car.root.visible=false;
      deactivate();trip=[];s=sim.s=null;sim.held={};sim.pressed={};
      sparks.length=0;burst=shake=zoom=0;
      // The original simulation lets the player walk through an opened chest.
      // When the idle props return, stand beside the chest on the same apron.
      const {x,z}=site.here();
      if(g.above(p.x+x,p.z+z)==null){
        const v=g.findPoint(p.x+x,p.z+z);
        if(v)g.feet.copy(v);
      }
      site.steer(0,0);
    }
    function finish(win,msg){
      if(win)site.win(msg,s.score);else site.notify(msg,3800);
      release();
    }
    function activate(q){
      active=q;q.active=true;
      const {x,z}=site.here(),a=x-q.x+40,v=z+33;
      if(!core.blocked(s,a,v,.5)){s.p.x=a;s.p.y=v;}
      else trip.push([q.x,24.5]);
      sim.pressed={};sim.held={};sim.s=s;
      sim.notify(['搜索两枚密钥，守住北侧信标','第二港 · 注意空袭预警','第三港 · 击倒督卫再撤离'][s.sector]);
    }
    function begin(){
      const q=near(),v=site.here();
      if(Math.abs(v.x-q.x)>39.5||v.z< -32.5||v.z>57||v.z>32.5&&Math.abs(v.x-q.x)>5){
        site.notify('沿车道靠近任意港区南门，再按 I 开始');
        return;
      }
      if(v.z<=32.5&&core.blocked(q.layout,v.x-q.x+40,v.z+33,.5)){
        site.notify('先离开货柜边沿');return;
      }
      g.halt();if(g.route)g.cancel();
      if(g.mode!=='walk'&&!g.change('walk'))return;
      const i=yards.indexOf(q);
      s=sim.s=core.newGame(pick,mode,core.seedFor(i),0,i,{trial});
      core.mount(sim);activate(q);
    }
    function choose(i){
      const c=s.choice;
      if(!c.items[i])return;
      const old=s.zone;
      s.choice=null;core.take(s,i,c,sim);
      if(!s||!c.travel)return;
      // Keep the player moving on the service road between yards. No map
      // unload, teleport, independent clock or second WebGL context.
      const start=yards[old],end=yards[s.zone],lane=start.x+52*Math.sign(end.x-start.x);
      trip=[[site.here().x,-31.36],[start.x,-31.36],[start.x,-37]];
      if(!car){car=SB.vehicleModel('car');car.root.visible=false;site.root.add(car.root);}
      const corners=[[start.x,-37],[start.x,-43],[lane,-43],[lane,apron],[end.x,apron],[end.x,37]];
      // A rounded path keeps the shuttle moving while the front wheels steer.
      for(let j=1;j<corners.length-1;j++){
        const [x,z]=corners[j],[a,b]=corners[j-1],[u,v]=corners[j+1];
        const radius=j===1?5:9;
        const dx=Math.sign(a-x)*radius,dz=Math.sign(b-z)*radius;
        const ex=Math.sign(u-x)*radius,ez=Math.sign(v-z)*radius;
        for(let h=0;h<=18;h++){
          const t=h/18,k=1-t;
          trip.push([x+dx*k*k+ex*t*t,z+dz*k*k+ez*t*t,h?8:18,true]);
        }
      }
      trip.push([end.x,37,8,true],[end.x,24.5]);
      deactivate();active=end;end.active=true;
      sim.pressed={};sim.held={};sparks.length=0;
      site.notify('沿港区联络道前往'+end.name+' · 保留 '+s.perks.length+' 件改装');
    }
    function act(i){
      if(!s){
        if(i===0)begin();
        if(i===1)pick=(pick+1)%3;
        if(i===2)mode=(mode+1)%3;
        if(i===3)trial=(trial+1)%4;
        if(i===4)auto=!auto;
      }else if(i===6)release();
      else if(!trip.length){
        if(s.choice){choose(i);return;}
        if(i===0)sim.pressed.use=true;
        if(i===1)auto=!auto;
        if(i===2)sim.pressed.dash=true;
        if(i===3)sim.pressed.scan=true;
        if(i===4)sim.pressed.heal=true;
        if(i===5)zoom=1-zoom;
      }
    }
    function key(code,repeat){
      if(!s)return false;
      const i={KeyE:0,Space:2,KeyQ:3,KeyF:4,KeyM:5}[code];
      if(code==='KeyR'){
        if(!repeat&&!s.choice)sim.pressed.reload=true;
        return true;
      }
      if(i==null)return false;
      if(!repeat&&!s.choice)act(i);
      return true;
    }
    function tap(u,v){
      if(!s||s.choice||trip.length)return false;
      const a=site.ground(u,v,.5);
      if(!a)return false;
      const [x,y]=[a.x-active.x+40,a.z+33];
      if(zoom){
        if(!core.blocked(s,x,y,.51)){
          s.pin=s.pin&&Math.hypot(x-s.pin.x,y-s.pin.y)<2?null:{x,y};
          sim.sfx('select');
        }
        return true;
      }
      burst=.29;sim.aimX=x-s.p.x;sim.aimY=(y-s.p.y)*.78;
      return true;
    }
    // Use the same instanced batches as the original guards for warnings,
    // drops and guided trails, instead of one object per tracer.
    function paint(box,pieces,round,led){
      const {target,col}=core.destination(s,sim);
      goal={x:active.x-40+target.x,z:target.y-33,name:s.pin?'标记点':s.keys<2?'密钥货箱':target===s.exit?'撤离信标':'重装督卫'};
      guide.position.set(goal.x,.151,goal.z);
      guide.material.color.set(col);
      for(let i=0;i<sim.path.length;i+=2){
        const q=sim.path[i];
        box(led,q.x,.073,q.y,.29,.055,.29,col);
      }
      for(const v of s.shots)box(led,v.x,.87,v.y,.114,.19,.73,v.owner?0xff7956:0xffe48a,Math.atan2(v.vx,v.vy));
      for(const t of s.loot){
        box(pieces,t.x,.36,t.y,.97,.72,.85,0x276054);
        box(led,t.x,.75,t.y,.76,.15,.19,0x87ffbc);
        box(led,t.x,.75,t.y,.19,.15,.71,t.type==='med'?0xaefed5:0x67e5ff);
      }
      for(const e of s.enemies){
        if(e.warn>0)box(led,e.x,2.64,e.y,.2,.75,.2,0xffb148);
        if(e.hp<e.max||e.boss||s.radar>0){
          const h=e.boss?3.4:2.11;
          box(pieces,e.x,h,e.y,1.7,.14,.12,0x272636);
          box(led,e.x-.85*(1-e.hp/e.max),h+.12,e.y,1.7*e.hp/e.max,.15,.15,0xff664b);
        }
      }
      for(const a of sparks){
        const r=(.25-a.t)*3.7;
        for(let i=0;i<5;i++)box(led,a.x+Math.cos(i*1.27)*r,1+r*.7,a.y+Math.sin(i*1.27)*r,.11,.12,.11,a.c);
      }
      box(led,s.p.x,2.29,s.p.y,.28,.6,.28,s.p.hit>0?0xff6045:0x78fffb);
    }
    function transit(dt){
      let time=dt;
      const [x0,z0]=[g.feet.x-p.x,g.feet.z-p.z];
      const a=site.here();
      while(trip.length){
        const [x,z,speed=7.3]=trip[0],left=time*speed,dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
        if(d>left){a.x+=dx*left/d;a.z+=dz*left/d;break;}
        a.x=x;a.z=z;time-=d/speed;trip.shift();
      }
      g.feet.set(p.x+a.x,.09,p.z+a.z);
      if(car)car.root.visible=!!trip[0]?.[3];
      if(car?.root.visible){
        const [x,z,v]=trip[0],heading=Math.atan2(a.x-x,a.z-z);
        const turn=Math.atan2(Math.sin(heading-car.root.rotation.y),Math.cos(heading-car.root.rotation.y));
        car.root.position.set(a.x,.109,a.z);
        car.root.rotation.y=heading;
        car.update(dt,v,clamp(turn*2,-.46,.46),Math.hypot(a.x-x0,a.z-z0));
      }
      if(!car?.root.visible&&a.z>0){
        s.p.x=a.x-active.x+40;s.p.y=a.z+33;s.p.anim+=dt*12;
        active.draw(s,true,()=>{});
      }
      site.look(new V(a.x,16,a.z+11),new V(a.x,.6,a.z));
      if(!trip.length){s.p.x=a.x-active.x+40;s.p.y=a.z+33;}
    }
    function tick(dt,input){
      hint.visible=guide.visible=false;
      for(const a of warning)a.visible=false;
      if(!s){
        const q=near();
        hint.visible=true;hint.position.set(q.x,.116,36.5);
        goal={x:q.x,z:36.5,name:q.name+' · 行动入口'};
        return;
      }
      if(g.mode!=='walk'){release();return;}
      if(trip.length){transit(dt);return;}
      const dx=input.turn,dy=-input.fly,d=Math.max(1,Math.hypot(dx,dy));
      sim.axis=()=>[dx/d,dy/d];
      if((burst-=dt)<=0)sim.aimX=sim.aimY=0;
      const target=auto&&s.enemies.some(e=>Math.hypot(e.x-s.p.x,e.y-s.p.y)<17&&core.clear(s,s.p,e));
      sim.held.fire=target||input.shoot||burst>0;
      if(!s.choice){
        const n=Math.max(1,Math.ceil(dt*60)),step=dt/n;
        for(let j=0;j<n&&s&&!s.choice;j++){
          s.t+=step;
          core.step(s,sim,step);sim.pressed={};
        }
        if(!s)return;
        for(let i=sparks.length-1;i>=0;i--)if((sparks[i].t-=dt)<=0)sparks.splice(i,1);
        if((dx||dy)&&(stepTime-=dt)<0){stepTime=.25;SB.soundBed?.sfx.footstep(true,.55);}
      }
      const x=active.x-40+s.p.x,z=s.p.y-33;
      g.feet.set(p.x+x,.09,p.z+z);
      const u=zoom?active.x:x,v=zoom?0:z;
      const h=zoom?Math.max(51,65/site.cam.aspect):Math.max(14,10/site.cam.aspect);
      shake*=Math.exp(-dt*12);
      site.look(new V(u+Math.cos(s.t*63)*shake,h,v+h*.53),new V(u,.2,v));
      guide.visible=hint.visible=true;
      hint.position.set(active.x-40+s.exit.x,.139,s.exit.y-33);
      for(const [i,w] of s.air.entries()){
        const a=warning[i];
        if(!a)break;
        a.position.set(active.x-40+w.x,.144,w.y-33);a.scale.setScalar(w.r);
        a.visible=true;a.material.color.set(w.t>.55?0xff9e44:0xff3f34);
      }
      active.draw(s,true,paint);
    }
    function hud(){
      if(!s)return {title:'雾港行动 · '+near().name,value:'最佳 '+(site.history.best||0),
        tip:'到港区南门按 I　搜集两枚密钥，到北侧信标守住 10 秒',
        actions:['开始行动',['突击步枪','霰弹枪','精准步枪'][pick],['常规','困难','极限'][mode],
          ['自由合约','定位试炼','空袭试炼','限时试炼'][trial],auto?'自动射击':'手动射击']};
      if(trip.length)return {title:'雾港 · '+active.name,value:'联络道',tip:'沿港区道路前往行动点',actions:[null,null,null,null,null,null,'退出行动']};
      if(s.choice){
        const {tag,items}=s.choice;
        return {title:tag,value:s.score+' 分',tip:items.map(([a,b])=>a+' '+b).join('　'),actions:[...items.map(([a])=>a)]};
      }
      const a=s.p;
      return {title:active.name+' · 密钥 '+s.keys+'/2',value:Math.ceil(s.remaining)+' 秒',
        ratio:a.hp/a.max,color:a.hp/a.max<.3?'#ff987c':'#81f8cc',
        tip:(s.call?'守住信标 '+s.escape.toFixed(1)+'/10 秒':zoom?'点空地标记路线':(goal?.name||'寻找密钥')+'  ·  '+(a.reload>0?'换弹中':a.ammo+'/'+a.mag))+
          '　生命 '+Math.ceil(a.hp)+'　护甲 '+Math.ceil(a.shield),
        actions:[s.byExit?'呼叫撤离':'搜索',auto?'自动开火':'手动开火',a.cd>0?a.cd.toFixed(1)+' 秒':'翻滚',
          a.scan>0?Math.ceil(a.scan)+' 秒':'脉冲','急救 ×'+a.med,zoom?'返回近景':'战术俯瞰','退出行动'],
        disabled:[a.scan>0?3:-1,a.cd>0?2:-1,a.med<=0?4:-1]};
    }
    return {act,key,tick,hud,tap,release,dispose:release,
      get overview(){return !!s&&!!zoom&&!s.choice;},
      get goal(){return trip.length?null:goal;},get busy(){return !!s;},get match(){return s;}};
  }
  SB.siteGames.mistport=mistport;
  return {mistSections,mistPlan};
})());
