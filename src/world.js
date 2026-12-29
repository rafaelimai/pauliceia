(function(G){const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));function dist(x,y,a,b){let dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)}function inside(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c}return c}function load(raw){let ns=raw.elements.filter(e=>e.type==='node'&&Number.isFinite(e.lat)&&Number.isFinite(e.lon));if(!ns.length)throw Error('Sem nós');let lat=Math.max(...ns.map(n=>n.lat)),lon=Math.min(...ns.map(n=>n.lon)),scale=4;let nodes=new Map(ns.map(n=>[n.id,{id:n.id,heightM:raw===G.PAULICEIA_OSM?n.heightM||0:0,x:100+(n.lon-lon)*111320*Math.cos(lat*Math.PI/180)*scale,y:100+(lat-n.lat)*111320*scale}]));const fictional = raw === G.PAULICEIA_OSM;
const parks=[], rivers=[], bridges=[], deckEdges=[];
let roads=[],buildings=[],edges=[],adj=new Map();
function edge(a,b,w,t,way,reverse=false){if(a===b)return;let one=['yes','1','true','-1'].includes(t.oneway)||t.junction==='roundabout';let lanes=Math.max(1,Math.min(6,Number(t[reverse?'lanes:backward':'lanes:forward'])||Math.floor((Number(t.lanes)|| (one?1:2))/(one?1:2))));let e={a,b,w,deck:fictional && t.bridge==='viaduct',name:t.name||"",lanes,one,way,cycle:/lane|track/.test(t.cycleway||''),length:Math.hypot(a.x-b.x,a.y-b.y)};if(!e.length)return;a.junctionWidth=Math.max(a.junctionWidth||0,w);
b.junctionWidth=Math.max(b.junctionWidth||0,w);
if(e.deck && !reverse)deckEdges.push(e);
edges.push(e);if(!adj.has(a.id))adj.set(a.id,[]);adj.get(a.id).push(e)}for(let e of raw.elements){if(e.type!=='way'||!e.nodes)continue;let p=e.nodes.map(id=>nodes.get(id));if(p.some(n=>!n)||p.length<2)continue;let t=e.tags||{};
if(fictional && t.waterway==='river') rivers.push({p,w:144});
if(fictional && t.leisure==='park') parks.push({p,name:t.name});
if(t.building&&p.length>=4&&p[0]===p.at(-1))buildings.push(p);if(t.highway&&['primary','secondary','tertiary','residential','unclassified','service','living_street','primary_link','secondary_link','tertiary_link'].includes(t.highway)){let w=clamp(Number(t.lanes)||2,1,6)*20+(/lane|track/.test(t.cycleway||'')?18:0);const road={p,w,name:t.name||'',oneway:t.oneway,bridge:fictional && t.bridge};
roads.push(road);
if(road.bridge==='yes') bridges.push(road);
for(let i=1;i<p.length;i++){if(t.oneway!=='-1')edge(p[i-1],p[i],w,t,e.id);if(!['yes','1','true'].includes(t.oneway)&&(t.junction!=='roundabout'||t.oneway==='-1'))edge(p[i],p[i-1],w,t,e.id,true)}}}if(!edges.length)throw Error('Sem vias suportadas');let size=Math.max(...Array.from(nodes.values(),n=>Math.max(n.x,n.y)))+100;let signals=new Map();for(let n of ns){if(n.tags?.highway==='traffic_signals')signals.set(n.id,nodes.get(n.id))}const start=fictional ? edges.find(e=>e.way===raw.startWay && e.a===roads[0].p[2] && e.b===roads[0].p[3]) : null;

for(const e of edges){
  if(!e.deck || e.a.heightM===e.b.heightM)continue;
  const mouth=e.a.heightM?e.b:e.a;
  mouth.ramp=true;
  e.apron=Math.min(e.length*.18,mouth.junctionWidth/2+32);
}
Object.assign(World,{deckEdges,roads,buildings,edges,adj,size,signals,rivers,parks,bridges,start});World.indices=globalThis.Spatial?{roads:Spatial.index(roads,o=>o.p,80),edges:Spatial.index(edges,o=>[o.a,o.b],80),buildings:Spatial.index(buildings,o=>o,20)}:null;World.trees=null;}function nearLine(x,y,line,radius){
  for(let i=1;i<line.p.length;i++){
    if(dist(x,y,line.p[i-1],line.p[i]) <= radius) return true;
  }
  return false;
}
function blocked(x,y,r=0){
if(World.rivers.some(line=>nearLine(x,y,line,line.w/2+r)) &&
   !World.bridges.some(line=>nearLine(x,y,line,line.w/2+12-r))) return true;
if(x<0||y<0||x>World.size||y>World.size)return true;return (World.indices?World.indices.buildings.near(x,y,r):World.buildings).some(p=>inside(x,y,p)||p.slice(1).some((b,i)=>dist(x,y,p[i],b)<r))}function sameLevel(a,b){
  return Math.abs((a.heightM||0)-(b.heightM||0))<2.5;
}
function nearest(x,y,actor){
  const edges=actor ? World.edges.filter(e=>!!e.deck===!!actor.deck) : World.edges;
  return edges.reduce((a,b)=>dist(x,y,b.a,b.b)<dist(x,y,a.a,a.b)?b:a);
}
function point(e,t,offset=0){
  const dx=(e.b.x-e.a.x)/e.length,dy=(e.b.y-e.a.y)/e.length;
  const apron=e.apron||0;
  const u=clamp((t-apron)/(e.length-2*apron),0,1);
  const heightM=e.deck?e.a.heightM+(e.b.heightM-e.a.heightM)*u:0;
  return {x:e.a.x+dx*t-dy*offset,y:e.a.y+dy*t+dx*offset,a:Math.atan2(dy,dx),deck:heightM>0,heightM};
}
const ground={deck:false,heightM:0};
function deckAt(x,y){
  let best=null;
  for(const e of World.deckEdges||[]){
    const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y;
    const t=clamp(((x-e.a.x)*dx+(y-e.a.y)*dy)/e.length,0,e.length);
    const p=point(e,t),distance=Math.hypot(x-p.x,y-p.y);
    const flare=e.apron?Math.max(0,1-p.heightM/1.4)*9:0;
    if(!best || distance<best.distance)best={distance,heightM:p.heightM,half:e.w/2+flare};
  }
  return best;
}
// Follow the current surface. Only the low ends of the ramps allow a
// change of level. A null result means the proposed step hits a guardrail.
function surface(actor,x,y,radius=0){
  const at=deckAt(x,y);
  if(!at || at.heightM<.2)return ground;
  if(actor.deck){
    if(at.distance+radius>at.half+3)return null;
    return {deck:true,heightM:at.heightM};
  }
  if(at.distance+radius<=at.half+3 && at.heightM<.5)return {deck:true,heightM:at.heightM};
  if(at.distance<at.half && at.heightM<2.5)return null;
  return ground;
}
const World={clamp,load,blocked,nearest,point,dist,sameLevel,deckAt,surface};
G.World=World;
})(globalThis);
