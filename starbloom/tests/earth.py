"""Run with python starbloom/tests/earth.py. All model files come from local storage."""
from journey import open_scene, errors, sync_playwright, os


def districts(p):
    result = p.evaluate("""()=>{
      check.jump('ocean');check.land();
      const list=SB.earthPlaces;
      const roads=SB.earthRoads(),G=SB.earthGeo;
      if(SB.earthIndex.size!==list.length||list.length<720)throw Error('catalogue');
      let count=0,entrances=0;
      const blocked=[];
      for(const area of list){
        if(!G.contains(area,area.gate.x,area.gate.z)||!area.station)throw Error('no entrance '+area.id);
        const path=roads.route(list[0].gate,area);
        if(G.distance(path.points.at(-1),area.gate)>.001||!Number.isFinite(path.length))throw Error('route '+area.id);
        if(area.id==='home'||area.track!=null)continue;
        const map=SB.localMap(area),[x,z]=area.entry;
        // Yuquan has a real east entrance shared with West Lake. Check
        // the entire eastbound access road, including its turn apron.
        const west=!!area.scroll||area.id==='bay',east=!!area.campus?.east;
        const dx=west?-1:east?1:0,dz=dx?0:1;
        if(east&&!area.station.links.some(e=>e.a===area.ring[0]||e.b===area.ring[0]))
          throw Error('missing east approach '+area.id);
        let old=.08;
        for(let j=0;j<=(west?x+area.rx:east?area.rx-x:area.south-z);j++){
          const u=x+j*dx,v=z+j*dz;
          const y=area.scroll?.21:area.id==='bay'&&u< -413?.08:map.floor(u,v,.98);
          if(y==null||!Number.isFinite(y)||Math.abs(y-old)>.52)throw Error('blocked road '+area.id+' '+j);
          // The full straight approach must clear the sides of the car.
          // Sample the extra two metres ahead of the gate for its bumper, too.
          const support=(at,side,r)=>area.scroll&&at>=0?.21:
            area.id==='bay'&&u< -413?.08:map.floor(x+dx*at+dz*side,z+dz*at-dx*side,r);
          if(blocked.at(-1)?.[0]!==area.id){
            const body=support(j,0,1.13);
            if(body==null)blocked.push([area.id,'body',j]);
            for(const sign of [-1,1]){
              for(const [lead,side,r] of [[1.94,.81,.43],[1.378,1.013,.171]]){
                const wheel=support(j-lead,side*sign,r);
                if(wheel==null||Math.abs(wheel-y)>.72)blocked.push([area.id,'edge',j,sign]);
              }
            }
          }
          old=y;
        }
        if(area.city){
          for(let u=-area.rx;u<=area.rx;u++){
            for(const lane of [0,-1.52,1.52]){
              const y=map.floor(u,z+lane,.98);
              if(!Number.isFinite(y)||Math.abs(y-.08)>.52)
                throw Error('blocked cross street '+area.id+' '+u+' '+lane);
            }
          }
        }
        entrances++;
        map.scene.traverse(o=>{
          if(!o.geometry)return;
          o.geometry.computeBoundingSphere();
          if(!Number.isFinite(o.geometry.boundingSphere.radius))throw Error('geometry '+area.id);
        });
        map.dispose();if(area.profile!=null)count++;
      }
      if(blocked.length)throw Error('blocked vehicle approaches '+JSON.stringify(blocked.slice(0,20))+' count '+blocked.length);
      return [count,entrances,list.length];
    }""")
    assert result[0] == 503 and result[1] == result[2]-4
    print('PASS all 493 regional districts and 10 mini worlds, geometry and',result[2],'routes', flush=True)


