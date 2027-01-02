"""Keyboard, touch, travel and save integration tests on the real WebGL surface.

Run with python starbloom/tests/navigation.py. The page and map data are read locally.
"""
from journey import open_scene, errors, sync_playwright, os


def atlas(p):
    p.locator('[data-act=earthQuick]').click()
    p.locator('#worldMap').wait_for()
    assert p.evaluate("""()=>{
       const snapshot=JSON.stringify(check.snapshot());
       document.getElementById('atlasClose').click();
       return !check.ground&&JSON.stringify(check.snapshot())===snapshot;
    }""")
    p.keyboard.press('t')
    view = p.locator('#worldMap')
    view.wait_for()

    def zoom():
        return float(view.get_attribute('data-zoom'))

    def changed(n):
        p.wait_for_function("n=>Math.abs(Number(document.querySelector('#worldMap').dataset.zoom)-n)>1e-7",arg=n)

    p.locator('#globalView').click()
    p.wait_for_function("document.querySelector('#globalView').getAttribute('aria-pressed')==='true'")
    initial = zoom()
    p.locator('#zoomIn').click()
    changed(initial)
    assert zoom() > initial
    p.locator('#zoomOut').click()
    p.wait_for_function("document.querySelector('#globalView').getAttribute('aria-pressed')==='true'")
    box = view.bounding_box()
    cx,cy = box['x']+box['width']*.53,box['y']+box['height']*.58
    p.mouse.move(cx,cy)
    p.mouse.wheel(0,-410)
    changed(initial)
    assert zoom() > initial * 1.4
    p.mouse.down()
    p.mouse.move(cx-126,cy+45,steps=6)
    p.mouse.up()
    p.mouse.click(cx,cy)
    p.wait_for_function("document.querySelector('#atlasType').textContent.includes('自由选点')")
    p.locator('#routeGroup').select_option('铁路')
    assert p.locator('#hits').inner_text() == '258 处'
    p.locator('#routeGroup').select_option('全部')
    p.locator('#earthSearch').fill('星落村')
    assert p.locator('#atlasName').get_attribute('data-id') == 'home'
    p.locator('#mapLand').click()
    p.wait_for_function("check.ground?.area?.id==='home'")
    p.keyboard.press('t')
    p.keyboard.press('t')
    assert not p.locator('#earthAtlas').is_visible()
    print('PASS full atlas, pan, wheel, +/- zoom, filters, free selection and orbital landing',flush=True)


def highways(p):
    p.keyboard.press('f')
    assert p.evaluate('check.ground.mode')=='car'
    p.keyboard.down('w')
    p.evaluate('()=>{for(let j=0;j<53;j++)check.move(.08)}')
    p.keyboard.up('w')
    p.keyboard.down('d')
    p.evaluate('()=>{for(let j=0;j<6;j++)check.move(.08)}')
    p.keyboard.up('d')
    p.keyboard.down('Space')
    moved=p.evaluate("""()=>{
       for(let j=0;j<24;j++)check.move(.08);
       const g=check.ground;
       return [SB.earthGeo.distance(g.feet,SB.earthIndex.get('home').gate),g.speed,g.bearing];
    }""")
    p.keyboard.up('Space')
    assert moved[0]>63 and moved[1]<.01 and abs(moved[2]-3.14159)>.07,moved
    p.evaluate("check.port('home')")
    p.keyboard.press('t')
    p.locator('#earthSearch').fill('成都市')
    assert p.locator('#mapDrive').is_visible() and p.locator('#mapFly').is_visible()
    p.locator('#mapDrive').click()
    assert p.evaluate("check.ground.mode==='car'&&!check.ground.cruising")
    p.keyboard.press('r')
    p.evaluate("()=>{for(let j=0;j<115;j++)check.move(.08)}")
    p.keyboard.press('a')
    p.evaluate("""()=>{
      const assert=(ok,why)=>{if(!ok)throw Error(why)};
      const {earthGeo:G}=SB;
      let g=check.ground;
      // Manual input interrupts cruise control and preserves the route.
      g.walk(check.cam,.34,0,0,0,.08);
      const a=g.feet.clone();
      assert(!g.cruising&&g.route.id==='city12','manual override');
      const snapshot=check.snapshot();
      check.loadSnapshot(JSON.stringify(snapshot));
      g=check.ground;
      assert(!g.cruising&&g.mode==='car'&&g.route.id==='city12'&&a.distanceTo(g.feet)<.01,'vehicle save');
      const scene=g.scene,seen=new Set();
      check.drive();
      for(let i=0;i<2100&&g.cruising;i++){
        const f=g.feet.clone();
        check.move(.1);
        assert(g.scene===scene&&G.distance(f,g.feet)<6.7,'discontinuous road trip');
        seen.add(g.area?.id);
      }
      assert(g.area?.id==='city12'&&!g.route&&G.distance(g.feet,g.area.gate)<.16&&seen.size>=2,'city arrival '+g.route?.remaining);
      const b=g.area;
      // Both sides of a city square are connected to the same public road.
      for(const j of [0,4])assert(b.station.links.some(e=>e.a===b.ring[j]||e.b===b.ring[j]),'side exit');
      const to={x:b.x+71,z:b.gate.z};
      assert(g.go(to,'road',0),'unnamed point');
      check.loadSnapshot(JSON.stringify(check.snapshot()));
      g=check.ground;g.autopilot();
      for(let j=0;j<420&&g.cruising;j++)check.move(.1);
      assert(G.distance(g.feet,to)<.15,'unnamed arrival '+G.distance(g.feet,to));
    }""")
    print('PASS manual steering, braking, override, road save, city crossing and unnamed road point',flush=True)


