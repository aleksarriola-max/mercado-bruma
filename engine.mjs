export const goods = ['Madera','Grano','Fibra','Arcilla','Metal'];
export const cost = {route:[1,0,0,1,0],post:[1,1,1,1,0],exchange:[0,2,0,0,3],card:[0,1,1,0,1],fleet:[2,0,1,0,0]};
export const specializations={
  agriculture:{name:'Agrícola',benefit:'+1 al producir grano o fibra con esta bolsa.'},
  industry:{name:'Industrial',benefit:'+1 al producir metal o arcilla con esta bolsa.'},
  trade:{name:'Comercial',benefit:'Mejora todos tus precios de compra y venta en 1 M. El efecto no se acumula.'},
  harbor:{name:'Portuaria',benefit:'+1 M por embarque si esta bolsa tiene puerto. El efecto no se acumula.'},
  finance:{name:'Financiera',benefit:'+1 M por ronda. El efecto no se acumula.'}
};
export const empty = () => [0,0,0,0,0,0];
export const objectives = [
  ['Red portuaria','Controla dos puertos.'],
  ['Bolsa costera','Construye una bolsa junto a un puerto.'],
  ['Corredor comercial','Comercia 12 unidades con el mercado.'],
  ['Tesorería','Reúne 12 monedas.'],
  ['Nueva frontera','Mantén cuatro edificios en el mapa.']
];
export const actionCards={
  audit:{name:'Auditoría',effect:'Mueve al Dragón vigía. Si hay rivales elegibles junto a la región, elige a uno y toma al azar un material de su mano.'},
  corner:{name:'Acaparamiento',effect:'Elige un material. Cada rival te entrega todas las unidades que tenga de ese material.'},
  windfall:{name:'Bonanza',effect:'Toma dos unidades de tu elección. Pueden ser iguales si hay existencias.'},
  roads:{name:'Infraestructura',effect:'Construye hasta dos tramos gratuitos en ubicaciones válidas durante este turno.'}
};
export const prestigeCard={name:'Carta de prestigio',effect:'Suma 1 de influencia en privado. Se revela al ganar y puede darte el punto decisivo en el turno en que la compras.'};
export const names = ['Coral','Jade','Ámbar','Índigo'];
export const botProfiles={
  merchant:{name:'Valentina',label:'Comerciante',priority:['exchange','post','route','card'],port:5,trade:1},
  builder:{name:'Mateo',label:'Expansionista',priority:['post','route','exchange','card'],port:1,trade:3},
  planner:{name:'Isabella',label:'Estratega',priority:['exchange','card','post','route'],port:2,trade:3},
  navigator:{name:'Santiago',label:'Navegante',priority:['post','exchange','route','card'],port:9,trade:2},
  adaptive:{name:'Catalina',label:'Oportunista',priority:['exchange','post','route','card'],port:3,trade:2}
};
export const botLevels={easy:'Tranquila',normal:'Normal',hard:'Experta'};
export const normalizeBotLevel=level=>Object.hasOwn(botLevels,level)?level:'normal';
export const matchFormats={quick:{name:'Rápida',goal:7},normal:{name:'Normal',goal:10},advanced:{name:'Avanzada',goal:13}};
export const normalizeFormat=format=>Object.hasOwn(matchFormats,format)?format:'normal';
export const avatars={anchor:'⚓',sun:'☀',shell:'◈',star:'✦',wave:'≈',compass:'✧'};
export const seatPalette={
  coral:{name:'Coral',hex:'#e98568'},jade:{name:'Jade',hex:'#8eca9c'},amber:{name:'Ámbar',hex:'#f0c769'},
  violet:{name:'Violeta',hex:'#b6a9ed'},aqua:{name:'Turquesa',hex:'#57cbd1'},pink:{name:'Rosa',hex:'#f392b8'}
};
export const seasons={
  harvest:{name:'Gran cosecha',effect:'Cada edificio recibe 1 grano extra al producir grano.'},
  festival:{name:'Festival mercantil',effect:'Cada embarque paga 1 moneda adicional.'},
  rain:{name:'Temporada de lluvias',effect:'Cada edificio recibe 1 madera extra al producir madera.'},
  fair:{name:'Feria internacional',effect:'Las compras de materiales cuestan 1 moneda menos por unidad, con un mínimo de 1.'},
  winds:{name:'Vientos favorables',effect:'Construir una nave devuelve 1 moneda al abrir su ruta.'}
};
export function seasonAt(s,round=s.round){
  if(s.eventOffset===undefined||round<3||round%3!==0)return null;
  const ids=Object.keys(seasons);
  return ids[(s.eventOffset+round/3-1)%ids.length];
}
export function playerColor(player,seat){
  return seatPalette[player?.color]?.hex??Object.values(seatPalette)[seat].hex;
}
const clamp = (n, low, high) => Math.max(low,Math.min(high,n));
const check = (valid,message) => { if (!valid) throw Error(message); };
const shuffle = (items,rng) => {
  for(let i=items.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
};
const hexSteps=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
const hexRadius=(q,r)=>Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
function randomIsland(rng){
  const land=new Map();
  for(let q=-2;q<=2;q++)for(let r=-2;r<=2;r++){
    if(hexRadius(q,r)<=2)land.set(`${q},${r}`,[q,r]);
  }
  const ring=(q,r)=>hexSteps.map(([x,y])=>land.has(`${q+x},${r+y}`));
  function coastlineCell(q,r,min,max){
    const cells=ring(q,r);
    const count=cells.filter(Boolean).length;
    return count>=min&&count<=max&&cells.filter((shore,i)=>shore&&!cells[(i+1)%6]).length===1;
  }
  const edits=3+Math.floor(rng()*3);
  for(let step=0;step<edits;step++){
    const removable=[...land.values()].filter(([q,r])=>coastlineCell(q,r,2,4));
    if(!removable.length)break;
    const [q,r]=removable[Math.floor(rng()*removable.length)];
    land.delete(`${q},${r}`);
    const available=new Map();
    for(const [a,b] of land.values())for(const [x,y] of hexSteps){
      const u=a+x,v=b+y,key=`${u},${v}`;
      if(hexRadius(u,v)<=3&&!land.has(key)&&key!==`${q},${r}`&&coastlineCell(u,v,2,4)){
        available.set(key,[u,v]);
      }
    }
    const options=[...available.values()];
    const [u,v]=options.length?options[Math.floor(rng()*options.length)]:[q,r];
    land.set(`${u},${v}`,[u,v]);
  }
  return [...land.values()].sort(([a,b],[c,d])=>b-d||a-c);
}
export function board(rng) {
  const tiles=[], vertices=[], edges=[], keys=new Map(), links=new Map();
  const shape=randomIsland(rng);
  const terrain=shuffle([0,0,0,0,1,1,1,1,2,2,2,3,3,3,3,4,4,4,-1],rng);
  for(const [q,r] of shape){
    const id=tiles.length, x=340+Math.sqrt(3)*55*(q+r/2), y=258+82.5*r;
    const vs=Array.from({length:6},(_,i)=>{
      const a=(60*i-30)*Math.PI/180, vx=x+55*Math.cos(a), vy=y+55*Math.sin(a);
      const key=[Math.round(vx*100),Math.round(vy*100)].join(',');
      if(!keys.has(key)){
        keys.set(key,vertices.length);
        vertices.push({x:vx,y:vy,tiles:[],edges:[]});
      }
      const v=keys.get(key);
      vertices[v].tiles.push(id);
      return v;
    });
    const es=vs.map((v,i)=>{
      const w=vs[(i+1)%6], key=[Math.min(v,w),Math.max(v,w)].join(',');
      if(!links.has(key)){
        links.set(key,edges.length);
        vertices[v].edges.push(edges.length);
        vertices[w].edges.push(edges.length);
        edges.push({a:v,b:w,tiles:[]});
      }
      const e=links.get(key);
      edges[e].tiles.push(id);
      return e;
    });
    tiles.push({x,y,vs,es,g:terrain[id],n:0});
  }
  const adjacent=(a,b)=>tiles[a].es.some(e=>edges[e].tiles.includes(b));
  const productive=tiles.map((_,i)=>i).filter(i=>tiles[i].g>=0);
  function pickHot(options,remaining){
    if(!remaining)return [];
    for(let i=0;i<=options.length-remaining;i++){
      const tile=options[i];
      const rest=pickHot(options.slice(i+1).filter(next=>!adjacent(tile,next)),remaining-1);
      if(rest)return [tile,...rest];
    }
    return null;
  }
  const hot=pickHot(shuffle([...productive],rng),4);
  const hotValues=shuffle([6,6,8,8],rng);
  hot.forEach((id,i)=>tiles[id].n=hotValues[i]);
  const tokens=shuffle([2,3,3,4,4,5,5,9,9,10,10,11,11,12],rng);
  productive.filter(i=>!hot.includes(i)).forEach((id,i)=>tiles[id].n=tokens[i]);
  const coast=edges.flatMap((edge,i)=>edge.tiles.length===1?[i]:[]);
  const circuit=[];
  let id=coast[0],v=edges[id].a;
  do {
    circuit.push(id);
    const edge=edges[id];
    v=edge.a===v?edge.b:edge.a;
    id=vertices[v].edges.find(next=>next!==id&&edges[next].tiles.length===1);
  }while(id!==coast[0]);
  const offset=Math.floor(rng()*circuit.length);
  const ports=shuffle([-1,-1,-1,-1,0,1,2,3,4],rng).map((g,i)=>{
    const start=Math.floor(i*circuit.length/9),end=Math.floor((i+1)*circuit.length/9);
    return {g,e:circuit[(offset+start+Math.floor(rng()*(end-start)))%circuit.length]};
  });
  return {tiles,vertices,edges,ports};
}
const islandNames=['Isla de la Aguja','Isla de las Salinas'];
function addIslands(map,rng){
  const {tiles,vertices,edges,ports}=map;
  const mainland=tiles.slice();
  const basins=ports.map(port=>{
    const {a,b,tiles:adjacent}=edges[port.e];
    const x=(vertices[a].x+vertices[b].x)/2,y=(vertices[a].y+vertices[b].y)/2;
    const tile=tiles[adjacent[0]];
    const length=Math.hypot(x-tile.x,y-tile.y);
    return {port,x,y,nx:(x-tile.x)/length,ny:(y-tile.y)/length};
  });
  const lanes=[];
  for(const [i,direction] of [-1,1].entries()){
    // Face outward on opposite coasts and leave sea space for the entire crossing.
    const sites=basins.map(origin=>({...origin,ix:origin.x+origin.nx*182,iy:origin.y+origin.ny*182}));
    const valid=sites.filter(({x,y,nx,ny,ix,iy,port})=>!lanes.some(l=>l.port===port.e)
      &&mainland.every(tile=>{
        const distance=clamp((tile.x-x)*nx+(tile.y-y)*ny,20,182);
        return Math.hypot(tile.x-x-nx*distance,tile.y-y-ny*distance)>57;
      })&&lanes.every(l=>Math.hypot(tiles[l.tile].x-ix,tiles[l.tile].y-iy)>150));
    const origin=valid.sort((a,b)=>direction*(b.ix-a.ix))[0];
    if(!origin)continue;
    const {x,y,ix,iy,port}=origin;
    const tile=tiles.length,g=i===0?Math.floor(rng()*5):((tiles[lanes[0]?.tile]?.g??0)+1+Math.floor(rng()*4))%5;
    const vs=Array.from({length:6},(_,j)=>{
      const angle=(60*j-30)*Math.PI/180;
      const id=vertices.length;
      vertices.push({x:ix+39*Math.cos(angle),y:iy+39*Math.sin(angle),tiles:[tile],edges:[]});
      return id;
    });
    const es=vs.map((a,j)=>{
      const b=vs[(j+1)%6],e=edges.length;
      edges.push({a,b,tiles:[tile]});
      vertices[a].edges.push(e);vertices[b].edges.push(e);
      return e;
    });
    const landing=vs.reduce((nearest,v)=>Math.hypot(vertices[v].x-x,vertices[v].y-y)<Math.hypot(vertices[nearest].x-x,vertices[nearest].y-y)?v:nearest,vs[0]);
    tiles.push({x:ix,y:iy,vs,es,g,n:[4,5,9,10][Math.floor(rng()*4)],island:islandNames[i]});
    const harbor=es[(vs.indexOf(landing)+5)%6];
    ports.push({g,e:harbor,island:tile});
    lanes.push({port:port.e,tile,landing});
  }
  map.lanes=lanes;
}
export const charted=(s,t)=>!s.map.tiles[t]?.island||(s.map.lanes??[]).some((lane,i)=>lane.tile===t&&s.fleets?.[i]!==undefined);
export const defaultRules = {balanced:true,opening:true,friendly:true,pity:true,contracts:true,classic:false};
export function freightRoute(map,round){
  const ports=map.ports.filter(port=>port.g===-1&&port.island===undefined);
  const port=ports[(round/2-1)%ports.length];
  const {a,b,tiles}=map.edges[port.e];
  const coast=map.tiles[tiles[0]];
  const candidates=map.tiles.flatMap((tile,id)=>!tile.island&&tile.g>=0&&!tile.vs.includes(a)&&!tile.vs.includes(b)
    ?[{id,distance:Math.hypot(tile.x-coast.x,tile.y-coast.y)}]:[]);
  candidates.sort((a,b)=>a.distance-b.distance||a.id-b.id);
  return {origin:candidates[0].id,port:port.e};
}
function freight(rng,map,round,fleets){
  const products=shuffle(goods.map((_,i)=>i),rng).slice(0,2);
  return products.map((randomGood,i)=>{
    const destinations=(map?.lanes??[]).filter((_,id)=>fleets?.[id]!==undefined);
    const lane=i===1&&round>=3&&destinations.length?destinations[(round-3)%destinations.length]:null;
    const g=lane?map.tiles[lane.tile].g:randomGood;
    const secondary=(g+1+Math.floor(rng()*4))%5;
    const cargo=empty();
    cargo[g]=lane?2:3;
    cargo[secondary]=1;
    if(lane)return {g,cargo,owner:null,destination:lane.tile,reward:4};
    const route=i===0&&round%2===0?freightRoute(map,round):null;
    return {g,cargo,owner:null,...(route?{route,reward:4}:{reward:2})};
  });
}
export function freightRouteAccess(s,p,{origin,port}){
  const starts=s.map.tiles[origin].vs.filter(v=>s.buildings[v]?.p===p);
  const docks=ends(s,port).filter(v=>s.buildings[v]?.p===p);
  if(!starts.length)return 'origin';
  if(!docks.length)return 'port';
  const visited=new Set(starts);
  for(const v of visited){
    if(docks.includes(v))return 'ready';
    for(const edge of s.map.vertices[v].edges){
      if(s.routes[edge]!==p)continue;
      const next=neighbor(s,edge,v);
      if(!s.buildings[next]||s.buildings[next].p===p)visited.add(next);
    }
  }
  return 'route';
}
export function exportPort(s,p,contract){
  if(contract.route){
    return freightRouteAccess(s,p,contract.route)==='ready'
      ?s.map.ports.find(port=>port.e===contract.route.port):undefined;
  }
  return s.map.ports.find(port=>{
    if(!ends(s,port.e).some(v=>s.buildings[v]?.p===p))return false;
    if(contract.destination!==undefined){
      return port.island===contract.destination&&(s.map.lanes??[]).some((lane,i)=>lane.tile===port.island&&s.fleets?.[i]===p);
    }
    return port.g===-1||port.g===contract.g;
  });
}
export function hasHarborBonus(s,p){
  return s.map.ports.some(port=>ends(s,port.e).some(v=>
    s.buildings[v]?.p===p&&s.buildings[v].specialty==='harbor'));
}
export function shipmentReward(s,p,contract){
  return (contract.reward??2)+Number(hasHarborBonus(s,p))+Number(seasonAt(s)==='festival');
}
export function canShip(s,p,id){
  const contract=s.freight[id];
  return s.rules.contracts&&s.phase==='build'&&s.active===p&&contract?.owner===null
    &&s.players[p].deliveries<2&&!!exportPort(s,p,contract)&&canPay(s.players[p].hand,contract.cargo);
}
const hasSpecialty=(s,p,kind)=>owned(s,p).some(([,b])=>b.specialty===kind);
export function create(players,rng,settings={}) {
  const rules=Object.fromEntries(Object.entries(defaultRules).map(([key,value])=>[
    key,typeof settings?.[key]==='boolean'?settings[key]:value
  ]));
  if(rules.classic)Object.assign(rules,{balanced:false,opening:false,friendly:false,pity:false,contracts:false});
  const map=board(rng);
  if(!rules.classic)addIslands(map,rng);
  const rolls=players.map((_,i)=>({i,n:2+Math.floor(rng()*6)+Math.floor(rng()*6),tie:rng()}));
  rolls.sort((a,b)=>b.n-a.n||b.tie-a.tie);
  const order=players.map((_,i)=>(i+rolls[0].i)%players.length);
  const botLevel=normalizeBotLevel(settings?.botLevel);
  const roles=Object.keys(botProfiles);
  let nextRole=order[0]+map.tiles.findIndex(tile=>tile.g<0);
  const usedColors=new Set();
  players=players.map((player,i)=>{
    const color=Object.hasOwn(seatPalette,player.color)&&!usedColors.has(player.color)
      ?player.color:Object.keys(seatPalette).find(key=>!usedColors.has(key));
    usedColors.add(color);
    const avatar=Object.hasOwn(avatars,player.avatar)?player.avatar:Object.keys(avatars)[i%Object.keys(avatars).length];
    const appearance={color,avatar};
    if(!player.bot)return {...player,...appearance};
    const role=roles[nextRole++%roles.length];
    return {...player,...appearance,name:botProfiles[role].name,role};
  });
  const format=normalizeFormat(settings?.format);
  const eventOffset=!rules.classic?(format==='quick'?0:map.tiles.findIndex(tile=>tile.g<0)%Object.keys(seasons).length):undefined;
  return {id:globalThis.crypto?.randomUUID?.()??String(Date.now())+'-'+Math.random(),
    format,goal:matchFormats[format].goal,eventOffset,map,rules,botLevel,bank:rules.classic?[19,19,19,19,19]:null,freight:rules.contracts?freight(rng,map,1):[],players:players.map(p=>({...p,hand:[0,0,0,0,0,rules.classic?0:2],cards:[],stats:{produced:0,turns:0},volume:0,deliveries:0,flow:Array(5).fill(0)})),
    buildings:{},routes:{},...(!rules.classic?{fleets:{},harvest:[0,0,0,0,0],marketNews:[]}:{}),prices:[2,2,2,2,2],history:[[2],[2],[2],[2],[2]],
    auditor:map.tiles.findIndex(t=>t.g<0),order,draft:[...order,...order.slice().reverse()],step:0,
    active:order[0],phase:'setupPost',round:1,turn:0,awards:{network:null,market:null},audits:players.map(()=>0),
    deck:shuffle([...Array(14).fill('audit'),...Array(2).fill('roads'),...Array(2).fill('windfall'),...Array(2).fill('corner'),
      ...objectives.map((_,i)=>rules.classic?'prestige':'objective'+i)],rng),
    offers:[],dice:[],lastDice:[],rollSerial:0,production:[],discard:[],used:false,free:0,winner:null,log:['Cada colonia abre dos puestos comerciales.']};
}
export const note=(s,message)=>{s.log=[...s.log.slice(-39),message];};
const ends=(s,e)=>[s.map.edges[e].a,s.map.edges[e].b];
const neighbor=(s,e,v)=>ends(s,e).find(w=>w!==v);
export const spot=(s,v)=>!!s.map.vertices[v]&&!s.buildings[v]&&s.map.vertices[v].edges.every(e=>!s.buildings[neighbor(s,e,v)]);
const owned=(s,p)=>Object.entries(s.buildings).filter(([,b])=>b.p===p);
export function points(s,p) {
  return owned(s,p).reduce((n,[,b])=>n+b.level,0)+2*Object.values(s.awards).filter(w=>w===p).length+(s.revealed?.[p]??0)+s.players[p].deliveries;
}
export const privatePrestige=(s,p)=>s.winner===null?s.players[p].cards.filter(c=>c.kind==='prestige').length:0;
export function longest(s,p){
  function walk(v,used){
    if(used&&s.buildings[v]&&s.buildings[v].p!==p)return 0;
    return Math.max(0,...s.map.vertices[v].edges.filter(e=>s.routes[e]===p&&!(used&(1<<ids.indexOf(e)))).map(e=>1+walk(neighbor(s,e,v),used|(1<<ids.indexOf(e)))));
  }
  const ids=Object.keys(s.routes).map(Number).filter(e=>s.routes[e]===p);
  return Math.max(0,...ids.flatMap(e=>ends(s,e).map(v=>walk(v,0))));
}
function awards(s){
  for(const [key,values,min] of [['network',s.players.map((_,i)=>longest(s,i)),5],['market',s.bank?(s.audits??s.players.map(()=>0)):s.players.map(p=>p.volume),s.bank?3:15]]){
    const high=Math.max(...values),leaders=values.flatMap((n,i)=>n===high?[i]:[]);
    s.awards[key]=high<min?null:leaders.length===1?leaders[0]:leaders.includes(s.awards[key])?s.awards[key]:null;
  }
}
export function legal(s,p,type){
  if(p!==s.active||s.winner!==null)return [];
  const pieces=owned(s,p);
  if(type==='fleet'&&s.phase==='build'){
    return (s.map.lanes??[]).flatMap((lane,i)=>s.fleets?.[i]===undefined&&ends(s,lane.port).some(v=>s.buildings[v]?.p===p)?[i]:[]);
  }
  if(type==='post'&&['setupPost','build'].includes(s.phase)&&pieces.filter(([,b])=>b.level===1).length<5){
    return s.map.vertices.flatMap((v,i)=>spot(s,i)&&(s.phase==='setupPost'
      ?v.tiles.some(t=>!s.map.tiles[t].island)
      :v.edges.some(e=>s.routes[e]===p)||(s.map.lanes??[]).some((lane,j)=>lane.landing===i&&s.fleets?.[j]===p))?[i]:[]);
  }
  if(type==='route'&&['setupRoute','build'].includes(s.phase)&&Object.values(s.routes).filter(x=>x===p).length<15){
    return s.map.edges.flatMap((_,e)=>s.routes[e]===undefined&&ends(s,e).some(v=>s.phase==='setupRoute'?v===s.anchor:
      s.buildings[v]?s.buildings[v].p===p:s.map.vertices[v].edges.some(x=>s.routes[x]===p))?[e]:[]);
  }
  if(type==='exchange'&&s.phase==='build'&&pieces.filter(([,b])=>b.level===2).length<4)return pieces.filter(([,b])=>b.level===1).map(([v])=>Number(v));
  return [];
}
export function cardAvailability(s,p,card){
  if(!Object.hasOwn(actionCards,card.kind))return 'Cuenta automáticamente al comprobar la victoria.';
  if(s.winner!==null)return 'La partida terminó.';
  if(card.turn>=s.turn)return 'Podrás jugarla en tu próximo turno.';
  if(s.active!==p)return 'Es el turno de otra colonia.';
  if(s.phase!=='build')return 'Resuelve la tirada y al Dragón vigía antes de jugarla.';
  if(s.used)return 'Ya jugaste una carta de acción en este turno.';
  if(card.kind==='roads'&&!legal(s,p,'route').length)return 'Necesitas al menos un tramo disponible.';
  if(card.kind==='windfall'&&s.bank&&s.bank.reduce((sum,n)=>sum+n,0)<2)return 'La reserva debe tener al menos dos unidades.';
  return '';
}
const canPay=(hand,bundle)=>bundle.every((n,i)=>hand[i]>=n);
const transfer=(from,to,bundle)=>bundle.forEach((n,i)=>{from[i]-=n; if(to&&i<to.length)to[i]+=n;});
const validBundle=b=>Array.isArray(b)&&b.length===6&&b.every(n=>Number.isInteger(n)&&n>=0&&n<=99)&&b.some(Boolean);
export function portBonus(s,p,g){
  return Math.max(0,...s.map.ports.filter(port=>port.g===-1||port.g===g).flatMap(port=>ends(s,port.e)
    .map(v=>s.buildings[v]?.p===p?(port.g===-1?1:2)+s.buildings[v].level-1:0)));
}
const quoteBonus=(s,p,g,buy)=>portBonus(s,p,g)+Number(hasSpecialty(s,p,'trade'))+Number(buy&&seasonAt(s)==='fair');
export const quote=(s,p,g,buy)=>clamp(s.prices[g]+(buy?-1:1)*quoteBonus(s,p,g,buy),1,6);
export function recipeQuote(s,p,kind){
  const recipe=Object.hasOwn(cost,kind)?cost[kind]:null;
  if(!recipe||s.bank)return null;
  const {hand,flow}=s.players[p];
  const missing=recipe.map((n,i)=>kind==='route'&&s.free?0:Math.max(0,n-hand[i]));
  const blocked=missing.flatMap((n,i)=>n&&flow[i]===-1?[i]:[]);
  const total=missing.reduce((sum,n,i)=>{
    const bonus=quoteBonus(s,p,i,true);
    for(let unit=0;unit<n;unit++)sum+=clamp(Math.min(6,s.prices[i]+unit)-bonus,1,6);
    return sum;
  },0);
  return {missing,blocked,total};
}
export function bankRate(s,p,g){
  const owned=s.map.ports.filter(port=>ends(s,port.e).some(v=>s.buildings[v]?.p===p));
  return owned.some(port=>port.g===g)?2:owned.some(port=>port.g===-1)?3:4;
}
function stockTake(s,hand,g,n){
  const amount=s.bank?Math.min(s.bank[g],n):n;
  if(s.bank)s.bank[g]-=amount;
  hand[g]+=amount;
  return amount;
}
function market(s,p,g,buy){
  check(Number.isInteger(g)&&g>=0&&g<5,'Elige una mercancía.');
  const player=s.players[p], hand=player.hand, price=quote(s,p,g,buy);
  const direction=buy?1:-1;
  check(player.flow[g]!==-direction,'La mesa liquida cada mercancía en una sola dirección por ronda.');
  player.flow[g]=direction;
  check(buy?hand[5]>=price:hand[g]>0,buy?'Te faltan monedas.':'No tienes esa mercancía.');
  hand[g]+=buy?1:-1;
  hand[5]+=buy?-price:price;
  player.volume++;
  s.prices[g]=clamp(s.prices[g]+(buy?1:-1),1,6);
  s.history[g]=[...s.history[g].slice(-17),s.prices[g]];
  note(s,`${player.name} ${buy?'compró':'vendió'} ${goods[g].toLowerCase()} por ${price} M.`);
}
const bag=()=>Array.from({length:36},(_,i)=>2+i%6+Math.floor(i/6));
export function specialtyYieldBonus(specialty,material){
  return Number(specialty==='agriculture'&&[1,2].includes(material)||specialty==='industry'&&[3,4].includes(material));
}
function roll(s,p,rng){
  const noSeven=s.rules.opening&&s.round<=2;
  let a,b,n;
  if(s.rules.balanced){
    const draw=()=>shuffle(bag(),rng).slice(5);
    if(!s.dice.length)s.dice=draw();
    let index=noSeven?s.dice.findIndex(value=>value!==7):0;
    if(index<0){s.dice=draw();index=s.dice.findIndex(value=>value!==7);}
    n=s.dice.splice(index,1)[0];
    const lo=Math.max(1,n-6);
    a=lo+Math.floor(rng()*(Math.min(6,n-1)-lo+1));
    b=n-a;
  } else {
    do {
      a=1+Math.floor(rng()*6);
      b=1+Math.floor(rng()*6);
      n=a+b;
    }while(noSeven&&n===7);
  }
  s.lastDice=[a,b];
  s.rollSerial++;
  s.production=[];
  note(s,`${s.players[p].name} sacó ${n}.`);
  if(n===7){
    s.discard=s.players.map(player=>{
      const count=player.hand.slice(0,5).reduce((x,y)=>x+y,0);
      return count>=8?Math.floor(count/2):0;
    });
    s.phase=s.discard.some(Boolean)?'discard':'audit';
    return;
  }
  let paid=0;
  const demand=s.players.map(()=>[0,0,0,0,0]);
  const producing=[];
  const season=seasonAt(s);
  for(const [id,t] of s.map.tiles.entries()){
    if(t.n!==n||id===s.auditor)continue;
    let occupied=false;
    for(const v of t.vs){
      const b=s.buildings[v];
      if(b){
        occupied=true;
        const bonus=specialtyYieldBonus(b.specialty,t.g);
        const yieldBonus=season==='harvest'&&t.g===1||season==='rain'&&t.g===0;
        demand[b.p][t.g]+=b.level+bonus+Number(yieldBonus);
      }
    }
    if(occupied)producing.push(id);
  }
  const cleared=goods.map((_,g)=>{
    const amounts=demand.map(row=>row[g]);
    const total=amounts.reduce((a,b)=>a+b,0);
    if(s.bank&&total>s.bank[g]&&amounts.filter(Boolean).length>1)return false;
    let distributed=0;
    amounts.forEach((n,i)=>{
      const amount=stockTake(s,s.players[i].hand,g,n);
      distributed+=amount;
      if(s.harvest)s.harvest[g]+=amount;
      const stats=s.players[i].stats;
      if(stats)stats.produced+=amount;
      if(i===p)paid+=amount;
    });
    return distributed>0;
  });
  s.production=producing.filter(id=>cleared[s.map.tiles[id].g]);
  if(!paid&&s.rules.pity)s.players[p].hand[5]++;
  s.phase='build';
}
export function victims(s,p,t){
  if(!s.map.tiles[t])return [];
  return [...new Set(s.map.tiles[t].vs.map(v=>s.buildings[v]?.p))]
    .filter(i=>i!==undefined&&i!==p&&(!s.rules.friendly||points(s,i)>2)&&s.players[i].hand.slice(0,5).some(Boolean));
}
function audit(s,p,a,rng){
  check(Number.isInteger(a.t)&&s.map.tiles[a.t]&&charted(s,a.t)&&a.t!==s.auditor,'Elige otra región.');
  const eligible=victims(s,p,a.t);
  check(!eligible.length||eligible.includes(a.victim),'Elige a quién auditar.');
  s.auditor=a.t;
  if(eligible.length){
    const hand=s.players[a.victim].hand;
    const pool=hand.slice(0,5).flatMap((n,i)=>Array(n).fill(i));
    const g=pool[Math.floor(rng()*pool.length)];
    hand[g]--;s.players[p].hand[g]++;
  }
  note(s,`${s.players[p].name} movió al Dragón vigía.`);
  s.phase='build';
}
function objective(s,p,c){
  const ports=s.map.ports.filter(port=>ends(s,port.e).some(v=>s.buildings[v]?.p===p));
  return [
    ports.length>=2,
    ports.some(port=>ends(s,port.e).some(v=>s.buildings[v]?.p===p&&s.buildings[v].level===2)),
    s.players[p].volume>=12,
    s.bank?s.players[p].hand.slice(0,5).reduce((sum,n)=>sum+n,0)>=12:s.players[p].hand[5]>=12,
    owned(s,p).length>=4
  ][Number(c.kind.slice('objective'.length))];
}
export function apply(previous,p,a,rng,now=Date.now()){
  const s=structuredClone(previous), player=s.players[p];
  check(player&&s.winner===null,'La partida terminó.');
  const hand=player.hand;
  if(a.type==='discard'){
    check(s.phase==='discard'&&s.discard[p]&&validBundle(a.bundle)&&a.bundle[5]===0&&a.bundle.reduce((x,y)=>x+y,0)===s.discard[p]&&canPay(hand,a.bundle),'Revisa el descarte.');
    transfer(hand,s.bank,a.bundle);
    s.discard[p]=0;
    if(!s.discard.some(Boolean))s.phase='audit';
  } else if(a.type==='accept'||a.type==='decline'||a.type==='cancel'){
    const offer=s.offers.find(o=>o.id===a.id&&(a.type==='cancel'?o.from===p:o.to===p)&&o.until>now);
    check(s.phase==='build'&&offer,'La oferta ya no está disponible.');
    if(a.type==='accept'){
      const from=s.players[offer.from];
      check(canPay(from.hand,offer.give)&&canPay(hand,offer.get),'Cambió el saldo de una de las partes.');
      transfer(from.hand,hand,offer.give);
      transfer(hand,from.hand,offer.get);
      s.lastTrade={sequence:(s.lastTrade?.sequence??0)+1,kind:'offer',p,from:offer.from};
      note(s,`${from.name} y ${player.name} cerraron un trato.`);
    }
    s.offers=s.offers.filter(o=>o!==offer);
  } else if(a.type==='offer'){
    check(s.phase==='build'&&s.players[a.to]&&a.to!==p&&(p===s.active||a.to===s.active),'Negocia con quien tiene el turno.');
    check(validBundle(a.give)&&validBundle(a.get)&&a.give.every((v,i)=>!v||!a.get[i])&&canPay(hand,a.give)&&(!s.bank||(!a.give[5]&&!a.get[5])),'Revisa las dos partes del intercambio.');
    if(a.counter!==undefined){
      check(s.offers.some(o=>o.id===a.counter&&o.to===p&&o.from===a.to&&o.until>now),'La oferta original ya no está disponible.');
    }
    s.offers=s.offers.filter(o=>o.until>now&&o.id!==a.counter&&!(o.from===p&&o.to===a.to));
    if(player.bot)player.lastOfferRound=s.round;
    s.offers.push({id:a.id,from:p,to:a.to,give:a.give,get:a.get,until:now+(player.bot?15000:45000)});
  } else {
    check(p===s.active,'Es el turno de otra colonia.');
    if(a.type==='bot-barter'){
      check(s.phase==='build'&&player.bot&&s.bank&&player.lastOfferRound!==s.round,'El intercambio no está disponible.');
      const other=s.players[a.to];
      check(a.to!==p&&other?.bot&&Number.isInteger(a.give)&&Number.isInteger(a.get)
        &&a.give>=0&&a.give<5&&a.get>=0&&a.get<5&&a.give!==a.get,'El intercambio no está disponible.');
      check(hand[a.give]>1&&hand[a.get]<2&&other.hand[a.get]>1&&other.hand[a.give]<2,'La mano cambió. Revisa el intercambio.');
      hand[a.give]--;other.hand[a.give]++;
      other.hand[a.get]--;hand[a.get]++;
      player.lastOfferRound=s.round;
      s.lastTrade={sequence:(s.lastTrade?.sequence??0)+1,kind:'offer',p,from:a.to};
      note(s,`${player.name} dio ${goods[a.give].toLowerCase()} a ${other.name} a cambio de ${goods[a.get].toLowerCase()}.`);
    } else if(a.type==='fleet'){
      check(Number.isInteger(a.at)&&legal(s,p,'fleet').includes(a.at),'Necesitas controlar el puerto de salida y una ruta marítima sin dueño.');
      check(canPay(hand,cost.fleet),'No tienes los materiales para la nave.');
      transfer(hand,null,cost.fleet);
      s.fleets[a.at]=p;
      if(seasonAt(s)==='winds')hand[5]++;
      note(s,`${player.name} abrió una ruta a ${s.map.tiles[s.map.lanes[a.at].tile].island}.`);
    } else if(['post','route','exchange'].includes(a.type)){
      check(Number.isInteger(a.at)&&legal(s,p,a.type).includes(a.at),'Esa ubicación no está disponible.');
      if(s.phase==='build'){
        if(a.type==='route'&&s.free)s.free--;
        else {
          check(canPay(hand,cost[a.type]),'No tienes los materiales necesarios.');
          transfer(hand,s.bank,cost[a.type]);
        }
      }
      if(a.type==='route'){
        s.routes[a.at]=p;
        if(s.phase==='setupRoute'){
          if(s.step>=s.players.length){
            for(const id of s.map.vertices[s.anchor].tiles){
              const g=s.map.tiles[id].g;if(g>=0)stockTake(s,hand,g,1);
            }
          }
          s.step++;
          s.active=s.draft[s.step]??s.order[0];
          s.phase=s.step===s.draft.length?'roll':'setupPost';
        }
      } else {
        const specialty=a.type==='exchange'&&s.harvest?a.specialty:undefined;
        check(a.type!=='exchange'||!s.harvest||Object.hasOwn(specializations,specialty),'Elige una especialización para la bolsa.');
        s.buildings[a.at]={p,level:a.type==='post'?1:2,...(specialty?{specialty}:{})};
        if(s.phase==='setupPost'){s.anchor=a.at;s.phase='setupRoute';}
      }
      note(s,`${player.name} construyó ${{post:'un puesto',route:'una ruta',exchange:'una bolsa'}[a.type]}.`);
    } else if(a.type==='roll'){
      check(s.phase==='roll','Ahora no puedes tirar.');roll(s,p,rng);
    } else if(a.type==='move'){
      check(s.phase==='audit','El Dragón vigía no se mueve ahora.');audit(s,p,a,rng);
    } else {
      check(s.phase==='build','Completa la fase actual.');
      if(a.type==='buy'||a.type==='sell'){
        check(!s.bank,'En esta mesa se intercambian materiales con la reserva.');
        market(s,p,a.g,a.type==='buy');
      } else if(a.type==='buy-recipe'){
        const plan=recipeQuote(s,p,a.kind);
        check(plan?.missing.some(Boolean),'No hay materiales pendientes de compra.');
        check(!plan.blocked.length,'Ya vendiste uno de esos materiales en esta ronda.');
        check(plan.total===a.total,'Cambió la cotización. Revisa el coste actualizado.');
        check(hand[5]>=plan.total,'Te faltan monedas.');
        plan.missing.forEach((n,g)=>{
          for(let unit=0;unit<n;unit++)market(s,p,g,true);
        });
      } else if(a.type==='barter'){
        check(s.bank&&[a.give,a.get].every(g=>Number.isInteger(g)&&g>=0&&g<5)&&a.give!==a.get,'Selecciona dos materiales distintos.');
        const rate=bankRate(s,p,a.give);
        check(hand[a.give]>=rate,`Necesitas ${rate} de ${goods[a.give].toLowerCase()} para este canje.`);
        check(s.bank[a.get]>0,`No queda ${goods[a.get].toLowerCase()} en la reserva.`);
        hand[a.give]-=rate;
        s.bank[a.give]+=rate;
        stockTake(s,hand,a.get,1);
        player.volume++;
        s.lastTrade={sequence:(s.lastTrade?.sequence??0)+1,kind:'barter',p};
        note(s,`${player.name} cambió ${rate} de ${goods[a.give].toLowerCase()} por 1 de ${goods[a.get].toLowerCase()}.`);
      }
      else if(a.type==='ship'){
        check(Number.isInteger(a.at)&&canShip(s,p,a.at),'Necesitas un puerto habilitado, la carga completa y un contrato disponible.');
        const contract=s.freight[a.at];
        transfer(hand,null,contract.cargo);
        contract.owner=p;
        player.deliveries++;
        const port=exportPort(s,p,contract);
        hand[5]+=shipmentReward(s,p,contract);
        s.lastTrade={sequence:(s.lastTrade?.sequence??0)+1,kind:'shipment',port:port?.e,p};
        note(s,`${player.name} embarcó ${goods[contract.g].toLowerCase()} y ganó 1 de influencia.`);
      } else if(a.type==='card'){
        check(s.deck.length&&canPay(hand,cost.card),'No puedes comprar una carta.');
        transfer(hand,s.bank,cost.card);
        player.cards.push({kind:s.deck.pop(),turn:s.turn,...(typeof a.key==='string'?{purchase:a.key}:{})});
      } else if(a.type==='play'){
        const index=player.cards.findIndex(c=>c.kind===a.kind&&c.turn<s.turn);
        check(Object.hasOwn(actionCards,a.kind)&&index>=0,'Carta no disponible.');
        const unavailable=cardAvailability(s,p,player.cards[index]);
        check(!unavailable,unavailable);
        if(a.kind==='audit'){
          audit(s,p,a,rng);
          if(s.audits)s.audits[p]++;
        }
        if(a.kind==='roads')s.free+=2;
        if(a.kind==='windfall'||a.kind==='corner'){
          const picks=a.kind==='windfall'?a.goods:[a.g];
          check(Array.isArray(picks)&&picks.length===(a.kind==='windfall'?2:1)&&picks.every(g=>Number.isInteger(g)&&g>=0&&g<5),'Selecciona mercancías válidas.');
          if(a.kind==='windfall'){
            check(!s.bank||goods.every((_,i)=>s.bank[i]>=picks.filter(g=>g===i).length),'La reserva no tiene esos materiales.');
            picks.forEach(g=>stockTake(s,hand,g,1));
          }
          else for(const [i,o] of s.players.entries())if(i!==p){hand[a.g]+=o.hand[a.g];o.hand[a.g]=0;}
        }
        s.used=true;
        player.cards.splice(index,1);
        note(s,`${player.name} jugó una carta de influencia.`);
      } else if(a.type==='end'){
        if(player.stats)player.stats.turns++;
        s.turn++;
        s.offers=[];s.used=false;s.free=0;s.lastDice=[];
        s.active=s.order[s.turn%s.players.length];s.phase='roll';
        if(s.turn%s.players.length===0){
          s.round++;
          const season=seasonAt(s);
          if(season)note(s,'Comenzó '+seasons[season].name.toLowerCase()+'.');
          if(s.rules.contracts)s.freight=freight(rng,s.map,s.round,s.fleets);
          s.players.forEach((player,i)=>{
            player.flow.fill(0);
            if(hasSpecialty(s,i,'finance'))player.hand[5]++;
          });
          if(s.harvest){
            const demand=goods.map((_,i)=>s.freight.reduce((sum,o)=>sum+o.cargo[i],0));
            s.marketNews=[];
            s.prices=s.prices.map((price,i)=>{
              const supply=s.harvest[i];
              const pressure=supply>=s.players.length+2&&supply>demand[i]?-1
                :demand[i]>=2&&supply<=1?1:Math.sign(2-price);
              const next=clamp(price+pressure,1,6);
              if(next!==price)s.marketNews.push({g:i,supply,demand:demand[i],delta:next-price});
              s.history[i]=[...s.history[i].slice(-17),next];
              return next;
            });
            s.harvest.fill(0);
          } else {
            s.prices=s.prices.map((v,i)=>{
              const n=v+Math.sign(2-v);
              s.history[i]=[...s.history[i].slice(-17),n];return n;
            });
          }
        }
      } else check(false,'Acción desconocida.');
    }
  }
  awards(s);
  if(s.phase==='build'){
    const i=s.active, pts=points(s,i);
    const prestige=privatePrestige(s,i);
    const goals=s.players[i].cards.filter(c=>c.kind.startsWith('objective')&&c.turn<s.turn&&objective(s,i,c));
    const goal=s.goal??10;
    if(pts+prestige+goals.length>=goal){
      const neededGoals=Math.max(0,goal-pts-prestige);
      s.winner=i;s.phase='finished';s.revealed={[i]:prestige+neededGoals};
      s.goals=goals.slice(0,neededGoals).map(c=>objectives[Number(c.kind.slice('objective'.length))][0]);
      if(prestige)s.goals.push(prestige===1?'una carta de prestigio':prestige+' cartas de prestigio');
      note(s,`${s.players[i].name} ganó la partida.`);
    }
  }
  return s;
}
export function botOfferResponse(s,isAutomated,now=Date.now()){
  if(s.phase!=='build')return null;
  const offer=s.offers.find(o=>isAutomated(o.to)&&o.until>now);
  if(!offer)return null;
  const bot=s.players[offer.to];
  const values=goods.map((_,i)=>(s.bank?2:s.prices[i])+Math.max(0,2-bot.hand[i]));
  values.push(1);
  const value=bundle=>bundle.reduce((total,n,i)=>total+n*values[i],0);
  const accept=canPay(bot.hand,offer.get)&&canPay(s.players[offer.from].hand,offer.give)
    &&value(offer.give)>=value(offer.get);
  return {player:offer.to,intent:{type:accept?'accept':'decline',id:offer.id}};
}
export function awaitingBotTrade(s,now=Date.now()){
  return s.phase==='build'&&s.players[s.active].bot&&s.offers.some(o=>o.from===s.active&&o.until>now);
}
function tradeProposal(s,p,recipe,profile,now=Date.now()){
  const bot=s.players[p];
  if(!profile||s.round-(bot.lastOfferRound??-profile.trade)<profile.trade
    ||s.offers.some(o=>o.from===p&&o.until>now))return null;
  const hand=bot.hand;
  const deficits=recipe.map((n,i)=>Math.max(0,n-hand[i]));
  if(deficits.reduce((sum,n)=>sum+n,0)!==1)return null;
  const wanted=deficits.indexOf(1);
  const surplus=goods.flatMap((_,i)=>i!==wanted&&hand[i]>=recipe[i]+2?[i]:[]);
  if(!surplus.length)return null;
  // Target players using public buildings and hand size. Never use their exact hand to choose terms.
  const partner=s.players.findIndex((other,i)=>i!==p&&!other.bot&&other.hand.slice(0,5).some(Boolean)
    &&owned(s,i).some(([v])=>s.map.vertices[v].tiles.some(t=>s.map.tiles[t].g===wanted)));
  if(partner<0)return null;
  const give=empty(),get=empty();
  give[surplus.sort((a,b)=>hand[b]-recipe[b]-hand[a]+recipe[a])[0]]=1;
  get[wanted]=1;
  return {type:'offer',id:`bot-${p}-${s.turn}`,to:partner,give,get};
}
function pairedClassicTrade(s,p,goals){
  const player=s.players[p];
  if(!player.bot||player.lastOfferRound===s.round)return null;
  const {hand}=player;
  for(const {type} of goals){
    const recipe=cost[type];
    const missing=recipe.map((n,i)=>Math.max(0,n-hand[i]));
    const get=missing.indexOf(1);
    if(get<0||hand[get]>=2||missing.some((n,i)=>i!==get&&n))continue;
    const giveOptions=goods.flatMap((_,i)=>i!==get&&hand[i]>=recipe[i]+2?[i]:[]);
    for(const give of giveOptions){
      // Each rival evaluates its own half. Keep at least one unit of what it gives up.
      const to=s.players.findIndex((other,i)=>i!==p&&other.bot&&other.hand[get]>1&&other.hand[give]<2);
      if(to>=0)return {type:'bot-barter',to,give,get};
    }
  }
  return null;
}
export function automatic(s,p,decision=0,now=Date.now()){
  const player=s.players[p];
  const {hand}=player;
  const profile=botProfiles[player.role];
  const level=s.botLevel??'normal';
  const hard=profile&&level==='hard';
  if(s.phase==='discard'){
    const bundle=empty();
    for(let n=s.discard[p];n>0;n--){
      const g=goods.map((_,i)=>i).sort((a,b)=>hand[b]-bundle[b]-hand[a]+bundle[a])[0];bundle[g]++;
    }
    return {type:'discard',bundle};
  }
  const colonized=owned(s,p);
  const production=goods.map((_,i)=>colonized.reduce((total,[v,b])=>total+s.map.vertices[v].tiles.reduce((rate,t)=>{
    const tile=s.map.tiles[t];
    return rate+(tile.g===i&&tile.n&&t!==s.auditor?(6-Math.abs(7-tile.n))*b.level:0);
  },0),0));
  const site=v=>{
    const tiles=s.map.vertices[v].tiles.map(t=>s.map.tiles[t]);
    const yieldScore=tiles.reduce((sum,t)=>sum+(t.n?6-Math.abs(7-t.n):0),0);
    const port=s.map.ports.find(entry=>ends(s,entry.e).includes(v));
    const variety=profile?new Set(tiles.filter(t=>t.g>=0&&!production[t.g]).map(t=>t.g)).size*(hard?2:1):0;
    const cargo=profile?.port>=8&&port&&s.freight.some(o=>o.owner===null&&(port.g<0||port.g===o.g))?3:0;
    return yieldScore+(port?Math.min(profile?.port??3,6):0)+variety+cargo;
  };
  const best=(ids,rank)=>ids.sort((a,b)=>rank(b)-rank(a))[0];
  const scores=hard||player.role==='adaptive'?s.players.map((_,i)=>points(s,i)):null;
  const auditChoice=()=>{
    const rank=i=>{
      const tile=s.map.tiles[i];
      const nearby=victims(s,p,i);
      if(!hard)return nearby.length*10+tile.vs.filter(v=>s.buildings[v]?.p!==p&&s.buildings[v]).length;
      const pip=tile.n?6-Math.abs(7-tile.n):0;
      return nearby.length+pip*tile.vs.reduce((sum,v)=>{
        const b=s.buildings[v];
        if(!b)return sum;
        return sum+b.level*(b.p===p?-4:1+scores[b.p]/5);
      },0);
    };
    const t=best(s.map.tiles.flatMap((_,i)=>i===s.auditor||!charted(s,i)?[]:[i]),rank);
    const options=victims(s,p,t);
    return {t,victim:hard?best(options,i=>scores[i]):options[0]};
  };
  if(s.phase==='setupPost'){
    const rank=s.bank?v=>{
      const existing=new Set(owned(s,p).flatMap(([id])=>s.map.vertices[id].tiles.map(t=>s.map.tiles[t].g)));
      const adjacent=s.map.vertices[v].tiles.map(t=>s.map.tiles[t].g).filter(g=>g>=0);
      const variety=new Set(adjacent.filter(g=>!existing.has(g)));
      const routeBonus=variety.has(0)&&variety.has(3)?2:0;
      return site(v)+variety.size*4+routeBonus;
    }:site;
    return {type:'post',at:best(legal(s,p,'post'),rank)};
  }
  const rankRoute=e=>Math.max(...ends(s,e).map(v=>spot(s,v)?site(v):Math.max(0,...s.map.vertices[v].edges.map(x=>neighbor(s,x,v)).filter(w=>spot(s,w)).map(site))-4));
  if(s.phase==='setupRoute')return {type:'route',at:best(legal(s,p,'route'),rankRoute)};
  if(s.phase==='roll')return {type:'roll'};
  if(s.phase==='audit')return {type:'move',...auditChoice()};
  const decisionLimit=profile&&level==='easy'?6:13;
  if(decision>=decisionLimit)return {type:'end'};
  const shipment=s.freight.findIndex((_,i)=>canShip(s,p,i));
  if(shipment>=0)return {type:'ship',at:shipment};
  const response=botOfferResponse(s,i=>i===p,now);
  if(response)return response.intent;
  const playable=playerCard(s,p);
  if(playable?.kind==='audit')return {type:'play',kind:'audit',...auditChoice()};
  if(playable?.kind==='roads')return {type:'play',kind:'roads'};
  if(playable?.kind==='windfall'){
    const scarce=goods.flatMap((_,i)=>Array(Math.min(2,s.bank?.[i]??1)).fill(i)).sort((a,b)=>hand[a]-hand[b]);
    if(scarce.length>=2)return {type:'play',kind:'windfall',goods:scarce.slice(0,2)};
  }
  if(playable?.kind==='corner')return {type:'play',kind:'corner',g:best(goods.map((_,i)=>i),i=>s.prices[i]-hand[i])};
  let priority=profile?.priority??['exchange','post','route'];
  if(player.role==='adaptive'&&scores[p]<Math.max(...scores)-2){
    priority=s.awards.network===p?['exchange','post','card','route']:['route','exchange','post','card'];
  }
  if(player.role==='planner'&&level!=='easy'&&player.cards.some(c=>c.kind==='objective4')){
    priority=['post','exchange','route','card'];
  }
  const fleet=legal(s,p,'fleet')[0];
  const navalGoal=fleet!==undefined&&(player.role==='navigator'||player.role==='merchant'&&s.round>=4);
  if(navalGoal&&canPay(hand,cost.fleet))return {type:'fleet',at:fleet};
  const candidates=priority.flatMap(type=>{
    if(type==='card')return s.deck.length?[{type}]:[];
    const at=best(legal(s,p,type),type==='route'?rankRoute:site);
    if(at===undefined)return [];
    if(type!=='exchange'||!s.harvest)return [{type,at}];
    const port=s.map.ports.some(o=>ends(s,o.e).includes(at));
    const specialties=port&&player.role==='navigator'?['harbor','finance','trade']
      :player.role==='merchant'?['trade','finance','industry']
      :player.role==='planner'?['finance','industry','agriculture']:['industry','agriculture'];
    const specialty=specialties.find(kind=>!hasSpecialty(s,p,kind))??'agriculture';
    return [{type,at,specialty}];
  });
  const winning=profile&&points(s,p)>=(s.goal??10)-1&&candidates.find(a=>['post','exchange'].includes(a.type)&&canPay(hand,cost[a.type]));
  if(winning)return winning;
  const available=candidates.filter(a=>canPay(hand,cost[a.type])||(a.type==='route'&&s.free));
  const productive=available.find(a=>a.type==='post'||a.type==='exchange');
  const expansion=available.find(a=>a.type==='route'&&ends(s,a.at).some(v=>spot(s,v)));
  const freeRoute=s.free&&available.find(a=>a.type==='route');
  if(freeRoute)return freeRoute;
  if(profile&&productive&&!(player.role==='builder'&&expansion&&productive.type==='exchange'&&s.round<5))return productive;
  if(profile&&expansion&&(player.role==='builder'||!productive))return expansion;
  const buildingGoal=candidates.find(a=>['post','exchange'].includes(a.type)&&cost[a.type].reduce((sum,n,i)=>sum+Math.max(0,n-hand[i]),0)===1);
  if(available.length&&(!profile||!buildingGoal))return available[0];
  if(s.deck.length&&canPay(hand,cost.card)&&s.turn%3===0)return {type:'card'};
  const goals=candidates.filter(a=>a.type!=='card');
  if(s.deck.length)goals.push({type:'card'});
  const deficits=type=>cost[type].reduce((sum,n,i)=>sum+Math.max(0,n-hand[i]),0);
  let goal=profile&&level!=='easy'
    ?buildingGoal??goals.find(a=>deficits(a.type)===1)??goals[0]
    :((s.turn+p)%3===0?candidates.find(x=>x.type==='exchange')??candidates[0]:candidates.find(x=>x.type==='post')??candidates.at(-1));
  if(profile&&!s.bank&&level!=='easy'&&!buildingGoal){
    const attainable=goals.find(a=>{
      const plan=recipeQuote(s,p,a.type);
      return plan.total>0&&!plan.blocked.length&&plan.total<=hand[5];
    });
    if(attainable)goal=attainable;
  }
  const shipmentGoal=player.role==='navigator'&&level!=='easy'
    ?s.freight.find(o=>o.owner===null&&player.deliveries<2&&exportPort(s,p,o)&&o.cargo.reduce((n,x,i)=>n+Math.max(0,x-hand[i]),0)===1)
    :null;
  const recipe=shipmentGoal?.cargo??(navalGoal?cost.fleet:cost[goal?.type])??cost.card;
  const proposal=tradeProposal(s,p,recipe,profile,now);
  if(proposal)return proposal;
  if(s.bank){
    const exchange=pairedClassicTrade(s,p,goals);
    if(exchange)return exchange;
    // Trade for a recipe we can complete this turn without spending its ingredients.
    for(const {type} of goals){
      const recipe=cost[type];
      const missing=recipe.map((n,i)=>Math.max(0,n-hand[i]));
      for(const [get,n] of missing.entries()){
        if(n!==1||!s.bank[get]||missing.some((other,i)=>i!==get&&other))continue;
        const give=best(goods.flatMap((_,i)=>i!==get&&hand[i]>=bankRate(s,p,i)+recipe[i]?[i]:[]),
          i=>hand[i]-bankRate(s,p,i)-recipe[i]);
        if(give!==undefined)return {type:'barter',give,get};
      }
    }
  }
  const needs=goods.flatMap((_,i)=>hand[i]<recipe[i]&&s.players[p].flow[i]!==-1?[i]:[]);
  if(s.bank){
    for(const get of needs){
      if(!s.bank[get])continue;
      const give=goods.findIndex((_,i)=>i!==get&&hand[i]>=bankRate(s,p,i)+recipe[i]);
      if(give>=0)return {type:'barter',give,get};
    }
    if(s.deck.length&&canPay(hand,cost.card))return {type:'card'};
    if(!available.length&&decision+2<decisionLimit){
      const rates=goods.map((_,i)=>bankRate(s,p,i));
      for(const {type} of goals){
        const costToBuild=cost[type];
        const missing=goods.map((_,i)=>Math.max(0,costToBuild[i]-hand[i]));
        if(missing.reduce((sum,units)=>sum+units,0)!==2||missing.some((units,i)=>units>s.bank[i]))continue;
        const surplus=goods.map((_,i)=>Math.max(0,hand[i]-costToBuild[i]));
        const payments=surplus.reduce((sum,units,i)=>sum+Math.floor(units/rates[i]),0);
        if(payments<2)continue;
        const give=surplus.findIndex((units,i)=>units>=rates[i]);
        return {type:'barter',give,get:missing.findIndex(Boolean)};
      }
    }
    return available[0]??{type:'end'};
  }
  const wanted=best(needs,i=>-quote(s,p,i,true)-(hard?production[i]*.3:0));
  if(wanted!==undefined){
    if(hand[5]>=quote(s,p,wanted,true))return {type:'buy',g:wanted};
    const g=best(goods.flatMap((_,i)=>hand[i]>Math.max(recipe[i],production[i]>4?0:1)&&s.players[p].flow[i]!==1?[i]:[]),i=>quote(s,p,i,false)+production[i]*.15);
    if(g!==undefined)return {type:'sell',g};
  }
  if(player.role==='merchant'&&level!=='easy'&&!s.bank&&s.awards.market!==p){
    const leaderVolume=s.awards.market===null?14:s.players[s.awards.market].volume;
    if(player.volume>=leaderVolume-1){
      const give=best(goods.flatMap((_,i)=>hand[i]>recipe[i]+1&&player.flow[i]!==1?[i]:[]),i=>quote(s,p,i,false));
      if(give!==undefined)return {type:'sell',g:give};
    }
  }
  return available[0]??{type:'end'};
}
function playerCard(s,p){
  return s.players[p].cards.find(c=>!cardAvailability(s,p,c));
}
