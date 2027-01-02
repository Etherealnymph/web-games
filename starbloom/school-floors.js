'use strict';
// The No.1 school has real overlapping walkable decks. Match its original
// floor directory, seats and stair network to the current Earth district.
Object.assign(SB,(()=>{
  const {earthGeo:G}=SB;
  const norm=s=>s.toLowerCase().replace(/[ ·①②③④⑤⑥⑦\-]/g,'');
  function schoolFloors(p,n){
    const book=n.world.directory,visitor=n.world.visitor;
    if(!book||!visitor)return;
    const [cx,cz,angle]=p.campus.axis;
    const stops=new Map(),all=[];
    const position=q=>({x:p.x+n.east(q.x,q.z),z:p.z+n.north(q.x,q.z),y:q.y+n.height});
    const fromEarth=q=>({x:n.localX(q.x-p.x,q.z-p.z),z:n.localZ(q.x-p.x,q.z-p.z),y:q.y-n.height});
    let top=1;
    for(const t of book.targets){
      if(!t.available)continue;
      const name=t.site.name+' · '+t.name;
      const pt={...position(t),name,site:p,floorKey:t.key,level:t.k,space:t.type,number:t.number,
        note:t.site.name+' · '+t.k+' 层'+(t.room?' · 导览室号':''),yaw:-t.yaw-angle};
      if(t.room)pt.center=position(t.room.centre);
      pt.search=norm(name+' '+t.site.name+t.k+'层'+t.name);
      stops.set(t.key,pt);all.push(pt);top=Math.max(top,t.k);
    }
    function find(text){
      const q=norm(text.replace(/珠海(市第)?一中(学)?/g,''));
      return q?all.filter(d=>d.search.includes(q)):[];
    }
    function whenNear(feet,preferred){
      return book.locate(fromEarth(feet),.06,preferred);
    }
    function preview(feet){
      const zone=whenNear(feet);
      const target=zone?.mark||zone?.owner.targets[0];
      if(target)return {...feet,site:p,level:target.k,plan:true};
      return {...feet,site:p,level:1,plan:true};
    }
    function draw(c,view,level){
      const {x,z,k,w,h}=view;
      c.save();
      c.translate(w/2+(p.x-x)*k,h/2+(p.z-z)*k);c.scale(k,k);c.rotate(angle);c.translate(-cx,-cz);
      const local=fromEarth(view);
      const limit=Math.hypot(w,h)*.53/k;
      for(const L of book.areas.values()){
        if(L.k!==level)continue;
        for(const box of L.boxes){
          if(Math.abs(box.x-local.x)>limit+box.rx||Math.abs(box.z-local.z)>limit+box.rz)continue;
          const type=box.mark?.type;
          c.save();c.translate(box.x,box.z);c.rotate(box.angle);
          c.beginPath();c.rect(-box.w*.5,-box.d*.5,box.w,box.d);
          c.fillStyle=type==='room'?'#315977':type==='stair'?'#986636':
            type==='gate'?'#246d66':type?'#33576b':'#153447eb';
          c.fill();c.lineWidth=(type?1.1:1.75)/k;
          c.strokeStyle=type==='stair'?'#fcce89':type==='gate'?'#8aecbd':type?'#79aabc':'#92c6ce';
          c.stroke();
          if(type==='stair'&&k>4){
            c.beginPath();
            for(let i=1;i<6;i++){
              const z=box.d*(i/6-.5);c.moveTo(-box.w*.4,z);c.lineTo(box.w*.4,z);
            }
            c.lineWidth=1/k;c.stroke();
          }
          c.restore();
        }
      }
      for(const span of book.spans)if(span.k===level){
        for(const line of span.lines){
          c.beginPath();for(const pt of line)c.lineTo(pt.x,pt.z);
          c.strokeStyle='#6eacb3';c.lineWidth=2;c.stroke();
          c.strokeStyle='#235664';c.lineWidth=1.6;c.stroke();
        }
      }
      c.restore();
    }
    function labels(c,view,level,hits,selected,protectedBoxes){
      const {w,h,k}=view;
      c.save();c.font='700 12px "Segoe UI","Microsoft Yahei",sans-serif';
      c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
      for(const t of all){
        if(t.level!==level||selected===t||k<3&&t.number)continue;
        const q=t.center||t,x=w/2+(q.x-view.x)*k,y=h/2+(q.z-view.z)*k;
        if(x<2||x>w-2||y<2||y>h-2)continue;
        const kind=t.space;
        const name=t.number?String(t.number):kind==='stair'?'楼梯':kind==='gate'?'入口':
          kind==='bridge'?'连廊':kind==='wash'?'洗手间':book.pin(t.floorKey).name;
        const room=kind==='room',ink=kind==='gate'?'#67f4be':kind==='stair'?'#ffdb8a':room?'#d6f4fc':'#afdefb';
        if(!room||k<8){
          c.fillStyle=ink;c.beginPath();c.arc(x,y,room?2.4:4.1,0,Math.PI*2);c.fill();
          c.strokeStyle='#0b2838';c.lineWidth=1.1;c.stroke();
        }
        const tx=x,ty=y+(room&&k>7?0:13),r=c.measureText(name).width/2+3;
        if(k>=(room?4:2.6)&&!protectedBoxes.some(b=>tx+r>b.l&&tx-r<b.r&&ty+8>b.t&&ty-8<b.b)){
          protectedBoxes.push({p:t,l:tx-r,r:tx+r,t:ty-8,b:ty+8});
          c.strokeStyle='#0b2737';c.lineWidth=3;c.strokeText(name,tx,ty);
          c.fillStyle=ink;c.fillText(name,tx,ty);
        }
        hits.push({p:t,x,y});
      }
      c.restore();
    }
    function pick(q,level){
      const at=fromEarth(q);
      for(const L of book.areas.values()){
        if(L.k!==level)continue;
        for(const b of L.boxes){
          if(b.mark&&b.inside(at))return stops.get(b.mark.key);
        }
      }
    }
    return {stops,all,book,visitor,p,top,position,fromEarth,find,draw,labels,pick,preview,whenNear};
  }

  function schoolVisit(s){
    const {p,g}=s,map=g.local,guide=map.floors,{visitor:v,stops,book}=guide;
    const visited=new Set(s.history.rooms||[]),angle=p.campus.axis[2];
    const native=map.native,w=native.world;
    function sit(chair){
      if(g.route)g.cancel();
      if(!v.seated&&!chair&&v.closestSeat()==null&&v.nearestLoft())chair={loft:v.nearestLoft()};
      v.seat(chair);
      if(v.seated)s.steer(-v.seatYaw-angle,v.onBunk?-.43:-.1);
    }
    function release(){
      if(v.seated)sit();
    }
    function go(target){
      if(!target){s.notify('这一层没有相连的通道');return;}
      const q=stops.get(target.key)||{...guide.position(target),name:target.name,site:p};
      if(G.distance(q,g.feet)<.35&&Math.abs(q.y-g.feet.y)<.35){s.notify('已到达 '+q.name);return;}
      if(!g.strollTo(q))s.notify('请先走到一旁的过道，再选择楼梯');
      else s.notify('沿步道前往 '+q.name+' · 方向键接管');
    }
    function act(i){
      if(i===6){s.atlas(guide.preview(g.feet));return;}
      if(!v.active)return;
      if(i===3){sit();return;}
      if(i===4){v.lights=!v.lights;w.u.lights.value=v.lights?1:0;return;}
      release();
      if(i===0){
        if(g.route){g.cancel();return;}
        go(v.exitTarget()||v.nearest(v.L.site.entrances));return;
      }
      if(i===1||i===2)go(v.step(i===1?1:-1));
      if(i===5){
        if(v.nearestLoft())sit({loft:v.nearestLoft()});
        else go(v.nearest(v.L.stairs));
      }
    }
    function tick(dt,input){
      if(g.mode!=='walk'){
        if(v.active)v.leave();
        map.inBuilding=false;
        return false;
      }
      if(v.seated&&(input.turn||input.fly||g.route))release();
      if(v.seated){
        const a=guide.position(v.pos);
        s.cam.position.set(a.x,a.y,a.z);s.cam.updateMatrixWorld();
        return true;
      }
      const zone=guide.whenNear(g.feet,v.L);
      if(!zone){
        if(v.active)v.leave();
        map.inBuilding=false;return false;
      }
      const local=guide.fromEarth(g.feet);
      v.pos.set(local.x,local.y+1.61,local.z);
      if(!v.active){v.active=true;v.wing=v;v.lights=true;}
      if(zone.owner!==v.L)v.setLevel(zone.owner);
      v.update(zone.mark);map.inBuilding=true;
      if(v.room){
        const key=book.rooms.indexOf(v.room);
        if(key>=0&&!visited.has(key)){
          visited.add(key);s.history.rooms=Array.from(visited);s.save();
        }
      }
      return false;
    }
    function hud(){
      const L=v.L,stair=!!L.stairs.length;
      const label=v.here?.name||'楼内通道';
      return {title:L.site.name,value:L.k+' / '+L.site.n+' 层',color:'#a2ebdb',
        tip:g.route?.onFoot?'前往 '+g.route.name+' · '+G.metres(g.route.remaining):
          label+' · '+(v.seated?'移动可起身':v.room?'已到访 '+visited.size+' 间':'按 6 选择房间'),
        actions:[g.route?'停止步行':'步行出楼',L.k<L.site.n||L.gallery?'上楼':null,
          L.k>1||L.gallery?'下楼':null,v.seated?'起身':v.seats.length?'就座':null,
          v.lights?'关灯':'开灯',v.nearestLoft()?'上铺':stair?'找楼梯':null,'楼层图']};
    }
    function tap(x,y){
      if(!v.active||v.seated||!v.seats.length)return false;
      const target=v.tap(x,y);
      if(!target)return false;
      sit(target);return true;
    }
    function key(code,repeat){
      if(!v.active)return false;
      const i={PageUp:1,PageDown:2,KeyE:3,KeyB:4,KeyV:6,KeyM:6}[code];
      if(i==null){
        if(['KeyX','KeyF','KeyY'].includes(code)){
          if(!repeat)s.notify('按 I 沿通道出楼后再上车');return true;
        }
        return false;
      }
      if(!repeat)act(i);return true;
    }
    return {act,tick,release,dispose(){v.leave();map.inBuilding=false;},key,tap,hud,
      get active(){return v.active;},get seated(){return !!v.seated;},label:'楼层图',hall:v};
  }
  return {schoolFloors,schoolVisit};
})());
