'use strict';
// RailVista driver stand. The printed plates, GL dials, throttle geometry,
// keyboard repeats, notches, brake, traction and interlocks are upstream code.
// This adapter routes its page-level commands into the live Earth viewport.
Object.assign(SB,(()=>{
  function installRailDesk(world,actions,toast){
    const $=id=>document.getElementById(id),ui=$('ui'),canvas=$('sky');
    const text=(id,msg)=>{const el=$(id);if(el.textContent!==String(msg))el.textContent=msg;};
    let api,stand,inputs,aid,fire,group,t,view,journey,second=0;
    let solarRate=60,updateSchedule=null;
    const sound={
      event:name=>SB.soundBed?.rail?.event(name),
      hit:(...x)=>SB.soundBed?.rail?.hit(...x),
      horn:(value,trip)=>{
        if(value&&!config.sound)actions.sound();
        SB.soundBed?.horn(value,trip);
      }
    };
    const notify=(msg,duration)=>stand?.panel.hidden?toast(msg,duration):stand.notice(msg,duration);
    function dismiss(){
      if(!group)return;
      updateSchedule=null;
      for(const b of group.querySelectorAll('.flyout'))b.hidden=true;
    }
    function invalidate(){if(stand)stand.scheduled=0;}
    function unhold(){
      if(!inputs)return;
      for(const id of [...inputs.held.keys()])inputs.release(id);
      stand.cancel();
    }
    function stop(){
      unhold();dismiss();
      if(!group)return;
      stand.reset();group.hidden=true;stand.panel.hidden=true;
      if(stand.scene){api.Forge.dispose(stand.scene);stand.scene=stand.l=null;}
      ui.removeAttribute('data-cab');ui.removeAttribute('data-train');
      t=journey=view=inputs=null;solarRate=60;
    }
    function state(){
      const held=inputs?.held||new Map();
      return {rate:journey.rate,actualRate:journey.rate,paused:inputs.paused,
        ring:!!SB.soundBed?.rail?.ringing,audio:config.sound,key:held.has('Space')?'horn':
          held.has('KeyW')||held.has('ArrowUp')?'more':held.has('KeyS')||held.has('ArrowDown')?'less':''};
    }
    function change(fn){
      if(!inputs)return;
      const was=t.auto;fn();
      if(inputs&&t.auto!==was)world()?.acceptDesk();
      invalidate();
    }
    function popup(id){
      const show=$(id).hidden;
      dismiss();
      if(show)$(id).hidden=false;
      invalidate();return show;
    }
    function button(parent,name,click){
      const btn=document.createElement('button');btn.type='button';btn.textContent=name;
      btn.onclick=()=>{btn.blur();click();};$(parent).append(btn);return btn;
    }
    function setView(i){
      view.director=false;journey.camera(i);invalidate();dismiss();
    }
    function stops(repaint=false){
      if(!repaint&&!popup('railInfo'))return;
      const r=world().route;
      text('railInfoTitle','沿线站序 · '+r.name);
      const dispatch=journey.dispatch;
      const rows=$('railRows'),panel=rows.parentElement;
      const y=panel.scrollTop,focused=rows.contains(document.activeElement)?document.activeElement.dataset.stop:null;
      rows.replaceChildren();
      const labels=[],next=t.next,open=t.open;
      let refresh=0;
      // Touch only the changing text between stations. Rebuilding every
      // frame would lose focus and interrupt scrolling through long routes.
      updateSchedule=now=>{
        if(next!==t.next||open!==t.open){stops(true);return;}
        if(now<refresh)return;
        refresh=now+250;
        for(const {label,prefix,m,suffix} of labels){
          const value=prefix+SB.earthGeo.metres(Math.max(0,m.s-t.d))+suffix;
          if(label.textContent!==value)label.textContent=value;
        }
      };
      for(const [i,m] of r.marks.entries()){
        const node=document.createElement('div');
        node.className=i<t.next-1?'passed':i===t.next-1?'current':'';
        node.textContent=(i+1)+'　'+m.p.name;
        const label=document.createElement('span');
        const line=m.change&&SB.railNetwork().tracks.find(l=>l.id===m.change);
        const prefix=line?line.name+' · ':'';
        if(i<t.next)label.textContent=prefix+(i<t.next-1?'已过站':t.open?'停靠':!i||dispatch.stops(i)?'已发车':'已通过');
        else labels.push({m,label,prefix,suffix:dispatch.required(i)?m.reverse?' · 换向':' · 终点':''});
        node.append(label);rows.append(node);
        if(i>=t.next&&!dispatch.required(i)){
          const btn=document.createElement('button'),enabled=dispatch.stops(i);
          btn.type='button';btn.textContent=enabled?'停靠':'通过';btn.dataset.stop=String(i);
          btn.title=enabled?'点击改为通过':'点击安排停靠';
          btn.setAttribute('aria-pressed',String(enabled));
          btn.setAttribute('aria-label',m.p.name+(enabled?'取消停靠':'安排停靠'));
          btn.onclick=()=>{
            if(!dispatch.request(i))return;
            stops(true);
            invalidate();signals();
          };
          node.append(btn);
        }
      }
      updateSchedule(performance.now());
      if(repaint){
        if(focused)rows.querySelector('[data-stop="'+focused+'"]')?.focus({preventScroll:true});
        panel.scrollTop=y;
      }else rows.querySelector('.current')?.scrollIntoView({block:'nearest'});
    }
    let signalKey='';
    function switchLine(dir,index){
      if(!journey.changeLine(dir,index))return;
      invalidate();signals();
      if(updateSchedule)stops(true);
    }
    function request(){
      journey.dispatch.request();invalidate();signals();
      if(updateSchedule)stops(true);
    }
    function signals(){
      const box=$('dispatcher'),dispatch=journey.dispatch;
      if(updateSchedule)updateSchedule(performance.now());
      box.hidden=journey.walking||ui.classList.contains('clean')||!!group.querySelector('.flyout:not([hidden])');
      if(box.hidden)return;
      const fork=dispatch.junction(),line=fork?.choices[fork.active]?.line.id;
      const key=[t.next,world().route.name,fork?.p.id,line,dispatch.stops(t.next),t.open,view.effective===2].join('|');
      if(key===signalKey)return;
      signalKey=key;
      const scheduled=dispatch.stops(t.next);
      const q=$('railRequest'),m=world().route.marks[t.next];
      q.hidden=!m||dispatch.required(t.next);
      if(!q.hidden){
        q.setAttribute('aria-pressed',String(scheduled));
        q.textContent=(scheduled?'取消停靠 ':'停靠 ')+m.p.name;
        q.title='申请或取消前方站停车'+(view.effective===2?' · 客室可按 L 查看站序':' · N');
      }
      const choices=$('railChoices');
      const title=$('forkTitle');
      choices.replaceChildren(title);
      choices.hidden=!fork;
      if(!fork)return;
      text('forkTitle',fork.p.name+'选线  ← →');
      for(const [i,c] of fork.choices.entries()){
        const arrow=c.reverse?'↶':c.delta>.08?'↖':c.delta<-.08?'↗':'↑';
        const b=button('railChoices',arrow+' '+c.q.name.replace(/站$/,''),()=>switchLine(0,i));
        b.title=c.line.name+' · 开往 '+c.dest.name;
        b.setAttribute('aria-pressed',String(i===fork.active));
      }
    }
    function other(key){
      const g=world();
      switch(key){
        case 'dismiss':dismiss();break;
        case 'plan':dismiss();actions.earth();break;
        case 'aide':popup('assistance');break;
        case 'boiler':if(t.steam)popup('boilerPanel');else notify('蒸汽机车可用司炉台');break;
        case 'stoke':case 'fireman':case 'vent':case 'fill':notify(t.operateBoiler(key));break;
        case 'sky':popup('trainWeather');$('timeScale').value=String(solarRate);break;
        case 'outside':setView(view.view===1?0:1);break;
        case 'views':popup('views');break;
        case 'journal':case 'journey':stops();break;
        case 'platform':dismiss();g.stroll();break;
        case 'rate':journey.pace(true);break;
        case 'director':view.director=!view.director;dismiss();break;
        case 'pause':inputs.paused=!inputs.paused;unhold();notify(inputs.paused?'行车已暂停 · P 继续':'继续行车');break;
        case 'desk':stand.cancel();view.atDesk=!stand.page;stand.page=view.atDesk?1:0;dismiss();break;
        case 'clean':case 'settings':case 'photo':case 'expand':case 'audio':
          dismiss();actions[({audio:'sound',expand:'full'})[key]||key]();break;
        case 'help':
          popup('railInfo');text('railInfoTitle','云岫列车 · 驾驶指南');
          text('railRows','自动行车默认通过中间站，终点和折返站会停车。\n驾驶时按 N 预约下一站，再按取消。按 L 打开站序，点「通过」改为「停靠」。接近分岔站时按 ← / → 选线。\nW / S 逐档牵引和制动，也可直接拖动手柄。X 惰行，V 常用制动，B 急停或解除，A 自动行车或接管。\n行驶时 E 定速，O 操作车门，空格鸣笛。停车开门后按 E 下到站台，F4 站台散步。\n1–0、Q、U 切换机位，C 驾驶室，D 导演。客室内 N 换座，Shift + N 换侧，Shift + E 定速。\nF2 行车仪，F3 蒸汽司炉，J 设备，G 倍速，P 暂停。\nR 或 T 打开地球图，Shift + T 天气，Shift + L 升空。');
          break;
      }
    }
    function run(key,btn){
      if(!inputs)return;
      if(key!=='dismiss')stand.flash(key);
      if(key==='drive'&&journey.ended){actions.drive();return;}
      change(()=>inputs.action(key,btn));
    }
    function mount(){
      api=SB.railVista();
      group=document.createElement('div');group.id='trainDesk';
      group.innerHTML=api.driverMarkup+'<aside id="railInfo" class="flyout" hidden><div class="split"><strong id="railInfoTitle"></strong><button data-do="dismiss" aria-label="关闭">×</button></div><div id="railRows"></div></aside>';
      group.insertAdjacentHTML('beforeend','<section id="dispatcher" aria-label="停站与选线"><div><button type="button" id="railSchedule">站序 L</button><button type="button" id="railRequest"></button></div><div id="railChoices"><span id="forkTitle"></span></div></section>');
      ui.append(group);
      $('railSchedule').onclick=()=>{stops();signals();};
      $('railRequest').onclick=request;
      for(const el of group.querySelectorAll('button[data-icon=close]'))el.textContent='×';
      for(const el of group.querySelectorAll('[data-do]'))el.onclick=()=>{el.blur();run(el.dataset.do);};
      for(const el of group.querySelectorAll('[data-hour]'))el.onclick=()=>{SB.solar.hour=Number(el.dataset.hour);};
      $('hour').oninput=e=>{SB.solar.hour=Number(e.target.value)/60;};
      $('timeScale').onchange=e=>{solarRate=Number(e.target.value);};
      for(const [i,w] of api.Rail.weather.entries())button('weatherGrid',w,()=>{t.setWeather(i);journey.dispatch.reset();notify(w);});
      for(const [i,v] of api.Rail.cameras.entries())button('viewGrid',v,()=>setView(i));
      stand=new api.DriverStand({show:v=>!v.walk&&!v.director&&!ui.classList.contains('clean'),
        status:state,invalidate,operate:run,dismiss,
        power:n=>change(()=>inputs.power(n)),press:(...args)=>change(()=>inputs.press(...args)),
        release:id=>inputs?.release(id)});
      aid=new api.DrivingAid();fire=new api.SteamDesk();
      const apply=n=>change(()=>aid.apply(t,n,p=>inputs.power(p)));
      aid.slider.oninput=()=>apply(null);
      aid.buttons.forEach((b,i)=>b.onclick=()=>apply(i));
    }
    function prepare(trip,lens){
      if(!group)mount();
      if(t!==trip){
        if(t)stop();
        journey=world()?.railway;
        if(!journey||journey.trip!==trip)return 0;
        t=trip;view=lens;signalKey='';group.hidden=false;ui.dataset.train='on';
        inputs=api.driveInputs(t,view,{notify,sound,invalidate,anyDialog:()=>!!document.querySelector('dialog[open]'),
          modalSound:()=>actions.sound(),other});
      }
      const visible=stand.active(view);
      stand.panel.hidden=!visible;
      ui.toggleAttribute('data-cab',visible);
      if(!visible&&(journey.walking||ui.classList.contains('clean')||$('railInfo').hidden))dismiss();
      signals();
      return visible?stand.prepare(t,lens,canvas):0;
    }
    function render(renderer,trip,lens){
      if(trip!==t||!lens.deckHeight)return;
      stand.render(renderer,t,lens,{lamps:SB.solar.night});
      if(performance.now()<second)return;
      second=performance.now()+100;
      fire.sync(t,view.cab,text);
      if(!aid.panel.hidden){
        const approaching=[...world().trackside.traffic.values()].find(m=>m.line===journey.section);
        aid.sync(t,api.Rail.trains[t.opposingId],text);
        text('meetTrain',approaching?'会车 · '+approaching.model.type.fullName+'　'+SB.earthGeo.metres(approaching.p.distanceTo(world().feet)):'本区间暂无对向列车');
      }
      if(!$('views').hidden){
        text('viewName','机位 · '+journey.view);
        text('routeReadout','沿线站序 · '+world().route.name);
        $('coachTools').hidden=view.effective!==2;
        $('coachTools').querySelectorAll('[data-do$=Row]').forEach(b=>b.hidden=t.seatMode!==2);
        [...$('viewGrid').children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===view.view)));
      }
      if(!$('trainWeather').hidden){
        text('skyClock',SB.solar.text);$('hour').value=String(Math.floor(SB.solar.hour*60));
        [...$('weatherGrid').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===t.weather)));
      }
    }
    function key(e){
      if(!inputs||world()?.railway!==journey)return false;
      const code=e.code;
      if(e.target.closest?.('#trainDesk button')&&['Space','Enter'].includes(code))return false;
      if(e.target.nodeName==='INPUT'||e.target.nodeName==='SELECT')return false;
      if(journey.walking){
        if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(code))return false;
        if(!e.repeat&&['F4','Enter','KeyC','Escape','KeyE'].includes(code))run('platform');
        else if(!e.repeat&&code==='KeyQ')view.walk.yaw+=Math.PI;
        else if(code==='KeyT')return false;
        return true;
      }
      if((code==='ArrowLeft'||code==='ArrowRight')&&journey.dispatch.junction()){
        if(!e.repeat)switchLine(code==='ArrowLeft'?-1:1);return true;
      }
      if(code==='KeyN'&&!e.shiftKey&&view.effective!==2){
        if(!e.repeat)request();return true;
      }
      if(code==='Escape'){
        if(ui.classList.contains('clean'))actions.clean();
        else if(group.querySelector('.flyout:not([hidden])'))dismiss();
        else if(view.director)view.director=false;
        else if(stand.page)run('desk');
        else if(inputs.paused)run('pause');
        else if(t.open)actions.train();
        else run('pause');
        return true;
      }
      if(code==='KeyE'&&t.open&&!e.shiftKey||code==='KeyT'&&!e.shiftKey||code==='KeyL'&&e.shiftKey)return false;
      if(/^Digit[0-9]$/.test(code)||code==='KeyQ'||code==='KeyU'){
        if(!e.repeat)setView(code==='KeyQ'?10:code==='KeyU'?11:(Number(code.slice(5))||10)-1);
        return true;
      }
      const alt=e.shiftKey&&({KeyT:'sky',KeyE:'holdSpeed',KeyN:'side',KeyK:'cabLight',
        ...(t.steam?{KeyF:'fireman',KeyC:'stoke',KeyV:'vent',KeyW:'fill'}:{})})[code];
      const coach=view.effective===2&&({KeyN:'seat',KeyE:'drape',KeyK:'reading',ArrowLeft:'prevRow',ArrowRight:'nextRow'})[code];
      const action=alt||coach||(code==='KeyC'?'outside':api.keyMap[code]);
      if(action){if(!e.repeat)run(action);return true;}
      if(api.binds[code]!==undefined){
        if(!e.repeat)change(()=>inputs.press(code,api.binds[code]));
        return true;
      }
      return code.startsWith('Shift')||code.startsWith('Arrow');
    }
    function tick(dt){
      if(!inputs)return dt;
      if(!inputs.paused)change(()=>inputs.repeat(performance.now()));
      return inputs.paused?0:dt;
    }
    return {prepare,render,key,tick,unhold,up:id=>inputs?.release(id),
      zoom:d=>{if(view)view.zoom=SB.clamp(view.zoom*Math.exp(d*.0012),.42,3);},
      get paused(){return !!inputs?.paused;},get timeRate(){return inputs?solarRate:60;},
      stop:trip=>{if(trip===t)stop();}};
  }
  return {installRailDesk};
})());
