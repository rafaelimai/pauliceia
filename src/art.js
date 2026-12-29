(function(G){
const sprites=new Map();
function load(type,url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{sprites.set(type,im);resolve(im)};im.onerror=reject;im.src=url})}
function hash(x,y){let n=Math.sin(x*12.9898+y*78.233)*43758.5453;return n-Math.floor(n)}
function emergencyBody(r,type,l,w){
  const ambulance=type==='Ambulância';
  r(-l/2,-w/2,l,w,'#141c2a');
  r(-l/2+1,-w/2+1,l-2,w-2,ambulance?'#f4f2e6':'#20314c');
  if(ambulance){
    for(const side of [-1,1])r(-l/2+1,side*(w/2-2)-1,l-2,2,'#ee513c');
    r(-11,-1.5,10,3,'#168586');r(-7.5,-5,3,10,'#168586');
    r(5,-5,1,10,'#bbc2bd');
  }else{
    r(-7,-6,13,12,'#faf8dd');r(-12,-5,4,10,'#67819a');
    for(const side of [-1,1])for(let i=0;i<3;i++)r(-6+4*i,side*5-1,2,2,'#1e3659');
    r(9,-1,5,2,'#f4b746');
  }
  r(l/2-9,-5,5,10,'#314d63');r(l/2-9,-5,2,10,'#7d9eb2');
  for(const y of [-6,4]){
    r(-l/2,y,2,2,'#fa503e');r(l/2-2,y,2,2,'#fff9b6');
  }
}
function lightbar(g,r,o,time){
  const x=o.type==='Ambulância'?6:1;
  r(x-2,-6,4,12,'#121628');
  for(const side of [-1,1]){
    const lit=o.siren && (Math.floor(time*5)%2===0)===(side<0);
    const color=side<0?'#ff3838':'#379aff';
    if(lit){g.shadowColor=color;g.shadowBlur=12;}
    r(x-1.5,side*3-2,3,4,lit?color:side<0?'#983c40':'#37599b');
    if(lit){
      r(x-1,side*3-1,2,2,'#fff');
      g.shadowBlur=0;g.fillStyle=color+'44';g.beginPath();
      g.arc(x,side*5,10,0,Math.PI*2);g.fill();
    }
  }
}
// All bodies face +X. Keep the wheels and paint under the glass and trim.
function carBody(g,r,o,l,w){
  const van=o.type==='Carga',pickup=o.type==='Trilha',gt=o.type==='Veloz GT';
  const hatch=o.type==='Uno'||o.type==='Pingo';
  const round=o.type==='Pingo'?4:gt?3:van||pickup?1:2;
  const x=l/2,y=w/2;
  const glass='#193046';
  function poly(color,...points){
    g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);
    for(const point of points.slice(1))g.lineTo(...point);
    g.closePath();g.fill();
  }
  for(const k of [-1,1]){
    r(-l*.4,k*(y-1)-1.4,l*.19,2.8,'#141c27');
    r(l*.22,k*(y-1)-1.4,l*.18,2.8,'#141c27');
  }
  const d=round;
  poly(o.color,[-x,-y+d],[-x+d,-y],[x-d,-y],[x,-y+d],[x,y-d],[x-d,y],[-x+d,y],[-x,y-d]);
  g.lineWidth=.8;g.strokeStyle='#1c2637';g.stroke();
  r(-x+d,-y+1,l-2*d,1,'#ffffff88');
  r(-x+d,y-2,l-2*d,1.5,'#13182866');
  const front=van?x-4:pickup?x-7:gt?6:x-5;
  const roof=front-(gt?6:4);
  const back=pickup?0:van?-x+2:hatch?-x+2:-x+5;
  if(!van){
    if(pickup){
      r(-x+1.5,-y+1.8,x-3,w-3.6,'#252934');
      for(let i=-4;i<5;i+=2)r(-x+3,i,x-6,.9,'#515758');
      r(-2,-y+1,2,w-2,'#141925');
    }else{
      poly(glass,[back,-y+2],[back+(gt?6:3),-y+2.8],[back+(gt?6:3),y-2.8],[back,y-2]);
      r(back+.4,-y+2,1,w-4,'#506a82');
    }
    for(const k of [-1,1]){
      const side=k*(y-1.6);
      r(back,side-1,roof-back+1,2,glass);
      r((back+roof)/2,side-1,1,2,o.color);
    }
  }else{
    for(let i=-4;i<=4;i+=2)r(-x+3,i,l-15,.8,'#17233b33');
    r(-x+1,-.5,3,1,'#30394a');
    r(roof-4,-y+1,1,w-2,'#0003');
  }
  poly(glass,[roof,-y+2],[front,-y+2.8],[front,y-2.8],[roof,y-2]);
  poly('#78b1c5',[roof+.4,-y+2.5],[front-1,-y+3],[front-1,.5]);
  for(const k of [-1,1]){
    r(front-2,k*y-1,2,2,'#27303e');
    r(x-2.4,k*(y-2.4)-1,1.7,2.3,'#fff6be');
    r(-x+.6,k*(y-2.4)-1,1.6,2.4,'#e4312f');
  }
  r(x-1.2,-y*.4,1,y*.8,'#172433');
  if(gt){
    for(const k of [-1,1]){
      r(front+1,k*1.6-.75,x-front-3,1.5,'#f7efda');
      r(back+6,k*1.6-.75,5,1.5,'#f7efda');
    }
    r(-x+1,-y+1,2,w-2,'#18232c');
  }
}
function body(g,o,x,y,a,l,w,part='',time=0){g.save();g.translate(x,y);g.rotate(a);const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};r(-l/2+2,-w/2+3,l,w,'#10171b66');const im=sprites.get(o.type+part);
if(o.type==='Ambulância'||o.type==='Viatura'){
  if(im){g.imageSmoothingEnabled=false;g.drawImage(im,-l/2,-w/2,l,w);}
  else emergencyBody(r,o.type,l,w);
  lightbar(g,r,o,time);
  g.restore();return;
}
if(im){g.imageSmoothingEnabled=false;g.drawImage(im,-l/2,-w/2,l,w);g.restore();return}if(o.type==='Moto'||o.type==='Patinete'){
  r(-l/2,-1.5,l,3,'#161a1d');r(-l*.25,-w*.3,l*.55,w*.6,o.color);
  r(l*.25,-w*.65,2,w*1.3,'#20252a');r(-2,-w*.45,4,w*.9,'#394d65');
  r(-1.5,-1.5,3,3,'#e4dfd3');
  if(o.type==='Moto')r(-l*.4,-w*.5,4,w,'#33383b');
}else if(o.type==='Articulado'){
  r(-l/2,-w/2,l,w,'#252a2b');r(-l/2+1,-w/2+1,l-2,w-2,o.color);
  r(-l/2+3,-w/2+3,l-6,w-6,'#d2d1c6');
  for(const k of [-1,1]){
    r(-l/2+2,k*(w/2-4)-1,l-4,2,'#477b68');
    r(l/2-2,k*w*.32-1,2,3,'#fff0b0');r(-l/2,k*w*.32-1,2,3,'#c94037');
  }
  r(-5,-4,10,8,'#8e9696');
}else carBody(g,r,o,l,w);
g.restore()}
function vehicle(g,o,x,y,a,l,w,part='',time=0){
  body(g,o,x,y,a,l,w,part,time);
  if(!o.damage || part==='Rear')return;
  g.save();g.translate(x,y);g.rotate(a);
  const hood=l*.3,angle=o.dentAngle||0;
  const front=Math.abs(Math.cos(angle))>=Math.abs(Math.sin(angle));
  g.scale(Math.cos(angle)<0?-1:1,Math.sin(angle)<0?-1:1);
  if(!front){g.rotate(Math.PI/2);[l,w]=[w,l];}
  g.translate(l*.5-1,0);
  const size=Math.min(w*.38,2+o.damage*.05);
  g.beginPath();g.moveTo(0,-size);g.lineTo(-size*.7,-size*.5);
  g.lineTo(-size*.35,0);g.lineTo(-size,size*.6);g.lineTo(0,size);
  g.fillStyle='#29242a';g.fill();
  g.lineWidth=.8;g.strokeStyle='#c3b7a1';g.stroke();g.restore();
  if(o.damage<60)return;
  // Short, fading plumes over the hood, tied to simulation time.
  g.save();
  for(let i=0;i<4;i++){
    const age=(time*1.1+i/4)%1;
    g.fillStyle='rgba(38,32,38,'+(.75*(1-age))+')';
    g.beginPath();
    g.arc(x+Math.cos(a)*hood+Math.sin(i+age*4)*age*5,
          y+Math.sin(a)*hood-22*age,2+age*5,0,Math.PI*2);g.fill();
  }
  g.restore();
}
// Project the roof above its footprint. The world still owns the unmodified
// ground polygon, including non-rectangular buildings from imported maps.
const styles=[
  {wall:'#c8b6a0',roof:'#c36f4b',glass:'#525868',floors:1},
  {wall:'#bba083',roof:'#dfcbb0',glass:'#455561',floors:3},
  {wall:'#416270',roof:'#97a9ab',glass:'#89b7c4',floors:5},
  {wall:'#b7b2a9',roof:'#c3c2b9',glass:'#4e6877',floors:4},
  {wall:'#768182',roof:'#a8aaa1',glass:'#344858',floors:2}
];
// Paving and entrances belong to the fictional lots only.
function lot(g,p){
  const [, ,a,b]=p;
  const dx=a.x-b.x,dy=a.y-b.y,len=Math.hypot(dx,dy);
  if(len<36)return;
  g.save();
  g.beginPath();p.forEach((v,i)=>i?g.lineTo(v.x,v.y):g.moveTo(v.x,v.y));
  g.closePath();g.lineJoin='round';
  g.strokeStyle='#777c72';g.lineWidth=19;g.stroke();
  g.strokeStyle='#b5b2a5';g.lineWidth=16;g.stroke();
  g.translate(b.x,b.y);g.rotate(Math.atan2(dy,dx));
  const paved=hash(a.x,b.y)>.45;
  const depth=paved?16:12;
  g.fillStyle=paved?'#b5b2a5':'#6c8256';g.fillRect(-4,0,len+8,depth);
  g.fillStyle='#d5cbbb';g.fillRect(len/2-9,0,18,depth+3);
  for(let y=3;y<depth;y+=3){
    g.fillStyle='#655e5433';g.fillRect(len/2-9,y,18,1);
  }
  for(const x of [8,len-8]){
    g.fillStyle='#52494177';g.fillRect(x-5,5,13,10);
    g.fillStyle='#ecd6b3';g.fillRect(x-6,3,12,10);
    g.fillStyle='#566740';g.fillRect(x-5,4,10,8);
    g.fillStyle='#839d51';g.fillRect(x-4,4,7,5);
  }
  g.restore();
}
function building(g,p){
  if(p.length<3)return;
  const a=p[0],b=p[1],seed=hash(a.x,a.y);
  const kind=Math.floor(seed*styles.length),style=styles[kind];
  const angle=Math.atan2(b.y-a.y,b.x-a.x),c=Math.cos(angle),s=Math.sin(angle);
  let left=0,right=0,top=0,bottom=0;
  for(const v of p){
    const x=(v.x-a.x)*c+(v.y-a.y)*s,y=(v.y-a.y)*c-(v.x-a.x)*s;
    left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  const w=right-left,h=bottom-top;
  if(!w||!h)return;
  const height=Math.min(9*style.floors,w*.45,h*.45);
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  function path(){
    g.beginPath();g.moveTo(a.x,a.y);
    for(let i=1;i<p.length;i++)g.lineTo(p[i].x,p[i].y);
    g.closePath();
  }
  g.save();
  g.lineJoin='round';
  // Contact shadow and sun shadow.
  for(const k of [.16,.52,1]){
    g.save();g.translate(k*height*.72,k*height*.54);
    path();g.fillStyle='#10192a33';g.fill();g.restore();
  }
  g.translate(-height*.22,-height);
  for(let i=0;i<p.length;i++){
    const v=p[i],q=p[(i+1)%p.length];
    const dx=q.x-v.x,dy=q.y-v.y,len=Math.hypot(dx,dy);
    if(len<1)continue;
    g.save();
    g.transform(dx/len,dy/len,.22,1,v.x,v.y);
    rect(0,0,len,height,style.wall);
    const floors=Math.min(style.floors,Math.max(1,Math.floor(height/7)));
    const columns=Math.min(48,Math.floor(len/(kind===2?8:12)));
    const pitch=len/Math.max(1,columns),row=height/floors;
    for(let j=0;j<floors;j++){
      const y=j*row;
      rect(0,y,len,1.2,'#f5eee2a0');
      rect(0,y+1.2,len,1.1,'#13263466');
      for(let k=0;k<columns;k++){
        const x=k*pitch;
        const door=j===floors-1 && k===Math.floor(columns/2);
        const gap=kind===2?1:4;
        rect(x+gap/2,y+2,pitch-gap,door?row-2:row*.55,door?'#233344':style.glass);
        rect(x+gap/2,y+2,pitch-gap,1,'#d8efff80');
        rect(x+pitch*.55,y+2,1,row*.55,'#162d3c80');
        if(kind===1 && !door)rect(x+.8,y+row-2,pitch-1.6,2,'#e4d5b8');
      }
    }
    if(Math.abs(dy)>Math.abs(dx))rect(0,0,len,height,'#0c1e3366');
    g.restore();
  }
  path();g.fillStyle=style.roof;g.fill();
  g.strokeStyle='#313d44';g.lineWidth=1.4;g.stroke();
  g.clip();
  g.translate(a.x,a.y);g.rotate(angle);g.translate(left,top);
  if(kind===0){
    // Clay tiles, ridge cap and two roof pitches.
    rect(w/2,0,w/2,h,'#632b2266');
    for(let i=0;i<w;i+=Math.max(5,w/96)){
      rect(i,0,1,h,'#722e2544');rect(i+1,0,1,h,'#ffddad44');
    }
    for(let i=0;i<h;i+=Math.max(8,h/64))rect(0,i,w,1,'#78311f66');
    rect(w/2-2,0,5,h,'#873c29');rect(w/2-2,0,3,h,'#eb9a6e');
  }else{
    for(let x=18;x<w;x+=Math.max(26,w/48))rect(x,0,1,h,'#34495822');
    for(let y=18;y<h;y+=Math.max(26,h/48))rect(0,y,w,1,'#34495822');
  }
  if(w>32 && h>32){
    function box(x,y,l,d,roof){
      rect(x+4,y+5,l,d,'#1e2b3666');
      rect(x,y+3,l,d,'#515d65');rect(x,y,l,d,roof);
      rect(x,y,l,1.5,'#fff9e6');rect(x,y,1,d,'#ffffff66');
    }
    const x=w*(.19+.13*hash(a.y,a.x)),y=h*(.18+.1*hash(b.x,b.y));
    if(kind===0){
      box(x,y,7,9,'#ecd7ba');rect(x+2,y+2,3,5,'#563b34');
    }else{
      box(x,y,Math.min(w*.27,30),Math.min(h*.26,23),'#e2e0d2');
      rect(x+4,y+3,6,4,'#778183');
      if(kind===1 || kind===3){
        const tx=w*.64,ty=h*.63;
        for(const [dx,dy,r,color] of [[4,5,8,'#16263866'],[0,2,7,'#254362'],[0,0,7,'#5389a8'],[-1,-1,4,'#8cb6c4']]){
          g.beginPath();g.arc(tx+dx,ty+dy,r,0,Math.PI*2);g.fillStyle=color;g.fill();
        }
      }
      if(kind===2 || kind===4 || seed>.7){
        const count=Math.min(4,Math.floor(w/30));
        for(let i=0;i<count;i++){
          const fx=w*.24+i*14,fy=h*.64;
          box(fx,fy,12,12,'#cfd4ce');
          g.beginPath();g.arc(fx+6,fy+6,4,0,Math.PI*2);g.fillStyle='#45575f';g.fill();
          rect(fx+2,fy+5,8,1,'#94a5a6');rect(fx+5,fy+2,1,8,'#94a5a6');
        }
      }
      if(kind===1 && w>68 && h>60){
        // A tiled roof terrace with a low planter and shade canopy.
        box(w*.53,h*.2,w*.27,h*.24,'#ae9373');
        rect(w*.55,h*.22,w*.22,4,'#506d43');
        for(let i=0;i<4;i++)rect(w*.55+i*w*.05,h*.22,3,2,'#94b268');
        rect(w*.57,h*.31,w*.14,h*.09,'#f9edce');
      }
      if(kind===2 && w>65){
        const sx=w*.59,sy=h*.2;
        box(sx,sy,24,20,'#344f67');
        for(let i=1;i<4;i++)rect(sx+6*i,sy,1,20,'#8daebb');
        rect(sx,sy+10,24,1,'#afc3cc');
      }
    }
  }
  g.restore();
  g.save();g.translate(-height*.22,-height);path();g.clip();
  g.lineWidth=8;g.strokeStyle='#23324466';g.stroke();
  g.lineWidth=4;g.strokeStyle=kind===0?'#944a39':'#ede9da';g.stroke();g.restore();
}
function tree(g,x,y){g.fillStyle='#24382a55';g.beginPath();g.arc(x+3,y+4,8,0,7);g.fill();for(let i=0;i<3;i++){g.fillStyle=['#365d3e','#47784b','#648b50'][i];g.beginPath();g.arc(x+i*2-2,y-i*2,6,0,7);g.fill()}}
G.Art={load,vehicle,lot,building,tree,hash,sprites};})(globalThis);
