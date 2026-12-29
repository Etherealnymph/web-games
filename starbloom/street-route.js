'use strict';
// Fine-scale routing inside the actual Mini World footprints. Rasterise once,
// on demand. Keep a car's clearance on each side of obstacles. Invisible
// properties, high roofs and lamps above the lane do not close a street.
SB.streetRoute=(()=>{
  const {earthGeo:G,MiniSurvey:{widths}}=SB;
  function raster(p,map,columns,props,extras){
    const [ax,az]=p.precinct?.origin||[0,0];
    const pitch=p.monument?Math.max(1.36,Math.max(2*p.rx,p.north+p.south)/2048):
      p.id==='tokyo'||p.id==='washington'?2:1.5;
    const w=Math.ceil(2*p.rx/pitch)+2,h=Math.ceil((p.north+p.south)/pitch)+2;
    const paper=document.createElement('canvas');paper.width=w;paper.height=h;
    const c=paper.getContext('2d',{alpha:false,willReadFrequently:true});
    c.fillStyle='#8c8c8c';c.fillRect(0,0,w,h);
    const X=p.rx+pitch,Z=p.north+pitch;
    c.scale(1/pitch,1/pitch);c.translate(X-ax,Z-az);
    c.lineCap=c.lineJoin='round';
    function path(f,closed){
      c.beginPath();
      for(const ring of f.rings){
        c.moveTo(ring[0],ring[1]);
        for(let i=2;i<ring.length;i+=2)c.lineTo(ring[i],ring[i+1]);
        if(closed)c.closePath();
      }
    }
    c.fillStyle=c.strokeStyle='black';c.lineWidth=3.2;
    for(const f of map.features)if(f.kind==='water'||f.kind==='stream'){
      path(f,f.kind==='water');
      if(f.kind==='water'){c.fill('evenodd');c.stroke();}
      else {c.lineWidth=9;c.stroke();c.lineWidth=3.2;}
    }
    for(const f of map.features)if(widths[f.kind]&&f.kind!=='stream'){
      if(p.monument&&f.kind==='rail')continue;
      path(f,false);
      c.strokeStyle=f.kind==='path'?'#b3b3b3':'#fff';
      c.lineWidth=Math.max(1.5,widths[f.kind]-1);c.stroke();
    }
    if(p.monument){
      // The access lanes and the raised deck are navigable above water.
      c.strokeStyle='#fff';c.lineWidth=7;
      for(const [x,z,u,v] of p.accessLanes??=SB.sightLanes(p)){
        c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke();
      }
      if(p.monument.key==='SYD')SB.harbourPath(c,12);
      if(p.monument.key==='PARK'){
        c.strokeStyle='black';c.lineWidth=16;
        c.beginPath();c.moveTo(204.5,865.5);c.lineTo(366.5,916);c.stroke();
      }
    }
    c.fillStyle=c.strokeStyle='black';c.lineWidth=4.64;
    for(const f of map.houses)if(!f.hidden){path(f,true);c.fill('evenodd');c.stroke();}
    c.translate(ax,az);
    function block(x,z,a,d,pad=2.26){
      c.fillRect(x-a-pad,z-d-pad,2*(a+pad),2*(d+pad));
    }
    for(const [x,z,bits] of columns)if(bits&7)block(x+.5,z+.5,.5,.5);
    for(const list of props.values())for(const {x,z,w,d} of list)block(x,z,w,d);
    for(const [,x,z,,d,gate] of p.precinct?.halls||[])if(!gate)
      for(const side of [-1,1])block(x,z+side*(d/2+5),3.49,4.9);
    for(const [x,z,w,d] of extras)block(x,z,w,d);
    const a=c.getImageData(0,0,w,h).data;
    const cost=new Uint8Array(w*h);
    for(let i=0;i<cost.length;i++){
      const v=a[i*4];
      cost[i]=v<67?0:v>203?10:v>154?p.monument?38:14:p.monument?84:21;
    }
    paper.width=paper.height=1;
    const cell=(x,z)=>Math.floor((x+X)/pitch)+Math.floor((z+Z)/pitch)*w;
    const point=k=>({x:(k%w+.5)*pitch-X,z:(Math.floor(k/w)+.5)*pitch-Z});
    return {w,h,cost,cell,point,pitch};
  }
  function router(p,map,columns,props,floor,extras=[]){
    let grid,tree;
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
    const local=a=>({x:a.x-p.x,z:a.z-p.z});
    const global=a=>({x:a.x+p.x,z:a.z+p.z});
    function clear(a,b,pad){
      const n=Math.max(1,Math.ceil(distance(a,b)/.53));
      let last;
      for(let k=0;k<=n;k++){
        const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n;
        const y=floor(x,z,pad);
        if(y==null||p.monument&&Math.abs(y-last)>.4)return false;
        last=y;
      }
      return true;
    }
    // A reusable flood from the entrance handles walled gardens. A greedy
    // search alone can keep revisiting the wrong side of the same wall.
    function fallback(start,goal,seeds){
      const {w,h,cost,pitch}=grid,moves=[1,w,-1,-w];
      if(!tree||tree.start!==start){
        const back=new Uint8Array(cost.length),q=new Int32Array(131072);
        let head=0,tail=0;
        for(const k of seeds){back[k]=5;q[tail++]=k;}
        while(head<tail){
          const i=q[head++&131071];
          if(i<w*2||i>(h-2)*w||i%w<2||i%w>w-3)continue;
          for(let j=0;j<4;j++){
            const n=i+moves[j];
            if(cost[n]&&!back[n]){back[n]=j+1;q[tail++&131071]=n;}
          }
        }
        tree={start,back};
      }
      const {back}=tree,n=Math.ceil(160/pitch);
      let end,best=Infinity;
      for(let v=-n;v<=n;v++)for(let u=-n;u<=n;u++){
        const k=goal+v*w+u,d=u*u+v*v;
        if(back[k]&&d<best){end=k;best=d;}
      }
      const line=[];
      for(let k=end;k!=null&&back[k];k-=moves[back[k]-1]){
        line.push(grid.point(k));
        if(back[k]===5)break;
      }
      return line;
    }
    function plan(from,to){
      const a=local(from),b=local(to);
      if(distance(a,b)<.13)return [from,to];
      if(distance(a,b)<258&&clear(a,b,2.34))return [from,to];
      grid??=map?.raster?map.raster():raster(p,map,columns,props,extras);
      const {w,h,cost,point,cell,pitch}=grid;
      const start=cell(a.x,a.z),goal=cell(b.x,b.z);
      const zEnd=Math.floor(goal/w),xEnd=goal%w;
      const dist=i=>Math.hypot(i%w-xEnd,Math.floor(i/w)-zEnd);
      const moves=[1,-1,w,-w,w+1,w-1,1-w,-w-1],open=[];
      const scores=new Map(),prev=new Map();
      const bias=p.monument||p.campus?14:25.5;
      let end=null,best=Infinity,cap=p.monument?86200:37500;
      function put(i,parent,d){
        const old=scores.get(i);
        if(d>=old)return;
        scores.set(i,d);prev.set(i,parent);
        const item={i,d,f:d+dist(i)*bias};
        let j=open.length;
        while(j&&open[(j-1)>>1].f>item.f){open[j]=open[(j-1)>>1];j=(j-1)>>1;}
        open[j]=item;
      }
      function pop(){
        const next=open[0],tail=open.pop();
        if(open.length){
          let i=0;
          while(i*2+1<open.length){
            let j=i*2+1;
            if(j+1<open.length&&open[j+1].f<open[j].f)j++;
            if(open[j].f>tail.f)break;
            open[i]=open[j];i=j;
          }
          open[i]=tail;
        }
        return next;
      }
      for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
        const i=start+dz*w+dx;
        if(!cost[i])continue;
        const v=point(i);
        if(clear(a,v,1.38))put(i,null,distance(a,v)*10/pitch);
      }
      const seeds=open.map(item=>item.i);
      for(let visits=0;open.length&&visits<cap;visits++){
        const {i,d}=pop();
        if(d!==scores.get(i))continue;
        const gap=dist(i);
        if(gap<best){
          best=gap;end=i;
          if(gap<1.05)break;
          if(gap*pitch<15)cap=Math.min(cap,visits+1750);
        }
        if(i<w*2||i>(h-2)*w||i%w<2||i%w>w-3)continue;
        for(let j=0;j<8;j++){
          const u=i+moves[j];
          if(!cost[u]||j>=4&&(!cost[i+(j%2?-1:1)]||!cost[i+(j<6?w:-w)]))continue;
          put(u,i,d+cost[u]*(j<4?10:14)*.1);
        }
      }
      if(!seeds.length)return null;
      const line=best*pitch>8?fallback(start,goal,seeds):[];
      if(!line.length){
        if(end==null||best*pitch>160)return null;
        for(let node=end;node!=null;node=prev.get(node))line.push(point(node));
      }
      line.reverse();line.unshift(a);
      if(distance(line.at(-1),b)>.025&&clear(line.at(-1),b,1.6))line.push(b);
      const out=[from];
      // Pull consecutive samples straight without leaving the drivable
      // strip, then verify each segment against the actual wall sampler.
      function visible(i,j){
        const a=line[i],b=line[j],n=Math.ceil(distance(a,b)/pitch*1.8);
        // A clear straight across grass can be shorter than the visible
        // street. Shortcut only if it stays on comparable road surfaces.
        let road=true;
        if(p.monument||p.campus){
          for(let k=i;k<=j;k+=2)if(cost[cell(line[k].x,line[k].z)]>14){road=false;break;}
        }
        let verge=0;
        for(let k=1;k<n;k++){
          const at=cell(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n);
          if(!cost[at])return false;
          if((p.monument||p.campus)&&cost[at]>14)verge++;
        }
        return !p.monument&&!p.campus||verge<=(road?2:Math.max(5,n*.25))||distance(a,b)<12;
      }
      for(let i=0;i<line.length-1;){
        let j=Math.min(line.length-1,i+Math.round(146/pitch));
        while(j>i+1&&(!visible(i,j)||!clear(line[i],line[j],1.88)))j-=Math.max(1,Math.floor((j-i)*.12));
        if(j===i+1&&!clear(line[i],line[j],1.19))return null;
        out.push(global(line[j]));i=j;
      }
      return out;
    }
    return plan;
  }
  return router;
})();
