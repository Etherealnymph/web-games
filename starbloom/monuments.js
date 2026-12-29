'use strict';
// Supplemental sites and the architectural details shared by historic quarters.
// All meshes use local metres. Mini World's curved eaves, ridges and caps are
// built in the same batches as its original palace scenery.
Object.assign(SB,(()=>{
  const {T,models:{MW,Batch}}=SB,pi=Math.PI;
  const stone=0xe6d3ae,marble=0xece7d6,gold=0xe5ab3e,red=0x9d3725,wood=0x70462f;
  const glass=0x547992,ink=0x2e3d46,jade=0x196d69,copper=0x5b9385;
  function architecture(parent,b,lit,solid){
    const roofs=new MW.Batch();
    const box=(x,y,z,w,h,d,c,a=0)=>b.box(x,y,z,w,h,d,c,0,a);
    const col=(x,y,z,r,h,c,t=r,n=18)=>b.cyl(x,y+h*.5,z,t,r,h,c,n);
    const ball=(x,y,z,r,h,d,c,n=16)=>b.ell(x,y,z,r,h,d,c,n);
    const line=(x,y,z,u,v,w,d,c,n=7)=>b.line(x,y,z,u,v,w,d,c,n);
    function roof(x,y,z,w,d,h,c){
      MW.roof(roofs,x,y,z,w,d,h,c);
    }
    function finish(){
      if(!roofs.p.length)return;
      const m=roofs.build();m.material.side=T.DoubleSide;parent.add(m);
    }
    function torus(x,y,z,r,w,c,side=false){
      const g=new T.TorusGeometry(r,w,6,40);
      if(!side)g.rotateX(pi/2);
      b.add(g,c,x,y,z);
    }
    function hall(x,y,z,w,d,h,c){
      box(x,y+.5,z,w+3,1,d+3,stone);box(x,y+h/2,z,w,h,d,red);
      box(x,y+h-1,z,w+2,1.3,d+1,jade);box(x,y+h-.4,z,w+2.4,.17,d+2,gold);
      roof(x,y+h,z,w+4,d+5,h*.52,c);
      const n=Math.floor(w/4.2);
      for(let i=0;i<=n;i++){
        const u=x+(i/n-.5)*w;
        col(u,y,z+d*.5+.49,.31,h,red,.25,8);
        box(u,y+h-1.2,z+d*.5+.52,1.4,.51,2,jade);
        if(!i)continue;
        const a=u-w/n/2;
        box(a,y+h/2,z+d*.5+.04,w/n-.8,h-3,.15,ink);
        for(let k=-2;k<=2;k++)box(a+k*.51,y+h/2,z+d*.5+.16,.09,h-3,.13,wood);
        lit.ell(u,y+h*.76,z+d*.5+1.1,.35,.51,.35,0xfd6b32,8);
      }
      solid(x,z,w+2,d+3.2);
    }
    function pagoda(x,y,z,n=7,width=24,roofColor=0x746654){
      const dh=(64-y-5)/n;
      for(let i=0;i<n;i++){
        const w=width*(1-i*.075),a=y+i*dh;
        box(x,a+dh/2,z,w,dh,w,i%2?0xcd9f68:0xd5b37b);
        for(let j=0;j<4;j++){
          const yaw=j*pi/2,u=Math.sin(yaw),v=Math.cos(yaw);
          for(let k=-2;k<=2;k++){
            const b=k*w/5;
            box(x+u*w/2+v*b,a+dh*.48,z+v*w/2-u*b,k?.38:1.52,dh*(k?.8:.49),.42,k?0xbc8c59:ink,yaw);
          }
        }
        for(let j=0;j<3;j++)box(x,a+dh-.34*j,z,w+2-j*.62,.35,w+2-j*.62,j===0?roofColor:0xbd884b);
      }
      col(x,59,z,1.16,5,wood,.14,10);
      for(let i=0;i<5;i++)torus(x,60+i*.68,z,.73-.09*i,.16,gold);
      solid(x,z,width+.36,width+.36);
    }
    // Each bay has its own recessed wall, window, bracket and balustrade.
    // Roof slopes rise along the hips and dip in the middle of each eave.
    function octagon(x,y,z,summer=false){
      const rows=summer?4:5,step=summer?8.05:9.16;
      const tile=summer?0xcd8a1e:0x60433a,trim=summer?0xf0ba46:0xac7251;
      const band=summer?jade:0x314944,sill=summer?0xb43024:0x902e22;
      const ca=Math.cos(pi/8),sa=Math.sin(pi/8);
      for(let i=0;i<rows;i++){
        const r=summer?16-i*1.86:13.8-i*.92,h=y+i*step,top=i===rows-1;
        const height=step-(summer&&i===2?4.12:2.38);
        const upper=top?.75:r-(summer?3.59:2.07);
        const span=r+4.62,rise=top?(summer?7.99:3.9):step-height+.54;
        const verts=[],faces=[];
        const column=(d,w,c,a=r)=>col(x,h+d,z,a,w,c,a,8);
        column(0,height+.08,sill);
        column(.07,.36,summer?0xb2412a:0x76513e,r+2.49);
        column(.45,.17,trim,r+2.41);column(height-1.3,.84,band,r+1.41);
        column(height-.46,.16,gold,r+1.59);
        column(height-.33,.43,wood,r+2);
        for(let j=0;j<8;j++){
          const yaw=(j+.5)*pi/4,sn=Math.sin(yaw),cs=Math.cos(yaw);
          const at=(u,v,a)=>[x+u*cs+a*sn,h+v,z-u*sn+a*cs];
          const half=sa*r,d=ca*r;
          const slab=(u,v,a,w,k,e,c)=>box(...at(u,v,a),w,k,e,c,yaw);
          if(height>4.6)for(let k=-1;k<=1;k++){
            const u=half*k*.595,w=half*.47;
            slab(u,height*.445,d+.06,w,height*.52,.184,0x362a27);
            slab(u,height*.468,d+.174,w*.81,height*.35,.12,i%2?0x25444b:0x38454a);
            for(let f=-1;f<=1;f++)slab(u+f*w*.19,height*.468,d+.249,.066,height*.35,.092,wood);
            slab(u,height*.553,d+.256,w*.85,.087,.085,trim);
          }
          for(const f of [-.98,-.33,.33]){
            const a=f*sa*(r+1.46);
            const [cx,cy,cz]=at(a,.53,d+1.34);
            col(cx,cy,cz,.2,height-1.14,red,.17,7);
            slab(a,height-1.16,d+1.35,1.29,.33,1.4,summer?0x297e77:0xa14b2b);
            slab(a,height-.81,d+1.57,.38,.34,1.99,band);
            slab(a,height-.57,d+1.54,1.78,.22,1.56,trim);
          }
          const rail=sa*(r+2.28);
          const shade=summer?0xd0a868:0xb7774a;
          for(let k=-3;k<3;k++)slab(k/3*rail,1,d+2.11,.116,1.09,.12,shade);
          for(const v of [.76,1.47])slab(0,v,d+2.11,2*rail,.12,.155,shade);
          const begin=verts.length/3;
          for(let k=0;k<=8;k++)for(let t=0;t<=4;t++){
            const f=k*.25-1,w=t*.25,rim=upper+(span-upper)*w;
            const lift=Math.pow(Math.abs(f),3)*w*w*1.37;
            const v=height+rise*(1-w)**1.88+lift;
            const point=at(sa*rim*f,v,ca*rim);
            verts.push(...point);
            if(k&&t){
              const a=begin+k*5+t;
              faces.push(a-6,a-1,a,a-6,a,a-5);
            }
            if(!k&&t)line(...verts.slice(-6,-3),...point,.129,trim,5);
            if(t===4){
              if(k)line(...verts.slice((begin+(k-1)*5+4)*3,(begin+(k-1)*5+5)*3),...point,.165,trim,5);
              if(k===0){
                const [bx,by,bz]=point;
                col(bx,by-.79,bz,.131,.62,gold,.07,6);
                lit.ell(bx,by-.99,bz,.184,.265,.184,0xffcf62,6);
              }
            }
          }
        }
        const mesh=new T.BufferGeometry();
        mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3));
        mesh.setIndex(faces);mesh.computeVertexNormals();b.add(mesh,tile,0,0,0);mesh.dispose();
      }
      const finial=y+(rows-1)*step+step-2.38+(summer?7.99:3.9);
      const cap=summer?3.5:14.62;
      col(x,finial-.7,z,.85,cap,gold,.18,12);
      for(let k=0;k<7;k++)col(x,finial+cap*k*.077,z,(7-k)*.208,.46,gold,.55,10);
      ball(x,finial+cap-.51,z,.67,.91,.67,gold,10);
    }
    function leifeng(x,z){
      // The southern access stair is aligned with a clear path in the survey.
      col(x,0,z,17.97,9.58,0x965541,17.97,8);
      for(let j=0;j<3;j++)col(x,8.8+j*.33,z,18.29+j*.13,.31,j===1?0xa98e76:marble,18.29+j*.13,8);
      for(let j=0;j<8;j++){
        const a=(j+.5)*pi/4,sn=Math.sin(a),cs=Math.cos(a);
        const beam=(u,y,r,w,h,d,c)=>box(x+r*sn+u*cs,y,z+r*cs-u*sn,w,h,d,c,a);
        for(let i=-2;i<=2;i++){
          const u=i*2.61;
          beam(u,4.14,16.66,1.91,6,.41,ink);
          for(const k of [-1,0,1])beam(u+k*.42,4.14,16.94,.138,6.22,.19,wood);
          beam(u,7.41,16.86,2.24,.27,.44,gold);
        }
        if(j!==0&&j!==7){
          for(let i=-4;i<4;i++)beam(i*1.74,10.39,16.85,.21,1.41,.28,marble);
          beam(0,10.91,16.85,14.04,.24,.4,marble);
        }
      }
      for(let i=0;i<46;i++){
        const h=(i+1)*9.77/46;
        box(x,h*.5,z+40.75-i*.52,8.79,h,.53,i%2?0xd4c4ab:0xd8c8b1);
        for(const s of [-1,1]){
          box(x+s*4.09,h+.92,z+40.75-i*.52,.35,.28,.55,marble);
          if(!(i%3))box(x+s*4.09,h+.39,z+40.75-i*.52,.24,1.28,.29,marble);
        }
      }
      box(x,9.38,z+17.26,8.56,.78,4.89,marble);
      octagon(x,9.77,z);
    }
    function dome(x,y,z,r,c){
      col(x,y,z,r*.93,r*.41,marble);
      torus(x,y+r*.39,z,r*.938,.54,gold);
      ball(x,y+.62*r,z,r,r*.82,r,c,28);
      col(x,y+r,z,r*.88,r*.71,c,.07,32);
      col(x,y+r*1.54,z,.43,r*.46,gold,.11);
      ball(x,y+r*1.73,z,.78,.95,.78,gold,9);
    }
    function shrine(x,y,z,h=7){
      const colors=[0xb24126,0x522623,0x1b5c6d,0x3a6a44];
      for(let j=0;j<4;j++){
        const height=y+j*(h+2),radius=16-j*2.45;
        col(x,height,z,radius,h,colors[j],radius,8);
        for(let k=0;k<8;k++){
          const a=k*pi/4;
          col(x+Math.sin(a)*radius,height,z+Math.cos(a)*radius,.48,h,red,.43,8);
        }
        col(x,height+h,z,radius+3.1,4.3,0xbb7523,radius-4,8);
        col(x,height+h-.32,z,radius+3,.44,gold,radius+3,8);
      }
      col(x,y+4*(h+2),z,12,9,0xbc7424,.5,8);
      col(x,y+4*(h+2)+9,z,.73,5,gold,.26,9);
      solid(x,z,32,32);
    }
    function clock(x,y,z){
      const disc=new T.CircleGeometry(6.87,40);
      lit.add(disc,0xfff4ce,x,y,z);
      torus(x,y,z,7.12,.31,gold,true);
      for(let i=0;i<12;i++){
        const a=i*pi/6;
        b.box(x+5.82*Math.sin(a),y+5.82*Math.cos(a),z+.08,.28,1.21,.17,ink,0,0,-a);
      }
      const hands=[];
      for(const r of [3.4,5.24]){
        const obj=new T.Mesh(new T.BoxGeometry(.41,r,.24).translate(0,r/2,0),new T.MeshBasicMaterial({color:ink}));
        obj.position.set(x,y,z+.19);parent.add(obj);hands.push(obj);
      }
      parent.userData.animate=()=>{
        const h=SB.solar.hour;
        hands[0].rotation.z=-h*pi/6;hands[1].rotation.z=-h*2*pi;
      };
      parent.userData.animate();
    }
    return {box,col,ball,line,roof,finish,torus,hall,pagoda,octagon,leifeng,dome,shrine,clock};
  }
  // Bennelong Point. Ribs sweep from the concrete springing points to
  // a glazed fan at the open edge. Each auditorium has overlapping vaults.
  function operaHouse(b,lit,solid){
    const glass=0x365965,bronze=0x6d503a,stone=0xc1966f,cap=0xe0b790,pearl=0xfff9e9;
    const point=(x,y,z)=>new T.Vector3(x,y,z);
    const join=(a,c,w,color)=>b.line(a.x,a.y,a.z,c.x,c.y,c.z,w,color,5);
    function patch(points,width,depth,color,flip=false){
      const faces=[];
      for(let i=0;i<depth;i++)for(let j=0;j<width;j++){
        const a=i*(width+1)+j,c=a+width+1;
        if(flip)faces.push(a,a+1,c,a+1,c+1,c);
        else faces.push(a,c,a+1,a+1,c,c+1);
      }
      const mesh=new T.BufferGeometry().setFromPoints(points);
      mesh.setIndex(faces);mesh.computeVertexNormals();b.add(mesh,color,0,0,0);
    }
    function sail(x,z,w,d,h,dir){
      const sample=(u,t)=>{
        const a=Math.abs(u),lateral=Math.sin(u*1.39);
        const arc=Math.pow(Math.cos(u*1.57),.81);
        const rise=Math.sin(t*1.26)/Math.sin(1.26);
        return point(x+lateral*w*(.76+.24*t),
          9.28+h*(.026+.974*arc)*(.155+.845*rise),
          z+dir*d*(t*(.45+.55*arc)-.09*a*a+Math.sin(t*pi)*.19));
      };
      const wide=24,deep=13,verts=[];
      for(let j=0;j<=deep;j++)for(let i=0;i<=wide;i++)verts.push(sample(i/wide*2-1,j/deep));
      patch(verts,wide,deep,pearl,dir<0);
      const curtain=[],edge=[];
      for(let i=0;i<=wide;i++){
        const u=i/wide*2-1,lip=sample(u,1);
        const heel=point(x+u*w*.91,8.73,z+dir*d*.541);
        curtain.push(heel);edge.push(lip);
        join(heel,lip,.118,bronze);
        if(i>0)join(edge[i-1],lip,.41,0xf3ead7);
        if(i%2===0)for(let j=0;j<deep;j++){
          const a=sample(u,j/deep),c=sample(u,(j+1)/deep);
          join(a,c,i===0||i===wide?.29:.085,i===0||i===wide?0xddd7bf:0xd2cfbf);
        }
      }
      patch([...curtain,...edge],wide,1,glass,dir>0);
      for(let j=1;j<5;j++){
        let last;
        for(let i=0;i<=wide;i++){
          const q=curtain[i].clone().lerp(edge[i],j/5);
          if(last)join(last,q,.081,bronze);
          last=q;
        }
      }
      const rear=[];
      for(let i=0;i<=wide;i++){
        const q=sample(i/12-1,0);
        rear.push(point(q.x,8.5,q.z));
      }
      patch([...rear,...verts.slice(0,25)],wide,1,0xc9bca1,dir<0);
    }
    // The podium is 183 m long including the public steps.
    b.box(0,.13,2,127,.27,198,0xae8a72);
    b.box(0,4.08,-16,113,8.16,150,stone);
    b.box(0,8.23,-16,114,.26,151,cap);
    for(let j=0;j<40;j++){
      const h=.27+(j+1)*8.09/40;
      b.box(0,h*.5,91.59-j*.826,74,h,.85,j%2?0xd9ad81:0xcba27f);
    }
    for(const s of [-1,1]){
      b.box(46.1*s,4.1,60,17,8.2,5,0x986b49);
      b.box(56.51*s,4,-16,.25,4.4,141,glass);
      for(let i=0;i<47;i++){
        b.box(56.65*s,3.99,-85+i*3,.42,6,.27,bronze);
        if(i%4===1)lit.box(56.8*s,5.42,-85+i*3,.17,.14,2.78,0xffca74);
      }
      for(let i=0;i<8;i++){
        const u=38.6+i*2.16;
        b.box(u*s,4.44,62.58,1.81,4.73,.26,glass);
        b.box(u*s,6.86,62.79,1.96,.46,.8,cap);
      }
    }
    for(let j=-2;j<=2;j++){
      const u=j*17.6;
      for(let i=0;i<8;i++)b.cyl(u,1.13+i*1.02,91.22-i*4.12,.05,.05,1.29,bronze,6);
      b.line(u,1.77,91.22,u,8.91,62.38,.088,bronze);
    }
    for(const [x,z,w,s] of [[-23,-8,24,1],[24,-14,20.5,.817]]){
      b.box(x,10.68,z-3,w*1.59,4.7,101,glass);
      for(const dir of [-1,1])for(let i=0;i<34;i++)
        b.box(x+dir*w*.799,11,z-52+i*3,.6,5.3,.31,bronze);
      // Northern glazing faces the harbour, the smaller shells lead into the foyer.
      sail(x,z-9,w,55,57.3*s,-1);
      sail(x,z-19,w*.986,40,43*s,1);
      sail(x,z+6,w*.87,34,31.5*s,1);
      sail(x,z+28,w*.7,22,19.8*s,1);
      solid(x,z-8,w*1.94,119);
    }
    sail(42,23,10.3,24,17.8,1);solid(43,35,18,34);
  }
  function buildMonument(p,parent,b,lit,solid){
    const {box,col,ball,line,roof,finish,torus,hall,pagoda,octagon,leifeng,dome,shrine,clock}=architecture(parent,b,lit,solid);
    const key=p.monument.key;
    if(key==='PEARL'){
      for(let i=0;i<3;i++){
        const a=i*2*pi/3,x=Math.sin(a),z=Math.cos(a);
        col(x*9,0,z*9,5.8,325,0xcfc5b1,5.8,18);
        line(x*49,0,z*49,x*9,96,z*9,5.4,0xd9cbc6,16);
        solid(49*x,49*z,11,11);
        for(let j=0;j<12;j++)line(x*9,j*26,z*9,9*Math.sin(a+2*pi/3),j*26,9*Math.cos(a+2*pi/3),1.6,stone);
      }
      for(const [h,r] of [[93,26],[159,12.4],[196,12.4],[232,12.4],[266,12.4],[293,12.4],[312,21.6],[350,8]]){
        ball(0,h,0,r,r,r,0xb6607e,26);
        for(let j=-1;j<=1;j++)torus(0,h+j*r*.25,0,r*(j?.98:1),r*.096,j?0x934860:glass);
      }
      col(0,330,0,3.32,138,0xce5545,.29);
      for(let i=0;i<6;i++)col(0,356+i*19,0,2.92-i*.42,9,marble,2.67-i*.42);
      col(0,0,0,48,13,0xa1a3aa,39,36);solid(0,0,80,80);
      lit.ell(0,468,0,.94,1.5,.94,0xff5639,8);
    }else if(key==='CAN'){
      // Ruled hyperboloid. The outer lattice joins rotated elliptical rings.
      const edge=(a,t)=>[(1-t)*42*Math.cos(a)+27*t*Math.cos(a+2.51),t*454,(1-t)*30*Math.sin(a)+23*t*Math.sin(a+2.51)];
      col(0,0,0,10,453,glass,10,24);
      for(let i=0;i<24;i++){
        const a=i*pi/12;
        line(...edge(a,0),...edge(a,1),1.12,i%3?0xcfcfd7:0x9fc3de,8);
        for(let j=0;j<46;j++){
          const t=j/46;
          line(...edge(a,t),...edge(a+pi/12,t),.53,0xded8d4,5);
          line(...edge(a,t),...edge(a+pi/12,t+1/46),.29,0x7da7bc,4);
        }
      }
      for(const [h,w] of [[38,24],[72,22],[385,16],[405,17],[422,18],[444,19]]){
        col(0,h,0,w,9,0x5188b1,w+1,32);torus(0,h+9,0,w+1,.83,marble);
      }
      col(0,450,0,21,7,0x7993a6,20,32);col(0,454,0,5,146,stone,.51);
      for(let i=0;i<8;i++)col(0,469+i*16,0,5-i*.53,7,0xbd4b36,4.8-i*.53);
      for(let i=0;i<16;i++){
        const a=i*pi/8;ball(19*Math.cos(a),460,19*Math.sin(a),1.8,1.75,1.8,glass,8);
      }
      solid(0,0,84,60);
    }else if(key==='BELL'){
      // The Elizabeth Tower has a 7 m dial facing each approach. Batch the
      // tracery and chapter rings, keeping only the clock hands movable.
      const blue=0x183752,frame=0xb79362,slate=0x464954;
      box(0,32,0,12.2,64,12.2,frame);solid(0,0,14.1,14.1);
      const dials=[],handMat=new T.MeshBasicMaterial({color:blue});
      for(let j=0;j<4;j++){
        const yaw=j*pi/2,s=Math.sin(yaw),c=Math.cos(yaw);
        const panel=(x,y,z,w,h,d,color)=>box(x*c+z*s,y,z*c-x*s,w,h,d,color,yaw);
        for(let k=-2;k<=2;k++){
          const x=k*1.91;
          for(const y of [8,18,28,38,47]){
            panel(x,y,6.14,1.19,6.91,.37,ink);
            panel(x,y,6.37,.18,6.92,.18,stone);
            for(const a of [-1,1])panel(x+a*.7,y,6.27,.15,7.53,.21,stone);
          }
          panel(x,69.72,5.36,1.43,7.7,.4,slate);
          panel(x,69.72,5.71,.31,8.15,.57,stone);
        }
        for(const x of [-5,5])panel(x,33,6.19,.75,65,.97,stone);
        const dial=new T.CircleGeometry(3.5,48).rotateY(yaw);
        lit.add(dial,0xfff3c1,6.22*s,58,6.22*c);
        for(const r of [2.59,3.48,3.79]){
          const rim=new T.TorusGeometry(r,r>3.7?.16:.071,5,48).rotateY(yaw);
          b.add(rim,r>3.7?gold:blue,6.25*s,58,6.25*c);
        }
        for(let k=0;k<60;k++){
          const a=k*pi/30,l=k%5?.19:.7;
          const mark=new T.BoxGeometry(k%5?.043:.146,l,.09).translate(0,3.39-l/2,0);
          mark.rotateZ(-a).rotateY(yaw);b.add(mark,blue,6.3*s,58,6.3*c);
        }
        const d=new T.Group();d.rotation.y=yaw;d.position.set(s*6.4,58,c*6.4);
        for(const len of [2.14,3.19]){
          const arm=new T.Mesh(new T.BoxGeometry(.146,len+.32,.11).translate(0,(len-.32)/2,0),handMat);
          d.add(arm);
        }
        dials.push(d);parent.add(d);
      }
      parent.userData.animate=()=>{
        for(const q of dials){
          q.children[0].rotation.z=-SB.solar.hour*pi/6;
          q.children[1].rotation.z=-SB.solar.hour*2*pi;
        }
      };
      parent.userData.animate();
      box(0,69,0,10.5,11,10.5,slate);
      for(const h of [4,13,23,33,43,52,63,65,74])box(0,h,0,13.8,.74,13.8,stone);
      for(const a of [-1,1])for(const k of [-1,1]){
        col(a*6,0,k*6,.79,66,stone,.83,8);
        col(a*6,66,k*6,.83,8.61,slate,.03,8);
        col(a*6,74.5,k*6,.18,.95,gold,.06,7);
      }
      for(let i=0;i<16;i++)box(0,74.76+i*.66,0,13.2-i*.58,.71,13.2-i*.58,slate);
      col(0,85,0,2.35,4.35,stone,1.6,8);
      col(0,89.3,0,1.67,5.84,slate,.09,8);
      col(0,95,0,.26,1,gold,.05,7);
      // River-facing Gothic frontage of the Palace of Westminster.
      for(let i=0;i<5;i++){
        const z=18.5+17*i;
        box(-34,12,z,40,24,17,0xb4986d);solid(-34,z,40,17);
        for(let k=-2;k<=2;k++){
          const v=z+k*3;
          for(const h of [6.6,16.7]){
            box(-13.83,h,v,.42,7.4,2.21,blue);
            box(-13.48,h,v,.27,7.6,.16,stone);
            box(-13.6,h-.62,v,.26,.2,2.27,stone);
            for(const a of [-1,1])line(-13.58,h+3.66,v+a*1.07,-13.58,h+5,v,.14,stone);
          }
        }
        for(const h of [2,11,22.5,24])box(-34,h,z,41,.62,17,stone);
        for(const k of [-1,1]){
          col(-13,0,z+8*k,.85,25,stone,.7,8);
          col(-13,25,z+8*k,.84,5,slate,.09,8);
        }
        for(let l=0;l<6;l++)box(-34,24+l,z,37-l*5,1.16,17,slate);
      }
      for(const z of [10,52,94]){
        box(-14,16,z,10,32,8,0xbda476);solid(-14,z,10,8);
        for(const a of [-1,1])for(const k of [-1,1]){
          col(-14+a*4.9,0,z+3.9*k,.66,34,stone,.7,7);
          col(-14+a*4.9,34,z+3.9*k,.71,4,slate,.07,7);
        }
        for(let i=-1;i<=1;i++)box(-8.89,20,z+i*1.86,.47,14,1.13,blue);
      }
    }else if(key==='PAGODA'){
      pagoda(0,0,0);
      for(const s of [-1,1]){
        hall(s*47,0,1,29,11,7,0x535549);
        hall(s*47,0,32,29,11,7,0x5c5949);
      }
      hall(0,0,-42,41,16,9,0x524e43);
    }else if(key==='PARK'){
      const roofColor=0xb67b19;
      for(let j=0;j<5;j++){
        const w=150-22*j,d=87-10*j;
        box(-107,3+j*6,-62,w,6,d,0xb39a77);
        box(-107,6+j*6,-62,w+.46,.32,d+.41,stone);
        for(let k=-w/2;k<w/2;k+=3)box(k-107,6.6+j*6,d/2-62,.41,1.67,.44,marble);
        box(-107,7+j*6,d/2-62,w,.35,.31,marble);
      }
      solid(-107,-62,150,88);octagon(-107,30,-62,true);
      for(const s of [-1,1]){
        hall(s*118-107,0,-49,52,15,9,roofColor);
        hall(s*51-107,12,-57,26,12,9,roofColor);
        for(let j=0;j<6;j++){
          const u=s*(21+j*22)-107;
          roof(u,4.8,7,22,5.4,2.4,jade);
          for(const side of [-1,1]){
            const v=7+side*1.91;
            box(u,4.31,v,22,.78,.34,jade);
            box(u,4.68,v,22,.114,.4,gold);
            for(let k=0;k<5;k++){
              const a=u-11+k*4.4;
              col(a,0,v,.18,4.86,red,.173,7);
              solid(a,v,.42,.42);
              box(a+2.2,4.26,v,3.53,.56,.37,0x406987);
              box(a+2.2,4.26,v,3.15,.4,.39,0x8dad93);
              box(a,3.94,v,1.38,.36,.79,0x31667b);
              box(a,4.24,v,1.88,.24,1.05,0x8d3727);
              if(k===2)lit.ell(a,3.37,v,.244,.412,.244,0xf56938,6);
            }
          }
        }
      }
      hall(-107,0,16,45,17,9,roofColor);
    }else if(key==='POTALA'){
      for(let i=0;i<6;i++)box(0,3.1+i*6,0,311-11*i,6.4,131-8*i,0xa58d6f);
      for(const side of [-1,1]){
        for(let j=0;j<5;j++){
          const u=side*(j*31+22),h=68-8*j;
          box(u,h*.5+19,0,34,h,80,marble);
          box(u,h+16,0,34.2,5,81,red);
          for(let k=-2;k<=2;k++)for(let i=0;i<h/5-2;i++){
            box(u+5*k,24+5*i,40.19,2.8,3.1,.86,ink);
            box(u+5*k,25.7+5*i,40.43,3.28,.36,1,red);
          }
        }
        for(let i=0;i<10;i++){
          box(side*(116-i*8),i*3.4,62,14,2+i*6.8,10,0xbbab94);
          box(side*(116-i*8),1.45+i*6.8,62,15,1.06,12,marble);
        }
      }
      box(0,81,4,88,54,84,0x9b3e30);
      for(let j=-6;j<=6;j++)for(let i=0;i<9;i++){
        box(j*6.23,58+i*5.5,46.21,3,3,.81,ink);box(j*6.23,60+i*5.5,46.7,3.61,.56,.66,gold);
      }
      box(0,108,4,90,2.8,86,marble);
      for(let i=-1;i<=1;i++)hall(i*28,110,0,22,13,8,gold);
      solid(0,0,330,140);
    }else if(key==='TAJ'){
      box(0,3,0,104,6,104,marble);
      for(let i=0;i<4;i++){
        const a=i*pi/2,u=Math.sin(a),v=Math.cos(a);
        box(0,18,0,59,25,59,marble,a);
        for(let j=-2;j<=2;j++)for(const h of [13,23]){
          const x=u*29.7+v*j*10,z=v*29.7-u*j*10;
          box(x,h,z,5.2,7,.4,0x675c55,a);
          for(let k=0;k<8;k++){
            const t=k*pi/8;
            box(x+v*2.92*Math.cos(t),h+3+3*Math.sin(t),z-u*2.92*Math.cos(t),1.5,1.1,.81,stone,a);
          }
        }
        box(0,19,0,57,26,57,marble,pi/4);
        box(36*u,21,36*v,18,29,9,marble,a);
        box(40.56*u,18,40.56*v,11,16,.25,0x504442,a);
        ball(40.61*u,26,40.61*v,5.51,5,5.51,0x625248);
      }
      dome(0,31,0,20,marble);
      for(const s of [-1,1])for(const t of [-1,1]){
        const x=45*s,z=45*t;
        dome(21*s,31,21*t,5.8,marble);
        col(x,4,z,3.05,34,marble,2.13);
        for(let j=0;j<3;j++)col(x,16+j*10,z,3.38,.86,stone);
        dome(x,38,z,3,marble);
      }
      solid(0,0,105,105);
      for(const s of [-1,1])for(let i=0;i<9;i++){
        const z=i*17+66,x=s*19;
        col(x,0,z,1.8,9,0x407355,.35,8);solid(x,z,3.6,3.6);
        box(x,.22,z,9,.44,16.7,0x638443);
      }
      box(0,.16,133,16,.22,146,0x4f999b);solid(0,133,16,146);
      for(let j=0;j<14;j++)col(0,.21,69+j*10,.21,2,0x9ad4df,.12,6);
    }else if(key==='LAKE'){
      // Three Pools, Small Yingzhou, the Mid-Lake Pavilion and Leifeng Pagoda
      // occupy separate islands and banks in the surveyed lake.
      hall(-184,0,-417,26,12,7,0x48583f);
      hall(-124,0,-1231,18,11,6,0x354d4b);
      leifeng(465,402);
      for(const [x,z] of SB.lakeBeacons){
        solid(x,z,3.9,3.9);
        col(x,0,z,1.7,.96,stone);ball(x,1.94,z,1.44,1.72,1.44,stone,12);
        col(x,2.5,z,1.81,.76,ink,.47,12);col(x,3.2,z,.48,1.31,stone,.17,10);
        for(let i=0;i<5;i++){
          const a=i*2*pi/5;lit.ell(x+1.42*Math.sin(a),1.86,z+1.42*Math.cos(a),.23,.31,.23,0xffcc68,7);
        }
      }
    }else if(key==='LIBERTY'){
      for(let i=0;i<11;i++)box(0,2.42,0,45,4.8,23,0x746864,i*pi/11);
      col(0,4,0,21,6,stone,15,4);box(0,12,0,21,6,21,0x876b55);
      col(0,15,0,14,23,stone,11,4);box(0,39,0,19,2.3,19,0xb89f7b);
      for(let i=-3;i<=3;i++){
        box(2.3*i,42,8,.61,6,.61,stone);
        box(2.3*i,42,7.56,1.81,5,.56,ink);
      }
      box(0,46,0,21,2,21,stone);
      col(0,47,0,8.54,24,copper,4.83,15);
      for(let j=0;j<16;j++){
        const a=j*pi/8;
        line(8.3*Math.sin(a),47,8.3*Math.cos(a),4.6*Math.sin(a+.6),70,4.6*Math.cos(a+.6),.83,0x477b6a);
      }
      ball(0,70,0,6,4,3.91,copper);
      ball(0,76,0,3,4,2.97,copper);
      for(let i=-3;i<=3;i++){
        const a=i*.48;
        line(2.45*Math.sin(a),76+2.7*Math.cos(a),0,6*Math.sin(a),76+6*Math.cos(a),0,.35,copper);
      }
      line(5,70,0,8,62,4,1.78,copper);
      b.box(6,64,5,5,9,1.61,0x3d685c,0,.15,.35);
      line(-4.52,70,0,-8,76,2,2.48,copper);
      line(-8,76,2,-9,85,1,1.52,copper);
      col(-9,82,1,.76,4.81,ink);col(-9,86,1,1.18,2.23,copper,2.65);
      lit.ell(-9,90.39,1,1.69,2.91,1.71,0xffbc42,10);
      solid(0,0,46,46);
    }else if(key==='SANDS'){
      for(const s of [-1,0,1]){
        const x=s*87;
        for(let i=0;i<55;i++){
          const h=1.72+i*3.39,v=31*(1-i/54)**2;
          box(x,h,v,67,3.4,42+v,glass);
          box(x,h+1.53,v,68,.37,43.5+v,marble);
        }
        for(let i=-8;i<=8;i++)box(x+3.91*i,93,-22,1.2,186,2.2,stone);
        solid(x,24,68,92);
      }
      box(0,190,0,268,8,52,marble);
      for(const s of [-1,1])ball(130*s,190,0,31,4.6,26,marble,28);
      box(0,194,0,277,2.13,35,0x3798ae);
      for(let i=-13;i<=13;i++)ball(10*i,196,19,3.2,4.2,3,0x598445,8);
    }
    finish();
  }
  // Plate geometry in the source remains intact. Only the forecourts
  // explicitly marked as missing a model receive an architectural group.
  function* monuments(p,scene,sides){
    for(const [name,x,z,w,d] of p.precinct.details||[]){
      const parent=new T.Group(),b=new Batch(),lit=new Batch();
      parent.position.set(x,.038,z);parent.name=name;scene.add(parent);
      const {box,col,ball,line,roof,finish,torus,hall,clock}=architecture(parent,b,lit,()=>{});
      const brick=0x973e2d,teal=0x3c6464;
      const gate=name==='正阳门';
      if(gate){
        // Three portals include the incoming road 14 m west of the axis.
        for(const s of [-1,1])for(const [u,r] of [[7,2],[23,4]]){
          sides.push([x+s*u,z,r,13]);box(s*u,6.5,0,2*r,13,26,0x777674);
          for(let j=-5;j<=5;j++)box(s*u,6.5+j*1.04,0,2*r+.07,.11,26.1,0x888786);
        }
      }else sides.push([x,z,w/2,d/2]);
      if(name==='天坛 · 祈年殿'){
        for(let j=0;j<3;j++){
          const r=28-4*j,h=1.91*j;
          col(0,h,0,r,1.9,marble,r,68);
          torus(0,h+1.86,0,r,.28,0xfcf0d9);
          torus(0,h+2.71,0,r-.18,.13,marble);
          for(let i=0;i<64;i++){
            const a=i*pi/32;
            col((r-.21)*Math.sin(a),h+1.86,(r-.21)*Math.cos(a),.19,1.26,marble,.18,6);
          }
          const radius=14-j*2.77,k=5.73+8.75*j;
          col(0,k,0,radius,6.32,0x812a24,radius,32);
          for(let i=0;i<24;i++){
            const a=i*pi/12;
            col(radius*Math.sin(a),k,radius*Math.cos(a),.42,6.42,0xc64927,.39,9);
            const u=(i+.5)*pi/12;
            box(radius*Math.sin(u),k+3.5,radius*Math.cos(u),radius*.15,2.77,.16,teal,u);
          }
          for(const h of [5.5,6.23])torus(0,k+h,0,radius+.6,.25,gold);
          col(0,k+5.73,0,radius+1.7,1.3,0x196883,radius+2.65,40);
          const at=j===2?.61:radius-3.17;
          col(0,k+7,0,radius+3.28,j===2?7.14:3.59,0x214f84,at,72);
          torus(0,k+7.06,0,radius+3.24,.29,0x396895);
          for(let i=0;i<48;i++){
            const a=i*pi/24;
            line((radius+3.24)*Math.sin(a),k+7,(radius+3.24)*Math.cos(a),at*Math.sin(a),k+(j===2?14.16:10.65),at*Math.cos(a),.086,0x4876a3,5);
          }
        }
        col(0,37.2,0,1.16,2.47,gold,.72);ball(0,40,0,.86,1.21,.86,gold);
        SB.roadBoard(parent,'祈  年  殿',0,27.36,10,0,4.7,1.94,'#153e70');
      }else if(gate||name==='钟鼓楼'||name==='景山'||name==='皇居外苑'){
        const hill=name==='景山',two=name==='钟鼓楼',japan=name==='皇居外苑';
        if(hill){
          for(let i=0;i<14;i++){
            const r=49-i*2.4;ball(0,2.51*i,0,r,6,r*.81,i%3?0x638447:0x798f4b,16);
          }
          for(let j=0;j<38;j++){
            const a=j*2.399,q=19+j%8*3;
            const x=q*Math.sin(a),z=q*.81*Math.cos(a),h=33-(q-16)*1.05;
            col(x,h,z,.49,7,wood);ball(x,h+7,z,3,5.59,3,0x38694b,7);
          }
        }
        for(const n of two?[-1,1]:[0]){
          const v=n*32,r=hill?39:japan?7:13;
          const color=hill?0xcd8f38:japan?0x34525a:0x536454;
          if(gate){
            box(0,11.5,0,54,3,26,0x777674);
          }else if(!hill)box(0,r/2,v,japan?51:48,r,26,0x837f75);
          else for(const s of [-1,1])hall(32*s,20,0,12,9,6,color);
          const width=hill?22:39,h=hill?7:9;
          hall(0,r,v,width,16,h,color);
          if(!hill)hall(0,r+h+3.7,v,32,13,h*.83,color);
          if(!japan)SB.roadBoard(parent,gate?'正 阳 门':hill?'万 春 亭':n<0?'钟 楼':'鼓 楼',0,r+h-1.6,v+9,0,6,1.63,'#1b3945');
        }
      }else if(name==='林肯纪念堂'||name==='杰斐逊纪念堂'||name==='国会大厦'){
        const lincoln=name==='林肯纪念堂',capitol=name==='国会大厦';
        if(lincoln||capitol)parent.rotation.y=lincoln?pi/2:-pi/2;
        function portico(x,z,width,depth,height,n){
          for(let j=0;j<6;j++)box(x,.62+j*.88,z,width+6-j,1.16,depth+6-j,marble);
          box(x,5+height*.5,z,width-10,height,depth-12,0xd8d2bd);
          for(const s of [-1,1])for(let i=0;i<=n;i++){
            const a=x+(i/n-.5)*(width-2),v=z+depth*.5*s;
            col(a,5,v,1.48,.62,stone);col(a,5.53,v,1.02,height-1.15,marble,.88,12);
            box(a,4.79+height,v,2.55,.94,2.55,marble);
          }
          for(const s of [-1,1])for(let i=1;i<5;i++){
            col(x+s*(width/2-1),5,z+(i/5-.5)*depth,1,height,marble,.89,12);
          }
          for(let j=0;j<3;j++)box(x,5+height+j*1.04,z,width+2+j,1.2,depth+2+j,marble);
          if(!lincoln)for(let i=0;i<11;i++)box(x,8+height+i*.36,z,(width+3)*(1-i/11),.42,depth+2,marble);
          else box(x,9+height,z,width-1,2,depth-2,stone);
        }
        if(lincoln){
          portico(0,0,53,34,17,11);
          box(0,12,11.24,9.42,12.76,.78,ink);
          box(0,8,12,4,4,4,marble);
          ball(0,11,12,1.34,2.4,1.16,marble);ball(0,14,12,.93,1.12,.9,marble);
        }else if(!capitol){
          portico(0,3,36,31,14,7);
          col(0,25,0,16.7,3.1,marble,17,36);
          ball(0,27.5,0,17,10,17,0xe5dfcf,26);
        }else{
          box(0,12,0,208,24,45,0xe0ddcb);
          for(const s of [-1,1])for(let i=-22;i<=22;i++)for(let j=0;j<3;j++){
            box(i*4.52,4+j*7,s*22.67,1.91,4,.39,glass);
          }
          for(const x of [-78,0,78])portico(x,0,49,65,x?21:25,9);
          for(const [h,r] of [[37,19],[43,18],[52,16],[59,15]]){
            col(0,h,0,r,6.19,0xdadbcf,r-.46,32);torus(0,h,0,r,.88,marble);
          }
          for(let i=0;i<36;i++){
            const a=i*pi/18;
            col(18.5*Math.sin(a),40,18.5*Math.cos(a),.7,15,marble,.61,7);
          }
          ball(0,61,0,15.5,17,15.5,marble,32);
          for(let i=0;i<24;i++)for(let j=0;j<7;j++){
            const a=i*pi/12,k=j*pi/14,l=k+pi/14;
            const point=t=>[Math.sin(a)*15.6*Math.cos(t),61+17.2*Math.sin(t),Math.cos(a)*15.6*Math.cos(t)];
            line(...point(k),...point(l),.27,0xbcbba8,5);
          }
          col(0,77,0,3.71,6.8,marble,3.19,14);col(0,84,0,1.52,6.4,teal,.6,8);
          ball(0,90.4,0,.66,.96,.66,teal,7);
        }
      }else if(name==='东京站'||name==='史密森城堡'){
        const station=name==='东京站',width=station?215:115,stone=0xe7c9a0,h=station?21:24;
        if(station)parent.rotation.y=-pi/2;
        box(0,h*.5,0,width,h,26,brick);
        for(let j=0;j<5;j++)box(0,1+j*h/4,0,width+.4,.51,26.76,stone);
        for(let i=4-width/2;i<width/2-2;i+=4.1){
          for(let k=0;k<4;k++){
            box(i,3.2+h*k/4,13.41,1.93,3.42,.72,ink);
            box(i,5.06+h*k/4,13.61,2.42,.34,.61,stone);
            box(i,3.2+h*k/4,13.83,.14,3.42,.11,stone);
          }
          box(i+2,h*.5,13.4,.55,h,1.36,0xb95841);
        }
        for(let i=0;i<6;i++)box(0,h+i*.93,0,width+2,.99,29-4*i,0x394958);
        for(const x of [6-width*.43,0,width*.43-6]){
          const depth=station?18:12.9;
          col(x,0,3,depth,h+3,brick,depth,8);
          for(let i=0;i<4;i++)col(x,i*(h+3)/4+5,3,depth+.39,.63,marble,depth+.39,8);
          if(station){
            ball(x,h+4,3,17.94,11.5,17.94,0x364452,22);
            col(x,h+12,3,1.2,5,0x324560,.29);
          }else{
            col(x,h+3,3,11,8,brick,10,8);col(x,h+11,3,13,12,0x506070,.36,8);
          }
          for(let i=-2;i<=2;i++){
            const a=i*.45;
            box(x+Math.sin(a)*depth,7,3+Math.cos(a)*depth,3.87,11,1.13,ink,a);
            box(x+Math.sin(a)*depth,17,3+Math.cos(a)*depth,3.61,5.5,1.13,glass,a);
          }
        }
      }else if(name==='银座'){
        box(0,15,0,44,30,33,stone);
        for(let j=0;j<7;j++)for(let i=-5;i<=5;i++)box(i*3.81,2.54+j*4,16.51,2.89,3.13,.21,glass);
        col(0,30,0,9,9.26,stone,9,16);ball(0,39.13,0,9.52,4,9.52,copper);
        clock(0,34,9.51);
        for(let i=-3;i<=3;i++)lit.box(i*6,6,16.81,5.24,.58,.5,i%2?0xff70a1:0x97fafa);
      }else{
        // Open market aisles. Each canopy and table has an individual footprint.
        sides.pop();
        for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){
          const a=i*9,v=j*18;
          if(!i)continue;
          const paint=[0xb64127,0x358782,0xdca440][(i+j+9)%3];
          box(a,1,v,5.2,.52,2,wood);box(a,3.6,v,6,.45,4,paint);
          for(const r of [-1,1]){
            col(a+2.35*r,0,v,.12,3.7,wood);
            lit.ell(a+2.55*r,2.96,v+1.56,.32,.5,.32,0xff7036,7);
          }
          for(let k=-2;k<=2;k++)ball(a+k,1.44,v,.38,.38,.53,k%2?gold:jade,7);
          sides.push([x+a,z+v,2.79,1.22]);
        }
      }
      finish();
      parent.add(new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
      if(lit.p.length)parent.add(new T.Mesh(lit.geo(),new T.MeshBasicMaterial({vertexColors:true})));
      yield;
    }
  }
  return {buildMonument,districtMonuments:monuments,operaHouse};
})());
