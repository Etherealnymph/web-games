"""Continuous movement, branching services and sightseeing in the offline Earth scene."""
from journey import errors, open_scene, os, sync_playwright


def rail_services(page):
    print(page.evaluate("""()=>{
      const G=SB.earthGeo,N=SB.railNetwork(),stop=SB.stopById;
      const ok=(v,m)=>{if(!v)throw Error(m)};
      const start=stop('rail-xicheng-end'),end=stop('halt-xicheng-18');
      check.jump('ocean');check.port(start.id);
      const g=check.ground,scene=g.scene,frame=(dt=.08)=>g.walk(check.cam,0,0,0,0,dt);
      const distance=G.range(start,stop('rail-xicheng'));
      ok(distance>480000&&distance<800000,'regional scale');
      ok(Math.abs(G.range(G.project(0,0),G.project(1,0))-111195)<1,'metres');
      ok(G.range(G.project(179.9,0),G.project(-179.9,0))<22500,'dateline');
      ok(g.elevator()&&check.passage()>30&&g.feet.y>9&&g.elevator()&&check.passage()>30,'terminal elevator');
      ok(g.change('train')&&check.passage()>30&&g.mode==='train','board');
      const j=g.railway,old=g.route.id;
      ok(j.dispatch.junction()?.choices.length>1&&j.changeLine(1),'switch');
      ok(old!==g.route.id&&g.railway===j&&g.scene===scene,'continuity at fork');
      ok(j.changeLine(-1)&&old===g.route.id,'left turnout');
      ok(g.change('walk')&&g.feet.y>9&&g.elevator()&&check.passage()>30,'terminal exit');
      ok(g.go(end,'rail',0)&&check.passage()>30,'select destination');
      const train=g.railway,t=train.trip;
      ok(g.route.marks.length===4,'three sections');
      const [origin,first,second,last]=g.route.marks;
      ok(origin.p===start&&last.p===end&&first.s>18000&&second.s>30000&&
        last.s>43000&&last.s<47000,'surveyed interstation distances');
      ok(train.dispatch.goal===last,'unrequested stops');
      ok(train.dispatch.request(1)&&train.dispatch.goal.p===first.p,'request');
      ok(train.dispatch.request(1)&&train.dispatch.goal.p===end,'withdraw');
      ok(!train.dispatch.request(3),'terminal is required');
      while(train.rate!==256)train.pace();
      let pass=0;
      for(let i=0;i<1900&&!train.ended;i++){
        frame();
        if(t.next>1&&!train.ended)pass++;
        ok(t.d<100||!t.open||train.ended,'unrequested stop');
      }
      ok(pass&&train.ended&&g.station===end&&g.scene===scene,'through working');
      ok(g.change('walk')&&Math.abs(g.feet.y-end.y-1.023)<.3,'doors onto platform');
      const a=g.feet.clone();
      for(let i=0;i<10;i++)g.walk(check.cam,0,1,end.bearing,0,.05);
      ok(g.feet.distanceTo(a)>2&&g.feet.y>8,'walk along the platform');
      ok(g.elevator()&&check.passage()>30&&g.change('car'),'street transfer');
      return ['PASS left/right turnouts, skip requests and platform exit',Math.round(last.s),N.adj.size];
    }"""), flush=True)
    print(page.evaluate("""()=>{
      const stop=SB.stopById('halt-xicheng-19');
      check.landAt(stop.gate);
      const g=check.ground,scene=g.scene;
      if(g.platformTrain||!g.elevator(-1)||!check.passage())throw Error('ground ticket');
      for(let k=0;k<1950&&!g.platformTrain;k++)g.walk(check.cam,0,0,0,0,.085);
      const ticket=g.platformTrain;
      if(!ticket||!g.rideService()||!check.passage())throw Error('cannot board passing service');
      const trip=g.railway;
      while(trip.rate!==256)trip.pace();
      for(let k=0;k<1800&&!trip.ended;k++)g.walk(check.cam,0,0,0,0,.08);
      if(g.station!==ticket.to||!trip.ended||!g.change('walk')||g.feet.y<8||g.scene!==scene)
        throw Error('did not arrive on platform');
      return ['PASS local service',ticket.from.name,ticket.to.name];
    }"""), flush=True)


