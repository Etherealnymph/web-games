'use strict';
// San Francisco. The road graph, vehicle pitch and camera all read the same
// sloping deck. The underlying shipping channel stays open at both ends.
Object.assign(SB,(()=>{
  const {T,V,models:M,earthGeo:G,clamp,spanHeight:y}=SB;
  const pi=Math.PI;
  function finish(parent,b,lit=false){
    if(!b.p.length)return;
    const mat=lit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    parent.add(new T.Mesh(b.geo(),mat));
  }
  function* goldenGate(p,scene){
    const red=0xc44429,sun=0xe76638,dark=0x9b3928,white=0xefe9d2;
    const lit=new M.Batch(),land=new M.Batch();
    // The viewpoints at the ends can see past the ground tile cache.
    // An uninterrupted water surface and headlands cover the whole strait.
    // Align the periodic ripples with the streamed ocean tiles and tuck the
    // estuary just below their waterline where the surfaces overlap.
    const dx=p.x%256,dz=p.z%256;
    const sea=new T.PlaneGeometry(8840,5500).rotateX(-pi/2).translate(dx,0,dz);
    const bay=new T.Mesh(sea,SB.seaMaterial(0x237da1));bay.position.set(-dx,-.338,-dz);scene.add(bay);
    const banks=[];
    for(const s of [-1,1]){
      const geo=new T.PlaneGeometry(6500,1900,112,28).rotateX(-pi/2);
      const pos=geo.attributes.position,colors=[],tint=new T.Color();
      for(let j=0;j<pos.count;j++){
        const x=pos.getX(j),raw=pos.getZ(j)+1780;
        const blend=T.MathUtils.smoothstep(Math.abs(x),275,900);
        const coast=996+blend*(Math.sin(x*.004)*222+Math.cos(x*.00367)*165);
        const shore=raw-coast;
        const hill=18+34*(1+Math.sin(x*.0085))+38*(1+Math.sin(x*.0036+raw*.0057));
        const h=shore<0?-23:blend*T.MathUtils.smoothstep(shore,0,626)*hill*(s<0?1:.51)-1.2;
        pos.setXYZ(j,x,h,raw*s);
        tint.setHex(h<1?0x889076:h<13?0x9b916c:h<61?0x596e4d:0x8e995d);
        colors.push(tint.r,tint.g,tint.b);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}));
      scene.add(mesh);
    }
    for(let j=0;j<124;j++){
      const x=(j*59)%670-338,z=(1085+(j*83)%248)*(j%2?-1:1);
      if(Math.abs(x)<37)continue;
      banks.push([x,z]);
      land.cyl(x,3.2,z,.27,.56,6.4,0x735647,5);
      land.ell(x,7.86,z,3.67,4.67,3.16,0x326752,7);
      land.ell(x-1,9.9,z,3.26,3.6,2.37,0x54804f,7);
    }
    const cable=z=>Math.abs(z)<=640?80+143*(z/640)**2:
      30+193*((1152-Math.abs(z))/512)**2;
    for(const a of [-1,1]){
      const z=a*640;
      land.box(0,2.7,z,52,10,32,0x878379);
      land.box(0,8,z,48,2.7,29,0xb6aa95);
      for(const s of [-1,1]){
        const x=s*18.3;
        for(let i=0;i<5;i++){
          const h=43.6,w=10.5-i*1.14;
          land.box(x,9+h*(i+.5),z,w,h,16-i*1.6,red);
          for(const f of [-1,1])for(const u of [-1,0,1])
            land.box(x+u*w*.41,9+h*(i+.5),z+f*(8.16-i*.8),.46,h,.46,u?dark:sun);
        }
        land.box(x,224.6,z,6.5,4.8,12,sun);
        lit.ell(x,227,z,1,1,1,0xff6c36,6);
        land.box(x,13,1152*a,13,32,41,0xb9a78f);
      }
      for(const h of [19,37,57,68,105,135,160,183,205,220]){
        land.box(0,h,z,34,5.2,9,red);
        for(const f of [-1,1])for(const r of [-1,1])land.box(0,h+r*2.53,z+f*4.64,33,.63,.54,dark);
      }
      for(const k of [970,1060,1152,1236,1303]){
        const h=y(k)-3;
        land.box(0,h*.5-1,k*a,28,h+1,9,0x93634d);
        land.box(0,h-1,k*a,31,2.4,12,0xb95332);
      }
      land.box(0,-.8,a*1236.5,p.rx*2,1.6,437,0x839768);
      land.box(0,.012,a*1411.75,26,.041,86.5,0x4c5966);
      for(const s of [-1,1]){
        for(let i=0;i<42;i++){
          const x=s*(32+(i*31)%338),z=a*(1020+i%6*17+Math.cos(i)*5);
          land.ell(x,-3,z,16+(i%4)*3,5+(i*7)%29,21,0x878670,7);
        }
      }
    }
    finish(scene,land);yield;
    const cuts=[-1368.5,-1280,-1152,-1024,-896,-776.5,-640,-512,-384,-256,-128,0,
      128,256,384,512,640,776.5,896,1024,1152,1280,1368.5];
    for(let i=1;i<cuts.length;i++){
      const b=new M.Batch(),a=cuts[i-1],c=cuts[i],m=(a+c)/2,run=c-a,dy=y(c)-y(a);
      const pitch=-Math.atan2(dy,run),len=Math.hypot(run,dy);
      const panel=(x,h,w,t,color)=>b.box(x,y(m)+h,m,w,t,len+.035,color,pitch);
      panel(0,-1.2,27,2.26,dark);
      panel(0,-.091,19.4,.18,0x414f5b);
      panel(0,.016,.24,.032,0xffc459);
      for(const s of [-1,1]){
        panel(11.44*s,-.12,3.75,.32,0x9c9180);
        panel(9.17*s,.02,.18,.04,white);
        panel(9.63*s,.33,.33,.69,red);
        panel(13.19*s,.64,.26,1.32,red);
        panel(13.18*s,1.37,.39,.14,sun);
        if(Math.abs(m)<1290)panel(12.44*s,-6.46,.76,.91,red);
        for(let j=0;j<8;j++){
          const v=a+run*j/8,next=v+run/8,t=(next+v)/2;
          for(const u of [3.04,6.08])b.box(u*s,y(t)+.02,t,.16,.046,5.3,white,pitch);
          if(Math.abs(m)<1290){
            b.line(s*12.44,y(v)-(j%2?6.45:2),v,s*12.44,y(next)-(j%2?2:6.45),next,.43,red,5);
            b.box(s*12.44,y(v)-4,v,.64,5,.64,red);
          }
          if(Math.abs(m)<1152){
            const x=s*14.37,top=cable(v);
            b.line(x,top,v,x,cable(next),next,.64,sun,8);
            b.line(x,y(v)-1,v,x,top,v,.135,red,5);
            b.box(x,y(v)-.7,v,3.9,1.52,1.62,red);
          }
          if(j%3===1){
            const x=9.72*s;
            b.box(x,y(v)+4.1,v,.2,8.2,.2,dark);
            b.line(x,y(v)+8,v,x-s*2.6,y(v)+9.1,v,.11,red,5);
            lit.box(s*7.1,y(v)+9.07,v,1.27,.18,.46,0xffe9aa);
          }
        }
      }
      finish(scene,b);if(i%3===0)yield;
    }
    finish(scene,lit,true);
    function floor(x,z,r=.28){
      const u=Math.abs(x),v=Math.abs(z);
      if(v>1368.5)return .04;
      if(u+r<13){
        if(r>.65&&u+r>9.48)return null;
        if(r<.65&&u>9.32-r&&u<9.82+r)return null;
        return y(z)+(u>9.65?.05:0);
      }
      if(u<25+r||v<1045+r||banks.some(([a,b])=>(x-a)**2+(z-b)**2<(.55+r)**2))return null;
      return .04;
    }
    function driveTo(from,to){
      if(Math.abs(from.x-p.x)>6||Math.abs(to.x-p.x)>6)return;
      return [from,to];
    }
    return {scene,floor,driveTo,spawn:p.entry,waterAt:SB.spanWater,dispose(){SB.disposeScene(scene);}};
  }
  // Keep each original, baked SkyArc building at scale 1, removing the
  // airport offsets. The group order is defined in the local metro source.
  // SkyArc bakes the steel and all of the lighting strips into two meshes.
  // Reuse them as-is. Drive the strips from the street's twilight uniform
  // so landing at noon never leaves the skyline unlit after sunset.
  function towerLights(model,code,dusk){
    model.traverse(o=>{
      if(!o.isMesh||!o.material.vertexColors)return;
      const mat=o.material,strip=mat.isMeshBasicMaterial;
      const type=strip?'band':code==='CDG'?'lattice':code==='LHR'?'wheel':'glass';
      mat.customProgramCacheKey=()=>'skyarc-'+type;
      mat.onBeforeCompile=sh=>{
        sh.uniforms.cityNight=dusk;
        const head='varying vec3 wallPos; varying vec3 wallFace;\n';
        sh.vertexShader=head+sh.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          wallPos = position;
          wallFace = normal;`);
        sh.fragmentShader='uniform float cityNight;\n'+head+sh.fragmentShader;
        if(strip){
          sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec3 light=diffuseColor.rgb;
            vec3 base=light.g<.14?vec3(.66,.091,.044):(light.b>.6?vec3(.246,.394,.493):vec3(.364,.518,.652));
            diffuseColor.rgb=mix(base,light*1.34,cityNight);`);
          return;
        }
        const emission=type==='lattice'?`
          float heat=.55+.21*cos(wallPos.y*.116)+.24*abs(wallFace.y);
          totalEmissiveRadiance+=vec3(1.,.373,.055)*cityNight*heat;
        `:type==='wheel'?`
          totalEmissiveRadiance+=vec3(.086,.14,.239)*cityNight;
        `:`
          vec2 dir=normalize(wallFace.zx+vec2(1.e-5))*vec2(1.,-1.);
          vec2 cell=vec2(dot(wallPos.xz,dir)/3.32,wallPos.y/4.07);
          vec2 deriv=min(vec2(.5),max(vec2(.006),fwidth(cell)*.53));
          vec2 uv=abs(fract(cell)-.5);
          vec2 pane=1.-smoothstep(vec2(.41,.377)-deriv,vec2(.41,.377)+deriv,uv);
          float inside=step(1.3,wallPos.y)*(1.-step(.23,abs(wallFace.y)))*step(.039,diffuseColor.b-diffuseColor.r);
          float fade=1.-smoothstep(.242,.92,deriv.x+deriv.y);
          float hash=fract(52.982*fract(dot(floor(cell),vec2(.06714,.00584))));
          float light=mix(.146,step(.693,hash),fade);
          float mask=pane.x*pane.y;
          vec3 faceColor=mix(vec3(.39,.684,1.),vec3(1.,.75,.414),step(.831,hash));
          diffuseColor.rgb*=mix(1.,.67+mask*.42,inside*fade);
          totalEmissiveRadiance+=inside*cityNight*mask*light*faceColor*1.03;
        `;
        sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n'+emission);
      };
    });
  }
  function metro(p,scene,solid,dusk){
    const {model,parts,key}=p.monument,stage=new T.Group();
    const data=[];
    SB.metro(stage,{hub:{code:model},center:{x:0,z:0},...SB.skyStructure(key)},{height:()=>0},data,true,false);
    const children=stage.children.slice();
    const placements={
      PVG:[[121.501,31.2355],[121.501389,31.237222],[121.502778,31.236667]],
      EWR:[[ -73.9785,40.753],[-73.975719,40.751431]]
    };
    for(const [i,j] of parts.entries()){
      const m=children[j],q=placements[key]?.[i];
      const point=q?G.project(...q):p;
      const [x,z]=key==='HKG'?p.survey.reserved[i]:[point.x-p.x,point.z-p.z];
      if(key==='HKG')m.scale.set(.68,i?416/391:484/446,.68);
      m.position.set(x,0,z);towerLights(m,key,dusk);scene.add(m);
      if(key==='KUL'){
        for(const s of [-1,1]){
          solid(s*57,0,60,62);solid(s*77,-18,35,31);
          solid(-21+s*2.21,6.31,.27,.29);
        }
      }else if(key==='DXB'){
        solid(0,0,54,54);
        for(let j=0;j<3;j++){
          const a=pi+j*pi*2/3;
          for(let r=24;r<=62;r+=6)solid(r*Math.sin(a),r*Math.cos(a),29,29);
        }
      }else if(key==='CDG'){
        for(const s of [-1,1])for(const t of [-1,1])solid(53.5*s,53.5*t,18,18);
      }else if(key==='LHR'){
        for(const s of [-1,1]){
          const a=SB.eyePoint(s*26,34);solid(a.x,a.z,8.1,7.2);
        }
        const eye=scene.userData.eye=m.userData.eye;
        let last=0;
        scene.userData.animate=t=>{
          if(!eye.riding)eye.drive(eye.phase+Math.min(.25,t-last)*Math.PI/90);
          last=t;
        };
      }else{
        const span=key==='HKG'?p.survey.reserved[i].slice(2):key==='TFU'?[32,32]:
          model==='JFK'&&j===3?[83,83]:model==='JFK'&&j===4?[132,132]:
          model==='PVG'&&j===2?[111,82]:[119,118];
        solid(x,z,...span);
      }
    }
    SB.disposeScene(stage);
  }

  // A river crossing reveals these landmarks long before the surrounding
  // street tiles load. Retain the same meshes, antennae and dusk lighting
  // that the player will see at their base.
  function riverTower(p,parent,dusk,solid=()=>{}){
    const code=p.monument.key;
    if(code==='PVG'){metro(p,parent,solid,dusk);return;}
    const b=new M.Batch(),lit=new M.Batch();
    SB.buildMonument(p,parent,b,lit,solid);
    finish(parent,b);finish(parent,lit,true);
    const mat=parent.children.find(q=>q.material?.isMeshLambertMaterial)?.material;
    if(!mat)return;
    mat.customProgramCacheKey=()=>'river-tower-'+code;
    mat.onBeforeCompile=sh=>{
      sh.uniforms.cityNight=dusk;
      const head='varying float cityHeight;\n';
      sh.vertexShader=head+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncityHeight=position.y;');
      sh.fragmentShader=head+'uniform float cityNight;\n'+sh.fragmentShader;
      const lights=code==='PEARL'?`
          vec3 c=diffuseColor.rgb;
          float band=step(c.g*2.45,c.r)*step(c.g,c.b)*step(60.,cityHeight);
          float white=step(.4,c.g)*.14;
          vec3 led=mix(vec3(1.,.08,.19),vec3(.98,.32,.71),.5+.5*cos(cityHeight*.35));
          totalEmissiveRadiance+=cityNight*(mix(vec3(.46,.8,1.)*white,led,band)*.78);`:`
          vec3 c=diffuseColor.rgb;
          vec3 led=.46+.42*cos(cityHeight*.022+vec3(.48,2.12,4.22));
          float sky=step(454.,cityHeight);
          totalEmissiveRadiance+=cityNight*mix(led*step(.18,c.b),vec3(.93,.54,.33)*.46,sky);`;
      sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n'+lights);
    };
  }
  function riverSkyline(p){
    const parent=new T.Group(),dusk=parent.userData.dusk={value:SB.solar.night};
    parent.position.set(p.x,0,p.z);
    parent.name='江畔远景 · '+p.name;
    riverTower(p,parent,dusk);
    return parent;
  }
  const lanes=SB.sightLanes;
  function* sightSections(p,scene){
    if(p.span)return yield* goldenGate(p,scene);
    const b=new M.Batch(),lit=new M.Batch(),streets=lanes(p);
    const {model,key}=p.monument,r=p.entry[1];
    const district=SB.sightDistrict(p),stream=SB.paintWalks(p,scene,district);
    const {solid,blocked,table}=SB.sightSolids(),trees=SB.sightProps(scene,solid,district);
    const rng=SB.R(332+p.order*13);
    const desert=['CAI','DXB','CPT','DEL'].includes(key),palace=['PARK','POTALA','PAGODA','TAJ'].includes(key);
    const base=key==='PVG'?85:Math.min(r*.47,92);
    const pad=(x,z,w,d,c,y=.005)=>b.box(x,y,z,w,.022,d,c);
    const stone=palace?0xc8ba9e:desert?0xdcbf8a:0xc9c8b7;
    const promenade=!['LAKE','PARK','HKG','AMS','SYD','LHR','TAJ','MLE','LIBERTY','CAI','LAX','CPT','HNL','PEK','GIG'].includes(key);
    for(const [x,z,w,d] of p.survey.reserved){
      if(!promenade)continue;
      pad(x,z,w,d,stone);
      const n=Math.ceil(w/9),m=Math.ceil(d/9);
      for(let i=1;i<n;i++)pad(x+(i/n-.5)*w,z,.084,d,0xb5ad9b,.009);
      for(let i=1;i<m;i++)pad(x,z+(i/m-.5)*d,w,.084,0xb5ad9b,.009);
    }
    const buildings=new T.Group();scene.add(buildings);
    yield;
    if(key==='AMS')SB.windmills(buildings,b,lit,solid);
    else if(key==='MLE')SB.atoll(b,lit,solid,(x,z)=>SB.onLane(streets,x,z,13)||SB.reefWalk(x,z,5)||
      SB.onLanding(p,x,z,4)||district.structure(x,z,1.2),(x,z)=>SB.surveyWater(p,x,z));
    else if(district.ridge)SB.ridgeScene(p,district,b,lit,solid,trees,rng);
    else if(key==='SYD')SB.operaHouse(b,lit,solid);
    else if(key==='PEARL'||key==='CAN')riverTower(p,buildings,district.dusk,solid);
    else if(p.monument.parts)metro(p,buildings,solid,district.dusk);
    else if(model){
      const legacy=new M.Batch(),light=new M.Batch();
      SB.panorama(p,buildings,legacy,light,(x,z,w,d)=>solid(x*model,z*model,w*model,d*model),rng);
      finish(buildings,legacy);finish(buildings,light,true);
      buildings.scale.setScalar(model);
    }else SB.buildMonument(p,buildings,b,lit,solid);
    yield;
    if(p.viaduct)for(const [x,z,h,angle] of p.viaduct.pillars){
      if(district.onRoad(x,z,2.6)||district.water(x,z)||SB.onLane(streets,x,z,7))continue;
      b.cyl(x,h*.5-1.48,z,1.23,1.45,h-.92,0xa1afae,12);
      b.box(x,h-2.28,z,8.81,1.11,2.94,0x95a6a6,0,angle);
      b.box(x,.27,z,3.71,.73,3.89,0x7d8d92,0,angle);
      solid(x,z,4.16,4.16);
    }
    if(p.inset)scene.add(SB.londonBridge.build(b,lit));
    if(key==='PARK')SB.causeway(b,lit);
    if(key==='SYD'){
      const span=new M.Batch(),lights=new M.Batch();
      SB.quayStreet(span,solid);
      scene.add(SB.harbourBridge(span,lights));
      finish(scene,span);finish(scene,lights,true);yield;
    }
    SB.drawLanding(p,b,lit,solid);
    const lamp=(x,z)=>{
      b.cyl(x,2.3,z,.088,.17,4.6,0x405465,7);
      b.cyl(x,4.3,z,.38,.15,.36,0x405465,8);
      lit.ell(x,4.72,z,.31,.49,.31,0xffdb8a,6);
      b.cyl(x,5.28,z,.12,.51,.35,0x314951,8);
      solid(x,z,.38,.38);
    };
    const tree=(x,z,s)=>trees.place(palace&&rng()<.51?'pine':'canopy',x,z,s,rng()*pi);
    const nearRoad=(x,z,extra=0)=>SB.onLane(streets,x,z,extra);
    const planted=(x,z,r=1)=>district.ridge&&SB.onTrail(key,x,z,r+4)||
      !district.ridge&&p.survey.reserved.some(([a,b,w,d])=>Math.abs(x-a)<w/2+r&&Math.abs(z-b)<d/2+r)||p.inset&&G.contains(p.inset,p.x+x,p.z+z,4)||
      (p.inset||p.outer)&&SB.londonBridge.at(p,x,z,r+2)||key==='LHR'&&Math.abs(x)<60&&Math.abs(z)<79||key==='CDG'&&Math.abs(x)<74&&Math.abs(z)<74||key==='LAKE'&&Math.abs(x-465)<22&&Math.abs(z-412)<38||
      key==='SYD'&&(SB.harbourDeck(x,z,r)||SB.quayRoad(x,z,r+1))||key==='PARK'&&SB.atArch(x,z)||SB.onLanding(p,x,z,r+1)||district.onRoad(x,z,r)||district.structure(x,z,r)||district.water(x,z)||
      blocked(x,z,r);
    const side=key==='PVG'?157:Math.min(95,r*.52);
    for(const s of !promenade?[]:[-1,1]){
      const x=s*side;
      for(let i=0;i<r*.78;i+=13){
        const v=r*.92-i;
        if(v>base*.86&&!nearRoad(x,v,9)){
          if(!planted(x+s*4.42,v))lamp(x+s*4.42,v);
          if(!planted(x+s*8,v,2.8))tree(x+s*8,v,.78+rng()*.63);
        }
      }
    }
    let height=.018;
    for(const [a,v,c,d] of streets){
      const x=(a+c)/2,z=(v+d)/2,w=Math.abs(c-a),len=Math.abs(d-v);
      if(key==='MLE'&&a===0&&d===p.south){
        SB.reefBridge(b,lit);
        for(const [span,color,h] of [[17,stone,.018],[9,0x606c72,.022]]){
          pad(0,100,span,78,color,h);pad(0,301.5,span,11,color,h);
        }
        continue;
      }
      pad(x,z,w+17,len+17,stone,height);height+=.001;
      pad(x,z,w+9,len+9,0x606c72,height);height+=.001;
      for(let i=6;i<Math.max(w,len)-6;i+=9)
        pad(w?a+Math.sign(c-a)*i:x,len?v+Math.sign(d-v)*i:z,w?4:.15,len?4:.15,0xfff4d6,.034);
      if(len<36&&w<36)continue;
      const steps=Math.max(1,Math.floor((w+len)/32));
      for(let i=1;i<steps;i++){
        const u=a+(c-a)*i/steps,t=v+(d-v)*i/steps;
        for(const k of [-1,1]){
          const j=u+(w?0:k*7.31),l=t+(len?0:k*7.31);
          if(nearRoad(j,l,6)||district.structure(j,l,1.4))continue;
          if(key==='CAI'){
            if(i%4===1)lamp(j,l);
            continue;
          }
          if(i%3===1)lamp(j,l);else tree(j,l,.8+rng()*.36);
          if(i%4===0){
            b.box(j,.59,l,2.51,.16,.62,0x99694a,0,len?pi/2:0);
            for(const h of [-1,1])b.box(j+(w?h:0),.25,l+(len?h:0),.4,.5,.4,0x424d58);
          }
        }
      }
    }
    for(const q of p.spots){
      const x=q.x-p.x,z=q.z-p.z;
      b.cyl(x,.022,z,9,9,.037,0x556873,28);
      for(let i=0;i<16;i++){
        const a=i*pi/8;
        b.box(x+6*Math.sin(a),.046,z+6*Math.cos(a),1.66,.023,.17,0xe6cea2,0,a);
      }
    }
    yield;
    const grove=SB.groves(p,district,solid,planted,nearRoad,rng);
    SB.avenues(p,district,trees,planted,nearRoad,rng);
    yield;
    for(let i=0;i<Math.min(398,p.rx*.45);i++){
      const x=(rng()-.5)*(p.rx-17)*2,z=10-p.north+rng()*(p.south+p.north-20);
      if(nearRoad(x,z,15)||Math.abs(x)<base+12&&Math.abs(z)<base+12||planted(x,z,3.7))continue;
      if(key==='SYD'&&Math.abs(x)<69&&Math.abs(z)<120)continue;
      if(!desert&&key!=='MLE'&&!district.ridge)tree(x,z,.81+rng()*.85);
    }
    const canopy=trees.finish(grove);
    finish(scene,b);finish(scene,lit,true);
    const floor=(x,z,r=.28)=>{
      if(p.inset||p.outer){
        const h=SB.londonBridge.floor(p,x,z,r);
        if(h!==undefined)return h;
      }
      if(key==='LHR'){
        const h=SB.eyeFloor(x,z,r);
        if(h!==undefined)return h;
      }
      if(key==='SYD'){
        const road=SB.quayRoad(x,z,r);
        if(road&&road.index>3&&road.index<10)return road.side+r>4.68?null:road.y;
      }
      if(blocked(x,z,r))return null;
      if(key==='PARK'){
        const bridge=SB.stoneBridge(x,z);
        if(bridge)return r>.65||bridge.side>3.61-r?null:bridge.y;
      }
      if(key==='SYD'){
        const q=SB.harbourDeck(x,z,r),h=q&&SB.harbourFloor(q,r);
        if(h!==undefined)return h;
      }
      if(SB.onLanding(p,x,z))return .12;
      if(district.structure(x,z,r)||SB.surveyWater(p,x,z))return null;
      const base=SB.sightFloor(p,x,z,r);
      if(base!==.04||!district.gradeAt)return base;
      const y=district.gradeAt(x,z);
      if(r>.65&&district.ridge&&y>.13){
        const f=district.gradeAt,s=Math.max(1.8,r);
        const slope=Math.hypot(f(x+s,z)-f(x-s,z),f(x,z+s)-f(x,z-s))/(s*2);
        if(slope>.16)return null;
      }
      return base+y;
    };
    function driveLanes(a,b){
      if(G.distance(a,b)<3)return;
      const point=(x,z)=>({x:x+p.x,z:z+p.z});
      const az=a.z-p.z,bz=b.z-p.z,ax=a.x-p.x,bx=b.x-p.x;
      if(!nearRoad(ax,az,5)||!nearRoad(bx,bz,5))return;
      const path=[a];
      if(Math.abs(ax-bx)>1){
        if(Math.abs(az-r)>2)path.push(point(ax,r));
        if(Math.abs(bz-r)>2)path.push(point(bx,r));
      }
      path.push(b);
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],n=Math.ceil(G.distance(a,b)/2.5);
        for(let j=1;j<n;j++)if(floor(a.x-p.x+(b.x-a.x)*j/n,a.z-p.z+(b.z-a.z)*j/n,2.4)==null)return;
      }
      return path;
    }
    const streetsTo=SB.streetRoute(p,district,[],table,floor);
    function driveTo(a,b){
      // Keep the explicit viewpoint approaches cheap. Select other,
      // surveyed streets on the same driveable grid as the old towns.
      return driveLanes(a,b)||(key==='SYD'&&SB.harbourRoute(p,a,b,streetsTo))||streetsTo(a,b);
    }
    const wet=district.features.some(f=>f.kind==='water'||f.kind==='stream');
    return {scene,spawn:p.entry,floor,driveTo,stream(x,z){stream(x,z);canopy?.(x,z);},district,
      waterAt:wet?(x,z,under)=>SB.surveyWater(p,x,z,under):undefined,
      onRoad:(x,z,r)=>nearRoad(x,z,4+r)||key==='SYD'&&!!SB.quayRoad(x,z,r)||district.onRoad(x,z,r),
      animateSite:buildings.userData.animate,eye:buildings.userData.eye,
      dispose(){SB.disposeScene(scene);district.sceneryMaterial.dispose();}};
  }

  function sightOutline(p,b,block){
    const m=p.monument;
    if(p.span){
      for(const z of [-640,640]){
        for(const s of [-1,1])b.box(0xc45130,s*18,112,z,9,226,14);
        for(let i=0;i<5;i++)b.box(0xb34329,0,103+i*28,z,32,6,10);
      }
      b.box(0x9a432e,0,71,0,27,8,1553);
      for(const s of [-1,1]){
        b.line(0xbd4d2e,[0,75,s*776],[0,0,s*1368],12,4);
        for(let i=0;i<4;i++){
          const h=j=>80+143*(j/4)**2;
          b.line(0xbd4d2e,[0,h(i),s*i*160],[0,h(i+1),s*(i+1)*160],1.7,5);
        }
      }
    }else if(m.key==='SYD'){
      // SkyArc's six-shell silhouette remains visible at approach distances.
      b.box(0xb9996a,0,4,-12,116,8,152);
      for(let i=0;i<3;i++)for(const s of [-1,1])
        b.line(0xe9eceb,[s*22,10,38-i*39],[s*22,22+18*i,54-i*54],16+i*3,10);
    }else if(m.key==='CAI'){
      for(const [x,z,r,h] of SB.pyramids)b.pillar(0xd1a472,x,0,z,r*1.414,h,.001,4);
      b.box(0xc39151,385,4,432,73,8,20);b.box(0xc99161,393,14,432,11,12,9);
    }else if(m.key==='CDG'){
      const iron=0x96725d;
      for(const u of [-1,1])for(const v of [-1,1]){
        b.line(iron,[u*53.5,0,v*53.5],[u*15,115,v*15],7.63,4);
        b.line(iron,[u*15,115,v*15],[u*4,276,v*4],4.12,4);
      }
      for(const [h,w] of [[57,81],[115,44],[276,18]])b.box(iron,0,h,0,w,5,w);
      b.pillar(iron,0,276,0,4,54,.19,6);
    }else if(m.key==='LHR'){
      const hub=[0,73.21,0],white=0xe3ebed;
      for(const s of [-26,26])b.line(white,SB.eyePoint(s,34).toArray(),hub,3.1,5);
      const point=i=>SB.eyePoint(60*Math.cos(i*pi/16),0,73.21+60*Math.sin(i*pi/16)).toArray();
      for(let i=0;i<32;i++){
        const pt=point(i);
        b.line(white,pt,point(i+1),1.49,5);b.oval(0xb5d7e6,...pt,3.9,2.16,2.55,6);
        if(i%2===0)b.line(0x829aaf,pt,hub,.37,3);
      }
    }else if(m.key==='BELL'){
      block(0,0,14,14,66,0xd4ae74);
      b.box(0xe6d1a6,0,60,0,16,9,16);
      b.pillar(0x535a61,0,66,0,11.4,30,0,4);
      block(-32,51,52,98,36,0xb69a6f);
    }else if(m.key==='KUL'){
      for(const x of [-57,57]){
        b.pillar(0x89a8bb,x,0,0,31,343,.8,12);
        b.pillar(0x7896ab,x,343,0,24,65,.36,8);
        b.pillar(0xcfdbdd,x,408,0,6,44,.12,8);
        const sign=Math.sign(x);
        b.line(0xb8cace,[x,126,0],[sign*3,169,0],2.27,6);
      }
      b.box(0xccd9df,0,170,0,64,9,11);
    }else if(m.key==='DXB'){
      for(let j=0;j<3;j++){
        const a=pi+2*pi*j/3;
        for(let i=0;i<7;i++){
          const l=63-8.2*i;
          b.pillar(0x7697af,Math.sin(a)*l,0,Math.cos(a)*l,17-i*.81,76+84*i+j*21,.86,8);
        }
      }
      b.pillar(0x85a9c1,0,0,0,29,654,.37,12);
      b.pillar(0xb4c9d3,0,654,0,11,174,.04,8);
    }else if(m.key==='HKG'){
      block(-1093,-1497,79,73,484);block(-1192,523,72,68,416);
    }else if(m.key==='PVG'){
      b.pillar(0x7397ad,0,0,0,53,632,.52,10);
      block(43,-191,108,95,422);block(198,-130,105,78,490);
    }else if(m.key==='PEARL'||m.key==='TFU'){
      const shanghai=m.key==='PEARL';
      b.pillar(0xd2c8b2,0,0,0,21,m.peak*.73,.5,9);
      b.pillar(0xc75658,0,m.peak*.73,0,4,m.peak*.27,.09,7);
      if(shanghai){
        for(const [y,r] of [[93,26],[312,22],[350,8]])b.oval(0xbb5e78,0,y,0,r,r,r,10);
        for(let i=0;i<3;i++){
          const a=i*2*pi/3;b.line(0xdbcebc,[49*Math.sin(a),0,49*Math.cos(a)],[0,100,0],6,6);
        }
      }else b.pillar(0x557793,0,188,0,17,29,1.66,12);
    }else if(m.key==='CAN'){
      b.pillar(0x9eb2bd,0,0,0,37,284,.46,12);
      b.pillar(0x96a8b3,0,284,0,17,167,1.82,12);
      b.pillar(0xe0e2da,0,451,0,6,149,.43,8);
    }else if(m.key==='SANDS'){
      for(const x of [-87,0,87])block(x,2,68,46,186);
      b.box(0xe8ddcf,0,190,0,284,8,52);
    }else if(m.key==='YYZ'||m.key==='SEA'){
      const deck= (m.key==='SEA'?38:53)*m.model;
      b.pillar(0xd8d4c7,0,0,0,4.7*m.model,deck,.22,8);
      b.pillar(0x457291,0,deck-2*m.model,0,8*m.model,4*m.model,1.2,12);
      b.pillar(0xc4b7a5,0,deck,0,2.7*m.model,m.peak-deck,.05,6);
    }else if(m.key==='PARK'||m.key==='PAGODA'||m.key==='LAKE'){
      const park=m.key==='PARK',pagoda=m.key==='PAGODA',x=park?-107:pagoda?0:465,z=park?-62:pagoda?0:402;
      const base=park?30:pagoda?1:10,n=park?4:pagoda?7:5,h=(m.peak-base-6)/n;
      if(park)b.pillar(0xad9776,x,0,z,68,30,.52,8);
      for(let j=0;j<n;j++){
        const r=(pagoda?14:18)-j*1.33,y=base+j*h;
        b.pillar(0xb36645,x,y,z,r,h,.88,pagoda?4:8);
        b.pillar(park?0xb77b22:0x5c6058,x,y+h-.83,z,r+3,3,.52,pagoda?4:8);
      }
    }else if(m.key==='POTALA'){
      b.box(0xeee1c4,0,31,0,289,62,107);b.box(0xa3402c,0,86,0,131,53,88);
      for(const x of [-44,0,44])b.box(0xe2aa33,x,117,0,29,7,29);
    }else if(m.key==='TAJ'){
      b.box(0xe7d5b6,0,17,0,62,34,62);
      b.oval(0xefe5cb,0,44,0,19,22,19,12);
      for(const x of [-45,45])for(const z of [-45,45])b.pillar(0xeadac5,x,0,z,4,41,.71,8);
    }else if(m.key==='IST'){
      b.box(0xddc7a3,0,9,0,60,18,58);
      b.oval(0x66819b,0,26,0,17,18,17,12);
      for(const x of [-31,31])for(const z of [-76,-30,30])
        b.pillar(0xe2cfb5,x,0,z,2.29,z===-76?59:67,.34,8);
    }else if(m.key==='SVO'){
      b.pillar(0xb2422b,0,0,0,31,12,.92,8);
      b.pillar(0xb2422b,0,10,0,16,55,.056,8);
      for(let i=0;i<8;i++){
        const x=21*Math.sin(i*pi/4),z=21*Math.cos(i*pi/4),y=i%2?29:34;
        b.pillar(0xb64127,x,10,z,7,y-10,.92,8);
        b.oval([0x189876,0x6193c1,0xd3a442][i%3],x,y+4,z,7,9,7,8);
      }
    }else if(m.key==='ATH'||m.key==='BER'){
      const gate=m.key==='BER';
      for(let j=0;j<10;j++)for(const s of [-1,1]){
        const u=(j-4.5)*7.24;b.pillar(0xedd6a8,gate?s*5:u,0,gate?u:s*14,1.26,14,1,6);
      }
      if(gate){
        b.box(0xe7d3a8,0,16.9,0,14,6,32);
        for(const s of [-1,1])b.box(0xd6bd94,0,6,s*24,13,12,16);
        b.box(0x477c69,0,22,0,6,4,7);b.box(0x477c69,-2,25,0,1,2,4);
      }else b.box(0xead4ab,0,14,0,69,4,32);
    }else if(m.key==='DEL'){
      for(const x of [-13,13])b.box(0xd89e68,x,14,0,14,28,17);
      b.box(0xecc999,0,31,0,44,9,19);b.box(0xc48c58,0,38,0,31,6,15);
    }else if(m.key==='FCO'){
      for(let i=0;i<22;i++){
        const a=i*pi/11;b.pillar(0xc29876,87*Math.sin(a),0,71*Math.cos(a),13.9,39+9*Math.sin(a),1,6);
      }
    }else if(m.key==='AMS'){
      for(const [x,z] of SB.mills){
        b.pillar(0x60937a,x,0,z,6,22,.53,8);
        for(const s of [-1,1])b.line(0xe6ded2,[x-12,18+s*12,z+5],[x+12,18-s*12,z+5],.92,4);
      }
    }else if(m.key==='MLE'){
      for(const [x,z] of SB.villas)b.pillar(0x987257,x,0,z,7.18,9,.24,6);
    }else if(m.key==='PEK'){
      for(let i=-120;i<120;i+=12)b.box(0x857c70,i+6,9,SB.wallBend(i+6),12,18,8);
      for(const x of SB.wallTowers)b.box(0x898076,x,13,SB.wallBend(x),12,26,12);
    }else if(['GIG','CPT','HNL','LAX'].includes(m.key)){
      b.oval(0x6d7d53,0,0,0,p.rx*.54,m.key==='GIG'?52:72,p.north*.58,12);
      if(m.key==='GIG'){
        b.pillar(0xe1daca,0,51,0,5,33,.42,8);
        b.box(0xe1daca,0,76,0,31,5,3);
      }
    }else if(m.key==='LIBERTY'){
      b.pillar(0xa89670,0,0,0,21,47,.52,4);b.pillar(0x6aaa93,0,47,0,9,35,.36,8);
      b.line(0x6aaa93,[0,71,0],[-8,92,0],2.31,6);
    }else if(m.key==='SIN'){
      for(let i=-2;i<=2;i++)b.pillar(0x688674,i*21,0,Math.cos(i)*14,3,36+12*Math.cos(i),3.9,9);
    }else if(m.peak>170){
      if(m.key==='EWR')block(309,174,88,88,320);
      if(m.key==='SHARD')b.pillar(0x87aab9,0,0,0,54,m.peak,.039,4);
      else{
        const antenna=m.key==='WTC'||m.key==='JFK';
        block(0,0,76,72,m.peak*(antenna?.79:.96),0x91acba,0x66859a);
        if(antenna)b.pillar(0xbec8c4,0,m.peak*.79,0,8,m.peak*.21,.098,7);
      }
    }else block(0,0,Math.min(94,m.radius*.44),m.entry*.56,m.peak*.81);
  }
  // Building clearances also cover forecourts and water. Show the roofs,
  // walkways and open space separately, in the same metres as the ground.
  function roofs(c,p,k){
    const {key,model}=p.monument;
    const rim='#513f38',gold='#f3c172',tile='#b97b43',light='#fff1cf',lead='#55666e',glass='#589ba6';
    const pen=Math.max(1,1/k);
    const slab=(x,z,w,d,color,r=0)=>{
      c.fillStyle=color;
      if(!r)c.fillRect(x-w/2,z-d/2,w,d);
      else {c.beginPath();c.roundRect(x-w/2,z-d/2,w,d,r);c.fill();}
    };
    const link=(a,b,x,z,w,color)=>{
      c.beginPath();c.moveTo(a,b);c.lineTo(x,z);
      c.strokeStyle=color;c.lineWidth=w;c.stroke();
    };
    const disc=(x,z,r,color,d=r)=>{
      c.beginPath();c.ellipse(x,z,r,d,0,0,pi*2);c.fillStyle=color;c.fill();
    };
    const hall=(x,z,w,d,color=tile)=>{
      slab(x,z,w+pen,d+pen,rim);
      slab(x,z,w,d,color);
      link(x-(w-d)/2,z,x+(w-d)/2,z,Math.min(pen,d*.28),gold);
      if(k*d>13)for(const s of [-1,1])for(const t of [-1,1])
        link(x+s*(w-d)/2,z,x+s*w/2,z+t*d/2,1,gold);
    };
    const q=SB.sightDock(p);
    if(q){
      const u=q.walk.x-p.x,v=q.walk.z-p.z;
      link(q.start.x-p.x,q.start.z-p.z,u,v,Math.max(3.5,2/k),'#e8b67f');
      disc(u,v,Math.max(3,2/k),light);
    }
    if(p.inset||p.outer){
      // Draw both pieces behind their local building footprints.
      const a=p.outer||p,bridge=SB.londonBridge;
      const x=a.x-p.x,z=a.z-p.z,l=bridge.west,r=bridge.east;
      const road=(width,color)=>link(l+x,z+bridge.z(l),r+x,z+bridge.z(r),width,color);
      road(27,'#638976');road(18,lead);road(pen,light);
    }
    if(key==='SYD'){
      slab(0,-16,114,151,'#b48c69',7);
      slab(0,75,74,32,'#dfb889');
      if(k>.55)for(let z=60;z<92;z+=4)link(-36,z,36,z,.8,'#a57962');
      for(const [x,z,w] of [[-23,-8,24],[24,-14,20.5],[42,20,10.3]]){
        for(const [v,h] of (w>12?[[-8,-64],[-16,40],[7,33],[29,21]]:[[3,24]])){
          c.beginPath();c.moveTo(x-w,z+v);
          c.quadraticCurveTo(x-w,z+v+h*.68,x,z+v+h);
          c.quadraticCurveTo(x+w,z+v+h*.68,x+w,z+v);
          c.quadraticCurveTo(x,z+v+h*.23,x-w,z+v);
          c.fillStyle='#f6f7ea';c.fill();
          c.strokeStyle='#79959c';c.lineWidth=1.25;c.stroke();
          link(x,z+v+h*.16,x,z+v+h*.94,1.5,'#c0d2cc');
        }
      }
    }else if(key==='PARK'){
      slab(-107,-62,151,87,'#ceb089');
      for(const s of [-1,1]){
        hall(s*118-107,-49,52,15);hall(s*51-107,-57,26,12);
        hall(s*76-107,7,132,5.6,'#617870');
      }
      for(const [r,color] of [[26,rim],[24,gold],[18,tile],[7,light]])disc(-107,-62,r,color);
      link(204.5,865.5,366.5,916,Math.max(9,3/k),rim);
      link(204.5,865.5,366.5,916,Math.max(7,2/k),light);
      if(k>.5)for(let i=1;i<17;i++){
        const x=204.5+162*i/17,z=865.5+50.5*i/17;
        link(x+1,z-4,x-1,z+4,1.45,'#856d57');
      }
    }else if(key==='LAKE'){
      hall(-184,-417,26,12,lead);hall(-124,-1231,18,11,lead);
      for(const [r,color] of [[24,rim],[21,gold],[18,tile],[12,gold],[9,tile],[4,light]])disc(465,402,r,color);
      for(const [x,z] of SB.lakeBeacons)disc(x,z,Math.max(2,2.5/k),light);
    }else if(key==='LHR'){
      const a=SB.eyePoint(1,0);
      c.save();c.rotate(Math.atan2(a.z,a.x));
      slab(0,11,20,35,'#afc2bb');
      link(-47,38,-47,16,6,gold);link(-47,16,0,16,6,gold);
      for(const s of [-1,1])link(s*26,34,0,0,6,'#a7bbbd');
      link(-60,0,60,0,7,lead);link(-60,0,60,0,3,light);
      if(k>.28)for(let i=0;i<=16;i++)disc(Math.cos(i*pi/16)*60,0,2.6,light,4.5);
      c.restore();
    }else if(key==='BELL'){
      slab(-34,52.5,41,85,gold);slab(-34,52.5,35,83,lead);
      for(const z of [10,52,94])slab(-14,z,10,8,'#b78759');
      slab(0,0,15,15,gold);slab(0,0,12,12,lead);disc(0,0,3,light);
    }else if(key==='CDG'){
      for(const s of [-1,1])for(const t of [-1,1]){
        slab(53.5*s,53.5*t,18,18,rim);
        link(53.5*s,53.5*t,0,0,11,tile);
      }
      for(const r of [72,37]){
        c.strokeStyle=gold;c.lineWidth=6;c.strokeRect(-r/2,-r/2,r,r);
      }
      disc(0,0,8,light);
    }else if(key==='POTALA'){
      for(let j=0;j<4;j++)slab(0,0,330-16*j,140-18*j,j%2?'#d9ab7c':'#a97851',22);
      hall(0,0,292,49,'#e9cd9c');hall(0,7,110,42,'#a74532');
    }else if(key==='PAGODA'){
      for(const x of [-47,47])for(const z of [1,32])hall(x,z,29,11,lead);
      hall(0,-42,41,16,lead);
      for(let i=0;i<5;i++)slab(0,0,27-5*i,27-5*i,i%2?tile:gold);
    }else if(key==='TAJ'){
      slab(0,133,16,146,'#3a9faa');
      for(const s of [-19,19])for(let i=0;i<9;i++)disc(s,i*17+66,3.6,'#306945');
      slab(0,0,104,104,'#e2bc90');slab(0,0,66,66,light,9);
      for(const s of [-1,1])for(const t of [-1,1]){
        disc(45*s,45*t,4,light);disc(21*s,21*t,6,gold);
      }
      disc(0,0,20,gold);disc(-2,-2,16,light);
    }else if(key==='CAI'){
      for(const [x,z,w] of SB.pyramids){
        c.save();
        for(let i=0;i<4;i++){
          c.beginPath();c.moveTo(x,z);c.lineTo(x-w,z-w);c.lineTo(x+w,z-w);
          c.fillStyle=['#f7ce7b','#edb560','#ae733f','#d19249'][i];c.fill();
          c.translate(x,z);c.rotate(pi*.5);c.translate(-x,-z);
        }
        c.restore();
      }
      slab(385,432,74,20,tile,6);disc(393,432,6,gold);
    }else if(key==='FCO'){
      for(const [r,color] of [[98,rim],[95,gold],[86,tile],[79,gold],[71,tile],[62,gold],[48,'#8e5c40']])
        disc(0,0,r,color,r*.84);
    }else if(key==='MLE'){
      link(-186,29,-99,29,3.6,tile);link(-186,-45,-186,67,3.6,tile);
      for(const [x,z] of SB.villas){
        link(x+4,z,-186,z,3.2,tile);hall(x,z,12,12);
      }
    }else if(key==='AMS'){
      for(const [x,z] of SB.mills){
        slab(x,z,26,24,tile);slab(x+5,z,21,12,'#216249');
        disc(x,z,8,lead);disc(x,z,4,light);
        link(x-13,z+8,x+13,z+8,2,light);
      }
    }else if(key==='SIN'){
      for(let i=-3;i<=3;i++){
        const x=i*14*model,z=Math.cos(i*2)*10*model;
        disc(x,z,13,'#673d60');disc(x,z,10,'#94b365');disc(x,z,4,'#924c6a');
      }
    }else if(key==='SANDS'){
      for(const x of [-87,0,87])slab(x,24,68,92,glass,10);
      slab(0,0,315,51,light,24);slab(0,0,277,34,'#4aa5ba',13);
    }else if(key==='KUL'){
      link(-57,0,57,0,8.3,light);
      for(const x of [-57,57])for(const [r,color] of [[32,lead],[30,light],[27,glass],[19,light],[15,glass],[5,light]]){
        c.save();c.translate(x,0);slab(0,0,r*1.42,r*1.42,color);
        c.rotate(pi/4);slab(0,0,r*1.42,r*1.42,color);c.restore();
      }
    }else if(key==='DXB'){
      for(const [n,w,color] of [[63,29,lead],[56,24,light],[48,19,glass],[35,11,light],[27,8,glass]])
        for(let i=0;i<3;i++){
          const a=pi+i*2*pi/3;link(0,0,n*Math.sin(a),n*Math.cos(a),w,color);
        }
      disc(0,0,12,light);
    }else if(key==='PEK'){
      for(let x=-123;x<123;x+=3)link(x,SB.wallBend(x),x+3,SB.wallBend(x+3),8.11,gold);
      for(const x of SB.wallTowers)slab(x,SB.wallBend(x),12,12,lead);
      link(0,0,0,69,7,gold);
    }else if(key==='SVO'){
      disc(0,0,31,'#d68966');
      for(let j=0;j<8;j++){
        const x=21.46*Math.sin(j*pi/4),z=21.46*Math.cos(j*pi/4);
        disc(x,z,j%2?5.42:7.63,light);disc(x,z,j%2?4.69:6.8,[tile,'#4f87cb','#218364'][j%3]);
      }
      disc(0,0,12.35,tile);disc(0,0,5,gold);
    }else if(key==='IST'){
      slab(0,-51,57,54,lead);slab(0,-53,41.8,32,tile);disc(0,-53,4,light);
      slab(0,0,60,58,light);
      for(const s of [-1,1]){
        disc(s*14.25,0,11.44,lead);disc(0,s*14.25,11.44,lead);
        for(const t of [-1,1])disc(s*15,t*15,6.52,lead);
        for(const z of [30.25,-30.25,-76.15])disc(s*31.14,z,3.33,gold);
      }
      disc(0,0,13,light);disc(0,0,12,lead);
    }else if(key==='ATH'){
      slab(0,0,72.2,33.7,gold);
      slab(0,0,66,29,tile);
      for(const s of [-1,1]){
        slab(s*33,0,3,31.8,light);slab(0,s*14.46,66,2.5,light);
        slab(0,s*9.35,45,1.42,gold);slab(0,s*6,30,1.83,light);
      }
    }else if(key==='BER'){
      hall(0,0,13.7,33,gold);
      for(const s of [-1,1])hall(0,s*23.8,14,17,light);
      slab(0,0,10,11,'#4c897b');
    }else if(key==='DEL'){
      hall(0,0,27,15,'#e0ac67');
    }else if(['HNL','CPT','GIG','LAX'].includes(key)){
      for(let i=0;i<4;i++)disc(0,-4*model,(55-8*i)*model,
        (key==='CPT'?['#ad9368','#b69b72','#c7ad87','#c6ae99']:['#4b744d','#588052','#6a9056','#84a161'])[i],(20-3*i)*model);
      if(key==='GIG')link(-20,0,20,0,5,light);
      if(key==='LAX')link(-54,25,54,25,4,light);
    }else for(const [x,z,w,d] of p.survey.reserved){
      const r=Math.min(w,d);
      if(['PVG','TFU','CAN','PEARL','YYZ','SEA','DXB','LIBERTY'].includes(key)&&!x){
        disc(x,z,r*.4,lead);disc(x,z,r*.38,light);
        disc(x,z,r*.32,key==='PEARL'?'#d97982':glass);disc(x,z,r*.127,light);
      }else{
        slab(x,z,w*.86,d*.86,lead,r*.074);
        slab(x,z,w*.76,d*.76,light);slab(x,z,w*.7,d*.7,glass);
        slab(x,z,w*.43,d*.41,'#bdc9c6');slab(x,z,w*.24,d*.16,lead);
      }
    }
  }
  function sightPlan(c,p,k){
    c.strokeStyle='#bac8ba';c.lineWidth=Math.max(10,2/k);
    c.beginPath();
    if(p.span){
      c.fillStyle='#206c8b';c.fillRect(-p.rx,-1018,p.rx*2,2036);
      c.fillStyle='#b75c3b';c.fillRect(-13.5,-1368.5,27,2737);
      for(const z of [-640,640])c.fillRect(-26,z-16,52,32);
      c.moveTo(0,-1455);c.lineTo(0,1455);
    }else{
      SB.planWalks(c,p,k);
      if(p.monument.key==='SYD'){
        c.strokeStyle='#475763';SB.harbourPath(c,42);
        c.strokeStyle='#fbeab3';SB.harbourPath(c,Math.max(.43,1.3/k));
      }
      c.beginPath();
      for(const [a,b,x,z] of lanes(p)){c.moveTo(a,b);c.lineTo(x,z);}
      c.strokeStyle='#bdb598';c.lineWidth=Math.max(14,2.7/k);c.stroke();
      c.strokeStyle='#555e61';c.lineWidth=Math.max(9,1.7/k);c.stroke();
      c.save();roofs(c,p,k);SB.trailPlan(c,p.monument.key,k,true);c.restore();c.beginPath();
    }
    c.stroke();c.beginPath();
  }
  function sight(s){
    const {g,p,history:h}=s;
    const landing=SB.sightDock(p),ride=SB.boarding(s),hike=SB.hiking(s);
    const poses=p.spots.map(({x,z,name},i)=>({x:x-p.x,z:z-p.z,name,i}));
    const complete=i=>!!h['flag'+i],count=()=>poses.filter(q=>complete(q.i)).length;
    const d=q=>s.dist(q.x,q.z);
    const nearest=()=>poses.reduce((a,b)=>d(a)<d(b)?a:b);
    const next=()=>poses.find(q=>!complete(q.i))||poses[0];
    let target=next(),orbit=false,angle=0,camera=0,photo=null;
    const marker=s.ring(0xffdd99,0,.095,0,4.4);
    const release=()=>{ride?.release();orbit=false;camera=0;};
    const focus=()=>{
      const a=s.here(),center=subject(a);
      s.steer(Math.atan2(a.x-center.x,a.z-center.z)-(g.mode==='car'?g.bearing:0),Math.atan2(center.y-a.y,Math.hypot(a.x-center.x,a.z-center.z)));
    };
    function subject(a){
      const {x,y,z}=SB.sightFocal(p,nearest().i);
      return new V(x,y,z);
    }
    function move(){
      if(d(target)<6){focus();return;}
      release();
      if(g.go(p.spots[target.i],'road',g.bearing)){g.autopilot();s.steer(0,0);}
    }
    function act(i){
      if(ride?.active){ride.act(i);return;}
      if(hike?.goal){hike.act(i);return;}
      if(i===0){
        const q=nearest();
        if(d(q)>13){move();return;}
        g.halt();focus();
        if(!complete(q.i)){
          h['flag'+q.i]=1;s.save();
          if(count()===3)s.win('已集齐 '+p.name+' 三张风景印记',3);
          else{s.chime();s.notify('已收录 · '+q.name+'　'+count()+' / 3');}
          target=next();
        }else s.notify('已收录此机位 · 按 1 选择其他角度');
        photo=SB.viewfinder(p,s.here(),q.i,g.local.district);
        orbit=false;camera=3.8;
      }else if(i===1)target=poses[(target.i+1)%3];
      else if(i===2)move();
      else if(i===3){
        g.halt();camera=0;orbit=!orbit;
        angle=p.span?1.11:Math.atan2(g.feet.x-p.x,g.feet.z-p.z);
      }else if(i===4){release();focus();}
      else if(i===5&&hike){release();hike.start();}
      else if(i===5&&ride){
        release();ride.start();
      }else if(i===6&&p.roadStops&&!ride){
        release();
        const end=g.feet.z<p.z-660?p.roadStops[1]:p.roadStops[2];
        if(g.go(end,'road',g.bearing)){g.autopilot();s.steer(0,0);}
      }else if(i===5&&landing){
        release();
        const circuit=SB.waterways.index.get('water-'+landing.info.name);
        const route=SB.boardTrip(g,p,circuit);
        if(route&&g.go(circuit,'water',g.bearing,route)){
          if(!g.cruising)g.autopilot();
          s.steer(g.mode==='walk'?g.bearing:0,0);
        }else s.notify('沿道路到 '+landing.name+'，在栈桥尽头按 E 登艇');
      }
    }
    function tick(dt,input){
      if(hike?.tick(dt)||ride?.tick(dt,input)){marker.visible=false;return;}
      if(orbit||camera>0){
        if(g.mode!=='walk'&&g.mode!=='car'||input.fly||Math.abs(input.turn)>.5){release();return;}
        camera=Math.max(0,camera-dt);
        if(orbit){
          angle+=dt*.161;
          const key=p.monument.key,h=p.monument.peak;
          const r=p.span?1350:key==='HKG'?1480:Math.max(105,h*1.23,p.entry[1]*1.09);
          const level=p.span?472:key==='LAKE'?522:key==='PARK'?242:key==='HKG'?489:Math.max(69,h*.87,r*.44);
          const q=key==='MLE'?new V(-206,5,11):key==='AMS'?new V(144,14,-108):key==='HKG'?new V(-1142,167,-484):key==='PARK'?new V(-48,27,-6):key==='LAKE'?new V(146,11,56):new V(0,h*.42,0);
          s.look(new V(q.x+Math.sin(angle)*r,level,q.z+Math.cos(angle)*r),q);
        }else if(photo)s.look(photo.eye,photo.point);
      }
      marker.visible=!orbit&&!camera&&!complete(target.i)&&!g.route;
      marker.position.set(target.x,p.span?y(target.z)+.09:.095,target.z);
      marker.rotation.z+=dt*.54;
    }
    function hud(){
      if(ride?.active)return ride.hud();
      if(hike?.goal)return hike.hud();
      const q=nearest(),here=d(q)<=13;
      return {title:p.name+' · 取景',value:count()+' / 3',ratio:count()/3,
        tip:orbit?'自动环视中 · 移动或 Esc 退出':camera?'定格风景 · '+q.name:
          (p.span?'桥面行车 · 桥下通航　':'')+(here&&!complete(q.i)?'到达机位，按 I 取景':target.name+'　'+G.metres(d(target))),
        actions:[here?'取景':'前往机位','换机位','驾车前往',orbit?'结束环视':'空中环视','看地标',hike?hike.label:landing?'乘艇环游':ride?ride.close()?ride.eye?'登舱':'登塔':ride.eye?'去登舱口':'去升降梯':null,p.roadStops&&!ride?'驾车过桥':null]};
    }
    return {tick,hud,act,release,dispose:()=>ride?.release(),
      get savePoint(){return ride?.origin;},get riding(){return !!ride?.active;},
      get busy(){return !!ride?.active||orbit||camera>0;},
      get goal(){return hike?.goal||(!ride?.active&&!complete(target.i)&&!orbit&&!camera?target:null);}};
  }
  SB.siteGames.sight=sight;
  return {sightSections,sightOutline,sightPlan,riverSkyline};
})());
