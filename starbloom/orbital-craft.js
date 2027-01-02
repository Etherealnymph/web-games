'use strict';
// Space hardware is assembled from the same batched primitive kit as the
// Earth districts. Each piece is laid out in metres before game-scale display.
Object.assign(SB,(()=>{
  const {T,V,models:M}=SB;
  const half=Math.PI/2,white=0xf0f0ea,metal=0xbfcbd1,edge=0x68788b,black=0x192437,gold=0xeab45b;
  const sides=[-1,1],mats=new Map();
  function solarCells(amber){
    if(mats.has(amber))return mats.get(amber);
    const c=document.createElement('canvas');c.width=512;c.height=1024;
    const d=c.getContext('2d'),rng=SB.R(3033);
    d.fillStyle=amber?'#e4c481':'#8fa9c7';d.fillRect(0,0,512,1024);
    const cells=amber?['#633627','#703b22','#8c5323','#522d27']:['#172958','#243b75','#1b3270','#192453'];
    for(let j=0;j<80;j++)for(let k=0;k<16;k++){
      const u=512/16*k,v=1024/80*j;
      d.fillStyle=cells[Math.floor(rng()*cells.length)];
      d.fillRect(u+.5,v+.35,31.1,12);
      d.fillStyle=amber?'#b7793f':'#465b98';
      d.fillRect(u+.5,v+5,31,.68);
    }
    for(let j=0;j<=10;j++){
      d.fillStyle=amber?'#ffd28a':'#b0bdca';d.fillRect(0,j*102.4-1,512,2);
    }
    const glint=d.createLinearGradient(0,0,480,1024);
    glint.addColorStop(0,'#eefaff14');glint.addColorStop(.31,'#eefaff02');
    glint.addColorStop(.75,'#aeccff28');glint.addColorStop(1,'#09082209');
    d.fillStyle=glint;d.fillRect(0,0,512,1024);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.MeshPhongMaterial({map,color:0x9c9fae,side:T.DoubleSide,fog:false,shininess:16,specular:0x222e43,emissive:0x040915});
    mats.set(amber,m);return m;
  }
  function buildOrbiter(id){
    const root=new T.Group(),visitor=new T.Group();
    let b=new M.Batch(false),wingMount=root;
    function hull(batch){
      return new T.Mesh(batch.geo(),new T.MeshStandardMaterial({color:0xa3a9af,vertexColors:true,
        fog:false,metalness:.22,roughness:.46,emissive:0x070c14}));
    }
    function berthed(y,z,build){
      const shell=b;
      b=new M.Batch(false);wingMount=visitor;build();
      visitor.name='前向对接口 · 来访飞船';
      visitor.add(hull(b));root.add(visitor);
      b=shell;wingMount=root;
      root.userData.visitor=visitor;
      root.userData.port=new V(0,y,z);
    }
    root.name=id;
    function wing(x,y,z,w,l,rot=0,angle=0,amber=false){
      const g=new T.Group();g.position.set(x,y,z);g.rotation.set(angle,rot,0,'YXZ');wingMount.add(g);
      const face=new T.Mesh(new T.PlaneGeometry(w,l).rotateX(-half),solarCells(amber));g.add(face);
      g.updateMatrix();
      const frame=amber?0xecc374:metal,r=Math.max(.025,w*.013);
      const pt=(u,v)=>new V(u,0,v).applyMatrix4(g.matrix).toArray();
      for(const s of sides){
        b.line(...pt(s*w/2,-l/2),...pt(s*w/2,l/2),r,frame,5);
        b.line(...pt(-w/2,s*l/2),...pt(w/2,s*l/2),r*1.9,white,6);
      }
      b.line(...pt(0,-l/2),...pt(0,l/2),r*.62,frame,4);
    }
    function arm(...pts){
      for(const [j,p] of pts.entries()){
        if(j)b.line(...pts[j-1],...p,.21,white,9);
        b.ell(...p,.39,.39,.39,edge,8);
        b.cyl(...p,.34,.34,.97,white,10,half);
      }
    }
    function tube(x,y,z,r,l,ax='z',color=white){
      const horiz=ax==='x',vertical=ax==='y';
      const barrel=(k,r1,r2,len,c)=>{
        b.cyl(x+(horiz?k:0),y+(vertical?k:0),z+(!horiz&&!vertical?k:0),r1,r2,len,c,22,
          vertical?0:half,horiz?half:0);
      };
      barrel(0,r,r,l*.82,color);
      for(const s of sides){
        barrel(l*.452*s,r*(s>0?.67:1),r*(s>0?1:.67),l*.09,metal);
        barrel(l*.497*s,r*.69,r*.69,.25,edge);
        barrel(l*.512*s,r*.51,r*.51,.25,white);
        barrel(l*.52*s,r*.39,r*.39,.28,black);
        barrel(l*.402*s,r*1.023,r*1.023,.16,edge);
        barrel(l*.29*s,r*1.008,r*1.008,.067,metal);
        if(horiz)b.box(x,y+r*.945,z+s*r*.3,l*.62,.13,.22,metal);
        else if(!vertical)b.box(x+s*r*.3,y+r*.95,z,.19,.12,l*.69,metal);
      }
    }
    function dish(x,y,z,r){
      b.cyl(x,y-.42*r,z,.095*r,.18*r,r,edge,8);
      b.cyl(x,y,z,r,r*.16,.45*r,white,16);
      b.cyl(x,y+.24*r,z,.94*r,.94*r,.045*r,metal,16);
      b.cyl(x,y+.45*r,z,.034*r,.045*r,.55*r,edge,7);
      b.ell(x,y+.72*r,z,.115*r,.115*r,.115*r,gold,8);
    }
    function ferry(z,length,ax='z'){
      tube(0,0,z,1.22,length*.51,ax,0xa3aba9);
      const dir=z>0?1:-1;
      b.cyl(0,0,z-dir*length*.37,1.18,.85,length*.25,metal,16,half);
      b.ell(0,0,z-dir*length*.57,1.15,1.15,length*.12,white,12);
      b.cyl(0,0,z+dir*length*.25,1.1,1.1,.25,black,14,half);
      for(const s of sides){
        b.box(s*2,0,z,3,.135,.2,gold);
        wing(s*5.6,0,z,2.23,6.5,half,-.11);
      }
    }
    if(id==='tiangong'){
      // Tianhe axial core, in-line Tianzhou and Shenzhou, Wentian and
      // Mengtian on the radial ports of the central docking node.
      b.ell(0,0,-5,1.97,1.97,1.97,metal,20);
      tube(0,0,-.6,1.69,6);
      tube(0,0,6.18,2.1,7.95);
      b.cyl(0,0,2.34,2.08,1.67,1.32,white,22,half);
      b.box(0,2.06,5,3.7,.26,3.9,metal);
      b.cyl(0,1.89,-5,1.04,1.04,.36,white,18);
      b.cyl(0,2.13,-5,.69,.69,.17,black,18);
      berthed(0,-7.18,()=>ferry(-10.75,7.8));ferry(16.5,9.6);
      for(const s of sides){
        tube(s*6.25,0,-5,2.1,9.36,'x');
        tube(s*13.5,0,-5,1.84,5.32,'x',0xbec8cf);
        b.line(s*10.6,0,-5,s*18.4,0,-5,.61,gold);
        b.box(s*14.6,0,-5,1.8,3.35,3.46,metal);
        b.box(s*7.5,2.03,-5,4.6,.12,1.14,0xc5cbd2);
        b.box(s*8,2.13,-5,1.35,.13,.87,0xba3030);
        b.cyl(s*17,0,-5,.78,.78,2,gold,12,half,half);
        b.line(s*18.2,0,-28,s*18.2,0,18,.13,metal,8);
        for(const k of sides){
          for(const a of sides)wing(s*18.2+a*1.64,0,-5+k*13,2.97,20.1,0,k*.022);
          b.box(s*18.2,0,-5+k*2.8,6.53,.29,.44,gold);
        }
        b.line(0,.1,-1.5,s*14.7,.1,-1.5,.105,edge);
        wing(s*8.9,.1,-1.5,3.96,11.44,half,-.13);
        dish(s*13.2,2.58,-5,1.02);
      }
      arm([2,0,4],[5.5,4.3,3],[6.3,5.3,-2],[11,3,-5]);
      arm([-6,1,-5],[-8,4.4,-7],[-11,4,-6]);
    }else if(id==='iss'){
      // S/P trusses. The four photovoltaic modules each carry two wings.
      b.box(0,1.95,0,93,2.83,2.74,edge);
      for(const s of sides){
        for(const k of sides)b.line(-47,1.95+s*1.99,k*1.98,47,1.95+s*1.99,k*1.98,.17,white);
        for(let j=0;j<24;j++){
          const u=j*3.9-46.8,v=u+3.9;
          b.line(u,0,s*1.98,v,3.9,s*1.98,.135,metal);
          b.line(u,3.9,s*1.98,v,0,s*1.98,.138,white);
          b.line(u,3.94,s*1.98,v,3.94,-s*1.98,.136,white);
          b.line(u,3.94,s*1.98,u,3.94,-s*1.98,.129,metal);
          if(j%2)b.box(u+1.74,4,1.14*s,3,.61,1.38,0xbac4cd);
        }
        for(const u of [29.5,45.7]){
          const x=u*s;
          b.cyl(x,1.97,0,2.39,2.39,7.2,metal,12,half,half);
          b.cyl(x,1.97,0,2.41,2.41,1.3,gold,12,half,half);
          for(const d of sides){
            b.line(x,1.97,0,x,1.97,d*36.1,.21,metal,8);
            b.box(x,1.97,d*3,12.32,.69,1.05,white);
            for(const k of sides)wing(x+k*3.22,1.97,19.85*d,5.67,32.3,0,0,true);
            if(u===29.5||d>0){
              b.line(x-1.18,2.6,d*3,x-1.18,5.86,d*20,.19,metal,6);
              wing(x-1.18,4.39,11.7*d,5.75,17.48,0,-d*.184);
            }
          }
        }
        for(let j=0;j<3;j++){
          const x=s*(11.5+j*4.1);
          b.line(x,2,1,x,5,17,.21,edge);
          for(let k=0;k<8;k++)b.box(x,2.4+.36*k,3.05+k*1.94,3.69,.22,1.82,white,-.18);
        }
        b.box(s*37.1,2,-1,5.33,4.35,4.2,white);
        b.line(s*15,4,0,s*15,6.5,-2,.3,white);
        dish(s*15,6.5,-2,1.45);
      }
      for(const [z,r,l,c] of [[-17,1.96,5.6],[-10.1,2.15,8.4],[-3,2.24,5.81],[3.5,2.06,7.2],
        [12.45,2.07,10.5,metal],[23.17,2.14,11.1,0xb8bbb5]])tube(0,-1.01,z,r,l,'z',c);
      tube(-8.29,-1,-17,2.16,13.7,'x');tube(5.6,-1,-17,2.08,8.6,'x');
      tube(-6.6,2.01,-17,1.84,4.1,'y');
      tube(4.5,-1,-3,1.86,6.31,'x');tube(0,2.31,16.72,1.67,7.67,'y');
      tube(-2.4,3.3,6.46,1.35,5.92,'y');dish(0,6.6,15.5,1.48);
      for(const s of sides){
        b.line(0,-1,23.8,14*s,-1,23.8,.145,metal);
        wing(9.5*s,-1,23.8,3.84,11.5,half,.18);
        b.box(s*1.6,.77,12.2,.54,.56,6.7,white);
      }
      berthed(-1.01,-20.4,()=>{
        b.cyl(0,-1,-22,1.23,2.16,4.53,white,22,half);
        b.cyl(0,-1,-25,2.14,2.14,2.69,black,20,half);
        for(const s of sides)b.ell(.8*s,.48,-22.4,.44,.16,.83,black,8);
      });
      b.line(-15,-1,-17,-22,-1,-17,.36,metal,7);
      for(let i=0;i<4;i++)b.box(-16.1-i*1.66,-1,-17,1.49,1.57,2.82,i%2?metal:white);
      arm([-2,1,-8],[-6.5,6,-8],[-12,10,-1],[-17,6,3],[-18,4,3]);
      ferry(34.1,7.8);
    }else if(id==='hubble'){
      tube(0,0,3,2.07,5.4,'z',metal);
      b.cyl(0,0,-3.07,1.59,1.59,7.96,0xd8dedf,32,half);
      for(let j=0;j<=12;j++){
        const a=j*Math.PI/6;
        b.box(Math.sin(a)*1.62,Math.cos(a)*1.62,-3.05,.17,.066,7.7,edge,0,0,-a);
      }
      for(const z of [-7.1,-5.9,-3.3,-.6,.73])b.cyl(0,0,z,1.7,1.7,.14,edge,28,half);
      b.cyl(0,0,-7.18,1.51,1.51,.11,0x0c1320,28,half);
      b.cyl(0,.18,-7.28,.61,.61,.09,0x32445a,24,half);
      b.cyl(0,2.64,-8.27,1.64,1.64,.1,white,25,-.61);
      b.line(0,1.54,-7.01,0,2.77,-8.65,.085,metal);
      for(const s of sides){
        b.line(s*1.6,0,-1.1,s*3.36,0,-1.1,.16,gold);
        wing(s*6.04,0,-1.1,2.57,6.52,half,.12);
        b.line(s*1.5,0,1.1,s*4.1,1.5,2,.15,white);
        dish(s*4.1,1.58,2,.73);
      }
    }else if(id==='sentinel'){
      b.cyl(0,0,0,1.76,1.76,2.67,gold,8,half);
      b.box(.12,.08,-1.58,2.66,2.49,.77,metal);
      b.cyl(.15,.38,-2.14,.58,.77,1.2,black,13,half);
      b.cyl(.15,.38,-2.77,.42,.42,.22,0x395873,13,half);
      b.box(0,1.7,0,2.8,.17,2.65,white);
      b.box(0,-1.73,0,2.36,.18,2,metal);
      for(let i=0;i<7;i++)b.box(0,1.8,i*.35-1.1,2.72,.05,.04,edge);
      b.box(5.82,0,0,8.52,.12,.23,metal);
      for(const x of [4.32,7.66,11])wing(x,0,0,3.78,3.21,half,.14);
      dish(-1.95,.68,1,.6);
      b.line(-1,0,0,-2.1,1,1,.074,white);
    }else{
      // Navigation bus: a nadir-facing transmitting array, optical sensors,
      // two independently framed solar blankets and laser retroreflectors.
      b.box(0,0,0,2.99,2.49,2.52,0xb58c41);
      for(const s of sides){
        b.box(1.5*s,0,0,.12,2.54,2.56,white);
        b.line(s*1.48,0,0,s*3.14,0,0,.174,metal);
        for(let j=0;j<3;j++)wing(s*(4.35+3.25*j),0,0,3.18,3.16,half,-.025);
        b.cyl(s*1.12,.76,-1.43,.27,.24,.56,white,12,half);
        b.line(s*1.12,.76,-1.55,s*1.12,.76,-2.83,.05,gold,7);
        b.box(s*1.18,-.79,-1.4,.49,.52,.37,black);
      }
      dish(0,1.41,.64,.57);
      b.cyl(0,.12,-1.53,.98,.98,.63,0xc6a056,12,half);
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        if(i*i+j*j>5)continue;
        b.cyl(.32*i,.32*j+.12,-1.94,.137,.137,.37,white,8,half);
      }
    }
    root.userData.hull=hull(b);
    root.add(root.userData.hull);return root;
  }
  return {buildOrbiter};
})());
