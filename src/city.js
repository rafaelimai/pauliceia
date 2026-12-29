(function(G){
function curb(e,node){
  // Stop walkers before the intersecting carriageway, including wide avenues.
  return Math.min(e.length*.3,(node.junctionWidth||e.w)/2+16);
}
function create(){let edges=World.edges.filter(e=>e.length>100 && !e.deck), stops=edges.filter((e,i)=>i%4===0).map(e=>({e,s:e.length*.55,waiting:0}));// Keep the original test grid and imported maps at their previous population.
const avenues=edges.filter(e=>e.cycle || e.name==='Rua Augusta' || e.name==='Rua da Consolação');
const count=World.start?260:60;
let people=Array.from({length:count},(_,i)=>{
  const routes=i>=edges.length && avenues.length?avenues:edges;
  let e=routes[i%routes.length]||World.edges[0];return {id:i,e,s:World.clamp(e.length*(.15+.7*((i*.618)%1)),curb(e,e.a),e.length-curb(e,e.b)),dir:i%2?1:-1,side:(i+Math.floor(i/7))%3?1:-1,state:'walk',speed:5+i%5,trip:i%4===0,wait:0}});let scooters=stops.slice(0,12).map(z=>({...World.point(z.e,z.s,z.e.w/2+9),type:'Patinete',available:true}));return {people,stops,scooters,marks:[],skid:null,impacts:0,boarded:0,alighted:0,crossings:0};}
// Passengers keep their identity and resume their sidewalk route after exiting.
function disembark(c,bus){
  if(!bus.passengers?.length)return;
  const riders=bus.passengers.splice(0);
  const rear=Vehicles.rear(bus);
  bus.v=bus.vx=bus.vy=0;
  bus.unloading=.6+.13*Math.floor((riders.length-1)/2);
  riders.forEach((p,i)=>{
    const front=i%2===0, body=front?bus:rear;
    const cos=Math.cos(body.a),sin=Math.sin(body.a);
    const along=front?12:-7;
    const x=body.x+along*cos-11*sin,y=body.y+along*sin+11*cos;
    const e=World.nearest(x,y,bus);
    const dx=(e.b.x-e.a.x)/e.length,dy=(e.b.y-e.a.y)/e.length;
    const dir=dx*cos+dy*sin>=0?1:-1;
    const row=Math.floor(i/2);
    const spread=(front?1:-1)*dir*row*8;
    const s=World.clamp((x-e.a.x)*dx+(y-e.a.y)*dy+spread,8,Math.max(8,e.length-8));
    Object.assign(p,{e,s,dir:front?dir:-dir,side:dir,state:'walk',trip:false,wait:0,
      exit:{x,y,heightM:bus.heightM,deck:bus.deck,delay:.13*row,steps:0}});
    c.alighted++;
  });
}
function walkFromDoor(p,dt){
  const exit=p.exit;
  if(exit.delay>0){exit.delay-=dt;return;}
  const goal=routePosition(p);
  const dx=goal.x-exit.x,dy=goal.y-exit.y;
  const distance=Math.hypot(dx,dy),step=32*dt;
  if(distance<=step){p.exit=null;return;}
  exit.x+=dx*step/distance;
  exit.y+=dy*step/distance;
  exit.steps+=step;
}
function update(c,traffic,dt,time){for(let p of c.people){if(p.state==='aboard'||p.fall)continue;if(p.exit){walkFromDoor(p,dt);continue;}if(p.state==='wait'){p.wait+=dt;if(p.wait>90){p.state='walk';p.trip=false;}continue;}if(p.state==='cross'){p.progress=Math.min(1,p.progress+dt*p.speed/(p.e.w+12));if(p.progress===1){p.side*=-1;p.state='walk';p.dir*=-1;c.crossings++;}continue;}let stop=c.stops.find(z=>z.e===p.e);let target=p.trip&&stop?stop.s:p.dir>0?p.e.length-curb(p.e,p.e.b):curb(p.e,p.e.a);let delta=target-p.s;p.s+=Math.sign(delta)*Math.min(Math.abs(delta),p.speed*dt);if(Math.abs(target-p.s)<.01){if(p.trip&&stop){p.state='wait';p.wait=0;}else if(World.signals.has(p.e.b.id)&&p.dir>0){const crossing=World.point(p.e,p.s);
const safe=!Traffic.green(p.e,time)&&!traffic.some(o=>World.sameLevel(crossing,o) &&
  Math.hypot(o.x-crossing.x,o.y-crossing.y)<p.e.w/2+35);if(safe){p.state='cross';p.progress=0;}}else{let opts=(World.adj.get(p.dir>0?p.e.b.id:p.e.a.id)||[]).filter(e=>!e.deck);let e=opts[(p.id+Math.floor(time))%opts.length];if(e){p.e=e;p.s=curb(e,e.a);p.dir=1;}else p.dir*=-1;}}}
for(let z of c.stops){z.waiting=c.people.filter(p=>!p.fall&&p.state==='wait'&&p.e===z.e).length;}for(let bus of traffic.filter(o=>o.type==='Articulado')){if(bus.dwell>0){bus.dwell=Math.max(0,bus.dwell-dt);continue;}let z=c.stops.find(z=>z.e===bus.e&&Math.abs(z.s-bus.s)<12&&!bus.turn);if(!z){bus.lastStop=null;continue;}if(bus.lastStop===z)continue;bus.lastStop=z;bus.dwell=4;bus.passengers=bus.passengers||[];for(let p of bus.passengers.slice(0,3)){p.state='walk';p.e=z.e;p.s=z.s;p.trip=false;p.dir=1;c.alighted++;bus.passengers.shift();}for(let p of c.people.filter(p=>!p.fall&&p.state==='wait'&&p.e===z.e).slice(0,Math.min(5,40-bus.passengers.length))){p.state='aboard';bus.passengers.push(p);c.boarded++;}}}
function position(p){return p.fall || p.exit || routePosition(p)}
function routePosition(p){let off=p.side*(p.e.w/2+(p.e.deck?0:10));if(p.state==='cross')off*=1-2*p.progress;return World.point(p.e,p.s,off)}
function drawPerson(g,q,color,stride,player=false,fall=null){
  g.save();
  g.translate(q.x,q.y-(q.heightM||0)*4);
  g.fillStyle='#18202677';
  g.beginPath();g.ellipse(0,7,5,2,0,0,7);g.fill();
  if(player){
    g.fillStyle='#ffdc48';
    g.beginPath();g.moveTo(-5,-16);g.lineTo(5,-16);g.lineTo(0,-11);g.fill();
  }
  if(fall){
    g.translate(0,-fall.height);
    g.rotate(fall.angle);
    stride=fall.angle ? .8 : .35;
  }
  g.translate(0,-Math.abs(stride));
  g.lineWidth=2;
  g.lineCap='round';
  for(const side of [-1,1]){
    g.strokeStyle='#242137';
    g.beginPath();g.moveTo(side*1.6,3);g.lineTo(side*(2+stride*2),8+side*stride);g.stroke();
    g.strokeStyle='#f0c9a5';
    g.beginPath();g.moveTo(side*3,-1);g.lineTo(side*(4-stride),3-side*stride*2);g.stroke();
  }
  g.fillStyle=color;g.fillRect(-3.5,-3,7,8);
  g.fillStyle='#f0c9a5';g.beginPath();g.arc(0,-5,3,0,7);g.fill();
  g.fillStyle='#39283a';g.fillRect(-3,-8,6,2);
  g.restore();
}
function walkingStride(p){
  if(p.exit)return Math.sin(p.exit.steps*Math.PI/7);
  if(p.state==='cross') return Math.sin(p.progress*(p.e.w+20)*Math.PI/3);
  if(p.state!=='walk') return 0;
  return Math.sin(p.s*Math.PI/3);
}
function draw(g,c,visible=()=>true){for(let z of c.stops){let p=World.point(z.e,z.s,z.e.w/2+8);if(!visible(p))continue;g.fillStyle='#28678b';g.fillRect(p.x-5,p.y-5,10,10);g.fillStyle='#fff';g.font='9px sans-serif';g.fillText('BUS '+z.waiting,p.x+7,p.y);}for(let p of c.people){if(p.state==='aboard'||p.exit?.delay>0)continue;let q=position(p);if(!visible(q))continue;drawPerson(g,q,['#d7a75d','#637f9b','#a76b64'][p.id%3],walkingStride(p),false,p.fall);}for(let s of c.scooters.filter(s=>s.available&&visible(s))){g.fillStyle='#52bda2';g.fillRect(s.x-5,s.y-2,10,4);}}
G.City={create,update,disembark,position,routePosition,draw,drawPerson,walkingStride};})(globalThis);