def platforms(page):
    print(page.evaluate("""()=>{
      const g=check.ground,N=SB.railNetwork(),fail=[];
      for(const h of N.adj.keys()){
        if(g.mode!=='walk')g.change('walk');
        const q=h.halt?h:h.gate;
        g.feet.set(q.x,SB.stationAccess(h).base,q.z);g.walk(check.cam,0,0,0,0,0);
        const height=(h.halt?h.y:SB.railPlatform)+1.023;
        if(g.station!==h||!g.elevator()||!check.passage()||Math.abs(g.feet.y-height)>.2||
           !g.elevator()||!check.passage()||height-g.feet.y<3.1||!g.change('car',0)||g.station!==h){
          fail.push([h.name,'lift',g.feet.y]);continue;
        }
        const l=h.lines[0],plan=g.preview(l.a===h?l.b:l.a);
        if(!plan||plan.blocked)fail.push([h.name,'exit']);
      }
      if(fail.length)throw Error(JSON.stringify(fail));
      return ['PASS all station lifts and road exits',N.adj.size];
    }"""), flush=True)


def photography(page):
    print(page.evaluate("""()=>{
      const places=SB.earthGeo.places.filter(p=>p.monument);
      let count=0;
      const passages={
        BER:[0,6.17,-6.17,11.39,-11.39].map(z=>[21,z,-21,z,1.12]),
        ATH:[[40,0,-40,0],[2,24,2,10.91]],
        IST:[[-8,-85,-8,-33],[8,-85,8,-33]],
        CAI:[[402,432,405,432]]
      };
      for(const p of places){
        check.port(p.id);
        const g=check.ground,field=check.field,scene=g.scene;
        // Streamed approach meshes and close-up collisions share the same axes.
        const b=new SB.models.MW.Batch();
        SB.sightOutline(p,b,(x,z,w,d,h)=>b.box(0x888888,x,h/2,z,w,h,d));
        if(!b.p.length||!b.p.every(Number.isFinite)||!b.n.every(Number.isFinite))
          throw Error('broken silhouette '+p.name);
        if(p.monument.key==='PEK'&&!p.viaduct?.pillars.length)throw Error('missing railway approach');
        for(const span of p.viaduct?.spans||[]){
          const {x,z,dx,dz,length}=span,map=g.local.district;
          for(let d=0;d<=length;d+=2){
            const u=x+dx*d,v=z+dz*d;
            if(Math.abs(u)>p.rx||v<-p.north||v>p.south)continue;
            if(map.gradeAt(u,v)>.33||map.structure(u,v,7))
              throw Error('station approach obstructed '+p.name);
          }
        }
        for(const [x,z,u,v,r=.28] of passages[p.monument.key]||[]){
          const n=Math.ceil(Math.hypot(u-x,v-z)/.31);
          let last=.04;
          for(let j=0;j<=n;j++){
            const h=g.local.floor(x+(u-x)*j/n,z+(v-z)*j/n,r);
            if(!Number.isFinite(h)||Math.abs(h-last)>.48)
              throw Error('blocked arch or step '+p.name+' '+j);
            last=h;
          }
        }
        const tick=dt=>{
          g.walk(check.cam,0,0,0,0,dt);
          field.tick(dt,{turn:0,fly:0},false);
        };
        tick(.01);
        for(let i=0;i<3;i++){
          if(i){
            if(!field.command(2))throw Error('missing drive action '+p.name);
            for(let k=0;k<3&&g.cruising;k++)g.travelPace();
            for(let k=0;k<4000&&g.cruising;k++)tick(.084);
            tick(.01);
          }
          if(!field.command(0)||field.session.hud().ratio!==(i+1)/3||g.scene!==scene)
            throw Error('missing photo '+p.name+' / '+i);
          count++;
        }
      }
      if(count<126)throw Error('missing monuments');
      return ['PASS three successive camera positions in one scene',places.length,count];
    }"""), flush=True)


