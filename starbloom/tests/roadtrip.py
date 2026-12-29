"""Drive a sequence of destinations without re-entering Earth or changing documents."""
from journey import open_scene, errors, game, os, sync_playwright


def trip(p):
    key=p.keyboard.press
    el=p.locator
    key('t')
    el('#earthSearch').fill('星落村')
    el('#mapLand').click()
    p.wait_for_function("check.ground?.area?.id==='home'")
    p.evaluate("""()=>{
       const g=check.ground;
       window.trip={g,scene:g.scene,renderer:check.renderer,field:check.field,canvas:document.getElementById('sky')};
    }""")
    routes=[
        ('信号之旅','signal','3','信号'),
        ('电子科大 · 清水河','uestc','1','清水河'),
        ('成都市','city12','k','烽火山河'),
        ('成都双流机场','air-CTU','1','CTU'),
    ]
    for keyword,ident,action,title in routes:
        key('t')
        el('#earthSearch').fill(keyword)
        assert el('#atlasName').get_attribute('data-id')==ident,keyword
        el('#mapDrive').click()
        assert p.evaluate("check.ground.mode==='car'&&!check.ground.cruising")
        key('r')
        for _ in range(2):key('g')
        state=p.evaluate("""id=>{
          const {g,scene,renderer,field,canvas}=trip;
          const G=SB.earthGeo,area=SB.earthIndex.get(id);
          let length=0,max=0,frames=0;
          const ids=new Set();
          while(frames++<4200&&g.cruising){
            const a=g.feet.clone();
            check.move(.09);
            const n=G.distance(a,g.feet);
            if(n>6.7&&(!g.cruising||g.pace!==16||g.speed<20||SB.earthRoads().nearest(g.feet.x,g.feet.z).d>5.4))
              throw Error('unexpected shortcut '+n);
            length+=n;max=Math.max(max,n/g.pace);
            if(g!==check.ground||g.scene!==scene||renderer!==check.renderer||field!==check.field||
              canvas!==document.getElementById('sky')||document.querySelector('iframe'))throw Error('scene changed');
            if(g.area)ids.add(g.area.id);
          }
          check.move(.04);
          return [g.area?.id,g.mode,g.route?.remaining,G.distance(g.feet,area.gate),
            Math.round(length),max,Array.from(ids),field.active,field.session?.hud().title];
        }""",ident)
        print('Road trip',keyword,state,flush=True)
        assert state[0:3]==[ident,'car',None] and state[3]<.2 and state[4]>50 and state[5]<6.7,state
        assert state[7] and title in state[8],state
        before=el('#playfield').inner_text()
        key(action)
        p.evaluate("()=>{for(let i=0;i<10;i++)check.move(.08)}")
        assert el('#playfield').inner_text()!=before,keyword
        assert p.evaluate("trip.g===check.ground&&trip.scene===check.ground.scene&&trip.field===check.field")
        if os.environ.get('STARBLOOM_SHOTS'):
            p.screenshot(path=game/'.work'/('trip-'+ident+'.jpg'),quality=90)
        if ident=='signal':
            key('f')
            assert p.evaluate("check.ground.mode==='walk' && check.field.active")
            key('f')
    assert len(p.context.pages)==len(p.frames)==1
    print('PASS single drive to four activities with original renderer and canvas',flush=True)


