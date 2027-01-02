'use strict';
// The No.1 school's mesh, array materials and layered ground all use one
// coordinate system. Keep the supplied batches, sight lines and stair cells.
const zlib=require('node:zlib');
// Preserve the source draw order and every vertex attribute. Reorder the
// vertex table once, placing the indices referenced by the distant LOD
// first. Only the remaining vertices and index deltas need a second page.
function splitScene(scene,blocks,pack,source,dir,map,samples){
  const matrix=([a,b,c,d,e,f,g,h,i,x,y,z])=>new THREE.Matrix4().set(a,d,g,x,b,e,h,y,c,f,i,z,0,0,0,1);
  const airspace=require('./campus-airspace.cjs')(map,pack,.16);
  const src=source('scene',dir);
  const decode=new Function(src.slice(src.indexOf('  function decodeSurface'),src.indexOf('  Z.decodeSurface'))+'return decodeSurface');
  const parts=[],pages=[],groups=[];
  const read=decode();
  for(let i=0;i<blocks.length;i++){
    const blob=zlib.gunzipSync(Buffer.from(blocks[i],'base64')),data=[];
    let offset=0;
    const list=scene.groups.filter(g=>g.block===i);
    for(let j=0;j<list.length;j++){
      const g=list[j],out={...g,offset};groups.push(out);
      const raw=blob.subarray(g.offset,list[j+1]?.offset??blob.length);
      const original=()=>{data.push(raw);offset+=raw.length;};
      const a=read(blob,g);
      // Sample the complete source once, before splitting by distance.
      // A chair cannot disappear just because its desk is behind the viewer.
      const pos=new THREE.BufferAttribute(g.nodes.length===1?a.pos.slice():a.pos,3);
      if(g.nodes.length===1)pos.applyMatrix4(matrix(g.nodes[0]));
      ZhCampus.sampleSeats(samples,g,{attributes:{position:pos,paint:{array:a.paint}},index:{array:a.ix}},matrix);
      if(!/教室和办公室|饭堂长桌|寝室床柜/.test(g.category))airspace.record(a.pos,a.ix,g.nodes);
      if(g.nodes.length!==1||g.v<5500||g.lod[0]===g.lod[3]){original();continue;}
      const remap=new Uint32Array(g.v),cut=g.lod[0];
      const indexed=new Uint8Array(g.v);
      for(let k=0;k<cut;k++)indexed[a.ix[k]]=1;
      const spans=g.spans;
      // Include the lamps when the coarse shell is first read. Night lighting
      // stays stable while finer mesh pages are loaded and released.
      for(let start=0,k=0;k<spans.length;k++){
        const [id,size]=spans[k];
        if(/^(Lamp|RoomStrip|StreetLight)$/.test(scene.materials[id].name))indexed.fill(1,start,start+size);
        start+=size;
      }
      const head=indexed.reduce((n,x)=>n+x,0);
      if(g.v-head<3800){original();continue;}
      function part(first){
        const v=first?head:g.v-head,index=first?0:head;
        const n=first?cut:a.ix.length-cut,p=new Float32Array(v*3),no=new Int16Array(v*3);
        const st=new Float32Array(v*2),ix=new (a.ix.constructor)(n),ranges=[];
        let count=0,src=0,h=0;
        for(const [id,size,has] of spans){
          const begin=count;
          for(let k=src;k<src+size;k++){
            if(!!indexed[k]!==first)continue;
            remap[k]=index+count;
            for(let d=0;d<3;d++){
              p[count*3+d]=a.pos[k*3+d];no[count*3+d]=a.norm[k*3+d];
            }
            if(has){st[h*2]=a.uv[k*2];st[h*2+1]=a.uv[k*2+1];h++;}
            count++;
          }
          if(count>begin)ranges.push([id,count-begin,has]);
          src+=size;
        }
        if(v!==count||src!==g.v)throw Error('Vertex count mismatch '+g.name);
        let prev=0;
        for(let k=0;k<n;k++){
          const id=remap[a.ix[(first?0:cut)+k]];
          ix[k]=id-prev;prev=id;
        }
        const flat=Buffer.allocUnsafe(p.byteLength+no.byteLength+h*8+ix.byteLength);
        let at=0;
        for(const [array,width] of [[p,12],[no,6],[st.subarray(0,2*h),8],[ix,ix.BYTES_PER_ELEMENT]]){
          const bytes=new Uint8Array(array.buffer,0,array.byteLength);
          for(let d=0;d<width;d++)for(let j=d;j<bytes.length;j+=width)flat[at++]=bytes[j];
        }
        if(at!==flat.length)throw Error('Invalid mesh span '+g.name);
        const meta={v,h,lod:[0,0,0,n],spans:ranges,offset:first?offset:0,wide:g.v>=65536};
        if(first){data.push(flat);offset+=flat.length;}else parts.push(pack(flat));
        return meta;
      }
      out.prefix=part(true);out.page=parts.length;out.suffix=part(false);delete out.spans;
      const box=new THREE.Box3().setFromArray(a.pos);
      out.extent=box.min.toArray().concat(box.max.toArray());
      if(out.prefix.v+out.suffix.v!==g.v||out.prefix.h+out.suffix.h!==g.h)throw Error('Lost attributes '+g.name);
    }
    pages.push(pack(Buffer.concat(data)));
  }
  scene.groups=groups;
  airspace.finish();
  return {pages,parts};
}

