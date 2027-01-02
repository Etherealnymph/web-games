'use strict';
// Local scenery and vehicles share the game's existing vertex-colour model kit.
Object.assign(SB,(()=>{
  const {T,V,models:M}=SB,{PI}=Math;
  const silver=0xd9e6ec,white=0xfff9e8,navy=0x193453,ink=0x182733,gold=0xffb442,teal=0x25cdb5,
    red=0xe25641,glass=0x346282,stone=0x819295;
  function finish(b,parent,bright=false){
    const mat=bright?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const m=new T.Mesh(b.geo(),mat);parent.add(m);return m;
  }
  function vehicleModel(kind,index=0){
    if(kind==='helicopter'){
      const root=SB.games.Isles.model({kind:'air',model:'heli'},1),rotors=[];
      root.scale.setScalar(.57);
      root.traverse(o=>{if(o.userData.rotor)rotors.push(o);});
      return {root,lift:.98,update(dt,speed,turn){
        for(const rotor of rotors)rotor.rotation.y=(rotor.rotation.y+dt*29)%(2*PI);
        root.rotation.z=-turn*.33;
      }};
    }
    if(kind==='plane'){
      const aircraft=SB.aircraft(index);
      const {root,gear,blades}=aircraft;
      // SkyArc's aircraft are full-size. Preserve their proportions while
      // fitting the compressed runway, including the heavy jet's outboard gear.
      gear.visible=true;
      const bounds=new T.Box3().setFromObject(root);
      const ratio=Math.min(.67,(index===3?11.95:11.49)/(bounds.max.x-bounds.min.x));
      root.scale.multiplyScalar(ratio);
      let time=0;
      return {root,gear,lift:.007-bounds.min.y*ratio,update(dt,speed,turn){
        time+=dt;blades.rotation.z-=dt*40;gear.visible=root.position.y<13;
        aircraft.update(dt,{roll:turn,boost:speed>180},{speed,model:{rotate:50},time,throttle:speed/190},true);
        root.rotation.z=-turn*.46;
      }};
    }
    const {group:root,wheels}=M.MW.Transport.build(kind);
    // Keep steer yaw in the chassis frame. Each tyre turns only about its
    // own axle, with the inner wheel describing the shorter turning circle.
    const axles=wheels.map(w=>{
      const pivot=new T.Group();
      w.parent.add(pivot);pivot.position.copy(w.position);w.position.setScalar(0);pivot.add(w);
      return {w,pivot,front:kind==='car'&&pivot.position.z<0};
    });
    return {root,axles,update(dt,speed,turn,travel=speed*dt){
      const yaw=kind==='car'?steering(turn,speed):0;
      const radius=yaw?2.743/Math.abs(Math.tan(yaw)):Infinity;
      for(const {w,pivot,front} of axles){
        const r=radius-Math.sign(yaw)*pivot.position.x;
        pivot.rotation.y=front?wheelYaw(yaw,pivot.position.x):0;
        const ratio=yaw?(front?Math.hypot(r,2.743):r)/radius:1;
        w.rotation.x=(w.rotation.x-travel*ratio/w.userData.radius)%(Math.PI*2);
      }
      root.rotation.z=turn*Math.min(.045,Math.abs(speed)*.003);
    }};
  }
  function wheelYaw(yaw,x){
    return yaw?-Math.sign(yaw)*Math.atan2(2.743,2.743/Math.abs(Math.tan(yaw))-Math.sign(yaw)*x):0;
  }
  function steering(turn,speed){
    return turn*.5/(1+.0061*speed*speed);
  }
  function board(parent,name,x,y,z,angle=0,w=6.4,h=1.42,bg='#125664'){
    const c=document.createElement('canvas');c.width=512;c.height=112;
    const ctx=c.getContext('2d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,512,112);ctx.strokeStyle='#d2fff0';ctx.lineWidth=4;
    ctx.strokeRect(6,6,500,100);ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 55px "Microsoft YaHei", system-ui, sans-serif';ctx.fillStyle='white';
    ctx.fillText(name,256,57,470);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
    mesh.position.set(x,y,z);mesh.rotation.y=angle;parent.add(mesh);return mesh;
  }
  function* terminalSections(p,scene){
    const b=new M.Batch(),lit=new M.Batch(),blocks=[];
    let parked,airfield,launchpad,platformFloor,front,concourse,district;
    function showLine(route){front?.show(route);}
    const rng=SB.R(3791+p.order*89),kind=p.kind;
    const polar=p.lat>58||p.lat<-50,sand=['DXB','CAI','DOH','AUH','JED','LAS','PHX','CMN','DSS'].includes(p.code);
    const ground=polar?0xe1ebed:sand?0xdeb274:0x88b56f;
    const pad=(x,z,w,d,col)=>b.box(x,.008,z,w,.025,d,col);
    const solid=(x,z,w,d)=>blocks.push({x,z,w:w/2,d:d/2});
    const hall=(x,z,w,d,h,c=white)=>{
      b.box(x,h*.5,z,w,h,d,c);solid(x,z,w,d);
      b.box(x,h+.12,z,w+1.6,.35,d+1.6,navy);
      for(let j=1.6;j<h;j+=3.2){
        b.box(x,j,z+d*.5,w*.96,1.94,.13,glass);
        for(let s=-w/2+1;s<w/2;s+=3)b.box(x+s,j,z+d*.5,.15,2,.26,silver);
      }
      b.box(x,1.9,z+d*.5,4,3.82,.25,navy);
    };
    b.box(0,-.56,0,251,1.12,251,ground);
    if(kind==='chip')pad(0,56,10,10,0xd0c2ab);
    else{
      pad(0,16,88,47,0xcdd0bc);
      pad(0,18,10,68,0xd0c2ab);
    }
    let lab;
    if(kind==='wafer'){
      pad(0,-42,54,151,0x697f8b);
      pad(0,28,11,24,0xd3c9b3);
      for(const s of [-1,1]){
        hall(34*s,-29,15,66,8);
        for(let j=0;j<4;j++){
          b.cyl(s*34,11,-7-j*12,3,3.2,7,white,16);
          b.cyl(s*34,13,-7-j*12,3.18,3.18,1.14,teal,16);
        }
        for(let j=0;j<7;j++){
          b.box(15*s,.04,5-j*6,6,.06,.26,white);
          lit.box(s*5,.04,22+j*3,.16,.058,1.6,teal);
        }
      }
      yield;
      lab=SB.waferSite(scene,b,lit);
    }else if(kind==='air'){
      // The authored 3300 m runway, both aprons, windsock, control tower,
      // landing lights and service vehicles all share the SkyArc coordinates.
      airfield=SB.airportKit(scene,SB.games.Air.hubs.find(h=>h.code===p.code));
      solid(-86.56,-15.435,3.2,2.1);
      solid(-113.19,40.95,10.4,71);
      for(let j=-3;j<=3;j++)solid(-20.46,j*11.34,17.7,8.7);
      for(let i=0;i<15;i++){
        const z=(139+72*i)*.063;
        solid(-106.15,z,6,.55);solid(-85.04,z,.32,.32);
        if(i%3!==1)solid(-100.92,z,4.55,4.55);
        else solid(-95.394,z+.567,.86,.31);
        solid(-107.814,z-1.827,.4,.2);
        if(i%3===0)solid(-35.5,z-48.51,4.6,4.55);
      }
      solid(-53.72,68.04,.4,.4);
      for(let i=-32;i<=32;i++)for(const s of [-1,1])solid(-66+s*6.624,i*3.15,.38,.18);
      pad(-25,52,42,18,0x72808a);
      pad(-9,40,8,25,0x72808a);
      pad(0,30,10,10,0x617b7d);
      b.cyl(0,.034,30,4.7,4.7,.022,white,32);
      b.cyl(0,.051,30,4.32,4.32,.025,0x497f75,32);
      for(const s of [-1,1])b.box(1.29*s,.079,30,.53,.026,4.86,white);
      b.box(0,.079,30,2.62,.026,.56,white);
      yield;
      const plane=vehicleModel('plane',0);scene.add(plane.root);plane.root.position.set(-28,plane.lift+.04,52);
      plane.root.rotation.y=PI/2;solid(-28,52,12,14);
      board(scene,p.code+'   '+p.name,-20,4.54,32.6,0,16,2.4,'#203452');
      for(const x of [-26,-14]){b.cyl(x,2.32,32.55,.09,.12,4.64,navy,8);solid(x,32.55,.26,.26);}
      yield;
      for(let j=-2;j<=2;j++){
        const x=j*25+24,z=-83+rng()*16;
        hall(x,z,15+rng()*7,18,6+Math.round(rng()*6)*3,sand?0xedd2ae:polar?0xcadbe2:0xa9c1c9);
      }
      if(p.excursion){
        const dest=SB.earthIndex.get(p.excursion);
        board(scene,'↗  '+dest.name+'   '+SB.earthGeo.metres(SB.earthGeo.range(p,dest)),10,2.92,-18,0,12,2.06,'#19575c');
        for(const u of [5.5,14.5]){b.cyl(u,1.1,-18,.16,.16,2.2,navy,6);solid(u,-18,.32,.32);}
      }
    }else if(kind==='rail'){
      const h=SB.railPlatform;
      pad(0,-25,221,47,stone);
      b.box(0,h-1.47,-25,201,1.44,12,0x93a5aa);
      for(let i=-3;i<=3;i++){
        if(i){
          b.box(i*30,h*.4,-25,2.75,h*.8,3,stone);solid(i*30,-25,2.8,3.1);
        }else for(const s of [-1,1]){
          b.box(s*9,h*.4,-25,1.5,h*.8,3,stone);solid(s*9,-25,1.55,3.1);
        }
        b.box(i*30,h-2.92,-25,3.51,.56,27.72,stone);
      }
      yield;
      parked=SB.stationStock(p);scene.add(parked);
      yield;
      // Support the original station building and platforms over the access road.
      hall(21,-50.54,70,14,h-1.09,white);
      // RailVista lays the passenger platform at 1.023 m above the rail.
      // The south stairs join the outer edge of that same pavement.
      const top=h+1.023,run=27,steps=54,rise=top/steps;
      const access=SB.stationAccess(p);
      const hallMotion=SB.stationHall(p,scene);
      front=SB.stationFront(p,scene,b,lit,solid);
      yield;
      district=SB.stationDistrict(p,scene,b,lit,solid);
      concourse=(feet,motion)=>{hallMotion(feet,motion);front.tick();};
      // A continuous ground-level concourse. The through aisle goes under
      // the running lines and opens at the far platform's lift.
      b.box(0,(top+3.26)*.5,-7.1,22,top-3.26,.29,glass);
      for(const x of [-10.82,-3.62,3.62,8.37,10.82]){
        b.box(x,top*.5,-6.9,.21,top,.25,silver);solid(x,-6.9,.21,.25);
      }
      for(const [x,w] of [[-7.23,6.94],[9.6,2.25]]){
        b.box(x,1.62,-7.1,w,3.24,.19,glass);solid(x,-7.1,w,.19);
        for(let j=-1;j<=1;j++)b.box(x+j*w*.33,1.6,-6.98,.073,3.2,.08,silver);
      }
      for(let j=-6;j<=6;j++)if(j){
        b.box(j*12,(h-2.88)*.5,-13,.65,h-2.88,.65,navy);solid(j*12,-13,.65,.65);
      }
      // The centre pair brackets the step-free route. Keep cars out of the
      // walking concourse while leaving a 1.58 m gap for foot traffic.
      for(const x of [-2.64,-.91,.91,2.64,4.38,6.12,7.72]){
        b.cyl(x,.54,-7.23,.116,.12,1.08,navy,10);
        lit.box(x,.91,-7.23,.21,.13,.21,gold);
        solid(x,-7.23,.24,.24);
      }
      b.box(0,4.11,-23,12.3,.23,31.27,navy);
      b.box(0,.021,-22.7,13,.027,32,0xc9d0cf);
      for(let i=0;i<11;i++){
        const z=-8.41-2.86*i;
        b.box(0,.038,z,12.4,.008,.044,stone);
        for(const s of [-1,1])lit.box(3.06*s,3.971,z,3.78,.079,.22,0xffefcc);
      }
      for(const s of [-1,1]){
        for(const x of [2.32,3.68]){
          b.box(s*x,.53,-11.25,.4,1.06,1.94,silver);
          b.box(s*x,1.09,-11.25,.46,.16,1.99,navy);
          lit.box(s*x,1.18,-10.64,.22,.023,.39,0x6afdd9);
          solid(s*x,-11.25,.45,1.97);
        }
        for(const x of [1.73,1.89])b.box(x*s,.044,-22,.074,.012,31,gold);
        for(let j=0;j<5;j++){
          const z=-16.9-j*4.6;
          b.box(s*5.9,2.03,z,.46,4.06,.46,white);solid(s*5.9,z,.46,.46);
          b.box(s*5.9,1.56,z,.48,.45,.48,teal);
        }
      }
      board(scene,'↑  1 站台     ·     2 站台  →',0,2.99,-9.62,0,6.65,.99,'#136553');
      board(scene,'出站   EXIT   ↑',0,3.03,-11.92,Math.PI,5.1,1.02,'#136553');
      board(scene,'1 站台   ↑   乘车',0,3.08,-28,0,5.06,.95,'#164f79');
      for(const s of [-1,1]){
        hall(s*39,-1,28,21,11,white);
        for(let j=0;j<steps;j++){
          const height=(j+1)*rise,z=15.75-j*run/steps;
          b.box(15*s,height*.5,z,5,height,.502,stone);
          b.box(15*s,height+.005,z+.208,4.86,.014,.066,white);
          if(j%9===0)for(const u of [-2.42,2.42]){
            b.cyl(15*s+u,height+.49,z,.055,.055,1.08,navy,6);
          }
        }
        for(const u of [-2.42,2.42]){
          const x=s*15+u;
          b.line(x,rise+.98,15.75,x,top+1.05,-11,.082,navy,6);
        }
        solid(15*s,2.5,5,run);
      }
      // The north boarding face has its own exits past the ends of the
      // RailVista hall. A passenger never has to cross a running line.
      for(const s of [-1,1]){
        const x=s*68;
        for(let j=0;j<steps;j++){
          const y=(j+1)*rise,z=-65.75+j*run/steps;
          b.box(x,y/2,z,5,y,.502,stone);
          b.box(x,y+.007,z-.21,4.86,.015,.07,white);
          if(j%9===0)for(const q of [-1,1])b.cyl(x+q*2.4,y+.5,z,.055,.055,1.09,navy,6);
        }
        for(const q of [-1,1])b.line(x+q*2.4,rise+.98,-65.75,x+q*2.4,top+1.05,-39,.08,navy,6);
        solid(x,-52.5,5,run);
        pad(x,-69,9,8,stone);
        pad(x,-31,4.5,12,stone);
        board(scene,'出站  ↓',x,top+3.35,-38.9,Math.PI,4,1.02,'#147763');
      }
      b.box(0,5.92,-6.4,22,.29,2,navy);
      for(let i=-2;i<=2;i++)lit.box(i*4,5.71,-5.89,2.6,.067,.38,0xfff5c8);
      board(scene,p.name,0,4.51,-6.65,0,13,2.27,'#1b5084');
      showLine(p.lines[0]);
      // Two walkable levels share the same x/z. The last support height
      // decides whether a pedestrian is on the platform or below it.
      platformFloor=(x,z,r,fromY)=>{
        const h=access.passage(z+25,-x,r,fromY);
        if(h!==undefined)return h;
        if(r>.4)return;
        if(z>=-11&&z<=16+r&&Math.abs(Math.abs(x)-15)<=2.41-r){
          if(z>=16)return .04;
          return Math.min(top,(1+Math.floor((16-z)*steps/run))*rise);
        }
        if(z<=-39&&z>=-66-r&&Math.abs(Math.abs(x)-68)<=2.41-r){
          if(z<=-66)return .04;
          return Math.min(top,(1+Math.floor((z+66)*steps/run))*rise);
        }
        if(fromY<top-.53)return;
        const edge=Math.abs(z+25);
        if(edge>14.02||edge<5.23+r||Math.abs(x)>98-r)return null;
        // Platform columns and benches have the original 8 m / 24 m spacing.
        const dir=parked.rotation.y>0?-1:1;
        const offset=x*dir+100;
        if(Math.abs(edge-9.7)<.22+r&&Math.abs(offset-Math.round(offset/8)*8)<.21+r)return null;
        if(Math.abs(edge-8.29)<.42+r){
          const along=offset-11.85;
          if(Math.abs(along-24*Math.round(along/24))<1.8+r)return null;
        }
        return top;
      };
    }else if(p.launch){
      launchpad=SB.launchSite(p,scene,b,lit,solid,hall,pad,board);
    }else if(kind==='race'){
      pad(0,-27,23,158,navy);
      for(const s of [-1,1])for(let i=0;i<8;i++){
        const z=18-i*16;
        b.box(s*10,4,z,.61,8,.61,ink);lit.box(s*9.91,4,z+.34,.34,8,.18,s>0?teal:0xff4076);
        b.box(0,8,z,20,1,.6,ink);lit.box(0,7.7,z+.34,20,.2,.11,teal);
        solid(s*10,z,1,1);
        b.box(s*3.4,.05,z,.2,.065,8,white);
        hall(s*32,z,17,13,18+28*rng(),s>0?0x9277ad:0x547798);
      }
      board(scene,'霓 虹 疾 驰',0,8.7,18.44,0,12,2.5,'#573787');
    }
    yield;
    const interactive=yield* SB.exhibitSections(p,scene,b,lit,solid);
    yield;
    if(kind!=='rail')for(let i=0;i<100;i++){
      const x=rng()*224-112,z=rng()*216-108;
      if(kind==='air'&&x<0||p.launch&&x>0&&z<19)continue;
      if(Math.abs(x)<(kind==='chip'||kind==='signal'?105:87)||
        p.code==='SFO'&&z<-88)continue;
      b.cyl(x,1.7,z,.17,.31,3.4,0x765544,6);b.cyl(x,5,z,.1,2.34,5+rng()*3,polar?0xe9f3ef:0x377763,7);
      solid(x,z,.55,.55);
    }
    finish(b,scene);if(lit.p.length)finish(lit,scene,true);
    const floor=(x,z,r=.28,fromY=0)=>{
      const level=platformFloor?.(x,z,r,fromY);
      if(level!==undefined)return level;
      if(airfield?.blocked(x,z,r)||blocks.some(o=>Math.abs(o.x-x)<r+o.w&&Math.abs(o.z-z)<r+o.d))return null;
      return airfield&&Math.abs(x+66)<6.4&&Math.abs(z)<104?.085:lab?lab.floor(x,z,r):.04;
    };
    return {scene,floor,concourse,get parked(){return parked;},airfield,launchpad,lab,...interactive,spawn:p.entry,
      platformStock(route,index){
        if(!parked)return;
        parked.userData.release();
        parked=SB.stationStock(p,route,index);scene.add(parked);showLine(route);
        this.roofs=null;
      },
      dispose(){parked?.userData.release();district?.();lab?.dispose();SB.disposeScene(scene);}
    };
  }
  return {terminalSections,vehicleModel,roadBoard:board,steering,wheelYaw};
})());
