'use strict';
// Keep the native campus builders in an isolated scope. Reuse their Draw,
// Ground, authored ride cameras, materials and building recipes. Only adapt
// resource loading, spatial subdivision and rendering to Starbloom's scene.
module.exports=({source,six})=>{
  function adapt(name,list){
    let s=source(name);
    for(const [query,replacement] of list){
      const result=s.replace(query,replacement);
      if(result===s)throw Error('Changed campus source: '+name+' '+String(query).slice(0,90));
      s=result;
    }
    return s;
  }
  const geometry=adapt('geometry',[
    [/  async function decode[\s\S]*?    get\(t\) \{/, '  const decode=str=>world.unpack(str).buffer\n  class Path {\n    get(t) {'],
    ['const size = this.range <= 350 ? 78 : 142,', 'const size = this.range <= 350 ? 84 : 142,'],
    ["          this.range +", "          (this.range<=195?0:this.range<=350?1:this.range<=660?2:3) +"],
    ['range: this.range, group:', 'range: this.range<=195?195:this.range<=350?350:this.range<=660?660:1350, group:'],
    ['this.signs.push({ text,','if(this.view.includes?.(x,z)!==false)this.signs.push({ text,'],
  ]);
  const mobility=adapt('mobility',[
    ["this.ctx.setTransform(scale,", "if(scale<=4){this.ctx.fillStyle='#1b1b1b';this.ctx.fillRect(0,0,this.w,this.h);}this.ctx.setTransform(scale,"],
    ['function rails(B, path, field, site, mounts = null) {',
      'function rails(B, path, field, site, start, end, mounts = null) {'],
    ['support = 3.3,','support = start * step + 3.3,'],
    ['tie = 0','tie = Math.ceil(start*step/1.65)*1.65'],
    ['for (let i = 0; i * step < path.length + step; i++) {',
      'for (let i=start;i<=end&&i*step<path.length+step;i++){'],
    ['if (d >= tie) {', 'if (d >= tie && i < end) {'],
    [/if \(\s*path\.frames\.some\([\s\S]*?\)\s*\)\s*continue/, 'if(B.view.lowerTrack(j))continue'],
    ['if (flag > 150 && j.y > 5 && d - support < 6.5) continue',
      'if (flag > 150 || B.view.approach(j.x,j.z,5.2)||Math.hypot(j.x-site.chapters[0][2],j.z-site.chapters[0][3])<28) continue'],
  ]);
  const trees=adapt('grove',[
    ['    draw() {','    draw(){this.B.view.plant(this)}\n    drawTile() {'],
    ['      B.view.u.canopy.value = crowns(B.view)',''],
    ['      bakeGround(B.view, this.field, this.trees)',''],
    ['  Campus.Grove = Grove','  Object.assign(Campus,{Grove,crowns,bakeGround})'],
    ['if (this.site.entryLane?.(x, z)) return',
      'if (this.site.entryLane?.(x,z)||this.B.view.approach(x,z,6.4)||!this.B.view.includes(x,z,2))return'],
    ['this.outer ||= new Canopies()', 'if(!this.B.view.includes(x,z,3))return\n      this.outer ||= new Canopies()'],
  ]);
  // Rebase the original GPU student rigs with the campus. Use the local
  // camera to cull them and the player's actual position for yielding.
  const life=adapt('life',[
    ['projectionMatrix*viewMatrix*vec4(p,1.)','projectionMatrix*modelViewMatrix*vec4(p,1.)'],
    ['const interior = !!view.inside','const interior=!!view.cam;sec=view.walkTime;pos=view.traveller;track=view.riding'],
    ['const ds = (x - pos.x) ** 2 + (z - pos.z) ** 2',
      'const ds=(x-view.cam.position.x)**2+(z-view.cam.position.z)**2'],
    ['if (!track && !view.airborne && Math.abs(pos.y - y) < 2.47) {',
      'if(!track&&!view.airborne&&Math.abs(pos.y-y)<2.47){const margin=view.driving?2.19:0;'],
    ['if (dist2 < 10.24)', 'if(dist2<(3.2+margin*2)**2)'],
    ['(3.2 - Math.sqrt(dist2)) / 2.25', '(3.2+margin*2-Math.sqrt(dist2))/(2.25+margin)'],
    ['clamp(1.144 + r.detour * cross, 0, 1.38)', 'clamp(1.144+margin+r.detour*cross,0,1.38+margin)'],
    ['(vz - pos.z) ** 2 < 0.36','(vz-pos.z)**2<(margin+.6)**2'],
    ['      g.instanceCount = n','      o.visible=n>0;g.instanceCount=n'],
    ['      if (kind === 1) {','      if(!B.view.includes(x,z,2)||B.view.approach(x,z,5.6))continue;\n      if (kind === 1) {'],
    // Static parked traffic from an isolated campus can cover a through
    // road on Earth. Only retain vehicles parked off the road network.
    ['        B.layer(\'solid\', 262)', '        if(field.at(x,z)>=22)continue; B.layer("solid",262)'],
  ]);
  const town=adapt('town',[
    ['async function build(world, site, report, S)', 'function* build(world, site, report, S)'],
    [/const path = new Path\([\s\S]*?\n    const F = new Ground\(/, 'const path=world.path\n    const F = new Ground('],
    [/await pause\(\)/g,'yield'],
    [/    B\.plane\(0, -0\.185, 0, 5200, 5200,.*\n/,''],
    ['function generic(ctx) {','function* generic(ctx) {\n    let step=0'],
    ['for (const [i, t, floors, h, base, a] of db.blocks) {',
      'for (const [i,t,floors,h,base,a] of db.blocks){if(++step%35===0)yield'],
    ['function surroundings(', 'function* surroundings('],
    [/    generic\(ctx\)/g,'    yield* generic(ctx)'],
    ['    S.build(ctx)','    S.build(ctx)\n    yield'],
    ['    plant(ctx)','    plant(ctx)\n    yield'],
    ['    rails(B, path, F, site)','    world.tracks=(a,b)=>rails(new Draw(world),path,F,site,a,b)'],
    ['site.scale ?? (zh ? 4 : 2)','Math.min(2.4,site.scale ?? (zh ? 4 : 2))'],
    // Buildings continue outside the original fence in the separate game.
    // Keep the outward connector on Earth available for through traffic.
    ['if (S.passage?.(ctx, i, a, height)) continue',
      'if (!ctx.world.buildable(a)||S.passage?.(ctx,i,a,height))continue'],
  ]);
  const landmarks=adapt('landmarks',[
    [/    const g = new T\.BufferGeometry\(\)[\s\S]*?    world\.scene\.add\(hills\)/,
      '    if(world.groundReliefAt)world.foothill(p,ix)'],
  ]);
  const driver=adapt('carriage',[
    [/  function rideControls\([\s\S]*$/,'  Campus.Carriage=Carriage\n})()\n'],
  ]);
  // Load the same building recipes in the same order as the local games.
  // Some campuses add reading rooms, stairwells or galleries to a base
  // building, so constructing an anonymous generic room here loses detail.
  const extras={
    shahe:['uestc-shahe','salon @venues auditorium lecture studios'],
    yuquan:['zju-yuquan','@venues auditorium @lecture-rooms lesson octagon circulation study119'],
    zijingang:['zju-zijingang','@venues auditorium geoscience @lecture-rooms north guantong basic-library rare-books agri-library main-library economics weixue']
  };
  for(const [id,[dir,names]] of Object.entries(extras)){
    const code=names.split(' ').map(n=>source(n.startsWith('@')?n.slice(1):'../'+dir+'/'+n));
    six.find(o=>o.id===id).code+='\n'+code.join('\n');
  }
  const inside=adapt('indoors',[
    ["TourUI.clock(t)","[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')"],
    [/2048, 2048/g,'world.compact?768:1536, world.compact?768:1536'],
  ]);
  const hust=six.find(o=>o.id==='hust');
  hust.code=hust.code
    .replace('async function districts(', 'function* districts(')
    .replace(/await Campus\.pause\(\)/g,'yield')
    .replace('await Campus.decode','Campus.decode')
    .replace('head = 32 + n * 3','head = 0')
    .replace(/  function homesFilter\([\s\S]*?(?=  function residences\()/,'')
    .replace(/  function skin\([\s\S]*?(?=  function centralStone\()/,'')
    .replace(/homesFilter,\s*/g,'').replace('skinHust: skin,','');
  const original=source('../hust-coaster/hust');
  const home=original.slice(original.indexOf('  world.sea'))
    .replace(/  B\.plane\(550, -6\.3.*\n/,'')
    .replace(/await pause\(\)/g,'yield')
    .replace('await Campus.districtsHust','yield* Campus.districtsHust')
    .replace('  rails(B, path, field, site)','  world.tracks=(a,b)=>rails(new Draw(world),path,field,site,a,b)');
  hust.code+='\nwindow.loadCampus=function*(world,site,report){\n'+
    '  const {T,Ground,Grove,Draw,rails,life}=Campus,B=new Draw(world),path=world.path;\n'+
    '  const {field,land,flora,actor}=world.hust(Campus),m=flora.length/7,data={grounds:window.CampusPlan},grove=new Grove(B,path,field,site);\n'+home;

  // All material computations (including animated flags, window lights,
  // sport court markings and foliage) stay in original local coordinates.
  // Rebase only once at projection time to avoid metre jitter at 120° east.
  const renderer=source('renderer');
  const shaders=renderer.slice(renderer.indexOf('  const terrainNoise'),renderer.indexOf('  const skyFs'))
    .replace('vec4 w=modelMatrix*vec4(position,1.);','vec4 w=vec4(position,1.);')
    .replace('projectionMatrix*viewMatrix*w','projectionMatrix*modelViewMatrix*w')
    .replace(/cameraPosition/g,'eyeLocal')
    .replace(/uniform mat4 closeSun[\s\S]*?uniform bool detailed;/,'uniform vec3 eyeLocal; uniform bool detailed;')
    .replace(/float shadow\(sampler2D[\s\S]*?(?=vec3 finish\()/,
      'uniform sampler2D castMap; uniform vec4 mapBounds;\n'+
      'float lookup(float d,vec3 n){vec2 uv=(wPos.xz-mapBounds.xy)*mapBounds.zw;'+
      'return 1.-texture2D(castMap,uv).r*(1.-smoothstep(.25,4.5,wPos.y));}\n')
    .replace('uniform sampler2D grit;', 'uniform sampler2D grit; uniform vec4 boundary; uniform vec4 earthAxis; uniform vec4 apron;\n'+
      'bool outside(){vec2 a=wPos.xz-earthAxis.xy;vec2 l=mat2(earthAxis.z,earthAxis.w,-earthAxis.w,earthAxis.z)*a;'+
      'vec2 t=l-apron.xy,d=apron.zw;float u=dot(t,d);'+
      'return abs(l.x)>boundary.x||abs(l.y)>boundary.y||(l.x>boundary.z&&l.y>boundary.w)||'+
      '(wPos.y>.17 && u>1. && abs(dot(t,vec2(d.y,-d.x)))<5.6);}')
    .replace(' if(pass==2 && wPos.y<waterHeight-.012)discard;',' if(outside())discard;')
    .replace(' vec2 p=wPos.xz;', ' if(outside())discard; vec2 p=wPos.xz;')
    .replace('   vec2 span=max(fwidth(coord)', '   if(outside())discard; vec2 span=max(fwidth(coord)');
  const lamps=renderer.slice(renderer.indexOf('    lamps() {'),renderer.indexOf('      this.lanterns = new T.Scene()'))
    .replace('    lamps() {','world.lamps=function(){const {T,canvas}=Campus;')
    .replace('this.items','this.scene.children')
    .replace('const points = [],','const')
    .replace(/if \(tag !== 136\) points\.push\(x, h - 0.125, z\)/,'')
    .replace('1632 /','(this.compact?768:1280) /')+'};';
  const clip=renderer.slice(renderer.indexOf('    throughWindow(cam, opening) {'),renderer.indexOf('    draw(pos, q, tanHalfFov'))
    .replace('    throughWindow(cam, opening) {','world.throughWindow=function(cam,opening){const {T}=Campus;')+';';
  const variants=six.map(({id,code})=>'case '+JSON.stringify(id)+':{\n'+code+'\nbreak;}').join('\n');
  return [
    'SB.campusForge=function*(id,world,data){',
    'const window={site:data.site,CampusPlan:data.plan,TourData:{hills:data.hills}},site=data.site;',
    geometry,';const Campus=window.Campus;',
    mobility,trees,driver,source('service'),';Campus.TourMotion=window.TourMotion;',source('perimeter'),
    life,
    town,landmarks,source('architecture'),source('doorways'),source('dining'),
    shaders,lamps,clip,
    source('places'),';const CampusBuildings=window.CampusBuildings;',
    'if(id!=="zh1z"&&site.rooms){',source('exhibits'),source('study'),
    'if(id!=="zijingang"){',source('reading'),'}}',
    ';switch(id){',variants,'}',
    'if(id!=="zh1z"){',inside,'world.Hall=Campus.Hall;world.entries=()=>site.entryOptions||Campus.rooms(site);}',
    'world.study={ProjectorView:Campus.ProjectorView,Cabinet:Campus.Cabinet,AnswerPad:Campus.AnswerPad};',
    'world.open(Campus,{vs,fs:fs.replace("/* facadeLighting */",Campus.facadeLighting||""),netFs,waterFs});',
    'yield;return yield* window.loadCampus(world,site,()=>{});',
    '};'
  ].join('\n');
};
