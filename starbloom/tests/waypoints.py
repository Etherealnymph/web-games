"""Exercise real Earth routes and on-site guidance without neighbouring games."""
from journey import open_scene, errors, sync_playwright, os


def buildings(page):
    totals=[0,0]
    unreachable=[]
    groups=page.evaluate("""()=>SB.earthPlaces.filter(a=>a.campus||a.precinct).map(a=>[a.id,a.campus?0:1])""")
    for name,category in groups:
        count,closest,failures=page.evaluate("""id=>{
            check.port(id);
            const g=check.ground,a=g.area;
            let worst=0;
            const failures=[];
            for(const stop of a.spots){
              if(SB.earthGeo.distance(stop,g.feet)<1)continue;
              const plan=g.preview(stop);
              if(!plan||!Number.isFinite(plan.length)){failures.push(stop.name);continue;}
              const gap=SB.earthGeo.distance(plan.points.at(-1),stop);
              worst=Math.max(gap,worst);
              if(gap>18)failures.push(stop.name+' '+gap);
            }
            return [a.spots.length,worst,failures];
        }""",name)
        if failures:unreachable.append((name,failures))
        totals[category]+=count
        print('FAIL' if failures else 'PASS',name,count,'landmarks, longest final walk',round(closest,2),'m',failures,flush=True)
    assert not unreachable,unreachable
    assert totals==[130,84],totals
    # The adjacent Beijing surveys used to count the palace twice. Keep
    # exactly one of each destination, including the southern axis.
    assert page.evaluate("""()=>{
        const G=SB.earthGeo,keys=['forbidden','beijing'];
        const spots=keys.flatMap(id=>G.index.get(id).spots.map(q=>q.name));
        const db=G.places.filter(p=>p.precinct?.native);
        return new Set(spots).size===spots.length&&spots.includes('天坛 · 祈年殿')&&
            spots.includes('太和殿')&&spots.includes('钟鼓楼')&&db.length===5&&
            db.reduce((n,p)=>n+p.precinct.details.length,0)===13;
    }""")


def parking(page):
    for ident,j in [('zijingang',24),('uestc',18),('shahe',12),('tokyo',1),('city1',3)]:
        result=page.evaluate("""([id,i])=>{
          check.port(id);
          const g=check.ground,site=g.area,node=site.spots[i],scene=g.scene;
          if(!g.go(node,'road',g.bearing))throw Error('no route '+node.name);
          g.autopilot();g.travelPace();g.travelPace();
          for(let k=0;k<3000&&g.cruising;k++)check.move(.075);
          if(g.route||g.mode!=='car'||g.area!==site||g.scene!==scene)throw Error('stuck '+node.name);
          check.board('car');check.move(.01);
          return [node.name,SB.earthGeo.distance(g.feet,node),g.mode];
        }""",[ident,j])
        assert result[1]<18 and result[2]=='walk',result
        print('PASS real car to',result,flush=True)


def guidance(page):
    for name in ['city0','chip','field','japan','luoshen','wafer']:
        res=page.evaluate("""id=>{
          check.port(id);check.move(.08);
          if(id==='city0')check.field.command(1);
          const goal=check.field.objective;
          if(!goal||!goal.name||goal.site!==check.ground.area||!SB.earthGeo.contains(goal.site,goal.x,goal.z))
            throw Error('missing objective '+id);
          return [goal.name,Math.floor(SB.earthGeo.distance(check.ground.feet,goal))];
        }""",name)
        page.keyboard.press('t')
        page.locator('#zoomIn').click()
        page.locator('#zoomIn').click()
        page.keyboard.press('Escape')
        assert not errors,errors
        print('PASS radar and zoom',name,res,flush=True)
    page.evaluate("check.port('air-JFK');check.board('plane');check.move(.05)")
    assert not page.evaluate("check.field.active")
    print('PASS ordinary flyovers cannot reset the plane to a task runway',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        browser=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),
            args=['--enable-unsafe-swiftshader','--disable-background-networking'])
        p=open_scene(browser,1180,760)
        p.set_default_timeout(120000)
        p.evaluate("check.jump('ocean')")
        buildings(p)
        parking(p)
        guidance(p)
        assert not errors,errors
        browser.close()
