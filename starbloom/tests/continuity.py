"""Road, railway scenery, service continuity and transfers in one WebGL scene."""
from journey import sync_playwright, open_scene, os, game, errors


def photo(page,name):
    if not os.environ.get('STARBLOOM_SHOTS'):
        return
    page.evaluate("document.querySelector('#notice').hidden=true")
    page.screenshot(path=game/'.work'/('along-'+name+'.jpg'),quality=94)


def drive_and_return(p,line):
    result=p.evaluate("""id=>{
      const l=SB.railNetwork().lines.find(q=>q.id===id),G=SB.earthGeo;
      const e=l.drives.flatMap(d=>d.route).sort((a,b)=>b.length-a.length)[0];
      const section=l.drives.find(d=>d.route.includes(e));
      const at={x:e.a.x+e.dx*.45,z:e.a.z+e.dz*.45},yaw=Math.atan2(-e.dx,-e.dz);
      check.landAt(at);
      const g=check.ground,side=g.trackside;
      if(!g.change('car',yaw))throw Error('no road '+id);
      const old=g.bearing;
      if(!g.go(section.to,'road',0)||g.bearing!==old)throw Error('car turned in place');
      const tick=()=>g.walk(check.cam,0,0,0,0,.095);
      const find=()=>[...side.traffic.values()].filter(v=>v.line===l&&v.p)
        .sort((a,b)=>a.p.distanceTo(g.feet)-b.p.distanceTo(g.feet))[0];
      let seen,last,distance=0;
      for(let i=0;i<440;i++){
        tick();
        const train=find();
        if(!train)continue;
        if(train===seen)distance+=last.distanceTo(train.p);
        seen=train;last=train.p.clone();
        const ahead=(train.p.x-g.feet.x)*e.dx/e.length+(train.p.z-g.feet.z)*e.dz/e.length;
        if(distance>18&&ahead>32&&ahead<79)break;
      }
      if(!seen||!seen.group.parent||distance<4||!side.tiles.size||!side.lanes.size)throw Error('road missing traffic '+id);
      const stock=seen.model;
      if(!(stock instanceof SB.railVista().RollingStock.Train))throw Error('proxy stock');
      const nearest=SB.railNetwork().near(at.x,at.z,150).find(n=>n.line===l);
      const dir=SB.sampleTrack(l.trips[0],nearest.s+49);
      const a=Math.atan2(at.x-dir.x,at.z-dir.z)-g.bearing;
      SB.solar.hour=10.3;check.look(a,.119);check.move(.01);
      window.run={g,side,section,world:g.scene,renderer:check.renderer,camera:check.cam,train:seen,nearest,l,e};
      return [section.from.name,section.to.name,Math.round(distance),Math.round(nearest.d)];
    }""",line)
    p.wait_for_timeout(120)
    photo(p,line+'-road')
    info=p.evaluate("""()=>{
      const {g,side,section,world,renderer,camera,l,nearest}=run;
      const G=SB.earthGeo;
      const tick=(dt=.08)=>g.walk(camera,0,0,0,0,dt);
      let moved=0,stationary=0,same=0;
      check.look(0);g.autopilot();for(let i=0;i<6;i++)g.travelPace();
      for(let i=0;i<6200&&g.cruising;i++){
        const pos=g.feet.clone(),yaw=g.bearing;
        tick();
        const d=G.distance(pos,g.feet);
        if(Math.abs(yaw-g.bearing)>.005){if(d<.001)stationary++;else moved++}
        if(g.trackside.traffic.size&&g.speed>2)same++;
      }
      if(g.station!==section.to||g.route||!moved||stationary||!same)throw Error('driving '+[g.station?.name,moved,stationary,same]);
      if(!g.change('walk')||!g.go(section.from,'rail',0))throw Error('board '+section.to.name);
      if(check.passage()<10)throw Error('missing station passage');
      check.move(.025);g.render(renderer,camera);
      if(check.ground!==g||g.scene!==world||g.trackside!==side||side.world.parent!==world||
        g.railway.detail.scene.parent!==world||g.railway.detail.renderer!==renderer)throw Error('changed scene while boarding');
      const train=g.railway;
      while(train.rate!==1024)train.pace();
      let cars=0,seenRoad=false;
      const halfway=l.length-nearest.s;
      const along=()=>{for(const [e,slot] of side.lanes){
        if(e.rail===l&&slot.cars.some(c=>c.visible&&c.position.distanceTo(g.feet)<165))seenRoad=true;
        if(e.rail===l)cars+=slot.cars.filter(c=>c.visible).length;
      }};
      for(let i=0;i<670&&g.cruising&&train.anchor<halfway-25;i++){tick(.064);along()}
      train.camera(5);
      check.move(.035);
      run.midway=along;run.along=()=>[cars,seenRoad];run.train=train;
      return [moved,same,cars,seenRoad];
    }""")
    p.wait_for_timeout(120)
    photo(p,line+'-both')
    if os.environ.get('STARBLOOM_SHOTS'):
        for camera in [0,1,10]:
            p.evaluate("n=>{run.train.camera(n);for(let i=0;i<4;i++)check.move(.057)}",camera)
            photo(p,line+'-'+str(camera))
    done=p.evaluate("""()=>{
      const {g,side,section,world,renderer,camera,l,train,midway,along}=run;
      if(!train.ended){
        while(train.rate!==1024)train.pace();
        for(let i=0;i<3500&&g.cruising;i++){g.walk(camera,0,0,0,0,.083);midway()}
      }
      const [cars,seenRoad]=along();
      if(!seenRoad||!cars||g.scene!==world||g.trackside!==side||
          !train.ended||g.station!==section.from||g.route.remaining!==0)throw Error('connection '+[seenRoad,cars,g.station?.name]);
      if(!g.change('walk')||g.scene!==world||side.world.parent!==world)throw Error('scene lost on return');
      delete window.run;
      return [cars,g.station?.name];
    }""")
    print('PASS',line,result,'steering and train from road',info,'road traffic from train',done,flush=True)


