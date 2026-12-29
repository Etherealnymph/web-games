'use strict';
// Short challenges run in the streaming world. Their courses use local coordinates
// from the level builders, with each checkpoint translated exactly once on entry.
Object.assign(SB,(()=>{
  const {T,clamp}=SB;
  function timeTrial(scene,records,notify,journey={}){
    const halo=new T.Mesh(new T.TorusGeometry(1,.047,8,48),new T.MeshBasicMaterial({color:0x8affde}));
    const column=new T.Mesh(new T.CylinderGeometry(.44,.94,33,12),
      new T.MeshBasicMaterial({color:0xffde79,transparent:true,opacity:.39,depthWrite:false}));
    scene.add(halo,column);
    let run=null;
    function stop(){
      if(run?.course.props)run.course.props.visible=false;
      run=null;halo.visible=column.visible=false;
    }
    stop();
    function offer(stream,feet){
      const p=stream.area,t=stream.local?.trials;
      if(!t?.length)return;
      let index=0,dist=Infinity;
      for(const [i,trial] of t.entries()){
        const s=trial.start||trial.points[0];
        const d=Math.hypot(feet.x-p.x-s.x,feet.z-p.z-s.z);
        if(d<dist){dist=d;index=i;}
      }
      return t[index];
    }
    function begin(stream,feet,course,saved){
      const p=stream.area,index=stream.local?.trials?.indexOf(course);
      if(!course||index<0||!p)return;
      const points=[{x:feet.x,z:feet.z},...course.points.map(q=>({...q,x:p.x+q.x,z:p.z+q.z}))];
      const id=p.id+'-'+index;
      if(course.props)course.props.visible=true;
      run={kind:'trial',id,index,p,course,points,i:saved?.i||1,t:saved?.t||0};
      if(p.id==='windward'){
        const s=saved?.rings||{};
        run.rings={charge:s.charge??75,perfect:s.perfect||0,combo:s.combo||0,
          longest:s.longest||0,burst:0,boosting:false};
      }
      if(!saved){
        const best=records[id]?' · 纪录 '+records[id].toFixed(1)+' 秒':'';
        notify(course.name+best+(run.rings?' · 穿过圆心连击蓄能，Shift 加速':
          course.mode==='plane'?' · 对准亮环，E / Q 升降':' · 依次经过光柱，Y 退出'));
      }
    }
    // Charge, perfect radius, combo and post-gate acceleration follow the
    // local Mini World flight course. Steering is shared with the Earth plane.
    function boost(wanted,air,dt){
      const r=run?.rings;
      if(!r)return wanted;
      r.burst=Math.max(0,r.burst-dt);
      r.boosting=wanted&&r.charge>(r.boosting?0:7);
      r.charge=clamp(r.charge+dt*(r.boosting?-24:air<13?12:3.5),0,100);
      return r.boosting;
    }
    function tick(p,mode,from,to,dt){
      if(!run)return;
      const {points,i,course,id}=run;
      if(p!==run.p||mode!==course.mode){
        stop();notify('已离开计时挑战');return;
      }
      run.t+=dt;
      const target=points[i],air=mode==='plane';
      const {x,z,y=0,radius=5}=target;
      column.visible=!air;halo.visible=true;
      halo.position.set(x,air?y:.36,z);halo.scale.setScalar(radius*(air?.92:.79));
      halo.rotation.set(air?0:-Math.PI/2,air?-target.yaw:0,0);
      column.position.set(x,16.46,z);
      if(!dt)return;
      const dx=to.x-from.x,dz=to.z-from.z;
      if(air){
        // The nose must cross the plane of the gate, in the race direction.
        const nx=Math.sin(target.yaw),nz=-Math.cos(target.yaw);
        const start=(x-from.x)*nx+(z-from.z)*nz,along=dx*nx+dz*nz;
        if(along<=0||start<0||start>along)return;
        const s=start/along;
        const miss=Math.hypot(from.x+dx*s-x,from.y+(to.y-from.y)*s-y,from.z+dz*s-z);
        if(miss>radius){
          if(miss<100&&run.rings)notify('漏过光环 · 绕回亮环正面再试');
          return;
        }
        const r=run.rings;
        if(r){
          const perfect=miss<radius*.42;
          if(perfect)r.perfect++;
          r.combo=perfect?r.combo+1:0;r.longest=Math.max(r.longest,r.combo);
          r.burst=perfect?1.3:.55;
          r.charge=Math.min(100,r.charge+(perfect?27:14));
        }
      }else{
        const s=clamp(((x-from.x)*dx+(z-from.z)*dz)/(dx*dx+dz*dz||1),0,1);
        if(Math.hypot(from.x+dx*s-x,from.z+dz*s-z)>radius)return;
      }
      if(++run.i<points.length)return;
      const old=records[id],time=run.t;
      if(!old||old>time)records[id]=time;
      const rank=time<=course.gold?'金牌':time<=course.silver?'银牌':'完成';
      const h=journey[p.id]??={},r=run.rings;
      h.medals=(h.medals||0)+1;
      if(r){
        const flag='flag'+(400+run.index);
        h[flag]=Math.max(h[flag]||0,r.longest);
      }
      notify(course.name+' · '+rank+' '+time.toFixed(1)+' 秒'+(old&&old<=time?' · 纪录 '+old.toFixed(1)+' 秒':' · 新纪录')+
        (r?' · 完美 '+r.perfect+' 环，最高连击 '+r.longest:''),4500);
      stop();
    }
    function hint(feet,heading){
      const {points,i,course,t}=run,q=points[i],dy=q.y-feet.y;
      const a=Math.atan2(feet.x-q.x,feet.z-q.z)-heading;
      const steer=course.mode==='plane'?'高度 '+q.y+' m'+(Math.abs(dy)<4?'':dy>0?' ↑':' ↓'):q.name;
      const r=run.rings;
      return {instruction:steer,delta:Math.atan2(Math.sin(a),Math.cos(a)),d:Math.hypot(q.x-feet.x,q.z-feet.z),
        detail:course.name+' '+i+'/'+(points.length-1)+' · '+t.toFixed(1)+' s'+(r?'　连击 '+r.combo+' · 能量 '+Math.floor(r.charge):'')};
    }
    function save(){
      if(!run)return;
      const {index,i,t,rings:r}=run;
      const rings=r&&{charge:r.charge,combo:r.combo,longest:r.longest,perfect:r.perfect};
      return {index,i,t,rings};
    }
    return {hint,offer,begin,stop,tick,save,boost,get run(){return run;}};
  }
  return {timeTrial};
})());
