'use strict';
Object.assign(SB,(()=>{
  const {T,V,models:M,clamp}=SB;
  const sides=[-1,1],half=Math.PI/2;
  const white=0xf1f2ed,gray=0x9aafbd,steel=0x485d70,ink=0x1c2d40,orange=0xc46029,
    red=0xba3332,blue=0x226293,cyan=0x68a7b9,gold=0xf5bf52,glass=0x265170;
  function metal(root,b){
    const mesh=new T.Mesh(b.geo(),new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.61}));
    root.add(mesh);return mesh;
  }
  function mark(root,title,width,height,y,z,color='#164c89'){
    const c=document.createElement('canvas');c.width=128;c.height=768;
    const d=c.getContext('2d');d.font='bold 114px "Microsoft YaHei", sans-serif';
    d.fillStyle=color;d.textAlign='center';d.textBaseline='middle';
    for(const [i,l] of [...title].entries())d.fillText(l,64,768*(i+.5)/title.length,118);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const decal=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}));
    decal.position.set(0,y,z+.045);root.add(decal);
  }
  function launcher(type){
    const root=new T.Group(),body=new T.Group(),boosters=[];
    const b=new M.Batch(false),engines=[];
    const long=type.startsWith('cz'),cz5=type==='cz5',crew=type==='cz2',vega=type==='vega',sls=type==='sls';
    const r=cz5?2.5:long?1.675:sls?4.2:vega?1.5:1.83;
    const tube=(a,c,lo=r,hi=lo,col=white,segments=32)=>b.cyl(0,(a+c)/2,0,hi,lo,c-a,col,segments);
    const band=(h,w,col=steel,rad=r)=>tube(h,h+w,rad+.025,rad+.025,col);
    const bell=(g,x,y,z,k)=>{
      g.cyl(x,y+.52*k,z,.36*k,.72*k,1.06*k,steel,14);
      g.cyl(x,y,z,.65*k,.65*k,.036,ink,14);
      g.cyl(x,y+.46*k,z,.585*k,.62*k,.1*k,gray,14);
    };
    function dome(y,rad,length){
      for(let i=0;i<9;i++)tube(y+length*i/9,y+length*(i+1)/9,
        rad*Math.sqrt(1-(i/9)**2),rad*Math.sqrt(1-((i+1)/9)**2));
    }
    root.add(body);
    let height,cut,skirt,main=white;
    if(long){
      height=cz5?53.7:crew?58.3:54.8;
      cut=cz5?33:crew?25.2:24.15;
      tube(.8,cut);tube(.6,1.56,r*1.04,r*1.02,steel);
      for(const a of [2,4.2,cut-1.2])band(a,.24,blue);
      const br=cz5?1.675:1.125,dist=r+br+.12,bh=cz5?27.8:19.1;
      for(let j=0;j<4;j++){
        const q=j*half+Math.PI/4,u=Math.sin(q),v=Math.cos(q);
        const part=new M.Batch(false);
        part.cyl(0,bh/2+.24,0,br,br,bh-.48,white,20);
        for(let k=0;k<7;k++){
          const f=k/7,g=(k+1)/7;
          part.cyl(0,bh+(k+.5)*br*.456,0,br*Math.pow(1-g,.72),br*Math.pow(1-f,.72),br*.456,k===6?red:white,18);
        }
        for(const [a,col,w] of [[1,steel,.64],[2,blue,.23],[3,blue,.12],[bh-3,blue,.4],[bh-1.9,blue,.13],[bh,gray,.14]])
          part.cyl(0,a,0,br+.025,br+.025,w,col,20);
        for(const a of [2,bh-1])part.box(-u*.66*br,a,-v*.66*br,br,.54,br,gray);
        part.line(0,4,br,0,bh-3.5,br,.069,gray);
        bell(part,0,-.37,0,br*.83);
        const mesh=metal(root,part);
        mesh.position.set(u*dist,0,v*dist);boosters.push({mesh,u,v,dist});
        engines.push([u*dist,v*dist,br*.65]);
      }
      if(cz5){
        tube(33,34.6,2.51,2.6,white);tube(34.6,47.34,2.6);dome(47.34,2.6,6.36);
        for(const y of [34.4,35,46.9])band(y,.13,gray,2.6);
        mark(body,'中国航天',1.44,8,40.7,2.6);
      }else{
        tube(cut,cut+1.05,r,r,ink);
        for(let j=0;j<22;j++){
          const q=j*Math.PI/11;
          b.line(r*Math.sin(q),cut,r*Math.cos(q),r*Math.sin(q+.19),cut+1,r*Math.cos(q+.19),.075,white,6);
        }
        tube(cut+1,38);
        if(crew){
          tube(38,39,r,1.89);tube(39,45,1.89);tube(45,48,1.89,.49);
          tube(48,51,.49,.34);tube(51,55.15,.39,.4);tube(55.15,height,.4,.045);
          band(51.6,.53,red,.4);
          for(const s of sides){
            b.line(.32*s,51,0,.92*s,49.9,0,.19,steel);
            b.box(.47*s,52,0,.64,1.71,.16,white);
          }
        }else{
          tube(38,39.2,r,1.53);tube(39.2,43.5,1.53);tube(43.5,44.6,1.53,2.06);
          tube(44.6,50,2.06);dome(50,2.06,4.8);
        }
        mark(body,'中国航天',1.05,7.2,32.6,r);
      }
      for(const y of [cut-2,cut-1.2])band(y,.092,gray);
      b.box(0,cz5?26:20.7,r+.04,1.16,.74,.06,red);
      b.ell(-.31,cz5?26.1:20.8,r+.075,.13,.13,.042,gold,7);
      skirt=cz5?2:4;
    }else if(sls){
      height=98;main=orange;cut=65;
      tube(1.12,65,r,r,orange,42);
      for(const y of [4,5,20,21,29,46,60,62,63])band(y,.27,0x9b4921);
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18;
        b.line(r*Math.sin(a),42,r*Math.cos(a),r*Math.sin(a),48,r*Math.cos(a),.09,0xd27b36);
      }
      tube(65,71,4.2,2.58);tube(71,79,2.58);tube(79,82,2.58,1.94);
      tube(82,86,1.94,.56);tube(86,95,.56);tube(95,98,.56,.07);
      for(const s of sides){
        const part=new M.Batch(false);
        part.cyl(0,24.5,0,1.84,1.84,47.5,white,24);
        part.cyl(0,51,0,.13,1.84,5.61,white,24);
        part.cyl(0,1.7,0,1.84,2.28,2.6,steel,18);
        for(const y of [3,4,12,21,30,39,45,46.2,48])part.cyl(0,y,0,1.88,1.88,.24,steel,24);
        part.box(-s*1.48,39,0,2,1.39,1.8,gray);bell(part,0,-.44,0,1.95);
        const mesh=metal(root,part);mesh.position.x=s*6.35;
        boosters.push({mesh,u:s,v:0,dist:6.35});engines.push([s*6.35,0,1.83]);
      }
      skirt=4;
    }else if(vega){
      height=30;cut=11.7;skirt=1;
      tube(.7,11.7);tube(11.7,13.04,1.5,.95);tube(13.04,19.8,.95);
      tube(19.8,21,.95,1.3);tube(21,26.73,1.3);dome(26.73,1.3,3.27);
      for(const y of [1.32,2.56,10.8,11.36])band(y,.19,0x66758a);
      band(23.7,.44,blue,1.3);
      mark(body,'VEGA',1.11,5,6,r);
    }else{
      height=70;cut=41.1;skirt=9;
      tube(.8,41.1);tube(41.1,47.94,r,r,ink);tube(47.94,60.62);
      tube(60.62,64.5,1.86,1.86,0x1c283d);tube(64.5,65.7,1.87);
      tube(65.7,69.04,1.87,.79);dome(69.04,.79,.96);
      for(const y of [1.2,2.2,39.8,47.91,60.4,64.52])band(y,.29,steel);
      for(const s of sides){
        b.line(s*1.62,2,.89,s*1.92,13,.3,.23,ink,7);
        b.line(s*1.92,13,.3,s*2.29,2,.3,.145,ink,6);
        b.box(s*1.79,39,.64,.23,2.14,.74,ink);
        b.box(s*1.84,62.4,0,.29,3.68,.23,white);
        b.ell(.51*s,67.27,1.21,.29,.48,.12,ink,8);
      }
      mark(body,'FALCON',1.18,10.62,27,r);
    }
    for(const s of sides)b.line(s*r*.97,3,r*.29,s*r*.97,cut-.2,r*.29,.085,main===orange?0xe7ba86:gray,7);
    for(let j=0;j<skirt;j++){
      const a=2*Math.PI*j/(skirt===9?8:skirt),d=skirt===1||j===8?0:r*.632;
      bell(b,d*Math.sin(a),0,d*Math.cos(a),skirt===9?.62:sls?1.6:1);
    }
    engines.push([0,0,r*.86]);
    metal(body,b);
    return {root,body,boosters,height,engines,cut};
  }
  function gantry(b,lit,x,z,w,h,stories,col,open){
    const step=h/stories;
    for(const s of sides)for(const k of sides){
      b.box(x+s*w/2,h/2,z+k*w/2,.4,h,.4,col);
      lit.ell(x+s*w/2,h+.43,z+k*w/2,.19,.35,.19,0xff4825,6);
    }
    for(let j=0;j<=stories;j++){
      const y=j*step;
      b.box(x,y,z,w+.62,.28,w+.62,steel);
      if(j===stories)break;
      const braced=j%2?1:-1;
      for(const s of sides){
        b.line(x+s*w/2,y,z-w*.5*braced,x+s*w/2,y+step,z+w*.5*braced,.158,col,5);
        b.line(x-w*.5*braced,y,z+s*w/2,x+w*.5*braced,y+step,z+s*w/2,.158,col,5);
        if(w>5){
          b.box(x+s*w*.54,y+.86,z,.076,.095,w+.7,gold);
          b.box(x,y+.86,z+s*w*.54,w+.7,.095,.076,gold);
          for(let c=-2;c<=2;c++)b.box(x+c*w/4,y+.43,z+s*w*.54,.064,.86,.064,gold);
        }
      }
      if(!open){
        b.box(x,y+step/2,z,w*.68,step,w*.66,j===stories-1?red:gray);
        b.box(x,y+step*.64,z,w*.72,step*.35,w*.69,glass);
      }
    }
  }
  function exhaust(rocket,scene){
    const jets=[];
    const fx=new T.Group();scene.add(fx);
    for(const [x,z,r] of rocket.engines){
      const g=new T.Group();rocket.root.add(g);
      const core=new T.Mesh(new T.ConeGeometry(r*.88,10*r,13).rotateX(Math.PI),
        new T.MeshBasicMaterial({color:0xfffac2,fog:false,transparent:true,depthWrite:false}));
      core.position.y=-5*r;g.add(core);
      const plume=new T.Mesh(new T.CylinderGeometry(r,1.91*r,r*17,14,1,true),
        new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
          vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:'varying vec2 v;void main(){float f=pow(v.y,1.4);gl_FragColor=vec4(mix(vec3(1.,.14,.005),vec3(1.,.85,.55),f),f*.91);}' }));
      plume.position.y=-8.5*r;g.add(plume);g.position.set(x,0,z);jets.push(g);
    }
    const smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
      new T.MeshLambertMaterial({color:0xdddbd2,transparent:true,opacity:.41,depthWrite:false}),144);
    const light=new T.PointLight(0xff9742,1,85,1.1);light.userData.fixture=true;
    fx.add(smoke,light);smoke.frustumCulled=false;
    const dot=new T.Object3D(),smooth=T.MathUtils.smoothstep;
    return (t,x,z,y,split)=>{
      const burn=smooth(t,-.8,.4);
      for(const [j,g] of jets.entries()){
        g.visible=burn>0&&(!split||j===jets.length-1);
        g.scale.y=burn*(1+.09*Math.sin(t*63+j*5));
      }
      fx.visible=t>-.8&&t<8;
      if(!fx.visible)return;
      light.position.set(x,y-2,z);light.intensity=burn*(4+Math.sin(t*47));
      smoke.count=0;
      for(let i=0;i<144;i++){
        const dt=t+.74-i*.026;
        if(dt<0||dt>5)continue;
        const dir=i%2===0?1:-1;
        const l=dt*(8+4*Math.sin(i*408.12)),r=(1+Math.sqrt(dt)*4.44)*(1+.21*Math.cos(i*63));
        dot.position.set(x+l*.7*Math.cos(i*3.581),2+dt*(1.38+Math.sin(i*25)),z+dir*l);
        dot.rotation.set(i,dt*.5,i*4);dot.scale.set(r,.79*r,r*1.14);
        dot.updateMatrix();smoke.setMatrixAt(smoke.count++,dot.matrix);
      }
      smoke.material.opacity=.48*(1-smooth(t,3.7,8));smoke.instanceMatrix.needsUpdate=true;
    };
  }
  function launchSite(p,scene,b,lit,solid,hall,pad,board){
    const {x,z,type,name,vehicle,payload,target}=p.launch;
    const rocket=launcher(type),{root,height:H}=rocket,arms=[];
    const sls=type==='sls',crew=type==='falcon',cn=type.startsWith('cz'),small=type==='vega';
    const deck=sls?8.25:small?3.8:5.55,w=sls?12.1:crew?6.5:9.3;
    const tx=x+(sls?18:crew?12:14),tz=z-1.7,top=H*(sls?1.19:cn?1.19:1.04);
    const col=sls?0xb96335:crew?0x495966:small?0x8796ab:0xc9d2d4;
    root.position.set(x,deck,z);root.name=vehicle;scene.add(root);
    pad(x,z,69,74,0x9ca6aa);
    b.box(x,.032,z,51,.018,53,0x819198);
    b.box(x,.057,z,11,.018,67,0x495769);
    b.box(x,.034,13,18,.016,24,0x576578);
    if(x)b.box(x/2,.017,21,Math.abs(x)+16,.013,11,0x576578);
    for(const s of sides){
      b.box(x+s*10,deck/2,z,4.25,deck,23,0x566879);
      b.box(x,deck/2-.02,z+10*s,16,deck,3.5,0x435565);
      b.box(x+s*5,deck-.58,z,7,1.14,11,steel);
      b.box(x+s*5.9,deck-.45,z,5,.8,14.4,gray);
      for(const k of sides){
        const x1=x+s*(sls?6.3:crew?1.36:2.77),z1=z+k*(sls?1.7:2.16);
        b.cyl(x1,deck-.11,z1,.56,1.24,1.27,steel,8);
        b.box(x1,deck+.35,z1,1.84,.37,1.37,gold);
      }
      for(let i=0;i<7;i++)lit.box(x+(i-3)*3.3,deck*.68,z+11.85*s,1.65,.32,.03,0xffd172);
      b.box(x,deck-.36,z+10*s,24.5,.72,3.89,gray);
      b.box(x+11.14*s,deck-.36,z,2.24,.72,21,gray);
      b.box(x+9*s,.05,12,.17,.056,21,white);
      b.box(x+7.9*s,.05,12,.17,.056,21,gold);
      b.line(x+s*7,2.8,z+8,x+s*7,.3,z+23,.71,gray,9);
      b.line(x+s*7,.3,z+23,x+s*24,.3,z+23,.71,gray,9);
    }
    solid(x,z,25,24);solid(x,z+15,17,8);solid(x,z+23,50,1.69);
    gantry(b,lit,tx,tz,w,top,Math.ceil(top/5),col,!cn);
    solid(tx,tz,w+1,w+1);
    if(cn){
      b.box(tx,top+2,tz,w+3.6,4,w+4.4,gray);
      b.box(tx,top+1.32,tz,w+4,2,w+4.7,blue);
      const pivot=new T.Group(),crane=new M.Batch(false);
      pivot.position.set(tx,top+4.56,tz);scene.add(pivot);arms.push(pivot);
      crane.box(-5,0,0,27,.83,2.1,gold);
      crane.line(-16,.15,0,0,3.64,0,.15,steel);
      crane.line(0,3.64,0,8,.15,0,.15,steel);
      metal(pivot,crane);
      b.box(tx+w*.59,top*.49,tz,1.28,top*.99,w*.7,red);
    }
    if(crew){
      b.box(x,29,z-3.55,2.44,55,1.79,steel);
      for(let j=0;j<11;j++){
        b.box(x,5+j*4.8,z-3.55,3.12,.36,1.84,gray);
        b.line(x-1.16,5+j*4.8,z-2.64,x+1.16,9.8+j*4.8,z-2.64,.15,white);
      }
    }
    for(const frac of crew?[.962]:sls?[.12,.32,.56,.671,.78,.84]:small?[.3,.65,.89]:[.16,.34,.53,.69,.83,.97]){
      const pivot=new T.Group(),frame=new M.Batch(false);
      pivot.position.set(tx-w*.4,deck+H*frac,z);scene.add(pivot);arms.push(pivot);
      const u=pivot.position.x-x-(sls?4:crew?1.84:frac<.57?5.48:2.33);
      frame.box(-u*.5,0,0,u,.52,crew?2.64:2.16,steel);
      if(cn){
        for(const s of sides)frame.box(-u*.5,.98,s*1.14,u,1.89,.14,frac>.78?white:0xd98a58);
      }else if(crew){
        frame.box(-u*.5,1,0,u,2.2,2.68,white);
        frame.box(-u*.5,1,0,u*.91,.86,2.74,ink);
      }
      for(const s of sides){
        frame.box(-u*.5,1.21,s,u,.14,.13,gold);
        frame.box(-u*.5,-.41,s,u,.12,.13,gray);
        for(let i=0;i<6;i++)frame.line(-u*i/6,-.34,s,-u*(i+1)/6,1.31,s,.087,steel,5);
      }
      metal(pivot,frame);
    }
    // The lightning protection masts stand outside the service tower.
    const rods=sls?[[0,-54],[43,24],[-43,24]]:crew?[[-27,-39],[41,-32]]:[[-36,-34],[38,-31],[-37,21],[37,23]];
    const rodHeight=top*(sls?1.32:1.1);
    for(const [u,v] of rods){
      const rx=x+u,rz=z+v,width=sls?3.4:1.92;
      gantry(b,lit,rx,rz,width,rodHeight*.83,Math.floor(rodHeight/6.5),0x8da0a6,true);
      b.cyl(rx,rodHeight*.92,rz,.15,.48,rodHeight*.18,white,10);
      lit.ell(rx,rodHeight*1.014,rz,.21,.27,.21,0xff462b,7);
      solid(rx,rz,width+.7,width+.7);
    }
    const lx=crew?-75:-64;
    hall(lx,-57,24,35,cn?35:26,0xd2d5cf);
    for(const s of sides)for(let j=0;j<5;j++)b.box(lx+5.51*s,3+j*5,-39.29,10,4.61,.6,0x748993);
    b.box(lx,26,-39.26,23,.91,.79,blue);
    const tank=crew?80:-75;
    for(let j=0;j<3;j++){
      const uz=-22+j*13;
      b.ell(tank,5.66,uz,5.54,5.54,5.54,white,16);
      b.cyl(tank,5.64,uz,5.57,5.57,.32,gray,16);
      b.cyl(tank,1.12,uz,4.8,5,2,steel,14);
      b.line(tank+1,1.6,uz,tank+9,1.6,uz,.34,gray);
      solid(tank+2,uz,15,11.4);
    }
    for(const s of sides){
      const tx=x+s*15.5;
      b.cyl(tx,3.95,6,.14,.21,7.9,gray,8);
      b.box(tx,8,6,3.5,1.68,.51,steel,-.42);
      for(let j=-1;j<=1;j++)lit.box(tx+j,7.93,6.33,.86,1.26,.09,0xfff4c1,-.42);
      solid(tx,6,.48,.48);
    }
    for(const s of sides)b.box(x+s*6,2.62,z+12.41,.21,5.21,.19,steel);
    board(scene,name,x,4.86,z+12.56,0,14.45,2.33,'#153963');
    board(scene,vehicle+'  /  '+payload,x,2.83,z+12.55,0,14.4,1.52,'#1a5265');
    const effects=exhaust(rocket,scene);
    const flood=new T.SpotLight(0xfff3cd,1,226,.56,.44,.5);
    flood.position.set(x-34,23,z+64);flood.target.position.set(x,deck+H*.41,z);
    flood.userData.fixture=true;scene.add(flood,flood.target);
    const illuminate=()=>{flood.intensity=SB.solar.night*2.21;};
    illuminate();
    const smooth=T.MathUtils.smoothstep;
    function reset(){
      root.position.set(x,deck,z);root.rotation.z=0;
      for(const arm of arms)arm.rotation.y=0;
      for(const {mesh,u,v,dist} of rocket.boosters){
        mesh.position.set(u*dist,0,v*dist);mesh.rotation.set(0,0,0);mesh.visible=true;
      }
      effects(-4,x,z,deck,false);
    }
    reset();
    function fly(t,cam){
      const dt=Math.max(t,0),sep=Math.max(0,t-6.43);
      const rise=dt*dt*(2.1+dt*.2),tilt=smooth(t,3,11);
      for(const [i,arm] of arms.entries())arm.rotation.y=-1.29*smooth(t,-4+.12*i,-.61);
      root.rotation.z=tilt*.71;
      root.position.set(x-dt*dt*tilt*1.86,deck+rise,z);
      for(const {mesh,u,v,dist} of rocket.boosters){
        mesh.position.set(u*(dist+sep*6.8),-sep*sep*16,v*(dist+sep*6.8));
        mesh.rotation.set(v*sep*.19,0,-u*sep*.18);mesh.visible=sep<3;
      }
      effects(t,x,z,deck+rise,sep>0);
      const height=deck+rise+H*.45,focus=-H*.48*Math.sin(tilt*.71);
      const range=(Math.max(40,H)*1.11+16)*(1+.35*smooth(t,3,8))/Math.min(1,cam.aspect+.34);
      const turn=-.44+.051*(t+4),elev=.42-.69*smooth(t,-1.3,5.1);
      const atX=p.x+root.position.x+focus,atZ=p.z+z;
      cam.position.set(atX+range*Math.sin(turn),height+range*elev,atZ+range*Math.cos(turn));
      cam.lookAt(atX,height,atZ);
      return {rise,stage:t<0?'倒计时 '+Math.ceil(-t):t<1.5?'点火升空':t<6.43?'离塔爬升':
        rocket.boosters.length&&t<8?'助推器分离':target<0?'飞向月球':'进入轨道'};
    }
    return {fly,reset,target,vehicle,payload,rocket,illuminate};
  }
  return {launcher,launchSite};
})());