def layers(p):
    p.keyboard.press('l')
    p.keyboard.press('t')
    p.locator('#globalView').click()
    p.locator('#routeGroup').select_option('公路')
    p.wait_for_function("document.querySelector('#globalView').getAttribute('aria-pressed')==='true'")
    edges=p.evaluate("""()=>{
      const r=document.querySelector('#worldMap').getBoundingClientRect();
      const G=SB.earthGeo,k=Math.min(r.width/G.width,r.height/(G.pole*2))*.98;
      return SB.earthRoads().edges.filter(e=>e.kind==='highway'&&e.length>22000)
        .sort((a,b)=>b.length-a.length).slice(0,8).map(e=>[
          r.left+r.width/2+k*(e.a.x+.43*e.dx)+1,r.top+r.height/2+k*(e.a.z+.43*e.dz)+1]);
    }""")
    for x,y in edges:
        p.mouse.click(x,y)
        if p.locator('#atlasName').inner_text()=='公路选点':
            break
    else:
        raise AssertionError('no highway selected')
    p.locator('#mapLand').click()
    p.wait_for_function("check.ground?.mode==='walk'")
    assert p.evaluate("SB.earthRoads().nearest(check.ground.feet.x,check.ground.feet.z).d<.15")
    p.keyboard.press('t')
    p.locator('#routeGroup').select_option('景点')
    p.locator('#earthSearch').fill('吉萨金字塔')
    assert p.locator('#atlasName').inner_text()=='吉萨金字塔'
    assert p.locator('#mapFly').is_visible()
    p.locator('#atlasClose').click()
    print('PASS world highway layer, road snapping, exact landing and airport sights',flush=True)


def offstreet(p):
    p.evaluate("""()=>{
      const G=SB.earthGeo,assert=(ok,why)=>{if(!ok)throw Error(why)};
      const q=G.index.get('forbidden');
      // The Taihe hall uses the full local survey, with accessible side streets.
      const [,x,z]=q.precinct.halls.find(a=>a[0]==='太和殿');
      check.landAt({x:q.x+x+35,z:q.z+z});
      const g=check.ground,scene=g.scene,target={site:q,x:q.x+x-35,z:q.z+z};
      assert(!g.clear(q.x+x+8,q.z+z+13),'temple survey');
      const route=g.preview(target);
      assert(route&&route.points.length>2,'straight through temple');
      assert(g.go(target,'road',0),'start');
      g.autopilot();
      for(let i=0;i<1150&&g.cruising;i++)check.move(.07);
      assert(g.scene===scene&&G.distance(g.feet,target)<3,'palace street '+g.route?.remaining);
      const R=SB.earthRoads();
      const edge=R.edges.find(e=>e.kind==='highway'&&e.length>3200&&!G.land(e.a.x+e.dx*.52,e.a.z+e.dz*.52));
      const pt=t=>({x:edge.a.x+t*edge.dx,z:edge.a.z+t*edge.dz});
      const raw=R.route(pt(.48),pt(.53));
      assert(raw.points.length===2&&Math.abs(raw.length-edge.length*.05)<.01,'bridge projection');
      check.landAt(pt(.52));
      const w=check.ground,end=pt(.52+312/edge.length);
      assert(w.mode==='walk'&&w.go(end,'road',0),'bridge landing');
      w.autopilot();
      for(let i=0;i<450&&w.cruising;i++)check.move(.08);
      assert(G.distance(w.feet,end)<.15,'ocean bridge');
    }""")
    print('PASS palace detour, collision-safe local routing and bridge driving',flush=True)


