"""Exercise the manual web update flow without contacting the live release site."""
from journey import open_scene, errors, sync_playwright, os
from json import dumps

official = 'https://etherealnymph.github.io/web-projects/portal/'


def updates(p):
    requested = []
    release = p.evaluate('SB.release')
    assert release['version'] and release['published']
    current = dict(app='Starbloom', schema=1, web=dict(version=release['version']), published=release['published'])
    manifest = current.copy()
    status = 200

    def serve(route):
        requested.append(route.request.url)
        assert route.request.url == official + 'updates/Starbloom.json'
        route.fulfill(status=status, body=dumps(manifest), content_type='application/json',
                      headers={'Access-Control-Allow-Origin': '*'})

    p.route(official+'**', serve)
    p.evaluate("""()=>{
      check.jump('ocean');check.port('home');check.board('car');
      window.opened=[];window.open=(...args)=>opened.push(args);
    }""")
    p.locator('[data-act=settings]').click()
    saved = p.evaluate("JSON.stringify(check.snapshot())")
    assert p.locator('#sheet .release-info time').inner_text() == release['published']
    assert release['version'] in p.locator('#sheet .release-info').inner_text()
    assert not requested
    button = p.locator('#sheet [data-eth-update]')
    dialog = p.locator('dialog[data-release-check]')
    button.click()
    dialog.get_by_text('已是最新版本', exact=True).wait_for()
    assert len(requested) == 1
    dialog.get_by_text('关闭', exact=True).click()
    assert not p.evaluate('opened.length')

    manifest['web'] = dict(version='2.10.12')
    manifest['published'] = '2026-02-31'
    button.click()
    dialog.get_by_text('暂时无法检查更新', exact=True).wait_for()
    manifest['published'] = '2027-01-04'
    manifest['notes'] = '新增线路与新车站。'
    status = 503
    dialog.get_by_text('重试', exact=True).click()
    dialog.get_by_text('暂时无法检查更新', exact=True).wait_for()
    assert len(requested) == 3 and not p.evaluate('opened.length')
    status = 200
    dialog.get_by_text('重试', exact=True).click()
    dialog.get_by_text('发现新版本 2.10.12', exact=True).wait_for()
    assert not p.evaluate('opened.length')
    assert manifest['notes'] in dialog.inner_text() and manifest['published'] in dialog.inner_text()
    dialog.get_by_text('前往更新', exact=True).click()
    assert p.evaluate('opened') == [[official+'downloads.html','_blank','noopener,noreferrer']]
    assert p.evaluate("JSON.stringify(check.snapshot())") == saved
    p.keyboard.press('Escape')
    p.locator('#sheet').wait_for(state='hidden')
    assert p.evaluate("check.ground.mode") == 'car'
    # Chromium reports the deliberately returned 503 on the network console.
    assert not [e for e in errors if '503' not in e], errors
    print('PASS version/date, manual check, latest, malformed date, offline, retry, opt-in update and preserved journey')


if __name__ == '__main__':
    with sync_playwright() as api:
        browser = api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
                                      args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        updates(open_scene(browser, 1024, 700))
        browser.close()
