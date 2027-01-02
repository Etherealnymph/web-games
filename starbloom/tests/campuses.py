"""Check the shared ground, original campus rides, halls and indoor navigation."""
from journey import sync_playwright, open_scene, errors, os

SITES = ('zh1z', 'uestc', 'hust', 'shahe', 'yuquan', 'zijingang')
FULL = bool(os.getenv('STARBLOOM_ALL_CAMPUSES'))


def key(p, code):
    p.keyboard.press(code)
    p.evaluate("()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))")


def enter(p, site):
    p.evaluate("id=>{check.port(id);check.move(.05);SB.solar.hour=12}", site)


def stop_request(p, site):
    enter(p, site)
    if site in ('hust','zh1z'):
        p.wait_for_function('id=>!!SB.campusData[id].detail',arg=site)
        p.wait_for_function("""()=>{const w=check.ground.local.native.world;
          return w.school?w.u.ready.value&&w.items.some(m=>m.userData?.shell&&m.userData.shell!==m.geometry):
            w.detail.pages.length>0;
        }""")
    key(p, 'e')
    assert p.evaluate("check.ground.mode==='tour'")
    p.evaluate("for(let j=0;j<135;j++)check.move(.08)")
    key(p, 'n')
    assert p.evaluate("""()=>{
      const g=check.ground,stop=g.cloudStop,feet=g.feet.clone();
      if(!stop||!g.cruising)return false;
      check.loadSnapshot(JSON.stringify(check.snapshot()));
      return check.ground.feet.distanceTo(feet)<.025&&check.ground.cloudStop?.id===stop.id;
    }""")
    key(p, 'n')
    assert p.evaluate("!check.ground.cloudStop")
    for code in ('v', 'g', '4'):
        key(p, code)
    result = p.evaluate("""()=>{
      const g=check.ground,m=g.local.ride.motion,stop=g.cloudStop,area=g.area,scene=g.scene;
      const old=g.feet.clone();
      let speed=10,dt=0,drop=0;
      for(;dt<10000&&g.mode==='tour';dt++){
        old.copy(g.feet);
        if(m.pending.braking)speed=Math.min(speed,g.speed);
        check.move(.09);
        if(g.scene!==scene||g.area!==area)throw Error('changed district');
        drop=SB.earthGeo.distance(old,g.feet);
        if(g.mode==='tour'&&drop>12)throw Error('long step '+drop);
      }
      if(g.mode!=='walk'||g.route||speed>2||drop>4)throw Error('rough stop '+[g.mode,speed,drop]);
      return [stop.name,dt];
    }""")
    print('PASS', site, 'reserve, restore, cancel and stop', *result, flush=True)


def search(p, query):
    key(p, 't')
    p.locator('#earthSearch').fill(query)
    p.locator('#mapWalk').wait_for(state='visible')
    name = p.locator('#atlasName').inner_text().replace(' · ', '')
    assert query in name, name
    p.locator('#mapWalk').click()


def stairs(p, reload=False):
    return p.evaluate("""restore=>{
      let g=check.ground,reloaded=false,steps=0;
      if(!g.cruising)throw Error('no walking route');
      const goal=g.route.spot,prev=g.feet.clone();
      g.travelPace();
      for(;g.cruising&&steps<7500;steps++){
        check.move(.061);
        if(prev.distanceTo(g.feet)>1.7)throw Error('jump on stairs');
        prev.copy(g.feet);
        if(restore&&!reloaded&&g.feet.y>4.02&&g.route?.remaining>3){
          check.loadSnapshot(JSON.stringify(check.snapshot()));g=check.ground;
          if(prev.distanceTo(g.feet)>.25||g.route?.spot.floorKey!==goal.floorKey)throw Error('lost floor');
          reloaded=true;g.travelPace();
        }
      }
      if(restore!==reloaded||g.cruising||SB.earthGeo.distance(goal,g.feet)>.4||
         Math.abs(g.feet.y-goal.y)>.45)throw Error('stuck on stairs');
      const v=g.local.floors.visitor;
      return [v.active,v.L?.k,v.here?.name];
    }""", reload)


def school(p):
    enter(p, 'zh1z')
    search(p, '笃行楼307')
    assert stairs(p, True) == [True, 3, '307 教室']
    key(p, '3')
    assert p.evaluate('!!check.ground.local.floors.visitor.seated')
    for code in ('3', '4', '4', 'PageUp'):
        key(p, code)
    assert stairs(p)[:2] == [True, 4]
    key(p, 'PageDown')
    assert stairs(p)[:2] == [True, 3]
    key(p, 'i')
    assert not stairs(p)[0]
    print('PASS classroom, stairs, reload, seat, roof, exit', flush=True)