def sightseeing(p):
    p.evaluate("check.port('home')")
    p.keyboard.press('t')
    p.locator('#earthSearch').fill('主楼广场')
    assert p.locator('#atlasName').inner_text() == '主楼广场'
    assert '规划内部路线' in p.locator('#atlasDetail').inner_text()
    p.locator('#mapDrive').click()
    p.evaluate("""()=>{
      const G=SB.earthGeo,assert=(ok,why)=>{if(!ok)throw Error(why)};
      check.loadSnapshot(JSON.stringify(check.snapshot()));
      const g=check.ground,scene=g.scene,spot=g.route?.spot;
      assert(g.route.via&&spot.site.id==='uestc'&&spot.name==='主楼广场','lost destination');
      g.autopilot();
      g.travelPace();g.travelPace();let entered=false;
      for(let i=0;i<2300&&g.cruising;i++){
        const old=g.feet.clone();
        check.move(.1);
        assert(g.scene===scene&&G.distance(old,g.feet)<(g.area?13:112),'jump at gate');
        if(g.route&&!g.route.via&&g.route.spot===spot)entered=true;
      }
      assert(entered&&!g.route&&G.distance(g.feet,spot)<1,'did not reach plaza '+G.distance(g.feet,spot));
      const bridge=G.index.get('sight-SFO'),[south,,north]=bridge.spots;
      check.landAt(south);
      const car=check.ground;
      assert(car.go(north,'road',0),'bridge directions');
      assert(car.route.length>=2737,'bridge length');
      car.autopilot();car.travelPace();car.travelPace();
      let height=0;
      for(let j=0;j<1650&&car.cruising;j++){
        check.move(.06);height=Math.max(height,car.feet.y);
      }
      assert(!car.route&&height>74.9&&G.distance(car.feet,north)<.2,'did not drive across span');
    }""")
    print('PASS saved cross-district navigation to campus plaza and ramp-to-ramp bridge directions',flush=True)


def flights(p):
    p.evaluate("check.port('air-PVG')")
    p.keyboard.press('x')
    p.keyboard.press('t')
    p.locator('#earthSearch').fill('SFO')
    assert p.locator('#mapPlans [data-route=air]').is_visible()
    hint=p.locator('#mapHint').inner_text()
    assert '向北起飞' in hint and '向东巡航' in hint,hint
    p.keyboard.press('Escape')
    p.evaluate("""()=>{
      const G=SB.earthGeo,assert=(ok,why)=>{if(!ok)throw Error(why)};
      for(const [lon,lat] of [[-73.8,40.6],[104.6,30.91],[179.8,-28],[-133,89.5]]){
        const at=G.project(lon,lat);
        for(const t of [0,1.25,76.5])assert(G.distance(at,G.fromOrbit(G.toOrbit(at,t),t))<.001,'sphere inversion');
      }
      // The shortest Pacific flight crosses the map edges. Both pieces
      // must carry arrows in the same direction, away from the margins.
      for(const dir of [1,-1]){
        const points=[G.project(121.8,31.13),G.project(-122.37,37.62)];
        if(dir<0)points.reverse();
        const c=document.createElement('canvas').getContext('2d'),xs=[],angles=[];
        c.translate=x=>xs.push(x);c.rotate=a=>angles.push(a);
        SB.cartography.path(c,{w:1400,h:700,k:1230/G.width,x:0,z:0},{kind:'air',points},points[0]);
        assert(xs.some(x=>x<345)&&xs.some(x=>x>1055)&&xs.every(x=>x>=85&&x<=1315),'Pacific arrow positions');
        assert(angles.every(a=>dir*Math.cos(a)>.95),'Pacific arrow directions');
      }
      check.port('home');
      const g=check.ground,scene=g.scene,jfk=G.index.get('air-JFK');
      assert(g.go(jfk,'air',0)&&g.mode==='plane','takeoff');
      for(let j=0;j<6;j++)g.travelPace();
      let maximum=0,areas=new Set();
      for(let i=0;i<1250&&g.cruising;i++){
        const f=g.feet.clone();
        check.move(.1);maximum=Math.max(maximum,g.height);areas.add(g.area?.id);
        assert(g.scene===scene&&G.distance(f,g.feet)<(g.height>200?g.pace*9.2+1:645),'discontinuous flight');
      }
      assert(maximum>1400&&areas.size>=3&&g.area===jfk&&g.mode==='walk','JFK arrival '+g.mode+' '+g.height);
      const a=g.feet.clone();
      const arrival=check.cam.quaternion.clone();
      check.launch();check.land();
      assert(check.ground.area===jfk&&G.distance(a,check.ground.feet)<.01,'ground orbit ground');
      assert(arrival.angleTo(check.cam.quaternion)<.001,'view of airport landmark after landing');
      check.board('plane');
      const pilot=check.ground;
      for(let j=0;j<50;j++)pilot.walk(check.cam,.21,1,0,0,.08,false,1);
      assert(pilot.height>128&&G.distance(a,pilot.feet)>210,'free flight');
      const crossing=G.project(179.9996,0);
      check.landAt(crossing);
      const w=check.ground;w.change('plane');
      for(let i=0;i<42;i++)w.walk(check.cam,SB.clamp((w.bearing+Math.PI*.5)*2,-1,1),1,0,0,.1);
      assert(w.feet.x<0&&G.distance(w.feet,crossing)<550,'dateline');
      check.landAt(G.project(-156,1));
      let boat=check.ground;
      assert(boat.mode==='ship','Pacific');
      const start=boat.feet.clone();
      for(let j=0;j<120;j++)boat.walk(check.cam,j<30?.35:0,1,0,0,.1,true);
      assert(boat.feet.distanceTo(start)>320,'sea journey');
      const f=boat.feet.clone();
      check.loadSnapshot(JSON.stringify(check.snapshot()));boat=check.ground;
      assert(boat.mode==='ship'&&boat.feet.distanceTo(f)<.01,'ship restore');
      check.board('plane');for(let j=0;j<50;j++)check.move(.1);
      check.board('plane');for(let j=0;j<65;j++)check.move(.1);
      assert(boat.mode==='ship','sea return');
      check.landAt(G.project(61,-87));assert(check.ground.mode==='walk','Antarctic landing');
      check.port('city1');
      const legacy=check.snapshot();delete legacy.records;delete legacy.ground.earth;
      const p=G.index.get('city1');legacy.ground.feet=[0,0,14];
      check.loadSnapshot(JSON.stringify(legacy));
      assert(G.distance(check.ground.feet,{x:p.x,z:p.z+14})<.01,'legacy local position');
    }""")
    print('PASS longitude and rotation, continuous transpacific flight, manual flight, water and polar landings, legacy journey',flush=True)


