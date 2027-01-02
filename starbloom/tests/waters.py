"""Waterway navigation, shore access and four transport previews, with local assets only."""
from journey import game, open_scene, sync_playwright, errors, os


def take(p, tag):
    if os.environ.get('STARBLOOM_SHOTS'):
        p.evaluate("document.querySelector('#notice').hidden=true")
        p.screenshot(path=game/'.work'/('water-'+tag+'.jpg'), quality=93)


def riverfront(p):
    p.wait_for_function("check.ground.scene.getObjectByName('街区行人')?.userData.residents>=2")
    print(p.evaluate("""()=>{
      const g=check.ground,G=SB.earthGeo,W=SB.waterways,D=SB.MiniSurvey;
      const nature=SB.earthScenery(new THREE.Scene(),SB.earthRoads(),true);
      let buildings=0,checks=0,active=0,arms=0,surveyed=0;
      g.scene.traverse(o=>{if(o.name.startsWith('沿江街区')&&o.geometry?.index?.count)active++;});
      for(const [id,blob] of Object.entries(SB.banks)){
        const rows=JSON.parse(new TextDecoder().decode(SB.unzipSurvey(blob)));
        buildings+=rows.filter(q=>typeof q[0]==='number').length;
        const i=Math.round(+id/32768),j=+id-i*32768;
        if(Math.hypot((i+.5)*1024-g.feet.x,(j+.5)*1024-g.feet.z)>1400)continue;
        const m=new D.Survey('riverside',rows,'#fff',[]);
        for(const f of m.houses){
          const x=i*1024+f.x,z=j*1024+f.z;
          if(G.distance({x,z},g.feet)>580||!D.contains(f,f.x,f.z,0))continue;
          const h=SB.bankRoof(x,z);
          if(!h)continue;
          if(g.clear(x,z,.36)||nature.skyline(x,z,2)<h||W.wet(x,z,2)||W.pier(x,z,3))
            throw Error('unprotected riverside house '+[x,z,h]);
          checks++;
        }
      }
      nature.dispose();
      for(const q of W.quays){
        const port=W.index.get('water-'+q.port);
        if(W.bank(port.station.x,port.station.z)<3||q.d>110)throw Error('unsafe quay '+q.name);
        if(Number.isFinite(W.shoreDepth(q.x,q.z)))surveyed++;
        if(!q.offset)continue;
        const e=W.closest(q.x,q.z,2)?.edge;
        if(!e?.fairway)throw Error('missing connector '+q.name);
        for(let j=0;j<q.offset;j+=3){
          const x=q.x-q.ux*j,z=q.z-q.uz*j;
          if(!W.wet(x,z,-6)||W.pier(x,z,3)||W.moored(x,z,3))throw Error('unsafe fairway '+q.name);
        }
        arms++;
      }
      if(buildings<18000||checks<35||!active||surveyed!==14||arms<6)
        throw Error('riverfront '+[buildings,checks,active,surveyed,arms]);
      return ['PASS street footprints, collision samples, live tiles, surveyed quays and fairways',buildings,checks,active,surveyed,arms];
    }"""),flush=True)