def network(p):
    print(p.evaluate("""()=>{
      const G=SB.earthGeo,N=SB.railNetwork();
      const start=G.index.get('rail-delta'),to=G.index.get('rail-hefu');
      for(const line of N.lines){
        if(!line.drives.some(d=>d.route.some(e=>e.rail===line&&e.kind==='scenic')))
          throw Error('missing frontage road '+line.name);
      }
      for(const halt of N.adj.keys()){
        if(halt!==start&&!N.path(start,halt).length)throw Error('unreachable '+halt.name);
      }
      const cross=SB.trainTrip(start,to);
      check.port(start.id);
      let g=check.ground;
      if(cross.legs.length<3||!g.go(to,'rail',0))throw Error('route not linked');
      check.passage();
      let j=g.railway;while(j.rate!==1024)j.pace();
      let service=j.section.id,changes=0,saved=false,stops=0,open=false;
      const expected=cross.marks.filter((m,i)=>m.reverse||i===cross.marks.length-1);
      const stock=j.trip.trainId;
      for(let i=0;i<5400&&g.cruising;i++){
        g.walk(check.cam,0,0,0,0,.11);
        const t=j.trip;
        if(t.open&&!open){
          stops++;
          if(j.station!==expected[stops-1]?.p)throw Error('missed stop '+stops);
        }
        open=t.open;
        if(j.section.id!==service){
          changes++;
          if(!cross.marks[t.next-1].change||t.trainId!==stock)throw Error('wrong interchange');
          service=j.section.id;
        }
        if(!saved&&changes&&t.v>5){
          const d=t.d,x=g.feet.clone();
          check.loadSnapshot(JSON.stringify(check.snapshot()));g=check.ground;j=g.railway;
          if(j.section.id!==service||Math.abs(d-j.trip.d)>.01||x.distanceTo(g.feet)>.1)throw Error('changed location after load');
          saved=true;g.autopilot();
        }
      }
      if(!saved||!j.ended||g.station!==to||stops!==expected.length||stops>=cross.marks.length-1||changes!==cross.legs.length-1)
        throw Error('through trip '+[saved,j.ended,g.station?.name,stops,changes]);
      return ['PASS connected stations, links, stops, restored connecting service',N.adj.size,N.tracks.length,stops,changes];
    }"""),flush=True)


def connect_from_road(p):
    p.evaluate("check.port('home');check.move(.04)")
    p.keyboard.press('t')
    p.locator('#earthSearch').fill('上海虹桥站')
    assert p.locator('#mapTrain').inner_text()=='驾车转列车'
    p.locator('#mapTrain').click()
    p.evaluate("check.loadSnapshot(JSON.stringify(check.snapshot()))")
    p.keyboard.press('t')
    assert p.locator('#worldMap').get_attribute('data-route')=='rail'
    assert '乘列车往 上海虹桥站' in p.locator('#mapHint').inner_text()
    photo(p,'transfer')
    p.keyboard.press('Escape')
    p.keyboard.press('r')
    print(p.evaluate("""()=>{
      const g=check.ground,scene=g.scene,via=g.route.id,stop=g.route.connection.target;
      if(g.mode!=='car'||!g.cruising)throw Error('not driving');
      for(let i=0;i<6;i++)g.travelPace();
      for(let j=0;j<4200&&g.mode==='car'&&g.cruising;j++)g.walk(check.cam,0,0,0,0,.12);
      if(!g.route?.passage||!check.passage())throw Error('missing walking connection');
      if(g.mode!=='train'||!g.cruising||scene!==g.scene||g.route.from!==via||g.route.id!==stop.id)
        throw Error('failed connection '+[g.mode,g.railway?.section.id,g.route?.name]);
      return ['PASS car, restored map, automatic connection',SB.stopById(via).name,stop.name];
    }"""),flush=True)


