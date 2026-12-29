"""Verify the nature layer is a set of ordinary locations on the same Earth."""
from journey import errors, game, open_scene, os, sync_playwright


def landscapes(p):
    key=p.keyboard.press
    el=p.locator
    places=p.evaluate("SB.earthGeo.vistas.map(v=>[v.name,v.terrain])")
    assert len(places)==len({v[1] for v in places})==15
    key('t')
    el('#routeGroup').select_option('自然')
    assert el('#hits').inner_text()=='15 处'
    el('#globalView').click()
    if os.environ.get('STARBLOOM_SHOTS'):
        p.screenshot(path=game/'.work'/'nature-map.jpg',quality=91)
    for i,(name,biome) in enumerate(places):
        if i:
            key('l')
            el('#touchdown span').wait_for()
            key('t')
        el('#earthSearch').fill(name)
        assert el('#atlasName').inner_text()==name,name
        assert '自然' in el('#atlasType').inner_text()
        el('#mapLand').click()
        p.wait_for_function("!!check.ground")
        result=p.evaluate("""i=>{
          const G=SB.earthGeo,g=check.ground,point=G.vistas[i];
          for(let k=0;k<35;k++)check.move(.075);
          if(g.area||check.field.active)throw Error('forced arrival in a district');
          const {x,z}=g.feet;
          let solids=0;
          for(let u=-110;u<110;u+=2)for(let v=-110;v<110;v+=2)
            if(!g.clear(x+u,z+v,.85))solids++;
          return [G.climate(x,z).type,g.mode,G.distance(point,g.feet),g.feet.y,
            g.clear(x,z),solids,document.getElementById('conditions').innerText];
        }""",i)
        water=biome in ('pack','ocean','reef')
        assert result[0]==biome and result[1]==('ship' if water else 'walk'),(name,result)
        assert result[2]<.05 and result[3] is not None and result[4] and name in result[6],(name,result)
        if biome in ('canyon','forest','jungle','taiga','blossom'):
            assert result[5]>0,(name,result)
        if os.environ.get('STARBLOOM_SHOTS'):
            p.evaluate("document.getElementById('notice').hidden=true")
            p.screenshot(path=game/'.work'/('vista-'+biome+'.jpg'),quality=91)
        print('PASS',name,biome,result[1],round(result[2],4),result[5],flush=True)
    # Arrive by air from a polar sea without leaving the ground renderer.
    key('t')
    el('#earthSearch').fill('撒哈拉沙漠')
    el('#mapFly').click()
    flight=p.evaluate("""()=>{
       const g=check.ground,scene=g.scene;
       for(let i=0;i<6;i++)g.travelPace();
       let total=0;
       for(;total<3000&&g.mode==='plane';total++)check.move(.098);
       return [g.mode,SB.earthGeo.vistaAt(g.feet)?.name,scene===check.ground.scene,total];
    }""")
    assert flight[:3]==['walk','撒哈拉沙漠',True] and flight[3]>100,flight
    print('PASS ocean to desert on a continuous flight',flight,flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
            args=['--enable-unsafe-swiftshader'])
        page=open_scene(browser,1120,724)
        page.set_default_timeout(75000)
        landscapes(page)
        browser.close()
        assert not errors,errors
