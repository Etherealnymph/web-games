'use strict';
// Public roads stay clear of all buildings. Inside an imported district, walk
// its collision mesh to join a street without cutting through walls or canals.
Object.assign(SB,(()=>{
  const {earthGeo:G}=SB;
  function accessPlanner(stream,roads,compact){
    // The swept car is 2.26 m across. Reserve space for both bumpers to
    // rotate in built-up parking areas before attempting a narrower lane.
    let width=1.29;
    const surface=(x,z)=>stream.floor(x,z,width);
    function free(x,z,u,v){
      // A corner can fall between consecutive samples. Reserve half a step of
      // clearance, tapering at the ends so a kerbside drop-off stays reachable.
      const d=Math.hypot(u-x,v-z),n=Math.max(1,Math.ceil(d/.24));
      let y=surface(x,z);
      if(y==null)return false;
      for(let i=1;i<=n;i++){
        const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
        const pad=Math.min(.124,(n-i)*d/n,i*d/n);
        const h=stream.floor(a,b,width+pad);
        if(h==null||Math.abs(h-y)>.51||stream.waterAt(a,b))return false;
        y=h;
      }
      return true;
    }
    // A bounded local search is only needed when the first straight line
    // hits a real obstacle. Each accepted segment is re-swept with car width.
    function access(start,destination,site){
      const {x,z}=start;
      const nearest=destination||roads.nearest(x,z);
      const d=G.distance(nearest,start);
      const detailed=!!(site&&(site.campus||site.precinct));
      if(d<.4||d>(detailed?910:compact?490:747))return;
      if(free(x,z,nearest.x,nearest.z))return {start:nearest,path:[]};
      if(surface(x,z)==null)return;
      // These streets stop at the old market's pedestrian gate. A driver
      // already at the gate should get a walking cue without searching all
      // the courtyards for a way to drive through an impassable stone wall.
      if(site?.id==='qingming'&&G.distance(start,site.gate)<3)return;
      const edges=destination?null:roads.nearby(x,z,Math.min(800,d+155));
      function closest(a,b){
        if(destination)return destination;
        let min=Infinity,road;
        for(const e of edges){
          const q=SB.roadDistance2(e,a,b);
          if(q<min){min=q;road=e;}
        }
        const t=SB.clamp(((a-road.a.x)*road.dx+(b-road.a.z)*road.dz)*road.inv,0,1);
        return {x:road.a.x+t*road.dx,z:road.a.z+t*road.dz,t,edge:road,d:Math.sqrt(min)};
      }
      const queue=[],best=new Map(),size=detailed?1.16:d>230?4:d>110?2.5:1.75;
      const directions=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
      // Densely packed campus paths and island bridges need a resolution
      // finer than the highway connectors. Cache samples for this search and
      // reserve full sweeps for the actual route before accepting it.
      const costs=new Map(),map=detailed?stream.local:null;
      const causeway=site?.precinct?.relief&&map.onRoad(x-site.x,z-site.z,0)&&
        map.onRoad(nearest.x-site.x,nearest.z-site.z,0);
      function cost(i,j){
        const key=i*65536+j,known=costs.get(key);
        if(known!==undefined)return known;
        const u=x+i*size-site.x,v=z+j*size-site.z;
        let value=0;
        if(Math.abs(u)<site.rx&&v<site.south&&v>-site.north&&map.floor(u,v,width+.14)!=null){
          if(causeway)value=map.onRoad(u,v,.35)?1:0;
          else value=map.onRoad&&!map.onRoad(u,v,.3)?1.32:1;
        }
        costs.set(key,value);
        return value;
      }
      function push(i,j,length,prev){
        const key=i*65536+j;
        if((best.get(key)??Infinity)<=length)return;
        const a=x+i*size,b=z+j*size;
        if(prev&&detailed){
          const price=cost(i,j);
          if(!price||prev.i!==i&&prev.j!==j&&(!cost(i,prev.j)||!cost(prev.i,j)))return;
          // Both ends can be clear while a non-axis-aligned wall clips the
          // middle. Exclude that edge here, so the search can use its neighbour.
          if(site.campus&&map.floor((a+prev.x)/2-site.x,(b+prev.z)/2-site.z,width+.15)==null)return;
          length=prev.length+(length-prev.length)*price;
          if((best.get(key)??Infinity)<=length)return;
        }else if(prev&&!free(prev.x,prev.z,a,b))return;
        best.set(key,length);
        const end=closest(a,b),left=Math.hypot(a-end.x,b-end.z);
        const node={key,i,j,x:a,z:b,prev,end,length,left,score:length+left*1.27};
        let k=queue.length;
        while(k&&queue[(k-1)>>1].score>node.score){queue[k]=queue[(k-1)>>1];k=(k-1)>>1;}
        queue[k]=node;
      }
      function pop(){
        const node=queue[0],last=queue.pop();
        if(queue.length){
          let k=0;
          while(2*k+1<queue.length){
            let child=2*k+1;
            if(child+1<queue.length&&queue[child+1].score<queue[child].score)child++;
            if(queue[child].score>=last.score)break;
            queue[k]=queue[child];k=child;
          }
          queue[k]=last;
        }
        return node;
      }
      function finish(a,end){
        const points=[];
        for(let n=a;n;n=n.prev)points.push(n);
        points.reverse();
        if(end!==a)points.push(end);
        const path=[];
        for(let k=0;k<points.length-1;){
          const from=points[k];
          // String-pull until the next corner. Shorter sightlines keep
          // campus turns on the original roads and avoid cutting the lake.
          let j=Math.min(points.length-1,k+(detailed?28:points.length));
          while(j>k&&!free(from.x,from.z,points[j].x,points[j].z))j--;
          if(j===k)return;
          if(j<points.length-1)path.push({x:points[j].x,z:points[j].z});
          k=j;
        }
        return {start:end,path};
      }
      push(0,0,0,null);
      const limit=detailed?36500:compact?1900:3500;
      // A lakeside label may sit on an island, or a courtyard may be reachable
      // only on foot. Keep the nearest *drivable* bank in a separate radius.
      const parkRadius=site?.campus?28:5;
      const parking=[];
      let closeAt=limit;
      for(let visits=0;queue.length&&visits<closeAt;visits++){
        const a=pop();
        if(best.get(a.key)<a.length)continue;
        if(a.left<10){
          if(free(a.x,a.z,a.end.x,a.end.z)){
            const route=finish(a,a.end);
            if(route)return route;
          }
        }
        if(detailed&&a.prev&&a.left<parkRadius){
          parking.push(a);
          if(a.left<10)closeAt=Math.min(closeAt,visits+650);
        }
        for(const [i,j] of directions)push(a.i+i,a.j+j,a.length+size*(i&&j?Math.SQRT2:1),a);
      }
      // Only check parking alternatives after exact arrival failed. Most
      // routes never need to sweep these extra polylines.
      parking.sort((a,b)=>a.left-b.left||a.length-b.length);
      for(let j=0;j<Math.min(parking.length,48);j++){
        const candidate=parking[j],route=finish(candidate,candidate);
        if(route)return route;
      }
    }
    let last;
    function plan(pos,target){
      const {x,z}=pos;
      // The destination's collision map is streamed in en route. Approach the
      // public entrance first, then replace that leg with an actual local path.
      if(target.site&&target.site!==stream.area){
        return {...plan(pos,target.site),spot:target,via:true};
      }
      const site=stream.area,block=stream.local;
      if(block?.driveTo&&site&&G.contains(site,(target.gate||target).x,(target.gate||target).z)){
        const end=target.gate||target,path=block.driveTo(pos,end);
        if(path?.length>1)return {...SB.roadDirections(path.map(({x,z})=>({x,z})),target.id),
          gap:G.distance(path.at(-1),end),spot:target.site?target:null,foot:path.foot};
      }
      if(!target.station&&stream.area&&G.contains(stream.area,target.x,target.z)&&
          (target.site||G.distance(pos,target)<390)){
        // Map pins can sit inside a building. Stop on the nearest accessible side.
        const detailed=target.site?.campus||target.site?.precinct||target.site?.id==='bay';
        let local;
        if(detailed){
          width=2.45;
          const safe=stream.findPoint(target.x,target.z,width+.12);
          if(safe&&G.distance(safe,target)<15)local=access(pos,safe,target.site);
          if((!local||G.distance(local.start,target)>15)&&target.site.campus){
            // University gates often have room for a moving turn but not
            // a full bumper-radius circle. Prefer this intermediate clearance
            // before permitting a one-car lane between walls.
            width=1.71;
            const wide=stream.findPoint(target.x,target.z,width+.09);
            if(wide&&G.distance(wide,target)<15){
              const route=access(pos,wide,target.site);
              if(route&&(!local||G.distance(route.start,target)<15))local=route;
            }
          }
          width=1.29;
        }
        const end=target.site?stream.findPoint(target.x,target.z,width+.03):target;
        if(!local||G.distance(local.start,target)>15)local=end&&access(pos,end,target.site)||local;
        if(detailed&&(!local||G.distance(local.start,target)>17.5)){
          width=1.13;
          const near=stream.findPoint(target.x,target.z,width+.04);
          const alternate=near&&access(pos,near,target.site);
          if(alternate&&(!local||G.distance(alternate.start,target)<G.distance(local.start,target)))local=alternate;
          width=1.29;
        }
        if(end&&target.site?.campus&&(!local||G.distance(local.start,target)>10))
          local=access(pos,end)||local;
        // A pin on a sports field can be free on all sides yet enclosed by
        // a fence. Also look for an accessible car park on the outer side.
        if(!local&&target.site?.campus){
          for(const [u,v] of [[0,-10],[10,0],[-10,0],[0,10],[-10,-10],[10,10]]){
            const park={x:target.x+u,z:target.z+v};
            if(!stream.floor(park.x,park.z,1.5))continue;
            const alt=access(pos,park,target.site)||access(pos,park);
            if(alt&&G.distance(alt.start,target)<=15){local=alt;break;}
          }
        }
        if(local)return {...SB.roadDirections([{x,z},...local.path,{x:local.start.x,z:local.start.z}]),
          gap:G.distance(local.start,target),spot:target.site?target:null};
      }
      if(target.site)return null;
      if(!last||Math.hypot(x-last.x,z-last.z)>.12||last.p!==stream.area){
        const near=roads.nearest(x,z);
        let connector;
        if(block?.driveTo&&near.d>1.2){
          const gate=site.gate,path=block.driveTo(pos,gate);
          if(path&&G.distance(path.at(-1),gate)<1.2)
            connector={start:roads.nearest(gate.x,gate.z),path:path.slice(1,-1)};
        }
        if(!connector&&near.d>1.2)connector=access(pos);
        last={x,z,p:stream.area,connector,blocked:!connector&&near.d>2};
      }
      const route=roads.route(pos,target,last.connector);
      route.blocked=last.blocked;
      if(!target.station&&route.gap>100)return null;
      return route;
    }
    return plan;
  }
  return {accessPlanner};
})());
