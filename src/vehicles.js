(function(G){
// Length, width, acceleration, speed cap, steering rate, lateral grip.
// Distances in world units (4 per metre), time in seconds, angles in radians.
const cars=['Uno','Corolla','Pingo','Carga','Trilha','Veloz GT'];
const specs={
  Pingo:[21,12,93,120,3.25,7.8],
  Carga:[35,15,68,110,1.95,6.2],
  Trilha:[34,15,123,185,2.35,6.6],
  'Veloz GT':[30,14,202,270,2.85,8.4],
  Ambulância:[36,15,115,175,2.4,7],Viatura:[31,14,150,205,2.6,7],Uno:[25,13,110,150,2.8,7],Corolla:[32,15,145,210,2.5,6],Moto:[15,6,160,220,3.5,9],Articulado:[76,20,55,95,1.2,9],Patinete:[9,4,45,45,4,12]};function emergency(type){return type==='Ambulância'||type==='Viatura'}
const paint={Pingo:'#60c5b2',Carga:'#ebe5cf',Trilha:'#cb6737','Veloz GT':'#e43744'};
function create(type,x,y,a=0,color=paint[type]||'#e3b34d'){return{type,siren:false,damage:0,impact:null,contact:false,x,y,a,color,vx:0,vy:0,v:0,tail:a,aware:false,stuck:0}}function radius(type){let [l,w]=specs[type];return Math.hypot(l,w)/2}
// Signed overlap of oriented vehicle rectangles in world units.
// A negative projection on any separating axis means there is a gap.
function penetration(o,x,y,a,q){
  const dx=q.x-x,dy=q.y-y;
  const [l,w]=specs[o.type], [ql,qw]=specs[q.type];
  const c=Math.abs(Math.cos(a-q.a)),s=Math.abs(Math.sin(a-q.a));
  const u=Math.cos(a),v=Math.sin(a),qu=Math.cos(q.a),qv=Math.sin(q.a);
  return Math.min(
    (l+c*ql+s*qw)/2-Math.abs(dx*u+dy*v),
    (w+s*ql+c*qw)/2-Math.abs(dy*u-dx*v),
    (ql+c*l+s*w)/2-Math.abs(dx*qu+dy*qv),
    (qw+s*l+c*w)/2-Math.abs(dy*qu-dx*qv)
  );
}
function obstructs(o,x,y,a,q){
  if(!World.sameLevel(o,q) || Math.abs(x-q.x)>80 || Math.abs(y-q.y)>80)return false;
  const depth=penetration(o,x,y,a,q);
  // Allow an existing contact to separate instead of bouncing every step.
  return depth>0 && depth>=penetration(o,o.x,o.y,o.a,q);
}
// Arcade damage uses closing speed in km/h, sampled before the rebound.
// Re-arm only after a short stretch of unobstructed movement.
function impact(o,other){
  o.contact=true;
  o.freeTime=0;
  let speed=Math.hypot(o.vx,o.vy);
  let dx=o.vx,dy=o.vy;
  if(other){
    dx=other.x-o.x;dy=other.y-o.y;
    const vx=other.e?Math.cos(other.a)*other.v:other.vx;
    const vy=other.e?Math.sin(other.a)*other.v:other.vy;
    speed=Math.max(0,((o.vx-vx)*dx+(o.vy-vy)*dy)/(Math.hypot(dx,dy)||1));
  }
  const kmh=speed*.9;
  if(kmh<5)return;
  const angle=Math.atan2(dy,dx)-o.a;
  o.impact={kmh,angle};
  if(o.type!=='Patinete' && kmh>=10){
    o.damage=Math.min(100,o.damage+Math.round((kmh-5)*.35));
    o.dentAngle=angle;
  }
}
function step(o,k,dt,blocked,rain=false,others=[]){
  if(o.unloading>0){o.unloading=Math.max(0,o.unloading-dt);return;}
  let [l,w,acc,max,turn,grip]=specs[o.type];
  acc*=1-.55*o.damage/100;
  max*=1-.65*o.damage/100;
  const forward=Math.cos(o.a)*o.vx+Math.sin(o.a)*o.vy;
  o.a+=((+!!k.right)-(+!!k.left))*turn*World.clamp(forward/25,-1,1)*dt;
  const x=Math.cos(o.a),y=Math.sin(o.a);
  let f=x*o.vx+y*o.vy,side=-y*o.vx+x*o.vy;
  if(rain){grip*=.5;acc*=.8;}
  // Lateral speed in world units/s. Separate thresholds avoid chatter as
  // traction returns, and allow a handbrake slide to outlast the key press.
  const slipLimit=(rain?12:18)*(o.sliding ? .55 : 1);
  o.sliding=o.type!=='Patinete' && Math.abs(side)>slipLimit;
  if(o.sliding)grip*=.58;
  f+=(k.up?acc:0)*dt-(k.down?(f>0?acc*2:acc*.6):0)*dt;
  f=World.clamp(f,-max*.3,max)*Math.exp(-(k.hand?2:.35)*dt);
  side*=Math.exp(-(k.hand?.7:grip)*dt);
  o.vx=x*f-y*side;o.vy=y*f+x*side;
  const nx=o.x+o.vx*dt,ny=o.y+o.vy*dt;
  const level=World.surface(o,nx,ny,w/2);
  const occupied=(px,py)=>others.find(q=>obstructs(o,px,py,o.a,q));
  const other=occupied(nx,ny);
  const blockedNow=!level || other || blocked(nx,ny,radius(o.type)) ||
    blocked(nx+x*l*.4,ny+y*l*.4,w/2) || blocked(nx-x*l*.4,ny-y*l*.4,w/2);
  if(blockedNow){
    if(!o.contact)impact(o,other);
    else o.freeTime=0;
    o.stuck+=dt;o.vx*= -.2;o.vy*= -.2;o.sliding=false;
    if(o.stuck>.8){
      const bx=o.x-x*Math.min(8,Math.abs(f)*dt*2),by=o.y-y*Math.min(8,Math.abs(f)*dt*2);
      const back=World.surface(o,bx,by,w/2);
      if(back && !blocked(bx,by,radius(o.type)) && !occupied(bx,by)){
        Object.assign(o,back,{x:bx,y:by,stuck:0});
      }
    }
  }else{
    if(o.contact){
      o.freeTime+=dt;
      if(o.freeTime>=.25)o.contact=false;
    }
    Object.assign(o,level,{x:nx,y:ny,stuck:0});
  }
  o.v=Math.hypot(o.vx,o.vy);
  o.tail+=Math.atan2(Math.sin(o.a-o.tail),Math.cos(o.a-o.tail))*Math.min(1,dt*(.5+o.v/15));
}
// Use the same dry, level, unobstructed acceleration as the 60 Hz game loop.
function performance(type){
  const model=create(type,0,0),keys={up:true},clear=()=>false;
  let secondsTo60=null;
  for(let tick=1;tick<=600;tick++){
    step(model,keys,1/60,clear);
    if(secondsTo60===null && model.v*.9>=60)secondsTo60=tick/60;
  }
  return {maxKmh:Math.round(model.v*.9),secondsTo60};
}
G.Vehicles={specs,cars,performance,emergency,create,radius,step,obstructs,penetration};})(globalThis);

