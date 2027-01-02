'use strict';
// Local metre-scale assemblies. The cockpit rides on the actual launch
// vehicle, then on the approaching spacecraft in the station's orbital frame.
Object.assign(SB,(()=>{
  const {T,V,models:M}=SB,pi=Math.PI,H=pi/2;
  const ink=0x101f31,edge=0x304557,steel=0x859aa8,pearl=0xdce1df,cloth=0xf4f2e4;
  const mint=0x64f4d5,blue=0x367ab5,gold=0xeeb658,orange=0xdd603d;
  const sides=[-1,1];
  function kit(parent,name){
    const root=new T.Group();root.name=name;parent.add(root);
    const b=new M.Batch(),lit=new M.Batch();
    function finish(){
      if(b.p.length){
        const m=new T.Mesh(b.geo(),new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,
          shininess:18,specular:0x333b43,emissive:0x0b101a,fog:false}));
        root.add(m);
      }
      if(lit.p.length)root.add(new T.Mesh(lit.geo(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})));
      return root;
    }
    return {root,b,lit,finish};
  }
  function rim(batch,x,y,z,r,thick,color,segments=36){
    batch.add(new T.TorusGeometry(r,thick,7,segments),color,x,y,z);
  }
  function panel(parent,x,y,z,w,h,cols,rows,draw){
    const canvas=document.createElement('canvas');canvas.width=cols;canvas.height=rows;
    const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,fog:false}));
    mesh.position.set(x,y,z);parent.add(mesh);
    const paint=fn=>{fn(ctx,cols,rows);map.needsUpdate=true;};
    if(draw)paint(draw);
    return {mesh,paint};
  }
  function crewCabin(type){
    const stage=new T.Group(),{root,b,lit,finish}=kit(stage,'载人飞船 · 驾驶舱');
    const china=type==='cz2',orion=type==='sls',body=china?0x456375:orion?0x634c40:0x435063;
    // An octagonal pressure frame with recessed fasteners and a brow.
    for(const s of sides){
      b.box(s*.989,.12,-.995,.37,1.85,.16,body,0,s*-.31);
      b.box(s*.917,.16,-.768,.175,1.68,.293,ink,0,s*-.39);
      b.box(s*.881,.11,-.625,.064,1.6,.086,steel,0,s*-.39);
      b.box(s*.972,.1,-.352,.147,1.79,.815,body);
      b.box(s*.718,.601,-1.025,.534,.251,.18,body,0,0,-s*.72);
      b.box(s*.706,-.455,-1.006,.581,.314,.222,body,0,0,s*.622);
      b.line(s*.786,-.41,-.874,s*.786,.46,-.874,.028,steel,10);
      b.line(s*.779,-.275,-.804,s*.779,.211,-.804,.021,gold,10);
      for(const y of [-.275,.211])b.line(s*.779,y,-.803,s*.779,y,-.877,.025,edge);
      for(let i=-5;i<=5;i++){
        const y=i*.084;
        lit.box(s*.868,y,-.614,.012,.048,.012,i<3?mint:gold);
      }
    }
    b.box(0,.731,-1,1.85,.336,.26,body);
    b.box(0,.591,-.947,1.46,.129,.259,ink);
    b.box(0,.565,-.82,1.33,.07,.047,edge);
    lit.box(0,.526,-.82,1.18,.007,.022,0xb2ecff);
    for(const [r,l,w,c] of [[1,-1.08,.083,ink],[.923,-1.073,.032,steel],[.896,-1.065,.013,gold]]){
      b.add(new T.TorusGeometry(r,w,8,16).scale(1,.692,1),c,0,.036,l);
    }
    for(let i=0;i<42;i++){
      const a=i*2*pi/42;
      b.cyl(.963*Math.cos(a),.036+.665*Math.sin(a),-.995,.013,.013,.028,pearl,6,H);
    }
    // Three recessed instruments, breakers, status lamps and grab bars.
    b.box(0,-.754,-.861,1.94,.364,.425,ink);
    b.box(0,-.354,-1.064,1.32,.098,.276,body);
    b.box(0,-.334,-1.016,1.24,.032,.108,steel);
    b.box(0,-.412,-.977,.732,.283,.142,edge,-.2);
    b.box(0,-.408,-.913,.686,.26,.063,ink,-.2);
    const lcd=panel(root,0,-.402,-.865,.64,.221,768,264);
    lcd.mesh.rotation.x=-.2;
    lcd.mesh.material.map.generateMipmaps=false;lcd.mesh.material.map.minFilter=T.LinearFilter;
    for(const s of sides){
      const side=kit(root,'舷侧面板');
      side.root.position.set(s*.548,-.369,-.802);side.root.rotation.set(-.27,-s*.4,0,'YXZ');
      side.b.box(0,0,0,.387,.274,.14,edge);
      side.b.box(0,.016,.069,.34,.209,.021,ink);
      for(let j=0;j<5;j++){
        const x=j*.061-.122;
        side.lit.box(x,.084,.083,.037,.014,.008,[mint,mint,gold,0xc6dfff,mint][j]);
        side.b.cyl(x,.036,.089,.019,.02,.014,steel,9,H);
        side.b.line(x,.037,.092,x,.049-.022*(j%2),.111,.006,pearl,6);
        side.b.box(x,-.031,.096,.042,.052,.031,j===1?orange:steel);
        side.lit.box(x,-.02,.114,.024,.008,.005,cloth);
        side.b.box(x,-.104,.075,.044,.023,.021,ink);
      }
      side.finish();
      const glove=kit(root,'操纵手柄');
      glove.root.position.set(.406*s,-.288,-.627);
      glove.b.line(0,-.12,.043,0,.059,0,.033,ink,12);
      glove.b.ell(0,.06,0,.041,.032,.048,edge,12);
      glove.lit.box(0,.073,.038,.028,.017,.017,orange);
      glove.b.ell(s*.021,-.027,.036,.062,.072,.06,cloth,13);
      glove.b.line(.038*s,-.056,.053,.075*s,-.146,.139,.058,pearl,13);
      glove.b.line(.045*s,-.07,.065,.05*s,-.093,.086,.062,steel,13);
      glove.b.line(.05*s,-.093,.086,.058*s,-.106,.098,.064,body,13);
      for(let j=0;j<4;j++)glove.b.ell(-s*.02,.005-j*.021,.033,.032,.012,.026,pearl,9);
      glove.b.line(s*.028,-.017,.059,s*.003,.036,.042,.022,cloth,9);
      glove.finish();
    }
    finish();
    let last='',time=0;
    function readout(mode,title,main,sub,progress,dx=0,dy=0,velocity=0){
      const aspect=stage.scale.x,now=performance.now(),key=[mode,title,main,sub,aspect.toFixed(3)].join('/');
      if(key===last||now-time<75&&key.split('/').slice(0,2).join('/')===last.split('/').slice(0,2).join('/'))return;
      last=key;time=now;
      lcd.paint((c,w,h)=>{
        c.fillStyle='#071729';c.fillRect(0,0,w,h);
        c.lineWidth=2;c.strokeStyle='#304c68';
        c.fillStyle="#10283a";for(let i=0;i<=h;i+=24)c.fillRect(0,i,w,1);
        // The pod narrows on tall displays. Compensate in LCD space so
        // digits remain legible and the alignment rings stay circular.
        c.save();c.scale(1/aspect,1);
        const width=w*aspect,r=Math.min(101,width*.167),scale=r/101;
        const targetX=width-r*1.17-21,available=targetX-1.18*r-46;
        const small=width<582,left=small?16:25;
        function text(t,x,y,n,col='#cbebf8',weight=600,max=available){
          c.fillStyle=col;c.font=weight+' '+n+'px "Segoe UI","Microsoft YaHei",sans-serif';
          c.fillText(t,x,y,max);
        }
        text(china?'神舟  /  SZ':orion?'ORION':'DRAGON',left,43,small?27:29,'#8de5ff',600,available*.52);
        text(mode,left+available*.62,43,small?23:27,'#8efde4',600,available*.38);
        c.fillStyle='#315375';c.fillRect(left,60,available,2);
        text(title,left,104,30);text(main,left,175,small?53:60,'#f1fbfe');
        text(sub,left,231,30,'#92ddcb');
        c.fillStyle='#244a60';c.fillRect(left,248,available,5);
        c.fillStyle='#70f6d1';c.fillRect(left,248,available*SB.clamp(progress,0,1),5);
        c.translate(targetX,131);c.scale(scale,scale);
        for(const r of [30,70,101]){c.beginPath();c.arc(0,0,r,0,pi*2);c.stroke();}
        c.lineWidth=4;
        for(let i=0;i<48;i++){
          c.fillStyle=i%4?'#627f94':'#c7dfed';
          c.fillRect(-1.6,-113,3,i%4?7:15);c.rotate(pi/24);
        }
        c.fillStyle='#79dfe2';c.fillRect(-100,-1,200,2);c.fillRect(-1,-100,2,200);
        c.translate(SB.clamp(dx*31,-90,90),SB.clamp(dy*31,-90,90));
        c.strokeStyle=velocity>1.2?'#ffd07f':'#8ffad5';c.strokeRect(-10,-10,20,20);c.restore();
      });
    }
    stage.name=(china?'神舟':orion?'猎户座':'载人龙')+' · 宇航员视角';
    return {stage,readout};
  }
  function crewShip(parent,china){
    const {b,lit,root,finish}=kit(parent,china?'神舟载人飞船':'载人龙飞船');
    const drum=(z,nose,back,length,c)=>b.cyl(0,0,z,nose,back,length,c,28,H);
    if(china){
      // Orbital, reentry and service modules joined on the longitudinal axis.
      drum(-1.57,1.096,1.096,2.24,pearl);
      drum(-.362,.69,1.09,.42,steel);
      for(let j=0;j<4;j++)drum(-.62-.61*j,1.11,1.11,.063,edge);
      b.ell(0,0,-3.89,1.25,1.25,1.416,cloth,24);
      drum(-4.38,1.2,1.285,.88,pearl);
      drum(-4.9,1.27,1.12,.22,ink);
      drum(-6.12,1.19,1.19,2.23,steel);
      drum(-7.21,1.3,1.3,.265,edge);
      for(let j=0;j<25;j++){
        const a=2*pi*j/25,x=Math.sin(a)*1.22,y=Math.cos(a)*1.22;
        b.line(x,y,-5.17,x,y,-7.09,.032,pearl,6);
      }
      for(const s of sides){
        b.box(s*4.88,0,-5.95,7.61,.118,2.52,ink);
        for(let i=0;i<11;i++)for(const k of sides){
          b.box(s*(1.84+i*.638),k*.068,-5.95,.596,.022,2.395,0x304778);
          b.box(s*(1.84+i*.638),k*.081,-5.95,.035,.015,2.395,0x9cadc3);
        }
        for(const k of sides)b.line(s*1.31,0,-5.95+k*1.27,s*8.71,0,-5.95+k*1.27,.042,gold,6);
        b.cyl(.55*s,.41,-7.5,.17,.236,.473,ink,14,H);
        b.cyl(.55*s,-.41,-7.5,.17,.236,.473,ink,14,H);
        b.box(s*.96,.54,-2,.12,.23,.461,orange);
      }
      b.cyl(0,1.104,-1.53,.423,.423,.132,ink,22);
      b.cyl(0,1.18,-1.53,.304,.304,.06,0x274463,22);
    }else{
      drum(-.68,.77,1.36,1.016,cloth);drum(-2.12,1.36,1.925,1.86,cloth);
      drum(-3.29,1.925,1.97,.523,pearl);
      drum(-3.63,1.962,1.972,.264,edge);
      drum(-5.67,1.95,1.95,3.882,ink);
      for(let i=0;i<34;i++){
        const a=2*pi*i/34;
        b.box(1.95*Math.cos(a),1.95*Math.sin(a),-5.67,.035,.324,3.536,i<17?0x273e68:pearl,0,0,a);
      }
      for(const s of sides){
        b.ell(s*.657,1.261,-1.824,.43,.21,.607,ink,16);
        b.ell(s*.657,1.324,-1.837,.343,.175,.51,0x1e3447,12);
        b.box(1.968*s,0,-5.68,.49,.107,3.66,pearl);
        b.box(0,1.96*s,-5.68,.11,.51,3.66,pearl);
        b.ell(s*1.68,0,-2.56,.238,.345,.63,ink,15);
      }
      b.line(.7,.13,-.63,1.87,.13,.365,.12,pearl);
      b.ell(2.29,.05,.172,.435,1.09,1.125,pearl,18);
    }
    drum(-.194,.688,.69,.27,ink);
    rim(b,0,0,-.05,.662,.062,steel);
    for(const s of sides){
      lit.ell(s*1.17,.12,-1.147,.071,.069,.083,s>0?mint:orange);
      for(const k of sides)b.cyl(.61*s,.59*k,-.692,.116,.085,.27,edge,10,H);
    }
    finish();
    const edges=[];
    for(const [x,y,z] of [[0,0,-1],[0,0,1],[-1,0,0],[1,0,0],[0,-1,0],[0,1,0]]){
      const plume=new T.Mesh(new T.ConeGeometry(.103,.956,9),new T.MeshBasicMaterial({
        color:0x92daff,transparent:true,opacity:.65,depthWrite:false,fog:false,blending:T.AdditiveBlending}));
      const dir=new V(x,y,z);
      plume.position.set(x*2.25,y*2.32,z>0?.367:z<0?-8.19:-4.96);
      if(z>0)plume.position.x=1.01;
      plume.quaternion.setFromUnitVectors(new V(0,1,0),dir);
      plume.visible=false;root.add(plume);edges.push({dir,plume});
    }
    return {root,thrust(accel,t){
      for(const {dir,plume} of edges){
        const d=-dir.dot(accel);plume.visible=d>.071;
        if(plume.visible)plume.scale.y=Math.min(d*.55,1.41)*(.85+.19*Math.sin(t*81));
      }
    }};
  }
  function dockingPort(parent){
    const {b,lit,finish}=kit(parent,'前向对接环 · 捕获靶标');
    b.cyl(0,0,.42,1.04,1.245,.68,pearl,36,H);
    b.cyl(0,0,.17,.75,.75,.21,ink,36,H);
    rim(b,0,0,.071,.796,.086,steel);
    rim(lit,0,0,.012,.742,.022,mint);
    rim(b,0,0,.043,.616,.061,edge);
    for(let i=0;i<12;i++){
      const a=i*pi/6,x=Math.cos(a),y=Math.sin(a);
      b.cyl(.896*x,.896*y,.073,.049,.059,.069,edge,8,H);
      if(i%3)continue;
      lit.box(.454*x,.454*y,.047,.28,.026,.03,gold,0,0,a);
      lit.ell(x,y,.062,.065,.065,.043,mint,10);
      lit.box(1.24*x,1.24*y,.7,.43,.075,.081,mint,0,0,a);
    }
    rim(lit,0,0,.036,.154,.012,pearl);
    lit.box(0,0,.041,.48,.018,.019,pearl);
    lit.box(0,0,.041,.018,.48,.019,pearl);
    return finish();
  }
  return {crewCabin,crewShip,dockingPort,crewKit:{kit,panel,rim,ink,edge,steel,pearl,cloth,mint,blue,gold,orange}};
})());
