'use strict';
Object.assign(SB,(()=>{
  const {earthGeo:G,cartography:A,clamp}=SB,$=id=>document.getElementById(id);
  const panel=$('earthAtlas'),canvas=$('worldMap'),c=canvas.getContext('2d'),search=$('earthSearch'),layer=$('routeGroup');
  const groups=['全部','公路','铁路','机场','航天','水路','城市','景点','自然','挑战','校园','山河','入画','小世界','待取景','已完成','已守护','已攻克'];
  for(const name of groups)layer.add(new Option(name,name));
  const camera={w:1,h:1,k:1,x:0,z:0},pointers=new Map();
  let fitting=null,session,chosen,preview,shown=[],hits=[],result=0,ratio=1,drag=null,frame=0,labels=[],minZoom=0,hover='',moved=false;
  let directory=null,level=0,rooms=[];
  const maxZoom=()=>directory?22:6;
  const px=p=>({x:camera.w/2+(p.x-camera.x)*camera.k,y:camera.h/2+(p.z-camera.z)*camera.k});
  const xy=(u,v)=>({x:clamp(camera.x+(u-camera.w/2)/camera.k,-G.width/2,G.width/2-.01),z:clamp(camera.z+(v-camera.h/2)/camera.k,-G.pole,G.pole)});
  const position=p=>p.gate||p;
  const stamps=p=>{
    const log=session.journal?.[p.id];
    return Number(!!log?.flag0)+Number(!!log?.flag1)+Number(!!log?.flag2);
  };
  function constrain(){
    const v=camera;v.k=clamp(v.k,minZoom,maxZoom());
    const a=Math.max(0,G.width/2-v.w/(2*v.k)),b=Math.max(0,G.pole-v.h/(2*v.k));
    v.x=clamp(v.x,-a,a);v.z=clamp(v.z,-b,b);
  }
  function request(){
    if(!frame&&panel.open)frame=requestAnimationFrame(draw);
  }
  function focus(p,k){
    fitting=null;
    const loc=position(p);
    camera.x=loc.x;camera.z=loc.z;camera.k=k;
    constrain();request();
  }
  function zoom(k,u=camera.w/2,v=camera.h/2){
    fitting=null;
    const a=xy(u,v);camera.k=clamp(k,minZoom,maxZoom());
    camera.x=a.x-(u-camera.w/2)/camera.k;camera.z=a.z-(v-camera.h/2)/camera.k;
    constrain();request();
  }
  function measure(){
    if(!panel.open)return;
    const full=camera.k<=minZoom*1.001;
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if(!w||!h)return;
    ratio=Math.min(2,devicePixelRatio||1);camera.w=w;camera.h=h;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    minZoom=Math.min(w/G.width,h/(2*G.pole))*.98;
    if(fitting){fitRoute(fitting);return;}
    if(full)camera.k=minZoom;
    constrain();request();
  }
  function placeLabel(p,x,y,name,major,selected){
    const size=selected?15:camera.w<600?12:13;
    c.font='600 '+size+'px "Segoe UI","Microsoft YaHei",system-ui,sans-serif';
    const w=c.measureText(name).width+14,h=size+10;
    const n=major?15:7;
    const options=[[x,y-n-h/2],[x+w/2+n,y],[x-w/2-n,y],[x,y+n+h/2]];
    if(p.quay){
      const score=([u,v])=>(u-x)*p.quay.ux+(v-y)*p.quay.uz;
      options.sort((a,b)=>score(a)-score(b));
    }
    for(const [u,v] of options){
      const l=u-w/2,r=u+w/2,t=v-h/2,b=v+h/2;
      if(l<4||r>camera.w-4||t<5||b>camera.h-24||r>camera.w-69&&b>camera.h/2-125&&t<camera.h/2+125)continue;
      if(labels.some(a=>a.r>l&&a.l<r&&a.b>t&&a.t<b))continue;
      labels.push({p,l,r,t,b});
      if(selected){
        c.fillStyle='#0a303af2';c.beginPath();c.roundRect(l-2,t-1,w+4,h+2,6);c.fill();
      }
      A.text(c,name,u,v,selected?'#9affde':major?'#f7f4e5':'#d1e5ed',size,selected?750:600);return;
    }
  }
  function objective(ctx,x,y,angle=null){
    ctx.save();ctx.translate(x,y);
    ctx.lineWidth=1.85;ctx.strokeStyle='#4b3827';ctx.fillStyle='#ffd479';
    ctx.beginPath();
    if(angle==null){
      ctx.moveTo(0,-7);ctx.lineTo(5.5,0);ctx.lineTo(0,7);ctx.lineTo(-5.5,0);
    }else{
      ctx.rotate(angle);ctx.moveTo(7,0);ctx.lineTo(-6,6);ctx.lineTo(-3,0);ctx.lineTo(-6,-6);
    }
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
  // Label the line itself between pins, so a stretch of river or track
  // remains identifiable after panning away from its nearest named stop.
  function traceLabels(water,now){
    const {k,w,h}=camera;
    if(k<(water?.00024:.0004))return;
    const limit=w<640?4:9;
    const seen=new Set(hits.map(h=>h.p.name)),used=[];
    const list=water?SB.waterways.arcs:SB.railNetwork().tracks;
    const left=camera.x-w/(2*k),right=camera.x+w/(2*k),top=camera.z-h/(2*k),bottom=camera.z+h/(2*k);
    for(const a of list){
      if(used.length>=limit)break;
      const name=a.name;
      if(!name||seen.has(name)||name==='支流'||name.length>18||a.length*k<94)continue;
      if(water&&(a.rank>6||k<.0009&&a.rank>4||a.west>right||a.east<left||a.north>bottom||a.south<top))continue;
      c.font='600 12px "Segoe UI","Microsoft YaHei",system-ui,sans-serif';
      const width=c.measureText(name).width/2+6;
      let skip=0;
      for(let i=1;i<a.points.length;i++){
        const p=a.points[i-1],q=a.points[i];
        if(Math.min(p.x,q.x)>right||Math.max(p.x,q.x)<left||Math.min(p.z,q.z)>bottom||Math.max(p.z,q.z)<top)continue;
        const dx=q.x-p.x,dz=q.z-p.z,span=Math.hypot(dx,dz);
        if(!span)continue;
        skip-=span*k;if(skip>0)continue;
        skip=58;
        const t=clamp(((camera.x-p.x)*dx+(camera.z-p.z)*dz)/(span*span),.035,.965);
        const x=p.x+dx*t,z=p.z+dz*t,u=(x-left)*k,v=(z-top)*k;
        if(Math.hypot(u-now.x,v-now.y)<45||used.some(b=>Math.hypot(u-b.x,v-b.y)<120))continue;
        const y=v-15,l=u-width,r=u+width;
        if(l<10||r>w-72||y<25||y>h-65||labels.some(a=>a.r>l&&a.l<r&&a.t<v+3&&a.b>y-10))continue;
        const at=water?{name,x,z,water:true,category:'水路',note:'河道选点 · 快艇可通行'}:
          a.stations.reduce((m,n)=>Math.abs(m.s-p.s)<Math.abs(n.s-p.s)?m:n).p;
        A.text(c,name,u,y,water?'#95f1ff':'#ffe2a0',12,600);
        labels.push({p:at,l,r,t:y-9,b:y+9});seen.add(name);used.push({x:u,y:v});break;
      }
    }
  }
  // Retain both modes if the map is reopened during an approach, even
  // after loading a save. Rebuild only on open, never in the render loop.
  function continuation(access){
    const link=access?.connection;
    if(!link?.target)return null;
    const from=SB.stopById(access.id);
    if(!from)return null;
    const rail=link.kind==='rail';
    const trip=rail?SB.trainTrip(from,link.target):SB.waterways.route(from,link.target);
    return trip&&{...trip,access,origin:from,stop:link.target};
  }
  // Past and predicted tracks use the same rotating frame as the globe.
  // Split the line at ±180° instead of drawing a chord across the map.
  function track(orbit){
    if(camera.k>.003)return;
    const {points,current}=orbit;
    c.save();c.lineCap='round';c.lineJoin='round';
    let a=points[0],last=px(a);
    const lineTo=v=>c.lineTo(v.x,v.y);
    for(const past of [true,false]){
      c.beginPath();c.moveTo(last.x,last.y);
      for(let i=past?1:points.indexOf(current)+1;i<points.length;i++){
        const b=points[i],v=px(b);
        if(Math.abs(a.x-b.x)<G.width/2)lineTo(v);
        else{
          const d=G.wrap(b.x-a.x);
          const x=Math.sign(a.x)*G.width/2,z=a.z+(b.z-a.z)*(x-a.x)/d;
          lineTo(px({x,z}));
          const edge=px({x:-x,z});c.moveTo(edge.x,edge.y);lineTo(v);
        }
        last=v;a=b;
        if(b===current)break;
      }
      c.lineWidth=4.6;c.strokeStyle='#062035b3';c.stroke();
      c.lineWidth=2.1;c.strokeStyle=past?'#b3cded':'#7bfbdd';
      c.setLineDash(past?[4,5]:[]);c.stroke();c.setLineDash([]);
    }
    c.restore();
  }
  function draw(){
    frame=0;if(!panel.open||!session)return;
    c.setTransform(ratio,0,0,ratio,0,0);
    const {current,world,journey}=session;
    const route=preview||journey||world?.route||world?.trial;
    camera.rail=layer.value==='铁路'||route?.kind==='rail'||world?.mode==='train';
    camera.water=layer.value==='水路'||route?.kind==='water'||world?.mode==='ship'||!!chosen?.water;
    camera.highways=layer.value==='公路';
    const {w,h,k}=camera;A.base(c,camera,false,session.world);
    $('mapCredit').hidden=k<=.1||!(k>=.19&&SB.nearBanks(camera.x,camera.z,w/(2*k)+90,h/(2*k)+90))&&!G.places.some(p=>(p.campus||p.precinct?.native||p.monument&&!p.span)&&Math.abs(camera.x-p.x)<p.rx+w/(2*k)
      &&p.z-p.north<camera.z+h/(2*k)&&p.z+p.south>camera.z-h/(2*k));
    const now=px(current);
    if(session.orbit)track(session.orbit);
    const floors=directory&&k>.68&&G.at(camera.x,camera.z)===directory.p;
    $('floorPicker').hidden=!floors;
    const deck=floors&&level&&k>1.55;
    if(floors){
      $('floorLess').disabled=level===0;
      $('floorMore').disabled=level>=directory.top;
      $('floorToggle').textContent=level?level+' 层':'楼层图';
      if(deck)directory.draw(c,camera,level);
    }
    if(route?.access)A.path(c,camera,route.access,current);
    A.path(c,camera,route,route?.access?route.points[0]:current);
    const transfers=[];
    if(route?.access)transfers.push(route.pier||route.origin);
    if(route?.kind==='rail'){
      const traveled=route.length-route.remaining;
      for(const m of route.marks)if(m.change&&m.s>=traveled)transfers.push(m.p);
    }
    // Keep a reopened itinerary as legible as its preview. Panning,
    // zooming or changing the layer brings the ordinary pins back.
    const tripView=!chosen&&fitting&&layer.value==='全部'&&world?.route;
    const final=tripView&&(route.spot||SB.stopById(route.id)||route.stop);
    const priority=chosen?.gate||chosen?.natural?chosen:chosen?.site||final||null;
    const candidates=priority?[priority,...shown.filter(p=>p!==priority)]:shown;
    const dense=shown.length>100&&!search.value.trim();
    const threshold=k<.00009?5:k<.00028?4:k<.00074?2:0;
    const busy=[],occupied=new Set(),pins=[];
    hits=[];labels=[];
    const at=canvas.getBoundingClientRect();
    for(const item of [$('mapKey'),$('mapHint'),$('mapPlans'),$('floorPicker')]){
      if(item.hidden||!item.offsetHeight)continue;
      const a=item.getBoundingClientRect();
      labels.push({l:a.left-at.left-4,r:a.right-at.left+4,t:a.top-at.top-2,b:a.bottom-at.top+2});
    }
    // Reserve visual space for controls and the player. At global scale the densest
    // clusters expand as the player zooms, without hiding a search result.
    if(now.x>0&&now.y>0&&now.x<w&&now.y<h)busy.push(now);
    // Label interchanges before the ordinary stop labels take up the room.
    // Even if filtering by destination, retain the transfer stations.
    for(const p of transfers){
      const {x,y}=px(position(p));
      if(x<0||y<0||x>w||y>h||busy.some(q=>Math.hypot(x-q.x,y-q.y)<14))continue;
      objective(c,x,y);busy.push({x,y});
      labels.push({l:x-7,r:x+7,t:y-7,b:y+7});
      placeLabel(p,x,y,p.name,true,false);
    }
    // Through stations remain visible on both a route preview and the
    // active journey, even at scales at which other town pins are grouped.
    const marked=new Set();
    if(camera.rail){
      const itinerary=route?.kind==='rail',live=itinerary&&route===world?.route&&world.railway;
      const list=itinerary?route.marks:layer.value==='铁路'&&!search.value.trim()?SB.railNetwork().halts.map(p=>({p})):[];
      for(const [i,{p,s}] of list.entries()){
        if(p===priority||transfers.includes(p))continue;
        const stop=itinerary&&(!i||i===list.length-1||(live?live.dispatch.stops(i):list[i].reverse));
        if(!itinerary&&k>.00068)continue;
        const {x,y}=px(p);
        if(x<0||x>w||y<0||y>h)continue;
        const past=live&&s<live.position-.1;
        const radius=stop?5.6:itinerary?3.95:k>.00018?2.6:1.6;
        c.beginPath();c.arc(x,y,radius,0,2*Math.PI);
        c.fillStyle=past?'#456476':stop?'#97f5d4':'#12293c';c.fill();
        c.lineWidth=stop?1.9:1.65;c.strokeStyle=stop?'#163e43':past?'#a5bed0':'#ffce79';c.stroke();
        marked.add(p);
        hits.push({p,x,y,big:!!stop,railLabel:itinerary?
          p.name+(past?' · 已过':stop?i?' · 停靠':' · 始发':' · 通过'):k>.00022?p.name:''});
        if(itinerary||k>.00022)busy.push({x,y});
      }
    }
    for(const p of candidates){
      if(marked.has(p))continue;
      if(p.water&&p!==chosen&&layer.value!=='水路'&&!search.value.trim()&&k<.001)continue;
      const icon=chosen?.site===p?chosen:p;
      const selected=p===priority||icon===chosen;
      if(!selected&&tripView&&k<.21){
        if(route.kind==='rail'&&(!p.lines||!route.marks.some(m=>m.p===p)))continue;
        if(route.kind==='water'&&!p.quay)continue;
        if(route.kind==='air'&&(p.kind!=='air'||k<.0001))continue;
        if(route.kind==='road'&&p.priority<(k<.00028?7:4))continue;
      }
      if(!selected&&p.priority<threshold&&shown.length>120&&!p.quay)continue;
      if(dense&&p.water&&p.priority<=1&&k<.002&&!selected&&p.id!==hover)continue;
      const {x,y}=px(position(icon));
      if(x<-12||y<-12||x>w+12||y>h+12)continue;
      const big=selected||layer.value==='铁路'&&p.kind==='rail'&&p.priority>=5||
        layer.value==='水路'&&p.water&&(p.quay&&k>.0005||p.priority>=6)||p.natural||k>.0015||shown.length<=60||p.priority>=7||p.id===hover;
      const gap=big?30:13;
      const cell=Math.floor(x/gap)+':'+Math.floor(y/gap);
      if(!selected&&occupied.has(cell))continue;
      if(!selected&&busy.some(q=>(q.x-x)**2+(q.y-y)**2<(big?23:11)**2))continue;
      occupied.add(cell);busy.push({x,y});
      const pin={p:icon,x,y,big,selected};pins.push(pin);hits.push(pin);
      labels.push({l:x-10,r:x+10,t:y-10,b:y+10});
    }
    for(const m of pins.reverse())A.pin(c,m.p,m.x,m.y,m.big,m.selected);
    if(session.goal&&!tripView&&k>.16&&!chosen&&!search.value&&layer.value==='全部'){
      const q=session.goal,{x,y}=px(q);
      objective(c,x,y);
      labels.push({l:x-7,r:x+7,t:y-7,b:y+7});
      placeLabel(q,x,y,q.name,true,true);
      hits.unshift({p:q,x,y});
    }
    if(chosen&&!priority){
      const {x,y}=px(chosen);
      c.lineWidth=1.8;c.strokeStyle='#8effd7';c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.stroke();
      c.beginPath();c.moveTo(x-16,y);c.lineTo(x+16,y);c.moveTo(x,y-16);c.lineTo(x,y+16);c.stroke();
    }
    for(const {p,x,y,big,selected,railLabel} of hits){
      if(railLabel!==undefined){
        if(railLabel)placeLabel(p,x,y,railLabel,big,false);
        continue;
      }
      if(p===session.goal&&!chosen)continue;
      if(!big&&k<.00074&&p.priority<6)continue;
      const name=p.monument&&(layer.value==='待取景'||k>.18)?p.name+' '+stamps(p)+'/3':
        k<.00044&&p.code?p.code:p.quay&&k<.16&&!selected?p.quay.name:p.name;
      placeLabel(p,x,y,name,big,selected);
    }
    if(k>.28&&(!search.value.trim()||chosen?.monument||chosen?.site?.monument)){
      const local=G.nearby(camera.x,camera.z,Math.max(w,h)*.57/k);
      for(const area of local){
        if((layer.value!=='全部'||search.value.trim())&&!shown.includes(area))continue;
        if(deck&&area===directory.p)continue;
        const spots=area.spots.length?area.spots:area===world?.area&&world?.stops?world.stops.map(s=>
          ({x:area.x+s.x,z:area.z+s.z,name:s.name,site:area,note:area.name})):[];
        for(const spot of area.roadStops?spots.concat(area.roadStops):spots){
          if(spot.place!=null&&k<(spot.building?.94:1.6))continue;
          if(spot===chosen||area.monument&&spot===area.spots[0]||
            !chosen&&session.goal&&G.distance(spot,session.goal)*k<8)continue;
          const {x,y}=px(spot);
          if(x<5||y<5||x>w-5||y>h-5)continue;
          const stamp=area.monument&&!spot.street,done=stamp&&session.journal?.[area.id]?.['flag'+spots.indexOf(spot)];
          if(spot.building){
            c.fillStyle='#162e42';c.fillRect(x-6,y-6,12,13);
            c.strokeStyle='#9cefe2';c.lineWidth=1.8;
            c.strokeRect(x-3.6,y-4.1,7.2,9);c.fillStyle='#fff';c.fillRect(x+.3,y,1.8,1.8);
          }else if(stamp||spot.street){
            c.beginPath();c.arc(x,y,4,0,Math.PI*2);
            c.fillStyle=spot.street?'#ffdb86':done?'#6ff4c4':'#ffe59d';c.fill();
            c.strokeStyle='#152f3d';c.lineWidth=1.5;c.stroke();
          }else{c.fillStyle='#e3bdff';c.fillRect(x-3,y-3,6,6);}
          placeLabel(spot,x,y,(done?'✓ ':'')+spot.name,false,false);
          hits.push({p:spot,x,y});
        }
      }
    }
    if(deck)directory.labels(c,camera,level,hits,chosen,labels);
    if(chosen?.site&&!hits.some(h=>h.p===chosen)){
      const {x,y}=px(chosen);
      placeLabel(chosen,x,y,chosen.name,true,true);
    }
    if(camera.water||camera.rail)traceLabels(camera.water,now);
    if(now.x>-25&&now.x<w+25&&now.y>-25&&now.y<h+25)A.player(c,now.x,now.y,session.orbit?.bearing??world?.bearing??0);
    const scale=k/Math.max(.05,k>.15?1:Math.cos(camera.z/G.scale*Math.PI/180));
    const unit=10**Math.floor(Math.log10(105/scale));
    const tick=[5,2,1].find(d=>d*unit*scale<112)*unit;
    $('mapScale').style.width=Math.round(tick*scale)+'px';$('mapScale').textContent=G.metres(tick);
    $('zoomIn').disabled=k>maxZoom()-.001;$('zoomOut').disabled=k<=minZoom*1.001;
    canvas.dataset.zoom=k.toFixed(6);
    $('globalView').setAttribute('aria-pressed',String(k<=minZoom*1.001));
  }
  function pick(u,v){
    const selected=hits.filter(p=>Math.hypot(p.x-u,p.y-v)<(p.big?18:12)).sort((a,b)=>
      Math.hypot(a.x-u,a.y-v)-Math.hypot(b.x-u,b.y-v))[0];
    const pin=selected?.p||labels.find(a=>a.p&&u>=a.l&&u<=a.r&&v>=a.t&&v<=a.b)?.p;
    if(pin)return pin;
    const tap=xy(u,v);
    if(level&&directory&&camera.k>1.55){const door=directory.pick(tap,level);if(door)return door;}
    const radius=clamp(8/camera.k,3,3100);
    if(layer.value==='水路'||layer.value==='全部'&&camera.k>.026){
      const pier=SB.waterways.pier(tap.x,tap.z,Math.min(3,radius));
      if(pier)return SB.waterways.index.get('water-'+pier.port);
      const shore=G.at(tap.x,tap.z);
      if(shore?.monument&&!shore.span&&SB.waterways.localWater(tap.x,tap.z,false)){
        const fit=[[0,3.2],[0,-3.2],[3.2,0],[-3.2,0]];
        if(fit.every(([x,z])=>SB.waterways.localWater(tap.x+x,tap.z+z,true)))
          return {...tap,name:shore.name+' · 水面选点',water:true,category:'水路',note:'可登艇 · 自动航行避开岛屿与岸线'};
        return;
      }
      const W=SB.waterways;
      if(!shore&&camera.k>.024&&W.shoreDepth(tap.x,tap.z)<-8&&W.navigable(tap.x,tap.z)
          &&(layer.value==='水路'||!SB.earthRoads().nearby(tap.x,tap.z,6).length)){
        const q=W.closest(tap.x,tap.z,1720);
        if(q)return {...tap,name:q.name+' · 水面选点',water:true,category:'水路',note:'沿航道行驶，抵达所选水面'};
      }
      const q=W.closest(tap.x,tap.z,Math.max(radius,54));
      if(q&&q.d<=Math.max(radius,q.radius)&&
        (layer.value==='水路'||!SB.earthRoads().nearby(tap.x,tap.z,5).length)){
        return {x:q.x,z:q.z,name:q.name,water:true,category:'水路',note:'河道选点 · 快艇可通行'};
      }
    }
    if(layer.value==='铁路'||layer.value==='全部'&&camera.k>.08){
      const q=SB.railNetwork().near(tap.x,tap.z,radius)[0];
      if(q)return q.line.stations.reduce((a,b)=>Math.abs(a.s-q.s)<Math.abs(b.s-q.s)?a:b).p;
    }
    if(camera.k>.115&&(layer.value==='公路'||layer.value==='全部')){
      const area=G.at(tap.x,tap.z);
      if(area?.monument){
        const spot=SB.streetPoint(area,tap,Math.min(17,radius));
        if(spot)return spot;
      }
    }
    if(layer.value!=='公路')return;
    // At world scale a few pixels can span a kilometre. Snap a tap on the
    // highlighted line to its drivable centre, including mid-ocean spans.
    const at=xy(u,v),road=SB.earthRoads().nearest(at.x,at.z);
    if(road.d*camera.k<=8)return {x:road.x,z:road.z,name:'公路选点',category:'公路',note:'沿道路行驶'};
  }
  const planButtons={walk:$('mapWalk'),road:$('mapDrive'),rail:$('mapTrain'),water:$('mapBoat'),air:$('mapFly')};
  const names={walk:'步行',road:'公路',rail:'铁路',water:'水路',air:'航空'};
  const plans=$('mapPlans');
  let routes={};
  function showPlan(kind,fit=false){
    const active=routes[kind];
    if(!active)return;
    preview=active;
    canvas.dataset.route=kind;
    for(const b of plans.children)b.setAttribute('aria-pressed',String(b.dataset.route===kind));
    for(const [name,b] of Object.entries(planButtons))b.classList.toggle('primaryRoute',name===kind);
    const via=G.lengthOf(active.access);
    const first=active.points[1]||active.end,start=active.points[0];
    const heading=(a,b)=>SB.cardinal(Math.atan2(G.wrap(a.x-b.x),a.z-b.z));
    const compass=first?heading(start,first):'';
    const distance=G.metres(G.lengthOf(active));
    let note,brief;
    if(kind==='rail'){
      const changes=active.marks.filter(m=>m.change);
      brief=(via?'开至 '+active.origin.name+' 换乘':'向'+compass+'发车')+' · '+(changes.length?'经 '+changes[0].p.name:'直达 '+active.stop.name);
      note=(via?'驾车 '+G.metres(via)+' 至 ':'')+active.origin.name+' → '+active.stop.name+
        (changes.length?' · 经 '+changes.map(m=>m.p.name).slice(0,2).join('、'):' · 直达')+
        (active.gap>30?' · 距选点 '+G.metres(active.gap):'');
    }else if(kind==='water'){
      const drive=active.access?.kind==='road';
      const access=active.access?.kind==='walk'?'步行到 '+active.pier.name+' 登艇':via?(drive?'驾车至 ':'飞至 ')+active.pier.name+' 换艇':'沿航道';
      brief=access+' · 向'+compass+'航行 '+distance;
      note=(via?access+' · ':'')+'向'+compass+'航行 '+distance+
        (active.gap>12?' · 靠岸后距选点 '+G.metres(active.gap):' · 沿蓝色航线行驶');
    }else if(kind==='walk'){
      brief='向'+compass+'步行 '+distance+(active.gap>3?' · 距选点 '+G.metres(active.gap):'');
      note=chosen?.building?'沿黄线到楼门 · 按 6 入楼':'沿黄线步行 · G 调速，方向键接管';
    }else if(kind==='road'){
      const walk=active.foot&&G.metres(G.mileage(active.foot));
      brief=walk?'先驾车，再步行 '+walk+' · 全程 '+distance:active.blocked?'请先手动驶回公路':'向'+compass+'行驶 '+distance+(active.via?' · 到入口后规划内部路线':
        active.gap>4?' · 还需步行 '+G.metres(active.gap):' · 可开启自动驾驶');
      note=walk?'向'+compass+'出发 · R 自动驾驶，停车后沿黄线步行 '+walk:active.blocked?'请先手动驶回公路':'向'+compass+'驶入公路 · '+distance+
        (active.walkTo?' · F 下车步行至栈桥，E 登艇':' · R 自动驾驶');
    }else{
      if(active.runway){
        const leg=active.points.length-4;
        const airCourse=heading(active.points[leg-1],active.points[leg]);
        note=(leg>1?'向'+compass+'起飞 · ':'')+'向'+airCourse+'巡航 · 全程 '+distance+' · 对准跑道进近';
        brief=(leg>1?'向'+compass+'起飞 · ':'')+'向'+airCourse+'飞行 '+distance;
      }else brief=note='向'+compass+'飞行 '+distance+' · 到达后垂直降落';
    }
    $('mapHint').textContent=note;
    $('atlasGuide').textContent=brief;
    const detail=active.foot?'停车后步行 '+G.metres(G.mileage(active.foot)):active.access?.walkTo?'沿栈桥步行 '+G.metres(active.access.gap)+'，到水边自动换艇':active.walkTo?'下车后沿栈桥步行 '+G.metres(active.gap):kind==='road'?(active.via?'到入口后规划内部路线':active.gap>4?'下车后距选点 '+G.metres(active.gap):''):
      kind==='water'&&active.gap>12?'上岸后距选点 '+G.metres(active.gap):
      kind==='rail'&&active.gap>30?'下车后距选点 '+G.metres(active.gap):'';
    const site=chosen?.site||chosen;
    $('atlasDetail').textContent=[SB.dockingLog(site,session.journal?.[site?.id]),chosen?.note,detail||'直线 '+G.metres(G.range(session.current,position(chosen)))].filter(Boolean).join('　');
    if(fit)fitRoute([...(active.access?.points||[]),...active.points,position(chosen)]);
    request();
  }
  for(const b of plans.children)b.onclick=()=>showPlan(b.dataset.route,true);
  for(const [kind,b] of Object.entries(planButtons)){
    b.onfocus=()=>{if(b.matches(':focus-visible'))showPlan(kind,true);};
  }
  function mark(p,recenter=false){
    fitting=null;chosen=p;preview=null;
    const {current,world,cleared,liberated}=session,query=search.value.trim();
    const point=p?position(p):current,local=G.at(point.x,point.z),place=p?.name?p:local;
    const dist=G.range(current,point);
    const here=!p||dist<1&&!(p.floorKey&&Math.abs(current.y-p.y)>.4);
    if(p?.level)level=p.level;
    const locked=world?.mode==='train'&&!world.station;
    const none=!shown.length&&(query||layer.value!=='全部');
    routes=none||here?{}:SB.travelOptions(world,p,layer.value);
    const {walk,road,water,rail:train,air}=routes;
    const defaultKind=train&&(layer.value==='铁路'||p.lines||world.mode==='train')?'rail':
      walk&&(!road||p.building||world.mode==='walk'&&walk.length<450)?'walk':
      road?.walkTo&&water?.access&&road.length<water.access.length?'road':
      water&&(world.mode==='ship'||layer.value==='水路'||p.water)?'water':road?'road':train?'rail':water?'water':'air';
    for(const b of plans.children){
      const k=b.dataset.route,path=routes[k];
      b.hidden=!path;
      if(path){
        b.title='显示'+names[k]+'全程';
        const length=document.createElement('span');length.textContent=G.metres(G.lengthOf(path)+G.lengthOf(path.access)+(path.access?.walkTo?path.access.gap:0));
        b.replaceChildren(names[k]+' ',length);
      }
    }
    const count=Object.keys(routes).length;
    plans.hidden=!count||count===1&&dist<350000;
    const ongoing=!p&&!none&&layer.value==='全部'&&(session.journey||world?.route);
    canvas.dataset.route=ongoing?.kind||'';
    $('atlasGuide').textContent='';
    $('atlasName').textContent=none?'没有匹配地点':place?.name||G.describe(point);
    $('atlasName').dataset.id=place?.id||'';
    const kind=p?.floorKey?'楼内步行':p?.site?.campus?p.site.name+(p.building?' · 楼宇入口':' · 地标'):p?.building?'楼宇入口':p?.street?'公路':p?.site?(p.site.campus?'校园地标':p.site.monument?'观景点':'区域地标'):
      p&&!p.gate?p.category||'自由选点':place?.category||'自由选点';
    const site=place?.site||place;
    if(p&&site?.campus)SB.warmCampus(site);
    const record=session.journal?.[site?.id],wins=(record?.wins||0)+(record?.medals||0);
    const notes=[kind,cleared.has(site?.id)?'已守护':'',liberated.has(site?.id)?'已攻克':site?.city?'可攻城':'',
      site?.monument?'已取景 '+stamps(site)+'/3':wins&&!site.city?'完成 '+wins+' 次':''];
    $('atlasType').textContent=none?'搜索':(here?(world?'当前位置':session.orbit?session.orbit.name+' 下方':'预计落点')+'  ·  ':'')+notes.filter(Boolean).join('  ·  ')+'  ·  '+G.format(point);
    const distances=here?'':'直线 '+G.metres(dist);
    const waterHint=world?.mode==='ship'&&p&&!here&&!water?'无相连航道，可换乘直升机':'';
    $('atlasDetail').textContent=none?'更换关键词或切换到全部图层':[!world?'当地 '+SB.solar.timeAt(point):'',SB.dockingLog(site,record),place?.note,distances,waterHint].filter(Boolean).join('　');
    $('mapLand').hidden=!!world||none;
    $('mapLand').textContent=session.crewed?p?.water?'离站降落并登艇':'离站并降落':p?.water?'降落并登艇':'在此降落';
    for(const [k,b] of Object.entries(planButtons))b.hidden=!routes[k];
    $('mapDrive').textContent=road?.foot?'驾车转步行':road?.walkTo?'驾车到码头':road?.gap>4?'驾车至附近':'公路导航';
    $('mapTrain').textContent=train?.access?'驾车转列车':'乘列车';
    $('mapBoat').textContent=water?.access?.kind==='walk'?'步行换艇':water?.access?.kind==='road'?'驾车转快艇':water?.access?'飞往码头换艇':world?.mode==='ship'?'航道导航':'登艇导航';
    const airborne=world?.mode==='plane'&&world.aircraft==='plane'&&!world.trial;
    $('mapFly').textContent=airborne?'飞往此机场':air?.runway?'跑道起飞':p?.water?'飞至水面':'直升机前往';
    $('mapCancel').hidden=(!world?.route&&!world?.trial)||!!p&&!here||world?.mode==='train';
    $('mapCancel').textContent=world?.trial?'退出计时':'结束导航';
    const hint=layer.value==='待取景'?'选择地标，放大查看机位与收集进度':layer.value==='公路'?'点选黄色公路或放大后选择街道':layer.value==='水路'?'点选河流或码头':
      layer.value==='铁路'?'点选站台或铁轨，查看连通线路':'';
    $('mapHint').textContent=none?'':locked?'到站后可换乘':airborne&&!air&&!here?'请点选机场安排降落':
      hint||(world?'点选地图查看路线':session.orbit?'地面轨迹 · 虚线为已飞过，实线为下一段':'选择落点 · 在水面降落可直接驾驶快艇');
    if(ongoing?.name&&Number.isFinite(ongoing.remaining)){
      const info='前往 '+ongoing.name+' · 剩余 '+G.metres(G.lengthOf(ongoing,current));
      $('atlasGuide').textContent=$('mapHint').textContent=info;
    }
    if(ongoing?.access){
      const dest=ongoing.kind==='rail'?'乘列车往':'换艇前往';
      const info='经 '+ongoing.origin.name+' '+dest+' '+ongoing.name+' · 剩余 '+G.metres(G.lengthOf(ongoing.access,current)+G.lengthOf(ongoing)+(ongoing.access.walkTo?ongoing.access.gap:0));
      $('atlasGuide').textContent=$('mapHint').textContent=info;
    }
    showPlan(defaultKind);
    if(recenter&&p){
      if(p.floorKey)focus(p,clamp(Math.min(camera.w,camera.h)/53,5.6,13));
      else if(preview&&!here&&(dist<350000||defaultKind==='rail'||count===1))fitRoute([...(preview.access?.points||[]),...preview.points,point]);
      else focus(p,Math.max(p.quay ? .72 : .37,Math.min(camera.k,1.12)));
    }
    request();
  }
  function fitRoute(points){
    const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
    const mobile=camera.w<=640&&camera.h>290;
    const top=Math.min(camera.h*.22,$('mapKey').offsetHeight+23);
    const bottom=Math.min(camera.h*.34,plans.hidden?50:mobile?132:camera.h<=300?55:124);
    const k=Math.min(1.64,camera.w*.69/Math.max(80,r-l),(camera.h-top-bottom)*.87/Math.max(80,b-t));
    focus({x:(l+r)*.5,z:(b+t)*.5+(bottom-top)/2/k},k);
    fitting=points;
  }
  function match(p){
    const q=search.value.trim().toLowerCase();
    if(!q||p.name.toLowerCase().includes(q))return p;
    const spots=p.roadStops?p.spots.concat(p.roadStops):p.spots;
    const entrance=p.campus&&p.roadStops?.find(s=>s.building&&s.name.toLowerCase()===q);
    return entrance||spots.find(s=>s.name.toLowerCase()===q)||spots.find(s=>s.name.toLowerCase().includes(q))||p;
  }
  function filter(){
    for(const b of $('mapKey').querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',String(layer.value===b.dataset.layer));
    const group=layer.value,q=search.value.trim().toLowerCase(),plain=q.replace(/[\s·・-]/g,''),{cleared,liberated}=session;
    shown=G.sorted.concat(G.vistas,SB.railNetwork().halts,SB.waterways.places).filter(p=>{
      const match=group==='全部'||group==='公路'&&!p.water||p.category===group||group==='城市'&&p.city||
        group==='景点'&&(p.natural||['漫游','入画','小世界','校园'].includes(p.category))||
        group==='校园'&&p.campus||group==='航天'&&p.launch||
        group==='待取景'&&p.monument&&stamps(p)<3||
        group==='已完成'&&(session.journal?.[p.id]?.wins>0||session.journal?.[p.id]?.medals>0)||
        group==='已守护'&&cleared.has(p.id)||group==='已攻克'&&liberated.has(p.id);
      return match&&(p.search.includes(q)||plain&&p.search.includes(plain));
    });
    rooms=directory&&q&&['全部','校园','景点'].includes(group)?directory.find(q):[];
    result=0;
    if(rooms.length&&(!shown.length||/\d\d|层|楼梯|连廊|空室|寝室|教室|洗手间/.test(q))){
      shown=[directory.p];
      $('hits').textContent='1 / '+rooms.length;
      $('nextMatch').hidden=rooms.length<2;
      mark(rooms[0],true);return;
    }
    rooms=[];
    if(q)shown.sort((a,b)=>Number(b.name.toLowerCase()===q)-Number(a.name.toLowerCase()===q)||
      Number(b.name.toLowerCase().startsWith(q))-Number(a.name.toLowerCase().startsWith(q))||
      Number(!!b.spots?.some(s=>s.name===q))-Number(!!a.spots?.some(s=>s.name===q))||
      Number(!!b.roadStops?.some(s=>s.name===q))-Number(!!a.roadStops?.some(s=>s.name===q))||b.priority-a.priority);
    $('hits').textContent=q&&shown.length?'1 / '+shown.length:shown.length+' 处';
    $('nextMatch').hidden=!q||shown.length<2;
    if((q||shown.length===1)&&shown.length)mark(match(shown[0]),true);
    else{
      mark(null);
      if(group==='水路'&&!q){
        const a=session.current,b=SB.waterways.closest(a.x,a.z,4600);
        if(b){
          const d=Math.min(.11,Math.max(.015,Math.min(camera.w,camera.h)/(b.d+5600)));
          focus({x:(a.x+b.x)*.5,z:(a.z+b.z)*.5},d);
          return;
        }
      }
      if(shown.length&&group!=='全部'&&group!=='公路'&&!q){
        const xs=shown.map(p=>p.x),zs=shown.map(p=>p.z),l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
        focus({x:(l+r)/2,z:(s+n)/2},Math.min(camera.w/(r-l+1200),camera.h/(s-n+1200))*.84);
      }
    }
  }
  function next(){
    if(!shown.length||!search.value.trim())return;
    if(rooms.length){
      result=(result+1)%rooms.length;mark(rooms[result],true);
      $('hits').textContent=result+1+' / '+rooms.length;return;
    }
    result=(result+1)%shown.length;mark(match(shown[result]),true);
    $('hits').textContent=result+1+' / '+shown.length;
  }
  function select(kind){
    if(!session)return;
    const fn=session.select,target=chosen||session.current;
    const option=routes[kind];panel.close();fn(target,kind,option);
  }
  $('mapWalk').onclick=()=>select('walk');
  $('mapFly').onclick=()=>select('air');$('mapDrive').onclick=()=>select('road');
  $('mapTrain').onclick=()=>select('rail');$('mapBoat').onclick=()=>select('water');
  $('mapLand').onclick=()=>select('land');$('mapCancel').onclick=()=>select('cancel');
  $('zoomIn').onclick=()=>zoom(camera.k*1.85);$('zoomOut').onclick=()=>zoom(camera.k/1.85);
  $('globalView').onclick=()=>focus({x:0,z:0},minZoom);
  $('locate').onclick=()=>{search.value='';layer.value='全部';filter();focus(session.current,.44);};
  $('atlasClose').onclick=()=>panel.close();
  search.oninput=layer.onchange=filter;
  for(const b of $('mapKey').querySelectorAll('[data-layer]'))b.onclick=()=>{
    const group=b.dataset.layer;
    layer.value=layer.value===group?'全部':group;
    search.value='';filter();canvas.focus({preventScroll:true});
  };
  $('nextMatch').onclick=next;
  panel.addEventListener('close',()=>{
    if(panel.open)return;
    session=null;drag=null;fitting=null;pointers.clear();chosen=preview=null;routes={};
    directory=null;level=0;rooms=[];hits=[];labels=[];shown=[];
    if(frame)cancelAnimationFrame(frame);frame=0;
  });
  panel.addEventListener('keydown',e=>{
    // Closing this dialog with T must not bubble into the flight shortcut and reopen it.
    e.stopPropagation();
    if(e.key==='Escape'&&!e.isComposing){e.preventDefault();panel.close();return;}
    if(e.target===search){
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();next();}
      return;
    }
    if(e.key==='t'||e.key==='T'){e.preventDefault();panel.close();return;}
    if(e.target===layer)return;
    if(e.key==='+'||e.key==='=')zoom(camera.k*1.6);
    else if(e.key==='-')zoom(camera.k/1.6);
    else if(e.key==='Enter'&&e.target===canvas)mark(pick(camera.w/2,camera.h/2)||xy(camera.w/2,camera.h/2));
    else if(e.key.startsWith('Arrow')){
      fitting=null;camera.x+=(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*55/camera.k;
      camera.z+=(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*55/camera.k;
      constrain();request();
    }else return;
    e.preventDefault();
  });
  function point(e){const box=canvas.getBoundingClientRect();return {u:e.clientX-box.left,v:e.clientY-box.top};}
  function contact(){
    const [a,b]=pointers.values();
    return b?{u:(a.u+b.u)*.5,v:(a.v+b.v)*.5,d:Math.hypot(b.u-a.u,b.v-a.v)}:a;
  }
  function resetGesture(){
    const a=contact();drag=a?{...a,k:camera.k,x:camera.x,z:camera.z}:null;
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));
    moved=pointers.size>1;resetGesture();
  };
  canvas.onpointermove=e=>{
    const a=point(e);
    if(!pointers.has(e.pointerId)){
      const p=pick(a.u,a.v),id=p?.id||'';
      canvas.style.cursor=p?'pointer':'grab';
      if(hover!==id){hover=id;request();}
      return;
    }
    pointers.set(e.pointerId,a);
    const b=contact(),u=b.u,v=b.v;
    if(b.d||Math.hypot(u-drag.u,v-drag.v)>4)moved=true;
    if(!moved)return;
    fitting=null;
    const k=clamp(b.d&&drag.d?drag.k*b.d/drag.d:drag.k,minZoom,maxZoom());
    camera.x=drag.x+(drag.u-camera.w/2)/drag.k-(u-camera.w/2)/k;
    camera.z=drag.z+(drag.v-camera.h/2)/drag.k-(v-camera.h/2)/k;
    camera.k=k;constrain();request();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(!moved&&!pointers.size&&e.type==='pointerup'){
      const {u,v}=point(e),p=pick(u,v);
      const loc=xy(u,v),screen=px(loc);
      if(p||Math.abs(screen.x-u)<1&&Math.abs(screen.y-v)<1)mark(p||loc);
    }
    resetGesture();
  };
  canvas.ondblclick=e=>{const {u,v}=point(e);zoom(camera.k*2.7,u,v);};
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();const {u,v}=point(e);
    zoom(camera.k*Math.exp(clamp(-e.deltaY*.0026,-1,1)),u,v);
  },{passive:false});
  new ResizeObserver(measure).observe(canvas);
  function setFloor(next){
    if(!directory)return;
    level=clamp(next,0,directory.top);
    if(chosen?.floorKey&&chosen.level!==level)mark(null);
    if(level&&camera.k<3)focus(camera,4.2);
    if(!chosen)$('mapHint').textContent=level?'选择楼层和房间 · 室号为本地导览编号':'点选地图查看路线';
    request();
  }
  $('floorLess').onclick=()=>setFloor(level-1);
  $('floorMore').onclick=()=>setFloor(level+1);
  $('floorToggle').onclick=()=>setFloor(level?0:directory?.visitor.L?.k||1);
  function openEarthMap(state){
    directory=state.world?.local?.floors||null;
    level=directory?.visitor.L?.k||0;rooms=[];
    const journey=continuation(state.world?.route);
    fitting=null;session={...state,journey};search.value='';layer.value='全部';hover='';pointers.clear();
    panel.showModal();measure();filter();measure();
    const {current,world}=state;
    if(directory&&(state.focusPoint?.plan||directory.visitor.active&&!state.focusPoint&&!world.route)){
      const q=state.focusPoint||current;
      level=q.level||directory.visitor.L?.k||1;
      focus(q,clamp(Math.min(camera.w,camera.h)/65,5.1,12));
      $('mapHint').textContent='选择楼层和房间 · 室号为本地导览编号';
    }
    else if(state.focusPoint)mark(state.focusPoint,true);
    else if(world?.trial)fitRoute([current,...world.trial.points.slice(world.trial.i)]);
    else if(world?.mode==='tour')fitRoute(world.route.points);
    else if(journey)fitRoute([current,...journey.access.points.slice(journey.access.i),...journey.points]);
    else if(world?.route)fitRoute([current,...world.route.points.slice(world.route.i)]);
    else focus(current,world?clamp(Math.min(camera.w,camera.h)/2070,.122,.41):
      Math.max(minZoom,Math.min(camera.h/(G.pole*2),minZoom*4)));
    canvas.focus({preventScroll:true});
  }
  const mini=$('miniEarth'),ctx=mini.getContext('2d');
  function drawRadar(g,goal=null){
    const {x,z}=g.feet;
    const k=g.mode==='plane'?clamp(128/(g.height*3+255),.025,.45):g.mode==='train'?.17:g.mode==='car'?.32:g.mode==='ship'?.34:
      goal&&g.area?.kind==='wafer'?2.3:goal ? .71 : .48;
    const v={w:170,h:170,k,x,z,water:g.mode==='ship',rail:g.mode==='train'};
    ctx.setTransform(2,0,0,2,0,0);
    A.base(ctx,v,true,g);A.path(ctx,v,g.route||g.trial,g.feet,true);
    const pins=G.nearby(x,z,78/k),net=SB.railNetwork();
    for(const p of k>.12?net.platformsAt(x,z):net.halts)pins.add(p);
    for(const p of pins){
      const u=85+(p.gate.x-x)*k,t=85+(p.gate.z-z)*k;
      if(Math.hypot(u-85,t-85)<75)A.pin(ctx,p,u,t,false);
    }
    if(goal){
      const dx=G.wrap(goal.x-x)*k,dz=(goal.z-z)*k,d=Math.hypot(dx,dz);
      if(d>2){
        const t=Math.min(1,70/d),u=85+dx*t,v=85+dz*t;
        ctx.save();ctx.setLineDash([3,4]);ctx.lineWidth=1.8;ctx.strokeStyle='#ffdb85';
        ctx.beginPath();ctx.moveTo(85,85);ctx.lineTo(u,v);ctx.stroke();ctx.restore();
        objective(ctx,u,v,t===1?null:Math.atan2(dz,dx));
      }
    }
    A.player(ctx,85,85,g.bearing);
    A.text(ctx,'N',85,12,'#e8fff2',12);
    drawGuidance(g);
  }
  function drawGuidance(g){
    const turns=$('turns'),hint=g.guidance();
    if(turns.hidden===!!hint)turns.hidden=!hint;
    if(hint){
      const d=hint.turn||hint.delta;
      const arrow=Math.abs(d)>2.6?'↶':Math.abs(d)<.28?'↑':d<0?Math.abs(d)<1?'↗':'→':Math.abs(d)<1?'↖':'←';
      const top=g.mode==='train'&&!hint.d?hint.instruction:arrow+' '+G.metres(hint.d)+' '+hint.instruction;
      const heading=Number.isFinite(hint.course)?SB.cardinal(hint.course)+' · ':'';
      const passing=$('passBy');
      passing.hidden=!hint.line;
      if(hint.line){
        if(passing.textContent!==hint.line)passing.textContent=hint.line;
        passing.toggleAttribute('data-stops',!hint.passing);
      }
      const bottom=hint.detail||heading+hint.name+' · '+G.metres(hint.remaining);
      if(turns.firstElementChild.textContent!==top)turns.firstElementChild.textContent=top;
      if(turns.lastElementChild.textContent!==bottom)turns.lastElementChild.textContent=bottom;
    }
  }
  return {openEarthMap,drawRadar,drawGuidance};
})());