def maps(p):
    key=p.keyboard.press
    search=p.locator('#earthSearch')
    layer=p.locator('#routeGroup')
    key('t')
    layer.select_option('水路')
    search.fill('锦江 · 星落村渡口')
    assert p.locator('#mapLand').inner_text()=='降落并登艇'
    p.locator('#mapLand').click()
    p.evaluate("SB.solar.hour=10;check.move(.06)")
    assert p.evaluate("check.ground.mode==='ship'&&check.ground.shore&&check.ground.riverName.includes('星落村')")
    take(p,'village')
    key('e')
    p.wait_for_function("check.ground.mode==='walk'&&check.ground.shore")
    assert p.evaluate("!!SB.waterways.pier(check.ground.feet.x,check.ground.feet.z)")
    take(p,'dock')
    riverfront(p)
    key('e')
    p.wait_for_function("check.ground.mode==='ship'")
    key('t')
    layer.select_option('水路')
    search.fill('武汉港')
    assert p.locator('#worldMap').get_attribute('data-route')=='water'
    assert p.locator('#mapBoat').is_visible()
    take(p,'basin')
    search.fill('成都码头')
    p.locator('#mapBoat').click()
    assert p.evaluate("check.ground.route.kind==='water'&&!check.ground.cruising")
    key('r')
    p.evaluate("""()=>{
      for(let i=0;i<61;i++)check.move(.09);
      const g=check.ground,guide=g.guidance();
      if(!g.cruising||g.speed<1||!Number.isFinite(guide.course))throw Error('marine guidance');
    }""")
    take(p,'sail')
    p.keyboard.down('d')
    p.evaluate('check.move(.08)')
    p.keyboard.up('d')
    assert p.evaluate("!check.ground.cruising&&check.ground.route.kind==='water'")
    p.evaluate("""()=>{
      check.loadSnapshot(JSON.stringify(check.snapshot()));
      const g=check.ground;
      if(g.mode!=='ship'||!g.route.name.includes('成都码头'))throw Error('marine save');
      g.autopilot();g.travelPace();g.travelPace();for(let i=0;i<2700&&g.cruising;i++)check.move(.08);
      if(g.route||!g.shore||!g.riverName.includes('成都码头'))throw Error('missed pier '+g.riverName);
    }""")
    print('PASS land on Jinjiang, E on/off jetty, R, manual override, save, reach Chengdu',flush=True)
    p.evaluate("check.port('home');check.move(0)")
    key('t')
    search.fill('长江 · 武汉港')
    for width,height in [(1360,816),(393,819),(320,660),(844,390)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
        clips=p.evaluate("""()=>{
          const bad=[];
          for(const sel of ['#mapPlans','.mapActions']){
            const buttons=[...document.querySelectorAll(sel+' button:not([hidden])')];
            if(buttons.length!==4)bad.push([sel,buttons.length]);
            for(const b of buttons){
              const a=b.getBoundingClientRect();
              if(a.left<0||a.right>innerWidth+.5||a.bottom>innerHeight+.5||a.top<0||b.scrollWidth>b.clientWidth+1)
                bad.push([b.textContent,Math.round(a.width),b.scrollWidth]);
            }
          }
          return bad;
        }""")
        assert not clips,(width,clips)
        guide=p.locator('#atlasGuide')
        assert guide.is_visible()==(width<=640 or height<=530)
        assert '换艇' in guide.inner_text()
        assert '下车' not in p.locator('#atlasDetail').inner_text()
        take(p,'route-'+str(width))
    for kind in ('air','road','rail','water'):
        btn=p.locator('#mapPlans [data-route='+kind+']')
        btn.click()
        assert btn.get_attribute('aria-pressed')=='true'
        assert p.locator('#worldMap').get_attribute('data-route')==kind
        assert dict(air='飞行',road='行驶',rail='换乘',water='换艇')[kind] in p.locator('#atlasGuide').inner_text()
    p.set_viewport_size(dict(width=1360,height=816))
    search.fill('锦江 · 成都码头')
    p.locator('#mapBoat').click()
    assert p.evaluate("check.ground.route.connection.kind==='water'")
    p.evaluate("check.loadSnapshot(JSON.stringify(check.snapshot()))")
    key('t')
    assert p.locator('#worldMap').get_attribute('data-route')=='water'
    assert '换艇前往 锦江 · 成都码头' in p.locator('#mapHint').inner_text()
    key('Escape')
    p.evaluate("""()=>{
      const g=check.ground;
      if(!g.route?.connection)throw Error('lost transfer');
      g.autopilot();
      const modes=new Set();
      for(let i=0;i<3200&&g.cruising;i++){if(g.pace<256)g.travelPace();check.move(.085);modes.add(g.mode)}
      if(!modes.has('plane')||!modes.has('ship')||g.route||!g.riverName?.includes('成都码头'))
        throw Error('plane to boat '+[...modes]+' '+g.riverName);
    }""")
    print('PASS four directions, touch layout, restored helicopter and boat connection',flush=True)


def drive_to_boat(p):
    key=p.keyboard.press
    p.evaluate("check.port('home');SB.solar.hour=10.3;check.move(.01)")
    key('t')
    p.locator('#earthSearch').fill('星落村渡口')
    p.locator('#mapPlans [data-route=road]').click()
    assert p.locator('#mapDrive').inner_text()=='驾车到码头'
    assert not p.locator('#mapBoat').is_visible(), 'unnecessary return trip to nearest quay'
    assert '栈桥' in p.locator('#atlasDetail').inner_text()
    take(p,'road-access')
    p.locator('#mapDrive').click()
    key('r')
    p.evaluate("""()=>{
      const g=check.ground;
      if(!g.route?.walkTo||!g.cruising)throw Error('missing approach');
      for(let i=0;i<480&&g.cruising;i++)check.move(.08);
      if(g.route||g.mode!=='car')throw Error('missed parking');
    }""")
    take(p,'parking')
    key('f')
    p.evaluate("""()=>{
      const g=check.ground;
      if(!g.route?.boarding||g.mode!=='walk')throw Error('missing walk');
      for(let i=0;i<230&&g.cruising;i++)check.move(.09);
      if(!g.shore||g.route)throw Error('did not reach dock');
    }""")
    if os.environ.get('STARBLOOM_SHOTS'):
        p.evaluate("""()=>{
          const g=check.ground,q=SB.waterways.quays.find(q=>q.name==='星落村渡口');
          check.look(Math.atan2(g.feet.x-q.boat.x,g.feet.z-q.boat.z),-.09);check.move(.03);
        }""")
        take(p,'moored')
    key('e')
    assert p.evaluate("check.ground.mode==='ship'&&check.ground.riverName.includes('星落村')")
    print('PASS road, R, F, automatic walk to the pier head, E to board',flush=True)


def road_connection(p):
    key=p.keyboard.press
    p.evaluate("check.port('home');check.move(.02)")
    key('f')
    key('t')
    p.locator('#earthSearch').fill('锦江 · 成都码头')
    assert p.locator('#mapBoat').inner_text()=='驾车转快艇'
    assert '驾车至' in p.locator('#mapHint').inner_text()
    take(p,'drive-ship')
    p.locator('#mapBoat').click()
    p.evaluate("""()=>{
      const g=check.ground;
      if(g.mode!=='car'||g.route.connection.kind!=='water'||!g.route.walkTo)throw Error('road connection');
      check.loadSnapshot(JSON.stringify(check.snapshot()));
      if(check.ground.route?.connection?.kind!=='water')throw Error('car restore');
    }""")
    key('r')
    p.evaluate("""()=>{
      const g=check.ground;
      for(let i=0;i<520&&g.mode==='car';i++)check.move(.08);
      if(!g.cruising||g.mode!=='walk'||!g.route?.boarding)throw Error('automatic parking '+g.mode);
      for(let i=0;i<26;i++)check.move(.1);
      check.loadSnapshot(JSON.stringify(check.snapshot()));
      if(check.ground.mode!=='walk'||!check.ground.route?.boarding||!check.ground.route.connection)
        throw Error('pier restore');
    }""")
    key('t')
    assert '换艇前往 锦江 · 成都码头' in p.locator('#mapHint').inner_text()
    key('Escape')
    p.evaluate("""()=>{
      const g=check.ground,scene=g.scene;
      let boarded=false;
      for(let i=0;i<2700&&g.cruising;i++){
        check.move(.08);
        if(g.mode==='ship'){boarded=true;if(g.pace<16)g.travelPace();}
        if(!['walk','ship'].includes(g.mode)||g.scene!==scene)throw Error('unexpected mode '+g.mode);
      }
      if(g.route||!boarded||!g.shore||!g.riverName?.includes('成都码头'))throw Error('destination '+g.mode+' '+g.riverName);
    }""")
    print('PASS driving to quay, automatic parking, saved walkway, boarding and river navigation',flush=True)


def chart_position(p):
    p.set_viewport_size({'width':1344,'height':826})
    # Landing is available from orbit. Surface travel offers navigation instead.
    p.evaluate("check.jump('ocean')")
    key=p.keyboard.press
    at=p.locator
    key('t')
    at('#earthSearch').fill('黄浦江 · 外滩')
    at('#mapLand').click()
    p.evaluate("SB.solar.hour=19.5;check.move(.08)")
    p.wait_for_function("check.ground.shore&&check.ground.mode==='ship'")
    take(p,'bund-night')
    key('t')
    at('#locate').click()
    m=at('#worldMap')
    q=m.bounding_box()
    m.click(position={'x':q['width']/2+144,'y':q['height']/2+83})
    take(p,'berth-map')
    assert '水面选点' in at('#atlasName').inner_text()
    at('#mapBoat').click()
    p.evaluate("""()=>{
     const g=check.ground;
     const pt=g.route.end;
     const start=g.feet.clone();
     const data=[pt.x-start.x,pt.z-start.z,g.route.length,g.route.points.length];
     if(Math.abs(pt.x-start.x-144/.44)>5||Math.abs(pt.z-start.z-83/.44)>5)throw Error('shifted destination '+data);
     g.autopilot();for(let i=0;i<66;i++)check.move(.084);
    }""")
    p.keyboard.down('d')
    p.evaluate('for(let i=0;i<13;i++)check.move(.08)')
    p.keyboard.up('d')
    p.keyboard.down('w')
    p.evaluate('for(let i=0;i<50;i++)check.move(.08)')
    p.keyboard.up('w')
    print('PASS manual override and resume at exact chart position',p.evaluate("""()=>{
     const g=check.ground,G=SB.earthGeo,pt=g.route.end;
     if(g.cruising)throw Error('no override');
     check.loadSnapshot(JSON.stringify(check.snapshot()));
     const a=check.ground;
     if(!a.route||G.distance(pt,a.route.end)>.13)throw Error('changed');
     a.autopilot();for(let i=0;i<900&&a.cruising;i++)check.move(.069);
     if(a.route||G.distance(pt,a.feet)>1)throw Error('no arrival '+G.distance(pt,a.feet));
     return [G.distance(pt,a.feet),a.riverName,a.shore]
    }"""))
    take(p,'selected-water')
    print('PASS port fairways',p.evaluate("""()=>{
     const W=SB.waterways,G=SB.earthGeo;
     const stats=[];
     for(const q of W.quays){
       if(!q.offset)continue;
       const port=W.index.get('water-'+q.port);
       check.landAt(port);
       const g=check.ground;
       const x=q.x-q.ux*q.offset*.64+q.uz*40,z=q.z-q.uz*q.offset*.64-q.ux*40;
       const dest={x,z,name:'江中',water:true};
       if(!W.navigable(x,z))throw Error('target '+q.name);
       for(const target of [dest,port]){
        if(!g.go(target,'water')||G.distance(g.route.end,target)>1)throw Error('route '+q.name);
        g.autopilot();for(let i=0;i<4;i++)g.travelPace();
        for(let j=0;j<1200&&g.cruising;j++)g.walk(check.cam,0,0,0,0,.09);
        if(g.route||G.distance(target,g.feet)>1)throw Error('aborted '+q.name+' '+G.distance(target,g.feet));
       }
       if(!g.shore)throw Error('no way ashore '+q.name);
       stats.push(q.name);
     }
     if(stats.length!==8)throw Error('missing port approach');
     return stats;
    }"""))


def landings(p):
    print(p.evaluate("""()=>{
      const W=SB.waterways, G=SB.earthGeo, scene=new THREE.Scene();
      const nature=SB.earthScenery(scene,SB.earthRoads(),true);
      const offsets=[[0,0],[0,-2.79],[0,2.62],[1.27,.69],[-1.27,.69]];
      let outside=0,small=0;
      for(const p of W.places){
        const a=G.at(p.x,p.z),q=W.closest(p.x,p.z);
        if(!a){nature.refresh(p,0);outside++;}
        if(a&&q?.radius===5)small++;
        for(const [u,v] of offsets){
          const x=p.x+u*Math.cos(q.bearing)+v*Math.sin(q.bearing);
          const z=p.z+v*Math.cos(q.bearing)-u*Math.sin(q.bearing);
          if(!(a?W.localWater(x,z,true):nature.flooded(x,z,true)))throw Error('grounded at '+p.name);
        }
      }
      nature.dispose();
      return ['PASS hull clearance at water markers, open rivers and narrow canals',W.places.length,outside,small];
    }"""),flush=True)


def estuaries(p):
    p.evaluate('check.landAt(SB.earthGeo.project(122.82,31.40))')
    p.keyboard.press('t')
    p.locator('#routeGroup').select_option('水路')
    p.locator('#earthSearch').fill('黄浦江 · 外滩')
    assert p.locator('#mapBoat').inner_text()=='航道导航'
    assert p.locator('#worldMap').get_attribute('data-route')=='water'
    p.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
    take(p,'estuary')
    p.locator('#mapBoat').click()
    assert p.evaluate("check.ground.route?.name==='黄浦江 · 外滩'")
    for lon,lat,title in [
        (122.82,31.40,'黄浦江 · 外滩'),(122.82,31.40,'长江 · 南京港'),
        (119.85,38.15,'黄河 · 济南渡口'),(113.55,21.30,'珠江 · 广州码头'),
        (122.82,31.40,'苏州水巷'),(122.82,31.40,'澄江'),
        (122.82,31.40,'京杭大运河 · 杭州码头')
    ]:
        result=p.evaluate("""([lon,lat,title])=>{
          const W=SB.waterways,G=SB.earthGeo,coast=G.project(lon,lat),port=W.index.get('water-'+title);
          if(!W.sea(coast.x,coast.z)||W.dock(coast,86)?.edge)throw Error('start is not offshore');
          check.landAt(coast);
          const g=check.ground,scene=g.scene;
          const lengths=[];
          for(const goal of [port,coast]){
            if(g.mode!=='ship'||!g.go(goal,'water'))throw Error('no passage '+title);
            lengths.push(Math.round(g.route.length));
            g.autopilot();
            for(let j=0;j<6;j++)g.travelPace();
            for(let i=0;i<12000&&g.cruising;i++)g.walk(check.cam,0,0,0,0,.175);
            if(g.route||g.scene!==scene||g.mode!=='ship'||G.distance(goal,g.feet)>1)
              throw Error('obstructed passage '+[title,lengths.length,g.route?.i,G.distance(goal,g.feet)]);
          }
          return lengths;
        }""",[lon,lat,title])
        print('PASS open sea,',title,'and back',result,flush=True)
    crossings=p.evaluate("""()=>{
      const W=SB.waterways,G=SB.earthGeo,get=n=>W.index.get('water-'+n),lengths=[];
      const south=get('珠江 · 广州码头');
      check.landAt(south);
      const g=check.ground,scene=g.scene;
      for(const goal of [get('黄浦江 · 外滩'),south]){
        if(!g.go(goal,'water'))throw Error('cross-basin planning');
        g.autopilot();lengths.push(Math.round(g.route.length));
        for(let j=0;j<6;j++)g.travelPace();
        for(let i=0;i<18000&&g.cruising;i++)g.walk(check.cam,0,0,0,0,.175);
        if(g.route||g.scene!==scene||G.distance(goal,g.feet)>1)throw Error('coastal obstruction '+goal.name);
      }
      return lengths;
    }""")
    print('PASS Pearl River, open sea, Huangpu and return',crossings,flush=True)


def last_mile(p):
    print(p.evaluate("""()=>{
      const W=SB.waterways,G=SB.earthGeo;
      let longest=0;
      for(const q of W.quays){
        const port=W.index.get('water-'+q.port),edge=port.station?.links[0];
        if(!edge||edge.kind!=='quay')throw Error('missing connection '+q.port);
        const u=Math.min(.38,5/edge.length);
        const pos={x:edge.a.x+edge.dx*u,z:edge.a.z+edge.dz*u};
        check.landAt(pos);
        const g=check.ground,yaw=Math.atan2(-edge.dx,-edge.dz);
        if(!g.change('car',yaw)||!g.go(port,'road',yaw)||!g.route.walkTo)throw Error('no route '+q.port);
        g.autopilot();for(let j=0;j<6;j++)g.travelPace();
        for(let i=0;i<1000&&g.cruising;i++)g.walk(check.cam,0,0,0,0,.13);
        if(G.distance(g.feet,port.station)>.25||!g.change('walk')||!g.route?.boarding)
          throw Error('parking '+q.port);
        for(let i=0;i<260&&g.cruising;i++)g.walk(check.cam,0,0,q.yaw,0,.089);
        if(!g.shore||G.distance(q.walk,g.feet)>.2||!g.change('ship'))throw Error('boarding '+q.port);
        longest=Math.max(longest,edge.length);
      }
      return ['PASS approach roads, parking, walkway and reboarding',W.quays.length,Math.round(longest)];
    }"""),flush=True)


def journeys(p):
    print(p.evaluate("""()=>{
      const W=SB.waterways,G=SB.earthGeo;
      if(W.quays.length<18)throw Error('missing quays');
      for(const q of W.quays){
        check.landAt(W.index.get('water-'+q.port));
        const g=check.ground,tick=(v=0)=>g.walk(check.cam,0,v,q.yaw+Math.PI,0,.084);
        const b=q.boat;
        if(b&&(!g.scene.getObjectByName(q.port)?.userData.rock||g.waterAt(b.x,b.z,true)||
           SB.railNetwork().clearance(b.x,b.z,8,true)))throw Error('moored hull '+q.port);
        if(!g.shore||!g.change('walk'))throw Error('not accessible '+q.port);
        tick();
        const here=g.feet.clone();
        if(!g.shore||!g.change('ship'))throw Error('no mooring '+q.port);
        tick();
        if(!g.change('walk'))throw Error('no exit '+q.port);
        for(let k=0;k<240&&G.distance(here,g.feet)<q.d-q.depth+1;k++)tick(1);
        if(G.distance(here,g.feet)<q.d-q.depth)throw Error('gap at abutment '+q.port+' '+G.distance(here,g.feet));
      }
      return ['PASS every mooring has a visible, walkable shore connection',W.quays.length]
    }"""), flush=True)
    for start,end,limit in [["锦江 · 星落村渡口","长江 · 长江口",8300],["京杭大运河 · 通州码头","京杭大运河 · 杭州码头",5200],["黄河 · 济南渡口","黄河 · 黄河口",1850],["澄江","苏州水巷",2450],["珠江 · 广州码头","漓江 · 桂林码头",2600]]:
        stats=p.evaluate("""([start,end,limit])=>{
          const W=SB.waterways,G=SB.earthGeo,get=s=>W.index.get('water-'+s);
          check.landAt(get(start));
          const g=check.ground,scene=g.scene;
          if(g.mode!=='ship'||!g.go(get(end),'water'))throw Error('no route '+start);
          g.autopilot();for(let i=0;i<6;i++)g.travelPace();
          let under=0,arrows=0,steps=0,length=g.route.length,max=0;
          while(steps++<limit&&g.cruising){
            g.walk(check.cam,0,0,0,0,.18);
            const {x,z}=g.feet;
            if(!g.waterAt(x,z,true))throw Error('left channel '+[x,z]);
            if(!g.waterAt(x,z))under++;
            if(Math.abs(g.guidance()?.turn)>.27)arrows++;
            max=Math.max(max,g.speed);
          }
          if(g.route||g.scene!==scene||G.distance(get(end),g.feet)>1||max<10||!arrows)
            throw Error('failed passage '+[steps,g.route?.i,G.distance(get(end),g.feet),arrows]);
          return [Math.round(length),under,arrows]
        }""",[start,end,limit])
        print('PASS',start,'→',end,stats,'metres, underpasses and turn prompts',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        p=open_scene(b,1360,816)
        p.set_default_timeout(80000)
        maps(p)
        drive_to_boat(p)
        road_connection(p)
        journeys(p)
        estuaries(p)
        last_mile(p)
        landings(p)
        chart_position(p)
        assert not errors,errors[:2]
        b.close()
