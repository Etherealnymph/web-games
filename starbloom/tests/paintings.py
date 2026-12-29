"""Check the original Virworld elevations, stations and rooms in the Earth scene."""
from journey import game, open_scene, errors, os, sync_playwright


def painting(page,ident):
    page.evaluate("id=>{check.port(id);check.move(.08)}",ident)
    page.keyboard.press('e')
    first=page.evaluate("""()=>{
        const g=check.ground,site=g.area,ride=g.local.ride,rail=ride.rail;
        if(g.mode!=='tour')throw Error('not boarded '+site.id);
        for(let k=0;k<240;k++){
          const v=ride.curve.getPointAt(k/240);
          if(!Number.isFinite(v.y)||!SB.earthGeo.contains(site,v.x+site.x,v.z+site.z))throw Error('outside map '+k);
        }
        if(site.painting.stops.length!==ride.stops.length)throw Error('stale stops');
        for(const o of ride.stops){
          if(!g.findPoint(o.x+site.x,o.z+site.z))throw Error('inaccessible '+o.name);
          if(!site.spots.some(a=>a.name===o.name))throw Error('no map marker '+o.name);
        }
        const count=g.local.docks.filter(d=>g.findPoint(site.x+d.x,site.z+d.z)).length;
        for(let k=0;k<74;k++)check.move(.091);
        if(!check.field.command(4)||!g.cloudStop)throw Error('no booking');
        // Capture the booking in the same frame. The next stop can be just
        // three metres away, especially if a screenshot waits on the GPU.
        check.booked={pt:g.feet.clone(),name:g.cloudStop.name,data:JSON.stringify(check.snapshot())};
        return [site.id,ride.stops.length,Math.round(rail.route.length),count,g.cloudStop.name];
    }""")
    assert first[0]==ident and first[3]==2,first
    if os.environ.get('STARBLOOM_SHOTS'):
        page.evaluate("document.getElementById('notice').hidden=true")
        page.screenshot(path=game/'.work'/('cloud-'+ident+'.jpg'),quality=92)
    result=page.evaluate("""id=>{
        const {pt,name,data}=check.booked;
        delete check.booked;
        check.loadSnapshot(data);check.move(.001);
        const g=check.ground,scene=g.scene;
        if(g.mode!=='tour'||name!==g.cloudStop?.name||pt.distanceTo(g.feet)>1.2)
          throw Error('booking restore '+id+' '+pt.distanceTo(g.feet));
        const target=g.cloudStop;
        for(let j=0;j<1600&&g.mode==='tour';j++)check.move(.091);
        if(g.mode!=='walk'||g.area.id!==id)throw Error('stop '+name);
        const q={x:g.feet.x-g.area.x,z:g.feet.z-g.area.z},gap=SB.earthGeo.distance(q,target);
        if(gap>18)throw Error('distant stop '+gap);
        const rooms=[];
        for(const a of g.local.rooms){
          const at=g.findPoint(g.area.x+a.door.x,g.area.z+a.door.z);
          if(!at)throw Error('no door '+a.title);
          g.feet.copy(at);check.move(.02);
          const field=check.field,act=()=>field.session.hud().actions[5];
          if(act()!=='入室')throw Error('door '+a.title+' '+act()+' '+field.session.hud().tip);
          field.command(5);check.move(.03);
          if(act()!=='出门')throw Error('inside '+a.title+' '+act()+' '+field.session.hud().tip);
          if(scene!==g.scene||!g.clear(g.feet.x,g.feet.z))throw Error('interior collision '+a.title);
          rooms.push(a.title);
          field.command(5);check.move(.03);
          if(act()!=='入室')throw Error('front porch '+a.title);
        }
        if(g!==check.ground||scene!==g.scene)throw Error('world changed');
        return [gap,rooms];
    }""",ident)
    print('PASS original cloud rail, live boarding and saved stop',first,result,flush=True)
    return first[1],len(result[1]),first[3]


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.environ.get('STARBLOOM_BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        page=open_scene(b,1210,787)
        page.set_default_timeout(120000)
        # Regressions in the instance buffer adapter once generated thousands
        # of console warnings per trip and stalled the rendering thread.
        page.on('console',lambda m:errors.append(m.text) if 'updateRange() is deprecated' in m.text and not errors else None)
        page.on('pageerror',lambda e:print(e.stack[:400],flush=True))
        page.evaluate("check.jump('ocean')")
        areas=['jiangshan','fuchun','luoshen','qingming']
        stats=[painting(page,s) for s in areas]
        assert list(map(sum,zip(*stats)))==[33,10,8]
        assert not errors,errors
        b.close()
