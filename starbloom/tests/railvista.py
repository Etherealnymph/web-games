"""Check the imported RailVista models, kilometre scale and geographic transfers."""
from journey import sync_playwright, open_scene, errors, os

def check_rail(page):
    print(page.evaluate("""()=>{
      check.jump('ocean');config.quality='low';check.port('rail-delta');
      const B=SB.railVista(),R=B.Rail,n=SB.railNetwork(),roads=SB.earthRoads();
      const ok=(v,msg)=>{if(!v)throw Error(msg)};
      ok(R.trains.length===40&&R.routes.length===20&&n.halts.length===222&&n.adj.size===258,'missing railway');
      for(const h of n.halts){
        const line=h.lines[0],to=line.b;
        ok(h.station&&Math.hypot(h.station.x-h.x,h.station.z-h.z)<1.01,h.name);
        for(const end of [line.a,to]){
          const r=SB.trainTrip(h,end);
          const first=SB.sampleTrack(r,0),last=SB.sampleTrack(r,r.length);
          ok(SB.earthGeo.distance(first,h)<.01&&Math.hypot(last.x-end.x,last.z-end.z+25)<.01,h.id);
        }
        ok(roads.route(h.gate,to).length>0,'isolated '+h.name);
      }
      let g=check.ground;
      const walk=(turn,drive,n)=>{
        for(let i=0;i<n;i++)g.walk(check.cam,turn,drive,0,0,.05);
      };
      for(const side of [1,-1]){
        const start=g.feet.clone();
        walk(side,0,53);walk(0,1,158);
        const top=g.feet.clone();
        ok(Math.abs(top.y-SB.railPlatform-1.023)<.01,'stairs '+side+' '+top.y);
        ok(!g.change('car')&&g.mode==='walk','car on the platform');
        check.loadSnapshot(JSON.stringify(check.snapshot()));g=check.ground;
        ok(g.feet.distanceTo(top)<.01&&g.station===g.area,'station level not restored');
        if(side>0){
          walk(0,-1,158);walk(-side,0,53);
          ok(g.feet.distanceTo(start)<.03,'return to forecourt');
        }else{
          walk(0,1,31);
          ok(g.feet.z-g.area.z>=-19.78&&g.feet.z-g.area.z<-18.5&&g.feet.y>9,'platform edge');
        }
      }
      const train=(to)=>{ok(g.go(to,'rail',0)&&check.passage()>0&&g.mode==='train','boarding');for(let i=0;i<7;i++)g.railway.pace()};
      const tick=()=>g.walk(check.cam,0,0,0,0,.1);
      ok(g.local.parked.name.includes('云岫列车'),'parked');
      const h=SB.stopById('halt-delta-2'),start=g.area;
      train(h);
      ok(g.railway.trip.train===R.trains[R.routes.find(l=>l.id==='delta').featured],'rolling stock');
      const original=g.scene;let elapsed=0;
      for(let i=0;i<36;i++){
        check.move(.021);
        const trip=g.railway.trip,next=SB.earthGeo.metres(trip.remaining);
        const turns=document.getElementById('turns');
        ok(turns.firstElementChild.textContent.includes(next+' '+trip.goal),'next stop drift');
        ok(turns.lastElementChild.textContent==='终点 '+h.name+' · '+SB.earthGeo.metres(g.railway.remaining),'destination drift');
        ok(document.getElementById('playTip').textContent.includes(trip.goal+'　'+next),'distance out of sync');
      }
      while(g.cruising&&elapsed++<1500)tick();
      ok(g.station===h&&g.railway.trip.location+'站'===h.name&&g.railway.position>30000&&Math.abs(g.railway.position-SB.trainTrip(start,h).length)<.01,'wrong stop');
      check.loadSnapshot(JSON.stringify(check.snapshot()));g=check.ground;
      ok(g.station===h&&g.railway.ended,'restored station');
      g.stroll();ok(g.railway.walking,'platform unavailable');g.stroll();
      ok(g.change('walk')&&g.station===h,'disembark');
      const earth=g.scene;
      ok(g.feet.y>8&&!g.change('car'),'exit at platform');
      ok(g.elevator()&&check.passage()>40&&g.feet.y<1,'street lift');
      ok(g.go(SB.stopById('halt-delta-3'),'road',0),'station approach');
      g.autopilot();for(let i=0;i<6;i++)g.travelPace();for(let j=0;j<2600&&g.cruising;j++)tick();
      ok(!g.route&&g.mode==='car'&&g.station?.halt===3,'road transfer');
      ok(g.change('walk'),'car exit');train(start);
      ok(g.railway.trip.direction===-1&&g.railway.trip.location==='苏州南','reverse');
      for(let j=0;j<1800&&g.cruising;j++)tick();
      ok(g.railway.ended&&g.station===start&&g.scene===earth,'return');
      check.move(0);
      return ['PASS RailVista mid-line road transfer, platform and reverse service',n.halts.length,g.railway.trip.train.name];
    }"""),flush=True)
    page.set_default_timeout(120000)
    print(page.evaluate("""()=>{
      const g=check.ground,j=g.railway,r=check.renderer,c=check.cam,world=g.scene,views=[];
      g.render(r,c);
      const detail=j.detail;
      if(!(detail.train instanceof SB.railVista().RollingStock.Train)||detail.scene.parent!==world||detail.renderer!==r)
        throw Error('independent renderer or proxy stock');
      for(let i=0;i<12;i++){
        detail.view.change(i);check.move(.02);g.render(r,c);
        if(!detail.cam.position.toArray().every(Number.isFinite)||r.info.render.triangles<5000)throw Error('empty view '+i);
        views.push(detail.view.name);
      }
      g.stroll();check.move(.05);g.render(r,c);
      if(!detail.view.walk)throw Error('platform absent');
      g.stroll();g.change('walk');check.move(.05);g.render(r,c);
      if(detail.scene.parent||g.scene!==world)throw Error('corridor cleanup');
      return ['PASS original cameras and shared 3D renderer',views];
    }"""),flush=True)

