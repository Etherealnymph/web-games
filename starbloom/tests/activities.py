"""Visit each playable area using the same Earth renderer and an isolated asset root."""
from journey import open_scene, errors, sync_playwright, os


def matrix(page):
    page.evaluate("check.jump('ocean');window.renderer=check.renderer")
    groups = ['city1','isles0','isles1','isles2','front0','front1','front2','signal',
              'chip','eco','field','perilune','rift','neon','windward','air-SFO','rail-city',
              'hust','uestc','zh1z','shahe','zijingang','yuquan','bay','jiangshan','fuchun',
              'qingming','luoshen','tide0','tide1','tide2','tokyo','japan','changan',
              'beijing','washington','forbidden','earth','taiwan','wafer']
    for i in range(0,len(groups),4):
        result=page.evaluate("""ids=>ids.map(id=>{
          check.port(id);
          const f=check.field,g=check.ground,a=g.area;
          if(a.id!==id||!f.active||!f.session)throw Error('missing activity '+id);
          const model=f.session.hud();
          if(!model.title||!model.actions.filter(Boolean).length)throw Error('empty controls '+id);
          const mark=g.scene.children.find(o=>o.name.startsWith('Earth / '+id+' / '));
          if(!mark||mark.position.x!==a.x||mark.position.z!==a.z)throw Error('unregistered group '+id);
          if(g.scene!==mark.parent||renderer!==check.renderer||document.querySelector('iframe'))throw Error('separate world '+id);
          check.move(.067);
          if(id==='city1'||id==='isles0'||id==='front1'||id==='rift'||id==='perilune'||id==='chip'||id==='neon'){
            const context=f.session;
            check.board('car');check.move(0);
            if(context!==check.field.session||check.ground!==g||g.mode!=='car')throw Error('lost session on boarding '+id);
            if(!f.command(0))throw Error('primary action '+id);
            check.move(.064);
            if(check.ground!==g)throw Error('travelled out of Earth '+id);
          }
          const faults=[];
          g.scene.traverse(m=>{
            if(!m.position.toArray().concat(m.quaternion.toArray()).every(Number.isFinite))faults.push(m.name||m.uuid);
          });
          if(faults.length)throw Error('nonfinite pose '+id+faults.join(','));
          if(!check.field.active&&!g.trial)throw Error('unexpected teardown '+id);
          return id;
        })""",groups[i:i+4])
        assert result==groups[i:i+4]
        assert len(page.frames)==1 and not errors,errors
        print('PASS in-world controllers',*result,flush=True)
    page.evaluate("check.port('home')")
    assert page.locator('#playfield').is_hidden()


def cross_boundary(page):
    # Move the real car from outside the district to its workbench. Then walk
    # back out on foot. The scene identity must survive the entire trip.
    result=page.evaluate("""()=>{
      const p=SB.earthIndex.get('chip'),start={x:p.x,z:p.z+p.south+13};
      check.landAt(start);
      const g=check.ground,scene=g.scene,cam=check.cam;
      const names=[check.field.name];
      check.board('car');
      const drive=(turn,fly,dt)=>{
        g.walk(cam,turn,fly,0,0,dt,false,0,false);
        check.field.tick(dt,{turn,fly,rise:0,yaw:0,pitch:0},false);
      };
      for(let j=0;j<180&&g.feet.z>p.z+95;j++)drive(0,1,.072);
      names.push(check.field.name);
      if(g.mode!=='car'||!check.field.command(0)||!check.field.session.state.model.fuse)throw Error('car cannot operate');
      check.board('car');names.push(check.field.name);
      for(let j=0;j<650&&g.feet.z<p.z+p.south+3;j++)drive(0,-1,.08);
      names.push(check.field.name);
      return [names,g.mode,g===check.ground,g.scene===scene,!!g.scene.children.find(o=>o.name.startsWith('Earth / '))];
    }""")
    assert result==[[None,'chip','chip',None],'walk',True,True,False],result
    print('PASS seamless car / on foot arrival and cleanup',flush=True)


