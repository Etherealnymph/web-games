'use strict';
// A selection has one geographical goal. Keep the actual platform, pier or
// threshold of each alternative explicit rather than routing through land.
SB.travelOptions=(()=>{
  const {earthGeo:G,waterways:W}=SB;
  function nearest(at,max=Infinity){
    let choice;
    for(const p of SB.railNetwork().adj.keys()){
      const d=G.range(at,p.gate);
      if(d<max){max=d;choice=p;}
    }
    return choice;
  }
  function air(world,p){
    if(world.mode==='plane'&&world.aircraft==='plane'&&!world.trial&&p.kind!=='air')return null;
    const a=world.feet,points=[a],strip=p.kind==='air'&&
      (world.mode==='plane'&&world.aircraft==='plane'||world.area?.kind==='air');
    if(strip){
      if(world.area?.kind==='air'&&(world.mode!=='plane'||['ready','roll','climb'].includes(world.airPhase)))
        points.push({x:SB.runway(world.area).x,z:world.area.z-159});
      const r=SB.runway(p);
      points.push({x:r.x,z:r.z+336},{x:r.x,z:r.z+150},{x:r.x,z:r.touch},{x:r.x,z:r.stop});
    }else points.push(p.gate||p);
    let length=0;
    for(let i=1;i<points.length;i++)length+=G.distance(points[i-1],points[i]);
    return {kind:'air',points,length,runway:strip};
  }
  function rail(world,p,layer){
    const area=p.gate||p;
    if(!world.station&&!['car','walk'].includes(world.mode))return null;
    const from=world.station||nearest(world.feet,p.lines||layer==='铁路'?Infinity:65000);
    const to=p.lines?p:nearest(area,layer==='铁路'?Infinity:60000);
    if(!from||!to||from===to)return null;
    const trip=SB.trainTrip(from,to);
    if(!trip)return null;
    if(!world.station){
      const road=world.preview(from);
      if(!road||road.blocked)return null;
      trip.access=road;
    }
    trip.origin=from;trip.stop=to;trip.gap=G.range(area,to.gate);
    return trip;
  }
  function boarding(world,p){
    const q=W.dock(p);
    if(!q)return null;
    let distance=Infinity,pier,byRoad,roadDistance=Infinity;
    const driving=world.mode==='car';
    // Prefer the current basin. Avoid starting a new flight to a quay
    // beside the destination and disguising the flight as a boat ride.
    for(const port of W.places){
      const d=G.distance(world.feet,port);
      if(d>28000||G.distance(port,q)<10)continue;
      const paved=driving&&port.quay?.walk&&port.station&&d<roadDistance;
      if(!paved&&d>=distance)continue;
      const reach=W.closest(port.x,port.z,12);
      if(q.edge&&reach?.edge.a.group!==q.edge.a.group)continue;
      if(!reach||reach.radius<12||!W.localWater(port.x,port.z,false))continue;
      if(paved){roadDistance=d;byRoad=port;}
      if(d<distance){distance=d;pier=port;}
    }
    // If the selected quay is itself the nearest boarding point, its
    // access road leads straight to the jetty. A detour to another basin
    // just to sail back here is not a useful transfer.
    if(!pier||p.quay&&G.distance(world.feet,p)<=distance)return null;
    if(byRoad){
      const road=world.preview(byRoad);
      if(road&&!road.blocked&&road.length<Math.max(1200,roadDistance*2.2)){
        const trip=W.route(byRoad,p);
        if(trip)return {...trip,pier:byRoad,access:road};
      }
    }
    const trip=W.route(pier,p);
    if(!trip)return null;
    trip.pier=pier;trip.access=air(world,pier);
    return trip;
  }
  return (world,p,layer='全部')=>{
    if(!p||!world||world.mode==='train'&&!world.station||G.distance(world.feet,p.gate||p)<1&&
      !(p.floorKey&&Math.abs(world.feet.y-p.y)>.4))return {};
    const out={};
    if(!p.floorKey&&!world.local?.inBuilding&&!['plane','ship'].includes(world.mode)&&(world.mode!=='boat'||world.harbour)){
      const r=world.preview(p);
      if(r&&r.length>=1)out.road=r;
    }
    if(world.local?.walkTo&&['walk','car'].includes(world.mode)){
      const dest=p.gate||p,site=world.area;
      if(site&&G.contains(site,dest.x,dest.z)){
        const points=world.local.walkTo(world.feet,dest);
        if(points?.length>1){
          const end=points.at(-1),gap=G.distance(end,dest);
          if(gap<=15)out.walk={kind:'walk',onFoot:true,points,end,gap,length:G.mileage(points)};
        }
      }
    }
    if(p.floorKey||world.local?.inBuilding)return out;
    const train=rail(world,p,layer);
    if(train)out.rail=train;
    const local=world.area?.monument&&['walk','car'].includes(world.mode)&&SB.boardTrip(world,world.area,p);
    if(local)out.water=local;
    else if(world.mode==='ship'||world.mode==='walk'&&world.shore){
      const trip=world.previewWater(p);
      if(trip?.length>.55)out.water=trip;
    }else if((p.water||layer==='水路')&&['walk','car'].includes(world.mode)){
      const trip=boarding(world,p);
      if(trip)out.water=trip;
    }
    const flight=air(world,p);
    if(flight)out.air=flight;
    return out;
  };
})();
