"""Test the actual visible sphere and map with browser pointer and keyboard events."""
from journey import open_scene, errors, sync_playwright, os, game


def landings(p, shots=False):
    p.evaluate("check.jump('ocean')")
    p.keyboard.press('g')
    assert p.evaluate("check.anchor?.id==='ocean'")
    assert p.evaluate("""()=>{
      const o=check.anchor,G=SB.earthGeo,s=SB.solar,old=s.utc;
      try{
        for(const hour of [0,6,12,15.75,22.99]){
          s.utc=hour;check.move(0);
          const sun=o.sphere.material.uniforms.sunDir.value;
          for(const lon of [-179.9,-91,0,72,114,179.9]){
            const at=G.project(lon,0);
            const expected=-Math.cos((hour+lon/15)*Math.PI/12);
            const actual=G.toOrbit(at,o.spin*check.clocks()[0]).dot(sun);
            if(Math.abs(actual-expected)>1e-6)return false;
          }
        }
        return true;
      }finally{s.utc=old;check.move(0)}
    }"""), 'daylight differs between orbit and the street'
    points=[]
    for lon,lat in [(95,33),(132.4,36.1),(111.1,44.1),(115,9)]:
        result=p.evaluate("""([lon,lat])=>{
          const {cam,systems}=check,o=systems.items.find(o=>o.id==='ocean');
          const at=SB.earthGeo.project(lon,lat),q=SB.earthGeo.toOrbit(at,check.clocks()[0]*o.spin);
          const v=q.multiplyScalar(o.g.scale.x).add(o.g.position).project(cam);
          return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];
        }""",[lon,lat])
        p.mouse.click(*result)
        p.wait_for_function("document.querySelector('#touchdown span').textContent.startsWith('已选')")
        if shots:
            p.screenshot(path=game/'.work'/('globe-'+str(lon)+'.jpg'),quality=92)
        p.evaluate("()=>{for(let j=0;j<15;j++)check.move(.075)}")
        mark=p.locator('#touchdown span').inner_text()
        p.keyboard.press('l')
        p.wait_for_function("!!check.ground")
        a=p.evaluate("""([lon,lat])=>{
          const G=SB.earthGeo,g=check.ground;
          if(SB.solar.text!==SB.solar.timeAt(g.feet))throw Error('wrong solar time');
          return [G.distance(g.feet,G.project(lon,lat)),G.describe(g.feet),g.mode];
        }""",[lon,lat])
        assert a[0]<1,(a,mark,result)
        points.append(a)
        print('PASS sphere pin',lon,lat,a,flush=True)
        if shots:
            p.evaluate("document.getElementById('notice').hidden=true")
            p.wait_for_timeout(700)
            p.screenshot(path=game/'.work'/('terrain-'+str(lon)+'.png'))
        p.keyboard.press('l')
        p.wait_for_function("!check.ground")
        assert p.evaluate("document.getElementById('touchdown').hidden===false")
        p.wait_for_function("check.anchor && Math.abs(check.pos.distanceTo(check.anchor.world) - 1.8*check.anchor.radius) < 1e-8")
        assert p.evaluate("""([lon,lat])=>{
          const {anchor:o,pos}=check,G=SB.earthGeo;
          const at=G.fromOrbit(pos.clone().sub(o.world).normalize(),o.spin*check.clocks()[0]);
          return G.distance(at,G.project(lon,lat))<1;
        }""",[lon,lat]), 'ascent changed the landing location'
    assert len({a[1] for a in points})==4 and sum(a[2]=='ship' for a in points)==2,points
    # Hold through multiple animation frames. The magnification at
    # contact, not the later zoom level on release, defines the pin.
    p.evaluate("""()=>{
      check.landAt(SB.earthGeo.project(95,33));
      document.querySelector('[data-act="launch"]').click();
      check.move(.15);
      const canvas=document.getElementById('sky');
      canvas.addEventListener('pointerdown',e=>{
        const {anchor:o,cam}=check;
        const r=new THREE.Raycaster();
        r.setFromCamera(new THREE.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),cam);
        const v=r.ray.intersectSphere(new THREE.Sphere(o.g.position,o.g.scale.x),new THREE.Vector3());
        window.expectedPin=SB.earthGeo.fromOrbit(v.sub(o.g.position).normalize(),check.clocks()[0]*o.spin);
        window.climbRadius=check.pos.distanceTo(o.world)/o.radius;
      },{capture:true,once:true});
    }""")
    p.mouse.move(.56*p.viewport_size['width'],.45*p.viewport_size['height'])
    p.mouse.down()
    p.evaluate("for(let j=0;j<15;j++)check.move(.085)")
    p.mouse.up()
    p.keyboard.press('l')
    gap=p.evaluate("[climbRadius,SB.earthGeo.distance(check.ground.feet,expectedPin)]")
    assert 1.17<gap[0]<1.8 and gap[1]<1,gap
    print('PASS held click on rising globe',gap,flush=True)
    p.keyboard.press('l')
    p.wait_for_function("check.anchor && Math.abs(check.pos.distanceTo(check.anchor.world) - 1.8*check.anchor.radius) < 1e-8")
    # Dragging to aim should actually move the subpoint instead of rotating only the view.
    before=p.evaluate("document.getElementById('coords').textContent")
    p.mouse.move(430,333)
    p.mouse.down()
    p.mouse.move(548,308,steps=5)
    p.mouse.up()
    p.evaluate("()=>{for(let i=0;i<15;i++)check.move(.07)}")
    assert before!=p.evaluate("document.getElementById('coords').textContent")
    # Drag across more than a hemisphere, including the date line, without
    # letting go of the planet or drifting back to the first tab's village.
    for _ in range(4):
        p.mouse.move(720,351)
        p.mouse.down()
        p.mouse.move(215,351,steps=4)
        p.mouse.up()
        p.evaluate("check.move(.08)")
        assert p.locator('#touchdown span').inner_text().startswith('落点')
        assert p.evaluate("""()=>{
          const {cam,systems}=check,o=systems.items.find(o=>o.id==='ocean');
          const v=o.g.position.clone().project(cam);
          return Math.hypot(v.x,v.y)<.0001;
        }""")
    aimed=p.evaluate("""()=>{
        const {pos,systems}=check,o=systems.items.find(o=>o.id==='ocean');
        return SB.earthGeo.fromOrbit(pos.clone().sub(o.world).normalize(),o.spin*check.clocks()[0]);
    }""")
    p.locator('[data-act=land]').click()
    p.wait_for_function('!!check.ground')
    assert p.evaluate("pt=>SB.earthGeo.distance(check.ground.feet,pt)<20",aimed)
    where=p.evaluate("""()=>{const {x,z}=check.ground.feet;check.jump('moon');check.jump('ocean');
      for(let j=0;j<8;j++)check.move(.08);return {x,z}}""")
    p.keyboard.press('l')
    p.wait_for_function('!!check.ground')
    assert p.evaluate("pt=>SB.earthGeo.distance(check.ground.feet,pt)<1",where)
    print('PASS orbital rotation, last Earth location after a lunar visit',where,flush=True)
    regions=set()
    for x,z in [(12,22),(-112,37),(-52,-4),(48,-79),(21,62),(142,39),(86,34),(-160,-10),(121,33)]:
        point=p.evaluate("""([u,v])=>{
          const G=SB.earthGeo,pt=G.project(u,v);
          check.landAt(pt);
          const g=check.ground;
          return [G.climate(pt.x,pt.z).type,G.distance(pt,g.feet),g.mode,g.feet.y];
        }""",[x,z])
        assert point[1]<21 and point[3] is not None,point
        regions.add(point[0])
        if shots:
            p.evaluate("document.getElementById('notice').hidden=true")
            p.wait_for_timeout(600)
            p.screenshot(path=game/'.work'/('terrain-'+point[0]+'.jpg'),quality=86)
    assert len(regions)>=8,regions
    print('PASS drag to aim and diverse landforms',regions,flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        p=open_scene(browser,1110,722)
        p.set_default_timeout(50000)
        landings(p, bool(os.environ.get('STARBLOOM_SHOTS')))
        assert not errors,errors
        browser.close()
