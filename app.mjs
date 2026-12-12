import {cost,goods,objectives} from './engine.mjs?v=reglas';
import {localRequest} from './local.mjs?v=reglas';
import {changes,playMotion} from './motion.mjs';
const base=new URL('./',import.meta.url);
const standalone=location.protocol==='file:';
const localMode=standalone||!!document.querySelector('meta[name="mercado-demo"]')||location.hostname.endsWith('.github.io')||new URL(location.href).searchParams.get('local')==='1';
const app=document.querySelector('#app');
const dialog=document.querySelector('#dialog');
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph=['♠','✦','❋','▨','◆','¤'];
const terrain=['#77916a','#d5ab55','#9baa78','#c38063','#849294','#a79a86'];
const atlas=new URL('art/terrain.jpg',base).href;
const landHex='47.63,-27.5 47.63,27.5 0,55 -47.63,27.5 -47.63,-27.5 0,-55';
const color=['#db7863','#91bb91','#e0b955','#a6a5df'];
const labels={post:'Puesto',route:'Ruta',exchange:'Bolsa',card:'Carta'};
const kinds={audit:'Auditoría',roads:'Infraestructura',windfall:'Bonanza',corner:'Acaparamiento',objective:'Objetivo secreto'};
const ruleLabels={balanced:'Mazo de dados equilibrado',opening:'Sin sietes en las dos primeras rondas',friendly:'Auditor amistoso',pity:'Moneda si tu tirada no te produce',contracts:'Contratos de embarque'};
const phases={setupPost:'Colocar puesto',setupRoute:'Conectar ruta',roll:'Tirar dados',build:'Comerciar y construir',discard:'Descartar mercancías',audit:'Mover al Auditor',finished:'Partida cerrada'};
const invite=new URL(location.href).searchParams.get('sala')?.toUpperCase();
const storage=(localMode?'mercado-local-seat':'mercado-seat')+(invite?'-'+invite:'');
let session;
try{session=JSON.parse(localStorage.getItem(storage));}catch{}
let room,selected='',card='',pending=false,toastTimer;
let camera=0;
function tell(message){
  $('#toast').textContent=message;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#toast').textContent='',3600);
}
async function request(path,body){
  if(localMode)return localRequest(path,body);
  const res=await fetch(new URL('api/'+path,base),{method:body?'POST':'GET',headers:{
    ...(body?{'Content-Type':'application/json'}:{}),...(session?{Authorization:session.token}:{})},body:body?JSON.stringify(body):undefined});
  const data=await res.json();
  if(!res.ok)throw Object.assign(Error(data.error),{status:res.status});
  return data;
}
function receive(next){
  if(room&&next.seq<room.seq)return;
  if(!room||next.seq!==room.seq||JSON.stringify(next.seats)!==JSON.stringify(room.seats)||JSON.stringify(next.game?.offers)!==JSON.stringify(room.game?.offers)){
    if(room?.game?.phase!==next.game?.phase||room?.game?.turn!==next.game?.turn){selected='';card='';}
    const motion=changes(room?.game,next.game);
    room=next;render();playMotion(motion,next.game);
  }else room=next;
}
async function action(a){
  if(pending||!session)return;
  pending=true;
  try{
    const previous=room?.game?.players[room.me].hand;
    const next=await request('room/'+session.code+'/action',{...a,key:crypto.randomUUID?.()??Date.now()+'-'+Math.random()});
    receive(next);
    if(previous&&next.game&&['route','post','exchange','card','barter','ship','discard'].includes(a.type)){
      const paid=previous.map((n,i)=>Math.max(0,n-next.game.players[next.me].hand[i]));
      if(paid.some(Boolean))tell('Entregaste '+bundleText(paid)+'.');
    }
    return true;
  }catch(e){tell(e.message);return false;}
  finally{pending=false;}
}
function modal(title,markup){
  dialog.innerHTML='<div class="modal-head"><h2>'+title+'</h2><button class="quiet" data-local="close" aria-label="Cerrar">×</button></div>'+markup;
  if(!dialog.open)dialog.showModal();
}
function home(){
  return `<section class="landing"><div class="intro"><div class="eyebrow">MESA DE COMERCIO</div>
  <h1>El mapa produce.<br><em>El mercado responde.</em></h1>
  <p>Funda puestos, abre rutas y aprovecha los precios para ganar influencia. Cada compra y cada venta mueven el mercado.</p>
  <form id="entry">
  <label>Tu nombre<input name="name" maxlength="22" placeholder="Invitado" autocomplete="nickname"></label>
  <details class="room-options"><summary>Configurar mesa</summary><label>Plazas<select name="size"><option value="4">4 colonias</option><option value="3">3 colonias</option></select></label><label class="mode-choice"><input name="classic" type="checkbox"> Usar reglas de reserva clásica</label><div class="rules-options">${Object.entries(ruleLabels).map(([key,label])=>`<label><input name="${key}" type="checkbox" checked> ${label}</label>`).join('')}</div></details>
  <div class="entry-buttons"><button name="mode" value="solo" class="primary">${localMode?'Jugar en este dispositivo':'Jugar con bots'} <span>↗</span></button>${localMode?'':'<button name="mode" value="host">Crear sala privada</button>'}</div>
  <div class="join" ${localMode?'hidden':''}><label>Código de sala<input name="code" maxlength="6" value="${esc(invite??'')}" placeholder="ABC123"></label><button name="mode" value="join">Unirme</button></div>
  </form></div><div class="cover" aria-hidden="true"><div class="cover-light"></div><div class="harbor-caption"><i></i> La costa de Bruma</div></div></section>`;
}
function lobby(){
  return `<section class="lobby"><div class="eyebrow">SALA PRIVADA</div><h1>${room.code}</h1><p>Comparte el enlace con tus amigos. Los bots ocuparán los asientos libres.</p>
  <p class="lobby-rules">${Object.entries(room.rules).filter(([key,enabled])=>enabled&&ruleLabels[key]).map(([key])=>ruleLabels[key]).join(" · ")||"Reglas clásicas de producción"}</p>
  <ul>${Array.from({length:room.size},(_,i)=>`<li style="--seat:${color[i]}"><i></i>${esc(room.seats[i]?.name??'Asiento libre')}${i===0?' <small>Anfitrión</small>':''}</li>`).join('')}</ul>
  <button class="primary" data-local="invite">Copiar enlace</button> ${room.me===0?'<button data-act="start">Abrir mesa</button>':'<p>Esperando al anfitrión…</p>'}</section>`;
}
function shoreline({edges,vertices,tiles}){
  const perimeter=edges.filter(edge=>edge.tiles.length===1);
  const neighbors=new Map();
  for(const edge of perimeter){
    for(const [a,b] of [[edge.a,edge.b],[edge.b,edge.a]]){
      if(!neighbors.has(a))neighbors.set(a,[]);
      neighbors.get(a).push({next:b,tile:edge.tiles[0]});
    }
  }
  const start=perimeter[0].a;
  const coast=[];
  let previous=-1,current=start;
  do {
    const {next,tile}=neighbors.get(current).find(link=>link.next!==previous);
    coast.push({a:vertices[current],b:vertices[next],center:tiles[tile]});
    previous=current;
    current=next;
  }while(current!==start);
  const points=coast.flatMap(({a,b,center},i)=>{
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    const outward=Math.sign(-dy*((a.x+b.x)/2-center.x)+dx*((a.y+b.y)/2-center.y));
    const nx=-dy/length*outward,ny=dx/length*outward;
    return [.06,.22,.4,.57,.76,.92].map((t,j)=>{
      const shape=[4,6,9,8,6,4][j]+2.5*Math.sin(i*2.81+j*2.17);
      return [a.x+dx*t+nx*shape,a.y+dy*t+ny*shape];
    });
  });
  const pair=point=>point.map(n=>n.toFixed(1)).join(' ');
  const middle=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  return 'M'+pair(middle(points.at(-1),points[0]))+points.map((p,i)=>
    'Q'+pair(p)+' '+pair(middle(p,points[(i+1)%points.length]))).join('')+'Z';
}
function mapCamera(vertices){
  const angle=camera===2?0:(camera===0?-13:13)*Math.PI/180;
  const pitch=camera===2?1:.67;
  const c=Math.cos(angle),s=Math.sin(angle);
  const plane=`matrix(${c} ${s*pitch} ${-s} ${c*pitch} 0 0)`;
  const upright=`matrix(${c} ${-s} ${s/pitch} ${c/pitch} 0 0)`;
  const xs=vertices.map(v=>c*v.x-s*v.y);
  const ys=vertices.map(v=>(s*v.x+c*v.y)*pitch);
  const left=Math.min(...xs)-55,top=Math.min(...ys)-50;
  const width=Math.max(...xs)-left+55,height=Math.max(...ys)-top+65;
  return {plane,upright,left,top,width,height,depth:camera===2?0:19};
}
function map(g){
  const type=g.phase==='setupPost'?'post':g.phase==='setupRoute'?'route':selected;
  const coastPath=shoreline(g.map);
  const {plane,upright,left,top,width,height,depth}=mapCamera(g.map.vertices);
  const targets=g.phase==='audit'||card==='audit';
  const line=(e,style,extra='')=>`<line x1="${g.map.vertices[e.a].x}" y1="${g.map.vertices[e.a].y}" x2="${g.map.vertices[e.b].x}" y2="${g.map.vertices[e.b].y}" class="${style}" ${extra}/>`;
  const focus='tabindex="0" role="button"';
  const tiles=g.map.tiles.map((t,i)=>{
    const j=t.g<0?5:t.g;
    const trigger=targets&&i!==g.auditor;
    const column=j%3,row=Math.floor(j/3);
    return `<g class="tile ${trigger?'target':''}" transform="translate(${t.x} ${t.y})" data-region="${i}" data-gather="${t.vs.some(v=>g.buildings[v]?.p===room.me)&&t.g>=0?t.g:''}" ${trigger?`data-tile="${i}" ${focus} aria-label="Auditar ${goods[t.g]??'Tierras yermas'} ${t.n||''}"`:''}>
    <polygon points="${landHex}" fill="${terrain[j]}"/>
    <g clip-path="url(#hex-clip)" class="terrain-art">
      <svg x="-49" y="-56" width="98" height="112" viewBox="${column*100+5} ${row*100+5} 90 90" preserveAspectRatio="none" overflow="hidden"><image href="${atlas}" x="0" y="0" width="300" height="200" preserveAspectRatio="none"/></svg>
      <rect x="-49" y="-56" width="98" height="112" fill="url(#terrain-light)"/>
    </g>
    <polygon class="terrain-rim" points="${landHex}"/>
    <text x="0" y="-28" class="tile-crest">${j===5?'≈':glyph[j]}</text>
    ${t.n?`<g transform="translate(0 12) ${upright}"><circle r="14" class="chip"/><text y="4" class="number ${[6,8].includes(t.n)?'hot':''}">${t.n}</text><text y="10" class="pips">${'•'.repeat(6-Math.abs(t.n-7))}</text></g>`:''}
    ${g.auditor===i?`<g transform="translate(21 -19) ${upright}" class="auditor-piece"><circle r="12" fill="#381f37"/><text y="4" class="auditor">A</text></g>`:''}</g>`;
  }).join('');
  const ports=g.map.ports.map(({g:j,e:id})=>{
    const e=g.map.edges[id],a=g.map.vertices[e.a],b=g.map.vertices[e.b],t=g.map.tiles[e.tiles[0]],x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    const dx=x-t.x,dy=y-t.y;
    const px=x+dx*.72,py=y+dy*.72;
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    return `<g data-port="${id}"><title>${j<0?'Puerto general':'Puerto de '+goods[j]}</title><g transform="translate(${x} ${y}) rotate(${angle})" class="pier"><path d="M-3 -4H28V4H-3Z"/><path d="M3 -4V4m5-8v8m5-8v8m5-8v8m5-8v8"/></g><g transform="translate(${px} ${py}) ${upright}"><circle r="9.5" class="harbor-buoy"/><text y="4" class="port">${j<0?'⚓':glyph[j]}</text></g></g>`;
  }).join('');
  const roads=Object.entries(g.routes).map(([id,p])=>line(g.map.edges[id],'route',`style="--seat:${color[p]}" data-route-id="${id}"`)).join('');
  const buildings=Object.entries(g.buildings).sort(([a],[b])=>{
    const va=g.map.vertices[a],vb=g.map.vertices[b];
    return camera===2?va.y-vb.y:va.y-vb.y+(camera===0?-.23:.23)*(va.x-vb.x);
  }).map(([id,b])=>{
    const {x,y}=g.map.vertices[id];
    const tall=b.level===2;
    return `<g transform="translate(${x} ${y}) ${upright}" class="building" data-building-id="${id}" style="--seat:${color[b.p]}"><title>${esc(g.players[b.p].name)} · ${tall?'Bolsa':'Puesto'}</title>
      <ellipse class="piece-shadow" cx="1" cy="6" rx="13" ry="5"/>
      <g class="piece-body"><path class="piece-wall" d="${tall?'M-10 6V-7L0-11 11-6V5L1 11Z':'M-8 5V-4L0-8 8-4V4L0 9Z'}"/>
      <path class="piece-side" d="${tall?'M1 11V-2L11-6V5Z':'M0 9V0L8-4V4Z'}"/>
      <path class="piece-roof" d="${tall?'M-13-6 0-16 13-7 1 0Z':'M-10-4 0-12 10-4 0 1Z'}"/>
      <path class="piece-door" d="M-5 5v-5l3 1v6Z"/>${tall?'<path class="piece-spire" d="M0-15v-8l7 2-7 2"/>':''}</g></g>`;
  }).join('');
  const moves=(g.moves[type]??[]).map(id=>{
    if(type==='route'){
      const e=g.map.edges[id];
      const a=g.map.vertices[e.a],b=g.map.vertices[e.b];
      return `<g class="candidate-route" data-place="${id}" data-type="route" ${focus} aria-label="Construir ruta ${id+1}">${line(e,'candidate cand-route')}<circle cx="${(a.x+b.x)/2}" cy="${(a.y+b.y)/2}" r="13" class="route-touch"/></g>`;
    }
    const {x,y}=g.map.vertices[id];
    return `<circle class="candidate cand-vertex" cx="${x}" cy="${y}" r="8" data-place="${id}" data-crossing="${id}" data-type="${type}" ${focus} aria-label="Construir ${labels[type]} ${id+1}"/>`;
  }).join('');
  return `<svg class="map" viewBox="${left} ${top} ${width} ${height}" aria-label="Tablero de Mercado" style="--elapsed:-${(performance.now()/1000).toFixed(2)}s">
  <defs>
    <clipPath id="hex-clip"><polygon points="${landHex}"/></clipPath>
    <linearGradient id="terrain-light" x2="0" y2="1"><stop stop-color="#ffe2a4" stop-opacity=".2"/><stop offset=".55" stop-color="#081e26" stop-opacity="0"/><stop offset="1" stop-color="#071e26" stop-opacity=".48"/></linearGradient>
    <path id="coastline" d="${coastPath}"/>
    <linearGradient id="sand" x2=".5" y2="1"><stop stop-color="#e5cf9d"/><stop offset=".54" stop-color="#a79b71"/><stop offset="1" stop-color="#79694f"/></linearGradient>
    <linearGradient id="cliff-face" x1="0" y1="0" x2=".65" y2="1"><stop stop-color="#aaa681"/><stop offset=".55" stop-color="#645b46"/><stop offset="1" stop-color="#3f483e"/></linearGradient>
    <filter id="tide-blur"><feGaussianBlur stdDeviation="4.8"/></filter>
    <radialGradient id="ocean-light"><stop stop-color="#f2fff1" stop-opacity=".25"/><stop offset="1" stop-color="#f2fff1" stop-opacity="0"/></radialGradient>
    <g id="boat"><path class="wake" d="M-4 1q-8 3-20 0m16 4q-7 3-15 2"/><path d="M-9 1 10 1 6 5H-5Z" fill="#bb8a58"/><path d="M-1 1v-10l8 10Zm-2 0v-8l-6 8Z" fill="#f5dbaa"/></g>
  </defs>
  <ellipse class="ocean-shimmer" cx="${left+width*.3}" cy="${top+height*.65}" rx="180" ry="110" fill="url(#ocean-light)"/>
  <g transform="translate(0 ${depth}) ${plane}">
    <use href="#coastline" class="coastal-shoal"/>
    <use href="#coastline" class="coastal-break"/>
    <use href="#coastline" class="coastal-foam"/>
  </g>
  ${Array.from({length:depth?10:0},(_,i)=>`<use href="#coastline" class="cliff-face" transform="translate(0 ${depth-i*2}) ${plane}"/>`).join('')}
  <g transform="${plane}">
    <use href="#coastline" class="island-bank"/>
    ${tiles}${ports}${roads}${buildings}${moves}
  </g>
  <g opacity=".7"><text x="${left+width-29}" y="${top+40}" class="compass">✧</text><text x="${left+width-29}" y="${top+17}" class="port">N</text></g>
  <use href="#boat" class="sailing sail-north" x="${left+30}" y="${top+height*.33}"/><use href="#boat" class="sailing sail-south" x="${left+width-38}" y="${top+height*.72}"/>
  </svg>`;

}
function spark(history){
  return `<svg class="spark" viewBox="0 0 52 24" aria-hidden="true"><path d="M0 20H52" stroke="#d9d3c2"/><polyline points="${history.length===1?'0,16 52,16':history.map((n,i)=>[i*52/(history.length-1),24-n*3.5].join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
}
function priceMove(history){
  const difference=history.at(-1)-(history.at(-2)??history.at(-1));
  if(!difference)return '';
  return ` <span class="move ${difference>0?'rising':'falling'}" aria-label="${difference>0?'Subió':'Bajó'} ${Math.abs(difference)}">${difference>0?'↑':'↓'}</span>`;
}
const bundleText=b=>b.map((n,i)=>n?`${n} ${goods[i]??'monedas'}`:'').filter(Boolean).join(' + ');
const dicePips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
function die(n){
  return `<span class="die" role="img" aria-label="Dado: ${n}">${dicePips[n].map(cell=>`<i style="grid-area:${Math.ceil(cell/3)}/${(cell-1)%3+1}"></i>`).join('')}</span>`;
}
const buildInfo={route:'Extiende tu red.',post:'Produce 1 por terreno vecino · +1 influencia.',exchange:'Mejora un puesto · produce el doble · +1 influencia.',card:'Roba una carta de influencia.'};
function construction(g,p,build){
  return `<div class="build-list">${Object.entries(cost).map(([kind,recipe])=>{
    const free=kind==='route'&&g.free;
    const missing=free?[]:recipe.map((n,i)=>Math.max(0,n-p.hand[i]));
    const available=kind==='card'?g.deckCount:g.moves[kind].length;
    const hint=missing.some(Boolean)?'Falta '+bundleText(missing):build&&!available?(kind==='card'?'Mazo agotado':'Sin ubicación disponible'):build?'Disponible':buildInfo[kind];
    return `<div class="recipe ${selected===kind?'chosen':''}"><div><b>${labels[kind]}</b><small aria-label="Coste ${free?'gratis':bundleText(recipe)}">${free?'Gratis · '+g.free+' restantes':recipe.map((n,i)=>n?`<span class="material ${p.hand[i]<n?'short':''}" title="${goods[i]}: tienes ${p.hand[i]} de ${n}">${glyph[i]} ${n}</span>`:'').join(' ')}</small><span class="recipe-hint">${hint}</span></div><button aria-label="${kind==='card'?'Comprar carta':'Construir '+labels[kind]}" data-${kind==='card'?'local="buy-card"':'pick="'+kind+'"'} ${!build||!available||missing.some(Boolean)?'disabled':''}>${selected===kind?'Cancelar':kind==='card'?'Comprar':'Elegir'}</button></div>`;
  }).join('')}</div>`;
}
function reserve(g,build){
  return `<section class="panel reserve"><div class="panel-head"><h2>Reserva</h2></div><div class="reserve-stock">${goods.map((name,i)=>`<div><span class="good" style="--good:${terrain[i]}">${glyph[i]}</span><span>${name}</span><b>${g.bank[i]}</b></div>`).join('')}</div><p>Entrega 4 iguales por 1. Los puertos reducen el coste a 3 o 2.</p><button class="primary" data-local="barter" ${!build?'disabled':''}>Intercambiar</button></section>`;
}
function game(g){
  const me=room.me,p=g.players[me],active=g.active===me,build=active&&g.phase==='build';
  const owner=g.players[g.active];
  const message=g.winner!==null?`${g.players[g.winner].name} ganó con ${g.players[g.winner].points} de influencia.${g.goals?.length?' Reveló '+g.goals.join(' y ')+'.':''}`:g.phase==='discard'&&g.discard[me]?`Descarta ${g.discard[me]} mercancías.`:!active?`Turno de ${owner.name}`:({
    setupPost:'Selecciona un cruce para fundar tu puesto.',
    setupRoute:'Selecciona un tramo junto a tu puesto.',
    roll:'Tira los dados para iniciar la producción.',
    build:card==='audit'?'Selecciona una región para auditar.':selected?`Elige dónde construir. Coste: ${selected==='route'&&g.free?'gratis':bundleText(cost[selected])}.`:'Comercia, construye o cede el turno.',
    audit:'Selecciona una región para mover al Auditor.',
    discard:'Esperando los descartes.'
  }[g.phase]);
  const incoming=g.offers.filter(o=>o.to===me);
  const outgoing=g.offers.filter(o=>o.from===me);
  return `<div class="table">
  <div class="table-heading"><div><div class="eyebrow">${g.bank?'RESERVA CLÁSICA':localMode?'MESA LOCAL':'MESA '+room.code}</div><h1>La costa de Bruma</h1></div><div class="round"><span>RONDA</span><b>${String(g.round).padStart(2,'0')}</b></div></div>
  <div class="seats" style="--players:${g.players.length}">${g.players.map((p,i)=>`<div class="seat ${g.active===i?'current':''}" style="--seat:${color[i]}"><i></i><div><b>${esc(p.name)}${i===me?' <small>Tú</small>':''}</b><span>${p.count} mercancías${g.bank?'':' · '+p.coins+' ¤'}${p.bot?' · Bot':''}</span></div><strong title="Influencia">${p.points}<small>/10</small></strong></div>`).join('')}</div>
  ${g.winner!==null?`<section class="victory" role="status"><span>✦</span><strong>${esc(g.players[g.winner].name)} gana la mesa</strong><button data-local="new-game">Nueva partida</button></section>`:''}
  <div class="columns"><section class="board-pane"><div class="board-top"><span>${phases[g.phase]}</span><div class="camera-tools"><span id="clock"></span><button type="button" data-local="camera" aria-label="Cambiar ángulo del mapa" title="Cambiar ángulo del mapa">${['Vista 3D ↺','Vista 3D ↻','Vista aérea'][camera]}</button></div></div>${map(g)}<div id="map-tip" class="map-tip" hidden></div><div class="board-bottom"><span>${esc(message)}</span><div class="actions">${g.lastDice.map(n=>die(n)).join('')}${active&&g.phase==='roll'?'<button class="primary" data-act="roll">Tirar dados</button>':''}${build?'<button class="primary" data-act="end">Ceder turno</button>':''}${g.phase==='discard'&&g.discard[me]?'<button data-local="discard">Descartar</button>':''}</div></div></section>
  <aside class="side">${g.bank?reserve(g,build):`<section class="panel market"><div class="panel-head"><h2>Mercado</h2><span class="live">● EN VIVO</span></div><div class="quotes">${goods.map((name,i)=>`<div class="quote" data-quote="${i}" style="--good:${terrain[i]}"><span class="good" style="--good:${terrain[i]}">${glyph[i]}</span><div><b>${name}</b><small class="quote-value">${g.prices[i]} ¤ por unidad${priceMove(g.history[i])}</small></div>${spark(g.history[i])}<div class="quote-actions"><button data-act="sell" data-g="${i}" ${!build||!p.hand[i]||p.flow[i]===1?'disabled':''} aria-label="Vender ${name} por ${g.quotes[i].sell}">− ${g.quotes[i].sell}</button><button data-act="buy" data-g="${i}" ${!build||p.coins<g.quotes[i].buy||p.flow[i]===-1?'disabled':''} aria-label="Comprar ${name} por ${g.quotes[i].buy}">+ ${g.quotes[i].buy}</button></div></div>`).join('')}</div><div class="market-foot">− Vender <span>+ Comprar</span></div></section>`}
  <section class="panel hand"><div class="panel-head"><h2>Tu almacén</h2><span>${g.bank?p.count+' materiales':p.coins+' ¤'}</span></div><div class="inventory" data-inventory>${p.hand.slice(0,5).map((n,i)=>`<div data-cargo="${i}" title="${goods[i]}"><span class="good" style="--good:${terrain[i]}">${glyph[i]}</span><b>${n}</b></div>`).join('')}</div><h3 class="construction-header">Construcción</h3>${construction(g,p,build)}<div class="extras"><button class="quiet" data-local="cards">Cartas · ${p.cardCount}</button><button class="quiet" data-local="offer" ${g.phase!=='build'?'disabled':''}>Negociar ↔</button></div></section></aside></div>
  ${g.freight.length?`<section class="panel freight"><div class="panel-head"><h2>Contratos de embarque</h2><span>${p.deliveries}/2 entregas</span></div><p>Entrega la carga desde un puerto general o del producto principal. Cada envío paga 2 ¤ y 1 de influencia. Los contratos se renuevan cada ronda.</p><div class="freight-list">${g.freight.map((o,i)=>`<article><span class="good" style="--good:${terrain[o.g]}">${glyph[o.g]}</span><div><b>${goods[o.g]}</b><small>${bundleText(o.cargo)}</small></div>${o.owner===null?`<button data-act="ship" data-at="${i}" ${g.shipments[i]?'':'disabled'}>Embarcar</button>`:`<span class="delivered">Enviado por ${esc(g.players[o.owner].name)}</span>`}</article>`).join('')}</div></section>`:''}
  ${incoming.length?`<section class="panel offers"><h2>Ofertas recibidas</h2>${incoming.map(o=>`<div><b>${esc(g.players[o.from].name)}</b> ofrece ${bundleText(o.give)} por ${bundleText(o.get)}. <button data-act="accept" data-offer="${o.id}">Aceptar</button> <button data-act="decline" data-offer="${o.id}">Rechazar</button> <button data-local="counter" data-offer="${o.id}">Contraoferta</button></div>`).join('')}</section>`:''}
  ${outgoing.length?`<section class="panel offers"><h2>Ofertas enviadas</h2>${outgoing.map(o=>`<div>Para <b>${esc(g.players[o.to].name)}</b> · ${bundleText(o.give)} por ${bundleText(o.get)}. <button data-act="cancel" data-offer="${o.id}">Retirar</button></div>`).join('')}</section>`:''}
  <section class="below"><div><h2>Distinciones</h2><p>Red comercial · ${p.network} de ${Math.max(5,...g.players.map(o=>o.network))} tramos <b>${g.awards.network===null?'Sin titular':esc(g.players[g.awards.network].name)}</b></p><p>${g.bank?'Auditorías · '+g.audits[me]+' jugadas':'Dominio del mercado · '+p.volume+' de '+Math.max(15,...g.players.map(o=>o.volume))+' unidades'} <b>${g.awards.market===null?'Sin titular':esc(g.players[g.awards.market].name)}</b></p></div><div><h2>Registro de mesa</h2>${g.log.slice(-4).reverse().map(n=>'<p>'+esc(n)+'</p>').join('')}</div></section>
  </div>`;
}
function clock(){
  const el=$('#clock');
  if(el)el.textContent=localMode?'':room.game.phase==='finished'?'':Math.max(0,Math.ceil((room.deadline-Date.now())/1000))+' s';
}
function render(){
  $('#share').hidden=!room||localMode;$('#leave').hidden=!session;
  const focused=document.activeElement;
  const selector=focused?.dataset.place!==undefined?`[data-type="${focused.dataset.type}"][data-place="${focused.dataset.place}"]`:null;
  app.innerHTML=room?.game?game(room.game):room?lobby():home();
  if(selector)app.querySelector(selector)?.focus();
  clock();
}
const inputBundle=(prefix,values=[])=>[...goods,...(room?.game?.bank?[]:['Monedas'])].map((g,i)=>`<label>${g}<input name="${prefix}${i}" type="number" min="0" max="99" required value="${values[i]??0}"></label>`).join('');
const selectGoods=(name)=>`<select name="${name}">${goods.map((g,i)=>`<option value="${i}">${g}</option>`).join('')}</select>`;
const getBundle=(data,prefix)=>glyph.map((_,i)=>Number(data.get(prefix+i)));
function openOffer(original){
  const g=room.game;
  const targets=g.players.flatMap((p,i)=>i!==room.me&&(g.active===room.me||i===g.active)?[`<option value="${i}" ${original?.from===i?'selected':''}>${esc(p.name)}</option>`]:[]);
  modal('Negociar',`<form id="offer-form">${original?'<input type="hidden" name="counter" value="'+original.id+'">':''}<label>Enviar a<select name="target">${targets.join('')}</select></label><div class="trade-fields"><fieldset><legend>Ofreces</legend>${inputBundle('give',original?.get)}</fieldset><fieldset><legend>Pides</legend>${inputBundle('get',original?.give)}</fieldset></div><button class="primary">Enviar oferta</button></form>`);
}
async function share(){
  const url=new URL(base);url.searchParams.set('sala',room.code);
  try{await navigator.clipboard.writeText(url.href);tell('Enlace copiado.');}
  catch{modal('Invitar a la mesa',`<label>Enlace de invitación<input readonly value="${esc(url.href)}" onclick="this.select()"></label>`);}
}
document.addEventListener('input',event=>{
  const form=event.target.closest('form');
  if(form?.id==='discard-form'){
    const inputs=[...form.querySelectorAll('input')];
    const count=inputs.reduce((total,input)=>total+(Number(input.value)||0),0);
    const needed=Number(form.dataset.needed);
    form.querySelector('#discard-count').textContent=`${count} de ${needed} seleccionadas`;
    form.querySelector('button').disabled=count!==needed||inputs.some(input=>!input.validity.valid);
  }
  if(event.target.name==='classic'&&form?.id==='entry'){
    form.querySelectorAll('.rules-options input').forEach(input=>{input.disabled=event.target.checked;});
  }
});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(pending)return;
  const f=e.target,d=new FormData(f);
  if(f.id==='entry'){
    pending=true;
    const mode=e.submitter?.value??'solo';
    try{
      const data=await request(mode==='join'?'join':'create',{name:d.get('name'),code:d.get('code').trim(),solo:mode==='solo',size:Number(d.get('size')),settings:Object.fromEntries([...Object.keys(ruleLabels),'classic'].map(key=>[key,d.has(key)]))});
      session={code:data.room.code,token:data.token};
      localStorage.setItem(storage,JSON.stringify(session));
      if(!localMode)localStorage.setItem('mercado-seat-'+session.code,JSON.stringify(session));
      receive(data.room);
    }catch(error){tell(error.message);}finally{pending=false;}
    return;
  }
  let a;
  if(f.id==='offer-form')a={type:'offer',to:Number(d.get('target')),give:getBundle(d,'give'),get:getBundle(d,'get'),counter:d.get('counter')??undefined};
  if(f.id==='barter-form')a={type:'barter',give:Number(d.get('give')),get:Number(d.get('get'))};
  if(f.id==='discard-form')a={type:'discard',bundle:getBundle(d,'item')};
  if(f.id==='card-form')a=d.has('second')?{type:'play',kind:'windfall',goods:[Number(d.get('first')),Number(d.get('second'))]}:{type:'play',kind:'corner',g:Number(d.get('first'))};
  if(a&&await action(a))dialog.close();
});
document.addEventListener('click',async e=>{
  const el=e.target.closest('button,[data-place],[data-tile]');
  if(!el||el.disabled)return;
  const d=el.dataset;
  if(el.id==='help')return modal('Cómo jugar',`<ol class="rules"><li>Coloca dos puestos con sus rutas. El segundo puesto te da una mercancía por cada región productiva que toca.</li><li>Tira los dados. Las regiones con ese número pagan a todos los puestos vecinos. Con la moneda de compensación activada, cobras una moneda si tu tirada no produce para ti.</li><li>Compra, vende o negocia. Con la reserva clásica, intercambias materiales en lugar de usar monedas. Cada compra sube el precio de esa mercancía y cada venta lo baja. Los puertos mejoran tu cotización. En cada ronda puedes comprar o vender cada mercancía. La dirección se reinicia al cambiar de ronda.</li><li>Construye rutas, puestos y bolsas. Un puesto vale 1 de influencia y una bolsa vale 2. Las dos distinciones valen 2 cada una.</li><li>Al salir 7, quien tenga al menos ocho mercancías descarta la mitad. El Auditor bloquea la producción de una región.</li><li>Gana al llegar a 10 de influencia en tu turno.</li></ol>`);
  if(el.id==='share'||d.local==='invite')return share();
  if(el.id==='leave'||d.local==='new-game'){
    localStorage.removeItem(storage);if(!localMode)localStorage.removeItem('mercado-seat-'+session.code);
    session=null;room=null;selected='';card='';render();return;
  }
  if(d.local==='camera'){
    camera=(camera+1)%3;
    render();
    app.querySelector('[data-local="camera"]')?.focus();
    return;
  }
  if(d.local==='close'){dialog.close();return;}
  const g=room?.game;
  if(d.act){
    const a={type:d.act};
    if(d.g!==undefined)a.g=Number(d.g);
    if(d.at!==undefined)a.at=Number(d.at);
    if(d.offer)a.id=d.offer;
    return action(a);
  }
  if(!g)return;
  if(d.pick){selected=selected===d.pick?'':d.pick;card='';render();app.querySelector(`[data-pick="${d.pick}"]`)?.focus({preventScroll:true});return;}

  if(d.place!==undefined)return action({type:d.type,at:Number(d.place)});
  if(d.tile!==undefined){
    const t=Number(d.tile),target=g.targets[t];
    const choose=async victim=>{
      if(await action(card==='audit'?{type:'play',kind:'audit',t,victim}:{type:'move',t,victim})){
        card='';render();dialog.close();
      }
    };
    if(target.length<2)return choose(target[0]);
    modal('¿A quién auditar?',target.map(i=>`<button data-victim="${i}">${esc(g.players[i].name)}</button>`).join(' '));
    dialog.querySelectorAll('[data-victim]').forEach(b=>b.onclick=()=>choose(Number(b.dataset.victim)));
  }
  if(d.local==='buy-card'){
    return modal('Comprar carta',`<p>El coste es ${bundleText(cost.card)}. La carta se guarda en tu mano.</p><button class="primary" data-local="confirm-card">Pagar y comprar</button>`);
  }
  if(d.local==='confirm-card'){if(await action({type:'card'}))dialog.close();return;}
  if(d.local==='barter'){
    const mine=g.players[room.me].hand;
    const options=goods.map((name,i)=>`<option value="${i}" ${mine[i]<g.rates[i]?'disabled':''}>${g.rates[i]} ${name} · tienes ${mine[i]}</option>`).join('');
    if(!g.rates.some((rate,i)=>mine[i]>=rate))return modal('Intercambiar con la reserva','<p>Todavía no tienes suficientes unidades iguales. Los puertos reducen la cantidad que necesitas.</p>');
    const stock=goods.map((name,i)=>`<option value="${i}" ${!g.bank[i]?'disabled':''}>${name} · quedan ${g.bank[i]}</option>`).join('');
    return modal('Intercambiar con la reserva',`<form id="barter-form"><label>Entregas<select name="give" required><option value="">Elige un material</option>${options}</select></label><label>Recibes 1<select name="get" required><option value="">Elige un material distinto</option>${stock}</select></label><button class="primary">Confirmar intercambio</button></form>`);
  }
  if(d.local==='offer'||d.local==='counter')return openOffer(g.offers.find(o=>o.id===d.offer));
  if(d.local==='discard'){
    const hand=g.players[room.me].hand;
    const needed=g.discard[room.me];
    const fields=goods.map((name,i)=>`<label>${name} <small>Tienes ${hand[i]}</small><input name="item${i}" type="number" min="0" max="${hand[i]}" value="0" required></label>`).join('');
    return modal('Descartar mercancías',`<form id="discard-form" data-needed="${needed}"><p id="discard-count" role="status">0 de ${needed} seleccionadas</p><div class="trade-fields">${fields}</div><button class="primary" disabled>Confirmar descarte</button></form>`);
  }
  if(d.local==='cards'){
    const cards=g.players[room.me].cards;
    return modal('Cartas de influencia',cards.length?cards.map(c=>{const goal=c.kind==='objective3'&&g.bank?['Tesorería','Reúne 12 materiales.']:c.kind.startsWith('objective')?objectives[Number(c.kind.slice('objective'.length))]:null;return `<div class="card-row"><b>${goal?.[0]??kinds[c.kind]}</b>${goal?`<small>${goal[1]} Se revela si completa tu victoria.</small>`:`<button data-card="${c.kind}" ${g.used||c.turn>=g.turn||g.active!==room.me||g.phase!=='build'?'disabled':''}>Jugar</button>`}</div>`;}).join(''):'<p>Todavía no tienes cartas.</p>');
  }
  if(d.card){
    if(d.card==='roads'){if(await action({type:'play',kind:d.card}))dialog.close();return;}
    if(d.card==='audit'){dialog.close();selected='';card='audit';return render();}
    return modal(kinds[d.card],`<form id="card-form"><label>Mercancía ${selectGoods('first')}</label>${d.card==='windfall'?`<label>Segunda mercancía ${selectGoods('second')}</label>`:''}<button class="primary">Jugar carta</button></form>`);
  }
});
document.addEventListener('keydown',e=>{
  if(['Enter',' '].includes(e.key)&&e.target.matches('[data-place],[data-tile]')){
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
});
function describeMap(target){
  const tip=$('#map-tip'),g=room?.game;
  if(!tip||!g)return;
  const node=target?.closest?.('[data-crossing],[data-region],[data-port]');
  if(!node){tip.hidden=true;return;}
  const {region,crossing,port}=node.dataset;
  const tileName=t=>t.n?`${goods[t.g]} · ${t.n} · ${6-Math.abs(t.n-7)} puntos de probabilidad`:'Tierras yermas';
  if(crossing!==undefined){
    const v=g.map.vertices[Number(crossing)];
    const tiles=v.tiles.map(i=>tileName(g.map.tiles[i]));
    const access=g.map.ports.find(o=>[g.map.edges[o.e].a,g.map.edges[o.e].b].includes(Number(crossing)));
    tip.textContent=tiles.join('  |  ')+(access?'  |  Puerto '+(access.g<0?'general':'de '+goods[access.g]):'');
  }else if(region!==undefined){
    tip.textContent=tileName(g.map.tiles[Number(region)])+(g.auditor===Number(region)?'  |  Producción bloqueada':'');
  }else {
    const entry=g.map.ports.find(o=>o.e===Number(port));
    tip.textContent=entry.g<0?'Puerto general · mejora 1 ¤ en cada mercancía':`Puerto de ${goods[entry.g]} · mejora 2 ¤ en esa mercancía`;
  }
  tip.hidden=false;
}
app.addEventListener('pointerover',e=>describeMap(e.target));
app.addEventListener('pointerleave',()=>describeMap(null));
app.addEventListener('focusin',e=>describeMap(e.target));
app.addEventListener('focusout',e=>describeMap(e.relatedTarget));
async function poll(){
  const current=session;
  if(!current||pending)return;
  try{
    const next=await request('room/'+current.code);
    if(session===current)receive(next);
  }catch(e){
    if(e.status===401&&session===current){
      localStorage.removeItem(storage);session=null;room=null;render();tell(e.message);
    }
  }
}
let installPrompt;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installPrompt=event;
  $('#install').hidden=false;
});
$('#install').addEventListener('click',async ()=>{
  if(!installPrompt)return;
  await installPrompt.prompt();
  installPrompt=null;
  $('#install').hidden=true;
});
if(standalone)$('.brand').href=location.href;
else if(localMode)$('.brand').href=new URL('?local=1',base);
if(!standalone&&'serviceWorker' in navigator)navigator.serviceWorker.register(new URL('sw.js',base)).catch(()=>{});
render();poll();setInterval(poll,localMode?250:750);setInterval(clock,250);
