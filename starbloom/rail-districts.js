'use strict';
// Trackside tiles are owned by the Earth stream. They are identical for a
// pedestrian, an aircraft, a motorist and a passenger looking out of the window.
Object.assign(SB,(()=>{
  const {T,V,clamp,earthGeo:G}=SB;
  const wrap=(s,d)=>s-d*Math.floor(s/d);
  function railDistricts(scene,nature,roads,compact){
    const net=SB.railNetwork(),tiles=new Map(),traffic=new Map(),styles=new Map(),todo=[];
    const world=new T.Group();world.name='地球铁路 · 轨旁风景与运行列车';scene.add(world);
    let ax=Infinity,az=Infinity,near=[],clock=0,wait=0,enabled=false,serial=0;
    for(const [i,l] of net.tracks.entries())l.number=i;
    function template(line){
      const id=line.style||line.id;
      if(!styles.has(id)){
        const {Rail:R}=SB.railVista(),k=R.routes.findIndex(o=>o.id===id);
        const trip=new R.Trip({route:k,train:R.routes[k].featured,start:1,mode:0,weather:0});
        styles.set(id,trip);
      }
      return styles.get(id);
    }
    const timetable=SB.passengerServices();
    let released=null,lastPlayer=null;
    const platforms=new Map();
    // A player can watch the same consist remain beside the walkway after
    // leaving it. Reboarding before it departs retains the train type.
    // Hand the actual model across the ownership boundary. Wheels, body,
    // vestibules and door leaves keep their identity and world transforms.
    function reserve(key){
      const item=traffic.get(key);
      if(!item?.stop||item.speed>.02)return;
      traffic.delete(key);
      if(released?.key===key)released=null;
      item.model.root.removeFromParent();
      SB.railVista().Forge.dispose(item.group);wait=0;
      return item.model;
    }
    function spawn(spec,existing){
      const {RollingStock,AirAndSmoke}=SB.railVista(),source=template(spec.line);
      const group=new T.Group();group.name='过路列车 · '+spec.line.name;group.fog=scene.fog;
      const trip=Object.create(source);
      if(Number.isInteger(spec.stock)){
        trip.trainId=spec.stock;trip.train=SB.railVista().Rail.trains[spec.stock];
      }
      trip.track=Object.create(source.track);trip.open=false;trip.doors=0;trip.v=spec.speed;trip.power=.5;
      const survey=spec.line.trips[+!spec.forward];
      trip.stopAt=()=>trip.d;
      trip.track.point=(s,u,y)=>SB.railPoint(survey,s,u,y);
      const model=existing||new RollingStock.Train(group,trip,trip.trainId,false);
      if(existing){group.add(model.root);model.trip=trip;}
      model.lantern.visible=false;
      const exhaust=model.type.type==='steam'?AirAndSmoke(group,trip,model,'low'):null;
      world.add(group);
      traffic.set(spec.key,{...spec,model,trip,group,exhaust,last:clock});
    }
    // A turnout protects the rear of the train as well as the engine. On a
    // shared approach, the first service owns the block until its last coach
    // has cleared the branch. Parallel opposing traffic uses its own rail.
    function blocks(line,forward,dist,length){
      const out=[];
      for(const {p,s} of line.stations){
        if(p.lines.length<2)continue;
        const mark=forward?s:line.length-s;
        if(dist>=mark-364&&dist-length<=mark+364)out.push(p);
      }
      return out;
    }
    function conflict(a,b){
      if(a.line===b.line)return a.forward===b.forward&&Math.abs(a.dist-b.dist)<Math.max(a.length,b.length)+80;
      return a.blocks.some(p=>b.blocks.includes(p));
    }
    function handover(train,p){
      const line=train.section,forward=!train.survey.reverse,dist=train.anchor,start=clock;
      const i=line.stations.findIndex(o=>o.p===p);
      const next=line.stations[i+(forward?1:-1)]?.p;
      const motion=t=>{
        const age=Math.max(0,t-start),remaining=next?Math.max(0,22-age):22;
        const run=next?Math.max(0,age-22):0,v=Math.min(20,run*.83);
        return {speed:v,dist:dist+(run-.5*v/.83)*v,stop:remaining>0?{p}:null,
          doors:Math.min(1,remaining),remaining};
      };
      released={line,forward,dist,start,motion,stock:train.trip.trainId,next,key:'arrived/'+start,
        p:train.trip.track.point(train.trip.d,-2.57)};
      spawn({...released,...motion(clock)},train.releaseStock());
      wait=0;
    }
    function passenger(stop,feet){
      if(!stop||Math.abs(feet.y-SB.stationAccess(stop).top)>.54)return null;
      let best=null,cost=Infinity;
      for(const item of traffic.values()){
        if(item.stop?.p!==stop||item.speed>.02)continue;
        const offer=item===released||item.key===released?.key?
          item.next&&item.remaining>1.2&&{from:stop,line:item.line,to:item.next,forward:item.forward,stock:item.stock,remaining:item.remaining}:
          timetable.ticket(item);
        if(!offer)continue;
        const route=item.line.trips[+!item.forward],pos=SB.railPoint(route,item.dist-60,-6.5);
        const lateral=(feet.x-pos.x)*pos.cs+(feet.z-pos.z)*pos.sn;
        if(Math.abs(lateral)>8.28)continue;
        const weight=Math.abs(lateral)+.02*item.remaining;
        if(weight<cost){best={...offer,key:item.key};cost=weight;}
      }
      return best;
    }
    function platform(p){
      // Each boarding face has 224 metres of walkable deck. Build every
      // span on the survey: canopy, rails, tactile paving, seats and passengers
      // all follow the curve and grade instead of crossing it as one box.
      const {Rail:R,RailWay,Forge}=SB.railVista();
      const parent=new T.Group(),service=p.lines[0],survey=service.trips[0],trip=template(service);
      parent.name='站台 · '+p.name;parent.position.set(p.x,0,p.z);
      const line=Object.create(trip.track);
      const before=SB.sampleTrack(survey,p.at-23),after=SB.sampleTrack(survey,p.at+23);
      const clearance=Math.min(1.9,Math.abs(Math.sin((before.bearing-after.bearing)*.5))*4.5);
      const point=line.point=(s,side=0,y=0)=>{
        const v=SB.railPoint(survey,s+p.at,side+Math.sign(side)*clearance,y);
        v.x-=p.x;v.z-=p.z;return v;
      };
      line.station=()=>p.name.replace(/站$/,'');
      const c={line,trip,route:trip.route,d:-112,earthMarker:80,stationSpan:224,
        kind:'station',detail:true,fine:false,powered:true,snow:false,point,parent,
        random:R.rng(p.halt*133+service.number),blocks:new Forge.Scatter(),lights:new Forge.Scatter(),moving:[],
        neighbours:q=>service.stops[p.halt-q]+'    ←     →    '+service.stops[p.halt+q]};
      RailWay.platform(c);
      parent.userData.concourse=SB.stationHall(p,parent);
      c.blocks.bake(parent,false);c.lights.bake(parent,false,Forge.bulbs);
      platforms.set(p,parent);world.add(parent);
    }
    function stationRange(x,z,active){
      for(const [p,group] of platforms)if(!active||Math.hypot(p.x-x,p.z-z)>713){
        SB.railVista().Forge.dispose(group);platforms.delete(p);
      }
      if(!active)return;
      for(const p of net.platformsAt(x,z)){
        if(!platforms.has(p)&&Math.hypot(p.x-x,p.z-z)<644)platform(p);
      }
    }
    const lanes=new Map();
    function lanesNear(x,z){
      const visible=new Map();
      if(enabled)for(const e of roads.nearby(x,z,395)){
        const run=e.corridor||e;
        if(!['scenic','highway'].includes(e.kind)||run.length<92)continue;
        const d=SB.roadDistance2(e,x,z);
        if(d<(visible.get(run)??Infinity))visible.set(run,d);
      }
      const order=[...visible.keys()].sort((a,b)=>visible.get(a)-visible.get(b));
      const keep=new Set(order.slice(0,compact?3:6));
      for(const [e,item] of lanes)if(!keep.has(e)){
        SB.railVista().Forge.dispose(item.parent);lanes.delete(e);
      }
      for(const e of keep)if(!lanes.has(e)){
        const parent=new T.Group();parent.name='沿线车流';
        const cars=SB.railVista().Corridors.roadCars(parent);
        world.add(parent);lanes.set(e,{parent,cars,bends:laneBends(e)});
      }
    }
    const nearbyCars=[];
    function touches(u,v,sn,cs,r){
      const side=Math.max(0,Math.abs(u*cs-v*sn)-1.03);
      const end=Math.max(0,Math.abs(u*sn+v*cs)-2.29);
      return side*side+end*end<r*r;
    }
    function occupied(x,y,z,r){
      for(const car of nearbyCars){
        const p=car.position,u=x-p.x,v=z-p.z;
        if(Math.abs(u)>4+r||Math.abs(v)>4+r||Math.abs(y-p.y)>1.88)continue;
        if(touches(u,v,car.userData.sn,car.userData.cs,r))return true;
      }
      return false;
    }
    // The player has already advanced this frame. Check the other half of the
    // encounter too. A projection onto the lane alone misses the nose on a bend.
    function conflicts(car,feet,ped,bearing,x,y,z,yaw){
      if(Math.abs(feet.y-y)>1.88||Math.abs(feet.x-x)>10||Math.abs(feet.z-z)>10)return false;
      const p=car.position,dx=x-p.x,dz=z-p.z,turn=yaw-car.rotation.y;
      const da=Math.atan2(Math.sin(turn),Math.cos(turn));
      const n=Math.max(1,Math.ceil((Math.hypot(dx,dz)+Math.abs(da)*2.52)/.42));
      const a=1.15*Math.sin(bearing),b=1.15*Math.cos(bearing);
      for(let i=1;i<=n;i++){
        const f=i/n,u=feet.x-p.x-f*dx,v=feet.z-p.z-f*dz;
        const t=car.rotation.y+f*da,sn=Math.sin(t),cs=Math.cos(t);
        if(ped?touches(u,v,sn,cs,.39):
          touches(u+a,v+b,sn,cs,1.38)||touches(u-a,v-b,sn,cs,1.38))return true;
      }
      return false;
    }
    // Use the same distances across all the road segments between a pair
    // of stations. A junction is a bend, not a place to despawn the car.
    function laneBends(run){
      const turns=[];
      const path=run.route;
      if(!path)return turns;
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i];
        const ax=a.dx/a.length,az=a.dz/a.length,bx=b.dx/b.length,bz=b.dz/b.length;
        const cos=-ax*bx-az*bz;
        if(cos<0&&Math.abs(a.dx*b.dz-a.dz*b.dx)<.001)continue;
        turns.push({s:b.start,joint:b.a,cos,ax,az,bx,bz});
      }
      for(let i=0;i<turns.length;i++){
        const t=turns[i];
        t.reach=SB.bendReach(t.s-(turns[i-1]?.s||0),(turns[i+1]?.s??run.length)-t.s,t.cos,t.joint.radius);
      }
      return turns;
    }
    function projectMotorist(run,bends,p){
      let e=run;
      if(run.route){
        let closest=Infinity;
        for(const candidate of run.route){
          const d=SB.roadDistance2(candidate,p.x,p.z);
          if(d<closest){closest=d;e=candidate;}
        }
      }
      const u=e.dx/e.length,v=e.dz/e.length,dx=p.x-e.a.x,dz=p.z-e.a.z;
      const local=dx*u+dz*v;
      let at=local+(e.start||0),offset=dz*u-dx*v;
      // Project onto the rounded lane at a bend. The chord of a junction
      // can be several metres away and would make oncoming traffic brake
      // right on the player's path, even with the passing lane clear.
      if(Math.abs(offset)<25&&bends.some(b=>Math.abs(at-b.s)<b.reach+13)){
        for(let i=0;i<3;i++){
          const q=roadPose(run,bends,at),x=p.x-q.x,z=p.z-q.z;
          offset=z*q.ux-x*q.uz;
          at+=clamp(x*q.ux+z*q.uz,-5,5);
        }
      }
      return {at,offset,y:SB.waterways.deck(e,local)};
    }
    function roadPose(run,bends,m){
      const path=run.route;
      let i=0;
      if(path)while(i+1<path.length&&path[i+1].start<=m)i++;
      const e=path?path[i]:run,base=e.start||0,d=m-base;
      const h=SB.waterways.deck(e,d);
      const slope=(SB.waterways.deck(e,d+1)-SB.waterways.deck(e,d-1))*.5;
      const ux=e.dx/e.length,uz=e.dz/e.length;
      for(const {s,joint,reach,ax,az,bx,bz} of bends){
        if(Math.abs(m-s)>=reach)continue;
        const t=((m-s)/reach+1)*.5,f=1-t,dx=f*ax+t*bx,dz=f*az+t*bz;
        const len=Math.hypot(dx,dz);
        return {x:joint.x+reach*(t*t*bx-f*f*ax),z:joint.z+reach*(t*t*bz-f*f*az),
          ux:dx/len,uz:dz/len,h,slope};
      }
      return {x:e.a.x+ux*d,z:e.a.z+uz*d,ux,uz,h,slope};
    }
    function motorTraffic(feet,mode,dt,bearing){
      // Keep RailVista's road cars on the asphalt. Leave room to pass a
      // driver on the centre line, and queue behind a blocked lane.
      nearbyCars.length=0;
      const moving=mode==='car'||mode==='walk',ped=mode==='walk';
      for(const [run,{cars,bends}] of lanes){
        const {at,offset,y}=projectMotorist(run,bends,feet),d=run.length;
        const ground=moving&&Math.abs(offset)<9&&Math.abs(feet.y-y)<2;
        const span=Math.min(d,1440),start=clamp(at-span*.5,0,d-span);
        for(const [j,car] of cars.entries()){
          if(j>=2&&(d<=158||j>=4&&d<=269)){car.visible=false;continue;}
          const dir=j%2?1:-1,speed=dir>0?15:12,t=car.userData;
          if(t.m==null){
            t.m=start+wrap((clock-dt)*dir*speed+Math.floor(j/2)*span/3+(dir>0?53:11)-start,span);
            t.speed=speed;t.side=dir*2.63;car.visible=false;
          }
          const gap=(at-t.m)*dir;
          const stop=dir>0?d:0,entrance=(stop-t.m)*dir;
          const cross=(at-stop)*dir;
          // Signal a conflict earlier than the point where two lanes
          // overlap. A car waiting at the stop line needs passing space too.
          const approach=moving&&Math.abs(feet.y-y)<3&&Math.abs(offset)<46&&cross>-17&&cross<42;
          const yieldLane=approach?1-T.MathUtils.smoothstep(entrance,31,62):
            ground&&Math.abs(offset)<6.8?1-T.MathUtils.smoothstep(Math.abs(gap),22,69):0;
          const desired=dir*(2.63+1.06*yieldLane);
          let space=Infinity;
          // A driver that has yielded must not inch into the space the
          // player just made by reversing. Release after they clear the lane.
          if(ground&&gap>=0&&Math.abs(offset-desired)<(ped?1.73:3.61)){
            space=gap-(ped?4.6:6.8);
            if(t.held&&gap<10)space=0;
          }else t.held=false;
          if(space<=.05&&t.speed<1)t.held=true;
          if(approach&&Math.abs(offset)>1.05&&entrance>17)space=Math.min(space,entrance-21);
          for(let k=j%2;k<cars.length;k+=2){
            const front=(cars[k].userData.m-t.m)*dir;
            if(front>0)space=Math.min(space,front-7.1);
          }
          let goal=Math.min(speed,Math.sqrt(11*Math.max(0,space)));
          for(const b of bends){
            const range=Math.abs(b.s-t.m);
            if(b.cos>-.91&&range<28)goal=Math.min(goal,Math.sqrt(37+13*Math.max(0,range-9)));
          }
          t.speed=clamp(goal,t.speed-9*dt,t.speed+4.6*dt);
          const ds=Math.min(dt*t.speed,Math.max(0,space)),old=t.side;
          // A lateral move is tied to distance, including at low speed.
          const slide=clamp(desired-old,-.11*ds,.11*ds);
          t.side=old+slide;t.m+=dir*ds;
          if(t.m<start||t.m>=start+span){
            t.m=start+wrap(t.m-start,span);t.speed=speed;t.side=dir*2.63;car.visible=false;
          }
          const m=t.m;
          // Do not introduce a new vehicle right at a busy merge.
          // Vehicles already visible keep moving, yielding or waiting in their lane.
          if(m<9||m>d-9||!car.visible&&ground&&Math.abs(m-at)<29&&Math.abs(offset-t.side)<5.5){
            car.visible=false;continue;
          }
          const {x,z,ux,uz,h,slope}=roadPose(run,bends,m);
          const turn=ds>.001?slide/ds:0;
          const yaw=Math.atan2(-ux*dir+uz*turn,-uz*dir-ux*turn);
          const cx=x-t.side*uz,cz=z+t.side*ux;
          if(moving&&car.visible&&conflicts(car,feet,ped,bearing,cx,.069+h,cz,yaw)){
            t.m-=dir*ds;t.side=old;t.speed=0;t.held=true;
            nearbyCars.push(car);
            continue;
          }
          car.visible=true;
          car.position.set(cx,.069+h,cz);
          car.rotation.set(Math.atan(slope)*dir,yaw,0,'YXZ');
          t.cs=Math.cos(yaw);t.sn=Math.sin(yaw);
          if(moving&&Math.abs(m-at)<55&&Math.abs(offset)<55)nearbyCars.push(car);
        }
      }
    }
    const clearances=new Map();
    const keyAt=(i,j)=>i*1048576+j;
    function obstacle(tile,x,z,r,h){
      const item={x,z,r,h};
      const id=keyAt(Math.floor(x/32),Math.floor(z/32));
      if(!clearances.has(id))clearances.set(id,new Set());
      const set=clearances.get(id);
      set.add(item);tile.solids.push({item,set,id});
    }
    function clearance(x,z,r){
      let height=0;
      const span=r+32;
      for(let i=Math.floor((x-span)/32);i<=Math.floor((x+span)/32);i++)
        for(let j=Math.floor((z-span)/32);j<=Math.floor((z+span)/32);j++){
          const set=clearances.get(keyAt(i,j));
          if(set)for(const o of set)if((x-o.x)**2+(z-o.z)**2<(r+o.r)**2)height=Math.max(height,o.h);
        }
      return height;
    }
    function section(tile){
      const {key,line:service,id}=tile,{Rail:R,Forge,Countryside,RailWay}=SB.railVista();
      const survey=service.trips[0],trip=template(service),route=trip.route,span=160;
      let d=100+id*span,end=Math.min(service.length-100,d+span);
      // An intermediate junction that is also a terminal owns its platform
      // geometry. End the through section exactly at the platform edge.
      for(const {s,p} of service.stations){
        if(p.halt||s<101||s>service.length-101||d>=s+100||end<=s-100)continue;
        if(d<s-100)end=s-100;else d=Math.min(end,s+100);
      }
      if(end-d<.03)return;
      const mid=SB.railPoint(survey,(d+end)*.5);
      const {x:ox,z:oz}=mid,parent=new T.Group();
      parent.position.set(ox,0,oz);
      parent.name=service.name+' · '+id;
      const moving=[],solids=[];
      Object.assign(tile,{parent,solids,moving});
      const links=roads.nearby(ox,oz,370);
      const line=Object.create(trip.track);
      function point(s,side=0,up=0){
        const p=SB.railPoint(survey,s,side,up);p.x-=ox;p.z-=oz;return p;
      }
      line.point=point;
      // The bank height comes from the visible Earth triangles. Exclude road
      // surfaces, runways, open water, public squares and other tracks.
      let margin=10,canopy=0;
      line.earthFloor=(s,x)=>{
        if(s<d||s>end||Math.abs(x)>(route.biome==='city'&&margin>20?271:152)||Math.abs(x)<9)return -32;
        const p=SB.railPoint(survey,s,x);
        if(G.at(p.x,p.z,margin)||!G.land(p.x,p.z)||SB.bankRoof(p.x,p.z,margin))return -32;
        if(canopy?net.reserved(p.x,p.z,canopy):net.clearance(p.x,p.z,margin,true))return -32;
        if(links.some(e=>SB.roadDistance2(e,p.x,p.z)<(7.5+margin)**2))return -32;
        const y=nature.floor(p.x,p.z);
        return y<-.2||SB.waterways?.wet(p.x,p.z,margin)?-32:y;
      };
      line.elev=s=>SB.railPoint(survey,s).y;
      const c={trip,line,route,d,id,point,parent,detail:true,fine:false,quality:'low',built:[],
        moving,kind:'bridge',snow:false,powered:true,stationSpan:end-d,random:R.rng((id+11)*373+route.seed),
        blocks:new Forge.Scatter(),lights:new Forge.Scatter(),plants:new Forge.Scatter(),forest:new Forge.Scatter()};
      const junction=net.near(ox,oz,span*.5+25).some(n=>n.line!==service&&Math.abs(n.y-mid.y)<8);
      if(junction)c.fouled=(s,side)=>{
        const p=SB.railPoint(survey,s,side*5.62);
        return net.near(p.x,p.z,8.2).some(n=>n.line!==service&&Math.abs(n.y-p.y)<8);
      };
      RailWay.roadbed(c);
      // Survey-specific motifs are taken from RailVista. Leave out a lot
      // if its full footprint would occupy a town, road, or shipping channel.
      c.kind='field';c.earthDeck=true;
      const {Corridors}=SB.railVista(),F=Countryside.floor,P=Countryside.fieldPoint;
      const full=end-d>=159.99,level=Math.min(point(d).y,point(end).y);
      const bend=Math.abs(Math.sin(.5*(point(d).yaw-point(end).yaw)));
      line.crossing=()=>route.biome==='mist'&&level>19?'arch':
        ['city','sea','delta'].includes(route.biome)?'deck':'steel';
      const overRail=service.points.some(p=>p.overpass&&p.s>=d-20&&p.s<=end+20);
      if(full&&!junction&&level>11.2&&bend<.18&&!overRail&&
        (level>16.6||links.every(e=>SB.roadDistance2(e,mid.x,mid.z)>94*94)))RailWay.viaduct(c);
      line.kind=s=>service.stations.some(t=>Math.abs(t.s-s)<40)?'station':'field';
      const feature=s=>line.section(s);
      if(full&&!junction&&line.kind(d+74)==='field'&&id%4===1){
        const sign=Object.create(line);
        sign.point=(u,x,h)=>point(d+u-160,x,h);
        sign.limit=()=>Math.floor(SB.sampleTrack(survey,d+73).limit*3.6);
        RailWay.signals({...c,line:sign,d:160,point:sign.point});
      }
      if(full&&bend<.17){
        if(['hukun','hefu','hada','wuguang'].includes(route.id)){
          margin=4.5;Corridors.farm(c,F,P);
          if(route.id==='hada'&&id%6===1){
            margin=8.5;
            const silos=Array.from({length:5},(_,i)=>d+48+i*14.46);
            if(silos.every(s=>line.earthFloor(s,45)>-.19)){
              const start=c.built.length;
              Corridors.silo(c,F,P);
              for(const lot of c.built.slice(start))lot.height=22;
            }
          }
        }
        if(route.biome==='city'){
          margin=29;Corridors.skyline(c,F,P);
        }
        if(route.id==='jingzhang'){
          margin=13;
          const wall=Array.from({length:41},(_,i)=>d+4*i);
          if(wall.every(s=>line.earthFloor(s,Corridors.wallSide(s))>-.25)){
            Corridors.wall(c,F,P);
            for(const s of wall)c.built.push({s,x:Corridors.wallSide(s),r:Math.abs(s-d-81)<8?8:4.2,height:24});
          }
        }
        if(route.id==='grass'||route.biome==='mist'||route.biome==='desert'){
          margin=14;
          c.earthPhase=route.biome==='mist'?feature(d).bank:320;
          if(route.id==='grass'||id%4===1&&line.earthFloor(d+66,route.biome==='mist'?74:-57)>-.19){
            const n=parent.children.length;
            Countryside.landmark(c);
            for(const root of parent.children.slice(n)){
              const p=root.position,r=route.id==='grass'?2.12:route.biome==='mist'?7.3:13.9;
              obstacle(tile,ox+p.x,oz+p.z,r,p.y+72);
            }
          }
        }
        if(route.biome==='desert'&&id%4===2&&bend<.075){
          margin=3.8;
          const s=d+53;
          // The camels are a single moving mesh. Reject a tile if a road,
          // slope or channel cuts through the herd's walking footprint.
          const heights=Array.from({length:19},(_,i)=>line.earthFloor(s-21+2*i,-23));
          if(Math.min(...heights)>-.19&&Math.max(...heights)-Math.min(...heights)<1.1){
            Countryside.caravan(c,s);
            c.built.pop();
            for(let i=-18;i<=12;i+=3)c.built.push({s:s+i,x:-23,r:2,height:3.2});
          }
        }
        if(route.biome==='sea'&&!(id%5)){
          margin=20;
          for(const side of [69,-69,127,-127])if(line.earthFloor(d+62,side)>-.22){
            Countryside.beacon(c,d+62,side);
            c.built.push({s:d+62,x:side,r:14,height:43});
            break;
          }
        }
      }
      margin=11;
      // Use the original rural architecture and regional vegetation. Buildings
      // reserve their actual footprint, including against cars arriving by road.
      const rng=c.random;
      const free=(s,x)=>line.earthFloor(s,x)>-1&&!c.built.some(h=>Math.hypot(h.s-s,h.x-x)<20);
      if(route.biome!=='desert')for(let i=0;i<(route.biome==='delta'?14:7);i++){
        const s=d+rng()*(end-d),x=(i%2?1:-1)*(25+rng()*74);
        if(free(s,x))Countryside.village(c,s,x,i%3);
      }
      for(const lot of c.built){
        const p=SB.railPoint(survey,lot.s,lot.x);
        obstacle(tile,p.x,p.z,lot.r,nature.floor(p.x,p.z)+(lot.height||12));
      }
      // A grove may belong to the adjoining line. Its crossed billboards,
      // fronds and wind sway extend well beyond the trunk. Reserve a full
      // mature crown against *all* railway centrelines at the junction.
      margin=2.8;canopy=13.75;
      c.trunk=(p,height)=>obstacle(tile,ox+p.x,oz+p.z,Math.max(.21,height*.023),p.y+height);
      line.elev=s=>nature.floor(ox+point(s).x,oz+point(s).z);
      c.detail=!compact&&tile.d<320;
      Countryside.foliage(c);
      c.blocks.bake(parent,false);c.lights.bake(parent,false,Forge.bulbs);
      c.forest.bake(parent,false);c.plants.bake(parent,false);
      world.add(parent);
      tiles.set(key,tile);
    }
    function drop(tile){
      for(const {set,id,item} of tile.solids){
        set.delete(item);if(!set.size)clearances.delete(id);
      }
      SB.railVista().Forge.dispose(tile.parent);
      tiles.delete(tile.key);
    }
    function refresh(feet,air){
      const active=air<315;
      if(Math.hypot(feet.x-ax,feet.z-az)<72&&enabled===active)return;
      ax=feet.x;az=feet.z;enabled=active;
      near=active?net.near(ax,az,780):[];
      stationRange(ax,az,active);
      lanesNear(ax,az);
      const keep=new Set(),candidates=[];
      todo.length=0;
      for(const {line,s,d} of near){
        if(d>580)continue;
        const first=Math.max(0,Math.floor((s-640)/160));
        for(let i=first;100+i*160<line.length-101&&100+i*160<s+535;i++){
          const m=clamp(s,100+i*160,Math.min(260+i*160,line.length-100));
          const p=SB.sampleTrack(line.trips[0],m),distance=Math.hypot(p.x-ax,p.z-az);
          if(distance>(compact?302:425))continue;
          const key=line.id+':'+i;
          candidates.push({key,line,id:i,d:distance});
        }
      }
      candidates.sort((a,b)=>a.d-b.d);
      for(const tile of candidates.slice(0,compact?6:11)){
        keep.add(tile.key);
        if(!tiles.has(tile.key))todo.push(tile);
      }
      for(const tile of tiles.values())if(!keep.has(tile.key))drop(tile);
      wait=0;
    }
    // An absolute clock and a stable headway determine which services are
    // passing a locality. Streaming or switching vehicles never resets them.
    function services(feet,player){
      const pool=[];
      if(released){
        const d=Math.hypot(feet.x-released.p.x,feet.z-released.p.z);
        if(player||d>715||released.next&&clock-released.start>72)released=null;
        else pool.push({...released,...released.motion(clock),d,score:-600});
      }
      for(const {line,s} of near){
        for(const forward of [true,false]){
          if(player?.section===line&&forward===!player.survey.reverse)continue;
          for(const service of timetable.around(line,forward,s,clock)){
            const {dist,key,stop}=service,route=line.trips[+!forward];
            if(released&&line===released.line&&forward===released.forward&&Math.abs(dist-released.motion(clock).dist)<465)continue;
            const p=SB.railPoint(route,dist-75,-2.57),d=Math.hypot(p.x-feet.x,p.z-feet.z);
            if(d>(compact?490:640))continue;
            const boardable=stop&&stop!==service.run.stops.at(-1);
            const score=d-(traffic.has(key)?130:0)-(player?.section===line?160:0)-(boardable?250:0);
            pool.push({...service,score,p,d});
          }
        }
      }
      pool.sort((a,b)=>a.score-b.score);
      const keep=new Map();
      const own=player&&{line:player.section,dist:player.anchor,forward:!player.survey.reverse,length:player.length};
      if(own)own.blocks=blocks(own.line,own.forward,own.dist,own.length);
      for(const item of pool){
        if(keep.size>=(compact?2:3))break;
        const type=Number.isInteger(item.stock)?SB.railVista().Rail.trains[item.stock]:template(item.line).train;
        item.length=traffic.get(item.key)?.model.setLength||26*(type.cars+2);
        item.blocks=blocks(item.line,item.forward,item.dist,item.length);
        if(own&&conflict(own,item)||[...keep.values()].some(q=>conflict(q,item)))continue;
        keep.set(item.key,item);
      }
      for(const [key,item] of traffic)if(!keep.has(key)){
        SB.railVista().Forge.dispose(item.group);traffic.delete(key);
      }
      for(const spec of keep.values()){
        if(traffic.has(spec.key))continue;
        spawn(spec);
        if(serial++&&spec.key!==released?.key)break;
      }
    }
    let lastSection=null,lastAnchor=0;
    function frame(feet,mode,cam,dt,player,roster,bearing=0,motion){
      clock+=dt;
      motorTraffic(feet,mode,dt,bearing);
      if(!enabled&&!traffic.size||!near.length&&!traffic.size)return;
      const api=SB.railVista();
      // One new detailed section per frame bounds the work at a junction.
      if(todo.length)section(todo.shift());
      api.Meadow.time.value=clock;
      for(const m of platforms.values())m.userData.concourse(feet,motion);
      for(const tile of tiles.values())for(const move of tile.moving)move(clock);
      if(player!==lastPlayer){lastPlayer=player;wait=0;}
      wait-=dt;
      if(wait<=0||player&&(player.section!==lastSection||Math.abs(player.anchor-lastAnchor)>46)){
        services(feet,player);wait=.28;
        lastSection=player?.section;lastAnchor=player?.anchor||0;
      }
      let close=Infinity,source=null;
      for(const item of traffic.values()){
        const {line,trip,model,exhaust}=item;
        Object.assign(item,item.motion(clock));item.last=clock;
        trip.d=item.dist;trip.v=item.speed;trip.open=!!item.stop;trip.doors=item.doors;
        trip.reverseD=line.length-item.dist;trip.elapsed=clock;
        model.pose(item.dist,SB.solar.night);
        model.trim(cam);
        const head=model.head.position;
        item.p=head;
        for(const car of model.cars){
          const s=item.dist-car.shift;
          if(s-car.L*.5< -99||s+car.L*.5>line.length+99)car.root.visible=false;
          if(!car.root.visible)continue;
          const d=cam.position.distanceTo(car.root.position);
          if(d<close){close=d;source=car.root.position;}
        }
        if(exhaust)exhaust.update(dt,{lamps:SB.solar.night,wet:0},cam,0);
        for(const {p,map} of roster.values())if(map.parked&&Math.hypot(head.x-p.x,head.z-p.z+25)<390){
          const root=map.parked.userData.stock;
          if(!root)continue;
          const survey=line.trips[+!item.forward];
          const start=survey.from===p.id,finish=survey.id===p.id;
          const xdir=(start?1:-1)*(survey.points[start?1:survey.points.length-2].x-p.x);
          if((start||finish)&&xdir*map.parked.position.x>0||item.stop?.p===p)root.visible=false;
        }
      }
      world.userData.nearest=source&&{d:close,source};
    }
    function dispose(){
      if(world.children.length)SB.railVista().Forge.dispose(world);
      else scene.remove(world);
      platforms.clear();lanes.clear();nearbyCars.length=0;
      traffic.clear();styles.clear();tiles.clear();clearances.clear();todo.length=0;
    }
    return {refresh,frame,clearance,occupied,dispose,handover,reserve,passenger,traffic,tiles,platforms,lanes,world,get hasCars(){return nearbyCars.length>0;}};
  }
  return {railDistricts};
})());
