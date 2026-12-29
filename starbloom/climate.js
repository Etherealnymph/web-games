'use strict';
// The sphere, atlas and ground use one position. Terrain is sampled in world
// metres, never relative to the place where the player first touched down.
Object.assign(SB,(()=>{
  const {earthGeo:G,T}=SB,profiles={};
  const details={
    ice:['极地冰盖',0xe7f5ff,0x6492ad,0xb6d6e4,0xc5e8fa,0x86a3c6],
    alpine:['雪峰高原',0x92a49e,0x385c67,0x9fa4a5,0xdde8ef,0x84b2d9],
    desert:['流动沙丘',0xe6b066,0x929743,0xae6034,0xf8dab0,0x8fc4d7],
    canyon:['红岩峡谷',0xc67e50,0x96a352,0x87432e,0xffdfb7,0x67b7d9],
    grass:['风吹草原',0xb0bb63,0x56794c,0x96896a,0xf6e6bd,0x82c2e1],
    forest:['北境松林',0x567f65,0x275855,0x788a8d,0xc6dfdf,0x7aa4ca],
    taiga:['雪原针林',0xd9ecf1,0x33585c,0x8094a9,0xe3f1fa,0x6fa6d6],
    meadow:['山谷牧场',0x88b66a,0x578542,0x8e9378,0xe5f0ea,0x72b5e7],
    savanna:['金色稀树原',0xd4b254,0x5c7b37,0xab7950,0xffe0b1,0x9bc2dd],
    jungle:['热带雨林',0x4c9b62,0x156242,0x657b65,0xc1e3d7,0x69b9cb],
    bamboo:['竹海丘陵',0x7aaf6c,0x469070,0x6d8686,0xdcebe1,0x85b2ce],
    blossom:['樱花山麓',0x99bb73,0xe59eb7,0x927d84,0xffebeb,0x9ec8e7],
    ocean:['远洋航道',0x297aa8,0x336d8c,0x295673,0xdaebf5,0x468dc7],
    reef:['珊瑚海域',0x19adb0,0x197786,0x14a1a6,0xcdede9,0x3eaedb],
    pack:['浮冰海域',0x5285a0,0x8eb8ce,0x537697,0xd8ebff,0x7596c4]
  };
  for(const [type,[name,soil,leaf,rock,mist,sky]] of Object.entries(details)){
    profiles[type]={type,name,soil,leaf,rock,mist:new T.Color(mist),sky:new T.Color(sky)};
  }
  function landform(x,z,h=G.altitude(x,z)){
    const lon=G.wrap(x)/G.scale,lat=-z/G.scale,a=Math.abs(lat);
    if(a>69||lat<-58)return profiles.ice;
    if(a>56)return profiles.taiga;
    if(lon> -124&&lon< -103&&lat>30&&lat<42||lon>118&&lon<141&&lat< -20&&lat> -31)return profiles.canyon;
    if((lat>16&&lat<34&&lon> -17&&lon<74)||(lat>37.5&&lat<45.5&&lon>74&&lon<106)||
       (lat< -17&&lat> -30&&lon>11&&lon<23))return profiles.desert;
    if(h>143||lat>27&&lat<36&&lon>78&&lon<99)return profiles.alpine;
    if(lon>31&&lon<41&&lat> -14&&lat<9)return profiles.savanna;
    if(lon>166&&lon<179&&lat<-34&&lat>-48)return profiles.meadow;
    if(a<11||a<21&&lon>94&&lon<157||lon< -42&&lon> -78&&lat<3&&lat> -15)return profiles.jungle;
    if(a<23&&lon>-17&&lon<50)return profiles.savanna;
    if(lon>129&&lon<146&&lat>30&&lat<44)return profiles.blossom;
    if(lon>99&&lon<122&&lat>20&&lat<33.5)return profiles.bamboo;
    if(a>48||h>107)return profiles.forest;
    if(lon>59&&lon<128&&a>39||lon< -95&&lon> -111||lon>110&&lat<0)return profiles.grass;
    return profiles.meadow;
  }
  function climate(x,z){
    if(G.land(x,z)||G.at(x,z))return landform(x,z);
    const lat=Math.abs(z/G.scale);
    return lat>57?profiles.pack:lat<23?profiles.reef:profiles.ocean;
  }
  // Free landing presets are coordinates, not districts. They never flatten
  // the terrain, insert a road, or redirect the player to a nearby settlement.
  const vistas=[
    ['南极冰盖',48,-79,'ice','南极洲'],
    ['青藏高原',95,33,'alpine','高山 西藏'],
    ['撒哈拉沙漠',12,22,'desert','非洲 沙漠'],
    ['科罗拉多大峡谷',-112,36.2,'canyon','美国 红岩'],
    ['蒙古草原',111.1,44.1,'grass','蒙古高原'],
    ['加拿大针叶林',-115,54,'forest','北美 松林'],
    ['芬兰雪原',26.6,66.3,'taiga','北欧 北极圈'],
    ['新西兰南岛',170,-44,'meadow','牧场'],
    ['东非大草原',35,-3,'savanna','塞伦盖蒂'],
    ['亚马孙雨林',-52,-4,'jungle','巴西 亚马逊雨林'],
    ['蜀南竹海',105,28.45,'bamboo','四川 宜宾'],
    ['本州山麓',140.3,39.6,'blossom','日本 樱花'],
    ['太平洋航道',-160,35,'ocean','远洋 深海'],
    ['南海珊瑚礁',115,9,'reef','珊瑚 海岛'],
    ['北冰洋浮冰',28,82,'pack','北极海域']
  ].map(([name,u,v,terrain,alias])=>{
    const region=profiles[terrain],sea=['reef','pack','ocean'].includes(terrain);
    return {...G.project(u,v),name,terrain,natural:true,category:'自然',priority:6,spots:[],
      note:region.name+(sea?' · 落海后驾驶快艇':' · 可自由徒步或越野'),
      search:name+' '+alias+' '+region.name+' 自然'};
  });
  const vistaAt=p=>vistas.find(q=>Math.abs(q.x-p.x)<320&&Math.abs(q.z-p.z)<320&&G.distance(p,q)<320);
  function describe(p){
    const river=SB.waterways?.closest(p.x,p.z);
    if(river&&river.d<=river.radius&&SB.waterways.localWater(p.x,p.z))return river.name+' · 内河航道';
    const a=G.at(p.x,p.z);
    if(a)return a.name;
    const region=vistaAt(p)?.name||G.region(p),name=climate(p.x,p.z).name;
    return region+' · '+name;
  }
  Object.assign(G,{landform,climate,describe,vistas,vistaAt});
  function relief(x,z){
    const h=G.altitude(x,z),type=landform(x,z,h).type;
    const u=Math.sin(x*.0054+z*.0078)+.56*Math.cos(z*.013+x*.0046);
    const v=Math.sin(z*.007-x*.005+u*.41)+.4*Math.sin(x*.016+z*.003);
    if(type==='canyon'){
      const cut=Math.abs(Math.sin(x*.0048+z*.003+u*.5));
      const terrace=T.MathUtils.smoothstep(cut,.12,.59)*5.8+T.MathUtils.smoothstep(cut,.51,.97)*4.7;
      return 1+(u+1.66)*.97+terrace*(1+v*.13);
    }
    if(type==='desert'){
      const wind=.021*x+.007*z+.88*v;
      return .38+(3.35+.91*u)*(1.12+Math.sin(wind)-.18*Math.sin(2*wind));
    }
    if(type==='alpine'||type==='ice')return .85+(2.65+Math.min(3.2,h*.025))*Math.sqrt((v+u+.75)**2+.07);
    const height=type==='grass'||type==='savanna'?.67:1;
    return height*(.92+Math.min(1.48,.012*h))*(SB.uplands(x,z)+1.14+.58*u+.52*v);
  }
  // All distant trees and rocks are batched by tile. Original roads and
  // building lots are masked out by the terrain streamer.
  function plant(b,region,rng,x,y,z,i){
    const {type,leaf,rock}=region,h=3.2+5.2*rng();
    const cone=(c,t,r,a,s=0,n=6)=>b.pillar(c,x,y+t,z,r,a,s,n);
    const trunk=()=>cone(0x75523b,-.48,.24,h*.87,.78);
    if(type==='desert'){
      // Sand seas have very few exposed rocks. Fan palms occur in small groups,
      // with no saguaro or mesa silhouettes shared with the canyon landscape.
      if(i%23===0){
        for(let j=0;j<2;j++){
          const u=x+j*3.7,v=z-j*2.6,H=h*(j?.95:1.32);
          b.pillar(0x996032,u,y-1.3,v,.34,H+1.3,.55,6);
          for(let k=0;k<7;k++){
            const a=k*2.4+j*1.67,l=1.94+1.12*Math.sin(k*3.82)**2;
            const f=(r,d)=>[u+Math.cos(a)*r,y+H+d,v+Math.sin(a)*r];
            b.line(k%3?0x718846:0x455f3b,f(0,0),f(l*.68,.76),.27,4);
            b.line(k%2?0x99a84a:0x69793c,f(l*.68,.76),f(l,j*.3-.52),.22,4);
          }
        }
        return .33;
      }
      if(i%11===1){
        cone(0xb77548,-1.34,h*.6,h*.39,.53,5);
        cone(0xe4ab6b,h*.39-1.42,h*.33,.24,.74,5);
        return h*.32;
      }
      if(i%5===2)for(let j=0;j<3;j++)
        b.pillar(j===1?0x99a263:0xb09b59,x+j*.27,y-.16,z+.14*(j%2),.24,.63+(j%2)*.54,.05,4);
      return;
    }else if(type==='canyon'){
      if(i%5===0){
        const H=h*(i%3===0?1.87:1.21),r=h*(i%2?1.12:1.48);
        cone(0x98462a,-3.1,r,H*.55+3.1,.62,7);
        cone(0xbf5337,H*.54,r*.63,H*.31,.84,7);
        cone(0xee9861,H*.80,r*.57,H*.07,.94,7);
        cone(0xa54930,H*.86,r*.52,H*.11,.88,7);
        cone(0xe7a265,H*.966,r*.54,H*.053,.98,7);
        if(i%3===0){
          b.pillar(0xb86639,x+r*.5,y-2,z+r*.38,r*.66,H*.48+2,.48,6);
          b.pillar(0xf1a368,x+r*.5,y+H*.48,z+r*.38,r*.34,.59,.89,6);
        }
        return r*.87;
      }
      if(i%4===0){
        cone(0x517b56,-.16,.31,3.7,.81);
        for(const s of [-1,1]){
          b.box(0x517b56,x+.43*s,y+1.46,z,.86,.37,.32);
          b.pillar(0x659260,x+.84*s,y+1.32,z,.22,1.17+.35*s,.92,6);
        }
        return .31;
      }
      if(i%3===0)cone(0xb85e39,-.42,h*.19,h*.19,.32,5);
    }else if(type==='ice'||type==='alpine'&&i%4){
      if(i%3===0){
        cone(rock,-1.6,h*.75,h*1.5,.32,5);
        cone(0xf1fbff,h*1.17-1.6,h*.36,h*.64,.02,5);
        return h*.64;
      }
    }else if(type==='jungle'){
      if(i%4===1){
        // Large leaf clusters and flowering plants fill the lower storey.
        for(let j=0;j<3;j++){
          const a=i+2.09*j;
          b.pillar(j===1?0x4d9e51:0x347947,x+Math.cos(a)*.7,y-.26,z+Math.sin(a)*.7,.98,h*.44,.35,6);
        }
        if(i%3===1)cone(0xe78443,h*.33,.36,.82,.21,5);
        return;
      }
      const H=h*(i%3===0?3.6:2.46),r=h*.78;
      cone(0x574227,-.72,.58,H+.91,.54);
      cone(0x1e683f,H*.89,r*1.21,h*.49,.79,7);
      cone(i%2?0x56a93f:0x338448,H*.89+h*.46,r,h*.44,.25,7);
      for(const s of [-1,1]){
        const u=x+s*.64*r,v=z+.39*r;
        b.line(0x6f4d2b,[x,y+H*.47,z],[u,y+H*.72,v],.23,5);
        b.pillar(s<0?0x28674c:0x3c9636,u,y+H*.68,v,.61*r,h*.43,.41,6);
        if(i%3===0)b.pillar(0x2e5d35,u,y+H*.25,v,.074,H*.49,.93,4);
      }
      return .52;
    }else if(type==='savanna'){
      if(i%3){
        for(let j=-1;j<=1;j++)b.pillar(j?0xc0a242:0xdfbb54,x+j*.28,y-.19,z,.22,.74+.22*j,.01,4);
        return;
      }
      cone(0x725440,-.54,.41,h*1.37,.47);
      for(const s of [-1,1])b.line(0x644730,[x,y+h*.68,z],[x+s*h*.83,y+h*1.23,z],.21,5);
      cone(leaf,h*1.15,h*1.32,h*.39,.66,8);
      cone(0xb3a431,h*1.49,h*.89,.98,.36,8);
      return .39;
    }else if(type==='bamboo'){
      for(const sign of [-1,1]){
        b.pillar(0x769748,x+sign*.49,y-.29,z,.1,h+1,.73,5);
        b.pillar(sign<0?leaf:0x699a43,x+sign*.56,y+h*.6,z,1.21,h*.76,.075,6);
      }
      return .44;
    }else if(type==='grass'||i%9===0){
      if(i%5===0)cone(rock,-.36,h*.42,h*.33,.53);
      else if(i%3===0)cone(0xf7de7e,0,.53,.83,.13);
    }else{
      const snow=type==='taiga'||type==='alpine';
      trunk();
      if(type==='blossom'||type==='meadow'){
        cone(leaf,h*.53,h*.47,h*.58,.84,8);
        cone(type==='blossom'?0xffc8d2:0x87aa44,h*1.05,h*.41,h*.32,.38,8);
      }else{
        cone(snow?0xe6f6f9:i%3?leaf:0x507c60,h*.27,h*.39,h*.89,.04,7);
        cone(snow?0xbfd6d6:i%4?0x3b7559:0x83ab69,h*.61,h*.29,h*.74,0,7);
      }
      return .24;
    }
  }
  function offshore(b,type,x,z,i,rng){
    const u=rng();
    if(type==='pack'&&i%4===1){
      b.pillar(0x94d2ed,x,-.59,z,5+u*6,1.7+u,.7,7);
      b.pillar(0xf2fbff,x,.88+u,z,3.5+u*4,.73+u*3,.42,7);
      return {r:5+u*6,color:'#b7eaf5'};
    }else if(type==='reef'&&i%8===1){
      const r=4+u*8;
      b.pillar(0x45cfc4,x,-.34,z,r,.078,.94,10);
      for(let j=0;j<4;j++)b.pillar(j%2?0xff9567:0xd39bd5,x+j*.65,-.53,z+Math.sin(j*2)*1.8,.53,.85+u,.45,6);
      return {r,color:'#41beb1'};
    }else if(i===0&&u>.32){
      // Navigation buoy, with two cross spars and a signal light.
      b.pillar(0xe05235,x,-.4,z,1.35,1.15,.76,9);
      b.pillar(0xeef8e3,x,.73,z,.75,2.6,.4,8);
      b.pillar(0xffcd50,x,3.14,z,.47,.55,.8,8);
      return {r:2.7,color:'#fbb653'};
    }else if(i%3===0)b.box(0xa0dadb,x,-.267,z,2+u*6,.021,.15);
  }
  return {relief,plant,offshore};
})());
