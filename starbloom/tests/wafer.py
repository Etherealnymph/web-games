"""Run the four local WaferLab routes on Earth with the actual process equipment."""
from journey import game, open_scene, errors, os, sync_playwright


def routes(p):
    p.evaluate("check.jump('ocean');check.port('wafer')")
    for j,kind in enumerate(['hemt','mos','fin','gaa']):
        if j:
            p.evaluate('check.field.command(1);check.move(.07)')
        result=p.evaluate("""id=>{
          const f=check.field,g=check.ground,state=()=>f.session.state;
          const room=state().room,at=()=>state().n;
          if(room.state.family!==id)throw Error('missing family '+id);
          if(!f.command(1))throw Error('observer command');
          const stops=new Set(),stages=new Set();
          let seenBoth=false,wasPaused=false,time=0,invalid=0;
          let prev=g.feet.clone(),largest=0;
          for(let i=0;i<12000&&at().key!=='done';i++){
            check.move(.098);time+=.098;
            if(!f.active||!state().auto&&at().key!=='done')throw Error('stopped at '+at().key+' '+document.getElementById('notice').textContent);
            if(!wasPaused&&state().working&&at().key==='stock'){
              f.command(2);const running=state().working;
              check.move(.091);if(!state().working||room.state.power.main||!running)throw Error('power');
              f.command(2);f.command(0);if(!state().hold)throw Error('pause');
              f.command(0);wasPaused=true;
            }
            const dist=prev.distanceTo(g.feet);prev.copy(g.feet);largest=Math.max(largest,dist);
            const sample=g.local.floor(g.feet.x-g.area.x,g.feet.z-g.area.z,.28);
            if(sample===null)invalid++;
            const q=at().index;
            stages.add(q);
            if(state().working)stops.add(q);
            if(at().key==='probe'&&state().tab===1)seenBoth=true;
          }
          const v=state();
          return [at().key,stages.size,room.journey.length,stops.size,seenBoth,wasPaused,
                  v.answer?.points,v.cost,Math.round(time),largest,invalid,g===check.ground,
                  check.snapshot().journal.wafer?.wins,room.curves(0).length,room.curves(1)[0].length];
        }""",kind)
        print(kind,result,flush=True)
        assert result[0]=='done' and result[1]==result[2] and result[3]==result[2]-5
        assert all(result[4:6]) and result[7]>0 and result[9]<=1.2 and result[10]==0,result
        assert result[11:]==[True,j+1,121,5],result


def manual(p):
    # Start a fresh HEMT run after GAA, then leave and restore halfway
    # through changing. No equipment animation or unsafe door state is saved.
    state=p.evaluate("""()=>{
      const step=()=>check.move(.084),f=()=>check.field,state=()=>f().session.state;
      const next=()=>{
        if(!f().command(0))throw Error('manual command');
        for(let j=0;j<500&&f().busy;j++)step();
        if(f().busy)throw Error('never finished '+state().n.key);
      };
      f().command(1);step();
      if(state().room.state.family!=='hemt')throw Error('new course');
      next();next();next();next();
      if(state().gear!==2||!state().room.state.power.lights)throw Error('changing');
      const old=check.ground.feet.clone();
      const json=JSON.stringify(check.snapshot());
      check.port('bay');check.loadSnapshot(json);step();
      if(old.distanceTo(check.ground.feet)>.6||state().gear!==2||!state().room.state.power.main)
        throw Error('manual resume');
      for(let j=0;j<5;j++)next();
      for(let i=0;i<8&&!state().n.fields.length;i++)next();
      if(!state().n.fields.length)throw Error('no tunable step');
      const k=state().n.fields[0],before=state().room.state.p[k];
      if(!f().command(3)||before===state().room.state.p[k])throw Error('no adjustment');
      f().command(1);
      for(let j=0;j<9000&&state().n.key!=='pc';j++)step();
      if(state().n.key!=='pc'||!state().room.screen?.visible)throw Error('screen');
      f().command(0);step();
      if(state().auto||f().busy)throw Error('manual takeover');
      f().command(0);
      for(let i=0;i<700&&state().range>.01;i++)step();
      step();
      const screen=state().room.screen,v=screen.material.map.version;
      if(state().range>.65||!f().command(4))throw Error('switch trace');
      step();
      return [state().n.key,screen.material.map.version>v,state().tab,screen.material.map.image.width,f().busy];
    }""")
    assert state==['pc',True,1,832,True],state
    if os.environ.get('STARBLOOM_SHOTS'):
        p.locator('#notice').wait_for(state='hidden')
        p.screenshot(path=game/'.work'/'wafer-results.jpg',quality=92)
    state=p.evaluate("""()=>{
      const f=check.field,g=check.ground;
      const answer=f.session.state.answer.correct;
      f.command((answer+1)%4);
      if(f.session.state.n.key!=='pc')throw Error('wrong answer accepted');
      f.command(answer);check.move(.08);
      const status=f.session.state.n.key;
      f.command(2);
      for(let j=0;j<500&&f.busy;j++)check.move(.08);
      return [status,Math.round(g.feet.z-g.area.z),!f.busy,check.snapshot().journal.wafer.wins];
    }""")
    assert state==['done',17,True,5],state
    print('PASS manual power / gear / save / parameter edit / dual traces / grading and return',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        page=open_scene(b,1180,750)
        page.set_default_timeout(120000)
        page.on("pageerror",lambda e:print(e.stack[:400],flush=True))
        routes(page)
        manual(page)
        b.close()
        assert not errors,errors
