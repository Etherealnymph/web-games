'use strict';
// The 3D blocks, walkable polygons, water masks and large-scale map share
// Mini World's native street renderer. Only the central monuments use bespoke geometry.
Object.assign(SB,(()=>{
  const {T}=SB;
  // Do not extrude another building over a custom pavilion or tower.
  const courts={
    GIG:[74,60],FCO:[198,166],ATH:[82,55],
    BER:[37,78],YYZ:[64,62],SEA:[48,45],DEL:[65,40],
    CPT:[343,261],SVO:[92,85],KUL:[280,146],LAX:[190,60],
    SIN:[112,83],HNL:[277,216],DXB:[189,180],SYD:[132,205],CDG:[145,145],
    LHR:[9,10],SHARD:[127,123],JFK:[115,110],LGA:[128,130],WTC:[138,135],
    TFU:[73,74],CTU:[152,123],PEARL:[140,131],CAN:[99,100],
    PAGODA:[34,32],POTALA:[345,149],TAJ:[121,127],
    LIBERTY:[51,51],SANDS:[228,118]
  };
  const places={
    IST:[[0,-21.5,73,120]],
    CAI:[...SB.pyramids.map(([x,z,r])=>[x,z,r*2+7,r*2+7]),[385,432,81,28]],
    AMS:SB.mills.map(([x,z])=>[x+1,z,29,24]),
    MLE:[[-111,29,29,6]],
    PEK:[[0,0,257,63],[0,44,10,52]],
    BELL:[[0,0,21,20],[-33,51,54,99]],
    PVG:[[0,0,121,121],[43,-191,109,102],[198,-130,120,98]],
    EWR:[[0,0,122,115],[309,174,88,88]],
    PARK:[[-107,-62,303,189]],
    LAKE:[[465,402,47,44],[-184,-417,39,24],[-124,-1231,27,23]],
    HKG:[[-1093,-1497,90,91],[-1192,523,83,79]]
  };
  function plans(p){
    if(p.survey)return p.survey;
    const code=p.monument.key;
    const sand=['CAI','CPT','DXB'].includes(code);
    return p.survey={origin:[0,0],reserved:places[code]||[[0,0,...courts[code]]],
      features:SB.surroundings[code],color:code==='CPT'?'#899362':sand?'#d3b588':'#83a76e'};
  }
  // Native wall UVs are in metres. Add floors, transoms, shopfronts and
  // independent evening lights in one pass, also on distant streamed blocks.
  function facades(map){
    const mat=map.sceneryMaterial;
    const dark=map.dusk={value:0};
    mat.customProgramCacheKey=()=>'urban-glass';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.dusk=dark;
      shader.vertexShader='varying vec3 shop;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        shop=vec3(uv.x,uv.y,dot(color.rgb,vec3(.34,.21,.45)));`);
      shader.fragmentShader='varying vec3 shop; uniform float dusk;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 luminous=vec3(0.);
        if(shop.y>0.){
          float tone=fract(shop.z*31.7);
          float modern=step(.53,tone);
          float door=1.-step(4.25,shop.y);
          vec2 span=vec2(mix(3.47,2.68,modern),mix(3.44,3.95,modern));
          vec2 uv=vec2(shop.x/span.x,mix((shop.y-4.25)/span.y,shop.y/4.25,door));
          vec2 cell=abs(fract(uv)-.5);
          vec2 aa=max(vec2(.002),fwidth(uv)*.42);
          float sharp=1.-smoothstep(.07,.84,aa.x+aa.y);
          float glitter=fract(52.982*fract(dot(floor(uv),vec2(.06714,.00584))+tone));
          vec2 halfPane=mix(vec2(.332,.302),vec2(.464,.394),modern);
          halfPane=mix(halfPane,vec2(.433,.378),door);
          vec2 frame=1.-smoothstep(halfPane-aa,halfPane+aa,cell);
          float pane=frame.x*frame.y;
          float split=smoothstep(.011-aa.x,.019+aa.x,cell.x);
          float mullion=(1.-split)*sharp;
          float lip=smoothstep(.443-aa.y,.484+aa.y,cell.y);
          float sill=smoothstep(.257-aa.y,.271+aa.y,cell.y);
          float bright=smoothstep(1.,47.,shop.y);
          vec3 glass=mix(vec3(.024,.072,.104),vec3(.117,.251,.31),bright+.28*modern);
          glass+=vec3(.014,.029,.035)*sin(.078*shop.x+.131*shop.y);
          glass*=.88+(.09+.29*sharp)*glitter;
          glass=mix(glass,vec3(.21,.24,.25),sill*.33);
          vec3 facade=diffuseColor.rgb;
          facade=mix(facade,facade*vec3(.63,.697,.709),modern);
          facade=mix(facade,vec3(.135,.125,.106),door*.61);
          facade*=.855-.31*lip*sharp+.095*sharp;
          float ledge=1.-smoothstep(.025,.143,abs(shop.y-4.25));
          vec3 edge=mix(vec3(.16,.135,.093),vec3(.24,.324,.343),tone);
          diffuseColor.rgb=mix(facade,glass,pane*(.53+.47*sharp));
          diffuseColor.rgb=mix(diffuseColor.rgb,edge,(mullion*pane*.7+ledge)*sharp);
          float light=smoothstep(.773-.37*door,.796-.37*door,glitter);
          vec3 warm=mix(vec3(.98,.57,.24),vec3(.68,.846,1.),step(.917,glitter));
          luminous=warm*dusk*pane*mix(.111,light,sharp)*(.82-.57*mullion)*(.89-.46*sill);
        }`).replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          totalEmissiveRadiance+=luminous;`);
    };
  }
  function district(p){
    const map=SB.survey(p,plans(p));
    const code=p.monument.key;
    if(p.viaduct&&!map.viaduct){
      map.viaduct=p.viaduct;
      for(const f of map.houses)if(p.viaduct.near(f.x,f.z,Math.hypot(f.w,f.d)*.5))f.hidden=true;
    }
    if((code==='SYD'||code==='PARK')&&!map.channel){
      const harbour=code==='SYD';
      map.channel=map.features.filter(f=>f.kind==='water'&&
        SB.MiniSurvey.contains(f,harbour?-470:285.5,harbour?-531:890.75,0));
      if(harbour)for(const f of map.houses){
        // Replace the two flat extrusions of the pylons with the real arch.
        if(f.h===89&&SB.harbourDeck(f.x,f.z,8))f.hidden=true;
        if(Math.abs(f.x+255)<5&&Math.abs(f.z+1058)<5&&f.h<=5)f.hidden=true;
      }
    }
    if(code==='CAI'&&!map.antique){
      // Native polygons in the funerary district include rows of mastabas.
      // Keep their footprints but give them low limestone walls, without
      // the shopfronts and bright windows of neighbouring Cairo.
      map.antique=true;
      for(const f of map.houses)if(!f.hidden&&f.x<585&&f.z>-340&&f.z<840)
        f.h=Math.min(f.h,Math.min(f.w,f.d)*.23+1.52,7.7);
      const mat=map.sceneryMaterial;
      mat.customProgramCacheKey=()=>'plateau-stone';
      mat.onBeforeCompile=shader=>{
        const varying='varying vec4 stone;\n';
        shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          stone=vec4(uv.x,position.y,abs(normal.y),color.r);`);
        shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 block=stone.xy/vec2(1.65,.719);
          block.x+=.5*mod(floor(block.y),2.);
          vec2 aa=max(vec2(.001),fwidth(block));
          vec2 seam=smoothstep(vec2(0.),vec2(.034)+aa*.42,abs(fract(block)-.5));
          float grain=fract(13.21*stone.w+dot(floor(block),vec2(.461,.597)));
          float sharp=(1.-smoothstep(.08,.67,aa.x+aa.y))*(1.-stone.z);
          diffuseColor.rgb=vec3(.634,.413,.203)*(.778+.36*stone.w+.119*stone.z+
            ((grain-.5)*.169-.32*(1.-seam.x*seam.y))*sharp);`);
      };
    }
    if(!map.antique&&['PARK','LAKE','PEK','PAGODA'].includes(p.monument.key)){
      map.antique=true;
      // Preserve the source eaves and wall colours. The timber screens,
      // plinth and parallel rows of roof tiles need no extra geometry.
      const mat=map.sceneryMaterial;
      mat.customProgramCacheKey=()=>'garden-lattice';
      mat.onBeforeCompile=shader=>{
        const varying='varying vec3 garden; varying vec2 roof;\n';
        shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          garden=vec3(uv.x,position.y-3.,abs(normal.y));roof=position.xz;`);
        shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 pane=abs(fract((garden.xy-vec2(.0,.57))/vec2(3.75,3.61))-.5);
          vec2 aa=max(fwidth(garden.xy),vec2(.002));
          vec2 inset=1.-smoothstep(vec2(.35,.312)-aa*.18,vec2(.35,.312)+aa*.18,pane);
          float detail=1.-smoothstep(.28,2.,aa.x+aa.y);
          if(garden.z<.1){
            vec2 frame=abs(fract(garden.xy*vec2(2.15,1.81))-.5);
            float slats=1.-smoothstep(.39,.49,max(frame.x,frame.y));
            vec3 glass=mix(vec3(.216,.076,.038),vec3(.033,.082,.09),slats);
            diffuseColor.rgb=mix(diffuseColor.rgb,glass,inset.x*inset.y*(.54+.45*detail));
            float beam=smoothstep(.41,.48,pane.y);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.088,.194,.174),beam*.81);
            diffuseColor.rgb=mix(vec3(.412,.376,.307),diffuseColor.rgb,smoothstep(.46,.61,garden.y));
          }else{
            float wave=sin(roof.x*23.)*.48+cos(roof.y*23.)*.48;
            diffuseColor.rgb*=.75+.22*wave*detail;
          }`);
      };
    }
    if(!map.antique&&!map.dusk)facades(map);
    return map;
  }
  // The far mesh is normally decimated to 352 m cells. A vertex outside
  // a railway reservation can still pull an entire triangle over the line.
  // Keep the original 88 m grid across each corridor and lower all four
  // corners of any cell it touches (diagonal 124.5 m plus the deck width).
  // Only the distant mesh is affected, never the surveyed walking heights.
  function passes(p){
    const dist2=new Float32Array(129*129).fill(Infinity);
    const columns=new Uint8Array(129),rows=new Uint8Array(129);
    const radius=820,extent=5632+radius;
    function clear(a,b){
      const u=a.x-p.x,v=a.z-p.z,x=b.x-p.x,z=b.z-p.z;
      if(Math.min(u,x)>extent||Math.max(u,x)<-extent||Math.min(v,z)>extent||Math.max(v,z)<-extent)return;
      const low=(a,b)=>Math.max(0,64+Math.ceil((Math.min(a,b)-radius)/88));
      const high=(a,b)=>Math.min(128,64+Math.floor((Math.max(a,b)+radius)/88));
      const x0=low(u,x),x1=high(u,x),z0=low(v,z),z1=high(v,z);
      const dx=x-u,dz=z-v,inv=1/Math.max(.001,dx*dx+dz*dz);
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
        const k=j*129+i;
        if(dist2[k]<134*134)continue;
        const A=(i-64)*88-u,B=(j-64)*88-v,t=Math.min(1,Math.max(0,(A*dx+B*dz)*inv));
        const d=(A-dx*t)**2+(B-dz*t)**2;
        if(d<dist2[k])dist2[k]=d;
        if(d<147*147)columns[i]=rows[j]=1;
      }
    }
    for(const {line} of SB.railNetwork().near(p.x,p.z,8800)){
      for(let i=1;i<line.points.length;i++)clear(line.points[i-1],line.points[i]);
    }
    for(const edge of SB.earthRoads().nearby(p.x,p.z,8800))clear(edge.a,edge.b);
    return {columns,rows,dist2};
  }
  // Mapzen samples share Mini World's projection and Terrarium decoder. Keep
  // the ridgelines in their true compass directions. A second, finer ground
  // surface below handles near-field heights and tyre contact in the parks.
  function hills(p,scene){
    const key=p.monument.key,blob=SB.hills?.[key];
    if(!blob)return;
    const field=SB.unzipSurvey(blob),v=new DataView(field.buffer,field.byteOffset,field.byteLength);
    const h=new Float32Array(129*129),c=new T.Color(),colors=[];
    const floor={LAKE:11,PARK:50,PEK:585,HKG:22,CAI:64,GIG:161,CPT:301,LAX:159,HNL:16,POTALA:3653}[key];
    const dry=['POTALA','CAI','LAX'].includes(key);
    const geom=new T.PlaneGeometry(11264,11264,128,128).rotateX(-Math.PI/2);
    const pos=geom.attributes.position;
    for(let j=0,a=0;j<h.length;j++){
      a+=v.getInt16(j*2,true);
      h[j]=Math.max(0,(key==='GIG'?Math.min(a,780):a)-floor);
    }
    const pass=passes(p);
    const tint=new T.Color(dry?0x9b7d59:0x3d6955),stone=new T.Color(dry?0xc3aa84:0x69766d);
    for(let i=0;i<h.length;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      const gap=Math.max(Math.abs(x)-p.rx,z-p.south,-p.north-z);
      const raw=h[i]*T.MathUtils.smoothstep(gap,0,460);
      const height=raw*T.MathUtils.smoothstep(Math.sqrt(pass.dist2[i]),134,Math.min(820,370+raw*1.8));
      pos.setY(i,height-6.5);
      c.copy(tint).lerp(stone,T.MathUtils.smoothstep(height,74,450));
      colors.push(c.r,c.g,c.b);
    }
    geom.computeVertexNormals();geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    // Keep the measured profile and its full-resolution normals. Coarsen
    // only the displayed skyline beyond the district edge, where cells
    // cover a small angle. Independent column/row lists avoid open seams.
    const axis=(radius,precise)=>{
      const edges=[];
      for(let i=0;i<=128;i++){
        const gap=Math.abs(i-64)*88-radius;
        const step=gap<570?1:gap<(config.quality==='high'?1920:1220)?2:4;
        if(precise[i]||i%step===0)edges.push(i);
      }
      return edges;
    };
    const xs=axis(p.rx,pass.columns),zs=axis(Math.max(p.north,p.south),pass.rows),faces=[];
    for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
      const a=zs[j-1]*129+xs[i-1],b=zs[j]*129+xs[i-1],d=xs[i]-xs[i-1];
      if(Math.max(pos.getY(a),pos.getY(b),pos.getY(a+d),pos.getY(b+d))<=-6.49)continue;
      faces.push(a,b,a+d,b,b+d,a+d);
    }
    geom.setIndex(faces);
    const mat=new T.ShaderMaterial({
      vertexColors:true,side:T.DoubleSide,
      uniforms:{haze:{value:new T.Color()},light:{value:new T.Vector3()},night:{value:0}},
      vertexShader:`varying vec3 tint;varying float d;uniform vec3 light;uniform float night;
        void main(){
          vec4 pt=modelMatrix*vec4(position,1.);
          d=distance(pt.xz,cameraPosition.xz);
          pt.y=(pt.y+7.)*smoothstep(365.,805.,d)-7.;
          float slope=.77+.76*max(0.,dot(normal,light));
          tint=color*slope*(1.-.88*night);
          gl_Position=projectionMatrix*viewMatrix*pt;
          gl_Position.z=min(gl_Position.z,gl_Position.w*.999999);
        }`,
      fragmentShader:`varying vec3 tint;varying float d;uniform vec3 haze;
        void main(){
          float f=smoothstep(240.,5500.,d);
          gl_FragColor=vec4(mix(sqrt(tint),haze,.19+.81*f),1.);
        }`
    });
    const mesh=new T.Mesh(geom,mat);
    mesh.name='山际线 · '+key;mesh.userData.cloud=true;mesh.frustumCulled=false;
    mesh.onBeforeRender=(renderer,sky)=>{
      const {hour,night,elevation}=SB.solar;
      mat.uniforms.night.value=night;
      mat.uniforms.haze.value.copy(sky.fog?.color||c);
      mat.uniforms.light.value.set(Math.sin(hour*Math.PI/12),elevation,.54).normalize();
    };
    scene.add(mesh);
    return (x,z)=>{
      const u=x/88+64,v=z/88+64,i=Math.floor(u),j=Math.floor(v),k=i+129*j;
      return (h[k]*(1+i-u)+h[k+1]*(u-i))*(1+j-v)+(h[k+129]*(1+i-u)+h[k+130]*(u-i))*(v-j);
    };
  }
  // Mapzen relief within the approach walks. Heights are local to the car
  // park. A soft limit keeps the summit ridge traversable on foot.
  const ridges={
    // Lower contour relative to the distant relief floor, vertical scale,
    // maximum footpath grade and a reference for the vegetation tint.
    CPT:[385,.22,.38,53],HNL:[12,.42,.35,48],
    LAX:[175,.31,.34,34],GIG:[142,.168,.39,37],PEK:[24,.24,.216,10]
  };
  const elevation=(x,z)=>Math.sin(x*.082+Math.cos(z*.039))*Math.sin(z*.066)+.41*Math.cos(x*.204-z*.14);
  function tintRidge(geo,key,field){
    const colors=[],normal=geo.attributes.normal,pos=geo.attributes.position;
    const rock=key==='CPT',dry=key==='LAX'||key==='HNL';
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),h=pos.getY(i);
      const hue=elevation(x,z),stone=T.MathUtils.smoothstep(1-normal.getY(i)+hue*.012,.026,.077);
      const a=T.MathUtils.smoothstep(h,0,5),shade=.67+.13*hue;
      const b=T.MathUtils.smoothstep(h,field[3]*.6,field[3]*1.2);
      const r=(dry?1.7:.68)*shade+stone*(rock?.56:.82)+b*.36;
      const g=(dry?1.14:.87)*shade+stone*.22+b*.12;
      const l=.78*shade+stone*(rock?.76:.52)+b*.19;
      colors.push(1+a*(r-1),1+a*(g-1),1+a*(l-1));
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  }
  function gardenGround(p,map,sample){
    const width=p.rx*2,depth=p.north+p.south;
    if(p.inset){
      // Omit the Westminster square from the continuous London plane. The
      // inset keeps its own high-resolution pavement and four street corners.
      const q=p.inset,x=q.x-p.x,z=q.z-p.z,center=(p.south-p.north)*.5;
      const us=[-p.rx,x-q.rx,x+q.rx,p.rx],vs=[-p.north,z-q.north,z+q.south,p.south];
      const a=[],uv=[],indices=[];
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        a.push(us[i],0,vs[j]-center);uv.push(.5+us[i]/width,1-(vs[j]+p.north)/depth);
        if(i>0&&j>0&&!(i===2&&j===2)){
          const k=4*j+i;indices.push(k-5,k-1,k-4,k-1,k,k-4);
        }
      }
      const grid=new T.BufferGeometry();
      grid.setAttribute('position',new T.Float32BufferAttribute(a,3));
      grid.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      grid.setIndex(indices);grid.computeVertexNormals();return grid;
    }
    const key=p.monument.key,field=ridges[key];
    if(!sample||!field&&key!=='PARK'&&key!=='LAKE')return new T.PlaneGeometry(width,depth).rotateX(-Math.PI/2);
    const pitch=field?(key==='PEK'?7:9):30,grade=field?field[2]:.117;
    const m=Math.ceil(width/pitch),n=Math.ceil(depth/pitch),stride=m+1;
    const dx=width/m,dz=depth/n,margin=pitch*1.1;
    const geo=new T.PlaneGeometry(width,depth,m,n).rotateX(-Math.PI/2);
    const pos=geo.attributes.position,heights=new Float32Array(pos.count);
    const zero=new Uint8Array(pos.count),lanes=p.accessLanes??=SB.sightLanes(p);
    // Hold every vertex touching a quay, road, footprint or shoreline at grade.
    // Water triangles are checked against the original vectors, not a raster.
    function protect(x,z,w,d){
      const i0=Math.max(0,Math.floor((x-w/2+p.rx)/dx)),i1=Math.min(m,Math.ceil((x+w/2+p.rx)/dx));
      const j0=Math.max(0,Math.floor((z-d/2+p.north)/dz)),j1=Math.min(n,Math.ceil((z+d/2+p.north)/dz));
      for(let j=j0;j<=j1;j++)zero.fill(1,stride*j+i0,stride*j+i1+1);
    }
    if(p.viaduct)for(const {x,z,dx,dz,length} of p.viaduct.spans){
      for(let k=0;k<=length+pitch;k+=pitch)protect(x+dx*k,z+dz*k,19,19);
    }
    if(!field)for(const f of map.houses)protect(f.x,f.z,f.w+5,f.d+5);
    if(!field)for(const [x,z,w,d] of map.reserved)protect(x,z,w+60,d+60);
    const keep=field?['water','stream']:['water','stream','rail','avenue','street'];
    for(const f of map.features)if(keep.includes(f.kind)){
      for(const ring of f.rings)for(let i=2;i<ring.length;i+=2){
        const x=ring[i-2],z=ring[i-1],u=ring[i]-x,v=ring[i+1]-z;
        const steps=Math.max(1,Math.ceil(Math.hypot(u,v)/pitch));
        for(let k=0;k<=steps;k++)protect(x+u*k/steps,z+v*k/steps,pitch+9,pitch+9);
      }
    }
    for(let j=1;j<n;j++)for(let i=1;i<m;i++){
      const k=j*stride+i;
      if(zero[k])continue;
      const x=i*dx-p.rx,z=j*dz-p.north;
      if(SB.onLane(lanes,x,z,margin+(field?8.6:14))||SB.onLanding(p,x,z,margin)||map.water(x,z))continue;
      if(field){
        // Evaluate the same measured samples as the skyline and taper to
        // level edges on all four sides, including dirt roads into a site.
        const ridge=Math.max(0,(sample(x,z)-field[0])*field[1]+elevation(x,z)*2.9);
        heights[k]=ridge*T.MathUtils.smoothstep(Math.min(p.rx-Math.abs(x),p.south-z,p.north+z),pitch,pitch+73);
      }else heights[k]=Math.max(0,sample(x,z)-3);
    }
    for(let k=stride+1;k<heights.length;k++)
      heights[k]=Math.min(heights[k],heights[k-stride]+grade*dz,heights[k-1]+grade*dx);
    for(let k=heights.length-stride-2;k>=0;k--){
      heights[k]=Math.min(heights[k],heights[k+stride]+grade*dz,heights[k+1]+grade*dx);
      pos.setY(k,heights[k]);
    }
    // Smooth sharp boundaries around the protected roads. Never raise
    // an excluded vertex or exceed the grade from the two clipping passes.
    if(field)for(let j=0;j<2;j++){
      const src=heights.slice();
      for(let k=stride+1;k<pos.count-stride-1;k++)if(src[k]>.001){
        heights[k]=Math.min(src[k],(src[k]*2+src[k-1]+src[k+1]+src[k-stride]+src[k+stride])/6);
        pos.setY(k,heights[k]);
      }
    }
    geo.computeVertexNormals();
    if(field){
      tintRidge(geo,key,field);
      map.ridge=true;
    }
    map.gradeAt=(x,z)=>{
      const u=SB.clamp((x+p.rx)/dx,0,m-.00001),v=SB.clamp((z+p.north)/dz,0,n-.00001);
      const i=Math.floor(u),j=Math.floor(v),k=i+stride*j,fx=u-i,fz=v-j;
      const a=heights[k],b=heights[k+1],c=heights[k+stride],d=heights[k+stride+1];
      return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);
    };
    if(field)for(const f of map.houses){
      if(f.hidden)continue;
      // Follow the hillside underneath the whole foundation. Raising only
      // the centre leaves the downhill edge of a chalet hanging in the air.
      let lo=Infinity,hi=0;
      for(const a of f.rings)for(let i=0;i<a.length;i+=2){
        const h=map.gradeAt(a[i],a[i+1]);lo=Math.min(lo,h);hi=Math.max(hi,h);
      }
      f.originalHeight??=f.h;
      f.y=3+lo;f.h=f.originalHeight+hi-lo;
    }
    return geo;
  }
  // Reuse the same vectors for the overview and a small movable texture
  // under the player. No extra surface polygons, shoreline gaps or seams.
  function roadTexture(p,map,canvas,scale,x,z){
    const c=canvas.getContext('2d',{alpha:false}),w=canvas.width,h=canvas.height;
    c.fillStyle=map.baseColor;c.fillRect(0,0,w,h);
    map.draw(c,map.features,scale,x*scale,z*scale,w,h,false);
    if(SB.trails?.[p.monument.key]){
      c.save();c.translate(x*scale,z*scale);c.scale(scale,scale);
      SB.trailPlan(c,p.monument.key,scale);c.restore();
    }
    if(map.channel){
      // The 2D atlas shows a crossing. Water is still visible below it in 3D.
      const harbour=p.monument.key==='SYD';
      c.save();c.translate(x*scale,z*scale);c.scale(scale,scale);
      if(harbour){c.translate(-469.625,-531.25);c.rotate(-1.011);}
      else{c.translate(285.5,890.75);c.rotate(Math.atan2(50.5,162));}
      c.beginPath();
      if(harbour)c.rect(-283,-40,566,80);else c.rect(-84.9,-7,169.8,14);
      c.clip();c.resetTransform();
      map.draw(c,map.channel,scale,x*scale,z*scale,w,h,false);
      c.restore();
    }
  }
  function closeStreets(p,map,material){
    if(config.quality==='low')return;
    const tile=document.createElement('canvas'),w=224;
    tile.width=tile.height=config.quality==='high'?1024:640;
    const near=new T.CanvasTexture(tile),center=new T.Vector2();
    near.colorSpace=T.SRGBColorSpace;near.anisotropy=4;
    const ocean=material.onBeforeCompile;
    material.customProgramCacheKey=()=>'district-pavement';
    material.onBeforeCompile=shader=>{
      ocean(shader);
      shader.fragmentShader='uniform sampler2D pavement;uniform vec2 blockOrigin;\n'+
        shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 street=(seaPos-blockOrigin)/${w}.;
          vec2 streetUV=street*vec2(1.,-1.)+.5;
          float hi=1.-smoothstep(.394,.50,max(abs(street.x),abs(street.y)));
          vec4 ground=texture2D(map,vMapUv);
          if(hi>.001)ground=mix(ground,texture2D(pavement,streetUV),hi);
          diffuseColor*=ground;`);
      shader.uniforms.blockOrigin={value:center};shader.uniforms.pavement={value:near};
    };
    material.addEventListener('dispose',()=>{near.dispose();tile.width=tile.height=1;});
    let u=Infinity,v=Infinity,next=0;
    return (x,z)=>{
      if(Math.max(Math.abs(x-u),Math.abs(z-v))<46||performance.now()<next)return;
      u=Math.round(x/8)*8;v=Math.round(z/8)*8;next=performance.now()+125;
      roadTexture(p,map,tile,tile.width/w,w*.5-u,w*.5-v);
      center.set(u,v-(p.south-p.north)*.5);
      near.needsUpdate=true;
    };
  }
  function paintWalks(p,scene,map){
    const w=p.rx*2,d=p.south+p.north;
    const max=config.quality==='low'?1024:config.quality==='high'?2048:1536;
    const scale=Math.min(max/Math.max(w,d),1.5);
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(d*scale);
    roadTexture(p,map,canvas,scale,p.rx,p.north);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const mat=SB.seaMaterial(0xffffff);
    mat.map=tex;
    const sample=hills(p,scene);
    const floor=new T.Mesh(gardenGround(p,map,sample),mat);
    mat.vertexColors=!!floor.geometry.attributes.color;
    floor.position.set(0,-.026,(p.south-p.north)*.5);
    scene.add(floor);
    const stream=SB.streetTiles(p,map,scene),details=closeStreets(p,map,mat);
    if(details)details(...p.entry);
    return (x,z)=>{
      if(map.dusk)map.dusk.value=SB.solar.night;
      stream(x,z);details?.(x,z);
    };
  }
  function planWalks(c,p,k){
    SB.cityPlan(c,p,k,plans(p));
  }
  function lanes(p){
    const [a,r]=p.entry,paths=[[a,r,a,p.south]];
    for(const v of p.spots.slice(1)){
      const x=v.x-p.x,z=v.z-p.z;
      paths.push([a,r,x,r]);
      if(z!==r)paths.push([x,r,x,z]);
    }
    if(p.monument.key==='LHR')paths.push([19,92,19,60]);
    if(['CDG','DXB','KUL'].includes(p.monument.key)){
      const q=p.roadStops[0],x=q.x-p.x;
      paths.push([x,r,x,q.z-p.z]);
    }
    if(p.outer)paths.push([72,SB.londonBridge.z(-468)-296,72,23]);
    return paths;
  }
  function onLane(streets,x,z,extra=0){
    return streets.some(([a,b,c,d])=>x>=Math.min(a,c)-extra&&x<=Math.max(a,c)+extra&&
      z>=Math.min(b,d)-extra&&z<=Math.max(b,d)+extra);
  }
  // A map tap may land on a kerb, an adjacent lot or the water. Project
  // it onto the nearest visible street centre line within the tap radius.
  function streetPoint(p,hit,radius){
    const x=hit.x-p.x,z=hit.z-p.z;
    if(p.span){
      if(Math.abs(x)>12+radius)return;
      return {x:p.x,z:hit.z,site:p,street:true,name:p.name+' · 桥面'};
    }
    const map=district(p),cuts=SB.MiniSurvey.key,cell=v=>Math.floor(v/256);
    let best=Infinity,point;
    function candidate(u,v,w,title){
      const d=(x-u)**2+(z-v)**2;
      if(d<(radius+w)**2&&d<best){
        best=d;point={x:p.x+u,z:p.z+v,name:title||p.name+' · 街道',site:p,street:true,note:'沿街道前往 · 车辆停在可通行处'};
      }
    }
    function segment(a,b,c,d,w){
      const u=c-a,v=d-b,k=SB.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);
      candidate(a+u*k,b+v*k,w);
    }
    if(p.monument.key==='SYD'){
      const quay=SB.quayRoad(x,z,radius);
      if(quay){
        candidate(quay.x,quay.z,5,'环形码头 · 过桥公路');
        if(point)return point;
      }
      const b=SB.harbourDeck(x,z,radius);
      if(b&&Math.abs(b.v)<22+radius){
        const a=SB.harbourPoint(b.s,b.v<0?-4:4);
        candidate(a.x,a.z,22,'悉尼海港大桥');
        if(point)return point;
      }
    }
    for(const [a,b,c,d] of p.accessLanes??=lanes(p))segment(a,b,c,d,4.5);
    const room=radius+13;
    for(let i=cell(x-room);i<=cell(x+room);i++)for(let j=cell(z-room);j<=cell(z+room);j++){
      const features=map.tiles.get(cuts(i,j));
      if(!features)continue;
      for(const f of features){
        if(f.kind!=='avenue'&&f.kind!=='street'&&f.kind!=='lane')continue;
        if(x+room<f.x0||x-room>f.x1||z+room<f.z0||z-room>f.z1)continue;
        for(const ring of f.rings)for(let k=2;k<ring.length;k+=2)
          segment(ring[k-2],ring[k-1],ring[k],ring[k+1],SB.MiniSurvey.widths[f.kind]*.5);
      }
    }
    if(point&&!waterAt(p,point.x-p.x,point.z-p.z))return point;
  }
  function waterAt(p,x,z,under=false){
    if(p.span)return SB.spanWater(x,z,true);
    if(Math.abs(x)>p.rx-5||z>p.south-5||z<5-p.north)return false;
    if(p.inset||p.outer){
      // OSM's painted avenue is wider than the bridge in places. The
      // passage underneath continues all the way to open water.
      const bridge=SB.londonBridge.at(p,x,z,under?7:0);
      if(bridge)return under&&bridge.water;
    }
    if(p.monument.key==='MLE'){
      if(SB.reefWalk(x,z))return false;
      if(under&&z>193&&z<242&&Math.abs(x)<10)return true;
    }
    if(p.monument.key==='AMS'&&SB.mills.some(([u,v])=>Math.abs(v-z)<2.3&&x>u+11&&x<u+25))return false;
    if(p.monument.key==='LHR'&&SB.eyeFloor(x,z)!==undefined)return false;
    if(p.monument.key==='PARK'){
      const bridge=SB.stoneBridge(x,z);
      if(bridge)return under&&bridge.water;
    }
    if(p.monument.key==='SYD'){
      const q=SB.harbourDeck(x,z,4);
      if(q&&Math.abs(q.s)<276){
        if(!under&&Math.abs(q.v)<=22)return false;
        if(Math.abs(Math.abs(q.s)-251.5)<7.5&&Math.abs(q.v)<23)return false;
        return district(p).channel.some(f=>SB.MiniSurvey.contains(f,x,z,0));
      }
    }
    if(SB.onLanding(p,x,z))return false;
    if(onLane(p.accessLanes??=lanes(p),x,z,8.5))return false;
    if(p.monument.key==='LAKE'&&SB.lakeBeacons.some(([a,b])=>(x-a)**2+(z-b)**2<3.7))return false;
    return district(p).water(x,z);
  }
  // Instance the original Mini World streetside pieces. Thin neighbourhood
  // batches out of view cost no triangles, and posts use the visible footprints.
  function furniture(scene,solid,map){
    const byName=new Map();
    function place(name,x,z,scale=1,yaw=0){
      if(map.viaduct?.near(x,z,3*scale))return;
      let items=byName.get(name);
      if(!items)byName.set(name,items=[]);
      items.push([x,z,scale,yaw]);
      const size={canopy:.5,pine:.52,bicycle:1.72,planter:.46,pole:.34,bench:1.76}[name];
      if(size)solid(x,z,size*scale,size*scale);
    }
    function finish(grove=[]){
      const medium=[];
      // Keep long, narrow waterfronts in spatial buckets so trees
      // across a kilometre of open water are still frustum culled.
      if(grove.length||map.channel||map.ridge){
        for(const name of ['canopy','pine']){
          for(const [x,z,s,a] of byName.get(name)||[])medium.push({x,z,s,a,name,y:.013+(map.gradeAt?.(x,z)||0)});
          byName.delete(name);
        }
      }
      const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),t=new T.Matrix4(),turn=new T.Matrix4();
      for(const [name,items] of byName){
        const geom=SB.unpackSurvey(SB.streetModels[name]),parts=new Map();
        for(const item of items){
          const key=Math.floor(item[0]/512)*128+Math.floor(item[1]/512);
          let bucket=parts.get(key);
          if(!bucket)parts.set(key,bucket=[]);
          bucket.push(item);
        }
        for(const bucket of parts.values()){
          const m=new T.InstancedMesh(geom,mat,bucket.length);
          let i=0;
          for(const [x,z,s,a] of bucket){
            t.makeScale(s,s,s).multiply(turn.makeRotationY(a));
            t.setPosition(x,.013+(map?.gradeAt?.(x,z)||0),z);m.setMatrixAt(i++,t);
          }
          m.name='街景 · '+name;m.castShadow=m.receiveShadow=true;
          scene.add(m);
        }
      }
      byName.clear();
      return canopyStream(scene,map,grove,medium);
    }
    return {place,finish};
  }
  function obstacles(){
    const table=new Map(),key=(x,z)=>x*65536+z;
    function solid(x,z,w,d){
      const a={x,z,w:w/2,d:d/2};
      for(let i=Math.floor((x-a.w)/32);i<=Math.floor((x+a.w)/32);i++)
        for(let j=Math.floor((z-a.d)/32);j<=Math.floor((z+a.d)/32);j++){
          const k=key(i,j);
          if(!table.has(k))table.set(k,[]);
          table.get(k).push(a);
        }
    }
    function blocked(x,z,r){
      for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++)
        for(let j=Math.floor((z-r)/32);j<=Math.floor((z+r)/32);j++){
          const rows=table.get(key(i,j));
          if(rows)for(const a of rows)if(Math.abs(x-a.x)<a.w+r&&Math.abs(z-a.z)<a.d+r)return true;
        }
      return false;
    }
    return {solid,blocked,table};
  }
  function avenues(p,map,trees,planted,nearRoad,rng){
    const {key}=p.monument;
    const garden=['PARK','LAKE','TAJ','PAGODA','PEK'].includes(key);
    const urban=['CDG','BER','FCO','PVG','JFK','EWR','SYD','CTU','TFU','CAN','WTC','LHR','BELL','KUL','HKG','SVO'].includes(key);
    if(!garden&&!urban)return;
    const max=garden?1180:460;
    let n=0;
    function plant(name,x,z,s,a){
      if(Math.abs(x)>p.rx-8||z<8-p.north||z>p.south-8||nearRoad(x,z,10)||planted(x,z,2.34))return;
      if(key==='SYD'&&Math.abs(x)<69&&Math.abs(z)<120)return;
      trees.place(name,x,z,s,a);n++;
    }
    const paths=map.features.filter(f=>['park','path','street','avenue','lane'].includes(f.kind));
    const [cx,cz]=p.entry;
    paths.sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz));
    for(const f of paths){
      const park=f.kind==='park',walk=f.kind==='path';
      const space=park?14:walk?23:31;
      const width=park?3.2:walk?4.1:f.kind==='avenue'?10:f.kind==='lane'?6:7.5;
      for(const row of f.rings){
        for(let i=2;i<row.length;i+=2){
          const x=row[i-2],z=row[i-1],dx=row[i]-x,dz=row[i+1]-z,d=Math.hypot(dx,dz);
          if(d<5)continue;
          const yaw=Math.atan2(-dz,dx);
          for(let j=4+rng()*4;j<d;j+=space){
            const sign=rng()<.5?1:-1;
            const u=x+(dx*j-dz*sign*width)/d,v=z+(dz*j+dx*sign*width)/d;
            const prop=rng(),name=park||prop<.72?garden&&rng()<.48?'pine':'canopy':
              prop<.82?'bench':prop<.91?'pole':garden?'planter':'bicycle';
            plant(name,u,v,['pine','canopy'].includes(name)?1+rng()*1.05:1,yaw);
            if(n>=max)return;
          }
        }
      }
    }
  }
  // Mini World's original Luoshen willow has individual hanging leaves.
  // Keep the fine branches nearby and instance the simpler original trees
  // beyond the promenade, without changing trunk collision at the LOD seam.
  function groves(p,map,solid,planted,nearRoad,rng){
    const key=p.monument.key;
    if(key!=='LAKE'&&key!=='PARK')return;
    const items=[],cells=new Set();
    function plant(x,z,name,s){
      if(Math.abs(x)>p.rx-6||z>p.south-6||z<6-p.north||nearRoad(x,z,11)||planted(x,z,2.17))return;
      const a=Math.floor(x/5)*4096+Math.floor(z/5);
      if(cells.has(a))return;
      cells.add(a);
      if(key==='PARK'&&x>-256&&x<46&&z<-7&&z>-158)return;
      solid(x,z,s*.31,s*.31);
      items.push({x,z,s,y:map.gradeAt?.(x,z)||0,a:rng()*6.28,name});
    }
    const shade=SB.sightDock(p);
    for(const k of [-1,1])for(let i=0;i<3;i++){
      const d=14+i*10,t=k*(4.5+i*.78);
      plant(shade.x-p.x-shade.ux*d+shade.uz*t,shade.z-p.z-shade.uz*d-shade.ux*t,'willow',2.8);
    }
    for(const f of map.features)if(f.kind==='water'){
      for(const row of f.rings){
        let next=2+rng()*15;
        for(let i=2;i<row.length;i+=2){
          const x=row[i-2],z=row[i-1],u=row[i]-x,v=row[i+1]-z,d=Math.hypot(u,v);
          if(!d)continue;
          while(next<d){
            for(const shift of [6,-6,10,-10]){
              const a=x+(u*next-v*shift)/d,b=z+(v*next+u*shift)/d;
              if(items.length>=390||map.water(a,b))continue;
              const n=items.length;
              plant(a,b,'willow',1.82+rng()*1.26);
              if(n!==items.length)break;
            }
            next+=24+rng()*31;
          }
          next-=d;
        }
      }
    }
    const centers=key==='LAKE'?[[402,454,90,104],[403,344,78,72],[568,363,87,147],
      [-203,-405,97,75],[-411,463,105,85],[-428,280,134,121],[-110,-1248,42,36]]:
      [[-210,54,102,83],[-94,65,121,76],[70,-34,103,148],[-352,-102,102,123],
      [-80,-180,163,86],[126,814,87,62],[398,969,64,47]];
    for(const [u,v,w,h] of centers)for(let j=0;j<80;j++){
      const x=u+(rng()*2-1)*w,z=v+(rng()*2-1)*h;
      plant(x,z,'cypress',1.98+2.11*rng());
    }
    return items;
  }
  // The distant crown is only a handful of pixels wide. Preserve the trunk,
  // silhouette and two tones of foliage without drawing every individual leaf.
  function crown(pine){
    const xyz=[],rgb=[],col=new T.Color();
    function face(a,b,c,color){
      xyz.push(...a,...b,...c);col.set(color);
      for(let i=0;i<3;i++)rgb.push(col.r,col.g,col.b);
    }
    const r=pine?1.45:1.82,h=pine?6.32:5.94;
    const ring=(i,rad,y)=>[rad*Math.cos(i*Math.PI/3),y,rad*Math.sin(i*Math.PI/3)];
    for(let i=0;i<6;i++){
      const a=ring(i,r,pine?2:3.6),b=ring(i+1,r,pine?2:3.6);
      face(a,[.11,h,.02],b,pine?0x27654b:0x488647);
      face(b,[0,pine?1.56:1.74,0],a,pine?0x225a46:0x34683f);
    }
    for(let i=0;i<2;i++)face([-.23*i,0,.23*(1-i)],[.23*i,0,-.23*(1-i)],[0,3.4,0],0x614b33);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();return g;
  }

  function canopyStream(scene,map,items,medium){
    const high=config.quality==='high',low=config.quality==='low';
    const limit=high?12:low?3:7,span=(map.ridge?(high?151:low?76:111):(high?322:low?155:243))**2;
    const range=(low?1060:1560)**2,mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const parts={},near=[],matrix=new T.Matrix4(),scale=new T.Vector3();
    const detailed=items.length>0;
    items.push(...medium);
    // Airspace is independent of the last camera position or detail level.
    map.grove=items;
    if(!items.length)return;
    for(const name of ['willow','cypress','canopy','pine','leaf','fir']){
      const fine=name==='willow'||name==='cypress';
      if(fine&&!detailed)continue;
      const geom=SB.streetModels[name]?SB.unpackSurvey(SB.streetModels[name]):crown(name==='fir');
      const q=new T.InstancedMesh(geom,mat,fine?limit:items.length);
      q.name='树木 · '+name;q.castShadow=name!=='leaf'&&name!=='fir';q.receiveShadow=true;
      q.count=0;q.frustumCulled=false;q.userData.cityShell=true;
      parts[name]=q;scene.add(q);
    }
    const groups=Object.values(parts);
    let ax=Infinity,az=Infinity;
    function add(a,name,s){
      matrix.makeRotationY(a.a).scale(scale.setScalar(s)).setPosition(a.x,a.y,a.z);
      const group=parts[name];group.setMatrixAt(group.count++,matrix);
    }
    return (x,z)=>{
      if(Math.abs(x-ax)+Math.abs(z-az)<12)return;
      ax=x;az=z;near.length=0;
      for(const q of groups)q.count=0;
      for(const a of items){
        const d=(a.x-x)**2+(a.z-z)**2;
        if(d>range)continue;
        const fine=a.name==='willow'||a.name==='cypress';
        if(fine&&d<101**2){a.d=d;near.push(a);continue;}
        const pine=a.name==='pine'||a.name==='cypress';
        const name=d<span?(pine?'pine':'canopy'):(pine?'fir':'leaf');
        add(a,name,fine?a.s*.63:a.s);
      }
      near.sort((a,b)=>a.d-b.d);
      for(let i=0;i<near.length;i++){
        const a=near[i];
        if(i<limit)add(a,a.name,a.s);
        else add(a,a.name==='willow'?'canopy':'pine',a.s*.63);
      }
      for(const q of groups){
        q.visible=q.count>0;
        if(q.visible){
          // Only transfer the live prefix to WebGL when a new cluster appears.
          q.instanceMatrix.clearUpdateRanges();
          q.instanceMatrix.addUpdateRange(0,q.count*16);
          q.instanceMatrix.needsUpdate=true;
        }
      }
    };
  }
  // Try the player's exact position first. If a surveyed building would fill
  // the frame, lift the lens or slide along a short arc. Feet stay where they are.
  function focal(p,i=0){
    const {key,peak}=p.monument;
    let x=0,y=peak*.446,z=0,height=peak;
    if(p.span)return {x,y:113,z:i===2?-640:640,height:230};
    if(key==='PARK')[x,y,z,height]=i===2?[285.5,3.8,890.75,30]:[-107,36,-62,76];
    if(key==='LAKE'){
      if(i===1)[x,y,z,height]=[-184,6,-417,33];
      else [x,y,z,height]=[465,34,402,72];
    }
    if(key==='HKG')[x,y,z,height]=i===1?[-1093,218,-1497,484]:i===2?[-1192,184,523,416]:[-1142,161,-485,1180];
    if(key==='PVG'&&i)[x,y,z,height]=i===1?[43,203,-191,422]:[198,234,-130,490];
    if(key==='EWR'&&i===2)[x,y,z,height]=[309,136,174,320];
    if(key==='SYD')[x,y,z,height]=[0,29,-5,67];
    if(key==='IST')[x,y,z,height]=[0,22,-9,71];
    if(key==='SVO')[x,y,z,height]=[0,29,0,66];
    if(key==='ATH')[x,y,z,height]=[0,7.7,0,19];
    if(key==='BER')[x,y,z,height]=[0,11.26,0,27];
    if(key==='LHR')[x,y,z]=[0,71,0];
    if(key==='CAI')[x,y,z,height]=i===2?[385,10,432,25]:i===1?[-326,61,354,549]:[0,57,0,146];
    if(key==='LAX')[x,y,z,height]=[0,44,21,67];
    if(key==='HNL')[x,y,z,height]=[0,44,-39,91];
    if(key==='CPT')[x,y,z,height]=[0,55,-13,104];
    if(key==='AMS'){
      [x,z]=SB.mills[i];y=12;height=36;
    }
    if(key==='MLE')[x,y,z,height]=[-206,4,11,28];
    if(key==='GIG')[x,y,z,height]=[0,56,0,85];
    if(key==='PEK')[x,y,z,height]=[0,18.5,0,42];
    return {x,y,z,height};
  }
  function viewfinder(p,a,i,map){
    const {x,y,z,height}=focal(p,i),key=p.monument.key;
    if(key==='CAI'){
      const eye=i===2?[457,21,457]:i===1?[235,196,882]:[154,55,304];
      return {eye:new SB.V(...eye),point:new SB.V(x,y,z)};
    }
    const min=Math.max(52,height*1.024,({SFO:448,MLE:87,SYD:161,FCO:155,LAKE:154,PARK:210,PEK:130,HNL:244,CPT:263,LAX:119,TAJ:120,POTALA:280})[key]||0);
    if(key==='HKG'&&!i)return {point:new SB.V(x,y,z),eye:new SB.V(873,416,-63)};
    let d=Math.hypot(a.x-x,a.z-z);
    d=SB.clamp(d,min,Math.max(min*1.36,height*1.88));
    const yaw=key==='IST'?[.411,-1.44,2.423][i]:key==='SVO'?[.46,-.904,2.64][i]:key==='BER'?[1.33,-1.67,2.18][i]:key==='ATH'?[.56,-1.19,1.32][i]:key==='KUL'?[.21,-.65,.65][i]:key==='DXB'?[-.37,-1.24,1.9][i]:key==='MLE'?[2.52,1.17,-1.1][i]:key==='AMS'?[.43,-.453,.17][i]:key==='HKG'?[Math.PI/2,.73,2.33][i]:key==='LHR'?[1.268,1.835,-1.71][i]:key==='CDG'?[-.74,.845,-1.86][i]:key==='SYD'&&i!==1?i===2?1.014:-1.19:key==='LAKE'&&i===0?-.46:key==='PARK'?i===2?2.85:i===1?.51:-.17:Math.atan2(a.x-x,a.z-z);
    const point=new SB.V(x,y,z);
    const offsets=[0,.147,-.147,.324,-.324,.54,-.54,.796,-.796];
    let score=Infinity,eye;
    for(const da of offsets){
      const angle=yaw+da,dx=Math.sin(angle)*d,dz=Math.cos(angle)*d;
      const low=Math.max(3.48,a.y+3.48,height*.093,
        ({KUL:123,DXB:224,HKG:i?158:239,GIG:41,PEK:40,CPT:129,HNL:103,LAX:45,ATH:9,FCO:36,BER:16,POTALA:54,SVO:25,IST:i===2?47:28,AMS:13,MLE:18})[key]||0,key==='SYD'&&i!==1?39:key==='LAKE'?i===1?48:26:key==='PARK'?(i===2?7:29):0);
      let h=low;
      // Native facades are in 48 m spatial bins. Query the full surveyed
      // building heights, including streets beyond the current drawing tiles.
      if(map)for(let r=d;r>Math.max(9,d*.05);r-=4){
        const t=r/d,spread=key==='KUL'?57:0;
        for(let side=spread?-1:0;side<=(spread?1:0);side++){
          const wall=map.structure(x+dx*t+side*spread*(1-t),z+dz*t,3.5);
          if(wall)h=Math.max(h,(wall.h+wall.y+3-y*.24*(1-t))/t);
        }
        if(h>score)break;
      }
      const cost=h+Math.abs(da)*d*.23;
      if(cost<score){score=cost;eye=new SB.V(x+dx,h,z+dz);}
      if(!da&&h===low)break;
    }
    return {point,eye};
  }
  return {streetFacades:facades,sightProps:furniture,avenues,groves,sightSolids:obstacles,sightFocal:focal,viewfinder,sightDistrict:district,streetPoint,paintWalks,planWalks,sightLanes:lanes,onLane,surveyWater:waterAt};
})());
