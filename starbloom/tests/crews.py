"""Take both spacecraft into orbit with actual keys, inspect the station and come home."""
from journey import sync_playwright, open_scene, errors, os


def advance(page, seconds):
    page.evaluate("""seconds=>{
      for(let i=0;i<Math.round(10*seconds);i++)check.move(.1);
    }""", seconds)


def fly(page, key, seconds):
    page.keyboard.down(key)
    advance(page, seconds)
    page.keyboard.up(key)


def passages(p):
    print(p.evaluate("""()=>{
      const plan=check.crew.plan,places=[...plan.stations,plan.home];
      let checks=0;
      function trace(x,y,z){
        if(!plan.free(x,y,z))return;
        for(const goal of places){
          const start=new THREE.Vector3(x,y,z),v=start.clone();
          for(const point of plan.path(start,goal)){
            const steps=Math.max(1,Math.ceil(point.distanceTo(start)/.061));
            for(let i=1;i<=steps;i++){
              v.lerpVectors(start,point,i/steps);
              if(!plan.free(v.x,v.y,v.z))throw Error('rack collision '+[x,y,z,goal.name,v.toArray()]);
            }
            start.copy(point);
          }
          if(Math.hypot(goal.x-v.x,goal.z-v.z)>.002)throw Error('missed '+goal.name);
          checks++;
        }
      }
      for(let z=-.64;z<plan.end;z+=.26)for(const x of [-.73,-.45,0,.47,.73])trace(x,-.41,z);
      for(const n of plan.nodes)for(let x=-n.right;x<n.left;x+=.29)
        for(const dz of [-.723,-.47,0,.58,.723])trace(x,.49,n.z+dz);
      return ['PASS unobstructed cabin paths',checks];
    }"""),flush=True)


