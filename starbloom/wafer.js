'use strict';
// The campus and clean bay are part of the same street as the rest of Earth.
// Machine coordinates are expressed in WaferLab metres. Keep that conversion
// in one place for doors, the pedestrian graph, cameras and collision.
Object.assign(SB,(()=>{
  const {V,T,waferModel:W,clamp}=SB;
  const families=Object.keys(W.families),scale=1.16,centre=3;
  const point=(a,h=.06)=>new V((a.x-centre)*scale,h,a.z*scale);
  const local=v=>({x:v.x/scale+centre,z:v.z/scale});
  const entrance={x:centre,z:14.72,yaw:0};
  const steps=['发帽','口罩','洁净服','手套','鞋套'];
  const probes=['转移特性','输出特性'];
  // Read the very same simulated I-V samples as the probe. The monitor is a
  // textured surface in the analysis bay, visible from the keyboard and aisle.
  function readout(room,tab){
    const [x,z]=room.stations[12];
    let screen=room.screen;
    if(!screen){
      const canvas=document.createElement('canvas');
      canvas.width=832;canvas.height=480;
      const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
      screen=room.screen=new T.Mesh(new T.PlaneGeometry(1.835,1.058),new T.MeshBasicMaterial({map:tex}));
      screen.position.set(x,1.788,z+.601);
      room.scene.add(screen);
    }
    screen.visible=true;
    const tex=screen.material.map,c=tex.image.getContext('2d'),data=room.curves(tab);
    const lines=data[0].length-1;
    const hi=Math.max(.000001,...data.flatMap(row=>row.slice(1)))*1.09;
    c.fillStyle='#082138';c.fillRect(0,0,832,480);
    c.font='bold 27px "Microsoft YaHei",sans-serif';c.fillStyle='#eaf6ff';c.textAlign='left';
    c.fillText(W.families[room.state.family].name+'    /    '+probes[tab],38,58);
    c.font='22px system-ui';c.fillStyle='#abcbd9';
    c.fillText('Id  (mA)',38,88);c.fillText(tab?'Vds  (V)':'Vgs  (V)',694,451);
    const px=i=>115+670*i/(data.length-1),py=y=>390-291*y/hi;
    c.textAlign='right';c.lineWidth=1.6;c.strokeStyle='#315365';
    for(let i=0;i<=4;i++){
      const v=hi*i/4,y=py(v),x=px(i*30);
      c.beginPath();c.moveTo(114,y);c.lineTo(785,y);c.moveTo(x,99);c.lineTo(x,390);c.stroke();
      c.fillText(i?String(+v.toPrecision(3)):'0',99,y+7,87);
      c.fillText(String(+data[i*30][0].toFixed(3)),x+7,420);
    }
    c.lineWidth=5;c.lineJoin='round';
    for(let j=0;j<lines;j++){
      c.strokeStyle=['#52f8d2','#ffc469','#fa8eb9','#8fb4ff'][j];c.beginPath();
      for(let i=0;i<data.length;i++)c.lineTo(px(i),py(data[i][j+1]));
      c.stroke();
    }
    tex.needsUpdate=true;
  }
  // Keep the shell visible on approach, even when the original equipment is
  // culled behind the interlock. The number of bays depends on the recipe.
  function exterior(room){
    const b=new SB.models.Batch(),lo=room.line.back,len=16.2-lo,mid=lo+len*.5;
    b.box(3,4.83,mid,16.58,.22,len+.6,0x386180);
    b.box(3,2.33,lo-.14,16.1,4.81,.2,0x87a7b7);
    for(const s of [-1,1]){
      const x=3+s*8.12;
      b.box(x,2.35,mid-3.62,.17,4.7,len-7.2,0xccdce4);
      b.box(x+s*.092,2.45,mid-3.62,.1,1.62,len-7.2,0x396b85);
      for(let z=lo+2.14;z<8;z+=4.2){
        b.box(x+s*.15,2.35,z,.14,4.67,.27,0x6b91a4);
        b.box(3+s*4.6,5.34,z,3.57,.84,2.73,0xb5cbd5);
        b.cyl(3+s*4.6,5.82,z,1.13,1.13,.18,0x34596e);
        b.cyl(3+s*4.6,5.94,z,.33,.33,.11,0x91b9ca);
      }
    }
    room.scene.add(new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true})));
  }
  function waferSite(scene,b,lit){
    let room,mask=0,boxes;
    const z=16.08*scale;
    b.box(0,.04,-45,16*scale,.036,127.8,0x95aeba);
    b.box(0,4.55,z,5.07,1.56,.38,0x203e5a);
    b.box(0,5.35,z,19.3,.26,1.15,0x285874);
    for(const k of [-1,1]){
      b.box(k*2.48,2.43,z,.26,4.86,.43,0x244e6a);
      lit.box(k*2.46,2.23,z+.22,.086,3.8,.05,0x6ff4da);
      for(let j=0;j<4;j++){
        b.box(k*15,1.25,23+3*j,.36,2.5,.36,0x426383);
        lit.box(k*15,2.5,23+3*j,.51,.51,.51,0x95ffe3);
      }
    }
    SB.roadBoard(scene,'晶 圆 工 坊   /   WaferLab',0,4.57,z+.21,0,6.35,1.09,'#123754');
    function dispose(){
      if(!room)return;
      scene.remove(room.scene);room.dispose();room=null;
    }
    function install(id){
      if(room?.state.family===id)return room;
      dispose();room=W.create(id);
      exterior(room);
      room.scene.position.set(-centre*scale,.06,0);room.scene.scale.setScalar(scale);
      room.scene.name='WaferLab / '+id;scene.add(room.scene);
      mask=0;boxes=room.closedBoxes(0);
      return room;
    }
    function floor(x,z,r=.28){
      if(!room)return .06;
      const u=x/scale+centre,v=z/scale;
      if(u< -5-r||u>11+r||v<room.line.back-r||v>16.36+r)return .06;
      // Park outside the building. The centre of the south wall is open
      // to the ground, without an indoor world or a position reset.
      if(r>.6||Math.abs(x)>7.57*scale||v<room.limits[2])return null;
      if(v>15.46)return Math.abs(x)<1.93?.067:null;
      return room.inside(u,v,boxes)?.066:null;
    }
    function setMask(n){
      if(mask!==n){mask=n;boxes=room.closedBoxes(n);}
    }
    install(families[0]);
    return {floor,install,setMask,dispose};
  }
  function wafer(s){
    const {g,p,history:h}=s,site=g.local.lab,fields=Object.keys(W.params);
    const beacon=s.ring(0x67ffd5,0,.105,0,.67);
    const guide=s.line(0xffce69,.047);
    let room,n,power,walk=null,auto=false,working=null,display=null,leaving=false,answer=null;
    let delay=0,time=0,tab=0,gear=0,key=0,rate=4,hold=false,transfer=null;
    const open=[0,0,0,0];
    let cost=0,lighting=false,goal,range=0,inspect=false;
    const here=()=>local(s.here());
    const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    function save(){
      h.level=families.indexOf(room.state.family);
      h.chapter=n.index;
      h.stock=gear;
      h.tokens=Number(power.main)+Number(power.lights)*2+Number(lighting)*4;
      h.points=tab;
      for(const [i,k] of fields.entries()){
        const f=W.params[k];
        h['flag'+(200+i)]=Math.round((room.state.p[k]-f.lo)/f.step);
      }
      s.save();
    }
    function select(stage){
      n=room.journey[stage];room.state.stage=stage;
      cost=W.paid(stage,room.journey);answer=n.key==='pc'||n.key==='done'?room.result():null;
      if(answer)readout(room,tab);
      else if(room.screen)room.screen.visible=false;
      inspect=false;
      delay=.38;key=0;goal=target();range=gap(here(),goal);
    }
    function install(i,restore){
      room=site.install(families[i]);
      power=room.state.power;
      const v=restore?h.tokens||0:0;
      power.main=!!(v&1);power.lights=!!(v&2);lighting=!!(v&4);
      room.state.p=W.defaults();
      if(restore)for(const [j,k] of fields.entries()){
        const ix=h['flag'+(200+j)];
        if(!Number.isInteger(ix))continue;
        const f=W.params[k],value=Number((f.lo+ix*f.step).toFixed(5));
        if(value>=f.lo&&value<=f.hi)room.state.p[k]=value;
      }
      gear=restore?clamp(Math.floor(h.stock||0),0,5):0;
      tab=restore?h.points===1?1:0:0;
      select(restore?clamp(Math.floor(h.chapter||0),0,room.journey.length-1):0);
      if(!restore)save();
    }
    function target(){
      if(leaving)return entrance;
      if(!power.main||!lighting)return room.panelStop;
      return room.approach[n.station];
    }
    function doors(a){
      if(leaving)return a.z<10? (a.x>6||a.z<5?12:1):0;
      if(!power.main||!lighting)return a.z<10?12:0;
      if(n.key==='air'&&a.z<5.6)return 2;
      if(n.key==='change'&&a.z<10)return 12;
      if(a.z>9.5&&!['suit','air','pc','done','change'].includes(n.key))return 3;
      if(a.z<7&&['suit','pc','done'].includes(n.key))return 12;
      return room.doorAccess(n.key,a);
    }
    function release(){
      auto=hold=leaving=inspect=false;walk=transfer=null;time=0;
      room.stop();working=display=null;
    }
    function commit(){
      room.stop();working=display=null;time=0;
      if(n.key==='probe'&&!tab){tab=1;delay=.5;save();return;}
      if(n.key==='pc'){
        const total=answer.points+20;
        h['flag'+h.level]=1;s.win('晶圆测试完成 · '+total+' 分 · '+answer.reason,total);
        auto=false;
      }else s.chime();
      tab=gear=0;
      select(Math.min(n.index+1,room.journey.length-1));save();
    }
    function reply(i){
      if(answer.correct===i)commit();
      else s.notify('再看导通电流和关断电流的差异');
    }
    function work(){
      if(!power.main){power.main=true;s.chime();save();delay=.4;return;}
      if(!lighting){power.lights=lighting=true;s.chime();save();delay=.42;return;}
      if(n.key==='suit'||n.key==='change'){
        gear++;
        if(gear===steps.length)commit();else{save();delay=.41;s.chime();}
      }else if(n.key==='exit')commit();
      else if(n.key==='pc'){if(auto)reply(answer.correct);}
      else if(n.key!=='done'){
        working=room.start(n,tab);hold=false;time=0;display=room.frame(0);
      }
    }
    function approach(continuous,exit=false){
      const a=here();
      if(g.mode==='car')s.board('car');
      if(g.mode!=='walk')return;
      if(g.route)g.cancel();
      g.halt();leaving=exit;auto=continuous;
      goal=target();
      if(a.z>16.3||a.x< -5||a.x>11||a.z<room.line.back){
        const outside=point({x:3,z:20});
        if(gap(a,entrance)>20||a.z<16.3){
          const stop={name:'晶圆工坊南门',x:p.x+outside.x,z:p.z+outside.z,site:p};
          auto=false;
          if(g.go(stop,'road',g.bearing)){
            transfer={stop,continuous};s.steer(0);g.autopilot();
          }else s.notify('从南门步行靠近晶圆工坊');
          return;
        }
      }
      const via=a.z>15.46;
      const start=via?entrance:a;
      const mask=doors(start);
      const path=room.findPath(start,goal,mask);
      if(!path.length){
        auto=leaving=false;
        s.notify('沿标线走到通道中央后再试');return;
      }
      if(via){
        path.unshift(entrance);
        if(a.z>16.3)path.unshift({x:3,z:17.36});
      }
      walk={path,mask};
    }
    function act(i){
      if(working){
        if(i===0)hold=!hold;
        if(i===1)rate=rate===1?4:rate===4?8:1;
        if(i===2)power.main=!power.main;
        if(i===3)power.lights=!power.lights;
        if(i===4)auto=!auto;
        if(i===5)release();
        save();return;
      }
      if(walk||auto){release();return;}
      if(n.key==='done'){
        if(i===0)install(h.level%4,false);
        if(i===1)install((h.level+1)%4,false);
        if(i===2)approach(false,true);
        return;
      }
      if(n.key==='pc'&&range<.65&&power.main){
        if(i<answer.choices.length)reply(i);
        else if(i===4){tab=1-tab;readout(room,tab);save();}
        else if(i===5)s.notify(answer.choices.map((v,j)=>(j+1)+'. '+v).join('　'),6000);
        else if(i===6)inspect=!inspect;
        return;
      }
      if(i===0||i===1){approach(i===1);return;}
      if(i===2&&n.index===0&&!gear){
        install((families.indexOf(room.state.family)+1)%4,false);return;
      }
      if(n.fields.length&&(i===2||i===3)){
        if(i===2)key=(key+1)%n.fields.length;
        if(i===3){
          const k=n.fields[key],f=W.params[k],p=room.state.p;
          const v=Number((p[k]+f.step).toFixed(5));
          p[k]=v>f.hi?f.lo:v;save();
        }
      }
      if(i===4)rate=rate===1?4:rate===4?8:1;
      if(i===5)approach(false,true);
      if(i===6)s.notify(n.hint,5000);
    }
    function tick(dt,input){
      if(transfer){
        if(!g.cruising){
          const {stop,continuous}=transfer;transfer=null;
          if(SB.earthGeo.distance(stop,g.feet)<2)approach(continuous);
        }
      }
      if(walk&&(Math.abs(input.fly)>.1||Math.abs(input.turn)>.1)){release();}
      if(auto&&!working&&!walk&&(delay-=dt)<=0)approach(true);
      let a=here();
      if(walk){
        let left=dt*(auto?Math.min(8,rate*1.72):3.35);
        while(left>0&&walk.path.length){
          const next=walk.path[0],d=gap(a,next);
          if(d>.001)s.steer(Math.atan2(a.x-next.x,a.z-next.z),-.075);
          if(left>=d){a=next;walk.path.shift();left-=d;}
          else{a={x:a.x+(next.x-a.x)*left/d,z:a.z+(next.z-a.z)*left/d};left=0;}
        }
        const pt=point(a,.066);
        g.feet.set(p.x+pt.x,pt.y,p.z+pt.z);
        if(!walk.path.length){
          walk=null;
          if(leaving){release();s.steer(Math.PI,0);return;}
          s.steer(goal.yaw||0,n.key==='pc'?.14:-.06);work();
          if(n.key==='pc'&&!auto)inspect=true;
        }
      }
      const mask=walk?.mask??doors(a);
      site.setMask(mask);
      for(const [i,d] of room.doors.entries()){
        const to=mask&(1<<i)&&gap(d,a)<2.4?1:0;
        open[i]+=clamp(to-open[i],-dt*7,dt*7);
      }
      const indoors=a.z<17.6&&a.z>room.line.back-1&&a.x>-6&&a.x<12;
      room.render(n,indoors?a:{x:3,z:20},indoors?mask:0,open,s.time*1000);
      goal=target();range=gap(a,goal);
      if(inspect&&range<.65&&n.key==='pc'){
        const [x,z]=room.stations[12],portrait=s.cam.aspect<1.2;
        const height=(portrait?1.77:1.89)*scale+.06,u=x+(portrait?0:.28);
        const reach=portrait?1.18/s.cam.aspect:Math.max(1.74,2.53/s.cam.aspect);
        s.look(point({x:u,z:z+.58+reach},height),point({x:u,z:z+.58},height));
      }else inspect=false;
      if(working){
        if(!hold&&power.main)time=Math.min(working.length,time+dt*rate);
        display=room.frame(time);
        if(n.key!=='air'){
          const [x,z,d]=room.stations[n.station],angle=d*Math.PI/2;
          const f=Math.sin(angle),v=Math.cos(angle);
          const reach=n.key==='stock'?2.75:2.61-.55*display.load;
          const eye=point({x:x+reach*f+.36*v,z:z+reach*v-.36*f},2.26);
          const at=point({x:x+.92*f,z:z+.92*v},1.59);
          s.look(eye,at);
        }
        if(time>=working.length)commit();
      }
      beacon.visible=!working&&n.key!=='done'&&range>.4;
      const end=point(walk?.path[0]||goal,.116);
      beacon.position.copy(point(goal,.14));
      beacon.scale.setScalar(.51+Math.sin(s.time*5)*.08);
      if(indoors&&beacon.visible&&walk)guide(point(a,.12),end);else guide();
    }
    function hud(){
      const id=room.state.family,name=W.families[id].name,stage=n.index+1+' / '+room.journey.length;
      const title=name+' · '+stage,color='#6ff2dc',value='$'+cost.toFixed(2);
      if(working){
        return {title:n.tool,value:(power.main?hold?'暂停':'×'+rate:'断电'),color,ratio:time/working.length,
          tip:display.phase+'　'+(display.reading||display.status||n.title),
          actions:[hold?'继续':'暂停','变速',power.main?'断电':'合闸',power.lights?'关灯':'照明',auto?'转手动':'连续','停止']};
      }
      if(n.key==='done')return {title:name+' · 已完成',value:(answer.points+20)+' 分',color,ratio:1,
        tip:'费用 '+value+' · '+answer.reason,actions:['再做一片','换器件','回南门']};
      if(walk||auto)return {title,value,ratio:n.index/room.journey.length,color,
        tip:(leaving?'回南门':n.title)+'　'+Math.ceil(range*scale)+' m · '+(auto?'全程旁观':'步行'),
        actions:['接管']};
      if(n.key==='pc'&&range<.65&&power.main){
        const short=id==='hemt'?['旁路','漏电','正常','失效']:id==='mos'?['供给电流','反型层','短接','异质结']:
          id==='fin'?['仅顶部','缩短栅长','完全隔离','三面栅']:['环绕栅','牺牲层','仅顶层','移除源漏'];
        return {title:'数据判读 · '+name,value,ratio:1,color,
          tip:'导通 '+answer.on.toPrecision(3)+' mA · 开关比 '+answer.ratio.toPrecision(3)+'　选择解释',
          actions:[...short,probes[1-tab],'读选项',inspect?'退后':'看曲线']};
      }
      const operation=!power.main?'合闸':!lighting?'照明':n.key==='suit'?'穿戴'+steps[gear]:
        n.key==='change'?'归还'+steps[4-gear]:n.key==='pc'?'数据判读':n.key==='probe'?probes[tab]:'操作';
      const f=n.fields[key],parameter=f?W.params[f].name+' '+W.valueText(f,room.state.p):'';
      return {title,value,color,ratio:n.index/room.journey.length,
        tip:(!power.main?'南门 · 配电箱':n.title)+'　'+Math.ceil(range*scale)+' m'+(parameter?'\n'+parameter:''),
        actions:[range>.65?'前往'+operation:operation,'全程旁观',!n.index&&!gear?'换器件':n.fields.length>1?'换参数':null,
          f?'调值':null,'×'+rate,'回南门','说明']};
    }
    install((h.level||0)%4|0,true);
    return {act,hud,tick,release,dispose:release,
      get busy(){return !!(auto||walk||working||inspect);},
      get goal(){
        if(working||n.key==='done'||!goal)return null;
        const a=point(goal);
        return {x:a.x,z:a.z,name:leaving?'南门':!power.main||!lighting?'配电箱':n.title};
      },
      get state(){return {room,n,working,auto,range,gear,tab,answer,cost,hold,walking:!!walk};},
      tap(u,v){
        if(working||walk||auto||n.key==='done'||n.key==='pc')return false;
        const hit=s.pick(u,v,[room.grid.enclosure,...room.scene.children]);
        if(!hit||range>2.5)return false;
        act(0);return true;
      }};
  }
  SB.siteGames.wafer=wafer;
  return {waferSite};
})());
