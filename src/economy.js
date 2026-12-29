(function(G){
const jobs={delivery:{label:'Entrega',types:['Moto','Patinete'],pay:25},ride:{label:'Passageiro',types:Vehicles.cars,pay:45},bus:{label:'Linha de ônibus',types:['Articulado'],pay:80}};
function demand(h){h=((h%24)+24)%24;return .22+.78*Math.max(Math.exp(-((h-8)**2)/2),Math.exp(-((h-18)**2)/3));}
function create(){return {money:100,completed:0,mission:null};}
function start(s,kind,p){if(s.mission||!jobs[kind])return false;let edges=World.edges.filter(e=>e.length>100);if(!edges.length)edges=World.edges;let points=edges.map(e=>World.point(e,e.length*.5,Traffic.offset(e,0,jobs[kind].types[0]))).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));s.mission={kind,stage:0,points:[points[Math.min(2,points.length-1)],points.at(-1)]};return true;}
function update(s,driver){let m=s.mission;if(!m||!driver||!jobs[m.kind].types.includes(driver.type)||driver.v>5)return;let p=m.points[m.stage];if(!World.sameLevel(p,driver)||Math.hypot(p.x-driver.x,p.y-driver.y)>45)return;if(++m.stage===m.points.length){s.money+=jobs[m.kind].pay;s.completed++;s.mission=null;}}
function save(s,storage){storage.setItem('pauliceia-progress',JSON.stringify({money:s.money,completed:s.completed}));}
function load(storage){let s=create();try{let v=JSON.parse(storage.getItem('pauliceia-progress'));if(v&&Number.isFinite(v.money)&&v.money>=0&&Number.isInteger(v.completed)&&v.completed>=0){s.money=v.money;s.completed=v.completed}}catch{}return s;}
function reconcile(active,pool,target){
  if(active.length<target){
    const used=new Set(active);
    for(const o of pool){
      if(active.length>=target)break;
      if(used.has(o)||o.passengers?.length)continue;
      // Do not admit a new agent into a reserved exit or the junction itself.
      const s=Traffic.setback(o.e,o.e.a,o.type);
      const offset=Traffic.track(o.e,o.lane,o.type);
      const p=World.point(o.e,s,offset);
      if(active.some(q=>q.turn?.e===o.e ||
         World.sameLevel(q,p) && Math.hypot(q.x-p.x,q.y-p.y)<(Vehicles.specs[q.type][0]+Vehicles.specs[o.type][0])/2+8))continue;
      Object.assign(o,p,{s,offset,v:0,turn:null,waitSince:null,dwell:0,lastStop:null});
      active.push(o);
    }
  }else if(active.length>target){
    const i=active.findIndex(o=>!o.response&&!o.turn&&!o.passengers?.length &&
      o.s<Traffic.setback(o.e,o.e.a,o.type)+18);
    if(i>=0)active.splice(i,1);
  }
  return active;
}
G.Economy={jobs,demand,create,start,update,save,load,reconcile};})(globalThis);