def bridge(p):
    p.evaluate("check.jump('ocean')")
    for side,sign in [('南',1),('北',-1)]:
        p.keyboard.press('t')
        name='金门大桥'+side+'引桥'
        p.locator('#earthSearch').fill(name)
        assert p.locator('#atlasName').inner_text()==name
        p.locator('#mapLand').click()
        p.wait_for_function("check.ground?.area?.id==='sight-SFO'")
        p.keyboard.press('f')
        p.evaluate("""s=>{
          const g=check.ground,a=g.area;
          let highest=0,step=0,walkers=0,towers=0;
          const crowd=g.scene.getObjectByName('街区行人'),pose=new THREE.Matrix4();
          if(g.mode!=='car'||Math.abs(g.feet.z-a.z-1388*s)>.1)throw Error('wrong ramp');
          for(let i=0;i<2800;i++){
            const last=g.feet.y;
            g.walk(check.cam,0,1,0,0,.08);
            const eye=check.cam.position;
            for(const z of [a.z-640,a.z+640]){
              if(Math.abs(eye.z-z)>2.55)continue;
              towers++;
              if(eye.y>88||eye.y<76)throw Error('camera in bridge or car '+eye.y);
            }
            highest=Math.max(highest,g.feet.y);
            if(g.feet.y>74&&crowd?.visible)for(const mesh of crowd.children){
              for(let k=0;k<mesh.count;k++){
                mesh.getMatrixAt(k,pose);
                const e=pose.elements;
                if(e[13]>74&&Math.abs(e[14])<625){
                  if(Math.abs(e[12])<9.32)throw Error('pedestrian on bridge lane');
                  walkers++;
                }
              }
            }
            step=Math.max(step,Math.abs(g.feet.y-last));
            if((g.feet.z-a.z)*s< -1381)break;
          }
          if(towers<2)throw Error('missed the towers');
          if(!walkers)throw Error('no footpath traffic');
          if((g.feet.z-a.z)*s> -1381||highest<74.9||step>.76||g.feet.y>.1)
            throw Error('bridge deck '+g.feet.z+' '+highest+' '+step);
        }""",sign)
        p.keyboard.press('l')
    print('PASS two-way Golden Gate Bridge road surface and ramp coordinates',flush=True)


