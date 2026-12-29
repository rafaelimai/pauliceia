const assert = require('node:assert/strict');
for (const m of ['spatial','world','vehicles','perception','traffic','city','art','render','dashboard']) require('../src/'+m+'.js');
require('../data/pauliceia.js');
World.load(PAULICEIA_OSM);
const {roads,edges,start,signals,rivers,parks,bridges,buildings} = World;
assert.equal(start.name,'Av. Paulista');
assert(start.cycle && start.lanes===2);
assert(edges.some(e=>e.name==='Av. Faria Lima' && e.cycle));
assert(edges.some(e=>e.name==='Av. 23 de Maio' && e.lanes===3));
assert(roads.some(r=>r.name==='Elevado Minhocão' && r.bridge==='viaduct'));
assert(signals.size>=10 && parks.length>=3);
assert.equal(bridges.length,3);
assert.equal(rivers.length,1);
const riverPoint = rivers[0].p[2];
assert(World.blocked(riverPoint.x,riverPoint.y));
for (const bridge of bridges) {
  const [a,b] = bridge.p;
  assert(!World.blocked((a.x+b.x)/2,(a.y+b.y)/2,15));
}
const north = edges.filter(e=>e.name==='Marginal Norte');
const south = edges.filter(e=>e.name==='Marginal Sul');
assert(north.length && south.length);
assert(north.every(e=>e.one && e.b.x<e.a.x));
assert(south.every(e=>e.one && e.b.x>e.a.x));
const player = World.point(start,start.length/2,start.w/2+7);
const car = World.point(start,start.length/2+18,Traffic.offset(start,1,'Uno'));
assert(!World.blocked(player.x,player.y,3));
assert(!World.blocked(car.x,car.y,Vehicles.radius('Uno')));
assert(Math.hypot(player.x-car.x,player.y-car.y)<45);
assert.equal(World.nearest(player.x,player.y).name,start.name);

// Every intersection must be reachable in both directions, even on the river loop.
for(const origin of World.adj.keys()){
  const seen=new Set([origin]);
  for(const id of seen) for(const e of World.adj.get(id)) seen.add(e.b.id);
  assert.equal(seen.size,World.adj.size);
}
for(const e of edges){
  for(const p of buildings) for(const v of p)
    assert(World.dist(v.x,v.y,e.a,e.b)>e.w/2+10,e.name);
  for(let i=0;i<=20;i++){
    const p=World.point(e,e.length*i/20);
    assert(!World.blocked(p.x,p.y,e.w/2),e.name);
  }
}
const cars = Traffic.populate(500);
assert.equal(new Set(cars.map(o=>o.e)).size,edges.length);
const city = City.create();
const labels = new Set();
const g = new Proxy({fillText:s=>labels.add(s)}, {get:(o,k)=>o[k]??(()=>{})});
const canvas = {width:1200,height:900,getContext:()=>g};
for(const road of roads.filter(r=>r.w>=60)){
  const [a,b]=road.p;
  Render.draw(canvas,{player:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},traffic:[],parked:[],time:0,city});
  assert(labels.has(road.name),road.name);
}
Dashboard.drawMap(canvas,player);
World.load(require('../data/mock.json'));
assert.equal(World.start,null);
assert(!World.rivers.length && !World.bridges.length && !World.parks.length);
assert.equal(World.edges.length,76);
console.log('Pauliceia OK');
