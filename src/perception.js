(function(G){
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function profile(id){const r=n=>((Math.imul(id+1,7919+n*104729)>>>0)%997)/997;return {attention:.35+.65*r(1),courtesy:r(2),aggression:r(3),reaction:.25+.65*r(4),scan:.15+.35*r(5)}}
function visible(o,q,t){let dx=q.x-o.x,dy=q.y-o.y,d=Math.hypot(dx,dy),a=Math.abs(wrap(Math.atan2(dy,dx)-o.a));if(d>130)return false;if(a<.85)return true;let p=o.profile;return a>1.9&&a<3.05&&d<100&&((t+o.id*.137)%1.2)<p.attention*.7}
function conflict(o,q){let x=q.x-o.x,y=q.y-o.y,vx=(q.vx??Math.cos(q.a)*q.v)-(o.vx??Math.cos(o.a)*o.v),vy=(q.vy??Math.sin(q.a)*q.v)-(o.vy??Math.sin(o.a)*o.v);let vv=vx*vx+vy*vy,t=vv>1e-8?-(x*vx+y*vy)/vv:Infinity;let h=Math.max(0,Math.min(3,t));return {t,d:Math.hypot(x+vx*h,y+vy*h)}}
// A siren is audible behind a driver even outside the visual cone.
// It shares the driver's scan cadence, reaction delay and short-term memory.
const hearingRange=220; // 55 metres
function hears(o,q){
  return q.siren && Math.hypot(q.x-o.x,q.y-o.y)<=hearingRange;
}
function approachingSiren(o,perceived){
  return perceived.some(q=>{
    if(!q.siren || q.turn || (q.e && q.e!==o.e) || Math.cos(q.a-o.a)<.9)return false;
    const dx=o.x-q.x,dy=o.y-q.y;
    const ahead=dx*Math.cos(o.a)+dy*Math.sin(o.a);
    const lateral=Math.abs(dy*Math.cos(o.a)-dx*Math.sin(o.a));
    return ahead>=-32 && ahead<=hearingRange && lateral<=o.e.w;
  });
}
function observe(o,snap,t,minScan=0){if(!o.profile)o.profile=profile(o.id);if(!o.memory)o.memory=new Map();if(t>=(o.scanAt??-Infinity)){o.scanAt=t+Math.max(o.profile.scan,minScan);for(const q of snap){if(q.id===o.id||(!hears(o,q)&&!visible(o,q,t)))continue;let old=o.memory.get(q.id);o.memory.set(q.id,{q,seen:t,ready:old&&t-old.seen<1.5?old.ready:t+o.profile.reaction})}}let result=[];for(const [id,m] of o.memory){let age=t-m.seen;if(age>1.5||age<0){o.memory.delete(id);continue}if(t>=m.ready){let q=m.q;result.push({...q,x:q.x+Math.cos(q.a)*q.v*age,y:q.y+Math.sin(q.a)*q.v*age})}}return result}
// A responding patrol scans the road ahead and loses sight behind buildings.
function patrolSight(o,focus){
  if(!World.sameLevel(o,focus))return false;
  const dx=focus.x-o.x,dy=focus.y-o.y,d=Math.hypot(dx,dy);
  if(d>420 || (d>60 && dx*Math.cos(o.a)+dy*Math.sin(o.a)<d*.35))return false;
  for(let step=16;step<d;step+=16){
    if(!o.deck && World.blocked(o.x+dx*step/d,o.y+dy*step/d))return false;
  }
  return true;
}
G.Perception={patrolSight,profile,visible,conflict,observe,hearingRange,approachingSiren};})(globalThis);
