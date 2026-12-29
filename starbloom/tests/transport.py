"""Transport and time checks in the actual offline Earth scene."""
from journey import sync_playwright, open_scene, errors, os


def streets(page):
    print(page.evaluate("""()=>{
      const assert=(v,s)=>{if(!v)throw Error(s)},G=SB.earthGeo;
      check.jump('ocean');check.port('city1');
      let g=check.ground;
      SB.solar.hour=12;check.move(.01);
      const people=g.scene.getObjectByName('街区行人');
      const count=()=>people.userData.residents;
      const n=count(),rig=people.children[0],matrix=Array.from(rig.instanceMatrix.array);
      assert(n>=20&&people.visible&&rig.count>0&&rig.count<=n,'crowd '+n);
      function walk(dt,turn,gas,sprint=false,brake=false){
        g.walk(check.cam,turn,gas,0,0,dt,sprint,0,brake);
      }
      const start=g.feet.clone();
      for(let i=0;i<20;i++)walk(.05,0,1);
      const foot=G.distance(start,g.feet);
      assert(Math.abs(foot-5.6)<.02,'walk '+foot);
      assert(matrix.some((v,i)=>v!==rig.instanceMatrix.array[i]),'motionless pedestrians');
      const run=g.feet.clone();
      for(let i=0;i<10;i++)walk(.05,0,1,true);
      assert(Math.abs(G.distance(run,g.feet)-6.5)<.02,'sprint');
      const day=SB.solar.hour;
      for(let i=0;i<30;i++)check.move(.1);
      assert(Math.abs(SB.solar.hour-day-.05)<.001,'clock');
      SB.solar.hour=23.97;check.move(.02);
      assert(count()>5&&count()<n&&SB.solar.night>.98,'night residents '+count());
      const save=check.snapshot();SB.solar.hour=8;
      check.loadSnapshot(JSON.stringify(save));g=check.ground;
      assert(Math.abs(SB.solar.utc-save.utc)<.001,'local time not saved');
      SB.solar.advance(3);assert(SB.solar.hour<.1,'midnight rollover');
      assert(g.change('car',Math.PI),'car');
      g.toggleSpeed();
      for(let i=0;i<33;i++)walk(.05,0,0);
      assert(g.scene.getObjectByName('夜间前照灯').visible,'no night lighting');
      assert(Math.abs(g.speed*3.6-50)<.2,'default cruise '+g.speed);
      const tyres=[];
      g.scene.traverseVisible(o=>{
        if(Math.abs(o.userData.radius-.439)<1e-4&&o.parent.isGroup)tyres.push(o);
      });
      assert(tyres.length===4,'missing rolling tyres '+tyres.length);
      const a=g.bearing;
      for(let i=0;i<14;i++)walk(.05,.19,0);
      assert(Math.abs(g.speed-g.constant)<.05&&Math.abs(g.bearing-a)>.08&&!g.cruising,'manual steering at constant speed');
      for(const tyre of tyres){
        const at=tyre.getWorldPosition(new THREE.Vector3());
        const h=g.above(at.x,at.z);
        assert(h!=null&&Math.abs(at.y-h-tyre.userData.radius)<.021,'wheel contact '+(at.y-h));
      }
      walk(.05,0,0,false,true);assert(!g.constant&&g.speed<13,'brake');
      for(let i=0;i<14;i++)walk(.05,0,0,false,true);
      for(let i=0;i<11;i++)walk(.05,0,1);
      g.toggleSpeed();const captured=g.speed;
      for(let i=0;i<10;i++)walk(.05,0,0);
      assert(Math.abs(captured-g.speed)<.1&&captured>3,'maintain current speed');
      walk(.05,0,-1);assert(!g.constant,'reverse must cancel');
      check.port('jiuquan');g=check.ground;
      const p=g.area;
      check.landAt({x:p.x,z:p.z+8});g=check.ground;
      assert(g.change('car',0),'car by pad');
      g.toggleSpeed();
      for(let i=0;i<67;i++)walk(.08,0,0);
      assert(!g.constant&&g.speed===0&&g.feet.z-p.z>=-6&&g.feet.z-p.z<0,'bumper passed a pipe '+(g.feet.z-p.z));
      const station=G.index.get('rail-city');
      check.landAt({x:station.x,z:station.z-4.4});g=check.ground;
      assert(g.change('car',Math.PI),'reverse by station');
      walk(.05,0,0);
      const eye=check.cam.position;
      assert(eye.z>station.z-6.98&&eye.y>2.6,'camera entered wall or SUV '+eye.toArray());
      for(let i=0;i<25;i++)walk(.04,0,1);
      assert(eye.z>station.z-6.98&&G.distance(g.feet,eye)>7,'camera did not recover');
      const car=SB.vehicleModel('car'),front=car.axles.filter(a=>a.front);
      assert(front.length===2&&car.axles.length===4,'wheel pivots');
      car.update(.01,8,.73,.08);
      const yaws=front.map(a=>a.pivot.rotation.y);
      assert(yaws[0]*yaws[1]>0&&Math.abs(yaws[0]-yaws[1])>.001,'steering geometry');
      for(let i=0;i<1260;i++){
        car.update(.013,8,.73,.104);
        for(const [j,a] of front.entries())assert(Math.abs(a.pivot.rotation.y-yaws[j])<.00001&&
          Math.abs(a.pivot.rotation.x)<.00001&&Math.abs(a.w.rotation.y)<.00001,'yaw coupled to spin');
      }
      assert(car.axles.filter(a=>!a.front).every(a=>!a.pivot.rotation.y),'rear axle steers');
      SB.disposeScene(car.root);
      const roads=SB.earthRoads();
      const wide=roads.nodes.filter(n=>n.links.length>=3&&n.radius>=12).length;
      assert(wide>100,'junctions '+wide);
      // Enter the village bypass with the accelerator released, steer a
      // right angle and straighten on the cross street, all on Z cruise.
      const village=G.index.get('home'),corner=village.ring[2];
      check.port('home');g=check.ground;
      g.select('tower');
      const yaw=g.findSite(0),reach=SB.plans.tower[1]+5.8;
      const x=village.x+Math.round(-Math.sin(yaw)*reach),z=village.z+Math.round(12-Math.cos(yaw)*reach);
      const before=g.clearance(x,z,.2);
      assert(yaw!=null&&!g.place(yaw),'place tower');
      const after=g.clearance(x,z,.2);
      assert(after>before+4&&g.undo()&&Math.abs(g.clearance(x,z,.2)-before)<.05,'stale roof '+[before,after]);
      g.select('');
      check.landAt({x:village.x,z:village.z+39});g=check.ground;
      assert(g.change('car',Math.PI),'approach from village');
      g.toggleSpeed();
      for(let i=0;i<420&&corner.z-g.feet.z>13.1;i++)walk(.025,0,0);
      assert(Math.abs(corner.z-g.feet.z-13.1)<.5&&g.constant,'could not reach junction');
      for(let i=0;i<110&&g.bearing>Math.PI/2+.127;i++){
        walk(.025,1,0);
        const d=G.distance(g.feet,corner);
        assert(g.constant&&(d<corner.radius||roads.nearest(g.feet.x,g.feet.z).d<4.35),'off the bend');
      }
      for(let i=0;i<60;i++)walk(.025,0,0);
      const error=Math.abs(g.feet.z-corner.z);
      assert(g.constant&&Math.abs(g.speed*3.6-50)<.2&&Math.abs(g.bearing-Math.PI/2)<.045&&
        corner.x-g.feet.x>26&&error<2.31,'turn missed '+[error,g.bearing,corner.x-g.feet.x,g.speed]);
      return ['PASS walking, time, crowd, Z cruise, turn pivots, bumper, road junctions',foot,n,wide,'90 degree turn error',error.toFixed(3)];
    }"""),flush=True)