def building(page):
    result=page.evaluate("""()=>{
      check.port('forbidden');
      const f=check.field;
      for(let i=0;i<3;i++){f.command(0);f.command(1);}
      const state=check.snapshot(),plots=state.journal.forbidden.plots;
      if(plots.length<2)throw Error('builder');
      const [x,z]=plots[0],p=SB.earthIndex.get('forbidden');
      check.port('tokyo');
      if(check.field.session.state.plots.length)throw Error('cross contamination');
      const saved=JSON.stringify(state);
      check.loadSnapshot(saved);
      const g=check.ground;
      if(g.clear(p.x+x,p.z+z)||!g.scene.getObjectByName('手作工坊'))throw Error('missing restored collisions');
      check.field.command(2);
      const left=check.field.session.state.plots.length;
      let rejected=false;
      try{state.journal.forbidden.plots.push([50000,0,0]);check.loadSnapshot(JSON.stringify(state));}
      catch(e){rejected=true;}
      return [left,JSON.parse(saved).journal.forbidden.plots.length,rejected];
    }""")
    assert result[0]+1==result[1] and result[2],result
    print('PASS construction, collision, salvage and saved district isolation',flush=True)


def vehicles(page):
    for idx in range(3):
        result=page.evaluate("""i=>{
          check.port('front'+i);const g=check.ground,f=check.field;
          f.command(1);
          const game=f.session.state,actor=game.units[0],start=[actor.x,actor.z];
          if(!f.busy)throw Error('no vehicle');
          for(let j=0;j<105;j++)f.tick(.063,{fly:1,rise:.16,turn:.13,brake:j<26,yaw:0,pitch:.08},false);
          const d=Math.hypot(actor.x-start[0],actor.z-start[1]),ride=actor.ride;
          f.release();
          return [ride,d,game.time,f.busy,g===check.ground];
        }""",idx)
        assert result[0]==idx+1 and result[1]>5 and result[2]>5 and result[3:]==[False,True],result
        print('PASS Breakwater vehicle',idx+1,result[1],flush=True)
    page.evaluate("check.port('isles1')")
    page.locator('#playActions [data-cmd="0"]').click()
    page.locator('#playActions [data-cmd="3"]').click()
    assert page.evaluate("check.field.busy && check.field.session.state.army.length>12")
    page.keyboard.press('Escape')
    assert page.evaluate("!check.field.busy && check.ground.area.id==='isles1'")
    print('PASS island deployment and tactical camera',flush=True)


def classrooms(page):
    for area in ['uestc','hust','yuquan','zijingang','shahe','zh1z']:
        result=page.evaluate("""id=>{
          check.port(id);
          const f=check.field,g=check.ground,completed=[];
          for(let i=0;i<6;i++){
            if(!f.command(4))throw Error('missing lesson '+id+i);
            if(g.cruising)g.travelPace();
            for(let j=0;j<8800&&g.cruising;j++)check.move(.08);
            const {lesson,selected}=f.session.state;
            if(!lesson)throw Error('unreachable '+id+' '+g.area.spots[selected].name+' '+g.mode+' '+g.route?.remaining);
            const idx=lesson.room.n,answer=[1,0,2,0,1,2][idx];
            if(i===0){
              f.command((answer+1)%3);
              if(f.session.state.passed||!f.session.state.lesson)throw Error('bad answer');
            }
            f.command(answer);completed.push(idx);
          }
          f.command(4);
          const again=f.session.state.lesson;
          if(again)f.command(again.correct);
          const {tokens}=check.snapshot().journal[id];
          return [completed.sort(),tokens,f.session.state.passed,g.mode,g===check.ground];
        }""",area)
        # The Zhuhai gym is on a raised terrace. The last approach uses its
        # real staircase and subsequent short legs stay on foot.
        assert result==[list(range(6)),90,6,'walk' if area=='zh1z' else 'car',True],(area,result)
    print('PASS all 36 school stops, in-place classroom controls and one-time rewards',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
                              args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        page=open_scene(b,1150,710)
        page.set_default_timeout(90000)
        matrix(page)
        cross_boundary(page)
        building(page)
        vehicles(page)
        classrooms(page)
        assert len(page.frames)==1 and len(b.contexts[0].pages)==1
        b.close()
    assert not errors,errors
