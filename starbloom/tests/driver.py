"""The embedded desk, keyboard and touch must operate the original RailVista.Trip."""
from journey import sync_playwright,open_scene,errors,os,game

def trial(browser,width,height):
    p=open_scene(browser,width,height)
    p.set_default_timeout(85000)
    p.on('pageerror',lambda e:print('Page error',e.stack[:500],flush=True))
    p.evaluate("check.jump('ocean');check.port('rail-delta');SB.solar.hour=10.4;check.move(0)")
    def q(expr):
        return p.evaluate("()=>{const g=check.ground,t=g.railway?.trip;return "+expr+"}")
    def snap(tag):
        if os.environ.get('STARBLOOM_SHOTS'):
            p.evaluate("document.querySelector('#notice').hidden=true")
            p.locator('.viewHandover').wait_for(state='detached')
            p.screenshot(path=game/'.work'/('desk-'+str(width)+'-'+tag+'.jpg'),quality=92)
    k=p.keyboard.press
    k('e')
    assert p.evaluate("check.ground.mode==='walk'&&check.passage()>40")
    master=p.locator('#master')
    master.wait_for()
    assert q("t instanceof SB.railVista().Rail.Trip&&g.railway.detail.train instanceof SB.railVista().RollingStock.Train")
    assert p.locator('#panelKeys [data-panel]').count()>=16
    assert p.locator('#panelKeys button').first.evaluate("el=>getComputedStyle(el).backdropFilter==='none'")
    p.locator('#passBy').wait_for()
    assert '上海松江站' in p.locator('#passBy').inner_text() and '不停靠' in p.locator('#passBy').inner_text()
    snap('depart')
    assert p.locator('#routeChart').get_attribute('aria-keyshortcuts')=='L'
    assert not q('g.railway.dispatch.stops(t.next)')
    k('n')
    assert q('g.railway.dispatch.stops(t.next)')
    k('l')
    current=p.locator('#railRows button').first
    assert current.get_attribute('aria-pressed')=='true'
    snap('calls')
    if width<700:current.tap()
    else:current.click()
    assert not q('g.railway.dispatch.stops(t.next)')
    assert current.get_attribute('aria-pressed')=='false'
    k('Escape')
    k('/')
    assert '按 N 预约' in p.locator('#railRows').inner_text()
    k('Escape')
    k('w')
    assert q("!t.auto&&!t.open&&t.effort>0")
    k('w')
    n=q('t.effort')
    k('s')
    assert q('t.effort')==n-1
    k('x')
    assert q('t.effort')==0
    k('v')
    assert q('t.effort')==-8
    k('b')
    assert q('t.emergency')
    k('b')
    assert not q('t.emergency')
    k('a')
    assert q('t.auto&&g.cruising')
    k('F2')
    p.locator('#assistance').wait_for()
    p.locator('#assistance [data-preset="1"]').click()
    assert q('t.cruise===Math.round(t.limit*.68)')
    snap('aid')
    k('Escape')
    box=master.bounding_box()
    p.mouse.move(box['x']+.4*box['width'],box['y']+.48*box['height'])
    p.mouse.down()
    p.mouse.move(box['x']+.4*box['width'],box['y']+3,steps=4)
    p.mouse.up()
    assert q('!t.auto&&!g.cruising&&t.effort===8'),q('[t.auto,t.effort,g.cruising]')
    k('2')
    p.wait_for_function("check.ground.railway.detail.view.effective===1")
    snap('cab')
    k('p')
    pos=q('t.d')
    p.wait_for_timeout(210)
    assert q('t.d')==pos
    k('p')
    j=p.locator('#panelKeys [data-panel=desk]')
    if width<700:j.tap()
    else:j.click()
    p.locator('#panelKeys [data-panel=wipers]').click()
    assert q('t.wipeMode')!=0
    k('j')
    k('Backquote')
    p.locator('#viewGrid button').nth(5).click()
    p.wait_for_function("check.ground.railway.detail.view.effective===5")
    snap('above')
    k('r')
    p.locator('#earthAtlas').wait_for()
    k('Escape')
    k('l')
    assert p.locator('#railRows .current').count()==1
    # Advancing the original lever must update the still-open timetable.
    label='#railRows .current + div span'
    before=p.locator(label).inner_text()
    p.evaluate("()=>{for(let i=0;i<540;i++)check.move(.1)}")
    p.wait_for_function("([s,b])=>document.querySelector(s)?.textContent!==b",arg=[label,before])
    assert p.locator(label).inner_text()!=before
    k('Escape')
    k('c')
    k('a')
    for _ in range(3):k('g')
    assert q("g.railway.rate===8")
    for _ in range(4):k('g')
    assert q("g.railway.rate===1024")
    p.evaluate("()=>{for(let i=0;i<2800&&check.ground.cruising;i++)check.move(.1)}")
    assert q('g.station&&g.railway.ended')
    k('e')
    p.locator('#cabInputs').wait_for(state='hidden')
    assert q("g.mode==='walk'")
    print('PASS original RailVista stand, lever, power, brakes, cameras, adviser, hours, platform exit',width,height,flush=True)
    p.close()

if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        trial(browser,1320,820)
        trial(browser,403,804)
        browser.close()
        assert not errors,errors
