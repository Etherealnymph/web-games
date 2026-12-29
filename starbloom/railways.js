'use strict';
// RailVista's local runs supply the named services. Express tracks share the
// surface projection with roads, using the same district limits for clearance.
Object.assign(SB,(()=>{
  const {earthGeo:G,T,clamp}=SB,platform=8.1;
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
  const bearing=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
  let network;
  // Additional through services join the original timetables at real platforms.
  // The drawn alignment, road clearances, moving traffic and the planner all use
  // the same links. An intersecting viaduct is NOT a transfer point.
  const joins=[
    ['city','jingzhang','北京枢纽西联络线','city'],
    ['city','jingha','北京枢纽东联络线','jingha'],
    ['jingha-end','hada','沈铁联络线','hada'],
    ['hada-end','alpine','哈牡线','alpine'],
    ['city','zhengyu','京郑线','city'],
    ['zhengyu','wuguang','郑武线','wuguang'],
    ['hukun','mist','湘桂线','mist'],
    ['guangshen','hainan','粤海跨海线','hainan'],
    ['guinan-end','guangshen','南广线','guangshen'],
    ['guinan-end','hukun-end','南昆线','hukun'],
    ['guinan','zhengyu-end','渝贵线','guinan'],
    ['zhengyu-end','xicheng-end','成渝线','chengkun'],
    ['xicheng-end','chengkun','成峨线','chengkun'],
    ['chengkun-end','hukun-end','普昆线','chengkun'],
    ['zhengyu','xicheng','郑西线','xicheng'],
    ['xicheng','grass','西宁联络线','grass'],
    ['grass','desert','河西联络线','desert'],
    ['delta-end','amber','湖杭线','delta'],
    ['hefu-end','sea','福州枢纽联络线','sea'],
    ['wuguang','hefu','武黄联络线','hefu'],
    ['sea-end','guangshen-end','厦深沿海线','sea'],
    ['hukun','amber','湘浙联络线','hukun'],
    ['guinan-end','hainan','北部湾跨海线','hainan']
  ];
  function connect(lines){
    const links=joins.map(([u,v,name,style])=>{
      const a=G.index.get('rail-'+u),b=G.index.get('rail-'+v);
      const l={a,b,name,style,id:'link-'+u+'-'+v,link:true,stops:[a.name.slice(0,-1),b.name.slice(0,-1)]};
      a.lines.push(l);b.lines.push(l);
      return l;
    });
    return lines.concat(links);
  }
  function graph(tracks){
    const adj=new Map();
    function edge(p,q,line,d){
      if(!adj.has(p))adj.set(p,[]);
      adj.get(p).push({p,q,line,d});
    }
    for(const line of tracks){
      for(let i=1;i<line.stations.length;i++){
        const a=line.stations[i-1],b=line.stations[i];
        edge(a.p,b.p,line,b.m-a.m);edge(b.p,a.p,line,b.m-a.m);
      }
    }
    function path(from,to){
      if(!adj.has(from)||!adj.has(to)||from===to)return [];
      const cost=new Map([[from,0]]),prev=new Map(),open=new Set([from]);
      while(open.size){
        let p;
        for(const q of open)if(!p||cost.get(q)<cost.get(p))p=q;
        open.delete(p);
        if(p===to)break;
        for(const edge of adj.get(p)){
          const {q,line,d}=edge;
          const c=cost.get(p)+d+(prev.has(p)&&prev.get(p).line!==line?190:0);
          if(c>=(cost.get(q)??Infinity))continue;
          cost.set(q,c);prev.set(q,edge);open.add(q);
        }
      }
      const path=[];
      for(let q=to;q!==from;){
        const edge=prev.get(q);
        if(!edge)return [];
        if(path[0]?.line===edge.line)path[0].p=edge.p;
        else path.unshift({...edge});
        q=edge.p;
      }
      return path;
    }
    return {adj,path};
  }
  // A coarse index of short surveyed links is enough even on the 40,030 km
  // globe. Query exact segment distances, never a segment midpoint.
  function railIndex(tracks){
    const bins=new Map(),span=1024,segments=[];
    const key=(u,v)=>u*32768+v;
    for(const line of tracks)for(let i=1;i<line.points.length;i++){
      const p=line.points[i-1],q=line.points[i],length=q.s-p.s;
      const u=Math.floor((p.x+q.x)/(2*span)),v=Math.floor((p.z+q.z)/(2*span)),id=key(u,v);
      if(!bins.has(id))bins.set(id,[]);
      const e={p,q,line,dx:(q.x-p.x)/length,dz:(q.z-p.z)/length,length,i};
      bins.get(id).push(e);segments.push(e);
    }
    function visit(x,z,r,fn){
      if(r>span*70){for(const e of segments)fn(e);return;}
      // No link exceeds 800 m. Extend the search by half its possible length.
      const d=r+401,l=Math.floor((x-d)/span),right=Math.floor((x+d)/span);
      const n=Math.floor((z-d)/span),bottom=Math.floor((z+d)/span);
      for(let i=l;i<=right;i++)for(let j=n;j<=bottom;j++){
        const items=bins.get(key(i,j));
        if(items)for(const e of items)fn(e);
      }
    }
    function near(x,z,r=750){
      const m=new Map();
      visit(x,z,r,({line,p,q,dx,dz,length})=>{
        const u=clamp((x-p.x)*dx+(z-p.z)*dz,0,length);
        const X=p.x+dx*u,Z=p.z+dz*u,d2=(X-x)**2+(Z-z)**2;
        if(d2>r*r||d2>=(m.get(line)?.d2??Infinity))return;
        m.set(line,{line,d2,d:Math.sqrt(d2),x:X,z:Z,s:p.s+u,y:p.y+(q.y-p.y)*u/length,bearing:bearing(p,q)});
      });
      return [...m.values()].sort((a,b)=>a.d-b.d);
    }
    return {visit,near,segments};
  }
  const shifted=(p,t,n)=>({x:p.x+t.x*n,z:p.z+t.z*n});
  const unit=(a,b)=>{const d=gap(a,b)||1;return {x:(b.x-a.x)/d,z:(b.z-a.z)/d};};
  const direction=(a,b)=>Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z);
  const rotate=(v,a)=>({x:v.x*Math.cos(a)-v.z*Math.sin(a),z:v.x*Math.sin(a)+v.z*Math.cos(a)});
  const railCenter=p=>p.halt?p:{x:p.x,z:p.z-25};
  function layStations(tracks){
    const halts=[],index=new Map(),ends=new Map();
    for(const [number,line] of tracks.entries()){
      line.number=number;
      line.stations=line.stops.map((name,k)=>{
        let p=G.terminals.get(name);
        const id='halt-'+line.id+'-'+k;
        if(!p){
          const [lon,lat]=SB.globeData.stations[name],{x,z}=G.project(lon,lat);
          const alias=name==='庆盛'?' 南沙北':'';
          p={x,z,lon,lat,id,name:name+'站',halt:k,lines:[line],kind:'rail',category:'铁路',priority:2,
             gate:{x,z},spots:[],search:(name+'站'+alias+' '+line.name).toLowerCase(),
             note:line.name+' · '+line.stops[k-1]+' ⇄ '+line.stops[k+1]+(alias?' · 现名南沙北站':'')};
          halts.push(p);
        }
        if(k&&k<line.stops.length-1)index.set(id,p);
        return {p,center:railCenter(p)};
      });
      for(const [i,stop] of line.stations.entries()){
        const {p,center}=stop,prev=line.stations[i-1]?.center,next=line.stations[i+1]?.center;
        const a=prev&&unit(prev,center),b=next&&unit(center,next);
        const heading=a&&b?unit({x:0,z:0},{x:a.x+b.x,z:a.z+b.z}):a||b;
        // A station's two approaches use one straight platform section.
        const t=p.halt?heading:{x:Math.sign(heading.x)||1,z:0};
        for(const [other,sign] of [[prev,-1],[next,1]])if(other){
          const axis={x:sign*t.x,z:sign*t.z},bearing=unit(center,other);
          const side={axis,delta:direction(axis,bearing),line};
          if(!p.halt){
            const key=p.id+':'+axis.x;
            if(!ends.has(key))ends.set(key,[]);
            ends.get(key).push(side);
          }
          stop[sign<0?'approach':'departure']=side;
        }
      }
    }
    // Turnouts leave a common tangent then fan out, in geographic order.
    // Close parallel services get different routes through the switch throat.
    for(const sides of ends.values()){
      sides.sort((a,b)=>a.delta-b.delta);
      for(const [i,side] of sides.entries()){
        const cap=1.65-(sides.length-1-i)*.23;
        side.delta=clamp(side.delta,i?sides[i-1].delta+.23:-1.65,cap);
        side.shared=sides.length>1;
      }
    }
    return {halts,index};
  }
  function layTrack(line){
    const pts=[],stops=line.stations;
    let length=0,odometer=0;
    function append(point,curve=false){
      const {x,z}=point;
      if(pts.length){
        const last=pts.at(-1),d=gap(last,point);
        if(d<.001)return;
        if(d>800){
          const count=Math.ceil(d/800);
          for(let i=1;i<count;i++)append(mix(last,point,i/count));
          append(point,curve);
          return;
        }
        length+=d;odometer+=G.range(last,point);
      }
      pts.push({x,z,s:length,m:odometer,y:platform,curve});
    }
    function approach(stop,other,exit){
      const span=gap(stop,other),axis=exit.axis;
      const road=[stop,shifted(stop,axis,100)];
      // A circular easing into the open line preserves wheel clearance even
      // when an east-west terminal serves a northbound express.
      const angle=exit.delta;
      const radius=exit.shared?360:clamp(span*.075,480,1650);
      const turn=Math.min(exit.shared?442:Math.abs(angle)*radius,span*.168);
      const n=Math.max(2,Math.ceil(turn/22));
      if(turn>1){
        for(let i=1;i<=n;i++){
          const a=angle*(i-.5)/n;
          road.push(shifted(road.at(-1),rotate(axis,a),turn/n));
        }
      }
      return road;
    }
    // Route clear of a third district. The alternatives keep the same
    // bearing, with a smooth horizontal deflection either side of the block.
    function bypass(a,b,leaving,entering){
      const span=gap(a,b),t=unit(a,b),n={x:-t.z,z:t.x};
      const boxes=[];
      for(const p of G.places){
        if(p===leaving||p===entering)continue;
        if(p.x+p.rx+150<Math.min(a.x,b.x)||p.x-p.rx-150>Math.max(a.x,b.x)||
          p.z+p.south+150<Math.min(a.z,b.z)||p.z-p.north-150>Math.max(a.z,b.z))continue;
        const dx=p.x-a.x,dz=p.z+(p.south-p.north)/2-a.z;
        const d=dx*t.x+dz*t.z,off=dx*n.x+dz*n.z;
        const width=p.rx*Math.abs(n.x)+(p.north+p.south)*.5*Math.abs(n.z)+82;
        const size=p.rx*Math.abs(t.x)+(p.north+p.south)*.5*Math.abs(t.z)+120;
        if(d>0&&d<span&&Math.abs(off)<width)boxes.push({d,off,width,size});
      }
      boxes.sort((a,b)=>a.d-b.d);
      const points=[];
      for(const {d,off,width,size} of boxes){
        const away=off-(off<0?-1:1)*(width+85);
        for(const u of [d-size,d+size])if(u>140&&u<span-140)
          points.push(shifted(shifted(a,t,u),n,away));
      }
      return points;
    }
    function bend(a,b,c,d){
      const len=gap(a,d);
      const n=Math.max(5,Math.min(96,Math.ceil(len/25)));
      for(let k=1;k<=n;k++){
        const t=k/n;
        append(mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t),true);
      }
    }
    append(stops[0].center);
    stops[0].s=0;stops[0].m=0;
    for(let j=1;j<stops.length;j++){
      const a=stops[j-1],b=stops[j];
      const left=approach(a.center,b.center,a.departure),right=approach(b.center,a.center,b.approach);
      const u=left.at(-1),v=right.at(-1);
      const path=[u,...bypass(u,v,a.p,b.p),v];
      for(const pt of left.slice(1))append(pt,true);
      const head=unit(left.at(-2),u),tail=unit(v,right.at(-2));
      for(let i=1;i<path.length;i++){
        const s=path[i-1],e=path[i],axis=unit(s,e),reach=Math.min(1900,gap(s,e)*.46);
        const start=i===1?head:unit(path[i-2],e);
        const finish=i===path.length-1?tail:unit(s,path[i+1]);
        const x=shifted(s,axis,reach),z=shifted(e,axis,-reach);
        if(Math.abs(direction(start,axis))>.0015)bend(s,shifted(s,start,reach*.37),shifted(x,axis,-reach*.37),x);
        else append(x);
        append(z);
        if(Math.abs(direction(finish,axis))>.0015)bend(z,shifted(z,axis,reach*.37),shifted(e,finish,-reach*.37),e);
        else append(e);
      }
      for(let i=right.length-2;i>=0;i--)append(right[i],true);
      b.s=length;b.m=odometer;
    }
    line.length=length;line.metres=odometer;line.points=pts;
    for(const [i,p] of pts.entries()){
      const a=pts[i-1],b=pts[i+1];
      p.left=length-p.s;p.limit=97;
      if(a&&b){
        const d=bearing(a,p)-bearing(p,b);
        const radius=(b.s-a.s)/(4*Math.abs(Math.sin(d*.5))||.0001);
        p.limit=clamp(Math.sqrt(radius*1.62),8,97);
      }
    }
    line.trips=[itinerary(line,false),itinerary(line,true)];
  }

  // Solve separate grade crossings. Shared switches have a common level.
  // Track positions at crossings are found on segments (also on long viaducts)
  // so a jump in sampling density can never make an intersection disappear.
  function survey(tracks,spatial){
    const grade=.032;
    function profile(line){
      const p=line.points;
      for(let i=1;i<p.length;i++)p[i].y=Math.max(p[i].y,p[i-1].y-grade*(p[i].s-p[i-1].s));
      for(let i=p.length-2;i>=0;i--)p[i].y=Math.max(p[i].y,p[i+1].y-grade*(p[i+1].s-p[i].s));
    }
    for(const line of tracks){
      // Road decks across rivers and coastal water reach 5.98 m.
      // Keep the whole station level and the underpass clear in either case.
      for(const {p} of line.stations)if(p.halt)
        p.raised=!G.land(p.x,p.z)||SB.waterways.wet(p.x,p.z,34);
      let i=1;
      for(const p of line.points){
        while(i+1<line.stations.length&&line.stations[i].s<p.s)i++;
        const a=line.stations[i-1],b=line.stations[i];
        const left=p.s-a.s,right=b.s-p.s,d=Math.min(left,right);
        // Level approaches to every platform, with space for a ship and
        // a road vehicle below the girders in open country.
        const station=left<=right?a.p:b.p;
        p.y=platform+Math.min(6.4,(station.raised?4.8:0)+Math.max(0,d-140)*.014);
      }
    }
    const over=new Map();
    for(const e of spatial.segments){
      const {line,p,q,dx,dz,length}=e;
      const mid=mix(p,q,.5);
      spatial.visit(mid.x,mid.z,length*.5+27,f=>{
        if(f.line.number>=line.number)return;
        const ax=f.p.x-p.x,az=f.p.z-p.z;
        if(Math.abs(ax)>length+f.length+27||Math.abs(az)>length+f.length+27)return;
        const det=dx*f.dz-dz*f.dx;
        let t=clamp(Math.abs(det)>1e-6?(ax*f.dz-az*f.dx)/det:ax*dx+az*dz,0,length);
        const u=clamp((t*dx-ax)*f.dx+(t*dz-az)*f.dz,0,f.length);
        t=clamp((ax+f.dx*u)*dx+(az+f.dz*u)*dz,0,length);
        if((dx*t-ax-f.dx*u)**2+(dz*t-az-f.dz*u)**2>27**2)return;
        const s=p.s+t,v=f.p.s+u;
        const a=line.stations.reduce((a,b)=>Math.abs(a.s-s)<Math.abs(b.s-s)?a:b);
        const b=f.line.stations.reduce((a,b)=>Math.abs(a.s-v)<Math.abs(b.s-v)?a:b);
        if(a.p===b.p&&Math.max(Math.abs(a.s-s),Math.abs(b.s-v))<550)return;
        const key=line.id+'/'+f.line.id+'/'+Math.round(s/10000);
        if(!over.has(key))over.set(key,{lo:Infinity,hi:Infinity,rows:[]});
        const group=over.get(key);
        group.lo=Math.min(group.lo,Math.abs(a.s-s));group.hi=Math.min(group.hi,Math.abs(b.s-v));
        group.rows.push([e,f]);
      });
    }
    for(const {rows,lo,hi} of over.values()){
      const high=lo>hi?0:1;
      for(const pair of rows){
        const a=pair[high],b=pair[1-high];
        for(const p of [a.p,a.q]){
          p.y=Math.max(p.y,Math.max(b.p.y,b.q.y)+12.6);p.overpass=true;
        }
      }
      profile(rows[0][high].line);
    }
    for(const l of tracks){
      l.trips[1]=itinerary(l,true);
      l.height=s=>sampleTrack(l.trips[0],s).y;
      for(const {p,s} of l.stations)if(p.halt){
        const q=sampleTrack(l.trips[0],s);
        p.at=s;p.y=q.y;p.bearing=q.bearing;
      }
    }
  }
  function prepare(){
    const roads=SB.earthRoads(),lines=G.railLines,tracks=connect(lines);
    const {halts,index}=layStations(tracks);
    for(const line of tracks)layTrack(line);
    const spatial=railIndex(tracks),{near}=spatial;
    survey(tracks,spatial);
    roads.stationRoads(halts,tracks);
    // At a station approach, a curve can skirt the corner of a landmark.
    // Share the measured alignment with terrain grading, trees, buildings
    // and supports. This does not move the station or its neighbours.
    for(const site of G.places)if(site.monument){
      const spans=[],pillars=[];
      const {rx,north,south}=site;
      spatial.visit(site.x,site.z,Math.hypot(rx,Math.max(north,south))+35,e=>{
        const x=e.p.x-site.x,z=e.p.z-site.z,u=e.q.x-site.x,v=e.q.z-site.z;
        if(Math.min(x,u)>rx+24||Math.max(x,u)<-rx-24||
          Math.min(z,v)>south+24||Math.max(z,v)<-north-24)return;
        spans.push({x,z,u,v,dx:e.dx,dz:e.dz,length:e.length});
        for(let s=Math.ceil(e.p.s/32)*32;s<e.q.s;s+=32){
          const d=s-e.p.s,a=x+d*e.dx,b=z+d*e.dz;
          if(Math.abs(a)>rx-4||b<4-north||b>south-4||roads.nearby(a+site.x,b+site.z,9).length)continue;
          const height=e.p.y+(e.q.y-e.p.y)*d/e.length;
          pillars.push([a,b,height,Math.atan2(e.dx,e.dz)]);
        }
      });
      if(!spans.length)continue;
      site.viaduct={spans,pillars,near(x,z,r=0){
        const limit=(9+r)**2;
        for(const a of spans){
          const u=x-a.x,v=z-a.z;
          const d=clamp(u*a.dx+v*a.dz,0,a.length);
          if((u-d*a.dx)**2+(v-d*a.dz)**2<=limit)return true;
        }
        return false;
      }};
    }
    // Generate only visible columns, never a global object every eight
    // metres. The collision queries and renderer share the same predicate.
    const columns=new Map();
    function column(line,s){
      if(s<101||s>line.length-101)return null;
      const id=line.number*1e7+s;
      if(columns.has(id))return columns.get(id);
      const p=sampleTrack(line.trips[0],s);
      const ok=!SB.waterways.wet(p.x,p.z,9)&&!G.at(p.x,p.z,6)&&
        !roads.nearby(p.x,p.z,9).length&&
        !near(p.x,p.z,14).some(n=>n.line!==line&&n.y<=p.y+2);
      if(columns.size>2400)columns.clear();
      columns.set(id,ok?p:null);return ok?p:null;
    }
    for(const p of halts){
      const co=Math.cos(p.bearing),si=Math.sin(p.bearing);
      for(const d of [16,-16,20,-20,24,-24,32,-32,44,-44,58,-58,78,-78,96,-96]){
        const x=p.x+co*d,z=p.z-si*d;
        if(roads.nearby(x,z,8.2).length||G.at(x,z,3)||SB.waterways.wet(x,z,6))continue;
        p.lift=d;break;
      }
      p.lift??=18;
    }
    function clearance(x,z,r=0,above=false){
      let h=0;
      for(const {line,s,y,d} of near(x,z,r+26)){
        if(above&&d<=r+7.5)h=Math.max(h,y+8);
        if(d<r+1.2){
          const p=column(line,32*Math.round(s/32));
          if(p&&Math.hypot(p.x-x,p.z-z)<=r+1.18)h=Math.max(h,p.y);
        }
        for(const {p,s:t} of line.stations){
          if(!p.halt||Math.abs(t-s)>r+115)continue;
          if(above&&d<=r+15.5)h=Math.max(h,p.y+7);
          if(p.lift&&Math.hypot(p.x+Math.cos(p.bearing)*p.lift-x,p.z-Math.sin(p.bearing)*p.lift-z)<=r+2.2)
            h=Math.max(h,p.y+4);
        }
      }
      return h;
    }
    // A 650 m margin covers both boarding and the station scenery range.
    // A moving player only needs the bucket they occupy.
    const buckets=new Map(),none=[],key=(i,j)=>i*32768+j;
    for(const p of halts)
      for(let i=Math.floor((p.x-650)/2048);i<=Math.floor((p.x+650)/2048);i++)
        for(let j=Math.floor((p.z-650)/2048);j<=Math.floor((p.z+650)/2048);j++){
          const k=key(i,j);
          if(!buckets.has(k))buckets.set(k,[]);
          buckets.get(k).push(p);
        }
    const platformsAt=(x,z)=>buckets.get(key(Math.floor(x/2048),Math.floor(z/2048)))||none;
    return {lines,tracks,halts,index,clearance,near,column,platformsAt,...graph(tracks)};
  }
  // Propagate the braking envelope backwards from curves and the far platform,
  // as in RailVista's speed adviser, with shorter braking distances on this map.
  function itinerary(line,reverse){
    const points=reverse?line.points.slice().reverse().map(p=>({...p,s:p.left,left:p.s})):line.points;
    const from=reverse?line.b:line.a,to=reverse?line.a:line.b;
    let limit=0;
    for(let i=points.length-1;i>=0;i--){
      const p=points[i],next=points[i+1];
      if(next)limit=Math.min(p.limit,Math.sqrt(limit*limit+2*6*(next.s-p.s)));
      p.allowed=limit;
    }
    return {id:to.id,kind:'rail',reverse,line:line.id,points,from:from.id,name:to.name,end:points.at(-1),length:line.length};
  }
  function railNetwork(){return network??=prepare();}
  function stopById(id){
    if(typeof id==='string'&&id.startsWith('water-'))return SB.waterways.index.get(id);
    return G.index.get(id)||(typeof id==='string'&&id.startsWith('halt-')?railNetwork().index.get(id):undefined);
  }
  function railHalt(pos,r=20){
    let best=null;
    for(const p of railNetwork().platformsAt(pos.x,pos.z)){
      if(Math.abs(p.x-pos.x)>135||Math.abs(p.z-pos.z)>135)continue;
      const x=pos.x-p.x,z=pos.z-p.z;
      const u=x*Math.cos(p.bearing)-z*Math.sin(p.bearing),v=x*Math.sin(p.bearing)+z*Math.cos(p.bearing);
      if(Math.abs(v)<105&&Math.abs(u)<14.3&&pos.y>p.y-.3||
        Math.abs(v)<4&&Math.abs(u-p.lift)<4)return p;
      const d=Math.hypot(x,z);
      if(d<r){r=d;best=p;}
    }
    return best;
  }
  function trainTrip(p,target,plan=null){
    const net=railNetwork();
    if(!p?.lines?.length||target===p)return null;
    const link=target?p.lines.find(l=>target.lines?.includes(l)):p.lines[0];
    target??=p===link.b?link.a:link.b;
    let chain;
    if(plan){
      if(!Array.isArray(plan)||plan.length<1||plan.length>60)return null;
      let start=p;chain=[];
      for(const item of plan){
        if(!Array.isArray(item))return null;
        const [id,dest]=item,q=stopById(dest),line=start.lines?.find(l=>l.id===id);
        if(!line||!q?.lines?.includes(line)||q===start)return null;
        chain.push({p:start,q,line});start=q;
      }
      if(start!==target)return null;
    }else chain=link?[{p,q:target,line:link}]:net.path(p,target);
    if(!chain.length)return null;
    const legs=chain.map(({p,q,line})=>directTrip(p,q,line)),marks=[],points=[];
    let length=0;
    for(const [i,leg] of legs.entries()){
      leg.begin=length;
      for(const [j,m] of leg.marks.entries()){
        if(i&&!j){
          const a=points.at(-2),b=points.at(-1),c=leg.points[1];
          const m=marks.at(-1);m.change=leg.line;
          m.reverse=(b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z)<0;
          continue;
        }
        marks.push({...m,s:m.s+length,part:i});
      }
      for(const [j,v] of leg.points.entries())if(!i||j)points.push({...v,s:v.s+length});
      length+=leg.length;
    }
    for(const v of points)v.left=length-v.s;
    const sections=legs.map(l=>[l.line,l.id]);
    return {...legs[0],id:target.id,legs,sections,name:target.name,length,remaining:length,points,marks,end:points.at(-1)};
  }
  function directTrip(p,target,link){
    const stops=link.stations,from=stops.findIndex(o=>o.p===p),to=stops.findIndex(o=>o.p===target);
    const reverse=from>to,full=link.trips[+reverse];
    const chain=stops.slice(Math.min(from,to),Math.max(from,to)+1);
    if(reverse)chain.reverse();
    // Chainage for the dispatcher and driver is geodesic. Keep each point's
    // plane coordinate as well for wheelbase, sleepers and camera offsets.
    const marks=chain.map(({m,p})=>({p,s:Math.abs(m-stops[from].m)})),length=marks.at(-1).s;
    const start=stops[from],end=stops[to];
    const lo=Math.min(start.s,end.s),hi=Math.max(start.s,end.s);
    const points=full.points.filter(o=>{
      const u=reverse?o.left:o.s;
      return u>=lo-.0001&&u<=hi+.0001;
    }).map(o=>{
      const s=Math.abs(o.m-start.m);
      return {...o,s,left:length-s,plane:o.s};
    });
    points.at(-1).allowed=0;
    return {id:target.id,from:p.id,fromIndex:from,toIndex:to,reverse,marks,name:target.name,points,
      length,kind:'rail',line:link.id,end:points.at(-1),i:1,remaining:length};
  }
  function sampleTrack(route,s){
    const pts=route.points;
    let l=1,r=pts.length-1;
    while(l<r){const mid=(l+r)>>1;if(pts[mid].s<s)l=mid+1;else r=mid;}
    const p=pts[l-1],q=pts[l],t=clamp((s-p.s)/(q.s-p.s),0,1);
    return {...mix(p,q,t),y:p.y+(q.y-p.y)*t,bearing:bearing(p,q),i:l,
      limit:Math.min(97,Math.sqrt(q.allowed*q.allowed+12*Math.max(0,q.s-s)))};
  }
  function railMesh(originX,originZ,range,high,roads){
    const {near,halts,column}=railNetwork(),group=new T.Group();
    group.position.set(originX,0,originZ);
    const b=new SB.models.MW.Batch(),q=new T.Quaternion(),rot=new T.Euler(0,0,0,'YXZ');
    const point=(x,y,z)=>[x-originX,y,z-originZ];
    for(const {line,s:station} of near(originX,originZ,range+150)){
      const pts=line.points;
      const from=Math.max(0,station-range*2.2-300),to=Math.min(line.length,station+range*2.2+300);
      if(!high)for(let s=Math.ceil(from/32)*32;s<to;s+=32){
        const p=column(line,s);
        if(!p)continue;
        const {x,y,z}=p;
        if(Math.hypot(x-originX,z-originZ)<range)b.pillar(0x9aabab,x-originX,-4,z-originZ,1.12,y+3,1.22,9);
      }
      for(let i=sampleTrack(line.trips[0],from).i;i<pts.length&&pts[i-1].s<to;i++){
        const a=pts[i-1],v=pts[i],length=v.s-a.s;
        const dx=(v.x-a.x)/length,dz=(v.z-a.z)/length;
        const projection=(originX-a.x)*dx+(originZ-a.z)*dz;
        if(Math.hypot(a.x+dx*clamp(projection,0,length)-originX,a.z+dz*clamp(projection,0,length)-originZ)>range)continue;
        const start=Math.max(a.s,Math.floor((a.s+projection-range)/24)*24,100);
        const end=Math.min(v.s,Math.ceil((a.s+projection+range)/24)*24,line.length-100);
        if(end<=start)continue;
        const angle=Math.atan2(dx,dz);
        for(let s=start;s<end;){
          const to=Math.min(end,s+24),m=(s+to)*.5,grade=(v.y-a.y)/length;
          const y1=a.y+(s-a.s)*grade,y2=a.y+(to-a.s)*grade,y=(y1+y2)*.5;
          const x=a.x+dx*(m-a.s)-originX,z=a.z+dz*(m-a.s)-originZ;
          const size=Math.hypot(to-s,y2-y1);
          q.setFromEuler(rot.set(-Math.atan2(y2-y1,to-s),angle,0));
          b.box(0x93a5aa,x,y-1.15,z,10.8,1.21,size+.34,q);
          b.box(0x544e45,x,y-.51,z,9.6,.12,size+.26,q);
          if(!high&&Math.hypot(x,z)>245&&!near(x+originX,z+originZ,19).some(p=>p.line!==line&&Math.abs(p.y-y)<9))for(const side of [-1,1]){
            for(const gauge of [-.7175,.7175]){
              const d=2.57*side+gauge;
              b.box(0xc6d1d7,x+d*dz,y-.062,z-d*dx,.145,.14,size+.23,q);
            }
            b.box(0x9eacb4,x+side*5.31*dz,y+.16,z-side*5.31*dx,.17,.82,size+.24,q);
          }
          s=to;
        }
      }
    }
    for(const p of halts){
      const x=p.x-originX,z=p.z-originZ,d=Math.hypot(x,z);
      if(d>range)continue;
      const co=Math.cos(p.bearing),si=Math.sin(p.bearing),h=p.y;
      q.setFromEuler(rot.set(0,p.bearing,0));
      const box=(color,u,y,v,w,a,l)=>b.box(color,x+u*co+v*si,y,z-u*si+v*co,w,a,l,q);
      if(high||d>628)for(const s of [-1,1]){
        box(0xb2bfc1,8.8*s,h,0,7.22,1.75,37);
        box(0xecbb49,5.44*s,h+.91,0,.38,.08,27.9);
        box(0x23657c,7.7*s,h+6.38,0,5.84,.31,26);
        for(let u=-12;u<=12;u+=6)box(0x547383,9.35*s,h+3.51,u,.28,5.64,.31);
        if(!high&&d<260){
          const a=p.bearing+(s>0?Math.PI/2:-Math.PI/2);
          SB.roadBoard(group,p.name,x+s*10.35*co,h-.06,z-s*10.35*si,a,8,1.51,'#145175');
        }
      }
      if(p.lift){
        const u=p.lift;
        box(0x557284,u,(h-2)/2,0,3.54,h+6,3.84);
        box(0x81c2d3,u,(h+1)/2,0,3.76,h+4,3.18);
        if(Math.abs(u)>10)box(0xcfd7d7,(u+Math.sign(u)*10)*.5,h+.48,0,Math.abs(u)-10,.69,3.65);
        box(0x24384b,u,1.18,0,3.78,2.36,1.94);
        if(!high&&d<260){
          const a=p.bearing-Math.sign(u)*Math.PI/2;
          SB.roadBoard(group,p.name,x+u*co-1.9*Math.sign(u)*co,3.84,z-u*si+1.9*Math.sign(u)*si,a,4.8,1,'#155769');
        }
      }
    }
    if(!b.p.length)return null;
    group.add(b.build());return group;
  }
  return {railNetwork,trainTrip,railMesh,sampleTrack,railPlatform:platform,railHalt,stopById};
})());