// The whole car can be approached from either side, including while moving.
(function(G) {
  const reach = 32; // world units from the centre of the car (8 m)
  function rear(bus){
    const a=bus.tail??bus.a;
    return {x:bus.x-20*Math.cos(bus.a)-18*Math.cos(a),
            y:bus.y-20*Math.sin(bus.a)-18*Math.sin(a),a};
  }
  function distanceTo(player,vehicle){
    if(!World.sameLevel(player,vehicle))return Infinity;
    const d=q=>Math.hypot(q.x-player.x,q.y-player.y);
    return vehicle.type==='Articulado'?Math.min(d(vehicle),d(rear(vehicle))):d(vehicle);
  }
  const stealable=new Set([...G.Vehicles.cars,'Moto','Articulado']);
  function nearbyCar(player, traffic) {
    let nearest = null, distance = reach;
    for (const car of traffic) {
      if (!stealable.has(car.type)) continue;
      const d = distanceTo(player,car);
      if (d <= distance) {
        distance = d;
        nearest = car;
      }
    }
    return nearest;
  }

  function interaction(player, parked, traffic, scooters) {
    const distance = q => distanceTo(player,q);
    const car = nearbyCar(player,traffic);
    let target = car, limit = car ? distance(car) : 45;
    for (const q of parked) {
      const d = distance(q);
      if (d < limit || (target === car && car && d === limit)) {
        target = q;
        limit = d;
      }
    }
    if (target) return {target, action:target === car ? 'steal' : 'enter'};
    const scooter = scooters.find(q=>q.available && distance(q)<35);
    return scooter ? {target:scooter,action:'rent'} : null;
  }

  function stealCar(player, traffic, pool) {
    const car = nearbyCar(player, traffic);
    if (!car) return null;
    // Remove the AI from both lists so demand reconciliation cannot respawn it.
    traffic.splice(traffic.indexOf(car), 1);
    const slot = pool.indexOf(car);
    if (slot >= 0) pool.splice(slot, 1);
    const vehicle = G.Vehicles.create(car.type,car.x,car.y,car.a,car.color);
    vehicle.deck=car.deck;vehicle.heightM=car.heightM;
    if(car.type==='Articulado'){
      vehicle.tail=car.tail??car.a;
      vehicle.passengers=car.passengers?.splice(0)??[];
      if(vehicle.passengers.length)return vehicle;
    }
    // Traffic stores scalar speed. Player physics uses world-space velocity.
    vehicle.v = car.v;
    vehicle.vx = car.v * Math.cos(car.a);
    vehicle.vy = car.v * Math.sin(car.a);
    return vehicle;
  }
  Object.assign(G.Vehicles, {nearbyCar, interaction, stealCar, rear});
})(globalThis);
