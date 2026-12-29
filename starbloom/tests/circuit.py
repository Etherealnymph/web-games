"""Exercise the embedded PCB and uncovered U1 with the actual keyboard and pointer."""
from journey import errors, game, open_scene, os, sync_playwright


def check(p, mobile=False):
    key=p.keyboard.press
    p.evaluate("""()=>{
       check.port('chip');
       const g=check.ground,pcb=g.local.pcb;
       window.prev={g,scene:g.scene,cam:check.cam,pos:g.feet.clone(),pcb};
       if(pcb.kit.banks.length!==16||pcb.kit.io.length!==4)throw Error('die layout');
       if(pcb.fuse.visible)throw Error('fuse must be disconnected');
    }""")
    def photo(name):
        if os.environ.get('STARBLOOM_SHOTS'):
            p.evaluate('''()=>{for(let j=0;j<5;j++)check.move(.06);document.getElementById('notice').hidden=true;}''')
            p.screenshot(path=game/'.work'/('pcb-'+name+('-mobile' if mobile else '')+'.jpg'),quality=93)

    key('3')
    photo('pcb')
    key('i')
    p.wait_for_function("prev.pcb.fuse.visible")
    assert p.evaluate("check.field.session.state.key==='reg'")
    key('3')
    for layer,count in enumerate([11,5]):
        routes=p.evaluate("""([layer,count])=>{
          const f=check.field,view=()=>f.session.state.instrument;
          if(view().layer!==layer)throw Error('wrong layer');
          const seen=new Set();
          for(let j=0;j<count;j++){
            if(!view().route)throw Error('no circuit');
            seen.add(view().route);
            if(!f.command(0))throw Error('cannot change trace');
            check.move(.06);
          }
          f.command(4);
          const start=view().fraction;
          check.move(.06);
          if(start!==view().fraction)throw Error('probe pause');
          f.tick(.08,{fly:1,turn:0,rise:0,yaw:0,pitch:0},false);
          if(start===view().fraction)throw Error('manual control');
          f.command(4);
          return [...seen];
        }""",[layer,count])
        assert len(routes)==count,routes
        print('PASS traces',layer,routes,flush=True)
        key('5')
        photo('layer-'+str(layer))
        key('2')
        photo('follow-'+str(layer))
        key('2')
        key('5')
        if not layer:
            key('1')
    key('3')
    photo('die')
    key('Escape')
    assert p.evaluate('!check.field.busy')
    for i in range(5):
        key('6')
    assert p.evaluate("check.field.session.state.key==='memory'")
    key('3')
    # Project onto the displayed die after the camera has followed the new selection.
    p.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
    photo('memory')
    x,y,index=p.evaluate("""()=>{
       const {pcb,cam,g}=prev;
       const m=check.field.session.state.model,{rows,columns}=SB.games.Circuit.parity(m.cells);
       const j=rows.indexOf(1),i=columns.indexOf(1);
       const pt=pcb.diePoint(4.05+(i-1.5)*.93,-1.22+(j-1.5)*1.063,.52);
       pt.x+=g.area.x;pt.z+=g.area.z;cam.updateMatrixWorld();pt.project(cam);
       return [(1+pt.x)*innerWidth/2,(1-pt.y)*innerHeight/2,j*4+i];
    }""")
    if mobile:
        p.touchscreen.tap(x,y)
    else:
        p.mouse.click(x,y)
    info=p.locator('#playTip').inner_text()
    assert str(index//4+1)+' 行' in info and str(index%4+1)+' 列' in info,(x,y,index,info)
    key('i')
    assert p.evaluate('check.field.session.state.done')
    key('6')
    assert p.evaluate("""()=>!check.field.busy&&check.ground===prev.g&&check.ground.scene===prev.scene&&
          check.ground.feet.distanceTo(prev.pos)<.01&&check.cam===prev.cam&&!prev.pcb.drone.body.visible""")
    signals=p.evaluate("""()=>{
      const f=check.field;
      const act=i=>{if(!f.command(i))throw Error('missing action '+i);check.move(.07);};
      act(0);act(6);
      if(f.session.state.level!==7)throw Error('wrong level');
      act(3);act(3);
      const fixed=[];
      for(const [layer,name] of [[0,'3V3'],[1,'CLK'],[0,'OUT']]){
        const before=f.session.state.key;
        if(f.session.state.instrument.layer!==layer)act(1);
        for(let j=0;j<12&&f.session.state.instrument.route!==name;j++)act(0);
        for(let j=0;j<178&&!f.session.state.instrument.repair;j++)check.move(.069);
        if(f.session.state.instrument.repair!==before)throw Error('no fault on '+name);
        act(5);
        if(f.session.state.model.cuts.includes(before))throw Error('not repaired');
        fixed.push(before);
      }
      if(!f.session.state.done||!f.session.state.read.valid)throw Error('remaining faults');
      act(6);
      return fixed;
    }""")
    assert signals==['supplyTrace','clockTrace','flashTrace'],signals
    print('PASS original fault coordinates and physical probe repairs',signals,flush=True)
    print('PASS on-board repair, heat layer, SRAM cell',index,'touch' if mobile else 'mouse',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
            args=['--enable-unsafe-swiftshader'])
        for width,height in [(1190,762),(390,844)]:
            page=open_scene(browser,width,height)
            page.set_default_timeout(60000)
            check(page,width<900)
            page.close()
        browser.close()
        assert not errors,errors