def highways(p):
    print(p.evaluate("""all=>{
      const G=SB.earthGeo,R=SB.earthRoads();
      const connected=new Set([R.nodes[0]]);
      for(const n of connected)for(const e of n.links){
        if(!Number.isFinite(e.inv)||e.length<=0)throw Error('invalid road '+e.id);
        connected.add(e.a===n?e.b:e.a);
      }
      if(connected.size!==R.nodes.length)throw Error('disconnected road');
      const results=[];
      for(const [from,to] of [['sight-LHR','air-URC'],['air-CTU','air-PVG']]){
        const a=G.index.get(from),b=G.index.get(to);
        const route=R.route(a.gate,b),m=G.lengthOf(route);
        if(m<G.range(a,b)*.99||m>G.range(a,b)*1.42)throw Error('continental detour '+m);
        if(from==='sight-LHR'&&route.points.some(q=>G.coordinates(q.x,q.z).lat<41))
          throw Error('missing northern corridor');
        results.push([from,to,G.metres(m)]);
        if(!all)continue;
        const g=SB.earthWorld({id:'ocean'},[],true,a.gate,()=>{});
        try{
          if(!g.go(b,'road',0))throw Error('missing route '+from);
          g.autopilot();
          for(let k=0;k<6;k++)g.travelPace();
          for(let i=0;g.cruising&&i<28000;i++){
            const yaw=g.bearing,x=g.feet.x,z=g.feet.z;
            g.walk(check.cam,0,0,0,0,.135);
            if(Math.abs(g.bearing-yaw)>.005&&Math.hypot(g.feet.x-x,g.feet.z-z)<.001)
              throw Error('stationary steering '+i);
          }
          if(g.route||G.distance(g.feet,b.gate)>.25)throw Error('missed '+to);
        }finally{g.dispose()}
      }
      return ['PASS regional highways',connected.size,all?'driving':'planning',results];
    }""",os.environ.get('STARBLOOM_ALL_DRIVES')=='1'),flush=True)


def approaches(p):
    # A crossing can split a straight next to a bend. Vary the departure
    # time as well so a waiting or oncoming car reaches the very same turn.
    all_roads=os.environ.get('STARBLOOM_ALL_DRIVES')=='1'
    print(p.evaluate("""all=>{
      const N=SB.railNetwork(),G=SB.earthGeo,cam=check.cam;
      let roads=0,turns=0,arrivals=0;
      function drive(pos,dest,yaw,wait,dt){
        const g=SB.earthWorld({id:'ocean'},[],false,pos,()=>{});
        const tick=h=>g.walk(cam,0,0,0,0,h);
        try{
          tick(0);
          if(!g.change('car',yaw))throw Error('parking '+dest.name);
          for(let j=0;j<wait;j++)tick(.18);
          if(!g.go(dest,'road',yaw))throw Error('road '+dest.id);
          g.autopilot();for(let k=0;k<6;k++)g.travelPace();
          let i=0;
          while(g.cruising&&i++<6800){
            const x=g.feet.x,z=g.feet.z,b=g.bearing;
            tick(dt);
            const u=1.15*Math.sin(g.bearing),v=1.15*Math.cos(g.bearing);
            if([1,-1].some(s=>g.trackside.occupied(g.feet.x+s*u,g.feet.y,g.feet.z+s*v,1.25)))
              throw Error('traffic overlap '+dest.id+' '+i);
            if(Math.abs(g.bearing-b)>.005){
              if(Math.hypot(x-g.feet.x,z-g.feet.z)<.001)throw Error('rotated in place '+dest.id);
              turns++;
            }
          }
          if(g.route||g.cruising||(dest.halt?g.station!==dest:G.distance(g.feet,dest.gate)>.25))
            throw Error('arrival '+[dest.id,wait,g.route?.i,i,g.bearing,g.feet.x,g.feet.z]);
        }finally{g.dispose()}
      }
      for(const line of N.tracks)for(const run of line.drives){
        const dest=run.to;
        if(!dest.halt||!all&&!['halt-alpine-1','halt-zhengyu-15','halt-amber-4','halt-jingha-9'].includes(dest.id))continue;
        const e=run.route[0],p={x:e.a.x+e.dx/e.length*6,z:e.a.z+e.dz/e.length*6};
        if(G.at(p.x,p.z))continue;
        drive(p,dest,Math.atan2(-e.dx,-e.dz),0,.17);
        roads++;
      }
      for(const wait of (all?Array.from({length:24},(_,i)=>i*3):[0,24,39,72])){
        drive(G.index.get('signal').gate,G.index.get('uestc'),0,wait,.09);
        arrivals++;
      }
      if(roads<(all?190:4)||!turns)throw Error('missing road coverage');
      return ['PASS station approaches, city departures, moving turns',roads,arrivals,turns];
    }""",all_roads),flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
            args=['--enable-unsafe-swiftshader'])
        page=open_scene(browser,1200,770)
        page.set_default_timeout(60000)
        trip(page)
        highways(page)
        approaches(page)
        browser.close()
        assert not errors,errors