def lesson(p, site, name, panel):
    enter(p, site)
    search(p, name)
    p.evaluate("""()=>{
      const g=check.ground,target=g.route.spot;
      g.travelPace();
      for(let i=0;i<9000&&g.cruising;i++)check.move(.08);
      if(g.route||SB.earthGeo.distance(g.feet,target)>2)throw Error('door unreachable '+target.name);
      window.siteScene=g.scene;
    }""")
    key(p, '6')
    assert p.evaluate('check.field.session.building.hall.active')
    key(p, 'v')
    p.locator('#'+panel).wait_for(state='visible')
    if panel == 'response-pad':
        for i in range(3):
            answer = p.evaluate('check.field.session.building.hall.lessonView.current.answer')
            key(p, str((answer+1) % 3+1))
            assert '再试一次' in p.locator('#response-pad p').text_content()
            key(p, str(answer+1))
            assert ('答对了' if i<2 else '三题全对') in p.locator('#response-pad p').text_content()
            if i<2:
                key(p, 'l')
    if panel == 'cabinet':
        p.locator('#change-wing').click()
        p.locator('#cabinet-control').fill("62")
        assert '223°' in p.locator('#cabinet output').inner_text()
    if panel == 'projection':
        key(p, 'ArrowRight')
        p.locator('#projection [data-focus]').click()
        key(p, 'm')
        assert p.locator('#earthAtlas').is_visible()
        key(p, 'Escape')
    if p.locator('dialog.studyDialog[open]').count():
        key(p, 'Escape')
    key(p, 'Escape')
    assert p.evaluate('!check.field.busy&&siteScene===check.ground.scene')
    p.evaluate('delete window.siteScene')
    print('PASS', site, name, panel, flush=True)


def all_floors(p):
    enter(p, 'zh1z')
    count = p.evaluate('check.ground.local.floors.all.length')
    for i in range(0, count, 45):
        p.evaluate("""i=>{
          const g=check.ground,f=g.local.floors,v=f.visitor,G=SB.earthGeo;
          for(const t of f.all.slice(i,i+45)){
            if(g.strollTo(t)){g.travelPace();g.travelPace();}
            for(let j=0;g.cruising&&j<1800;j++)check.move(.076);
            check.move(.01);
            if(g.cruising||G.distance(t,g.feet)>.4||Math.abs(t.y-g.feet.y)>.45||
              !v.active||v.L.k!==t.level||t.space==='room'&&v.here?.key!==t.floorKey)
              throw Error('wrong destination '+[t.floorKey,t.name,v.here?.key]);
          }
        }""", i)
    print('PASS', count, 'school destinations', flush=True)


def all_gates(p, site):
    enter(p, site)
    n = p.evaluate('check.ground.area.spots.length')
    for i in range(-2, n):
        p.evaluate("""i=>{
          const g=check.ground,p=g.area,t=p.spots[i<0?1:i],G=SB.earthGeo;
          if(g.mode!=='walk')g.change('walk');
          let yaw=p.gate.yaw||0;
          if(i<0){
            const east=p.campus.east,sign=i===-2?-1:1;
            g.feet.set(p.x+(east?p.rx+.1:p.entry[0]+sign*38),.04,p.z+(east?p.entry[1]+sign*38:p.south+.1));
            yaw=east?(sign>0?0:Math.PI):sign*Math.PI/2;
          }else g.feet.set(p.gate.x,g.local.floor(...p.entry),p.gate.z);
          g.walk(check.cam,0,0,yaw,0,.035);
          if(G.distance(g.feet,t)<2)return;
          if(!g.go(t,'road',yaw))throw Error('no route '+t.name);
          g.autopilot();g.travelPace();
          for(let k=0;k<11000&&g.cruising;k++)g.walk(check.cam,0,0,0,0,.075);
          if(G.distance(g.feet,t)>17.5||g.route||g.area!==p)throw Error('no arrival '+[i,t.name]);
        }""", i)
    rooms = p.evaluate("""()=>{
      const w=check.ground.local.native.world;
      if(!w.Hall||check.ground.local.floors)return 0;
      const h=new w.Hall(w,w.site),rooms=w.entries();
      try{
        for(const room of rooms){
          h.visit(room);
          if(!h.active||!h.scene.children.length)throw Error('empty '+room[1]);
          h.move(0,-1);h.seat();if(h.seated)h.seat();
          if(h.screen){h.lesson=1;h.redraw();}
          h.leave();
          if(h.option||h.residence?.next){h.visit(room,h.residence?.next||true);h.leave();}
        }
      }finally{
        h.resetLayout();h.sun.dispose();h.depth.dispose();h.mat.uniforms.ao.value.dispose();h.mat.dispose();
      }
      return rooms.length;
    }""")
    print('PASS', site, 'two entrances,', n, 'drives and', rooms, 'halls', flush=True)


if __name__ == '__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.getenv('BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        p=open_scene(browser, 1200, 725)
        p.set_default_timeout(75000)
        p.evaluate("check.jump('ocean');config.motion=false")
        for site in SITES if FULL else ('hust','zh1z'):
            stop_request(p, site)
        school(p)
        lesson(p, 'yuquan', '第七教学大楼', 'response-pad')
        lesson(p, 'yuquan', '第一教学大楼', 'cabinet')
        lesson(p, 'shahe', '学术报告厅', 'projection')
        if FULL:
            all_floors(p)
            for site in SITES:
                all_gates(p, site)
        browser.close()
    assert not errors, errors
