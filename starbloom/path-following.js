'use strict';
SB.cardinal=yaw=>['北','西北','西','西南','南','东南','东','东北'][(Math.round(yaw*4/Math.PI)%8+8)%8];
// Geometry shared by the driver, helmsman, map preview and turn indicator.
// Coordinates are East (+x), South (+z). Positive yaw is a left turn.
SB.followPath=(()=>{
  const {clamp}=SB,angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const direction=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
  const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function prepare(r){
    const water=r.kind==='water',pts=r.points;
    let limit=0;
    for(let i=pts.length-1;i>=0;i--){
      const n=pts[i+1],a=pts[i-1],p=pts[i];
      if(water)p.left=r.left[i];
      if(n)p.yaw=direction(p,n);
      if(!water)continue;
      if(n)limit=Math.min(37,Math.sqrt(limit*limit+14*length(p,n)));
      const river=SB.waterways.closest(p.x,p.z,55);
      if(river?.radius<=6)limit=Math.min(limit,10);
      if(n&&a){
        const delta=Math.abs(angle(p.yaw-direction(a,p)));
        if(delta>.09)limit=Math.min(limit,Math.max(2.25,10/(delta+.055)));
      }
      p.limit=limit;
    }
    return r;
  }
  function project(p,a,b){
    const x=b.x-a.x,z=b.z-a.z;
    const t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1),0,1);
    const u=p.x-a.x-t*x,v=p.z-a.z-t*z;
    return {d2:u*u+v*v,t,x:a.x+t*x,z:a.z+t*z};
  }
  function cursor(r,p){
    const pts=r.points;
    let i=Math.min(r.i,pts.length-1),hit=project(p,pts[i-1],pts[i]);
    // Progress is local, so self-crossings and nearby return tracks never
    // skip a leg or send the player to the other side of a hairpin.
    while(i+1<pts.length){
      const next=project(p,pts[i],pts[i+1]);
      // A fraction of a 145 km sea leg can exceed the turning radius.
      // Compare metres at the junction so a completed turn cannot loop
      // back towards the buoy while the next leg is already closer.
      const before=(1-hit.t)*(pts[i-1].left-pts[i].left);
      const after=next.t*(pts[i].left-pts[i+1].left);
      if(before>.001&&(after<.001||next.d2>=hit.d2-.0001))break;
      if(hit.t<.8&&hit.d2>100)break;
      i++;hit=next;
    }
    const left=pts[i].left+length(hit,pts[i]);
    r.i=i;r.remaining=left+Math.sqrt(hit.d2);
    return {i,hit,left,error:Math.sqrt(hit.d2),next:pts[i],pts};
  }
  function ahead(state,d){
    const {i,pts,left}=state,s=Math.max(0,left-d);
    let j=i;
    while(j+1<pts.length&&s<pts[j].left)j++;
    const a=pts[j-1],b=pts[j],t=clamp((a.left-s)/(a.left-b.left||1),0,1);
    return {x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),yaw:a.yaw};
  }
  function steer(r,p,bearing,speed){
    const water=r.kind==='water',q=cursor(r,p);
    const rem=length(p,r.end),next=q.next,final=q.i===q.pts.length-1;
    const aheadBy=r.local&&water?clamp(2.2+Math.abs(speed)*.235,2.2,6):water?clamp(4+Math.abs(speed)*.52,3,21):
      r.spot&&!r.via?clamp(1.73+Math.abs(speed)*.091,1.75,2.85):clamp(2.55+Math.abs(speed)*.32,2.4,15);
    const goal=ahead(q,aheadBy),delta=angle(direction(p,goal)-bearing);
    const gap=length(p,goal),toNext=Math.max(0,q.left-next.left);
    const vEnd=Math.sqrt((water?13.4:20)*toNext+next.limit**2);
    const vAngle=(water?12:10)/Math.max(.1,Math.abs(delta));
    // A cruise can end at its own departure point. Brake by the remaining
    // length of the route until the boat has turned into the final berth.
    const stop=Math.sqrt((water?12:17)*(water&&!final?q.left:rem));
    let target=Math.min(water?r.local?14:35:38,vAngle,Math.max(.88,vEnd),stop);
    if(Math.abs(delta)>.82||q.error>3.4)target=Math.min(target,water?4.1:3.3);
    if(!water&&q.error>1.15)target=Math.min(target,8);
    if(final&&rem<.6)target=Math.min(target,1.5);
    const curve=2*Math.sin(clamp(delta,-Math.PI/2,Math.PI/2))/Math.max(.18,gap);
    return {curve,delta,rem,target,final,goal,done:final&&rem<(water?.55:.1)};
  }
  function turn(r,feet,bearing){
    const pts=r.points,i=r.i,a=pts[i-1],p=pts[i]||r.end;
    const close=length(feet,p),local=angle(direction(feet,p)-bearing);
    let delta=0,at=close,first=0,sign=0;
    const water=r.kind==='water',range=water?110:68;
    for(let j=i;j<pts.length-1;j++){
      const q=pts[j],d=close+p.left-q.left;
      if(d>Math.max(320,range*4)||first&&d-at>range*.62)break;
      const dif=angle(direction(q,pts[j+1])-direction(pts[j-1],q));
      if(Math.abs(dif)<.012)continue;
      if(!first){at=d;sign=Math.sign(dif);first=j;}
      if(Math.sign(dif)!==sign){
        if(Math.abs(delta)>.28)break;
        at=d;sign=Math.sign(dif);delta=0;
      }
      delta+=dif;
      if(Math.abs(delta)>.83)break;
    }
    let instruction=water?'沿航道前进':'直行',d=close+p.left,dir=0;
    if(Math.abs(local)>1.85&&close>3){instruction=water?'转向航道':'调头';d=0;dir=local;}
    else if(d<6)instruction=water?'到达水域':'抵达';
    else if(Math.abs(delta)>.26){
      instruction=Math.abs(delta)>2.42?'调头':water?(delta>0?'左舵':'右舵'):(delta>0?'左转':'右转');
      d=at;dir=delta;
    }else if(r.via)instruction='进入街区';
    const point=at<range*.44&&dir?dir:local;
    const remaining=SB.earthGeo.lengthOf(r,feet);
    if(d>0&&!dir)d=remaining;
    return {instruction,d,delta:point,turn:dir,course:direction(feet,p),name:r.name,remaining};
  }
  return {prepare,cursor,ahead,steer,turn};
})();
