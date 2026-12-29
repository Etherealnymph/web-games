"""Play all on-site time trials with steering and throttle inputs, without teleporting past checkpoints."""
from journey import open_scene, errors, sync_playwright, os


def trial(p, area, index):
    p.evaluate("""([id,index])=>{
      const a=SB.earthIndex.get(id);
      if(a.zone?.courses){
        const [x,,z]=a.zone.courses[index].start;
        check.landAt({x:a.x+x,z:a.z+z});
      }else if(id==='signal'){
        const [x,z]=SB.globeData.play.signals[index].path[0];
        check.landAt({x:a.x+x,z:a.z+z});
      }else check.port(id);
    }""",[area,index])
    p.keyboard.press('y')
    result=p.evaluate("""()=>{
      let g=check.ground;
      if(!g.trial)throw Error('not started '+g.area?.id);
      const {id,course}=g.trial;
      const assert=(v,s)=>{if(!v)throw Error(id+' '+s)};
      let frames=0,read=false;
      for(;frames<2100&&g.trial;frames++){
        const t=g.trial,q=t.points[t.i],d=SB.earthGeo.distance(g.feet,q);
        const a=g.guidance().delta;
        if(!read&&t.i>=2){
          const snapshot=check.snapshot();
          check.loadSnapshot(JSON.stringify(snapshot));g=check.ground;
          assert(g.trial?.i===t.i&&g.trial.t===t.t,'lost progress');
          if(t.rings){
            const restored=g.trial.rings;
            assert(restored&&restored.combo===t.rings.combo&&restored.perfect===t.rings.perfect&&
              restored.charge===t.rings.charge&&restored.longest===t.rings.longest,'lost combo');
          }
          read=true;continue;
        }
        const plane=g.mode==='plane',turn=SB.clamp(-a*3.6,-1,1);
        // The road car now steers through its rolling wheels. Keep moving at
        // manoeuvring speed in a tight turn, as on a real vehicle.
        const gas=plane?+(Math.abs(a)<=.22):Math.max(.13,Math.min(.57,d*.021,.19+.54/(1+14*a*a)));
        const prev=g.feet.clone();
        g.walk(check.cam,turn,gas,0,0,.08,false,0,plane&&(Math.abs(a)>.22||frames<22));
        assert(prev.distanceTo(g.feet)<5,'discontinuity');
      }
      const records=check.snapshot().records;
      assert(read&&records[id]>0,'unfinished '+g.guidance()?.instruction);
      const stats=check.snapshot().journal[id.split('-')[0]];
      assert(stats?.medals>=1,'no trial medal');
      if(id.startsWith('windward'))assert(stats['flag'+(400+Number(id.at(-1)))]>0,'no perfect rings');
      const saved=JSON.stringify(check.snapshot());
      check.loadSnapshot(saved);
      assert(check.snapshot().records[id]===records[id]&&!check.ground.trial,'record restore');
      return [id,course.name,course.points.length,records[id]];
    }""")
    assert result[0] == area+'-'+str(index),result
    print('PASS',result[:3],flush=True)


if __name__ == '__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
                                    args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        page=open_scene(browser,1090,690)
        page.set_default_timeout(120000)
        page.evaluate("check.jump('ocean')")
        for area in ['front0','front1','front2','isles0','isles1','isles2','windward','signal','rift','chip','field','neon']:
            for index in range({'windward':3,'signal':4}.get(area,1)):
                trial(page,area,index)
        page.keyboard.press('y')
        page.keyboard.press('Escape')
        assert page.evaluate('!check.ground.trial')
        assert not errors,errors
        browser.close()