def waterfront(page):
    print(page.evaluate("""()=>{
      const G=SB.earthGeo,W=SB.waterways,ok=(v,m)=>{if(!v)throw Error(m)};
      const visited=[];
      for(const code of ['PARK','LAKE','HKG','SYD','AMS','MLE']){
        check.port('sight-'+code);
        let g=check.ground;
        const p=g.area,q=SB.sightDock(p);
        const restore=()=>{
          const saved=JSON.stringify(check.snapshot());
          const at=g.feet.clone(),mode=g.mode;
          check.loadSnapshot(saved);g=check.ground;
          ok(g.mode===mode&&g.feet.distanceTo(at)<.37,code+' save position '+mode);
        };
        const step=()=>g.walk(check.cam,0,0,0,0,.14);
        check.move(.03);
        ok(check.field.command(5)&&g.cruising,code+' tour button');
        if(code==='PARK'){
          ok(g.mode==='car'&&g.route.connection.landing,code+' access');
          restore();
          ok(g.route?.connection?.landing===q,code+' restore access');
          if(!g.cruising)g.autopilot();
        }
        for(let i=0;g.mode==='car'&&g.cruising&&i<800;i++)step();
        ok(g.mode==='walk'&&g.route?.boarding,code+' pier');
        if(code==='PARK'){
          restore();
          ok(g.route.connection.target===q.circuit&&g.cruising,'restore boarding');
        }
        for(let i=0;g.mode==='walk'&&g.cruising&&i<240;i++)step();
        ok(g.mode==='ship'&&g.cruising&&g.route.id===q.circuit.id,code+' embark');
        if(code==='PARK'){
          const on=line=>line.points[line.i]?.waypoint;
          for(let k=0;k<2400&&g.cruising&&!(on(g.route)===12&&g.feet.z-p.z<924);k++)step();
          ok(g.cruising&&on(g.route)===12,'approach centre arch');
          const remaining=g.route.remaining;
          restore();
          ok(g.route&&on(g.route)===12&&Math.abs(g.route.remaining-remaining)<2,'restore circuit');
          if(!g.cruising)g.autopilot();
          for(let k=0;k<12;k++)step();
          g.autopilot();g.autopilot();
          ok(g.cruising&&on(g.route)===12,'resume circuit after helm release');
          ok(SB.stoneBridge(285.5,890.75).y>7&&W.localWater(p.x+285.5,p.z+890.75,true)&&
            !W.localWater(p.x+285.5,p.z+890.75,false),'separate deck and arch');
        }
        const scene=g.scene;
        for(let i=0;i<3;i++)g.travelPace();
        for(let i=0;i<4100&&g.cruising;i++)step();
        ok(g.mode==='ship'&&!g.route&&G.distance(g.feet,q)<1&&g.shore,code+' complete circuit');
        ok(g.change('walk')&&G.distance(g.feet,q.walk)<1&&g.scene===scene,code+' disembark');
        if(code==='MLE'){
          const a=g.local;
          for(let x=-94;x>=-186;x-=.2){
            if(a.floor(x,29,.28)==null||a.waterAt(x,29))throw Error('bungalow walk '+x);
          }
          for(const [x,z] of SB.villas)for(let u=-186;u>=x+5;u-=.2)
            ok(a.floor(u,z,.28)!=null&&!a.waterAt(u,z),'villa deck '+[u,z]);
          ok(a.floor(0,219,1)>7&&a.waterAt(0,219,true)&&!a.waterAt(0,219,false),'island bridge');
        }
        visited.push(q.info.name);
      }
      return ['PASS six boat transfers, saved junction and arch',...visited];
    }"""), flush=True)


def trails(page):
    print(page.evaluate("""()=>{
      // Drive the live key bindings, including the automatic heading at each
      // trail marker. Do not move the feet or advance mission counters here.
      const press=(code,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code}));
      const hikes=[];
      for(const [id,t] of Object.entries(SB.trails)){
        check.port('sight-'+id);
        check.move(.026);
        const g=check.ground,p=g.area,field=check.field,scene=g.scene;
        const state=()=>check.snapshot().journal[p.id]||{};
        const photos=field.session.hud().ratio;
        if(!field.command(5)||field.session.goal?.i!==0)throw Error('trail start '+id);
        let peak=0,n=0;
        press('KeyW',true);press('ShiftLeft',true);
        try{
          while(n++<1600&&field.session.goal?.i!==undefined){
            const y=g.feet.y;check.move(.054);
            if(Math.abs(g.feet.y-y)>.61||g.mode!=='walk'||g.scene!==scene)throw Error('trail discontinuity '+id);
            peak=Math.max(peak,g.feet.y);
            if(field.session.hud().title!==t.name)break;
          }
        }finally{press('KeyW',false);press('ShiftLeft',false);}
        if(!state().flag4||state().level||peak<16||field.session.hud().ratio!==photos)
          throw Error('unfinished hike '+id+' '+field.session.goal?.i);
        hikes.push([id,t.steps.length,Math.round(peak)]);
      }
      if(hikes.length!==5)throw Error('trail list');
      return ['PASS walking the ramparts and summit paths',hikes];
    }"""),flush=True)