def terrain(page):
    print(page.evaluate("""()=>{
      const G=SB.earthGeo,regions=[];
      for(const v of G.vistas.filter(v=>['alpine','desert','canyon','meadow'].includes(v.terrain))){
        check.landAt(v);
        const g=check.ground;
        let steepest=0,lowest=Infinity,highest=-Infinity,count=0;
        for(let u=-125;u<125;u+=3)for(let w=-125;w<125;w+=3){
          const x=v.x+u,z=v.z+w,h=g.above(x,z);
          if(h==null||h<-.19)continue;
          for(const q of [g.above(x+3,z),g.above(x,z+3)]){
            if(q==null||q<-.19)continue;
            steepest=Math.max(steepest,Math.abs(q-h)/3);count++;
          }
          lowest=Math.min(lowest,h);highest=Math.max(highest,h);
        }
        if(steepest>.181||count<1400||highest-lowest<.2)throw Error(v.name+' gradient '+steepest+' samples '+count+' relief '+(highest-lowest));
        regions.push([v.name,count,steepest.toFixed(3)]);
      }
      if(regions.length!==4)throw Error('missing topography');
      return ['PASS continuous hill gradients across tiles',...regions];
    }"""),flush=True)


def flights(page):
    print(page.evaluate("""()=>{
      const G=SB.earthGeo,assert=(v,s)=>{if(!v)throw Error(s)};
      check.port('air-JFK');
      let g=check.ground;
      const from=g.area,run=SB.runway(from),to=G.index.get('air-SFO');
      for(let index=0;index<SB.games.Air.fleet.length;index++){
        const aircraft=SB.vehicleModel('plane',index);
        const bounds=new THREE.Box3().setFromObject(aircraft.root);
        assert(bounds.max.x-bounds.min.x<12&&Math.abs(bounds.min.y+aircraft.lift)<.01,'gear or wing clearance '+index);
        SB.disposeScene(aircraft.root);
      }
      const apron=g.local.airfield;
      const cart={x:-66-.138*163,z:.063*1190};
      assert(apron.blocked(cart.x,cart.z,.4)&&g.local.floor(cart.x,cart.z,.4)==null,'baggage train');
      for(let i=0;i<150;i++)apron.update(.1,cart,.4);
      assert(apron.blocked(cart.x,cart.z,.4),'baggage train failed to yield');
      for(let i=0;i<150;i++)apron.update(.1,{x:0,z:0},.4);
      assert(!apron.blocked(cart.x,cart.z,.4),'baggage train failed to resume');
      assert(g.local.airfield&&g.change('plane')&&g.airPhase==='ready','runway start');
      const at=g.feet.clone();
      for(let i=0;i<10;i++)g.walk(check.cam,1,1,0,0,.05,false,1);
      assert(g.feet.x===run.x&&g.height===run.ground&&g.speed>8&&g.feet.z<at.z,'premature liftoff');
      check.loadSnapshot(JSON.stringify(check.snapshot()));g=check.ground;
      assert(g.aircraft==='plane'&&g.airPhase==='ready','restore on runway');
      const scene=g.scene,phases=[];
      assert(g.go(to,'air',0),'file flight plan');
      assert(g.cruising&&G.range(from,to)>3900000,'continental route');
      for(let j=0;j<6;j++)g.travelPace();
      let max=0,runout=0;
      for(let i=0;i<1400&&g.cruising;i++){
        const prev=g.feet.clone();
        g.walk(check.cam,0,0,0,0,.08);
        if(phases.at(-1)!==g.airPhase)phases.push(g.airPhase);
        assert(g.scene===scene&&G.distance(g.feet,prev)<(g.airPhase==='fly'?g.pace*261*.08+1:516),'flight discontinuity');
        max=Math.max(max,g.height);
        if(g.airPhase==='rollout'){
          assert(SB.overRunway(to,g.feet.x,g.feet.z)&&Math.abs(g.height-run.ground)<.001,'off runway');
          runout+=G.distance(prev,g.feet);
        }
      }
      assert(phases.join(',')==='roll,climb,fly,approach,flare,rollout,parked','stages '+phases+' '+g.height);
      assert(g.area===to&&!g.cruising&&g.speed<1&&runout>101&&max>600,'arrival '+runout+' '+g.speed);
      const stop=SB.runway(to);
      assert(Math.abs(g.feet.z-stop.stop)<.13&&Math.abs(g.feet.x-stop.x)<.01,'stop line');
      assert(g.change('walk'),'exit');
      g.change('plane');
      for(let i=0;i<40;i++)g.walk(check.cam,0,1,0,0,.08,false,1);
      assert(g.height>96&&g.change('walk')&&g.cruising&&g.route.id===to.id,'nearest airport return');
      for(let i=0;i<900&&g.cruising;i++)g.walk(check.cam,0,0,0,0,.08);
      assert(g.area===to&&g.airPhase==='parked','return to runway');
      // A low helicopter heading straight for the assembly building must
      // clear the roof before the rotor can cross its front wall.
      const p=G.index.get('jiuquan');
      check.landAt({x:p.x-64,z:p.z-20});g=check.ground;
      assert(g.change('plane',0)&&g.aircraft==='helicopter','rotor boarding');
      const roof=g.clearance(p.x-64,p.z-51,3.2);
      assert(roof>30,'missing roof '+roof);
      let over=false;
      // Include the safety hold while the pilot is actively commanding
      // descent. Resume forward motion only after clearing the roof.
      for(let i=0;i<72;i++){
        g.walk(check.cam,0,1,0,0,.04,false,-1);
        if(g.feet.z-p.z< -36&&g.feet.z-p.z> -74){
          assert(g.height>roof,'rotor at height '+g.height+' below '+roof);over=true;
        }
      }
      assert(over,'never crossed roof '+(g.feet.z-p.z));
      const rings=G.index.get('windward');
      const [u,,v]=rings.zone.courses[0].start;
      for(const id of ['home','air-JFK']){
        check.landAt({x:rings.x+u,z:rings.z+v});g=check.ground;
        assert(g.startTrial()&&g.trial,'ring course');
        assert(g.go(G.index.get(id),'air',0)&&!g.trial,'divert to '+id);
        for(let i=0;i<22;i++)g.walk(check.cam,0,0,0,0,.04);
        assert(Number.isFinite(g.route.remaining)&&g.cruising,'flight plan '+id);
        assert(g.aircraft===(id==='home'?'helicopter':'plane'),'wrong aircraft '+id);
      }
      return ['PASS runway, ground crew, ring diversion, gear height, safe landing, rotor clearance',phases,Math.round(runout)];
    }"""),flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.getenv('BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        p=open_scene(browser,1000,660)
        streets(p)
        flights(p)
        terrain(p)
        assert not errors,errors
        browser.close()
