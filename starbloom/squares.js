'use strict';
// The central blocks extend the cityscape models from Emberfall. All decoration,
// pavement and solid footprints live in the same frame as the four siege fronts.
Object.assign(SB,(()=>{
  const {R,models:M}=SB;
  function citySquare(place,{b,lit,detail,scene,block,building}){
    const {city:c,profile:id}=place,{offset:x,focus:z,plaza,ring}=SB.districtPlan(place);
    const style=c.architecture,region=c.style,{roof,wood}=M.paintCity(style);
    const random=R(c.seed^0x7f6c055),gold=0xeab15b,red=0xb03425,slate=0x364952;
    const snow=region==='snow',arch=!ring.length;
    const name=place.name.replace('市 · ',' · ');
    const sign=(text,X,Y,Z,w=4.6,h=1,bg='#243940')=>SB.roadBoard(scene,text,X,Y,Z,0,w,h,bg);
    const sides=[-1,1];
    // Keep the plaza circuit, the south approach and cross-town road drivable.
    function lantern(X,Y,Z,size=.44){
      b.cyl(X,Y+.62*size,Z,.043,.043,2*size,wood,6);
      lit.ell(X,Y,Z,size*.82,size,size*.82,0xff6034,9);
      for(const k of sides)b.cyl(X,Y+size*k,Z,.44*size,.44*size,.25*size,gold,8);
      b.cyl(X,Y-1.45*size,Z,.07*size,.13*size,size*.74,red,6);
    }
    function fir(X,Z,h){
      b.cyl(X,h*.22,Z,.14,.24,h*.44,wood,7);
      for(let j=0;j<3;j++){
        const r=h*(.26-.047*j),y=h*(.41+.19*j);
        b.cyl(X,y,Z,0,r,h*.48,0x3e6567,8);
        b.cyl(X,y+h*.056,Z,.01,r*.96,h*.42,0xe1f4ff,8);
      }
      block(X,Z,.54,.54);
    }
    function willow(X,Z,h){
      b.cyl(X,h*.37,Z,.15,.29,h*.74,0x60483a,8);block(X,Z,.6,.6);
      for(let j=0;j<9;j++){
        const a=j*2.4,u=X+Math.cos(a)*h*.32,v=Z+Math.sin(a)*h*.32,y=h*(.82+Math.cos(j)*.12);
        b.line(X,h*.52,Z,u,y,v,.115,wood);
        b.ell(u,y,v,1.38,.94,1.21,j%2?0x74ae48:0x588f47,7);
        for(let k=0;k<4;k++){
          const angle=a+(k-1.5)*.7;
          b.cyl(u+Math.cos(angle),y-1.3,v+Math.sin(angle),.18,.033,2.85+random()*1.77,k%2?0x83af53:0x5f994d,4);
        }
      }
    }
    function pavilion(X,Z,w=6.8){
      b.box(X,arch?.015:.17,Z,w,arch?.041:.33,4.7,0xb9b1a6);
      if(!arch)block(X,Z,w,4.7);
      for(const a of sides)for(const k of sides){
        const u=X+a*(w/2-.6),v=Z+k*1.8;
        if(arch)block(u,v,.78,1.12);
        b.cyl(u,1.88,v,.16,.21,3.22,red);
        b.cyl(u,.42,v,.28,.36,.31,slate);
        b.box(u,3.31,v,.62,.46,.68,gold);
        if(k>0)lantern(u,2.57,v+.52);
      }
      M.MW.roof(detail,X,3.69,Z,w+1.24,5.65,1.45,roof);
      if(arch)for(const a of sides)b.box(X+a*(w/2-.7),.64,Z,.47,.26,2.86,wood);
      else b.box(X,.86,Z-1.64,w-.42,.29,.46,wood);
    }
    if(arch){
      // Open the canal view. White gables sit on the far bank, with tiled
      // walks, boat cabins, a covered pavilion and drooping riverside willows.
      for(const s of sides){
        const a=s*(12+plaza*1.2);
        building(a,-21.54,11.8,8,1+(s>0));
        willow(s*(8+plaza*.6),-1.44,5.9+random()*1.3);
        b.box(s*15,.15,-1,25,.24,2.48,0xb5aca1);
        for(let k=0;k<=12;k++)b.cyl(s*(3+k*2),.43,-2.25,.14,.16,.87,k%2?0x867564:0xb8b2a3,6);
        const X=s*(6.4+plaza*1.1),Z=-7+s*1.35;
        b.box(X,.09,Z,5,.42,1.58,wood);
        for(const a of sides){
          b.box(X+a*2.78,.26,Z,.88,.43,1.58,wood,0,0,a*.43);
          b.box(X,.32,Z+a*.74,5.1,.13,.14,0xc8a066);
        }
        for(let i=0;i<8;i++){
          const theta=Math.PI*(i+.5)/8;
          b.box(X,.56+Math.sin(theta)*.99,Z+Math.cos(theta)*.88,2.78,.117,.42,i%2?slate:0x4d5d62,theta-Math.PI/2);
        }
        lantern(X+1.69,.88,Z+.51,.21);
      }
      pavilion(0,-20.1,7.8);
      sign(name+' · '+c.landmark,0,3.33,-17.52,4.8,.93);
      return;
    }
    // Give taller glass landmarks a waterfront skyline. The foreground has
    // open sightlines so the player can see the district through the arch.
    if(style==='glass'){
      for(const s of sides){
        const X=s*(12+plaza);
        for(let j=0;j<3;j++){
          const h=12+Math.floor(random()*13)*2.7,u=s*(6.5+j*8.6),v=-39+random()*3;
          const tint=[0x4d748d,0x7094b5,0x405e7e,0x4e9091][Math.floor(random()*4)];
          b.box(u,h/2,v,7.6,h,7,tint);block(u,v,7.6,7);
          for(let y=2.7;y<h;y+=2.75){
            b.box(u,y,v,7.75,.58,7.15,y%11<2.9?0xb3c6da:slate);
            if(y+3<h&&random()>.54)lit.box(u,y+.72,v+3.57,6.98,.38,.1,0xffce79);
          }
          for(const k of sides)b.box(u+k*3.61,h/2,v+3.55,.2,h,.32,0xc6dadd);
          b.box(u,h+1.5,v,5.9,3,4,tint);
          if(j===0)b.cyl(u,h+7,v,.06,.21,11,0xe6ede8,6);
        }
        b.box(s*8,1.66,0,.31,3.32,.33,slate);block(s*8,0,.42,.42);
        b.box(s*7.25,3.26,0,1.9,.2,.4,0x283b4b);
        lit.box(s*7.25,3.13,0,1.78,.08,.37,0x9afff3);
        for(let j=0;j<4;j++){
          const h=2.8+j*.8,u=X+s*.61*j;
          b.box(u,h/2,-9,.52,h,.86,j%2?0x2e5f7a:0x4790a7);
          lit.box(u,h-.1,-9,.56,.17,.9,j%2?0xddffff:0x37dfcc);
        }
        block(X+s*.9,-9,2.39,.87);
      }
      b.box(x,.88,z+2.7,6.6,1.77,.68,0x203947);
      sign(name,x,1,z+3.06,5.33,1.14,'#10485a');
      return;
    }
    if(style==='tibet'){
      const flags=[0x3665b3,0xfaefe1,0xc62c26,0x45a873,0xf5c238];
      // Staggered red and white terraces climb away from the square.
      for(let i=-2;i<=2;i++){
        const X=i*9.75,Z=-42+Math.abs(i)*1.7,h=6+(3-Math.abs(i))*4+random()*3;
        b.box(X,h/2,Z,9.93,h,8,i?0xf6eedb:0x9c3327);
        block(X,Z,9.93,8);
        for(let j=2;j<h-1.3;j+=2.37)for(let n=-2;n<=2;n++){
          b.box(X+n*1.79,j,Z+4.06,.88,1.26,.23,0x463838);
          b.box(X+n*1.79,j+.64,Z+4.18,1.24,.2,.27,0xb63720);
          b.box(X+n*1.79,j,Z+4.18,.48,.88,.06,j<4?0xffc984:0x819091);
        }
        b.box(X,h,Z,10.15,1.13,8.38,roof);b.box(X,h+.68,Z,10.55,.24,8.7,gold);
        if(Math.abs(i)<2){
          b.box(X,h+1.73,Z,7.74,2.24,6.46,roof);
          M.MW.roof(detail,X,h+2.93,Z,8,6,1.3,0xd9972b);
        }
      }
      for(const s of sides){
        const X=s*(11+plaza*.65);
        b.cyl(X,3.6,-6,.08,.12,7.2,wood);block(X,-6,.34,.34);
        b.ell(X,7.36,-6,.25,.33,.25,gold,8);
        for(let j=0;j<19;j++){
          const t=(j+.5)/19,u=x+(X-x)*t,v=z+(-6-z)*t,y=4.94+2.15*t-Math.sin(t*Math.PI)*1.03;
          b.box(u,y,v,.78,.036,.043,wood,0,0,.16*s);
          b.box(u,y-.3,v+.03,Math.abs(X-x)/20.1,.58,.06,flags[(j+plaza)%5],.1,0,.13*s);
        }
        if(snow)fir(s*15,-17,7.7);
        b.cyl(x+1.21*s,1.65,z+1.84,.13,.16,3.24,0xe3b456);
      }
      b.box(x,3.54,z+1.9,2.97,.29,1.2,0x953c2b);
      sign(name,x,4.13,z+1.99,3.63,.88,'#7b2924');
      return;
    }
    if(snow){
      for(const s of sides){
        for(let i=0;i<8;i++)fir(s*(5.9+i*2.54),-37+random()*3.1,6.4+random()*10);
        for(let j=0;j<4;j++){
          const X=s*(6.94+j*.98),Z=-6.7-j*2.55,h=2+random()*4.4,r=1.04+random()*.46;
          b.cyl(X,h*.42,Z,r*.77,r,.84*h,j%2?0x739cd4:0x90c5da,6);
          b.cyl(X,h*.97,Z,.02,r*.8,h*.35,j%2?0xd4f9ff:0xb7ddfd,6);
          lit.cyl(X,h*.25,Z,r*.98,r,.16,0xbffaff,6);block(X,Z,r*1.68,r*1.68);
        }
        for(let j=0;j<3;j++){
          const X=s*(7+j*1.42),Z=-1.2;
          b.cyl(X,.57,Z,.13,.19,1.1,slate,6);
          lit.ell(X,1.15,Z,.21,.24,.21,j%2?0xffb567:0xffda9a,8);
          block(X,Z,.33,.33);
        }
      }
      for(let j=0;j<4;j++){
        const r=2.52-j*.18;
        b.cyl(x,1.23+j*2.31,z,r,r+.08,.21,0x75a6bb,8);
        lit.cyl(x,1.4+j*2.31,z,r,r,.12,j%2?0xffdb88:0x9affed,8);
      }
      sign(name,x,2.4,z+2.44,4.13,.89,'#285570');return;
    }
    if(region==='desert'){
      for(const s of sides){
        for(let j=0;j<2;j++){
          const X=s*(6.4+j*12.5),Z=-42+random()*4;
          const r=7.4+random()*2;
          b.ell(X,0,Z,r,r*(.71+random()*.44),5.4,j%2?0xd08a50:0xe6b471,9);
          block(X,Z,r*1.8,9);
        }
        M.palm(b,s*11.6,0,-11,6.56+random()*1.85);block(s*11.6,-11,.65,.65);
        const X=s*(8.2+plaza*.52),Z=-4;
        b.box(X,.55,Z,4.1,1.05,1.69,0xb56539);block(X,Z,4.2,2.2);
        for(const k of sides)b.cyl(X+k*1.85,1.47,Z,.073,.096,2.88,wood,6);
        for(let i=-4;i<=4;i++){
          const u=X+i*.51;
          b.box(u,2.78,Z,.52,.15,2.94,i%2?0xffe8bb:s>0?0xc34c36:0x126b78,.19);
          b.box(u,2.42,Z+1.42,.5,.3,.11,i%2?0xffe8bb:s>0?0xc34c36:0x126b78);
          for(let k=0;k<3;k++)b.ell(u,1.19,Z+(k-1)*.38,.235,.21,.21,i%3?0xe47e26:0x6c8739,7);
        }
      }
      const Y=[5,21].includes(id)?1:2;
      b.box(x,Y,z+2.66,5.6,1.15,.22,0x563933);
      sign(name,x,Y,z+2.8,5.47,1.02,'#7a4126');return;
    }
    if(region==='gold'||style==='gray'||id===25){
      for(const s of sides){
        // Outer galleries, short merlon walls and illuminated lantern posts.
        const u=s*(14.7+plaza*1.76);
        building(u,-42,13+plaza,7,1+plaza%2,true);
        b.box(s*13.97,1.67,-34.55,18.74,3.34,2.2,style==='palace'?0xb43927:0x746b60);
        b.box(s*13.97,3.25,-34.55,19,.35,2.6,slate);
        block(s*13.97,-34.55,18.74,2.2);
        for(let k=0;k<10;k++)b.box(s*(5.77+1.84*k),3.8,-34.07,1.16,.9,1.18,slate);
        for(let k=0;k<3;k++){
          const X=s*(7.61+plaza*.48+k*.84),Z=-1.2-k*6.4;
          b.cyl(X,1.97,Z,.097,.17,3.94,wood,7);block(X,Z,.4,.4);
          b.cyl(X,.36,Z,.25,.45,.72,0x7c7164,8);
          b.box(X-.44*s,3.65,Z,1.54,.14,.2,0x4b3929);
          lantern(X-.98*s,2.87,Z,.53);
        }
      }
      const levels=id===25?5:id===7?4:[0,3].includes(id)?3:2;
      for(let i=0;i<levels;i++){
        const w=6.1-i*.69,v=z+w*.39;
        for(const s of sides){
          b.cyl(x+s*(w*.5-.16),i*3+1.51,v,.12,.16,2.94,0xb03722,8);
          lantern(x+s*(w*.5+.5),i*3+2.21,v,.31);
        }
        b.box(x,3*i+1.13,v+.12,w+.3,.14,.3,slate);
        for(let k=-4;k<=4;k++)b.box(x+k*w*.09,3*i+1.82,v+.1,.064,.83,.07,wood);
      }
      sign(name+' · '+(c.landmark==='街区景观'?'中街':c.landmark),x,1.72,z+2.6,4.99,1.02,'#323443');return;
    }
    for(const s of sides){
      const X=s*(9.6+plaza);
      if(region==='coast'||region==='strait'){
        for(let j=0;j<4;j++){
          const v=-1.7-j*6.2,u=X+s*1.61*Math.cos(j*1.6);
          M.palm(b,u,0,v,5+random()*2.8);block(u,v,.48,.48);
        }
        building(s*15,-40,17,8,2+plaza%2);
      }else{
        willow(X,-5,5.4+random());
        if(id===14){
          for(let j=0;j<3;j++){
            const u=s*(6.4+j*8.45),v=-41+random()*4;
            const h=11+random()*17;
            b.cyl(u,h/2,v,1.64,4.82,h,0x547462,9);block(u,v,8,8);
            b.ell(u,h,v,2.45,2.11,2.34,0x477054,7);
          }
        }else{
          pavilion(s*11.72,-37,8.2);
          for(let i=0;i<6;i++){
            const u=s*(4.93+i*3.64);
            M.MW.tree(detail,u,0,-44,5.64+random()*3.24,2.77,i%3?0x517d4e:0xef9aaa);
            block(u,-44,.65,.65);
          }
        }
      }
    }
    b.box(x,.93,z+2.73,5.8,1.58,.45,wood);
    sign(name,x,1,z+2.97,5.42,1.19,'#18474c');
  }
  return {citySquare};
})());
