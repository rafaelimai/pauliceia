const assert=require('node:assert/strict');
for(const name of ['spatial','world','vehicles','traffic','city','effects'])require('../src/'+name+'.js');
require('../data/pauliceia.js');
World.load(PAULICEIA_OSM);
const city=City.create(),dt=1/60,e=World.start;
const p=city.people[0];
Object.assign(p,{e,s:200,state:'cross',progress:.5,side:1});
const passenger={...p,id:1,state:'aboard'};
city.people=[p,passenger];
const q=City.position(p);
const car=Vehicles.create('Uno',q.x,q.y,q.a);
const player={x:0,y:0};
Effects.impacts(city,[],car,player,dt);
assert(!p.fall);
car.v=60;car.vx=60;
Effects.impacts(city,[],car,player,dt);
assert(p.fall && !passenger.fall);
for(let i=0;i<50;i++){
  City.update(city,[],dt,i*dt);
  Effects.impacts(city,[],car,player,dt);
}
assert.equal(city.impacts,1);
assert.equal(p.progress,.5);
assert.equal(Math.abs(p.fall.angle),Math.PI/2);
assert(City.position(p).x>q.x);
for(let i=0;i<250;i++)Effects.impacts(city,[],null,player,dt);
assert(!p.fall && p.state==='cross');
City.update(city,[],dt,6);
assert(p.progress>.5);

city.people=[];
Object.assign(player,{x:q.x,y:q.y});
Effects.impacts(city,[car],null,player,dt);
assert(player.fall);
for(let i=0;i<150;i++)Effects.impacts(city,[],null,player,dt);
assert(!player.fall && player.x>q.x);

const removed=Effects.eject(city,car);
assert(removed.fall && city.people.includes(removed));
for(let i=0;i<15;i++)Effects.impacts(city,[],car,player,dt);
assert(removed.fall.height>0);
for(let i=0;i<450;i++)Effects.impacts(city,[],null,player,dt);
assert(!removed.fall && removed.state==='walk');
assert.equal(city.impacts,2);

for(const type of ['Patinete','Ambulância','Viatura']){
  const active=[Vehicles.create(type,player.x,player.y)],pool=active.slice();
  assert.equal(Vehicles.interaction(player,[],active,[]),null);
  assert.equal(Vehicles.stealCar(player,active,pool),null);
  assert.equal(active.length,1);
  assert.equal(pool.length,1);
}
car.v=0;
Effects.skid(city,car,true,0);
assert(!city.skid);
car.v=60;
Effects.skid(city,car,true,1);
car.x++;
Effects.skid(city,car,true,1+dt);
assert.equal(city.marks.length,1);
assert.equal(city.marks[0].to.length,2);
Effects.skid(city,car,false,2);
assert(!city.skid);
Effects.skid(city,car,true,3);
assert.equal(city.marks.length,1);
Effects.skid(city,null,false,4+Effects.markLife);
assert.equal(city.marks.length,0);
console.log('Pedestrian impacts, theft and skid marks OK');

// Turning at speed builds lateral slip without touching the handbrake.
const coupe=Vehicles.create('Veloz GT',1500,1800);
coupe.vx=coupe.v=110;
const road=()=>false;
for(let i=0;i<16;i++){
  Vehicles.step(coupe,{right:true},dt,road);
  Effects.skid(city,coupe,false,20+i*dt);
}
assert(coupe.sliding && city.skid && city.marks.length>0);
for(let i=0;i<90;i++){
  Vehicles.step(coupe,{},dt,road);
  Effects.skid(city,coupe,false,21+i*dt);
}
assert(!coupe.sliding && !city.skid);
for(const rain of [false,true]){
  const car=Vehicles.create('Uno',1500,1800);
  car.vy=15;
  Vehicles.step(car,{},dt,road,rain);
  assert.equal(car.sliding,rain);
}
