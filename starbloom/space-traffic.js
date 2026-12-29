'use strict';
Object.assign(SB,(()=>{
  // The display orbits are intentionally separated in radius so all five
  // vehicles remain visible on the same scale as Starbloom's Earth.
  const {T,V,clamp}=SB;
  const names=[
    ['tiangong','中国空间站 · 天宫','天和核心舱　问天与梦天实验舱　神舟与天舟',41.5,66,87, .1,2.2,4.25],
    ['iss','国际空间站','横向桁架　四组光伏组件　散热器与机械臂',51.6,70,94,2.9,-.4,6.9],
    ['hubble','哈勃空间望远镜','光学镜筒　孔径门　两翼太阳能电池板',28.5,74,102,4.6,1.2,2.65],
    ['sentinel','哨兵二号','地球观测卫星　单侧太阳翼与多光谱成像仪',98.6,79,113,3.9,-2.8,2.05],
    ['beidou','北斗导航卫星','双侧太阳翼　导航信号发射阵列与测距反射器',55,95,285,1.8,1.6,2.56]
  ];
  function orbitalTraffic(scene,systems){
    const earth=systems.items.find(o=>o.id==='ocean');
    const hub=new T.Group();scene.add(hub);hub.name='Earth orbit';
    const axis=new V(0,1,0),tilt=new V(1,0,0),matrix=new T.Matrix4(),offset=new V(),tangent=new V(),pole=new V();
    // Use Starbloom's existing key, fill and hemisphere lights.
    const tracks=names.map(([id,name,detail,inc,r,period,angle,node,size])=>({
      id,name,detail,r,period,angle,node,size,inc:inc*Math.PI/180,center:new V(),up:new V(),q:new T.Quaternion()
    }));
    let index=-1,az=0,el=0,zoom=1;
    function advance(t){
      const tau=Math.PI*2;
      for(const a of tracks){
        const phi=a.angle+tau*t/a.period;
        const vector=(v,x,z)=>v.set(x,0,z).applyAxisAngle(tilt,a.inc).applyAxisAngle(axis,a.node);
        vector(a.up,Math.cos(phi),Math.sin(phi));
        vector(tangent,-Math.sin(phi),Math.cos(phi));
        pole.crossVectors(tangent,a.up);
        a.q.setFromRotationMatrix(matrix.makeBasis(tangent,a.up,pole));
        a.center.copy(a.up).multiplyScalar(a.r);
      }
    }
    function load(a){
      const root=SB.buildOrbiter(a.id);
      const bounds=new T.Box3().setFromObject(root);
      const center=bounds.getCenter(new V()),size=bounds.getSize(new V());
      root.position.sub(center);
      const rig=new T.Group();rig.add(root);
      rig.scale.setScalar(a.size/Math.max(size.x,size.y,size.z));
      rig.name=a.name;hub.add(rig);a.rig=rig;
      const spark=new T.Sprite(new T.SpriteMaterial({color:0xd5f6ff,fog:false,transparent:true,opacity:.86,depthWrite:false}));
      hub.add(spark);a.spark=spark;
    }
    function paint(pos,base,t){
      hub.visible=pos.distanceTo(earth.world)<252;
      if(!hub.visible)return;
      advance(t);
      hub.position.copy(earth.world).sub(base);
      for(const a of tracks){
        if(!a.rig)load(a);
        a.rig.position.copy(a.center);a.rig.quaternion.copy(a.q);
        const d=offset.copy(pos).sub(earth.world).distanceTo(a.center);
        a.spark.position.copy(a.center);a.spark.visible=d>35&&index<0;
        a.spark.scale.setScalar(.055+d*.007);a.rig.visible=d>1e-4;
      }
    }
    function follow(i){
      index=((i%tracks.length)+tracks.length)%tracks.length;
      az=[.25,-.36,2.55,2.66,2.78][index];el=[.77,.61,.54,.58,.59][index];zoom=[1.34,1.06,1,.99,1][index];
    }
    function pose(pos,cam,t){
      advance(t);
      const a=tracks[index],sn=Math.sin(az),cs=Math.cos(az);
      const w=2*Math.tan(cam.fov*Math.PI/360)*Math.min(cam.aspect,1.31);
      const range=a.size*zoom*(1.29/w+.17);
      offset.set(sn*Math.cos(el),Math.sin(el),cs*Math.cos(el)).applyQuaternion(a.q).multiplyScalar(range);
      pos.copy(earth.world).add(a.center).add(offset);
      const up=tangent.set(0,Math.cos(el),0).addScaledVector(pole.set(sn,0,cs),-Math.sin(el)).applyQuaternion(a.q);
      cam.quaternion.setFromRotationMatrix(matrix.lookAt(offset,pole.setScalar(0),up));
    }
    return {paint,follow,pose,tracks,
      turn(dx,dy){az-=dx*.006;el=clamp(el+dy*.005,-.46,1.53);},
      magnify(factor){zoom=clamp(zoom*factor,.49,2.6);},
      get active(){return tracks[index];},get index(){return index;},
      leave(){index=-1;},
      pick(ray){
        if(!hub.visible)return -1;
        let pick=-1,range=Infinity;
        for(const [i,a] of tracks.entries()){
          const at=offset.copy(a.center).add(hub.position);
          const d=ray.origin.distanceTo(at);
          if(d<range&&ray.distanceToPoint(at)<Math.max(a.size*.58,d*.012)){
            const block=ray.intersectSphere(new T.Sphere(hub.position,earth.radius),tangent);
            if(!block||block.distanceTo(ray.origin)>d){pick=i;range=d;}
          }
        }
        return pick;
      }
    };
  }
  return {orbitalTraffic};
})());
