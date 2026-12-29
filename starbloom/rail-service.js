'use strict';
// A timetable is a monotone function of time. Stop and through trains meet
// the same slots on either side of a station, using one clock for both directions.
SB.passengerServices=function(){
  const patterns=new Map(),period=72,dwell=22;
  function pattern(line,forward){
    const id=line.id+'/'+Number(forward);
    if(patterns.has(id))return patterns.get(id);
    const v=21+line.number%6,brake=26,approach=brake*v*.5;
    const stops=(forward?line.stations:line.stations.slice().reverse()).map(({p,s},i)=>{
      const mark=(forward?s:line.length-s)+60;
      return {p,mark,i,mid:mark/v+i*(brake+dwell)};
    });
    const served=(o,k)=>o.i===0||o===stops.at(-1)||(k+o.i)%4!==1;
    // A passing service decelerates less, maintaining at least 20 km/h.
    function sample(time,k){
      let distance=time*v,velocity=v,stop=null,doors=0,remaining=0;
      for(const o of stops){
        const d=time-o.mid,delay=brake+dwell/2;
        if(d< -delay)break;
        if(d>delay){distance=o.mark+(d-(brake+dwell)*.5)*v;continue;}
        const sign=Math.sign(d),x=Math.abs(d);
        if(served(o,k)){
          const age=Math.max(0,x-dwell*.5);
          velocity=v*age/brake;
          distance=o.mark+sign*age*velocity*.5;
          if(!age){
            stop=o;remaining=dwell*.5-d;
            doors=SB.clamp(Math.min(d+dwell*.5,remaining)*.9,0,1);
          }
        }else{
          // The integral of this speed profile meets both timetable boundaries.
          // The short pass fits the same entry and exit as a scheduled stop.
          const slow=6.2,extent=Math.min(delay*.46,(approach-slow*delay)*2/(v-slow));
          const base=(approach-v*extent*.5)/(delay-extent*.5);
          const tail=Math.max(0,x+extent-delay);
          velocity=base+(v-base)*tail/extent;
          distance=o.mark+sign*(base*x+(v-base)*tail*tail/(2*extent));
        }
        break;
      }
      return {speed:velocity,dist:distance,stop,doors,remaining};
    }
    function timeAt(s){
      let t=s/v;
      for(const o of stops){
        if(s<o.mark-approach)break;
        if(s<=o.mark+approach)return o.mid+(s-o.mark)/Math.max(1,v)*2;
        t+=brake+dwell;
      }
      return t;
    }
    const run={id,v,stops,served,sample,timeAt,offset:null};
    patterns.set(id,run);return run;
  }
  function around(line,forward,s,clock){
    const run=pattern(line,forward),at=run.timeAt(forward?s:line.length-s);
    if(run.offset===null){
      const p=run.stops.find(o=>Math.abs((forward?s:line.length-s)-o.mark)<415);
      if(p){
        const k=run.served(p,0)?0:1;
        run.offset=p.mid-clock-k*period-(forward?17:31);
      }else run.offset=at-clock-(forward?9:-16);
    }
    const elapsed=clock+run.offset,nearest=Math.round((at-elapsed)/period);
    const services=[];
    for(let k=nearest-1;k<=nearest+1;k++){
      const time=elapsed+k*period,now=run.sample(time,k);
      if(now.dist< -92||now.dist>line.length+359)continue;
      const key=run.id+'/'+k;
      const motion=t=>run.sample(t+run.offset+k*period,k);
      services.push({...now,key,line,forward,k,motion,run});
    }
    return services;
  }
  function ticket(item){
    if(!item.run||!item.stop||item.doors<.72||item.remaining<1.15)return null;
    const from=item.stop.p,stops=item.run.stops;
    const next=stops.slice(item.stop.i+1).find(s=>item.run.served(s,item.k));
    if(!next)return null;
    const {line,trip,forward,remaining}=item;
    return {line,from,forward,to:next.p,stock:trip.trainId,remaining};
  }
  return {around,ticket};
};
