'use strict';
// In-world interactions share the primary renderer, the map's coordinates and
// the parent's clock. A region owns a group of objects, never another document.
Object.assign(SB,(()=>{
  const {T,V,clamp}=SB,byId=id=>document.getElementById(id);
  const panel=byId('playfield'),ui=byId('ui'),buttons=byId('playActions'),fold=byId('playFold');
  const games=Object.create(null),keys=['I','1','2','3','4','5','6'];
  const actions=keys.map((key,i)=>{
    const b=document.createElement('button'),kbd=document.createElement('kbd'),text=document.createElement('span');
    kbd.textContent=key;b.append(kbd,text);b.hidden=true;buttons.appendChild(b);
    b.dataset.cmd=i;b.type='button';
    return b;
  });
  function collapse(state){
    panel.classList.toggle('compact',state);fold.textContent=state?'＋':'−';
    fold.setAttribute('aria-expanded',String(!state));fold.setAttribute('aria-label',state?'展开任务':'收起任务');
  }
  fold.onclick=()=>collapse(!panel.classList.contains('compact'));
  function label(e,t){if(e.textContent!==t)e.textContent=t;}
  function hidden(e,state){if(e.hidden!==state)e.hidden=state;}
  function show(model,pilot){
    if(!model){panel.hidden=true;delete ui.dataset.play;return;}
    const mode=pilot?'pilot':'on';
    hidden(panel,false);
    if(ui.dataset.play!==mode)ui.dataset.play=mode;
    label(byId('playTitle'),model.title||'');
    label(byId('playValue'),String(model.value??''));
    label(byId('playTip'),model.tip||'');
    const bar=byId('playProgress');
    hidden(bar.parentElement,model.ratio==null);
    bar.style.transform='scaleX('+clamp(model.ratio||0,0,1)+')';
    const accent=model.color||'#86f4d6';
    if(panel.style.getPropertyValue('--accent')!==accent)panel.style.setProperty('--accent',accent);
    for(const [i,b] of actions.entries()){
      const name=model.actions?.[i];
      hidden(b,!name);
      if(!name)continue;
      label(b.lastElementChild,name);
      const disabled=!!model.disabled?.includes(i),title=name+' ('+keys[i]+')';
      if(b.disabled!==disabled)b.disabled=disabled;
      if(b.title!==title)b.title=title;
    }
  }
  // Small reusable batches and moving meshes used by the field activities.
  function tools(root,p,g,cam){
    const pool=new Map(),geo=new Map();
    function primitive(type,color,x,y,z,w,h,d,parent=root,bright=false){
      if(!geo.has(type))geo.set(type,type==='box'?new T.BoxGeometry():type==='tube'?
        new T.CylinderGeometry(.5,.5,1,10):type==='ring'?new T.TorusGeometry(1,.063,6,30):
        new T.IcosahedronGeometry(.5,1));
      const key=color+'-'+bright;
      if(!pool.has(key))pool.set(key,bright?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}));
      const m=new T.Mesh(geo.get(type),pool.get(key));parent.add(m);
      m.position.set(x,y,z);m.scale.set(w,h,d);return m;
    }
    const box=(...args)=>primitive('box',...args);
    const ball=(...args)=>primitive('ball',...args);
    const tube=(...args)=>primitive('tube',...args);
    const ring=(color,x,y,z,r,parent=root,flat=true)=>{
      const m=primitive('ring',color,x,y,z,r,r,r,parent,true);
      m.rotation.x=flat?-Math.PI/2:0;return m;
    };
    const group=(x=0,y=0,z=0,parent=root)=>{
      const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o;
    };
    function line(color,r,parent=root){
      const o=box(color,0,0,0,r,r,1,parent,true);
      return (a,b)=>{
        o.visible=!!a&&!!b;
        if(!o.visible)return;
        o.position.lerpVectors(a,b,.5);o.scale.z=Math.max(.001,a.distanceTo(b));
        o.quaternion.setFromUnitVectors(new V(0,0,1),new V().subVectors(b,a).normalize());
      };
    }
    function look(eye,at){
      cam.position.copy(eye).add(root.position);
      cam.lookAt(at.x+p.x,at.y,at.z+p.z);cam.updateMatrixWorld();
    }
    // Project a tap back into the active map's local coordinates.
    const caster=new T.Raycaster();
    function pick(u,v,objects){
      root.updateMatrixWorld(true);cam.updateMatrixWorld();
      caster.setFromCamera({x:u,y:v},cam);
      const hit=caster.intersectObjects(objects,true).find(q=>q.object.visible);
      if(!hit)return;
      let q=hit.object;
      while(q&&!objects.includes(q))q=q.parent;
      return q;
    }
    function ground(u,v,y=0){
      caster.setFromCamera({x:u,y:v},cam);
      const ray=caster.ray;
      if(ray.direction.y>=-.00001)return;
      return ray.at((y-ray.origin.y)/ray.direction.y,new V()).sub(root.position);
    }
    return {box,ball,tube,ring,group,line,look,pick,ground,root,
      here:()=>g.feet.clone().sub(root.position),
      floor:(x,z)=>g.above(p.x+x,p.z+z)??0,
      dist:(x,z)=>Math.hypot(g.feet.x-p.x-x,g.feet.z-p.z-z)};
  }
  function type(p,g){
    if(g.mode==='train'||(g.mode==='walk'||g.mode==='car')&&g.station?.halt)return 'rail';
    if(!p||!g.local||g.mode==='ship')return null;
    if(g.mode==='plane'&&p.id!=='windward')return null;
    return p.city?'siege':p.track!=null?'tide':p.campus?'campus':p.scroll?'scroll':
      p.id==='bay'?'bay':p.id==='windward'?'windward':p.profile!=null?'sandbox':p.kind;
  }
  function playfield(g,cam,options){
    let area=null,kind=null,session=null,root=null,site=null,clock=0,driving=false,folded=false;
    const {journal,notify,chime}=options;
    function dispose(){
      session?.dispose?.();
      if(root){g.scene.remove(root);SB.disposeScene(root);}
      root=site=kind=area=session=null;delete ui.dataset.activity;show(null);
    }
    function enter(p,name){
      dispose();area=p;kind=name;clock=0;
      if(!games[name])return;
      root=new T.Group();root.position.set(p.x,0,p.z);g.scene.add(root);
      root.name='Earth / '+p.id+' / '+kind;
      const history=journal[p.id]||{};
      const save=()=>{journal[p.id]=history;};
      function win(text,points=1){
        history.wins=(history.wins||0)+1;
        history.best=Math.max(history.best||0,Math.round(points));
        save();chime();notify(text,3700);
      }
      site={...options,...tools(root,p,g,cam),g,p,cam,history,save,win,
        get time(){return clock;},get current(){return session;}};
      session=games[name](site);ui.dataset.activity=kind;driving=folded=false;collapse(false);
    }
    function tick(dt,input,paused){
      const name=paused?null:g.service?'air':g.height>175?null:type(g.area,g);
      const p=g.service?.from||(g.mode==='train'?SB.stopById(g.route.from):name==='rail'?g.station||g.area:g.area);
      // Through traffic never hands control to a passing activity.
      const visible=name&&(g.service||g.route?.spot?.site===p||g.route?.id===p?.id||
        g.mode==='train'||g.mode==='tour'||g.route?.passage||!g.route||g.route.remaining<8||!g.cruising&&g.route.kind==='road');
      if(!visible||!p||!games[name]){
        if(session)dispose();
        return;
      }
      if(name!==kind||area!==p)enter(p,name);
      if(!session)return;
      clock+=dt;
      session.tick?.(dt,input);
      const enRoute=!!session.overview||kind==='sight'&&!session.riding&&(session.busy||g.mode==='car'&&g.cruising);
      if(enRoute!==driving){
        driving=enRoute;
        if(enRoute)folded=!panel.classList.contains('compact');
        if(folded)collapse(enRoute);
      }
      show(session.hud(),session.busy);
    }
    function command(i){
      if(!session||actions[i]?.disabled||actions[i]?.hidden)return false;
      if(panel.classList.contains('compact'))collapse(false);
      session.act?.(i);
      if(session)show(session.hud(),session.busy);
      return true;
    }
    buttons.onclick=e=>{
      const b=e.target.closest('[data-cmd]');
      if(b){b.blur();command(Number(b.dataset.cmd));}
    };
    function release(){
      if(session?.busy)session.release?.();
    }
    function key(e){
      if(!session)return false;
      if(e.code==='Escape'&&session.busy){release();return true;}
      if(e.code==='KeyK'&&area?.city){if(!e.repeat)command(0);return true;}
      const i=e.code==='KeyI'?0:/^Digit[1-6]$/.test(e.code)?+e.code.at(-1):-1;
      if(i>=0)return e.repeat||command(i);
      if(session.key?.(e.code,e.repeat))return true;
      if(e.code==='Space'&&g.mode==='walk'&&!session.busy){
        if(e.repeat)return true;
        return command(0);
      }
      return false;
    }
    function tap(x,y){
      if(!session)return false;
      const handled=session.tap?.(x/innerWidth*2-1,1-y/innerHeight*2)??false;
      if(handled&&session)show(session.hud(),session.busy);
      return handled;
    }
    function objective(){
      if(!session||g.route||g.trial||g.service)return null;
      const q=session.goal;
      if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.z))return null;
      return {x:area.x+q.x,z:area.z+q.z,site:area,note:area.name,name:q.name||'当前任务'};
    }
    return {tick,tap,key,release,command,dispose,get active(){return !!session;},get objective(){return objective();},
      get busy(){return !!session?.busy;},get name(){return kind;},get session(){return session;}};
  }
  return {playfield,siteGames:games};
})());
