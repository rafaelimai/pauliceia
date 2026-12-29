(function(G){
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function offset(e,lane,type){let base=e.one?-e.w/2:0; if(type==='Patinete'&&e.cycle)return e.w/2-4;if(type==='Moto'&&e.lanes>1)return base+16;return base+8+16*Math.min(lane,e.lanes-1)}
function green(e,t){if(!World.signals.has(e.b.id))return true;let horizontal=Math.abs(e.b.x-e.a.x)>=Math.abs(e.b.y-e.a.y);let phase=(t+e.b.id%7)%24;return horizontal?phase<10:phase>=12&&phase<22}
const fleet=['Uno','Corolla','Pingo','Uno','Trilha','Carga','Corolla','Uno','Veloz GT','Pingo','Uno','Corolla','Trilha'];
const paints=['#ebe8d8','#b64738','#47677e','#dbac50','#456f63','#a6b4c3','#6a5975'];
function populate(n){
  return Array.from({length:n},(_,i)=>{
    const e=World.edges[(i*17)%World.edges.length];
    const s=e.length*(.1+.8*((i*.618)%1));
    const type=i%74===7?'Ambulância':i%74===44?'Viatura':
      i%13===0?'Articulado':i%5===0?'Moto':i%11===0?'Patinete':fleet[i%fleet.length];
    const emergency=Vehicles.emergency(type);
    const lane=emergency?0:i%e.lanes,off=track(e,lane,type),p=World.point(e,s,off);
    const color=paints[(i*3)%paints.length];
    const cruise=Vehicles.cars.includes(type)?Math.round(20+Vehicles.specs[type][3]*.14+i%13):35+i%25;
    return Object.assign(Vehicles.create(type,p.x,p.y,p.a,color),{
      id:i,e,s,lane,base:type==='Patinete'?24:cruise,offset:off,
      attention:(i*37%100)/100,turn:null,dispatchPhase:emergency?(i*11)%90:null
    });
  });
}
function next(o){if(o.response && o.nextRoad?.a===o.e.b)return o.nextRoad;let options=World.adj.get(o.e.b.id)||[],forward=options.filter(e=>e.b!==o.e.a);return (forward.length?forward:options)[o.id%(forward.length||options.length||1)]}
function bez(p,q,r,u){let v=1-u;return {heightM:v*v*(p.heightM||0)+2*v*u*(q.heightM||0)+u*u*(r.heightM||0),deck:!!(p.deck||r.deck),x:v*v*p.x+2*v*u*q.x+u*u*r.x,y:v*v*p.y+2*v*u*q.y+u*u*r.y,a:Math.atan2(v*(q.y-p.y)+u*(r.y-q.y),v*(q.x-p.x)+u*(r.x-q.x))}}
// Nominal lane offsets remain compatible with the map format. Spread the
// outer lanes by six world units and centre motorcycles in the resulting gap.
function track(e,lane,type){
  const nominal=offset(e,lane,type);
  if(type==='Articulado')return (e.one?-e.w/2:0)+10+20*Math.min(lane,e.lanes-1);
  if(e.lanes<2 || (type==='Patinete' && e.cycle))return nominal;
  return nominal+(type==='Moto'?3:lane>0?6:0);
}
function responseTrack(e,lane,type,siren){
  if(!siren || e.lanes<2)return track(e,lane,type);
  return (e.one?-e.w/2:0)+21.5;
}

// Directional lane coordinates. Use at most four extra world units (1 m)
// at the outside edge. A wide or occupied lane may prevent a pass.
function lateralTarget(o,nearby,perceived,dt,incidents){
  const e=o.e,base=e.one?-e.w/2:0;
  let target=responseTrack(e,o.lane,o.type,o.siren);
  o.yielding=!o.siren && Perception.approachingSiren(o,perceived);
  if(o.yielding){
    const half=widthOf(o)/2;
    const outer=e.w/2+4-half;
    if(e.lanes===1)target=outer;
    else if(o.type==='Moto')target=base+half;
    else if(o.type==='Patinete' && e.cycle)target=o.offset;
    else if(o.lane===0)target=base+half;
    else target=Math.min(outer,base+36.5+16*(o.lane-1));
    o.aware=true;
  }
  const off=o.offset+World.clamp(target-o.offset,-14*dt,14*dt);
  if(off===o.offset)return off;
  const p=World.point(e,o.s,off);
  if(World.blocked(p.x,p.y,widthOf(o)/2) ||
     (incidents && Incidents.blocked(incidents,p.x,p.y,widthOf(o)/2,o)))return o.offset;
  for(const q of nearby){
    if(q.id===o.id)continue;
    if(Vehicles.obstructs(o,p.x,p.y,p.a,q))return o.offset;
    if(q.e===e && !q.turn && Math.abs(o.s-q.s)<(lengthOf(o)+lengthOf(q))/2+3 &&
        Math.abs(off-q.offset)<(widthOf(o)+widthOf(q))/2+.5 &&
        Math.abs(off-q.offset)<Math.abs(o.offset-q.offset))return o.offset;
  }
  return off;
}
const lengthOf=o=>Vehicles.specs[o.type][0];
const widthOf=o=>Vehicles.specs[o.type][1];
function overlaps(a,b){
  return Math.abs(a.offset-b.offset)<(widthOf(a)+widthOf(b))/2+.5;
}
function setback(e,node,type){
  const width=node.junctionWidth ?? e.w;
  const clearance=node.ramp?(e.deck?20:10):4;
  return Math.min(e.length*.3,width/2+Vehicles.specs[type][0]/2+clearance);
}
function entryFree(e,off,snap,type,start){
  const entering={type,offset:off};
  return !snap.some(q=>{
    const at=q.turn || q;
    return at.e===e && overlaps(entering,{offset:at.off??at.offset,type:q.type})
      && at.s<start+(lengthOf(entering)+lengthOf(q))/2+8;
  });
}

// A contact on the same track can only constrain the follower. Pushing
// both centres apart in world space is undone by the next edge projection.
function resolveCollisions(list){
  const lanes=new Map();
  for(const o of list){
    if(!o.e || o.turn)continue;
    if(!lanes.has(o.e))lanes.set(o.e,[]);
    lanes.get(o.e).push(o);
  }
  for(const group of lanes.values()){
    group.sort((a,b)=>b.s-a.s || a.id-b.id);
    for(let i=1;i<group.length;i++){
      const o=group[i];
      for(let j=0;j<i;j++){
        const q=group[j];
        if(!overlaps(o,q))continue;
        const limit=Math.max(0,q.s-(lengthOf(q)+lengthOf(o))/2);
        if(o.s<=limit)continue;
        o.s=limit;
        o.v=Math.min(o.v,q.v);
        Object.assign(o,World.point(o.e,o.s,o.offset));
      }
    }
  }
}

function approach(o,nearby,perceived,dt,t,incidents,player){
  const end=o.e.length-setback(o.e,o.e.b,o.type);
  const remaining=Math.max(0,end-o.s);
  let desired=(o.response==='Viatura'?115:o.siren?85:o.base*(o.type==='Moto'?1.35:1))*(incidents?.rain?.72:1);
  if(o.yielding)desired*=o.e.lanes>1 ? .45 : .85;
  let cap=incidents?Incidents.limit(incidents,o):Infinity;
  if(!green(o.e,t))cap=Math.min(cap,remaining);
  desired=Math.min(desired,Math.sqrt(130*cap));
  // Hard bounds only for actual longitudinal occupancy, independent of scan latency.
  for(const q of nearby){
    if(q.id===o.id || q.turn || q.e!==o.e || !overlaps(o,q))continue;
    if(q.s<o.s || (q.s===o.s && q.id>o.id))continue;
    const gap=Math.max(0,q.s-o.s-(lengthOf(o)+lengthOf(q))/2-5);
    cap=Math.min(cap,gap);
    desired=Math.min(desired,q.v+gap*.8);
  }
  for(const q of perceived){
    if(q.id===o.id)continue;
    if(!q.turn && q.e?.a===o.e.b && q.e.b===o.e.a && o.offset+q.offset>=(widthOf(o)+widthOf(q))/2)continue;
    // Parallel traffic with lateral clearance is not a lead vehicle.
    if(q.e===o.e && !q.turn && (!overlaps(o,q) || q.s<=o.s))continue;
    // Movements sharing this junction are ordered by the reservation below.
    if(q.e && q.e!==o.e && q.e.b===o.e.b && !q.turn)continue;
    const dx=q.x-o.x,dy=q.y-o.y;
    const f=dx*Math.cos(o.a)+dy*Math.sin(o.a);
    const side=-dx*Math.sin(o.a)+dy*Math.cos(o.a);
    const widths=(widthOf(o)+widthOf(q))/2;
    if(q.id===-1 && Math.abs(Math.sin(q.a-o.a))<.02 && Math.abs(side)>=widths+.5)continue;
    const c=Perception.conflict({...o,vx:Math.cos(o.a)*o.v,vy:Math.sin(o.a)*o.v},q);
    if(c.t>0 && c.t<2 && c.d<widths+5){
      o.risk=1;
      desired=Math.min(desired,o.base*(.15+.45*o.profile.aggression));
    }
    if(f>0 && f<110 && Math.abs(side)<widths+2){
      const gap=f-(lengthOf(o)+lengthOf(q))/2-5;
      desired=Math.min(desired,Math.max(0,q.v+gap*1.8),Math.sqrt(150*Math.max(0,gap))+q.v);
      o.aware=true;
    }
  }
  if(o.dwell>0){o.v=0;return false;}
  o.v+=World.clamp(desired-o.v,-100*dt,45*dt);
  const s=o.s+Math.min(remaining,cap,o.v*dt);
  const p=World.point(o.e,s,o.offset);
  if(player && Vehicles.obstructs(o,p.x,p.y,p.a,player)){
    o.v=0;o.risk=1;return false;
  }
  o.s=s;
  if(cap===0)o.v=0;
  Object.assign(o,p);
  return o.s>=end && green(o.e,t) && cap>0;
}

function reserve(o,snap,busy,incidents,player){
  let q=o.e.b;
  const e=next(o);
  if(!e || busy.has(q.id))return false;
  const lane=Math.min(o.lane,e.lanes-1),off=responseTrack(e,lane,o.type,o.siren);
  const s=setback(e,e.a,o.type),r=World.point(e,s,off);
  if(!entryFree(e,off,snap,o.type,s) ||
     (incidents && Incidents.limit(incidents,{e,s:0,offset:off,type:o.type})<=s)){
    if(incidents)incidents.blockedTurns++;
    return false;
  }
  const p=World.point(o.e,o.s,o.offset);
  if(q.ramp){
    // Blend the two offset lane ends instead of pulling every turn to the node centre.
    const a=World.point(o.e,o.e.length,o.offset),b=World.point(e,0,off);
    q={...q,x:a.x+b.x-q.x,y:a.y+b.y-q.y};
    if(Math.cos(a.a-b.a)>.7)q={...q,x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  }else if(q.heightM){
    // A bend on the deck is continuous, not an intersection at grade.
    const a=World.point(o.e,o.e.length,o.offset),b=World.point(e,0,off);
    q={...q,x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  }
  if(player){
    for(let i=1;i<=12;i++){
      const pt=bez(p,q,r,i/12);
      if(Vehicles.obstructs(o,pt.x,pt.y,pt.a,player))return false;
    }
  }
  const length=Math.hypot(p.x-q.x,p.y-q.y)+Math.hypot(r.x-q.x,r.y-q.y);
  o.turn={p,q,r,e,s,lane,off,u:0,length:Math.max(1,length)};
  busy.add(q.id);
  o.waitSince=null;
  return true;
}

function advanceTurn(o,dt,player,rain){
  const z=o.turn;
  // A granted turn owns the node until the vehicle reaches its reserved exit.
  // Waiting approaches must not cause it to brake in response to stale CPA.
  const speed=Math.min(55,o.base*(rain?.72:1));
  o.v+=World.clamp(speed-o.v,-100*dt,45*dt);
  const u=Math.min(1,z.u+o.v*dt/z.length);
  const p=bez(z.p,z.q,z.r,u);
  if(player && Vehicles.obstructs(o,p.x,p.y,p.a,player)){
    o.v=0;o.risk=1;return;
  }
  z.u=u;
  Object.assign(o,p);
  if(u>=1){
    Object.assign(o,z.r,{e:z.e,s:z.s,lane:z.lane,offset:z.off,turn:null});
  }
}

function update(list,dt,t,player,focus,incidents){
  // Stagger 30-second responses across the fleet, using physical time.
  for(const o of list){
    if(o.response)o.siren=true;
    else if(o.dispatchPhase!=null)o.siren=(t+o.dispatchPhase)%90<30;
  }
  const snap=list.map(o=>({...o,turn:o.turn?{...o.turn}:null,vx:Math.cos(o.a)*o.v,vy:Math.sin(o.a)*o.v}));
  if(player)snap.push({...player,id:-1});
  const grid=G.Spatial?new Spatial.Grid():null;
  const busy=new Set(),requests=[];
  for(const q of snap){
    if(grid)grid.insert(q);
    if(q.turn)busy.add(q.turn.q.id);
  }
  for(const o of list){
    o.aware=false;o.risk=0;
    if(o.treating){o.v=0;continue;}
    const nearby=(grid?grid.near(o.x,o.y,Perception.hearingRange):snap).filter(q=>World.sameLevel(o,q));
    const far=focus && Math.hypot(o.x-focus.x,o.y-focus.y)>900;
    const perceived=Perception.observe(o,nearby,t,far?1:0).filter(q=>World.sameLevel(o,q));
    if(o.turn){o.yielding=false;advanceTurn(o,dt,player,incidents?.rain);}
    else {
      o.offset=lateralTarget(o,nearby,perceived,dt,incidents);
      if(approach(o,nearby,perceived,dt,t,incidents,player)){
        o.waitSince??=t;
        requests.push(o);
      }
    }
    if(o.risk&&!o.wasRisk)o.conflicts=(o.conflicts||0)+1;
    o.wasRisk=o.risk;
    o.tail+=angle(o.tail,o.a)*Math.min(1,dt*2);
  }
  requests.sort((a,b)=>Number(!!b.siren)-Number(!!a.siren) || a.waitSince-b.waitSince || a.id-b.id);
  for(const o of requests){
    if(!reserve(o,snap,busy,incidents,player))o.v=0;
  }
}
G.Traffic={populate,update,offset,track,responseTrack,green,bez,resolveCollisions,entryFree,setback};
})(globalThis);
