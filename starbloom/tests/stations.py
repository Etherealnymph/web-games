"""Board from the street, ride actual lifts and keep the passing consist on Earth."""
from journey import sync_playwright,open_scene,errors,os

def platform_transfer(p):
    print(p.evaluate("""()=>{
      config.motion=true;
      check.port('rail-delta');
      const g=check.ground,scene=g.scene,p=g.station,line=p.lines[0],cam=check.cam;
      const tick=()=>g.walk(cam,0,0,g.bearing,0,.056);
      g.chooseStock(line,1);
      const id=g.chosenStock,waiting=g.local.parked.userData.stock;
      const head=waiting.children.find(q=>q.children.length>1);
      const first=head.getWorldPosition(new THREE.Vector3());
      if(!g.go(line.b,'rail',0,{manual:true})||!waiting.parent||!g.route.passage)
        throw Error('missed boarding at the forecourt');
      if(head.getWorldPosition(new THREE.Vector3()).distanceTo(first)>.13)
        throw Error('vehicle moved on reservation');
      check.passage();g.render(check.renderer,cam);
      const active=g.railway.detail.train;
      if(active.root!==waiting||g.railway.trip.trainId!==id)throw Error('duplicate parked consist');
      g.railway.camera(2);
      if(!g.go(line.stations[1].p,'rail',0))throw Error('replanning');
      g.render(check.renderer,cam);
      if(g.railway.detail.train!==active||g.railway.view!==SB.railVista().Rail.cameras[2])
        throw Error('stock or view changed on replan');
      if(!g.change('walk'))throw Error('no platform exit');
      let previous=2.08;
      for(let i=0;i<24;i++){
        tick();
        const d=Math.hypot(g.feet.x-cam.position.x,g.feet.z-cam.position.z);
        if(i===0&&d<1.75||d>previous+.01||previous-d>.21)throw Error('exit jump '+i+' '+d);
        previous=d;
      }
      if(previous>.01||g.scene!==scene)throw Error('exit not completed');
      if(!g.platformTrain||!g.rideService())throw Error('no returning train');
      g.cancel();tick();
      if(g.mode!=='walk'||g.route||![...g.trackside.traffic.values()].some(v=>v.model===active))
        throw Error('reservation removed the waiting service');
      config.motion=false;
      return ['PASS seamless forecourt, platform, reselection, exit and cancellation',id];
    }"""),flush=True)


def saved_access(p):
    print(p.evaluate("""()=>{
      const n=SB.railNetwork(),stops=[SB.stopById('rail-delta'),SB.stopById('halt-delta-1'),n.halts.find(h=>h.raised)];
      const tick=()=>check.ground.walk(check.cam,0,0,check.ground.bearing,0,.087);
      const resume=()=>{
        const feet=check.ground.feet.clone(),s=JSON.stringify(check.snapshot());
        check.loadSnapshot(s);
        if(check.ground.feet.distanceTo(feet)>.041||!check.ground.route?.passage)
          throw Error('lost passage '+check.ground.area?.name+' '+feet.toArray()+' -> '+check.ground.feet.toArray());
      };
      let saves=0;
      for(const p of stops){
        check.landAt(p.gate);
        const line=p.lines[0],goal=p===line.b?line.a:line.b;
        if(!check.ground.go(goal,'rail',0,{manual:true}))throw Error('no ticket');
        for(let i=0;i<180&&check.ground.route.i===1;i++)tick();
        resume();saves++;
        const insideLift=()=>{
          for(let j=0;j<1200;j++){
            const g=check.ground;
            const m=g.route?.points[g.route.i]?.motion;
            if(m&&m.elapsed>m.duration*.52&&m.elapsed<m.duration*.81){
              resume();saves++;
              return;
            }
            tick();
          }
          throw Error('missed lift '+p.id+' '+check.ground.mode);
        };
        insideLift();
        check.passage();
        const g=check.ground;
        if(g.mode!=='train'||g.station!==p||g.route.id!==goal.id)throw Error('ticket lost '+p.name);
        g.render(check.renderer,check.cam);
        const active=g.railway.detail.train;
        if(!g.change('walk'))throw Error('no exit');
        tick();
        if(![...g.trackside.traffic.values()].some(v=>v.model===active))throw Error('train changed on exit');
        if(!g.elevator())throw Error('no lift to street');
        insideLift();check.passage();
        const a=SB.stationAccess(p);
        if(Math.abs(check.ground.feet.y-a.base)>.16||!check.ground.change('car'))throw Error('stranded '+p.name);
      }
      return ['PASS resumed lift, platform, train, exit',saves];
    }"""),flush=True)

