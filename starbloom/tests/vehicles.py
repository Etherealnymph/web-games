"""Finish the integrated races, flights and on-site simulators."""
from journey import open_scene, errors, sync_playwright, os


def flights(p):
    for home,mission in [('JFK',1),('SFO',0),('PVG',0)]:
        state=p.evaluate("""([code,n])=>{
          check.port('air-'+code);
          const {ground:g,field:f}=check;
          for(let i=0;i<n;i++)f.command(2);
          f.command(0);
          const sim=f.session.state;
          const dest='air-'+sim.target.code;
          let count=0,top=0;
          const modes=new Set();
          while(g.service&&count++<2600){
            check.move(.098);
            modes.add(sim.phase);top=Math.max(top,g.height);
            if(check.ground!==g)throw Error('world reset');
          }
          return [sim.winner,sim.done,dest,g.area?.id,g.mode,sim.touchdown?.score,Math.round(top),count,sim.note,Array.from(modes)];
        }""",[home,mission])
        print('Flight',home,state,flush=True)
        assert state[0] and state[1] and state[2]==state[3] and state[4]=='walk' and state[5]>0,state


def tide(p):
    for idx in range(3):
        state=p.evaluate("""i=>{
          check.port('tide'+i);const g=check.ground,f=check.field;
          f.command(0);
          const r=f.session.state;
          if(g.mode!=='boat'||r.rivals.length!==5)throw Error('start grid');
          let count=0;
          while(!r.done&&count++<2600){
            const a=r.path.gates[r.gate];
            const turn=a?Math.max(-1,Math.min(1,(a.x-r.player.x-r.player.side*.18)*.21)):0;
            g.walk(check.cam,turn,1,0,0,.096,r.energy>22,0,false);
            f.tick(.096,{turn,fly:1},false);
          }
          const j=check.snapshot().journal['tide'+i];
          if(r.done){f.command(0);check.move(.08);}
          const back=f.session.state?.player.s;
          f.command(1);check.board('boat');
          return [r.done,r.passed,r.path.gates.length,r.rank,j?.record,back,g.mode,check.ground===g];
        }""",idx)
        print('Race',idx,state,flush=True)
        assert state[0] and state[1]>state[2]/2 and state[4]>0 and state[5]<5 and state[6:]==['walk',True],state


def arcade(p):
    result=p.evaluate("""()=>{
      const step=(n=1,params={})=>{
        for(let i=0;i<n;i++)check.field.tick(.08,{turn:0,fly:0,rise:0,pitch:0,yaw:0,...params},false);
      };
      const act=i=>check.field.command(i);
      check.port('perilune');
      let lunar=[];
      for(let j=0;j<3;j++){
        if(j>0)act(2);
        act(0);step(550);
        lunar.push(check.field.session.state.end?.status);
      }
      act(2);act(1);act(0);step(9,{turn:1,rise:1});
      if(!check.field.session.state.manualTicks)throw Error('manual control');
      act(5);
      if(check.field.busy)throw Error('landing camera');
      check.port('rift');act(0);
      let b=check.field.session.state;
      for(let j=0;j<1100&&b.phase==='combat'||j<1100&&b.phase==='cleared';j++){
        if(j%100===0)act(1);step();
      }
      const phase=b.phase;
      if(phase==='upgrade')act(0);
      const kills=b.stats.kills;
      check.port('neon');act(0);let r=check.field.session.state;
      for(let j=0;j<460&&!r.finished;j++){
        if(r.lap>0&&!r.boost&&r.energy>=25)act(4);
        step();
      }
      const score=r.score;
      act(0);step();const retry=check.field.session.state.time;
      check.field.release();
      return [lunar,phase,b.level,kills,r.finished,r.won,score,retry,check.field.busy];
    }""")
    print('Trainers',result,flush=True)
    assert result[0]==['success']*3 and result[1]=='upgrade' and result[2]==1 and result[3]>=9,result
    assert result[4] and result[5] and result[6]>200 and result[7]<.3 and not result[8],result


def rescue(p):
    data=p.evaluate("""()=>{
      check.port('perilune');
      const f=check.field;
      const act=i=>{if(!f.command(i))throw Error('missing button '+i);};
      const state=()=>f.session.state;
      const step=(steps,params={})=>{
        for(let i=0;i<steps;i++)f.tick(.08,{turn:0,fly:0,rise:0,pitch:0,yaw:0,...params},false);
      };
      const wins=()=>check.snapshot().journal.perilune?.wins||0;
      const start=wins();
      act(0);step(96);
      const before=state().tick;
      act(6);
      const diff=before-state().tick;
      step(3);
      if(diff!==600||state().tick!==before-600)throw Error('bad rewind');
      act(0);step(450);
      if(state().end?.status!=='success'||wins()!==start+1)throw Error('resumed landing');
      act(4);step(450);
      if(state().end?.status!=='success'||wins()!==start+1)throw Error('replay');
      act(2);act(2);act(2);act(0);step(490);
      if(state().end?.status!=='crash'||!state().events)throw Error('no engine fault');
      const fail=state().tick;
      act(3);step(640);
      const rescued=state();
      if(rescued.end?.status!=='success'||!rescued.events)throw Error('fault not preserved');
      act(2);act(1);act(0);step(150,{rise:-1});
      if(state().end?.status!=='crash')throw Error('failed manual descent expected');
      act(3);step(650);
      const manual=state().end?.status;
      act(5);
      return [diff,fail,rescued.tick,rescued.events,manual,wins()-start,f.busy];
    }""")
    print('Landing tape',data,flush=True)
    assert data[0]==600 and data[3:] == [1,'success',3,False],data


def tours(p):
    state=p.evaluate("""()=>{
      check.port('bay');
      let g=check.ground,f=check.field;
      f.command(0);
      for(let i=0;i<2500&&g.cruising;i++)check.move(.08);
      if(g.mode!=='car')throw Error('guide to tower');
      f.command(0);
      for(let i=0;i<60;i++)check.move(.08);
      const height=g.feet.y,up=f.busy;
      f.command(0);
      const out=g.mode==='walk'&&g.feet.y<8;
      check.port('luoshen');g=check.ground;f=check.field;
      f.command(0);for(let i=0;i<345;i++)check.move(.08);
      const z=g.feet.z-g.area.z;
      f.command(1);for(let i=0;i<480;i++)check.move(.08);
      const n=f.session.state.count;
      f.command(0);
      return [height,up,out,z,n,f.busy,g.clear(g.feet.x,g.feet.z)];
    }""")
    print('Tours',state,flush=True)
    assert state[0]>140 and state[1] and state[2] and state[3]<-100 and state[4]>=12 and state[5:]==[False,True],state


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        page=open_scene(b,1100,730)
        page.set_default_timeout(150000)
        page.evaluate("check.jump('ocean')")
        fails=[]
        for test in [flights,tide,arcade,rescue,tours]:
            try:
                test(page)
                print('PASS',test.__name__,flush=True)
            except Exception as err:
                fails.append(str(err));print('FAIL',test.__name__,str(err)[:500],flush=True)
        b.close()
        assert not fails and not errors,(fails,errors)
