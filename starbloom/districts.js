'use strict';
Object.assign(SB,(()=>{
  const {T,V,R,models:M}=SB,{MW}=M;
  const mini=[
    ['forbidden','紫禁城','重檐宫阙',3],['changan','唐长安','灯火长街',0],
    ['uestc','电子科大 · 清水河','玻璃穹顶',19],['zh1z','珠海一中','环形跑道',30],
    ['taiwan','台湾海峡','红砖港湾',37],['japan','富士山','雪峰与木塔',8],
    ['beijing','北京 · 中轴新境','宫门中轴',3],['washington','华盛顿','纪念碑公园',30],
    ['tokyo','东京','湾岸铁塔',19],['earth','世界大陆','环洲公园',12]
  ];
  const earthPlaces=[
    {id:'home',name:'星落村',note:'归家 · 地球建设',category:'漫游'},
    {id:'bay',name:'澄江双城',note:'跨海桥 · 云台',category:'漫游'},
    ...M.ink.scrolls.map(scroll=>({id:scroll.id,name:scroll.name,note:scroll.medium,category:'入画',scroll})),
    ...M.Tide.tracks.map((track,i)=>({id:'tide'+i,name:track.name,note:'驾驶快艇 · '+track.length+' m',category:'水路',track:i})),
    ...mini.map(([id,name,note,profile])=>({id,name,note,profile,category:'小世界'})),
    ...M.cities.map((city,i)=>({id:'city'+i,name:city.name,note:city.land+' · '+city.landmark,city,profile:city.template??i,category:'山河'}))
  ];
  const earthIndex=new Map(earthPlaces.map(p=>[p.id,p]));
  function disposeScene(scene){
    const items=new Set();
    scene.traverse(m=>{
      if(m.isInstancedMesh)items.add(m);
      if(m.geometry)items.add(m.geometry);
      for(const mat of [].concat(m.material||[])){
        items.add(mat);
        for(const map of [mat.map,mat.emissiveMap,mat.alphaMap])if(map)items.add(map);
      }
    });
    items.forEach(o=>o.dispose());scene.clear();
  }
  // The atlas replays the same building layout without constructing the 3D models.
  const footprints=new WeakMap(),plans=new WeakMap();
  const cityGates=[[0,153,0],[153,12,Math.PI/2],[0,-148,Math.PI],[-153,12,-Math.PI/2]];
  function districtPlan(place){
    if(plans.has(place))return plans.get(place);
    const urban=!!place.city,c=place.city||M.cities[place.profile];
    const r=R(c.seed^0x725524);
    // Keep the road exits, city gates and river spans fixed. Each side of a
    // district subdivides independently, with longer blocks in mountain towns.
    const arch=[1,10].includes(place.profile),glass=c.architecture==='glass';
    const sparse=['desert','high','snow'].includes(c.style);
    const vary=n=>urban?(r()-.5)*n:0;
    function half(side){
      const count=!urban?3:sparse?(r()<.6?2:3):glass||c.style==='water'?(r()<.5?4:3):(r()<.73?3:2);
      const start=side===1?33:34+vary(9);
      return Array.from({length:count},(_,i)=>side*(i?start+(140-start)*i/count+vary(7):start));
    }
    const lanes=[...half(-1).reverse(),0,...half(1)];
    const blocks=[-141,...lanes,141];
    const north=[-130+vary(8),-84+vary(12),-30+vary(6)];
    if(urban&&(glass||r()>.51))north.splice(1,0,-106+vary(4));
    const count=sparse&&r()<.6?2:glass&&r()>.38?4:3;
    const south=Array.from({length:count},(_,i)=>12+(i+1)*120/count+vary(7));
    const streets=[...north,12,...south];
    const rows=streets.slice(1).map((z,i)=>(z+streets[i])/2);
    const plaza=urban?Math.floor(r()*4):0;
    const offset=arch?0:Math.round(vary(8)),tall=[5,19,25,32,34].includes(place.profile);
    const focus=arch?-8:tall?-24:urban?-12+vary(6):-9;
    const ring=[];
    if(urban&&!arch){
      const n=glass?28:sparse?6:8+plaza*2;
      for(let i=0;i<=n;i++){
        const a=i*Math.PI*2/n;
        ring.push([Math.sin(a)*(15+plaza*1.85),-11+Math.cos(a)*17]);
      }
    }
    const plan={lanes,streets,blocks,rows,ring,focus,offset,plaza,
      density:urban?(sparse?.6:glass?.79:.7)+r()*.19:.87,
      market:urban&&r()>.42,tilt:arch?.025:tall?.27:c.style==='high'?.14:.076};
    plans.set(place,plan);return plan;
  }
  function districtLots(place,rng){
    const {id,profile}=place,c=place.city||M.cities[profile];
    const coast=['coast','strait','river','water'].includes(c.style)&&id!=='zh1z';
    const waterZ=[1,10].includes(profile)?-8:-54;
    if(!rng){
      if(footprints.has(place))return footprints.get(place);
      rng=R(c.seed+id.length);
      if(coast)for(let j=0;j<530*3;j++)rng();
    }
    const lots=[],wide=['zh1z','tokyo','washington','earth'].includes(id);
    const {blocks,rows,density,market}=districtPlan(place);
    const {streets}=districtPlan(place);
    for(let col=0;col<blocks.length-1;col++)for(const [j,z] of rows.entries()){
      const x=(blocks[col]+blocks[col+1])*.5;
      if(coast&&Math.abs(z-waterZ)<15)continue;
      if(Math.abs(x)<(wide?55:29)&&z>=-75&&z<=35)continue;
      if(rng()>density)continue;
      const n=c.architecture==='glass'?3+Math.floor(rng()*11):1+Math.floor(rng()*3);
      const width=Math.min(blocks[col+1]-blocks[col]-10,14+rng()*7);
      const depth=Math.min(streets[j+1]-streets[j]-11,10+rng()*7);
      lots.push([x,z,width,depth,n+(market&&Math.abs(x)>90?2:0)]);
    }
    footprints.set(place,lots);return lots;
  }
  // Roads, water, bridge approaches and lots share one metre-based layout.
  function* districtSections(place,scene){
    const {id,profile}=place,c=place.city||M.cities[profile],style=c.architecture;
    const night=id==='changan',snow=c.style==='snow',dry=c.style==='desert';
    const coast=['coast','strait','river','water'].includes(c.style)&&id!=='zh1z';
    const arch=[1,10].includes(profile),modern=style==='glass',rng=R(c.seed+id.length);
    const {wall,roof,wood,flat}=M.paintCity(style);
    const b=new M.Batch(),detail=new MW.Batch(),lit=new M.Batch();
    scene.background=new T.Color(night?0x172448:snow?0xc4daf1:dry?0xffce9d:0x86ceed);
    scene.fog=new T.FogExp2(night?0x403655:snow?0xf8f5f1:0xffe2cb,.0042);
    const sun=new T.DirectionalLight(night?0xff995c:0xffedd1,night?.46:1.24);
    sun.position.set(-45,65,40);scene.add(sun,new T.HemisphereLight(night?0x8396dd:0xfff8f2,0x9c7f84,night?.49:.83));
    const solids=[];
    function block(x,z,w,d){solids.push({x,z,w:w*.5,d:d*.5});}
    const ground=snow?0xe6eef8:dry?0xd4ac73:0x86b46a,stone=modern?0x9dacae:0xd9be9b;
    const waterZ=arch?-8:-54,edge=coast?waterZ+5:-198;
    const bridgeX=arch?0:33;
    let drawbridge;
    const reach=place.rx||166,bankEnd=place.south||166;
    b.box(0,-.53,(bankEnd+edge)/2,2*reach,1.06,bankEnd-edge,ground);
    if(coast){
      b.box(0,-.53,(edge-10-bankEnd)/2,2*reach,1.06,edge-10+bankEnd,ground);
      b.box(0,-.34,waterZ,2*reach+19,.12,10,0x329aaa);
      for(const k of [-1,1])b.box(0,-.42,waterZ+5*k,2*reach,.91,.23,0x837c70);
      for(let i=0;i<530;i++)b.box(300*rng()-150,-.269,waterZ+9.5*rng()-4.75,rng()*2.7,.012,.06,0x8ad7d2);
      if(!arch){
        const deck=new M.Batch();
        deck.box(bridgeX,.052,waterZ,5,.16,10.4,wood);
        for(const q of [-2.4,2.4]){
          deck.box(bridgeX+q,1.07,waterZ,.15,.17,10.2,wood);
          for(let j=-5;j<=5;j+=2)deck.box(bridgeX+q,.6,waterZ+j,.16,1.07,.16,wood);
        }
        drawbridge=new T.Mesh(deck.geo(),new T.MeshLambertMaterial({vertexColors:true}));
        scene.add(drawbridge);
        // Vertical lift guides on the quays, outside the walking line.
        for(const s of [-1,1])for(const d of [-1,1]){
          b.box(bridgeX+2.58*s,2.45,waterZ+5.18*d,.22,5.4,.27,wood);
          b.box(bridgeX+2.58*s,5.26,waterZ+5.18*d,.32,.17,.39,roof);
        }
      }
    }
    const {streets,lanes,plaza,ring,offset,focus}=districtPlan(place);
    if(place.city){
      const tint=[0xbda287,0xc1b5a1,0xa1b2af,0xb59985][plaza];
      const w=plaza%2?47:40,d=plaza<2?36:42;
      if(!arch){
        const base=snow?0xafcdda:dry?0xe8c48c:modern?0x96a4b4:tint;
        b.box(0,.009,-11,w,.021,d,base);
        for(let i=-4;i<=4;i++)b.box(i*w*.107,.021,-11,.064,.004,d,0xeee0c7);
        for(let i=-4;i<=4;i++)b.box(0,.021,-11+i*d*.107,w,.005,.055,0xeee0c7);
        for(let i=1;i<ring.length;i++){
          const [x,z]=ring[i-1],[u,v]=ring[i],a=Math.atan2(u-x,v-z),h=Math.hypot(x-u,z-v);
          const road=modern?0x485967:snow?0x7e9eb5:dry?0xc5935e:0xa89274;
          b.box((x+u)/2,.03,(z+v)/2,5,.025,h+1.25,road,0,a);
          b.box((x+u)/2,.045,(z+v)/2,.12,.006,h*.58,0xffe2ab,0,a);
        }
      }
      for(const [gx,gz,yaw] of cityGates){
        const cs=Math.cos(yaw),sn=Math.sin(yaw);
        function timber(x,y,z,w,h,d,color){
          b.box(gx+x*cs+z*sn,y,gz-x*sn+z*cs,w,h,d,color,0,yaw);
        }
        for(const side of [-1,1]){
          const u=side*7.4,color=modern?0x49677b:dry?0xb37344:0x8b4438;
          timber(u,4.4,0,4.1,8.8,5.4,color);
          timber(u,.72,0,4.6,1.44,5.8,0x777b7a);
          timber(u,8.3,0,4.4,.5,5.8,0xe7d1a4);
          block(gx+u*cs,gz-u*sn,Math.abs(sn)>0.5?5.8:4.6,Math.abs(sn)>0.5?4.6:5.8);
          timber(side*5.6,7.4,0,1.9,.5,5.3,wood);
          for(let k=0;k<3;k++)timber(u+(k-1)*1.32,10.7,0,.74,1,5.8,tint);
        }
        timber(0,9,0,19.7,1.7,6.1,tint);
        timber(0,9.98,0,20.2,.33,6.4,roof);
        timber(0,8.8,3.08,5.3,1.4,.16,0x284353);
        const sideName=['南门','东门','北门','西门'][Math.round((yaw+2*Math.PI)*2/Math.PI)%4];
        SB.roadBoard(scene,place.name+' · '+sideName,gx+sn*3.18,8.8,gz+cs*3.18,yaw,5.06,1.19,'#244354');
        for(const u of [-7.9,-6.9])timber(u,5.2,3.22,.13,10.4,.14,wood);
        for(let j=1;j<=20;j++)timber(-7.4,j*.49,3.24,1.1,.1,.16,wood);
        if(!modern)for(let k=0;k<4;k++)timber(0,10.5+k*.4,0,11-k, .45,7-k*1.5,roof);
      }
    }
    for(const z of streets)b.box(0,.012,z,300,.024,6,stone);
    for(const x of lanes){
      for(const [a,e] of (coast?[[-150,waterZ-5],[edge,150]]:[[-150,150]])){
        b.box(x,.019,(a+e)*.5,6,.038,e-a,stone);
        for(const side of [-3.18,3.18])b.box(x+side,.043,(a+e)*.5,.32,.086,e-a,0xb6a895);
      }
    }
    function pitched(x,y,z,w,d,h){
      if(['palace','gray','wood','minnan'].includes(style))MW.roof(detail,x,y,z,w,d,h,roof);
      else M.gable(b,x,y,z,w,d,h,style);
    }
    function building(x,z,w,d,levels,grand=false){
      const h=levels*3.35;
      block(x,z,w+.5,d+.52);
      b.box(x,h/2,z,w,h,d,wall);
      b.box(x,.18,z,w+.34,.36,d+.34,0x87766e);
      M.facade(b,style,x,0,z,w,d,h);
      if(!flat){
        if(grand||style==='palace'&&Math.abs(x)<22&&Math.abs(z)<40)pitched(x,h,z,w+1.8,d+1.5,2.56);
        else M.gable(b,x,h,z,w+.95,d+1,1.65,style);
      }
      if(grand&&['palace','gray'].includes(style)){
        const eave=h*.64;
        MW.roof(detail,x,eave,z,w+3.4,d+3.4,1.65,roof);
        for(const face of [-1,1]){
          const front=z+face*(d/2+.12);
          for(let i=-4;i<=4;i++){
            const px=x+i*w*.112;
            b.cyl(px,eave/2,front+face*.95,.19,.23,eave,0xa23127);
            b.cyl(px,.21,front+face*.95,.34,.39,.44,0xb5a48b);
            b.cyl(px,eave-.47,front+face*.95,.27,.21,.43,0xe7ae47);
            block(px,front+face*.95,.62,.62);
            b.box(px,1.81,front,w*.108,3.42,.18,0x752625);
            (night?lit:b).box(px,2.29,front+face*.105,w*.093,1.98,.046,night?0xffca74:0x553d32);
            for(let j=-3;j<=3;j++)b.box(px+j*w*.012,2.29,front+face*.17,.06,2,.055,0xe1ae60);
            for(let j=-2;j<=2;j++)b.box(px,2.29+j*.35,front+face*.17,w*.095,.052,.052,0xe1ae60);
          }
          b.box(x,eave-.42,front+face,w+1.2,.32,.27,0x266263);
          b.box(x,eave+.72,front,w*.3,1.12,.27,0x132f51);
          for(let k=-1;k<=1;k++)b.box(x+k*1.55,eave+.72,front+face*.17,.44,.44,.1,0xf4ca65,0,0,.785);
        }
        return;
      }
      for(const face of [-1,1]){
        const front=z+face*(d/2+.05);
        b.box(x,1.21,front,1.68,2.42,.12,wood);
        b.box(x+.38,1.11,front+face*.09,.073,.36,.07,0xfdd672);
        for(let f=0;f<levels;f++){
          if(f&&modern)continue;
          const y=f*3.35+1.78;
          for(let j=-2;j<=2;j++){
            if(!j&&!f)continue;
            const px=x+j*w*.186;
            b.box(px,y,front,w*.134,1.53,.12,wood);
            (night?lit:b).box(px,y,front+face*.072,w*.115,1.29,.043,night?0xffad42:0x497582);
            b.box(px,y,front+face*.11,.063,1.31,.05,wood);
          }
        }
        if(style==='terrace'||style==='arcade')for(const k of [-1,-.46,.46,1])block(x+k*w*.45,front+face*1.52,.4,.4);
        if(face===1)for(const k of [-1,1]){
          const side=x+k*(w*.5+.045);
          for(let f=0;f<levels;f++)for(let j=-1;j<=1;j++)
            b.box(side,1.76+f*3.35,z+j*d*.29,.11,1.36,d*.18,night?0xe79542:0x466578);
        }
      }
    }
    const campus=id==='zh1z',tower=id==='tokyo';
    for(const [i,plot] of districtLots(place,rng).entries()){
      if(i%4===0)yield;
      building(...plot);
    }
    yield;
    // Keep the main sightline and the centre of the plaza open.
    let start=14;
    if(arch){
      const a=new M.Batch();
      M.landmark(a,lit,0,-.26,0,c,profile,(x,y,z,w,d,h)=>M.gable(a,x,y,z,w,d,h,style));
      const span=new T.Mesh(a.geo(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
      span.scale.set(1.55,.58,1.34);
      span.rotation.y=Math.PI/2;span.position.z=waterZ;scene.add(span);drawbridge=span;
      if(!place.city)building(0,-36,17,10,2,true);
    }else if(campus){
      MW.field(detail,0,.055,-23,44,26);
      building(0,-66,47,12,5);start=9;
    }else if(id==='uestc'){
      MW.skylight(detail,0,0,-9);block(0,-9,17.3,17.3);building(0,-36,26,14,5);
    }else if(tower){
      MW.tower(detail,0,0,-4);
      for(const a of [-1,1])for(const k of [-1,1]){
        block(38.6*a,38.6*k-4,3.5,3.5);block(34*a,34*k-4,2.3,2.3);
      }
      start=83;
    }else if(id==='washington'){
      MW.monument(detail,0,0,-8);block(0,-8,17,17);start=49;
    }else if(id==='earth'){
      const globe=new T.Mesh(new T.SphereGeometry(4,40,28),new T.MeshLambertMaterial({color:0x438cc7}));
      globe.position.set(0,5,-7);scene.add(globe);
      const grid=new T.Mesh(new T.SphereGeometry(4.03,24,14),new T.MeshBasicMaterial({wireframe:true,color:0xafe6c9}));
      globe.add(grid);b.cyl(0,.6,-7,2.4,3,1.2,wood);
      block(0,-7,6,6);
    }else if(['forbidden','beijing','changan'].includes(id)){
      building(0,-11,25,13,2,true);
      building(0,-39,19,12,3,true);
      for(const side of [-1,1])for(let j=0;j<7;j++){
        const x=side*6,z=16-j*2.5;
        b.cyl(x,1.9,z,.085,.12,3.8,wood);block(x,z,.27,.27);
        lit.ell(x,3.8,z,.53,.72,.53,0xff6321);b.cyl(x,4.52,z,.13,.35,.18,wood);
      }
    }else{
      M.landmark(b,lit,offset,0,focus,c,profile,pitched);
      block(offset,focus,[18,21,29].includes(profile)?16:9,6);
      if(id==='japan'){
        b.cyl(0,50,-191,10,123,102,0x557bb1,42);
        b.cyl(0,91,-191,10.3,33.2,20.5,0xf8fbff,42);
      }
    }
    if(place.city){
      yield;
      SB.citySquare(place,{b,lit,detail,scene,block,building});
    }
    // The surrounding hills now belong to the shared terrain. Preserve the old tree seed.
    for(let i=0;i<85;i++)rng();
    for(let i=0;i<285;i++){
      if(i%54===0)yield;
      const x=300*rng()-150,z=300*rng()-150;
      if(place.city&&Math.abs(x)<29&&z>-68&&z<21||tower&&Math.abs(x)<42&&Math.abs(z+4)<42||Math.abs(x)<11||lanes.some(a=>Math.abs(x-a)<4.7)||streets.some(s=>Math.abs(z-s)<4.6)
        ||coast&&Math.abs(z-waterZ)<7||(campus&&Math.abs(x)<46&&Math.abs(z+23)<30)
        ||solids.some(o=>Math.abs(x-o.x)<o.w+2.2&&Math.abs(z-o.z)<o.d+2.2))continue;
      if(style==='palm'||dry)M.palm(b,x,0,z,4+rng()*2);
      else MW.tree(detail,x,0,z,4+rng()*2,1.85,snow?0xecfdff:i%5?0x498458:0xff9fb6);
      block(x,z,.6,.6);
    }
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    yield;
    scene.add(new T.Mesh(b.geo(),mat));
    yield;
    if(detail.p.length)scene.add(detail.build(mat));
    if(lit.p.length)scene.add(new T.Mesh(lit.geo(),new T.MeshBasicMaterial({vertexColors:true})));
    function floor(x,z,r){
      if(solids.some(o=>Math.abs(x-o.x)<o.w+r&&Math.abs(z-o.z)<o.d+r))return null;
      if(id==='japan'&&Math.hypot(x,z+191)<120+r)return null;
      if(coast&&Math.abs(z-waterZ)<(arch?9.4:5.1)+r){
        if(Math.abs(x-bridgeX)>(arch?2.14:2.24)-r)return Math.abs(z-waterZ)>(arch?9.3:5)+r?.04:null;
        return arch?Math.max(.04,.58*(2.315-.033*((z-waterZ)/1.1005)**2)):.135;
      }
      return .04;
    }
    const waterAt=coast?(x,z,under=false)=>Math.abs(z-waterZ)<4.91&&(under||Math.abs(x-bridgeX)>2.59):null;
    function channel(x,z,sailing){
      if(!drawbridge)return;
      const open=sailing?1-T.MathUtils.smoothstep(Math.abs(x-bridgeX),10,38):0;
      drawbridge.position.y=open*(arch?3.65:4.18);
    }
    return {scene,floor,waterAt,channel,spawn:[0,start],dispose:()=>disposeScene(scene)};
  }
  return {districtSections,districtLots,districtPlan,cityGates,earthPlaces,earthIndex,disposeScene};
})());
