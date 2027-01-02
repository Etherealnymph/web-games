'use strict';
Object.assign(SB,(()=>{
  // v1 globe saves used 1024 drawing units per degree. Old district
  // centres let a local pose (or a waypoint on a campus) survive rescaling.
  // Coordinates and route lengths of the six pre-survey miniatures.
  // Preserve a marked destination exactly, even from a different province.
  const schools={
    uestc:[11556683,-3419938,288,299,309,[0,267],2559,[[0,253],[2.1,183.3],[34.4,97.8],[43.6,-30.1],[69.8,21.2],[61.7,67.5],[157.6,151.8],[111.9,205.8],[8.9,126],[-78.4,58],[-38,49.7],[8.3,26.3],[-5.3,29.5],[1.5,-52.7],[31.2,-126.3],[87,-148],[55.8,-220.7],[-43.3,-172.3],[-108.6,-219.8],[-117.8,-150.9],[-124.1,-72.3],[-115.8,70.8],[-136.5,93.1],[-124.7,173.5],[-111.6,185.4],[-95.3,218.3]]],
    zh1z:[12623766,-2478149,246,299,309,[0,259],1919,[[0,244.9],[0,213.2],[1.2,87.5],[4.1,11],[5.6,-118.4],[-17.9,-141.9],[-22.4,-190.4],[-62.1,-61],[72.5,54.4],[105.6,151.5],[60,87.5],[32.1,205.9],[-0.3,136.8],[-57.6,190.4]]],
    hust:[12722941,-3392562,335,211,221,[0,183],985,[[0,168.7],[2.2,157.3],[-3.1,117.7],[-15.7,97],[-51.4,97.1],[-20.3,117.9],[45.9,128.1],[74.5,121.4],[106,47.2],[220.9,42.5],[212.6,31.3],[176.7,69],[194.4,76.8],[176.9,79],[107.8,111.4],[72,147.9],[24.5,155.3]]],
    shahe:[11575408,-3411020,335,211,221,[0,166],1502,[[0,151.8],[-14.3,104.6],[-94.5,105.9],[-144,80],[-255.4,75.2],[-158.5,41.6],[-143.5,-12.2],[-147,-85],[-131.6,-144],[-49.8,-106.4],[-57.8,-55.1],[-85,5.2],[-36.4,67.5],[-7.2,34.3],[-21.8,-13.2],[36.8,-24.5],[73.7,-16.1],[47.7,70.7],[83.3,65.6],[52.8,107.9]]],
    yuquan:[13356753,-3365541,335,232,242,[0,117],1394,[[0,102.8],[-32.7,91],[-59.6,72.7],[-110.4,60.9],[-147.4,47.5],[-150.4,17.6],[-183.4,27.9],[-211.6,70.6],[-188.9,122.5],[-166.5,138.6],[-157.7,168.3],[-106.9,153.2],[-119,96.1],[-113.1,36.7],[-64.9,-16.4],[-93.4,-77],[-41.8,-171.6],[-17.8,-133.2],[-6.4,-80.7],[23,-54],[34.3,-34],[17.9,12.7],[-59.7,-8.8],[-36.4,20.3],[-29.2,83.1]]],
    zijingang:[13352861,-3370323,335,236,246,[0,207],2172,[[0,192.5],[-21,139.6],[-36.7,150],[-162.7,96.3],[-223.1,133.9],[-238.9,87.7],[-229,39],[-106.3,66.4],[-45.4,29.5],[-29.8,6],[-171.1,-6.3],[-211.1,-65.9],[-132,-98.5],[-98.5,-61.7],[-3.8,-48.9],[-5.4,-172.3],[63.3,-114.7],[59.2,-82.6],[104.4,-54.2],[157.6,-110.2],[163.5,-67],[210.5,-55.7],[177.7,-0.5],[104.5,-25.7],[135.7,15.9],[93.7,58.2],[147.6,116.1],[53.4,141.4]]]
  };
  function upgradeCampus(ground,projected){
    const {feet,earth:e,area}=ground,G=SB.earthGeo;
    if(e.campusVersion!=null||!G.index.get('uestc')?.campus?.axis)return;
    function pose(p,x,z,isTarget){
      const [cx,cz,rx,north,south,entry,,points]=schools[p.id];
      const u=x-(projected?cx:p.x),v=z-(projected?cz:p.z);
      if(Math.abs(u)>rx+3||v<-north-3||v>south+3)return;
      if(Math.hypot(u-entry[0],v-entry[1])<6)return p.gate;
      let best=Infinity,nearest=0;
      for(let i=0;i<points.length;i++){
        const d=Math.hypot(u-points[i][0],v-points[i][1]);
        if(d<best){best=d;nearest=i;}
      }
      if(isTarget&&best>1.1)return;
      return p.spots[nearest]||p.gate;
    }
    for(const t of [e.target,e.connection?.point])if(t&&Number.isFinite(t.x+t.z)){
      for(const id in schools){
        const q=pose(G.index.get(id),t.x,t.z,true);
        if(q){t.x=q.x;t.z=q.z;break;}
      }
    }
    const p=G.index.get(area);
    if(p?.campus&&schools[area]&&['tour','car','walk'].includes(e.mode)){
      const q=pose(p,feet[0],feet[2],false);
      if(q){
        const at=e.mode==='tour'?p.gate:q;
        feet[0]=at.x;feet[2]=at.z;feet[1]=0;
        if(e.mode==='tour'&&Number.isFinite(e.tour)&&e.tour>=0&&e.tour<=30000)
          e.tour=e.tour/schools[area][6]*(p.campus.motion.length||schools[area][6]);
      }
    }
    e.campusVersion=1;
  }
  let legacy;
  function upgrade(ground){
    const {feet,earth:e,area}=ground,G=SB.earthGeo;
    if(e.globe!=null||Math.abs(feet[0])>184320||Math.abs(feet[2])>92160)return;
    legacy??=JSON.parse(new TextDecoder().decode(SB.inflate(Uint8Array.from(atob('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'),c=>c.charCodeAt(0)))));
    function translate(x,z,place){
      if(!place)place=G.places.find(p=>{
        const q=legacy[p.order];
        return q&&Math.abs(x-q[0])<=p.rx&&z-q[1]>=-p.north&&z-q[1]<=p.south;
      });
      const q=place&&legacy[place.order];
      if(q)return {x:place.x+x-q[0],z:place.z+z-q[1]};
      return G.project(x/1024,-z/1024);
    }
    let pos=translate(feet[0],feet[2],G.index.get(area));
    for(const obj of [e.target,e.connection?.point]){
      if(obj&&Number.isFinite(obj.x+obj.z))Object.assign(obj,translate(obj.x,obj.z));
    }
    if(e.mode==='train'&&e.rail&&Number.isFinite(e.rail.distance)&&e.rail.distance>=0){
      const a=SB.stopById(e.rail.from),b=SB.stopById(e.target?.id);
      if(a?.lines&&b?.lines){
        const trip=SB.trainTrip(a,b);
        let at=0,best=Infinity;
        for(const m of (e.rail.open?trip.marks:trip.points)){
          const d=G.distance(m.p||m,pos);
          if(d<best){best=d;at=m.s;}
        }
        e.rail.distance=at;pos=SB.sampleTrack(trip,at);
      }
    }
    if(e.boarding)pos=SB.stopById(e.target?.id)?.quay?.walk||pos;
    if(e.mode==='ship'&&!SB.waterways.localWater(pos.x,pos.z,true)){
      const q=SB.waterways.closest(pos.x,pos.z,120000);
      if(q)pos=q;
    }
    feet[0]=pos.x;feet[2]=pos.z;e.globe=2;
  }
  // Validate a complete snapshot before changing the live world.
  function readJourney(text,systems){
    const state=JSON.parse(text);
    const check=ok=>{if(!ok)throw Error('存档格式不正确或版本不兼容');};
    const number=(n,limit=2e11)=>Number.isFinite(n)&&Math.abs(n)<=limit;
    const vector=(v,len=3)=>Array.isArray(v)&&v.length===len&&v.every(x=>number(x));
    const body=id=>systems.items.find(o=>o.id===id);
    check(state?.format==='starbloom-journey'&&state.version===1);
    check(vector(state.pos)&&vector(state.angles,2)&&Math.abs(state.angles[1])<=Math.PI/2+.01);
    check(vector(state.clocks)&&state.clocks.every(x=>x>=0&&x<1e10));
    if(state.utc!==undefined)check(number(state.utc,24)&&state.utc>=0);
    check(Number.isInteger(state.weather)&&Math.abs(state.weather)<=2147483648);
    check(['jade','peach','night'].includes(state.avatar));
    check(!state.anchor||body(state.anchor));
    if(state.crew!=null)check(!state.ground&&!state.anchor&&SB.validCrew(state.crew));
    if(state.cleared!==undefined)check(Array.isArray(state.cleared)&&state.cleared.length<=SB.earthPlaces.length&&state.cleared.every(id=>SB.earthIndex.has(id)));
    if(state.liberated!==undefined)check(Array.isArray(state.liberated)&&state.liberated.length<=SB.models.cities.length&&state.liberated.every(id=>SB.earthIndex.get(id)?.city));
    if(state.records!==undefined){
      check(state.records&&typeof state.records==='object'&&!Array.isArray(state.records));
      for(const [id,time] of Object.entries(state.records))
        check(/^[\w-]+-\d+$/.test(id)&&SB.earthIndex.has(id.slice(0,id.lastIndexOf('-')))&&number(time,1e10)&&time>0);
    }
    if(state.journal!==undefined){
      const log=state.journal;
      check(log&&typeof log==='object'&&!Array.isArray(log)&&Object.keys(log).length<=SB.earthPlaces.length+SB.railNetwork().halts.length);
      for(const [id,record] of Object.entries(log)){
        check(SB.stopById(id)&&record&&typeof record==='object'&&!Array.isArray(record));
        for(const [name,n] of Object.entries(record)){
          if(['dockings','manualDocks','inspection'].includes(name)){
            check(['jiuquan','rift'].includes(id)&&Number.isInteger(n)&&n>=0&&
              n<=(name==='inspection'?(id==='rift'?31:15):name==='manualDocks'?(record.dockings||0):1e9));
          }else if(name==='rooms'){
            const site=SB.earthIndex.get(id)?.campus;
            check(site&&Array.isArray(n)&&n.length<=1024&&new Set(n).size===n.length&&
              n.every(i=>Number.isInteger(i)&&i>=0&&(site.school?i<1024:site.entries?.some(a=>a[3]===i))));
          }else if(name==='plots'){
            check(Array.isArray(n)&&n.length<=32);
            const p=SB.earthIndex.get(id);
            for(const plot of n)check(vector(plot)&&number(plot[0],p.rx)&&number(plot[1],Math.max(p.north,p.south))&&
              Number.isInteger(plot[2])&&plot[2]>=0&&plot[2]<6);
          }else check(/^(wins|best|level|tokens|medals|stock|chapter|points|record|flag[0-9]{1,3})$/.test(name)&&number(n,1e10)&&n>=0);
        }
      }
    }
    if(state.ground){
      if(state.ground.area!==undefined)check(state.ground.id==='ocean'&&SB.earthIndex.has(state.ground.area));
      check(SB.canLand(body(state.ground.id))&&state.anchor===state.ground.id);
      const {feet,earth,id}=state.ground;
      check(vector(feet));
      if(earth){
        const projected=earth.globe===2;
        upgrade(state.ground);
        check(earth.globe===2);
        upgradeCampus(state.ground,projected);
        const {mode,air,bearing,target,first}=earth,G=SB.earthGeo;
        check(id==='ocean'&&number(feet[0],G.width/2)&&number(feet[2],G.pole)&&number(feet[1],3000));
        check(['walk','car','plane','boat','ship','train','tour'].includes(mode)&&number(air,2800)&&air>=0&&number(bearing)&&typeof first==='boolean');
        if(earth.passage){
          const {id,side,leave,pace,lift,board}=earth.passage,stop=SB.stopById(id);
          check(mode==='walk'&&!target&&stop?.lines&&[-1,1].includes(side)&&typeof leave==='boolean'&&
            [1,2,4].includes(pace)&&Math.hypot(stop.x-feet[0],stop.z-feet[2])<180);
          const a=SB.stationAccess(stop);
          check(feet[1]>=a.base-.55&&feet[1]<=a.top+.55);
          if(lift){
            const l=a.lifts.find(q=>q.s===lift.s),duration=(a.top-a.base)/3.6+.9;
            check(l&&typeof lift.down==='boolean'&&typeof lift.cancel==='boolean'&&
              number(lift.elapsed,duration+.85)&&lift.elapsed>=0);
            const q=a.point(l.u,l.v),t=SB.clamp((lift.elapsed-.42)/duration,0,1);
            const y=(a.top-a.base)*t*t*(3-2*t);
            check(Math.hypot(q.x-feet[0],q.z-feet[2])<.09&&Math.abs(feet[1]-(lift.down?a.top-y:a.base+y))<.09);
          }
          if(board){
            const to=SB.stopById(board.destination);
            check(!leave&&to?.lines&&SB.trainTrip(stop,to,board.sections)&&
              typeof board.auto==='boolean'&&typeof board.passenger==='boolean'&&
              number(board.dwell,25)&&board.dwell>=0&&number(board.time,1.36)&&board.time>=0);
            for(const [k,n] of [['stock',40],['weather',12],['view',12]])
              check(Number.isInteger(board[k])&&board[k]>=0&&board[k]<n);
            if(board.seat!==undefined)check(Number.isInteger(board.seat)&&board.seat>=0&&board.seat<60);
            check(Array.isArray(board.calls)&&board.calls.length<=258&&board.calls.every(k=>!!SB.stopById(k)?.lines));
          }
        }
        if(earth.fixed!=null)check(mode==='plane'&&typeof earth.fixed==='boolean');
        if(earth.runway!=null)check(mode==='plane'&&G.index.get(earth.runway)?.kind==='air');
        if(earth.trial){
          const {i,t,index}=earth.trial;
          check(!target&&['car','plane'].includes(mode)&&Number.isInteger(i)&&i>=1&&i<=100&&
            Number.isInteger(index)&&index>=0&&index<10&&number(t,1e10)&&t>=0);
          const r=earth.trial.rings;
          if(r!==undefined){
            check(mode==='plane'&&r&&number(r.charge,100)&&r.charge>=0&&
              [r.combo,r.longest,r.perfect].every(v=>Number.isInteger(v)&&v>=0&&v<i)&&
              r.combo<=r.longest&&r.longest<=r.perfect);
          }
        }
        if(mode==='tour'){
          const p=G.at(feet[0],feet[2]);
          check((p?.campus||p?.scroll)&&p.id===target?.id&&number(earth.tour,30000)&&earth.tour>=0);
          if(earth.cloudStop!==undefined)check(p.painting?.stops.some(q=>q[0]===earth.cloudStop)||
            p.campus?.spots.some((_,i)=>p.id+'-'+i===earth.cloudStop));
          if(earth.rideRate!==undefined)check(p.campus&&[.5,1,1.5,2,50,80].includes(earth.rideRate));
          if(earth.cab!==undefined)check(p.campus&&(earth.cab===0||earth.cab===1));
        }
        if(mode==='train'){
          const from=SB.stopById(earth.rail?.from),to=SB.stopById(target?.id);
          check(from?.lines&&to?.lines);
          const trip=SB.trainTrip(from,to,earth.rail.sections);
          const calls=earth.rail.calls;
          if(calls!==undefined)check(Array.isArray(calls)&&calls.length<=258&&calls.every(id=>!!SB.stopById(id)?.lines));
          check(trip&&number(earth.rail.distance,trip.length)&&earth.rail.distance>=0);
          const rail=earth.rail;
          for(const [k,n] of [['stock',40],['weather',12],['view',12]])
            if(rail[k]!==undefined)check(Number.isInteger(rail[k])&&rail[k]>=0&&rail[k]<n);
          if(rail.seat!==undefined)check(Number.isInteger(rail.seat)&&rail.seat>=0&&rail.seat<60);
          if(rail.rate!==undefined)check([.5,1,2,4,8,16,64,256,1024].includes(rail.rate));
          for(const k of ['open','walking'])if(rail[k]!==undefined)check(typeof rail[k]==='boolean');
          const at=SB.sampleTrack(trip,earth.rail.distance);
          check(Math.hypot(at.x-feet[0],at.z-feet[2])<1);
        }
        if(earth.sailingTo!==undefined){
          const stop=SB.stopById(target?.id),next=earth.sailingTo;
          check(mode==='ship'&&stop?.circuit&&Number.isInteger(next)&&next>0&&
            next<stop.landing.path.length&&G.at(feet[0],feet[2])===stop.landing.p);
        }
        const link=earth.connection;
        if(earth.onFoot!==undefined)check(earth.onFoot===true&&mode==='walk'&&target&&
          G.at(feet[0],feet[2])?.campus&&G.at(target.x,target.z)===G.at(feet[0],feet[2]));
        if(target?.floorKey!=null)check(earth.onFoot&&G.at(target.x,target.z)?.campus?.school&&
          typeof target.floorKey==='string'&&/^\d{1,10}\/\d{1,2}\/\d{1,4}$/.test(target.floorKey));
        if(earth.boarding!==undefined){
          const to=SB.stopById(target?.id),pier=to?.quay||to?.landing;
          check(earth.boarding===true&&mode==='walk'&&pier?.walk&&
            Math.hypot(pier.walk.x-feet[0],pier.walk.z-feet[2])<=pier.d+8);
        }
        if(link!=null){
          const stop=SB.stopById(link.id);
          check(!!target&&((link.kind==='rail'&&mode==='car'&&!!stop?.lines)||
            (link.kind==='water'&&(mode==='plane'||(mode==='car'||earth.boarding)&&(SB.stopById(target.id)?.quay?.walk||SB.stopById(target.id)?.landing?.walk))&&(!!stop?.water||
              number(link.point?.x,G.width/2)&&number(link.point?.z,G.pole)))));
        }
        check(!target||(typeof target==='object'&&(target.id?!!SB.stopById(target.id):
          ['walk','car','plane','ship'].includes(mode)&&number(target.x,G.width/2)&&number(target.z,G.pole))));
      }else check(feet.every(x=>number(x,state.ground.area?5000:100)));
    }
    for(const site of [state.bridge,state.palace]){
      if(!site)continue;
      check(vector(site.p)&&vector(site.q,4)&&Math.abs(Math.hypot(...site.q)-1)<.001);
    }
    if(state.palace)check([0,1,2].includes(state.palace.index));
    const plots=state.buildings;
    check(plots&&typeof plots==='object'&&!Array.isArray(plots));
    for(const [id,list] of Object.entries(plots)){
      check(SB.canLand(body(id))&&Array.isArray(list)&&list.length<=100);
      const tiles=new Map();
      for(const place of list){
        check(place&&typeof place.type==='string'&&Object.hasOwn(SB.plans,place.type));
        check(place.angle===undefined||number(place.angle));
        check(number(place.x,100)&&number(place.z,100));
        if(SB.infrastructure[place.type]){
          const key=place.x+','+place.z;
          check(id!=='ocean'&&place.x%6===0&&place.z%6===0);
          check(place.type==='bridge'?tiles.get(key)==='river'&&[0,Math.PI/2].includes(place.angle):!tiles.has(key));
          tiles.set(key,place.type);
        }
      }
    }
    return state;
  }
  function downloadJourney(data){
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.download='Star-Sea-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
    a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  return {readJourney,downloadJourney};
})());
