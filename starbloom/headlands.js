'use strict';
// The route signs, trail on the atlas and checkpoint tests all use local metres.
Object.assign(SB,(()=>{
  const {T,V,clamp}=SB,pi=Math.PI;
  const bend=x=>11*Math.sin(.036*x)+3*Math.sin(.078*x);
  const rampart=x=>19+3.4*Math.sin(.037*x)-.00032*x*x;
  const towers=[-108,-47,47,108];
  const trails={
    PEK:{name:'长城巡关',steps:[[0,68],[0,35],[0,0],...[15,30,47,62,78,93,108,120].map(x=>[x,bend(x)])]},
    LAX:{name:'山脊字牌',steps:[[0,126],[-19,100],[16,79],[-15,58],[0,41]]},
    GIG:{name:'石峰观景道',steps:[[0,121],[21,98],[-17,77],[12,57],[-11,33],[0,14]]},
    HNL:{name:'火山口远眺',steps:[[0,221],[31,192],[-8,162],[49,124],[9,100],[55,64],[9,28],[20,3],[32,-41]]},
    CPT:{name:'桌山登顶',steps:[[0,221],[-21,194],[13,166],[-48,135],[4,107],[-53,73],[-16,54],[23,22]]}
  };
  function along(steps,x,z,r){
    let [a,b]=steps[0];
    for(let i=1;i<steps.length;i++){
      const [u,v]=steps[i],dx=u-a,dz=v-b;
      const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
      if((x-a-dx*t)**2+(z-b-dz*t)**2<r*r)return true;
      a=u;b=v;
    }
    return false;
  }
  function onTrail(key,x,z,r=4){
    if(key==='PEK'&&Math.abs(x)<127+r&&Math.abs(z-bend(x))<9+r)return true;
    if(key==='LAX'&&Math.abs(x)<59+r&&Math.abs(z-21)<5+r)return true;
    if(key==='GIG'&&Math.hypot(x,z)<13+r)return true;
    return !!trails[key]&&along(trails[key].steps,x,z,r);
  }
  function trailPlan(c,key,k,atlas=false){
    const route=trails[key];
    if(!route)return;
    if(key==='PEK'&&!atlas)return;
    c.save();
    c.lineCap=c.lineJoin='round';c.beginPath();
    for(const [x,z] of route.steps)c.lineTo(x,z);
    if(atlas){
      c.strokeStyle='#5e4740';c.lineWidth=Math.max(3,3.3/k);c.stroke();
    }
    c.strokeStyle=atlas?'#ffdc85':'#d2b488';c.lineWidth=atlas?Math.max(1.8,1.9/k):2.62;
    if(key!=='PEK'||!atlas)c.stroke();
    if(atlas){
      c.fillStyle='#fff5cc';
      for(const [x,z] of route.steps){
        c.beginPath();c.arc(x,z,Math.max(1.72,1.9/k),0,pi*2);c.fill();
      }
    }
    c.restore();
  }
  function wallFloor(x,z,r){
    const u=Math.abs(x),v=Math.abs(z-bend(x));
    if(u<3.9+r&&z>=0&&z<69&&!(v<3.04-r&&z<4.8)){
      if(r>.65||u>3.26-r)return null;
      return z<3?rampart(x):Math.min(100,1+Math.floor((69-z)*100/66))*.19;
    }
    if(u>124+r||v>6.2+r)return;
    const post=towers.some(a=>Math.abs(x-a)<6.2+r);
    if(v>(post?6.1:4.5)+r)return;
    if(u>122-r||r>.65||v>(post?2.55:3.04)-r)return null;
    return rampart(x);
  }
  function ramparts(b,lit){
    // Sweep the masonry, parapets and deck over the same curve that the
    // feet follow. A single strip bridges every joint between wall segments.
    const sandstone=0xaa9e87,top=0xd8cdbc,brick=0x857c70,slate=0x616064;
    function strip(l,r,bottom,h,z,d,c){
      const n=Math.max(1,Math.ceil(r-l)),g=new T.BoxGeometry(r-l,h,d,n,1,1);
      const a=g.attributes.position;
      for(let i=0;i<a.count;i++){
        const x=a.getX(i)+(l+r)*.5,y=a.getY(i);
        a.setXYZ(i,x,bottom===null&&y<0?-.18:rampart(x)+(bottom||0)+y+h*.5,bend(x)+z+a.getZ(i));
      }
      g.computeVertexNormals();b.add(g,c,0,0,0);
    }
    strip(-123,123,null,.002,0,8.05,brick);
    strip(-123,123,-.12,.12,0,7.94,0xc8b69e);
    for(let i=0;i<9;i++)strip(-123,123,-1-i*.94,.067,0,8.08,0x74695d);
    for(const s of [-1,1]){
      const walls=s<0?[[-123,123]]:[[-123,-3.43],[3.43,123]];
      for(const [l,r] of walls){
        strip(l,r,0,1,s*3.56,1,sandstone);strip(l,r,1,.13,s*3.56,1.12,top);
      }
      for(let x=-121;x<123;x+=2.5){
        if(s===1&&Math.abs(x)<4||towers.some(u=>Math.abs(x-u)<6))continue;
        strip(x-.76,x+.76,1.12,.85,s*3.56,1,brick);
        strip(x-.8,x+.8,1.97,.11,s*3.56,1.12,top);
        strip(x-.111,x+.111,1.33,.52,s*4.077,.027,0x292831);
      }
      b.box(122*s,rampart(122*s)+.9,bend(122*s),1.1,1.85,8,brick);
    }
    for(const u of towers){
      // An open passage through each beacon tower. The crenellated roof
      // extends above the vault, out of reach of the walking camera.
      for(const side of [-1,1]){
        strip(u-5.41,u+5.41,null,5.73,side*4.11,3.01,brick);
        for(const offset of [-3.54,0,3.54]){
          const x=u+offset;
          strip(x-.54,x+.54,2.61,1.82,side*5.65,.16,0x262b31);
          strip(x-.75,x+.75,2.39,.25,side*5.65,.44,sandstone);
          strip(x-.75,x+.75,4.42,.27,side*5.65,.38,top);
        }
        for(const x of [u+side*5])for(let j=0;j<7;j++){
          const a=j*pi/7,t=(j+1)*pi/7;
          b.line(x,rampart(x)+2.14+2.5*Math.sin(a),bend(x)+2.52*Math.cos(a),
            x,rampart(x)+2.14+2.5*Math.sin(t),bend(x)+2.52*Math.cos(t),.34,top,6);
        }
        for(const x of [u-4,u+4]){
          b.box(x,rampart(x)+3.72,bend(x)+side*2.38,.45,.17,.68,slate);
          lit.ell(x,rampart(x)+3.28,bend(x)+side*2.31,.224,.38,.221,0xffb15e,7);
        }
      }
      strip(u-5.5,u+5.5,4.52,1.7,0,11.42,brick);
      strip(u-5.89,u+5.89,6.22,.41,0,11.9,slate);
      for(const s of [-1,1]){
        strip(u-5.39,u+5.39,6.61,.83,s*5.13,1,brick);
        strip(u+s*5-.49,u+s*5+.49,6.61,.83,0,10.9,brick);
        for(let i=-2;i<=2;i++){
          const x=u+i*2.37;
          strip(x-.69,x+.69,7.42,.78,s*5.13,1,sandstone);
          strip(u+s*5-.49,u+s*5+.49,7.42,.78,i*2.35,1.28,sandstone);
        }
      }
    }
    for(let i=0;i<100;i++){
      const h=(i+1)*.19,z=69-(i+.5)*.66;
      b.box(0,h/2,z,6.9,h,.67,i%4?0xb7aa94:0xcebea7);
      b.box(0,h-.043,z+.326,6.54,.066,.038,top);
      for(const s of [-1,1]){
        b.box(s*3.56,h*.5+.4,z,.65,h+.8,.67,brick);
        if(i%3===0)b.box(s*3.56,h+1,z,.71,.49,.68,sandstone);
      }
    }
  }
  // Individual letters stand on trestles at the surveyed Hollywood ridge.
  function letters(b,solid,f){
    const paths={
      H:[[0,0,0,1],[0,.51,1,.51],[1,0,1,1]],
      L:[[0,1,0,0,1,0]],Y:[[0,1,.5,.54,1,1],[.5,.54,.5,0]],
      W:[[0,1,.19,0,.5,.57,.81,0,1,1]],
      D:[[0,0,0,1,.72,1,.99,.82,.99,.19,.71,0,0,0]],
      O:[[.21,0,0,.17,0,.82,.24,1,.77,1,1,.82,1,.17,.78,0,.21,0]]
    };
    for(const [i,char] of [...'HOLLYWOOD'].entries()){
      const x=(i-4)*13.16,z=21+Math.sin(i*1.06)*2.35;
      const y=f(x,z)+2.1;
      for(const s of [-1,1]){
        const a=x+4*s,h=f(a,z);
        b.line(a,h-1,z,a,y+13.4,z,.235,0x6a6761,5);
        b.line(a,h-1,z-4,a,y+11.2,z,.2,0x6a6761,5);
      }
      solid(x,z-1.5,11,6);
      for(const line of paths[char])for(let j=2;j<line.length;j+=2){
        const u=x+9.6*(line[j-2]-.5),a=y+13*line[j-1],v=x+9.6*(line[j]-.5),h=y+13*line[j+1];
        b.box((u+v)*.5,(a+h)*.5,z+.22,Math.hypot(v-u,h-a)+1.24,2.32,.37,0xfaf7eb,0,0,Math.atan2(h-a,v-u));
      }
    }
  }
  function statue(b,lit,solid,f){
    const ivory=0xe9ebdb,shade=0xbdc6be,stone=0x888579,y=f(0,0)+3.1;
    solid(0,0,16,16);
    b.cyl(0,y-6,0,8,10,12,stone,8);
    for(let i=0;i<4;i++)b.cyl(0,y+i*.54,0,8-i*.56,8.27-i*.56,.55,0xc8c2af,8);
    b.box(0,y+5.6,0,9.5,7.7,9.5,0x85827c);
    for(let i=0;i<=3;i++)b.box(0,y+8.6+i*.33,0,10.3+i*.37,.38,10.3+i*.37,0xb5b3a6);
    for(let i=0;i<16;i++){
      const a=i*pi/8;
      b.line(0,y+9,0,6*Math.cos(a),y+10,6*Math.sin(a),.1,stone,5);
      lit.ell(7.36*Math.cos(a),y+.49,7.36*Math.sin(a),.21,.21,.21,0xffdc96,6);
    }
    const robe=[[0,4.55],[1.1,4.69],[10,3.71],[16,3.19],[19.9,3.64],[21.1,4.48],[22.76,3.45],[23.6,1.8]];
    const cloth=new T.LatheGeometry(robe.map(([h,r])=>new T.Vector2(r,h)),60);
    const pos=cloth.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),h=pos.getY(i),a=Math.atan2(x,z);
      const fold=1+.058*Math.sin(16*a+h*.041)*(1-h/25);
      pos.setX(i,x*fold);pos.setZ(i,.667*z*fold);
    }
    cloth.computeVertexNormals();b.add(cloth,ivory,0,y+9.9,0);
    for(const s of [-1,1]){
      b.line(s*2.11,y+31,0,s*12.98,y+32.05,0,1.63,ivory,14);
      b.line(s*3.29,y+28.42,0,s*12.77,y+31.72,0,.72,shade,7);
      for(let i=0;i<9;i++){
        const x=(3.4+i*1.1)*s;
        b.line(x,y+28.7+i*.346,0,x,y+31.11+i*.119,0,1.08,ivory,9);
      }
      b.ell(s*13.91,y+32.1,0,1.51,.61,.78,ivory,10);
      b.ell(s*5.51,y+31.63,.2,5.42,1.66,1.52,ivory,12);
      for(let j=-1;j<=2;j++)b.line(s*14.42,y+32.09,j*.251,s*(15.95-Math.abs(j)*.159),y+32.32,j*.283,.15,ivory,7);
      b.ell(s*1.95,y+37,0,.55,1.81,1.23,shade,10);
      b.line(s*1.22,y+36.31,1.72,s*.33,y+36.19,1.88,.116,shade,6);
      b.line(s*2.06,y+32.9,1.3,-s*.78,y+29,2.21,.22,shade,7);
    }
    b.cyl(0,y+34.13,0,1.65,1.34,3.4,ivory,13);
    b.ell(0,y+36.35,.25,2.08,2.56,1.87,ivory,14);
    b.ell(0,y+37.75,-.19,2.29,1.64,1.96,shade,14);
    b.ell(0,y+34.76,1.14,1.39,1.11,.87,shade,10);
    b.ell(0,y+35.71,2,.32,.52,.32,ivory,8);
  }
  function ridgeScene(p,map,b,lit,solid,trees,rng){
    const f=map.gradeAt,key=p.monument.key;
    if(key==='PEK')ramparts(b,lit);
    if(key==='GIG')statue(b,lit,solid,f);
    if(key==='LAX')letters(b,solid,f);
    const desert=key==='LAX'||key==='CPT'||key==='HNL';
    const pos=trails[key].steps;
    for(let i=0;i<pos.length;i++){
      const [x,z]=pos[i];
      if(key==='PEK'&&i)break;
      const u=x+(i%2?2.35:-2.35),h=f(u,z);
      b.box(u,h+.38,z,.19,1.56,.19,0x6a5444);
      b.box(u,h+1.11,z,.98,.38,.16,0x855b38);
      lit.ell(u,h+1.18,z+.095,.105,.135,.055,0xffde8a,6);
      solid(u,z,.28,.28);
    }
    const wooded=key==='GIG'||key==='PEK';
    // Reuse Mini World's trees. Keep the trail, tower walls and the view from
    // all three photography stops clear of undergrowth.
    for(let j=0;j<(wooded?1190:560);j++){
      const x=(rng()-.5)*p.rx*1.66,z=-p.north*.86+rng()*(p.north+p.south)*.79;
      const y=f(x,z);
      if(y<3.8||onTrail(key,x,z,6)||map.structure(x,z,3)||map.onRoad(x,z,3)||map.water(x,z))continue;
      if(wooded){
        if(key==='PEK'&&Math.abs(x)<120&&z>0)continue;
        if(key==='GIG'&&Math.abs(x)<18&&z>0)continue;
        trees.place(key==='PEK'&&rng()<.73?'pine':'canopy',x,z,.71+1.19*rng(),rng()*pi*2);
      }else if(desert){
        const cliff=Math.hypot(f(x+1,z)-y,f(x,z+1)-y)>.28;
        const rock=cliff&&rng()<.66,r=rock?.7+rng()*2.8:.39+rng()*.92;
        const tint=key==='CPT'?0x928270:key==='HNL'?0xad916f:0xb1835a;
        b.ell(x,y-.37*r,z,r*1.44,r*(rock?1.19:.84),r,rock?tint:rng()<.5?0x797c42:0x777640,6);
        if(rock)solid(x,z,r*2.47,r*1.73);
      }
    }
    if(key==='CPT'||key==='HNL'){
      const [x,z]=pos.at(-1);
      for(const s of [-1,1]){
        const u=x+s*3,a=f(u,z);
        b.cyl(u,a+.6,z,.095,.18,1.95,0x444d50,9);
        b.line(u,a+1.32,z+.43,u,a+1.45,z-.7,.195,0x677875,10);
        b.cyl(u,a+.022,z,.58,.6,.082,0x969182,12);
        solid(u,z,.45,.45);
      }
    }
  }

  function hiking(s){
    const {p,g,history:h}=s;
    const path=trails[p.monument.key];
    if(!path)return;
    let goal=null;
    const marks=path.steps.map(([x,z],i)=>({x,z,i,name:path.name+' · '+(i+1)}));
    const ring=s.ring(0x82ffcf,0,0,0,1.55);
    ring.visible=false;
    const stop=()=>{ring.visible=false;goal=null;};
    function face(){
      const a=s.here();
      s.steer(Math.atan2(a.x-goal.x,a.z-goal.z),p.monument.key==='PEK'&&goal.i>2?-.08:.16);
    }
    function point(i){
      goal=marks[i];
      ring.position.set(goal.x,s.floor(goal.x,goal.z)+.33,goal.z);ring.visible=true;
      face();
    }
    function start(){
      if(g.mode!=='walk'&&g.mode!=='car')return;
      g.halt();
      if(g.route)g.cancel();
      if(g.mode==='car'&&!g.change('walk'))return;
      const i=h.level|0,prev=marks[i-1];
      point(prev&&s.dist(prev.x,prev.z)<90&&i<marks.length?i:0);
      s.notify('沿标记步行 · I 对准下一站，5 结束步道');
    }
    function tick(dt){
      if(!goal)return false;
      if(g.mode!=='walk'||g.route){stop();return false;}
      const {x,z,i}=goal;
      ring.rotation.z+=dt*.65;
      if(s.dist(x,z)<(p.monument.key==='PEK'&&i===2?.74:1.67)&&Math.abs(g.feet.y-ring.position.y)<1.54){
        if(i+1<marks.length){
          h.level=i+1;s.save();point(i+1);
        }else{
          stop();h.level=0;
          if(!h.flag4){
            h.flag4=1;s.win('完成 '+path.name+' · 徒步印记',marks.length);
          }else s.notify(path.name+' · 抵达终点');
          return false;
        }
      }
      return true;
    }
    function hud(){
      return {title:path.name,value:goal.i+' / '+marks.length,ratio:goal.i/marks.length,
        tip:'下一处 '+Math.ceil(s.dist(goal.x,goal.z))+' 米 · 已登高 '+Math.round(g.feet.y)+' 米',
        actions:['对准步道',null,null,null,null,'结束徒步']};
    }
    return {start,tick,hud,act:i=>{if(i===5)stop();else if(!i)face();},
      get goal(){return goal;},get label(){return h.flag4?'重走步道':'步行登高';}};
  }
  return {hiking,ridgeScene,wallFloor,wallBend:bend,wallTowers:towers,trails,trailPlan,onTrail};
})());
