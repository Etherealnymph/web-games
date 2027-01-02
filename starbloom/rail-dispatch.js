'use strict';
// Native RailVista keeps its throttle, brake, doors, handling and scoring.
// The dispatcher supplies a stop plan, actual distances and the next turnout.
SB.railDispatch=function(route,t,saved,notify){
  const {clamp,earthGeo:G}=SB,net=SB.railNetwork();
  const calls=new Set(saved.calls||[]);
  let limits,turnout=null,lastKey='',next=1;
  const last=()=>route.marks.length-1;
  const at=i=>route.marks[clamp(i,0,last())];
  const required=i=>i===last()||!!at(i).reverse;
  const stops=i=>required(i)||calls.has(at(i).p.id);
  function schedule(){
    next=t.next;
    while(next<last()&&!stops(next))next++;
    lastKey='';
  }
  function reset(){
    schedule();
    const pts=route.points;
    limits=new Float32Array(pts.length);
    // With a long freight consist or rain, braking for a curve must start
    // well before the last 900 metres in the original speed adviser.
    const a=Math.max(.19,t.decel*.58);
    for(let i=pts.length-1,k=last();i>=0;i--){
      const p=pts[i];
      while(k>0&&Math.abs(at(k-1).s-p.s)<Math.abs(at(k).s-p.s))k--;
      const d=Math.abs(at(k).s-p.s),platform=at(k).p.halt?24:16.5;
      let v=Math.min(p.limit||97,d<210?platform:97);
      if(i+1<pts.length)v=Math.min(v,Math.sqrt(limits[i+1]**2+2*a*(pts[i+1].s-p.s)));
      limits[i]=v;
    }
  }
  function limit(d){
    const pts=route.points;
    let l=0,r=pts.length-1;
    while(r>l+1){const k=(l+r)>>1;if(pts[k].s<d)l=k;else r=k;}
    const f=clamp((d-pts[l].s)/(pts[r].s-pts[l].s),0,1);
    return Math.round(3.6*(limits[l]*(1-f)+limits[r]*f));
  }
  function request(i=t.next){
    if(i<t.next||i>last())return false;
    const p=at(i).p;
    if(required(i)){notify(p.name+(at(i).reverse?' · 折返换向，须停车':' · 本次终点'));return false;}
    if(calls.has(p.id)){
      calls.delete(p.id);notify('通过 '+p.name);
    }else{
      if(at(i).s-t.d<t.v*t.v/(2*Math.max(.18,t.decel*.83))+t.v*1.1){
        notify('制动距离不足，请选更远一站');return false;
      }
      calls.add(p.id);notify('已安排停靠 '+p.name+' · 再按取消');
    }
    schedule();return true;
  }
  function passed(){
    while(t.next<next&&t.d>=at(t.next).s){
      const m=at(t.next);
      notify('通过 '+m.p.name+(m.change?' · 接续 '+net.tracks.find(l=>l.id===m.change).name:
        ' · 下一停靠站 '+at(next).p.name),2200);
      t.next++;
    }
  }
  // Manual braking to a stand within the original 12-metre door tolerance
  // always constitutes a stop, even without an earlier request on the desk.
  function manualStop(){
    if(!t.everFast||t.open||t.auto||t.v>=.17)return;
    for(const k of [t.next,t.next-1]){
      if(k<=0||k>last()||Math.abs(t.d-at(k).s)>12)continue;
      if(k===next)return;
      calls.add(at(k).p.id);
      t.next=k;schedule();return;
    }
  }
  function junction(){
    const i=t.open?t.next-1:t.d-at(t.next-1).s<15?t.next-1:t.next;
    const m=at(i),approach=m.s-t.d;
    if(approach>5000||approach< -15||(!t.open&&t.v>0&&i===t.next&&approach<55))return null;
    const key=i+':'+t.open;
    if(key===lastKey)return turnout;
    lastKey=key;turnout=null;
    const incoming=i?at(i-1).p:null;
    const edges=net.adj.get(m.p);
    if(!edges||edges.length<2)return null;
    const ref=SB.sampleTrack(route,i?m.s-40:m.s+40);
    const choices=[];
    for(const {line,q} of edges){
      if(q===incoming)continue;
      const k=line.stations.findIndex(v=>v.p===m.p),j=line.stations.findIndex(v=>v.p===q);
      const s=line.stations[k].s,sign=Math.sign(j-k);
      const point=u=>SB.sampleTrack(line.trips[0],s+u*sign);
      const ahead=point(30).bearing+(sign<0?Math.PI:0);
      const angle=point(425).bearing+(sign<0?Math.PI:0)-ref.bearing;
      const reverse=Math.cos(ahead-ref.bearing)<0;
      if(i>0&&!t.open&&reverse)continue;
      const dest=sign>0?line.b:line.a;
      choices.push({line,q,dest,reverse,delta:Math.atan2(Math.sin(angle),Math.cos(angle))});
    }
    if(choices.length<2)return null;
    choices.sort((a,b)=>b.delta-a.delta);
    const active=choices.findIndex(c=>c.q===at(i+1).p);
    // An approaching terminal stays a stop until a through path is chosen.
    turnout={choices,i,p:m.p,active};
    return turnout;
  }
  function choose(dir,index){
    const fork=junction();
    if(!fork){notify('接近分岔站或在站内时可以选择线路');return false;}
    const {choices,active,i,p}=fork;
    const n=index!=null?index:active<0?(dir<0?0:choices.length-1):(active+dir+choices.length)%choices.length;
    if(!choices[n])return false;
    const {line,dest,q}=choices[n];
    const prefix=[];
    if(i){
      const part=at(i).part;
      for(let j=0;j<part;j++)prefix.push(route.sections[j]);
      prefix.push([route.legs[part].line,p.id]);
    }
    prefix.push([line.id,dest.id]);
    const trip=SB.trainTrip(SB.stopById(route.from),dest,prefix);
    if(!trip||!trip.marks[i]||Math.abs(trip.marks[i].s-at(i).s)>.01){
      notify('这条线路无法接续当前行程');return false;
    }
    const d=t.d;
    Object.assign(route,trip);route.remaining=trip.length-d;
    reset();
    notify((dir<0?'向左选线':dir>0?'向右选线':'已选线路')+' · '+line.name+' 经 '+q.name+' 开往 '+dest.name);
    return true;
  }
  reset();
  return {reset,limit,stops,required,request,schedule,passed,manualStop,junction,choose,
    get next(){return next;},get goal(){return at(next);},
    save(){return [...calls].filter(id=>route.marks.some(m=>m.p.id===id));}};
};
