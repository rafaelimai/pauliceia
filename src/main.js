(()=>{const $=id=>document.getElementById(id),keys={};let zoom=1.28, walkDistance=0, stride=0, accumulator=0;let incidents=Incidents.create();let player,driver,parked,all,time,city,active=[],hour=8,economy=Economy.create(),adjust=0,debug=false;function reset(){stride=accumulator=0;zoom=1.28;walkDistance=0;incidents=Incidents.create();const e=World.start || World.edges[0];
const s=World.start ? e.length/2 : 40;
const p=World.point(e,s,e.w/2+7);
const q=World.point(e,s+(World.start?18:25),Traffic.track(e,World.start?1:0,"Uno"));
player={x:p.x,y:p.y};driver=null;parked=[Vehicles.create("Uno",q.x,q.y,q.a)];all=Traffic.populate(500);city=City.create();city.dispatch=Dispatch.create();active=[];adjust=0;time=0}function loadMap(data,label){
  World.load(data);
  economy.mission=null;
  reset();
  $('maplabel').textContent=label;
  $('mapfile').value='';
  $('closePanel').click();
}
const cityLabel='Pauliceia · mapa fictício inspirado em São Paulo';
World.load(PAULICEIA_OSM);
reset();
$('maplabel').textContent=cityLabel;
$('pauliceiaMap').onclick=()=>loadMap(PAULICEIA_OSM,cityLabel);
$('mockMap').onclick=()=>loadMap(MOCK_OSM,'Grade de testes · mapa fictício');
try{economy=Economy.load(localStorage)}catch{};$('incidentadd').onclick=()=>{let p=driver||player;let e=World.edges.filter(e=>e.length>=90 && !!e.deck===!!p.deck).sort((a,b)=>World.dist(p.x,p.y,a.a,a.b)-World.dist(p.x,p.y,b.a,b.b))[0];Incidents.add(incidents,$('incidentkind').value,e,time)};$('incidentclear').onclick=()=>incidents.events=[];$("jobstart").onclick=()=>Economy.start(economy,$("job").value,driver||player);$("save").onclick=()=>{try{Economy.save(economy,localStorage);$("notice").textContent="Progresso salvo"}catch{$("notice").textContent="Armazenamento indisponível"}};$("hour").oninput=()=>hour=Number($("hour").value);$("spritefile").onchange=async e=>{let f=e.target.files[0];if(!f)return;let type=$("type").value;if(type==="Articulado"){alert("Ônibus usa sprites separados Front e Rear via Art.load.");return}let url=URL.createObjectURL(f);try{await Art.load(type,url);previewModel()}catch{alert("PNG inválido")}finally{URL.revokeObjectURL(url)}};$("mapfile").onchange=async e=>{try{if(e.target.files[0])loadMap(JSON.parse(await e.target.files[0].text()),"Mapa importado · © OpenStreetMap contributors (se dados OSM)")}catch(err){alert(err.message)}};
function interaction(){
  if(player.fall)return null;
  return Vehicles.interaction(player,parked,active,city.scooters);
}
function enter(){
  if(menu.paused)return;
  if(driver){
    driver.siren=false;
    driver.sliding=false;
    driver.v=driver.vx=driver.vy=0;
    const exit=side=>({x:driver.x-Math.sin(driver.a)*side,y:driver.y+Math.cos(driver.a)*side});
    player=exit(22);
    if(driver.deck && !World.surface(driver,player.x,player.y,3))player=exit(-22);
    Object.assign(player,World.surface(driver,player.x,player.y,3) || {deck:driver.deck,heightM:driver.heightM});
    if(driver.rental){
      Object.assign(driver.rental,{x:driver.x,y:driver.y,a:driver.a,deck:driver.deck,heightM:driver.heightM,available:true});
    }else parked.push(driver);
    driver=null;
  }else{
    const choice=interaction();
    if(!choice)return;
    const {target,action}=choice;
    if(action==='steal'){
      driver=Vehicles.stealCar(player,active,all);
      if(driver){
        if(driver.type==='Articulado')City.disembark(city,driver);
        Effects.eject(city,driver);
        Dispatch.reportTheft(city.dispatch,driver,time);
      }
    }else if(action==='rent'){
      target.available=false;
      driver=Object.assign(Vehicles.create('Patinete',target.x,target.y,target.a),{deck:target.deck,heightM:target.heightM});
      driver.rental=target;
    }else{
      driver=target;
      parked.splice(parked.indexOf(target),1);
    }
  }
  screen.focus();
}
$('interact').onclick=$('enter').onclick=enter;
$('reset').onclick=reset;$('debug').onclick=()=>debug=!debug;
$('spawn').onclick=()=>{
  const p=driver||player,e=World.nearest(p.x,p.y,p),type=$('type').value;
  const dx=e.b.x-e.a.x,dy=e.b.y-e.a.y;
  const s=World.clamp(((p.x-e.a.x)*dx+(p.y-e.a.y)*dy)/e.length,0,e.length);
  const offset=Traffic.responseTrack(e,0,type,Vehicles.emergency(type));
  if(driver){driver.siren=false;parked.push(driver);}
  let point=World.point(e,s,offset);
  if(Vehicles.emergency(type) || Vehicles.cars.includes(type)){
    // Leave room around nearby vehicles when switching models.
    for(const delta of [0,45,90,135,-45,-90,-135]){
      if(s+delta<20 || s+delta>e.length-20)continue;
      const candidate=World.point(e,s+delta,offset);
      if([...active,...parked].every(q=>!World.sameLevel(candidate,q)||Vehicles.penetration({type},candidate.x,candidate.y,candidate.a,q)<=0)){
        point=candidate;break;
      }
    }
  }
  player.fall=null;
  driver=Object.assign(Vehicles.create(type,point.x,point.y,point.a),point);
};
function toggleSiren(){
  if(menu.paused || !Vehicles.emergency(driver?.type))return;
  driver.siren=!driver.siren;
  screen.focus();
}
$('siren').onclick=toggleSiren;
let map={w:'up',a:'left',s:'down',d:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',' ':'hand'};const clearKeys=()=>Object.keys(keys).forEach(k=>keys[k]=false);
function previewModel(){
  const type=$('type').value;
  const [length,width]=Vehicles.specs[type];
  const canvas=$('preview'),g=canvas.getContext('2d');
  const scale=Math.min(7,240/length,100/width);
  g.clearRect(0,0,canvas.width,canvas.height);
  g.save();g.translate(canvas.width/2,canvas.height/2);g.scale(scale,scale);
  const model=Vehicles.create(type,0,0);
  if(type==='Articulado'){
    Art.vehicle(g,model,-20,0,0,35,width,'Rear');
    Art.vehicle(g,model,18,0,0,39,width,'Front');
  }else Art.vehicle(g,model,0,0,0,length,width);
  g.restore();
  const {maxKmh,secondsTo60}=Vehicles.performance(type);
  const sprint=secondsTo60?' · 0–60 em '+secondsTo60.toFixed(2).replace('.',',')+' s':'';
  $('performance').textContent='Máx. '+maxKmh+' km/h'+sprint;
}
$('type').onchange=previewModel;
previewModel();
const dashboard=Dashboard.create($);
const menu=setupMenu(()=>{clearKeys();dashboard.silence()});
const screen=$('screen');
function resize(){
  screen.width=window.innerWidth;
  screen.height=window.innerHeight;
}
window.addEventListener('resize',resize);
resize();
for(const id of ['spawn','reset','jobstart']){
  $(id).addEventListener('click',()=> $('closePanel').click());
}
window.addEventListener('keydown',e=>{
if(menu.paused || e.target.matches('input,select'))return;
if(map[e.key]){keys[map[e.key]]=true;e.preventDefault()}
if(e.key.toLowerCase()==='h'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)toggleSiren();
if(e.key.toLowerCase()==='e'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)enter();});window.addEventListener('keyup',e=>{keys[map[e.key]]=false});window.addEventListener('blur',clearKeys);document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys[k]=false});
const dt=1/60;
let last=0;
function simulate(){
  time+=dt;hour=(hour+dt*(+$('clockrate').value)/60)%24;adjust+=dt;let target=Math.round(+$('density').value*Economy.demand(hour));if(adjust>.25){Economy.reconcile(active,all,target);adjust=0}let traffic=active;City.update(city,traffic,dt,time);incidents.rain=$("rain").checked;incidents.auto=$("autoevents").checked;Incidents.update(incidents,time,driver||player);Dispatch.update(city.dispatch,incidents,traffic,driver||player,dt,time);
  Traffic.update(traffic,dt,time,driver,driver||player,incidents);stride=0;if(driver){Vehicles.step(driver,keys,dt,(x,y,r)=>World.blocked(x,y,r)||Incidents.blocked(incidents,x,y,r,driver) ,incidents.rain,[...traffic,...parked]);player.x=driver.x;player.y=driver.y}else if(!player.fall){let x=+!!keys.right-+!!keys.left,y=+!!keys.down-+!!keys.up,m=Math.hypot(x,y)||1;let nx=player.x+x/m*55*dt,ny=player.y+y/m*55*dt;const level=World.surface(player,nx,ny,3);
if(level && !World.blocked(nx,ny,3)){
  Object.assign(player,level);
  if(x||y){
  walkDistance+=Math.hypot(nx-player.x,ny-player.y);
  stride=Math.sin(walkDistance*Math.PI/12);
}
player.x=nx;player.y=ny}}
Effects.impacts(city,traffic,driver,player,dt,time);
Effects.skid(city,driver,keys.hand,time);
Economy.update(economy,driver);zoom=Render.cameraZoom(zoom,driver?.v || 0,dt);
}
function frame(t){
  const elapsed=Math.min(.1,(t-last)/1000);
  last=t;
  if(menu.paused){requestAnimationFrame(frame);return;}
  accumulator+=elapsed;
  while(accumulator>=dt){
    simulate();
    accumulator-=dt;
  }
  const traffic=active;
  const target=Math.round(+$('density').value*Economy.demand(hour));
  const notice=Dispatch.status(city.dispatch,time);
  if($('dispatch').textContent!==notice)$('dispatch').textContent=notice;
  const choice=driver ? null : interaction();
  const candidate=choice?.target;
  const label=driver?'Sair':choice?.action==='steal'?'Roubar':choice?.action==='rent'?'Usar':'Entrar';
  $('interact').hidden=!candidate;
  if(candidate){
    const prompt=label+' · '+candidate.type;
    if($('actionLabel').textContent!==prompt)$('actionLabel').textContent=prompt;
  }
  if($('enter').textContent!==label)$('enter').textContent=label;
  $('siren').hidden=!Vehicles.emergency(driver?.type);
  const pressed=String(!!driver?.siren);
  if($('siren').getAttribute('aria-pressed')!==pressed)$('siren').setAttribute('aria-pressed',pressed);
  dashboard.update(player,driver,economy.mission,traffic,!!driver && city.skid?.driver===driver && (keys.hand||driver.sliding));
Render.draw(screen,{candidate,zoom,stride,player,driver,traffic,parked,time,debug,city,incidents,mission:economy.mission});$('clock').textContent=formatHour(hour);$('hour').value=hour;$('economy').textContent='R$ '+economy.money+' | '+economy.completed+' serviços | '+(economy.mission?Economy.jobs[economy.mission.kind].label+' — '+(economy.mission.stage?'destino':'coleta'):'Sem missão');$('congestion').textContent='Demanda: '+target+' | Veículos lentos: '+(traffic.length?Math.round(100*traffic.filter(o=>o.v<8).length/traffic.length):0)+'%';$('incidentstatus').textContent=incidents.events.length+' incidentes | '+incidents.blockedTurns+' entradas bloqueadas';$('status').textContent=(driver?driver.type+' · '+Dashboard.kmh(driver)+' km/h':'A pé')+' | '+traffic.length+' agentes | '+traffic.filter(o=>o.risk).length+' alertas | '+traffic.reduce((s,o)=>s+(o.conflicts||0),0)+' episódios | '+city.boarded+' embarques | '+city.alighted+' desembarques | '+city.impacts+' atropelamentos | '+city.people.filter(p=>p.state!=='aboard').length+' pessoas nas ruas';requestAnimationFrame(frame)}requestAnimationFrame(frame)})();
