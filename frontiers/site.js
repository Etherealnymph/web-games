'use strict';
(() => {
const {id,version,date}=document.documentElement.dataset,R=Frontiers;
const key='frontiers.resume.'+id,$=i=>document.getElementById(i);
const media=matchMedia('(prefers-color-scheme:dark)'),pref=Object.assign({theme:'auto',volume:.58,effects:true},R.read('frontiers.options',{}));
const shade=$('cover'),panel=shade.firstElementChild;
let game,raf,last,done=false,score=0,blocked=false,listeners=[];
function theme(){document.body.dataset.theme=pref.theme==='auto'?(media.matches?'dark':'light'):pref.theme}
media.addEventListener('change',theme);theme();
function main(){
  if(game){game.destroy();for(const f of listeners)f();listeners=[];cancelAnimationFrame(raf)}
  done=blocked=false;shade.hidden=true;score=0;$('score').textContent='0 分';
  game=new R.Match({
    root:$('board'),effects:()=>pref.effects,music:()=>pref.volume,
    score:n=>{$('score').textContent=n+' 分';score=n},
    end:(win,text)=>{
      done=true;
      show(win?'挑战成功':'本局结束','<p>'+text+'</p><p>得分 '+score+'</p>');
    },
    restore:check=>{const v=R.read(key,null);return check(v)?v:null},
    checkpoint:v=>{try{if(v)R.write(key,v);else localStorage.removeItem(key)}catch{}},
    on:(el,type,fn,opts)=>{
      const handler=e=>{if(!blocked&&!done)fn(e)};
      el.addEventListener(type,handler,opts);listeners.push(()=>el.removeEventListener(type,handler,opts));
    },
    frame(fn){
      last=performance.now();
      function step(t){if(!blocked&&!done)fn(Math.min(.1,(t-last)/1000));last=t;if(!done)raf=requestAnimationFrame(step)}
      raf=requestAnimationFrame(step);
    }
  },id,'../');
}
function show(title,body){
  blocked=true;game.pause(true);
  panel.innerHTML='<h2>'+title+'</h2>'+body+'<footer>'+
  (game.s&&!done?'<button data-select>返回备战</button>':'')+'<button data-next>'+(done?(game.s?.duel?'同局再战':'再来一局'):game.s?'继续游戏':'返回')+'</button></footer>';
  shade.hidden=false;panel.focus();
}
function close(){
  if(done){
    const race=game.s?.duel;
    main();
    if(race)game.invite(race.code,race.goal);
    return;
  }
  shade.hidden=true;blocked=false;last=performance.now();game.pause(false);
}
function pause(){if(!blocked)show('已暂停','<p>'+R.schemas[id].name+'　·　'+score+' 分</p><p>继续本局，或返回备战页保留进度。</p>')}
function settings(){
 show('设置','<label>背景音乐<input type="range" value="'+pref.volume+'" min="0" max="1" step="0.05" data-vol></label>'+
  '<label>战斗音效<input type="checkbox" data-fx '+(pref.effects?'checked':'')+'></label>'+
  '<label>主题<select data-theme><option value="auto">跟随系统</option><option value="light">日间</option><option value="dark">夜间</option></select></label>'+
  '<small>版本号 '+version+'　更新日期 '+date+'<br><a target="_blank" rel="noopener" href="https://etherealnymph.github.io/web-projects/index.html">作者 Etherealnymph ↗</a></small>'+
  '<p><button data-check>检查更新</button></p><span role="status" id="state"></span>');
 panel.querySelector('select').value=pref.theme;
}
async function update(b){
 const state=$('state'),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 const domain='https://etherealnymph.github.io/web-games/';
 const url=location.protocol==='file:'?domain+'frontiers/release.json':'../frontiers/release.json';
 b.disabled=true;b.textContent='检查更新';state.textContent='正在检查…';
 try{
   const res=await fetch(url,{signal:controller.signal,cache:'no-store'});
   if(!res.ok)throw Error();
   const v=await res.json();
   if(!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v.version)||!/^\d{4}-\d\d-\d\d$/.test(v.date)||isNaN(Date.parse(v.date)))throw Error();
   const num=x=>x.split('.').reduce((n,s)=>n*10000+Number(s),0);
   if(num(v.version)<=num(version)){state.textContent='已是最新版本';return}
   state.textContent='发现新版 '+v.version+' · '+v.date+' '+String(v.notes||'')+' ';
   const a=document.createElement('a');a.target='_blank';a.rel='noopener';a.href=domain+id+'/index.html';a.textContent='前往更新';state.append(a);
 }catch{state.textContent='检查失败，请联网后重试。';b.textContent='重试'}
 finally{clearTimeout(timer);b.disabled=false}
}
panel.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-check'))update(b);
 if(b.hasAttribute('data-next'))close();
 if(b.hasAttribute('data-select'))main();
});
panel.addEventListener('input',e=>{
 if(e.target.hasAttribute('data-theme')){pref.theme=e.target.value;theme()}
 if(e.target.hasAttribute('data-vol'))pref.volume=+e.target.value;
 if(e.target.hasAttribute('data-fx'))pref.effects=e.target.checked;
 game.mix.enable(pref.effects,pref.volume);R.write('frontiers.options',pref);
});
$('help').onclick=()=>show('玩法','<p>'+R.schemas[id].help+'</p>');
$('settings').onclick=settings;$('pause').onclick=pause;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat)blocked?close():pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.s)pause()});
window.addEventListener('pagehide',()=>{if(game.s)pause()});
main();
const invite=new URLSearchParams(location.search);
game.invite(invite.get('duel'),invite.get('goal'));
})();
