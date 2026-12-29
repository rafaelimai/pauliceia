(function(G) {
  // World coordinates use four units per metre.
  function kmh(driver) {
    return Math.round((driver?.v || 0) * 3.6 / 4);
  }

  function drawMap(canvas, focus, mission, traffic=[]) {
    const g = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const span = World.start ? World.size + 160 : Math.min(World.size + 200, 3200);
    const scale = h / span;
    const center = (value, half) => half * 2 >= World.size ? World.size / 2 :
      World.clamp(value, half - 80, World.size - half + 80);
    const x = center(focus.x, w / scale / 2), y = center(focus.y, span / 2);
    const px = v => (v - x) * scale + w / 2;
    const py = v => (v - y) * scale + h / 2;
    g.fillStyle = '#211e39';
    g.fillRect(0, 0, w, h);
    const roads = World.indices?.roads.query(x-w/scale/2,y-span/2,x+w/scale/2,y+span/2) || World.roads;
    g.lineCap = 'round';
    for(const park of World.parks){
      g.fillStyle='#548065';
      g.beginPath();
      park.p.forEach((p,i)=>i ? g.lineTo(px(p.x),py(p.y)) : g.moveTo(px(p.x),py(p.y)));
      g.fill();
    }
    for(const river of World.rivers){
      g.strokeStyle='#439fc0';g.lineWidth=river.w*scale;
      g.beginPath();
      river.p.forEach((p,i)=>i ? g.lineTo(px(p.x),py(p.y)) : g.moveTo(px(p.x),py(p.y)));
      g.stroke();
    }
    for (const road of roads) {
      g.strokeStyle = road.w>=60 ? '#d5c7a9' : '#9694b6';
      g.lineWidth = Math.max(3, road.w * scale * .82);
      g.beginPath();
      road.p.forEach((p,i) => i ? g.lineTo(px(p.x),py(p.y)) : g.moveTo(px(p.x),py(p.y)));
      g.stroke();
    }
    for(const e of World.deckEdges){
      if(!e.a.heightM || !e.b.heightM){
        const end=e.a.heightM?e.b:e.a;
        g.fillStyle='#ffb054';g.fillRect(px(end.x)-4,py(end.y)-4,8,8);
      }
      g.strokeStyle='#ffb054';g.lineWidth=4;
      g.beginPath();g.moveTo(px(e.a.x),py(e.a.y));g.lineTo(px(e.b.x),py(e.b.y));g.stroke();
    }
    for(const unit of traffic){
      if(!unit.response)continue;
      const x=px(unit.x),y=py(unit.y);
      g.fillStyle=unit.type==='Viatura'?'#4a83ff':'#e13b43';
      g.fillRect(x-10,y-10,20,20);
      g.fillStyle='#fff';
      g.fillRect(x-6,y-2,12,4);
      if(unit.type==='Ambulância')g.fillRect(x-2,y-6,4,12);
    }
    if (mission) {
      const p = mission.points[mission.stage];
      g.fillStyle = '#58fbd4';
      g.fillRect(World.clamp(px(p.x),10,w-10)-9,World.clamp(py(p.y),10,h-10)-9,18,18);
    }
    g.save();
    g.translate(px(focus.x), py(focus.y));
    g.rotate(focus.a || 0);
    g.beginPath();
    if (focus.type) {
      g.moveTo(18,0); g.lineTo(-13,-13); g.lineTo(-7,0); g.lineTo(-13,13); g.closePath();
    } else g.arc(0,0,11,0,Math.PI*2);
    g.strokeStyle = '#100b28'; g.lineWidth = 7; g.stroke();
    g.fillStyle = '#ffda55'; g.fill();
    g.restore();
  }

  function create(get) {
    const siren = new Audio('assets/sirene.wav');
    siren.loop=true;
    let sounding=false;
    function updateSiren(focus,traffic,enabled){
      let distance=focus.siren?0:520;
      for(const o of traffic){
        if(o.siren)distance=Math.min(distance,Math.hypot(o.x-focus.x,o.y-focus.y));
      }
      if(!enabled || distance>=520){
        if(sounding)siren.pause();
        sounding=false;
        return;
      }
      siren.volume=.27*(1-distance/520)**2;
      if(!sounding){
        sounding=true;
        siren.play().catch(()=>{sounding=false;});
      }
    }
    const brakes=new Audio('assets/freio.wav');
    brakes.loop=true;
    brakes.preservesPitch=false;
    let squealing=false;
    function updateBrakes(active,speed){
      if(!active){
        if(squealing)brakes.pause();
        squealing=false;
        return;
      }
      brakes.volume=Math.min(.48,speed/125);
      brakes.playbackRate=.85+Math.min(speed/300,.35);
      if(!squealing){
        squealing=true;
        brakes.currentTime=0;
        brakes.play().catch(()=>{squealing=false;});
      }
    }
    const collision=new Audio('assets/batida.wav');
    const heard=new WeakSet();
    function updateCollision(driver,enabled){
      const impact=driver?.impact;
      if(!enabled)collision.pause();
      if(!impact || heard.has(impact))return;
      heard.add(impact);
      if(!enabled)return;
      collision.volume=Math.min(.9,.18+impact.kmh/150);
      collision.playbackRate=1.14-Math.min(.32,impact.kmh/400);
      collision.currentTime=0;
      collision.play().catch(()=>{});
    }
    const motor = new Audio('assets/motor.wav');
    motor.loop = true;
    motor.preservesPitch = false;
    let running = false;
    function silence() {
      collision.pause();
      updateBrakes(false,0);
      siren.pause();
      sounding=false;
      motor.pause();
      running = false;
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });
    function update(player, driver, mission, traffic=[], skidding=false) {
      const speed = kmh(driver);
      get('speed').textContent = speed;
      get('gauge').value = speed;
      get('mode').textContent = driver?.type || 'A pé';
      const focus=driver || player;
      const nearby=World.indices?.edges.near(focus.x,focus.y,100) || World.edges;
      let distance=Infinity, street='';
      for(const e of nearby){
        if(!!e.deck!==!!focus.deck)continue;
        const d=World.dist(focus.x,focus.y,e.a,e.b);
        if(d<distance && d<=e.w/2+50){ distance=d; street=e.name; }
      }
      get('street').textContent=focus.deck?'Minhocão +'+Math.round(focus.heightM)+' m':street;
      drawMap(get('radar'), focus, mission,traffic);
      const enabled=get('sound').checked && !document.hidden;
      updateCollision(driver,enabled);
      const damage=get('damage');
      damage.hidden=!driver || driver.type==='Patinete';
      if(!damage.hidden){
        damage.textContent='Dano '+(driver.damage||0)+'%';
        damage.className=driver.damage>=60?'severe':'';
      }
      updateSiren(focus,traffic,enabled);
      updateBrakes(enabled && skidding && speed>0,speed);
      if (!driver || driver.type === 'Patinete' || !enabled) {
        if (running) motor.pause();
        running=false;
        return;
      }
      const ratio = Math.min(speed / 150, 1);
      motor.playbackRate = .82 + ratio * 1.35;
      motor.volume = .25 + ratio * .32;
      if (!running) {
        running = true;
        motor.play().catch(() => { running = false; });
      }
    }
    return {update, silence};
  }
  G.Dashboard = {create, kmh, drawMap};
})(globalThis);
