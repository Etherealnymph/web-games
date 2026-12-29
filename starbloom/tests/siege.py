"""Commands, touch and victory in the streamed city, without child documents."""
from journey import open_scene, errors, sync_playwright, os


def visit(page, city, win):
    name = page.evaluate("""id=>{
      check.port(id);window.before=check.ground;
      return before.area.name;
    }""",city)
    assert page.evaluate("check.field.name==='siege' && check.field.session.state.phase==='ready'")
    assert page.locator('#playfield').is_visible() and len(page.frames)==1
    if win:
        page.keyboard.press('k')
        page.keyboard.press('3')
        assert page.evaluate('check.field.busy')
        page.keyboard.press('Escape')
        page.keyboard.press('q')
    else:
        page.locator('#playActions [data-cmd="0"]').tap()
        page.locator('#playActions [data-cmd="1"]').tap()
        page.locator('#playActions [data-cmd="3"]').tap()
        assert page.evaluate('check.field.busy')
        page.locator('#playActions [data-cmd="3"]').tap()
    assert page.evaluate("check.field.session.state.phase==='active' && check.ground===before")
    if win:
        result=page.evaluate("""()=>{
          const b=check.field.session.state;
          for(let i=0;i<2250&&b.phase!=='done';i++){
            check.move(.099);
            if(i%33===0)check.field.command(0);
          }
          const snapshot=check.snapshot();
          return [b.phase,b.won,b.capture,snapshot.liberated,snapshot.journal.city0?.wins,check.ground===before];
        }""")
        assert result==['done',True,100,[city],1,True],result
        page.evaluate("""()=>{
          const old=check.snapshot(),saved=JSON.stringify(old);
          delete old.liberated;delete old.journal;
          check.loadSnapshot(JSON.stringify(old));
          if(check.snapshot().liberated.length)throw Error('old save');
          check.loadSnapshot(saved);
        }""")
        page.keyboard.press('t')
        page.locator('#routeGroup').select_option('已攻克')
        assert page.locator('#hits').inner_text().strip()=='1 处'
        assert name in page.locator('#atlasName').inner_text()
        assert '已攻克' in page.locator('#atlasType').inner_text()
        page.locator('#atlasClose').click()
    else:
        page.evaluate("check.board('car')")
        assert page.evaluate("check.ground.mode==='car' && check.ground===before")
    assert not page.locator('iframe').count()
    page.keyboard.press('l')
    assert page.locator('#playfield').is_hidden()
    page.close()
    print('PASS',city,name,'capture and restored atlas' if win else 'touch commands',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
                              args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        for width,height,city,win in [(1280,760,'city0',True),(390,844,'city492',False)]:
            p=open_scene(b,width,height)
            p.set_default_timeout(60000)
            p.evaluate("check.jump('ocean');check.land()")
            visit(p,city,win)
        b.close()
    assert not errors,errors
