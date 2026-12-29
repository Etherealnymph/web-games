// Capture the games' own level builders at pack time. No network or cross-frame
// reads are necessary for these parts of the continuous Earth scene.
'use strict';
const B=require('../../breakwater/battle'),I=require('../../island-command/models/src/catalog');
const S=require('../../signal-journey/link'),C=require('../../simquest/model');
const moon=require('../../lunar-descent/src/flight').sites[0];
const terrain=require('../../lunar-descent/src/terrain').create(moon);
const belt=require('../../riftwing/src/combat').asteroids(3);
const field=require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../../../web-education/field-drift/game.js'),'utf8');
const round=n=>Math.round(n*100)/100;
const xy=(x,z)=>[round(x),round(z)];
function grid(radius,n,step,sample){
  const a=Buffer.alloc((n+1)**2);
  let k=0;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const h=sample((2*i/n-1)*radius,(2*j/n-1)*radius);
    if(!Number.isFinite(h))throw Error('invalid terrain');
    a[k++]=Math.max(0,Math.min(255,Math.round(h/step)+20));
  }
  return {radius,n,step,bytes:a.toString('base64')};
}
const zones={};
for(let i=0;i<3;i++){
  const {points,buildings}=B.layout(i),scale=.4;
  const sites=points.map(({name,x,z})=>[name,...xy(x*scale,z*scale)]);
  const blocks=buildings.map(({x,z,w,d,h,kind})=>[...xy(x*scale,z*scale),...xy(w*scale,d*scale),round(h*.65),kind]);
  const land=grid(448,160,.0625,(x,z)=>B.ground(x/scale,z/scale,i)*scale);
  zones['front'+i]={radius:448,entry:[0,373],sites,blocks,land,links:[[0,1],[1,2],[2,3],[3,4]]};
  const isles=I.missions[i].layout.map(([x,z,r],j)=>[['蓝方基地','A 据点','B 据点','C 据点','红方基地'][j],...xy(x*1.86,z*1.86),round(1.86*r)]);
  zones['isles'+i]={radius:236,entry:[0,194],sites:isles,links:I.links};
}
global.window=global;global.MW={};
for(const file of ['util','flight','coast'])require('../../mini-world/js/'+file);
const coast=new MW.Coast();
zones.windward={radius:1056,entry:[0,610],
  land:grid(1056,176,1,(x,z)=>coast.height(x,z)),
  sites:MW.sights.map(({name,x,z})=>[name,x,z]),
  courses:MW.courses.map(({name,radius,gold,silver,path,gates})=>({name,radius,gold,silver,
    start:path[0],gates:gates.map(({x,y,z,yaw})=>[x,y,z,round(yaw)])}))};
const chip=C.components.map(({id,name,x,z})=>[id,name,...xy(x*11,z*12-17)]);
const signals=S.stages.map(({name,from,to,length,parts},i)=>({
  name,from,to,parts,path:Array.from({length:65},(_,j)=>
    xy((i-1.5)*46+S.route(length*j/64,i)*1.75,75-j*2.55))
}));
const nodes=JSON.parse(field.match(/points:(\[\[.*?\]\])/)[1].replace(/([^\d])\./g,'$10.'));
module.exports={zones,chip,signals,nodes,
  moon:grid(31,40,.077,(x,z)=>terrain.height(x*16,z*16)*.13),
  rocks:belt.map(({pos:{x,y,z},r})=>[round(x*.2),round(y*.08+105),round(z*.2),round(r*.31)])
    .filter(([x,y,z])=>Math.max(Math.abs(x),Math.abs(z))<112&&y>46)
};
