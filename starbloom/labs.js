'use strict';
// In-world instruments run the same teaching models as the local labs.
// Coordinates, probe hits and picked components come from the exhibit geometry.
Object.assign(SB.siteGames,(()=>{
  const {T,V,clamp,globeData:{play},games:{Trace:Q,Circuit:C,Physics:P,ecology}}=SB;
  const palette=[0x55ffe0,0xe0a4ff,0xffbb66,0xafffa2];
  const near=(s,points)=>points.reduce((best,a,i)=>s.dist(a.x,a.z)<s.dist(points[best].x,points[best].z)?i:best,0);
  function trace(s,color,n){
    const g=new T.BufferGeometry();
    const buffer=new T.BufferAttribute(new Float32Array(n*3),3);
    g.setAttribute('position',buffer);
    const line=new T.Line(g,new T.LineBasicMaterial({color}));
    line.frustumCulled=false;line.visible=false;s.root.add(line);
    return points=>{
      const count=Math.min(n,points.length);
      for(let i=0;i<count;i++)buffer.setXYZ(i,...points[i]);
      buffer.needsUpdate=true;g.setDrawRange(0,count);line.visible=count>1;
    };
  }
  function signal(s){
    const links=play.signals.map((a,i)=>new Q.Link(i));
    let index=s.history.level%4||0,run=false,page=0,manual=false,tune=0;
    const routeKeys=['width','space','layer','route','balance','branch'];
    const routeNames=['线宽','间距','换层','绕线','平衡','支路'];
    const pulse=s.ball(0xffe57d,0,0,0,1.57,1.57,1.57,s.root,true);
    const samples=[0,1].map(()=>s.ring(0xffdd76,0,2.2,0,2.4,s.root,false));
    const sockets=Array.from({length:10},(_,j)=>s.box(palette[j%4],0,0,0,1.41,2,1.56,s.root,true));
    const scope=trace(s,0xffffff,65);
    function position(l,z=l.z,x=l.x){
      const path=play.signals[l.index].path,f=clamp(z/l.stage.length*64,0,63.999);
      const i=Math.floor(f),a=path[i],b=path[i+1];
      return new V(T.MathUtils.lerp(a[0],b[0],f-i)+x,1.5,75-z/l.stage.length*163.2);
    }
    function change(n){run=false;manual=true;index=n;page=0;s.history.level=n;s.save();}
    function gate(l){
      if(l.gate()){
        s.history['flag'+index]=1;s.win(l.stage.name+' · '+l.goal+' 验证成功',l.score);
      }else s.notify(l.events.at(-1)?.msg||l.read.hint);
    }
    function act(i){
      const l=links[index];
      if(i===6){change((index+1)%4);return;}
      if(i===5){page=1-page;return;}
      if(l.status!=='active'){
        if(!i&&l.status==='win')change((index+1)%4);
        else{links[index]=new Q.Link(index);change(index);}
        return;
      }
      if(page){
        if(i===0)l.adjust(routeKeys[tune]);
        if(i===1)tune=(tune+1)%routeKeys.length;
        if(i===2)l.undo();
        if(i===3)l.remove();
        if(i===4)l.vy=6;
      }else{
        if(i===0)l.place();
        if(i===1)l.choice=(l.choice+1)%l.stage.parts.length;
        if(i===2)l.tune(1);
        if(i===3){if(l.end)gate(l);else run=!run;}
        if(i===4)manual=!manual;
      }
      if(l.events.length&&[0,2,3].includes(i)&&l.status!=='win')s.notify(l.events.at(-1).msg);
      l.events.length=0;
    }
    function tick(dt){
      const q=s.here(),walk=clamp((75-q.z)/163.2,0,1);
      if(!manual&&!run){
        let best=9;
        for(const a of links){
          const d=Math.abs(q.x-position(a,walk*a.stage.length,0).x);
          if(d<best){best=d;index=a.index;}
        }
      }
      const l=links[index],pt=position(l,walk*l.stage.length,0);
      const moving=!manual&&!run&&Math.abs(q.x-pt.x)<6&&s.g.speed>.2&&q.z<80;
      if(moving)l.z=clamp(walk*l.stage.length,0,l.stage.length-1.5);
      if((moving||run||Object.keys(l.devices).length||l.end)&&l.status==='active'){
        let t=dt;
        while(t>0){
          const h=Math.min(.02,t);t-=h;
          l.step(h,{forward:run?1:0,side:clamp(-l.x,-1,1),fast:true});
        }
        if(run&&l.end){run=false;gate(l);}
        if(l.status==='lost'){run=false;s.notify('信号衰减 · 调整滤波网络再试');}
        for(const e of l.events)if(e.type==='sample')s.chime();
        l.events.length=0;
      }
      pulse.position.copy(position(l));pulse.position.y+=l.jump+Math.sin(s.time*5)*.32;
      const nodes=Object.values(l.devices);
      for(const [i,m] of sockets.entries()){
        const a=nodes[i];m.visible=!!a;
        if(a)m.position.copy(position(l,a.z,a.side*3.1));
      }
      for(const [i,a] of l.probes.entries()){
        samples[i].position.copy(position(l,a.z,0));samples[i].visible=!a.passed;
      }
      const points=play.signals[index].path.map(([x,z],i)=>[x,2+Math.sin(s.time*6-i)*clamp(l.read.signal*7,.18,1.8),z]);
      scope(points);
    }
    function hud(){
      const l=links[index],r=l.read,desc=Q.items[l.selected];
      const value=l.status==='win'?'通过':l.status==='lost'?'失去信号':Math.round(l.z)+' m';
      const tip=desc[0]+' '+l.val(l.selected)+' '+desc[1]+'　'+r.snr.toFixed(1)+' dB\n'+(r.hint||'信号就绪 · '+(index===2&&!l.open?'等候接收窗':'抵达目标后验证'));
      const actions=l.status!=='active'?[l.status==='win'?'下一段':'复位','重试']:
        page?['调'+routeNames[tune],'换参数','撤销','拆除','跳跃','元件','换线路']:
        ['接入','换元件','调值',l.end?'验证':run?'暂停':'发射',manual?'跟随':'锁定','布线','换线路'];
      return {title:'信号 · '+l.stage.name,value,tip,actions,ratio:l.energy/100};
    }
    return {act,tick,hud,get state(){return links[index];},tap(u,v){
      const q=s.ground(u,v);if(!q||q.z< -90||q.z>80)return false;
      const f=clamp(Math.round((75-q.z)/2.55),0,64);
      const i=play.signals.findIndex(a=>Math.abs(q.x-a.path[f][0])<9);
      if(i<0)return false;change(i);
      const l=links[i];l.choice=clamp(Math.round(f*l.stage.parts.length/62)-1,0,l.stage.parts.length-1);
      return true;
    }};
  }
  function chip(s){
    const {p,g}=s,h=s.history,lights=[],pins=new Map(),gates=Object.keys(C.gates);
    const locator=s.ring(0xffcf57,0,.18,0,5.5);
    const wire=s.line(0x80ffc9,.15);
    for(const [id,name,x,z] of play.chip){
      const stop=g.stops.find(a=>a.name.startsWith(id+' '));
      const led=s.ball(0x7efcd1,x,id==='U1'?6.1:id[0]==='C'?8.1:6.4,z,1.58,1.58,1.58,s.root,true);
      led.material=led.material.clone();lights.push(led);
      pins.set(id,{id,x,z,name,stop,led});
    }
    const probeBoard=SB.boardInstruments(s,pins);
    let level,model,read,step,key,part,probe,done;
    const fields={pll:'U1',logic:'U1',memory:'U1',supplyTrace:'U2',clockTrace:'X1',flashTrace:'U3'};
    function refresh(){
      read=C.simulate(model);
      step=C.levels[level].steps.find(k=>!read.passed[k]);
      if(!step&&!done){
        done=true;h['flag'+level]=1;s.win(C.levels[level].name+' · 自检通过',100*(level+1));
      }
      if(step!==key){key=step;probe=0;}
      part=pins.get(fields[key]||C.guide[key]?.[0]||'D1');
    }
    const seed=()=>level*11+3;
    function reset(i){
      level=i%8;model=C.config(level,seed());done=false;key=null;refresh();
    }
    reset((h.level||0)%8);
    const goal=()=>s.dist(part.stop.x,part.stop.z);
    const bit=()=>probe%16;
    function options(){
      switch(key){
        case 'fuse':return ['接通'];
        case 'reg':return ['R 上调','R 下调'];
        case 'short':return ['更换 C'+(probe+1),'换探针'];
        case 'bus':return [['CK','SI','CS'][probe]+' 接线','换信号'];
        case 'pll':return ['N +','N −','M +'];
        case 'logic':return ['和位','进位'];
        case 'memory':return ['翻转','换列','换行'];
        case 'boot':return ['启动'];
        default:return ['接线','换线'];
      }
    }
    function detail(){
      switch(key){
        case 'reg':return '上臂 '+model.rt.toFixed(2)+' kΩ　目标 3.30 V';
        case 'short':return 'C'+(probe+1)+'　'+read.temperature('C'+(probe+1)).toFixed(1)+' °C　查找过热的电容';
        case 'bus':return 'CK / SI / CS 对应 3 / 1 / 2　已接 '+model.pins.map(i=>i<0?'—':i+1).join('/');
        case 'pll':return '24 × '+model.n+' / '+model.d+' = '+read.freq.toFixed(1)+' MHz　目标 80';
        case 'logic':return '和 '+model.sum+'　进位 '+model.carry+'　半加器';
        case 'memory':{
          const a=C.parity(model.cells);
          return '行 '+a.rows.join('')+'　列 '+a.columns.join('')+'　指针 '+((bit()>>2)+1)+' 行 '+(bit()%4+1)+' 列';
        }
        case 'boot':return '重启主控并完成自检';
        case 'fuse':return '保险丝断开 · 接通 5 V 输入';
        default:return C.broken.find(a=>a.id===key)?.label+' · 选择 '+C.broken[probe].label;
      }
    }
    function act(i){
      if(probeBoard.active){
        if(i===5&&key&&probeBoard.fault===key){
          probe=C.broken.findIndex(a=>a.id===key);i=0;
        }else if(probeBoard.command(i,C.levels[level].tip||C.levels[level].text))return;
      }else if(i===3){probeBoard.open(key);return;}
      if(i===6||done){
        h.level=i===5?level:(level+1)%8;s.save();reset(h.level);return;
      }
      if(i===5){reset(level);return;}
      if(i===4){
        const end={x:p.x+part.stop.x,z:p.z+part.stop.z,site:p,name:part.name};
        if(goal()<=4){s.notify(part.id+' · '+part.name+'　'+read.temperature(part.id).toFixed(1)+' °C');return;}
        if(g.go(end,'road',g.bearing)){s.steer(0);g.autopilot();}
        return;
      }
      if(key==='fuse')model.fuse=true;
      if(key==='reg')model.rt=clamp(model.rt+(i?-1:1)*.55,.55,4.4);
      if(key==='short'){
        if(i)probe=(probe+1)%3;
        else if(probe+1===model.short)model.short=0;
        else s.notify('该电容温度正常，切换探针排查');
      }
      if(key==='bus'){
        if(i)probe=(probe+1)%3;
        else model.pins[probe]=(model.pins[probe]+1)%3;
      }
      if(key==='pll'){
        if(i<2)model.n=clamp(model.n+(i?-1:1),1,18);else model.d=model.d%6+1;
      }
      if(key==='logic'){
        const prop=i?'carry':'sum';
        model[prop]=gates[(gates.indexOf(model[prop])+1)%gates.length];
      }
      if(key==='memory'){
        if(!i)model.cells[bit()]^=1;
        else probe=i===1?(probe&12)+((probe+1)%4):(probe+4)%16;
      }
      if(key==='boot')model.boot=true;
      if(key?.endsWith('Trace')){
        if(i)probe=(probe+1)%C.broken.length;
        else model.cuts=model.cuts.filter(k=>k!==C.broken[probe].id);
      }
      const was=key;refresh();if(key!==was&&!done)s.chime();
    }
    function tick(dt,input){
      probeBoard.update(dt,input,model,read,key,bit(),seed());
      const focus=key==='short'?pins.get('C'+(probe+1)):part;
      for(const o of pins.values()){
        o.led.visible=!probeBoard.active;
        const hot=read.temperature(o.id)>50;
        o.led.material.color.setHex(hot?0xff4c56:o===focus?0xffcc52:read.output?0x55f8c1:0x536475);
        o.led.scale.setScalar(o===focus?2.05+.34*Math.sin(s.time*5):1.37);
      }
      locator.position.set(focus.stop.x,.32,focus.stop.z);
      locator.visible=!probeBoard.active;
      wire(locator.visible?locator.position:null,focus.led.position);
    }
    function hud(){
      return probeBoard.panel({title:'SimQuest · '+C.levels[level].name,value:read.rail.toFixed(2)+' V',
        tip:done?'系统正常 · 时钟 '+read.freq.toFixed(1)+' MHz':part.id+'　'+detail(),
        ratio:C.levels[level].steps.filter(k=>read.passed[k]).length/C.levels[level].steps.length,
        actions:done?['下一关',null,null,'探针',null,'复测']:[options()[0],options()[1],options()[2],'探针',goal()>4?'前往':'测温','复位','换关']},key);
    }
    return {act,tick,hud,release:probeBoard.release,dispose:probeBoard.release,get busy(){return probeBoard.active;},
      get state(){return {model,read,key,level,done,instrument:probeBoard.state};},
      get goal(){return !done&&!probeBoard.active&&(key==='short'?pins.get('C'+(probe+1)):part)?.stop;},tap(u,v){
      if(probeBoard.tap(u,v,key,i=>{probe=i;}))return true;
      const q=s.ground(u,v);if(!q)return false;
      const partAt=[...pins.values()].find(a=>Math.hypot(q.x-a.x,q.z-a.z)<9);
      if(!partAt)return false;
      if(partAt.id==='U1'){
        if(!probeBoard.active)probeBoard.open('pll');
        else probeBoard.command(probeBoard.state.route?1:4);
        return true;
      }
      if(key==='short'&&partAt.id[0]==='C')probe=Number(partAt.id[1])-1;
      else if(partAt===part)act(0);
      else s.notify(partAt.name+'　'+read.temperature(partAt.id).toFixed(1)+' °C');
      return true;
    }};
  }
  function field(s){
    const {g,p}=s,types=P.subtypes;
    const nodes=g.stops,sources=[0,1,2,3].map(i=>{
      const {x,z}=nodes[i];return s.ring(palette[i],x,.18,z,4.2);
    });
    const model=P.defaults(),puck=s.ball(0xfbdb7c,0,0,0,1.21,1.21,1.21,s.root,true);
    const trail=trace(s,0xffbf65,316),flow=[0,1,2,3].map(i=>trace(s,palette[i],88));
    const marker=s.ring(0xffdf64,0,.33,0,6);
    const probe=s.line(0xffdf64,.085);
    let selection=0,mode=0,charge=1,stored=new Set(),last=0,shot=null,reading=null,range=0;
    let target=0;
    const point=([x,y,z])=>[x*15,11+y*2,z*15-10];
    function launch(){
      const path=P.traceParticle(model,[-2.77,.43,1.81],[1.3,.27,-.73],charge);
      shot={start:s.time,path:path.positions.map(point)};
      trail(shot.path);puck.visible=true;
    }
    function act(i){
      if(i===1){selection=(selection+1)%4;return;}
      if(i===2){
        mode=(mode+1)%3;model.uniform=mode===1;model.wave=mode===2;
        launch();return;
      }
      if(i===3){charge=-charge;launch();return;}
      if(i===4){
        const a=nodes[target];
        if(g.go({x:p.x+a.x,z:p.z+a.z,name:a.name,site:p},'road',g.bearing)){
          s.steer(0);g.autopilot();
        }
        return;
      }
      if(i===5){model.er=model.er>=5?1:model.er+1;launch();return;}
      if(i===6){model.mr=model.mr>=5?1:model.mr+1;launch();return;}
      const iNear=near(s,nodes);
      if(s.dist(nodes[iNear].x,nodes[iNear].z)>6){
        launch();s.notify('已发射粒子 · 靠近四个信标采样');return;
      }
      if(iNear!==selection){s.notify('切换至 '+types[iNear].key+' 再采样');return;}
      const a=P.sample(model,...play.nodes[selection],s.time);
      stored.add(selection);
      s.history['flag'+selection]=1;s.save();
      const text=types[selection].title+' '+a.readings[selection].toPrecision(4)+' '+types[selection].unit;
      if(stored.size===4){s.win('四场校准成功 · '+text,400);stored=new Set();target=0;}
      else {s.notify(text);s.chime();target=types.findIndex((_,j)=>!stored.has(j));}
    }
    function tick(dt){
      const q=s.here(),u=q.x/15,v=(q.z+10)/15;
      const a=nodes[target];
      range=s.dist(a.x,a.z);
      marker.position.set(a.x,.33,a.z);marker.scale.setScalar(6+Math.cos(s.time*3)*.74);
      for(const [i,o] of sources.entries())o.visible=!stored.has(i);
      const pt=play.nodes[target];
      probe(new V(a.x,.33,a.z),new V(...point(pt)));
      reading=P.sample(model,u,0,v,s.time);
      if((last-=dt)<=0){
        last=.16;
        for(const [i,paint] of flow.entries()){
          const seed=[i%2?-.56:.56,.84+.24*i,-1.5+i];
          const arc=P.stream(model,seed,selection>=2,i%2?-1:1,87,.09);
          paint(arc.map(point));
        }
      }
      puck.visible=!!shot;
      if(shot){
        const t=(s.time-shot.start)*60;
        puck.position.set(...shot.path[Math.min(Math.floor(t),shot.path.length-1)]);
        if(t>shot.path.length+25){shot=null;trail([]);}
      }
    }
    function hud(){
      const a=types[selection],val=reading?.readings[selection]||0;
      return {title:'场海 · '+['双极场','匀强场','平面波'][mode],value:stored.size+' / 4',
        tip:a.key+' = '+val.toPrecision(3)+' '+a.unit+'　信标 '+types[target].key+' · '+Math.ceil(range)+' m',
        actions:[s.dist(nodes[near(s,nodes)].x,nodes[near(s,nodes)].z)<=6?'采样':'发射','换场量','换场源',
          charge>0?'负粒子':'正粒子','驾车前往','εr '+model.er,'μr '+model.mr]};
    }
    return {act,tick,hud,get goal(){return nodes[target];},get state(){return {model,reading,target,selection,shot,count:stored.size};}};
  }
  // Each dome owns its food web. A moving specimen stands for a fraction of
  // its species, while the counter reports the exact model population.
  function eco(s){
    const keys=['forest','ocean','grassland'],names=['温带森林','近海生态','热带草原'];
    const group=keys.map((k,j)=>{
      const web=ecology(k),head=(j-1)*59;
      const animals=web.biome.species.slice(1).flatMap((sp,i)=>Array.from({length:3},(_,n)=>{
        const body=s.group(),col=new T.Color(sp.color).getHex(),fish=j===1;
        const h=fish?.76:1.06;
        s.ball(col,0,h,0,fish?2.7:1.62,fish?.88:1.06,fish?.75:1.03,body);
        if(fish)s.box(col,-1.16,h,0,.6,.91,.14,body).rotation.z=.52;
        else{
          s.ball(col,.72,1.54,0,.82,.87,.81,body);
          for(const a of [-1,1])for(const b of [-1,1])s.box(col,a*.48,.46,b*.25,.17,.85,.15,body);
          for(const a of [-1,1])s.box(col,.75,1.98,a*.19,.14,.46,.14,body);
        }
        return {body,sp,n,d:7+i*3+n,phase:i*5.7+n*2.03,fish};
      }));
      return {web,head,animals,temp:25,rain:60,food:70,running:true,elapsed:0,won:false};
    });
    let selected=1,probe=1,pinned=false;
    function count(a){return Object.values(a.web.pops).filter(n=>n>0).length;}
    function act(i){
      const a=group[selected];
      if(i===0)a.running=!a.running;
      if(i===1){selected=(selected+1)%3;pinned=true;probe=0;}
      if(i===2)probe=(probe+1)%a.web.biome.species.length;
      if(i===3)a.temp=a.temp>=45?-10:a.temp+5;
      if(i===4)a.rain=(a.rain+10)%110;
      if(i===5)a.food=(a.food+10)%110;
      if(i===6){
        Object.assign(a,{web:ecology(keys[selected]),running:true,elapsed:0,won:false,temp:25,rain:60,food:70});pinned=false;
      }
      a.web.set(a.temp,a.rain,a.food);
    }
    function tick(dt){
      const q=near(s,s.g.stops),spot=s.g.stops[q];
      if(!pinned||s.g.speed>.22&&s.dist(spot.x,spot.z)<24){selected=q;pinned=false;}
      for(const [i,a] of group.entries()){
        if(a.running){
          a.elapsed+=dt;
          while(a.elapsed>=.38){a.elapsed-=.38;a.web.step();}
        }
        if(!a.won&&a.web.time>=36&&count(a)===a.web.biome.species.length&&selected===i){
          a.won=true;s.history['flag'+i]=1;s.win(names[i]+' · 全部物种存活 36 天',count(a)*60);
        }
        for(const {body,sp,n,d,phase,fish} of a.animals){
          const t=phase+a.web.time*.061+(a.running?a.elapsed/.38*.061:0);
          const amount=Math.min(1.7,a.web.pops[sp.id]/sp.pop);
          body.visible=amount>n*.31;
          body.scale.setScalar(.76+amount*.37);
          body.position.set(a.head+Math.sin(t)*d,fish?3+Math.sin(t*4)*1.8:.16,-22+Math.cos(t)*d);
          body.rotation.y=t;
        }
      }
    }
    function hud(){
      const a=group[selected],sp=a.web.biome.species[probe];
      return {title:names[selected],value:'第 '+a.web.time+' 天',ratio:count(a)/a.web.biome.species.length,
        tip:sp.name+' '+a.web.pops[sp.id]+'　存活 '+count(a)+' 种 · 保持 36 天',
        actions:[a.running?'暂停':'继续','换穹顶','换物种',a.temp+' °C','雨 '+a.rain+'%','食 '+a.food+'%','复位']};
    }
    return {act,tick,hud,get state(){return group[selected];}};
  }
  return {signal,chip,field,eco};
})());