def walks(page):
    print(page.evaluate("""()=>{
      const go=(id,x,z,stop)=>{
        check.port(id);
        const g=check.ground,p=g.area;
        g.feet.copy(g.findPoint(p.x+x,p.z+z));check.move(.02);
        for(let n=0;g.feet.z>p.z+stop&&n<740;n++){
          g.walk(check.cam,0,1,0,0,.05);check.field.tick(.05,{turn:0,fly:1},false);
        }
        if(g.feet.z>p.z+stop+.5)throw Error('blocked path '+id);
        return g.feet.y;
      };
      check.port('earth');
      const bridge=check.ground.local;
      if(bridge.floor(4.5,109,.28)!==.24||bridge.floor(4.5,109,1.13)!=null||
         bridge.floor(5.47,109,.28)!=null||!bridge.waterAt(9,109))
        throw Error('World promenade, railing or coastline');
      const h=[go('sight-SYD',-7,102,58.3),go('sight-LAKE',465,449,418.5),go('japan',0,124,4)];
      if(h[0]<8||h[1]<9||h[2]<43||!check.snapshot().journal.japan.flag900)
        throw Error('stairs / summit '+JSON.stringify(h));
      return ['PASS opera house stairs, pagoda terrace and Fuji reward',...h];
    }"""), flush=True)


def harbour(page):
    page.evaluate("check.port('sight-SYD');check.move(.03)")
    page.keyboard.press('t')
    page.locator('#earthSearch').fill('悉尼海港大桥')
    assert page.locator('#atlasName').text_content()=='悉尼海港大桥'
    assert page.locator('#mapDrive').is_visible()
    page.keyboard.press('Escape')
    page.locator('#earthAtlas').wait_for(state='hidden')
    for stop in ['北引桥','南引桥']:
        page.keyboard.press('6')
        print(page.evaluate("""stop=>{
          const g=check.ground,p=g.area,s=g.scene;
          if(!g.cruising||!g.route?.name.includes(stop))throw Error('bridge direction '+stop);
          const to=g.route.spot;
          let top=0;
          for(let j=0;j<3;j++)g.travelPace();
          for(let i=0;i<3300&&g.cruising;i++){
            g.walk(check.cam,0,0,0,0,.12);top=Math.max(g.feet.y,top);
          }
          check.move(.01);
          if(g.route||top<53||g.scene!==s||SB.earthGeo.distance(g.feet,to)>1)throw Error('bridge deck '+stop);
          return ['PASS bridge drive',stop,top];
        }""", stop), flush=True)


