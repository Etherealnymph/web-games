'use strict';
Object.assign(SB,(()=>{
  const {T,V,clamp,earthGeo:G,waterways:W,models:{MW}}=SB;
  const size=256,step=16,n=size/step;
  const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
  const uplands=(x,z)=>2.4+Math.sin(x*.012+Math.sin(z*.008))*1.04+Math.cos(z*.019+x*.005)*.73
    +Math.sin(z*.029-x*.016)*.23;
  const interval=(e,x,z,r)=>{
    const along=((x-e.a.x)*e.dx+(z-e.a.z)*e.dz)/e.length;
    return [Math.max(0,along-r),Math.min(e.length,along+r)];
  };
  function asphalt(){
    const c=document.createElement('canvas');c.width=256;c.height=512;
    const g=c.getContext('2d'),rng=SB.R(1726);
    g.fillStyle='#455462';g.fillRect(0,0,256,512);
    for(let i=0;i<15900;i++){
      g.fillStyle=rng()>.5?'#cde5fa12':'#01122112';g.fillRect(rng()*256,rng()*512,2,1.5);
    }
    for(const x of [0,230]){
      g.fillStyle='#a29f94';g.fillRect(x,0,26,512);
      g.fillStyle='#dddacb';g.fillRect(x,0,26,2);
    }
    for(const x of [31,220]){g.fillStyle='#fcf9e4';g.fillRect(x,0,4,512);}
    for(const x of [124,130]){
      g.fillStyle='#ffcd63';g.fillRect(x,0,3,146);g.fillRect(x,256,3,146);
    }
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
  }
  // Shared time and a 256 m period keep ocean highlights continuous when
  // neighbouring tiles change their detail level or are recycled.
  const tide={value:0};
  function seaMaterial(color){
    const mat=new T.MeshLambertMaterial({color});
    mat.onBeforeCompile=code=>{
      code.uniforms.tide=tide;
      code.vertexShader='varying vec2 seaPos;\n'+code.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nseaPos=position.xz;');
      code.fragmentShader='varying vec2 seaPos; uniform float tide;\n'+code.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        #ifdef USE_MAP
          // Mini World's blue water fill, excluding pavement, lawns and roofs.
          bool liquid=diffuseColor.b>diffuseColor.g*1.15&&diffuseColor.g>diffuseColor.r*3.;
          if(liquid){
        #endif
        vec2 uv=seaPos*.0245436926;
        float fetch=sin(uv.x*4.+uv.y*5.+tide*.29)+cos(uv.x*7.-uv.y*6.-tide*.16);
        float wave=sin(uv.x*23.+uv.y*4.+fetch*1.8+tide*.82)+cos(uv.y*29.-uv.x*7.-fetch-tide*.76);
        float streak=sin(uv.y*157.+uv.x*27.+wave*2.7-tide*1.24);
        float glint=sin(uv.x*49.-uv.y*76.+wave*2.+tide*.72);
        float ripple=smoothstep(1.52,1.91,streak+glint);
        float weight=1.-smoothstep(24.,148.,1./gl_FragCoord.w);
        diffuseColor.rgb*=.96+fetch*.052+wave*(.022+.064*weight)+streak*.058*weight;
        diffuseColor.rgb+=vec3(.38,.48,.53)*ripple*weight*.51;
        #ifdef USE_MAP
          }
        #endif
      `);
    };
    return mat;
  }
  function earthScenery(scene,roads,compact){
    // Index trunks and large rocks in the same world metres as the drivable
    // heightfield. The border allows a car to touch the next tile's scenery.
    const obstacles=new Map(),banks=SB.riverBlocks(scene,compact);
    function obstacle(items,x,z,r,height){
      const disk={x,z,r,height,keys:[]},d=r+2;
      for(let a=Math.floor((x-d)/16);a<=Math.floor((x+d)/16);a++)
        for(let b=Math.floor((z-d)/16);b<=Math.floor((z+d)/16);b++){
          const key=a*16384+b;
          if(!obstacles.has(key))obstacles.set(key,new Set());
          obstacles.get(key).add(disk);disk.keys.push(key);
        }
      items.push(disk);
    }
    function unbind(items){
      for(const disk of items)for(const key of disk.keys){
        const group=obstacles.get(key);group.delete(disk);
        if(!group.size)obstacles.delete(key);
      }
    }
    const cell=(x,z)=>Math.floor(x/16)*16384+Math.floor(z/16);
    const tiles=new Map(),landMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
    const seaMat=seaMaterial(0x258d9f);
    const roadMat=new T.MeshLambertMaterial({map:asphalt(),side:T.DoubleSide});
    const townMat=new T.MeshLambertMaterial({vertexColors:true});
    const sun=new T.DirectionalLight(0xffefcf,1.14);
    const moon=new T.DirectionalLight(0x9cbbff,0);
    moon.target=sun.target;
    const reflectors=new T.MeshBasicMaterial({vertexColors:true});
    sun.position.set(-124,154,82);
    // High quality uses a local static shadow atlas around the traveller.
    // Scenery and lighting can change without redrawing it every frame.
    const shadow=sun.shadow;
    shadow.mapSize.set(1536,1536);
    Object.assign(shadow.camera,{left:-79,right:79,top:79,bottom:-79,near:1,far:635});
    shadow.camera.updateProjectionMatrix();
    shadow.bias=-.00022;shadow.normalBias=.095;shadow.autoUpdate=false;
    let lightAt=-1,anchor;
    function daylight(camera,site){
      const enable=!!site&&config.quality==='high'&&camera.position.y<110&&sun.intensity>.1;
      sun.castShadow=enable;
      if(!enable){anchor=null;return false;}
      if(anchor!==site||Math.abs(lightAt-SB.solar.hour)>.055||
          sun.target.position.distanceToSquared(camera.position)>13**2){
        anchor=site;lightAt=SB.solar.hour;
        moon.position.sub(sun.target.position).add(camera.position);
        sun.position.sub(sun.target.position).add(camera.position);
        sun.target.position.copy(camera.position);shadow.needsUpdate=true;
      }
      return true;
    }
    const skyLight=new T.HemisphereLight(0xfff9f0,0x9c8292,.87);
    scene.fog=new T.FogExp2(0xe2edf0,.00258);
    scene.add(sun,moon,sun.target,skyLight);
    const sky=new T.Mesh(new T.SphereGeometry(1,40,20),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},horizon:{value:new T.Color()},zenith:{value:new T.Color()},
        axis:{value:new V()},warm:{value:0}},
      vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
      fragmentShader:`
        varying vec3 ray;
        uniform float night,warm; uniform vec3 horizon,zenith,axis;
        float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
        void main(){
          vec3 n=normalize(ray);
          float h=smoothstep(-.06,.69,n.y);
          float d=distance(n,axis);
          vec3 day=mix(horizon,zenith,pow(h,.62));
          day=mix(day,vec3(1.,.52,.26),warm*(1.-h)*(.44+.55*exp(-d*1.9)));
          day+=vec3(.38,.24,.11)*exp(-d*4.)+vec3(.88,.79,.66)*(1.-smoothstep(.029,.033,d));
          vec3 dusk=mix(vec3(.23,.28,.415),vec3(.021,.043,.12),h);
          vec3 cell=n*165.;
          float star=hash(floor(cell));
          dusk+=vec3(.85,.93,1.)*smoothstep(.981,1.,star)*(1.-smoothstep(.04,.28,length(fract(cell)-.5)))*h;
          float q=distance(n,-axis);
          dusk+=vec3(.25,.32,.46)*exp(-q*10.)+vec3(.77,.75,.61)*(1.-smoothstep(.021,.024,q));
          gl_FragColor=vec4(mix(day,dusk,night),1.);
        }`
    }));
    sky.frustumCulled=false;sky.renderOrder=-3;scene.add(sky);
    // High-altitude terrain is one continuous atlas plane, also visible behind the local horizon.
    const distant=new T.Mesh(new T.PlaneGeometry(36000,36000).rotateX(-Math.PI/2),new T.ShaderMaterial({
      uniforms:{earth:{value:G.globeTexture()},offset:{value:new T.Vector2()},w:{value:G.width},
        mist:{value:scene.fog.color},haze:{value:.00214},night:sky.material.uniforms.night,alt:{value:0}},
      vertexShader:'varying vec2 pt; void main(){pt=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform sampler2D earth;uniform vec2 offset;uniform float w,haze,night,alt;uniform vec3 mist;varying vec2 pt;
        void main(){vec2 uv=vec2(.5,.5)+(offset+pt)/vec2(w,w*.5);
          vec3 c=texture2D(earth,uv).rgb;
          float survey=smoothstep(230.,1150.,alt);
          float d=length(pt);
          float h=mix(1.-exp(-pow(haze*d,2.)),smoothstep(1800.,14900.,d),survey);
          gl_FragColor=vec4(mix(c*(1.-.81*night),mist,h),1.);}`
    }));
    scene.add(distant);
    let anchorX=Infinity,anchorZ=Infinity,roadwork=null,railwork=null,terrainMode='',lastX,lastZ;
    function context(x,z){
      return {links:roads.nearby(x,z,525),near:G.nearby(x,z,550),halts:SB.railNetwork().platformsAt(x,z),
        jetties:W.quays.filter(q=>Math.abs(x-q.x)<361&&Math.abs(z-q.z)<361)};
    }
    function roadRange(c,x,z){
      let r2=1e8;
      for(const e of c.links){
        r2=Math.min(r2,SB.roadDistance2(e,x,z));
        for(const p of [e.a,e.b]){
          if(!(p.radius>7)||Math.abs(p.x-x)>32||Math.abs(p.z-z)>32)continue;
          const d=Math.max(0,Math.hypot(p.x-x,p.z-z)-p.radius+5.3);
          r2=Math.min(r2,d*d);
        }
      }
      return Math.sqrt(r2);
    }
    // The last stretch of each glide path can extend beyond the airfield
    // fence. Keep it clear in both the scenery and the obstacle survey.
    function approachZone(x,z,extra=0){
      for(const p of G.nearby(x,z,216+extra))if(p.kind==='air'&&
        Math.abs(x-p.x+66)<22+extra&&z>p.z-184-extra&&z<p.z+298+extra)return true;
      return false;
    }
    function edgeRange(c,x,z){
      let range=1e8;
      for(const p of c.near)range=Math.min(range,Math.max(Math.abs(p.x-x)-p.rx,z-p.z-p.south,p.z-p.north-z));
      return range;
    }
    // The terrain blends down to the asphalt. This function is also sampled by the collision mesh.
    function sample(c,x,z){
      const edge=edgeRange(c,x,z);
      if(edge<0){
        for(const p of c.near){
          if(!G.contains(p,x,z))continue;
          if(p.span&&Math.abs(z-p.z)<1018)return -1.46;
          if(p.zone)return -4;
          if(p.id==='hust')return Math.max(-7.2,-.5+Math.min(0,edge+4)*.36);
          if(p.id==='bay'&&Math.abs(x-p.x)<74)return -5.75;
          if(p.track!=null&&Math.abs(x-p.x)<165&&z<p.z+3&&z>p.z-p.north+65)return -3.8;
          if(p.scroll&&Math.abs(x-p.x)<100)return -1.15;
        }
        return -.5;
      }
      const gap=W.bank(x,z,true);
      // A playable shore abutment. Keep the final planks level with the
      // terrain even if the sparse ground grid straddles the bank.
      if(gap>-10)for(const q of c.jetties){
        const d=Math.hypot(x-q.x-q.ux*(q.d+4),z-q.z-q.uz*(q.d+4));
        if(d<23)return .06;
      }
      if(!G.land(x,z)&&edge>28||gap<=-4)return -1.48;
      for(const p of c.halts)if(SB.stationAccess(p).reserved(x,z,13))return -.18;
      const road=roadRange(c,x,z);
      let h=-.18+smooth(road,21,132)*smooth(edge,0,121)*Math.min(17,SB.relief(x,z));
      if(h>3)for(const rail of SB.railNetwork().near(x,z,79)){
        h=Math.min(h,rail.y-5.1+Math.max(0,rail.d-16)*.16);
      }
      // A low, gently sloping gravel bank keeps the waterline visible
      // below bridges. Leave the road surface independent of the riverbed.
      if(gap>=66)return h;
      return -1.48+smooth(gap,-5,6)*(1.3+smooth(gap,4,66)*(h+.18)+
        .58*(1-smooth(gap,8,45))*smooth(road,7,17)*smooth(edge,0,20));
    }
    // Bound changes across biomes and coasts with a two-pass slope envelope.
    // Padding covers the full possible relief, so neighbouring tile edges match.
    const pad=8,stride=n+1+2*pad,rise=step*.18;
    function rollingHills(c,x,z){
      const h=new Float64Array(stride*stride);
      for(let v=0;v<stride;v++)for(let u=0;u<stride;u++){
        const y=sample(c,x+(u-pad)*step,z+(v-pad)*step);
        h[v*stride+u]=Math.max(-1.5,y);
      }
      for(const inc of [1,stride]){
        for(let j=0;j<stride;j++){
          const start=inc===1?j*stride:j;
          for(let k=start+inc;k<start+stride*inc;k+=inc)h[k]=Math.min(h[k],h[k-inc]+rise);
          for(let k=start+(stride-2)*inc;k>=start;k-=inc)h[k]=Math.min(h[k],h[k+inc]+rise);
        }
      }
      return k=>{
        const j=(pad+Math.floor(k/(n+1)))*stride+pad+k%(n+1);
        if(c.jetties.length&&h[j]===.06)return h[j];
        if(h[j]<-.19)return sample(c,x+(k%(n+1))*step,z+Math.floor(k/(n+1))*step);
        const avg=(h[j-1]+h[j+1]+h[j-stride]+h[j+stride])*.25;
        return Math.min(h[j],h[j]*.44+avg*.56);
      };
    }
    let landing=null;
    function tile(i,j){
      const x=i*size,z=j*size,c=context(x+size/2,z+size/2);
      const root=new T.Group();root.position.set(x,0,z);scene.add(root);
      const ground=new T.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2).translate(size/2,0,size/2);
      const pos=ground.attributes.position,colors=[],color=new T.Color();
      const region=G.landform(x+size/2,z+size/2),waterType=G.climate(x+size/2,z+size/2).type;
      const height=rollingHills(c,x,z);
      let sea=false;
      for(let k=0;k<pos.count;k++){
        const u=x+pos.getX(k),v=z+pos.getZ(k),y=height(k);
        pos.setY(k,y);
        const water=y< -.29;
        if(water)sea=true;
        const biome=G.landform(u,v);
        color.setHex(water?0x308e9e:y>9&&biome.type==='alpine'?0xf3faff:y>8&&biome.type==='canyon'?biome.rock:biome.soil);
        if(!water&&biome.type==='desert'){
          color.lerp(new T.Color(0xffdf94),smooth(y,3,15)*.85);
        }else if(!water&&biome.type==='canyon'){
          color.lerp(new T.Color(0xffb478),smooth(y,9,15)*.52);
        }else if(!water&&biome.type==='jungle'){
          color.lerp(new T.Color(0x21573b),.29+.19*Math.sin(u*.092-v*.081));
        }
        color.multiplyScalar(1+.054*Math.sin(v*.21+u*.05)+.042*Math.sin(v*.088-u*.098));
        colors.push(color.r,color.g,color.b);
      }
      ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals();
      const terrain=new T.Mesh(ground,landMat);root.add(terrain);
      const district=banks.attach(i,j,root,terrain);
      const geometries=[ground];
      if(sea){
        const water=new T.PlaneGeometry(size,size,n,n).rotateX(-Math.PI/2).translate(size/2,-.29,size/2);
        // Clip the global sea away from the imported bridge and river beds.
        const wet=[],idx=water.index.array;
        for(let k=0;k<idx.length;k+=3){
          const a=idx[k],b=idx[k+1],d=idx[k+2];
          const u=x+pos.getX(a),v=z+pos.getZ(a);
          if(Math.min(pos.getY(a),pos.getY(b),pos.getY(d))< -.29&&
            (edgeRange(c,u,v)>2||W.bank(u,v,true)<24&&edgeRange(c,u,v)>-19))wet.push(a,b,d);
        }
        water.setIndex(wet);root.add(new T.Mesh(water,seaMat));geometries.push(water);
      }
      // Interpolate the exact same two triangles that the heightfield renders.
      function floor(u,v){
        const a=clamp((u-x)/step,0,n-.00001),b=clamp((v-z)/step,0,n-.00001);
        const ix=Math.floor(a),iz=Math.floor(b),dx=a-ix,dz=b-iz,k=ix+(n+1)*iz;
        const f=pos.getY(k),r=pos.getY(k+1),s=pos.getY(k+n+1),e=pos.getY(k+n+2);
        return dx+dz<1?f+dx*(r-f)+dz*(s-f):e+(1-dx)*(s-e)+(1-dz)*(r-e);
      }
      const props=[],buoys=[];
      // Sample the same triangle heights used by foot and wheel collisions.
      // Rasterize only tiles actually seen on a detailed chart, once per tile.
      let contours;
      function hillshade(){
        const sheet=document.createElement('canvas'),res=128,px=size/res;
        sheet.width=sheet.height=res;
        const ctx=sheet.getContext('2d'),buf=ctx.createImageData(res,res),out=buf.data;
        const interval=['meadow','forest','jungle','grass','savanna','blossom','bamboo'].includes(region.type)?1.5:3;
        for(let a=0;a<res;a++)for(let b=0;b<res;b++){
          const u=x+b*px,v=z+a*px,idx=(a*res+b)*4,h=floor(u,v);
          if(h<.015)continue;
          const light=floor(u+px,v+px)-h;
          const band=h/interval,contour=band%1<.135;
          out[idx]=light>0?180:5;
          out[idx+1]=light>0?219:35;
          out[idx+2]=light>0?174:40;
          out[idx+3]=(contour?47:8)+Math.min(72,Math.abs(light)*82);
        }
        ctx.putImageData(buf,0,0);return sheet;
      }
      function chart(ctx,k){
        if(!contours)contours=hillshade();
        ctx.drawImage(contours,x,z,size,size);
        const forest=['forest','taiga','jungle','bamboo','blossom','meadow','savanna'].includes(region.type);
        ctx.fillStyle=forest?'#163f35b5':'#332b279c';
        ctx.beginPath();
        for(const a of props){
          const r=Math.max(a.r,forest?2.4:1.65,1/k);
          ctx.moveTo(a.x+r,a.z);ctx.arc(a.x,a.z,r,0,Math.PI*2);
        }
        ctx.fill();
        for(const a of buoys){
          ctx.fillStyle=a.color;ctx.beginPath();ctx.arc(a.x,a.z,a.r,0,Math.PI*2);ctx.fill();
        }
      }
      function trunk(u,v,r){obstacle(props,u,v,r,Math.max(12,r*2.6));}
      let planted=false;
      function plant(viewer){
        planted=true;
        const rng=SB.R(Math.imul(i,125593)^Math.imul(j,715897)),b=new MW.Batch();
        if(district)district.plant(floor,(u,v)=>edgeRange(c,u,v)>6&&roadRange(c,u,v)>10&&
          !approachZone(u,v)&&!SB.railNetwork().reserved(u,v,5)&&
          (!viewer||Math.hypot(u-viewer.x,v-viewer.z)>4),trunk);
        for(let k=0;k<(compact?49:85);k++){
          const u=rng()*size,v=rng()*size;
          const side=region.type==='canyon'?17:10;
          if(edgeRange(c,x+u,z+v)<side-5||roadRange(c,x+u,z+v)<side)continue;
          // Leave a sightline when the traveller arrives among tall scenery.
          // Consume the same random value to keep every other prop stable.
          if(landing&&Math.hypot(x+u-landing.x,z+v-landing.z)<13||
            viewer&&Math.hypot(x+u-viewer.x,z+v-viewer.z)<(region.type==='canyon'?12:3)){rng();continue;}
          const reach=region.type==='canyon'?16:region.type==='desert'?8:5.2;
          if(SB.railNetwork().reserved(x+u,z+v,reach)){rng();continue;}
          const y=floor(x+u,z+v);
          if(district&&(W.bank(x+u,z+v,true)<35||district.onRoad(x+u,z+v)||SB.bankRoof(x+u,z+v,2)))continue;
          if(approachZone(x+u,z+v)||W.pier(x+u,z+v,4)||W.bank(x+u,z+v,true)<6||y<-.23&&y>=-.66)continue;
          if(y<-.66){
            const mark=SB.offshore(b,waterType,u,v,k,rng);
            if(mark)buoys.push({x:x+u,z:z+v,...mark});
          }
          else{
            const radius=SB.plant(b,region,rng,u,y,v,k);
            if(radius)trunk(x+u,z+v,radius);
          }
        }
        if(b.p.length){const mesh=b.build(townMat);root.add(mesh);geometries.push(mesh.geometry);}
      }
      return {floor,chart,c,plant,get planted(){return planted;},drop(){
        district?.dispose();unbind(props);
        scene.remove(root);geometries.forEach(g=>g.dispose());
      }};
    }
    function roadMesh(x,z,radius,high){
      const supports=[];
      const b=new MW.Batch(),lit=new MW.Batch(),verts=[],uv=[],indices=[],caps=new Set(),group=new T.Group();
      group.position.set(x,0,z);scene.add(group);
      for(const e of roads.nearby(x,z,radius)){
        if(e.kind==='span'||e.kind==='westminster')continue;
        let [from,to]=interval(e,x,z,radius);
        if(to<=from)continue;
        const d=e.length,ux=e.dx/d,uz=e.dz/d;
        const local=e.kind==='access'||e.kind==='street';
        const w=local?3.62:high?9:5.32;
        const ax=e.a.x-x,az=e.a.z-z;
        const y=e.kind==='access'?(e.a.place.scroll?.205:e.a.place.id==='bay'?.152:.087):e.kind==='street'?.091:e.kind==='bypass'?.069:.048;
        const cuts=W.deckCuts(e,from,to);
        let last;
        for(const t of cuts){
          const h=y+W.deck(e,t),k=verts.length/3;
          const u=ax+t*ux,v=az+t*uz;
          for(const side of [-1,1]){
            verts.push(u+side*w*uz,h,v-side*w*ux);
            uv.push((side+1)/2,t/17.4);
            if(last&&!high&&Math.max(h,last.h)>.4){
              const x0=last.u+side*w*uz,z0=last.v-side*w*ux,x1=u+side*w*uz,z1=v-side*w*ux;
              b.line(0x617781,[x0,last.h-.24,z0],[x1,h-.24,z1],.27,6);
              if(h>1.1&&t>12&&t<d-12){
                b.line(0xc9dfe4,[x0,last.h+.71,z0],[x1,h+.71,z1],.081,5);
                b.box(0x78939d,x1,h+.34,z1,.118,.75,.118);
                if(t-last.t>10)b.box(0x78939d,(x0+x1)*.5,(h+last.h)*.5+.34,(z0+z1)*.5,.118,.75,.118);
              }
            }
          }
          if(last)indices.push(k-2,k-1,k,k-1,k+1,k);
          last={u,v,h,t};
        }
        if(!from)caps.add(e.a);
        if(to===e.length)caps.add(e.b);
        if(high||local)continue;
        // Destination signs face approaching traffic and span the lanes, leaving
        // the shoulder clear at forks. Coordinates stay fixed as tiles change.
        if(e.kind==='highway'&&d>72)for(const s of [-1,1]){
          const m=s>0?27:d-27;
          const u=ax+m*ux,v=az+m*uz;
          if(Math.hypot(u,v)>420||m<from||m>to||SB.railNetwork().reserved(x+u,z+v,7.6))continue;
          const dest=roads.signpost(e,s>0);
          if(!dest)continue;
          const label='↑  '+dest.name+'   '+G.metres(Math.max(0,dest.metres-27));
          const angle=Math.atan2(-s*ux,-s*uz);
          const h=5.93+W.deck(e,m);
          for(const a of [-1,1]){
            const px=u+a*(w+.91)*uz,pz=v-a*(w+.91)*ux;
            if(roads.nearby(x+px,z+pz,4.8).some(q=>q!==e)||W.wet(x+px,z+pz,2))continue;
            b.pillar(0x596c74,px,-1,pz,.16,h+1.45,1,8);
            obstacle(supports,x+px,z+pz,.22,h+1);
          }
          b.line(0x4b6371,[u+(w+1.1)*uz,h,v-(w+1.1)*ux],[u-(w+1.1)*uz,h,v+(w+1.1)*ux],.2,7);
          const board=SB.roadBoard(group,label,u-.25*s*ux,h,v-.25*s*uz,angle,10.48,1.88,'#166654');
          board.userData.sign=true;
        }
        // Delineators on land, piers and low railings on long stretches over the sea.
        for(let m=12+Math.max(0,Math.ceil((from-12)/30))*30;m<to-10;m+=30){
          if(m<17||d-m<17)continue;
          const sx=ax+m*ux,sz=az+m*uz;
          const lift=W.deck(e,m),bridge=e.kind==='highway'&&!G.land(x+sx,z+sz);
          for(const s of [-1,1]){
            const u=sx+s*w*uz,v=sz-s*w*ux;
            if(roads.nearby(x+u,z+v,4.6).some(q=>q!==e))continue;
            b.box(0xe8e0c9,u,.43+lift,v,.18,.98,.18);
            obstacle(supports,x+u,z+v,.133,1);
            lit.box(s<0?0xff7349:0xffefaa,u,.74+lift,v,.2,.2,.2);
          }
          if((bridge||lift>.81)&&!W.wet(x+sx,z+sz,5)){
            b.pillar(0x737e86,sx,-3,sz,1.3,3+lift,1,8);
            if(!bridge)continue;
            if(m%270===12&&m>60&&m<d-60&&!approachZone(x+sx,z+sz,58))for(const s of [-1,1]){
              const u=sx+s*(w+.3)*uz,v=sz-s*(w+.3)*ux;
              if(roads.nearby(x+u,z+v,4.9).some(q=>q!==e))continue;
              b.pillar(0xd2e0dc,u,-4,v,.67,33,.61,8);
              obstacle(supports,x+u,z+v,.74,29.5);
            lit.box(0xff6741,u,29.21,v,.46,.45,.46);
              for(const k of [-1,1])for(let j=1;j<=5;j++)
                b.line(0xf3eedf,[u,17+2*j,v],[u+ux*k*j*10,.74+W.deck(e,m+k*j*10),v+uz*k*j*10],.081,5);
              b.line(0xacc1c5,[u,22,v],[sx,23.75,sz],.36,6);
            }
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
      if(indices.length)group.add(new T.Mesh(geo,roadMat));
      else geo.dispose();
      for(const node of caps)if(node.links.length>1||node.parking){
        const r=Math.max(high?9:5.47,node.radius||0);
        const road=node.links[0],h=W.deck(road,node===road.a?0:road.length);
        b.pillar(0x485561,node.x-x,h-.46,node.z-z,r,.56,1,28);
      }
      if(b.p.length)group.add(b.build(townMat));
      if(lit.p.length)group.add(lit.build(reflectors));
      return {drop(){
        unbind(supports);
        scene.remove(group);
        group.traverse(m=>{
          m.geometry?.dispose();
          if(m.userData.sign){m.material.map.dispose();m.material.dispose();}
        });
      }};
    }
    function surface(x,z,c){
      let best=5.32**2,edge;
      for(const e of c.links){
        const d=SB.roadDistance2(e,x,z);
        if(d<=best){edge=e;best=d;}
      }
      if(!edge){
        for(const e of c.links)for(const n of [e.a,e.b])if((n.parking||n.radius>7)&&
          (n.x-x)**2+(n.z-z)**2<n.radius**2)return .08+W.deck(e,n===e.a?0:e.length);
        return null;
      }
      const m=((x-edge.a.x)*edge.dx+(z-edge.a.z)*edge.dz)/edge.length;
      return .08+W.deck(edge,m);
    }
    function flooded(x,z,under=false){
      if(W.pier(x,z)||W.moored(x,z,.28))return false;
      const t=tiles.get(Math.floor(x/size)+','+Math.floor(z/size));
      if(!t)return W.localWater(x,z,under);
      if(t.floor(x,z)>-.285)return false;
      const h=surface(x,z,t.c);
      return (h==null||under&&h>3.22)&&(W.bank(x,z,true)<17||W.sea(x,z));
    }
    function floor(x,z,r=0){
      const q=W.pier(x,z);
      if(q){
        const u=(x-q.x)*q.uz-(z-q.z)*q.ux;
        const s=(x-q.x)*q.ux+(z-q.z)*q.uz;
        if(r>.66||r&&s>q.depth+5&&Math.abs(u)>2.05-r)return null;
        return .156;
      }
      if(r){
        if(SB.railNetwork().clearance(x,z,r)||W.moored(x,z,r)||SB.bankRoof(x,z,r))return null;
        const entries=obstacles.get(cell(x,z));
        if(entries)for(const d of entries)if((d.x-x)**2+(d.z-z)**2<(d.r+r)**2)return null;
      }
      const t=tiles.get(Math.floor(x/size)+','+Math.floor(z/size));
      if(!t)return -.05;
      const road=surface(x,z,t.c);
      if(road!=null)return road;
      const y=t.floor(x,z);return Math.max(-.29,y);
    }
    // Retain the same terrain and collision triangles on descent. The nearby
    // 3 x 3 tiles are immediate, then fill the horizon and plant trees by distance.
    const queue=[];
    function refresh(feet,air,place){
      if(!landing&&air<14)landing={x:feet.x,z:feet.z};
      const mode=air>640?'sky':air>167?'high':'low';
      const x=Math.floor(feet.x/size),z=Math.floor(feet.z/size);
      if(mode!==terrainMode||x!==lastX||z!==lastZ){
        const r=mode==='sky'?-1:mode==='high'?4:compact?2:3;
        const keep=new Set();
        queue.length=0;
        for(let i=x-r;i<=x+r;i++)for(let j=z-r;j<=z+r;j++){
          const k=i+','+j;
          const d=Math.max(Math.abs(i-x),Math.abs(j-z));
          const distance=(i+.5-feet.x/size)**2+(j+.5-feet.z/size)**2;
          if(!tiles.has(k)){
            if(d<2)tiles.set(k,tile(i,j));
            else queue.push({k,i,j,distance});
          }
          if(mode==='low'&&!tiles.get(k)?.planted)queue.push({k,i,j,distance:distance+5,plant:true});
          keep.add(k);
        }
        queue.sort((a,b)=>b.distance-a.distance);
        for(const [k,t] of tiles)if(!keep.has(k)){t.drop();tiles.delete(k);}
        lastX=x;lastZ=z;
      }
      if(queue.length){
        const deadline=performance.now()+(compact?2.25:3);
        do{
          const {k,i,j,plant}=queue.pop();
          if(plant)tiles.get(k).plant(feet);
          else tiles.set(k,tile(i,j));
        }while(queue.length&&performance.now()<deadline);
      }
      if(mode!==terrainMode||Math.abs(feet.x-anchorX)>160||Math.abs(feet.z-anchorZ)>160){
        anchorX=feet.x;anchorZ=feet.z;roadwork?.drop();
        roadwork=mode==='sky'?null:roadMesh(anchorX,anchorZ,mode==='low'?820:1536,mode==='high');
        if(railwork){scene.remove(railwork);SB.disposeScene(railwork);}
        railwork=mode==='sky'?null:SB.railMesh(anchorX,anchorZ,mode==='low'?775:1500,mode==='high',roads);
        if(railwork)scene.add(railwork);
      }
      terrainMode=mode;banks.frame(feet.x,feet.z,mode!=='sky');
      distant.position.set(feet.x,-6,feet.z);
      distant.material.uniforms.offset.value.set(feet.x,feet.z);
      const {hour,night,elevation}=SB.solar;
      const latitude=-feet.z/G.scale*Math.PI/180,theta=hour*Math.PI/12;
      const u=sky.material.uniforms;
      u.night.value=night;
      u.axis.value.set(Math.sin(theta),elevation*Math.cos(latitude),elevation*Math.sin(latitude)).normalize();
      const amber=u.warm.value=1-smooth(Math.abs(elevation),.01,.42);
      sun.position.copy(u.axis.value).multiplyScalar(415);
      moon.position.copy(sun.position).negate().add(sun.target.position);
      sun.position.add(sun.target.position);
      sun.intensity=(.78+.39*Math.max(0,elevation))*(1-night);
      moon.intensity=.24*night;
      sun.color.setRGB(1,.9-.44*amber,.69-.48*amber);
      reflectors.color.setRGB(.55+.45*night,.59+.41*night,.57+.43*night);
      skyLight.intensity=.89-.46*night;
      skyLight.color.setRGB(1,.96-.17*amber,.89-.18*amber).lerp(moonlight,night*.8);
      const biome=G.climate(feet.x,feet.z);
      sky.material.uniforms.horizon.value.copy(biome.mist);
      sky.material.uniforms.zenith.value.copy(biome.sky);
      seaMat.color.setHex(biome.type==='pack'?0x427397:biome.type==='reef'?0x159998:0x237da1);
      scene.fog.color.copy(biome.mist).lerp(sunset,amber*.52).lerp(nightblue,night);
      // A 600 m tower has to remain visible from its own square. Blend
      // gradually into the usual distance haze at the edge of the block.
      let density=compact?.00271:.00214;
    if(SB.nearBanks(feet.x,feet.z,960)){
      let reach=Infinity;
      for(const q of W.quays)reach=Math.min(reach,Math.hypot(q.x-feet.x,q.z-feet.z));
      const river=(compact?.00108:.00078)+.00032*smooth(reach,480,1950);
      density=river+(density-river)*smooth(reach,2880,4390);
    }
      if(place?.precinct?.native)density*=.78;
      if(place?.monument){
        const wide=place.span||['HKG','LAKE','PARK','CAI'].includes(place.monument.key);
        density=Math.min(density,wide?.00051:.51/Math.max(310,place.monument.peak));
      }
      scene.fog.density=density/(1+air*.006);
      distant.material.uniforms.haze.value=scene.fog.density;
      distant.material.uniforms.alt.value=air;
    }
    const moonlight=new T.Color(0x9cbbff),sunset=new T.Color(0xff9559),nightblue=new T.Color(0x343e63);
    function frame(camera,dt){
      tide.value+=dt;
      sky.position.copy(camera.position);
      sky.scale.setScalar(camera.far*.85);
    }
    function dispose(){
      roadwork?.drop();for(const t of tiles.values())t.drop();
      if(railwork){scene.remove(railwork);SB.disposeScene(railwork);}
      banks.dispose();tiles.clear();scene.remove(sky,distant,sun,moon,sun.target,skyLight);shadow.dispose();
      reflectors.dispose();
      sky.geometry.dispose();sky.material.dispose();distant.geometry.dispose();distant.material.dispose();
      roadMat.map.dispose();for(const mat of [townMat,seaMat,landMat,roadMat])mat.dispose();
    }
    function chart(ctx,l,n,r,s,k){
      for(let i=Math.floor(l/size);i<=Math.floor(r/size);i++)
        for(let j=Math.floor(n/size);j<=Math.floor(s/size);j++)tiles.get(i+','+j)?.chart(ctx,k);
    }
    function skyline(x,z,r){
      let limit=Math.max(floor(x,z),SB.railNetwork().clearance(x,z,r,true),SB.bankRoof(x,z,r));
      if(W.pier(x,z,r))limit=Math.max(limit,4.3);
      const hull=W.moored(x,z,r);
      if(hull)limit=Math.max(limit,hull.wooden?2.8:12.72);
      const reach=Math.ceil(r/16);
      for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
        const set=obstacles.get(cell(x+i*16,z+j*16));
        if(set)for(const d of set)if((d.x-x)**2+(d.z-z)**2<(d.r+r)**2)
          limit=Math.max(limit,floor(d.x,d.z)+d.height);
      }
      if(!G.at(x,z)){
        for(const e of roads.nearby(x,z,r+7)){
          if(e.kind!=='highway')continue;
          const s=((x-e.a.x)*e.dx+(z-e.a.z)*e.dz)/e.length;
          if(Math.abs(s-27)<r+2||Math.abs(e.length-s-27)<r+2)limit=Math.max(limit,7.5);
          if(!G.land(x,z)&&!approachZone(x,z,r)&&Math.abs(s-12-Math.round((s-12)/270)*270)<r+52)limit=Math.max(limit,30);
        }
      }
      return limit;
    }
    return {refresh,floor,flooded,chart,frame,dispose,skyline,daylight};
  }
  return {earthScenery,uplands,seaMaterial};
})());
