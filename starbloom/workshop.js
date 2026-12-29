'use strict';
// Keep player construction in the district, including when a route or a
// different activity is active. Unbuilt lots keep their original sampler.
Object.assign(SB,(()=>{
  const {T,V,clamp,models:{MW}}=SB;
  const names=['木箱','石墙','花树','街灯','凉亭','瞭望台'];
  const prices=[1,2,2,3,6,9],sizes=[1,1.1,.48,.36,1.6,1.4];
  function attachWorks(map,place,journey){
    const base=map.floor;
    let mesh,boxes=[];
    function draw(plots){
      map.roofs=map.cover||null;
      if(mesh){
        map.scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;
      }
      boxes=[];
      if(!plots?.length)return;
      const b=new MW.Batch();
      for(const [x,z,kind] of plots){
        const y=base(x,z,sizes[kind]);
        if(y==null)continue;
        const r=sizes[kind];
        boxes.push({x,z,r});
        function box(col,a,h,d,w,t,l){b.box(col,x+a,y+h,z+d,w,t,l);}
        if(kind===0){
          box(0xb97d4d,0,.96,0,1.89,1.92,1.89);
          for(const side of [-1,1])box(0x654738,side*.72,.99,0,.13,2.1,2.07);
        }else if(kind===1){
          for(let k=0;k<3;k++)for(const d of [-1,1]){
            box(k===1?0x9da8b3:0x8596a6,d*.535,k*.7+.35,0,1.05,.68,1.08);
          }
          box(0xbdc8c6,0,2.19,0,2.28,.21,1.31);
        }else if(kind===2)MW.tree(b,x,y,z,4.65,1.85,0xff94b7);
        else if(kind===3){
          b.pillar(0x324b56,x,y,z,.117,4.05,.78,8);
          b.pillar(0xffc65f,x,y+3.45,z,.49,.78,.7,8);
          b.pillar(0x365d65,x,y+4.21,z,.61,.47,.12,8);
        }else{
          const height=kind===5?8.1:3.15;
          for(const a of [-1,1])for(const d of [-1,1])box(0x9c4735,a*1.21,height*.5,d*1.21,.23,height,.23);
          if(kind===5)for(const h of [2.8,5.6]){
            box(0xd69652,0,h,0,3.2,.25,3.2);
            for(const side of [-1,1])box(0xbf6b34,0,h+.44,side*1.39,2.92,.16,.17);
          }
          box(0xd9b799,0,.16,0,3.55,.32,3.55);
          MW.roof(b,x,y+height,z,4,4,1.47,kind===4?0x487069:0xbd7e2f);
        }
      }
      if(b.p.length){mesh=b.build(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
        mesh.name='手作工坊';map.scene.add(mesh);}
    }
    map.floor=(x,z,r=.28)=>boxes.some(a=>Math.abs(x-a.x)<a.r+r&&Math.abs(z-a.z)<a.r+r)?null:base(x,z,r);
    map.works={draw};draw(journey[place.id]?.plots);
  }
  function sandbox(s){
    const {p,g,history:h}=s,works=g.local.works;
    let kind=0,view=false,angle=0,goal=p.precinct.classic?.first??0,spot=null,next=null,craft=false;
    const plots=h.plots||[],stops=g.stops;
    const stock=()=>h.stock??14;
    const move=s.ring(0xaaffda,0,0,0,1.3);
    const cues=stops.map((a,i)=>{
      const location=g.findPoint(p.x+a.x,p.z+a.z);
      const q=location?location.sub(s.root.position):new V(a.x,0,a.z);
      const o=s.group(q.x,q.y+2.6,q.z);
      const gem=s.box(0xffd070,0,0,0,.63,.63,.63,o,true);gem.rotation.z=.785;
      const frame=s.ring(0xffdc8b,0,0,0,.87,o,false);
      return {i,q,o,frame,a};
    });
    function safe(x,z,r){
      const y=g.above(p.x+x,p.z+z);
      if(y==null||Math.abs(x)>p.rx-9||z<9-p.north||z>p.south-9)return false;
      // Keep the incoming highway, city axis and landmark entrances open.
      if(Math.abs(x-p.entry[0])<r+4.6&&z>p.entry[1]-4||g.local.floor(x,z,r+.62)==null)return false;
      if(cues.some(o=>Math.hypot(o.q.x-x,o.q.z-z)<r+2.4))return false;
      for(const a of [-1,1])for(const b of [-1,1]){
        const v=g.local.floor(x+a*r,z+b*r,.1);
        if(v==null||Math.abs(y-v)>.42)return false;
      }
      return true;
    }
    function candidate(){
      const q=s.here(),r=sizes[kind];
      for(const a of [0,.31,-.31,.68,-.68,1.04,-1.04,1.4,-1.4])for(const d of [5,7,9]){
        const x=Math.round(q.x-Math.sin(g.bearing+a)*d),z=Math.round(q.z-Math.cos(g.bearing+a)*d);
        if(safe(x,z,r))return [x,z,kind];
      }
    }
    function improve(){
      const at=candidate();
      if(!at){s.notify('请面向开阔、平坦的空地');return;}
      if(plots.length>=32){s.notify('已建造 32 件 · 回收后可继续建设');return;}
      if(stock()<prices[kind]){s.notify('材料不足 · 走近金色地标收集');return;}
      plots.push(at);h.stock=stock()-prices[kind];h.plots=plots;
      works.draw(plots);s.save();craft=true;
      if(plots.length===5&&!h.medals){h.medals=1;s.win('工坊 · 首次建成五件设施',5);}
      else{s.chime();s.notify(names[kind]+'已建成');}
    }
    function remove(i){
      if(i<0||i>=plots.length)return;
      const [x,z,id]=plots[i];
      if(s.dist(x,z)>20){s.notify('靠近要拆除的设施，点击或回收最近一件');return;}
      plots.splice(i,1);h.stock=stock()+prices[id];h.plots=plots;s.save();
      works.draw(plots);s.notify('已回收'+names[id]+' · 材料 +'+prices[id]);
    }
    function act(i){
      if(i===0){craft=true;improve();}
      if(i===1){kind=(kind+1)%names.length;craft=true;}
      if(i===2){
        if(!plots.length){s.notify('附近还没有你建造的设施');return;}
        let best=-1,d=Infinity;
        plots.forEach(([x,z],j)=>{const a=s.dist(x,z);if(a<d){d=a;best=j;}});
        remove(best);
      }
      if(i===3){g.halt();view=!view;angle=0;}
      if(i===4)goal=(goal+1)%cues.length;
      if(i===5){
        const a=cues[goal];
        const dest={site:p,x:a.q.x+p.x,z:a.q.z+p.z,name:a.a.name};
        view=false;
        if(g.go(dest,'road',g.bearing)){s.steer(0);g.autopilot();}
        else s.notify('请从街巷步行靠近 '+a.a.name);
      }
      if(i===6)craft=!craft;
    }
    function count(){return cues.filter(a=>h['flag'+a.i]).length;}
    let climbing=false;
    function tick(dt,input){
      const q=s.here();
      climbing=p.id==='japan'&&!h.flag900&&g.mode==='walk'&&Math.abs(q.x)<13&&q.z>=-13&&q.z<126;
      if(climbing&&q.y>43&&Math.hypot(q.x,q.z)<11){
        h.flag900=1;h.stock=stock()+12;climbing=false;
        s.save();s.chime();s.notify('登上富士山 · 剑峰纪念章　材料 +12',3800);
      }
      for(const {a,q:pos,o,i,frame} of cues){
        if(!h['flag'+i]&&q.distanceTo(pos)<(p.precinct.native?11:7)){
          h['flag'+i]=1;h.stock=stock()+4;s.save();
          if(goal===i)goal=(i+1)%cues.length;
          if(count()===cues.length)s.win(p.name+' · 地标已集齐',count()*100);
          else{s.chime();s.notify(a.name+' · 材料 +4');}
        }
        o.visible=!h['flag'+i]&&q.distanceTo(pos)<126;
        if(o.visible){o.position.y=pos.y+2.5+.26*Math.sin(s.time*2+i);frame.quaternion.copy(s.cam.quaternion);}
      }
      move.visible=craft;
      if(craft&&(!next||s.time>next)){
        spot=candidate();next=s.time+.16;
        if(spot){move.position.set(spot[0],s.floor(spot[0],spot[1])+.18,spot[1]);move.scale.setScalar(sizes[kind]+.22);}
      }
      if(!spot)move.visible=false;
      if(view){
        angle+=dt*(.083+input.turn*.42);
        const d=clamp(168+input.fly*65,80,249);
        const q=p.precinct.native||p.precinct.classic?s.here():new V(0,0,0);
        s.look(new V(q.x+Math.sin(angle)*d,182,q.z+Math.cos(angle)*d),q);
      }
    }
    function hud(){
      const a=cues[goal],dist=Math.round(s.dist(a.q.x,a.q.z));
      return {title:p.name+(p.id==='japan'&&h.flag900?' · 已登顶':' · 工坊'),value:'材料 '+stock(),ratio:count()/cues.length,
        tip:climbing?'沿石灯步道登顶　'+Math.round(s.dist(0,4))+' m\n徒步到火山口，获得 12 份材料':'地标 '+count()+' / '+cues.length+'　'+a.a.name+' '+dist+' m\n'+names[kind]+' −'+prices[kind]+'　已建 '+plots.length+' / 32',
        actions:['建'+names[kind],'换材料','回收',view?'平视':'俯瞰','换地标','前往',craft?'收起预览':'预览']};
    }
    return {act,tick,hud,get state(){return {plots,kind,stock:stock(),count:count(),spot};},
      get goal(){
        const a=cues[goal];
        if(climbing)return {x:0,z:4,name:'富士山顶'};
        return a&&!h['flag'+goal]?{x:a.q.x,z:a.q.z,name:a.a.name}:null;
      },
      get busy(){return view;},release(){view=false;},
      key(code,repeat){
        if(code!=='KeyB')return false;
        if(!repeat)act(0);return true;
      },tap(u,v){
        if(!craft)return false;
        const q=s.ground(u,v);if(!q)return false;
        const i=plots.findIndex(([x,z,k])=>Math.hypot(x-q.x,z-q.z)<sizes[k]+.62);
        if(i>=0){remove(i);return true;}
        return false;
      }};
  }
  SB.siteGames.sandbox=sandbox;
  return {attachWorks};
})());
