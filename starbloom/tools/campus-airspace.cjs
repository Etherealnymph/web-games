'use strict';
// Same 96 m tiles and 1.5 m cells as airspace.js. Derive the clearance
// from the whole static mesh, before range or view culling hides its roof.
// A second plane records low overhangs for the chase camera under bridges.
module.exports=function survey(map,pack,base){
  const [ox,oz,angle]=map.axis,c=Math.cos(angle),s=Math.sin(angle),unit=1.5;
  const w=Math.ceil(2*map.rx/unit)+2,h=Math.ceil((map.south+map.north)/unit)+2;
  const stride=Math.ceil(w/64),tiles=new Map();
  function put(x,z,y,mask){
    if(x<0||x>=w||z<0||z>=h)return;
    const k=(z>>6)*stride+(x>>6),i=(z&63)*64+(x&63);
    let a=tiles.get(k);
    if(!a){
      a={top:new Uint16Array(4096),deck:new Uint32Array(4096)};
      tiles.set(k,a);
    }
    if(y>a.top[i])a.top[i]=y;
    a.deck[i]|=mask;
  }
  // Clip the projected triangle to each row. An oblique viaduct must
  // leave the ground beside it open to approaching aircraft.
  const x=new Float64Array(4),z=new Float64Array(4);
  function face(p,i,j,k){
    const a=p[i+1],b=p[j+1],d=p[k+1];
    const high=Math.max(a,b,d),low=Math.min(a,b,d);
    if(high<.32||high>660)return;
    const top=Math.ceil(high*8),mask=low>=2&&low<18&&high-low<.72?1<<(Math.floor(low*2)-4):0;
    x[0]=x[3]=p[i];x[1]=p[j];x[2]=p[k];
    z[0]=z[3]=p[i+2];z[1]=p[j+2];z[2]=p[k+2];
    const min=Math.floor(Math.min(z[0],z[1],z[2])),max=Math.floor(Math.max(z[0],z[1],z[2]));
    if(min>=h||max<0)return;
    for(let row=Math.max(min,0);row<=Math.min(max,h-1);row++){
      let l=Infinity,r=-Infinity;
      for(let q=0;q<3;q++){
        if(z[q]>=row&&z[q]<=row+1){
          l=Math.min(l,x[q]);r=Math.max(r,x[q]);
        }
        const dz=z[q+1]-z[q];
        if(!dz)continue;
        for(let line=row;line<=row+1;line++){
          const t=(line-z[q])/dz;
          if(t<=0||t>=1)continue;
          const v=x[q]+(x[q+1]-x[q])*t;
          l=Math.min(l,v);r=Math.max(r,v);
        }
      }
      for(let u=Math.max(0,Math.floor(l));u<=Math.min(w-1,Math.floor(r));u++)put(u,row,top,mask);
    }
  }
  return {
    record(pos,ix,nodes){
      const q=new Float32Array(pos.length);
      for(const m of nodes||[null]){
        for(let i=0;i<q.length;i+=3){
          const u=pos[i],v=pos[i+1],t=pos[i+2];
          const x=(m?m[0]*u+m[3]*v+m[6]*t+m[9]:u)-ox;
          const z=(m?m[2]*u+m[5]*v+m[8]*t+m[11]:t)-oz;
          q[i]=(c*x-s*z+map.rx)/unit+1;
          q[i+1]=(m?m[1]*u+m[4]*v+m[7]*t+m[10]:v)+base;
          q[i+2]=(s*x+c*z+map.north)/unit+1;
        }
        for(let i=0;i<ix.length;i+=3)face(q,ix[i]*3,ix[i+1]*3,ix[i+2]*3);
      }
    },
    finish(){
      map.clearance={};
      for(const [id,{top,deck}] of tiles){
        const buf=Buffer.alloc(4096*6);
        for(let i=0;i<4096;i++){
          buf[i]=top[i]&255;buf[i+4096]=top[i]>>8;
          for(let j=0;j<4;j++)buf[i+(2+j)*4096]=(deck[i]>>>(8*j))&255;
        }
        map.clearance[id]=pack(buf);
      }
    }
  };
};
