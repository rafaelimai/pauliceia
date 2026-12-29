const assert=require('node:assert/strict');
for(const m of ['spatial','world','vehicles','perception','traffic','city','economy','incidents','effects'])require('../src/'+m+'.js');
require('../data/pauliceia.js');
World.load(PAULICEIA_OSM);
const dt=1/60,deck=World.deckEdges;
assert.equal(deck.length,5);
const [up,high,,,down]=deck;
assert.equal(up.a.heightM,0);
assert.equal(down.b.heightM,0);
assert.equal(World.point(up,up.length/2).heightM,3);
assert.equal(World.point(down,down.length/2).heightM,3);
for(const e of deck.slice(1)){
  assert(!World.signals.has(e.a.id));
  assert(World.adj.get(e.a.id).every(q=>q.deck));
}
for(const node of [up.a,down.b])assert(World.adj.get(node.id).some(q=>!q.deck));
const crossing=World.edges.find(q=>!q.deck && World.dist(high.a.x,high.a.y,q.a,q.b)<.01);
assert(crossing);
const top=World.point(high,0),bottom={...top,heightM:0,deck:false};
assert.equal(World.nearest(top.x,top.y,top).deck,true);
assert.equal(World.nearest(top.x,top.y,bottom).deck,false);
assert.equal(World.surface(bottom,top.x,top.y).heightM,0);
const side=World.point(high,high.length/2,48);
assert.equal(World.surface(top,side.x,side.y,6),null);
const actor={};
for(const edge of deck){
  for(let s=0;s<edge.length;s+=2){
    const p=World.point(edge,s,8);
    const level=World.surface(actor,p.x,p.y,6);
    assert(level);
    Object.assign(actor,level);
    if(edge===high)assert.equal(actor.heightM,6);
  }
}
assert(!actor.deck && actor.heightM===0);
for(const edge of [...deck].reverse()){
  for(let s=edge.length;s>=0;s-=2){
    const p=World.point(edge,s,-8);
    const level=World.surface(actor,p.x,p.y,6);
    assert(level);
    Object.assign(actor,level);
    if(edge===high)assert.equal(actor.heightM,6);
  }
}
assert(!actor.deck && actor.heightM===0);
const car=Object.assign(Vehicles.create('Uno',0,0),World.point(up,0,8));
for(let i=0;i<290;i++)Vehicles.step(car,{up:true},dt,World.blocked);
assert(car.deck && car.heightM>4);

const over=Object.assign(Vehicles.create('Uno',0,0),top,{v:40});
const under=Object.assign(Vehicles.create('Uno',0,0),bottom);
assert(!Vehicles.obstructs(under,top.x,top.y,0,over));
assert(!Vehicles.interaction(bottom,[],[over],[]));
const city=City.create();
city.people=[];
Effects.impacts(city,[over],null,under,dt);
assert.equal(city.impacts,0);
const eventState=Incidents.create();
const event=Incidents.add(eventState,'protest',high,0);
assert(Incidents.blocked(eventState,event.x,event.y,5,over));
assert(!Incidents.blocked(eventState,event.x,event.y,5,under));
const account=Economy.create();
account.mission={kind:'ride',stage:0,points:[top,top]};
Economy.update(account,under);
assert.equal(account.mission.stage,0);
const bike=Object.assign(Vehicles.create('Moto',0,0),top,{v:30,id:1,e:high,s:0,lane:0,offset:19,base:40});
Traffic.update([bike],dt,0,under);
assert(!bike.memory.has(-1));
assert.equal(bike.heightM,6);
World.load(require('../data/mock.json'));
assert.equal(World.deckEdges.length,0);
assert(!World.surface({},top.x,top.y).deck);
console.log('Viaduct, ramps and vertical separation OK');
