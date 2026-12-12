export const goods = ['Madera','Grano','Fibra','Arcilla','Metal'];
export const cost = {route:[1,0,0,1,0],post:[1,1,1,1,0],exchange:[0,2,0,0,3],card:[0,1,1,0,1]};
export const empty = () => [0,0,0,0,0,0];
export const objectives = [
  ['Red portuaria','Controla dos puertos.'],
  ['Bolsa costera','Construye una bolsa junto a un puerto.'],
  ['Corredor comercial','Comercia 12 unidades con el mercado.'],
  ['Tesorería','Reúne 12 monedas.'],
  ['Nueva frontera','Mantén cuatro edificios en el mapa.']
];
export const names = ['Coral','Jade','Ámbar','Índigo'];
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
export const defaultRules = {balanced:true,opening:true,friendly:true,pity:true,contracts:true,classic:false};
function freight(rng){
  return shuffle(goods.map((_,i)=>i),rng).slice(0,2).map(g=>{
    const secondary=(g+1+Math.floor(rng()*4))%5;
    const cargo=empty();
    cargo[g]=3;
    cargo[secondary]=1;
    return {g,cargo,owner:null};
  });
}
export function canShip(s,p,id){
  const contract=s.freight[id];
  return s.rules.contracts&&s.phase==='build'&&s.active===p&&contract?.owner===null
    &&s.players[p].deliveries<2&&portBonus(s,p,contract.g)>0&&canPay(s.players[p].hand,contract.cargo);
}
export function create(players,rng,settings={}) {
  const rules=Object.fromEntries(Object.entries(defaultRules).map(([key,value])=>[
    key,typeof settings?.[key]==='boolean'?settings[key]:value
  ]));
  if(rules.classic)Object.assign(rules,{balanced:false,opening:false,friendly:false,pity:false,contracts:false});
  const map=board(rng);
  const rolls=players.map((_,i)=>({i,n:2+Math.floor(rng()*6)+Math.floor(rng()*6),tie:rng()}));
  rolls.sort((a,b)=>b.n-a.n||b.tie-a.tie);
  const order=players.map((_,i)=>(i+rolls[0].i)%players.length);
  return {map,rules,bank:rules.classic?[19,19,19,19,19]:null,freight:rules.contracts?freight(rng):[],players:players.map(p=>({...p,hand:[0,0,0,0,0,rules.classic?0:2],cards:[],volume:0,deliveries:0,flow:Array(5).fill(0)})),
    buildings:{},routes:{},prices:[2,2,2,2,2],history:[[2],[2],[2],[2],[2]],
    auditor:map.tiles.findIndex(t=>t.g<0),order,draft:[...order,...order.slice().reverse()],step:0,
    active:order[0],phase:'setupPost',round:1,turn:0,awards:{network:null,market:null},audits:players.map(()=>0),
    deck:shuffle([...Array(14).fill('audit'),...Array(2).fill('roads'),...Array(2).fill('windfall'),...Array(2).fill('corner'),...objectives.map((_,i)=>'objective'+i)],rng),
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
  if(type==='post'&&['setupPost','build'].includes(s.phase)&&pieces.filter(([,b])=>b.level===1).length<5){
    return s.map.vertices.flatMap((v,i)=>spot(s,i)&&(s.phase==='setupPost'||v.edges.some(e=>s.routes[e]===p))?[i]:[]);
  }
  if(type==='route'&&['setupRoute','build'].includes(s.phase)&&Object.values(s.routes).filter(x=>x===p).length<15){
    return s.map.edges.flatMap((_,e)=>s.routes[e]===undefined&&ends(s,e).some(v=>s.phase==='setupRoute'?v===s.anchor:
      s.buildings[v]?s.buildings[v].p===p:s.map.vertices[v].edges.some(x=>s.routes[x]===p))?[e]:[]);
  }
  if(type==='exchange'&&s.phase==='build'&&pieces.filter(([,b])=>b.level===2).length<4)return pieces.filter(([,b])=>b.level===1).map(([v])=>Number(v));
  return [];
}
const canPay=(hand,bundle)=>bundle.every((n,i)=>hand[i]>=n);
const transfer=(from,to,bundle)=>bundle.forEach((n,i)=>{from[i]-=n; if(to&&i<to.length)to[i]+=n;});
const validBundle=b=>Array.isArray(b)&&b.length===6&&b.every(n=>Number.isInteger(n)&&n>=0&&n<=99)&&b.some(Boolean);
export function portBonus(s,p,g){
  return Math.max(0,...s.map.ports.filter(port=>port.g===-1||port.g===g).flatMap(port=>ends(s,port.e)
    .map(v=>s.buildings[v]?.p===p?(port.g===-1?1:2)+s.buildings[v].level-1:0)));
}
export const quote=(s,p,g,buy)=>clamp(s.prices[g]+(buy?-1:1)*portBonus(s,p,g),1,6);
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
  note(s,`${player.name} ${buy?'compró':'vendió'} ${goods[g].toLowerCase()} por ${price} ¤.`);
}
const bag=()=>Array.from({length:36},(_,i)=>2+i%6+Math.floor(i/6));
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
  for(const [id,t] of s.map.tiles.entries()){
    if(t.n!==n||id===s.auditor)continue;
    producing.push(id);
    for(const v of t.vs){
      const b=s.buildings[v];
      if(b)demand[b.p][t.g]+=b.level;
    }
  }
  const cleared=goods.map((_,g)=>{
    const amounts=demand.map(row=>row[g]);
    const total=amounts.reduce((a,b)=>a+b,0);
    if(s.bank&&total>s.bank[g]&&amounts.filter(Boolean).length>1)return false;
    amounts.forEach((n,i)=>{
      const amount=stockTake(s,s.players[i].hand,g,n);
      if(i===p)paid+=amount;
    });
    return total>0;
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
  check(Number.isInteger(a.t)&&s.map.tiles[a.t]&&a.t!==s.auditor,'Elige otra región.');
  const eligible=victims(s,p,a.t);
  check(!eligible.length||eligible.includes(a.victim),'Elige a quién auditar.');
  s.auditor=a.t;
  if(eligible.length){
    const hand=s.players[a.victim].hand;
    const pool=hand.slice(0,5).flatMap((n,i)=>Array(n).fill(i));
    const g=pool[Math.floor(rng()*pool.length)];
    hand[g]--;s.players[p].hand[g]++;
  }
  note(s,`${s.players[p].name} movió al Auditor.`);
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
export function apply(previous,p,a,rng){
  const s=structuredClone(previous), player=s.players[p];
  check(player&&s.winner===null,'La partida terminó.');
  const hand=player.hand;
  if(a.type==='discard'){
    check(s.phase==='discard'&&s.discard[p]&&validBundle(a.bundle)&&a.bundle[5]===0&&a.bundle.reduce((x,y)=>x+y,0)===s.discard[p]&&canPay(hand,a.bundle),'Revisa el descarte.');
    transfer(hand,s.bank,a.bundle);
    s.discard[p]=0;
    if(!s.discard.some(Boolean))s.phase='audit';
  } else if(a.type==='accept'||a.type==='decline'||a.type==='cancel'){
    const offer=s.offers.find(o=>o.id===a.id&&(a.type==='cancel'?o.from===p:o.to===p)&&o.until>Date.now());
    check(s.phase==='build'&&offer,'La oferta ya no está disponible.');
    if(a.type==='accept'){
      const from=s.players[offer.from];
      check(canPay(from.hand,offer.give)&&canPay(hand,offer.get),'Cambió el saldo de una de las partes.');
      transfer(from.hand,hand,offer.give);
      transfer(hand,from.hand,offer.get);
      note(s,`${from.name} y ${player.name} cerraron un trato.`);
    }
    s.offers=s.offers.filter(o=>o!==offer);
  } else if(a.type==='offer'){
    check(s.phase==='build'&&s.players[a.to]&&a.to!==p&&(p===s.active||a.to===s.active),'Negocia con quien tiene el turno.');
    check(validBundle(a.give)&&validBundle(a.get)&&a.give.every((v,i)=>!v||!a.get[i])&&canPay(hand,a.give)&&(!s.bank||(!a.give[5]&&!a.get[5])),'Revisa las dos partes del intercambio.');
    if(a.counter!==undefined){
      check(s.offers.some(o=>o.id===a.counter&&o.to===p&&o.from===a.to&&o.until>Date.now()),'La oferta original ya no está disponible.');
    }
    s.offers=s.offers.filter(o=>o.until>Date.now()&&o.id!==a.counter&&!(o.from===p&&o.to===a.to));
    s.offers.push({id:a.id,from:p,to:a.to,give:a.give,get:a.get,until:Date.now()+45000});
  } else {
    check(p===s.active,'Es el turno de otra colonia.');
    if(['post','route','exchange'].includes(a.type)){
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
        s.buildings[a.at]={p,level:a.type==='post'?1:2};
        if(s.phase==='setupPost'){s.anchor=a.at;s.phase='setupRoute';}
      }
      note(s,`${player.name} construyó ${{post:'un puesto',route:'una ruta',exchange:'una bolsa'}[a.type]}.`);
    } else if(a.type==='roll'){
      check(s.phase==='roll','Ahora no puedes tirar.');roll(s,p,rng);
    } else if(a.type==='move'){
      check(s.phase==='audit','El Auditor no se mueve ahora.');audit(s,p,a,rng);
    } else {
      check(s.phase==='build','Completa la fase actual.');
      if(a.type==='buy'||a.type==='sell'){
        check(!s.bank,'En esta mesa se intercambian materiales con la reserva.');
        market(s,p,a.g,a.type==='buy');
      } else if(a.type==='barter'){
        check(s.bank&&[a.give,a.get].every(g=>Number.isInteger(g)&&g>=0&&g<5)&&a.give!==a.get,'Selecciona dos materiales distintos.');
        const rate=bankRate(s,p,a.give);
        check(hand[a.give]>=rate&&s.bank[a.get]>0,'Revisa tu mano y la reserva.');
        hand[a.give]-=rate;
        s.bank[a.give]+=rate;
        stockTake(s,hand,a.get,1);
        player.volume++;
        note(s,`${player.name} cambió ${rate} de ${goods[a.give].toLowerCase()} por 1 de ${goods[a.get].toLowerCase()}.`);
      }
      else if(a.type==='ship'){
        check(Number.isInteger(a.at)&&canShip(s,p,a.at),'Necesitas un puerto habilitado, la carga completa y un contrato disponible.');
        const contract=s.freight[a.at];
        transfer(hand,null,contract.cargo);
        contract.owner=p;
        player.deliveries++;
        hand[5]+=2;
        note(s,`${player.name} embarcó ${goods[contract.g].toLowerCase()} y ganó 1 de influencia.`);
      } else if(a.type==='card'){
        check(s.deck.length&&canPay(hand,cost.card),'No puedes comprar una carta.');
        transfer(hand,s.bank,cost.card);
        player.cards.push({kind:s.deck.pop(),turn:s.turn});
      } else if(a.type==='play'){
        const index=player.cards.findIndex(c=>c.kind===a.kind&&c.turn<s.turn);
        check(!s.used&&index>=0&&!a.kind.startsWith('objective'),'Carta no disponible.');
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
        s.turn++;
        s.offers=[];s.used=false;s.free=0;s.lastDice=[];
        s.active=s.order[s.turn%s.players.length];s.phase='roll';
        if(s.turn%s.players.length===0){
          s.round++;
          if(s.rules.contracts)s.freight=freight(rng);
          s.players.forEach(p=>p.flow.fill(0));
          s.prices=s.prices.map((v,i)=>{
            const n=v+Math.sign(2-v);
            s.history[i]=[...s.history[i].slice(-17),n];return n;
          });
        }
      } else check(false,'Acción desconocida.');
    }
  }
  awards(s);
  if(s.phase==='build'){
    const i=s.active, pts=points(s,i);
    const goals=s.players[i].cards.filter(c=>c.kind.startsWith('objective')&&c.turn<s.turn&&objective(s,i,c));
    if(pts+goals.length>=10){
      s.winner=i;s.phase='finished';s.revealed={[i]:Math.max(0,10-pts)};
      s.goals=goals.slice(0,s.revealed[i]).map(c=>objectives[Number(c.kind.slice('objective'.length))][0]);
      note(s,`${s.players[i].name} ganó la partida.`);
    }
  }
  return s;
}
export function automatic(s,p,decision=0){
  const hand=s.players[p].hand;
  if(s.phase==='discard'){
    const bundle=empty();
    for(let n=s.discard[p];n>0;n--){
      const g=goods.map((_,i)=>i).sort((a,b)=>hand[b]-bundle[b]-hand[a]+bundle[a])[0];bundle[g]++;
    }
    return {type:'discard',bundle};
  }
  const site=v=>s.map.vertices[v].tiles.reduce((n,t)=>n+(s.map.tiles[t].n?6-Math.abs(7-s.map.tiles[t].n):0),0)+s.map.ports.some(port=>ends(s,port.e).includes(v))*3;
  const best=(ids,rank)=>ids.sort((a,b)=>rank(b)-rank(a))[0];
  const auditChoice=()=>{
    const t=best(s.map.tiles.flatMap((_,i)=>i===s.auditor?[]:[i]),i=>victims(s,p,i).length*10+s.map.tiles[i].vs.filter(v=>s.buildings[v]?.p!==p&&s.buildings[v]).length);
    return {t,victim:victims(s,p,t)[0]};
  };
  if(s.phase==='setupPost')return {type:'post',at:best(legal(s,p,'post'),site)};
  const rankRoute=e=>Math.max(...ends(s,e).map(v=>spot(s,v)?site(v):Math.max(0,...s.map.vertices[v].edges.map(x=>neighbor(s,x,v)).filter(w=>spot(s,w)).map(site))-4));
  if(s.phase==='setupRoute')return {type:'route',at:best(legal(s,p,'route'),rankRoute)};
  if(s.phase==='roll')return {type:'roll'};
  if(s.phase==='audit')return {type:'move',...auditChoice()};
  if(decision>=13)return {type:'end'};
  const shipment=s.freight.findIndex((_,i)=>canShip(s,p,i));
  if(shipment>=0)return {type:'ship',at:shipment};
  const offer=s.offers.find(o=>o.to===p&&o.until>Date.now()&&canPay(hand,o.get));
  if(offer){
    const value=(bundle,own)=>bundle.reduce((n,x,g)=>n+x*(g===5?1:s.prices[g]+(own&&hand[g]<=1?1:0)),0);
    return {type:value(offer.give,false)>=value(offer.get,true)?'accept':'decline',id:offer.id};
  }
  const playable=playerCard(s,p);
  if(playable?.kind==='audit')return {type:'play',kind:'audit',...auditChoice()};
  if(playable?.kind==='roads')return {type:'play',kind:'roads'};
  if(playable?.kind==='windfall'){
    const scarce=goods.flatMap((_,i)=>Array(Math.min(2,s.bank?.[i]??1)).fill(i)).sort((a,b)=>hand[a]-hand[b]);
    if(scarce.length>=2)return {type:'play',kind:'windfall',goods:scarce.slice(0,2)};
  }
  if(playable?.kind==='corner')return {type:'play',kind:'corner',g:best(goods.map((_,i)=>i),i=>s.prices[i]-hand[i])};
  const candidates=['exchange','post','route'].flatMap(type=>{
    const at=best(legal(s,p,type),type==='route'?rankRoute:site);
    return at===undefined?[]:[{type,at}];
  });
  for(const a of candidates)if(canPay(hand,cost[a.type])||(a.type==='route'&&s.free))return a;
  if(s.deck.length&&canPay(hand,cost.card)&&s.turn%3===0)return {type:'card'};
  const target=(s.turn+p)%3===0?candidates.find(x=>x.type==='exchange')??candidates[0]:candidates.find(x=>x.type==='post')??candidates.at(-1);
  const recipe=target?cost[target.type]:cost.card;
  const needs=goods.flatMap((_,i)=>hand[i]<recipe[i]&&s.players[p].flow[i]!==-1?[i]:[]);
  if(s.bank){
    const get=needs.find(g=>s.bank[g]>0);
    if(get!==undefined){
      const give=goods.findIndex((_,g)=>g!==get&&hand[g]>=bankRate(s,p,g)+recipe[g]);
      if(give>=0)return {type:'barter',give,get};
    }
    return {type:'end'};
  }
  const wanted=best(needs,i=>-quote(s,p,i,true));
  if(wanted!==undefined){
    if(hand[5]>=quote(s,p,wanted,true))return {type:'buy',g:wanted};
    const g=best(goods.flatMap((_,i)=>hand[i]>recipe[i]+1&&s.players[p].flow[i]!==1?[i]:[]),i=>quote(s,p,i,false));
    if(g!==undefined)return {type:'sell',g};
  }
  return {type:'end'};
}
function playerCard(s,p){
  return !s.used&&s.players[p].cards.find(c=>!c.kind.startsWith('objective')&&c.turn<s.turn);
}
