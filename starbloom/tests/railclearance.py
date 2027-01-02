"""Sweep both carriage envelopes through actual rendered triangles in the Earth scene."""
from journey import sync_playwright,open_scene,errors,os


def measure(p):
    p.evaluate("config.motion=false;check.port('rail-delta')")
    p.evaluate(r"""()=>{window.scanField=(g,line,spanL,spanR)=>{
     const T=THREE,V=T.Vector3,q=line.trips[0],segments=[],results=new Map();
     // Transform candidate triangles to a tangent/grade frame on each straight.
     const list=[spanL,...line.points.filter(p=>p.s>spanL&&p.s<spanR).map(p=>p.s),spanR];
     const left=new T.Box3(new V(-4.39,.13,-1),new V(-.76,4.72,1)),right=new T.Box3(new V(.76,.13,-1),new V(4.39,4.72,1));
     let max=0,min=1e9;
     for(let i=1;i<list.length;i++){
      const d=list[i]-list[i-1],s=list[i-1]+d*.5,t=SB.railPoint(q,s);
      if(d<.12)continue;
      const {cs,sn,grade}=t,frame=new T.Matrix4().set(cs,0,sn,0,-grade*sn,1,grade*cs,0,sn,0,-cs,0,0,0,0,1).multiply(new T.Matrix4().makeTranslation(-t.x,-t.y,-t.z));
      min=Math.min(min,t.y);max=Math.max(max,t.y);
      segments.push({s,t,d,frame});
     }
     const A=new V(),B=new V(),C=new V(),tri=new T.Triangle(A,B,C),M=new T.Matrix4(),R=new T.Matrix4(),K=new T.Matrix4(),tmp=new V();
     const mid=SB.railPoint(q,(spanL+spanR)/2),rad=(spanR-spanL)/2+9;
     g.scene.updateMatrixWorld(true);
     function test(o,it,path){
      const geo=o.geometry,pos=geo.attributes.position,index=geo.index;
      if(!geo.boundingSphere)geo.computeBoundingSphere();
      if(!geo.boundingSphere||!pos)return;
      if(it==null)M.copy(o.matrixWorld);else{o.getMatrixAt(it,K);M.multiplyMatrices(o.matrixWorld,K)}
      const sphere=geo.boundingSphere,r=sphere.radius*M.getMaxScaleOnAxis();
      tmp.copy(sphere.center).applyMatrix4(M);
      if(tmp.y>max+4.72+r||tmp.y<min+.13-r||Math.hypot(tmp.x-mid.x,tmp.z-mid.z)>rad+r)return;
      for(const {t,s,d,frame} of segments){
        if((tmp.x-t.x)**2+(tmp.z-t.z)**2>(d*.5+r+6)**2)continue;
        R.multiplyMatrices(frame,M);
        const e=R.elements,x=e[0]*sphere.center.x+e[4]*sphere.center.y+e[8]*sphere.center.z+e[12],z=e[2]*sphere.center.x+e[6]*sphere.center.y+e[10]*sphere.center.z+e[14];
        if(Math.abs(x)>4.39+r||Math.abs(z)>d*.5+r)continue;
        left.min.z=right.min.z=-d*.5;
        left.max.z=right.max.z=d*.5;
        const n=Math.min(index?index.count:pos.count,geo.drawRange.start+geo.drawRange.count);
        const clr=geo.attributes.color;
        for(let i=geo.drawRange.start;i+2<n;i+=3){
          const ia=index?index.getX(i):i;
          A.fromBufferAttribute(pos,ia).applyMatrix4(R);
          B.fromBufferAttribute(pos,index?index.getX(i+1):i+1).applyMatrix4(R);
          C.fromBufferAttribute(pos,index?index.getX(i+2):i+2).applyMatrix4(R);
          if(Math.max(A.y,B.y,C.y)<.13||Math.min(A.y,B.y,C.y)>4.72||Math.min(A.x,B.x,C.x)>4.39||Math.max(A.x,B.x,C.x)<-4.39)continue;
          if(!left.intersectsTriangle(tri)&&!right.intersectsTriangle(tri))continue;
          const color=clr?new T.Color().fromBufferAttribute(clr,ia).getHexString():o.material.color?.getHexString();
          const key=path+'#'+color;
          let value=results.get(key);
          if(!value){
           const f=v=>[v.x,v.y,s+v.z].map(n=>+n.toFixed(2));
           value={path,color,n:0,at:s+(A.z+B.z+C.z)/3,mesh:[geo.type,o.name,it,pos.count],first:[f(A),f(B),f(C)]};
           results.set(key,value);
          }
          value.n++;
        }
      }
     }
     function visit(o,path){
       if(!o.visible||/^(过路列车|沿线车流|Earth \/|星空)|轨旁客车/.test(o.name))return;
       if(o.userData.stock&&o.userData.stock===o)return;
       if(o.parent?.userData.stock===o||o.name.startsWith('云岫列车 / ')&&!o.userData.stock)return;
       path+=(o.name||'')+(o.name?'/':'');
       if(o.isMesh&&!o.isSkinnedMesh&&o.geometry?.attributes?.position){
         if(o.isInstancedMesh){for(let i=0;i<o.count;i++)test(o,i,path);}
         else test(o,null,path);
       }
       for(const c of o.children)visit(c,path)
     }
     visit(g.scene,'');
     return Array.from(results.values()).sort((a,b)=>b.n-a.n)
    }}""")
    p.evaluate("""()=>{
     window.inspect=(id,off,span=230)=>{
     const n=SB.railNetwork(),line=n.tracks.find(l=>l.id===id);
     let s=off;
     if(typeof off==='string')s=off==='end'?line.length:off==='mid'?line.length*.53:line.stations[Number(off.slice(1))].s;
     const g=check.ground;
     const point=SB.railPoint(line.trips[0],s);
     g.feet.copy(point);
     for(let i=0;i<14;i++)g.walk(check.cam,0,0,-point.yaw,0,.015);
     const from=Math.max(-99,s-span),to=Math.min(line.length+99,s+span);
     return [Math.round(s),g.area?.name,g.trackside.tiles.size,g.trackside.platforms.size,scanField(g,line,from,to)];
     }
    }""")
    tracks=p.evaluate("""()=>SB.railNetwork().tracks.map(l=>[l.id,l.stations.length])""")
    extended=os.getenv('STARBLOOM_ALL_TRACKS')
    if extended:
        check_ridges(p)
    if extended=='dense':
        p.evaluate("""()=>{window.extraScans=id=>{
           const l=SB.railNetwork().tracks.find(a=>a.id===id),tests=new Set();
           const add=s=>{if(s>175&&s<l.length-173)tests.add(Math.round(s))};
           for(let i=0;i<l.stations.length;i++){
             const s=l.stations[i].s;
             for(const offset of [-1037,-629,-320,321,680,1089])add(s+offset);
             if(!i)continue;
             const a=l.stations[i-1].s,b=s-a;
             for(const r of [.17,.407,.725])add(a+b*r);
           }
           return [...tests].sort((a,b)=>a-b);
        }}""")
    total=0
    hits=[]
    for index,(line,n) in enumerate(tracks):
        probes=[[0,307,'mid','end'][index%4]]
        if extended:
            probes=[0,307,700,'mid','end']+['s'+str(i) for i in range(1,n-1)]
        elif line in ('hainan','amber','sea','mist','guinan','zhengyu','link-hukun-amber'):
            probes=[0,307,'mid','end']
        # The distant Great Wall mesh was crossing the Jingzhang track at
        # both sides of this station, outside the station-only sample.
        if line=='jingzhang':
            probes.extend([59686,60403])
        if extended=='dense':
            probes.extend(p.evaluate('id=>extraScans(id)',line))
        for off in probes:
            m,site,blocks,stations,items=p.evaluate("([id,s])=>inspect(id,s)",[line,off])
            total+=1
            if items:
                print('intrusion',line,off,m,site,blocks,stations,items[:2],flush=True)
                hits.append((line,off))
        if extended:
            print('checked',total,'windows',len(hits),'obstructions',flush=True)
    assert not hits,hits
    print('PASS',total,'clear windows over',len(tracks),'railway alignments',flush=True)