def interchange(page):
    page.evaluate("check.port('rail-delta')")
    page.keyboard.press('1')
    page.keyboard.press('4')
    selection=page.evaluate("""()=>{
      const g=check.ground,line=g.station.lines[1];
      if(!g.scene.getObjectByName(line.name)||g.chosenStock==null)throw Error('station preview');
      return [line.id,g.chosenStock,line.a===g.station?line.b.id:line.a.id];
    }""")
    page.keyboard.press('e')
    assert page.evaluate('check.passage()>30')
    assert page.evaluate("""()=>{
      const g=check.ground;
      return [g.route.line,g.railway.trip.trainId,g.route.id]
    }""")==selection
    page.keyboard.press('e')
    page.evaluate("check.landAt(SB.stopById('halt-delta-2').gate)")
    page.keyboard.press('1')
    page.locator('#localActions [data-act=train]').click()
    assert page.evaluate('check.passage()>30')
    assert page.evaluate("check.ground.route.reverse&&check.ground.route.id==='rail-delta'")
    print('PASS selected service and train via E, reverse via board button',selection,flush=True)


def clearance(page):
    print(page.evaluate("""()=>{
      const {Rail:R,RollingStock}=SB.railVista(),T=THREE;
      const bounds=new T.Box3(),parent=new T.Group(),motors=new Set(),trouble=[];
      let coaches=0,edge=Infinity;
      for(const [i,model] of R.trains.entries()){
        const trip=new R.Trip({route:i%R.routes.length,train:i,start:1,stop:0});
        trip.track.point=(s,side=0,up=0)=>({x:side,y:up,z:trip.d-s,yaw:0,sn:0,cs:1,grade:0});
        const stock=new RollingStock.Train(parent,trip);
        trip.doors=1;stock.pose(trip.d,.75);
        if(stock.type!==model||!stock.cars.length)throw Error('wrong model '+i);
        for(const car of stock.cars){
          car.root.updateWorldMatrix(true,true);
          bounds.makeEmpty();
          car.root.traverseVisible(o=>{
            if(!o.isMesh)return;
            // fleet.js projects a horizontal contact shadow 5.346 m wide.
            if(o.geometry.type==='PlaneGeometry'&&o.material.transparent&&
               Math.abs(o.rotation.x+Math.PI/2)<1e-6&&o.position.y===.058)return;
            bounds.expandByObject(o,true);
          });
          const gap=4.76-Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x));
          if(!Number.isFinite(gap)||gap<-.005||Math.abs(bounds.min.y)>.25){
            trouble.push([i,car.number,gap.toFixed(3),bounds.min.y.toFixed(3)]);
          }
          edge=Math.min(edge,gap);coaches++;
        }
        motors.add(model.type);
        stock.remove();
      }
      if(trouble.length)throw Error('platform clearance '+trouble.length+' '+JSON.stringify(trouble.slice(0,12)));
      return ['PASS platform clearance',R.trains.length,coaches,[...motors],edge.toFixed(3)];
    }"""),flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.getenv('BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        p=open_scene(b,940,600)
        check_rail(p)
        interchange(p)
        clearance(p)
        assert not errors,errors
        b.close()
