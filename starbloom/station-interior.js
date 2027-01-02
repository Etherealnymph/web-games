'use strict';
// The forward port is z=0. Positive z runs into the station. A node has
// passages on the x axis. One plan drives the bulkheads, signs, deck diagram,
// camera limits, microgravity motion and guided route back to the spacecraft.
Object.assign(SB,(()=>{
  const {T,V,clamp,crewKit:K}=SB;
  const {kit,rim,panel,ink,edge,steel,pearl,cloth,mint,blue,gold,orange}=K;
  const pi=Math.PI,H=pi/2,sides=[-1,1],radius=1.43;
  function stationLayout(china){
    const z=china?2.18:3.4,end=china?17.13:46.55;
    const nodes=china?[{z,left:14.93,right:14.93,a:'问天实验舱',b:'梦天实验舱'}]:
      [{z,left:9.26,right:14.9,a:'哥伦布实验舱',b:'希望号实验舱'},
       {z:17.4,left:7.22,right:0,a:'宁静舱',b:''}];
    const modules=china?[[4.3,'天和 · 节点舱'],[9.3,'天和 · 生活区'],[end,'天和 · 工作区']]:
      [[6,'和谐号节点舱'],[14.3,'命运号实验舱'],[20.65,'团结号节点舱'],
       [27.55,'曙光号功能舱'],[34.9,'转运区'],[end,'星辰号服务舱']];
    const post=(name,task,x,z,look,desc)=>({name,task,x,z,look,desc});
    const stations=china?[
      post('问天实验舱','观测植物培养箱',10.46,z,pi,'新叶已展开，生长记录已保存'),
      post('梦天实验舱','记录流体实验',-11.5,z,0,'相机捕捉到漂浮的液滴'),
      post('天和核心舱','检查环境控制',0,7.54,H,'通风循环正常，舱内环境已记录'),
      post('对地观察窗','拍摄地球',0,14.31,0,'对地观测已记录')
    ]:[
      post('希望号实验舱','检查实验机柜',-11.37,z,0,'实验机柜状态已记录'),
      post('哥伦布实验舱','观测植物培养箱',6.48,z,pi,'已拍摄在轨幼苗'),
      post('命运号实验舱','记录流体实验',0,10.2,-H,'已记录液滴的聚合过程'),
      post('星辰号服务舱','检查环境控制',0,40.67,H,'通风循环正常，舱内环境已记录'),
      post('穹顶舱','拍摄地球',5.23,17.4,H,'对地观测已记录')
    ];
    const windowAt=stations.at(-1);
    windowAt.window=true;
    windowAt.centerX=windowAt.x;windowAt.centerZ=windowAt.z;
    windowAt.x-=Math.sin(windowAt.look)*.58;windowAt.z-=Math.cos(windowAt.look)*.58;
    for(const post of stations)if(!post.window){
      post.rackX=post.x+Math.sin(post.look)*.958;post.rackZ=post.z+Math.cos(post.look)*.958;
      post.x-=Math.sin(post.look)*.325;post.z-=Math.cos(post.look)*.325;
    }
    const home=post('返回飞船','返回驾驶舱',0,.31,pi,'');
    function bay(p){
      if(Math.abs(p.x)<.735)return null;
      return nodes.find(n=>Math.abs(n.z-p.z)<.9);
    }
    function name(p){
      if(Math.hypot(windowAt.x-p.x,windowAt.z-p.z)<1.35)return windowAt.name;
      if(p.z<.8)return '对接通道';
      const n=bay(p);
      return n?(p.x>0?n.a:n.b):modules.find(([to])=>p.z<=to)?.[1]||modules.at(-1)[1];
    }
    function free(x,y,z){
      if(Math.abs(y)>.51||!Number.isFinite(x+y+z))return false;
      for(const p of stations)if(!p.window&&Math.abs(x-p.rackX)<.63&&Math.abs(z-p.rackZ)<.63)return false;
      if(Math.abs(x)<.735&&z>-.69&&z<end-.62)return z>.79||Math.hypot(x,y)<.575;
      return nodes.some(n=>Math.abs(z-n.z)<.73&&x<(n.left||1.4)-.63&&x>-(n.right||1.4)+.63);
    }
    function path(at,to){
      // Centre on the free axis of the current module before crossing
      // the node. A diagonal from beside a rack can cut through its corner.
      const pts=[],a=bay(at),b=bay(to);
      const waypoint=(x,z)=>{
        const from=pts.at(-1)||at;
        if(Math.hypot(from.x-x,from.z-z,from.y||0)>.001)pts.push(new V(x,0,z));
      };
      if(a)waypoint(at.x,a.z);else waypoint(0,at.z);
      if(a&&a!==b)waypoint(0,a.z);
      if(a!==b||!a)waypoint(0,b?b.z:to.z);
      if(b)waypoint(to.x,b.z);
      waypoint(to.x,to.z);
      if(!pts.length)pts.push(new V(to.x,0,to.z));
      return pts;
    }
    return {nodes,modules,z,end,stations,windowAt,home,name,path,free};
  }

  // View down through an open, glazed well. Nothing is painted on the
  // panes. The planet and ground lights seen here are the rotating Earth.
  function observation(parent,china,u,v){
    const {root,b,lit,finish}=kit(parent,china?'对地观察窗':'穹顶舱 · 七扇观察窗');
    root.position.set(u,0,v);
    const n=china?12:6;
    const pt=(i,r,y)=>[Math.sin(i*2*pi/n)*r,y,Math.cos(i*2*pi/n)*r];
    for(let i=0;i<n;i++){
      const a=pt(i,1.35,-.68),c=pt(i+1,1.35,-.68),d=pt(i,.718,-1.53),e=pt(i+1,.718,-1.53);
      b.line(...a,...c,.095,ink,8);b.line(...d,...e,.081,pearl,8);
      b.line(...pt(i,1.25,-.55),...pt(i+1,1.25,-.55),.032,gold,7);
      b.line(...a,...d,china?.038:.07,steel,8);
      b.ell(...d,.107,.101,.107,steel,14);
      b.ell(...a,.124,.117,.124,ink,12);
      b.ell(...pt(i,1.25,-.55),.047,.042,.047,gold,10);
      lit.ell(...pt(i,1.273,-.598),.037,.039,.037,mint,7);
      if(i%2===0)b.line(...pt(i,1.25,-.55),...a,.034,steel,6);
    }
    b.add(new T.RingGeometry(1.283,2.23,n,1),edge,0,-.793,0,-H);
    b.add(new T.TorusGeometry(.691,.018,6,48),ink,0,-1.52,0,H);
    return finish();
  }
  function stationInterior(parent,china,plan){
    const {root,b,lit,finish}=kit(parent,china?'天宫 · 舱内':'国际空间站 · 舱内');
    const {nodes,modules,z:node,end,stations,windowAt}=plan;
    const color=china?0x3278a2:0x3d566e;
    const floats=[],indicators=[];
    // Hatches are hollow rings, centred exactly on walkable passages.
    function seal(batch,lights,z,label,holder,turn=false,r=.99){
      batch.add(new T.RingGeometry(r,1.96,32),edge,0,0,z);
      rim(batch,0,0,z,r,.085,steel);
      rim(batch,0,0,z,r+.137,.046,pearl);
      for(let j=0;j<18;j++){
        const a=j*2*pi/18,x=Math.sin(a)*(r+.122),y=Math.cos(a)*(r+.122);
        batch.cyl(x,y,z,.036,.036,.126,ink,8,H);
      }
      for(const j of sides){
        lights.line(j*(r+.067),-.175,z,j*(r+.067),.175,z,.027,mint,7);
        batch.box((r+.165)*j,0,z,.187,.214,.285,gold);
      }
      if(!label)return;
      for(const s of sides){
        const tag=panel(holder,0,1.219,z+.118*s,1.25,.248,512,104,(c,w,h)=>{
          c.fillStyle=china?'#1d527b':'#1e334e';c.fillRect(0,0,w,h);
          c.fillStyle='#6df2d0';c.fillRect(0,0,12,h);
          c.fillStyle='#fff';c.font='bold 56px "Microsoft YaHei", sans-serif';c.textAlign='center';
          c.fillText(s>0?(turn?'节点舱':'前向通道'):label,w/2,71,w-31);
        });
        if(s<0)tag.mesh.rotation.y=pi;
      }
    }
    // Recessed lockers, rack doors, cable trays and continuous handrails.
    // Each open side of a hub is connected directly to its laboratory.
    function passage(holder,x,yaw,origin,start,limit,branch,side=0){
      const {root:block,b:q,lit:l,finish:finishBlock}=kit(holder,branch?'实验舱通道':'轴向通道');
      block.position.set(x,0,origin);block.rotation.y=yaw;
      const view=side===0&&china||side===1&&!china&&origin===windowAt.z;
      const well=view?(side?windowAt.centerX:windowAt.centerZ):-9;
      const count=Math.max(2,Math.round((limit-start)/1.59));
      for(let j=0;j<count;j++){
        const near=start+(limit-start)*j/count,far=start+(limit-start)*(j+1)/count,L=far-near;
        const z=(near+far)/2;
        q.box(0,radius+.09,z,2.95,.22,L+.005,pearl);
        if(near<well-1.31||far>well+1.31){
          const floor=(a,b)=>{
            if(b-a<.001)return;
            q.box(0,-radius-.135,(b+a)/2,2.99,.228,b-a+.008,edge);
            q.box(0,-radius+.008,(b+a)/2,1.978,.09,b-a,china?0x668799:0x8f9492);
            for(const i of sides)q.box(i*.819,-radius+.056,(b+a)/2,.038,.034,b-a,pearl);
          };
          floor(near,Math.min(far,well-1.31));floor(Math.max(near,well+1.31),far);
        }
        q.box(0,radius-.057,z,1.36,.127,L-.062,steel);
        q.box(0,radius-.137,z,.576,.068,L-.156,cloth);
        l.box(0,radius-.175,z,.431,.028,L-.245,0xf9f6de);
        for(const s of sides){
          if(!branch&&nodes.some(n=>(s>0?n.left:n.right)&&near<n.z+1.43&&far>n.z-1.43)){
            // Partial cutouts at the first and last panel of a cross passage.
            for(const n of nodes)if((s>0?n.left:n.right)&&near<n.z+1.43&&far>n.z-1.43){
              for(const [a,b] of [[near,n.z-1.43],[n.z+1.43,far]])if(b>a)
                q.box(s*radius,0,(a+b)/2,.28,2.96,b-a+.01,pearl);
            }
            continue;
          }
          q.box(s*(radius+.11),0,z,.25,2.97,L+.004,steel);
          for(const h of sides){
            q.box(s*1.225,h*1.174,z,.595,.593,L-.037,h>0?pearl:edge,0,0,pi/4);
            q.box(s*1.103,h*.949,z,.159,.148,L-.094,ink,0,0,pi/4);
            q.line(s*.937,h*.961,near,s*.937,h*.961,far,.031,h>0?gold:blue,8);
            q.line(s*.937,h*.961,z,s*1.098,h*1.121,z,.031,steel,6);
          }
          q.box(s*1.317,0,z,.187,1.88,L-.073,cloth);
          q.box(s*1.197,0,z,.065,1.746,L-.117,j%3===2?pearl:0xced8dc);
          q.box(s*1.145,0,z,.04,1.784,.037,steel);
          if((j+s+3)%3===1){
            for(let n=0;n<4;n++){
              const y=.593-n*.39;
              q.box(s*1.113,y,z,.069,.363,L-.159,0xb2bbc4);
              q.box(s*1.07,y,z,.05,.244,L-.245,edge);
              for(let i=0;i<5;i++)l.box(s*1.035,y+.038,z+.117*i-.358,.024,.05,.068,i===1?gold:i<4?mint:orange);
              q.box(s*1.03,y-.052,z-.07,.034,.023,.483,pearl);
            }
          }else{
            for(let k=0;k<3;k++)for(const d of sides){
              const v=z+d*(L*.25-.029),y=.556-.556*k;
              q.box(s*1.126,y,v,.08,.51,L*.5-.101,k===2&&j%3===1?0x719ab7:cloth);
              q.box(s*1.073,y+.095,v,.054,.036,.194,steel);
              q.box(s*1.056,y-.082,v,.024,.083,.183,k===1?color:steel);
              q.box(s*1.038,y-.084,v,.017,.024,.122,pearl);
            }
          }
          for(let i=0;i<3;i++){
            const u=s*(.559+.083*i),h=1.267-.046*i;
            q.line(u,h,near,u,h,far,.035,[steel,color,pearl][i],8);
            q.box(u,h-.015,z,.094,.097,.044,ink);
          }
          q.box(s*.876,-1.386,z,.049,.073,L-.103,gold);
        }
      }
      q.box(0,0,limit+.08,3.08,3.12,.19,pearl);
      q.cyl(0,0,limit-.028,.994,.994,.084,edge,32,H);
      q.cyl(0,0,limit-.105,.766,.766,.129,steel,32,H);
      rim(q,0,0,limit-.18,.531,.034,pearl);
      for(const s of sides)q.box(0,s*.212,limit-.194,.532,.059,.12,ink);
      l.box(0,.756,limit-.161,.357,.062,.048,mint);
      if(branch)seal(q,l,1.48,branch,block,true);
      finishBlock();
    }
    passage(root,0,0,0,-.91,end,null);
    b.add(new T.CylinderGeometry(.939,.939,2.44,32,1,true),steel,0,0,-2.07,H);
    for(const j of [-3.24,-2.55,-1.87,-1.16]){
      rim(b,0,0,j,.906,.061,ink);
      rim(lit,0,0,j+.068,.914,.017,mint);
    }
    b.cyl(0,0,-3.24,.98,.98,.074,pearl,32,H);
    rim(b,0,0,-3.17,.783,.056,ink);
    b.box(0,0,-3.152,.74,.091,.113,gold);
    for(const n of nodes){
      if(n.left)passage(root,0,H,n.z,1.39,n.left,n.a,1);
      if(n.right)passage(root,0,-H,n.z,1.39,n.right,n.b,-1);
    }
    seal(b,lit,-.294,'进站',root,false,.753);
    for(let i=0;i<modules.length-1;i++)seal(b,lit,modules[i][0],modules[i+1][1],root);
    observation(root,china,windowAt.centerX,windowAt.centerZ);
    // Physical experiment racks. Their readout and witness lamps change
    // when the visiting crew perform the operation at the rack.
    for(const [i,post] of stations.entries()){
      if(post.window)continue;
      const rack=kit(root,post.name+' · '+post.task);
      const {b:q,lit:l}=rack;
      rack.root.position.set(post.rackX,0,post.rackZ);
      rack.root.rotation.y=post.look+pi;
      q.box(0,.017,0,1.198,1.496,.16,edge);
      q.box(0,.11,.081,1.099,1.07,.073,ink);
      for(const s of sides)q.line(.563*s,-.45,.13,.563*s,.535,.13,.023,gold,8);
      const lab=post.task.includes('植物'),drop=post.task.includes('流体');
      if(lab){
        q.box(0,-.278,.204,.954,.223,.206,pearl);
        l.box(0,.39,.15,.856,.034,.11,0xd0ffb2);
        for(let j=0;j<6;j++){
          const x=j*.139-.342,h=.17+.091*Math.sin(j*4);
          q.line(x,-.211,.173,x,h,.184,.013,0x6caf5e,6);
          for(let k=0;k<3;k++)for(const s of sides){
            const y=h-k*.089;
            q.add(new T.SphereGeometry(1,9,6).scale(.062,.026,.042),k?0x78bf66:0xbbe846,x+.043*s,y,.184,0,0,s*.76);
          }
        }
      }else if(drop){
        for(let j=0;j<6;j++){
          const m=new T.Mesh(new T.SphereGeometry(.066+(j%3)*.019,16,12),new T.MeshPhongMaterial({
            color:0x61baff,emissive:0x1e5796,shininess:90,specular:0xffffff}));
          rack.root.add(m);floats.push({m,j});
        }
        for(const s of sides)l.box(s*.428,0,.13,.042,.679,.059,mint);
      }else{
        for(const d of sides){
          const u=.23*d;
          rim(q,u,0,.16,.204,.019,steel,14);
          q.cyl(u,0,.163,.062,.062,.056,pearl,8,H);
          for(let n=0;n<7;n++){
            const a=n*2*pi/7;
            q.box(u+.127*Math.cos(a),.127*Math.sin(a),.158,.146,.069,.015,steel,.4,0,a+.46);
          }
          l.box(u,-.312,.182,.33,.028,.049,mint);
        }
      }
      const sign=panel(rack.root,0,.557,.14,1.035,.194,512,96);
      const status=on=>sign.paint((c,w,h)=>{
        c.fillStyle=on?'#115753':'#203c58';c.fillRect(0,0,w,h);c.textAlign='center';
        c.fillStyle=on?'#8dffda':'#fff';c.font='bold 48px "Microsoft YaHei", sans-serif';
        c.fillText(on?'✓  '+post.task+' · 完成':post.task,w/2,63,w-32);
      });
      indicators.push({i,status,lit:null});
      for(let j=0;j<7;j++)q.box(.104*j-.318,-.555,.118,.077,.093,.063,j%3?steel:orange);
      rack.finish();
    }
    // A small onboard handrail and camera mast give scale at the node.
    for(const n of nodes)for(const s of sides){
      b.line(.71*s,.964,n.z-.89,.71*s,.964,n.z+.89,.026,blue,8);
      b.box(.71*s,1.19,n.z,.133,.405,.112,pearl);
    }
    const hatch=new T.Group();root.add(hatch);
    const plate=kit(hatch,'对接舱门');
    plate.b.cyl(0,0,-.252,.753,.753,.103,pearl,32,H);
    rim(plate.b,0,0,-.319,.58,.036,ink);
    plate.b.box(0,0,-.364,.559,.057,.072,orange);
    plate.finish();
    finish();
    return {root,update(t,done,open=1){
      hatch.position.x=1.911*open;hatch.visible=open<1;
      for(const q of indicators){
        const on=!!(done&(1<<q.i));
        if(on!==q.lit){q.status(on);q.lit=on;}
      }
      for(const {m,j} of floats)m.position.set(.304*Math.cos(t*.598+j*1.97),.241*Math.sin(t*.8+j*.95),.227+.066*Math.cos(.5*t+j));
    }};
  }
  return {stationLayout,stationInterior};
})());
