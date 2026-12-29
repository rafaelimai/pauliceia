const assert=require('node:assert/strict');
for(const m of ['spatial','world','vehicles','perception','traffic','incidents','economy'])require('../src/'+m+'.js');
World.load(require('../data/mock.json'));
const dt=1/60;
function car(e,id,s,lane=0,type='Uno',base=40){
  const offset=Traffic.offset(e,lane,type);
  return Object.assign(Vehicles.create(type,0,0),World.point(e,s,offset),{id,e,s,lane,offset,base,turn:null});
}
const multi=World.edges.find(e=>e.lanes===2 && e.cycle);
function corridor(e,blocker='Uno'){
  const list=[];
  for(const s of [150,200,250]){
    list.push(car(e,list.length,s,0,blocker,0),car(e,list.length+1,s,1,'Uno',0));
  }
  const bike=car(e,10,65,0,'Moto');
  list.push(bike);
  const incidents=Incidents.create();
  for(let i=0;i<360;i++){
    Traffic.update(list,dt,i*dt,null,null,incidents);
    for(const q of list.slice(0,-1)){
      if(Math.abs(bike.s-q.s)<(15+Vehicles.specs[q.type][0])/2)
        assert(Math.abs(bike.offset-q.offset)>=(6+Vehicles.specs[q.type][1])/2);
    }
  }
  return bike.s;
}
const center=World.edges.find(e=>!World.signals.has(e.b.id) && World.adj.get(e.b.id)?.length===4).b;
const approaches=World.edges.filter(e=>e.b===center);
function junction(reverse,withIncidents){
  const list=approaches.map((e,id)=>car(e,id,e.length-22));
  if(reverse)list.reverse();
  const initial=list.map(o=>o.e);
  const order=[];
  const incidents=withIncidents?Incidents.create():undefined;
  for(let i=0;i<1200;i++){
    Traffic.update(list,dt,i*dt,null,null,incidents);
    const turning=list.filter(o=>o.turn && o.e.b===center);
    assert(turning.length<=1,'conflicting turns');
    if(turning.length && order.at(-1)!==turning[0].id)order.push(turning[0].id);
    if(list.every((o,k)=>o.e!==initial[k]))return order;
  }
  assert.fail('junction did not clear');
}
assert(corridor(multi)>270,'motorcycle stuck between queues');
assert(corridor(multi,'Articulado')<110,'insufficient space beside bus');
assert.deepEqual(junction(false,true),junction(true,false));

// A full exit cannot consume the reservation, and removing the blocker
// should let a waiting vehicle cross even when Incidents is omitted.
for(const incidents of [undefined,Incidents.create()]){
  const e=approaches[0],o=car(e,0,e.length-22);
  const exit=World.adj.get(center.id).find(q=>q.b!==e.a);
  const blocker=car(exit,20,22,0,'Uno',0);
  for(let i=0;i<60;i++)Traffic.update([o,blocker],dt,i*dt,null,null,incidents);
  assert(!o.turn && o.e===e);
  if(incidents)assert(incidents.blockedTurns>0);
  Traffic.update([o],dt,1,null,null,incidents);
  assert(o.turn);
  const candidate=car(exit,30,0);
  const active=[o];
  Economy.reconcile(active,[candidate],2);
  assert.equal(active.length,1);
  for(let i=1;i<=300;i++)Traffic.update(active,dt,1+i*dt,null,null,incidents);
  assert.equal(o.e,exit);
}

const single=World.edges.find(e=>e.lanes===1 && World.edges.some(q=>q.a===e.b && q.b===e.a));
const opposite=World.edges.find(q=>q.a===single.b && q.b===single.a);
const bus=car(single,21,single.length/2-60,0,'Articulado');
const oncoming=car(opposite,22,opposite.length/2-60);
for(let i=0;i<300;i++)Traffic.update([bus,oncoming],dt,i*dt);
assert(bus.s>single.length/2 && oncoming.s>single.length/2);
const leader=car(single,31,150,0,'Uno',0);
const follower=car(single,32,70,0,'Moto');
for(let i=0;i<240;i++)Traffic.update([leader,follower],dt,i*dt);
assert(follower.s<=leader.s-25);
const bike=car(multi,33,multi.length-80,0,'Moto');
const red=Array.from({length:24},(_,i)=>i).find(t=>!Traffic.green(multi,t));
assert(Number.isFinite(red));
for(let i=0;i<240;i++)Traffic.update([bike],dt,red);
assert(!bike.turn && bike.s<=multi.length-22 && bike.v===0);

// The vehicle rectangles fit side by side even when bounding circles overlap.
const player=Vehicles.create('Uno',0,0);
const motorbike=Vehicles.create('Moto',0,11);
assert(!Vehicles.obstructs(player,1,0,0,motorbike));
const ahead=Vehicles.create('Uno',24,0);
assert(Vehicles.obstructs(player,1,0,0,ahead));
assert(!Vehicles.obstructs(player,-1,0,0,ahead));
Vehicles.step(player,{down:true},dt,()=>false,false,[ahead]);
assert(player.x<0);

const front=car(single,34,150),rear=car(single,35,145);
Traffic.resolveCollisions([front,rear]);
const resolved=rear.s;
Traffic.resolveCollisions([rear,front]);
assert.equal(rear.s,resolved);
assert.equal(front.s,150);
assert.equal(front.s-rear.s,25);

require('../data/pauliceia.js');
World.load(PAULICEIA_OSM);
const marginal=World.edges.find(e=>e.name==='Marginal Sul' && e.length>400);
assert(corridor(marginal)>270);
console.log('Motorcycle filtering and junction reservations OK');
