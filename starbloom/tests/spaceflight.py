"""Visit the launch network, watch the pads animate, and inspect the five satellites."""
from journey import sync_playwright, open_scene, errors, os


def orbit(p):
    p.evaluate("check.jump('ocean')")
    p.keyboard.press('u')
    p.wait_for_selector('#orbitTools')
    print(p.evaluate("""()=>{
      const hub=check.scene.getObjectByName('Earth orbit');
      const parts=hub.children.filter(o=>o.isGroup);
      if(parts.length!==5)throw Error('orbital models missing');
      const positions=parts.map(o=>o.position.clone());
      const sizes=parts.map(o=>new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).length());
      for(let i=0;i<45;i++)check.move(.05);
      const aim=new THREE.Vector3();
      for(const [j,node] of parts.entries()){
        if(node.position.distanceTo(positions[j])<2||Math.abs(node.position.length()-positions[j].length())>.0001)
          throw Error('bad orbit '+node.name);
        if(!Number.isFinite(sizes[j])||sizes[j]<1.5)throw Error('model bounds '+node.name);
        if(!j){
          node.getWorldPosition(aim);aim.sub(check.cam.position).normalize();
          if(check.cam.getWorldDirection(new THREE.Vector3()).dot(aim)<.999)throw Error('lost target');
        }
      }
      return ['PASS five independent orbits with follow camera',sizes.map(x=>x.toFixed(1))];
    }"""),flush=True)
    current=p.locator('#satName')
    for text in ['天宫','国际空间站','哈勃','哨兵二号','北斗']:
        assert text in current.inner_text(),current.inner_text()
        p.locator('[data-act=nextSat]').click()
    distance="""()=>check.scene.getObjectByName('中国空间站 · 天宫').getWorldPosition(new THREE.Vector3()).distanceTo(check.cam.position)"""
    d=p.evaluate(distance)
    p.locator('[data-act=satNear]').click()
    p.evaluate('check.move(.01)')
    assert p.evaluate(distance)<d*.9
    p.mouse.move(500,380)
    p.mouse.down()
    p.mouse.move(695,425,steps=4)
    p.mouse.up()
    p.mouse.wheel(0,540)
    p.evaluate('check.move(.03)')
    assert p.evaluate(distance)>d
    p.keyboard.press('Escape')
    assert p.locator('#orbitTools').is_hidden()
    p.keyboard.press('t')
    p.locator('#earthSearch').fill('酒泉卫星发射中心')
    p.locator('#mapLand').click()
    p.wait_for_function("check.ground?.area?.id==='jiuquan'")
    assert p.locator('[data-act=observe]').is_visible()
    p.locator('[data-act=observe]').click()
    assert p.locator('#launchStatus').is_visible()
    p.keyboard.press('Escape')
    assert p.locator('#launchStatus').is_hidden()
    print('PASS selection, zoom, orbital descent to Jiuquan and abort',flush=True)


def launches(p):
    for i,(place,arrival) in enumerate([('jiuquan','天宫'),('perilune','天宫'),('rift','国际空间站'),
                                        ('artemis','moon'),('xichang','北斗'),('kourou','哨兵二号')]):
        p.evaluate("id=>{check.port(id);check.move(0)}",place)
        assert p.evaluate("""()=>{
          const g=check.ground,p=g.area;
          const route=SB.earthRoads().route(SB.earthIndex.get('home').gate,p);
          return !!(g.local.launchpad&&p.launch&&g.mode==='walk'&&route.length>300);
        }"""),place
        p.keyboard.press('u')
        assert p.locator('#launchStatus').is_visible(),place
        out=p.evaluate("""()=>{
          const g=check.ground,rocket=g.local.launchpad.rocket;
          if(g.local.flightCourse?.visible)throw Error('trial ring in launch view');
          const initial=rocket.root.position.y;
          for(let i=0;i<70;i++)check.move(.1);
          const rise=rocket.root.position.y-initial;
          if(rise<17||g!==check.ground)throw Error('no liftoff '+rise);
          for(let i=0;i<42;i++)check.move(.1);
          if(rocket.boosters.some(a=>Math.abs(a.mesh.position.y)<1))throw Error('synchronised boosters');
          return [g.area.name,g.local.launchpad.vehicle,rocket.boosters.length,Math.round(rocket.root.position.y)];
        }""")
        if not i:
            p.evaluate("()=>{for(let i=0;i<46;i++)check.move(.1)}")
        else:
            p.locator('[data-act=skipLaunch]').click()
        assert p.evaluate("()=>!check.ground&&!document.querySelector('iframe')")
        if arrival=='moon':
            assert p.evaluate("check.systems.closest(check.pos).body.id")==arrival
            assert p.locator('#orbitTools').is_hidden()
        else:
            assert p.locator('#orbitTools').is_visible() and arrival in p.locator('#satName').inner_text()
        print('PASS',out,arrival,flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.getenv('BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        p=open_scene(b,1040,700)
        orbit(p)
        launches(p)
        assert not errors,errors
        b.close()
