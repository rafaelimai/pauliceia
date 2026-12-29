const assert=require('node:assert/strict');
for(const m of ['spatial','world','vehicles','perception','traffic','incidents','art','economy'])require('../src/'+m+'.js');
require('../data/pauliceia.js');
World.load(PAULICEIA_OSM);
const dt=1/60;
function agent(type,id,e,s,lane=0,siren=false){
  const offset=Traffic.responseTrack(e,lane,type,siren);
  const p=World.point(e,s,offset);
  return Object.assign(Vehicles.create(type,p.x,p.y,p.a),{id,e,s,offset,lane,siren,base:36});
}
const fleet=Traffic.populate(180);
for(const type of ['Ambulância','Viatura']){
  const o=fleet.find(q=>q.type===type);
  assert(o);
  Traffic.update([o],dt,90-o.dispatchPhase);
  assert(o.siren);
  Traffic.update([o],dt,125-o.dispatchPhase);
  assert(!o.siren);
}
const e=World.start;
function pass(type,edge){
  const unit=agent(type,8,edge,80,0,true);
  const left=agent('Uno',3,edge,210),right=agent('Uno',4,edge,210,1);
  const list=[unit,left,right], initial=[left.offset,right.offset];
  const incidents=Incidents.create();
  let opened=false,passed=false;
  for(let i=0;i<345;i++){
    Traffic.update(list,dt,i*dt,null,null,incidents);
    if(i===0)assert(!left.yielding && !right.yielding);
    if(left.offset<initial[0]-1 && right.offset>initial[1]+5)opened=true;
    for(const q of [left,right]){
      assert(Vehicles.penetration(unit,unit.x,unit.y,unit.a,q)<=0,'contact during pass');
    }
    if(unit.s>right.s+40)passed=true;
  }
  assert(opened && passed,'cars must open a gap and allow the unit through');
  assert(!left.yielding && !right.yielding);
  assert.equal(left.offset,initial[0]);assert.equal(right.offset,initial[1]);
}
pass('Ambulância',e);
pass('Viatura',World.edges.find(q=>q.name==='Marginal Sul' && q.length>550));
const car=agent('Uno',3,e,240,1), quiet=agent('Viatura',8,e,110);
for(let i=0;i<80;i++)Traffic.update([car,quiet],dt,i*dt);
assert(!car.yielding);
const player=agent('Ambulância',10,e,car.s-115,0,true);
delete player.e;
for(let i=80;i<180;i++)Traffic.update([car],dt,i*dt,player);
assert(car.yielding && car.offset>30);
player.siren=false;
for(let i=180;i<330;i++)Traffic.update([car],dt,i*dt,player);
assert(!car.yielding && car.offset===30);
const remote=agent('Uno',20,e,350), siren=agent('Viatura',21,e,50,0,true);
Perception.observe(remote,[siren],0);
assert(!remote.memory.has(siren.id));
const red=Array.from({length:24},(_,i)=>i).find(t=>!Traffic.green(e,t));
const waiting=agent('Ambulância',7,e,e.length-100,0,true);
for(let i=0;i<180;i++)Traffic.update([waiting],dt,red);
assert(!waiting.turn && waiting.v===0);
console.log('Emergency traffic OK');

// An active response wins a simultaneous request, never an occupied node.
const node=World.edges.find(q=>!World.signals.has(q.b.id) && World.adj.get(q.b.id)?.length===4).b;
const incoming=World.edges.filter(q=>q.b===node);
const first=agent('Uno',1,incoming[0],incoming[0].length-22);
const priority=agent('Viatura',2,incoming[1],incoming[1].length-22,0,true);
Traffic.update([first,priority],dt,0);
assert(priority.turn && !first.turn);
const other=agent('Ambulância',0,incoming[2],incoming[2].length-22,0,true);
Traffic.update([first,other,priority],dt,dt);
assert(priority.turn && !other.turn && !first.turn);
const single=World.edges.find(q=>q.lanes===1 && q.length>450);
const civilian=agent('Uno',1,single,210);
const responder=agent('Viatura',2,single,80,0,true);
for(let i=0;i<165;i++){
  Traffic.update([civilian,responder],dt,i*dt);
  assert(Vehicles.penetration(civilian,civilian.x,civilian.y,civilian.a,responder)<=0);
}
assert(civilian.offset>8 && responder.s<civilian.s);
