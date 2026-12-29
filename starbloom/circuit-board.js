'use strict';
// Mount the fabricated SimQuest parts directly on the Earth inspection route.
// All dimensions here are local metres relative to the district centre.
Object.assign(SB,(()=>{
  const {T,V,games:{Silk,BoardKit}}=SB;
  function makeCircuitBoard(scene){
    const kit=BoardKit(scene);
    const paper=new T.Mesh(new T.PlaneGeometry(Silk.L*11,Silk.D*12),new T.MeshLambertMaterial({map:kit.mask(),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-5}));
    paper.rotation.x=-Math.PI/2;paper.position.set(0,.074,-17);scene.add(paper);
    const drone=kit.Art.probe(scene,true);
    drone.body.visible=false;
    let die,fuse;
    function component(id,x,z,r,h){
      const mesh=kit.component(id);
      mesh.name='PCB / '+id;
      if(id==='F1')fuse=mesh.getObjectByName('fuse-link');
      if(id==='D1')for(const lamp of kit.io)lamp.shell.material=lamp.shell.material.clone();
      // Preserve the road, timing gates and physical clearance of the outdoor
      // circuit. Measure before instancing, excluding emissive sprite halos.
      const bounds=new T.Box3();
      mesh.updateWorldMatrix(true,true);
      mesh.traverse(m=>{
        if(!m.isMesh)return;
        if(m.material.metalness>.32)m.material.metalness=.32;
        if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
        bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
      });
      const dim=bounds.getSize(new V()),at=bounds.getCenter(new V());
      const d=id==='J3'?r*.6:id==='D1'?r*1.99:r*2;
      mesh.scale.set(d/dim.x,(id==='U1'?h-.44:h)/dim.y,r*1.68/dim.z);
      mesh.position.set(x-at.x*mesh.scale.x,.058-bounds.min.y*mesh.scale.y,z-at.z*mesh.scale.z);
      if(id!=='F1'&&id!=='D1')kit.Art.batch(mesh);
      scene.add(mesh);
      if(id==='U1'){
        die=kit.makeDie();
        for(const led of kit.banks)led.material=led.material.clone();
        die.position.set(x,h+.048,z);die.visible=true;
        die.traverse(m=>{if(m.material?.metalness>.32)m.material.metalness=.32;});
      }
    }
    const diePoint=(x,z,y=1)=>new V(die.position.x+x,die.position.y+y,die.position.z+z);
    return {component,diePoint,kit,drone,get die(){return die;},get fuse(){return fuse;}};
  }
  function instruments(s,pins){
    const {Circuit:C}=SB.games,{g,cam}=s,board=g.local.pcb;
    const {kit,drone,diePoint}=board;
    const traces=[Silk.routes,Silk.dieRoutes];
    const inspect=s.group(),heat=s.group();
    const courses=[];
    const dots=C.components.map(a=>{
      const {x,z,led}=pins.get(a.id);
      const cloud=s.ball(0xffaa58,x,led.position.y,z,11,11,11,inspect,true);
      cloud.material=cloud.material.clone();cloud.material.transparent=true;cloud.material.opacity=.58;
      cloud.material.depthWrite=false;
      return cloud;
    });
    const marked=s.ring(0xffce42,0,0,0,.55,heat);
    const pulse=s.ball(0xff633e,0,0,0,.52,.52,.52,heat,true);
    const draw=s.group();
    const wire=(x,z,onChip)=>onChip?diePoint(x,z,1):new V(x*11,9,z*12-17);
    for(let d=0;d<2;d++){
      for(const trace of traces[d]){
        const line=s.group(0,0,0,draw),points=trace.path.map(([u,v])=>wire(u,v,d));
        const arc=new T.CurvePath();
        for(let i=1;i<points.length;i++){
          const a=points[i-1],b=points[i];
          s.line(new T.Color(trace.color).getHex(),d?.042:.31,line)(a,b);
          arc.add(new T.LineCurve3(a,b));
        }
        line.visible=false;
        courses.push({trace,d,line,arc,length:arc.getLength()});
      }
    }
    let live=false,d=0,index=0,view=false,auto=true,hologram=false,close=false,t=0,repair=null,gap=Infinity;
    const selected=()=>courses[d?Silk.routes.length+index:index];
    const target=(k)=>({pll:'PLL',logic:'ALU',memory:'SRAM',clockTrace:'PLL'})[k];
    function open(key){
      live=true;view=false;d=target(key)?1:0;
      index=0;t=.04;auto=true;hologram=close=false;
      g.halt();s.steer(0);
    }
    function release(){
      live=view=close=hologram=false;repair=null;gap=Infinity;
      draw.visible=inspect.visible=heat.visible=drone.body.visible=false;
      for(const layer of kit.layers)layer.position.y=0;
    }
    release();
    function command(i,tip){
      repair=null;
      if(i===6){release();return true;}
      if(i===3){view=!view;close=false;return true;}
      if(!view){
        if(i===4){d=1-d;index=0;t=0;hologram=false;return true;}
        if(i===5){s.notify(tip,4500);return true;}
        return false;
      }
      if(i===0){index=(index+1)%traces[d].length;t=0;auto=true;}
      if(i===1){d=1-d;index=0;hologram=false;t=0;}
      if(i===2)close=!close;
      if(i===4)auto=!auto;
      if(i===5)hologram=!hologram;
      return true;
    }
    function update(dt,input,model,read,key,bit,seed){
      board.fuse.visible=model.fuse;
      for(const [i,led] of kit.banks.entries())
        led.material.color.setHex(model.cells[i]?0x82eaff:0x183149);
      for(const [i,flag] of [read.output,read.link,read.stable,read.valid&&model.boot].entries()){
        const item=kit.io[i];item.halo.visible=flag;item.shell.material.color.setHex(flag?0x88ffb4:0x2d4f53);
      }
      if(!live)return;
      const q=selected(),a=input.yaw||0;
      const raise=d&&hologram?1:0;
      for(const [i,layer] of kit.layers.entries())layer.position.y=raise*[.27,.64,1.16][i];
      inspect.visible=!d&&hologram;
      if(inspect.visible)for(const [i,dot] of dots.entries()){
        const id=C.components[i].id,h=read.temperature(id);
        dot.material.color.setHex(h>51?0xff2b31:h>34?0xffc64e:0x2588ff);
        dot.scale.setScalar(8+Math.max(0,h-24)*.12);
      }
      draw.visible=view;
      heat.visible=true;
      for(const other of courses)other.line.visible=other===q;
      q.line.position.y=raise*1.16;
      const bus=d?C.blocks.find(a=>a.id===target(key)):null;
      marked.visible=!!bus&&!view;
      if(bus){
        const cell=key==='memory';
        const x=bus.x+(cell?(bit%4-1.5)*.93:0),z=bus.z+(cell?((bit>>2)-1.5)*1.063:0);
        marked.position.copy(diePoint(x,z,.73+raise*1.16));
        marked.scale.setScalar(cell?.49:1.94);
      }
      const fault=C.fault(key,seed);
      pulse.visible=!!(fault&&Number(fault.layer==='die')===d&&(!view||q.trace.name===fault.name));
      if(pulse.visible){
        pulse.position.copy(wire(fault.x,fault.z,d));
        pulse.position.y+=raise*1.16;
        pulse.scale.setScalar((d?.42:2.5)*(.92+.24*Math.sin(s.time*7)));
      }
      drone.body.visible=view;repair=null;gap=Infinity;
      if(view){
        if(input.fly||input.brake)auto=false;
        if(input.fly||auto)t=(t+dt*(input.fly?.24*input.fly:.108)+1)%1;
        const point=q.arc.getPoint(t),dir=q.arc.getTangent(t),k=d?.44:3.9;
        if(pulse.visible){
          gap=Math.hypot(point.x-pulse.position.x,point.z-pulse.position.z);
          if(gap<k*.91)repair=key;
        }
        point.y+=k*.41+raise*1.16;
        drone.body.position.copy(point);drone.body.rotation.y=Math.atan2(-dir.x,-dir.z);
        drone.body.scale.setScalar(k);drone.halo.rotation.z+=dt*2.8;
        if(close){
          const eye=point.clone().addScaledVector(dir,-k*5.7);
          eye.y+=k*3.9;eye.x+=Math.sin(a)*k*3;
          s.look(eye,point.clone().addScaledVector(dir,k*1.95));return;
        }
      }
      // Frame the active block on a narrow display so a fingertip can
      // select a single SRAM cell. The full die is still visible in trace mode.
      const detail=bus&&!view&&cam.aspect<.88;
      const center=detail?diePoint(bus.x,bus.z,.56+raise*1.16):d?diePoint(0,0,.42):new V(0,1.1,-17);
      const distance=(detail?4.4:d?16.7:175)*Math.max(1,1.34/cam.aspect);
      const offset=new V(Math.sin(a)*.37,.89,Math.cos(a)*.46);
      s.look(center.clone().addScaledVector(offset,distance),center);
    }
    function panel(model,key){
      if(!live)return model;
      const q=selected(),kind=d?'片内':'主板';
      if(view)return {
        title:kind+'巡线 · '+q.trace.name,value:Math.floor(t*100)+'%',ratio:t,
        tip:(d?'U1 · '+(index+1)+' / 5':'PCB · '+(index+1)+' / 11')+'　W / S 手动巡线\n'+
          (pulse.visible?(repair?'已定位断点 · 按 5 接通':'断线 · 距红点 '+gap.toFixed(2)+' m'):model.value+'　'+(auto?'自动巡线':'手动定位')),
        actions:['换线',d?'回主板':'进芯片',close?'俯视':'跟随','检修',auto?'暂停':'继续',
          repair?'修复断线':hologram?'复原':d?'分层':'热成像','退出探针']
      };
      return {...model,title:kind+' · '+(target(key)||model.title.replace('SimQuest · ','')),
        actions:[...model.actions.slice(0,3),'巡线',d?'回主板':'进芯片','提示','退出探针']};
    }
    function tap(u,v,key,choose){
      if(!live)return false;
      const p=s.ground(u,v,d?board.die.position.y+.52+(hologram?1.16:0):.06);
      if(!p)return true;
      if(view){
        const point=s.ground(u,v,d?board.die.position.y+1+(hologram?1.16:0):9);
        if(!point)return true;
        let best=d?.68:8,found=false;
        for(const [i,route] of courses.filter(c=>c.d===d).entries()){
          let prev=0;
          for(const segment of route.arc.curves){
            const edge=new T.Line3(segment.v1,segment.v2),f=edge.closestPointToPointParameter(point,true);
            const distance=edge.at(f,new V()).setY(point.y).distanceTo(point);
            if(distance<best){
              t=(prev+f*segment.getLength())/route.length;
              best=distance;index=i;auto=false;found=true;
            }
            prev+=segment.getLength();
          }
        }
        if(found)return true;
      }
      if(!d)return false;
      p.sub(board.die.position);
      if(key==='memory'&&!view){
        const x=Math.round((p.x-4.05)/.93+1.5),z=Math.round((p.z+1.22)/1.063+1.5);
        if(x>=0&&x<4&&z>=0&&z<4){choose(4*z+x);return true;}
      }
      const nearest=C.blocks.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
      s.notify(nearest.name+' · '+nearest.info,4200);return true;
    }
    return {open,release,command,update,tap,panel,get active(){return live;},get fault(){return repair;},
      get state(){return {live,layer:d,route:view?selected().trace.name:null,fraction:t,close,hologram,repair};}};
  }
  return {makeCircuitBoard,boardInstruments:instruments};
})());
