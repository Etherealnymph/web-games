"""Exercise district streaming without depending on frame rates or a network."""
from journey import open_scene, errors, os, sync_playwright


def exercise(page):
    page.evaluate("""()=>{
      const setup=SB.stageMap;
      const stats=window.streamStats={staged:0,partial:0,abandoned:0,peak:0};
      SB.stageMap=p=>{
        const job=setup(p);
        stats.staged++;
        return {
          advance(budget){
            const ready=job.advance(budget);
            if(!ready)stats.partial++;
            return ready;
          },
          drop(){stats.abandoned++;job.drop();}
        };
      };
      window.stationBoards=new Set();
      window.sampleBoards=()=>{
        const current=new Set(),props=check.renderer.properties;
        check.ground?.scene.traverse(o=>{
          for(const m of [].concat(o.material||[])){
            if(m.map&&m.customProgramCacheKey()==='stationplate'&&props.get(m.map).__webglTexture){
              current.add(m.map);stationBoards.add(m.map);
            }
          }
        });
        for(const texture of stationBoards){
          if(current.has(texture))continue;
          if(props.get(texture).__webglTexture)throw Error('station board left on GPU '+texture.id);
          stationBoards.delete(texture);
        }
        return current.size;
      };
      // Load a real station and train textures, then evict them while the
      // renderer stays alive. Count actual GPU uploads, not material objects.
      check.port('rail-delta');
      const cam=check.cam.clone(),{x,z}=check.ground.area;
      cam.position.set(x,24,z+43);cam.lookAt(x,10,z-25);
      check.ground.render(check.renderer,cam);
      if(sampleBoards()===0)throw Error('no platform signs were drawn');
      check.port('home');
      sampleBoards();
      window.startWorld=check.ground;
    }""")
    snapshots=[]
    for i in range(3):
        values=page.evaluate("""()=>{
          const {ground:g,renderer,cam}=check,G=SB.earthGeo;
          const stats=window.streamStats,scene=g.scene;
          const assert=(v,s)=>{if(!v)throw Error(s)};
          function travel(id,road=false,redirect=false){
            const p=G.index.get(id);
            assert(g.go(p,road?'road':'air',0),'route missing '+id);
            if(road)g.autopilot();
            let diverted=false;
            for(let j=0;j<4200&&g.cruising;j++){
              if(g.pace<4096)g.travelPace();
              g.walk(cam,0,0,0,0,.1);
              assert(g===window.startWorld&&g.scene===scene,'replaced surface');
              assert(Number.isFinite(g.feet.x+g.feet.y+g.feet.z),'invalid position');
              stats.peak=Math.max(stats.peak,g.loaded);
              if(j%80===1){g.render(renderer,cam);sampleBoards();}
              if(redirect&&!diverted&&g.height>390){
                assert(g.go(G.index.get('home'),'air',0),'could not divert');
                diverted=true;
              }
            }
            assert(diverted===redirect,'missed flight');
            const goal=redirect?G.index.get('home'):p;
            assert(!g.cruising&&g.area===goal&&G.distance(g.feet,goal.gate)<.2,'arrival '+id);
            assert(g.clear(g.feet.x,g.feet.z)&&g.above(g.feet.x,g.feet.z)!==null,'lost ground '+id);
            for(let j=0;j<75;j++)g.walk(cam,0,0,g.bearing,0,.025);
            g.render(renderer,cam);
          }
          travel('city12',true);
          travel('uestc');
          travel('home');
          travel('air-JFK',false,true);
          travel('air-JFK');
          travel('home');
          // Observe the same panorama each trip. Depending on which way
          // we landed, an unvisited camera frustum can leave textures cold.
          const eye=cam.clone();
          for(let i=0;i<4;i++){
            const a=i*Math.PI/2;
            eye.position.set(g.feet.x,16,g.feet.z);
            eye.lookAt(g.feet.x+Math.cos(a)*105,4,g.feet.z+Math.sin(a)*105);
            g.render(renderer,eye);
          }
          assert(stats.peak<=7&&stats.partial>0&&stats.abandoned>0,'stream scheduler '+JSON.stringify(stats));
          return {...renderer.info.memory,...stats,activeSigns:sampleBoards()};
        }""")
        snapshots.append(values)
        print('PASS drive, campus, diversion, ocean crossing, return',i+1,values,flush=True)
    # A fresh scene may upload a few additional meshes for a slightly
    # different view. Repeated identical trips must not retain entire districts.
    assert snapshots[-1]['geometries']<=snapshots[0]['geometries']+20,snapshots
    assert snapshots[-1]['textures']<=snapshots[0]['textures']+2,snapshots
    page.evaluate("check.launch()")
    page.wait_for_function("!check.ground")
    assert page.evaluate("sampleBoards()")==0
    after=page.evaluate("check.renderer.info.memory")
    assert after['geometries']<snapshots[-1]['geometries'] and after['textures']<snapshots[-1]['textures'],after
    print('PASS district disposal on return to orbit',after,flush=True)


if __name__ == '__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
                                    args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        p=open_scene(browser,1040,640)
        p.set_default_timeout(90000)
        exercise(p)
        assert not errors,errors
        browser.close()
