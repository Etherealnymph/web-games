"""Run the production entry point from a standalone file:// directory.

Do not supply the old siege HTML, any sibling project, or a test bridge. All
navigation and interaction comes from the actual buttons and keys.
"""
from pathlib import Path
import os
import shutil
import tempfile

from journey import errors, game, sync_playwright


def run(browser, root):
    names=['index.html','bloom.css','art/atlas.webp','art/icon.svg','art/icon.png',
           'vendor/three.min.js','vendor/LICENSE.txt']+[f.name for f in game.glob('*.js')]
    if os.environ.get('STARBLOOM_PORTABLE'):
        names=['.work/Starbloom-Earth.html']
    for name in names:
        dest=root/('index.html' if name.endswith('Earth.html') else name)
        dest.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(game/name,dest)
    page=browser.new_page(viewport=dict(width=1320,height=812))
    page.set_default_timeout(70000)
    page.on('pageerror',lambda err:errors.append(err.stack[:350]))
    page.on('console',lambda m:errors.append(m.text[:350]) if m.type=='error' else None)
    allowed={(root/name).as_uri() for name in names}|{(root/'index.html').as_uri()}
    page.on('request',lambda r:errors.append(r.url[:350]) if r.url not in allowed and not r.url.startswith(('data:','blob:')) else None)
    page.on('popup',lambda new:errors.append('popup '+new.url))
    page.on('frameattached',lambda frame:errors.append('subframe '+frame.url))
    page.goto((root/'index.html').as_uri())
    page.locator('#loading').wait_for(state='hidden')
    surface=page.locator('#sky').element_handle()
    locator=page.locator
    key=page.keyboard.press
    shots=os.environ.get('STARBLOOM_SHOTS')

    def check(name):
        assert len(page.frames)==1 and len(page.context.pages)==1
        assert page.url==(root/'index.html').as_uri() and not locator('iframe').count()
        assert surface.evaluate("el=>el===document.getElementById('sky') && el.isConnected")
        if shots:
            locator('#notice').wait_for(state='hidden')
            directory=game/'.work'
            directory.mkdir(exist_ok=True)
            page.screenshot(path=directory/('offline-'+name+'.jpg'),quality=92)
        assert not errors,errors
        print('PASS',name,locator('#conditions').inner_text(),flush=True)

    def land(place):
        if locator('#navigator').is_visible():
            key('Shift+l' if locator('#master').is_visible() else 'l')
            locator('#touchdown span').wait_for()
            key('t')
        locator('#earthSearch').fill(place)
        locator('#mapLand').click()
        locator('#navigator').wait_for()

    assert page.title().startswith('Star Sea')
    assert '欢迎来到我的世界' in locator('#welcome').inner_text()
    packed = bool(os.getenv('STARBLOOM_PORTABLE'))
    assert page.evaluate('!!SB.campusData.hust.detail && !!SB.campusData.zh1z.detail') == packed
    locator('[data-act=earthQuick]').click()
    locator('#globalView').click()
    page.wait_for_function("document.getElementById('globalView').getAttribute('aria-pressed')==='true'")
    size=float(locator('#worldMap').get_attribute('data-zoom'))
    locator('#zoomIn').click()
    page.wait_for_function("k=>Number(document.getElementById('worldMap').dataset.zoom)>1.8*k",arg=size)
    locator('#zoomOut').click()
    page.wait_for_function("document.getElementById('globalView').getAttribute('aria-pressed')==='true'")
    for layer,count in [('铁路',258),('机场',149),('航天',6),('自然',15),('水路',736),('公路',1000),('全部',1733)]:
        locator('#routeGroup').select_option(layer)
        assert locator('#hits').inner_text().split()[0]==str(count),(layer,locator('#hits').inner_text())
    locator('#worldMap').focus()
    page.mouse.move(1,1)
    check('atlas')
    locator('#routeGroup').select_option('全部')
    land('北冰洋浮冰')
    assert '快艇' in locator('#conditions').inner_text()
    check('arctic')
    land('撒哈拉沙漠')
    assert '沙漠' in locator('#conditions').inner_text()
    check('sahara')
    for site, query in [('hust','华中科技大学'),('zh1z','珠海一中')]:
        land(query)
        page.wait_for_function('id=>!!SB.campusData[id].detail',arg=site)
        assert query in locator('#conditions').inner_text()
        check('campus-'+site)
    land('金门大桥南引桥')
    key('f')
    page.keyboard.down('w')
    page.wait_for_function('Number.parseFloat(document.getElementById("speedNow").textContent)>55')
    page.keyboard.up('w')
    key('z')
    hold=locator('#vehicleKeys [data-act=holdSpeed]')
    page.wait_for_function("document.querySelector('[data-act=holdSpeed]').getAttribute('aria-pressed')==='true'")
    assert '定速' in hold.inner_text()
    key('z')
    check('bridge')
    land('锦江 · 星落村渡口')
    assert '快艇' in locator('#conditions').inner_text()
    key('e')
    page.wait_for_function("document.getElementById('conditions').textContent.includes('步行')")
    key('e')
    page.wait_for_function("document.getElementById('conditions').textContent.includes('快艇')")
    key('t')
    locator('#routeGroup').select_option('水路')
    locator('#earthSearch').fill('成都码头')
    assert locator('#worldMap').get_attribute('data-route')=='water'
    locator('#mapBoat').click()
    key('r')
    page.wait_for_function("!document.getElementById('turns').hidden && Number.parseFloat(document.getElementById('speedNow').textContent)>3")
    check('river')
    land('上海虹桥站')
    key('e')
    page.wait_for_function("document.querySelector('#playTitle').textContent.includes('站台')")
    key('g')
    key('g')
    locator('#master').wait_for()
    key('a')
    assert '列车' in locator('#playTitle').inner_text()
    check('rail')
    land('JFK')
    key('x')
    page.wait_for_function("document.getElementById('conditions').textContent.includes('跑道待飞')")
    check('runway')
    key('x')
    land('酒泉卫星发射中心')
    key('u')
    locator('#launchStatus').wait_for()
    check('launch')
    key('Escape')
    locator('#launchStatus').wait_for(state='hidden')
    key('l')
    locator('#touchdown span').wait_for()
    key('u')
    locator('#orbitTools').wait_for()
    assert '天宫' in locator('#satName').inner_text()
    locator('[data-act=nextSat]').click()
    assert '国际空间站' in locator('#satName').inner_text()
    check('space')
    key('Escape')
    key('t')
    land('松岬回旋')
    key('y')
    assert locator('#localActions [data-act=trial]').inner_text()=='退出计时'
    check('gates')
    key('y')
    land('拉萨市')
    check('lhasa')
    land('哈尔滨市')
    check('harbin')
    land('苏州市')
    check('suzhou')
    key('k')
    key('3')
    page.wait_for_function("document.getElementById('playValue').textContent.endsWith(' s')")
    check('siege')
    key('Escape')
    land('芯片漫游')
    locator('#playActions [data-cmd="0"]').click()
    assert '3.30' in locator('#playTip').inner_text()
    check('chip')
    key('3')
    key('4')
    key('3')
    assert '片内巡线' in locator('#playTitle').inner_text()
    key('2')
    check('circuit')
    key('Escape')
    land('晶圆工坊')
    key('i')
    check('wafer')
    key('Escape')
    land('千里江山图')
    key('e')
    check('cloud')
    key('e')
    land('紫禁城')
    assert '工坊' in locator('#playTitle').inner_text()
    key('i')
    assert '1 / 32' in locator('#playTip').inner_text()
    check('palace')
    land('落日峡湾')
    key('i')
    page.wait_for_function("document.getElementById('playTitle').textContent.includes('第')")
    check('regatta')
    land('富士山')
    check('fuji')
    land('翡翠群岛')
    key('i')
    check('isles')
    print('PASS',len(names),'standalone assets, one document and original canvas',flush=True)
    page.close()


if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
            args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        run(b,Path(tmp))
        b.close()
        assert not errors,errors
