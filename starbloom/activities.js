'use strict';
// On-site vehicle, campus and painting interactions.
Object.assign(SB.siteGames,(()=>{const {T,V,clamp}=SB;
  function windward(s){
    return {hud(){const t=s.g.course;
      return {title:'逐风群岛',value:'3 条航线',tip:(t?.name||'水上飞机')+' · 沿亮环飞越海岬，E / Q 调节高度',actions:['起飞穿环']};},
      act(){s.trial();}};
  }
  function tide(s){
    const {p,g}=s,map=g.local;
    let reported=false;
    function act(i){
      if(i===1){
        if(map.race){map.brake();g.feet.y=0;}
        else s.board('boat');
        return;
      }
      if(g.mode==='car')s.board('car');
      if(g.mode!=='boat')s.board('boat');
      if(g.mode!=='boat'){s.notify('沿木栈桥前往启航点');return;}
      if(map.race&&!map.race.done){map.boost();return;}
      const at=p.z-g.feet.z;
      map.begin(at>p.course.length-140?0:at);
      reported=false;s.steer(0);
    }
    function tick(){
      const a=map.race;
      if(!a)return;
      if(g.mode!=='boat'){map.brake();return;}
      for(const e of a.events){
        if(e.type==='perfect'||e.type==='gate'||e.type==='land')s.chime();
        if(e.type==='roll')s.notify('腾空翻滚 · 落水补充能量');
      }
      a.events.length=0;
      if(a.done&&!reported){
        reported=true;
        const score=a.passed*100+(6-a.rank)*120+50*a.jumps+100*a.tricks;
        if(a.start<35&&(!s.history.record||s.history.record>a.player.finish*1000)){
          s.history.record=Math.round(a.player.finish*1000);
        }
        s.win('逐潮 · 第 '+a.rank+' 名 · '+a.player.finish.toFixed(2)+' 秒 · 连穿 '+a.streak+' 门',score);
      }
    }
    function hud(){
      const r=map.race;
      if(!r)return {title:'逐潮 · '+p.name,value:p.course.length+' m',color:'#ffda86',
        tip:g.mode==='boat'?'自由巡航 · W 前进，S 倒车，A / D 转向':g.harbour?'码头 · 5 名对手，穿门蓄能，跳台腾空':'沿水岸前往码头',
        actions:[g.mode==='boat'||g.harbour?'起跑':null,g.harbour&&g.mode==='walk'?'登艇':g.mode==='boat'&&g.harbour?'下船':null]};
      const gate=p.course.gates[r.gate],aim=gate?gate.x-r.player.x:0;
      return {title:'逐潮 · 第 '+r.rank+' 名',value:r.time.toFixed(1)+' s',ratio:r.energy/100,
        tip:'穿门 '+r.passed+' / '+(p.course.gates.length-r.first)+'　腾空 '+r.jumps+
          (r.done?'　抵达终点':gate?'　'+(Math.abs(aim)<gate.r?'↑':aim>0?'→':'←')+' '+Math.ceil(gate.s-r.player.s)+' m　Shift 加速':'　驶向终点'),
        actions:[r.done?'再跑一轮':'加速','自由巡航']};
    }
    return {act,hud,tick,get state(){return map.race;},dispose(){if(map.race)map.brake();}};
  }
  const {earthGeo:G,models:{town,ink}}=SB;
  const span=(v)=>G.metres(v);
  // Place Mini World's six classroom exercises on the real campus tours.
  // The index is a campus POI, so it also works for atlas navigation.
  const classes={
    uestc:[1,3,4,12,10,25],zh1z:[1,2,5,6,8,11],hust:[1,2,3,4,6,11],
    shahe:[1,2,11,13,14,18],yuquan:[2,4,9,11,12,13],zijingang:[1,4,8,9,10,13]
  };
  function rail(s){
    const {p,g}=s;
    let line=0,reverse=false,elapsed=0,rough=0,last=0,trip=null,done=false,brakes=0;
    const destination=()=>{
      const item=p.lines[line];return item.a===p||p.halt&&!reverse?item.b:item.a;
    };
    function act(i){
      if(g.mode!=='train'){
        if(g.route?.passage){if(i===0)g.cancel();else if(i===3)g.travelPace();return;}
        if(i===1){
          if(p.halt)reverse=!reverse;
          else if(p.lines.length>1){
            line=(line+1)%p.lines.length;g.chooseStock(p.lines[line],0);
          }
          return;
        }
        if(i===5){
          const trip=SB.trainTrip(p,destination()),edge=trip.points[1];
          const q=SB.stationAccess(p).local(edge.x,edge.z);
          g.elevator(q.v<0?-1:1);return;
        }
        if(i===2&&g.platformTrain){s.board('train');return;}
        if(i===3||i===4){g.chooseStock(p.lines[line],i===3?-1:1);return;}
        if(g.mode==='car')s.board('car');
        if(!g.station){s.notify('沿站前路靠近站台乘车');return;}
        g.go(destination(),'rail',0,{manual:i!==2,passenger:i===2});
        return;
      }
      const rail=g.railway;
      if(i===0){if(rail.ended||rail.walking)s.board('train');else g.autopilot();}
      else if(i===1)g.view();
      else if(i===2)rail.ended?g.autopilot():s.board('train');
      else if(i===3)rail.pace();
      else if(i===4)g.weatherRail();
      else if(i===5)g.stroll();
    }
    function tick(dt,input){
      if(g.mode!=='train')return;
      if(trip!==g.route){trip=g.route;elapsed=rough=last=brakes=0;done=false;}
      if(done)return;
      if(g.speed>0||last>0)elapsed+=dt;
      if(dt>0&&last-g.speed>dt*11&&trip.remaining>4)rough+=dt;
      if(input.fly<0||input.brake)brakes+=dt;
      last=g.speed;
      if(g.railway.ended){
        done=true;
        const score=Math.max(0,Math.round(100-rough*6-(g.speed>4?8:0)+(brakes>.7?5:0)));
        if(!s.history.record||s.history.record>elapsed*1000)s.history.record=Math.round(elapsed*1000);
        s.win('抵达 '+trip.name+' · '+Math.ceil(elapsed)+' 秒 · 平稳度 '+score,score);
      }
    }
    function hud(){
      if(g.mode!=='train'){
        if(g.route?.passage){
          const rt=g.route;
          return {title:rt.name,value:span(rt.remaining),ratio:1-rt.remaining/Math.max(.001,rt.length),
            tip:(rt.points[rt.i]?.label||'正在登车')+(rt.boardTrain?' · 开往 '+rt.boardTrain.trip.name:''),
            actions:['自由步行',null,null,'步速 ×'+g.pace]};
        }
        const q=SB.stockInfo(p.lines[line],g.chosenStock),offer=g.platformTrain;
        return {title:'云岫列车 · '+p.lines[line].name,value:(q.index+1)+' / '+q.size,
          tip:offer?'站台候客 · '+Math.ceil(offer.remaining)+' 秒后发车　E 乘至 '+offer.to.name:q.train.fullName+'　开往 '+destination().name+(g.station?'　E 乘车':'　靠近站台乘车'),
          actions:['驾驶列车',p.halt?'换方向':p.lines.length>1?'换线路':null,offer?'乘到下一站':'乘车观景','上一车型','下一车型',g.mode==='walk'&&g.station?g.feet.y>SB.stationAccess(p).base+.37?'沿通道出站':'进站到站台':null]};
      }
      const j=g.railway,t=j.trip,stop=j.platformName;
      const status=j.walking?'站台散步 · W / S 沿站台行走':j.ended?'终点站 · E 下车':stop?
        stop+' · 车门已开'+(g.cruising?' · '+Math.ceil(t.dwell)+' 秒发车':' · W 发车'):
        (t.next<j.dispatch.next?'经 '+g.route.marks[t.next].p.name+' · ':'')+'下一停靠 '+t.goal+'　'+span(t.remaining)+'　限速 '+Math.round(t.limit)+' km/h';
      return {title:'云岫列车 · '+t.train.name,value:span(j.remaining),ratio:1-g.route.remaining/g.route.length,
        tip:status,actions:[j.walking?'上车':j.ended?'下车':g.cruising?'接管':'自动行车',j.walking?null:j.view,
          j.ended&&!j.walking?'返程':null,'×'+j.rate,j.weatherName,stop&&!j.walking?'站台散步':null]};
    }
    return {tick,act,hud,get state(){return trip;}};
  }
  // The neighborhood map and the actual landmarks use the same global positions.
  function visit(s){
    const {p,g,history:h}=s,list=p.spots.filter(o=>!o.viewpoint);
    const tower=p.id==='bay',scroll=p.scroll,ferry=g.local.ferry;
    const sites=list.map((a,i)=>{
      const x=a.x-p.x,z=a.z-p.z;
      const m=s.group(x,s.floor(x,z)+1.9,z);
      const halo=s.ring(0xffd581,0,0,0,.67,m,false);
      s.box(0xffde91,0,0,0,.43,.43,.43,m,true).rotation.z=Math.PI*.25;
      return {a,i,m,halo,x,z,d:Infinity};
    });
    let selected=0,closest=0,inTower=false,onRiver=false,deck=0,turn=0,speed=0,offset=0,flow=-1;
    let distance=0,prev=null,base=null,manual=false;
    const rooms=(classes[p.id]||[]).map((i,n)=>({site:sites[i],n,key:'flag'+(100+n)}));
    let lesson=null,following=null,roomGuide=null;
    const halls=g.local.rooms||[],track=g.local.ride;
    const building=p.campus&&SB.campusVisit(s);
    function indoor(){
      const a=s.here();
      return halls.find(o=>{
        const c=Math.cos(o.yaw),d=Math.sin(o.yaw),x=a.x-o.x,z=a.z-o.z;
        return Math.abs(x*c-z*d)<o.w/2&&Math.abs(x*d+z*c)<o.d/2;
      });
    }
    const toDoor=o=>s.dist(o.door.x,o.door.z);
    const closestRoom=()=>halls.reduce((a,b)=>!a||toDoor(b)<toDoor(a)?b:a,null);
    function enterRoom(){
      const leaving=indoor(),room=leaving||closestRoom();
      if(!room)return;
      if(!leaving&&toDoor(room)>6){
        roomGuide=room;
        s.notify('金色标记指向 '+room.title+' · 靠近大门可入室');return;
      }
      if(g.mode==='car')s.board('car');
      if(g.mode!=='walk')return;
      if(g.route)g.cancel();
      const at=leaving?room.door:room.inside,aim=leaving?room.inside:room.target;
      const pos=g.findPoint(p.x+at.x,p.z+at.z);
      if(!pos||Math.hypot(pos.x-p.x-at.x,pos.z-p.z-at.z)>4.8){
        s.notify('门前有人经过，请稍候');return;
      }
      g.halt();g.feet.copy(pos);roomGuide=null;
      s.steer(Math.atan2(pos.x-p.x-aim.x,pos.z-p.z-aim.z),-.048);
      s.notify(leaving?'回到室外':room.title+' · '+room.caption,3500);
    }
    const passed=()=>rooms.filter(o=>h[o.key]).length;
    function classroom(){
      const near=rooms.filter(o=>o.site.d<18&&!h[o.key]).sort((a,b)=>a.site.d-b.site.d);
      return near[0]||rooms.find(o=>!h[o.key])||rooms.find(o=>o.site.d<18)||rooms[0];
    }
    function startLesson(room){
      if(!room)return;
      if(room.site.d>=18){
        selected=room.site.i;manual=true;following=room;
        guide(room.site.a);return;
      }
      if(g.mode==='tour')s.board('tour');
      if(g.route)g.cancel();
      g.halt();following=null;
      lesson={room,...SB.games.lesson(room.n),incorrect:[]};
    }
    function answer(i){
      const {room,correct,incorrect}=lesson;
      if(i===3){lesson=null;return;}
      if(i!==correct){
        if(!incorrect.includes(i))incorrect.push(i);
        s.notify('再想一想，试试其他选项');return;
      }
      lesson=null;
      if(h[room.key]){s.notify('复习通过 · '+room.site.a.name);return;}
      h[room.key]=1;h.tokens=(h.tokens||0)+15;s.save();
      if(passed()===rooms.length)s.win(p.name+' · 随堂挑战全部完成 · '+h.tokens+' 金币',h.tokens);
      else {s.notify('回答正确 · 金币 +15　已完成 '+passed()+' / '+rooms.length);s.chime();}
    }
    const count=()=>sites.filter(({i})=>h['flag'+i]).length;
    function stamp(site){
      const {a,i}=site;
      if(h['flag'+i])return;
      h['flag'+i]=1;s.save();
      const line=a.quote||a.name;
      if(count()===list.length)s.win(p.name+' · 全部印记集齐　'+line,list.length);
      else {s.notify('已收录 · '+line,3200);s.chime();}
    }
    function guide(a){
      if(g.mode==='tour')s.board('tour');
      if(g.go(a,'road',g.bearing)){s.steer(0);g.autopilot();}
      else if(p.campus&&g.strollTo(a))s.notify('沿步道前往 '+a.name);
      else s.notify('沿雷达上的标记步行到 '+a.name);
    }
    function release(){
      building?.release?.();
      if(onRiver){
        const q=s.here(),cx=ink.riverCenter(scroll,q.z),w=ink.riverWidth(scroll,q.z);
        const side=offset>0?1:-1;
        const land=g.findPoint(p.x+cx+side*(w+3),p.z+q.z)||g.findPoint(p.x+cx-side*(w+3),p.z+q.z);
        g.feet.copy(land||base);ferry.visible=false;
        s.steer(side>0?-Math.PI/2:Math.PI/2);
      }
      if(inTower){g.feet.copy(base);s.steer(-Math.PI/2,.45);}
      onRiver=inTower=false;speed=deck=0;
    }
    function special(){
      if(onRiver||inTower){release();return;}
      if(scroll&&g.mode==='tour'){s.board('tour');return;}
      if(p.campus){
        if(g.mode==='car')s.board('car');
        s.board('tour');return;
      }
      if(tower){
        const spire=sites.find(o=>o.a.id==='spire');
        if(spire.d>27){guide(spire.a);return;}
      }
      if(g.mode==='car')s.board('car');
      if(g.route)g.cancel();
      g.halt();base=g.feet.clone();s.steer(0);
      if(tower){inTower=true;turn=0;deck=0;}
      else if(ferry){
        onRiver=true;flow=g.feet.z-p.z<-ink.boundsFor(scroll).z+15?1:-1;speed=flow*7;offset=0;ferry.visible=true;
        s.notify('W / S 前进或倒划　A / D 横渡　I 靠岸');
      }
    }
    function act(i){
      if(lesson){answer(i);return;}
      if(p.campus&&g.mode==='tour'&&track.motion){
        if(i===0)s.board('tour');
        if(i===1){
          const current=g.cloudStop&&track.stops.indexOf(g.cloudStop);
          if(!manual&&current!=null)selected=current;
          selected=(selected+1)%list.length;manual=true;
        }
        if(i===2){g.requestStop(track.stops[selected].id);manual=false;}
        if(i===3)g.view();
        if(i===4)g.requestStop();
        if(i===5)g.autopilot();
        if(i===6)g.tourRate();
        return;
      }
      if(building&&(building.active||i===6)){building.act(i);return;}
      if(p.campus&&i===5){
        if(g.route?.onFoot){g.cancel();return;}
        manual=true;roomGuide=null;
        if(!g.strollTo(list[selected]))s.notify('请先走到通行道路上，或按 2 驾车前往');
        else s.notify('沿步道前往 '+list[selected].name+' · 方向键接管，G 调速');
        return;
      }
      if(i===4&&rooms.length){startLesson(classroom());return;}
      if(i===0){special();return;}
      if(onRiver){if(i===1){flow=-flow;speed=flow*9;}else speed=0;return;}
      if(inTower){turn+=(i===1?1:-1)*.5;return;}
      if(scroll&&i===4){
        if(g.mode==='car')s.board('car');
        if(g.mode==='tour')g.requestStop();else s.board('tour');
        return;
      }
      if(scroll&&i===5&&g.mode!=='tour'){enterRoom();return;}
      if(scroll&&i===6&&g.mode==='tour'){
        const index=track.stops.indexOf(g.cloudStop);
        g.requestStop(track.stops[(index+1)%track.stops.length].id);return;
      }
      if(i===1){selected=(selected+1)%list.length;manual=true;roomGuide=null;}
      if(i===2){manual=true;guide(list[selected]);}
      if(i===3){
        if(g.mode==='tour'){g.view();return;}
        const {a}=sites[closest];
        if(p.campus&&a.caption){
          const x=g.feet.x-a.tx,z=g.feet.z-a.tz;
          s.notify(a.name+' · '+a.caption,6500);
          s.steer(Math.atan2(x,z),clamp(Math.atan2(a.lookY-g.feet.y-1.66,Math.hypot(x,z)),-.51,.75));
          return;
        }
        s.notify(a.quote||a.name,3400);
        s.steer(Math.atan2(g.feet.x-a.x,g.feet.z-a.z),.1);
      }
    }
    function tick(dt,input){
      if(building&&building.tick(dt,input))return;
      if(inTower){
        deck=clamp(deck+dt*38,0,town.tower.deck);turn+=dt*(.08+input.turn);
        const a=turn-input.yaw,x=town.tower.x-Math.cos(a)*10,z=town.tower.z+Math.sin(a)*10;
        g.feet.set(p.x+x,deck,p.z+z);
        const eye=new V(x,deck+1.67,z);
        s.look(eye,eye.clone().add(new V(-Math.cos(a)*52,-deck*.13+input.pitch*32,Math.sin(a)*52)));
      }
      if(onRiver){
        const bound=ink.boundsFor(scroll).z-11;
        if(input.fly)speed=clamp(speed-input.fly*dt*22,-17,10);
        if(input.brake)speed=0;
        const z=clamp(g.feet.z-p.z+speed*dt,-bound,bound);
        if(speed)flow=Math.sign(speed);
        if(Math.abs(z)>=bound)speed=0;
        const width=ink.riverWidth(scroll,z)-4;
        offset=clamp(offset+input.turn*9*dt,-width,width);
        const x=ink.riverCenter(scroll,z)+offset;
        g.feet.set(p.x+x,.26,p.z+z);
        ferry.position.set(x,.32+.08*Math.sin(s.time*2.2),z);
        const sign=flow;
        const ahead=ink.riverCenter(scroll,z+sign*9)+offset;
        ferry.rotation.set(0,Math.atan2(ahead-x,sign*9),Math.sin(s.time)*.03,'YXZ');
        const low=Math.abs(z-scroll.crossing)<15;
        s.look(new V(x+Math.sin(input.yaw)*9,low?2.6:4.8,z-sign*9*Math.cos(input.yaw)),
          new V(ahead,1+input.pitch*5,z+sign*8));
      }
      let best=Infinity;
      for(const mark of sites){
        const {a,i,m,x,z}=mark;
        mark.d=s.dist(x,z);
        if(mark.d<best){closest=i;best=mark.d;}
        if(!inTower&&(mark.d<(p.campus?18:14)||onRiver&&Math.abs(g.feet.z-a.z)<6&&mark.d<62))stamp(mark);
        m.visible=!h['flag'+i]&&mark.d<140;
        if(m.visible){
          mark.halo.quaternion.copy(s.cam.quaternion);
          m.position.y=s.floor(x,z)+2.1+.27*Math.sin(s.time*2+i);
        }
      }
      if(g.mode==='tour'&&track?.motion){
        const next=track.motion.stops.find(a=>a.d>g.route.length-g.route.remaining+2)??track.motion.stops[0];
        if(!manual)selected=g.cloudStop?track.stops.indexOf(g.cloudStop):next.index;
      }else if(!manual||h['flag'+selected]&&sites[selected].d<19){
        const next=sites.filter(o=>!h['flag'+o.i]).sort((a,b)=>a.d-b.d)[0];
        selected=next?.i??closest;
        manual=false;
      }
      if(lesson&&lesson.room.site.d>24)lesson=null;
      if(following){
        if(following.site.d<18&&!g.cruising)startLesson(following);
        else if(g.route?.spot!==following.site.a)following=null;
      }
      if(g.mode==='tour'){
        const now=g.route.remaining;
        if(prev!==null)distance+=(prev-now+g.route.length)%g.route.length;
        prev=now;
        if(distance>=g.route.length){distance-=g.route.length;s.win((scroll?'云轨环游':'校园环游')+'完成 · '+p.name,count());}
      }else{prev=null;distance=0;}
    }
    function hud(){
      if(building?.active)return building.hud();
      if(lesson)return {title:lesson.room.site.a.name+' · 随堂题',value:(h.tokens||0)+' 枚',
        ratio:passed()/rooms.length,tip:lesson.question,actions:[...lesson.answers,'离开'],disabled:lesson.incorrect};
      if(inTower)return {title:'云台观景厅',value:Math.floor(deck)+' m',ratio:deck/town.tower.deck,
        tip:'拖动环视 · 俯瞰澄江跨海桥和双城',actions:['回到塔下','向左','向右']};
      if(onRiver)return {title:p.name+' · 泛舟',value:Math.abs(speed).toFixed(1)+' m/s',
        tip:'W / S 调速　A / D 横渡　沿河收集题跋',actions:['靠岸','调头','停船']};
      const tour=g.mode==='tour',n=count(),target=sites[selected];
      if(tour&&p.campus&&track.motion){
        const stop=g.cloudStop,pending=track.motion.pending;
        const rate=g.tourSpeed>2?g.tourSpeed+' km/h':'×'+g.tourSpeed;
        const label=manual?'选择 · '+target.a.name:stop?(pending?.braking?'进站 · ':'已约 · ')+stop.name+'　'+span(pending?.ahead||0):
          '途经 '+target.a.name+'　按 N 预约下车';
        return {title:p.name+' · '+g.tourView,value:rate,ratio:1-g.route.remaining/g.route.length,
          tip:label,actions:['就近下车','换景点','预约此站','换视角',stop?'取消预约':'下站下车',g.cruising?'减速停车':'继续行驶','调速度']};
      }
      if(scroll){
        const inside=indoor(),nearby=closestRoom(),hall=inside||roomGuide||nearby;
        const near=!tour&&!inside&&toDoor(nearby)<=6;
        const stop=g.cloudStop;
        return {title:p.name+(tour?' · 云轨':''),value:n+' / '+list.length,ratio:n/list.length,color:'#ffda97',
          tip:tour?(stop?'已预约 · '+stop.name:'环行 '+Math.floor(100*distance/g.route.length)+'% · '+g.guidance().name):
            inside?inside.title+' · '+inside.caption:near?nearby.title+' · 可入室':
            roomGuide?hall.title+'门前 · '+span(toDoor(hall)):target.a.name+' · '+span(target.d),
          actions:[tour?'下车':'乘船','换景点',tour?null:'驾车前往',tour?'换视角':'赏读',
            tour?stop?'取消预约':'下站下车':'乘云轨',tour?null:inside?'出门':near?'入室':'寻访建筑',tour?'选车站':null]};
      }
      return {title:tower?'澄江双城':p.name,value:n+' / '+list.length,ratio:n/list.length,color:'#ffda97',
        tip:building?.prompt||((tour?'环行 '+Math.floor(distance/g.route.length*100)+'%　':'')+target.a.name+' · '+span(target.d)),
        actions:[tower?sites.find(a=>a.a.id==='spire').d<27?'登塔':'前往云台':scroll?'乘船':tour?'就近下车':'乘观光车',
          '换景点','驾车前往',tour?'换视角':scroll?'赏读':'看附近',
          !rooms.length||tour?null:classroom().site.d<18?'答题':passed()===rooms.length?'复习':'去上课',
          p.campus&&g.strollTo?g.route?.onFoot?'停止步行':'步行前往':null,building?.label]};
    }
    return {tick,hud,act,building,tap:building?.tap,get busy(){return !!(inTower||onRiver||(building?.seated??building?.active));},release,
      dispose(){release();building?.dispose?.();},
      get goal(){
        if(building?.active)return null;
        if(roomGuide&&!indoor())return {...roomGuide.door,name:roomGuide.title+'门前'};
        const a=sites[selected];
        return !lesson&&!inTower&&a&&(!h['flag'+a.i]||manual)?{x:a.x,z:a.z,name:a.a.name}:null;
      },
      key(code,repeat){
        if(building?.key?.(code,repeat))return true;
        if(p.campus&&g.mode==='tour'&&track.motion){
          if(code==='KeyN'){if(!repeat)g.requestStop();return true;}
          if(code==='Equal'||code==='Minus'){if(!repeat)g.tourRate(code==='Equal'?1:-1);return true;}
        }
        if((onRiver||inTower)&&code==='KeyE'){if(!repeat)release();return true;}return false;},
      get state(){return {selected,count:count(),onRiver,inTower,deck,distance,lesson,passed:passed()};}};
  }
  return {windward,tide,rail,scroll:visit,campus:visit,bay:visit};
})());