def passage_train(p):
    print(p.evaluate("""()=>{
      const stop=SB.stopById('halt-delta-1'),a=SB.stationAccess(stop);
      check.landAt(stop.gate);
      const g=check.ground,scene=g.scene,dt=.087;
      const tick=()=>g.walk(check.cam,0,0,g.bearing,0,dt);
      if(!g.elevator(-1))throw Error('no platform');
      check.passage();
      for(let i=0;i<1970&&!g.platformTrain;i++)tick();
      const offer=g.platformTrain;
      if(!offer)throw Error('no stopping service');
      const item=g.trackside.traffic.get(offer.key),stock=item.model,center=stock.head.position.clone();
      if(!g.rideService()||!g.route.passage)throw Error('no boarding route');
      check.passage();g.render(check.renderer,check.cam);
      const train=g.railway;
      if(train.detail.train!==stock||stock.head.position.distanceTo(center)>.05||
         !g.cruising||g.route.id!==offer.to.id||g.route.line!==offer.line.id)throw Error('lost platform stock');
      while(train.rate!==1024)train.pace();
      for(let i=0;i<1700&&!train.ended;i++)tick();
      if(!train.ended||g.station!==offer.to||g.scene!==scene)throw Error('passenger train failed');
      if(!g.change('walk')||Math.abs(g.feet.y-SB.stationAccess(g.station).top)>.09)throw Error('exit to street');
      tick();
      if(![...g.trackside.traffic.values()].some(q=>q.model===stock))throw Error('lost arrival');
      return ['PASS same train at platform, in transit and on exit',stop.name,offer.to.name];
    }"""),flush=True)

def check_passages(p):
    p.evaluate("config.quality='low';config.motion=false")
    p.evaluate("""()=>{
     window.junctionTest=(id,k,full)=>{
     const stop=SB.stopById(id),s=SB.stationAccess(stop);
     check.landAt(stop.gate);
     const g=check.ground,cam=check.cam;
     const stat=(note)=>[id,stop.name,k,note,g.mode,g.station?.id,g.route?.i,g.route?.points?.[g.route.i]?.label,g.feet.y,s.local(g.feet.x,g.feet.z)];
     if(g.mode!=='walk'||g.station!==stop)return stat('not station');
     const tick=m=>{for(let i=0;i<m&&g.mode==='walk'&&g.route?.passage;i++)g.walk(cam,0,0,g.bearing,0,.1)};
     const line=stop.lines[0],end=stop===line.b||stop.halt&&k>0?line.a:line.b;
     if(!full){
       if(!g.elevator(k))return stat('no access');
       tick(720);
       if(Math.abs(g.feet.y-s.top)>.01||g.route)return stat('no platform');
     }else{
       if(!g.go(end,'rail',0,{manual:true}))return stat('no boarding');
       tick(1050);
       if(g.mode!=='train'||g.station!==stop)return stat('no train');
       if(!g.change('walk')||Math.abs(g.feet.y-s.top)>.02)return stat('no disembark');
     }
     if(!g.elevator())return stat('no exit path');
     tick(1200);
     if(g.route||Math.abs(g.feet.y-s.base)>.12)return stat('no exit');
     if(!g.change('car'))return stat('no parking');
     };
    }""")
    stations=p.evaluate("""()=>[...SB.railNetwork().adj.keys()].sort((a,b)=>
        (a.halt?1:0)-(b.halt?1:0)||Number(!!b.raised)-Number(!!a.raised)).map(q=>q.id)""")
    if not os.getenv('STARBLOOM_ALL_STATIONS'):
        stations=stations[::29]+['rail-delta','halt-delta-1']
    for i in range(0,len(stations),4):
        failures=p.evaluate("""([ids,ride])=>{
          const out=[];
          for(const id of ids){
            for(const side of [-1,1]){
              const result=junctionTest(id,side,false);
              if(result)out.push(result);
            }
            // A one-way lift test can miss a blocked doorway along the
            // tactile strip. Repeat with a complete train transfer.
            if(ride)for(const side of SB.stopById(id).halt?[-1,1]:[-1]){
              const result=junctionTest(id,side,true);
              if(result)out.push(result);
            }
          }
          return out;
        }""",[stations[i:i+4],bool(os.getenv('STARBLOOM_ALL_STATIONS'))])
        assert not failures,failures
        if i%32==0:print('both platforms tested through',i+4,flush=True)
    print('PASS access and egress on both sides of',len(stations),'stations',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.getenv('BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        p=open_scene(b,1040,695)
        p.set_default_timeout(90000)
        p.evaluate("config.motion=false;check.jump('ocean')")
        platform_transfer(p)
        saved_access(p)
        passage_train(p)
        check_passages(p)
        b.close()
    assert not errors,errors
