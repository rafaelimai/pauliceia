(function(G){
function cameraZoom(previous, speed, seconds) {
  const target = Math.max(.98, 1.28 - Math.max(0, speed - 20) / 560);
  return previous + (target - previous) * (1 - Math.exp(-seconds / .85));
}
function cameraCenter(position, half) {
  // Limit empty space beyond the map while keeping the player visible.
  return World.size < half * 1.6 ? position : World.clamp(position, half * .8, World.size - half * .8);
}
const screenY=p=>p.y-4*(p.heightM||0);
function rampMouth(g,e){
  const reverse=!!e.a.heightM;
  const mouth=reverse?e.b:e.a;
  const end=e.apron;
  // Keep the turning area clear of through-lane paint and mark each stop line.
  const start=mouth.junctionWidth/2;
  g.save();
  g.translate(mouth.x,mouth.y);
  g.fillStyle='#393f43';
  g.beginPath();g.arc(0,0,start+4,0,Math.PI*2);g.fill();
  for(const link of World.adj.get(mouth.id)){
    if(link.deck)continue;
    g.save();g.rotate(Math.atan2(link.b.y-mouth.y,link.b.x-mouth.x));
    g.fillStyle='#393f43';g.fillRect(0,-link.w/2,start+7,link.w);
    g.fillStyle='#e9dfc9';g.fillRect(start+7,-link.w/2+2,3,link.w/2-4);
    g.restore();
  }
  g.rotate(Math.atan2(e.b.y-e.a.y,e.b.x-e.a.x)+(reverse?Math.PI:0));
  g.fillStyle='#393f43';
  g.beginPath();g.moveTo(0,-40);g.lineTo(start,-52);g.lineTo(end+2,-40);
  g.lineTo(end+2,40);g.lineTo(start,52);g.lineTo(0,40);g.fill();
  g.fillStyle='#dddac7';
  for(let y=-38;y<38;y+=7)g.fillRect(start+4,y,10,3.5);
  g.fillRect(start+17,-39,3,37);
  for(const side of [-1,1]){
    g.save();g.scale(1,side);
    g.strokeStyle='#ede3c8';g.lineWidth=2;
    g.beginPath();g.moveTo(start,51);g.lineTo(end,41);g.stroke();
    g.restore();
  }
  g.fillStyle='#f4c554';g.fillRect(start+15,-1,end-start,2);
  g.strokeStyle='#d0cab3';g.lineWidth=1.3;g.setLineDash([6,6]);
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(start,side*19);
    g.quadraticCurveTo(0,side*19,-side*10,side*start);
    g.stroke();
  }
  g.restore();
}
function drawDeck(g,road,focus,time){
  const base=[];
  for(const e of World.deckEdges){
    if(e.apron)rampMouth(g,e);
    if(e.apron)base.push(World.point(e,e.apron),World.point(e,e.length-e.apron));
    if(e.b.heightM)base.push(e.b);
  }
  const points=base.map(p=>({x:p.x,y:screenY(p)}));
  const below=World.deckAt(focus.x,focus.y);
  const cutaway=!focus.deck && below.distance<road.w/2+65 && below.heightM>=2.5;
  function line(path,color,width){
    g.beginPath();
    path.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));
    g.lineWidth=width;g.strokeStyle=color;g.stroke();
  }
  g.save();
  g.lineCap='butt';
  if(cutaway)g.globalAlpha=.25;
  else{
    line(base,'#121a2b55',road.w+16);
    g.save();g.translate(0,7);line(points,'#414555',road.w+10);g.restore();
    line(points,'#c4bfad',road.w+9);
  }
  line(points,'#464c57',road.w);
  line(points,'#f6c464',2);
  for(const e of World.deckEdges){
    function stripe(off,color,width){
      const a=World.point(e,e.a.heightM?0:e.apron,off),b=World.point(e,e.length-(e.b.heightM?0:e.apron),off);
      line([{x:a.x,y:screenY(a)},{x:b.x,y:screenY(b)}],color,width);
    }
    for(const side of [-1,1]){
      stripe(side*(e.w/2+1),'#f0e5c5',3);
      g.setLineDash([13,12]);stripe(side*19,'#f2eddb',1.25);g.setLineDash([]);
    }
    if(e.apron){
      const mouth=e.a.heightM?e.b:e.a;
      const inbound=World.edges.find(link=>link.deck && link.b===mouth);
      const light=World.point(inbound,inbound.length-e.apron+6,inbound.w/2+10);
      g.fillStyle='#11182b';g.fillRect(light.x-6,light.y-6,12,12);
      g.fillStyle=Traffic.green(inbound,time)?'#59d384':'#ef5555';
      g.fillRect(light.x-4,light.y-4,8,8);
      for(const dir of [1,-1]){
        const arrow=World.point(e,e.a.heightM?e.length-e.apron-46:e.apron+46,dir*11);
        g.save();g.translate(arrow.x,screenY(arrow));g.rotate(arrow.a+(dir<0?Math.PI:0));
        line([{x:-12,y:0},{x:10,y:0}],'#fff2c8',3);
        line([{x:3,y:-5},{x:10,y:0},{x:3,y:5}],'#fff2c8',3);g.restore();
      }
    }
    const middle=World.point(e,e.length/2);
    g.save();g.translate(middle.x,screenY(middle));g.rotate(middle.a);
    g.font='bold 11px sans-serif';g.textAlign='center';
    g.strokeStyle='#1a1b25';g.lineWidth=3;g.fillStyle='#fff1c8';
    const label=e.a.heightM===e.b.heightM?road.name:'Rampa · Minhocão';
    g.strokeText(label,0,-e.w/2-12);g.fillText(label,0,-e.w/2-12);
    g.restore();
  }
  g.restore();
  return cutaway;
}
function drawMarks(g,marks,time,visible,deck=false){
  if(!marks?.length)return;
  g.save();
  g.strokeStyle='#121316';
  g.lineWidth=2.2;
  for(const segment of marks){
    if(!!segment.deck!==deck || !visible(segment.to[0]))continue;
    g.globalAlpha=.68*World.clamp((Effects.markLife-time+segment.time)/4,0,1);
    g.beginPath();
    segment.from.forEach((v,i)=>{
      g.moveTo(v.x,screenY(v));g.lineTo(segment.to[i].x,screenY(segment.to[i]));
    });
    g.stroke();
  }
  g.restore();
}
// Draw two responders walking from the ambulance, kneeling and returning.
function drawMedics(g,call){
  const {target,unit,elapsed,walkTime}=call;
  const amount=World.clamp(Math.min(elapsed,2*walkTime+4-elapsed)/walkTime,0,1);
  const treating=amount===1;
  const angle=Math.atan2(target.y-unit.y,target.x-unit.x);
  const c=Math.cos(angle),s=Math.sin(angle);
  const tx=target.x,ty=screenY(target);
  if(call.event && elapsed<walkTime+4){
    City.drawPerson(g,{x:tx,y:ty},'#e6974e',0,false,{height:0,angle:Math.PI/2});
  }
  for(const side of [-1,1]){
    const fromX=unit.x+side*13*Math.sin(unit.a);
    const fromY=screenY(unit)-side*13*Math.cos(unit.a);
    const x=fromX+(tx-side*s*11-fromX)*amount;
    const y=fromY+(ty+side*c*11-fromY)*amount;
    const stride=Math.sin(elapsed*15);
    const reach=treating?Math.sin(elapsed*6)*1.6:0;
    g.save();g.translate(x,y);
    g.fillStyle='#14212b66';g.beginPath();g.ellipse(0,6,6,2,0,0,7);g.fill();
    g.lineCap='round';g.lineWidth=2.5;
    for(const k of [-1,1]){
      g.strokeStyle='#12364c';g.beginPath();g.moveTo(k*2,2);
      g.lineTo(k*(treating?5:2+stride),treating?5:8+k*stride);g.stroke();
    }
    if(treating)g.translate(side*s*reach,3-side*c*reach);
    g.fillStyle='#037a83';g.fillRect(-4,-4,8,8);
    g.fillStyle='#dbff73';g.fillRect(-4,1,8,1.5);
    g.fillStyle='#fff';g.fillRect(-2,-2,4,1);g.fillRect(-.5,-3.5,1,4);
    for(const k of [-1,1]){
      g.strokeStyle='#fff7e6';g.beginPath();g.moveTo(k*4,-2);
      if(treating)g.lineTo(k*2+s*side*(6+reach),-c*side*(6+reach));
      else g.lineTo(k*5,2+k*stride*2);
      g.stroke();
    }
    g.fillStyle='#e4ac85';g.fillRect(-3,-8,6,5);
    g.fillStyle='#eff6fa';g.fillRect(-3.5,-10,7,4);
    g.fillStyle='#198488';g.fillRect(-4,-7,8,1.5);
    if(side===1){
      g.fillStyle='#bd462e';g.fillRect(5,1,8,6);
      g.fillStyle='#fff';g.fillRect(7,3,4,1.5);g.fillRect(8,2,1.5,4);
    }
    g.restore();
  }
}
function draw(c,state){let g=c.getContext('2d'),{player,driver,traffic,parked,time,debug}=state,focus=driver||player;function r(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}r(0,0,c.width,c.height,'#596653');g.save();const zoom = state.zoom ?? 1.28;
const hw = c.width / (2*zoom), hh = c.height / (2*zoom);
const cx = cameraCenter(focus.x, hw);
// Keep the player above the dashboard and touch controls near the south edge.
const cy = Math.max(focus.y, cameraCenter(focus.y, hh));
g.translate(c.width/2,c.height/2);
g.scale(zoom,zoom);
g.translate(-cx,-cy);
r(0,0,World.size,World.size,'#92978a');
let box=[cx-hw-100,cy-hh-100,cx+hw+100,cy+hh+100],visible=o=>o.x>=box[0]&&o.x<=box[2]&&o.y>=box[1]&&o.y<=box[3],roads=World.indices?World.indices.roads.query(...box):World.roads,edges=World.indices?World.indices.edges.query(...box):World.edges,buildings=World.indices?World.indices.buildings.query(...box):World.buildings;function path(p){g.beginPath();p.forEach((v,i)=>i?g.lineTo(v.x,v.y):g.moveTo(v.x,v.y))}g.lineJoin='round';g.lineCap='round';
function stroke(p,color,width){
  path(p);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
for(const park of World.parks){
  path(park.p);g.fillStyle='#668752';g.fill();
  stroke(park.p,'#c7ba94',9);
  const [a,b,d,e]=park.p;
  stroke([a,d],'#c7ba94',6);stroke([b,e],'#c7ba94',6);
  for(let i=1;i<9;i++)for(let j=1;j<9;j++){
    if(i===j || i+j===9) continue;
    const u=i/9, v=j/9;
    const x=(1-v)*(a.x*(1-u)+b.x*u)+v*(e.x*(1-u)+d.x*u);
    const y=(1-v)*(a.y*(1-u)+b.y*u)+v*(e.y*(1-u)+d.y*u);
    if(visible({x,y}))Art.tree(g,x+Math.sin(i*j)*6,y+Math.cos(i+j)*7);
  }
  g.fillStyle='#fff6d4';g.font='bold 13px sans-serif';
  g.fillText(park.name,(a.x+d.x)/2-45,(a.y+d.y)/2);
}
for(const river of World.rivers){
  stroke(river.p,'#577c53',river.w+64);
  stroke(river.p,'#354f56',river.w+10);
  stroke(river.p,'#387988',river.w);
  g.setLineDash([38,62,14,48]);
  stroke(river.p,'#75b6b7',3);g.setLineDash([]);
}
for(const road of roads){
  if(road.bridge==='viaduct')continue;
  if(road.bridge){
    g.save();g.translate(12,18);
    stroke(road.p,'#161c2a77',road.w+26);g.restore();
    stroke(road.p,'#535762',road.w+24);
  }
  stroke(road.p,road.bridge?'#ded4bc':'#b4b1a2',road.w+12);
}
for(const road of roads){
  if(road.bridge==='viaduct')continue;
  stroke(road.p,road.bridge ? '#50545b' : '#393f43',road.w);
  if(!['yes','1','true','-1'].includes(road.oneway)){
    g.setLineDash([12,14]);stroke(road.p,'#b6b3a4',1);g.setLineDash([]);
  }
}
for(const e of edges){
  if(e.deck)continue;
  if(e.one && e.length>110){
    const p=World.point(e,e.length/2);
    if(visible(p)){
      g.save();g.translate(p.x,p.y);g.rotate(p.a);
      g.strokeStyle='#e4e0ca';g.lineWidth=2;
      for(let lane=0;lane<e.lanes;lane++){
        const y=Traffic.track(e,lane,'Uno');
        g.beginPath();g.moveTo(-10,y);g.lineTo(10,y);
        g.moveTo(4,y-4);g.lineTo(10,y);g.lineTo(4,y+4);g.stroke();
      }
      g.restore();
    }
  }
  for(let k=1;k<e.lanes;k++){const off=(Traffic.track(e,k-1,'Uno')+Traffic.track(e,k,'Uno'))/2;path([World.point(e,0,off),World.point(e,e.length,off)]);g.strokeStyle='#b6b3a4';g.lineWidth=1;g.setLineDash([10,12]);g.stroke();g.setLineDash([])}if(e.cycle){path([World.point(e,0,e.w/2-4),World.point(e,e.length,e.w/2-4)]);g.strokeStyle='#9d514d';g.lineWidth=7;g.stroke()}if(World.signals.has(e.b.id)){const stop=e.b.ramp?e.b.junctionWidth/2+18:22;let p=World.point(e,Math.max(0,e.length-stop),e.w/2+4);r(p.x-4,p.y-4,8,8,Traffic.green(e,time)?'#59d384':'#ef5555')}}if(World.start)for(const p of buildings)Art.lot(g,p);
for(const p of [...buildings].sort((a,b)=>a[0].y-b[0].y))Art.building(g,p);
if(!World.trees){World.trees=[];for(let road of World.roads){if(road.bridge==='viaduct')continue;for(let i=1;i<road.p.length;i++){let a=road.p[i-1],b=road.p[i],len=Math.hypot(b.x-a.x,b.y-a.y);for(let t=30;t<len-30;t+=75){let x=a.x+(b.x-a.x)*t/len-(b.y-a.y)/len*(road.w/2+10),y=a.y+(b.y-a.y)*t/len+(b.x-a.x)/len*(road.w/2+10);if(!World.blocked(x,y,8)&&World.roads.every(q=>q.p.slice(1).every((v,j)=>World.dist(x,y,q.p[j],v)>q.w/2+5)))World.trees.push({x,y})}}}}for(let tree of World.trees)if(visible(tree))Art.tree(g,tree.x,tree.y);for(let road of roads){if(!road.name || road.bridge==='viaduct')continue;
for(let i=1;i<road.p.length;i++){
  const a=road.p[i-1],b=road.p[i], x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  if(!visible({x,y}))continue;
  g.save();g.translate(x,y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  if(b.x<a.x)g.rotate(Math.PI);
  g.font='bold 11px sans-serif';g.textAlign='center';
  g.lineWidth=3;g.strokeStyle='#242631';g.fillStyle='#f9efd8';
  g.strokeText(road.name,0,-road.w/2-14);g.fillText(road.name,0,-road.w/2-14);g.restore();
}}
function body(o,x,y,a,l,w,part=''){Art.vehicle(g,o,x,y,a,l,w,part,time)}function vehicle(o){let [l,w]=Vehicles.specs[o.type];if(o.type==='Articulado'){body(o,o.x,o.y,o.a,39,w,"Front");let x=o.x-Math.cos(o.a)*20,y=o.y-Math.sin(o.a)*20;g.fillStyle='#555';g.beginPath();g.arc(x,y,8,0,7);g.fill();const rear=Vehicles.rear(o);body(o,rear.x,rear.y,rear.a,35,w,"Rear")}else{body(o,o.x,o.y,o.a,l,w);if(o.type==='Moto'||o.type==='Patinete'){g.fillStyle='#eee';g.beginPath();g.arc(o.x,o.y,3,0,7);g.fill()}}if(debug){g.strokeStyle=o.risk?'#ff5555':o.aware?'#ffcc55':'#55cc9980';g.beginPath();g.moveTo(o.x,o.y);g.arc(o.x,o.y,85,o.a-.85,o.a+.85);g.closePath();g.stroke()}}
function drawLayer(deck){
  const onLayer=o=>!!o.deck===deck && visible(o);
  drawMarks(g,state.city?.marks,time,visible,deck);
  if(state.incidents)Incidents.draw(g,state.incidents,onLayer);
  if(state.city)City.draw(g,state.city,onLayer);
  for(const o of [...traffic,...parked])if(onLayer(o)){
    g.save();g.translate(0,screenY(o)-o.y);vehicle(o);g.restore();
  }
  for(const call of state.city?.dispatch?.calls||[]){
    if(call.unit?.treating && onLayer(call.target))drawMedics(g,call);
  }
}
drawLayer(false);
for(const road of roads)if(road.bridge==='viaduct'){
  const cutaway=drawDeck(g,road,focus,time);
  g.save();if(cutaway)g.globalAlpha=.26;
  drawLayer(true);g.restore();
}
if(state.candidate){
  const car=state.candidate;
  const [length,width]=Vehicles.specs[car.type];
  function outline(body,l){
    g.save();g.translate(body.x,body.y-(car.heightM||0)*4);g.rotate(body.a);
    g.strokeStyle='#ffdf56';g.lineWidth=2;
    g.strokeRect(-l/2-3,-width/2-3,l+6,width+6);
    g.restore();
  }
  if(car.type==='Articulado'){
    outline(car,39);outline(Vehicles.rear(car),35);
  }else outline(car,length);
}
if(driver){g.save();g.translate(0,screenY(driver)-driver.y);vehicle(driver);g.restore();}else City.drawPerson(g,player,'#ffce34',state.stride || 0,true,player.fall);
if(state.mission){let p=state.mission.points[state.mission.stage];g.strokeStyle="#ffdc56";g.lineWidth=3;g.beginPath();g.arc(p.x,screenY(p),24,0,7);g.stroke();let dx=p.x-cx,dy=screenY(p)-cy,k=Math.min(1,(hw-35)/(Math.abs(dx)||1),(hh-35)/(Math.abs(dy)||1));g.fillStyle="#ffdc56";g.fillText("◆",cx+dx*k,cy+dy*k);}g.restore();if(state.incidents?.rain)r(0,0,c.width,c.height,"#38587840");}G.Render={draw,cameraZoom,cameraCenter};})(globalThis);