def cruise(p, pad, mission, count):
    p.evaluate("k=>{config.motion=false;check.port(k)}", pad)
    scene_count=p.evaluate("check.scene.children.length")
    p.keyboard.press('u')
    assert p.evaluate('check.countdown.capsule.inside')
    p.locator('[data-act=launchView]').click()
    assert p.evaluate('check.countdown.pad.rocket.root.visible')
    p.keyboard.press('v')
    advance(p, 5)
    assert p.evaluate("""()=>{
      const a=check.countdown,p=a.capsule.cabin.stage;
      window.ascentCabin=p;
      return !a.pad.rocket.root.visible&&p.parent===check.ground.scene&&p.position.distanceTo(check.cam.position)<.01;
    }""")
    p.locator('[data-act=skipLaunch]').click()
    assert p.evaluate("""()=>check.crew?.mode==='approach'&&check.crew.root===ascentCabin.parent&&
      check.crew.root.parent.parent.name==='Earth orbit'&&!check.ground&&check.crew.auto""")
    assert mission in p.locator('#satName').inner_text()
    p.keyboard.press('v')
    assert p.evaluate('check.crew.external')
    p.keyboard.press('v')
    assert not p.evaluate('check.crew.external')
    if pad=='rift':
        p.locator('[data-act=crewBrake]').tap()
        assert p.evaluate('!check.crew.auto&&check.crew.speed.length()<.001')
        p.locator('[data-act=crewCentre]').tap()
        p.locator('[data-act=crewMain]').tap()
        assert p.evaluate('check.crew.auto')
    if pad=='jiuquan':
        p.keyboard.press('r')
        assert not p.evaluate('check.crew.auto')
        a=p.evaluate('check.crew.craft.x')
        fly(p,'a',1.9)
        assert p.evaluate('check.crew.craft.x')>a+1.8
        fly(p,'q',1)
        assert p.evaluate('check.crew.craft.y')<-.8
        fly(p,'w',28)
        assert p.evaluate("""()=>check.crew.mode==='approach'&&check.crew.craft.z<-.64&&
                Math.hypot(check.crew.craft.x,check.crew.craft.y)>1"""), 'missed capture envelope'
        p.keyboard.press('Space')
        assert p.evaluate('check.crew.speed.length()')<.001
        p.keyboard.press('r')
        advance(p, 3.7)
    advance(p, 39)
    assert p.evaluate("check.crew.mode==='docked'&&check.crew.craft.length()<.0001")
    print('PASS',mission,'automatic docking and cockpit continuity',flush=True)
    p.keyboard.press('i')
    assert p.evaluate("check.crew.mode==='enter'")
    assert p.evaluate("""()=>{
      const a=check.crew;
      let prev=a.eye.position.clone();
      for(let i=0;i<37;i++){
        check.move(.1);
        if(a.eye.position.distanceTo(prev)>.38)throw Error('hatch jump');
        prev.copy(a.eye.position);
      }
      return a.mode==='inside'&&a.plan.stations.length>3;
    }""")
    assert p.locator('#crewDeck').is_visible()
    passages(p)
    z=p.evaluate('check.crew.person.z')
    fly(p,'w',1.4)
    assert p.evaluate('check.crew.person.z')>z+2
    fly(p,'d',1)
    fly(p,'e',1)
    p.keyboard.press('Space')
    assert p.evaluate("""()=>{const a=check.crew;return a.plan.free(...a.person.toArray())&&a.person.y<=.51}""")
    for i in range(count):
        if not i:
            # The plan is a real navigation surface, including on a touch viewport.
            slot=p.locator('#crewDeck').bounding_box()
            x,y=(35,80) if pad=='jiuquan' else (133,207)
            h=p.locator('#crewDeck').evaluate('(c)=>c.height/2')
            p.mouse.click(slot['x']+slot['width']*x/190,slot['y']+slot['height']*y/h)
        else:
            p.locator('[data-act=crewNext]').click()
        assert p.evaluate("""i=>{
          const a=check.crew;
          for(let j=0;j<290&&a.route;j++){
            const prev=a.person.clone();
            check.move(.1);
            if(!a.plan.free(...a.person.toArray())||prev.distanceTo(a.person)>.49)
              throw Error('invalid path '+a.person.toArray());
          }
          check.move(.1);
          return a.near===a.plan.stations[i]&&a.mode==='inside';
        }""",i), (pad,i)
        p.keyboard.press('i')
        advance(p, 2.7)
        assert p.evaluate('check.crew.done')==(1<<(i+1))-1
    link=p.locator('[data-act=downlink]')
    assert link.is_visible() and '地球图' in link.inner_text()
    # Read the track used by the real T command without changing game time.
    p.evaluate("""()=>{
      const original=SB.openEarthMap;
      SB.openEarthMap=state=>{
        const {orbit,current}=state,G=SB.earthGeo;
        if(!state.crewed||!orbit||orbit.current!==current||orbit.points.length!==241||
            !Number.isFinite(orbit.bearing))throw Error('missing orbital map');
        const a=check.crew.root.parent;
        const up=a.position.clone().normalize();
        const t=check.clocks()[0],earth=check.systems.items.find(o=>o.id==='ocean');
        if(G.range(current,G.fromOrbit(up,t*earth.spin))>.05)throw Error('wrong ground position');
        for(let i=1;i<orbit.points.length;i++)
          if(G.range(orbit.points[i],orbit.points[i-1])>300000)throw Error('trajectory split');
        original(state);SB.openEarthMap=original;
      };
    }""")
    if pad=='rift':
        link.tap()
    else:
        p.keyboard.press('t')
    assert p.locator('#earthAtlas').is_visible()
    assert mission in p.locator('#atlasType').inner_text()
    assert '离站' in p.locator('#mapLand').inner_text()
    p.locator('#globalView').click()
    p.keyboard.press('Escape')
    assert p.evaluate("check.crew.mode==='inside'&&check.crew.near.window")
    p.evaluate("""()=>{
      const s=check.snapshot();
      if(!SB.validCrew(s.crew))throw Error('invalid crew save');
      check.loadSnapshot(JSON.stringify(s));
      if(check.crew.mode!=='inside'||check.crew.done!==s.crew.done||
          check.crew.person.distanceTo(new THREE.Vector3().fromArray(s.crew.person))>.002)throw Error('crew restore');
      for(const change of [{track:3},{person:[0,52,0]},{craft:[0,1,999]},{done:-2},{mode:'xyz'}]){
        try{SB.readJourney(JSON.stringify({...s,crew:{...s.crew,...change}}),check.systems);}
        catch{continue;}
        throw Error('bad crew data accepted');
      }
    }""")
    p.keyboard.press('f')
    advance(p, 28)
    assert p.evaluate("check.crew.mode==='docked'")
    p.keyboard.press('x')
    advance(p, 8.9)
    assert p.evaluate("check.crew.mode==='approach'&&check.crew.craft.z< -18&&!check.crew.auto")
    fly(p,'w',29)
    assert p.evaluate("check.crew.mode==='docked'&&!check.crew.auto"), 'manual docking'
    p.locator('[data-act=crewExit]').click()
    assert p.evaluate("check.ground.area.id")==pad
    log=p.evaluate("""pad=>{
      const s=structuredClone(check.snapshot()),log=s.journal[pad];
      SB.readJourney(JSON.stringify(s),check.systems);
      for(const trial of [{manualDocks:3},{dockings:-1},{inspection:32}]){
        s.journal[pad]={...log,...trial};
        try{SB.readJourney(JSON.stringify(s),check.systems);}
        catch{continue;}
        throw Error('invalid docking log accepted');
      }
      return log;
    }""",pad)
    assert log['dockings']==2 and log['manualDocks']==1 and log['inspection']==(1<<count)-1,log
    p.keyboard.press('t')
    p.locator('#earthSearch').fill('酒泉卫星发射中心' if pad=='jiuquan' else '39A')
    p.wait_for_function("document.getElementById('atlasDetail').textContent.includes('对接 2 次')")
    shown=p.locator('#atlasDetail').text_content()
    assert f'巡检 {count} / {count}' in shown,shown
    p.keyboard.press('Escape')
    assert p.evaluate("!check.crew&&check.cam.near===.052&&check.scene.children.length")<=scene_count+2
    assert p.locator('#orbitTools').is_hidden() and p.locator('#crewKeys').is_hidden()
    print('PASS',mission,count,'stations, save, departure, manual docking, landing',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.getenv('BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        for site,station,count,w,h in [('jiuquan','天宫',4,1200,725),('rift','国际空间站',5,390,844)]:
            p=open_scene(b,w,h)
            p.set_default_timeout(65000)
            p.evaluate("check.jump('ocean')")
            cruise(p,site,station,count)
            p.close()
        b.close()
    assert not errors,errors
