'use strict';
// Outdoor circuits and landing exhibits use the same components and waypoints
// as their companion games. These footprints are shared with the Earth map.
Object.assign(SB,(()=>{
  const {T,globeData:{play}}=SB;
  const ink=0x20314a,glass=0x417087,teal=0x49e6bc,gold=0xffbd45,red=0xef6861,
    cream=0xf9f3d3,silver=0xb3cdd1,copper=0xc77942;
  const spectrum=[0x65e9ff,0xc7a1ff,0xffac52,0x7ff4bc];
  function exhibitPlan(c,p){
    const {kind}=p;
    if(kind==='chip'){
      c.fillStyle='#1f5553';c.fillRect(-94.6,-85.4,189.2,136.8);
      for(const {color,path} of SB.games.Silk.routes){
        c.beginPath();
        for(const [x,z] of path)c.lineTo(11*x,12*z-17);
        c.strokeStyle=color;c.lineWidth=1.1;c.stroke();
      }
      c.beginPath();
      c.fillStyle='#8ca7ae';
      for(const [id,,x,z] of play.chip){
        const r=id==='U1'?11:5;c.fillRect(x-r,z-r,r*2,r*2);
        c.fillStyle='#eab66b';c.fillRect(x-r,z+r,2*r,1);c.fillStyle='#8ca7ae';
      }
    }else if(kind==='wafer'){
      c.fillStyle='#436477';c.fillRect(-27,-117.5,54,151);
      c.fillStyle='#e2d6ba';c.fillRect(-5.5,18.6,11,21.4);
      for(const s of [-1,1]){
        c.fillStyle='#86a2b1';c.fillRect(34*s-7.5,-62,15,66);
        c.fillStyle='#4ec6b0';
        for(let j=0;j<4;j++)c.fillRect(34*s-3,-10-j*12,6,6);
      }
      c.fillStyle='#698b9e';c.fillRect(-9.33,-111,18.66,129.66);
      c.fillStyle='#d7e8ef';c.fillRect(-2.7,-109,6,129.6);
      for(const x of [-8.2,4.14])for(let i=0;i<22;i++){
        c.fillStyle=i%2?'#185377':'#4ca898';c.fillRect(x,1-i*4.87,4.18,4.3);
      }
    }else if(p.launch){
      const {x,z,type}=p.launch;
      c.fillStyle='#527689';c.fillRect(x-34.5,z-37,69,74);
      c.fillStyle='#93aab7';c.fillRect(type==='falcon'?-87:-76,-74,24,35);
      c.fillStyle='#e7aa62';c.fillRect(x-12,z-12,24,24);
      c.fillStyle='#bb5e39';c.beginPath();c.arc(x,z,6,0,Math.PI*2);c.fill();
      c.fillStyle='#ceeff9';c.fillRect(x+10,z-6,9,10);
      c.fillStyle='#82a6b6';c.fillRect(x-9,z+38,18,18);
      c.fillRect(Math.min(x,0)-5,16,Math.abs(x)+10,10);
      if(kind==='lunar'){
        c.fillStyle='#718591';c.fillRect(28.5,-65.5,63,63);
        c.strokeStyle='#ffdb81';c.lineWidth=1.6;c.beginPath();c.arc(60,-34,6,0,Math.PI*2);c.stroke();
        c.fillStyle='#fff4d0';c.fillRect(58,-36,4,4);
      }
      c.beginPath();
    }else if(kind==='signal'){
      for(const [i,a] of play.signals.entries()){
        c.beginPath();for(const pt of a.path)c.lineTo(...pt);
        c.lineWidth=3;c.strokeStyle='#'+spectrum[i].toString(16);c.stroke();
      }
      c.beginPath();
    }else if(kind==='field'){
      for(const [i,[x,,z]] of play.nodes.entries()){
        c.fillStyle='#'+spectrum[i].toString(16);c.beginPath();c.arc(x*15,z*15-10,4,0,Math.PI*2);c.fill();
      }
      c.beginPath();
    }else if(kind==='eco'){
      for(let i=-1;i<=1;i++){
        c.fillStyle=['#339879','#3988a0','#a99a55'][i+1];c.beginPath();c.arc(i*59,-22,28,0,Math.PI*2);c.fill();
      }
      c.beginPath();
    }
  }
  function* exhibitSections(p,scene,b,lit,solid){
    let pcb,flightCourse;
    const stops=[],trials=[],rng=SB.R(486+p.order*37),board=SB.roadBoard;
    const stop=(name,x,z,radius=5)=>{const s={name,x,z,radius};stops.push(s);return s;};
    const pad=(x,z,w,d,color)=>b.box(x,.025,z,w,.032,d,color);
    const trial=(name,points=stops,start)=>trials.push({name,points,start,mode:'car'});
    if(p.kind==='chip'){
      pcb=SB.makeCircuitBoard(scene);
      yield;
      const pads=new Map();
      for(const [id,name,x,z] of play.chip){
        yield;
        const ic=id[0]==='U',cap=id[0]==='C',r=id==='U1'?10.5:ic?6:4.1;
        const h=ic?5.4:cap?7.2:3.1;
        pcb.component(id,x,z,r,h);
        solid(x,z,r*2.1,r*1.83);
        board(scene,id+' · '+name,x,h+1.01,z+r*.82,0,Math.max(9.5,r*1.76),2.09,'#1b4a59');
        const approach=id==='J2'?[x-r-5,z]:id==='C1'?[x+9.3,z-r-3.5]:id==='D1'?[x,z-r-5]:
          [x,z+r+(['F1','U2'].includes(id)?9.7:4.6)];
        pads.set(id,stop(id+' '+name,...approach,3.65));
      }
      trial('电路巡检',[{x:-62,z:30,name:'供电入口',radius:5},
        ...['F1','U2','C1','J2','U1','D1'].map(id=>pads.get(id))]);
    }else if(p.kind==='signal'){
      pad(0,-6,201,183,0x113d50);
      for(const [i,{name,from,to,parts,path}] of play.signals.entries()){
        yield;
        const color=spectrum[i],points=[];
        for(let j=1;j<path.length;j++){
          if(j%20===0)yield;
          const [x,z]=path[j-1],[u,v]=path[j];
          for(const s of [-1,1])lit.line(x+3.8*s,.135,z,u+3.8*s,.135,v,.15,color);
          lit.line(x,.073,z,u,.073,v,.051,gold);
        }
        const [a,v]=path[0];
        for(const s of [-1,1])b.cyl(a+6*s,3.6,v,.27,.27,7.2,silver,8);
        board(scene,name,a,7.35,v,0,14,2.7,'#224258');
        stop(name+' · '+from,a,v);
        for(let j=0;j<parts.length;j++){
          const [x,z]=path[Math.round((j+1)*62/parts.length)],u=x+8;
          b.box(u,1.9,z,3.6,3.8,6,j%2?ink:glass);
          lit.box(u,3.94,z,3.84,.38,6.15,color);
          board(scene,parts[j],u,2.4,z+3.1,0,3.3,1.39);
          points.push({name:parts[j],x,z,radius:5});
        }
        stop(to,...path.at(-1));trial(name,points,{x:a,z:v});
      }
    }else if(p.kind==='field'){
      pad(0,-14,135,122,0x163955);
      for(const s of [-1,1]){
        const x=54.75*s;
        b.cyl(x,4,-10,4,4,8,s<0?red:teal,28);solid(x,-10,13,13);
        for(let j=0;j<6;j++){
          const ring=new T.Mesh(new T.TorusGeometry(6.4,.24,8,40),new T.MeshLambertMaterial({color:copper}));
          ring.position.set(x,1+j*1.55,-10);ring.rotation.x=Math.PI*.5;scene.add(ring);
        }
      }
      for(const [i,[a,h,v]] of play.nodes.entries()){
        const x=a*15,y=11+h*2,z=v*15-10,color=spectrum[i];
        lit.ell(x,y,z,1.2,1.2,1.2,color,12);
        const ring=new T.Mesh(new T.TorusGeometry(2.7,.15,6,32),new T.MeshBasicMaterial({color}));
        ring.position.set(x,y,z);ring.rotation.z=.37*i;ring.rotation.x=-.84;scene.add(ring);
        const label=['E · 电场强度','D · 电位移','B · 磁感应','H · 磁场强度'][i];
        board(scene,label,x,y-3.32,z,0,10,1.78);
        stop(label,x,z,4.5);
      }
      trial('场量采样');
    }else if(p.kind==='race'){
      for(const [j,lane] of [0,-1,0,1,1,0,-1,0].entries()){
        const x=6.4*lane,z=15-j*16;
        const core=new T.Mesh(new T.OctahedronGeometry(.76),new T.MeshBasicMaterial({color:gold}));
        core.name='neon-core-'+j;core.position.set(x,1.45,z);scene.add(core);
        const obstacle=(lane? -lane:j%4?1:-1)*6.4;
        b.box(obstacle,.84,z,3.5,1.7,1.5,ink);
        lit.box(obstacle,1,z+.78,3.37,.42,.07,0xfa4f81);
        solid(obstacle,z,3.5,1.5);
        stop('能量核心 '+(j+1),x,z,3.2);
      }
      trial('核心追逐');
    }else if(p.kind==='lunar'){
      const {radius,n,step,bytes}=play.moon,raw=atob(bytes);
      const terrain=new T.PlaneGeometry(radius*2,radius*2,n,n).rotateX(-Math.PI/2);
      const pos=terrain.attributes.position;
      for(let i=0;i<pos.count;i++)pos.setY(i,3.4+step*(raw.charCodeAt(i)-20));
      terrain.computeVertexNormals();
      const relief=new T.Mesh(terrain,new T.MeshLambertMaterial({color:0x97989c,flatShading:true}));
      relief.name='moon-relief';relief.position.set(60,0,-34);scene.add(relief);
      b.box(60,.47,-34,63,2,63,0x626d80);solid(60,-34,63,63);
      b.cyl(60,3.44,-34,5.9,6.4,.42,silver);lit.cyl(60,3.67,-34,4.3,4.3,.11,gold);
      board(scene,'静海基地 · 月面地形',60,5.2,-2.24,0,19,3.2);
      stop('静海基地',60,3);
    }else if(p.kind==='space'){
      flightCourse=new T.Group();flightCourse.name='碎星带试飞';flightCourse.visible=false;scene.add(flightCourse);
      const debris=new SB.models.Batch();
      const gates=[[-40,55,14,-1.19],[-7,73,-22,.74],[26,91,-58,.74]];
      // Reserve both the wing clearance through all three rings and the
      // Falcon's pitch-over corridor. Keep the authored rock field outside.
      const lanes=[[0,30,-40,14],[-40,14,26,-58],[48,-32,17,-32]];
      for(const [x,y,z,r] of play.rocks){
        const color=rng()<.5?0x808692:0x554f59;
        if(lanes.some(([a,c,u,v])=>{
          const dx=u-a,dz=v-c,t=SB.clamp(((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz),0,1);
          return Math.hypot(x-a-t*dx,z-c-t*dz)<16+r*1.1;
        }))continue;
        debris.ell(x,y,z,r*1.1,r*.77,r,color,6);
      }
      flightCourse.add(new T.Mesh(debris.geo(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
      for(const [i,[x,y,z,yaw]] of gates.entries()){
        const ring=new T.Mesh(new T.TorusGeometry(14,.62,6,42),new T.MeshBasicMaterial({color:spectrum[i]}));
        ring.position.set(x,y,z);ring.rotation.y=-yaw;flightCourse.add(ring);
        const pt=stop(['星门','碎星带','星际港'][i],x,z,14);pt.y=y;pt.yaw=yaw;
      }
      trials.push({name:'碎星带试飞',points:stops,mode:'plane',props:flightCourse});
    }else if(p.kind==='eco'){
      for(let i=-1;i<=1;i++){
        const x=i*59,z=-22,name=['温带森林','近海生态','热带草原'][i+1];
        b.cyl(x,.013,z,28,28,.05,[0x5a9b68,0x279aae,0xbdac59][i+1],36);
        for(let j=0;j<8;j++)for(let k=0;k<10;k++){
          const point=f=>[x+28*Math.cos(j*.7854)*Math.cos(f),28*Math.sin(f),z+28*Math.sin(j*.7854)*Math.cos(f)];
          b.line(...point(k*.157),...point((k+1)*.157),.2,cream);
        }
        for(let j=0;j<47;j++){
          const u=rng()*40-20,v=rng()*37-24,h=3+rng()*6;
          if(Math.hypot(u,v)>24||Math.abs(u)<5)continue;
          const a=x+u,d=z+v;
          if(!i){
            for(let s=-1;s<=1;s++)b.line(a,0,d,a+s*2,h*.76,d+.58*s,.47,s?0xd97b5b:0xf9b472);
            lit.ell(a,d%3+7,d,1.4,.5,.44,j%2?teal:gold,7);
          }else{
            b.cyl(a,h*.4,d,.21,.38,h*.8,0x794e42,7);b.ell(a,h*.83,d,i>0?3:2.6,i>0?1.5:3.75,2.62,i>0?0x7f9c47:0x358263,7);
          }
          solid(a,d,.85,.85);
        }
        board(scene,name,x,5.5,z+27,0,11,2.15);stop(name,x,z);
      }
    }
    return {trials,pcb,flightCourse,stops:stops.length?stops:undefined};
  }
  return {exhibitSections,exhibitPlan};
})());
