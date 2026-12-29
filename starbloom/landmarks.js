'use strict';
// Monument anchors use Wikidata P625 (CC0). Geometry and walkable
// forecourts are game models. SkyArc indices follow its metro.js groups.
Object.assign(SB,(()=>{
  const {T}=SB,pi=Math.PI;
  // Photography stops retain their own positions inside the surveyed quarter.
  // Boundaries between adjacent landmarks leave space for shared streets.
  const bounds={
    CAI:920,GIG:385,FCO:630,ATH:470,PEK:[540,226,540],AMS:512,BER:540,YYZ:660,
    SEA:580,DEL:590,CPT:568,SVO:512,IST:468,KUL:702,HKG:[2850,1690,860],
    LAX:454,SIN:193,HNL:550,DXB:860,SYD:[1740,1590,1195],CDG:802,LHR:272,SHARD:590,
    JFK:312,EWR:386,LGA:604,WTC:770,MLE:307,TFU:615,CTU:645,CAN:840,
    BELL:182,PAGODA:645,POTALA:700,PARK:[1570,1100,1840],TAJ:645,
    LAKE:[2310,2770,1960],LIBERTY:545,SANDS:316
  };
  // Public parking and shore lookouts, in projected metres relative to the site.
  const views={
    CAI:[['胡夫金字塔',0,314],['吉萨全景',-203,671],['狮身人面像',511,473]],
    AMS:[['锯木风车',213,53],['颜料风车',223,-106],['榨油风车',235,-218]],
    MLE:[['西岸',0,61],['栈道',-91,29],['泻湖',91,29]],
    LAKE:[['苏堤南口',0,683],['花港观鱼',-584,559],['雷峰夕照',492,199]],
    PARK:[['昆明湖东路',682,41],['长廊东口',168,41],['谐趣园',732,-164]],
    SYD:[['前庭',0,234],['环形码头',-173,185],['植物园',127,211]],
    HKG:[['湾仔会展',399,744],['海滨长廊',244,646],['湾仔码头',565,682]],
    LIBERTY:[['自由岛码头',0,59],['旗杆广场',-79,28],['海港',68,32]],
    LHR:[['泰晤士河南岸',51,188],['河岸步道',19,92],['禧年花园',156,70]],
    BELL:[['国会广场',0,122],['威斯敏斯特',-122,55],['桥头',72,23]],
    TFU:[['塔下',0,255],['滨河公园',-184,102],['东岸',257,122]]
  };
  // Code, name, city, longitude, latitude, peak, entry, radius, model, indices.
  const sights=[
    ['SFO','金门大桥','旧金山',-122.478611,37.819722,227,1388,392],
    ['CAI','吉萨金字塔','吉萨',31.13422,29.97915,146,314,423,1],
    ['GIG','里约山顶雕像','里约热内卢',-43.210464,-22.951916,83,137,176,1.34],
    ['FCO','罗马斗兽场','罗马',12.492222,41.890278,48,151,201,2.72],
    ['ATH','帕特农神庙','雅典',23.726601,37.971527,28,69,124,1],
    ['PEK','八达岭长城','北京',116.00649,40.35428,29,79,141,1.74],
    ['AMS','荷兰风车','赞瑟斯汉斯',4.816389,52.473889,28,78,125,1.21],
    ['BER','勃兰登堡门','柏林',13.377722,52.516272,28,63,111,1],
    ['YYZ','加拿大国家电视塔','多伦多',-79.387147,43.642753,553,378,432,7.15],
    ['SEA','太空针塔','西雅图',-122.3491,47.6204,184,156,220,3.5],
    ['DEL','印度门','新德里',77.229306,28.612864,42,80,113,1.43],
    ['CPT','桌山','开普敦',18.41352,-33.96216,205,240,467,5.1],
    ['SVO','圣瓦西里大教堂','莫斯科 · 红场',37.623056,55.7525,65,118,169,1],
    ['IST','蓝色清真寺','伊斯坦布尔',28.976825,41.005385,68,115,166,1],
    ['KUL','双子塔','吉隆坡',101.711667,3.157778,452,373,438,'KUL',[0]],
    ['HKG','维港天际线','香港',114.17,22.29,484,346,433,'HKG',[0,1]],
    ['LAX','好莱坞山','洛杉矶',-118.321694,34.134103,80,140,179,2.03],
    ['SIN','滨海湾花园','新加坡',103.86527,1.283319,49,87,136,1.53],
    ['HNL','钻石头山','檀香山',-157.81175,21.259722,143,240,348,3.6],
    ['DXB','哈利法塔','迪拜',55.274167,25.197222,828,543,618,'DXB',[0]],
    ['SYD','悉尼歌剧院','悉尼',151.214897,-33.857058,67,234,331],
    ['CDG','埃菲尔铁塔','巴黎',2.294479,48.858296,330,292,351,'CDG',[0]],
    ['LHR','伦敦眼','伦敦',-0.119722,51.503333,135,204,252,'LHR',[0]],
    ['SHARD','碎片大厦','伦敦',-0.086667,51.504444,310,249,306,'LHR',[1]],
    ['PVG','上海中心','上海 · 陆家嘴',121.501,31.2355,632,441,512,'PVG',[0,1,2]],
    ['JFK','帝国大厦','纽约',-73.985556,40.748333,449,261,307,'JFK',[0]],
    ['EWR','范德堡一号','纽约',-73.9785,40.753,427,327,383,'JFK',[1,3]],
    ['LGA','哈德逊广场','纽约',-74.00075,40.753967,334,310,379,'JFK',[2]],
    ['WTC','世贸中心一号楼','纽约',-74.0135,40.713,541,395,466,'JFK',[4]],
    ['MLE','环礁水屋','比亚杜岛',73.456484,3.921906,11,61,110,1],
    ['TFU','天府熊猫塔','成都',104.09222,30.66444,339,255,310,'CTU',[0]],
    ['CTU','成都国际金融中心','成都 · 春熙路',104.078942,30.657782,326,254,311,'CTU',[1]],
    ['PEARL','东方明珠','上海 · 陆家嘴',121.494717,31.241669,468,254,326],
    ['CAN','广州塔','广州 · 海珠',113.319147,23.1092,600,388,453],
    ['BELL','大本钟','伦敦 · 威斯敏斯特',-0.12457,51.50067,96,125,161],
    ['PAGODA','大雁塔','西安 · 大慈恩寺',108.959335,34.219769,64,107,165],
    ['POTALA','布达拉宫','拉萨 · 红山',91.116944,29.657778,126,245,312],
    ['PARK','颐和园','北京 · 万寿山',116.2689,39.9975,83,209,278],
    ['TAJ','泰姬陵','阿格拉',78.041944,27.175,73,230,298],
    ['LAKE','西湖','杭州 · 三潭印月',120.140833,30.2375,72,683,725],
    ['LIBERTY','自由女神像','纽约 · 自由岛',-74.044425,40.689209,93,136,179],
    ['SANDS','滨海湾金沙','新加坡',103.86,1.2825,200,229,317]
  ].map(([key,name,city,lon,lat,peak,entry,radius,model,parts])=>({
    key,name,city,lon,lat,peak,entry,radius,model,parts,bounds:bounds[key],views:views[key]
  }));
  // Ground centres in the local east/south tangent plane, half bases and heights.
  const pyramids=[[0,0,115.2,146.5],[-361,350,107.6,136.4],[-655,739,51.7,65.2],
    [221.5,31.25,22.35,31],[221,90,22.74,30],[221,141.25,22.6,30],
    [-658,837,15.72,22],[-712.75,836.25,15.51,22],[-765,837.75,14.35,22]];
  function sightFloor(p,x,z,r){
    if(p.monument.key==='PEK'){
      const h=SB.wallFloor(x,z,r);
      if(h!==undefined)return h;
    }
    if(p.monument.key==='LAKE'){
      const u=Math.abs(x-465),v=z-402;
      if(v>16-r&&v<41.02+r&&u<4.49+r){
        if(r>.65||u>3.91-r)return null;
        return Math.min(46,1+Math.max(0,Math.floor((41.01-v)/.52)))*9.77/46;
      }
      const d=Math.max(u,Math.abs(v))+.41421356*Math.min(u,Math.abs(v));
      if(d<18.6+r){
        if(r>.65||d<15.42+r||d>18.05-r)return null;
        return 9.77;
      }
    }
    if(p.monument.key==='SYD'){
      const u=Math.abs(x);
      if(u<57+r&&z>-91-r&&z<59.5+r){
        if(r>.65||u>55.5-r||z<-90+r)return null;
        return 8.36;
      }
      if(u<37&&z>59&&z<=92){
        if(r>.65||u>37-r||Math.abs(x-17.6*Math.round(x/17.6))<r+.09)return null;
        return .27+Math.min(40,1+Math.floor((92-z)/.826))*8.09/40;
      }
      if(u<55+r&&u>37-r&&z<63+r&&z>58-r)return null;
      if(u<63.5&&z>-97&&z<101)return .27;
    }
    if(p.monument.key==='ATH'){
      const edge=Math.min(36.1-Math.abs(x),16.85-Math.abs(z));
      if(edge>-r&&r>.65)return null;
      if(edge>=0)return Math.min(4,1+Math.floor(edge/.445))*.3;
    }
    if(p.monument.key==='FCO'){
      const u=Math.abs(x),v=Math.abs(z);
      if(Math.hypot(u/77,v/66)<1+r/70&&Math.hypot(u/46,v/35)>1-r/35&&Math.min(u,v)>4.4-r)return null;
    }
    if(p.monument.key==='MLE'){
      const h=SB.reefFloor(x,z,r);
      if(h!==undefined)return h;
    }
    if(p.monument.key==='AMS'){
      if(SB.mills.some(([u,v])=>Math.abs(x-u)<13+r&&Math.abs(z-v)<12+r))return .27;
    }
    return .04;
  }
  function panorama(p,scene,b,lit,solid,rng){
    const code=p.monument.key,x=0,z=0;
    const ivory=0xeee1bc,sand=0xca9160,red=0xc64e37,rock=0x8c8478,teal=0x388e81,glass=0x467d9c,
      copper=0x84624a,black=0x32414c,white=0xe6edf1;
    const box=(u,y,v,w,h,d,c,a=0)=>b.box(x+u,y,z+v,w,h,d,c,0,a);
    const col=(u,y,v,r,h,c,t=r,n=14)=>b.cyl(x+u,y+h/2,z+v,t,r,h,c,n);
    const bar=(u,y,v,l,g,k,r,c)=>b.line(x+u,y,z+v,x+l,g,z+k,r,c,7);
    const point=(u,y,v,c,r)=>lit.ell(x+u,y,z+v,r,r,r,c,8);
    const block=(u,v,w,d)=>solid(x+u,z+v,w,d);
    function arch(u,y,v,width,height,color){
      for(const s of [-1,1])box(u+s*width*.5,height*.5+y,v,1.8,height,3.1,color);
      for(let j=0;j<14;j++){
        const a=j*pi/14,d=a+pi/14;
        bar(u+width*.5*Math.cos(a),height+width*.5*Math.sin(a)+y,v,
          u+width*.5*Math.cos(d),height+width*.5*Math.sin(d)+y,v,1.14,color);
      }
    }
    if(code==='CAI'){
      const limestone=0xd6aa6e,cap=0xf5deb1;
      // Each exposed course has a ledge and riser. Use one batched surface
      // for every pyramid and leave the desert tracks in the original survey.
      for(const [u,v,r,h] of pyramids){
        const n=Math.floor(h/.782);
        for(let i=0;i<n;i++){
          const a=i/n,w=2*r*(1-a),t=h/n;
          if(u===-361&&a>.82){
            const top=new T.ConeGeometry(w/Math.SQRT2,h*(1-a),4).rotateY(pi/4);
            b.add(top,cap,u,(1+a)*h*.5,v);break;
          }
          const stone=u===-655&&a<.24?[0xaf7454,0xb17d5d]:[0xdcb37b,0xd4a76b,0xd8ac73,0xd9af79];
          box(u,(i+.5)*t,v,w,t+.001,w,stone[Math.floor(rng()*stone.length)]);
        }
        block(u,v,2*r,2*r);
      }
      // East-facing limestone body, forepaws, headcloth, and the stele
      // between the paws. Gaps on either side of the stele remain open.
      const face=0xc7915a,cheek=0xdba665,groove=0xa37242;
      const stone=(u,h,v,a,d,w,c)=>b.ell(385+u,h,432+v,a,d,w,c,18);
      box(385,.37,432,75,.74,21,limestone);
      stone(-11,3.8,0,26.2,5.7,8.7,limestone);
      stone(5,6,0,11.3,5.91,7.9,cheek);
      stone(-23,3.9,0,13.5,5.2,9.31,face);
      for(const s of [-1,1]){
        stone(-21,3.4,8*s,14,3.18,2.96,limestone);
        stone(15.1,2.63,6.21*s,20.6,2.64,3.04,face);
        for(let i=-2;i<=2;i++)stone(32,1.91,s*6.17+i*1.11,4.32,1.54,.69,cheek);
        stone(3.73,9,4*s,6.7,3.94,2.71,face);
        stone(5.54,13.4,3.37*s,3.3,5.83,1.21,limestone);
        for(let j=0;j<9;j++){
          box(393.41,10.43+j*.919,432+s*(3.13+.091*j),.36,.092,1.5,groove);
        }
      }
      stone(6.7,14.9,0,4.55,5.39,4.08,cheek);
      stone(6.61,18.7,0,4.67,1.96,4.16,limestone);
      stone(9.86,14.61,0,1.4,3.48,2.87,face);
      stone(9.1,12.12,0,1.9,1.74,1.98,cheek);
      box(395.6,17.96,432,.49,.39,7.1,groove);
      for(const s of [-1,1]){
        stone(8,15.04,3.86*s,.91,1.32,.38,face);
        stone(11.19,15.8,1.26*s,.12,.174,.75,groove);
        stone(11.15,16.25,1.27*s,.25,.214,1.01,limestone);
        stone(10.71,14.59,1.65*s,.61,.73,.73,cheek);
      }
      stone(11.07,13.28,0,.21,.128,1.28,groove);
      box(406.6,2.53,432,.58,4.29,2.47,groove);
      block(374,432,54,19.4);
      for(const s of [-1,1])block(410,432+s*6,23,6.5);
      block(406.6,432,1,2.6);

    }else if(code==='FCO'){
      // Elliptical arcades with an open southern entrance. Building each
      // pier separately keeps the galleries and arena at walking level.
      const turns=80;
      for(let i=0;i<turns;i++){
        const a=(i+.5)*2*pi/turns,m=a+pi/turns,u=Math.sin(a),v=Math.cos(a);
        const X=u*34.4,Z=v*28.8,L=Math.hypot(34.4*v,28.8*u)*2*pi/turns;
        const t=Math.atan2(28.8*Math.sin(m),34.4*Math.cos(m));
        const cx=Math.sin(m)*34.4,cz=Math.cos(m)*28.8;
        const levels=v<-.07||u<-.92?3:v<.11?2:1;
        const plaster=[0xd8b38e,0xbc9169,0xd6ac7d,0xd4bd95,0xe6c89a][(i*13)%5];
        for(let j=0;j<levels;j++){
          const h=j*4.45;
          box(X,h+1.95,Z,.92,3.96,1.66,plaster,a);
          col(X+u*.84,h,Z+v*.84,.245,3.58,ivory,.21,8);
          for(const d of [.2,3.55])box(X+u*.77,h+d,Z+v*.77,.86,.22,.82,ivory,a);
          box(cx,h+4.14,cz,L+.14,.81,1.82,plaster,t);
          box(cx,h+4.42,cz,L+.19,.16,2.04,ivory,t);
          const rad=L*.5-.41;
          for(let k=0;k<7;k++){
            const ang=(k+.5)*pi/7,q=rad*Math.cos(ang);
            const z=cz-q*Math.sin(t),x=cx+q*Math.cos(t);
            b.box(x,h+2.82+rad*Math.sin(ang),z,.47,.64,1.63,k===3?ivory:plaster,0,t,0);
          }
        }
        if(levels===3){
          box(cx,15.21,cz,L+.04,3.78,1.65,plaster,t);
          box(cx,17.09,cz,L+.21,.45,2.04,ivory,t);
          if(i%2)box(cx+Math.sin(t)*.87,15.27,cz+Math.cos(t)*.87,.87,1.36,.18,black,t);
        }
        block(X,Z,1.08+Math.abs(u)*.77,1.08+Math.abs(v)*.77);
        if(Math.abs(Math.sin(m*2))<.21)continue;
        for(let j=0;j<7;j++){
          const radius=18+j*1.58,span=radius*.082;
          box(Math.sin(m)*radius,j*.56+.33,Math.cos(m)*(radius-4),span,.67+j*1.14,1.76,j%3?0xbd997a:0xcdaa88,m);
        }
      }
    }else if(code==='ATH'||code==='BER'){
      const warm=0xd6c4a1,marble=0xf1e0bc,shade=0xa8906c,trim=0xf7edce;
      // A fluted shaft, three annulets, an echinus and a square abacus.
      // Modulate the shared rim instead of drawing individual flutes.
      function doric(u,v,y,r,h){
        const shaft=new T.CylinderGeometry(r*.78,r,h-1.03,40,1,true);
        const pos=shaft.attributes.position;
        for(let i=1;i<pos.count;i++)if(i%41%2)
          pos.setXYZ(i,pos.getX(i)*.961,pos.getY(i),pos.getZ(i)*.961);
        shaft.computeVertexNormals();
        b.add(shaft,marble,u,y+(h-1.03)*.5,v);
        col(u,y+h-1.07,v,.81*r,.59,marble,1.22*r,20);
        for(let i=0;i<3;i++)col(u,y+h-1.22+i*.09,v,.836*r,.062,warm,.836*r,20);
        box(u,y+h-.245,v,2.44*r,.5,2.44*r,trim);
        block(u,v,1.96*r,1.96*r);
      }
      if(code==='ATH'){
        // East and west porticoes have eight columns. The long sides
        // share the corner shafts with the two rows of seventeen.
        for(let i=0;i<4;i++)box(0,.3*(i+.5),0,72.2-i*.89,.301,33.7-i*.89,i%2?warm:marble);
        for(let s of [-1,1]){
          for(let i=-3.5;i<=3.5;i++)doric(s*32.96,i*4.13,1.2,.963,10.46);
          for(let i=-7;i<=7;i++)doric(i*4.12,s*14.455,1.2,.963,10.46);
          // Part of the cella wall survives. A gap in the masonry leads
          // from the ambulatory into the open courtyard.
          for(let k of [-1,1]){
            for(let j=0;j<11;j++){
              const len=19.9-Math.max(0,j-4)*.86;
              box(k*(23-len*.5),1.655+.91*j,s*9.35,len,.91,1.4,j%3?warm:shade);
            }
            block(k*13.05,s*9.35,19.9,1.4);
            box(s*22.5,6.33,k*6.38,1.5,10.3,5.47,warm);
            block(s*22.5,k*6.38,1.5,5.47);
          }
          for(let j=-3;j<=3;j++)doric(j*4.7,s*6,1.2,.67,7.73);
          box(0,9.31,s*6,30,.82,1.7,marble);
          for(let j=-16;j<=16;j++){
            const u=j*2.06;
            box(u,13.4,s*15.28,.87,1.09,.41,shade);
            for(const a of [-.29,0,.29])box(u+a,13.4,s*15.51,.124,1.06,.14,trim);
          }
          for(let j=-7;j<=7;j++)box(s*33.94,13.4,j*2.06,.44,1.09,.87,shade);
          for(const [h,dy,w,d,c] of [[12.18,1.05,68.3,2.06,warm],[13.36,1.32,67.98,1.89,marble],[14.27,.52,69.34,2.72,trim]]){
            box(0,h,s*14.46,w,dy,d,c);box(s*(w-d)*.5,h,0,d,dy,28.86,c);
          }
          // Recessed tympanum and the two raking cornices.
          const face=new T.Shape();
          face.moveTo(-15.73,0);face.lineTo(0,3.54);face.lineTo(15.73,0);face.closePath();
          b.add(new T.ExtrudeGeometry(face,{depth:2.08,bevelEnabled:false}).translate(0,0,-1.04),
            warm,s*33.27,14.48,0,0,pi/2);
          for(const k of [-1,1]){
            b.box(s*33.27,16.34,k*7.97,2.85,.49,16.6,trim,k*.218);
            for(let j=1;j<8;j++){
              const v=k*j*1.85,h=2.52-.294*j;
              b.ell(s*34.34,14.54+h*.33,v,.46,h*.34,.57,marble,8);
              b.ell(s*34.34,14.54+h*.787,v,.32,.31,.33,trim,8);
            }
          }
        }
      }else{
        // Pariser Platz lies to the east. The five carriage passages
        // are open between the paired piers and their partition walls.
        for(const s of [-1,1]){
          for(const z of [-14,-8.77,-3.57,3.57,8.77,14])doric(s*5.09,z,.03,.936,14.34);
          for(let i=-15;i<=15;i++){
            box(6.12*s,16.82,i, .36,1.05,.48,warm);
            box(6.12*s,18.42,i, .58,.34,.44,trim);
          }
          box(0,5.56,s*23.74,10.4,11.1,13.95,warm);
          box(0,11.54,s*23.74,13.8,.92,16.86,marble);
          box(0,12.29,s*23.74,14.2,.6,17.4,shade);
          block(0,s*23.74,10.4,13.95);
          for(const n of [-1,1])for(let j=0;j<5;j++){
            doric(6.04*n,s*(18+j*2.94),.035,.565,10.92);
            box(5.24*n,5.71,s*(18+j*2.94),.18,6.21,1.41,shade);
          }
        }
        for(const z of [-14,-8.77,-3.57,3.57,8.77,14]){
          box(0,7.02,z,9.77,14,1.29,warm);block(0,z,9.86,1.31);
          box(0,10.82,z,9.72,.31,1.56,marble);
        }
        for(const [h,dy,w,d,c] of [[15.12,1.55,12.36,31.6,warm],[15.96,.23,12.94,32,trim],
          [16.97,1.87,12.27,31.61,marble],[18.1,.57,13.45,32.89,warm],[18.7,.73,13.81,33.12,trim],
          [19.66,1.39,12.3,31.71,marble],[20.4,.28,12.8,32.14,trim],[20.94,.85,9.27,11.62,warm]])
          box(0,h,0,w,dy,d,c);
        for(let j=-15;j<=15;j++)box(6.15,19.73,j,.12,1.02,.81,j%2?shade:warm);
        const green=0x558779,patina=0x457464;
        for(let j=0;j<4;j++){
          const z=(j-1.5)*1.46;
          b.ell(1.57,22.74,z,1.25,.597,.42,green);
          bar(2.24,22.81,z,2.94,23.97,z,.396,patina);
          b.ell(3.13,23.97,z,.54,.35,.29,green);
          bar(3.25,24,z,3.68,23.53,z,.226,green);
          for(let s of [-1,1]){
            bar(2.92,24.16,z+s*.14,2.85,24.61,z+s*.2,.079,green);
            for(let k of [-1,1]){
              const a=1.62+k*.78,lift=k*s*(j%2?1:-1)>0?.39:0;
              bar(a,22.72,z+.24*s,a+.22,22.02+lift,z+.29*s,.15,green);
              bar(a+.22,22.02+lift,z+.29*s,a-.21,21.38+lift,z+.29*s,.125,patina);
            }
          }
          bar(3.51,23.59,z,-1.89,23.09,0,.042,green);
        }
        for(const s of [-1,1]){
          b.add(new T.TorusGeometry(.77,.108,6,22),green,-1.99,22.21,s*1.19);
          for(let j=0;j<5;j++){
            const a=j*pi*.2,dx=.77*Math.sin(a),dy=.77*Math.cos(a);
            bar(-1.99-dx,22.21-dy,s*1.19,-1.99+dx,22.21+dy,s*1.19,.05,green);
          }
          for(let j=0;j<6;j++)bar(-2.17,23.46,0,-2.76-j*.15,25.46-.216*j,s*(1.19+j*.14),.119,green);
        }
        box(-1.93,22.08,0,2.05,.37,2.3,patina);
        col(-1.9,22.19,0,.58,1.54,green,.25);
        b.ell(-1.87,23.82,0,.29,.58,.43,patina);
        b.ell(-1.87,24.53,0,.29,.32,.29,green);
        bar(-1.98,24.14,0,-1.39,24.46,1.13,.151,green);
        col(-1.39,22.01,1.13,.061,4.28,green);
        b.add(new T.TorusGeometry(.416,.093,5,19),green,-1.39,25.73,1.13,0,pi/2);
        for(const s of [-1,1])bar(-1.39,26.23,1.13,-1.39,26.51,1.13+.69*s,.096,green);
      }
    }else if(code==='YYZ'||code==='SEA'){
      const needle=code==='SEA',h=needle?38:53;
      col(0,0,0,needle?1.9:4.7,h+3,white,1.12);
      for(const s of [-1,1])bar(s*6,0,0,s*1.15,h-3,0,.68,white);
      col(0,h-4,0,2,3,white,10,28);col(0,h-1,0,9,3.1,glass,8.2,28);
      col(0,h+2,0,11,1.61,white,5.83,28);col(0,h+3.61,0,4.7,3.7,needle?red:white,1.5,18);
      col(0,h+7.3,0,.58,needle?7:17,red,.2);block(0,0,13,12);
    }else if(code==='DEL'){
      arch(0,0,0,13,13,0xd39d6a);
      for(const s of [-1,1]){
        box(11*s,9,0,6.83,18,12,sand);box(11*s,12,0,7.42,2,13,ivory);
        block(11*s,0,7,12);
      }
      box(0,21,0,30,5.8,12,sand);box(0,24,0,32,1.15,13,ivory);
      box(0,26,0,24,4,11,sand);col(0,28,0,4.35,1.79,copper);
    }else if(code==='IST'){
      const roof=0x617f97,lead=0x4b677f,wall=0xd8c6ab,window=0x3b5369,edge=0xf0daaf,gold=0xe7ac38;
      const bulb=(x,y,z,r,h,c,n=16)=>b.ell(x,y,z,r,h,r,c,n);
      function dome(u,y,v,r,h,trim=false){
        col(u,y-1.15,v,r*1.02,1.2,wall,r*1.02,24);
        col(u,y-.18,v,r*1.036,.36,lead,r*1.036,24);
        b.add(new T.SphereGeometry(1,trim?12:32,trim?6:12,0,2*pi,0,pi/2).scale(r,h,r),roof,u,y,v);
        if(!trim){
          for(let j=0;j<16;j++){
            const a=j*pi/8;
            for(let i=0;i<8;i++){
              const pt=k=>[u+1.003*r*Math.sin(a)*Math.cos(k*pi/16),y+1.003*h*Math.sin(k*pi/16),v+1.003*r*Math.cos(a)*Math.cos(k*pi/16)];
              bar(...pt(i),...pt(i+1),.097,0x94a1a7);
            }
            box(u+Math.sin(a)*r,y-2.31,v+Math.cos(a)*r,.88,2.13,.64,window,a);
          }
        }
        col(u,y+h,v,.116,trim?1.16:2.85,gold,.05);
        bulb(u,y+h+(trim?.32:.78),v,trim?.18:.36,trim?.3:.68,gold,10);
        if(!trim)b.add(new T.TorusGeometry(.47,.113,4,17,pi*1.63).rotateZ(pi*.685),gold,u,y+h+2.68,v);
      }
      // The north portico and the covered walk around the open courtyard
      // use the same eight-metre bays as the small domes above them.
      const step=8.22;
      box(0,6.29,0,59.6,12.55,57.2,wall);block(0,0,59.6,57.2);
      box(0,12.31,0,61,1.25,58.83,ivory);
      box(0,16.05,0,47.37,8.18,46.51,wall);
      box(0,20.25,0,48.26,.97,47.32,edge);
      for(const s of [-1,1]){
        for(const k of [-1,1]){
          for(let i=-5;i<=5;i++){
            const a=i*5.19;
            for(let j=0;j<2;j++){
              const h=3.05+j*5.72;
              const u=s*(29.85-.058*k),v=28.7*k;
              if(s===1){
                box(a,h,v,2.16,2.99,.33,window);
                b.ell(a,h+1.37,v,1.07,1.49,.19,window,10);
                box(a,h+.39,v+k*.23,.15,3.73,.12,ivory);
              }
              if(k===1){
                box(u,h,a,.35,2.99,2.16,window);
                b.ell(u,h+1.37,a,.19,1.49,1.07,window,10);
                box(u+s*.22,h+.39,a,.12,3.73,.15,ivory);
              }
            }
          }
          col(15*s,18,15*k,6.49,4.5,wall);
          dome(15*s,22.4,15*k,6.51,5.23);
          for(let j=0;j<3;j++)dome(25.27*s,13.9,22*k-j*7.12*k,3.67,3.22,true);
          col(s*10.69,21.9,k*10.69,1.65,10.31,wall,1.4);
          dome(s*10.69,32.21,k*10.69,1.76,2.38,true);
        }
        col(14.25*s,20,0,11.43,5.52,wall);
        dome(14.25*s,25.5,0,11.43,9.58);
        col(0,20,14.25*s,11.43,5.52,wall);
        dome(0,25.5,14.25*s,11.43,9.58);
      }
      col(0,17.06,0,13.39,15.1,wall,12.03,32);
      dome(0,32.15,0,12.04,11.15);
      const n=-32.54;
      function pier(x,z){
        col(x,0,z,.66,6.14,ivory,.48,12);col(x,5.97,z,.49,.82,edge,.84,10);
        block(x,z,1.31,1.31);
      }
      const bay=(x,z,along)=>{
        box(x,10.55,z,8.34,1.1,8.34,ivory);
        dome(x,11.14,z,4.01,3.14,true);
        for(const s of [-3.09,3.09]){
          for(let i=0;i<8;i++){
            const at=j=>{
              const v=step*.5*Math.cos(j*pi/8),y=6.49+3.34*Math.sin(j*pi/8);
              return along?[x+v,y,z+s]:[x+s,y,z+v];
            };
            bar(...at(i),...at(i+1),.51,wall);
          }
        }
      };
      for(let i=-3;i<=3;i++)for(const z of [n,n-step*5]){
        bay(step*i,z,true);
        for(let s of [-1,1])for(const t of i===3?[-1,1]:[-1])pier(step*(i+.5*t),z+3.09*s);
      }
      for(const s of [-1,1]){
        for(let j=1;j<=4;j++){
          const x=step*3*s,z=n-step*j;
          bay(x,z,false);
          if(j<4)for(let t of [-1,1])pier(x+3.09*t,z-step*.5);
        }
        // Four minarets on the prayer hall, two on the outer courtyard.
        for(const v of [30.25,-30.25,-76.15]){
          const u=s*31.14,count=v<-50?2:3,h=count===2?46.55:53.2;
          block(u,v,5.15,5.15);
          col(u,0,v,2.72,10.2,wall,2.32,12);
          col(u,10.1,v,2.33,3.56,ivory,1.53,12);
          col(u,13.66,v,1.53,h-13.66,wall,.98,20);
          for(let i=0;i<count;i++){
            const base=h-7-i*10.72;
            col(u,base-1.79,v,1.32,1.87,ivory,2.31,18);
            col(u,base,v,2.39,.24,edge,2.39,18);
            col(u,base+1.1,v,2.39,.16,ivory,2.39,18);
            for(let j=0;j<16;j++){
              const a=j*pi/8;
              col(u+2.24*Math.sin(a),base,v+2.24*Math.cos(a),.103,1.15,ivory,.099,4);
            }
          }
          col(u,h-.19,v,1.47,10.91,lead,.083,20);
          col(u,h+10.61,v,.128,2.52,gold,.048);
          bulb(u,h+11.55,v,.29,.51,gold);
          point(u,h+13.09,v,gold,.21);
        }
      }
      col(0,0,-53,3.22,1.19,ivory,3.22,8);
      col(0,.94,-53,2.51,4.76,wall,2.51,8);block(0,-53,6.44,6.44);
      dome(0,5.66,-53,3.96,2.14,true);
    }else if(code==='SVO'){
      const brick=0xb3402d,wall=0xc34f34,green=0x168269,gold=0xf2bd51,shade=0x682d2b;
      const palettes=[[green,ivory],[0x3e81bc,ivory],[brick,0xe4b84c],[green,0x83b655],
        [0xda7036,green],[green,0xedc561],[brick,ivory],[0x4186bc,0xe2aa4c]];
      const ring=(u,y,v,r,h,c,t=r)=>col(u,y,v,r,h,c,t,8);
      function cross(u,y,v){
        b.ell(u,y,v,.475,.656,.475,gold,10);
        col(u,y+.27,v,.092,2.36,gold,.086,6);
        box(u,y+1.88,v,1.37,.139,.133,gold);
        box(u,y+2.32,v,.74,.108,.12,gold);
        b.box(u,y+1.11,v,1.05,.123,.133,gold,0,0,.39);
      }
      // Onion roofs are alternating strips of a single surface of
      // revolution. The angular phase changes up the profile for the ribs.
      function onion(u,y,v,r,j){
        const profile=[[.62,0],[.82,.13],[.96,.36],[1,.59],[.95,.84],[.84,1.04],
          [.68,1.23],[.43,1.49],[.232,1.7],[.109,1.91],[.023,2.18]];
        const rows=profile.length,n=j%2?16:20,points=[[],[]],idx=[[],[]];
        for(let a=0;a<n;a++){
          const stripe=a%2,p=points[stripe],faces=idx[stripe],offset=p.length/3;
          for(let i=0;i<rows;i++){
            const [radius,h]=profile[i],twist=j%3===0?.92*h:j%3===1?0:.165*(i%2);
            for(let q=0;q<=3;q++){
              const theta=(a+q/3)*2*pi/n+twist,rad=r*radius*(q===0||q===3?.975:1.031);
              p.push(rad*Math.sin(theta),r*h,rad*Math.cos(theta));
              if(q&&i){
                const m=offset+i*4+q;
                faces.push(m-5,m-4,m,m,m-1,m-5);
              }
            }
          }
        }
        for(let a=0;a<2;a++){
          const geo=new T.BufferGeometry();
          geo.setAttribute('position',new T.Float32BufferAttribute(points[a],3));
          geo.setIndex(idx[a]);geo.computeVertexNormals();
          b.add(geo,palettes[j][a],u,y,v);
        }
        cross(u,y+r*2.18,v);
      }
      function drum(u,v,bottom,r,h){
        ring(u,bottom,v,r,h,wall);
        ring(u,bottom-.51,v,r*1.095,.89,ivory);
        for(let i=0;i<8;i++){
          const a=(i+.5)*pi/4,c=Math.cos(a),s=Math.sin(a);
          const x=u+s*r*.93,z=v+c*r*.93;
          box(x,bottom+.52*h,z,r*.455,h*.72,.31,ivory,a);
          box(x+s*.19,bottom+.52*h,z+c*.19,r*.292,h*.633,.27,shade,a);
          for(let j=0;j<3;j++)box(x+s*.36,bottom+(.34+.18*j)*h,z+c*.36,r*.3,.17,.216,brick,a);
          col(u+Math.sin(i*pi/4)*r,bottom,v+Math.cos(i*pi/4)*r,.259,h,ivory,.25,6);
        }
        ring(u,bottom+h,v,r,1.06,ivory,r*1.16);
        ring(u,bottom+h+.98,v,r*1.23,.69,green);
      }
      function gables(u,y,v,r,n){
        for(let i=0;i<n;i++){
          const a=i*2*pi/n,s=Math.sin(a),c=Math.cos(a),d=r*1.83/n;
          const x=u+s*r,z=v+c*r;
          for(const t of [-1,1]){
            bar(x+t*c*d*1.48,y,z-t*s*d*1.48,x,y+d*2.23,z,.347,ivory);
            bar(x+t*c*d*.91,y,z-t*s*d*.91,x,y+d*1.33,z,.278,green);
          }
          b.ell(x,y+.36,z,.455,.49,.455,gold,8);
        }
      }
      ring(0,0,0,29.58,6.48,brick);
      ring(0,5.49,0,30.68,1.17,ivory);
      ring(0,6.5,0,30.99,4.39,green,24.86);
      for(let i=-2;i<=2;i++)block(0,i*11.57,i===0?55:Math.abs(i)===1?48:32,11.56);
      drum(0,0,6.8,12.21,18.4);
      ring(0,26.26,0,12.83,26.49,brick,2.39);
      for(let i=0;i<8;i++){
        const a=i*pi/4,c=Math.cos(a),s=Math.sin(a);
        bar(12.87*s,26.4,12.87*c,2.46*s,52.54,2.46*c,.364,ivory);
        for(let k=0;k<7;k++){
          const y=30.5+3.15*k,d=10.52-1.16*k,q=a+pi/8;
          const x=d*Math.sin(q),z=d*Math.cos(q);
          b.box(x,y,z,1.61,.97,.79,k%2?green:gold,0,q,pi/4);
        }
      }
      gables(0,26.27,0,12.45,16);gables(0,30,0,10.81,16);
      drum(0,0,52.43,2.32,2.04);
      col(0,55.9,0,2.06,1.2,gold,2.73);
      b.ell(0,57.69,0,2.99,2.73,2.99,gold);
      col(0,58.46,0,2.61,4.21,gold,.083);cross(0,62.66,0);
      for(let i=0;i<8;i++){
        const a=i*pi/4,u=21.46*Math.sin(a),v=21.46*Math.cos(a),large=i%2===0,r=large?7.32:5.18;
        ring(u,0,v,r,17.69,brick);
        block(u,v,r*1.94,r*1.94);
        for(let j=0;j<3;j++)ring(u,2.46+j*4.19,v,r*1.06,.65,ivory);
        drum(u,v,12.22,r,large?9.69:5.91);
        const h=large?23.81:19.94;
        gables(u,h,v,r*.958,8);
        ring(u,h,v,r*1.08,4.16,brick,r*.58);
        drum(u,v,h+3.45,r*.623,large?4.71:3.28);
        onion(u,h+(large?9.68:8.38),v,r*.939,i);
      }
      for(const s of [-1,1]){
        // Two covered, sloping porches at the main entrance.
        const x=s*13.25;
        box(x,3.94,24,6.17,7.83,13.3,brick);block(x,24,6.17,13.3);
        b.box(x,9.23,24,6.8,1.21,14.93,green,.38);
        for(let i=0;i<7;i++)box(x,6.44-.753*i,23.23+i*1.25,6.46,.758,1.29,ivory);
      }
    }else if(code==='SIN'){
      for(let i=-3;i<=3;i++){
        const u=14*i,v=Math.cos(i*2)*10,h=19+rng()*14;
        col(u,0,v,2.5,h,teal,1.48);
        for(let j=0;j<12;j++){
          const a=j*pi/6;
          bar(u,h*.56,v,u+Math.cos(a)*8,h,v+Math.sin(a)*8,.25,0x9d497f);
        }
        col(u,h-1,v,5.1,1.5,0x74a457,8.4);block(u,v,4,4);
      }
    }else return false;
    return true;
  }
  const lakeBeacons=[[-121,-212],[-33,-154],[52,-223]];
  // Deck and hull samples share these abutments and pier locations.
  const spanHeight=z=>.04+75*SB.clamp((1368.5-Math.abs(z))/592,0,1);
  function spanWater(x,z,under){
    const u=Math.abs(x),v=Math.abs(z);
    if(!under&&u<13.9||v>=1018)return false;
    if(v>623&&v<657&&u<26||v>963&&v<978&&u<18)return false;
    return true;
  }
  return {pyramids,panorama,sights,sightFloor,spanWater,spanHeight,lakeBeacons};
})());
