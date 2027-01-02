'use strict';
// Longitudes run east along +X. North is -Z, as on the ground and on the map.
// The sphere, flight, road network, settlements and saved positions use this projection.
Object.assign(SB,(()=>{
  const {T,V,clamp,earthPlaces:places,earthIndex:index,globeData:data}=SB;
  // Plate carrée coordinates keep GPS, map, orbit and streamed tiles in one
  // frame. A north/south ground metre is a scene unit. Route odometers use
  // the sphere below, so a degree of longitude shrinks towards the poles.
  const rad=Math.PI/180,radius=6371008.8,scale=radius*rad,width=360*scale,pole=90*scale;
  const wrap=x=>x-width*Math.floor(x/width+.5);
  const coordinates=(x,z)=>({lon:wrap(x)/scale,lat:-z/scale});
  const project=(lon,lat)=>({x:wrap(lon*scale),z:clamp(-lat*scale,-pole,pole)});
  const distance=(a,b)=>Math.hypot(wrap(a.x-b.x),a.z-b.z);
  function range(a,b){
    const dz=(b.z-a.z)/(2*radius),dx=wrap(b.x-a.x)/(2*radius);
    const h=Math.sin(dz)**2+Math.cos(a.z/radius)*Math.cos(b.z/radius)*Math.sin(dx)**2;
    return radius*2*Math.asin(Math.min(1,Math.sqrt(h)));
  }
  // Short local paths are measured on the authored, metre-scale floor plan.
  // All intercity legs, including routed road and river detours, use geodesics.
  function mileage(points,start=1,from=points[start-1],air=false){
    let m=0;
    for(let i=start;i<points.length;i++){
      const p=points[i];
      m+=air||Math.hypot(p.x-from.x,p.z-from.z)>230?range(from,p):distance(from,p);
      from=p;
    }
    return m;
  }
  const totals=new WeakMap();
  // Keep the solver's coordinates and its braking distances independent of
  // the metre readout. Only the active leg changes as the vehicle moves.
  function lengthOf(route,from){
    if(!route)return 0;
    if(!['road','water','air'].includes(route.kind))return (from?route.remaining:route.length)??0;
    const p=route.points,n=p.length,i=from?route.i||1:1;
    if(i>=n)return 0;
    const metric=(a,b)=>route.kind==='air'||distance(a,b)>230?range(a,b):distance(a,b);
    let tail=totals.get(p);
    if(!tail){
      tail=new Float64Array(n);
      for(let j=n-1;j>1;j--)tail[j-1]=tail[j]+metric(p[j-1],p[j]);
      totals.set(p,tail);
    }
    return metric(from||p[0],p[i])+tail[i];
  }
  function fromOrbit(normal,spin){
    return project((Math.atan2(normal.x,normal.z)-spin)/rad,Math.asin(clamp(normal.y,-1,1))/rad);
  }
  function toOrbit(p,spin,result=new V()){
    const a=p.x/scale*rad+spin,b=-p.z/scale*rad,c=Math.cos(b);
    return result.set(Math.sin(a)*c,Math.sin(b),Math.cos(a)*c);
  }
  function format(p){
    const {lon,lat}=coordinates(p.x,p.z);
    return Math.abs(lat).toFixed(4)+'°'+(lat<0?'S':'N')+'  '+Math.abs(lon).toFixed(4)+'°'+(lon<0?'W':'E');
  }
  const metres=n=>n<1000?Math.round(n)+' m':(n/1000).toFixed(n<10000?2:1)+' km';
  const base={
    home:[104.0866,30.6411],bay:[122.58,30.42],jiangshan:[116.08,29.56],fuchun:[119.72,29.88],
    luoshen:[112.43,34.6],qingming:[114.35,34.8],tide0:[5.26,60.39],tide1:[-21.94,64.13],tide2:[-155.75,19.32],
    forbidden:[116.391,39.91635],changan:[108.94,34.238],uestc:[103.9316,30.7562],zh1z:[113.5281,22.2865],
    taiwan:[120.15967,23.00116],japan:[138.7274,35.3606],beijing:[116.39125,39.90734],washington:[-77.0353,38.8895],
    tokyo:[139.7564,35.671],earth:[-.001,51.48]
  };
  // Search aliases for in-world activities. No page URLs are stored on a location.
  const game=(name,key)=>({name,key}),sight=game;
  const school={
    uestc:sight('清水河校园导览','uestc-campus'),zh1z:sight('凤凰山下校园导览','zhuhai-no1'),
    hust:sight('环华科过山车','hust-coaster')
  };
  const mini=game('迷你世界 · 沙盒','mini-world');
  let cityId=0;
  for(const p of places){
    const loc=p.city?data.cities[cityId++]:base[p.id];
    if(!loc)throw Error('缺少地球坐标 '+p.id);
    [p.lon,p.lat]=loc;
    p.games=[];
    if(p.category==='小世界')p.games.push(mini);
    if(p.city)p.games.push(game('烽火山河 · 城门攻防','emberfall'));
    if(school[p.id])p.games.unshift(school[p.id]);
    if(p.id==='bay')p.games.push(sight('澜港 · 登塔观景','virworld'));
    if(p.scroll)p.games.push(game('画境 · 乘车导览','virworld'));
    if(p.id==='luoshen')p.games.push(game('洛神 · 集句漫游','mini-world'));
    if(p.track!=null){
      p.course=SB.models.Tide.course(p.track);
      p.games.push({...game('逐潮 · 快艇竞速','tide-rush'),track:p.track});
    }
  }
  function add(id,name,lon,lat,category,note,kind,activity,extra={}){
    const p={id,name,lon,lat,category,note,kind,games:[activity],...extra};
    places.push(p);index.set(id,p);
  }
  // Game settings without real-world coordinates are given scenic, fictional locations.
  add('hust','华中科技大学',114.42,30.51,'校园','武汉 · 喻园路与醉晚亭','campus',school.hust);
  add('windward','逐风群岛',120.52,20.93,'挑战','迷你世界 · 水上飞机穿环','isles',game('水上飞机穿环','mini-world'));
  add('neon','霓虹疾驰',139.85,35.77,'挑战','东京湾 · 换道与能量冲刺','race',game('霓虹疾驰','neon-rush-3d'));
  add('signal','信号之旅',104.12,30.55,'挑战','成都 · 走线、比较器与 ADC','signal',game('信号之旅','signal-journey'));
  add('chip','芯片漫游',113.95,22.53,'挑战','深圳 · SimQuest 电路板实验室','chip',game('芯片漫游','simquest'));
  add('field','场海',114.39,30.47,'挑战','武汉 · Field Drift 电磁场漫游','field',
    game('场海 · 电磁实验','field-drift'));
  add('perilune','近月点',110.94,19.61,'挑战','文昌 · 月球着陆模拟训练','lunar',game('近月点 · 着陆训练','lunar-descent'));
  add('rift','星际机库',-80.65,28.58,'挑战','卡纳维拉尔角 · Riftwing 太空追击','space',game('Riftwing · 出击','riftwing'));
  for(const [i,[name,a,b,hash]] of [
    ['白崖海岸',1.35,51.12,'push'],['珊瑚水道',150.1,-17.2,'carrier'],['雪杉谷地',-117.16,51.31,'saucer']
  ].entries())add('front'+i,name,a,b,'挑战','潮汐战线 · '+['三段突破','航母起飞','雪地飞碟'][i],'battle',game('潮汐战线','breakwater','#'+hash));
  for(const [i,[name,a,b]] of [['翡翠群岛',123.5,10.4],['赤沙港湾',38.62,22.2],['霜峰列岛',16.2,68.3]].entries())
    add('isles'+i,name,a,b,'挑战','群岛前线 · 编队与据点争夺','isles',{...game('群岛前线','island-command'),island:i});
  // Use one station object per physical stop, even where a through train
  // serves a station that also originates another route.
  const terminals=new Map();
  function station(id,title,trip){
    if(terminals.has(title))return terminals.get(title);
    const [lon,lat]=data.stations[title],[,name,stops]=trip;
    add('rail-'+id,title+'站',lon,lat,'铁路','云岫列车 · '+name,'rail',
      game('云岫列车 · '+name,'railvista'),{stops,lines:[]});
    const p=index.get('rail-'+id);
    terminals.set(title,p);
    return p;
  }
  for(const trip of data.trains)station(trip[0],trip[2][0],trip);
  const attraction={HND:'tokyo',NRT:'tokyo',SHA:'sight-PVG',ORY:'sight-CDG',LGW:'sight-LHR'};
  for(const [code,name,b,a] of data.airports){
    const excursion=attraction[code]||(SB.sights.some(s=>s.key===code)?'sight-'+code:null);
    add('air-'+code,name+'机场',a,b,'机场',code+' · 远空航线 · 环球飞行','air',
      {...game('远空航线 · 驾机','skyarc'),airport:code},{code,excursion});
  }
  const railLines=[];
  for(const trip of data.trains){
    const [id,name,stops]=trip,a=terminals.get(stops[0]),b=station(id+'-end',stops.at(-1),trip);
    const line={id,name,a,b,stops};
    railLines.push(line);a.lines.unshift(line);b.lines.push(line);
  }
  for(const line of railLines)for(const title of line.stops.slice(1,-1)){
    const through=terminals.get(title);
    if(through)through.lines.push(line);
  }
  for(const p of places)if(p.lines){
    p.note=p.lines.map(l=>l.name+' → '+(l.a===p?l.b:l.a).name).join('　');
  }
  add('shahe','电子科大 · 沙河',104.10,30.676,'校园','成都 · 沙河主楼与银杏林','campus',sight('沙河银杏','uestc-shahe'));
  add('yuquan','浙江大学 · 玉泉',120.12,30.267,'校园','杭州 · 求是路与玉泉山径','campus',sight('玉泉山径','zju-yuquan'));
  add('zijingang','浙江大学 · 紫金港',120.085,30.31,'校园','杭州 · 启真湖与紫金港南门','campus',sight('湖上紫金港','zju-zijingang'));
  add('eco','生态穹顶',146.76,-18.55,'挑战','大堡礁 · EcoSphere 生态系统模拟器','eco',
    game('生态模拟 · EcoSphere','ecosystem-simulator'));
  add('wafer','晶圆工坊',113.58,22.68,'挑战','深圳 · GaN HEMT / RF / FinFET / GAA 洁净室','wafer',
    game('WaferLab 晶圆制造与测试','hemt'));
  // These pads keep their own positions, roads and approach paths. Wenchang
  // and LC-39A share blocks with the original flight simulators.
  for(const [id,name,lon,lat,type,vehicle,payload,target] of [
    ['perilune','文昌航天发射场',110.94,19.61,'cz5','长征五号 B','空间站实验舱',0],
    ['rift','肯尼迪航天中心 · 39A',-80.604,28.608,'falcon','猎鹰九号','载人龙飞船',1],
    ['jiuquan','酒泉卫星发射中心',100.29,40.96,'cz2','长征二号 F','神舟载人飞船',0],
    ['xichang','西昌卫星发射中心',102.027,28.25,'cz3','长征三号乙','北斗导航卫星',4],
    ['kourou','圭亚那航天中心',-52.78,5.236,'vega','织女星','哨兵二号',3],
    ['artemis','肯尼迪航天中心 · 39B',-80.621,28.627,'sls','太空发射系统 SLS','猎户座飞船 · 绕月',-1]
  ]){
    let site=index.get(id);
    if(!site){
      add(id,name,lon,lat,'航天','','launch',game('火箭发射','starbloom'));
      site=index.get(id);
    }else{
      site.lon=lon;site.lat=lat;
      site.name=name+' · '+site.name;
    }
    site.launch={name,type,vehicle,payload,target,x:id==='rift'?48:id==='perilune'?-10:0,z:-32};
    site.note=[site.note,'火箭发射',vehicle,payload].filter(Boolean).join(' · ');
  }

  // Append to keep older settlement seeds and save migration stable.
  for(const m of SB.sights){
    const {key,name,city,lon,lat}=m;
    add('sight-'+key,name,lon,lat,'景点',city+' · '+(key==='SFO'?'驾车过桥 · 桥下通航':'地标摄影'),'sight',
      game('地标取景',m.parts?'skyarc':'starbloom'),{monument:m,span:key==='SFO'});
  }

  add('mistport','雾港行动',121.8388,29.9235,'挑战','宁波 · 三港区搜撤演习','mistport',
    game('雾港行动 · 搜索与撤离','mistport'),{yards:[['西港',-104],['中港',0],['东港',104]]});

  // Duplicate and very close points in the gazetteer must have distinct, drivable blocks.
  // Keep survey coordinates for labels, and persist the same deterministic game coordinates.
  const reserved=[];
  const trainSites=Object.entries(data.stations).map(([name,xy])=>({name,...project(...xy)}));
  for(const [i,p] of places.entries()){
    const bay=p.id==='bay',home=p.id==='home',dock=p.track!=null;
    p.rx=bay?453:home?125:p.scroll?212:dock?300:p.kind?126:166;
    p.north=bay?390:home?125:p.scroll?SB.models.ink.boundsFor(p.scroll).z+40:dock?SB.models.Tide.tracks[p.track].length+144:p.kind?126:p.id==='japan'?337:166;
    p.south=bay?380:home?125:p.scroll?p.north:dock?100:p.kind?126:166;
    if(p.yards){p.rx=181;p.north=p.south=92;}
    if(p.monument){
      p.rx=p.monument.radius;
      p.north=p.south=p.span?1455:p.rx;
      const box=p.monument.bounds;
      if(box)[p.rx,p.north,p.south]=Array.isArray(box)?box:[box,box,box];
      if(p.monument.key==='PVG')p.north=281;
      // Avoid artificial displacement between the two blocks in Pudong.
      if(p.monument.key==='PEARL')p.south=297;
    }
    const campus=SB.campusData[p.id];
    p.precinct=SB.miniData?.[p.id];
    if(p.precinct?.bounds)[p.rx,p.north,p.south]=p.precinct.bounds;
    const zone=data.play.zones[p.id];
    if(zone){
      p.zone=zone;p.rx=p.north=p.south=zone.radius;
      p.note+=' · '+(zone.courses?'3 条飞行赛道':'5 个据点');
    }
    if(campus){
      [p.lon,p.lat]=campus.origin;
      p.campus=campus;p.rx=campus.rx;p.north=campus.north;p.south=campus.south;
      p.note+=' · '+campus.spots.length+' 处地标';
    }
    const original=project(p.lon,p.lat);
    for(let j=0;;j++){
      const a=j*2.3999632,r=Math.sqrt(j)*94;
      p.x=Math.round(original.x+r*Math.sin(a));p.z=Math.round(original.z+r*Math.cos(a));
      if(p.kind!=='rail'&&trainSites.some(q=>Math.abs(p.x-q.x)<p.rx+165&&
        p.z-p.north<q.z+165&&p.z+p.south>q.z-165))continue;
      if(!reserved.some(q=>!(p.id==='sight-LAKE'&&q.id==='yuquan')&&Math.abs(p.x-q.x)<p.rx+q.rx+72&&p.z-p.north<q.z+q.south+72&&p.z+p.south>q.z-q.north-72))break;
    }
    p.order=i;
    if(p.scroll){
      const z=p.scroll.crossing,ink=SB.models.ink;
      const bank=ink.riverCenter(p.scroll,z)-ink.riverWidth(p.scroll,z);
      // The market's west gate is pedestrian-only. The other roads run to the foot of the bridge.
      p.entry=[p.id==='qingming'?-107:Math.round(bank-17),z];
    }else p.entry=zone?zone.entry:campus?campus.entry:bay?[-89,58]:[0,home?12:dock?11:p.id==='tokyo'?83:p.id==='washington'?49:p.kind==='rail'?30:p.kind==='signal'?92:p.kind==='chip'?56:p.kind?30:14];
    if(p.yards)p.entry=[0,48];
    if(p.monument)p.entry=p.monument.views?.[0].slice(1)||[0,p.monument.entry];
    if(p.city)p.entry=[0,12];
    if(p.precinct)p.entry=p.precinct.entry;
    p.gate={x:p.x+p.entry[0],z:p.z+p.entry[1]};
    if(campus)p.gate.yaw=campus.yaw;
    const markers=p.yards?.map(([name,x])=>['雾港 · '+name,x,48])||campus?.spots||zone?.sites||p.precinct?.spots||[];
    p.spots=markers.map(([name,x,z,,,note])=>({name,x:p.x+x,z:p.z+z,site:p,note:p.precinct?.native&&note||p.name}));
    if(campus)p.spots.forEach((a,j)=>{
      const [, , ,yaw,s,caption,tx,tz,lookY]=campus.spots[j];
      Object.assign(a,{yaw,s,caption,tx:p.x+tx,tz:p.z+tz,lookY});
    });
    if(campus?.entries){
      p.roadStops=campus.entries.map(([name,x,z,index,kind,yaw])=>{
        const label={classroom:'教学空间',library:'阅览室',dorm:'宿舍'}[kind];
        return {site:p,name,x:p.x+x,z:p.z+z,yaw,building:kind,place:index,
          note:p.name+' · '+(kind?campus.school?'楼宇入口':(label||'室内')+'入口':'步行地标')};
      });
    }
    if(p.city){
      const {offset,focus}=SB.districtPlan(p);
      const name=p.city.landmark==='街区景观'?'中心广场':p.city.landmark;
      p.spots.push({name,x:p.x+offset,z:p.z+focus+7,site:p,note:p.name+' · 广场'});
      for(const [j,[x,z,yaw]] of SB.cityGates.entries()){
        p.spots.push({name:['南门','东门','北门','西门'][j],x:p.x+x-7*Math.sin(yaw),
          z:p.z+z-7*Math.cos(yaw),site:p,note:p.name+' · 城门防线'});
      }
    }
    if(bay)for(const {id,name,x,z} of SB.models.town.landmarks)
      p.spots.push({id,name,x:p.x+x,z:p.z+z,site:p,note:p.name});
    if(p.scroll){
      const ink=SB.models.ink;
      p.painting=SB.scrollData[p.id];
      p.note+=' · 云轨 '+p.painting.stops.length+' 站';
      if(p.id==='luoshen'&&SB.games?.verses){
        for(const [i,{x:u,title:name,line:quote}] of SB.games.verses.entries()){
          const z=(u/5003-.5)*300;
          const x=ink.riverCenter(p.scroll,z)+(i%2?1:-1)*(ink.riverWidth(p.scroll,z)+4);
          p.spots.push({id:'luo'+i,name,x:p.x+x,z:p.z+z,quote,site:p,note:p.name});
        }
      }else for(const [id,name,x,z] of p.painting.stops){
        p.spots.push({id,name,x:p.x+x,z:p.z+z,site:p,note:p.name});
      }
      for(const {id,label,quote,x,z} of SB.models.notesByRiver(p.scroll,ink.riverCenter,ink.riverWidth))
        p.spots.push({id,name:label,x:p.x+x,z:p.z+z,quote,site:p,note:p.name});
      const extra=(name,x,z,note)=>{
        if(!p.spots.some(q=>q.name===name))p.spots.push({name,x:p.x+x,z:p.z+z,site:p,note:p.name+' · '+note,viewpoint:true});
      };
      for(const [,name,x,z] of p.painting.stops)extra(name,x,z,'云轨站');
      for(const [,name,x,z] of p.painting.rooms)extra(name+'门前',x,z,'可入室');
      for(const [i,[x,z]] of p.painting.docks.entries())extra(i?'东岸渡口':'西岸渡口',x,z,'乘船');
    }
    if(p.launch){
      p.spots.push({name:p.launch.vehicle+' · 发射台',x:p.x+p.launch.x,z:p.z+8,site:p,note:p.launch.payload+' · U 发射'});
    }
    if(p.monument){
      const {key,entry:r,radius,city}=p.monument;
      const places=p.monument.views||(p.span?[['南引桥',0,r],['主跨',0,0],['北引桥',0,-r]]:
        [['正面',0,r],['西侧',-Math.round(radius*.83),Math.round(r*.48)],['东侧',Math.round(radius*.83),Math.round(r*.48)]]);
      if(key==='PVG'){
        places[1]=['金茂大厦',-118,-187];places[2]=['环球金融中心',361,-132];
      }else if(key==='EWR')places[2]=['克莱斯勒大厦',293,350];
      for(const [title,x,z] of places)p.spots.push({name:p.span?p.name+title:places[0][0]===title?p.name:
        title.length>3?title:p.name+' · '+title,x:p.x+x,z:p.z+z,site:p,note:city+' · '+title+'取景点'});
    }
    const lift=p.monument&&{
      LHR:['伦敦眼登舱口',19,60],CDG:['埃菲尔铁塔升降梯',35,56],
      KUL:['双子塔空中连廊',-20,14],DXB:['哈利法塔观景层',0,93]
    }[p.monument.key];
    if(lift){
      const [name,x,z]=lift;
      p.roadStops=[{name,x:p.x+x,z:p.z+z,
        site:p,street:true,note:'蓝色标记 · 按 5 开始观景'}];
    }
    if(p.monument?.key==='SYD'){
      p.roadStops=[['悉尼海港大桥',0],['岩石区 · 南引桥',-576],['米尔逊角 · 北引桥',548]].map(([name,s])=>{
        const a=SB.harbourPoint(s,-4);
        return {name,x:p.x+a.x,z:p.z+a.z,site:p,street:true,note:'驾车过桥 · 东侧设人行道，桥下可通航'};
      });
    }
    if(zone?.courses)for(const {name,start:[x,,z]} of zone.courses)
      p.spots.push({name,x:p.x+x,z:p.z+z,site:p,note:p.name+' · 起飞平台'});
    p.priority=p.id==='home'?10:p.launch?8:p.category==='挑战'||p.id==='bay'?8:p.order<39?7:
      p.category==='机场'&&['JFK','LHR','CDG','SYD','SFO','DXB','CAI','CPT','GRU','HND','SIN','BKK'].includes(p.code)?6:
      p.monument?6:p.kind==='rail'?5:p.kind?4:1;
    const aliases={uestc:'成电 清水河',shahe:'成电 电子科技大学',yuquan:'浙大',zijingang:'浙大',hust:'华科',zh1z:'珠海一中'};
    p.search=[p.name,p.note,p.category,p.id,p.stops?.join(' '),campus?.spots.map(s=>s[0]).join(' '),aliases[p.id],
      zone?.sites.map(s=>s[0]).join(' '),zone?.courses?.map(s=>s.name).join(' '),...p.games.map(g=>g.name+' '+g.key),
      p.id==='luoshen'?'洛神赋图':p.id==='fuchun'?'富春山居图':'',p.id==='uestc'?'电子科技大学 校园':p.id==='zh1z'?'珠海市第一中学 校园':''].join(' ').toLowerCase();
    p.search+=' '+p.name.toLowerCase().replace(/[\s·・-]/g,'')+' '+p.spots.concat(p.roadStops||[]).map(s=>s.name.toLowerCase()).join(' ');
    if(p.launch){
      p.search+=' 航天 发射场 发射中心 火箭 '+p.launch.vehicle.toLowerCase().replace(/\s/g,'')+' '+
        (p.launch.target===0?'天宫 空间站 神舟':p.launch.target===1?'国际空间站 iss 猎鹰9':p.launch.target===3?'法属圭亚那 库鲁 vega':'');
    }
    reserved.push(p);
  }
  // Westminster is embedded in the South Bank's street survey. Retain
  // both original place IDs and road entrances while sharing the river.
  const london=index.get('sight-LHR'),westminster=index.get('sight-BELL');
  london.rx=1450;london.north=1210;london.south=1270;
  london.inset=westminster;westminster.outer=london;
  // The south-east corner of the Yuquan survey and the north-west
  // corner of West Lake share a block. Keep both surveyed origins.
  const yuquan=index.get('yuquan'),lake=index.get('sight-LAKE');
  yuquan.corner={x:lake.x-lake.rx-yuquan.x,z:lake.z-lake.north-yuquan.z};
  lake.joins=yuquan;
  const sorted=[...places].sort((a,b)=>b.priority-a.priority||a.order-b.order);
  const inside=(p,x,z,pad=0)=>Math.abs(x-p.x)<p.rx+pad&&z<p.z+p.south+pad&&z>p.z-p.north-pad;
  const contains=(p,x,z,pad=0)=>inside(p,x,z,pad)&&(!p.inset||pad>0||!inside(p.inset,x,z))&&
    (!p.corner||x<p.x+p.corner.x+pad||z<p.z+p.corner.z+pad);
  // Spatial lookup also covers long fjords. A vehicle can query the coast several
  // times per frame, so avoid scanning the full gazetteer on every collision step.
  const cells=new Map(),span=512,cell=(u,v)=>u*65536+v;
  for(const p of places){
    for(let i=Math.floor((p.x-p.rx)/span);i<=Math.floor((p.x+p.rx)/span);i++)
      for(let j=Math.floor((p.z-p.north)/span);j<=Math.floor((p.z+p.south)/span);j++){
        const key=cell(i,j);
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push(p);
      }
  }
  function nearby(x,z,pad=0){
    if(pad>5400)return new Set(places.filter(p=>contains(p,x,z,pad)));
    const set=new Set();
    for(let i=Math.floor((x-pad)/span);i<=Math.floor((x+pad)/span);i++)
      for(let j=Math.floor((z-pad)/span);j<=Math.floor((z+pad)/span);j++){
        const list=cells.get(cell(i,j));
        if(list)for(const p of list)if(contains(p,x,z,pad))set.add(p);
      }
    return set;
  }
  function at(x,z,pad=0){
    if(!pad){
      const list=cells.get(cell(Math.floor(x/span),Math.floor(z/span)));
      if(list)for(const p of list)if(contains(p,x,z))return p;
      return;
    }
    if(pad>5400)return places.find(p=>contains(p,x,z,pad));
    // Collision queries need just one hit, never an allocated set.
    for(let i=Math.floor((x-pad)/span);i<=Math.floor((x+pad)/span);i++)
      for(let j=Math.floor((z-pad)/span);j<=Math.floor((z+pad)/span);j++){
        const list=cells.get(cell(i,j));
        if(list)for(const p of list)if(contains(p,x,z,pad))return p;
      }
  }
  const nearest=p=>places.reduce((a,b)=>distance(a.gate,p)<distance(b.gate,p)?a:b);
  const relief=Uint8Array.from(atob(data.relief),c=>c.charCodeAt(0));
  function altitude(x,z){
    const u=(wrap(x)/width+.5)*512,v=clamp((z/width+.25)*512,0,255.999);
    const i=Math.floor(u),j=Math.floor(v),k=i+513*j;
    return (relief[k]*(i+1-u)+relief[k+1]*(u-i))*(j+1-v)+(relief[k+513]*(i+1-u)+relief[k+514]*(u-i))*(v-j);
  }
  // Build once. The same coast mask is sampled by the planet and surface tiles.
  let sheet,mask,texture;
  function geography(){
    if(sheet)return sheet;
    const c=document.createElement('canvas'),w=c.width=4096,h=c.height=2048;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.fillStyle='#fff';
    ctx.setTransform(w/36000,0,0,-w/36000,w/2,h/2);
    // Fill in chunks. A single path with thousands of islands is slow on mobile GPUs.
    for(let i=0;i<data.rings.length;i+=48){
      ctx.beginPath();
      for(const line of data.rings.slice(i,i+48)){
        ctx.moveTo(line[0],line[1]);
        for(let j=2;j<line.length;j+=2)ctx.lineTo(line[j],line[j+1]);
        ctx.closePath();
      }
      ctx.fill('evenodd');
    }
    ctx.resetTransform();
    // SkyArc only ships coastlines down to the Antarctic Peninsula. Complete
    // the southern cap using the same relief grid that drives the terrain.
    for(let j=Math.floor(h*152/180);j<h;j++){
      let start=-1;
      for(let i=0;i<=w;i++){
        const ice=i<w&&altitude((i/w-.5)*width,(j/h-.5)*2*pole)>1;
        if(ice&&start<0)start=i;
        if(!ice&&start>=0){ctx.fillRect(start,j,i-start,1);start=-1;}
      }
    }
    const pixels=ctx.getImageData(0,0,w,h).data;
    mask=new Uint8Array(w*h);
    for(let i=0;i<mask.length;i++)mask[i]=pixels[4*i+3];
    const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024;
    const g=atlas.getContext('2d');
    const buf=g.createImageData(2048,1024),out=buf.data;
    for(let j=0;j<1024;j++)for(let i=0;i<2048;i++){
      const lat=90-j*180/1024,lon=i*360/2048-180;
      const k=(i+j*2048)*4,a=mask[j*8192+i*2]/255;
      const h=altitude(lon*scale,-lat*scale);
      const sun=clamp((h-altitude(lon*scale-220,-lat*scale-220))*.025,-.32,.28);
      const snow=clamp((Math.max(Math.abs(lat)-61,h*.35-58))/14,0,1);
      const desert=clamp(1-Math.abs(Math.abs(lat)-25)/13,0,1)*(lon> -17&&lon<95||lon>115&&lat<0?1:.33);
      const m=(1+sun)*(1-snow);
      out[k]=((64+desert*126+h*.59)*m+snow*215)*a+19*(1-a);
      out[k+1]=((143+desert*18+h*.1)*m+snow*233)*a+68*(1-a);
      out[k+2]=((110-desert*24+h*.1)*m+snow*233)*a+108*(1-a);
      out[k+3]=255;
    }
    g.putImageData(buf,0,0);SB.waterways?.drawGlobe(g);sheet={atlas,land:c};return sheet;
  }
  function land(x,z){
    if(!mask)geography();
    const u=Math.floor((wrap(x)/width+.5)*4096)&4095,v=clamp(Math.floor((z/width+.25)*4096),0,2047);
    return mask[u+v*4096]>92;
  }
  // Tiny emitters follow the same GPS locations as the inhabited districts.
  // Rasterise just one red channel once, without another downloaded map.
  function cityLights(){
    const w=2048,h=1024,lights=new Uint8Array(w*h);
    for(const p of places){
      if(!(p.city||p.campus||p.lines||p.monument||p.kind==='air'||p.id==='home'))continue;
      const x=(.5+p.x/width)*w,z=(.5+p.z/(2*pole))*h;
      const r=p.kind==='air'||p.monument?4.69:p.lines?.length>=2?3.85:p.city?2.54:1.6;
      for(let j=Math.max(0,Math.floor(z-r));j<=Math.min(h-1,z+r);j++)for(let i=Math.floor(x-r);i<=x+r;i++){
        const d=((i+.5-x)**2+(j+.5-z)**2)/(r*r);
        if(d>1)continue;
        const k=j*w+(i&(w-1));
        lights[k]=Math.min(255,lights[k]+252*(1-Math.sqrt(d))**1.82);
      }
    }
    const texture=new T.DataTexture(lights,w,h,T.RedFormat);
    texture.wrapS=T.RepeatWrapping;texture.minFilter=T.LinearMipmapLinearFilter;
    texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
    return texture;
  }
  function globeTexture(){
    if(!texture){
      texture=new T.CanvasTexture(geography().atlas);
      texture.flipY=false;texture.wrapS=T.RepeatWrapping;
    }
    return texture;
  }
  function region(p){
    const {lon,lat}=coordinates(p.x,p.z);
    if(lat< -62)return '南极冰原';
    if(lat>71)return '北极圈';
    if(!land(p.x,p.z))return lon>104&&lon<122&&lat>1&&lat<24?'南海':lon>18&&lon<114&&lat<28?'印度洋':lon>=114||lon< -76?'太平洋':'大西洋';
    if(lon<-32)return lat>12?'北美洲':'南美洲';
    if(lon>110&&lat<-10)return '大洋洲';
    if(lon<42&&lat<36)return '非洲';
    if(lon<42)return '欧洲';
    return '亚洲';
  }
  return {earthGeo:{scale,width,pole,range,mileage,lengthOf,terminals,wrap,coordinates,project,fromOrbit,toOrbit,format,metres,contains,at,
    land,altitude,region,nearest,nearby,distance,places,index,sorted,railLines,geography,globeTexture,cityLights}};
})());