def rail(p):
    p.evaluate("""()=>{
      const G=SB.earthGeo,net=SB.railNetwork();
      if(net.lines.length!==20)throw Error('missing lines');
      for(const {a,b} of net.lines){
        for(const [from,to] of [[a,b],[b,a]]){
          const trip=SB.trainTrip(from,to),end=SB.sampleTrack(trip,trip.length);
          if(trip.length<=0||Math.hypot(end.x-to.x,end.z-to.z+25)>.05)throw Error('rail endpoint');
          for(const p of trip.points)if(!Number.isFinite(p.x+p.z+p.y+p.allowed+p.s))throw Error('rail profile');
        }
      }
      check.port('rail-delta');
    }""")
    p.keyboard.press('e')
    assert p.evaluate("check.passage()>50&&check.ground.mode==='train'&&!check.ground.cruising")
    p.evaluate("""()=>{
      let g=check.ground;
      for(let i=0;i<86;i++)g.walk(check.cam,0,1,0,0,.08);
      if(g.speed<2||g.station)throw Error('traction');
      const pos=g.feet.clone();
      check.loadSnapshot(JSON.stringify(check.snapshot()));g=check.ground;
      if(g.mode!=='train'||g.cruising||g.feet.distanceTo(pos)>.01)throw Error('train restore');
      g.autopilot();
      for(let j=0;j<7;j++)g.railway.pace();
      for(let j=0;j<2800&&g.cruising;j++)check.move(.1);
      if(g.route.remaining!==0||g.area.id!=='rail-delta-end')throw Error('arrival');
    }""")
    p.keyboard.press('e')
    p.keyboard.press('t')
    p.locator('#earthSearch').fill('上海虹桥站')
    assert p.locator('#mapTrain').is_visible() and p.locator('#mapDrive').is_visible()
    p.locator('#mapTrain').click()
    assert p.evaluate("check.ground.route?.boardTrain?.trip.id==='rail-delta'&&check.ground.mode==='walk'")
    assert p.evaluate("check.passage()>0&&check.ground.route.id==='rail-delta'&&check.ground.cruising")
    print('PASS 20 bidirectional railway profiles, manual train, saved trip and return ticket',flush=True)


def waterways(p):
    p.evaluate("""()=>{
      const G=SB.earthGeo;
      const test=(place,point,mode)=>{
        check.landAt(point);
        const valid=()=>check.ground.mode===mode&&check.ground.area===place&&G.distance(point,check.ground.feet)<.02;
        if(!valid())throw Error('water landing '+place.id+' '+check.ground.mode);
        check.loadSnapshot(JSON.stringify(check.snapshot()));
        if(!valid())throw Error('water return '+place.id);
        const g=check.ground;
        g.change('plane');for(let j=0;j<37;j++)check.move(.1);
        g.change('walk');for(let j=0;j<49;j++)check.move(.1);
        if(!valid())throw Error('redeployment '+place.id+' '+g.mode);
      };
      for(let j=0;j<3;j++){
        const p=G.index.get('tide'+j),s=p.course.length*.58;
        test(p,{x:p.x+p.course.center(s),z:p.z-s},'boat');
        const q=G.index.get('isles'+j);
        test(q,{x:q.x-190,z:q.z-175},'ship');
      }
    }""")
    print('PASS six precise mid-channel and island sea landings, restored boats and vertical returns',flush=True)


def campuses(p):
    p.evaluate("""()=>{
      for(const id of ['uestc','zh1z','hust','shahe','yuquan','zijingang']){
        check.port(id);check.board('tour');
        let g=check.ground;
        if(g.mode!=='tour')throw Error('boarding '+id);
        for(let j=0;j<90;j++)check.move(.1);
        const feet=g.feet.clone();
        check.loadSnapshot(JSON.stringify(check.snapshot()));g=check.ground;
        if(g.mode!=='tour'||g.feet.distanceTo(feet)>.02)throw Error('campus restore '+id);
        const n=g.route.length/3+50;
        for(let i=0;i<n;i++){
          g.walk(check.cam,0,1,0,0,.1,true);
          if(g.area?.id!==id)throw Error('leaves campus '+id);
        }
        check.board('tour');
        if(g.mode!=='walk')throw Error('ending tour '+id);
      }
    }""")
    print('PASS six campus rides with mid-ride save, complete circuit and disembarkation',flush=True)


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
                                      args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        page=open_scene(browser,1120,710)
        page.set_default_timeout(150000)
        atlas(page)
        highways(page)
        layers(page)
        offstreet(page)
        sightseeing(page)
        bridge(page)
        flights(page)
        waterways(page)
        rail(page)
        campuses(page)
        assert not errors, errors
        browser.close()
