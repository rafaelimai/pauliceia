const assert=require('node:assert/strict');
require('../src/world.js');
require('../src/vehicles.js');
require('../src/art.js');
World.load(require('../data/mock.json'));
const dt=1/60,wall=()=>true,free=()=>false;
function moving(v,x=200){
  const car=Vehicles.create('Uno',x,200);
  car.vx=v;car.v=Math.abs(v);
  return car;
}
function hit(v){
  const car=moving(v);
  Vehicles.step(car,{},dt,wall);
  return car;
}
assert.equal(hit(3).impact,null);
assert.equal(hit(10).damage,0);
const car=hit(110),initial=car.damage;
assert(initial>hit(50).damage);
const event=car.impact;
for(let i=0;i<180;i++)Vehicles.step(car,{up:true},dt,wall);
assert.equal(car.damage,initial);
assert.equal(car.impact,event);
for(let i=0;i<20;i++)Vehicles.step(car,{},dt,free);
car.vx=-110;
Vehicles.step(car,{},dt,wall);
assert(car.damage>initial && car.impact!==event);
assert(Math.cos(car.dentAngle)<0);
const lead=moving(60,225);
const follower=moving(60);
Vehicles.step(follower,{},dt,free,false,[lead]);
assert.equal(follower.damage,0);
const headOn=moving(80);
Vehicles.step(headOn,{},dt,free,false,[moving(-80,225)]);
assert(headOn.damage>hit(80).damage);
const wreck=hit(150);
for(let i=0;i<6;i++){
  for(let j=0;j<100;j++)Vehicles.step(wreck,{up:true},dt,free);
  Vehicles.step(wreck,{},dt,wall);
}
assert.equal(wreck.damage,100);
const newCar=moving(0);
wreck.vx=0;
for(let i=0;i<300;i++){
  Vehicles.step(newCar,{up:true},dt,free);
  Vehicles.step(wreck,{up:true},dt,free);
  if(i===20)assert(wreck.v<newCar.v);
}
assert(wreck.v>0 && wreck.v<newCar.v*.5);
const smoke=[];
const g=new Proxy({arc:(...args)=>smoke.push(args)},{get:(o,k)=>o[k]??(()=>{})});
Art.vehicle(g,wreck,0,0,0,25,13,'',1);
assert.equal(smoke.length,4);
assert(smoke.flat().every(Number.isFinite));
console.log('Collision damage OK');
