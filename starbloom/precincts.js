'use strict';
// Offline Mini World districts: read geometry captured from its original
// generator, and derive both contact and the atlas from a single layout.
Object.assign(SB,(()=>{
  const {T,V,models:M,clamp}=SB,plans=new WeakMap();
  function decompress(base64){
    const data=atob(base64),bytes=new Uint8Array(data.length);
    for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
    return SB.inflate(bytes);
  }
  function roadGap(x,z,[a,b,c,d]){
    const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
    return Math.hypot(x-a-t*dx,z-b-t*dz);
  }
  // The coast, landing surface, radar and the in-world masonry all use
  // the same offline survey. An open column under a roof stays walkable.
  function island(p,classic){
    const {width,depth}=classic,raw=decompress(classic.pixels);
    const heights=new Int16Array(raw.buffer,raw.byteOffset,width*depth);
    const cells=raw.subarray(width*depth*2);
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=depth;
    const ctx=canvas.getContext('2d'),data=ctx.createImageData(width,depth);
    const palette=[0x227fa3,0x658e64,0xc7b792,0xdd9268,0x7a7863,0xf0faf5];
    const pixels=data.data;
    for(let i=0;i<cells.length;i++){
      const c=palette[cells[i]];
      pixels[i*4]=c>>16;pixels[i*4+1]=(c>>8)&255;pixels[i*4+2]=c&255;pixels[i*4+3]=255;
    }
    ctx.putImageData(data,0,0);
    function floor(x,z,r){
      const u=x+p.rx,v=z+p.north,a=Math.floor(u),b=Math.floor(v);
      if(a<0||a>=width-1||b<0||b>=depth-1)return null;
      const i=b*width+a,s=u-a,t=v-b;
      const h=((heights[i]*(1-s)+heights[i+1]*s)*(1-t)+(heights[i+width]*(1-s)+heights[i+width+1]*s)*t)*.01;
      if(h<-.231)return null;
      const j0=Math.max(0,Math.round(v-r)),j1=Math.min(depth-1,Math.round(v+r));
      const a0=Math.max(0,Math.round(u-r)),a1=Math.min(width-1,Math.round(u+r));
      for(let j=j0;j<=j1;j++)for(let k=a0;k<=a1;k++){
        const code=cells[j*width+k];
        if(code===3||r>.4&&(!code||Math.abs(heights[j*width+k]-h*100)>64))return null;
      }
      return h;
    }
    function sea(x,z){
      const i=Math.round(z+p.north)*width+Math.round(x+p.rx);
      return cells[i]===0;
    }
    return {floor,sea,canvas};
  }
  function plan(p){
    if(plans.has(p))return plans.get(p);
    const db=p.precinct,ways=[],stops=db.spots.map(([name,x,z])=>({name,x,z}));
    const c=db.classic,park=c?.park||0,town=c&&island(p,c);
    let canvas,floor,heights,colors;
    // Continuous low bridges connect islands and survey stations in the park.
    const end=c?park+c.oldEntry-28:p.entry[1]-28;
    const connected=[{x:0,z:end}],pending=stops.slice(0,c?.first),trail=new Map();
    ways.push([0,p.south,0,c?p.entry[1]:end,6.5]);
    if(c){
      // Join the original downtown street to the relief causeways.
      connected.push({x:0,z:park},{x:0,z:park-102},{x:0,z:park+66});
      if(p.id==='taiwan'){
        const fort=stops[4],penghu=stops[10];
        ways.push([0,park+28,fort.x,fort.z,7.2],[fort.x,fort.z,penghu.x,penghu.z,6.4]);
        trail.set(fort,{x:0,z:park+28});trail.set(penghu,fort);
        connected.push(fort,penghu);pending.splice(10,1);pending.splice(4,1);
        ways.push([0,56,0,32,7],[0,32,10,32,5.2],[0,55,19,55,7.4],
          [19,55,19,36,7.2],[19,36,29,32,5.4],[29,32,36,32,4.6],[36,32,36,18,4.3]);
      }
    }
    // A straight first span means the approach road stays under the player
    // even when the nearest island is to one side of the welcome gate.
    if(p.id==='japan'){
      const fuji=stops.find(a=>a.name==='富士山');
      ways.push([0,end,fuji.x,fuji.z,5.8]);
      trail.set(fuji,connected[0]);connected.push(fuji);pending.splice(pending.indexOf(fuji),1);
    }
    while(pending.length){
      let from,to,best=Infinity;
      for(const a of connected)for(const b of pending){
        const d=Math.hypot(a.x-b.x,a.z-b.z);
        if(d<best){best=d;from=a;to=b;}
      }
      trail.set(to,from);
      ways.push([from.x,from.z,to.x,to.z,6.1]);connected.push(to);pending.splice(pending.indexOf(to),1);
    }
    const {n,bytes}=db.relief,raw=decompress(bytes),dim=n+1;
    heights=new Float32Array(raw.length);colors=new Uint32Array(raw.length);
    canvas=document.createElement('canvas');canvas.width=canvas.height=dim;
    const ctx=canvas.getContext('2d');
    for(let i=0;i<raw.length;i++){
      const col=i%dim,row=Math.floor(i/dim),x=2*col-n,z=2*row-n+park,a=raw[i];
      const road=Math.min(...ways.map(w=>roadGap(x,z,w)));
      const y=a>0?.19+a*.063:-.08;
      heights[i]=T.MathUtils.lerp(.14,y,T.MathUtils.smoothstep(road,5.8,20));
      const color=road<2.66?0xb59c71:!a?0x298faa:a>94?0xeaf2ee:a>49?0x998c68:a>12?0x397953:0x75af61;
      colors[i]=color;
      ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(col,row,1,1);
    }
    const sidewalk=(x,z)=>!town&&z>=end&&z<p.south-.7&&Math.abs(x)>=3.23&&Math.abs(x)<5.53;
    const quay=(x,z)=>p.id==='taiwan'&&Math.hypot(x,z-56)<10.8;
    const onRoad=(x,z,r)=>quay(x,z)||ways.some(w=>roadGap(x,z,w)<w[4]*.5-r);
    floor=(x,z,r=0)=>{
      if(sidewalk(x,z))return r>.65?null:.24;
      if(town&&z<=park-n){
        if(onRoad(x,z,0))return .17;
        return town.floor(x,z,r);
      }
      if(Math.max(Math.abs(x),Math.abs(z-park))>=n)return Math.abs(x)<3.2&&z>park?.17:.07;
      const a=(x+n)/2,b=(z-park+n)/2,u=Math.floor(a),v=Math.floor(b);
      const f=a-u,t=b-v,k=u+v*dim;
      const A=heights[k],B=heights[k+1],C=heights[k+dim],D=heights[k+dim+1];
      const y=f+t<1?A+(B-A)*f+(C-A)*t:D+(C-D)*(1-f)+(B-D)*(1-t);
      if(onRoad(x,z,0))return .17;
      if(y<.015||!raw[Math.round(a)+Math.round(b)*dim]&&!onRoad(x,z,-.11))return null;
      return Math.max(.04,y);
    };
    const waterAt=(x,z)=>{
      if(town&&z<park-n)return town.sea(x,z)&&!onRoad(x,z,-.3);
      const a=Math.round((x+n)/2),b=Math.round((z-park+n)/2);
      return a>=0&&a<dim&&b>=0&&b<dim&&!raw[b*dim+a]&&!sidewalk(x,z)&&!onRoad(x,z,-.18);
    };
    // Drive down the centre of connected causeways. A straight chord
    // across shallow water can clear a centre point and strand a bumper.
    function driveTo(a,b){
      const seek=q=>stops.find(u=>Math.hypot(q.x-p.x-u.x,q.z-p.z-u.z)<.55);
      const from=seek(a),to=seek(b),gate={x:p.entry[0],z:p.entry[1]};
      const home=q=>Math.hypot(q.x-p.x-gate.x,q.z-p.z-gate.z)<.55;
      if(!from&&!home(a)||!to&&!home(b))return;
      function side(point){
        if(!point)return [gate];
        if(!trail.has(point)){
          if(p.id==='taiwan'&&point.x>31)return [point,{x:36,z:32},{x:29,z:32},{x:19,z:36},{x:19,z:55},gate];
          return;
        }
        const path=[point];
        while(trail.has(path.at(-1)))path.push(trail.get(path.at(-1)));
        return path;
      }
      const start=side(from),finish=side(to);
      if(!start||!finish)return;
      while(start.length>1&&finish.length>1&&start.at(-2)===finish.at(-2)){
        start.pop();finish.pop();
      }
      const path=[a];
      for(const q of [...start,...finish.reverse()]){
        const x=p.x+q.x,z=p.z+q.z;
        if(Math.hypot(path.at(-1).x-x,path.at(-1).z-z)>.35)path.push({x,z});
      }
      if(path.length>1)return path;
    }
    const layout={stops,ways,heights,colors,canvas,floor,waterAt,town,park,onRoad,driveTo,sidewalk};plans.set(p,layout);
    return layout;
  }
  function precinctPlan(c,p,k){
    if(p.precinct.native)return SB.cityPlan(c,p,k);
    const {canvas,ways,town,park}=plan(p);
    if(town)c.drawImage(town.canvas,-p.rx,-p.north);
    if(canvas){
      c.drawImage(canvas,-144,park-144,288,288);
      c.fillStyle='#06223566';c.fillRect(-144,park-144,288,288);
    }
    c.lineWidth=Math.max(1/k,1.8);c.strokeStyle='#95b9ae';c.beginPath();
    for(const [a,b,x,z] of ways){c.moveTo(a,b);c.lineTo(x,z);}c.stroke();
  }
  function mountain(geo){
    const pos=geo.attributes.position,colors=geo.attributes.color;
    const c=new T.Color(),snow=new T.Color(0xf2f6fb),rock=new T.Color(0x766f71);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
      if(z>125||y<0||x*x+z*z>175**2)continue;
      const a=Math.atan2(x,z),r=Math.hypot(x,z);
      const ridge=Math.sin(a*18)+.49*Math.sin(a*31)+.23*Math.sin(a*43+y*.19);
      const fleck=Math.sin(x*2.163+z*3.567)*Math.sin(z*1.179-x*.23);
      c.setHex(0x40755e).lerp(rock,clamp((y-7+ridge*2)/12,0,1));
      c.lerp(snow,T.MathUtils.smoothstep(y+ridge*4+fleck*2,23,34));
      c.multiplyScalar(.932+.078*fleck+.056*Math.cos(a*37-r*.06));
      colors.setXYZ(i,c.r,c.g,c.b);
    }
  }
  function neighbourhood(p,scene,b,lit,block,layout){
    const groups=new Map(),{town,stops}=layout,rnd=SB.R(240251);
    const put=(name,x,z,scale=1,yaw=0,shade=1)=>{
      const y=town.floor(x,z,.25);
      if(y==null||y<-.15||layout.onRoad(x,z,-.6))return;
      if(!groups.has(name))groups.set(name,[]);
      groups.get(name).push({x,z,y,scale,yaw,shade});
      const shrub=name==='canopy'||name==='pine';
      block(x,z,shrub?.38*scale:.59,shrub?.38*scale:.56);
    };
    if(p.id==='japan'){
      for(let i=0;i<470;i++){
        const x=(rnd()-.5)*304,z=(rnd()-.5)*242;
        if(Math.abs(x)<6||x*x+z*z<69**2||z>93&&Math.abs(x)<22)continue;
        const y=town.floor(x,z,.25);
        if(y==null||y>18)continue;
        put('pine',x,z,.77+rnd()*1.22,rnd()*Math.PI,.65+rnd()*.48);
      }
      // Curved eaves and the surveying path frame the old snowcap. Keep
      // the sandstone footings outside the central walking route.
      const roofs=new M.MW.Batch(),x=-18,z=107,y=town.floor(x,z,0)||1;
      // Follow the coastal model's support grid up to the crater rim.
      // A stone ribbon lies only a few centimetres above those triangles.
      const path=[],faces=[],stone=[];
      for(let j=0;j<=244;j++){
        const z=125-j*.5;
        for(let k=-2;k<=2;k++){
          const x=k*.84,h=town.floor(x,z,0),i=path.length/3;
          path.push(x,h+.056,z);
          const c=k===-2||k===2?0x726558:j%8===0?0x8e8279:h<35?0xbfa287:0xccbfab;
          new T.Color(c).multiplyScalar(.91+rnd()*.17).toArray(stone,i*3);
          if(j>0&&k>-2)faces.push(i-6,i-5,i,i-6,i,i-1);
        }
      }
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(path,3));
      geom.setAttribute('color',new T.Float32BufferAttribute(stone,3));
      geom.setIndex(faces);geom.computeVertexNormals();
      scene.add(new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
      const peak=town.floor(0,4,0);
      b.box(2.1,peak+.58,4,.66,2.28,.63,0x625e59);
      SB.roadBoard(scene,'剑峰 · 登顶',2.1,peak+1.32,4.36,0,1.68,.56,'#5b4239');
      block(2.1,4,.7,.7);
      for(let j=0;j<5;j++){
        const w=7.54-.77*j,h=y+3.43*j;
        b.box(x,h+1.64,z,w-1.4,3.3,w-1.4,0xd8b28c);
        for(const s of [-1,1])for(const v of [-1,1]){
          const u=(w-1.2)*.5;
          b.cyl(x+s*u,h+1.69,z+v*u,.166,.19,3.47,0x9a3a24,8);
          b.box(x+s*(u-.84),h+1.64,z+v*u,.99,1.64,.094,0x3c4b48);
          b.box(x+s*u,h+1.64,z+v*(u-.84),.094,1.64,.99,0x3c4b48);
        }
        b.box(x,h+2.96,z,w+.4,.37,w+.4,0xb33d25);
        M.MW.roof(roofs,x,h+3.1,z,w+3.1,w+3.1,1.76,0x344752);
      }
      b.box(x,y-1.45,z,8,3.05,8,0xa19081);
      b.cyl(x,y+19.23,z,.07,.24,4.6,0xc79136,12);
      const roof=roofs.build();roof.material.side=T.DoubleSide;scene.add(roof);
      block(x,z,8.29,8.29);
      for(const s of [-1,1]){
        for(const [v,h] of [[101,4.8],[113,5.3]]){
          const x=3.1*s;
          const y=town.floor(0,v,0)||.2;
          b.cyl(x,y+h*.45,v,.22,.3,h*1.35,0xbd4226,12);
          b.cyl(x,y+.48,v,.33,.36,1.32,0x35404a,10);
          if(s===1){
            b.box(0,y+h,v,9.5,.47,.55,0xc44021);
            b.box(0,y+h+.31,v,9.94,.23,.7,0x2b3b42);
            b.box(0,y+h-1.07,v,8.3,.25,.37,0xad3320);
            b.box(0,y+h-.46,v,1.18,1.5,.42,0x553b2e);
          }
          block(x,v,.65,.65);
        }
        for(let j=0;j<12;j++){
          const x=2.26*s,z=118-j*5.37,y=town.floor(x,z,0);
          if(y==null)continue;
          b.cyl(x,y+.44,z,.125,.19,1.08,0x7f7e71,7);
          lit.ell(x,y+1.09,z,.19,.29,.19,0xffd693,6);
          b.cyl(x,y+1.42,z,.04,.32,.26,0x514546,6);
          block(x,z,.33,.33);
        }
        for(let i=0;i<4;i++){
          const v=211+i*4.4;
          put('pole',7.28*s,v,.89,s>0?0:Math.PI);
          put('planter',7.05*s,v+1,.86);
        }
      }
      for(const [x,z] of [[-8,213],[8,213],[-10,206],[9,206],[-9,190],[10,188]])
        put('canopy',x,z,1.08,rnd()*6);
    }else{
      for(let j=0;j<51;j++){
        const x=rnd()*65+40,z=rnd()*66-43;
        if(stops.some(s=>Math.hypot(s.x-x,s.z-z)<5))continue;
        put('canopy',x,z,rnd()*.68+.66,rnd()*6);
      }
      for(let j=0;j<3;j++)put('planter',12.8+j*1.1,33.6,.86);
    }
    const m=new T.Matrix4(),rgb=new T.Color(),mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    for(const [name,rows] of groups){
      const mesh=new T.InstancedMesh(SB.unpackSurvey(SB.streetModels[name]),mat,rows.length);
      for(const [i,{x,y,z,scale,yaw,shade}] of rows.entries()){
        m.makeRotationY(yaw).scale(new V(scale,scale,scale)).setPosition(x,y-.08,z);
        mesh.setMatrixAt(i,m);mesh.setColorAt(i,rgb.setScalar(shade));
      }
      mesh.name='街景 · '+name;scene.add(mesh);
    }
  }
  function* precinctSections(p,scene){
    if(p.precinct.native)return yield* SB.heritageSections(p,scene);
    const {stops,ways,heights,colors,town,park,waterAt,sidewalk}=plan(p);
    const {id,precinct:db}=p;
    const b=new M.Batch(),lit=new M.Batch(),solids=[];
    const block=(x,z,w,d)=>solids.push({x,z,w:w*.5,d:d*.5});
    // Use the roadbuilder's exact segments for the guardrails. Index
    // their swept areas once; testing an axle then only touches one bin.
    const rails=new Map(),key=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);
    const guard=(x,z,u,v)=>{
      const rail=[x,z,u,v];
      for(let a=Math.floor((Math.min(x,u)-1.5)/8);a<=Math.floor((Math.max(x,u)+1.5)/8);a++)
        for(let t=Math.floor((Math.min(z,v)-1.5)/8);t<=Math.floor((Math.max(z,v)+1.5)/8);t++){
          const k=a*4096+t;
          if(!rails.has(k))rails.set(k,[]);
          rails.get(k).push(rail);
        }
    };
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    b.box(0,-.53,park,332,.86,332,0x5a986d);
    if(town){
      b.box(0,-1.03,(park-144-p.north)*.5,2*p.rx,1.44,park-144+p.north,0x237e9f);
      for(const item of db.classic.meshes){
        const m=item.name==='lit'?new T.MeshBasicMaterial({vertexColors:true}):
          item.name==='glass'?new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.42,shininess:95,side:T.DoubleSide}):mat;
        const mesh=new T.Mesh(SB.unpackSurvey(item),m);
        if(id==='japan'&&item.name==='solid')mountain(mesh.geometry);
        mesh.name=p.name+' · 原街区 · '+item.name;
        scene.add(mesh);yield;
      }
    }
    const {n}=db.relief,terrain=new T.PlaneGeometry(288,288,n,n).rotateX(-Math.PI/2);
    const pos=terrain.attributes.position,color=new T.Color(),attr=new Float32Array(heights.length*3);
    for(let i=0;i<heights.length;i++){
      pos.setY(i,heights[i]);color.setHex(colors[i]).toArray(attr,i*3);
      if(i%5000===0)yield;
    }
    terrain.setAttribute('color',new T.BufferAttribute(attr,3));
    terrain.computeVertexNormals();terrain.translate(0,0,park);scene.add(new T.Mesh(terrain,mat));
    // Render each surveyed segment as one continuous road surface. Spans
    // meet at the same nodes used for sampling heights and drawing the map.
    const border=id==='japan'?0xad3e2d:id==='taiwan'?0x237c79:0x285883;
    for(const [i,[u,v,x,z,w]] of ways.entries()){
      const d=Math.hypot(x-u,z-v),angle=Math.atan2(x-u,z-v);
      if(d<.1)continue;
      const dx=(x-u)/d,dz=(z-v)/d;
      const deck=(along,side,y,width,h,len,col)=>
        b.box(u+dx*along+dz*side,y,v+dz*along-dx*side,width,h,len,col,0,angle);
      deck(d/2,0,.078+(i%3)*.003,w,.18,d+.3,0x646e76);
      for(const side of [-1,1]){
        deck(d/2,side*(w/2-.19),.19,.097,.03,d,0xfff4cd);
        if(d<15||town&&i===0||id==='taiwan'&&i>=3&&i<10)continue;
        const promenade=!town&&i===0;
        if(promenade){
          deck(d*.5,side*4.38,.128,2.3,.225,d,0xcebb93);
          deck(d*.5,side*3.38,.233,.18,.04,d,0xf3db9b);
          for(let j=1;j<d-1;j+=2.76)deck(j,side*4.38,.24,2.2,.012,.032,0xb19772);
        }
        const offset=side*(w/2+(promenade?2.28:.045));
        // Leave openings at oblique junctions and at the original street.
        for(let j=5;j<d-5;j+=3.8){
          const l=Math.min(d-5-j,3.8),s=j+l*.5;
          const x=u+dx*s+dz*offset,z=v+dz*s-dx*offset;
          if(ways.some((w,k)=>k!==i&&roadGap(x,z,w)<w[4]*.5+2.4))continue;
          guard(x-dx*l/2,z-dz*l/2,x+dx*l/2,z+dz*l/2);
          deck(s,offset,.34,.2,.48,l,0xc9c4b8);
          deck(s,offset,.91,.135,.13,l,border);
          deck(j,offset,.67,.19,1.07,.22,border);
          if((j-4)%15.2<.1)deck(j,offset,1.26,.23,.25,.23,0xffda88);
        }
      }
      for(let j=2;j<d-1;j+=5.4)deck(j,0,.19,.096,.023,2.15,0xffcf68);
    }
    if(id==='taiwan'){
      for(const [x,z,r] of [[0,56,10.82],[19,55,5.14],[19,36,3.67],[36,32,2.3]]){
        b.cyl(x,-.38,z,r,r-.45,1.07,0x666e70,48);
        b.cyl(x,-.54,z,r+.19,r,.91,0xccbdaa,48);
      }
      for(let i=0;i<23;i++){
        const a=i*Math.PI/12,x=10.65*Math.cos(a),z=56+10.65*Math.sin(a);
        if(Math.abs(x)<4.35||x>0&&Math.abs(z-55)<5.1)continue;
        b.box(x,.34,z,2.74,.4,.25,0xc4c4b5,0,-a+Math.PI/2);
        b.cyl(x,.96,z,.069,.12,1.8,0x4c6674,8);lit.ell(x,1.84,z,.16,.24,.16,0xffdc9e,7);
      }
    }
    const gate=town?park+132:p.entry[1]-14;
    for(const side of [-1,1]){
      const x=side*3.42;
      b.box(x,2.58,gate,.39,5.14,.44,border);block(x,gate,.35,.46);
      b.box(x,.56,gate,.69,1.1,.73,0x91969a);
      for(const z of [gate-9,gate+9]){
        b.cyl(x,1.58,z,.059,.087,3.16,border,7);block(x,z,.19,.19);
        lit.ell(x,3.1,z,.27,.49,.27,0xffd797,9);
        b.cyl(x,3.62,z,.09,.41,.19,0x394a53,7);
      }
    }
    b.box(0,4.41,gate,8.1,.26,.46,border);
    b.box(0,5.05,gate,8.92,.23,.74,0x354c54);
    SB.roadBoard(scene,p.name,0,4.82,gate+.43,0,6.58,1.18,id==='japan'?'#802c20':id==='earth'?'#17455e':'#115856');
    if(town){
      neighbourhood(p,scene,b,lit,block,plan(p));
      const signs=id==='japan'?
        [['富士山 · 五合目',4,125],['涩谷',-5,200],['横须贺港',44,217]]:
        [['安平古堡',40,17],['港町',12,34]];
      for(const [name,x,z] of signs){
        const y=plan(p).floor(x,z)??.08;
        b.cyl(x,y+1.25,z,.07,.09,2.5,0x695544,7);
        SB.roadBoard(scene,name,x,y+2.46,z,0,3.85,.78,'#17596c');
        block(x,z,.24,.24);
      }
    }
    if(id==='earth'){
      const globe=new T.Mesh(new T.SphereGeometry(5,40,28),new T.MeshLambertMaterial({map:SB.earthGeo.globeTexture().clone()}));
      globe.position.set(0,9,88);scene.add(globe);
    }
    for(const [i,a] of stops.entries()){
      if(town&&i>=db.classic.first)break;
      const x=a.x+5.8,z=a.z;
      if(ways.some(w=>roadGap(x,z,w)<4))continue;
      const color=i%2?0x955949:0x4b6158,y=plan(p).floor(x,z)??0;
      b.box(x,y+1.38,z,3.9,2.76,3,0xf2e0c3);
      b.box(x,y+2.86,z,4.5,.45,3.6,color);b.box(x,y+1,z+1.5,1,2,.3,color);
      block(x,z,4,3.6);
    }
    yield;
    scene.add(new T.Mesh(b.geo(),mat));
    if(lit.p.length)scene.add(new T.Mesh(lit.geo(),new T.MeshBasicMaterial({vertexColors:true})));
    return {scene,stops,spawn:p.entry,waterAt,sidewalk,onRoad:plan(p).onRoad,driveTo:plan(p).driveTo,floor(x,z,r=0){
      if(rails.get(key(x,z))?.some(line=>roadGap(x,z,line)<r+.11))return null;
      if(solids.some(a=>Math.abs(x-a.x)<a.w+r&&Math.abs(z-a.z)<a.d+r))return null;
      return plan(p).floor(x,z,r);
    },dispose(){SB.disposeScene(scene);}};
  }
  return {precinctSections,precinctPlan,precinctWater:(p,x,z)=>plan(p).waterAt(x,z),unzipSurvey:decompress};
})());
