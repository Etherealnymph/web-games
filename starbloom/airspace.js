'use strict';
// Project the original static meshes into a conservative height field once, on
// entering their airspace. Ground collision tests alone miss roofs and gantries.
Object.assign(SB,(()=>{
  const {T,V,clamp,earthGeo:G}=SB;
  function skyline(map,p){
    const unit=1.5,w=Math.ceil(2*p.rx/unit)+2,h=Math.ceil((p.north+p.south)/unit)+2;
    // Do not allocate a second terrain-sized array for lakes and large
    // landmarks. Store 96 m blocks only where there is an actual obstacle.
    const stride=Math.ceil(w/64),pages=new Array(stride*Math.ceil(h/64));
    function block(x,z,create){
      const k=(z>>6)*stride+(x>>6);
      let a=pages[k];
      if(!a&&create)a=pages[k]={grid:new Float32Array(4096),decks:new Uint32Array(4096)};
      return a;
    }
    // A column can contain the road, a viaduct, then several crossbeams.
    // Record horizontal surfaces from y=2 to 18 in half-metre bands, so
    // a chase camera can find the first ceiling *above* its current deck.
    const col=x=>Math.floor((x+p.rx)/unit)+1,row=z=>Math.floor((z+p.north)/unit)+1;
    const inv=new T.Matrix4(),world=new T.Matrix4(),matrix=new T.Matrix4();
    const box=new T.Box3(),a=new V(),b=new V(),c=new V();
    const put=(x,z,right,bottom,y,low)=>{
      const bit=low>=2&&low<18&&y-low<.72?1<<(Math.floor(low*2)-4):0;
      if(y<.32||y>(p.monument?950:660))return;
      const x0=Math.max(0,col(x)),x1=Math.min(w-1,col(right));
      const z0=Math.max(0,row(z)),z1=Math.min(h-1,row(bottom));
      for(let iz=z0;iz<=z1;iz++)for(let ix=x0;ix<=x1;){
        const {grid,decks}=block(ix,iz,true);
        const end=Math.min(x1+1,(ix|63)+1);
        for(let k=(iz&63)*64+(ix&63);ix<end;k++,ix++){
          if(grid[k]<y)grid[k]=y;
          if(bit)decks[k]|=bit;
        }
      }
    };
    for(const {x,y,z,s,name} of map.district?.grove||[]){
      const h=name==='pine'?6.33:name==='canopy'?5.97:3.99;
      put(x-1.89*s,z-1.89*s,x+1.89*s,z+1.89*s,y+h*s,y);
    }
    const packed=p.campus?.clearance,ceiling=new Map();
    function surveyed(k){
      if(!packed?.[k])return;
      if(ceiling.has(k))return ceiling.get(k);
      const bytes=SB.unzipSurvey(packed[k]);
      if(ceiling.size===96)ceiling.delete(ceiling.keys().next().value);
      ceiling.set(k,bytes);
      return bytes;
    }
    map.scene.updateWorldMatrix(true,true);
    inv.copy(map.scene.matrixWorld).invert();
    function project(o){
      const geom=o.geometry,attr=geom?.attributes?.position;
      if(o.userData.cityShell||o.userData.cloud||!o.isMesh||!attr||geom.type==='TorusGeometry'||o.material?.side===T.BackSide)return;
      // The player's boat and wake depart with them. Baking either into the
      // static roof grid would displace every vertical water take-off.
      if(map.boat)for(let a=o;a&&a!==map.scene;a=a.parent)if(a===map.boat||a===map.wake)return;
      if(!geom.boundingBox)geom.computeBoundingBox();
      world.multiplyMatrices(inv,o.matrixWorld);
      if(o.isInstancedMesh){
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,matrix);
          box.copy(geom.boundingBox).applyMatrix4(matrix.premultiply(world));
          put(box.min.x,box.min.z,box.max.x,box.max.z,box.max.y,box.min.y);
        }
        return;
      }
      box.copy(geom.boundingBox).applyMatrix4(world);
      if(box.max.y<.32||box.min.y>(p.monument?950:450))return;
      const idx=geom.index?.array,n=idx?idx.length:attr.count;
      for(let i=0;i+2<n;i+=3){
        a.fromBufferAttribute(attr,idx?idx[i]:i).applyMatrix4(world);
        b.fromBufferAttribute(attr,idx?idx[i+1]:i+1).applyMatrix4(world);
        c.fromBufferAttribute(attr,idx?idx[i+2]:i+2).applyMatrix4(world);
        const top=Math.max(a.y,b.y,c.y);
        if(top<.32)continue;
        put(Math.min(a.x,b.x,c.x),Math.min(a.z,b.z,c.z),Math.max(a.x,b.x,c.x),Math.max(a.z,b.z,c.z),top,Math.min(a.y,b.y,c.y));
      }
    }
    // Register the original static batches without rasterising millions of
    // triangles on first boarding. A query pays only for the batches near
    // its flight path. A batch straddling blocks is still drawn just once.
    const waiting=map.native&&new Map();
    if(map.native){
      const {cells,trees,east,north,height,world,root}=map.native;
      // Campus polygons can be culled or unloaded when a pilot turns.
      // Project permanent meshes regardless of the current camera. Tree
      // crowns have a persistent footprint even outside their draw radius.
      for(const {mesh,x,z,r} of cells){
        if(mesh.userData.group==='rail'||mesh.geometry.isInstancedBufferGeometry)continue;
        const u=east(x,z),v=north(x,z);
        const l=Math.max(0,col(u-r))>>6,s=Math.min(w-1,col(u+r))>>6;
        const t=Math.max(0,row(v-r))>>6,b=Math.min(h-1,row(v+r))>>6;
        const job={mesh};
        for(let j=t;j<=b;j++)for(let i=l;i<=s;i++){
          const k=j*stride+i;
          if(!waiting.has(k))waiting.set(k,[]);
          waiting.get(k).push(job);
        }
      }
      for(const m of map.scene.children)if(m!==root)m.traverseVisible(project);
      for(const {x,z,h,w,base} of trees){
        if(!world.includes(x,z,1)||world.approach(x,z,5.9))continue;
        const u=east(x,z),v=north(x,z),y=height+(base||0),r=Math.max(.34,.28*h*w);
        put(u-r,v-r,u+r,v+r,y+h,y);
      }
    }else map.scene.traverseVisible(project);
    return (x,z,r,fromY)=>{
      const x0=Math.max(0,col(x-r)),x1=Math.min(w-1,col(x+r));
      const z0=Math.max(0,row(z-r)),z1=Math.min(h-1,row(z+r));
      let mask=0,high=0;
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;){
        const id=(j>>6)*stride+(i>>6),jobs=waiting?.get(id);
        if(jobs){
          waiting.delete(id);
          for(const job of jobs)if(job.mesh){project(job.mesh);job.mesh=null;}
        }
        const page=block(i,j,false),end=Math.min(x1+1,(i|63)+1);
        const part=packed&&surveyed(id);
        if(!page&&!part){i=end;continue;}
        for(let k=(j&63)*64+(i&63);i<end;k++,i++){
          if(page){mask|=page.decks[k];high=Math.max(high,page.grid[k]);}
          if(part){
            high=Math.max(high,(part[k]+256*part[k+4096])*.125);
            mask|=part[k+8192]|(part[k+12288]<<8)|(part[k+16384]<<16)|(part[k+20480]<<24);
          }
        }
      }
      if(fromY!=null){
        const start=Math.max(0,Math.ceil(2*fromY)-4);
        if(start>=32)return Infinity;
        mask&=-1<<start;
        return mask?2+(31-Math.clz32(mask&-mask))*.5:Infinity;
      }
      // Street meshes stream independently. Consult their full survey even
      // when a building is just outside the renderer's current tile cache.
      const house=map.district?.structure(x,z,r);
      if(house)high=Math.max(high,house.y-3+house.h+.28);
      return high;
    };
  }
  const runway=p=>({x:p.x-66,z:p.z,ground:.091,start:p.z+90,touch:p.z+62,stop:p.z-49});
  function overRunway(p,x,z,pad=0){
    return p?.kind==='air'&&Math.abs(x-p.x+66)<6.25-pad&&Math.abs(z-p.z)<103.5-pad;
  }
  function airway(active,nature,roads,railway){
    function height(x,z,r=2.95){
      x=G.wrap(x);
      let y=Math.max(0,nature.skyline(x,z,r),railway?.clearance(x,z,r)||0);
      for(const {map,p} of active.values()){
        if(Math.abs(x-p.x)>p.rx+r||z>p.z+p.south+r||z<p.z-p.north-r)continue;
        if(overRunway(p,x,z,0)&&r<13)continue;
        map.roofs??=skyline(map,p);
        y=Math.max(y,map.roofs(x-p.x,z-p.z,r));
      }
      return y;
    }
    function cameraRoof(base,eye){
      if(eye.y<base.y+2.21)return Infinity;
      let ceiling=Infinity;
      for(const {p,map} of active.values()){
        const x=G.wrap(base.x-p.x),z=base.z-p.z;
        if(Math.abs(x)>p.rx+9||z>p.south+9||z< -p.north-9)continue;
        map.roofs??=skyline(map,p);
        for(let j=0;j<=9;j++){
          const u=x+(eye.x-base.x)*j/9,v=z+(eye.z-base.z)*j/9;
          ceiling=Math.min(ceiling,map.roofs(u,v,.56,base.y+2.06));
        }
      }
      if(eye.y>4.48)for(let j=0;j<=4;j++){
        const x=base.x+(eye.x-base.x)*j/4,z=base.z+(eye.z-base.z)*j/4;
        if(SB.railNetwork().clearance(x,z,1.6,true))ceiling=Math.min(ceiling,5.75);
        for(const e of roads.nearby(x,z,7)){
          if(e.kind!=='highway')continue;
          const s=((x-e.a.x)*e.dx+(z-e.a.z)*e.dz)/e.length;
          if(Math.abs(s-27)<2||Math.abs(e.length-s-27)<2)ceiling=Math.min(ceiling,4.99);
        }
      }
      return ceiling>base.y+2.06?ceiling-.31:Infinity;
    }
    function pad(pos,range=24){
      let last=null;
      for(let i=0;i<=range*9;i++){
        const r=Math.sqrt(i)*range/Math.sqrt(range*9);
        const x=G.wrap(pos.x+r*Math.sin(i*2.4)),z=clamp(pos.z+r*Math.cos(i*2.4),-G.pole,G.pole);
        const y=height(x,z,4.42);
        // Measure headroom above the local surface. A clear hilltop can be
        // several metres above sea level, while a low bridge is still unsafe.
        const base=Math.max(0,nature.floor(x,z)),obstruction=Math.max(0,y-base);
        if(obstruction<.31)return {x,z,y,obstruction};
        if(!last||obstruction<last.obstruction)last={x,z,y,obstruction};
      }
      return last;
    }
    // Test the swept wingspan, not only the final position of a fast frame.
    function sweep(start,dx,dz,r){
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/Math.max(1.25,r*.7)));
      let top=0;
      for(let j=1;j<=n;j++)top=Math.max(top,height(start.x+dx*j/n,start.z+dz*j/n,r));
      return top;
    }
    const airports=G.places.filter(p=>p.kind==='air');
    function nearest(pos){
      let result=null,range=Infinity;
      for(const p of airports){
        const d=G.distance(pos,p);
        if(d<range){result=p;range=d;}
      }
      return result;
    }
    return {height,pad,sweep,nearest,cameraRoof};
  }
  return {airway,runway,overRunway};
})());