function pack({map,pack,json,route,source,dir}){
  const {hash,blocks,...scene}=global.ZhScene;
  const {catalogue,cells,links,headroom,...grid}=global.ZhWalking;
  const supports=global.TourData.supports;
  if(grid.hash!==hash||supports.hash!==hash||Math.abs(supports.length-route.length)>.01)
    throw Error('Incompatible Zhuhai campus assets');
  const raw=s=>{
    const a=Buffer.from(s,'base64');
    if(a.readUInt32LE(0)!==0x088b1f)return pack(zlib.gunzipSync(a));
    return a.subarray(10,-8).toString('base64');
  };
  const file=require('node:path');
  require(file.join(dir,'outline.js'));
  const catalog=json(global.ZhCampus);
  if(ZhCampus.revision!==hash)throw Error('Incompatible floor directory');
  for(const n of ['footing','network','directory','passages','seating'])require(file.join(dir,n+'.js'));
  const f=new ZhCampus.Footing(grid,new Uint32Array(decode(catalogue)),new Uint16Array(decode(cells)));
  const net=new ZhCampus.WalkNetwork(f).read(new Uint32Array(decode(links)));
  const book=new ZhCampus.Directory(f,net);
  function decode(t){
    const b=zlib.gunzipSync(Buffer.from(t,'base64'));
    return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
  }
  const code=source('campus',dir);
  const connect=new Function('C',code.slice(code.indexOf('  function connect'),code.indexOf('  window.loadCampus'))+'return connect;');
  connect({school:{schools:new Map()}})(global.site,book);
  const samples={};
  const meshes=splitScene(scene,blocks,pack,source,dir,map,samples);
  const seats=json(samples.seatSamples.map(({x,y,z,loft,yaw})=>
    [Math.round(x*1000),Math.round(y*1000),Math.round(z*1000),+loft,yaw==null?null:Math.round(yaw*10000)]));
  map.school={scene:json(scene),grid,ground:[catalogue,cells,links,headroom].map(raw),
    ...meshes,catalog,seats,images:global.ZhImages};
}

