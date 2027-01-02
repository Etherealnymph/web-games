'use strict';
// A common graph for the asphalt, junctions, turn guidance, map and cruise control.
// City bypasses sit outside building footprints. Every plaza has a two-way driveway.
Object.assign(SB,(()=>{
  const G=SB.earthGeo,{places}=G;
  let roads;
  function build(){
    const nodes=[],edges=[],bins=new Map(),span=3072;
    const key=(i,j)=>i*32768+j;
    const node=(p,x,z)=>{
      const n={x:p.x+x,z:p.z+z,place:p,index:nodes.length,links:[]};
      nodes.push(n);return n;
    };
    function cellsOf({a,b,dx,dz},visit){
      // Index exactly the cells traversed by the segment. Sampling can
      // miss a corner and then needs an extra ring of cells on every lookup.
      const left=Math.floor(Math.min(a.x,b.x)/span),right=Math.floor(Math.max(a.x,b.x)/span);
      for(let i=left;i<=right;i++){
        const start=dx?a.z+dz*SB.clamp((i*span-a.x)/dx,0,1):a.z;
        const end=dx?a.z+dz*SB.clamp(((i+1)*span-a.x)/dx,0,1):b.z;
        const first=Math.floor(Math.min(start,end)/span),last=Math.floor(Math.max(start,end)/span);
        for(let j=first;j<=last;j++)visit(key(i,j));
      }
    }
    // Over nine tenths of occupied cells have only one road. Keep the
    // segment itself until a second one arrives.
    function register(e){
      e.id=edges.length;
      edges.push(e);e.a.links.push(e);e.b.links.push(e);
    }
    function link(a,b,kind,dirty){
      const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
      const e={a,b,dx,dz,length,inv:1/(length*length),kind,id:0};
      register(e);
      cellsOf(e,k=>{
        const bin=bins.get(k);
        if(!bin)bins.set(k,e);
        else if(Array.isArray(bin))bin.push(e);
        else bins.set(k,[bin,e]);
        if(dirty)dirty.add(k);
      });
      return e;
    }
    // Only a few roads get new junctions. Keep the other segments and
    // their cell memberships intact across both subdivision passes.
    function subdivide(parts){
      const dirty=new Set(),mapping=new Map();
      for(const n of nodes)n.links.length=0;
      for(const e of edges.splice(0)){
        const cuts=parts.get(e);
        if(!cuts?.size){register(e);continue;}
        cellsOf(e,k=>dirty.add(k));
        const out=[];
        let s=e.start,last=e.a;
        function connect(n){
          if(n===last)return;
          const q=link(last,n,e.kind,dirty);
          if(e.rail){q.rail=e.rail;q.start=s;s+=q.length;out.push(q);}
          if(n.junction||last.junction){q.from=e.a.place;q.to=e.b.place;}
          last=n;
        }
        for(const [n] of [...cuts].sort((a,b)=>a[1]-b[1]))connect(n);
        connect(e.b);
        if(e.rail)mapping.set(e,out);
      }
      for(const k of dirty){
        const bin=bins.get(k);
        if(!Array.isArray(bin)){
          if(parts.get(bin)?.size)bins.delete(k);
          continue;
        }
        // Keep the original link order, including ties at a station.
        const keep=bin.filter(e=>!parts.get(e)?.size);
        if(keep.length===0)bins.delete(k);
        else bins.set(k,keep.length===1?keep[0]:keep.sort((a,b)=>a.id-b.id));
      }
      return mapping;
    }
    for(const p of places){
      if(p.outer){
        const a=p.outer,b=SB.londonBridge;
        const end=node(a,b.west,b.z(b.west));
        p.station=node(p,...p.entry);
        p.ring=[end];
        link(a.riverRoad,end,'westminster');
        const corner=node(p,b.west+a.x-p.x,p.entry[1]);
        link(end,corner,'street');link(corner,p.station,'street');
        continue;
      }
      const {rx:x,north:n,south:s}=p;
      const mid=p.campus?.east?p.entry[1]:p.span?1374:p.city?p.entry[1]:p.scroll?p.scroll.crossing:p.id==='bay'?58:p.kind==='rail'?-25:0;
      const driveX=p.precinct?.native||p.monument||p.campus?p.entry[0]:0;
      const ring=p.ring=[[x,mid],[x,p.corner?.z??s],[p.corner?.x??driveX,s],
        [-x,s],[-x,mid],[-x,-n],[0,-n],[x,-n]].map(([x,z])=>node(p,x,z));
      for(let i=0;i<8;i++){
        if(p.span&&(i===4||i===7)||p.corner&&i===1)continue;
        const a=ring[i],b=ring[(i+1)%8];
        // The shared boundary at the east gate of Yuquan is one continuous
        // road with two junctions and no diagonal across the West Lake map.
        if(p.joins&&(i===4||i===5)){
          const joint=p.joins.ring[i===4?2:1];
          link(a,joint,'bypass');link(joint,b,'bypass');
        }else link(a,b,'bypass');
      }
      p.station=node(p,...p.entry);
      if(p.inset){
        p.riverRoad=node(p,p.entry[0],SB.londonBridge.z(p.entry[0]));
        link(p.station,p.riverRoad,'access');link(p.riverRoad,ring[2],'access');
      }else link(p.station,ring[p.campus?.east?0:p.scroll||p.id==='bay'?4:2],'access');
      if(p.span)link(p.station,ring[6],'span');
      // East-west streets cross the central square. This also gives urban
      // traffic an alternative to driving around the entire perimeter.
      if(p.city)for(const i of [0,4])link(p.station,ring[i],'street');
    }
    // Reject any intercity road crossing a third district, including the long fjord corridors.
    const regions=new Map(),zone=32000,cell=(i,j)=>i*2048+j;
    for(const p of places){
      for(let i=Math.floor((p.x-p.rx)/zone);i<=Math.floor((p.x+p.rx)/zone);i++)
        for(let j=Math.floor((p.z-p.north)/zone);j<=Math.floor((p.z+p.south)/zone);j++){
          const k=cell(i,j);
          if(!regions.has(k))regions.set(k,[]);
          regions.get(k).push(p);
        }
    }
    function blocked(a,b){
      const dx=b.x-a.x,dz=b.z-a.z;
      const lx=Math.min(a.x,b.x),hx=Math.max(a.x,b.x),lz=Math.min(a.z,b.z),hz=Math.max(a.z,b.z);
      if(hx-lx>6*zone||hz-lz>6*zone)return hit(places);
      const x=Math.floor(lx/zone),z=Math.floor(lz/zone);
      for(let u=x;u<=Math.floor(hx/zone);u++)for(let v=z;v<=Math.floor(hz/zone);v++){
        const list=regions.get(cell(u,v));
        if(list&&hit(list))return true;
      }
      return false;
      function hit(districts){
        for(const p of districts){
        if(p.x-p.rx+1>hx||p.x+p.rx-1<lx||p.z-p.north+1>hz||p.z+p.south-1<lz)continue;
        const l=dx?(p.x-p.rx+1-a.x)/dx:-Infinity,r=dx?(p.x+p.rx-1-a.x)/dx:Infinity;
        const t=dz?(p.z-p.north+1-a.z)/dz:-Infinity,u=dz?(p.z+p.south-1-a.z)/dz:Infinity;
        if(Math.max(0,Math.min(l,r),Math.min(t,u))<Math.min(1,Math.max(l,r),Math.max(t,u)))return true;
        }
        return false;
      }
    }
    const groups=places.map((_,i)=>i),neighbours=places.map(()=>new Set());
    function root(i){
      while(i!==groups[i])i=groups[i]=groups[groups[i]];
      return i;
    }
    const candidates=[];
    // Start with a spanning tree, then retain short useful cross links to make circuits.
    for(const p of places){
      // An insertion window avoids allocating and sorting all other
      // districts just to retain twelve candidates for the spanning tree.
      const local=[];
      for(const q of places){
        if(p===q)continue;
        const d=(p.x-q.x)**2+(p.z-q.z)**2;
        if(local.length===12&&d>=local[11].d)continue;
        let j=Math.min(11,local.length);
        while(j>0&&local[j-1].d>d){if(j<12)local[j]=local[j-1];j--;}
        local[j]={p,q,d};
      }
      for(let rank=0;rank<local.length;rank++){local[rank].rank=rank;candidates.push(local[rank]);}
    }
    candidates.sort((a,b)=>a.d-b.d);
    let components=places.length;
    for(const p of places)if(p.outer){
      groups[p.order]=p.outer.order;components--;
      neighbours[p.order].add(p.outer.order);
      neighbours[p.outer.order].add(p.order);
    }
    for(const p of places)if(p.joins){
      groups[p.order]=p.joins.order;components--;
      neighbours[p.order].add(p.joins.order);
      neighbours[p.joins.order].add(p.order);
    }
    function join(p,q,extra){
      if(p.outer||q.outer)return;
      const i=p.order,j=q.order,A=root(i),B=root(j);
      if(neighbours[i].has(j)||A===B&&(!extra||neighbours[i].size>=5||neighbours[j].size>=5))return;
      const options=[];
      for(const a of p.ring)for(const b of q.ring){
        const d=(a.x-b.x)**2+(a.z-b.z)**2;
        options.push({a,b,d});
      }
      options.sort((a,b)=>a.d-b.d);
      for(const {a,b} of options){
        if(blocked(a,b))continue;
        if(A===B)for(const k of neighbours[i]){
          const c=places[k];
          if(neighbours[j].has(k)&&Math.hypot(c.x-p.x,c.z-p.z)+Math.hypot(c.x-q.x,c.z-q.z)<1.42*Math.hypot(q.x-p.x,q.z-p.z))return;
        }
        link(a,b,'highway');neighbours[i].add(j);neighbours[j].add(i);
        if(A!==B){groups[B]=A;components--;}
        return;
      }
    }
    // Preserve local streets first. On longer journeys the published road
    // network comes before synthetic links, except where an island needs
    // a bridge to remain reachable by car.
    function trunkRoads(){
      if(!SB.highways)return false; // Also used by the offline generator.
      const [ids,raw]=SB.highways;
      const anchors=ids.map(key=>G.index.get(key));
      if(anchors.some(p=>!p))return false;
      const bytes=SB.inflate(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)));
      const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      const count=view.getUint32(0,true),offset=groups.length,bends=[];
      const index=i=>i<0?anchors[~i].order:offset+i;
      const exits=i=>i<0?anchors[~i].ring:bends[i];
      let at=4;
      for(let i=0;i<count;i++,at+=8){
        const x=view.getInt32(at,true),z=view.getInt32(at+4,true);
        bends.push([node({x,z,trunk:true},0,0)]);
        groups.push(offset+i);
      }
      for(;at<view.byteLength;at+=4){
        const a=view.getInt16(at,true),b=view.getInt16(at+2,true);
        let l,r,d=Infinity;
        for(const u of exits(a))for(const v of exits(b)){
          const gap=(u.x-v.x)**2+(u.z-v.z)**2;
          if(gap>1&&gap<d&&!blocked(u,v)){l=u;r=v;d=gap;}
        }
        if(!l)continue;
        const x=root(index(a)),z=root(index(b));
        if(x!==z){
          // Bend vertices have no independent district to reach. Only
          // decrement the counter when two populated components meet.
          if(x<offset&&z<offset)components--;
          groups[Math.max(x,z)]=Math.min(x,z);
        }
        if(!l.links.some(e=>e.a===r||e.b===r))link(l,r,'highway');
      }
      return true;
    }
    for(const {p,q,d,rank} of candidates)if(d<58000**2)join(p,q,rank<3);
    const regional=trunkRoads();
    for(const {p,q,d,rank} of candidates)if(d>=58000**2)join(p,q,!regional&&rank<3);
    // Connect remote regions even if their nearest dozen neighbours all lie on the same island.
    while(components>1){
      const before=components,closest=new Map();
      for(const a of places)for(const b of places){
        const i=root(a.order);
        if(i===root(b.order))continue;
        const d=(a.x-b.x)**2+(a.z-b.z)**2;
        if(!closest.has(i)||closest.get(i).d>d)closest.set(i,{a,b,d});
      }
      for(const {a,b} of closest.values())join(a,b,false);
      if(components===before)throw Error('地球公路存在孤立街区');
    }
    let stamps=new Uint32Array(16384),epoch=0;
    function nearby(x,z,r=64){
      if(r>span*32)return edges.filter(e=>distance2(e,x,z)<=r*r);
      if(edges.length>stamps.length)stamps=new Uint32Array(edges.length*2);
      if(++epoch>0xffffffff){epoch=1;stamps.fill(0);}
      const hits=[],u=Math.floor((x+r)/span),v=Math.floor((z+r)/span);
      for(let i=Math.floor((x-r)/span);i<=u;i++)
        for(let j=Math.floor((z-r)/span);j<=v;j++){
          const bin=bins.get(key(i,j));if(!bin)continue;
          const single=!Array.isArray(bin);
          for(let t=0;t<(single?1:bin.length);t++){
            const e=single?bin:bin[t];
            if(stamps[e.id]===epoch)continue;
            stamps[e.id]=epoch;
            if(distance2(e,x,z)<=r*r)hits.push(e);
          }
        }
      return hits;
    }
    function nearest(x,z){
      let best=Infinity,edge;
      let close=nearby(x,z,220);
      const local=close.length>0;
      // Expand off the road before falling back to the whole planet.
      for(let r=span;!close.length&&r<=span*16;r*=4)close=nearby(x,z,r);
      for(const e of close.length?close:edges){
        const d=distance2(e,x,z);
        if(d<best||(!local&&d===best&&e.id<edge.id)){best=d;edge=e;}
      }
      const t=project(edge,x,z);
      return {x:edge.a.x+edge.dx*t,z:edge.a.z+edge.dz*t,d:Math.sqrt(best),edge,t};
    }
    // Join either endpoint to a projection on any segment, including the
    // middle of an ocean bridge. Temporary endpoints never mutate the network.
    function route(pos,target,connector=null,bypassOnly=false){
      const start=connector?.start||nearest(pos.x,pos.z);
      const end=target.station||nearest(target.x,target.z);
      // In plate carrée, horizontal distances increase disproportionately
      // toward the poles. Both the long-haul search and its A* estimate use
      // great-circle metres. Retain local metres for short manoeuvres.
      const world=G.distance(start,end)>58000;
      const cost=e=>world?(e.metres??=G.range(e.a,e.b)):e.length;
      const best=new Float64Array(nodes.length).fill(Infinity),parent=new Array(nodes.length),open=[];
      function push(n,d,via){
        if(best[n.index]<=d)return;
        best[n.index]=d;parent[n.index]=via;
        const v={n,d,f:d+(world?G.range(n,end):Math.hypot(n.x-end.x,n.z-end.z))};
        let k=open.length;
        while(k&&open[(k-1)>>1].f>v.f){open[k]=open[(k-1)>>1];k=(k-1)>>1;}
        open[k]=v;
      }
      push(start.edge.a,start.t*cost(start.edge),null);push(start.edge.b,(1-start.t)*cost(start.edge),null);
      let lastNode,limit=start.edge===end.edge?Math.abs(start.t-end.t)*cost(start.edge):Infinity;
      while(open.length){
        const {n,d,f}=open[0],last=open.pop();
        if(f>=limit)break;
        if(open.length){
          let k=0;
          while(2*k+1<open.length){
            let next=2*k+1;
            if(next+1<open.length&&open[next+1].f<open[next].f)next++;
            if(open[next].f>=last.f)break;
            open[k]=open[next];k=next;
          }
          open[k]=last;
        }
        if(d!==best[n.index])continue;
        if(n===end||end.edge&&(n===end.edge.a||n===end.edge.b)){
          lastNode=n;limit=f;break;
        }
        for(const e of n.links){
          if(bypassOnly&&(e.kind==='street'||e.kind==='access'))continue;
          push(e.a===n?e.b:e.a,d+cost(e),n);
        }
      }
      const points=[{x:end.x,z:end.z}];
      for(let n=lastNode;n;n=parent[n.index])points.push({x:n.x,z:n.z});
      points.push({x:start.x,z:start.z});
      if(connector)for(let i=connector.path.length-1;i>=0;i--)points.push(connector.path[i]);
      points.push({x:pos.x,z:pos.z});
      points.reverse();
      const walkTo=target.quay?.walk;
      return {...directions(points,target.id),offRoad:start.d,walkTo,gap:walkTo?G.distance(end,walkTo):end.d||0};
    }
    // Split each road only once, at every station access road. Both directions
    // can enter a station without going around a block or crossing a district.
    function stationRoads(stops,tracks){
      const splits=new Map(),branches=[];
      for(const stop of stops){
        const {x,z}=stop;
        let choices;
        for(const range of [2600,15000,60000,Infinity]){
          choices=(isFinite(range)?nearby(x,z,range):edges).filter(e=>e.kind==='bypass'||e.kind==='highway');
          if(choices.length)break;
        }
        const options=choices.map(e=>({e,d:distance2(e,x,z)})).sort((a,b)=>a.d-b.d);
        for(const {e} of options){
          const t=project(e,x,z),p={x:e.a.x+t*e.dx,z:e.a.z+t*e.dz};
          if(blocked(stop,p))continue;
          if(!splits.has(e))splits.set(e,new Map());
          const splitsOfEdge=splits.get(e);
          let joint=t*e.length<3?e.a:(1-t)*e.length<3?e.b:
            [...splitsOfEdge].find(([,u])=>Math.abs(u-t)*e.length<4)?.[0];
          if(!joint){
            joint=node(stop,p.x-x,p.z-z);splitsOfEdge.set(joint,t);
          }
          stop.station=joint;
          if(Math.hypot(joint.x-x,joint.z-z)>1){
            stop.station=node(stop,0,0);
            branches.push([joint,stop.station]);
          }
          break;
        }
        if(!stop.station){
          const joint=nodes.filter(n=>n.place.ring?.includes(n)&&!blocked(n,stop))
            .sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
          if(!joint)throw Error('没有站前道路 '+stop.name);
          stop.station=node(stop,0,0);branches.push([joint,stop.station]);
        }
      }
      subdivide(splits);
      for(const [a,b] of branches)link(a,b,'spur');
      railwayRoads(tracks);
      crossroads(tracks);
      for(const line of tracks)for(const drive of line.drives){
        drive.rail=line;
        for(const e of drive.route)e.corridor=drive;
      }
      for(const n of nodes){
        const count=n.links.length;
        n.radius=n.parking?6.2:count<2?0:n.junction?12.4:n.railSide?8.8:n===n.place.station&&!n.place.halt?5.7:
          count>=3?14.8:12.2;
      }
    }
    // The frontage road can intersect a pre-existing highway midway up
    // a bridge ramp. Split both at a common node so the two carriageways
    // agree on their height, and the planner can actually turn there.
    function crossroads(tracks){
      const parts=new Map(),joins=new Map();
      function cut(e,n,t){
        if(n===e.a||n===e.b)return;
        if(!parts.has(e))parts.set(e,new Map());
        parts.get(e).set(n,t);
      }
      // Each straight is already in every 3 km cell it intersects.
      // Test a pair in its shared cell, and emit a join only in the cell
      // containing the intersection itself. This includes crossing regional
      // roads as well as roads that run parallel to a railway.
      const eligible=e=>e.kind==='highway'||e.kind==='spur'||e.kind==='scenic';
      // Match a fresh index build: cells ordered by the first road that
      // reaches them, then by column and row. Junction ids stay stable.
      const crossings=[];
      bins.forEach((bin,id)=>{if(Array.isArray(bin))crossings.push({bin,id});});
      crossings.sort((a,b)=>a.bin[0].id-b.bin[0].id||a.id-b.id);
      for(const {id,bin} of crossings){
        for(let i=1;i<bin.length;i++){
          const e=bin[i];
          if(!eligible(e))continue;
          for(let j=0;j<i;j++){
            const v=bin[j];
            if(!eligible(v)||e.a===v.a||e.a===v.b||e.b===v.a||e.b===v.b)continue;
            const det=e.dx*v.dz-e.dz*v.dx;
            if(Math.abs(det)<.0001)continue;
            const x=v.a.x-e.a.x,z=v.a.z-e.a.z;
            const t=(x*v.dz-z*v.dx)/det,u=(x*e.dz-z*e.dx)/det;
            if(t<0||u<0||t>1||u>1)continue;
            const X=e.a.x+t*e.dx,Z=e.a.z+t*e.dz;
            if(key(Math.floor(X/span),Math.floor(Z/span))!==id)continue;
            const hash=Math.round(X*100)+','+Math.round(Z*100);
            let joint=joins.get(hash);
            if(!joint){
              joint=[e.a,e.b,v.a,v.b].find(p=>Math.hypot(X-p.x,Z-p.z)<.07);
              if(!joint)joint=node(e.a.place,X-e.a.place.x,Z-e.a.place.z);
              joint.junction=true;joins.set(hash,joint);
            }
            cut(e,joint,t);cut(v,joint,u);
          }
        }
      }
      quayRoads(cut);
      if(!parts.size)return;
      const mapping=subdivide(parts);
      for(const l of tracks)for(const d of l.drives)d.route=d.route.flatMap(e=>mapping.get(e)||e);
    }
    // A water pin stays out in the channel. Its road endpoint is a
    // turning circle on the landward end of that same timber walkway.
    function quayRoads(cut){
      const W=SB.waterways;
      if(!W)return;
      const exits=nodes.filter(n=>n.place.ring?.includes(n)||n.links.some(e=>e.kind==='highway'));
      const main=edges.filter(e=>['highway','scenic','spur'].includes(e.kind));
      for(const q of W.quays){
        const port=W.index.get('water-'+q.port);
        const pos=d=>({x:q.x+q.ux*d,z:q.z+q.uz*d});
        const end=pos(q.d+6.2);
        // Snap to the nearest point of a through road. Restricting the
        // choice to its endpoints can produce a 100 km detour to a pier.
        function candidates(inner,outer){
          const choices=[];
          for(const n of exits){
            const x=n.x-end.x,z=n.z-end.z;
            if(Math.abs(x)>outer||Math.abs(z)>outer)continue;
            const d=Math.hypot(x,z);
            if(d>inner&&d<=outer)choices.push({n,d});
          }
          for(const edge of main){
            const t=project(edge,end.x,end.z);
            if(Math.min(t,1-t)*edge.length<26)continue;
            const x=edge.a.x+t*edge.dx,z=edge.a.z+t*edge.dz;
            if(Math.abs(x-end.x)>outer||Math.abs(z-end.z)>outer)continue;
            const d=Math.hypot(x-end.x,z-end.z);
            if(d>25&&d>inner&&d<=outer)choices.push({n:{x,z,edge,t},d});
          }
          return choices.sort((a,b)=>a.d-b.d);
        }
        const choices=candidates(-1,1250);
        let selected,bend,best=Infinity;
        // Approach either side of a long pier along its bank. Connecting
        // straight across the wooden deck could send a car kilometres out
        // of its way or lead it into the moored ferry.
        function clear(a,b){
          if(blocked(a,b))return false;
          const len=Math.hypot(b.x-a.x,b.z-a.z);
          for(let k=0;k<=len;k+=3){
            const x=a.x+(b.x-a.x)*k/len,z=a.z+(b.z-a.z)*k/len;
            if(W.pier(x,z,4.6)||W.moored(x,z,4.6))return false;
          }
          return true;
        }
        for(const {n,d} of choices){
          if(d>=best||d>1250)break;
          const across=(n.x-end.x)*q.uz-(n.z-end.z)*q.ux;
          for(const s of [1,-1])for(const range of [Math.min(160,Math.max(72,Math.abs(across))),185,275]){
            const side=s*range;
            const joint={x:end.x+side*q.uz+12*q.ux,z:end.z-side*q.ux+12*q.uz};
            if(G.at(joint.x,joint.z,12)||W.bank(joint.x,joint.z)<7)continue;
            const len=Math.hypot(n.x-joint.x,n.z-joint.z),cost=len+Math.hypot(side,12)+48;
            if(cost>=best||len<28||!clear(joint,end)||!clear(n,joint))continue;
            best=cost;selected=n;bend=joint;
          }
        }
        // Search farther only while a more distant approach can still win.
        let lower=-1;
        for(const limit of [1250,16000,128000,Infinity]){
          if(best<=lower)break;
          for(const {n,d} of limit===1250?choices:candidates(lower,limit)){
            if(d>=best)break;
            if(d<3||blocked(n,end))continue;
            const ux=(n.x-end.x)/d,uz=(n.z-end.z)/d;
            const facing=ux*q.ux+uz*q.uz;
            let cost=d+Math.max(0,-facing)*125;
            // Check the approach densely, the clear highway only at intervals.
            for(let k=3;k<d;k+=k<96?5:Math.min(360,Math.max(9,d/60))){
              const x=end.x+ux*k,z=end.z+uz*k;
              if(W.pier(x,z,5.4)||W.moored(x,z,6.5)){cost=Infinity;break;}
              if(W.bank(x,z)<4)cost+=k<36?210:9;
            }
            if(cost<best){selected=n;best=cost;bend=null;}
          }
          lower=limit;
        }
        if(!selected)continue;
        if(selected.edge){
          const {edge,t,x,z}=selected;
          selected=node(port,x-port.x,z-port.z);
          selected.junction=true;cut(edge,selected,t);
        }
        // Keep the final quay ramp and parking bay separate from a long
        // express spur. A bend inland keeps the bridge clear of the mooring.
        if(!bend&&best>450){
          const side=(selected.x-end.x)*q.uz-(selected.z-end.z)*q.ux>0?1:-1;
          for(const u of [0,side,-side]){
            const joint={x:end.x+91*q.ux+88*u*q.uz,z:end.z+91*q.uz-88*u*q.ux};
            if(G.at(joint.x,joint.z,12)||blocked(selected,joint)||W.bank(joint.x,joint.z)<9||!clear(joint,end))continue;
            const approach={x:joint.x+(selected.x-joint.x)*Math.min(1,300/best),
                            z:joint.z+(selected.z-joint.z)*Math.min(1,300/best)};
            if(!clear(approach,joint))continue;
            const along=(selected.x-joint.x)*q.ux+(selected.z-joint.z)*q.uz;
            if(along<-.35*best&&u===0)continue;
            bend=joint;break;
          }
        }
        const parking=node(port,end.x-port.x,end.z-port.z);
        parking.parking=true;
        port.station=parking;
        q.walk=pos(q.depth+1.9);
        if(bend){
          const turn=node(port,bend.x-port.x,bend.z-port.z);
          link(selected,turn,'spur');selected=turn;
        }
        link(selected,parking,'quay');
      }
    }
    function railwayRoads(tracks){
      // Follow a side of each free stretch. Both ends are existing street
      // nodes. Stop at the town ring, never tunnel through its buildings.
      const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
      const offset=(p,side)=>({x:p.x+side*Math.cos(p.bearing),z:p.z-side*Math.sin(p.bearing)});
      function visit(line,h,k,start,end){
        const from=line.stations[h],to=line.stations[k],path=line.trips[0];
        const a=start||from.p.station,b=end||to.p.station;
        const lo=from.s+(start?144:0),hi=to.s-(end?144:0);
        if(a===b||hi-lo<115||a.links.some(e=>e.a===b||e.b===b))return;
        // A real highway already serving this rail segment takes precedence.
        const mid=SB.sampleTrack(path,(lo+hi)/2);
        if(nearby(mid.x,mid.z,50).some(e=>e.kind==='highway'&&
          Math.abs((e.dx*Math.sin(mid.bearing)+e.dz*Math.cos(mid.bearing))/e.length)>.9))return;
        let picked=null,cost=Infinity;
        const samples=[lo+38];
        const first=SB.sampleTrack(path,lo+38).i;
        for(let i=first;i<path.points.length-1&&path.points[i].s<hi-38;i++){
          const p=path.points[i];
          if(p.s-samples.at(-1)>44&&(p.curve||p.s-samples.at(-1)>5200))samples.push(p.s);
        }
        samples.push(hi-38);
        const samplesAt=samples.map(s=>SB.sampleTrack(path,s));
        for(const shift of [34,-34,48,-48,20,-20]){
          const points=[a];
          // Leave a clear sightline to the trains above the viaduct parapet.
          let value=Math.abs(Math.abs(shift)-34)*2.9;
          for(const mark of samplesAt){
            const p=offset(mark,shift);
            if(G.at(p.x,p.z,9)){value=Infinity;break;}
            const q=points.at(-1);
            if(gap(p,q)<16||gap(p,b)<16)continue;
            if(blocked(q,p)){value=Infinity;break;}
            if(nearby(p.x,p.z,12).some(e=>e.kind!=='spur'))value+=90;
            value+=gap(p,q);
            points.push(p);
          }
          if(!isFinite(value)||points.length<2||blocked(points.at(-1),b))continue;
          value+=gap(points.at(-1),b);
          if(value<cost){picked=points;cost=value;}
          if(shift===-34&&cost-hi+lo<100)break;
        }
        if(!picked)return;
        // Fold nearly collinear samples so each bridge retains one profile.
        for(let i=picked.length-2;i>0;i--){
          const u=picked[i-1],p=picked[i],v=picked[i+1],length=gap(u,v);
          if(length&&Math.abs((p.x-u.x)*(v.z-u.z)-(p.z-u.z)*(v.x-u.x))<1.3*length&&
            !blocked(u,v))picked.splice(i,1);
        }
        const drive=[a];
        for(const point of picked.slice(1)){
          const o=node(from.p,point.x-from.p.x,point.z-from.p.z);
          o.railSide=true;drive.push(o);
        }
        drive.push(b);
        let length=0;
        const route=[];
        for(let j=1;j<drive.length;j++){
          const e=link(drive[j-1],drive[j],'scenic');
          e.rail=line;e.start=length;
          route.push(e);length+=e.length;
        }
        line.drives.push({from:from.p,to:to.p,route,length});
      }
      for(const line of tracks){
        line.drives=[];
        const pts=line.points,right=pts[1].x>line.a.x,west=pts.at(-2).x<line.b.x;
        const n=line.stations.length-1;
        for(let i=0;i<n;i++)visit(line,i,i+1,
          !i&&line.a.ring[right?0:4],i+1===n&&line.b.ring[west?4:0]);
        // Closely spaced platforms can be less than one road bend apart.
        // Build a single frontage road past the stops in that case.
        if(!line.drives.length&&n>2&&!line.link)visit(line,1,n-1);
      }
    }
    function roundBends(trip){
      const points=trip.points,out=[points[0]];
      for(let j=1;j<points.length-1;j++){
        const a=points[j-1],b=points[j],c=points[j+1];
        const dx=a.x-b.x,dz=a.z-b.z,ux=c.x-b.x,uz=c.z-b.z;
        const d=Math.hypot(dx,dz),u=Math.hypot(ux,uz);
        const cos=(dx*ux+dz*uz)/(d*u);
        const p=nearest(b.x,b.z),n=p.t<.5?p.edge.a:p.edge.b;
        const r=bendReach(d,u,cos,Math.hypot(n.x-b.x,n.z-b.z)<.1?n.radius:0,trip.spot);
        if(!r){out.push(b);continue;}
        const N=Math.max(4,Math.ceil(r*.57));
        for(let i=0;i<=N;i++){
          const t=i/N,f=(1-t)**2*r/d,g=t*t*r/u;
          out.push({x:b.x+f*dx+g*ux,z:b.z+f*dz+g*uz,bend:true});
        }
      }
      if(points.length>1)out.push(points.at(-1));
      const result=directions(out,trip.id);
      // Carry a comfortable speed through a long arc and brake before a tight bend.
      let limit=0;
      for(let i=out.length-1;i>=0;i--){
        const p=out[i],q=out[i+1],a=out[i-1];
        if(q)limit=Math.sqrt(limit*limit+22*(p.left-q.left));
        if(q&&a){
          const cross=Math.abs((q.x-p.x)*(a.z-p.z)-(q.z-p.z)*(a.x-p.x));
          if(cross>.001){
            const r=Math.hypot(q.x-a.x,q.z-a.z)*(a.left-p.left)*(p.left-q.left)/(2*cross);
            limit=Math.min(limit,p.bend?Math.max(3,Math.sqrt(6.4*r)):1.4);
          }
        }
        p.limit=limit;
      }
      return {...trip,...result,kind:'road'};
    }
    // Count through all the bends before the next choice of direction.
    // A shape vertex has neither a town name nor a junction sign.
    function signpost(edge,forward){
      const start=forward?edge.a:edge.b;
      if(start.place.trunk&&start.links.length===2)return;
      let n=forward?edge.b:edge.a,e=edge,metres=G.range(e.a,e.b);
      const dest=forward?e.to:e.from;
      if(!dest?.trunk&&dest)return {name:dest.name,metres};
      while(n.place.trunk&&n.links.length===2){
        const q=n.links[0]===e?n.links[1]:n.links[0];
        if(q.kind!=='highway'||q===edge)break;
        n=q.a===n?q.b:q.a;e=q;
        metres+=G.range(e.a,e.b);
      }
      return {name:n.place.trunk?'前方路口':n.place.name,metres};
    }
    return {nodes,edges,nearby,nearest,route,neighbours,stationRoads,roundBends,signpost};
  }
  // Both the player's navigator and the RailVista traffic use the same
  // tangent points. Intersections that only split a straight do not shorten a bend.
  function bendReach(before,after,cos,radius,spot=false){
    if(before<2||after<2||cos>.93||cos<-.998)return 0;
    return Math.min(before*.45,after*.45,radius>7?radius*1.36:spot?3.2:7.7);
  }
  function directions(points,id){
    for(let i=points.length-2;i>=0;i--){
      const a=points[i],b=points[i+1],c=points[i+2];
      if(Math.hypot(a.x-b.x,a.z-b.z)<.01)points.splice(i,1);
      else if(c&&Math.abs((b.x-a.x)*(c.z-b.z)-(c.x-b.x)*(b.z-a.z))<.001&&
        (b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z)>0)points.splice(i+1,1);
    }
    let length=0;
    for(let i=points.length-1;i>=0;i--){
      const p=points[i],q=points[i+1];
      if(q)length+=Math.hypot(q.x-p.x,q.z-p.z);
      p.left=length;
    }
    const {x,z}=points.at(-1);
    return {id,points,length,end:{x,z},kind:'road'};
  }
  function project(e,x,z){
    return SB.clamp(((x-e.a.x)*e.dx+(z-e.a.z)*e.dz)*e.inv,0,1);
  }
  function distance2(e,x,z){
    const t=project(e,x,z);
    return (x-e.a.x-e.dx*t)**2+(z-e.a.z-e.dz*t)**2;
  }
  return {earthRoads:()=>roads??=build(),roadDistance2:distance2,roadDirections:directions,bendReach};
})());
