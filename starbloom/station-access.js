'use strict';
// Station coordinates are metres across (u) and backwards along (v) the
// straight boarding faces. Scenery, walking, route planning and lift controls
// use one survey, including the three bridge stations with raised forecourts.
Object.assign(SB,(()=>{
  const {T,clamp,models:M}=SB,cache=new WeakMap();
  const offset=(v,pitch)=>v-Math.round(v/pitch)*pitch;
  function stationAccess(p,roads){
    if(cache.has(p))return cache.get(p);
    const halt=!!p.halt,yaw=halt?p.bearing:-Math.PI/2,co=Math.cos(yaw),si=Math.sin(yaw);
    const ox=p.x,oz=p.z-(halt?0:25),top=(halt?p.y:SB.railPlatform)+1.023;
    const road=p.raised&&p.station.links[0];
    const base=halt?.105+(road?SB.waterways.deck(road,road.a===p.station?0:road.length):0):.04;
    function local(x,z){return {u:(x-ox)*co-(z-oz)*si,v:(x-ox)*si+(z-oz)*co};}
    function point(u,v,y=base){return {x:ox+u*co+v*si,z:oz-u*si+v*co,y};}
    const lifts=[],stairs=[];
    for(const s of [-1,1]){
      // The terminal tunnel is open from the south. At rural stations, move
      // a shaft along the platform rather than putting it on a feeder road.
      let u=s*16.45,v=s>0?-5.92:0;
      if(halt){
        let best=-1;
        search:for(const dist of [16.45,20,24,28])for(let i=0;i<23;i++)for(const sign of [1,-1]){
          const along=sign*(i*4+1.87),q=point(dist*s,along);
          const near=roads.nearby(q.x,q.z,10);
          const room=Math.min(10,...near.map(e=>Math.sqrt(SB.roadDistance2(e,q.x,q.z))));
          if(room>best){best=room;u=dist*s;v=along;}
          if(best>=8.4)break search;
        }
      }
      const lift={u,v,s,entry:halt?-s:1,exit:-s,base,top};
      lifts.push(lift);
      if(!halt||p.raised)continue;
      // A parallel stair on the outside of the platform needs no hole in
      // the original RailVista pavement and never crosses a carriageway.
      for(const start of [7,-7,39,-39,64,-64]){
        const dir=Math.sign(start),bottom=start+dir*27;
        if((v-start)*dir>-7&&(v-bottom)*dir<6)continue;
        let free=true;
        for(let j=-3;j<33;j+=2){
          const a=point(s*16.5,start+j*dir);
          if(roads.nearby(a.x,a.z,9.25).length||SB.waterways.wet(a.x,a.z,4)){
            free=false;break;
          }
        }
        if(free){stairs.push({u:s*16.5,start,dir,bottom,s});break;}
      }
    }
    const lo=Math.min(0,...lifts.map(l=>l.v))-4,hi=Math.max(0,...lifts.map(l=>l.v))+4;
    const width=Math.max(20,...lifts.map(l=>Math.abs(l.u)+2.16));
    const inside=(u,v,r=0)=>Math.abs(u)<width+r&&v>lo-r&&v<hi+r||
      stairs.some(a=>Math.abs(u-a.u)<3+r&&Math.abs(v-a.start-13*a.dir)<18+r);
    function reserved(x,z,r){
      const {u,v}=local(x,z);
      return Math.abs(u)<15.1+r&&Math.abs(v)<113+r||inside(u,v,r);
    }
    function blocked(x,z,r){
      const {u,v}=local(x,z);
      return lifts.some(a=>Math.abs(u-a.u)<1.7+r&&Math.abs(v-a.v)<1.87+r)||
        stairs.some(a=>Math.abs(u-a.u)<2.1+r&&Math.abs(v-a.start-11.5*a.dir)<15.5+r);
    }
    function passage(u,v,r,y){
      const deck=Math.abs(y-top)<.54;
      for(const a of lifts){
        const d=u-a.u,t=Math.abs(v-a.v);
        if(Math.abs(d)<1.69+r&&t<1.85+r){
          if(r>.4||t>.92-r&&Math.abs(d)>1.11-r||t>1.46-r)return null;
          const face=deck?a.exit:a.entry;
          if(d*face<r-1.17)return null;
          return deck?top:base;
        }
        if(r<=.4&&deck&&Math.abs(u)>13.3&&u*a.s<Math.abs(a.u)&&t<1.72-r&&u*a.s>12)return top;
      }
      if(!halt)return;
      for(const a of stairs){
        const run=(v-a.start)*a.dir;
        if(Math.abs(u-a.u)<2.19+r&&run>=-4-r&&run<27+r){
          if(r>.4||u*a.s>18.44-r||u*a.s<14.55+r&&run>0||run<-3.87+r)return null;
          return base+(top-base)*clamp(Math.ceil(54-run*2)/54,0,1);
        }
        if(deck&&Math.abs(u)>13&&u*a.s<15&&u*a.s>12&&run<=0&&run>=-3.85+r)return top;
      }
      if(deck&&r<=.4){
        const side=Math.abs(u);
        if(side<5.12+r||side>14-r||Math.abs(v)>111-r)return null;
        if(Math.abs(side-9.7)<.22+r&&Math.abs(offset(v,8))<.21+r)return null;
        if(Math.abs(side-8.29)<.45+r&&Math.abs(offset(100.15-v,24))<1.8+r)return null;
        return top;
      }
      if(r<=.4&&Math.abs(u)<width-.12&&v>lo+.12&&v<hi-.12)return base;
    }
    const result={p,base,top,ox,oz,yaw,local,point,lifts,stairs,inside,reserved,blocked,passage,lo,hi,width};
    cache.set(p,result);
    return result;
  }
  // A clear span over the plaza keeps the lift approaches and both
  // flights of stairs free. The original RailVista station begins on the
  // platform above the gates. All new structural members end south of it.
  function stationFront(p,parent,b,lit,solid){
    const rib=0xe4e9e6,steel=0x526f80,ink=0x1b3546,stone=0xa8b7b7;
    const west=p.lon<107,north=p.lat>38,south=p.lat<27;
    const accent=west?0x995535:north?0x2d647d:south?0x197679:0x315483;
    const trim=west||north?0xeec288:0xafd2d9;
    const curve=x=>{
      const t=Math.abs(x)/26;
      return 12.52+(west?3.1*(1-t):north?1.93*(1-t*t):south?2.43*(1-Math.sin(t*3.14)):3.46*(1-t*t));
    };
    const shades=[0x345670,0x416a86,0x416580,0x5985a0,0x416481,0x3a5e78,0x54829a];
    for(const s of [-1,1]){
      // Side façades continue the bands of windows from the ticket halls.
      // No new supports in the forecourt: the box girders sit over the wings.
      for(let row=0;row<3;row++){
        const y=row*3.24+1.94;
        for(let i=0;i<7;i++){
          const z=i*2.88-9.64;
          b.box(s*24.984,y,z,.085,2.68,2.85,shades[(2*i+row)%7]);
          b.box(s*24.87,y,z-1.41,.26,3.15,.12,rib);
          b.box(s*24.887,y+.77,z,.184,.08,2.89,steel);
          if((i+row*3)%4===2)lit.box(s*24.93,y+.83,z,.065,.081,2.31,0xffe8b5);
        }
        b.box(s*24.76,y-1.46,-1,.53,.25,20.93,steel);
        b.box(s*39,y-.97,9.612,27.97,.16,.32,steel);
        for(let j=-4;j<=4;j++)b.box(s*39+3*j,y,9.635,.088,2.86,.167,steel);
      }
      for(const z of [-7.55,-1.53,5.05,9.02]){
        b.box(s*24.72,5.42,z,.72,10.87,.68,steel);
        solid(s*24.57,z,.97,.7);
        b.box(s*24.32,4.95,z,.17,9.87,.42,rib);
        for(const k of [-1,1])b.line(s*24.74,7.33,z,s*(23+k*4.21),curve(23.6)-.38,z,.25,rib,8);
      }
      b.box(39*s,11.79,-.55,30.4,.39,22.87,steel);
      b.box(39*s,11.55,10.85,30.4,.43,.36,rib);
      b.box(39*s,10.67,9.65,28.31,.549,.52,accent);
      lit.box(39*s,10.35,9.86,27.79,.066,.047,0xfff2ce);
      // Continue tactile paving from the pedestrian crossing to each stair.
      for(const u of [1.73,1.89])b.box(u*s,.032,13.23,.058,.015,39.68,0xe5ac4c);
      b.box(8.325*s,.032,17.1,13.01,.016,.234,0xe5ac4c);
      for(let j=-4;j<16;j++){
        const z=j*1.93;
        b.box(7.86*s,.026,z,15.46,.008,.029,stone);
        if(j>8)b.box(11.7*s,.028,z,18.19,.013,.063,0x9ca9aa);
      }
      // Wayfinding strips are suspended above the clear width, including
      // at the first step. Use the same platform numbers as the passage.
      for(const x of [13.26,16.74])b.line(s*x,7.1,7.38,s*x,curve(x)-.63,7.38,.043,steel,6);
      b.box(s*15,6.75,7.38,5.18,1.13,.213,ink);
      SB.roadBoard(parent,'↑   2 站台',s*15,6.75,7.51,0,4.97,.978,'#174761');
      b.box(s*9.44,6.23,-5.55,.32,6.11,1.48,steel);
      b.box(s*9.44,8.34,-5.49,.4,.21,1.68,trim);
      for(let i=0;i<6;i++){
        const x=s*(1.2+1.41*i);
        b.box(x,9.92,-7.26,1.32,2.8,.11,shades[i]);
        b.box(x-.68,9.92,-7.15,.08,2.89,.2,rib);
      }
      b.box(s*10.59,8.77,-6.71,.63,7.194,.67,steel);
      b.line(10.59*s,8.88,-6.71,5.65*s,curve(5.65)-.94,-6.71,.15,rib,8);
    }
    for(let i=-13;i<13;i++){
      const x=2*i,u=x+2,y=curve(x),v=curve(u),a=Math.atan2(v-y,2),width=Math.hypot(2,v-y);
      const bay=Math.abs(i+.5);
      const clear=bay<3||bay>7&&bay<10;
      const mid=(y+v)*.5;
      b.box(x+1,mid,.83,width+.012,.164,18.06,clear?0x6694a8:rib,0,0,a);
      b.box(x+1,mid-.25,9.96,width+.045,.473,.29,accent,0,0,a);
      b.box(x+1,mid+.03,10.035,width+.031,.104,.384,trim,0,0,a);
      b.box(x, y-.2,.98,.104,.38,17.82,steel);
      if(!clear&&i%2===0)lit.box(x,y-.409,1.8,.081,.06,11.6,0xfff2d7);
      for(const z of [-7.51,1.2,8.81]){
        b.line(x,y-.156,z,u,v-.156,z,.127,steel,6);
        b.line(x,y-1.03,z,u,v-1.03,z,.109,rib,7);
        b.line(x,y-(i%2?.208:1.01),z,u,v-(i%2?1.01:.208),z,.068,rib,6);
      }
    }
    // Follow the selected service and the local solar clock.
    const sign=document.createElement('canvas');sign.width=1024;sign.height=192;
    const ctx=sign.getContext('2d'),texture=new T.CanvasTexture(sign);
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const screen=new T.Mesh(new T.PlaneGeometry(15.66,2.936),new T.MeshBasicMaterial({map:texture}));
    screen.position.set(0,7.884,-4.42);screen.name='进站方向屏';parent.add(screen);
    b.box(0,7.88,-4.86,16.09,3.39,.82,ink);
    b.box(0,6.19,-4.84,16.61,.21,1.24,rib);
    for(let j=-2;j<=2;j++)b.box(3.88*j,10.84,-4.93,.132,3.3,.128,steel);
    let line,last;
    function paint(trip){
      const time=SB.solar.text;
      if(!trip||trip===line&&time===last)return;
      line=trip;last=time;screen.name=trip.name;
      const goal=p===line.b?line.a:line.b;
      ctx.fillStyle='#0c2431';ctx.fillRect(0,0,1024,192);
      ctx.textAlign='left';ctx.textBaseline='middle';
      const text=(s,x,y,size,w,color)=>{
        ctx.fillStyle=color;ctx.font='600 '+size+'px "Microsoft YaHei",sans-serif';ctx.fillText(s,x,y,w);
      };
      text(line.name,32,52,49,692,'#f2fafb');
      text(time,802,52,55,191,'#9de9ef');
      ctx.fillStyle='#487283';ctx.fillRect(33,97,958,2);
      text('开往',35,145,38,89,'#8ab3c7');
      text(goal.name,151,145,55,601,'#ffca71');
      text('↑ 进站',797,145,50,191,'#7cf1cb');
      texture.needsUpdate=true;
    }
    return {show:paint,tick:()=>paint(line)};
  }

  // Share one footprint survey between the approaching aircraft, the train
  // window and the street. Leave the entire east-west railway strip empty.
  function stationLots(p){
    const rng=SB.R(1597+p.order*127),plots=[];
    const hub=p.lines.length>1||/北京|上海|成都|深圳|西安|广州|武汉|重庆|长沙|郑州|南京|杭州/.test(p.name);
    const palette=p.lon<107?[0xcfaf92,0xe6d3be,0x95796a,0xbb956f]:
      [0xadbfcd,0x9aadb1,0x688498,0xc7c9ba,0xa7abae,0xd0bcac];
    for(const s of [-1,1])for(const [u,z,w,d] of [
      [85,21,25,21],[87,77,26,31],[42,93,26,20],[34,-91,25,20],[86,-91,22,19]
    ]){
      const x=s*(u+Math.floor(6*rng())-3),h=3.75*(hub?5+Math.floor(rng()*12):2+Math.floor(rng()*4));
      if(!SB.railNetwork().clearance(p.x+x,p.z+z,Math.hypot(w,d)*.5+1,true))
        plots.push([x,z,w,d,h,palette[Math.floor(rng()*palette.length)]]);
    }
    return plots;
  }

  function stationDistrict(p,parent,b,lit,solid){
    const {Corridors,Countryside,Forge,Rail}=SB.railVista(),service=p.lines[0];
    const route=Rail.routes.find(r=>r.id===(service.style||service.id));
    const rng=SB.R(p.order*97+703),group=new T.Group(),lots=new Forge.Scatter(),forest=new Forge.Scatter();
    group.name='站前街区';parent.add(group);
    const stone=0xb8c0bb,steel=0x46606e,paint=0xfaf5da,apron=0x606e75;
    const pad=(x,z,w,d,col,y=.016)=>b.box(x,y-.011,z,w,.022,d,col);
    for(const [x,z,w,d,h,tint] of stationLots(p)){
      pad(x,z,w+9,d+9,stone);
      lots.block(tint,x,h*.5,z,w,h,d);
      solid(x,z,w,d);
      const s=Math.sign(x),door=x-s*w*.5;
      b.box(door,1.92,z,.15,3.81,7.5,steel);
      for(const k of [-1,1])b.box(door-s*.09,1.46,z+1.14*k,.09,2.88,2.12,0x5993a8);
      b.box(door-1.36*s,3.83,z,3,.22,10,steel);
      lit.box(door-2.6*s,3.674,z,.19,.14,9.6,0xffe4ac);
      b.box(x,h+.2,z,w+.7,.48,d+.7,steel);
      b.box(x+1,h+1.34,z,w*.5,2.18,d*.43,tint);
      for(let j=-1;j<=1;j++)b.box(x+j*3.5,h+.96,z+d*.34,2.49,1.11,2.4,0x8b9a9d);
      if(h>24){
        lots.block(tint,x+3*s,h-.44,z,w*.56,10,d*.71);
        b.box(x+3*s,h+4.73,z,w*.56+.29,.36,d*.71+.26,steel);
        lit.box(x+3*s,h+4.5,z,w*.56+.18,.13,d*.71+.19,0x9ed6db);
      }
    }
    lots.bake(group,false,Corridors.facade());
    const cars=Corridors.roadCars(group);
    const context={route,forest,snow:false,line:{
      earthFloor:()=>.04,point:(z,x,y)=>({x,y,z,yaw:0,sn:0,cs:1})},
      trunk:q=>solid(q.x,q.z,.55,.55)};
    for(const s of [-1,1]){
      // The paved taxi loop connects to the access road on the south side.
      // Vehicles face the exit, with the taxi queue behind a raised kerb.
      pad(s*34.5,50.75,45,22.5,apron,.028);
      pad(s*7.5,56,9,10,apron,.033);
      pad(s*34.5,40.81,44.98,2.59,stone,.039);
      pad(s*57.77,26,5,56,stone);
      pad(s*61.7,83,4.5,68,stone);
      pad(s*31.5,70,53,4,stone);
      // Pavements, zebra crossings and a continuous route to the north exit.
      pad(s*8.11,44.84,6.87,10.68,stone,.025);
      pad(s*8.11,90.25,6.87,58.5,stone,.025);
      for(let j=0;j<9;j++)pad(s*8.11,51.55+j*1.12,4.79,.55,paint,.049);
      pad(s*66.91,-82,4.34,32.4,stone,.028);
      pad(s*72,-71,94,4.12,stone,.018);
      pad(s*18,-96,4.1,49,stone,.02);
      pad(s*36,-65,68,5.1,stone,.026);
      pad(s*10.92,-61,4.3,11,stone,.028);
      pad(s*35,28,43,20,0xcdd0bc,.019);
      for(let i=0;i<=10;i++){
        const x=s*(17+i*3.5);
        pad(x,45.68,.12,6.44,paint,.039);
        if(i===10)break;
        pad(x+1.75*s,48.86,3.52,.11,paint,.039);
        pad(x+1.75*s,42.43,3.52,.11,paint,.039);
        if(i===1||i===4||i===7){
          const u=x+1.75*s,car=cars.pop();
          car.position.set(u,.04,45.51);car.rotation.y=Math.PI;
          solid(u,45.51,2.06,4.58);
          b.box(u,1.62,45.35,.83,.23,.28,0xffb42c);
          lit.box(u,1.63,45.51,.61,.13,.044,0xffeeb6);
        }
      }
      const a=27*s;
      for(const k of [-1,1]){
        b.cyl(a+6*k,1.75,37.5,.083,.12,3.5,steel,8);solid(a+6*k,37.5,.26,.26);
        b.line(a+6*k,2.55,37.5,a+6*k,3.4,39.57,.068,steel,6);
        b.box(a+2.48*k,.5,37.59,3.52,.19,.65,0xa07551);solid(a+2.48*k,37.59,3.54,.69);
        for(const j of [-1,1])b.box(a+2.48*k+j*1.27,.24,37.59,.17,.48,.61,steel);
      }
      b.box(a,3.61,38.42,14.1,.24,3.7,steel);
      lit.box(a,3.46,39.2,13.57,.072,.23,0xffefbb);
      SB.roadBoard(parent,'出租车   TAXI',a,3.03,37.18,Math.PI,5.91,.89,'#27564f');
      for(const [x,z] of [[13,49],[13,70],[13,84],[13,98],[13,111],[60,15],[60,29],[60,43],
        [68,57],[68,72],[68,87],[68,101],[23,-75],[36,-75],[50,-75],[81,-75],[96,-75],[107,-75]]){
        Countryside.tree(context,z,x*s,5.8+rng()*3.5,rng,x>50||z<0,.021);
      }
      for(const z of [33,65,92]){
        b.cyl(10.51*s,3.44,z,.085,.151,6.88,steel,8);solid(10.51*s,z,.32,.32);
        b.line(10.51*s,6.87,z,8.34*s,7.41,z,.088,steel,6);
        b.box(8.34*s,7.41,z,1.15,.22,.32,steel);
        lit.box(8.34*s,7.29,z,1.02,.059,.27,0xffe5b5);
      }
    }
    forest.bake(group,false);
    return ()=>Forge.dispose(group);
  }

  function stationHall(p,parent){
    const a=stationAccess(p),{lifts,stairs,top,base,lo,hi,width}=a;
    const main=new T.Group(),b=new M.Batch(),lit=new M.Batch(),glass=new M.Batch();
    main.position.set(0,0,a.oz-p.z);main.rotation.y=a.yaw;main.name='站厅 · '+p.name;
    parent.add(main);
    const steel=0x416377,rail=0xbacdd2,stone=0xbdc9c8,gold=0xe7ad4f,navy=0x17344a,mint=0x63ffce;
    const board=(name,u,y,v,s,w,h,color='#114562')=>SB.roadBoard(main,name,u,y,v,s*Math.PI/2,w,h,color);
    function bake(g,b,mat){
      if(!b.p.length)return;
      const mesh=new T.Mesh(b.geo(),mat);mesh.receiveShadow=true;g.add(mesh);return mesh;
    }
    const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    if(p.halt){
      const length=hi-lo,m=(hi+lo)*.5;
      b.box(0,base-.34,m,width*2,.673,length,stone);
      for(let i=-1;i<=1;i+=2){
        b.box(0,base+.005,m+i*(length*.5-.28),width*2,.018,.16,steel);
        for(let v=lo+.4;v<hi-.4;v+=2)b.box(i*width,base-.55,v,.22,.38,1.91,steel);
      }
      if(p.raised)for(const s of [-1,1])for(const v of [lo+1,hi-1])
        b.cyl((width-1.2)*s,(base-4)*.5,v,.38,.58,base+4,steel,8);
    }
    for(const {u,start,dir,s} of stairs){
      const rise=(top-base)/54;
      for(let i=0;i<54;i++){
        const y=top-i*rise,v=start+dir*(i+.5)*.5;
        b.box(u,y-.59,v,4.19,1.18,.504,stone);
        b.box(u,y+.003,v+dir*.197,4.08,.012,.067,i%9?rail:gold);
        for(const k of [-2,2])if(i%6===0)b.cyl(u+k,y+.47,v,.046,.046,1.057,steel,6);
      }
      for(const k of [-2,2]){
        b.line(u+k,top+1,start-dir*3.95,u+k,top+1,start,.064,steel,7);
        b.line(u+k,top+1,start,u+k,base+1,start+dir*27,.064,steel,7);
      }
      b.box(u-s*.42,top-.4,start-2*dir,5.08,.79,4,stone);
      for(const v of [start-2*dir,start+13*dir]){
        const y=top-(v===start-2*dir?0:13*rise*2);
        b.box(u,(y-2)*.5,v,.97,y,1.07,stone);
      }
      b.box(u,base-.17,start+dir*28.5,4.4,.29,3.3,stone);
    }
    const cars=[];
    for(const lift of lifts){
      const {u,v,entry,exit,s}=lift,h=top-base;
      const upper=top+3.6;
      for(const k of [-1,1]){
        for(const dx of [-1.62,1.62]){
          b.box(u+dx,(base+upper)/2,v+k*1.74,.18,upper-base,.21,steel);
          lit.box(u+dx,(base+upper)/2,v+k*1.858,.075,upper-base-.18,.025,0xc5e8ff);
        }
        glass.box(u,(base+upper)/2,v+k*1.74,3.11,upper-base-.11,.067,0x83cde9);
        for(let y=base;y<upper;y+=1.45)b.box(u,y,v+k*1.76,3.2,.088,.13,rail);
        for(const y of [base,top]){
          if(k===(y===top?exit:entry)){
            b.box(u+k*1.65,y+2.91,v,.21,.54,3.54,navy);
            for(const d of [-1,1])b.box(u+k*1.66,y+1.38,v+d*1.35,.22,2.8,.74,steel);
            lit.box(u+k*1.771,y+2.55,v,.048,.067,2.14,mint);
            lit.box(u+k*1.78,y+1.37,v+1.23,.06,.31,.12,0xffbb60);
          }else glass.box(u+k*1.64,y+1.53,v,.084,3.06,3.38,0x669fc0);
        }
        glass.box(u+1.62*k,(base+top+3.02)*.5,v,.09,h-3.02,3.41,0x89cbe5);
        b.box(u+k*1.58,top-.26,v,.22,.51,3.48,steel);
      }
      b.box(u,upper,v,3.79,.21,4.04,navy);
      const run=Math.abs(u)-13.3,center=u-s*run*.5;
      b.box(center,top-.23,v,run,.452,3.57,stone);
      for(const d of [-1,1]){
        b.box(center,top+.58,v+1.74*d,run,.07,.07,rail);
        b.box(center,top+1.07,v+1.74*d,run,.073,.08,steel);
        for(let j=1.54;j<run;j+=1.46)b.box(u-j*s,top+.54,v+1.74*d,.08,1.07,.08,steel);
        // A tactile route leads from the lift doors to the platform lane.
        b.box(u-s*(1.9+(Math.abs(u)-9.45)/2),top+.012,v+d*.134,Math.abs(u)-9.45,.023,.066,gold);
      }
      const plate=p.halt?p.name+'  ·  '+(s<0?1:2)+' 站台':(s<0?'1 站台':'2 站台')+'   ↑  进站';
      board(plate,u+entry*1.765,base+2.92,v,entry,3.41,.53);
      board('↓ 出站  EXIT',u+exit*1.765,top+2.92,v,exit,3.31,.522,'#126957');
      const car=new T.Group(),inner=new M.Batch();
      car.name=plate;car.position.set(u,base,v);main.add(car);
      inner.box(0,-.11,0,3.1,.215,3.27,navy);
      inner.box(0,.002,0,2.86,.018,3.07,0xc7c2ad);
      inner.box(0,2.56,0,3.12,.17,3.28,0xe8f5ef);
      for(const d of [-1,1]){
        inner.box(0,.99,d*1.4,2.71,.061,.075,steel);
        inner.box(0,.23,d*1.495,2.88,.46,.16,steel);
        inner.box(0,2.24,d*1.495,2.88,.48,.16,navy);
      }
      bake(car,inner,solid);
      const leaves=[];
      for(const k of [-1,1])for(const d of [-1,1]){
        const door=new M.Batch();
        door.box(0,.423,0,.09,.846,1.04,0x6c8894);
        door.box(0,2.347,0,.09,.304,1.04,steel);
        door.box(0,1.52,d*.424,.09,1.35,.17,steel);
        door.box(0,1.52,-d*.424,.09,1.35,.17,steel);
        door.box(0,.66,0,.095,.047,.99,mint);
        door.box(0,1.26,-d*.506,.146,2.49,.028,0xcfdade);
        const panel=bake(car,door,solid);
        panel.position.x=k*1.43;
        leaves.push({panel,d,k});
      }
      cars.push({lift,car,leaves});
    }
    bake(main,b,solid);
    bake(main,lit,new T.MeshBasicMaterial({vertexColors:true}));
    bake(main,glass,new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.3,
      shininess:72,depthWrite:false,side:T.DoubleSide}));
    function animate(feet,motion){
      // The nearest landing calls the empty car. During travel the visible
      // car and the player's feet follow the very same lifting curve.
      for(const {lift,car,leaves} of cars){
        const moving=motion?.lift===lift;
        const deck=feet.y>(base+top)*.5;
        const open=moving?motion.open:1;
        const face=moving?motion.face:deck?lift.exit:lift.entry;
        car.position.y=moving?feet.y:deck?top:base;
        for(const {panel,k,d} of leaves)panel.position.z=d*(.51+(k===face?open:0)*1.09);
      }
    }
    animate({y:base});return animate;
  }

  // Use the same floor tests as free walking. Most routes are unobstructed
  // through the signed aisle. Only build a small detour around a column,
  // bench or gate if the requested straight walk fails that test.
  function footpath(start,end,floor){
    const gap=(x,z)=>Math.hypot(end.x-x,end.z-z);
    const level=start.y;
    function clear(from,to){
      const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.15));
      for(let i=1;i<=n;i++){
        const x=from.x+(to.x-from.x)*i/n,z=from.z+(to.z-from.z)*i/n;
        const h=floor(x,z,.352,level);
        if(h==null||Math.abs(h-level)>.48)return false;
      }
      return true;
    }
    if(clear(start,end))return [end];
    const stride=.6,reach=gap(start.x,start.z)+60;
    const seen=new Set(),open=[];
    function put(i,j,prev,g){
      const key=(i+512)*1024+j;
      if(seen.has(key))return;
      const x=start.x+i*stride,z=start.z+j*stride,d=gap(x,z);
      if(d+g>reach)return;
      const node={x,z,y:level,i,j,d,g,prev,score:g+d*1.18};
      if(prev&&!clear(prev,node))return;
      seen.add(key);
      let k=open.length;open.push(node);
      while(k){
        const parent=(k-1)>>1;
        if(open[parent].score<=node.score)break;
        open[k]=open[parent];k=parent;
      }
      open[k]=node;
    }
    function pop(){
      const first=open[0],tail=open.pop();
      if(open.length){
        let k=0;
        while(2*k+1<open.length){
          let j=2*k+1;
          if(j+1<open.length&&open[j+1].score<open[j].score)j++;
          if(open[j].score>=tail.score)break;
          open[k]=open[j];k=j;
        }
        open[k]=tail;
      }
      return first;
    }
    put(0,0,null,0);
    while(open.length&&seen.size<9000){
      const n=pop();
      if(n.d<5&&clear(n,end)){
        const list=[end];
        for(let l=n;l;l=l.prev)if(l.prev&&!clear(l.prev,list[0]))list.unshift(l);
        return list;
      }
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)if(dx||dz)
        put(n.i+dx,n.j+dz,n,n.g+(dx&&dz?stride*Math.SQRT2:stride));
    }
  }
  function stationPath(p,feet,side,door,floor,leave=false){
    const a=stationAccess(p),{local,point,base,top,lifts}=a;
    const points=[feet.clone()],start=local(feet.x,feet.z);
    const liftFor=s=>lifts[s<0?0:1];
    const name=s=>(s<0?'1':'2')+' 站台';
    let deck=Math.abs(feet.y-top)<.55,face=Math.sign(start.u);
    function walk(target,label){
      const from=points.at(-1);
      if(Math.hypot(target.x-from.x,target.z-from.z)<.012)return true;
      const path=footpath(from,target,floor);
      if(!path)return false;
      for(const q of path)points.push({...q,label});
      return true;
    }
    // Finish a stair on foot if navigation starts part-way up.
    if(!deck&&feet.y>base+.37){
      const stair=a.stairs.find(l=>Math.abs(start.u-l.u)<2.3&&Math.abs(start.v-l.start)<29);
      if(stair)points.push({...point(stair.u,stair.start-stair.dir*2,top),label:'上楼'});
      else if(!p.halt&&Math.abs(Math.abs(start.v)-(face>0?15:68))<2.5)
        points.push({...point(13.27*face,start.v,top),label:'上楼'});
      else return null;
      deck=true;
    }
    function cross(s){
      const l=liftFor(s);
      for(const step of [0,.72,-.72,1.4,-1.4,2.25,-2.25,3.06,-3.06]){
        const v=l.v+step;
        let ok=true;
        for(let u=7.48;u<10.9;u+=.2){
          const q=point(u*s,v,top);
          if(floor(q.x,q.z,.4,top)==null){ok=false;break;}
        }
        if(ok)return v;
      }
      return l.v;
    }
    function ride(s,down){
      const l=liftFor(s),h=down?top:base,dest=down?base:top;
      const y=down?l.exit:l.entry,other=down?l.entry:l.exit;
      const at=local(points.at(-1).x,points.at(-1).z);
      const here=Math.abs(at.u-l.u)<1.56&&Math.abs(at.v-l.v)<.66;
      if(down&&!here&&Math.abs(at.u)<8.1){
        // Walk lengthwise in the clear strip behind the tactile edge, then
        // cross the rows of seats perpendicular to the platform, between posts.
        const v=cross(s);
        if(!walk(point(s*6.55,v,top),'出站通道')||!walk(point(s*11.54,v,top),'出站电梯'))return false;
      }
      if(!here&&!walk(point(l.u+3*y,l.v,h),down?'出站电梯':'进站通道'))return false;
      if(!walk(point(l.u,l.v,h),'进入电梯'))return false;
      const motion={lift:l,from:h,to:dest,elapsed:0,duration:Math.abs(h-dest)/3.6+.9,face:y,open:1};
      points.push({...point(l.u,l.v,dest),motion,label:down?'下行 · 站厅':'上行 · '+name(s)});
      return walk(point(l.u+3*other,l.v,dest),down?'站厅':'到达 '+name(s));
    }
    if(deck&&(leave||face!==side)){
      if(!ride(face,true))return null;
      deck=false;
    }
    if(leave){
      if(!walk(point(p.halt?0:48,0),'站前广场'))return null;
    }else{
      if(!deck&&!ride(side,false))return null;
      if(!deck){
        const v=cross(side);
        if(!walk(point(side*11.54,v,top),name(side))||!walk(point(side*6.55,v,top),name(side)))return null;
      }
      if(door&&!walk({x:door.x,z:door.z,y:top},'前往车门'))return null;
    }
    let remaining=0;
    for(let i=points.length-1;i>=0;i--){
      const q=points[i];q.left=remaining;
      if(i){const u=points[i-1];remaining+=Math.hypot(u.x-q.x,u.y-q.y,u.z-q.z);}
    }
    if(!remaining&&door)points.push({...door,left:0,label:'车门'});
    if(points.length<2)return null;
    return {kind:'walk',onFoot:true,passage:p,side,leave,points,i:1,end:points.at(-1),
      name:p.name+' · '+(leave?'出站':name(side)),length:remaining,remaining};
  }

  return {stationAccess,stationHall,stationPath,stationFront,stationDistrict,stationLots};
})());
