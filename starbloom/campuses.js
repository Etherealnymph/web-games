'use strict';
// One plan drives the walkable meshes, lake/bridge collision, campus guide and atlas.
Object.assign(SB,(()=>{
  const {T,V,clamp}=SB;
  function campusPlan(c,p,k){
    const atlas=SB.campusChart(p);
    const {water,grass,roads,blocks,tour,surface}=atlas;
    function path(a){
      c.beginPath();
      for(let j=0;j<a.length;j+=2)c.lineTo(a[j],a[j+1]);
    }
    c.save();
    c.beginPath();c.moveTo(-p.rx,-p.north);c.lineTo(p.rx,-p.north);
    if(p.corner){c.lineTo(p.rx,p.corner.z);c.lineTo(p.corner.x,p.corner.z);c.lineTo(p.corner.x,p.south);}
    else c.lineTo(p.rx,p.south);
    c.lineTo(-p.rx,p.south);c.closePath();c.fillStyle='#36655a';c.fill();c.clip();
    for(const [sports,a] of grass){path(a);c.fillStyle=sports?'#73945d':'#287063';c.fill();}
    for(const a of water){path(a);c.fillStyle='#14799d';c.fill();}
    for(const [size,a] of roads){
      if(k<.28&&size<2)continue;
      path(a);c.strokeStyle=size<2?'#9cbaa376':'#9cbaa3c2';c.lineWidth=Math.max(size,.7/k);c.stroke();
    }
    if(surface){
      const [w,h,scale,x,z,blob]=surface;
      if(!atlas.floorplan){
        const tile=atlas.floorplan=document.createElement('canvas');
        tile.width=w;tile.height=h;
        const ctx=tile.getContext('2d'),img=ctx.createImageData(w,h),d=img.data,values=SB.unzipSurvey(blob);
        for(let j=0;j<values.length;j++){
          const value=values[j];
          if(!value)continue;
          const color=value>154?0xadc1baff:value>110?0x8caaa7ee:value===80?0xbda377ee:
            value===8?0x14799dff:value<22?0xacc6c6f0:0x3e7969ff;
          const i=j*4;
          d[i]=color>>>24;d[i+1]=color>>>16&255;d[i+2]=color>>>8&255;d[i+3]=color&255;
        }
        ctx.putImageData(img,0,0);
      }
      const [cx,cz,angle]=p.campus.axis;
      c.save();c.rotate(angle);c.drawImage(atlas.floorplan,x-cx,z-cz,w*scale,h*scale);c.restore();
    }
    for(const [h,a] of blocks){path(a);c.fillStyle=h>10?'#afc5c0':'#7e9995';c.fill();}
    c.beginPath();
    for(let j=0;j<tour.length;j+=3)c.lineTo(tour[j],tour[j+2]);
    c.strokeStyle='#ffca8d';c.lineWidth=1.25/k;c.stroke();c.restore();
  }

  // Native Ground is the shared authority for bridges, walkable doorways,
  // stair heights, trunks and fences. One compact chamfer distance field
  // allows a vehicle's full width to be tested without sampling every pixel.
  function* clearance(field){
    const {vals,w,h}=field,buffer=new Uint8Array(vals.length);
    for(const k of field.circles)if(k>=0&&vals[k]>=22)vals[k]=1;
    field.circles.clear();
    for(let z=0;z<h;z++){
      if(!(z%160))yield;
      for(let x=0,i=z*w;x<w;x++,i++)if(vals[i]>=22){
        let d=x?buffer[i-1]+3:255;
        if(z)d=Math.min(d,buffer[i-w]+3,x?buffer[i-w-1]+4:255,x<w-1?buffer[i-w+1]+4:255);
        buffer[i]=Math.min(254,d);
      }
    }
    for(let z=h-1;z>=0;z--){
      if(!(z%160))yield;
      for(let x=w-1,i=z*w+x;x>=0;x--,i--)if(buffer[i]){
        let d=buffer[i];if(x<w-1)d=Math.min(d,buffer[i+1]+3);
        if(z+1<h)d=Math.min(d,buffer[i+w]+3,x?buffer[i+w-1]+4:255,x<w-1?buffer[i+w+1]+4:255);
        buffer[i]=d;
      }
    }
    return buffer;
  }

  // Build the route cost map only on the first navigation request. Work in
  // source coordinates so an oblique doorway is never rounded to two pixels.
  function districtGrid(p,native,dist,radius=2.52){
    const walk=radius<1;
    const {field:F,inside,east,north,lane,localX,localZ}=native;
    const unit=Math.max(1,Math.round(F.k*(walk?.66:1))),pitch=unit/F.k;
    const w=Math.ceil(F.w/unit)+2,h=Math.ceil(F.h/unit)+2;
    // Evaluate only cells visited by A*. The largest survey contains 26
    // million cells. Zero is unknown, 255 is a wall, 1–254 are costs.
    const cost=new Uint8Array(w*h);
    function sample(key){
      const j=Math.floor(key/w),i=key-j*w;
      if(i<1||j<1||i>=w-1||j>=h-1)return 255;
      const a=(i-.5)*pitch+F.x,b=(j-.5)*pitch+F.z;
      const x=east(a,b),z=north(a,b);
      if(!inside(x,z,1))return 255;
      const n=F.index(a,b);
      if(lane(x,z,3.72))return 10;
      if(n<0||dist[n]<radius*3*F.k+.33)return 255;
      const clear=dist[n]/(F.k*3),v=F.vals[n];
      if(F.terrain){
        const {height,stride}=F.terrain;
        const q=(Math.floor(n/F.w)>>1)*stride+((n%F.w)>>1),t=height[q];
        const limit=walk?12:4;
        if(Math.abs(height[q+1]-t)>limit||Math.abs(height[q-1]-t)>limit||
          Math.abs(height[q+stride]-t)>limit||Math.abs(height[q-stride]-t)>limit)return 255;
      }
      if(!walk&&F.samples){
        // A public stair can be traversed on foot. Test the signed height
        // field on both axles before allowing a road across a high terrace.
        const k=Math.round(F.k*2),y=F.samples[n];
        if(Math.abs(F.samples[n-k]-y)>42||Math.abs(F.samples[n+k]-y)>42||
          Math.abs(F.samples[n-F.w*k]-y)>42||Math.abs(F.samples[n+F.w*k]-y)>42)return 255;
      }
      const road=v>=155?10:v>=90?walk?10:15:v>66?18:walk?16:41;
      const width=walk?clear<.52?7:0:clear>=3.48?0:clear>=2.96?2:clear>=2.6?5:
        clear>=2.34?12:clear>=2.08?28:clear>=1.86?52:94;
      return road+width;
    }
    function read(key){
      if(key<0||key>=cost.length)return 0;
      const v=cost[key]||(cost[key]=sample(key));
      return v===255?0:v;
    }
    const cell=(x,z)=>Math.floor((localX(x,z)-F.x)/pitch+1)+w*Math.floor((localZ(x,z)-F.z)/pitch+1);
    function point(n){
      const x=(n%w-.5)*pitch+F.x,z=(Math.floor(n/w)-.5)*pitch+F.z;
      return {x:east(x,z),z:north(x,z)};
    }
    return {cell,w,h,cost,read,pitch,point};
  }

  // Meet the perimeter road at its own level. A fillet leaves the
  // cross street clear and narrows gradually into the campus driveway.
  function mouth(d){
    const t=Math.max(0,1-Math.max(0,d-5)/14);
    return 4.44+9*t*t;
  }
  function approachHeight(h,d){return .073+(h+.041)*Math.min(1,Math.max(0,d/19));}
  function apron(p,map){
    const b=new SB.models.Batch(),[ex,ez]=p.entry,d=p.campus.east?p.rx-ex:p.south-ez;
    // Cover the narrow gap between the survey and Earth's perimeter road.
    // Leave the source plaza and gates on the far side of the stop line.
    const y=map.native.height+.105;
    const throat=p.campus.school?17:0;
    const center=(d-19+throat)*.5,span=d-19-throat;
    b.box(0,y-.52,center,11.2,1.04,span+.1,0x555e64);
    if(p.campus.school){
      const end=new T.BufferGeometry();
      end.setAttribute('position',new T.Float32BufferAttribute([
        -2.62,.21,7.5,2.62,.21,7.5,-4.47,y,17.05,4.47,y,17.05],3));
      end.setIndex([0,2,1,1,2,3]);end.computeVertexNormals();b.add(end,0x555e64,0,0,0);
      for(let j=-4;j<=4;j++)b.box(j*.94,y+.015,21,.49,.016,3.25,0xe7e5cf);
    }
    if(p.id==='hust'){
      // The south entrance extends beyond the surveyed height field. Fill
      // this approach only. Raising the whole campus would bury its lakes.
      b.box(0,-.449,(d+51)/2,52,.91,d-57,0x8caa68);
    }
    const pos=[],indices=[];
    for(let j=0;j<=36;j++){
      const gap=19-j*.5,h=approachHeight(map.native.height,gap)-.009,z=d-gap;
      const width=mouth(gap)+.1;
      pos.push(-width,h,z,width,h,z);
      const i=j*2;
      if(j)indices.push(i-2,i,i-1,i-1,i,i+1);
    }
    const flare=new T.BufferGeometry();
    flare.setAttribute('position',new T.Float32BufferAttribute(pos,3));flare.setIndex(indices);flare.computeVertexNormals();
    b.add(flare,0x555e64,0,0,0);
    for(let j=-4;j<=4;j++)b.box(j*.91,y+.019,d-24,.44,.014,3.2,0xe7e5cf);
    for(const side of [-1,1]){
      b.box(side*4.36,y+.014,center,.135,.014,span,0xe7e5cf);
      b.box(side*5.12,y+.05,center,1.24,.09,span,0xb8b5ab);
      if(p.id==='hust'){
        const n=d-72;
        b.box(side*6.62,y+.025,53+n/2,1.76,.14,n,0xc5beaa);
        b.box(side*8.78,y-.081,53+n/2,2.56,.255,n,0x709650);
        for(let k=54;k<d-20;k+=3.12)b.box(side*6.02,y+.098,k,2.91,.008,.036,0x969083);
        for(let k=67;k<d-28;k+=25)b.box(side*8.79,y+.073,k,2.72,.115,2,0xb5b7ab);
      }
      for(let j=0;j<24;j++){
        const a=19-j*.56,b0=a-.56;
        const u=side*mouth(a),v=side*mouth(b0);
        b.line(u,approachHeight(map.native.height,a),d-a,v,approachHeight(map.native.height,b0),d-b0,.071,0xe7e5cf);
      }
      for(let k=36;k+29<d;k+=43){
        b.cyl(side*5.26,y+2.6,k,.083,.14,5.2,0x385257,8);
        b.box(side*4.75,y+5.13,k,1.27,.18,.4,0x4b6468);
        b.box(side*4.41,y+5,k,.52,.09,.32,0xffeacf);
      }
    }
    for(let z=7+throat;z+29<d;z+=9)b.box(0,y+.012,z,.13,.014,4,0xf2cf73);
    const road=new T.Mesh(b.geo(),new T.MeshLambertMaterial({vertexColors:true}));
    road.position.set(ex,0,ez);if(p.campus.east)road.rotation.y=Math.PI/2;
    map.scene.add(road);
    // Terrain under local parks must not be visible through the lake.
    const shape=new T.Shape();
    shape.moveTo(-p.rx+1,p.north-1);shape.lineTo(p.rx-1,p.north-1);
    if(p.corner){shape.lineTo(p.rx-1,1-p.corner.z);shape.lineTo(p.corner.x-1,1-p.corner.z);shape.lineTo(p.corner.x-1,1-p.south);}
    else shape.lineTo(p.rx-1,1-p.south);
    shape.lineTo(1-p.rx,1-p.south);shape.closePath();
    const plane=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshLambertMaterial({
      color:p.id==='zh1z'?0x729460:0x8ba169,side:T.DoubleSide}));
    plane.rotation.x=-Math.PI/2;
    plane.position.y=p.id==='hust'?-6.31:y-.29;
    map.scene.add(plane);
  }

  function* campusSections(p,scene,compact=SB.compact||false){
    const map=yield* SB.campusScene(p,scene,compact);
    let ready=false;
    try{
      const n=map.native,{height,localX,localZ,east,north,field:F,inside,lane}=n;
      if(n.world.directory)map.floors=SB.schoolFloors(p,n);
      const dist=yield* clearance(F),unit=F.k*3;
      apron(p,map);
      function floor(x,z,r=.28,fromY){
        const curb=p.campus.east?p.rx-x:p.south-z;
        if(curb<19&&lane(x,z,mouth(curb)+1))return approachHeight(height,curb);
        if(lane(x,z,4.44))return height+.114-(F.grid?Math.max(0,17-(z-p.entry[1]))*.006:0);
        if(lane(x,z,5.6)){
          const along=p.campus.east?x-p.entry[0]:z-p.entry[1];
          if(along>8)return r>.62?null:height+.2;
        }
        if(n.planted(x,z,r))return null;
        if(p.id==='hust'&&z-p.entry[1]>=53&&curb>=19&&lane(x,z,10.05)){
          if(r>.62)return null;
          return Math.abs(x-p.entry[0])<7.53?height+.201:height+.151;
        }
        if(!inside(x,z))return .055;
        const u=localX(x,z),v=localZ(x,z),k=F.index(u,v);
        if(k<0)return height+.01;
        if(F.grid&&r===.28&&Number.isFinite(fromY)){
          const y=F.grid.step(u,v,fromY-height,Math.max(1,Math.round(r*F.grid.res)),45);
          if(Number.isFinite(y))return height+y;
          if(fromY>.78&&F.level(u,v)<fromY-height-.48)return null;
        }
        if(dist[k]<r*unit+.29)return null;
        return height+F.level(u,v);
      }
      function onRoad(x,z,r=0){
        if(lane(x,z,4.43-r))return true;
        const i=F.index(localX(x,z),localZ(x,z));
        return i>=0&&F.vals[i]>=92&&dist[i]>=r*unit;
      }
      // Sample every crossed cell between waypoints. Fixed-distance
      // samples can straddle a corner of a wall or a single tree trunk.
      function crossing(a,b){
        const u=(localX(a.x,a.z)-F.x)*F.k+1e-8,v=(localZ(a.x,a.z)-F.z)*F.k+1e-8;
        const dx=(localX(b.x,b.z)-F.x)*F.k+1e-8-u,dz=(localZ(b.x,b.z)-F.z)*F.k+1e-8-v;
        const dt=dx?1/Math.abs(dx):Infinity,ds=dz?1/Math.abs(dz):Infinity;
        let tx=dx?(Math.floor(u)+(dx>0?1:0)-u)/dx:Infinity;
        let tz=dz?(Math.floor(v)+(dz>0?1:0)-v)/dz:Infinity;
        let old=floor(a.x,a.z,.28);
        if(old==null)return false;
        for(let t=0;t<1;){
          const end=Math.min(tx,tz,1),m=(t+end)*.5;
          const y=floor(a.x+(b.x-a.x)*m,a.z+(b.z-a.z)*m,.28);
          if(y==null||Math.abs(y-old)>.46)return false;
          old=y;
          if(tx<=end+1e-11)tx+=dt;
          if(tz<=end+1e-11)tz+=ds;
          t=end;
        }
        const y=floor(b.x,b.z,.28);
        return y!=null&&Math.abs(y-old)<.46;
      }
      const planner=r=>SB.streetRoute(p,{raster:()=>districtGrid(p,n,dist,r),onFoot:r<1,crossing},null,null,floor);
      const carPlanner=planner(p.campus.school?1.92:1.56),footPlanner=planner(.39);
      // In Zhuhai, different floors share the same x/z. Query the native
      // connected components and stair network rather than the roof plan.
      function walkTo(a,b){
        if(F.grid){
          const {grid,network}=F;
          const find=t=>{
            const u=t.x-p.x,v=t.z-p.z,x=localX(u,v),z=localZ(u,v);
            const y=Number.isFinite(t.y)?t.y-height:F.level(x,z);
            return grid.match({x,z,y},1,2.6,48);
          };
          const start=find(a),end=find(b);
          if(start&&end){
            const path=network.route(start,end);
            if(path?.length>1)return path.map(t=>({
              x:p.x+east(t.x,t.z),z:p.z+north(t.x,t.z),y:t.y+height
            }));
          }
        }
        return b.floorKey?null:footPlanner(a,b);
      }
      let last;
      function driveTo(a,b){
        if(last&&last.x===a.x&&last.z===a.z&&last.tx===b.x&&last.tz===b.z)return last.path;
        const path=carPlanner(a,b);
        if(path&&Math.hypot(path.at(-1).x-b.x,path.at(-1).z-b.z)>(b.building?4.2:13)){
          // Allow room to stop before the obstacle, with space on the
          // driver's side to step out. Use a real walk, including bridges.
          for(let i=path.length-1;i>=0;i--){
            const q=path[i];
            if(Math.hypot(q.x-b.x,q.z-b.z)>180&&i<path.length-1)break;
            if(floor(q.x-p.x,q.z-p.z,2.58)==null)continue;
            const walk=walkTo(q,b);
            if(!walk?.length)continue;
            const remaining=Math.hypot(walk.at(-1).x-b.x,walk.at(-1).z-b.z);
            if(remaining>(b.building?10:14.8))break;
            path.length=i+1;path.foot=walk;
            break;
          }
        }
        last={x:a.x,z:a.z,tx:b.x,tz:b.z,path};
        return path;
      }
      const campus={dist};
      if(F.grid)map.stepOnCampus=(feet,dx,dz)=>{
        const a=feet.x-p.x,b=feet.z-p.z;
        const u=localX(a,b),v=localZ(a,b);
        const t=F.grid.move({x:u,z:v,y:feet.y-height},localX(a+dx,b+dz)-u,localZ(a+dx,b+dz)-v);
        feet.set(p.x+east(t.x,t.z),t.y+height,p.z+north(t.x,t.z));
      };
      Object.assign(map,{floor,onRoad,driveTo,walkTo,campus,sidewalk:(x,z)=>!lane(x,z,4.4)&&F.at(localX(x,z),localZ(x,z))<155});
      ready=true;
      return map;
    }finally{if(!ready)map.dispose();}
  }
  return {campusSections,campusPlan};
})());