def check_ridges(p):
    sites=p.evaluate("""()=>SB.earthPlaces.filter(a=>SB.hills?.[a.monument?.key]).map(p=>p.id)""")
    count=0
    for id in sites:
        checked=p.evaluate("""id=>{
          check.port(id);
          const g=check.ground,p=g.area,n=SB.railNetwork(),key=p.monument.key;
          g.scene.updateMatrixWorld(true);
          const land=g.scene.getObjectByName('山际线 · '+key);
          if(!land)throw Error('missing relief '+id);
          let count=0;
          for(const {line} of n.near(p.x,p.z,8620)){
            const pts=line.points.filter(t=>Math.abs(t.x-p.x)<6500&&Math.abs(t.z-p.z)<6500);
            if(!pts.length)continue;
            const from=Math.max(0,pts[0].s-840),to=Math.min(line.length,pts.at(-1).s+840);
            for(let s=from;s<to;s+=5000){
              const result=scanField({scene:land},line,s,Math.min(to,s+5000));
              if(result.length)throw Error('ridge intrusion '+JSON.stringify(result[0]));
            }
            count+=pts.length;
          }
          return count;
        }""",id)
        count+=checked
    assert count>0
    print('PASS',len(sites),'relief meshes and',count,'nearby railway samples',flush=True)


if __name__=='__main__':
    with sync_playwright() as api:
        b=api.chromium.launch(channel=os.getenv('BROWSER','chrome'),args=['--enable-unsafe-swiftshader'])
        p=open_scene(b,1220,725)
        p.set_default_timeout(90000)
        p.evaluate("check.jump('ocean')")
        measure(p)
        b.close()
    assert not errors,errors
