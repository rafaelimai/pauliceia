(function(G){
const types={accident:{label:'Acidente',duration:90},broken:{label:'Pane',duration:65},works:{label:'Obras',duration:150},protest:{label:'Interdição',duration:110}};
function create(){return {events:[],rain:false,auto:false,next:25,blockedTurns:0};}
function add(s,kind,e,t){if(!types[kind]||!e||e.length<90)return null;let lane=0,at=e.length*.58,off=Traffic.offset(e,lane,'Uno'),p=World.point(e,at,off);let event={kind,e,lane,at,off,...p,until:t+types[kind].duration};s.events.push(event);return event;}
function update(s,t,focus){s.events=s.events.filter(q=>q.until>t);s.blockedTurns=0;if(s.auto&&t>=s.next){let edges=World.edges.filter(e=>e.length>120&&!s.events.some(q=>q.e===e));if(edges.length){let e=edges[Math.floor(Math.random()*edges.length)];add(s,Object.keys(types)[Math.floor(Math.random()*4)],e,t);}s.next=t+35;}}
function limit(s,o){let cap=Infinity;if(!s||o.turn)return cap;for(let q of s.events){if(q.e!==o.e||q.at<o.s||q.kind!=='protest'&&Math.abs(q.off-o.offset)>=(Vehicles.specs[o.type][1]+13)/2)continue;cap=Math.min(cap,Math.max(0,q.at-o.s-Vehicles.specs[o.type][0]/2-12));}return cap;}
function entryFree(e,lane,off,snap,type){
  return Traffic.entryFree(e,off,snap,type,Traffic.setback(e,e.a,type));
}
function blocked(s,x,y,r,actor={}){return s.events.some(q=>World.sameLevel(q,actor) && (Math.hypot(q.x-x,q.y-y)<r+12||q.kind==='protest'&&Math.abs((x-q.x)*Math.cos(q.a)+(y-q.y)*Math.sin(q.a))<r+10&&World.dist(x,y,q.e.a,q.e.b)<q.e.w/2+r));}
function draw(g,s,visible){for(let q of s.events){if(!visible(q))continue;g.save();g.translate(q.x,q.y-(q.heightM||0)*4);g.rotate(q.a);g.fillStyle='#ef8835';g.fillRect(-10,-8,20,16);g.fillStyle='#292929';for(let i=-9;i<10;i+=6)g.fillRect(i,-8,3,16);g.restore();g.fillStyle='#fff';g.font='12px sans-serif';g.fillText(types[q.kind].label,q.x+12,q.y-12-(q.heightM||0)*4);}}
G.Incidents={types,create,add,update,limit,entryFree,blocked,draw};})(globalThis);
