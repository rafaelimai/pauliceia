// Bairro fictício. Coordenadas locais em metros, sem dados cartográficos externos.
(function(G) {
  const elements = [], ids = new Map();
  const origin = -23.54, metresPerDegree = 111320;
  const lonScale = metresPerDegree * Math.cos(origin * Math.PI / 180);
  function node([x,y,heightM=0]) {
    const key = x + ',' + y + ',' + heightM;
    if (ids.has(key)) return ids.get(key);
    const id = elements.length + 1;
    ids.set(key,id);
    elements.push({type:'node', id, heightM, lat:origin-y/metresPerDegree, lon:-46.68+x/lonScale});
    return id;
  }
  function way(points,tags) {
    const nodes = points.map(node);
    const id = elements.length + 1;
    elements.push({type:'way',id,nodes,tags});
    return id;
  }
  function road(name, points, lanes=2, tags={}) {
    return way(points,{name, highway:lanes>2?'primary':'residential', lanes:String(lanes), ...tags});
  }

  const river = [[0,80],[145,55],[285,45],[430,65],[580,105],[735,120],[880,98],[1030,57]];
  const north = river.map(([x,y])=>[x,y-45]);
  const south = river.map(([x,y])=>[x,y+45]);
  const blocks = [
    south,
    [[0,255],[155,245],[300,225],[450,230],[585,265],[720,300],[870,295],[1030,245]],
    [[0,400],[175,395],[330,380],[480,355],[620,385],[750,445],[890,450],[1030,405]],
    [[0,620],[215,575],[365,545],[510,515],[650,485],[785,572],[905,580],[1030,555]],
    [[0,770],[260,730],[405,700],[545,670],[685,640],[775,725],[895,735],[1030,700]],
    [[0,920],[295,890],[430,860],[580,830],[710,800],[800,875],[905,905],[1030,855]]
  ];
  const paulista = blocks[3].slice(0,5);
  const startWay = road('Av. Paulista', paulista,4,{cycleway:'lane'});
  road('Rua Bela Vista',blocks[3].slice(4));
  road('Marginal Norte',north.slice().reverse(),3,{oneway:'yes'});
  road('Marginal Sul',south,3,{oneway:'yes'});
  for(const [i,name] of [[0,'Oeste'],[3,'Central'],[7,'Leste']]){
    road('Ponte '+name,[north[i],south[i]],4,{bridge:'yes'});
  }
  // Only the two ramp mouths connect to the surface streets.
  const elevated=blocks[1].slice(0,6).map(([x,y],i)=>[x,y,i===0||i===5?0:6]);
  road('Elevado Minhocão',elevated,4,{bridge:'viaduct'});
  road('Rua do Mercado',blocks[1].slice(5));
  road('Rua das Palmeiras',blocks[2]);
  road('Alameda dos Ipês',blocks[4]);
  road('Av. dos Parques',blocks[5],4);
  const names = ['Rua do Porto','Av. Faria Lima','Rua Augusta','Rua da Consolação',
    'Av. Brigadeiro','Av. 23 de Maio','Rua Vergueiro','Rua da Mooca'];
  names.forEach((name,i)=>{
    const column = blocks.map(row=>row[i]);
    if(i===5) column.splice(3,0,[774,506]);
    road(name,column,i===5?6:i===1?4:2,i===1?{cycleway:'lane'}:{});
  });
  for(const [j,i] of [[0,3],[1,0],[1,1],[1,5],[2,1],[2,5],[3,1],[3,2],[3,3],[3,4],[3,5],[4,1],[4,5]]){
    elements[node(blocks[j][i])-1].tags = {highway:'traffic_signals'};
  }

  // Bilinear interpolation keeps the lots aligned with the angled streets.
  for(let j=0;j<blocks.length-1;j++) for(let i=0;i<7;i++) {
    const corners = [blocks[j][i],blocks[j][i+1],blocks[j+1][i+1],blocks[j+1][i]];
    function point(u,v) {
      return [0,1].map(k=>(1-v)*((1-u)*corners[0][k]+u*corners[1][k])+
        v*((1-u)*corners[3][k]+u*corners[2][k]));
    }
    function lot(x,y,w,h,tags) {
      const a = point(x,y);
      way([a,point(x+w,y),point(x+w,y+h),point(x,y+h),a],tags);
    }
    if ((j===3 && i===2) || (j===4 && i===3) || (j===1 && i===6)) {
      lot(.14,.14,.72,.72,{leisure:'park',name:j===3?'Parque Trianon':j===4?'Parque das Flores':'Praça das Artes'});
      continue;
    }
    if (j===4 && i===4) {
      lot(.28,.20,.42,.23,{building:"yes"});
      lot(.28,.53,.42,.23,{building:"yes"});
      continue;
    }
    const cols = i===1 || i===0 ? 2 : 3;
    for(let u=0;u<cols;u++) for(let v=0;v<2;v++){
      const inset = .19 + ((i+j+u+v)%3)*.018;
      lot(inset+u*.6/cols,.2+v*.32,.48/cols,.225,{building:'yes'});
    }
  }
  way(river,{waterway:'river',name:'Rio das Pontes'});
  G.PAULICEIA_OSM = {elements,startWay};
})(globalThis);
