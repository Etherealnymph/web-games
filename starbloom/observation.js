'use strict';
// Walkable SkyArc landmarks, built with its original kit.
// Wheel positions, the passenger view and capsule transforms use one angle.
Object.assign(SB,(()=>{
  const {T,V,clamp}=SB,pi=Math.PI;
  const amber=0x956340,steel=0x70432f,edge=0xbb885f;
  function iron(p,kit,beam,light,i,y0,y1,w0,w1){
    const {box}=kit;
    const widths=[7.95,5.67,3.91,1.78,1.15],size=widths[i],tip=widths[i+1];
    const stories=[9,9,19,5][i],thick=[1.03,.81,.61,.44][i];
    function bar(a,b,w,c=steel){beam(p,c,...a,...b,w);}
    for(const dx of [-1,1])for(const dz of [-1,1]){
      if(!i){
        box(p,0xbeb09a,w0*dx,1.16,w0*dz,18,2.32,18);
        box(p,0xcfbea3,w0*dx,3,w0*dz,16.7,3.4,16.7);
      }
      // Four latticed edges per leg. Cross-bracing is confined to that
      // leg below the first platform, keeping each of the portals open.
      const at=(f,a,b)=>{
        const w=w0+(w1-w0)*f,r=size+(tip-size)*f;
        return [dx*w+r*a,y0+(y1-y0)*f,dz*w+r*b];
      };
      for(const k of [-1,1])for(const m of [-1,1])bar(at(0,k,m),at(1,k,m),thick,amber);
      for(let n=0;n<stories;n++){
        const a=n/stories,b=(n+1)/stories;
        for(const k of [-1,1]){
          bar(at(a,k,dz),at(b,-k,dz),thick*.41,edge);
          bar(at(a,dx,k),at(b,dx,-k),thick*.41,edge);
        }
        bar(at(a,dx,-dz),at(a,dx,dz),thick*.7,amber);
        bar(at(a,-dx,dz),at(a,dx,dz),thick*.7,amber);
      }
    }
    for(const k of [-1,1])for(const flip of [false,true]){
      const side=(x,y,r)=>flip?[r*k,y,x]:[x,y,r*k];
      if(!i){
        const point=(t,h)=>side(42*Math.sin(t),6+h*Math.cos(t),47-12*Math.cos(t));
        for(let j=0;j<36;j++){
          const a=-pi/2+j*pi/36,b=a+pi/36;
          bar(point(a,34),point(b,34),1.2,amber);
          bar(point(a,38),point(b,38),.86,steel);
          bar(point(a,34),point(b,38),.43,edge);
          if(j>6&&j<30)bar(point(a,38),side(42*Math.sin(a),y1-1,34),.48,amber);
        }
      }else{
        for(let j=0;j<stories;j++){
          const a=j/stories,b=(j+1)/stories;
          const v=w0+(w1-w0)*a,w=w0+(w1-w0)*b;
          for(const sign of [-1,1])bar(side(sign*v,y0+(y1-y0)*a,v),
            side(-sign*w,y0+(y1-y0)*b,w),thick*.92,amber);
          bar(side(-v,y0+(y1-y0)*a,v),side(v,y0+(y1-y0)*a,v),thick);
        }
      }
      const reach=w1+tip+2;
      for(const j of [-1,1])bar(side(-reach,y1+j*1.5,reach),side(reach,y1+j*1.5,reach),.47,light);
      for(let x=-reach;x<reach-.5;x+=3)
        bar(side(x,y1-1.77,reach),side(x,y1+1.93,reach),.37,amber);
    }
    const d=(w1+tip+2)*2;
    box(p,steel,0,y1-.42,0,d+.8,1.18,d+.8);
    box(p,amber,0,y1-1.53,0,d,1,d);
    box(p,0x4f6876,0,y1+1.29,0,d-.45,2.3,d-.45);
    box(p,edge,0,y1+2.61,0,d, .44,d);
  }

  const tilt=1.273,cos=Math.cos(tilt),sin=Math.sin(tilt);
  const eyePoint=(u,v,h=0)=>new V(cos*u+sin*v,h,cos*v-sin*u);
  const eyeLocal=(x,z)=>[cos*x-sin*z,sin*x+cos*z];
  const height=73.21,radius=60,count=32,increment=pi*2/count;
  const deck=11.27,bottom=-pi/2;
  function wheel(frame,kit,beam,windows,ribbon,silver){
    const {box,rod,group,loop,ball,bake}=kit;
    frame.rotation.y=tilt;
    // Cantilever leans out from the embankment toward the Thames.
    for(const k of [-1,1]){
      box(frame,0x9da6a8,26*k,1,34,8,2,7);
      beam(frame,silver,26*k,2,34,0,height,4.9,3.17);
      for(const z of [.4,2.1,3.8])beam(frame,0x85959c,0,height,5,31*k,2,42+z,.14);
    }
    rod(frame,silver,0,height,2,2.81,16.5,16).rotation.x=pi*.5;
    for(const v of [11,24]){
      for(const u of [-8,-3,3,8])rod(frame,0x667c83,u,5.6,v,.49,11.37,9);
    }
    box(frame,0xa8b5af,0,deck-.27,11,20,.51,35);
    for(const u of [-9.8,9.8]){
      box(frame,silver,u,deck+.88,9,.13,.17,30);
      for(let k=-5;k<=24;k+=3.2)box(frame,silver,u,deck+.45,k,.13,.9,.13);
    }
    for(let k=0;k<68;k++){
      const u=-44+(k+.5)*.5,h=deck*(k+1)/68;
      box(frame,0xc3c7c2,u,h-.19,16,.5,.38,5.3);
      if(!(k%6))for(const a of [-1,1])box(frame,silver,u,(h+1)*.5,16+a*2.57,.16,h+1,.16);
    }
    for(const k of [-1,1]){
      const z=16+k*2.55;
      beam(frame,silver,-44,1,z,-10,deck+.99,z,.17);
      beam(frame,0x37556b,-44,-.22,z,-10,deck-.27,z,.4);
    }
    box(frame,0x8d999d,-47,.03,26,6.4,.29,27);
    for(const k of [-1,1])box(frame,silver,-47+k*3, .51,26,.12,1,17);
    for(let j=0;j<2;j++){
      box(frame,silver,-44,1.81,16+(j?2:-2),.21,3.67,.21);
      box(frame,ribbon,-44,3.9,16,.32,.32,5.16);
    }
    bake(frame);
    const rim=group(frame,0,height,0);
    for(const k of [-1,1]){
      loop(rim,silver,0,0,1.62*k,56.61,.41,128);
      loop(rim,ribbon,0,0,1.62*k,56.64,.22,128);
      for(let j=0;j<count;j++){
        const a=j*increment,x=Math.cos(a)*56.61,y=Math.sin(a)*56.61;
        beam(rim,silver,0,0,k*4.04,x,y,1.62*k,.132);
        for(const t of [a,a-increment/2])beam(rim,silver,x,y,k*1.62,Math.cos(t)*54.1,Math.sin(t)*54.1,0,.25);
        beam(rim,silver,x,y,k*1.62,Math.cos(a)*59,Math.sin(a)*59,0,.46);
      }
    }
    loop(rim,silver,0,0,0,54.1,.36,128);
    bake(rim);
    // Leave the capsules upright as the rim rotates around their bearings.
    const pod=new T.Group();
    ball(pod,0x5e94b0,0,0,0,2.28,1.84,3.93,16);
    for(const z of [-2.42,0,2.42]){
      const r=z?1.85:2.35;
      const l=loop(pod,silver,0,0,z,r,.085,16);l.scale.y*=.83;
    }
    ball(pod,silver,0,-1.33,0,1.69,.44,3,12);
    box(pod,windows,0,-1.36,0,2.92,.16,4.67);
    box(pod,ribbon,0,1.78,0,1.42,.136,2.41);
    bake(pod);
    const batches=pod.children.map(o=>{
      const q=new T.InstancedMesh(o.geometry,o.material,count);
      frame.add(q);q.frustumCulled=false;q.userData.cityShell=true;return q;
    });
    const matrix=new T.Matrix4();
    let phase=bottom;
    const drive=(shift,seat)=>{
      phase=shift;rim.rotation.z=phase;
      let n=0;
      for(let i=0;i<count;i++){
        if(i===seat)continue;
        const a=phase+i*increment;
        matrix.makeTranslation(Math.cos(a)*radius,height+Math.sin(a)*radius,0);
        for(const q of batches)q.setMatrixAt(n,matrix);
        n++;
      }
      for(const q of batches){q.count=n;q.instanceMatrix.needsUpdate=true;}
    };
    drive(bottom);
    frame.userData.eye={drive,get phase(){return phase;}};
  }
  function eyeFloor(x,z,r=.28){
    const [u,v]=eyeLocal(x,z);
    if(u>=-10&&u<=10&&v>=-6.5&&v<=28.5){
      if(Math.abs(u)>9.6-r&&v<24&&!(u<0&&Math.abs(v-16)<2.47-r))return null;
      return r>.62?null:deck;
    }
    if(u>=-44&&u< -10&&Math.abs(v-16)<=2.77){
      if(Math.abs(v-16)>2.49-r||r>.62)return null;
      return Math.ceil((u+44)*2)*deck/68;
    }
    if(Math.abs(u+47)<=3.2&&v>=13&&v<40){
      if(v>17.5&&v<=34.5&&Math.abs(u+47)>2.91-r)return null;
      return r>.62?null:.17;
    }
  }
  // SkyArc's kit bakes all steel and glass into two draw calls. The paired
  // square floor plates share the same coordinate frame as the double deck.
  function petronas(p,kit,beam,windows,ribbon,lamps){
    const {box,rod,bake,ball}=kit,metal=0xabc2ca,light=0xd4e0df,glass=0x437490;
    for(const s of [-1,1]){
      const x=57*s;
      let y=0;
      for(const [h,r] of [[21,32],[104,29],[196,27.6],[259,26],[301,23],[334,19.6],[359,15.6],[380,11.8]]){
        const w=r*Math.SQRT2;
        for(const a of [0,pi/4]){
          box(p,glass,x,(h+y)/2,0,w,h-y,w).rotation.y=a;
          box(p,light,x,h-.7,0,w+1.3,1.6,w+1.3).rotation.y=a;
          for(let i=y+4.05;i<h-.39;i+=4.05)
            box(p,metal,x,i,0,w+.95,.53,w+.95).rotation.y=a;
        }
        for(let j=0;j<8;j++){
          const a=j*pi/4,u=Math.sin(a),v=Math.cos(a);
          rod(p,metal,x+u*(r-.6),(h+y)/2,v*(r-.6),1.18,h-y,7);
          const t=a+pi/8;
          rod(p,0x6291a6,x+Math.sin(t)*r*.716,(h+y)/2,Math.cos(t)*r*.716,r*.16,h-y,9);
        }
        if(h<=334)rod(p,glass,x+s*r*.71,(h+y)/2,-r*.56,r*.44,h-y,20);
        y=h;
      }
      for(let j=0;j<12;j++){
        const r=12-j*.76;
        rod(p,j%2?metal:light,x,381.6+j*3.2,0,r,3.26,24,.88);
        rod(p,0x577280,x,380+j*3.2,0,r+.14,.61,24);
      }
      rod(p,light,x,428,0,2.47,27,16,.51);
      rod(p,metal,x,442.5,0,1.34,17.7,14,.22);
      ball(p,lamps,x,451.36,0,.78,.65,.78,9);
      for(const k of [-1,1]){
        beam(p,light,38*s,120,4.04*k,0,169,4.04*k,2.1);
        beam(p,0x7094a0,42*s,140,3*k,22*s,170,3*k,1.22);
        beam(p,ribbon,28*s,170,4.1*k,0,170,4.1*k,.17);
      }
    }
    // Inlaid centre strip and glazed end vestibules. Keep every projecting
    // column behind the doors and allow the full passage between handrails.
    box(p,0x657881,0,169.992,0,54,.018,7.9);
    for(let j=-13;j<=13;j++){
      box(p,j%2?0x73878a:0x7e9092,j*1.89,170.007,0,1.873,.02,3.47);
      if(j%3===0)for(const s of [-1,1]){
        box(p,0xd7c395,j*1.89,170.023,s*.158,.087,.019,.39).rotation.y=s*.71;
        box(p,metal,j*1.89,173.78,s*1.928,.18,.31,3.88);
      }
    }
    for(const s of [-1,1]){
      box(p,0xd9ad63,0,170.017,s*1.81,52,.022,.104);
      box(p,ribbon,0,170.027,s*3.56,50,.042,.061);
      const x=s*25.42;
      box(p,0x39505c,x,172,0,.42,4.11,7.94);
      box(p,light,x-s*.25,171.65,0,.13,3.38,4.17);
      box(p,0x293f48,x-s*.32,173.53,0,.09,.34,2.6);
      for(const a of [-1,1]){
        box(p,0x385865,x-s*.33,171.55,a*.92,.11,3.07,1.68);
        box(p,metal,x-s*.43,171.27,a*.26,.093,.81,.077);
        box(p,0x87b1bf,x-s*.41,170.68,a*.92,.068,.121,1.72);
        box(p,ribbon,x-s*.37,173.49,a*.11,.036,.046,.291).rotation.x=s*a*.534;
        for(let j=0;j<4;j++)box(p,0x8a714a,x-s*.242,172,a*(2.34+j*.38),.106,4.02,.181);
      }
    }
    for(const y of [169.7,174.2,178.7]){
      box(p,light,0,y,0,64,.58,8.3);
      for(const s of [-1,1])box(p,0x566979,0,y-.21,4.08*s,64,.29,.19);
    }
    for(let x=-29;x<=29;x+=2.9)for(const s of [-1,1]){
      box(p,metal,x,174,3.94*s,.14,8.93,.143);
      if(x<28)beam(p,0x7894a3,x,174.5,s*4,x+2.9,178.5,s*4,.12);
    }
    for(const s of [-1,1]){
      box(p,0x447189,0,176.32,s*3.94,62,3.94,.11);
      box(p,0x739296,0,170.46,s*3.94,62,.92,.19);
      box(p,light,0,171.03,s*3.89,62,.096,.12);
      box(p,windows,0,173.79,s*2.5,55,.12,.16);
      // The observation lift runs along the inner facade of the west tower.
      box(p,metal,-21+2.21*s,85,6.31,.19,170,.21);
    }
    bake(p);
  }
  function burj(p,kit,beam,windows,ribbon,lamps){
    const {box,rod,bake,ball}=kit,steel=0xacbfcb,glass=0x668ea4;
    // Set back one of the three wings at each terrace. The round ends,
    // piers and silver spandrels share SkyArc's baked material batches.
    for(let j=0;j<23;j++){
      const y=j*28,h=28,r=26.4-j*.71;
      rod(p,glass,0,y+h*.5,0,r,h,24,.99);
      for(let i=0;i<3;i++){
        const yaw=pi+2*pi*i/3,s=Math.sin(yaw),c=Math.cos(yaw);
        const n=Math.floor((j+2-i)/3),l=63-n*7.9,w=14-n*.86;
        if(l<w)continue;
        box(p,glass,s*l*.52,y+14,c*l*.52,2*w,28,l*1.03).rotation.y=yaw;
        rod(p,0x60839b,s*l,y+14,c*l,w,28,20);
        for(let k=0;k<7;k++){
          const edge=y+k*4+3.78;
          box(p,steel,s*l*.5,edge,c*l*.5,2*w+.65,.47,l).rotation.y=yaw;
          rod(p,steel,s*l,edge,c*l,w+.36,.5,16);
        }
        for(const d of [-1,1])for(const t of [.32,.61,.90]){
          const x=s*l*t+c*w*d,z=c*l*t-s*w*d;
          box(p,steel,x,y+14,z,.54,28,.54).rotation.y=yaw;
        }
        if((j+2-i)%3===2){
          rod(p,windows,s*l,y+28,c*l,w+.14,.67,20);
          box(p,0xd3d9d5,s*l*.52,y+28,c*l*.52,2*w,.86,l).rotation.y=yaw;
        }
      }
      if(j===15||j===19)rod(p,ribbon,0,y+.75,0,r+1.45,1.41,24);
    }
    for(let j=0;j<5;j++){
      rod(p,j%2?glass:steel,0,644+j*17+8.5,0,9-j*1.49,17,16,.94);
      rod(p,lamps,0,661+j*17,0,9.12-j*1.49,.57,16);
    }
    rod(p,steel,0,775,0,2.11,102,16,.25);ball(p,lamps,0,827,0,.95,1,.95,9);
    for(const y of [452,555]){
      box(p,steel,0,y,26,27,1.46,14);
      for(const z of [27,32]){
        for(const x of [-12,-6,0,6,12])box(p,steel,x,y+1.68,z,.21,2,.21);
        box(p,ribbon,0,y+2.36,z,27,.19,.16);
      }
    }
    bake(p);
  }
  function access(key){
    if(key==='KUL')return new V(-21,0,9);
    if(key==='DXB')return new V(0,0,89);
    return key==='LHR'?eyePoint(-47,38):new V(40,0,54);
  }
  function safeLine(q){
    const u=clamp(q,0,1);
    return u*u*(3-2*u);
  }
  function boarding(site){
    const {p,g}=site,key=p.monument.key,eye=g.local.eye;
    const twins=key==='KUL',dubai=key==='DXB';
    if(key!=='CDG'&&!eye&&!twins&&!dubai)return;
    const anchor=access(key),end=eye?eyePoint(0,0,deck):anchor;
    let active=false,elapsed=0,origin,angle=0,level=0,views=0,rate=1;
    let seat=0,offset=0,steps=[],returning=false,back=[],paused=false;
    const cabin=site.group(0,0,0);
    cabin.visible=false;
    const trim=eye||twins||dubai?0xc2ced3:0x8e6244;
    if(eye)cabin.rotation.y=tilt;
    site.box(0x43525d,0,-1.43,0,3.92,.21,5.5,cabin);
    for(const j of [-1,1]){
      site.box(trim,0,-.75,2.51*j,4.16,.064,.09,cabin);
      site.box(trim,1.94*j,-.75,0,.08,.064,5,cabin);
      for(const k of [-1,1])site.box(trim,j*1.92,.12,k*2.55,.134,3.05,.13,cabin);
    }
    const live=()=>!g.route&&position()<18&&g.feet.y>=deck-.36;
    const ring=site.ring(0x8fffe7,anchor.x,.244,anchor.z,2.05);
    const stop=()=>site.dist(anchor.x,anchor.z);
    const position=()=>site.dist(end.x,end.z);
    const close=()=>stop()<8.1||eye&&live();
    const path=[eyePoint(-47,38),eyePoint(-47,16),eyePoint(-9,16,deck),eyePoint(0,16,deck),end];
    function release(){
      if(!active)return;
      if(eye){eye.riding=false;eye.drive(eye.phase);}
      active=false;cabin.visible=false;
      g.feet.copy(origin);site.steer(eye?1.29:.66,-.015);
      steps.length=0;
    }
    function start(){
      if(active){release();return;}
      if(!close()){
        if(g.go(p.roadStops[0],'road',g.bearing)){
          if(!g.cruising)g.autopilot();site.steer(0,0);
          site.notify('导航到'+p.roadStops[0].name+' · 到达后按 5 '+(eye?'登舱':'登塔'));
        }else site.notify('靠近蓝色标记后按 5');
        return;
      }
      if(g.mode==='car'&&!g.change('walk'))return;
      if(g.mode!=='walk')return;
      if(g.route)g.cancel();
      g.halt();origin=g.feet.clone();active=true;
      elapsed=angle=level=views=stroll=0;at=-22;steps=[];
      rate=1;paused=returning=false;
      if(eye){
        steps=position()<18?[end]:path.slice();
        back=steps.slice(0,-1).reverse();back.push(site.here());
        seat=0;eye.riding=true;
        offset=eye.phase;
        // Ease the nearest cabin into the boarding position while approaching.
        const n=Math.round((offset-bottom)/increment);
        seat=(-n%count+count)%count;
        offset-=bottom+n*increment;
      }
    }
    function walkIn(dt){
      const v=site.here();
      let move=dt*5.6;
      while(steps.length){
        const b=steps[0],d=Math.hypot(v.x-b.x,v.z-b.z);
        if(d>move){v.lerp(b,move/d);break;}
        v.copy(b);steps.shift();move-=d;
      }
      const target=steps[0]||end;
      const dist=Math.hypot(v.x,v.z);
      v.y=(eyeFloor(v.x,v.z,.28)??.09)+Math.max(0,1-dist/3)*.6;
      g.feet.copy(v).add(site.root.position);
      const next=new V().subVectors(target,v);next.y=0;
      if(next.lengthSq()<.01)next.set(-1,0,0);
      next.normalize();
      site.look(new V(v.x,v.y+1.7,v.z),new V(v.x+next.x*6,v.y+1.96+(target.y-v.y)*.15,v.z+next.z*6));
      eye.drive(bottom-seat*increment+offset*(1-safeLine(elapsed)),dist<5?seat:undefined);
      if(!steps.length){
        elapsed=0;
        if(returning){release();site.notify('伦敦眼一周 · 已回到登舱口');}
      }
    }
    function circle(dt){
      if(steps.length){walkIn(dt);return;}
      const arc=pi*2*safeLine(elapsed/48);
      const a=bottom+arc,local=eyePoint(radius*Math.cos(a),0,height+radius*Math.sin(a));
      eye.drive(a-seat*increment,views?undefined:seat);
      cabin.visible=!views;cabin.position.copy(local);
      // Look across the Thames to the separate Westminster neighbourhood.
      const yaw=2.08+angle,tilt=-.14-.12*Math.sin(arc*.5);
      const at=new V(-Math.sin(yaw),tilt,-Math.cos(yaw)).add(local);
      g.feet.copy(local).add(site.root.position);g.feet.y-=1.34;
      if(!views)site.look(local,at);
      else site.look(eyePoint(17,114,137),local);
      if(elapsed>=48){
        cabin.visible=false;steps=back;returning=true;elapsed=offset=0;
        if(!site.history.flag90){site.history.flag90=1;site.save();site.chime();}
      }
    }
    // The lift ends at the west door of the double-deck skybridge. W / S
    // move along the lower gallery. Keep a clear walking line between rails.
    let at=-22,stroll=0;
    function crossing(dt,input){
      const last=level===2,walk=level===1;
      const r=walk?1:safeLine((last?1:0)+(last?-1:1)*elapsed/13);
      if(walk&&!paused){
        if(input.fly){stroll=0;returning=false;}
        at=clamp(at+(input.fly||stroll)*dt*rate*4.15,-22,22);
        if(at>=21.99){
          if(!site.history.flag90){
            site.history.flag90=1;site.win('走过双子塔空中连廊',4);
          }
          if(stroll>0)stroll=0;
        }
        if(stroll<0&&at<=-21.99){stroll=0;if(returning){level=2;elapsed=0;}}
      }
      const x=walk?at:(origin.x-p.x)*(1-r)-22*r;
      const z=(origin.z-p.z)*(1-r)+6.4*r-6.4*safeLine((r-.983)/.017);
      const local=new V(x,(origin.y+1.6)*(1-r)+171.6*r,z);
      cabin.visible=!walk&&r<.989;cabin.position.copy(local);
      g.feet.copy(site.root.position).add(local);g.feet.y-=1.6;
      if(!views){
        const yaw=angle+(walk?-1.27:pi);
        site.look(local,local.clone().add(new V(-Math.sin(yaw),walk?-.045:-.23,-Math.cos(yaw))));
      }else site.look(new V(x+53,local.y+24,z+101),local);
      if(!walk&&elapsed>=13){
        if(last){release();site.notify('已返回西塔入口');}
        else{level=1;elapsed=0;site.notify('W / S 沿连廊步行 · A / D 转头 · 3 横穿，4 下楼');}
      }
    }
    const platforms=dubai?[0,452,555]:[0,57,115,276],widths=dubai?[0,27,27]:[0,38,23.5,9.4];
    const duration=dubai?[22,8,26]:[6,6,12,19];
    function ascend(){
      const r=safeLine(elapsed/duration[level]),k=level+1;
      const prev=platforms[level],up=k===platforms.length?0:k;
      const y=prev+(platforms[up]-prev)*r;
      const u=level===0?1-r:up===0?r:0;
      const z=widths[level]+(widths[up]-widths[level])*r+(origin.z-p.z)*u;
      const x=(origin.x-p.x)*u;
      const v=new V(x,y+1.6+(dubai?.83:2.5)*(1-u)+origin.y*u,z+2.6*(1-u));
      cabin.visible=true;cabin.position.copy(v);
      g.feet.copy(v).add(site.root.position);g.feet.y-=1.6;
      const yaw=pi+angle;
      if(!views)site.look(v,new V(x-Math.sin(yaw)*86,v.y-8-y*.31,v.z-Math.cos(yaw)*86));
      else site.look(new V(v.x+84,v.y+31,v.z+114),v);
      if(elapsed>=duration[level]+4.5){
        if(++level===platforms.length){
          release();site.notify('观景结束 · 已回到塔下');
          if(!site.history.flag90){site.history.flag90=1;site.save();site.chime();}
        }
        elapsed=0;
      }
    }
    function tick(dt,input){
      ring.visible=!active;
      if(!active)return false;
      if(g.mode!=='walk'){release();return false;}
      if(paused)dt=0;
      elapsed+=dt*(steps.length?1:rate);
      angle-=(input.turn||0)*dt*1.4;
      if(eye)circle(dt);else if(twins)crossing(dt,input);else ascend();
      return true;
    }
    function hud(){
      const entry=steps.length>0;
      if(twins&&level===1){
        return {title:'双子塔 · 空中连廊',value:Math.round(at+22)+' / 44 米',ratio:(at+22)/44,
          tip:'W / S 步行 · A / D 环视 · 从西塔下楼',
          actions:[paused?'继续':'暂停',views?'第一人称':'看全景',rate+'×',stroll?'停止':at>=21.9?'回到西塔':'走向东塔','下楼','结束观景']};
      }
      return {title:eye?entry?'登舱平台':'伦敦眼 · 环游':p.name+' · 升降梯',
        value:Math.round(site.here().y)+' m',ratio:entry?null:eye?elapsed/48:twins?elapsed/13:(level+elapsed/(duration[level]+4.5))/platforms.length,
        tip:entry?returning?'沿台阶返回河岸':'沿台阶前往座舱':'A / D 环视 · 1 切换视角 · 2 调速',
        actions:[paused?'继续':'暂停',entry?null:views?'第一人称':'看全景',entry?null:rate+'×',null,null,'结束观景']};
    }
    function act(i){
      if(twins&&level===1&&(i===3||i===4)){
        paused=false;
        returning=i===4;
        if(returning)stroll=-1;
        else stroll=stroll?0:at>=21.9?-1:1;
        return;
      }
      if(i===0)paused=!paused;
      if(i===5)release();
      if(i===1)views=1-views;
      if(i===2)rate=rate===4?1:rate*2;
    }
    return {tick,hud,act,start,release,close,anchor,eye,
      get active(){return active;},get origin(){return active?origin:null;}};
  }
  return {eyePoint,eyeFloor,eyeLocal,observationAccess:access,boarding,
    skyStructure:key=>key==='CDG'?{iron}:key==='LHR'?{wheel}:key==='KUL'?{tower:petronas}:key==='DXB'?{tower:burj}:{}};
})());
