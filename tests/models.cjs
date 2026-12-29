const assert=require('node:assert/strict');
const fs=require('node:fs');
for(const m of ['world','vehicles','traffic','economy','art'])require('../src/'+m+'.js');
require('../data/pauliceia.js');
World.load(PAULICEIA_OSM);
const html=fs.readFileSync('index.html','utf8');
const fleet=Traffic.populate(180);
const names=['Carga','Pingo','Uno','Trilha','Corolla','Veloz GT'];
const bodies=new Set();
let previous=0, sprint=Infinity;
for(const name of names){
  assert(html.includes('<option>'+name+'</option>'));
  const model=fleet.find(v=>v.type===name);
  assert(model && model.base>0);
  const stats=Vehicles.performance(name);
  assert(stats.maxKmh>previous && stats.secondsTo60<sprint);
  previous=stats.maxKmh;sprint=stats.secondsTo60;
  const driver=Vehicles.stealCar(model,[model],[model]);
  assert.equal(driver.type,name);
  const traces=[];
  const g=new Proxy({}, {get:(o,k)=>(...args)=>traces.push([k,...args])});
  const [length,width]=Vehicles.specs[name];
  Art.vehicle(g,driver,0,0,0,length,width);
  bodies.add(JSON.stringify(traces));
}
assert.equal(bodies.size,names.length);
assert.equal(Vehicles.performance('Patinete').secondsTo60,null);
assert(Math.max(...fleet.filter(v=>v.type==='Carga').map(v=>v.base))<
       Math.min(...fleet.filter(v=>v.type==='Veloz GT').map(v=>v.base)));
const roofs=new Set();
function paint(p){
  const commands=[];
  let depth=0;
  const g=new Proxy({}, {get:(o,k)=>(...args)=>{
    if(k==='save')depth++;
    if(k==='restore')depth--;
    assert(args.every(arg=>typeof arg!=='number'||Number.isFinite(arg)));
    commands.push([k,...args]);
  }});
  Art.building(g,p);
  assert.equal(depth,0);
  return JSON.stringify(commands);
}
for(const p of World.buildings){
  const shape=JSON.stringify(p);
  const first=paint(p);
  assert.equal(first,paint(p));
  assert.equal(JSON.stringify(p),shape);
  roofs.add(first.length);
}
assert(roofs.size>=5);
paint([{x:0,y:0},{x:20,y:-7},{x:36,y:4},{x:10,y:19},{x:0,y:0}]);
console.log('Vehicle performance, fleet and procedural buildings OK');
