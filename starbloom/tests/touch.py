"""Direct manipulation of the map and vehicle controls on phone layouts."""
from journey import open_scene,errors,sync_playwright,os


def touch(browser,w,h):
    p=open_scene(browser,w,h)
    p.set_default_timeout(90000)
    client=p.context.new_cdp_session(p)

    def send(kind,*fingers):
        client.send("Input.dispatchTouchEvent",dict(type=kind,touchPoints=list(fingers)))

    def point(target,x,y,number):
        a=p.locator(target).bounding_box()
        assert a, target
        return dict(x=a['x']+a['width']*x, y=a['y']+a['height']*y,id=number)

    def layout():
        issues=p.evaluate("""()=>{
          const test=document.querySelector('#earthAtlas[open]')?'#earthAtlas button,#routeGroup,#earthSearch':
            '#localActions button,#radar,#vehicleKeys button,#pedals button,#joy,#ui footer button,#playActions button,#playFold,#orbitTools button,#crewKeys button,#launchStatus button';
          const shown=Array.from(document.querySelectorAll(test)).filter(b=>b.offsetWidth>0&&!b.disabled);
          const trouble=[];
          for(const el of shown){
            const r=el.getBoundingClientRect(),center=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
            if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
              !el.contains(center))trouble.push([el.id||el.textContent.trim(),Math.round(r.x),Math.round(r.y),center?.id||center?.className]);
          }
          return trouble;
        }""")
        assert not issues,(w,h,issues)

    p.evaluate("check.jump('ocean')")
    p.locator('#localActions [data-act=earth]').tap()
    p.locator('#worldMap').wait_for()
    layout()
    p.locator('#globalView').tap()
    p.wait_for_function("document.getElementById('globalView').getAttribute('aria-pressed')==='true'")
    initial=float(p.locator('#worldMap').get_attribute('data-zoom'))
    a,b=point('#worldMap',.43,.5,1),point('#worldMap',.57,.5,2)
    send('touchStart',a)
    send('touchStart',a,b)
    send('touchMove',point('#worldMap',.27,.5,1),point('#worldMap',.73,.5,2))
    send('touchEnd')
    p.wait_for_function("z=>Number(document.querySelector('#worldMap').dataset.zoom)>z*2",arg=initial)
    p.locator('#earthSearch').fill('上海虹桥站')
    p.locator('#mapLand').tap()
    p.wait_for_function("check.ground?.area?.id==='rail-delta'")
    layout()
    p.locator('#radar').tap()
    p.locator('#earthSearch').fill('湖州站')
    assert p.locator('#mapTrain').is_visible()
    layout()
    p.locator('#mapDrive').tap()
    p.wait_for_function("check.ground?.mode==='car'")
    layout()
    hold=p.locator('#vehicleKeys [data-act=holdSpeed]')
    hold.tap()
    p.wait_for_function("check.ground.constant>0")
    layout()
    hold.tap()
    p.wait_for_function("!check.ground.constant")
    start=p.evaluate('check.ground.feet.toArray()')
    stick=point('#joy',.5,.52,1)
    send('touchStart',stick)
    send('touchMove',point('#joy',.53,.14,1))
    p.wait_for_function('check.ground.speed>.5')
    p.evaluate('()=>{for(let j=0;j<18;j++)check.move(.08)}')
    send('touchEnd')
    assert p.evaluate('a=>check.ground.feet.distanceTo(new THREE.Vector3(...a))>5',start)
    send('touchStart',point('#pedals [data-hold=Space]',.5,.5,1))
    p.evaluate('()=>{for(let j=0;j<18;j++)check.move(.08)}')
    send('touchEnd')
    assert p.evaluate('check.ground.speed')<.1
    p.locator('#localActions [data-act=plane]').tap()
    p.wait_for_function("check.ground?.mode==='plane'")
    layout()
    send('touchStart',point('#pedals [data-hold=KeyE]',.5,.5,1))
    p.evaluate('()=>{for(let j=0;j<28;j++)check.move(.08)}')
    send('touchEnd')
    assert p.evaluate('check.ground.height')>95
    p.evaluate("check.port('uestc')")
    layout()
    p.locator('#localActions [data-act=tour]').tap()
    p.wait_for_function("check.ground?.mode==='tour'")
    layout()
    p.evaluate("check.port('windward')")
    layout()
    p.locator('#localActions [data-act=trial]').tap()
    layout()
    p.locator('#localActions [data-act=trial]').tap()
    assert p.evaluate('!check.ground.trial')
    for area in ['chip','signal','air-SFO','perilune','front1','forbidden']:
        p.evaluate("area=>check.port(area)",area)
        layout()
        if area=='chip':
            p.locator('#playFold').tap()
            assert p.locator('#playActions').is_hidden()
            p.locator('#playFold').tap()
            p.locator('#localActions [data-act=car]').tap()
            layout()
        if area=='front1':
            p.locator('#playActions [data-cmd="1"]').tap()
        else:
            p.locator('#playActions [data-cmd="0"]').tap()
        p.evaluate('check.move(.08)')
        layout()
        assert p.evaluate("check.field.active&&check.field.session&&document.querySelectorAll('iframe').length===0")
        if area=='chip':assert p.evaluate("check.field.session.state.model.fuse")
    p.locator('#localActions [data-act=launch]').tap()
    p.locator('#touchdown span').wait_for()
    p.touchscreen.tap(round(w*.57),round(h*.49))
    assert p.locator('#touchdown span').inner_text().startswith('已选')
    expected=p.locator('#touchdown span').inner_text().splitlines()[-1].replace('  ',' ')
    p.locator('#localActions [data-act=land]').tap()
    assert expected in p.locator('#coords').inner_text().replace('  ',' '),expected
    p.evaluate("check.port('jiuquan')")
    layout()
    p.locator('#localActions [data-act=observe]').tap()
    p.locator('#launchStatus').wait_for()
    layout()
    p.locator('#launchStatus [data-act=skipLaunch]').tap()
    p.locator('#orbitTools').wait_for()
    layout()
    assert p.evaluate("check.crew?.mode==='approach'&&check.crew.auto")
    p.locator('#crewKeys [data-act=crewView]').tap()
    assert p.evaluate('check.crew.external')
    p.locator('#crewKeys [data-act=crewFree]').tap()
    p.locator('#orbitTools').wait_for(state='hidden')
    p.locator('#localActions [data-act=observe]').tap()
    p.locator('#orbitTools [data-act=nextSat]').tap()
    assert '国际空间站' in p.locator('#satName').inner_text()
    p.locator('#orbitTools [data-act=satNear]').tap()
    p.locator('#orbitTools [data-act=leaveSat]').tap()
    assert p.locator('#orbitTools').is_hidden()
    p.close()
    assert not errors,errors
    print('PASS',w,h,'pinch, globe pin, vehicle inputs, activities, launch and orbit hit testing',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
                                     args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        for width,height in [(390,844),(844,390),(360,640),(740,360)]:
            touch(browser,width,height)
        browser.close()
