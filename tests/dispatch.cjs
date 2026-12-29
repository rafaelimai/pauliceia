const assert=require('node:assert/strict');
for(const name of ['spatial','world','vehicles','perception','traffic','city','incidents','effects','dispatch','economy'])require('../src/'+name+'.js');
require('../data/pauliceia.js');
World.load(PAULICEIA_OSM);
const city=City.create(),dt=1/60,e=World.start;
assert(city.people.length>=200);
assert(city.people.every(p=>!p.e.deck));
for(const edge of [World.deckEdges[0],World.deckEdges.at(-1)]){
  const node=edge.a.heightM?edge.b:edge.a;
  const cross=World.edges.find(q=>!q.deck && q.a===node);
  assert(cross);
  assert(World.signals.has(node.id));
  for(let s=0;s<120;s++){
    const p=World.point(cross,s,8);
    const level=World.surface({},p.x,p.y,7);
    assert(level && !level.deck);
  }
  const flat=World.point(edge,node===edge.a?50:edge.length-50);
  assert.equal(flat.heightM,0);
}
const state=Dispatch.create(), incidents=Incidents.create(), active=[];
const focus=Object.assign(Vehicles.create('Uno',0,0),World.point(e,320,8));
function step(t){
  Incidents.update(incidents,t);
  Dispatch.update(state,incidents,active,focus,dt,t);
  Traffic.update(active,dt,t,focus,focus,incidents);
}
Dispatch.reportTheft(state,focus,0);
step(0);
const police=state.chase.unit;
assert(police && police.siren);
Economy.reconcile(active,[],0);
assert(active.includes(police));
for(let i=1;i<600 && state.chase;i++)step(i*dt);
assert(!state.chase && state.message==='Interceptado');
assert(!police.response && !police.siren);
active.length=0;
Dispatch.reportTheft(state,focus,10);
step(10);
const last=state.chase.target.x;
focus.x+=1100;
step(11);
assert.equal(state.chase.target.x,last);
step(25);
assert(!state.chase && state.message==='Você escapou');
active.length=0;
const event=Incidents.add(incidents,'accident',e,26);
let walking=false,treating=false,returning=false;
for(let i=0;i<1200;i++){
  step(26+i*dt);
  const call=state.calls[0];
  if(call?.unit?.treating){
    assert.equal(call.unit.v,0);
    if(call.elapsed<call.walkTime)walking=true;
    else if(call.elapsed<=call.walkTime+4)treating=true;
    else returning=true;
  }
}
assert(walking && treating && returning);
assert(!incidents.events.includes(event));
assert(!state.calls.length && !active[0].response);
const patient={e,fall:{toX:event.x,toY:event.y}};
Dispatch.reportImpact(state,patient,50);
assert(patient.fall.awaiting);
step(96);
assert(!patient.fall.awaiting);
Incidents.add(incidents,'accident',e,100);
step(100);
const ambulance=state.calls[0].unit;
incidents.events=[];
step(101);
assert(!state.calls.length && !ambulance.response);
console.log('Ramps, pedestrians, patrol pursuit and ambulance response OK');
