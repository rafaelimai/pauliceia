(function(G){
  // Distances use four world units per metre. Durations are in seconds.
  const flight=.42, rise=1.9, upright=2.35, markLife=14;

  function knockDown(person,point,dx,dy){
    let x=point.x,y=point.y;
    const steps=Math.ceil(Math.hypot(dx,dy)/2);
    for(let i=1;i<=steps;i++){
      const nx=point.x+dx*i/steps,ny=point.y+dy*i/steps;
      if(World.blocked(nx,ny,3) || (point.deck && !World.surface(point,nx,ny,3)))break;
      x=nx;y=ny;
    }
    person.fall={heightM:point.heightM,deck:point.deck,x:point.x,y:point.y,fromX:point.x,fromY:point.y,toX:x,toY:y,
      direction:dx>=0?1:-1,age:0,angle:0,height:0};
  }

  function advanceFall(person,dt){
    const f=person.fall;
    f.age+=dt;
    if(f.awaiting)f.age=Math.min(f.age,rise);
    const u=Math.min(1,f.age/flight);
    f.height=7*4*u*(1-u);
    f.angle=f.direction*Math.PI/2*u*World.clamp((upright-f.age)/(upright-rise),0,1);
    if(f.age<upright){
      f.x=f.toX+(f.fromX-f.toX)*(1-u)**2;
      f.y=f.toY+(f.fromY-f.toY)*(1-u)**2;
    }else if(person.e){
      // Rejoin the paused walk, wait or crossing without teleporting.
      const home=City.routePosition(person);
      const d=Math.hypot(home.x-f.x,home.y-f.y);
      if(d>24*dt){
        f.x+=(home.x-f.x)*24*dt;
        f.y+=(home.y-f.y)*24*dt;
        return;
      }
      person.fall=null;
    }else person.fall=null;
    if(!person.e){person.x=f.x;person.y=f.y;}
  }

  function eject(city,car){
    const e=World.nearest(car.x,car.y,car);
    const c=Math.cos(car.a),s=Math.sin(car.a);
    const door=Vehicles.specs[car.type][1]/2+1;
    const seat=car.type==='Articulado'?13:0;
    const point={deck:car.deck,heightM:car.heightM,x:car.x+c*seat+s*door,y:car.y+s*seat-c*door};
    const dx=(e.b.x-e.a.x)/e.length,dy=(e.b.y-e.a.y)/e.length;
    const along=World.clamp((point.x-e.a.x)*dx+(point.y-e.a.y)*dy,0,e.length);
    const side=(point.y-e.a.y)*dx-(point.x-e.a.x)*dy<0?-1:1;
    const person={id:city.people.length,e,s:along,side,dir:1,state:'walk',speed:7,trip:false,wait:0};
    const carry=Math.min(12,car.v*.14);
    const push=car.type==='Moto'?25:19;
    knockDown(person,point,s*push+c*carry,-c*push+s*carry);
    city.people.push(person);
    return person;
  }

  function contact(p,o){
    const [length,width]=Vehicles.specs[o.type];
    const dx=p.x-o.x,dy=p.y-o.y,c=Math.cos(o.a),s=Math.sin(o.a);
    const x=Math.max(0,Math.abs(dx*c+dy*s)-length/2);
    const y=Math.max(0,Math.abs(dy*c-dx*s)-width/2);
    return x*x+y*y<=9;
  }

  function impacts(city,traffic,driver,player,dt,time=0){
    const grid=new Spatial.Grid(64);
    function add(person,position){
      if(person.fall){
        advanceFall(person,dt);
        if(!person.fall)person.grace=1;
        return;
      }
      if(person.grace>0){person.grace-=dt;return;}
      grid.insert({person,...position});
    }
    for(const p of city.people)if(p.state!=='aboard' && !p.exit)add(p,City.position(p));
    if(!driver)add(player,player);
    function check(o){
      if(o.v<9 || o.type==='Patinete')return;
      for(const p of grid.near(o.x,o.y,Vehicles.radius(o.type)+3)){
        if(!World.sameLevel(p,o) || p.person.fall || !contact(p,o))continue;
        const a=o===driver?Math.atan2(o.vy,o.vx):o.a;
        const push=Math.min(38,10+o.v*.2);
        knockDown(p.person,p,Math.cos(a)*push,Math.sin(a)*push);
        city.impacts++;
        if(city.dispatch)Dispatch.reportImpact(city.dispatch,p.person,time);
      }
    }
    if(driver)check(driver);
    for(const o of traffic)check(o);
  }

  function wheels(o){
    const [l,w]=Vehicles.specs[o.type];
    const a=o.type==='Articulado'?o.tail:o.a;
    const c=Math.cos(a),s=Math.sin(a);
    const rear=o.type==='Articulado'?30:l*.33;
    const x=o.x-c*rear,y=o.y-s*rear;
    return (o.type==='Moto'?[0]:[-1,1]).map(k=>({x:x-s*k*w*.38,y:y+c*k*w*.38,heightM:o.heightM}));
  }

  function skid(city,driver,hand,time){
    const marks=city.marks;
    while(marks.length && time-marks[0].time>markLife)marks.shift();
    if(!driver || (!hand && !driver.sliding) || driver.v<9 || driver.type==='Patinete'){
      city.skid=null;
      return;
    }
    const points=wheels(driver);
    const last=city.skid;
    if(last?.driver===driver){
      const distance=Math.hypot(driver.x-last.x,driver.y-last.y);
      if(distance<.01){city.skid=null;return;}
      if(distance<8)marks.push({time,deck:!!driver.deck,from:last.points,to:points});
    }
    city.skid={driver,x:driver.x,y:driver.y,points};
  }
  G.Effects={impacts,eject,skid,markLife};
})(globalThis);