def travel(p):
    p.keyboard.press("l")
    p.keyboard.press("t")
    p.locator('#earthSearch').fill('苏州市')
    assert p.locator('#hits').inner_text() == '1 / 1'
    assert p.locator('#atlasName').inner_text() == '苏州市'
    p.locator('#mapLand').click()
    p.evaluate("""()=>{
      const {port,cam,move,toggleFight,fire,snapshot,loadSnapshot}=check;
      const assert=(v,s)=>{if(!v)throw Error(s)};
      function walk(n,yaw=0){
        const g=check.ground;
        for(let i=0;i<n;i++){
          g.walk(cam,0,1,yaw,0,.1);
          assert(g.speed<=5.60001,'speed');
        }
      }
      let g=check.ground;
      const clear=(x,z)=>g.clear(g.area.x+x,g.area.z+z);
      assert(g.area.id==='city1'&&!clear(6,-8),'Suzhou canal');
      walk(220);
      assert(g.feet.z-g.area.z< -17,'arch bridge impassable');
      port('bay');g=check.ground;
      assert(!clear(0,0)&&!clear(-77,80),'river/post office');
      walk(505,-Math.PI/2);assert(g.feet.x-g.area.x>58,'bay bridge blocked '+g.feet.x);
      port('forbidden');g=check.ground;
      walk(170);assert(g.feet.z-g.area.z<422&&g.feet.z-g.area.z>396,'palace gateway');
      port('home');g=check.ground;
      toggleFight();
      for(let i=0;i<140&&!snapshot().cleared.length;i++){
        move(.1);cam.updateMatrixWorld();
        const crystal=g.scene.getObjectByName('patrol')?.children[0];
        if(!crystal)continue;
        const xy=crystal.position.clone().project(cam);
        fire(xy.x,xy.y);
      }
      assert(snapshot().cleared.includes('home'),'challenge');
      for(const area of SB.earthPlaces.filter(p=>p.track!=null||p.scroll)){
        port(area.id);g=check.ground;
        if(area.track!=null){check.board('boat');assert(g.mode==='boat','boarding');}
        for(const stop of g.stops){
          let ok=false;
          for(let j=0;j<160&&!ok;j++){
            const r=area.scroll?Math.sqrt(j)*1.14:0;
            ok=clear(stop.x+r*Math.sin(2.4*j),stop.z+r*Math.cos(2.4*j));
          }
          assert(ok,'inaccessible '+stop.name);
        }
        const before=g.feet.clone();
        for(let j=0;j<22;j++){
          g.walk(cam,0,1,area.scroll?-Math.PI/2:0,0,.1);
          assert(g.speed<=(area.scroll?5.60001:6.00001),'cruise speed');
        }
        if(area.track!=null)assert(g.feet.distanceTo(before)>6,'stalled');
        g.render(check.renderer,cam);
      }
      const state=JSON.stringify(snapshot()),last=check.ground.feet.clone();
      port('home');loadSnapshot(state);
      assert(check.ground.area.id==='tide2'&&check.ground.feet.distanceTo(last)<.01,'port restore');
      assert(snapshot().cleared.includes('home'),'challenge memory');
      check.launch();assert(cam.far===400,'camera clipping after launch');
    }""")
    print('PASS bridges, palace wall, 4 scrolls, 3 waterways, combat and saved return', flush=True)


def construction(p):
    p.evaluate("""()=>{
      const assert=(v,s)=>{if(!v)throw Error(s)};
      const {jump,land,snapshot,loadSnapshot,cam}=check;
      jump('mars');land();
      const g=check.ground;
      function build(type){
        g.select(type);const error=g.place(0);assert(!error,error);
        g.select('');
      }
      build('river');
      assert(!g.clear(0,6,.26),'walk on water');
      build('bridge');
      assert(g.clear(0,6,.26)&&!g.clear(2,6,.26),'bridge rails');
      for(let i=0;i<30&&g.feet.z>6.1;i++)g.walk(cam,0,1,0,0,.05);
      assert(Math.abs(g.feet.z-6)<.25&&!g.undo(),'delete underfoot');
      for(let i=0;i<30&&g.feet.z>.6;i++)g.walk(cam,0,1,0,0,.05);
      assert(g.feet.z<1,'bridge blocked');
      build('road');
      const state=snapshot();
      loadSnapshot(JSON.stringify(state));
      assert(check.ground.clear(0,6,.26)&&!check.ground.clear(2,6,.26),'rebuilt bridge');
      const bad=snapshot();
      bad.buildings.mars=structuredClone(bad.buildings.mars);bad.buildings.mars[0].x+=1;
      let failed=false;
      try{loadSnapshot(JSON.stringify(bad))}catch{failed=true}
      assert(failed,'accepted broken tile');
      check.launch();
      for(const [kind,z] of [['river',18],['house',21]]){
        jump('mars');land();
        const plot=check.ground;
        while(plot.undo()){}
        assert(plot.restore([0,0,z]),'setup failed');
        plot.select(kind);
        assert(!plot.place(0)&&!plot.clear(0,12),'landing point should be blocked by '+kind);
        plot.select('');
        check.launch();land();
        const testExit=()=>{
          const map=check.ground,start=map.feet.clone();
          assert(map.clear(start.x,start.z),'landed inside '+kind);
          for(let i=0;i<3;i++)map.walk(cam,0,1,0,0,.1);
          assert(map.feet.distanceTo(start)>.4,'stuck after landing near '+kind);
        };
        testExit();
        const blocked=snapshot();
        blocked.ground.feet=[0,0,12];
        loadSnapshot(JSON.stringify(blocked));
        testExit();
        check.launch();
      }
    }""")
    print('PASS canal collision, bridge, road, construction save, validation and obstructed landings', flush=True)


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER', 'chrome'), headless=True,
                                      args=['--enable-unsafe-swiftshader', '--disable-background-networking'])
        page = open_scene(browser, 1060, 690)
        page.set_default_timeout(240000)
        districts(page)
        travel(page)
        construction(page)
        browser.close()
    assert not errors, errors
