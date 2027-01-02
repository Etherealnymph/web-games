'use strict';
// Shared symbols and north-up projection for the full map and the driving radar.
SB.cartography=(()=>{
  const {earthGeo:G,clamp}=SB,TAU=2*Math.PI;
  const colors={river:'#55deff',launch:'#ffb5dd',nature:'#b3e596',city:'#ffe1a1',sight:'#b9a7ff',play:'#ff9979',rail:'#ffc15b',air:'#91d4ff',home:'#81f6d3'};
  const type=p=>p.water||p.category==='水路'?'river':p.launch?'launch':p.natural?'nature':p.id==='home'?'home':p.city?'city':p.kind==='air'?'air':p.kind==='rail'?'rail':p.category==='挑战'?'play':'sight';
  const symbols={
    river:new Path2D('M-7 0L-3 -1V-5H-1V-7H1V-5H3V-1L7 0L4 5L0 4L-4 5ZM-2 -4V-2H2V-4ZM-7 6L-4 6L0 5L4 6L7 6V7H4L0 6L-4 7H-7Z'),
    launch:new Path2D('M0 -8Q-3 -6 -3 0L-5 2V6L-2 4H2L5 6V2L3 0Q3 -6 0 -8ZM-1.4 -2A1.4 1.4 0 1 1 1.4 -2A1.4 1.4 0 1 1 -1.4 -2ZM-1.5 5L0 8L1.5 5Z'),
    nature:new Path2D('M-8 5L-3 -5L0 1L3 -6L8 5ZM1 0L5 0L3 -3Z'),
    home:new Path2D('M-7 0L0 -6L7 0L5 0V6H1V1H-1V6H-5V0Z'),
    city:new Path2D('M-6 6V-2H-3V-6H1V6ZM3 6V-3H6V6Z'),
    sight:new Path2D('M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z'),
    rail:new Path2D('M-5 -6H5V3H3L6 7H3L1 4H-1L-3 7H-6L-3 3H-5ZM-3 -4V-1H3V-4Z'),
    play:new Path2D('M-4 -6L7 0L-4 6Z'),
    air:new Path2D('M-1 -6L0 -8L1 -6L1 -2L7 2V4L1 2L1 5L3 6V7L0 6L-3 7V6L-1 5L-1 2L-7 4V2L-1 -2Z')
  };
  const arrow=new Path2D('M0 -11L8 9L0 5L-8 9Z');
  function dot(c,x,y,r,fill,border,width=1){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();
    if(border){c.lineWidth=width;c.strokeStyle=border;c.stroke();}
  }
  function player(c,x,y,yaw){
    c.save();c.translate(x,y);c.rotate(-yaw);
    dot(c,0,0,16,'#3affc737','#a4fff292',1.4);
    c.fillStyle='#64ffcf';c.strokeStyle='#083336';c.lineWidth=2.4;
    c.stroke(arrow);c.fill(arrow);c.restore();
  }
  function pin(c,p,x,y,big,selected=false){
    const key=type(p),color=colors[key];
    if(!big){dot(c,x,y,3.6,color,'#112d40',1.3);return;}
    c.save();c.translate(x,y);
    if(selected){
      c.shadowColor='#65ffd6';c.shadowBlur=11;
      dot(c,0,0,17,'#81f8cd29','#7ff9cc',1.75);c.shadowBlur=0;
    }
    dot(c,0,0,10.6,selected?'#82ffda':'#102c3f',selected?'#d2fff7':color,1.45);
    c.fillStyle=selected?'#16393f':color;c.fill(symbols[key],'evenodd');c.restore();
  }
  function text(c,name,x,y,color,size=13,weight=600,align='center'){
    c.font=weight+' '+size+'px "Segoe UI","Microsoft YaHei",system-ui,sans-serif';
    c.textBaseline='middle';c.textAlign=align;c.lineWidth=3.5;c.strokeStyle='#072536d9';
    c.strokeText(name,x,y);c.fillStyle=color;c.fillText(name,x,y);
  }
  function line(c,x,z,u,v){
    c.moveTo(x,z);c.lineTo(u,v);
  }
  // Relief at walking and driving scales. Cache a limited set of translucent
  // hillshade tiles so dragging the map does not repaint each geographical sample.
  const shades=new Map();
  function terrain(c,l,n,r,s,k){
    const size=k<.28?1024:512,res=92,step=size/res;
    for(let i=Math.floor(l/size);i<=Math.floor(r/size);i++)
      for(let j=Math.floor(n/size);j<=Math.floor(s/size);j++){
        const key=i+','+j+','+size;
        let sheet=shades.get(key);
        if(!sheet){
          sheet=document.createElement('canvas');sheet.width=sheet.height=res;
          const ctx=sheet.getContext('2d'),buf=ctx.createImageData(res,res),out=buf.data;
          for(let a=0;a<res;a++)for(let b=0;b<res;b++){
            const x=i*size+b*step,z=j*size+a*step,idx=4*(b+res*a);
            if(!G.land(x,z))continue;
            const h=SB.uplands(x,z),light=h-SB.uplands(x-7,z-7);
            out[idx]=light<0?9:68;out[idx+1]=light<0?51:131;out[idx+2]=light<0?55:95;
            out[idx+3]=19+Math.abs(light)*98+(h%1<.13?17:0);
          }
          ctx.putImageData(buf,0,0);shades.set(key,sheet);
          if(shades.size>125)shades.delete(shades.keys().next().value);
        }
        c.drawImage(sheet,i*size,j*size,size,size);
      }
  }
  // District geometry is the same metre footprint used by the collision samplers.
  function district(c,p,k){
    const w=p.rx*2,d=p.south+p.north;
    c.save();c.translate(p.x,p.z);
    c.fillStyle=p.track!=null?'#244957':p.city?.style==='snow'?'#587883':p.city?.style==='desert'?'#766745':
      p.city?.architecture==='glass'?'#294b5c':p.id==='home'?'#367366':p.scroll?'#606949':p.kind?'#2c5359':'#305757';
    c.beginPath();c.roundRect(-p.rx,-p.north,w,d,Math.min(32,6/k));c.fill();
    if(p.zone){
      if(k>.064)SB.zonePlan(c,p,k);
    }else if(p.campus){
      if(k>.1)SB.campusPlan(c,p,k);
    }else if(p.precinct){
      if(k>.07)SB.precinctPlan(c,p,k);
    }else if(k>.115){
      c.beginPath();
      if(p.city||p.profile!=null){
        if(k>.18)for(const [x,z,w,d,h] of SB.districtLots(p)){
          c.fillStyle='#1c3e49';c.fillRect(x-w/2+2,z-d/2+2,w,d);
          c.fillStyle=h>4?'#648995':p.city?.style==='desert'?'#b69868':'#75918a';c.fillRect(x-w/2,z-d/2,w,d);
        }
        const {lanes,streets,ring,focus,offset}=SB.districtPlan(p);
        for(const x of lanes)line(c,x,-150,x,150);
        for(const z of streets)line(c,-150,z,150,z);
        for(let j=1;j<ring.length;j++)line(c,...ring[j-1],...ring[j]);
        if(p.city&&ring.length){
          c.fillStyle='#f3bf78';c.fillRect(offset-4,focus-3,8,6);
        }
        if(p.id==='zh1z'){
          c.fillStyle='#43865d';c.fillRect(-43,-49,86,52);
          c.strokeStyle='#bd8061';c.lineWidth=3;c.strokeRect(-45,-51,90,56);
        }
      }else if(p.id==='home'){
        line(c,0,-110,0,110);line(c,-110,5,110,5);line(c,-110,-31,110,-31);
        c.fillStyle='#72aa78';
        for(let j=0;j<68;j++){
          const x=Math.sin(j*7.24)*103,z=Math.cos(j*11.7)*101;
          if(Math.abs(x)<10||Math.abs(z-5)<7||Math.abs(z+31)<7)continue;
          c.fillRect(x,z,3,3);
        }
      }else if(p.id==='bay'){
        for(const x of SB.models.town.roadsX)line(c,x,-352,x,332);
        for(const z of SB.models.town.roadsZ)line(c,-410,z,410,z);
      }else if(p.kind==='air'){
        c.fillStyle='#819293';c.fillRect(-119,-52,41,139);c.fillRect(-51,-58,39,116);
        c.fillRect(-86,-98,40,5);c.fillRect(-86,93,40,5);
        c.fillStyle='#587482';c.fillRect(-118,5.5,11,71);
        for(let j=-3;j<=3;j++)c.fillRect(-29,j*11.34-4.4,17.7,8.8);
        c.beginPath();c.arc(0,30,4.8,0,Math.PI*2);c.fillStyle='#86c6b6';c.fill();c.beginPath();
        c.fillStyle='#163746';c.fillRect(-72.3,-104,12.6,208);
        for(let j=-100;j<=100;j+=13)line(c,-66,j,-66,j+6);
        c.fillStyle='#efcb86';c.fillRect(65,-21,8,8);
      }else if(p.yards){
        SB.mistPlan(c,p,k);
      }else if(p.monument){
        SB.sightPlan(c,p,k);
      }else if(p.kind==='rail'){
        c.fillStyle='#4e6d6b';c.fillRect(-44,-7,88,47);
        c.fillStyle='#a2ada4';c.fillRect(-100,-39,200,9.2);c.fillRect(-100,-20.2,200,9.2);
        c.fillStyle='#ffca67';c.fillRect(-100,-30.6,200,.72);c.fillRect(-100,-20,200,.72);
        c.fillStyle='#82a29f';c.fillRect(-11,-11,22,4.4);c.fillRect(-14,-52.7,70,14);
        for(const s of [-1,1]){
          c.fillStyle='#82a29f';c.fillRect(39*s-14,-11,28,21);
          c.fillStyle='#c7d3ce';c.fillRect(s*15-2.5,-11,5,27);
          if(k>.7)for(let j=0;j<7;j++){
            c.fillStyle='#46606b';c.fillRect(s*15-2.5,14-4*j,5,.64);
          }
        }
      }else if(p.kind==='race'){
        c.fillStyle='#202c4d';c.fillRect(-11,-106,22,159);
        for(const s of [-1,1]){
          line(c,s*10,46,s*10,-106);
          c.fillStyle=s>0?'#9365a0':'#518ca1';
          for(let i=0;i<8;i++)c.fillRect(s*32-8.5,11.5-i*16,17,13);
        }
      }else if(['chip','field','signal','eco','wafer','lunar','space','launch'].includes(p.kind)){
        SB.exhibitPlan(c,p);
      }else if(p.kind){
        c.fillStyle='#42696b';c.fillRect(-44,-7,88,47);
        c.fillStyle='#839895';c.fillRect(-24,-51,48,29);
      }
      c.strokeStyle='#99b0ad8c';c.lineWidth=Math.max(1/k,4);c.stroke();
      c.fillStyle='#187695';
      if(p.id==='bay'){
        c.fillRect(-54,-358,108,697);c.fillStyle='#83a4ab';c.fillRect(-60,50,120,16);
      }else if(p.id==='home'){
        c.beginPath();c.ellipse(17,-12,21,12,0,0,TAU);c.fill();
      }else if(p.scroll||p.track!=null){
        const course=p.course;
        const start=p.scroll?-p.north+36:-course.length,end=p.scroll?p.south-36:0;
        c.beginPath();
        for(let s=start;s<=end;s+=7)c.lineTo(course?course.center(-s):SB.models.ink.riverCenter(p.scroll,s),s);
        c.lineWidth=course?70:46;c.strokeStyle='#187695';c.stroke();
        if(p.scroll){
          const z=p.scroll.crossing,x=SB.models.ink.riverCenter(p.scroll,z),dx=SB.models.ink.riverWidth(p.scroll,z)+5;
          c.fillStyle='#c0ae86';c.fillRect(x-dx,z-3,dx*2,6);
          const {track,rooms,docks}=p.painting;
          c.strokeStyle='#ffbb78';c.lineWidth=Math.max(.9,1.52/k);c.beginPath();
          for(let j=0;j<track.length;j+=2)c.lineTo(track[j],track[j+1]);
          c.closePath();c.stroke();
          c.fillStyle='#fecc86';
          for(const [,,x,z] of rooms)c.fillRect(x-2,z-2,4,4);
          c.fillStyle='#92efd2';
          for(const [x,z] of docks)c.fillRect(x-2.5,z-1.3,5,2.6);
        }
      }else if(p.id!=='zh1z'&&['water','river','coast','strait'].includes((p.city||SB.models.cities[p.profile])?.style)){
        const arch=[1,10].includes(p.profile);
        c.fillRect(-165,arch?-13:-59,330,10);
        c.fillStyle='#a8ac9b';c.fillRect(arch?-2:31,arch?-14:-60,4,12);
      }
    }
    c.restore();
  }
  function rivers(c,view,l,n,r,s,mini){
    const {k,water}=view,paths=new Map();
    for(const a of SB.waterways.arcs){
      if(a.west>r+52||a.east<l-52||a.north>s+52||a.south<n-52)continue;
      if(!water&&k<.00028&&a.rank>3||k<.00054&&a.rank>6||!water&&k<.0006&&a.rank>5)continue;
      const radius=a.radius;
      if(!a.path){
        const path=new Path2D(),p=a.points;
        path.moveTo(p[0].x,p[0].z);
        for(let i=1;i<p.length;i++)path.lineTo(p[i].x,p[i].z);
        a.path=path;
      }
      if(!paths.has(radius))paths.set(radius,new Path2D());
      paths.get(radius).addPath(a.path);
    }
    c.save();
    for(const outline of [true,false]){
      for(const [width,path] of paths){
        const major=width>=27,px=Math.max(2*width*k,water?major?3.6:2:major?1.9:1.05);
        if(outline&&px<1.85)continue;
        c.lineWidth=(px+(outline?(mini?1.15:2.25):0))/k;
        c.strokeStyle=outline?'#0e4b757a':px>8?water?'#187fa7':'#146b96':water?'#59d9ff':'#39b9f5';
        c.stroke(path);
      }
    }
    if(k>.024)SB.waterways.drawShores(c,l,n,r,s,water);
    if(water&&k>.09){
      c.strokeStyle='#79edff99';c.setLineDash([3/k,7/k]);c.lineWidth=1.4/k;
      for(const path of paths.values())c.stroke(path);
    }
    c.restore();
  }
  // Cache bounded pieces of the exact survey. At street scale drawing an
  // entire continental route every minimap tick is expensive and imprecise.
  function railroad(c,view,l,n,r,s,mini){
    const {k,rail}=view,net=SB.railNetwork(),all=new Path2D();
    if(!net.sheets){
      net.sheets=[];
      for(const line of net.tracks){
        const points=line.points;
        for(let j=0;j<points.length-1;j+=128){
          const path=new Path2D(),simple=new Path2D();
          const p=points[j];
          let left=p.x,right=p.x,top=p.z,bottom=p.z;
          path.moveTo(p.x,p.z);simple.moveTo(p.x,p.z);
          const end=Math.min(points.length-1,j+128);
          for(let i=j+1;i<=end;i++){
            const b=points[i];
            left=Math.min(left,b.x);right=Math.max(right,b.x);top=Math.min(top,b.z);bottom=Math.max(bottom,b.z);
            path.lineTo(b.x,b.z);
            if(i===end||!(i%6))simple.lineTo(b.x,b.z);
          }
          net.sheets.push({left,right,top,bottom,path,simple});
        }
      }
    }
    for(const a of net.sheets){
      if(a.left>r+25||a.right<l-25||a.top>s+25||a.bottom<n-25)continue;
      all.addPath(k<.035?a.simple:a.path);
    }
    c.save();c.lineCap='butt';
    const local=k>.42,thick=Math.max(local?7.2*k:0,rail?5.2:mini?3.4:k<.00037?1.65:3.7);
    if(view.water||view.highways)c.globalAlpha=.64;
    c.lineWidth=(thick+1.3)/k;c.strokeStyle='#142a37';c.stroke(all);
    c.lineWidth=thick/k;c.strokeStyle=rail?'#ffa935':'#e49b48';c.stroke(all);
    if(k>.00041||rail){
      c.lineWidth=thick*.57/k;c.strokeStyle='#523635';c.stroke(all);
      const d=local?Math.max(4,3.1*k):mini?4:6;
      c.setLineDash([d/k,d/k]);c.strokeStyle='#ffe1a0';c.stroke(all);
    }
    c.restore();
  }
  function traffic(c,view,world,mini=false){
    if(!world?.trackside||view.k<.025)return;
    for(const {model,group} of world.trackside.traffic.values()){
      if(!group.visible)continue;
      const p=model.head.position,q=model.cars[1]?.root.position;
      if(!q)continue;
      const x=(p.x-view.x)*view.k+view.w/2,y=(p.z-view.z)*view.k+view.h/2;
      if(x<0||y<0||x>view.w||y>view.h)continue;
      c.save();c.translate(x,y);c.rotate(Math.atan2(p.z-q.z,p.x-q.x));
      if(mini)c.scale(.76,.76);
      c.beginPath();c.roundRect(-13,-4,21,8,4);
      c.strokeStyle='#173143';c.lineWidth=2;c.stroke();c.fillStyle='#fff8d3';c.fill();
      c.fillStyle='#b63b29';c.fillRect(-10,-2,9,4);
      c.restore();
    }
  }
  function quays(c,k,l,n,r,s,mini){
    if(k<.14)return;
    for(const q of SB.waterways.quays){
      if(q.x<l-78||q.x>r+78||q.z<n-78||q.z>s+78)continue;
      const parking=SB.waterways.index.get('water-'+q.port)?.station;
      c.save();c.translate(q.x,q.z);c.rotate(-q.yaw);
      if(parking){
        c.beginPath();c.arc(0,q.d+6.2,6.2,0,Math.PI*2);
        c.fillStyle='#476778';c.fill();
        c.strokeStyle='#b8d4df';c.lineWidth=1.1/k;c.stroke();
      }
      c.fillStyle='#eece96';c.strokeStyle='#173343';c.lineWidth=1/k;
      c.beginPath();c.rect(-2.24,q.depth+4.6,4.48,q.d-q.depth-4.6);
      c.rect(-3.85,q.depth,7.7,5);c.stroke();c.fill();
      if(q.boat&&k>.27){
        c.beginPath();c.roundRect(q.boat.offset-5.8,q.boat.along-1.64,11.6,3.28,1.6);
        c.fillStyle=q.boat.wooden?'#f39c5e':'#fff6ec';c.stroke();c.fill();
      }
      c.restore();
      if(parking&&k>1.18&&!mini){
        c.save();c.translate(parking.x,parking.z);c.scale(1/k,1/k);
        text(c,'P',0,0,'#e5f6ff',13,750);c.restore();
      }
    }
  }
  function base(c,view,mini=false,worldView=null){
    const {w,h,x,z,k}=view;
    c.lineCap='round';c.lineJoin='round';
    const ocean=c.createLinearGradient(0,0,w,h);
    ocean.addColorStop(0,'#113550');ocean.addColorStop(.57,'#0c2b43');ocean.addColorStop(1,'#102538');
    c.fillStyle=ocean;c.fillRect(0,0,w,h);
    const l=x-w/(2*k),r=x+w/(2*k),n=z-h/(2*k),s=z+h/(2*k);
    const world=G.width,{atlas,land}=G.geography();
    c.save();c.setTransform(c.getTransform().scale(k).translate(-l,-n));
    {
      // Crop before drawing so a street-scale zoom never allocates a globe-sized surface.
      const sx=(l/world+.5)*land.width,sy=(n/world+.25)*land.width;
      const sw=(r-l)/world*land.width,sh=(s-n)/world*land.width;
      c.globalAlpha=.17;
      c.drawImage(land,sx,sy,sw,sh,l,n,r-l,s-n);
      c.globalAlpha=.83;
      c.drawImage(atlas,sx/2,sy/2,sw/2,sh/2,l,n,r-l,s-n);c.globalAlpha=1;
      c.fillStyle='#0b31486b';c.fillRect(l,n,r-l,s-n);
    }
    if(!mini&&k>.125)terrain(c,l,n,r,s,k);
    if(worldView&&k>(mini?.12:.38))worldView.chart(c,l,n,r,s,k);
    if(k>=.19)SB.drawBanks(c,l,n,r,s,k);
    const grid=[15,50,100,250,500,1000,2500,5000,10000,25000,50000,100000,250000,500000,1e6,2e6,4e6,8e6].find(u=>u*k>62)||1e7;
    if(!mini){
      c.strokeStyle=k>.125?'#b8eed40d':'#b8eed41c';c.lineWidth=1/k;c.beginPath();
      for(let u=Math.ceil(l/grid)*grid;u<=r;u+=grid)line(c,u,n,u,s);
      for(let v=Math.ceil(n/grid)*grid;v<=s;v+=grid)line(c,l,v,r,v);
      c.stroke();
    }
    const local=k>.031||mini,roads=SB.earthRoads();
    if(local)for(const p of G.places){
      if(p.x+p.rx<l||p.x-p.rx>r||p.z+p.south<n||p.z-p.north>s)continue;
      district(c,p,k);
    }
    rivers(c,view,l,n,r,s,mini);
    if(k>.00037||mini||view.highways){
      const edges=local?roads.nearby(x,z,Math.hypot(w,h)*.51/k):roads.edges;
      c.beginPath();
      for(const e of edges){
        const a=e.a,b=e.b;
        if(!local&&(e.kind!=='highway'||Math.min(a.x,b.x)>r||Math.max(a.x,b.x)<l||Math.min(a.z,b.z)>s||Math.max(a.z,b.z)<n))continue;
        line(c,a.x,a.z,b.x,b.z);
      }
      const thickness=clamp(k*11,.87,16);
      if(view.rail||view.water)c.globalAlpha=.57;
      if(local||view.highways){c.strokeStyle='#173647';c.lineWidth=(thickness+1.9)/k;c.stroke();}
      c.strokeStyle=local?'#b6cabbac':'#b1dbd564';c.lineWidth=thickness/k;c.stroke();
      if(k>.18||view.highways){
        c.beginPath();
        for(const e of edges)if(e.kind==='highway')line(c,e.a.x,e.a.z,e.b.x,e.b.z);
        c.strokeStyle=view.highways?'#ffcf78':'#ecd893';
        c.lineWidth=(view.highways?Math.max(1.35,thickness):thickness*.87)/k;c.stroke();
      }
    }
    c.globalAlpha=1;
    quays(c,k,l,n,r,s,mini);
    railroad(c,view,l,n,r,s,mini);
    c.restore();
    traffic(c,view,worldView,mini);
    if(!mini&&k<.00018)for(const [name,lon,lat] of [['太 平 洋',-149,2],['大 西 洋',-27,11],['印 度 洋',79,-19],
        ['北美洲',-111,60],['南美洲',-63,-11],['非洲',22,8],['亚洲',92,55],['大洋洲',134,-24],['欧洲',20,59]]){
      const a=G.project(lon,lat);text(c,name,(a.x-x)*k+w/2,(a.z-z)*k+h/2,'#c0e2e4b9',w<620?11:14,500);
    }
  }
  // A trip can have tens of thousands of bends far outside the radar.
  // Skip complete blocks with their exact length so that the arrows keep
  // the same phase when a route doubles back into the visible area.
  const pathChunks=new WeakMap(),stride=64;
  function chunks(points){
    if(points.length<=stride*2)return null;
    let cache=pathChunks.get(points);
    if(cache)return cache;
    cache=[];
    for(let i=stride;i<points.length;i+=stride){
      let p=points[i-1],l=p.x,r=l,n=p.z,s=n,length=0;
      const end=Math.min(i+stride,points.length);
      for(let j=i;j<end;j++){
        const q=points[j];
        l=Math.min(l,q.x);r=Math.max(r,q.x);n=Math.min(n,q.z);s=Math.max(s,q.z);
        length+=Math.hypot(q.x-p.x,q.z-p.z);
        p=q;
      }
      cache[i/stride]={l,r,n,s,end,length};
    }
    pathChunks.set(points,cache);
    return cache;
  }
  function path(c,view,route,feet,mini=false){
    if(!route)return;
    const {w,h,x,z,k}=view;
    const air=route.kind==='air';
    c.save();c.beginPath();
    const arrows=[],spacing=mini?45:85;
    let prev=feet,d=mini?29:39;
    const dx=(feet.x-x)*k+w/2;
    c.moveTo(dx,(feet.z-z)*k+h/2);
    function segment(sx,sy,px,py){
      c.lineTo(px,py);
      const u=px-sx,v=py-sy,len=Math.hypot(u,v);
      if(len){
        if(Math.max(px,sx)<0||Math.min(px,sx)>w||Math.max(py,sy)<0||Math.min(py,sy)>h)
          d=((d-len)%spacing+spacing)%spacing;
        else{
          // Skip the offscreen part of a long leg at street-scale zoom.
          const a=clamp((u*(w/2-sx)+v*(h/2-sy))/(len*len),0,1)*len;
          d+=spacing*Math.max(0,Math.floor((a-Math.hypot(w,h)-d)/spacing));
          for(;d<len&&d<a+Math.hypot(w,h);d+=spacing){
            const cx=sx+u*d/len,cy=sy+v*d/len;
            if(cx>0&&cx<w&&cy>0&&cy<h)arrows.push([cx,cy,Math.atan2(v,u)]);
          }
          d=((d-len)%spacing+spacing)%spacing;
        }
      }
    }
    const start=route.i||1,blocks=!air&&!route.foot&&chunks(route.points);
    const rx=(w*.5+12)/k,rz=(h*.5+12)/k;
    for(let index=start;index<(route.lastCar!=null?route.lastCar+1:route.points.length);index++){
      if(blocks&&index>start&&!(index%stride)){
        const b=blocks[index/stride];
        if(b.r<x-rx||b.l>x+rx||b.s<z-rz||b.n>z+rz){
          d=((d-b.length*k)%spacing+spacing)%spacing;
          index=b.end-1;prev=route.points[index];
          c.moveTo((prev.x-x)*k+w/2,(prev.z-z)*k+h/2);
          continue;
        }
      }
      const p=route.points[index];
      const px=(p.x-x)*k+w/2,py=(p.z-z)*k+h/2;
      const sx=(prev.x-x)*k+w/2,sy=(prev.z-z)*k+h/2;
      if(air&&Math.abs(p.x-prev.x)>G.width*.5){
        // Split at the actual meridian. Keep arrow spacing and bearing
        // on both halves, without drawing through the margins of the map.
        const delta=G.wrap(p.x-prev.x);
        const edge=Math.sign(delta||prev.x)*G.width*.5;
        const f=delta?clamp((edge-prev.x)/delta,0,1):0;
        const end=(edge-x)*k+w/2,begin=(-edge-x)*k+w/2,y=sy+(py-sy)*f;
        segment(sx,sy,end,y);
        c.moveTo(begin,y);segment(begin,y,px,py);
      }else segment(sx,sy,px,py);
      prev=p;
    }
    c.lineJoin=c.lineCap='round';
    if(air)c.setLineDash([7,6]);
    c.lineWidth=mini?5:7;c.strokeStyle='#0a3339df';c.stroke();
    const color=air?'#cbaaff':route.onFoot?'#ffdf92':route.kind==='rail'?'#ffd36c':route.kind==='water'?'#7cf5ff':'#6cffe1';
    c.lineWidth=mini?2.8:4.2;c.strokeStyle=color;c.stroke();
    c.setLineDash([]);
    for(const [cx,cy,a] of arrows){
      c.save();c.translate(cx,cy);c.rotate(a);if(mini)c.scale(.64,.64);
      c.beginPath();c.moveTo(-5,-5);c.lineTo(3,0);c.lineTo(-5,5);
      c.strokeStyle='#102c40';c.lineWidth=5.8;c.stroke();
      c.strokeStyle='#ffffff';c.lineWidth=2.7;c.stroke();c.restore();
    }
    if(route.foot){
      c.beginPath();c.setLineDash([4,5]);c.lineWidth=mini?2:3;c.strokeStyle='#ffdf92';
      for(const q of route.foot)c.lineTo((q.x-x)*k+w/2,(q.z-z)*k+h/2);
      c.stroke();c.setLineDash([]);
      const px=(route.end.x-x)*k+w/2,py=(route.end.z-z)*k+h/2;
      dot(c,px,py,mini?4:9.6,'#365b72','#cfecfa',1.1);
      if(!mini)text(c,'P',px,py,'#e5f6ff',13,750);
    }
    if(route.via||route.walkTo){
      const target=route.walkTo||route.spot;
      c.beginPath();c.setLineDash([3,5]);c.lineWidth=mini?2:2.7;
      c.moveTo((route.end.x-x)*k+w/2,(route.end.z-z)*k+h/2);
      c.lineTo((target.x-x)*k+w/2,(target.z-z)*k+h/2);
      if(route.walkTo)c.strokeStyle='#ffdf92';
      c.stroke();
      if(route.walkTo&&!mini&&k>1.18){
        // The final chevron may be centred on the parking bay.
        const px=(route.end.x-x)*k+w/2,py=(route.end.z-z)*k+h/2;
        c.setLineDash([]);dot(c,px,py,9.6,'#365b72','#cfecfa',1.1);
        text(c,'P',px,py,'#e5f6ff',13,750);
      }
    }
    c.restore();
  }
  return {base,player,pin,text,type,path,colors};
})();
