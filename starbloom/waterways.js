'use strict';
SB.bayLevel=z=>-.29-4.56*(1-SB.T.MathUtils.smoothstep(Math.abs(z),313,354));
// One graph in Earth metres. A water hit, the line painted on either chart,
// the terrain cut and a river journey all refer to the same centreline.
SB.waterways=(()=>{
  const {earthGeo:G,clamp}=SB,[labels,encoded]=SB.channels;
  function* readChannels(){
    const src=SB.inflate(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));
    let i=0;
    function uint(){
      let n=0,k=0,c;
      do{c=src[i++];n|=(c&127)<<k;k+=7;}while(c&128);
      return n;
    }
    const span=G.index.get('sight-SFO');
    if(span){
      const {x,z}=span;
      yield [labels.push(['金门海峡',1,'旧金山 海湾 金门大桥'])-1,x-5800,z+542,x-362,z,x+362,z,x+6000,z+1490];
    }
    for(const [code,{course,name,alias}] of Object.entries(SB.tours||{})){
      const p=G.index.get('sight-'+code);
      if(!p)continue;
      const ring=[labels.push([name,6,alias])-1];
      for(const [x,z] of course)ring.push(p.x+x,p.z+z);
      yield ring;
    }
    while(i<src.length){
      const id=uint(),n=uint(),row=[id];
      for(let k=0;k<n;k++){
        const u=uint();
        row.push((k<2?0:row[k-1])+((u>>>1)^-(u&1)));
      }
      yield row;
    }
  }
  const cells=new Map(),nodes=[],junctions=new Map(),arcs=[],ways=new Map(),segments=[];
  const spacing=8192,margin=260,cell=(i,j)=>i*262144+j;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  // Most river vertices have exactly two neighbours. Keep links and
  // sparse water cells compact, without reserving a growable buffer
  // for every kilometre of river.
  function attach(n,e){
    if(!n.links)n.links=[e];
    else if(n.links.length===1)n.links=[n.links[0],e];
    else n.links.push(e);
  }
  function node(x,z){
    const k=x*33554432+z;
    if(!junctions.has(k)){
      const point={x,z,i:nodes.length,links:null,group:null};
      nodes.push(point);junctions.set(k,point);
    }
    return junctions.get(k);
  }
  function indexReach(e){
    const {a,b:{x,z},dx,dz}=e;
    // Clip each reach to a column before enumerating rows. An oblique
    // estuary can span hundreds of kilometres, even on the overview map.
    for(let u=Math.floor((Math.min(a.x,x)-margin)/spacing);u<=Math.floor((Math.max(a.x,x)+margin)/spacing);u++){
      const v0=dx?a.z+dz*clamp((u*spacing-margin-a.x)/dx,0,1):a.z;
      const v1=dx?a.z+dz*clamp(((u+1)*spacing+margin-a.x)/dx,0,1):z;
      for(let v=Math.floor((Math.min(v0,v1)-margin)/spacing);v<=Math.floor((Math.max(v0,v1)+margin)/spacing);v++){
        const k=cell(u,v),list=cells.get(k);
        if(!list)cells.set(k,[e]);
        else if(list.length===1)cells.set(k,[list[0],e]);
        else list.push(e);
      }
    }
  }
  for(const [id,...xy] of readChannels()){
    const [name,rank,alias]=labels[id];
    const town=rank===8&&G.index.get(alias);
    const radius=rank===8?(town?.id==='bay'?51:town?.scroll?19:5):[0,82,68,43,32,25,21,17][rank];
    let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
    const arc={name,rank,alias,town,radius,points:[],length:0};
    for(let i=0;i<xy.length;i+=2){
      const x=xy[i],z=xy[i+1],b=node(x,z),a=arc.points.at(-1);
      west=Math.min(west,x);east=Math.max(east,x);north=Math.min(north,z);south=Math.max(south,z);
      arc.points.push(b);
      if(!a||a===b)continue;
      const dx=x-a.x,dz=z-a.z,len=Math.hypot(dx,dz);
      const e={a,b,arc,dx,dz,len,inv:1/(len*len),radius};
      attach(a,e);attach(b,e);arc.length+=len;segments.push(e);
      if(rank!==7){
        if(!ways.has(name))ways.set(name,[]);
        ways.get(name).push(e);
      }
      indexReach(e);
    }
    arcs.push(Object.assign(arc,{west,north,east,south}));
  }
  junctions.clear();
  const lerp=(e,t)=>({x:e.a.x+e.dx*t,z:e.a.z+e.dz*t});
  function projection(x,z,e){
    return clamp(((x-e.a.x)*e.dx+(z-e.a.z)*e.dz)*e.inv,0,1);
  }
  function at(x,z){return cells.get(cell(Math.floor(x/spacing),Math.floor(z/spacing)));}
  function query(x,z,r){
    if(r<=margin)return at(x,z);
    if(r>250000)return segments;
    const group=new Set();
    for(let i=Math.floor((x-r)/spacing);i<=Math.floor((x+r)/spacing);i++)
      for(let j=Math.floor((z-r)/spacing);j<=Math.floor((z+r)/spacing);j++){
        const list=cells.get(cell(i,j));
        if(list)for(const e of list)group.add(e);
      }
    return group;
  }
  function closest(x,z,r=90,list=query(x,z,r),shore=false){
    if(!list)return null;
    let best=r,edge=null,t=0,d=0;
    for(const e of list){
      const v=projection(x,z,e),a=e.a.x+e.dx*v-x,b=e.a.z+e.dz*v-z;
      const l=Math.sqrt(a*a+b*b),gap=shore?l-e.radius:l;
      if(gap>=best)continue;
      best=gap;d=l;edge=e;t=v;
    }
    if(!edge)return null;
    return {...lerp(edge,t),name:edge.arc.name,t,d,edge,radius:edge.radius,bearing:Math.atan2(-edge.dx,-edge.dz)};
  }
  // High-resolution harbour surveys are independent of the long-distance
  // graph. A signed 16 m grid keeps bridge ramps, hulls and earth tiles on
  // the same shoreline without testing thousands of polygon edges per step.
  const charts=new Map();
  let lastKey,field,shapes;
  const decode=data=>SB.inflate(Uint8Array.from(atob(data),c=>c.charCodeAt(0)));
  function shoreDepth(x,z){
    if(!SB.floods)return Infinity;
    const i=Math.floor(x/1024),j=Math.floor(z/1024),id=i*65536+j;
    if(id!==lastKey){
      lastKey=id;
      const blob=SB.floods[i*32768+j];
      field=blob&&charts.get(id);
      if(blob&&!field){
        field=new Int8Array(decode(blob));
        if(charts.size===36)charts.delete(charts.keys().next().value);
        charts.set(id,field);
      }
    }
    if(!field)return Infinity;
    const a=(x-i*1024)/16,b=(z-j*1024)/16,u=Math.floor(a),v=Math.floor(b);
    const k=v*65+u,dx=a-u,dz=b-v;
    const d=(field[k]*(1-dx)+field[k+1]*dx)*(1-dz)+(field[k+65]*(1-dx)+field[k+66]*dx)*dz;
    return d<83?d:Infinity;
  }
  function drawShores(c,l,n,r,s,water){
    if(!SB.riverShapes)return;
    if(!shapes){
      shapes=JSON.parse(new TextDecoder().decode(decode(SB.riverShapes))).map(rings=>{
        let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
        const path=new Path2D();
        for(const row of rings){
          path.moveTo(row[0],row[1]);
          for(let i=0;i<row.length;i+=2){
            x=Math.min(x,row[i]);X=Math.max(X,row[i]);z=Math.min(z,row[i+1]);Z=Math.max(Z,row[i+1]);
            if(i)path.lineTo(row[i],row[i+1]);
          }
          path.closePath();
        }
        return {x,z,X,Z,path};
      });
    }
    c.fillStyle=water?'#187fa7':'#146b96';
    for(const q of shapes)if(q.x<r&&q.X>l&&q.z<s&&q.Z>n)c.fill(q.path,'evenodd');
  }
  // Signed distance to the closest bank. Use a wider mouth outside the
  // narrow stone quays, so the 16 m terrain grid cannot seal a town entrance.
  function bank(x,z,terrain=false){
    const edges=at(x,z);
    let gap=shoreDepth(x,z);
    if(edges)for(const e of edges){
      const t=projection(x,z,e),u=e.a.x+t*e.dx-x,v=e.a.z+t*e.dz-z;
      gap=Math.min(gap,Math.sqrt(u*u+v*v)-(terrain?Math.max(e.radius,17):e.radius));
    }
    return gap;
  }
  const wet=(x,z,pad=0)=>bank(x,z)<=pad;
  const sea=(x,z)=>Math.abs(z)<G.pole&&!G.land(x,z)&&!G.at(x,z,23);
  function localWater(x,z,under=true){
    const p=G.at(x,z);
    if(!p)return wet(x,z)||sea(x,z);
    const u=x-p.x,v=z-p.z;
    if(p.span)return SB.spanWater(u,v,under);
    if(p.precinct?.relief&&SB.precinctWater)return SB.precinctWater(p,u,v);
    if(p.monument)return SB.surveyWater?SB.surveyWater(p,u,v,under):wet(x,z);
    if(p.scroll){
      const h=SB.models.ink;
      return Math.abs(u-h.riverCenter(p.scroll,v))<h.riverWidth(p.scroll,v)-1.2&&
        (under||h.bridgeY(p.scroll,u,v)==null);
    }
    if(p.id==='bay')return Math.abs(u)<51&&(under||Math.abs(v-SB.models.town.bridge)>13);
    if(!towns.has(p))return false;
    const arch=[1,10].includes(p.profile);
    return Math.abs(v+(arch?8:54))<4.91&&(under||Math.abs(u-(arch?0:33))>2.59);
  }
  const towns=new Set(arcs.map(q=>q.town).filter(Boolean));
  // Only compute a profile for a visible / driven road. A single linear
  // interpolation is used by the tyres and the rendered bridge vertices.
  // Long links are only profiled around the currently visible road. Sixty
  // metres of overlap covers the grade limiter and both smoothing passes.
  const profiles=new Map(),windowLength=1152;
  function deckProfile(e,m=0){
    if(e.length<2*windowLength)return profile(e);
    const k=Math.max(0,Math.min(Math.ceil(e.length/windowLength)-1,Math.floor(m/windowLength)));
    const key=e.id+':'+k;
    if(profiles.has(key))return profiles.get(key);
    const start=Math.max(0,k*windowLength-72),end=Math.min(e.length,(k+1)*windowLength+72);
    const pos=t=>({x:e.a.x+e.dx*t/e.length,z:e.a.z+e.dz*t/e.length});
    const a=start?pos(start):e.a,b=end===e.length?e.b:pos(end);
    const part=profile({kind:e.kind==='quay'&&end!==e.length?'highway':e.kind,
      a,b,dx:b.x-a.x,dz:b.z-a.z,length:end-start,offset:start});
    if(profiles.size>=128)profiles.delete(profiles.keys().next().value);
    profiles.set(key,part);
    return part;
  }
  function deckCuts(e,from,to){
    const cuts=[from];
    const a=Math.floor(from/windowLength),b=Math.ceil(to/windowLength);
    for(let k=a;k<b;k++){
      const p=deckProfile(e,k*windowLength);
      if(!p.raised)continue;
      const left=Math.max(from,k*windowLength),right=Math.min(to,(k+1)*windowLength);
      for(let j=Math.max(1,Math.ceil((left-p.offset)/p.step));j<p.n;j++){
        const t=p.offset+j*p.step;
        if(t>=right)break;
        if(t<=cuts.at(-1)+.0001)continue;
        const h=p.deck[j];
        if(h===p.deck[j+1]&&h===p.deck[j-1]&&t-cuts.at(-1)<24)continue;
        if(h===0&&p.deck[j+1]===0&&p.deck[j-1]===0)continue;
        cuts.push(t);
      }
    }
    cuts.push(to);
    return cuts;
  }
  function profile(e){
    if(e.span)return e.span;
    const n=Math.max(1,Math.ceil(e.length/3)),step=e.length/n,deck=new Float32Array(n+1);
    e.span={n,step,deck,offset:e.offset||0,raised:false};
    if(['street','access'].includes(e.kind))return e.span;
    for(let i=0;i<=n;i++){
      const x=e.a.x+e.dx*i/n,z=e.a.z+e.dz*i/n;
      // At a junction use the same field from all incident directions.
      // The short ramp on the town ring meets the existing streets at grade.
      const gap=bank(x,z);
      let up=gap<0?4.65:Math.max(0,4.65-gap*.157);
      if(gap<27&&gap>=0){
        const q=closest(x,z,90,at(x,z),true);
        if(q?.radius===5)up=Math.max(0,3.98-.257*gap);
      }
      const ocean=e.kind!=='bypass'&&!G.land(x,z);
      if(up||ocean){
        let room=1e4,inlet=false;
        for(const p of G.nearby(x,z,118)){
          const edge=Math.max(Math.abs(x-p.x)-p.rx,z-p.z-p.south,p.z-p.north-z);
          if(edge>80)continue;
          room=Math.min(room,edge);
          if(towns.has(p)){
            const offset=p.scroll?Math.abs(x-p.x-SB.models.ink.riverCenter(p.scroll,z-p.z)):
              p.id==='bay'?Math.abs(x-p.x):Math.abs(z-p.z+([1,10].includes(p.profile)?8:54));
            const w=p.scroll?21:p.id==='bay'?51:5;
            if(offset<w+36){
              inlet=true;
              const local=clamp((w+(w===5?15:32)-offset)*(w===5?.264:.15),0,w===5?3.96:4.8);
              up=Math.max(Math.min(up,Math.max(0,(edge-1)*.145)),local);
            }
          }
        }
        if(!inlet)up=Math.min(up,Math.max(0,(room-1)*.145));
        // Keep the turning apron of a coastal ring road at street level.
        // A short station spur may be entirely within that apron.
        if(ocean)up=Math.max(up,clamp((room-15)*.147,0,5.9));
      }
      if(e.kind==='quay')up=Math.min(up,Math.max(0,(e.length-i*step-8)*.154));
      deck[i]=up;
      if(up)e.span.raised=true;
    }
    if(!e.span.raised)return e.span;
    const grade=.171*step;
    for(let j=1;j<n;j++)deck[j]=Math.max(deck[j],deck[j-1]-grade);
    for(let j=n-1;j>0;j--)deck[j]=Math.max(deck[j],deck[j+1]-grade);
    // Keep the first and last samples shared with the approach. A short
    // bridge over a narrow canal has steeper abutments than an open viaduct.
    for(let j=1;j<=Math.min(n-1,12);j++){
      deck[j]=Math.min(deck[j],deck[0]+j*step*.242);
      deck[n-j]=Math.min(deck[n-j],deck[n]+j*step*.242);
    }
    // A fork and the first strip of each exit must remain coplanar.
    // Limit both gradients until clear of the turn apron. The very short
    // bascules over city canals meet side streets in only twenty metres.
    if(e.kind!=='bypass')for(const end of [e.a,e.b]){
      const reach=Math.min(end.radius||0,e.length*.32);
      if(!reach)continue;
      const origin=end===e.a?0:n,inc=end===e.a?1:-1,h=deck[origin];
      for(let i=1;i<n&&i*step<reach+34;i++){
        const j=origin+inc*i,limit=Math.max(0,i*step-reach)*.196;
        deck[j]=clamp(deck[j],h-limit,h+limit);
      }
    }
    for(let k=0;k<2;k++){
      const copy=deck.slice();
      for(let j=1;j<n;j++)deck[j]=(copy[j-1]+copy[j]*2+copy[j+1])*.25;
    }
    return e.span;
  }
  function deck(e,m){
    if(e.kind==='westminster')return SB.londonBridge.y(e.a.x-e.a.place.x+m*e.dx/e.length)-.04;
    if(e.kind==='span')return SB.spanHeight(e.a.z-e.a.place.z+m*e.dz/e.length)-.04;
    const q=deckProfile(e,m);
    if(!q.raised)return 0;
    const u=clamp((m-q.offset)/q.step,0,q.n),k=Math.min(q.n-1,Math.floor(u));
    return q.deck[k]+(q.deck[k+1]-q.deck[k])*(u-k);
  }
  function bridge(x,z,roads=SB.earthRoads(),radius=5.32){
    let chosen=null,best=radius*radius;
    for(const e of roads.nearby(x,z,radius)){
      const d=SB.roadDistance2(e,x,z);
      if(d>best)continue;
      best=d;chosen=e;
    }
    return chosen?deck(chosen,projection(x,z,chosen)*chosen.length):null;
  }
  // Route markers are water coordinates, never a second town spawn.
  // Keep one named search result per river plus selected quays.
  const index=new Map(),places=[];
  function port(title,name,e,u,quay=null){
    if(!e||index.has('water-'+title))return;
    const {x,z}=lerp(e,u),id='water-'+title;
    const p={id,x,z,gate:{x,z},name:title,category:'水路',river:name,water:true,quay,
      priority:e.arc.rank===8?1:Math.max(2,7-e.arc.rank),spots:[],
      note:name+' · 快艇航道 · 近岸 E 上下船',
      search:[title,name,e.arc.alias,'水路 码头 河流 快艇',title.replace(/[\s·]/g,'')].join(' ').toLowerCase()};
    places.push(p);index.set(id,p);
  }
  const quays=[];
  // Orient a short walkable jetty from deep water toward a clear bank.
  // Keep its head out of every navigable centreline, including side channels.
  function landing(at,e,roads,title){
    const angle=Math.atan2(e.dx,e.dz)+Math.PI/2;
    const broad=shoreDepth(at.x,at.z)<0;
    let best=null;
    for(const dir of [0,Math.PI])for(const turn of [0,.24,-.24,.48,-.48,.79,-.79]){
      const yaw=angle+dir+turn,ux=Math.sin(yaw),uz=Math.cos(yaw);
      const bias=(title==='外滩'&&ux>0?1620:0)+Math.abs(turn)*45+(uz>0?2:0);
      if(best&&bias>=best.score)continue;
      for(let d=10;d<(broad?1590:e.radius+47);d+=3){
        if(best&&d+bias>=best.score)break;
        const x=at.x+d*ux,z=at.z+d*uz;
        if(G.at(x,z,3))break;
        const gap=bank(x,z,true);
        if(gap<11)continue;
        if(!G.land(x,z)||!G.land(x-ux*2.4,z-uz*2.4))break;
        // End the boat trip at a mooring near the bank, not on a
        // kilometre-long boardwalk in the middle of a broad river.
        const offset=d>99?d-64:0;
        let clear=true;
        for(let t=offset;t<=d+3;t+=3){
          const a=at.x+t*ux,b=at.z+t*uz;
          if(roads.nearby(a,b,9).length||t-offset>=10&&closest(a,b,9.4)){
            clear=false;break;
          }
        }
        if(clear&&offset){
          for(let t=0;t<=offset+16;t+=6){
            if(bank(at.x+t*ux,at.z+t*uz,true)>-8){clear=false;break;}
          }
        }
        if(!clear)break;
        const score=d+bias;
        best={ux,uz,yaw,score,d:d-offset,offset,depth:10,x:at.x+ux*offset,z:at.z+uz*offset};
        break;
      }
    }
    return best;
  }
  function approach(q,e,t){
    const a={...lerp(e,t),edge:e,t,group:e.a.group},b={x:q.x,z:q.z,group:a.group};
    const dx=b.x-a.x,dz=b.z-a.z,len=q.offset,radius=14;
    const arc={name:e.arc.name,rank:7,alias:q.port,radius,points:[a,b],length:len,
      west:Math.min(a.x,b.x),east:Math.max(a.x,b.x),north:Math.min(a.z,b.z),south:Math.max(a.z,b.z)};
    const leg={a,b,arc,dx,dz,len,inv:1/(len*len),radius,fairway:a};
    indexReach(leg);
    arcs.push(arc);segments.push(leg);
    return leg;
  }
  function pier(x,z,pad=0){
    for(const q of quays){
      const dx=x-q.x,dz=z-q.z;
      const span=q.d+4+2*pad;
      if(Math.abs(dx)>span||Math.abs(dz)>span)continue;
      const along=dx*q.ux+dz*q.uz,side=dx*q.uz-dz*q.ux;
      if(along>q.d+pad||along<q.depth-pad||Math.abs(side)>(along<q.depth+5+pad?3.85:2.25)+pad)continue;
      return q;
    }
    return null;
  }
  // A separate berth beside the landing stage. Keep a full hull's width
  // clear of the fairway, other channels, bridge decks and the gangway.
  function berth(q,roads){
    for(const side of [1,-1]){
      const along=q.depth+2.55,offset=11.8*side;
      const x=q.x+q.ux*along+q.uz*offset,z=q.z+q.uz*along-q.ux*offset;
      let free=true;
      for(let u=-6;u<=6;u+=2)for(const v of [-2,0,2]){
        const a=x+q.uz*u+q.ux*v,b=z-q.ux*u+q.uz*v;
        if(G.at(a,b,4)||bank(a,b,true)>-3||closest(a,b,8.7)||roads.nearby(a,b,9).length)free=false;
      }
      if(free)return {x,z,offset,along,wooden:quays.length%3!==2};
    }
  }
  function moored(x,z,pad=0){
    for(const q of quays){
      const boat=q.boat;
      if(!boat||Math.abs(x-boat.x)>9+pad||Math.abs(z-boat.z)>9+pad)continue;
      const dx=x-boat.x,dz=z-boat.z;
      if(Math.abs(dx*q.ux+dz*q.uz)<=2+pad&&Math.abs(dx*q.uz-dz*q.ux)<=6.42+pad)return boat;
    }
    return null;
  }
  function makePorts(){
    const roads=SB.earthRoads();
    function available(p,e){
      if(!localWater(p.x,p.z,false))return false;
      if(roads.nearby(p.x,p.z,11).length)return false;
      return !e.arc.town||G.at(p.x,p.z)===e.arc.town;
    }
    const harbours=new Map(Object.entries(SB.tours||{}).map(([code,t])=>[t.name,code]));
    for(const [name,list] of ways){
      if(harbours.has(name)){
        const q=SB.sightDock(G.index.get('sight-'+harbours.get(name)));
        for(const [at,label] of Object.entries(q.info.stops)){
          const title=name.split(' · ')[0]+' · '+label;
          port(title,name,list[at],0);
          const v=index.get('water-'+title);
          if(at==='0')v.landing=q;
          v.priority=at==='0'?6:3;
          v.note=at==='0'?'沿木栈桥登艇 · 按 5 可从景点出发环游':name+' · 可驾驶快艇抵达';
        }
        const circuit={...index.get('water-'+q.port),id:'water-'+name,name,circuit:true};
        q.circuit=circuit;index.set(circuit.id,circuit);
        continue;
      }
      if(name==='支流')continue;
      const sorted=list.slice().sort((a,b)=>b.len-a.len);
      let placed=false;
      for(const e of sorted){
        for(const u of [.5,.25,.75,.12,.88]){
          if(!available(lerp(e,u),e))continue;
          port(name,name,e,u);placed=true;break;
        }
        if(placed)break;
      }
      if(!placed)port(name,name,sorted[0],.5);
    }
    const strait=ways.get('金门海峡');
    if(strait){
      port('金门海峡 · 太平洋','金门海峡',strait[0],.81);
      port('金门海峡 · 旧金山湾','金门海峡',strait[2],.19);
    }
    for(const [name,title,lon,lat] of [
      ['锦江','星落村渡口',104.0866,30.6411],['锦江','成都码头',104.04045,30.66015],
      ['长江','宜宾港',104.63,28.76],['长江','重庆港',106.5863,29.5739],
      ['长江','三峡',110.91,30.85],['长江','武汉港',114.2995,30.5752],
      ['长江','九江港',116,29.74],['长江','南京港',118.73,32.14],
      ['长江','长江口',121.99,31.42],['黄河','兰州渡口',103.79,36.07],
      ['黄河','壶口',110.45,36.14],['黄河','济南渡口',116.93,36.72],
      ['黄河','黄河口',119.1,37.78],['黄浦江','外滩',121.49,31.24],
      ['珠江','广州码头',113.311,23.111],['京杭大运河','通州码头',116.674,39.909],
      ['京杭大运河','杭州码头',120.14,30.31],['漓江','桂林码头',110.3,25.27]
    ]){
      const q=closest(lon*G.scale,-lat*G.scale,55000,ways.get(name));
      if(!q)continue;
      let choice=q,delta=Infinity,site;
      for(const e of ways.get(name)){
        const u=projection(q.x,q.z,e),d=dist(lerp(e,u),q);
        if(d>=delta)continue;
        for(const t of [u,.5,.25,.75,clamp(u-25/e.len,0,1),clamp(u+25/e.len,0,1)]){
          const p=lerp(e,t),gap=dist(p,q);
          if(gap>=delta||!available(p,e))continue;
          const jetty=landing(p,e,roads,title);
          if(!jetty)continue;
          choice={edge:e,t};delta=gap;site={...jetty,name:title};
        }
      }
      if(site){
        site.port=name+' · '+title;
        if(site.offset)choice={edge:approach(site,choice.edge,choice.t),t:1};
        site.boat=berth(site,roads);quays.push(site);
      }
      port(name+' · '+title,name,choice.edge,choice.t,site);
    }
    places.sort((a,b)=>Number(!!b.quay)-Number(!!a.quay)||b.priority-a.priority);
    return places;
  }
  // All points on one reach are connected at shared integer game
  // coordinates. Projections do not split the persistent graph.
  const groups=[];
  for(const start of nodes){
    if(!start.links)start.links=[];
    if(start.group)continue;
    const group={points:[start]};
    groups.push(group);start.group=group;
    for(const n of group.points)for(const edge of n.links){
      const m=edge.a===n?edge.b:edge.a;
      if(!m.group){m.group=group;group.points.push(m);}
    }
  }
  function search(start,goal){
    const a=start.edge,b=goal?.edge;
    if(b&&a.a.group!==b.a.group)return null;
    if(a===b)return [start,goal];
    const best=new Map(),prev=new Map(),heap=[];
    function insert(n,cost,parent){
      if((best.get(n)??Infinity)<=cost)return;
      best.set(n,cost);prev.set(n,parent);
      const item={key:goal?cost+dist(n,goal):cost,n,cost};
      let j=heap.length;
      while(j){
        const i=(j-1)>>1;
        if(heap[i].key<=item.key)break;
        heap[j]=heap[i];j=i;
      }
      heap[j]=item;
    }
    for(const v of [a.a,a.b])insert(v,dist(v,start),null);
    while(heap.length){
      const {n,cost}=heap[0],last=heap.pop();
      if(heap.length){
        let j=0;
        while(j*2+1<heap.length){
          let k=j*2+1;
          if(k+1<heap.length&&heap[k+1].key<heap[k].key)k++;
          if(heap[k].key>=last.key)break;
          heap[j]=heap[k];j=k;
        }
        heap[j]=last;
      }
      if(best.get(n)<cost)continue;
      if(b&&(n===b.a||n===b.b)){
        const out=[goal];
        for(let v=n;v;v=prev.get(v))out.push(v);
        out.push(start);return out.reverse();
      }
      for(const e of n.links)insert(e.a===n?e.b:e.a,cost+e.len,n);
    }
    return goal?null:best;
  }
  // A coarse coast pixel can contain both a city and a river mouth.
  // Keep open-water courses off the dry edges of that pixel. A charted
  // channel through it is safe only inside its banks, clear of moored boats.
  function deep(x,z){
    if(Math.abs(z)>=G.pole||Math.abs(x)>G.width*.5)return false;
    if(at(x,z)&&wet(x,z,-6)&&!G.at(x,z)&&!pier(x,z,3)&&!moored(x,z,3))return true;
    return !G.land(x,z)&&!G.land(x-20,z-20)&&!G.land(x+20,z-20)&&
      !G.land(x-20,z+20)&&!G.land(x+20,z+20)&&!G.at(x,z,58)&&
      (!at(x,z)||!pier(x,z,3)&&!moored(x,z,3));
  }
  function across(a,b){
    const length=dist(a,b);
    if(!length)return true;
    const steps=Math.ceil(length/Math.min(1850,Math.max(16,length/120)));
    for(let i=1;i<steps;i++){
      const t=i/steps;
      if(!deep(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;
    }
    return true;
  }
  // Compare the sailing distance to each outlet, not just its air-line
  // distance. A city canal or a sheltered inlet can be closer but landlocked.
  function outlets(q){
    if(!q.edge)return [{point:q,cost:0}];
    const group=q.edge.a.group;
    if(!group.mouths)group.mouths=group.points.filter(n=>sea(n.x,n.z)&&deep(n.x,n.z));
    const ports=[];
    if(sea(q.x,q.z))ports.push({point:q,cost:0});
    if(group.mouths.length){
      const costs=search(q,null);
      for(const n of group.mouths){
        if(!costs.has(n))continue;
        ports.push({point:{x:n.x,z:n.z,edge:n.links[0]},cost:costs.get(n)});
      }
    }
    return ports;
  }
  function seaRoute(a,b){
    const starts=outlets(a),goals=outlets(b);
    if(!starts.length||!goals.length)return null;
    const pairs=[];
    for(const u of starts)for(const v of goals)
      pairs.push({u:u.point,v:v.point,cost:u.cost+v.cost+dist(u.point,v.point)});
    pairs.sort((p,q)=>p.cost-q.cost);
    for(const {u,v} of pairs.slice(0,80))if(across(u,v))return [u,v];
    let best=Infinity;
    // Search once for the whole coast. Individual basins often have
    // several mouths, only some of which are reachable around an island.
    const span=dist(a,b);
    for(const step of new Set([Math.max(750,Math.min(122000,Math.round(span/74))),Math.max(425,Math.min(18500,span/161))])){
      const open=[],visits=new Map(),limit=13500;
      for(const {point,cost} of starts){
        open.push({x:point.x,z:point.z,i:Math.round(point.x/step),j:Math.round(point.z/step),
          g:cost,f:cost+dist(point,b),point});
      }
      let end,last;
      while(open.length&&visits.size<limit){
        let k=0;
        for(let i=1;i<open.length;i++)if(open[i].f<open[k].f)k=i;
        const p=open[k];open[k]=open.at(-1);open.pop();
        if(p.f>=best)break;
        if(!p.point&&p.g>visits.get(p.i*131072+p.j))continue;
        for(const {point,cost} of goals){
          if(Math.abs(p.x-point.x)>step*4||Math.abs(p.z-point.z)>step*4)continue;
          const score=p.g+dist(p,point)+cost;
          if(score<best&&across(p,point)){best=score;end=point;last=p;}
        }
        for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
          const i=p.i+u,j=p.j+v,id=i*131072+j,x=i*step,z=j*step;
          const g=p.g+Math.hypot(x-p.x,z-p.z);
          if((visits.get(id)??Infinity)<=g||!deep(x,z))continue;
          const q={x,z,i,j,g,parent:p};
          q.f=g+dist(q,b)*1.1;
          if(q.f>=best||!across(p,q))continue;
          open.push(q);visits.set(id,g);
        }
      }
      if(last){
        const path=[end];
        for(let v=last;v;v=v.parent){
          while(path.length>1&&across(v,path.at(-2)))path.pop();
          path.push(v.point||v);
        }
        return path.reverse();
      }
    }
    return null;
  }
  function dock(p,limit=1600){
    const {x,z}=p.gate||p;
    const wide=shoreDepth(x,z)<0;
    const q=closest(x,z,wide?Math.max(1700,limit):limit);
    if(q&&(wide||q.d<=q.radius+4))return q;
    if(sea(x,z))return {x,z,d:0};
    if(q)return q;
    return null;
  }
  function voyage(target,points,gap,name,local=false){
    if(points.length<2)return null;
    const left=points.map(()=>0);
    for(let i=points.length-2;i>=0;i--)left[i]=left[i+1]+dist(points[i],points[i+1]);
    return {kind:'water',points,left,name:target.name||name||'海面选点',id:target.water?target.id:undefined,
      end:points.at(-1),gap,length:left[0],remaining:left[0],i:1,local};
  }
  // Manual helm input can leave the centre line several hundred metres
  // away. Use the same obstruction-aware routing as the lake excursions to
  // rejoin the river or reach a pin on either side of the fairway.
  function navigable(x,z){
    return !G.at(x,z,5)&&bank(x,z,true)<-8&&!pier(x,z,5)&&!moored(x,z,5);
  }
  function soundings(a,b){
    return SB.navigable(a,b,navigable,true);
  }
  function route(p,target){
    const home=G.at(p.x,p.z),to=target.gate||target;
    if(home?.monument&&!home.span&&SB.localVoyage&&G.contains(home,to.x,to.z)){
      if(!localWater(to.x,to.z,true))return null;
      if(!target.circuit&&SB.sightDock(home)){
        const a=closest(p.x,p.z,4),b=closest(to.x,to.z,4);
        if(a&&a.d<1.2&&b&&b.d<1.2&&a.edge.arc===b.edge.arc){
          // Both ends are already on the soundings. Avoid a new grid search
          // around every island when the player selects a named stop.
          const points=[{x:p.x,z:p.z}];
          for(const v of search(a,b))if(dist(points.at(-1),v)>.13)points.push({x:v.x,z:v.z});
          return voyage(target,points,0,home.name,true);
        }
      }
      const points=SB.localVoyage(home,p,target);
      return points?voyage(target,points,0,home.name,true):null;
    }
    const origin=dock(p,86),arrival=dock(target);
    if(!origin||!arrival)return null;
    const join=origin.d>.25&&shoreDepth(p.x,p.z)<0&&!home;
    const exact=arrival.d>.25&&shoreDepth(to.x,to.z)<0&&navigable(to.x,to.z);
    if((join||exact)&&dist(p,to)<1630&&navigable(p.x,p.z)&&navigable(to.x,to.z)){
      const leg=soundings(p,to);
      if(leg)return voyage(target,leg.map(({x,z})=>({x,z})),0,arrival.name);
    }
    const one=origin.edge&&origin.edge===arrival.edge;
    const start=one?origin:origin.edge?.fairway||origin;
    const end=one?arrival:arrival.edge?.fairway||arrival;
    let path=start.edge&&end.edge&&search(start,end);
    if(!path){
      const channel=seaRoute(start,end);
      if(!channel)return null;
      const a=channel[0],b=channel.at(-1);
      path=[...(start===a?[]:search(start,a)),...channel,...(end===b?[]:search(b,end))];
    }
    if(start!==origin)path.unshift(origin);
    if(end!==arrival)path.push(arrival);
    if(join&&navigable(p.x,p.z)){
      const initial=soundings(p,origin);
      if(!initial)return null;
      path=[...initial,...path];
    }
    if(exact){
      const last=soundings(arrival,to);
      if(!last)return null;
      path.push(...last);
    }
    const points=[{x:p.x,z:p.z}];
    for(const v of path){
      if(dist(points.at(-1),v)<.12)continue;
      points.push({x:v.x,z:v.z});
    }
    return voyage(target,points,exact?0:arrival.d||0,arrival.name);
  }
  function drawGlobe(c){
    c.save();c.translate(1024,512);c.scale(2048/G.width,2048/G.width);
    c.strokeStyle='#287da4';c.lineWidth=.88*G.width/2048;c.lineJoin=c.lineCap='round';c.beginPath();
    for(const a of arcs)if(a.rank<=2){
      c.moveTo(a.points[0].x,a.points[0].z);
      for(const p of a.points)c.lineTo(p.x,p.z);
    }
    c.stroke();c.restore();
  }
  return {arcs,bank,wet,shoreDepth,drawShores,navigable,closest,pier,moored,get quays(){if(!places.length)makePorts();return quays;},deck,deckProfile,deckCuts,bridge,route,localWater,drawGlobe,sea,dock,groups,
    get places(){return places.length?places:makePorts();},
    get index(){if(!places.length)makePorts();return index;}};
})();