def yielding(p):
    print(p.evaluate("""()=>{
      const scene=new THREE.Scene(),q=SB.earthGeo.index.get('home'),cam=new THREE.PerspectiveCamera();
      const a={x:q.x+190,z:q.z+294},b={x:a.x+720,z:a.z};
      const e={a,b,length:720,dx:720,dz:0,inv:1/(720*720),kind:'highway'};
      const side=SB.railDistricts(scene,{floor:()=>0},{nearby:()=>[e]},false);
      const pos=new THREE.Vector3(a.x+91,.08,a.z+3.14);
      const frame=()=>{
        pos.y=SB.waterways.deck(e,pos.x-a.x)+.08;
        side.refresh(pos,0);side.frame(pos,'car',cam,.05,null,new Map());
      };
      scene.fog=new THREE.FogExp2(0xccddff,.001);
      frame();
      const car=side.lanes.get(e).cars[1];
      let last=car.position.clone(),min=Infinity;
      for(let i=0;i<115;i++){
        frame();
        min=Math.min(min,car.position.distanceTo(pos));
        if(!car.visible||last.distanceTo(car.position)>.95)throw Error('jump or vanishing');
        last.copy(car.position);
      }
      if(min<6.5||min>8||car.userData.speed>.3)throw Error('failed to queue '+[min,car.userData.speed]);
      if(!side.occupied(last.x,last.y,last.z,.5)||side.occupied(last.x,last.y+8,last.z,.5))throw Error('traffic collision height');
      pos.z=a.z;min=Infinity;
      for(let i=0;i<106;i++){
        frame();
        if(!car.visible||last.distanceTo(car.position)>.95)throw Error('lost passing car');
        last.copy(car.position);
        min=Math.min(min,pos.distanceTo(last));
      }
      if(min<3||min>4||car.position.x<pos.x+23)throw Error('pass '+[min,car.position.x-pos.x]);
      side.dispose();
      return ['PASS road traffic braking, yielding and continuous overtaking',min.toFixed(2)];
    }"""),flush=True)


def scenery(p):
    print(p.evaluate("""()=>{
      const scene=new THREE.Scene(),nature={floor(){return 0}},cam=check.cam;
      const N=SB.railNetwork(),s=SB.railDistricts(scene,nature,SB.earthRoads(),false);
      let sections=0,vehicles=0,consists=0,stops=0,crossings=0;
      scene.fog=new THREE.FogExp2(0xccddff,.001);
      for(const line of N.tracks){
        let trains=0,tiles=0;
        for(const m of [line.length*.2,line.length*.5,line.length*.8,line.stations[1].s]){
          const p=SB.sampleTrack(line.trips[0],m);
          cam.position.set(p.x,p.y+4,p.z+38);
          s.refresh(p,0);
          for(let i=0;i<13;i++)s.frame(p,'car',cam,.09,null,new Map());
          if([...s.tiles.values()].some(t=>t.line===line))tiles++;
          sections+=s.tiles.size;vehicles+=s.lanes.size;trains+=s.traffic.size;stops+=s.platforms.size;
          s.world.traverse(o=>{
            if(!Number.isFinite(o.position.x+o.position.y+o.position.z+o.rotation.x+o.rotation.y+o.rotation.z))
              throw Error(line.id+' invalid pose '+o.name);
          });
        }
        if(!tiles||!trains)throw Error(line.id+' missing scenery or rolling stock');
        consists+=trains;
        // Branches out of a shared station use common tracks. Independent
        // crossings require clearance above the contact wires.
        for(let m=100;m<line.length-100;m+=6){
          const p=SB.sampleTrack(line.trips[0],m);
          for(const n of N.near(p.x,p.z,13)){
            const b=n.line;
            if(b===line)continue;
            // Changsha South and Guiyang North also serve as intermediate
            // calls. Only the actual switch throat may share the same level.
            const throat=line.stations.find(q=>Math.abs(q.s-m)<550&&
              b.stations.some(v=>q.p===v.p&&Math.abs(v.s-n.s)<550));
            if(throat)continue;
            if(!(Math.abs(p.y-n.y)>10))throw Error('low overpass '+[line.id,b.id,m,n.s]);
            crossings++;
          }
        }
      }
      s.dispose();
      if(scene.children.length||!crossings)throw Error('disposal or crossings');
      return ['PASS corridors, sections, platforms, trains, road intervals, overpass samples',
        N.tracks.length,sections,stops,consists,vehicles,crossings];
    }"""),flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        p=open_scene(b,1360,816)
        p.set_default_timeout(100000)
        p.evaluate("check.jump('ocean')")
        requested=os.environ.get('STARBLOOM_LINES')
        services=requested.split(',') if requested else p.evaluate('SB.railNetwork().lines.map(a=>a.id)')
        for line in services:
            drive_and_return(p,line)
            assert not errors,errors[:1]
        connect_from_road(p)
        network(p)
        yielding(p)
        scenery(p)
        assert not errors,errors[:1]
        b.close()
