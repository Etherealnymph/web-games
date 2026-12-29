'use strict';
// The launches are reached via existing viewpoints. Distances are in
// the same local metre frame as the OpenStreetMap water and street outlines.
Object.assign(SB,(()=>{
  const tours={
    AMS:{name:'赞河 · 风车航道',alias:'荷兰 桑斯安斯 风车村 赞河 阿姆斯特丹',gate:1,
      stops:{0:'颜料磨坊码头',3:'榨油风车',6:'西岸木屋',8:'南湾',11:'锯木风车'},
      course:[[113,-75],[80,-85],[45,-136],[43,-205],[6,-197],[-63,-131],[-99,-9],[-119,96],[-85,111],[-26,61],[29,17],[87,-27],[80,-85],[113,-75]]},
    MLE:{name:'比亚杜岛 · 环礁航道',alias:'马尔代夫 环礁水屋 泻湖 印度洋 快艇',gate:1,
      stops:{0:'西湾船坞',4:'水屋群',7:'北礁',11:'东岸沙洲',14:'南湾'},
      course:[[-184,115],[-207,125],[-251,107],[-266,48],[-267,-26],[-239,-124],[-179,-225],[-56,-272],[31,-273],[166,-235],[222,-153],[236,-24],[211,105],[137,191],[36,220],[-78,210],[-168,174],[-207,125],[-184,115]]},
    LAKE:{name:'西湖 · 环湖航道',alias:'杭州 三潭印月 苏堤 雷峰夕照',gate:0,
      stops:{0:'苏堤南口',7:'小瀛洲西',10:'湖心亭',14:'三潭印月',16:'雷峰夕照'},
      course:[[0,621],[0,602],[-60,567],[-102,418],[-148,270],[-267,29],
        [-353,-220],[-369,-414],[-278,-674],[-145,-823],[-124,-1129],[70,-1115],
        [245,-622],[245,-399],[240,-200],[172,-26],[58,154],[-52,259],
        [-102,418],[-60,567],[0,602],[0,621]]},
    PARK:{name:'昆明湖 · 画舫航道',alias:'北京 颐和园 东堤 南湖岛',gate:1,
      stops:{0:'长廊东口',3:'万寿山',5:'西堤',8:'南湖岛',12:'十七孔桥',14:'东堤'},
      course:[[155,74],[155,103],[88,159],[-120,243],[-409,265],[-611,471],
        [-475,621],[-195,717],[-41,840],[56,967],[204,1045],[261,969],
        [311,809],[329,649],[473,520],[434,246],[320,160],[155,103],
        [155,74]]},
    HKG:{name:'维多利亚港 · 天星航道',alias:'香港 九龙 维港 湾仔 尖沙咀',gate:1,
      stops:{0:'湾仔海滨',4:'维港西',7:'尖沙咀',10:'九龙湾方向',12:'维港东'},
      course:[[217,637],[194,610],[111,489],[-248,345],[-541,160],[-658,-66],
        [-553,-276],[-354,-359],[-42,-244],[246,-217],[567,-233],[685,42],
        [633,337],[348,482],[213,524],[194,610],[217,637]]},
    SYD:{name:'悉尼港 · 观演航道',alias:'环形码头 歌剧院 海港大桥',gate:1,
      stops:{0:'环形码头',5:'海港大桥',8:'米尔逊角',13:'歌剧院北',17:'皇家植物园',21:'贝壳屋顶'},
      course:[[-185,163],[-218,146],[-312,68],[-383,-137],[-381,-418],
        [-530,-525],[-685,-551],[-806,-485],[-832,-583],[-748,-684],[-598,-718],[-451,-709],[-239,-514],
        [-12,-520],[327,-464],[456,-265],[374,-69],[244,21],[161,-61],
        [138,-151],[47,-241],[-88,-241],[-169,-150],[-195,-39],[-218,146],
        [-185,163]]}
  };
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function launch(p){
    const info=tours[p?.monument?.key];
    if(!info)return;
    if(info.launch)return info.launch;
    const start=p.spots[info.gate],path=info.course.map(([u,v])=>({x:p.x+u,z:p.z+v}));
    const end=path[0],d=distance(start,end),ux=(end.x-start.x)/d,uz=(end.z-start.z)/d;
    const walk={x:end.x-ux*6.45,z:end.z-uz*6.45};
    const port=info.name.split(' · ')[0]+' · '+info.stops[0];
    return info.launch={...end,walk,port,d,name:info.stops[0],ux,uz,start,path,info,p};
  }
  function landingAt(p,x,z,r=0){
    const q=launch(p);
    if(!q)return false;
    const dx=p.x+x-q.x,dz=p.z+z-q.z,away=-(dx*q.ux+dz*q.uz);
    return away>=4.65-r&&away<distance(q,q.start)+r&&Math.abs(dx*q.uz-dz*q.ux)<1.72+r;
  }
  function jetty(p,b,lit,solid){
    const q=launch(p);
    if(!q)return;
    const {ux,uz}=q,angle=Math.atan2(ux,uz),length=distance(q,q.start)-4.65;
    const x=(d,v)=>q.x-p.x-ux*d+uz*v,z=(d,v)=>q.z-p.z-uz*d-ux*v;
    const box=(d,v,y,w,h,l,c)=>b.box(x(d,v),y,z(d,v),w,h,l,c,0,angle);
    box(4.65+length*.5,0,.022,3.44,.148,length,0x865138);
    for(let i=0;i<Math.floor(length/.37);i++)
      box(4.83+i*.37,0,.103,3.44,.036,.355,i%4===0?0xc38755:0xb4784a);
    for(const s of [-1,1]){
      const k=s*1.63;
      for(let i=0;i<=3;i++){
        const d=4.8+i*2;
        b.cyl(x(d,k),.43,z(d,k),.116,.147,1.22,0x634536,8);
        b.cyl(x(d,k),1.046,z(d,k),.15,.15,.12,0xd3af6a,8);
        solid(x(d,k),z(d,k),.29,.29);
      }
      for(const h of [.51,.92])box(7.8,k,h,.132,.108,6,0x754b31);
      lit.ell(x(4.8,k),1.26,z(4.8,k),.18,.24,.18,0xffdb8e,8);
      b.cyl(x(4.8,k),1.51,z(4.8,k),.049,.282,.19,0x234854,8);
      for(const d of [4.25,3.7]){
        b.cyl(x(d,2.05*s),.14,z(d,2.05*s),.29,.34,.33,d<4?0xeee2be:0xd36536,9);
      }
    }
  }
  // Endpoints of the footpath between South Lake Island and the east bank.
  // Work in its local frame for the deck, the masonry and openings underneath.
  const length=Math.hypot(162,50.5),cs=162/length,sn=50.5/length;
  const yaw=Math.atan2(-sn,cs),step=length/17,half=length/2;
  const level=u=>.125+7.7*Math.max(0,1-(u/half)**2);
  const radius=i=>step*(.455-.017*Math.abs(i));
  function stoneBridge(x,z){
    const u=(x-285.5)*cs+(z-890.75)*sn,v=(z-890.75)*cs-(x-285.5)*sn;
    if(Math.abs(u)>half+1.35||Math.abs(v)>4.29)return;
    const i=Math.round(u/step),offset=Math.abs(u-step*i);
    return {y:level(u),side:Math.abs(v),water:Math.abs(i)<6&&offset<radius(i)-.61};
  }
  function atArch(x,z){
    return Math.abs((x-285.5)*cs+(z-890.75)*sn)<half&&Math.abs((z-890.75)*cs-(x-285.5)*sn)<22;
  }
  function causeway(b,lit){
    const vertices=[],T=SB.T;
    const stone=0xd7cbb6,white=0xf1e4c7,ash=0x9a907e;
    const point=(u,v,h)=>[285.5+u*cs-v*sn,h,890.75+v*cs+u*sn];
    const face=(a,c,d,e)=>vertices.push(...a,...c,...d,...a,...d,...e);
    const beam=(u,v,h,w,k,j,r,c)=>b.line(...point(u,v,h),...point(w,k,j),r,c,6);
    for(let i=-8;i<=8;i++){
      const mid=i*step,r=radius(i);
      const rim=u=>{
        const x=u-mid,cap=level(u)-.62;
        const h=Math.abs(x)>=r?-.64:Math.min(cap,.16+(level(mid)-1.05)*Math.sqrt(1-(x/r)**2));
        return {u,h};
      };
      const samples=[mid-step/2,mid-r-.005,mid-r+.005];
      for(let j=1;j<12;j++)samples.push(mid-r*Math.cos(j*Math.PI/12));
      samples.push(mid+r-.005,mid+r+.005,mid+step/2);
      for(let j=1;j<samples.length;j++){
        const a=rim(samples[j-1]),q=rim(samples[j]);
        const lo=point(a.u,-4,a.h),hi=point(q.u,-4,q.h);
        const lt=point(a.u,4,a.h),ht=point(q.u,4,q.h);
        const top=level(a.u),end=level(q.u);
        face(lo,hi,ht,lt);
        face(point(a.u,-4,top),point(a.u,4,top),point(q.u,4,end),point(q.u,-4,end));
        for(const s of [-4,4]){
          face(point(a.u,s,a.h),point(q.u,s,q.h),point(q.u,s,end),point(a.u,s,top));
          if(a.h>0&&q.h>0)beam(a.u,s,a.h+.15,q.u,s,q.h+.15,.227,white);
        }
      }
      for(const s of [-1,1])for(let j=0;j<6;j++){
        const a=mid-step/2+j*step/6,q=a+step/6,h=level(a),y=level(q),v=s*3.81;
        b.box(...point(a,v,h+.62),.26,1.28,.26,white,0,yaw);
        // Small carved caps on the marble uprights.
        b.ell(...point(a,v,h+1.37),.164,.212,.167,stone,5);
        b.ell(...point(a,v+s*.05,h+1.55),.143,.145,.146,white,5);
        beam(a,v,h+.99,q,v,y+.99,.096,white);
        beam(a,v,h+.29,q,v,y+.29,.147,stone);
        beam(a,4.02*s,h-.12,q,4.02*s,y-.12,.164,white);
        if(j===0){
          b.box(...point(a,v,h+.68),.34,1,.35,ash,0,yaw);
          lit.ell(...point(a,4.22*s,h-.43),.113,.095,.129,0xffbc5e,6);
        }
      }
    }
    const arch=new T.BufferGeometry();
    arch.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    arch.computeVertexNormals();b.add(arch,stone,0,0,0);arch.dispose();
  }
  // The mapped centre line bends towards Milsons Point. A single metre
  // frame for the carriageway, towers, clearance and mini-map keeps the
  // harbour navigable. Positive s heads north, v points to the opera house.
  const ux=.531,uz=-Math.sqrt(1-ux*ux),midX=-469.625,midZ=-531.25;
  const point=(s,v=0,h=0)=>[midX+s*ux-v*uz,h,midZ+s*uz+v*ux];
  const south=-585.5,north=563.5;
  const main=[[south,...point(south)],[296,...point(296)],[360,-276,0,-856],
    [438,-253,0,-930],[487,-249,0,-979],[north,-252.8,0,-1055.4]];
  const bends=main.slice(1).map(([t,a,,b],i)=>{
    const [s,x,,z]=main[i],d=Math.hypot(a-x,b-z);
    return {s,t,x,z,dx:(a-x)/d,dz:(b-z)/d,d};
  });
  const roadY=s=>.04+53.4*SB.clamp(((s<0?-south:north)-Math.abs(s))/((s<0?-south:north)-193),0,1);
  function harbourDeck(x,z,margin=0){
    if(x< -823-margin||x> -207+margin||z>10+margin||z< -1059-margin)return;
    let best=Infinity,s,v;
    for(const l of bends){
      const u=x-l.x,w=z-l.z,a=u*l.dx+w*l.dz;
      const run=Math.max(0,Math.min(a,l.d)),side=w*l.dx-u*l.dz;
      const d=side*side+(run-a)**2;
      if(d<best){
        best=d;s=l.s+(l.t-l.s)*run/l.d;v=side;
      }
    }
    if(best>(37+margin)**2)return;
    if((s===south||s===north)&&best-v*v>(margin+1)**2)return;
    return {s,v,y:roadY(s)};
  }
  function harbourPoint(s,v=0){
    const l=bends.find(e=>s<=e.t)||bends.at(-1);
    const d=(s-l.s)/(l.t-l.s)*l.d;
    return {x:l.x+d*l.dx-v*l.dz,z:l.z+d*l.dz+v*l.dx,yaw:Math.atan2(-l.dx,-l.dz)};
  }
  // Circular Quay. The expressway crosses the passenger concourse on
  // the survey. Rebuild that level instead of routing cars through the hall.
  const approach=[
    [-168,234,0],[-166,257,0],[-177,329,0],[-186,393,0],[-195,458,6.25],
    [-201,494,9.37],[-206,507,10.6],[-259,501,14.13],[-357,492,19],
    [-587,473,19],[-757,458,0],[-823,452,0],[-805,409,0],[-791,373,0],
    [-764,231,0],[-848,211,0],[-888,179,0],[-836,74,0],[-803,-7,0],[-783.915,-37.238,0]
  ].map(([x,z,y],i)=>({x,z,y:y+.04,i}));
  const way=approach.slice(1).map((b,i)=>{
    const a=approach[i],length=distance(a,b);
    return {a,b,length,dx:(b.x-a.x)/length,dz:(b.z-a.z)/length,
      left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),top:Math.min(a.z,b.z),bottom:Math.max(a.z,b.z)};
  });
  function quayRoad(x,z,margin=0){
    const r=5+margin;
    if(x> -166+r||x< -888-r||z< -38-r||z>507+r)return;
    let best=r*r,match;
    for(const l of way){
      if(x<l.left-r||x>l.right+r||z<l.top-r||z>l.bottom+r)continue;
      const {a,b,dx,dz,length}=l;
      const d=SB.clamp((x-a.x)*dx+(z-a.z)*dz,0,length);
      const u=a.x+d*dx,v=a.z+d*dz,cost=(u-x)**2+(v-z)**2;
      if(cost<best){
        best=cost;
        match={x:u,z:v,y:a.y+(b.y-a.y)*d/length,side:Math.sqrt(cost),index:a.i+d/length};
      }
    }
    return match;
  }
  function quayApproach(p,from,until){
    const x=from.x-p.x,z=from.z-p.z,first=approach[0],a=quayRoad(x,z,1.1),path=[];
    const place=q=>({x:q.x+p.x,z:q.z+p.z});
    if(a)path.push(from);
    else if(SB.onLane(p.accessLanes??=SB.sightLanes(p),x,z,4.8)){
      path.push(from);
      if(Math.abs(z-first.z)>1.2&&Math.abs(x-first.x)>1.2)path.push({x:from.x,z:p.z+first.z});
    }else return;
    for(const b of approach){
      if(until&&until.index<=b.i)break;
      if(a&&a.index>b.i||distance(path.at(-1),place(b))<3)continue;
      path.push(place(b));
    }
    return path;
  }
  function quayStreet(b,solid){
    const road=0x57636c,curb=0xc1bda5,white=0xfff5d5,support=0x968c7f;
    const rows=approach.map((q,i)=>{
      const a=way[i-1]||way[0],e=way[i]||way.at(-1);
      const dot=a.dx*e.dx+a.dz*e.dz,k=1+dot;
      return (v,h)=>[q.x-(a.dz+e.dz)*v/k,q.y+h,q.z+(a.dx+e.dx)*v/k];
    });
    const strips=new Map(),T=SB.T;
    for(const l of way){
      const {a,b:e,length,dx,dz}=l;
      const u=rows[a.i],v=rows[e.i],raised=a.y>.11||e.y>.11;
      const span=raised?5:3.93;
      function strip(x,h,z,y,color){
        if(!strips.has(color))strips.set(color,[]);
        strips.get(color).push(...u(x,h),...v(z,y),...v(x,h),...u(x,h),...u(z,y),...v(z,y));
      }
      strip(-span,-.006,span,-.006,road);
      const slope=Math.atan2(a.y-e.y,length),angle=Math.atan2(dx,dz);
      for(const s of [-1,1]){
        strip(s*(span-.47),.001,s*(span-.35),.001,white);
        if(raised){
          strip(s*span,0,s*span,-1.26,support);
          strip(s*(span-.21),.06,s*span,.06,curb);
          strip(s*(span-.21),0,s*(span-.21),.91,curb);
          strip(s*span,0,s*span,.91,support);
          strip(s*(span-.21),.91,s*span,.91,white);
        }else strip(s*span,-.011,s*(span+.64),-.011,curb);
      }
      if(raised){
        strip(-span,-1.26,span,-1.26,support);
        for(let d=20;d<length-8;d+=37){
          const h=a.y+(e.y-a.y)*d/length-1.26;
          if(h<1)continue;
          const x=a.x+dx*d,z=a.z+dz*d;
          b.box(x,h/2,z,1.8,h,1.88,support,0,angle);
          b.box(x,h-.31,z,8.45,.63,1.88,curb,0,angle);
          solid(x,z,2.71,2.71);
        }
      }
      for(let d=3;d<length-2;d+=7){
        const h=a.y+(e.y-a.y)*d/length;
        b.box(a.x+dx*d,h+.012,a.z+dz*d,.143,.026,3.5,white,slope,angle);
      }
    }
    for(const [color,v] of strips){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(v,3));
      g.computeVertexNormals();b.add(g,color,0,0,0);
    }
  }
  // A waterfront street can run next to a ramp with no legal turn onto
  // the elevated deck. Route from each bank via the actual end of the ramp.
  function harbourRoute(p,from,to,streets){
    const loc=a=>harbourDeck(a.x-p.x,a.z-p.z);
    const quay=a=>quayRoad(a.x-p.x,a.z-p.z,1);
    const a=quay(from),b=quay(to);
    if(a||b){
      const forward=(a?.index??-1)<(b?.index??-1);
      const path=quayApproach(p,forward?from:to,forward?b:a);
      if(path){
        path.push(forward?to:from);
        return forward?path:path.reverse();
      }
    }
    const end=a=>{
      const q=loc(a);
      return q&&Math.abs(q.v)<13?q.s:a.z-p.z< -700?north+13:south-35;
    };
    let start=end(from),finish=end(to);
    if(start===finish||!loc(from)&&!loc(to)&&(start<0)===(finish<0))return;
    const sign=Math.sign(finish-start);
    const place=s=>{
      const q=harbourPoint(s,-4*sign);return {x:p.x+q.x,z:p.z+q.z};
    };
    let path=[from],after=[to];
    if(start<south||start>north){
      const approach=start<south&&quayApproach(p,from);
      if(approach){start=south;path=approach;}
      else{
        path=streets(from,place(start));
        if(!path||distance(path.at(-1),place(start))>2.1)return;
      }
    }
    if(finish<south||finish>north){
      const approach=finish<south&&quayApproach(p,to);
      if(approach){finish=south;after=approach.reverse();}
      else after=streets(place(finish),to);
      if(!after)return;
    }
    const positions=[south,-530,0,257,296,360,438,487,north];
    for(const s of sign>0?positions:positions.reverse()){
      if(sign*(s-start)>6&&sign*(finish-s)>6)path.push(place(s));
    }
    return path.concat(after);
  }
  function harbourPath(c,width=22){
    c.save();c.beginPath();
    for(const [,x,,z] of main)c.lineTo(x,z);
    c.lineWidth=width;c.stroke();c.beginPath();
    for(const a of approach)c.lineTo(a.x,a.z);
    c.lineWidth=Math.min(7,width);c.stroke();c.restore();
  }
  const rails=[-19.3,-17.9,-15.5,-14.1];
  function harbourFloor(q,r){
    const {s,v,y}=q;
    if(Math.abs(v)>21.9+r){
      if(Math.abs(Math.abs(s)-296)<15+r&&Math.abs(v)<32+r)return null;
      return;
    }
    if(v<=-12.8+r||v>=21.25-r)return null;
    if(Math.abs(s)<255&&Math.abs(v-15.15)<1.7+r)return null;
    if(v>13.05-r&&(r>.65||v<13.58+r))return null;
    if(Math.abs(Math.abs(s)-296)<15+r&&v>16.1-r)return null;
    return y+(v>13.05?.14:0);
  }
  function harbourBridge(b,lit){
    const steel=0x364553,edge=0x586b76,ash=0x84929a,sand=0xbfad90,band=0xdacaab,lamp=0xffdc96;
    const beam=(s,v,h,t,w,f,r,c=steel)=>b.line(...point(s,v,h),...point(t,w,f),r,c,5);
    const yaw=Math.atan2(-ux,-uz);
    const box=(s,v,h,w,y,d,c)=>b.box(...point(s,v,h),w,y,d,c,0,yaw);
    const stone=box;
    // The two-hinged arch has 28 braced panels per rib and a 503 m span.
    const bottom=s=>6.3+110.2*(1-(s/251.5)**2);
    const top=s=>bottom(s)+15.8+21.8*(s/251.5)**2;
    for(let j=0;j<28;j++){
      const a=(j-14)*503/28,t=(j-13)*503/28;
      for(const side of [-1,1]){
        const v=side*15.15;
        for(const f of [top,bottom]){
          beam(a,v,f(a),t,v,f(t),1.49,edge);
          // The arch ribs descend outside the carriageway. Their lateral
          // bracing must only run entirely above or below the road deck.
          const ha=f(a)-roadY(a),ht=f(t)-roadY(t);
          if(ha>8||ha< -7)beam(a,v,f(a),a,-v,f(a),.41);
          if(ha>8&&ht>8||ha< -7&&ht< -7)beam(a,v,f(a),t,-v,f(t),.32,edge);
        }
        beam(a,v,top(a),a,v,bottom(a),.86);
        beam(a,v,(a<0?top:bottom)(a),t,v,(a<0?bottom:top)(t),.71);
        if(bottom(a)>roadY(a)){
          for(const offset of [-.49,.49])
            beam(a+offset,v,bottom(a),a+offset,v,roadY(a)-1.32,.215);
        }else if(Math.abs(a)>205)beam(a,v,bottom(a),a,v,roadY(a)-1.32,.77);
      }
    }
    for(const sign of [-1,1]){
      beam(251.5,15.15*sign,top(251.5),251.5,15.15*sign,bottom(251.5),1.03);
      const s=sign*296;
      const shelf=roadY(s+sign*15.5)-2.36;
      stone(s,0,shelf*.5-1.5,64,shelf+1,29,0x927e6a);
      stone(s,0,shelf-.95,64.4,2,29.4,band);
      stone(sign*251.5,0,1.1,45,7.4,14,0x867b71);
      for(const k of [-1,1]){
        const v=k*24.5;
        stone(s,v,34,16.6,7,25,sand);
        for(let i=0;i<4;i++)stone(s,v,42+i*11,16.6-.76*i,11.03,25-i*1.06,i%2?sand:0xb7a58b);
        for(const y of [46,60,73,81,85])stone(s,v,y,16.8-(y-46)*.057,.88,25.9-(y-46)*.09,band);
        for(const m of [-1,1]){
          for(let n=-2;n<3;n++){
            stone(s+n*3.37,v+6.95*m,78,1.21,4.46,1.44,steel);
            stone(s+n*3.55,v+7.2*m,68,.99,3.12,1.53,steel);
          }
          for(const n of [-1,0,1])stone(s+m*11,v+n*3.17,78,1.16,4.4,1.12,steel);
        }
        stone(s,v,83.6,13.72,3.93,20.9,0xb8ad95);
        stone(s,v,86,12.5,2,19,sand);
        stone(s,v,87.8,12.98,1.61,19.7,band);
        lit.ell(...point(s,v,89),.46,.42,.45,0xff6633,6);
      }
    }
    // Continuous ribbons with mitred joints on the curved north approach.
    const rows=[];
    for(const q of bends){
      const knots=[q.s,...[-193,193].filter(s=>s>q.s&&s<q.t),q.t];
      for(let i=1;i<knots.length;i++){
        const start=knots[i-1],end=knots[i],n=Math.ceil((end-start)/17.97);
        for(let j=0;j<n;j++){
          const s=start+(end-start)*j/n,d=(s-q.s)/(q.t-q.s)*q.d;
          rows.push({s,x:q.x+q.dx*d,z:q.z+q.dz*d,dx:q.dx,dz:q.dz});
        }
      }
    }
    rows.push({s:north,x:main.at(-1)[1],z:main.at(-1)[3],dx:bends.at(-1).dx,dz:bends.at(-1).dz});
    const pos=[],col=[],T=SB.T,color=new T.Color();
    for(let i=0;i<rows.length;i++){
      const a=rows[i],prev=rows[i-1]||a,k=1+a.dx*prev.dx+a.dz*prev.dz;
      const u=-(a.dz+prev.dz)/k,w=(a.dx+prev.dx)/k;
      a.at=(v,h)=>[a.x+v*u,roadY(a.s)+h,a.z+v*w];
    }
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],e=rows[i];
      function panel(v,y,u,h,tint){
        pos.push(...a.at(v,y),...e.at(u,h),...e.at(v,y),...a.at(v,y),...a.at(u,h),...e.at(u,h));
        color.setHex(tint);
        for(let j=0;j<6;j++)col.push(color.r,color.g,color.b);
      }
      function member(v,h,t,r,c=steel){b.line(...a.at(v,h),...e.at(v,t),r,c,5);}
      panel(-22,-2.1,-22,0,steel);panel(22,0,22,-2.1,steel);
      panel(22,-2.1,-22,-2.1,edge);panel(-22,0,22,0,0x454e59);
      panel(13.15,.126,21.8,.126,0xbab6a9);panel(-21.6,.027,-13.1,.027,0x9e8e7e);
      panel(-.13,.018,.13,.018,0xf9d790);
      for(const r of rails)member(r,.14,.14,.113,steel);
      const turn=Math.atan2(-a.dx,-a.dz);
      const grade=Math.atan2(roadY(e.s)-roadY(a.s),e.s-a.s);
      for(const side of [-1,1]){
        const v=side*21.7;
        for(const u of [v,side*13.18]){
          member(u,.42,.42,.16,edge);member(u,1.17,1.17,.144,ash);
          b.line(...a.at(u,0),...a.at(u,1.25),.162,steel,5);
        }
        panel(side*12.5,.022,side*12.65,.022,0xfaf5d8);
        for(let k=1;k<=3;k++)for(const r of [.24,.75]){
          const q=a.at(k*3.1*side,.024),t=e.at(k*3.1*side,.024);
          b.box(...q.map((v,j)=>v+(t[j]-v)*r),.132,.048,3.64,0xedebdc,grade,turn);
        }
        member(v,-5.88,-5.88,.53);
        member(v,i%2?-1.6:-5.88,i%2?-5.88:-1.6,.38,edge);
        if(i%2===0){
          b.line(...a.at(side*13.2,.6),...a.at(side*13.2,8.7),.137,steel,6);
          b.line(...a.at(side*13.2,8.7),...a.at(side*9.5,9.68),.107,steel,6);
          lit.box(...a.at(side*9.5,9.63),1.24,.29,.75,lamp,0,turn);
        }
      }
      if(Math.abs(a.s)>333&&i%3===0){
        const h=roadY(a.s)-2;
        if(h>1)for(const u of [-16,16])b.box(...a.at(u,-h*.5-2),5.34,h+.06,6.64,0x897c69,0,turn);
      }
      b.line(...a.at(-22,-2.18),...a.at(22,-2.18),.72,edge,5);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    return new T.Mesh(geo,material);
  }
  // Navigate inside a surveyed bay with the actual wet mask, including islands,
  // quays and the bridge piers. Use a direct line in open water. Search a small
  // local grid only if the straight passage is obstructed.
  function passage(p,from,to){
    return navigable(from,to,(x,z)=>SB.surveyWater(p,x-p.x,z-p.z,true));
  }
  function navigable(from,to,wet,clearance=false){
    function open(a,b){
      const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len<.05)return wet(b.x,b.z);
      const n=Math.ceil(len/2.35),u=dz/len*3.46,v=-dx/len*3.46;
      for(let i=0;i<=n;i++){
        const x=a.x+dx*i/n,z=a.z+dz*i/n;
        if(!wet(x,z)||!clearance&&(!wet(x+u,z+v)||!wet(x-u,z-v)))return false;
      }
      return true;
    }
    if(open(from,to))return [from,to];
    const grid=distance(from,to)>720?20:10,queue=[],known=new Map(),seen=new Set();
    const push=q=>{
      let j=queue.length;
      while(j>0&&queue[(j-1)>>1].score>q.score){queue[j]=queue[(j-1)>>1];j=(j-1)>>1;}
      queue[j]=q;
    };
    function pop(){
      const q=queue[0],tail=queue.pop();
      if(queue.length){
        let i=0;
        while(2*i+1<queue.length){
          let j=2*i+1;
          if(queue[j+1]?.score<queue[j].score)j++;
          if(queue[j].score>=tail.score)break;
          queue[i]=queue[j];i=j;
        }
        queue[i]=tail;
      }
      return q;
    }
    push({x:from.x,z:from.z,i:0,j:0,key:0,cost:0,score:0});
    while(queue.length&&seen.size<4600){
      const a=pop();
      if(seen.has(a.key))continue;
      seen.add(a.key);
      if(distance(a,to)<grid*4&&open(a,to)){
        const points=[to];
        for(let n=a;n;n=n.parent){
          if(n.parent&&open(n.parent,points.at(-1)))continue;
          points.push({x:n.x,z:n.z});
        }
        return points.reverse();
      }
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const i=a.i+u,j=a.j+v,key=i*4096+j;
        if(seen.has(key))continue;
        const cost=a.cost+Math.hypot(u,v)*grid;
        if(cost>=(known.get(key)??Infinity))continue;
        const b={i,j,key,x:from.x+i*grid,z:from.z+j*grid,cost,parent:a};
        if(!open(a,b))continue;
        known.set(key,cost);
        b.score=cost+1.17*distance(b,to);
        push(b);
      }
    }
  }
  function localVoyage(p,from,target){
    const q=launch(p),end=target.gate||target;
    if(target.circuit&&q){
      // The dock is also the finish. Track original course indices across
      // manual detours, re-plans and saves, even on self-crossing sections.
      let i=target.sailingTo||1;
      while(i+1<q.path.length&&distance(from,q.path[i])<.5)i++;
      const join=i===1&&distance(from,q)<1.2?[from,q.path[i]]:passage(p,from,q.path[i]);
      if(!join||join.length<2)return null;
      const next=join.map(({x,z})=>({x,z,waypoint:i}));
      for(let j=i+1;j<q.path.length;j++)next.push({...q.path[j],waypoint:j});
      return next;
    }
    const points=passage(p,from,end);
    if(!points||points.length<2)return null;
    // The pursuit controller annotates and trims its private copy.
    return points.map(({x,z})=>({x,z}));
  }
  function boardTrip(g,p,target){
    const q=launch(p);
    if(!q||!target.water||!SB.earthGeo.contains(p,target.x,target.z))return;
    const trip=SB.waterways.route(q,target);
    if(!trip||trip.length<1)return;
    const d=distance(g.feet,q.start);
    const walk=d<2.2||landingAt(p,g.feet.x-p.x,g.feet.z-p.z);
    const access=walk?{kind:'walk',points:[g.feet,q.walk],length:distance(g.feet,q.walk)}:g.preview(q.start);
    if(!access||access.blocked||access.gap>2.1)return;
    return {...trip,access,pier:q,attraction:p.id};
  }
  // The two districts share OSM's Westminster Bridge centreline. X is the
  // projected easting relative to the London Eye, also used by road routing.
  const west=-468,east=51,slope=13/398,bank=-441,span=59;
  const bridgeZ=x=>282+(x+30.5)*slope;
  const bridgeY=x=>.09+9.15*Math.sin(Math.PI*SB.clamp((x-west)/(east-west),0,1));
  function thames(p,u,v,pad=0){
    if(!p?.outer&&!p?.inset)return;
    const a=p.outer||p,x=u+p.x-a.x,z=v+p.z-a.z;
    const side=z-bridgeZ(x);
    if(x<west||x>east||Math.abs(side)>13.43+pad)return;
    const t=(x-bank)/span,i=Math.floor(t),ratio=2*(t-i)-1;
    const y=bridgeY(x),opening=y-.91-Math.max(1.24,y-2.28)*ratio*ratio;
    return {x,side,y,water:i>=0&&i<7&&opening>3.83};
  }
  function thamesFloor(p,x,z,r){
    const bridge=thames(p,x,z);
    if(!bridge)return;
    const side=Math.abs(bridge.side);
    if(bridge.x> -446&&bridge.x<29&&side+r>(r>.65?8.88:12.76))return null;
    return bridge.y+(side>9?.085:0);
  }
  function thamesBridge(b,lit){
    const green=0x42746c,edge=0x81a990,dark=0x305b55;
    const stone=0xb9b2a8,cream=0xe1d8c5;
    const pos=(x,z,h)=>[x,h,bridgeZ(x)+z];
    const beam=(x,z,y,u,v,h,r,c)=>b.line(...pos(x,z,y),...pos(u,v,h),r,c,6);
    for(let i=0;i<=7;i++){
      const x=bank+i*span;
      b.box(...pos(x,0,.87),6.46,2.65,27.65,stone);
      b.box(...pos(x,0,2.18),7.01,.36,28,cream);
      for(const side of [-1,1])b.cyl(...pos(x,side*13.28,1),1.96,2.61,2.43,stone,8);
      if(i===7)break;
      for(const z of [-12.87,-8.4,0,8.4,12.87]){
        const soffit=u=>bridgeY(u)-.94-Math.max(1.24,bridgeY(u)-2.28)*(2*(u-x)/span-1)**2;
        for(let j=0;j<16;j++){
          const u=x+j*span/16,v=u+span/16;
          const y=soffit(u),h=soffit(v);
          beam(u,z,y,v,z,h,.48,green);
          if(Math.abs(z)<12)continue;
          beam(u,z,y,u,z,bridgeY(u)-.53,.16,edge);
          beam(u,z,bridgeY(u)-.47,v,z,h,.135,green);
        }
      }
    }
    const vertices=[],uv=[],T=SB.T;
    const panels=116;
    for(let j=0;j<panels;j++){
      const x=west+j*(east-west)/panels,u=west+(j+1)*(east-west)/panels;
      const f=bridgeY(x),h=bridgeY(u);
      function strip(r,s,y){
        const a=pos(x,r,f+y),d=pos(u,r,h+y),e=pos(x,s,f+y),g=pos(u,s,h+y);
        vertices.push(...a,...e,...d,...e,...g,...d);uv.push(r,x,s,x,r,u,s,x,s,u,r,u);
      }
      strip(-9,9,0);
      for(const k of [-1,1]){
        strip(k<0?-13.38:9,k<0?-9:13.38,.085);
        const z=k*13.05;
        beam(x,z,f-.25,u,z,h-.25,.41,dark);
        if(j<5||j>panels-7)continue;
        for(const y of [.27,1.17])beam(x,z,f+y,u,z,h+y,.105,green);
        for(let t=0;t<4;t++){
          const v=x+t*(u-x)/4;
          b.box(...pos(v,z,bridgeY(v)+.69),.124,.93,.133,green);
        }
        if(j%8===6){
          b.cyl(...pos(x,z,f+2.47),.117,.237,4.9,dark,7);
          for(const side of [-1,1]){
            const v=x+side*.82;
            beam(x,z,f+4,v,z,f+4.66,.077,green);
            lit.cyl(...pos(v,z,f+4.98),.33,.24,.68,0xffdfa4,8);
            b.cyl(...pos(v,z,f+5.49),.054,.43,.37,dark,8);
          }
        }
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});
    mat.customProgramCacheKey=()=>'westminster';
    mat.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 lane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        lane=uv;`);
      s.fragmentShader='varying vec2 lane;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float x=abs(lane.x);
        vec3 surface=x>8.998?vec3(.467,.438,.402):x>6.6?vec3(.109,.246,.251):vec3(.104,.133,.148);
        if(x<.133||abs(x-6.57)<.132||(abs(x-3.31)<.097&&fract(lane.y*.127)<.53))surface=vec3(.868,.85,.742);
        diffuseColor.rgb=surface;`);
    };
    return new T.Mesh(geom,mat);
  }
  const londonBridge={z:bridgeZ,y:bridgeY,at:thames,floor:thamesFloor,build:thamesBridge,west,east};

  const mills=[[131,12],[152,-122],[139,-225]];
  const villas=Array.from({length:7},(_,i)=>[-208-5*Math.sin(.68*i),-43+18*i]);
  const reefY=z=>.04+7.6*Math.sin(Math.PI*SB.clamp((z-139)/157,0,1));
  function reefWalk(x,z,r=0){
    if(x>=-188-r&&x<=-99+r&&Math.abs(z-29)<1.8+r)return true;
    if(Math.abs(x+186)<1.8+r&&z>=-45-r&&z<67+r)return true;
    return villas.some(([a,b])=>Math.abs(z-b)<1.61+r&&x>=a+2-r&&x< -185+r||
      Math.abs(x-a)<6.2+r&&Math.abs(z-b)<6.2+r);
  }
  function reefFloor(x,z,r){
    const u=Math.abs(x);
    if(u<8.5+r&&z>=139&&z<=296){
      if(u+r>(r>.65?5.68:8))return null;
      return reefY(z);
    }
    // The eastern end meets a dry path. Do not shrink the boardwalk
    // across that joint or a pedestrian cannot take the very first step.
    if(r<=.65&&x>=-101&&x<=-98&&Math.abs(z-29)<1.8-r)return x<=-99?.349:.04;
    if(!reefWalk(x,z,r))return;
    if(r>.65||!reefWalk(x,z,-r))return null;
    return .349;
  }
  function reefBridge(b,lit){
    // Keep a continuous boat passage below the southern road to the island.
    const pad=(x,w,h,tint,y)=>{
      const a=new SB.T.BoxGeometry(w,h,157,1,1,79),pos=a.attributes.position;
      for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+reefY(pos.getZ(i)+217.5));
      a.computeVertexNormals();b.add(a,tint,x,y,217.5);
    };
    pad(0,17,.83,0xe1d7b9,-.433);pad(0,10,.072,0x595f64,-.036);
    for(let s of [-1,1]){
      pad(s*8,.19,.17,0x926248,1.15);pad(s*8,.13,.1,0xb08562,.6);
      pad(s*5.14,.16,.045,0xfff5c1,0);
      for(let z=139;z<=296;z+=2.5)b.box(s*8,reefY(z)+.56,z,.19,1.13,.19,0x794833);
      for(let z=155;z<296;z+=25){
        b.cyl(s*6,reefY(z)-5.32,z,1,1.16,9.84,0xaaa190,10);
        b.cyl(s*7.61,reefY(z)+1.62,z,.081,.23,3.45,0x496665,8);
        lit.ell(s*7.61,reefY(z)+3.43,z,.26,.31,.26,0xffd37d,7);
      }
    }
    for(let z=144;z<296;z+=8)b.box(0,reefY(z)+.022,z,.17,.024,3.51,0xffe594,Math.atan((reefY(z-1)-reefY(z+1))/2));
  }
  function atoll(b,lit,solid,near,wet){
    const plank=0x975d3d,trim=0xfaf1d8,reed=0xc18d5c;
    function pier(a,bx,x,z,w){
      const d=Math.hypot(x-a,z-bx);
      const n=Math.ceil(d/.61),along=a===x;
      for(let i=0;i<n;i++){
        const u=a+(x-a)*(i+.5)/n,v=bx+(z-bx)*(i+.5)/n;
        b.box(u,.184,v,along?w:d/n-.016,.326,along?d/n-.016:w,i%5?0xba8151:0xac724a);
        if(i%10===0)for(const s of [-1,1]){
          const X=u+s*(along?w*.5:0),Z=v+s*(along?0:w*.5);
          b.cyl(X,-.022,Z,.145,.168,1.7,plank,7);
          lit.ell(X,.82,Z,.131,.15,.131,0xffce7e,6);
        }
      }
    }
    pier(-186,29,-99,29,3.6);pier(-186,-45,-186,67,3.6);
    for(const [x,z] of villas){
      pier(x+4,z,-186,z,3.22);
      b.box(x,.187,z,12.36,.313,12.36,plank);
      b.box(x,2.195,z,8.32,3.71,8.8,0xedcd91);
      b.box(x+4.18,2,z,.11,3.05,7.21,0x296278);
      for(let i=-3;i<=3;i++)b.box(x+4.26,2.13,z+i*1.15,.104,3.7,.109,trim);
      const roof=new SB.T.ConeGeometry(7.8,4.08,4).rotateY(Math.PI/4);
      b.add(roof,reed,x,6.02,z);
      for(let j=0;j<9;j++){
        const a=11.2-j*1.21;b.box(x,4+j*.43,z,a,.123,a,0x9b5e32);
      }
      for(const s of [-1,1]){
        for(const t of [-1,1]){
          b.cyl(x+s*5.63,-.28,z+t*5.62,.23,.25,1.21,plank,8);
          b.cyl(x+s*4.69,2.15,z+t*4.68,.135,.169,3.64,plank,8);
          lit.ell(x+s*4.69,3.95,z+t*4.7,.188,.276,.18,0xffce72,8);
        }
        b.box(x,1.44,z+s*4.45,6.8,1.53,.12,0x406e79);
        b.box(x,1.14,z+s*5.85,11.9,.1,.15,trim);
        for(let i=-5;i<=5;i++)b.box(x+i,.71,z+s*5.85,.091,.84,.1,trim);
      }
      solid(x,z,8.6,8.8);
    }
    // Reuse the original island fronds and trunks from the local sea game.
    const rand=SB.R(120901);
    for(let i=0;i<175;i++){
      const x=rand()*318-172,z=rand()*352-212;
      if(near(x,z)||wet(x,z)||![[11,0],[0,11],[-11,0],[0,-11]].some(([a,b])=>wet(x+a,z+b)))continue;
      SB.models.palm(b,x,0,z,5+rand()*6.8);solid(x,z,.68,.68);
    }
  }
  function windmills(scene,b,lit,solid){
    const wheels=[],cream=0xfff0cd,brown=0x724934,green=0x236253,slate=0x473e3d;
    for(const [i,[x,z]] of mills.entries()){
      const y=i===0?16.5:17.48,timber=i===0?green:i===1?0x936748:0x795337;
      // Separate landings over the old industrial quays, under the spinning
      // sails. The access piers lead back to the path on the eastern bank.
      b.box(x,.027,z,26,.48,24,0x95724d);
      b.box(x+17,.03,z,16,.31,4.6,0xb5956c);
      for(let j=-6;j<=6;j++){
        b.box(x+j*2,.29,z,.072,.071,23.86,brown);
        for(const t of [-1,1])b.cyl(x+j*2,-.26,z+t*11.79,.19,.23,1.86,brown,7);
      }
      b.box(x+5.4,2.45,z,20,4.38,11.6,green);
      for(const t of [-1,1]){
        for(let j=-3;j<=3;j++){
          const u=x+5.4+j*2.55,v=z+t*5.86;
          b.box(u,2.7,v,1.72,2.06,.161,cream);
          b.box(u,2.7,v+t*.101,1.43,1.84,.17,0x37616b);
          b.box(u,2.7,v+t*.196,.08,1.87,.083,cream);
          b.box(u,2.7,v+t*.196,1.53,.08,.07,cream);
        }
        b.box(x+6.7,5.76,z+t*3.2,19, .42,7.21,0xac4b2d,t*.425);
        b.box(x+6.7,4.41,z+t*6.46,19.1,.24,.32,cream);
      }
      b.cyl(x,4.21,z,5.91,6.94,7.93,timber,8);
      b.cyl(x,11.11,z,3.36,5.56,9,timber,8);
      for(let j=0;j<22;j++){
        const t=j/22;
        b.cyl(x,6.81+t*8.93,z,5.67-t*2.18,5.7-t*2.18,.08,brown,8);
      }
      b.cyl(x,6.64,z,8.12,7.55,.65,green,16);
      for(let j=0;j<24;j++){
        const u=8*Math.sin(j*Math.PI/12),v=8*Math.cos(j*Math.PI/12);
        b.line(x+u*.61,3.3,z+v*.61,x+u,6.66,z+v,.127,brown,6);
        b.cyl(x+u,7.32,z+v,.099,.122,1.16,cream,6);
        for(const h of [7.19,7.86])b.box(x+u, h,z+v,2.1,.096,.094,cream,0,j*Math.PI/12);
      }
      b.ell(x,y-.4,z,4.21,2.61,4.92,slate,12);
      b.cyl(x,y,z,4.07,4.1,.49,green,14);
      b.line(x,y,z-2,x,y+1,z+8,.61,brown,9);
      lit.ell(x,y+2.79,z,.17,.21,.17,0xffd894,9);
      const blade=new SB.models.Batch();
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);
        const panel=(u,v,w,h,d,c)=>blade.box(u*ca-v*sa,u*sa+v*ca,0,w,h,d,c,0,0,a);
        panel(0,6.7,.34,13.43,.35,brown);
        panel(-1.89,8.61,.16,9.51,.12,brown);
        for(let q=0;q<15;q++)panel(-.55,3.91+q*.66,2.85,.113,.135,cream);
        panel(-.92,8.15,.12,10.51,.18,slate);
        panel(-.98,9.47,1.69,7.69,.046,i===0?0xe4d4ac:i===1?0xece4d2:0xae5137);
      }
      blade.ell(0,0,0,.82,.82,.57,0xb34a29,9);
      const mesh=new SB.T.Mesh(blade.geo(),new SB.T.MeshLambertMaterial({vertexColors:true}));
      mesh.position.set(x,y+1,z+8);mesh.rotation.order='YXZ';
      mesh.rotation.x=-.09;mesh.castShadow=true;mesh.rotation.z=i*.671+.42;
      wheels.push(mesh);scene.add(mesh);
      solid(x+5,z,21,12);solid(x-5,z,4,13);
    }
    scene.userData.animate=t=>{
      for(let i=0;i<wheels.length;i++)wheels[i].rotation.z=.42+i*.671+t*(.38+.075*i);
    };
  }
  return {mills,windmills,villas,reefY,reefWalk,reefFloor,reefBridge,atoll,londonBridge,tours,stoneBridge,atArch,causeway,harbourRoute,harbourPath,harbourPoint,quayRoad,quayStreet,harbourDeck,harbourFloor,harbourBridge,sightDock:launch,onLanding:landingAt,drawLanding:jetty,localVoyage,boardTrip,navigable};
})());
