'use strict';
// Mini World's footprint renderer follows the waterway outside the landmark
// districts. Building meshes, the two charts and collision use the same lots.
Object.assign(SB,(()=>{
  const {T,earthGeo:G,waterways:W,MiniSurvey:{Survey,key,contains}}=SB;
  const cache=new Map(),decoder=new TextDecoder(),span=1024,margin=90;
  const pageId=(i,j)=>i*32768+j;
  function page(i,j){
    const k=pageId(i,j),blob=SB.banks[k];
    if(!blob)return;
    const old=cache.get(k);
    if(old){old.used=++serial;return old;}
    const x=i*span,z=j*span;
    const rows=JSON.parse(decoder.decode(SB.unzipSurvey(blob)));
    const map=new Survey('riverside',rows,'#85aa72',[]);
    // The same 256 m grid feeds terrain and the native polygon generator.
    // Sink the foundations into hills without shortening a facade in a hollow.
    for(const f of map.houses){
      const u=x+f.x,v=z+f.z;
      f.hidden=!G.land(u,v)||!!G.at(u,v,6)||!!W.pier(u,v,9);
      f.y=-.3;
      // OpenMapTiles uses a flat 5 m for blocks with no storey data.
      // Keep measured towers intact. Give substantial urban slabs without
      // levels a consistent residential height based on their footprint.
      const size=f.w*f.d,s=Math.min(f.w,f.d),ratio=Math.max(f.w,f.d)/s;
      const seed=Math.abs(Math.imul(Math.round(u),4133)^Math.imul(Math.round(v),2273));
      const block=f.kind===5&&size>266&&s>=9&&s<49&&ratio<6;
      const h=block?3.13*(size<440?3+seed%4:size<1450?5+seed%9:7+seed%12):f.kind;
      f.h=h+.3+Math.min(11,Math.max(0,SB.relief(u,v)))*.68;
    }
    const part={x,z,map,used:++serial};
    if(cache.size>=20){
      let first;
      for(const [k,v] of cache)if(!first||v.used<first.used)first={k,used:v.used};
      cache.delete(first.k);
    }
    cache.set(k,part);
    return part;
  }
  let serial=0;
  function nearBanks(x,z,w=820,d=w){
    const l=Math.floor((x-w)/span),n=Math.floor((z-d)/span);
    const r=Math.floor((x+w)/span),s=Math.floor((z+d)/span);
    for(let i=l;i<=r;i++)for(let j=n;j<=s;j++)if(SB.banks[pageId(i,j)])return true;
    return false;
  }
  function roof(x,z,r=0){
    const pad=margin+r;
    let top=0;
    for(let i=Math.floor((x-pad)/span);i<=Math.floor((x+pad)/span);i++)
      for(let j=Math.floor((z-pad)/span);j<=Math.floor((z+pad)/span);j++){
        const q=page(i,j);
        if(!q)continue;
        const u=x-q.x,v=z-q.z;
        for(let a=Math.floor((u-r)/48);a<=Math.floor((u+r)/48);a++)
          for(let b=Math.floor((v-r)/48);b<=Math.floor((v+r)/48);b++){
            const lots=q.map.floors.get(key(a,b));
            if(!lots)continue;
            for(const f of lots)if(!f.hidden&&f.y+f.h>top&&contains(f,u,v,r))top=f.y+f.h;
          }
      }
    return top;
  }
  function drawBanks(c,l,n,r,s,k){
    if(k<.19)return;
    const a=c.getTransform(),w=c.canvas.width,h=c.canvas.height;
    c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.65;
    for(let i=Math.floor((l-margin)/span);i<=Math.floor((r+margin)/span);i++)
      for(let j=Math.floor((n-margin)/span);j<=Math.floor((s+margin)/span);j++){
        const q=page(i,j);if(!q)continue;
        const map=q.map,e=a.e+a.a*q.x,f=a.f+a.a*q.z;
        let rows=map.features;
        if(r-l<1150){
          rows=new Set();
          for(let u=Math.floor((l-q.x)/256);u<=Math.floor((r-q.x)/256);u++)
            for(let v=Math.floor((n-q.z)/256);v<=Math.floor((s-q.z)/256);v++){
              const list=map.tiles.get(key(u,v));
              if(list)for(const item of list)rows.add(item);
            }
        }
        map.draw(c,rows,a.a,e,f,w,h,true);
      }
    c.restore();
  }
  function riverBlocks(scene,compact){
    const style={sceneryMaterial:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})};
    SB.streetFacades(style);
    const blocks=new Map(),queued=[];
    let centerX,centerZ,visible;
    const groves=new Set(),batches=[],matrix=new T.Matrix4(),origin=new T.Group();
    const scale=new T.Vector3(),trees=[];
    origin.name='沿江绿道';scene.add(origin);
    let ax=Infinity,az=Infinity,changed=false;
    function batch(name,max){
      const geo=SB.unpackSurvey(SB.streetModels[name]);
      const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
      const m=new T.InstancedMesh(geo,mat,max);
      m.frustumCulled=false;m.count=0;m.name=name;
      m.castShadow=m.receiveShadow=true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      origin.add(m);batches.push(m);return m;
    }
    // The broad rivers have long sight lines. Reuse the exact same
    // footprint meshes beyond the local 256 m terrain tiles and stream
    // them independently, keeping the navigation channel and skyline
    // visible when the player looks across to the opposite bank.
    function show(i,j,part=page(i>>2,j>>2)){
      if(!part)return;
      const id=pageId(i,j);
      if(blocks.has(id))return;
      const mesh=part.map.buildings(i&3,j&3);
      if(mesh){
        mesh.position.set(i*256,0,j*256);mesh.material=style.sceneryMaterial;
        mesh.name='沿江街区 · '+i+' / '+j;scene.add(mesh);
      }
      blocks.set(id,mesh);
    }
    function drop(id,m){
      if(m){scene.remove(m);m.geometry.dispose();}
      blocks.delete(id);
    }
    function panorama(x,z,low){
      const a=Math.floor(x/256),b=Math.floor(z/256);
      if(a!==centerX||b!==centerZ||low!==visible){
        centerX=a;centerZ=b;visible=low;queued.length=0;
        const keep=new Set(),radius=compact?5:7;
        if(low&&nearBanks(x,z,radius*256+180)){
          for(let i=a-radius;i<=a+radius;i++)for(let j=b-radius;j<=b+radius;j++){
            if(!SB.banks[pageId(i>>2,j>>2)])continue;
            const d=(i-a)**2+(j-b)**2;
            if(d>radius*radius)continue;
            const id=pageId(i,j);
            keep.add(id);
            if(!blocks.has(id))queued.push({i,j,d});
          }
        }
        for(const [id,m] of blocks)if(!keep.has(id))drop(id,m);
        queued.sort((a,b)=>b.d-a.d);
      }
      if(queued.length){
        const until=performance.now()+(compact?.65:1.4);
        do{
          const {i,j}=queued.pop();show(i,j);
        }while(queued.length&&performance.now()<until);
      }
    }
    function attach(i,j,root,floorMesh){
      const part=page(i>>2,j>>2);
      if(!part)return;
      const u=i&3,v=j&3,map=part.map,rows=map.tiles.get(key(u,v));
      const trees=[];
      let paving;
      if(rows){
        show(i,j,part);
        if(rows.some(f=>typeof f.kind!=='number')){
          const canvas=document.createElement('canvas'),size=compact?128:256,res=size/256;
          canvas.width=canvas.height=size;
          map.draw(canvas.getContext('2d'),rows,res,-size*u,-size*v,size,size,false);
          const tex=new T.CanvasTexture(canvas);
          tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
          paving=floorMesh.material.clone();paving.map=tex;
          paving.customProgramCacheKey=()=>'riverside-surface';
          paving.onBeforeCompile=shader=>{
            shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','')
              .replace('#include <color_fragment>',`
                #include <color_fragment>
                vec4 ink=texture2D(map,vMapUv);
                diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a*.91);`);
          };
          floorMesh.material=paving;
        }
      }
      const onRoad=(x,z)=>map.onRoad(x-part.x,z-part.z,2);
      function plant(floor,safe,trunk){
        const random=SB.R(Math.imul(i,11971)^Math.imul(j,51437));
        for(let a=0;a<16;a++)for(let b=0;b<16;b++){
          const x=i*256+a*16+3+random()*10,z=j*256+b*16+3+random()*10;
          const gap=W.bank(x,z,true);
          if(gap<11||gap>32||onRoad(x,z)||!safe(x,z)||roof(x,z,2.6))continue;
          const y=floor(x,z);
          if(y<-.17||W.pier(x,z,7)||W.moored(x,z,5))continue;
          const s=1.78+random()*.85;
          trees.push({x,y:y-.08,z,s,a:random()*Math.PI*2});
          trunk(x,z,.21*s);
        }
        if(trees.length){groves.add(trees);changed=true;}
      }
      return {plant,onRoad,dispose(){
        if(groves.delete(trees))changed=true;
        if(paving){paving.map.dispose();paving.dispose();}
      }};
    }
    function frame(x,z,low){
      panorama(x,z,low);
      style.dusk.value=SB.solar.night;
      if(!changed&&Math.abs(x-ax)+Math.abs(z-az)<12)return;
      changed=false;ax=x;az=z;trees.length=0;
      for(const group of groves)for(const a of group){
        const d=(x-a.x)**2+(z-a.z)**2;
        if(d<450**2){a.d=d;trees.push(a);}
      }
      origin.visible=!!trees.length;
      if(!trees.length)return;
      if(!batches.length){
        batch('willow',compact?3:7);
        batch('canopy',compact?96:176);
      }
      origin.position.set(ax,0,az);
      for(const m of batches)m.count=0;
      trees.sort((a,b)=>a.d-b.d);
      for(const a of trees){
        const fine=a.d<94**2&&batches[0].count<batches[0].instanceMatrix.count;
        const m=batches[fine?0:1];
        if(m.count===m.instanceMatrix.count)break;
        matrix.makeRotationY(a.a).scale(scale.setScalar(a.s*(fine?1:.65))).setPosition(a.x-ax,a.y,a.z-az);
        m.setMatrixAt(m.count++,matrix);
      }
      for(const m of batches){
        m.visible=!!m.count;
        if(m.visible){
          m.instanceMatrix.clearUpdateRanges();
          m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true;
        }
      }
    }
    return {attach,frame,dispose(){
      for(const [id,m] of blocks)drop(id,m);
      scene.remove(origin);style.sceneryMaterial.dispose();
      for(const m of batches){m.dispose();m.material.dispose();m.geometry.dispose();}
    }};
  }
  return {nearBanks,bankRoof:roof,drawBanks,riverBlocks};
})());
