'use strict';
// Campus Ride's walkable halls use a local metre frame. The real entrance,
// clock, game controls and view through each window stay on this Earth.
SB.campusVisit=(()=>{
  const {T,V,clamp,earthGeo:G}=SB;
  function connect(s){
    const {p,g}=s,map=g.local,n=map.native,w=n.world;
    if(map.floors)return SB.schoolVisit(s);
    if(!w.Hall)return null;
    const doors=w.entries().map(place=>{
      const [index,name,u,v,angle,kind]=place;
      const x=p.x+n.east(u,v),z=p.z+n.north(u,v);
      return {name,x,z,site:p,entry:place,place:index,building:kind||'classroom',yaw:angle-p.campus.axis[2]};
    });
    const visited=new Set(s.history.rooms||[]);
    const chapters=w.site.chapters.concat(w.site.places||[]);
    const dir=new T.Quaternion(),euler=new T.Euler(0,0,0,'YXZ');
    const look=new T.PerspectiveCamera(),axis=new V(0,1,0),step=new V();
    const outer=w.gl,panels=new Map();
    const ui={main:document.body,toast:s.notify,closeButton:'<button data-close aria-label="关闭"><svg><use href="#close"/></svg></button>'};
    // These are the cabin-sized displays and experiments used in the local
    // campus games. Keep their own choice, zoom and page state between taps.
    function panel(name){
      if(!panels.has(name)){
        const View=w.study[name];
        const page=dir=>lesson(dir===-1),locate=()=>showPage(hall.slideStop??hall.place[0]);
        const item=new View(ui,hall,page,locate);
        item.box.classList.add('studyDialog');
        panels.set(name,item);
      }
      s.clearInput();
      return panels.get(name);
    }
    let hall=null,near=null,range=Infinity,returnYaw=0,door=null,guide=null;
    function locate(){
      near=null;range=Infinity;
      for(const d of doors){
        const r=G.distance(g.feet,d);
        if(r<range){near=d;range=r;}
      }
      if(guide&&(!g.cruising||g.route?.spot!==guide)&&range<11)guide=null;
    }
    // Let the source's Hall.paint decide whether a view needs an outside
    // pass. An enclosed auditorium can skip the whole outdoor render.
    function paint(gl,camera,exterior){
      const before=gl.autoClear;
      const cam=w.cam??=new T.PerspectiveCamera();
      cam.aspect=camera.aspect;
      w.gl=gl;
      w.draw=(pos,q,fov,time,riding,opening)=>{
        const angle=clamp(2*Math.atan(fov/Math.max(1.06,camera.aspect))*180/Math.PI,19,97);
        cam.position.copy(pos);cam.quaternion.copy(q);
        cam.near=.055;cam.far=camera.far;cam.fov=angle;
        cam.updateProjectionMatrix();cam.updateMatrixWorld();
        if(opening)w.throughWindow(cam,opening);
        look.copy(cam);
        look.position.set(p.x+n.east(pos.x,pos.z),pos.y+n.height,p.z+n.north(pos.x,pos.z));
        look.quaternion.premultiply(n.root.quaternion);
        look.updateMatrixWorld(true);
        gl.clear();exterior(gl,look);
      };
      try{
        gl.autoClear=false;
        const tan=Math.tan(camera.fov*Math.PI/360)*Math.max(1.06,cam.aspect);
        hall.paint(hall.pos,dir,tan,s.time);
      }finally{
        w.draw=null;w.gl=outer;gl.autoClear=before;
      }
    }
    function aim(yaw,pitch){
      s.steer(yaw,pitch);
      dir.setFromEuler(euler.set(pitch,yaw,0));
    }
    function enter(place,annex=false){
      SB.blendGround?.(null,520);
      hall??=new w.Hall(w,w.site);
      hall.visit(place,annex);
      map.roomView=paint;
      aim(hall.heading,hall.librarySpec?.pitch??hall.venue?.pitch??hall.classroomSpec?.pitch??.017);
      s.notify(hall.title+' · '+hall.label);
      if(!visited.has(place[0])){
        visited.add(place[0]);s.history.rooms=Array.from(visited);s.save();s.chime();
      }
    }
    function takeDoor(){
      locate();
      if(!near)return;
      if(range>11){
        const next=near;
        if(!g.strollTo(next)){s.notify('请在地球图上选择相通的楼门');return;}
        guide=next;s.notify('沿步道前往 '+next.name+' · 门前按 6 入楼');
        return;
      }
      if(g.mode==='car'&&!g.change('walk'))return;
      if(g.mode!=='walk')return;
      if(g.route)g.cancel();
      g.halt();guide=null;door=near;returnYaw=door.yaw+Math.PI;
      enter(door.entry);
    }
    function release(gate){
      if(!hall?.active)return;
      SB.blendGround?.(null,475);
      const target=gate&&doors.find(q=>q.entry===gate);
      if(target&&target!==door){
        const pos=g.findPoint(target.x,target.z);
        if(pos&&G.distance(pos,target)<7){g.feet.copy(pos);returnYaw=target.yaw+Math.PI;}
      }
      for(const {box} of panels.values())if(box.open)box.close();
      hall.leave();map.roomView=null;
      aim(returnYaw,-.03);locate();
    }
    function dispose(){
      if(!hall)return;
      map.roomView=null;
      hall.leave();hall.resetLayout();hall.sun.dispose();
      hall.mat.uniforms.ao.value.dispose();hall.mat.dispose();hall.depth.dispose();
      for(const {box} of panels.values())box.remove();
      panels.clear();hall=null;
    }
    function sit(chair){
      const stand=!!hall.seated;
      hall.seat(chair);
      if(hall.seated)aim(hall.seatYaw,hall.reading?-.784:hall.onBunk?-.467:hall.kind==='dorm'?-.25:.035);
      else if(stand)aim(hall.seatYaw,-.04);
      else s.notify('请走到设有座位的楼层');
    }
    function lesson(reverse=false){
      if(hall.reading)hall.turnPage(reverse?-1:1);
      else if(hall.readingRoom)sit();
      else if(hall.kind==='dorm')hall.curtain(!hall.closed);
      else if(hall.screen){
        const pages=hall.venue?.pages??3;
        hall.lesson=(hall.lesson+(reverse?pages-1:1))%pages;
        hall.redraw();
      }
    }
    function changeFloor(){
      const v=hall.landing;
      if(v){
        if(hall.seated)hall.seat();
        hall.pos.set(v.x,v.y+1.61,v.z);hall.field=v.y?hall.levels.upper:hall.levels.lower;
        aim(v.yaw,v.pitch);s.notify(v.note);return;
      }
      if(hall.lessonView?.answer)return panel('AnswerPad').show();
      if(hall.canProject)return panel('ProjectorView').show();
      if(hall.layout==='yqGallery'){
        const view=panel('Cabinet');view.show(view.i);return;
      }
      if(hall.option||hall.residence?.next)enter(hall.place,hall.residence?.next??!hall.annex);
    }
    function showPage(index){
      const target=p.roadStops.find(d=>d.place===index)||p.spots[index];
      if(target)s.atlas(target);
    }
    function tap(x,y){
      if(!hall?.active)return false;
      const pick=hall.tap(x,y);
      if(!pick)return false;
      if(pick==='exit'||pick.gate)release(pick.gate);
      else if(pick==='floor')changeFloor();
      else if(pick==='page'||pick==='previous')hall.turnPage(pick==='page'?1:-1);
      else if(pick==='handset')panel('AnswerPad').show();
      else if(Number.isInteger(pick.choice))panel('AnswerPad').submit(pick.choice);
      else if(pick==='lesson'||pick==='curtain')lesson();
      else if(Array.isArray(pick)||pick.loft)sit(pick);
      else if(Number.isInteger(pick.issue)){
        hall.page=pick.issue;hall.printGuide();
        if(!hall.seated)sit();
      }else if(Number.isInteger(pick.slide)){
        hall.lesson=pick.slide;hall.redraw();
        if(hall.canProject)panel('ProjectorView').show();
      }else if(Number.isInteger(pick.stop)){
        showPage(pick.stop);
      }else if(Number.isInteger(pick.panel)){
        panel('Cabinet').show(pick.panel);
      }else if(pick==='desktop'){
        showPage(hall.place[0]);
      }
      return true;
    }
    function act(i){
      if(!hall?.active){if(i===6)takeDoor();return;}
      if(i===0)release();
      if(i===1)sit();
      if(i===2)lesson();
      if(i===3)hall.lights=!hall.lights;
      if(i===4)changeFloor();
      if(i===5)lesson(true);
      if(i===6){
        if(hall.reading){showPage(hall.page);return;}
        const loft=hall.nearestLoft();
        if(loft)sit({loft});
        else if(hall.screen)aim(0,-.012);
      }
    }
    function tick(dt,input){
      if(!hall?.active){locate();return false;}
      const {turn,fly,yaw,pitch,boost}=input;
      dir.setFromEuler(euler.set(pitch,yaw,0));
      if(dt&&(turn||fly)){
        step.set(turn,0,-fly).clampLength(0,1).multiplyScalar(dt*Math.min(walkingPace(boost),boost?8.4:4.25)).applyAxisAngle(axis,yaw);
        const result=hall.move(step.x,step.z);
        if(result==='floor')changeFloor();else if(result)release(result);
      }
      return true;
    }
    function hud(){
      const read=hall.reading,loft=hall.nearestLoft();
      const seat=hall.readers.length||hall.seats.length||hall.seated;
      const next=hall.layout==='yqGallery'?'看展板':hall.switchTo||null;
      return {title:hall.title,value:visited.size+' 座',color:'#9eedd3',
        tip:read?'第 '+(hall.page+1)+' / '+chapters.length+' 页 · '+chapters[hall.page][0]:hall.label+' · '+(hall.seated?'移动可起身':'拖动环视，点选室内物品'),
        actions:['出门',seat?hall.seated?hall.onBunk?'下床':'起身':'就座':null,
          read||hall.kind==='dorm'||hall.readingRoom||hall.screen?hall.action:null,
          hall.lights?'关灯':'开灯',next,read?'上一页':hall.screen?'上一张':null,
          read?'地图定位':!hall.seated&&loft?'上铺':hall.screen?'看讲台':null]};
    }
    function key(code,repeat){
      if(!hall?.active)return false;
      if(code==='KeyM'){
        if(!repeat)showPage(hall.reading?hall.page:hall.slideStop??hall.place[0]);return true;
      }
      if(['KeyF','KeyX','KeyY'].includes(code)){
        if(!repeat)s.notify('按 I 返回楼门后再使用载具');return true;
      }
      const k={KeyE:1,KeyL:2,KeyV:4,PageDown:2,PageUp:5,KeyB:3}[code];
      if(k==null)return false;
      if(!repeat)act(k);return true;
    }
    locate();
    return {tick,hud,act,release,dispose,tap,key,doors,get hall(){return hall;},
      get studying(){for(const {box} of panels.values())if(box.open)return true;return false;},
      get active(){return !!hall?.active;},get label(){return near&&range<11?'入楼':'找楼门';},
      get prompt(){return near&&range<11?near.name+' · 6 入楼':null;}};
  }
  return connect;
})();