def sightseeing(page):
    print(page.evaluate("""()=>{
      const A=SB.earthIndex.get('sight-LHR'),B=SB.earthIndex.get('sight-BELL'),b=SB.londonBridge;
      const ok=(v,name)=>{if(!v)throw Error(name)};
      const run=(t=.09)=>{
        check.ground.walk(check.cam,0,0,0,0,t);
        check.field.tick(t,{turn:0,fly:0},false);
      };
      check.port(A.id);
      const g=check.ground;
      for(let x=b.west;x<b.east;x+=.57)for(const k of [-3.7,0,3.7]){
        const y=g.above(A.x+x,A.z+b.z(x)+k);
        ok(y!==null&&Math.abs(y-b.y(x))<.1,'Westminster clearance '+x);
      }
      for(const dest of [B,A]){
        ok(g.go(dest,'road',0),'bridge navigation');g.autopilot();
        let top=0;
        for(let i=0;i<1500&&g.cruising;i++){run(.12);top=Math.max(top,g.feet.y);}
        ok(top>9&&g.area===dest&&!g.route&&SB.earthGeo.distance(g.feet,dest.gate)<.8,'across Thames '+dest.name);
      }
      for(let i=1;i<6;i++){
        const x=-441+(i+.5)*59;
        for(let z=-43;z<=43;z+=.7)ok(SB.waterways.localWater(A.x+x,A.z+b.z(x)+z,true),'closed arch '+i);
      }
      const report=[];
      for(const key of ['LHR','CDG','KUL','DXB']){
        check.port('sight-'+key);run();
        const f=check.field,g=check.ground,scene=g.scene;
        ok(f.command(5),'boarding route');
        for(let i=0;i<2000&&g.cruising;i++)run(.12);
        run();
        const gate=g.feet.clone();
        ok(f.command(5)&&f.session.riding,'no observation '+key);
        let top=0,jump=0,restore=false,passed=false;
        for(let n=0;n<1200&&f.session.riding;n++){
          const before=g.feet.clone();
          run();
          jump=Math.max(jump,before.distanceTo(g.feet));
          if(key==='KUL'&&!passed&&f.session.hud().title.includes('连廊')){
            for(let j=0;j<126;j++)f.tick(.09,{turn:0,fly:1},false);
            ok(g.feet.x-g.area.x>21&&g.feet.y>169,'east tower by foot');
            ok(f.command(4),'return elevator');
            passed=true;
          }
          top=Math.max(top,g.feet.y);
          if(top>85&&!restore){
            restore=check.snapshot();
            f.command(0);run(.15);
            const idle=g.feet.clone();run(.18);
            ok(g.feet.distanceTo(idle)<.01,'pause '+key);
            f.command(0);f.command(1);
          }
        }
        ok(restore&&top>{LHR:131,CDG:275,KUL:169,DXB:554}[key]&&
          jump<{LHR:1.55,CDG:2.5,KUL:2.6,DXB:3.2}[key],'passenger jump '+key+' '+jump);
        if(key==='KUL')ok(passed,'missed skybridge');
        ok(!f.busy&&g.scene===scene&&g.mode==='walk'&&g.feet.distanceTo(gate)<4,'return '+key);
        check.loadSnapshot(JSON.stringify(restore));
        ok(check.ground.mode==='walk'&&check.ground.feet.distanceTo(gate)<4,'save landing '+key);
        report.push([key,Math.round(top),jump]);
      }
      return ['PASS both bridge directions, five arches and four observation rides',report];
    }"""),flush=True)


def mistport(page):
    print(page.evaluate("""()=>{
      check.port('mistport');check.move(.01);
      const g=check.ground,p=g.area,f=check.field,scene=g.scene,core=SB.games.Mistport;
      const visited=new Set(),ai={};
      if(!f.command(0)||!f.session.busy)throw Error('missing operation');
      const game=f.session;
      let upgrades=0,kills=0;
      // Follow the same reverse-distance field as the player's golden guide.
      // No guard, hazard, attack timer, health or outcome is overridden.
      for(let n=0;n<2600&&game.match;n++){
        const s=game.match;
        let x=0,z=0;
        if(s.choice){
          const c=s.choice;
          if(c.travel)upgrades=s.perks.length;
          game.act(c.travel?0:Math.max(0,c.ids.indexOf(0)));
        }else if(game.goal){
          if(ai.s!==s||!visited.has(s.zone)){
            ai.s=s;visited.add(s.zone);core.mount(ai);
            if(s.perks.length<upgrades)throw Error('lost upgrades');
          }
          core.destination(s,ai);
          if(s.near||s.byExit&&s.keys>=2&&!s.call&&(s.sector<2||s.chief))game.act(0);
          if(s.p.hp<86&&s.p.med&&!s.p.heal)game.act(4);
          if(!s.p.scan&&s.enemies.some(e=>Math.hypot(s.p.x-e.x,s.p.y-e.y)<7))game.act(3);
          const t=ai.path[0];
          if(t&&!(s.call&&s.byExit)){x=t.x-s.p.x;z=t.y-s.p.y;}
        }
        const old=g.feet.clone();
        g.walk(check.cam,0,0,0,0,.09);f.tick(.09,{turn:x,fly:-z},false);
        const at=g.feet;
        if(at.distanceTo(old)>2.1||g.local.floor(at.x-p.x,at.z-p.z,.23)==null)throw Error('harbour collision '+n);
        kills=s.kills;
      }
      const progress=check.snapshot().journal.mistport;
      if(!progress?.wins||game.match||scene!==g.scene||visited.size!==3||kills<=0)
        throw Error('mistport operation incomplete');
      return ['PASS original Mistport contracts in one Earth scene',visited.size,kills,progress.best];
    }"""),flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
            args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        p=open_scene(browser,1120,720)
        p.set_default_timeout(150000)
        rail_services(p)
        platforms(p)
        photography(p)
        waterfront(p)
        trails(p)
        walks(p)
        harbour(p)
        sightseeing(p)
        mistport(p)
        assert not errors,errors[:3]
        browser.close()
