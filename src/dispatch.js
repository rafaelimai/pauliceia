(function(G){
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const location=o=>({x:o.x,y:o.y,deck:!!o.deck,heightM:o.heightM||0,a:o.a||0});
  function create(){
    return {calls:[],chase:null,nextId:10000,message:'',noticeUntil:0};
  }
  function reportTheft(state,vehicle,time){
    const chase=state.chase || {unit:null};
    Object.assign(chase,{target:location(vehicle),seen:time,scan:time,held:0,retry:time});
    state.chase=chase;
  }
  function reportImpact(state,person,time){
    const f=person.fall;
    if(!f || state.calls.length>=3)return;
    const target={...location(f),x:f.toX,y:f.toY};
    if(state.calls.some(call=>World.sameLevel(call.target,target) && distance(call.target,target)<45))return;
    // Only NPCs wait on the ground. Keep control recovery short for the player.
    if(person.e)f.awaiting=true;
    state.calls.push({target,patient:person.e?f:null,until:time+45,retry:time});
  }

  // The dispatch service knows the location reported at the call, not the
  // future position of the player. Follow directed roads to that location.
  function route(edge,target){
    const goal=World.nearest(target.x,target.y,target);
    const start=edge.b.id;
    const queue=[{id:start,cost:0,first:null}],seen=new Set();
    while(queue.length){
      queue.sort((a,b)=>b.cost-a.cost);
      const here=queue.pop();
      if(seen.has(here.id))continue;
      seen.add(here.id);
      const exits=World.adj.get(here.id)||[];
      const onStreet=exits.find(e=>e.way===goal.way &&
        (e===goal || e.a===goal.b && e.b===goal.a));
      if(onStreet){
        if(!here.first && onStreet.b===edge.a && exits.length>1)return null;
        return here.first||onStreet;
      }
      for(const e of exits){
        if(seen.has(e.b.id) || (here.id===start && e.b===edge.a && exits.length>1))continue;
        queue.push({id:e.b.id,cost:here.cost+e.length,first:here.first||e});
      }
    }
    return null;
  }

  function assign(state,call,type,traffic,focus,time){
    if(call.unit || time<call.retry)return;
    call.retry=time+.75;
    const p=call.target,near=World.nearest(p.x,p.y,p);
    const directions=World.edges.filter(e=>e===near || (e.a===near.b && e.b===near.a));
    directions.sort((a,b)=>Math.cos(World.point(b,0).a-p.a)-Math.cos(World.point(a,0).a-p.a));
    // A short one-way street may not have room to enter behind the call.
    const feeder=World.edges.filter(e=>directions.some(d=>e.b===d.a && e.a!==d.b));
    for(const e of [...directions,...feeder]){
      const at=feeder.includes(e)?e.length:((p.x-e.a.x)*(e.b.x-e.a.x)+(p.y-e.a.y)*(e.b.y-e.a.y))/e.length;
      let unit=traffic.find(o=>o.type===type && !o.response && !o.turn && o.e===e &&
        o.s<at-50 && at-o.s<380);
      if(!unit){
        // Bring a reserve unit onto an unoccupied stretch upstream.
        const off=Traffic.responseTrack(e,0,type,true);
        const start=Traffic.setback(e,e.a,type);
        const end=e.length-Traffic.setback(e,e.b,type);
        for(const gap of [190,145,240,95,300,65]){
          const s=World.clamp(at-gap,start,end);
          if(at-s<55)continue;
          const q=World.point(e,s,off);
          if(distance(q,focus)<50 || traffic.some(o=>o.turn?.e===e ||
             (World.sameLevel(o,q) && distance(o,q)<Vehicles.radius(o.type)+26)))continue;
          unit=Object.assign(Vehicles.create(type,q.x,q.y,q.a),q,{
            id:state.nextId++,e,s,offset:off,lane:0,base:48,turn:null
          });
          traffic.push(unit);
          break;
        }
      }
      if(unit){
        call.unit=unit;
        unit.response=type;
        unit.siren=true;
        return;
      }
    }
  }
  function guide(unit,target){
    if(unit.turn || unit.e.length-unit.s>160)return;
    if(unit.routeEdge!==unit.e || distance(unit.waypoint,target)>40){
      unit.routeEdge=unit.e;
      unit.waypoint=location(target);
      unit.nextRoad=route(unit.e,target);
    }
  }
  function release(unit){
    if(!unit)return;
    unit.siren=false;
    unit.response=null;
    unit.routeEdge=unit.nextRoad=unit.waypoint=null;
    unit.treating=false;
  }
  function pursue(state,traffic,focus,dt,time){
    const chase=state.chase;
    assign(state,chase,'Viatura',traffic,focus,time);
    const unit=chase.unit;
    if(unit){
      if(time>=chase.scan){
        chase.scan=time+.25;
        if(Perception.patrolSight(unit,focus)){
          chase.target=location(focus);
          chase.seen=time;
        }
      }
      guide(unit,chase.target);
      const close=Perception.patrolSight(unit,focus) && distance(unit,focus)<58;
      chase.held=close && (focus.v||0)<7 ? chase.held+dt : 0;
    }
    if(chase.held>=2 || time-chase.seen>14){
      state.message=chase.held>=2?'Interceptado':'Você escapou';
      state.noticeUntil=time+3;
      release(unit);
      state.chase=null;
    }
  }

  function update(state,incidents,traffic,focus,dt,time){
    if(state.chase)pursue(state,traffic,focus,dt,time);
    for(const event of incidents.events){
      if(event.kind!=='accident' || event.reported || state.calls.length>=5)continue;
      event.reported=true;
      state.calls.push({target:location(event),event,until:event.until,retry:time});
    }
    state.calls=state.calls.filter(call=>{
      if(time>=call.until || (call.event && !incidents.events.includes(call.event))){
        if(call.patient)call.patient.awaiting=false;
        release(call.unit);
        return false;
      }
      assign(state,call,'Ambulância',traffic,focus,time);
      const unit=call.unit;
      if(!unit)return true;
      guide(unit,call.target);
      if(!unit.treating && !unit.turn && World.sameLevel(unit,call.target) &&
         distance(unit,call.target)<77){
        unit.v=0;
        unit.treating=true;
        call.arrived=time;
        call.walkTime=Math.max(.8,distance(unit,call.target)/36);
      }
      if(unit.treating){
        call.elapsed=time-call.arrived;
        if(call.elapsed>call.walkTime+4 && call.patient)call.patient.awaiting=false;
        if(call.elapsed>=2*call.walkTime+4){
          if(call.event)incidents.events=incidents.events.filter(q=>q!==call.event);
          release(unit);
          return false;
        }
      }
      return true;
    });
  }
  function status(state,time){
    const messages=[];
    if(state.chase)messages.push(time-state.chase.seen>3?'Polícia procurando':'Perseguição policial');
    else if(time<state.noticeUntil)messages.push(state.message);
    if(state.calls.length)messages.push(state.calls.some(c=>c.unit?.treating)?'Paramédicos no local':'Ambulância a caminho');
    return messages.join(' · ');
  }
  G.Dispatch={create,reportTheft,reportImpact,route,update,status};
})(globalThis);