function model(get){
  const refine=`
  // Detail pages contain the remaining vertices, followed by indices
  // into the combined table. No triangle, material or UV is duplicated.
  function expand(world,m) {
    const g=m.userData.source,coarse=m.userData.shell;
    const extra=geometry(world.unpack(world.detail.parts[g.page]),{...g.suffix,nodes:g.nodes});
    const target=new T.BufferGeometry();
    const both=(a,b)=>{
      const values=new a.array.constructor(a.array.length+b.array.length);
      values.set(a.array);values.set(b.array,a.array.length);
      return new T.BufferAttribute(values,a.itemSize,a.normalized);
    };
    for(const [id,attr] of Object.entries(coarse.attributes)){
      target.setAttribute(id,both(attr,extra.attributes[id]));
    }
    target.setIndex(both(coarse.index,extra.index));
    target.boundingBox=coarse.boundingBox;target.boundingSphere=coarse.boundingSphere;
    if(target.index.count!==g.lod[3]||target.attributes.position.count!==g.v)
      throw Error('细节页不完整 · '+m.name);
    target.setDrawRange(0,g.lod[m.userData.detail??0]);
    m.geometry=target;coarse.dispose();extra.dispose();
  }
  function detailPages(world,all) {
    const pending=[];
    const clip=new T.Frustum(),vp=new T.Matrix4();
    return cam=>{
      if(!world.detail)return;
      const eye=cam.position,span=world.compact?109:178;
      pending.length=0;
      clip.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
      for(const m of all){
        const d=m.userData,shell=d.shell,range=shell.boundingBox.distanceToPoint(eye);
        if(m.geometry!==shell){
          if(range>span+49){
            m.geometry.dispose();m.geometry=shell;shell.setDrawRange(0,d.lod[0]);
          }
          continue;
        }
        const front=clip.intersectsSphere(shell.boundingSphere);
        if(range>span||!front&&range>33)continue;
        d.order=range+(front?0:42);
        pending.push(m);
      }
      if(!pending.length)return;
      pending.sort((a,b)=>a.userData.order-b.userData.order);
      const start=performance.now();
      for(const m of pending){
        expand(world,m);
        if(performance.now()-start>(world.compact?3:5.6))break;
      }
    };
  }
`;
  const rooms=get('campus');
  const connect=rooms.slice(rooms.indexOf('  function connect'),rooms.indexOf('  window.loadCampus'))
    .replace('C.school.schools.set(s.osm, { label: s.name, site: s })','');
  const visitor=get('visitor')
    .replace(/    visit\(place\) \{[\s\S]*?(?=    leave\(\))/,'')
    .replace(/    move\(dx, dz\) \{[\s\S]*?(?=    exitTarget\(\))/,'')
    .replace(/    guide\(dt, yaw\) \{[\s\S]*?(?=    closestSeat\()/,'')
    .replace(/    paint\(p, q, fov, time\)[\s\S]*?(?=  \}\n  C.Hall)/,'');
  const adapt=get('finishing').split('  Z.finishes =')[0]
    .replace('const { T, World } = C','const { T } = C')
    .replace('World.shading','terrainNoise+lighting')
    .replace('mat4 obj=modelMatrix;', 'mat4 obj=mat4(1.);')
    // The authored south gate is an accordion grille between two posts.
    // Retain its own bars and rails, retracting them toward the guardhouse
    // when a walker or a vehicle approaches either side of the threshold.
    .replace('flat varying float idx;', 'uniform float openGate;flat varying float idx;')
    .replace('vec4 p=obj*vec4(position,1.);', `vec4 p=obj*vec4(position,1.);
      if(p.x>8.74&&p.x<15.16&&p.z>129.05&&p.z<129.31&&p.y>.14&&p.y<2.07
        &&(abs(paint-67.)<.5||abs(paint-19.)<.5))p.x=mix(p.x,15.13,openGate*.96);`)
    .replace('lights: { value: 1 },','lights: { value: 1 },openGate:{value:0},')
    .replace('projectionMatrix*viewMatrix*p','projectionMatrix*modelViewMatrix*p')
    .replace('vec3 delta=wPos-cameraPosition;', 'vec3 delta=wPos-eyeLocal;')
    .replace('const n = 384,', 'const n = world.compact?192:320,')
    .replace('for (let j = 0; j < batch.length; j++) {',
      'if(world.cancelled){for(const bitmap of batch)bitmap.close();return null;}for(let j=0;j<batch.length;j++){')
    .replace('i += 5)', 'i += 16)').replace('i + 5).map', 'i + 16).map')
    .replace('vec3 imprint=textureGrad(swatches,vec3(coord,flags.x),dx,dy).rgb;',
      'vec3 imprint=ready?textureGrad(swatches,vec3(coord,flags.x),dx,dy).rgb:vec3(.72,.70,.65);')
    .replace('uniform sampler2DArray swatches;','uniform sampler2DArray swatches;uniform bool ready;')
    .replace('swatches: { value: null },','swatches: { value: null },ready:{value:false},');
  const scene=get('scene').split('  Z.loadScene')[0]
    .replace('g.v < 65536 ?', '!g.wide&&g.v<65536 ?')
    .replace('geom = geometry(source, g)', 'geom=geometry(source,g.prefix?{...g.prefix,nodes:g.nodes}:g)')
    .replace('function install(world',refine+'\n  function install(world')
    .replace('const obj = make(new T.Mesh(geom, material), {})', `
      if(g.extent){
        geom.boundingBox=new T.Box3(new T.Vector3().fromArray(g.extent),new T.Vector3().fromArray(g.extent,3))
          .applyMatrix4(matrix(g.nodes[0]));
        geom.boundingSphere=geom.boundingBox.getBoundingSphere(new T.Sphere());
      }
      const obj=make(new T.Mesh(geom,material),g.prefix?{source:g,shell:geom}:{})`)
    .replace('of g.spans) {\n        if (/^(Lamp','of (g.prefix||g).spans) {\n        if (/^(Lamp')
    .replace('const show = world.visible.bind(world)', `const show=world.visible.bind(world)
    const detail=detailPages(world,campus.filter(m=>m.userData.shell))`)
    .replace('geom.setDrawRange(0, lod[detail])','d.detail=detail;geom.setDrawRange(0,Math.min(lod[detail],geom.index.count))')
    .replace('        m.visible = true\n      }', '        m.visible = true\n      }\n      detail(cam)')
    .replace('const quality = [0.72, 1, 1.25, 1.68]', 'const quality = [0.38, .64, 1, 1.25]')
    .replace(/  Z\.expand = async[\s\S]*?  const matrix =/, '  const matrix =');
  return [
    'window.ZhCampus={};',get('footing'),get('network'),get('paths'),get('ground'),
    get('directory'),get('passages'),visitor,connect,
    ';((Z)=>{'+get('seating').slice(get('seating').indexOf('  function match('),get('seating').indexOf('  Object.assign(Z,'))+'Z.assignSeats=match;})(window.ZhCampus);',
    adapt,'Z.surfaces=surfaces;Z.prepare=prepare;})(window.ZhCampus,Campus);',
    scene,'Z.install=install;})(window.ZhCampus,Campus);',
    'window.loadCampus=function*(world,site){',
    '  const Z=window.ZhCampus,C=Campus,m=world.school,{grid,ground,pages}=m;',
    '  const scene=window.ZhScene=world.decode(m.scene);Object.assign(Z,world.decode(m.catalog));',
    '  const f=new Z.Footing(grid,new Uint32Array(C.decode(ground[0])),new Uint16Array(C.decode(ground[1])));',
    '  yield;',
    '  const net=new Z.WalkNetwork(f).read(new Uint32Array(C.decode(ground[2])));',
    '  const field=new Z.CampusGround(f,net,new Uint8Array(C.decode(ground[3])));',
    '  field.rasterise();yield;',
    '  const book=world.directory=new Z.Directory(f,net);book.field=field;',
    '  world.seatSamples=world.decode(m.seats).map(([x,y,z,loft,a])=>({x:x/1000,y:y/1000,z:z/1000,loft:!!loft,yaw:a==null?null:a/10000}));',
    '  Z.assignSeats(world,book);connect(site,book);',
    '  world.visitor=new C.Hall(world,site);yield;',
    '  const mat=Z.prepare(world,scene);world.surfaces(world.fetchDetail.then(detail=>detail&&!world.cancelled?Z.surfaces(detail.images):null));',
    '  for(let i=0;i<pages.length;i++){',
    '    const bytes=world.unpack(pages[i]);',
    '    for(const g of scene.groups)if(g.block===i)Z.install(world,bytes,g,mat);',
    '    yield;',
    '  }',
    '  Z.visibility(world);',
    '  yield* C.surroundings(world,site,world.path,data.plan);',
    '  world.tracks=(a,b)=>C.rails(new C.Draw(world),world.path,field,site,a,b,data.supports);',
    '  return {field};',
    '};'
  ].join('\n');
}
module.exports={model,pack};
