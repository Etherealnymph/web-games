'use strict';
// Keep Mini World's classic streets, lit blocks, architectural details and
// shore geometry next to its newer relief exhibition. The original
// WorldGen generators stay in charge of every block and landmark.
const {deflateRawSync}=require('node:zlib');
const pack=a=>deflateRawSync(a,{level:9}).toString('base64');
function bake(id,db,geometry){
  const japan=id==='japan',size=japan?116:80;
  const w=MW.WorldGen.generate(MW.WORLDS.find(v=>v.id===id),{classic:true,quick:true});
  const rx=japan?189:166,north=japan?157:99;
  const dx=japan?-.5:45.5,dz=japan?177.5:-.5;
  const park=japan?457:243,entry=japan?220:56;
  const height=y=>japan?y-2.91:y>=9?y-8.04:y>7?.09+(y-7)*.435:.09+(y-7)*.198;
  const solid=[w.detailMesh],lit=[],glass=[];
  for(const c of w.chunks.values())for(const m of c.meshes){
    if(m.geometry.index.count)(m.material.isMeshBasicMaterial?lit:m.material.transparent?glass:solid).push(m);
  }
  // Widen the flank of the original Fuji by a factor of four. Keep the
  // summit on the surveyed coordinate, and taper back to the street grid
  // before reaching the hangars and city streets.
  const remap=(x,y,z)=>{
    if(!japan||z>=-35)return [x+dx,height(y),z+dz];
    const blend=Math.min(1,(-35-z)/17),d=x-6.5,a=Math.abs(d);
    const slope=a<32?4*a:128+(a-32)*.46;
    return [(1-blend)*(x+dx)+blend*Math.sign(d)*slope,height(y),
            z< -52?(z+83.5)*4:z+dz];
  };
  const meshes=[];
  for(const [name,parts] of Object.entries({solid,lit,glass})){
    if(!parts.length)continue;
    for(const m of parts){
      const v=m.geometry.attributes.position;
      for(let j=0;j<v.count;j++)v.setXYZ(j,...remap(v.getX(j)+m.position.x,v.getY(j),v.getZ(j)+m.position.z));
      m.position.set(0,0,0);
    }
    meshes.push({name,...geometry(parts)});
  }
  // MW.Landmarks.shore emits two triangles per shore column at the end
  // of the detail batch. Rasterise these triangles in their final positions.
  const shore=new Set();
  for(const b of w.blocks.values())if(w.details[b.detail-1]?.[0]==='shore')shore.add(b.x*1024+b.z);
  const width=2*rx+1,depth=north+park-144+1;
  const pixels=width*depth,surface=Buffer.alloc(pixels*3);
  const elev=new Int16Array(surface.buffer,surface.byteOffset,pixels);
  const colors=new Uint8Array(surface.buffer,surface.byteOffset+pixels*2,pixels);
  elev.fill(-80);
  const at=(x,z)=>x+rx+(z+north)*width;
  const g=w.detailMesh.geometry,v=g.attributes.position,ids=g.index.array;
  for(let i=ids.length-6*shore.size;i<ids.length;i+=3){
    const ai=ids[i],bi=ids[i+1],ci=ids[i+2];
    const x=v.getX(ai),z=v.getZ(ai),y=v.getY(ai);
    const bx=v.getX(bi),bz=v.getZ(bi),cx=v.getX(ci),cz=v.getZ(ci);
    const det=(bx-x)*(cz-z)-(cx-x)*(bz-z);
    if(!det)continue;
    const x1=Math.min(rx,Math.floor(Math.max(x,bx,cx))),z1=Math.min(park-144,Math.floor(Math.max(z,bz,cz)));
    for(let j=Math.max(-north,Math.ceil(Math.min(z,bz,cz)));j<=z1;j++){
      for(let k=Math.max(-rx,Math.ceil(Math.min(x,bx,cx)));k<=x1;k++){
        const u=((k-x)*(cz-z)-(j-z)*(cx-x))/det;
        const t=((bx-x)*(j-z)-(bz-z)*(k-x))/det;
        if(u< -1e-5||t< -1e-5||u+t>1.00001)continue;
        const index=at(k,j),h=Math.round(100*(y+(v.getY(bi)-y)*u+(v.getY(ci)-y)*t));
        elev[index]=h;colors[index]=h>3000?5:h>950?4:h> -24?1:0;
      }
    }
  }
  const cells=new Map();
  for(const b of w.blocks.values()){
    if(b.y<1||w.details[b.detail-1]?.[0]==='shore'||!w.isSolid(b.x,b.y,b.z))continue;
    const x=Math.round(b.x+dx+.5),z=Math.round(b.z+dz+.5),i=at(x,z);
    if(!cells.has(i))cells.set(i,[]);
    cells.get(i).push(b);
  }
  for(const [i,list] of cells){
    const street=japan?2:6;
    const flat=list.find(b=>b.y===street||!japan&&b.y===5);
    if(flat){
      elev[i]=Math.max(elev[i],Math.round(height(flat.y+1)*100));
      colors[i]=2;
    }
    const dock=!japan&&list.some(b=>b.y===5)&&!list.some(b=>b.y===6);
    if(dock){elev[i]=-10;colors[i]=2;}
    // A house can be open at ground level even if it has a tall roof.
    const floor=elev[i]/100;
    const blocked=list.some(b=>height(b.y+1)>floor+.32&&height(b.y)<floor+1.78);
    if(blocked)colors[i]=3;
  }
  const oldEntry=db.entry[1];
  db.bounds=[rx,north,park+166];db.entry=[0,entry];
  for(const a of db.spots)a[2]=Number((a[2]+park).toFixed(2));
  const spots=japan?[
    ['涩谷十字路口',0,201],['东京塔模型',21,166],['横须贺港',50,220],['五合目眺望台',0,124]
  ]:[['海峡木码头',6,39],['安平古堡',36.5,17.5],['港镇老街',36,29]];
  db.classic={park,oldEntry,meshes,width,depth,pixels:pack(surface),first:db.spots.length};
  db.spots.push(...spots);
  w.dispose();
}
module.exports={bake};
