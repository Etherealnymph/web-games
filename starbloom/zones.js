'use strict';
// Island Command, Breakwater and Mini World's flight courses are districts in
// Earth coordinates. Both the atlas and the contact sampler use the same plan.
Object.assign(SB,(()=>{
  const {T,V,clamp,models:{MW}}=SB;
  const cache=new WeakMap(),Y=new V(0,1,0),courseColors=[0xffb445,0x32e2c0,0xe88dff];
  const pathDistance=(x,z,a,b,u,v)=>{
    const dx=u-a,dz=v-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
    return Math.hypot(x-a-t*dx,z-b-t*dz);
  };
  function layout(p){
    if(cache.has(p))return cache.get(p);
    const {land,links,sites,entry,courses,radius:r,blocks=[]}=p.zone;
    const points=sites.map(([name,x,z])=>({name,x,z})),ways=[[0,r,...entry]];
    if(courses){
      const join=812;
      for(const {name,start:[x,,z]} of courses){
        points.push({name,x,z});
        if(!x)continue;
        ways.push([0,join,x,join],[x,join,x,z-46]);
      }
      ways.push([0,entry[1],0,entry[1]-46]);
    }else{
      ways.push([...entry,sites[0][1],sites[0][2]]);
      for(const [a,b] of links)ways.push([sites[a][1],sites[a][2],sites[b][1],sites[b][2]]);
    }
    function street(x,z){
      let d=Infinity;
      for(const segment of ways)d=Math.min(d,pathDistance(x,z,...segment));
      if(!courses)for(const p of points)d=Math.min(d,Math.hypot(p.x-x,p.z-z)-7);
      return d;
    }
    const n=land?.n||124,dx=2*r/n,heights=new Float32Array((n+1)**2);
    const raw=land?atob(land.bytes):null,cold=p.id==='front2'||p.id==='isles2',dry=p.id==='isles1';
    const palette=cold?[0x9daeb6,0xe0ecf1,0xbad0da]:dry?[0xc69363,0xe4b274,0x926346]:[0xe0cb96,0x8dbf6b,0x447a61];
    const shade=y=>y<-.24?0x196281:y<.015?palette[0]:y>(courses?38:1.91)?palette[2]:palette[1];
    for(let j=0,k=0;j<=n;j++)for(let i=0;i<=n;i++,k++){
      const x=i*dx-r,z=j*dx-r;
      let y=raw?(raw.charCodeAt(k)-20)*land.step:-3;
      if(!land)for(const [,a,b,radius] of sites)y=Math.max(y,Math.min(.04,(radius-Math.hypot(x-a,z-b))*.32));
      const d=street(x,z);
      if(land&&d<dx*2+6)y=T.MathUtils.lerp(.012,y,T.MathUtils.smoothstep(d,dx*1.43+5,dx*2+6));
      // In the transition strip the neighbouring tile takes over at street height.
      const edge=r-Math.max(Math.abs(x),Math.abs(z));
      heights[k]=T.MathUtils.lerp(.008,y,T.MathUtils.smoothstep(edge,0,Math.max(dx*3,14)));
    }
    function base(x,z){
      const a=clamp((x+r)/dx,0,n-.0001),b=clamp((z+r)/dx,0,n-.0001);
      const u=Math.floor(a),v=Math.floor(b),f=a-u,g=b-v,k=u+v*(n+1);
      const A=heights[k],B=heights[k+1],C=heights[k+n+1],D=heights[k+n+2];
      return f+g<1?A+(B-A)*f+(C-A)*g:D+(C-D)*(1-f)+(B-D)*(1-g);
    }
    const lots=blocks.filter(([x,z,w,d])=>street(x,z)>5+Math.hypot(w,d)*.5&&base(x,z)>-.09);
    const plan={points,ways,street,heights,n,r,base,lots,cold,dry,shade,courses};
    cache.set(p,plan);return plan;
  }
  function zonePlan(c,p,k){
    const plan=layout(p),{n,r,heights,ways,courses,lots,points,shade}=plan;
    if(!plan.canvas){
      const tile=document.createElement('canvas');tile.width=tile.height=n+1;
      const g=tile.getContext('2d');
      for(let i=0;i<heights.length;i++){
        g.fillStyle='#'+shade(heights[i]).toString(16).padStart(6,'0');
        g.fillRect(i%(n+1),Math.floor(i/(n+1)),1,1);
      }
      plan.canvas=tile;
    }
    c.drawImage(plan.canvas,-r,-r,r*2,r*2);
    c.fillStyle='#091c467d';c.fillRect(-r,-r,r*2,r*2);
    c.strokeStyle='#cbcab6';c.lineWidth=Math.max(6,1/k);c.beginPath();
    for(const [a,b,x,z] of ways){c.moveTo(a,b);c.lineTo(x,z);}c.stroke();
    c.fillStyle='#abb6bc';
    for(const [x,z,w,d] of lots)c.fillRect(x-w/2,z-d/2,w,d);
    c.fillStyle='#f5df95';
    for(const {x,z} of points){c.beginPath();c.arc(x,z,Math.max(2.2/k,4),0,Math.PI*2);c.fill();}
    if(courses)for(const [i,course] of courses.entries()){
      c.strokeStyle='#'+courseColors[i].toString(16);c.lineWidth=1.7/k;
      c.setLineDash([4/k,4/k]);c.beginPath();c.moveTo(course.start[0],course.start[2]);
      for(const [x,,z] of course.gates)c.lineTo(x,z);
      c.stroke();c.setLineDash([]);
    }
  }
  function groundMesh(plan){
    const {n,r,heights,shade}=plan,g=new T.PlaneGeometry(r*2,r*2,n,n).rotateX(-Math.PI/2);
    const color=new T.Color(),pos=g.attributes.position,colors=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const y=heights[i];pos.setY(i,y);
      color.setHex(shade(y)).multiplyScalar(1+.04*Math.sin(pos.getX(i)*.33+pos.getZ(i)*.12));
      color.toArray(colors,3*i);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();
    return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  }
  function* zoneSections(p,scene){
    const b=new MW.Batch(),rng=SB.R(8257+p.order);
    const plan=layout(p),{ways,street,r,base,lots,cold,dry,points:stops,courses}=plan;
    const rocks=[],trials=[];
    scene.add(groundMesh(plan));
    yield;
    const sea=new T.Mesh(new T.PlaneGeometry(r*2,r*2).rotateX(-Math.PI/2),SB.seaMaterial(cold?0x40859a:0x178f9d));
    sea.position.y=-.28;scene.add(sea);
    const block=(x,z,w,d)=>rocks.push([x,z,w/2,d/2]);
    for(const [x,z,w,d,h,type] of lots){
      const y=base(x,z),color=type===1?0x94725a:type===2?0x757b63:cold?0xb27955:0xe7d8bc;
      b.box(color,x,y+h/2-.21,z,w,h+.42,d);
      if(!type){
        b.box(cold?0xf7f8f4:0x82564d,x,y+h,z,w+.5,.42,d+.5);
        for(const s of [-1,1])b.box(0x293f45,x,y+h*.59,z+s*d*.5,w*.65,h*.33,.08);
      }else if(type===2)b.box(0x374948,x,y+h*.5,z,w+.035,h*.62,d+.035);
      block(x,z,w,d);
    }
    const width=courses?10:p.kind==='battle'?11:15;
    for(const [x,z,u,v] of ways){
      const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len;
      const rot=new T.Quaternion().setFromAxisAngle(Y,Math.atan2(dx,dz));
      b.box(p.kind==='battle'?0x938878:0x455767,(x+u)/2,-.27,(z+v)/2,width,.72,len+1,rot);
      for(let s=3;s<len-1;s+=7)b.box(0xffeda9,x+dx*s,.104,z+dz*s,.17,.022,3.6,rot);
      for(const k of [-1,1]){
        const a=x+k*dz*(width/2-.26),o=z-k*dx*(width/2-.26);
        b.box(0xece5c7,a+dx*len*.5,.104,o+dz*len*.5,.16,.019,len,rot);
        for(let s=9;s<len-4;s+=17){
          const i=a+s*dx,j=o+s*dz;
          b.pillar(0x486272,i,-2.1,j,.145,2.92,1,6);
          b.pillar(0xffae48,i,.81,j,.19,.21,1,6);
        }
      }
    }
    for(let i=0;i<(courses?1300:420);i++){
      if(i%80===0)yield;
      const x=(rng()-.5)*r*1.94,z=(rng()-.5)*r*1.94,y=base(x,z);
      if(y<0||street(x,z)<8||rocks.some(([a,b,w,d])=>Math.abs(x-a)<w+1&&Math.abs(z-b)<d+1))continue;
      const h=(3+rng()*4)*(courses?1.34:1);
      b.pillar(0x755135,x,y-.5,z,.23,h*.69,.75,5);
      b.pillar(cold?0xe7eff7:dry?0x639273:rng()>.6?0x2b6d50:0x4a9058,x,y+h*.3,z,h*.32,h*.77,.13,7);
    }
    if(courses){
      const colors=courseColors;
      for(const [i,{name,start:[a,y,v],radius,gates,gold,silver}] of courses.entries()){
        yield;
        const points=[];
        b.box(0x33475c,a,-.21,v,23,.68,34);
        for(const s of [-1,1])b.box(colors[i],a+9*s,.15,v,1,.08,32);
        for(let j=-3;j<=3;j++)b.box(0xf7f1d9,a+2*j,.17,v-13,1,.08,5);
        SB.roadBoard(scene,name,a-8,3.8,v-15,0,7.3,1.76);
        b.pillar(0x4b5a5e,a-8,0,v-15,.22,3.26,1,8);
        for(const [x,y,z,yaw] of gates){
          const gate=new T.Mesh(new T.TorusGeometry(radius,.73,6,44),new T.MeshBasicMaterial({color:colors[i]}));
          gate.position.set(x,y,z);gate.rotation.y=-yaw;scene.add(gate);
          points.push({x,y,z,yaw,radius,name:'穿环 '+(points.length+1)});
        }
        trials.push({name,start:{x:a,y,z:v},gold,silver,mode:'plane',points});
      }
      const x=91,z=375,y=base(x,z);
      b.pillar(0xb8a281,x,y-15,z,24,18,.59,10);
      for(let i=0;i<5;i++)b.pillar(i%2?0xe96754:0xf9f6eb,x,y+3+i*7,z,6-i*.45,7,.93,16);
      b.pillar(0x3e556a,x,y+38,z,7,2,1,16);b.pillar(0xfecc58,x,y+40,z,4.4,6,1,14);
      b.pillar(0xc64540,x,y+46,z,6,5,.08,12);block(x,z,12,12);
    }else{
      for(const [i,{name,x,z}] of stops.entries()){
        const color=i===0?0x2981c7:i===4?0xd65750:0xe6ae48;
        b.pillar(0x606c70,x,-.48,z,7+width/2,.58,1,32);
        let best=-Infinity,rx,rz;
        for(let j=0;j<24;j++){
          const u=x+Math.cos(j*Math.PI/12)*22,v=z+Math.sin(j*Math.PI/12)*22;
          const score=street(u,v)-Math.max(0,base(u,v)-1)-(rocks.some(([a,b])=>Math.hypot(a-u,b-v)<6)?7:0);
          if(score>best){best=score;rx=u;rz=v;}
        }
        b.pillar(0x435564,rx,-2.2,rz,3.65,9.8,.9,10);
        b.pillar(0xe0d4b9,rx,7.6,rz,4.2,1.2,1,10);
        b.pillar(0x398198,rx,8.8,rz,3.45,2.36,1,10);
        b.pillar(color,rx,11.16,rz,4.33,2,.12,10);
        b.pillar(0x354b57,rx,12,rz,.19,8,1,8);
        b.box(color,rx+3,18.53,rz,6,3.02,.2);
        const yaw=Math.atan2(x-rx,z-rz);
        SB.roadBoard(scene,name,rx+3.7*Math.sin(yaw),6.1,rz+3.7*Math.cos(yaw),yaw,7.72,1.72,i===4?'#923932':'#1e5974');
        block(rx,rz,6.7,6.7);
      }
      trials.push({name:p.kind==='battle'?'战线巡查':'连岛接力',mode:'car',points:stops.map(s=>({...s,radius:7}))});
    }
    yield;
    scene.add(b.build());
    function floor(x,z,radius=.28){
      if(street(x,z)<=width/2-.1)return courses&&courses.some(c=>Math.abs(x-c.start[0])<11&&Math.abs(z-c.start[2])<17)?.15:.112;
      if(rocks.some(([a,b,w,d])=>Math.abs(x-a)<w+radius&&Math.abs(z-b)<d+radius))return null;
      const y=base(x,z);
      return y<-.23?null:y+.018;
    }
    const waterAt=(x,z)=>base(x,z)<-.23&&street(x,z)>width/2+.45;
    return {scene,stops,trials,floor,waterAt,spawn:p.entry,dispose:()=>SB.disposeScene(scene)};
  }
  return {zoneSections,zonePlan};
})());
