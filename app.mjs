import {actionCards,avatars,bankRate,botLevels,botProfiles,cardAvailability,cost,goods,hasHarborBonus,matchFormats,objectives,playerColor,prestigeCard,quote,recipeQuote,seasonAt,seasons,seatPalette,shipmentReward,specializations,specialtyYieldBonus} from './engine.mjs?v=ritmo';
import {localRequest} from './local.mjs?v=ritmo';
import {changes,playMotion} from './motion.mjs?v=ritmo';
import {createSound} from './sound.mjs?v=ritmo';
const base=new URL('./',import.meta.url);
const standalone=location.protocol==='file:';
const staticDemo=standalone||!!document.querySelector('meta[name="mercado-demo"]')||location.hostname.endsWith('.github.io');
const localMode=staticDemo||new URL(location.href).searchParams.get('local')==='1';
const app=document.querySelector('#app');
const dialog=document.querySelector('#dialog');
const $=s=>document.querySelector(s);
const producedThisRoll=(g,id)=>Boolean(g?.lastDice.length&&g.production?.includes(id));
const activeMapTarget=selector=>{
  const stage=app.querySelector('.island-stage');
  return (stage?.classList.contains('has-3d')?stage.querySelector('.island-markers'):stage)?.querySelector(selector);
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyph=['♠','✦','❋','▨','◆','M'];
const terrain=['#77916a','#d5ab55','#9baa78','#c38063','#849294','#a79a86'];
const atlas=new URL('art/terrain.jpg',base).href;
const landHex='47.63,-27.5 47.63,27.5 0,55 -47.63,27.5 -47.63,-27.5 0,-55';
const sound=createSound();
const labels={post:'Puesto',route:'Ruta',exchange:'Bolsa',card:'Carta',fleet:'Nave'};
const ruleLabels={balanced:'Mazo de dados equilibrado',opening:'Sin sietes en las dos primeras rondas',friendly:'Dragón amistoso',pity:'Moneda si tu tirada no te produce',contracts:'Contratos de embarque'};
const phases={setupPost:'Colocar puesto',setupRoute:'Conectar ruta',roll:'Tirar dados',build:'Comerciar y construir',discard:'Descartar mercancías',audit:'Mover al Dragón vigía',finished:'Partida cerrada'};
const invite=new URL(location.href).searchParams.get('sala')?.toUpperCase();
const recentRoomKey='mercado-recent-room';
const seatKey=code=>'mercado-seat-'+code;
const storage=localMode?'mercado-local-seat'+(invite?'-'+invite:'')
  :invite?'mercado-active-seat-'+invite:'mercado-seat';
let session;
try{session=JSON.parse(localStorage.getItem(storage))??(!localMode&&invite?savedSeat(invite):null);}catch{}
const guideKey='mercado-guide';
let guide=localMode&&!session;
try{
  const preference=localStorage.getItem(guideKey);
  if(preference!==null)guide=preference==='on';
}catch{}
function setGuide(enabled){
  guide=enabled;
  try{localStorage.setItem(guideKey,guide?'on':'off');}catch{}
}
let rollReceipt;
let room,selected='',card='',pending=false,polling=false,connectionLost=false,toastTimer;
let camera=0,preview=null,dragonRegion=null;
const purchaseStorage='mercado-pending-purchase';
let pendingPurchase;
if(!localMode){
  try{pendingPurchase=JSON.parse(sessionStorage.getItem(purchaseStorage));}catch{}
}
function rememberPurchase(key){
  if(localMode||!session)return;
  if(!key&&pendingPurchase?.code!==session.code)return;
  pendingPurchase=key?{code:session.code,key}:undefined;
  try{
    if(pendingPurchase)sessionStorage.setItem(purchaseStorage,JSON.stringify(pendingPurchase));
    else sessionStorage.removeItem(purchaseStorage);
  }catch{}
}
let scene3D,sceneLoading,sceneUnavailable=false;
let wants3D=new URL(location.href).searchParams.get('visual')!=='relieve';
try{
  const boardPreference=localStorage.getItem('mercado-board-view');
  if(boardPreference!==null)wants3D=boardPreference==='3d';
}catch{}

function loadIsland(){
  if(!sceneLoading){
    sceneLoading=Promise.all([import('./vendor/three.module.min.js'),import('./board3d.mjs?v=ritmo')])
      .then(([THREE,{createBoard3D}])=>createBoard3D(THREE,{onLoss:fallbackIsland,pointerHost:app,seatColor:playerColor}));
  }
  return sceneLoading;
}
function fallbackIsland(){
  sceneUnavailable=true;
  scene3D?.dispose();
  scene3D=null;
  render();
}
function islandMarkers(host,g){
  const overlay=host.querySelector('.island-markers');
  const freightRoute=activeFreightRoute(g);
  const markers=[];
  const button=(className,label,html,attributes,position)=>{
    const element=document.createElement('button');
    element.type='button';
    element.className=className;
    element.setAttribute('aria-label',label);
    element.innerHTML=html;
    Object.assign(element.dataset,attributes);
    overlay.append(element);
    markers.push({element,...position});
  };
  const canAudit=g.active===room.me&&(g.phase==='audit'||card==='audit');
  const setup=g.phase==='setupPost'||g.phase==='setupRoute';
  const type=setup?(g.phase==='setupPost'?'post':'route'):selected;
  const hand=g.players[room.me].hand;
  const affordable=setup||type==='route'&&g.free||cost[type]?.every((n,i)=>hand[i]>=n);
  g.map.tiles.forEach((tile,i)=>{
    const blocked=i===g.auditor;
    const audit=canAudit&&dragonDestination(g,i);
    const attributes={region:i,gather:tile.g>=0&&tile.vs.some(v=>g.buildings[v]?.p===room.me)?tile.g:''};
    Object.assign(attributes,audit?{tile:i}:{inspect:''});
    const label=(audit?'Auditar ':'')+(tile.g===-2?tile.island+' · sin explorar':goods[tile.g]??'Tierras yermas')+(tile.n?' · '+tile.n:'')+(blocked?' · producción bloqueada por el Dragón vigía':'')
      +(producedThisRoll(g,i)?' · produjo en esta tirada':'');
    button('island-token'+(blocked?' island-audit auditor-piece':'')+([6,8].includes(tile.n)?' island-hot':''),
      label+(freightRoute?.origin===i?' · Origen del contrato':''),`<span>${glyph[tile.g]??(tile.g===-2?'?':'≈')}</span><b>${tile.n||'—'}</b>${blocked?'<b class="blocked-symbol" aria-hidden="true">×</b>':''}${freightRoute?.origin===i?'<sup class="freight-marker">O</sup>':''}${tile.n?'<span class="specialty-yield-marker" aria-hidden="true">+1</span>':''}`,attributes,{region:i});
  });
  for(const {e,g:kind} of g.map.ports){
    if(kind===-2)continue;
    const destination=freightRoute?.port===e;
    const name=kind<0?'Puerto general':'Puerto de '+goods[kind];
    button('island-port',name+(destination?' · Destino del contrato':''),destination?'P':kind<0?'⚓':glyph[kind],{port:e,inspect:''},{port:e});
  }
  for(const id of affordable?g.moves[type]??[]:[]){
    if(type==='fleet'){
      const island=g.map.tiles[g.map.lanes[id].tile].island;
      button('island-spot','Abrir ruta a '+island,'⚓',{place:id,type},{lane:id});
    } else {
      button('island-spot'+(preview?.at===id?' preview-site':''),`Construir ${labels[type]} ${id+1}`+(type==='route'?'':' · '+(siteProduction(g,id)||'Sin producción')),
        type==='route'?'━':'+',type==='route'?{place:id,type}:{place:id,type,crossing:id},type==='route'?{edge:id}:{vertex:id});
    }
  }
  return markers;
}
function drawIsland(change){
  const host=app.querySelector('.island-stage');
  if(!host||!wants3D||sceneUnavailable){
    scene3D?.detach();
    return;
  }
  if(typeof ResizeObserver==='undefined'||typeof requestAnimationFrame==='undefined')return;
  if(!scene3D){
    loadIsland().then(renderer=>{
      if(sceneUnavailable||scene3D)return;
      scene3D=renderer;
      drawIsland();
      syncMapPreviews();
    }).catch(fallbackIsland);
    return;
  }
  const g=room.game;
  host.querySelector('.island-markers').replaceChildren();
  const currentPreview=preview&&g.moves[preview.type]?.includes(preview.at)?preview:null;
  const dragonLandingDelay=scene3D.mount(host,g,islandMarkers(host,g),currentPreview,change);
  const cameraControls=app.querySelector('.camera-orbit');
  if(cameraControls)cameraControls.hidden=false;
  const toggle=app.querySelector('[data-local=map-style]');
  if(toggle)toggle.textContent='Mapa ilustrado';
  const flat=app.querySelector('[data-local=camera]');
  if(flat)flat.hidden=true;
  return dragonLandingDelay;
}
function tell(message){
  $('#toast').textContent=message;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#toast').textContent='',3600);
}
function showConnection(lost){
  connectionLost=lost;
  const banner=$('#connection');
  if(banner)banner.hidden=!lost||localMode||!session;
}
function savedSeat(code){
  if(!/^[A-F0-9]{6}$/.test(code??''))return null;
  try{
    const seat=JSON.parse(localStorage.getItem(seatKey(code)));
    return seat?.code===code&&seat.token?seat:null;
  }catch{return null;}
}
function recentSeat(){
  if(localMode)return null;
  try{return savedSeat(invite??localStorage.getItem(recentRoomKey));}catch{return null;}
}
async function request(path,body,current=session){
  if(localMode)return localRequest(path,body);
  const res=await fetch(new URL('api/'+path,base),{method:body?'POST':'GET',signal:AbortSignal.timeout(4500),headers:{
    ...(body?{'Content-Type':'application/json'}:{}),...(current?{Authorization:current.token}:{})},body:body?JSON.stringify(body):undefined});
  if(!res.ok){
    const data=await res.json().catch(()=>null);
    throw Object.assign(Error(data?.error??'El servidor no respondió. Vuelve a intentarlo.'),{status:res.status,code:data?.code});
  }
  return res.json();
}
async function sendAction(current,body){
  const path='room/'+current.code+'/action';
  try{return await request(path,body,current);}catch(error){
    if(localMode||error.code==='room-save-failed'||(error.status&&error.status<500)||session!==current)throw error;
    showConnection(true);
    return request(path,body,current);
  }
}
function receive(next){
  if(room&&next.seq<room.seq)return;
  const lobbySeatsChanged=room&&!next.game&&JSON.stringify(next.seats)!==JSON.stringify(room.seats);
  if(!room||next.seq!==room.seq||next.game?.id!==room.game?.id||lobbySeatsChanged||
    JSON.stringify(next.game?.offers)!==JSON.stringify(room.game?.offers)){
    const barterForm=dialog.open&&dialog.querySelector('#barter-form');
    if(barterForm&&(next.game?.turn!==room?.game?.turn||
      next.game?.phase!=='build'||next.game?.active!==next.me))dialog.close();
    const previous=room?.game,incoming=next.game;
    const focused=document.activeElement;
    const leftLobby=room?.code===next.code&&!previous&&incoming&&
      (focused===document.body||focused?.closest('.lobby'));
    const discardFinished=dialog.open&&dialog.querySelector('#discard-form')&&
      (incoming?.phase!=='discard'||incoming.turn!==previous?.turn||!incoming.discard[next.me]);
    const wasWaitingForDiscards=previous?.phase==='discard'&&document.activeElement?.id==='turn-status';
    const dragonMoved=previous?.auditor!==incoming?.auditor;
    const dragonChoiceExpired=dialog.open&&dialog.querySelector('[data-dragon-choice]')&&
      (dragonMoved||incoming?.id!==previous?.id||incoming?.phase!==previous?.phase||
        incoming?.turn!==previous?.turn||incoming?.active!==next.me);
    if(discardFinished||dragonChoiceExpired)dialog.close();
    if(dragonMoved){
      dragonRegion=null;
      if(card==='audit')card='';
    }
    if(previous?.phase!==incoming?.phase||previous?.turn!==incoming?.turn||
      previous?.step!==incoming?.step||previous?.active!==incoming?.active){
      selected='';card='';preview=null;dragonRegion=null;
    }
    const motion=changes(room?.game,next.game);
    if(motion?.rolled&&next.seq===room.seq+1&&next.game.rollSerial===room.game.rollSerial+1){
      const before=room.game.players[room.me].hand;
      const after=next.game.players[next.me].hand;
      motion.cargo=after.slice(0,goods.length).map((amount,i)=>Math.max(0,amount-before[i]));
      const coins=Math.max(0,after[5]-before[5]);
      motion.coins=coins;
      const gains=[bundleText(motion.cargo),coins?coins+' '+(coins===1?'moneda':'monedas'):''].filter(Boolean).join(' + ');
      if(gains||next.game.phase==='build'){
        rollReceipt={id:next.game.id,seat:next.me,turn:next.game.turn,serial:next.game.rollSerial,
          text:gains?'Recibiste '+gains+'.':'No recibiste materiales con esta tirada.'};
      }
    }
    room=next;
    if(barterForm&&dialog.open)updateBarterForm(barterForm,true);
    recordResult(next);
    const dragonLandingDelay=render(motion);
    if(leftLobby&&!dialog.open)$('#turn-status')?.focus();
    if(discardFinished||wasWaitingForDiscards){
      (app.querySelector('[name=dragon-region]')??$('#turn-status'))?.focus();
    }
    if(dragonChoiceExpired){
      (app.querySelector('[data-local=jump-trade]')??$('#turn-status'))?.focus();
      if(!pending)tell(dragonMoved?'La mesa ya movió al Dragón vigía.':'La partida avanzó. Se cerró la elección del Dragón vigía.');
    }
    playMotion(motion,next.game);
    sound.play(motion,dragonLandingDelay);
    syncCardReveal();
    syncCardHand();
  }else room=next;
}
async function action(a){
  if(pending||!session)return;
  if(connectionLost){void poll();tell('Esperando la reconexión con la sala.');return;}
  const current=session,g=room?.game;
  const expected=g?{phase:g.phase,turn:g.turn,step:g.step}:undefined;
  const body={...a,expected,key:crypto.randomUUID?.()??Date.now()+'-'+Math.random()};
  if(a.type==='card')rememberPurchase(body.key);
  pending=true;
  try{
    const previous=g?.players[room.me].hand;
    const next=await sendAction(current,body);
    if(session!==current)return false;
    showConnection(false);
    receive(next);
    if(previous&&next.game&&['route','post','exchange','card','fleet','barter','ship','discard'].includes(a.type)){
      const paid=previous.map((n,i)=>Math.max(0,n-next.game.players[next.me].hand[i]));
      if(paid.some(Boolean))tell('Entregaste '+bundleText(paid)+'.');
    }
    if(a.type==='play'&&previous){
      const received=next.game.players[next.me].hand.map((amount,i)=>Math.max(0,amount-previous[i]));
      if(received.some(Boolean))tell('Recibiste '+bundleText(received)+'.');
      else if(a.kind==='corner')tell('Los rivales no tenían ese material.');
    }
    if(a.type==='card'&&revealPurchase(body.key))rememberPurchase();
    return true;
  }catch(e){
    if(session===current){
      if(a.type==='card'&&(e.code==='room-save-failed'||(e.status&&e.status<500)))rememberPurchase();
      if(e.code==='room-save-failed'){
        showConnection(false);
        tell(e.message);
      }else if(!localMode&&(!e.status||e.status>=500)){
        showConnection(true);
        tell('Se cortó la conexión. La mesa se actualizará al volver.');
      }else tell(e.message);
    }
    return false;
  }finally{pending=false;}
}
function modal(title,markup,{reveal=false}={}){
  dialog.classList.toggle('card-reveal',reveal);
  dialog.innerHTML='<div class="modal-head"><h2 id="dialog-title">'+title+'</h2><button class="quiet" data-local="close" aria-label="Cerrar">×</button></div>'+markup;
  if(!dialog.open)dialog.showModal();
}
function cardDetails(g,entry){
  if(Object.hasOwn(actionCards,entry.kind))return actionCards[entry.kind];
  if(entry.kind==='prestige')return prestigeCard;
  const [name,condition]=entry.kind==='objective3'&&g.bank
    ?['Tesorería','Reúne 12 materiales.']
    :objectives[Number(entry.kind.slice('objective'.length))];
  return {name,effect:condition+' Suma 1 de influencia si completa tu victoria.'};
}
function revealPurchase(key){
  const entry=room?.game?.players[room.me].cards.find(c=>c.purchase===key);
  if(!entry)return false;
  revealCard(entry);
  return true;
}
function revealCard(entry){
  const {name,effect}=cardDetails(room.game,entry);
  const action=Object.hasOwn(actionCards,entry.kind);
  modal('Tu nueva carta',`<article class="revealed-card" data-purchase="${esc(entry.purchase)}">
    <div class="card-illustration" data-kind="${action?entry.kind:'prestige'}" aria-hidden="true"></div>
    <div class="revealed-card-copy">
      <h3>${name}</h3><p>${effect}</p><p class="card-availability" role="status"></p>
      <div class="revealed-card-actions"><button data-local="keep-card" autofocus>Guardar para después</button>
        ${action?'<button class="primary" data-local="play-new-card" disabled>Jugar</button>':''}</div>
    </div>
  </article>`,{reveal:true});
  syncCardReveal();
  dialog.querySelector('[data-local=keep-card]').focus();
}
function syncCardReveal(){
  const panel=dialog.querySelector('.revealed-card');
  const g=room?.game;
  if(!dialog.open||!panel||!g)return;
  const entry=g.players[room.me].cards.find(c=>c.purchase===panel.dataset.purchase);
  const unavailable=entry?cardAvailability(g,room.me,entry):'La carta ya se jugó.';
  const status=panel.querySelector('.card-availability');
  const message=unavailable||'Puedes jugarla ahora.';
  if(status.textContent!==message)status.textContent=message;
  const play=panel.querySelector('[data-local=play-new-card]');
  if(play)play.disabled=!!unavailable;
}
function cardHandMarkup(g,seat){
  const cards=g.players[seat].cards;
  if(!cards.length)return '<p>Todavía no tienes cartas.</p>';
  return cards.map((entry,i)=>{
    const {name,effect}=cardDetails(g,entry);
    const action=Object.hasOwn(actionCards,entry.kind);
    const unavailable=cardAvailability(g,seat,entry);
    return `<div class="card-row"><div><b>${name}</b><p>${effect}</p>
      ${action&&unavailable?`<small>${unavailable}</small>`:''}</div>
      ${action?`<button data-card="${i}" ${unavailable?'disabled':''}>Jugar</button>`:''}</div>`;
  }).join('');
}
function syncCardHand(){
  const hand=dialog.open&&dialog.querySelector('[data-card-hand]');
  if(!hand||!room?.game)return;
  const updated=hand.cloneNode();
  updated.innerHTML=cardHandMarkup(room.game,room.me);
  if(updated.isEqualNode(hand))return;
  const hadFocus=hand.contains(document.activeElement);
  hand.replaceWith(updated);
  if(hadFocus)dialog.querySelector('[data-local=close]')?.focus();
}
async function dismissCardReveal(){
  const panel=dialog.querySelector('.revealed-card');
  if(!panel||panel.classList.contains('leaving'))return;
  panel.classList.add('leaving');
  await Promise.allSettled(panel.getAnimations().map(animation=>animation.finished));
  if(dialog.contains(panel))dialog.close();
  app.querySelector('[data-local=cards]')?.focus({preventScroll:true});
}
dialog.addEventListener('cancel',event=>{
  if(dialog.classList.contains('card-reveal')){
    event.preventDefault();
    void dismissCardReveal();
  }
});
dialog.addEventListener('close',()=>{
  if(!dialog.open&&dialog.classList.contains('card-reveal')){
    dialog.replaceChildren();
    dialog.classList.remove('card-reveal');
  }
});
const journalKey='mercado-journal-v1';
const achievements={
  firstWin:['Primer triunfo','Gana una partida.'],
  explorer:['Cartógrafo','Abre una ruta marítima y termina la partida.'],
  exporter:['Exportador','Completa dos embarques en una partida.'],
  builder:['Maestro de obra','Termina con tres bolsas construidas.'],
  merchant:['Corredor de Bruma','Comercia 15 unidades en una partida de Mercado.'],
  veteran:['Colonia veterana','Termina cinco partidas.']
};
function readJournal(){
  try{
    const saved=JSON.parse(localStorage.getItem(journalKey));
    if(Array.isArray(saved?.records)&&Array.isArray(saved?.earned))return saved;
  }catch{}
  return {records:[],earned:[],total:0};
}
function matchStats(g,p){
  const player=g.players[p];
  return {points:player.points,produced:player.stats?.produced,turns:player.stats?.turns,
    trades:player.volume,deliveries:player.deliveries,
    cities:Object.values(g.buildings).filter(b=>b.p===p&&b.level===2).length,
    fleets:Object.values(g.fleets??{}).filter(owner=>owner===p).length};
}
function recordResult({game:g,me,code}){
  if(!g||g.winner===null)return;
  const id=g.id??code+'-'+g.turn+'-'+g.map.tiles.map(t=>[t.x,t.y,t.g,t.n]).join('/');
  const journal=readJournal();
  if(journal.records.some(item=>item.id===id))return;
  const stats=matchStats(g,me);
  const win=g.winner===me,name=g.players[g.winner].name;
  journal.total=(journal.total??journal.records.length)+1;
  const earned={firstWin:win,explorer:stats.fleets>0,exporter:stats.deliveries>=2,builder:stats.cities>=3,merchant:!g.bank&&stats.trades>=15,veteran:journal.total>=5};
  journal.earned=[...new Set([...journal.earned,...Object.keys(earned).filter(k=>earned[k])])];
  journal.records=[{id,win,name,points:stats.points,round:g.round,format:g.format??'normal',classic:!!g.bank,date:Date.now()},...journal.records].slice(0,30);
  try{localStorage.setItem(journalKey,JSON.stringify(journal));}catch{}
}
function journalMarkup(){
  const {records,earned,total}=readJournal();
  const matches=records.length?`<ol class="match-records">${records.map(g=>`<li><b>${g.win?'Victoria':'Ganó '+esc(g.name)}</b><span>${g.points} de influencia · ronda ${g.round} · ${g.classic?'Reserva clásica':'Mercado'} · ${matchFormats[g.format]?.name??'Normal'}</span><time>${new Date(g.date).toLocaleDateString('es')}</time></li>`).join('')}</ol>`:'<p>Tus resultados aparecerán al terminar una partida.</p>';
  const count=total??records.length;
  return `<p>${count} ${count===1?'partida terminada':'partidas terminadas'} en este dispositivo</p>${matches}<h3>Logros</h3><ul class="achievement-list">${Object.entries(achievements).map(([key,[name,text]])=>`<li class="${earned.includes(key)?'earned':''}"><b>${name}</b><span>${earned.includes(key)?'Desbloqueado':'Pendiente'} · ${text}</span></li>`).join('')}</ul>`;
}
function resultMarkup(g){
  const stats=matchStats(g,room.me);
  const labels={points:'Influencia',produced:'Materiales producidos',turns:'Turnos completados',trades:'Unidades comerciadas',deliveries:'Embarques',cities:'Bolsas construidas',fleets:'Rutas marítimas'};
  return `<dl class="result-stats">${Object.entries(stats).filter(([,n])=>n!==undefined).map(([key,n])=>`<div><dt>${labels[key]}</dt><dd>${n}</dd></div>`).join('')}</dl>
    <h3>Clasificación final</h3><ol>${g.players.slice().sort((a,b)=>b.points-a.points).map(player=>`<li>${esc(player.name)} · ${player.points} de influencia</li>`).join('')}</ol>`;
}
function soundMarkup(){
  const settings=sound.settings();
  return `<div class="sound-prefs"><button data-local="sound-toggle" data-channel="music" aria-pressed="${settings.music}">Música ${settings.music?'activada':'desactivada'}</button>
    <button data-local="sound-toggle" data-channel="effects" aria-pressed="${settings.effects}">Efectos ${settings.effects?'activados':'desactivados'}</button></div>`;
}
function readProfile(){
  try{return JSON.parse(localStorage.getItem('mercado-profile'))??{};}catch{return {};}
}
function checkpoint(){
  const saved=localMode?localRequest('checkpoint'):null;
  return saved?.room.game?.winner===null?saved:null;
}
function home(){
  const profile=readProfile();
  const saved=checkpoint();
  const recent=recentSeat();
  return `<section class="landing"><div class="intro"><div class="eyebrow">LA COSTA DE BRUMA</div>
  <h1>El mapa produce.<br><em>El mercado responde.</em></h1>
  <p>Funda puestos, abre rutas y aprovecha los precios para ganar influencia. Cada compra y cada venta mueven el mercado.</p>
  ${recent?`<section class="saved-table"><div><b>Sala ${recent.code}</b><small>Tu asiento está guardado en este navegador.</small></div><button class="primary" data-local="resume-remote">Volver a la sala</button></section>`:''}
  ${saved?`<section class="saved-table"><div><b>Partida guardada</b><small>Ronda ${saved.room.game.round} · ${matchFormats[saved.room.game.format]?.name??'Normal'}</small></div><button class="primary" data-local="resume">Continuar partida</button></section>`:''}
  <form id="entry">
  <label>Tu nombre<input name="name" maxlength="22" placeholder="Invitado" autocomplete="nickname" value="${esc(profile.name??'')}"></label>
  <details class="room-options"><summary>Configurar mesa</summary><label>Plazas<select name="size"><option value="4">4 colonias</option><option value="3">3 colonias</option></select></label><label class="mode-choice"><input name="classic" type="checkbox"> Usar reglas de reserva clásica</label><div class="rules-options">${Object.entries(ruleLabels).map(([key,label])=>`<label><input name="${key}" type="checkbox" checked> ${label}</label>`).join('')}</div></details>
  <label>Duración<select name="format">${Object.entries(matchFormats).map(([key,item])=>`<option value="${key}" ${key==='normal'?'selected':''}>${item.name} · ${item.goal} de influencia</option>`).join('')}</select></label>
  <details class="room-options profile-options"><summary>Avatar y color</summary>
    <label>Avatar<select name="avatar">${Object.entries(avatars).map(([key,icon])=>`<option value="${key}" ${profile.avatar===key?'selected':''}>${icon} · ${({anchor:'Ancla',sun:'Sol',shell:'Concha',star:'Estrella',wave:'Ola',compass:'Brújula'})[key]}</option>`).join('')}</select></label>
    <label>Color<select name="color">${Object.entries(seatPalette).map(([key,item])=>`<option value="${key}" ${profile.color===key?'selected':''}>${item.name}</option>`).join('')}</select></label>
  </details>
  <label class="bot-level">Dificultad de rivales<select name="botLevel">${Object.entries(botLevels).map(([key,label])=>`<option value="${key}" ${key==='normal'?'selected':''}>${label}</option>`).join('')}</select></label>
  <div class="entry-buttons"><button name="mode" value="solo" class="primary">${saved?'Nueva partida':localMode?'Jugar en este dispositivo':'Jugar con bots'} <span>→</span></button>${localMode?'':'<button name="mode" value="host">Crear sala privada</button>'}</div>
  ${localMode?`<p>${invite&&staticDemo?'Abre el enlace original del anfitrión para entrar a la sala. ':''}${staticDemo
    ?'Aquí puedes jugar con bots. Para jugar con amigos, <a href="https://github.com/aleksarriola-max/mercado-bruma#salas-privadas-y-reconexión">abre una sala privada en un servidor de Mercado</a>.'
    :`<a href="${esc(new URL(invite?'?sala='+encodeURIComponent(invite):'./',base).href)}">Ir a las salas privadas</a>`}</p>`:''}
  <div class="join" ${localMode?'hidden':''}><label>Código de sala<input name="code" enterkeyhint="go" aria-describedby="join-error" maxlength="6" value="${esc(invite??'')}" placeholder="ABC123"></label><button name="mode" value="join">Unirme</button></div>
  ${localMode?'':'<div id="join-error" role="alert"></div>'}
  </form></div><div class="cover" aria-hidden="true"><div class="cover-light"></div><div class="harbor-caption"><i></i> La costa de Bruma</div></div></section>`;
}
function lobby(){
  return `<section class="lobby"><div class="eyebrow">SALA PRIVADA</div><h1>${room.code}</h1><p>Comparte el enlace con tus amigos. Los bots ocuparán los asientos libres.</p>
  <p>${matchFormats[room.rules.format]?.name??'Normal'} · ${matchFormats[room.rules.format]?.goal??10} de influencia</p>
  <p class="lobby-rules">${Object.entries(room.rules).filter(([key,enabled])=>enabled&&ruleLabels[key]).map(([key])=>ruleLabels[key]).join(" · ")||"Reglas clásicas de producción"}</p>
  <ul>${Array.from({length:room.size},(_,i)=>`<li style="--seat:${playerColor(room.seats[i],i)}"><i>${avatars[room.seats[i]?.avatar]??''}</i>${esc(room.seats[i]?.name??'Asiento libre')}${i===0?' <small>Anfitrión</small>':''}</li>`).join('')}</ul>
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
function activeFreightRoute(g){
  return g.winner===null?(g.freight.find(order=>order.route&&order.owner===null)?.route??g.nextFreightRoute):null;
}
function map(g){
  const freightRoute=activeFreightRoute(g);
  const setup=g.phase==='setupPost'||g.phase==='setupRoute';
  const type=setup?(g.phase==='setupPost'?'post':'route'):selected;
  const hand=g.players[room.me].hand;
  const affordable=setup||type==='route'&&g.free||cost[type]?.every((n,i)=>hand[i]>=n);
  const coastPath=[undefined,...(g.map.lanes??[]).map(lane=>lane.tile)].map(island=>shoreline({
    ...g.map,edges:g.map.edges.filter(edge=>island===undefined?edge.tiles.every(i=>!g.map.tiles[i].island):edge.tiles.includes(island))
  })).join('');
  const {plane,upright,left,top,width,height,depth}=mapCamera(g.map.vertices);
  const targets=g.active===room.me&&(g.phase==='audit'||card==='audit');
  const line=(e,style,extra='')=>`<line x1="${g.map.vertices[e.a].x}" y1="${g.map.vertices[e.a].y}" x2="${g.map.vertices[e.b].x}" y2="${g.map.vertices[e.b].y}" class="${style}" ${extra}/>`;
  const focus='tabindex="0" role="button"';
  const tiles=g.map.tiles.map((t,i)=>{
    const j=t.g<0?5:t.g;
    const blocked=i===g.auditor;
    const trigger=targets&&dragonDestination(g,i);
    const label=(t.g===-2?t.island+' · sin explorar':goods[t.g]??'Tierras yermas')+(t.n?' · '+t.n:'')
      +(freightRoute?.origin===i?' · Origen del contrato':'')+(blocked?' · producción bloqueada por el Dragón vigía':'')
      +(producedThisRoll(g,i)?' · produjo en esta tirada':'');
    const column=j%3,row=Math.floor(j/3);
    return `<g class="tile ${trigger?'target':''}" transform="translate(${t.x} ${t.y})" data-region="${i}" data-gather="${t.vs.some(v=>g.buildings[v]?.p===room.me)&&t.g>=0?t.g:''}" ${trigger?`data-tile="${i}" ${focus} aria-label="Auditar ${label}"`:`data-inspect ${focus} aria-label="${label}"`}>
    <g transform="scale(${t.island?39/55:1})" class="${t.g===-2?'fog-tile':''}"><polygon points="${landHex}" fill="${terrain[j]}"/>
    <g clip-path="url(#hex-clip)" class="terrain-art">
      <svg x="-49" y="-56" width="98" height="112" viewBox="${column*100+5} ${row*100+5} 90 90" preserveAspectRatio="none" overflow="hidden"><image href="${atlas}" x="0" y="0" width="300" height="200" preserveAspectRatio="none"/></svg>
      <rect x="-49" y="-56" width="98" height="112" fill="url(#terrain-light)"/>
    </g>
    <polygon class="terrain-rim" points="${landHex}"/></g>
    ${freightRoute?.origin===i?`<g transform="translate(-24 -18) ${upright}"><circle r="10" class="harbor-buoy"/><text y="4" class="port">O</text></g>`:''}
    <text x="0" y="-28" class="tile-crest">${t.g===-2?'?':j===5?'≈':glyph[j]}</text>
    ${t.n?`<g transform="translate(0 12) ${upright}"><circle r="14" class="chip"/><text y="4" class="number ${[6,8].includes(t.n)?'hot':''}">${t.n}</text><text y="10" class="pips">${'•'.repeat(6-Math.abs(t.n-7))}</text><g class="specialty-yield-marker" transform="translate(29 1)" aria-hidden="true"><circle r="13"/><text y="5">+1</text></g></g>`:''}
    ${blocked?`<g transform="translate(21 -19) ${upright}" class="auditor-piece" aria-hidden="true"><path d="M-14 0L0 -14 14 0 0 14Z" fill="#381f37" stroke="#fff1d2" stroke-width="2"/><text y="5" class="auditor" font-size="16">×</text></g>`:''}</g>`;
  }).join('');
  const ports=g.map.ports.filter(port=>port.g!==-2).map(({g:j,e:id})=>{
    const e=g.map.edges[id],a=g.map.vertices[e.a],b=g.map.vertices[e.b],t=g.map.tiles[e.tiles[0]],x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    const dx=x-t.x,dy=y-t.y;
    const px=x+dx*.72,py=y+dy*.72;
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    const destination=freightRoute?.port===id;
    const name=(j<0?'Puerto general':'Puerto de '+goods[j])+(destination?' · Destino del contrato':'');
    return `<g data-port="${id}" data-inspect ${focus} aria-label="${name}"><title>${name}</title><g transform="translate(${x} ${y}) rotate(${angle})" class="pier"><path d="M-3 -4H28V4H-3Z"/><path d="M3 -4V4m5-8v8m5-8v8m5-8v8m5-8v8"/></g><g transform="translate(${px} ${py}) ${upright}"><circle r="9.5" class="harbor-buoy"/><text y="4" class="port">${destination?'P':j<0?'⚓':glyph[j]}</text></g></g>`;
  }).join('');
  const roads=Object.entries(g.routes).map(([id,p])=>line(g.map.edges[id],'route',`style="--seat:${playerColor(g.players[p],p)}" data-route-id="${id}"`)).join('');
  const buildings=Object.entries(g.buildings).sort(([a],[b])=>{
    const va=g.map.vertices[a],vb=g.map.vertices[b];
    return camera===2?va.y-vb.y:va.y-vb.y+(camera===0?-.23:.23)*(va.x-vb.x);
  }).map(([id,b])=>{
    const {x,y}=g.map.vertices[id];
    const tall=b.level===2;
    return `<g transform="translate(${x} ${y}) ${upright}" class="building" data-building-id="${id}" style="--seat:${playerColor(g.players[b.p],b.p)}"><title>${esc(g.players[b.p].name)} · ${tall?'Bolsa':'Puesto'}</title>
      <ellipse class="piece-shadow" cx="1" cy="6" rx="13" ry="5"/>
      <g class="piece-body"><path class="piece-wall" d="${tall?'M-10 6V-7L0-11 11-6V5L1 11Z':'M-8 5V-4L0-8 8-4V4L0 9Z'}"/>
      <path class="piece-side" d="${tall?'M1 11V-2L11-6V5Z':'M0 9V0L8-4V4Z'}"/>
      <path class="piece-roof" d="${tall?'M-13-6 0-16 13-7 1 0Z':'M-10-4 0-12 10-4 0 1Z'}"/>
      <path class="piece-door" d="M-5 5v-5l3 1v6Z"/>${tall?'<path class="piece-spire" d="M0-15v-8l7 2-7 2"/>':''}</g></g>`;
  }).join('');
  const waterways=(g.map.lanes??[]).map((lane,id)=>{
    const {a,b}=g.map.edges[lane.port];
    const x=(g.map.vertices[a].x+g.map.vertices[b].x)/2,y=(g.map.vertices[a].y+g.map.vertices[b].y)/2;
    const to=g.map.vertices[lane.landing];
    const owner=g.fleets?.[id],open=type==='fleet'&&affordable&&g.moves.fleet.includes(id);
    const planned=preview?.type==='fleet'&&preview.at===id;
    const label=g.map.tiles[lane.tile].island;
    return `<g ${open?`data-place="${id}" data-type="fleet" ${focus} aria-label="Abrir ruta a ${label}"`:''}>
      <line class="naval-line ${planned?'naval-preview':''}" x1="${x}" y1="${y}" x2="${to.x}" y2="${to.y}" style="--fleet:${(owner!==undefined?playerColor(g.players[owner],owner):undefined)??(open?'#ffe596':'#aed5dc')}"/>
      ${open||owner!==undefined?`<g transform="translate(${(x+to.x)/2} ${(y+to.y)/2}) ${upright}"><circle r="12" class="harbor-buoy"/><text y="4" class="port">⚓</text></g>`:''}
      </g>`;
  }).join('');
  const moves=(affordable&&type!=='fleet'?g.moves[type]??[]:[]).map(id=>{
    if(type==='route'){
      const e=g.map.edges[id];
      const a=g.map.vertices[e.a],b=g.map.vertices[e.b];
      return `<g class="candidate-route ${preview?.at===id?'preview-site':''}" data-place="${id}" data-type="route" ${focus} aria-label="Construir ruta ${id+1}">${line(e,'candidate cand-route')}<circle cx="${(a.x+b.x)/2}" cy="${(a.y+b.y)/2}" r="13" class="route-touch"/></g>`;
    }
    const {x,y}=g.map.vertices[id];
    return `<circle class="candidate cand-vertex ${preview?.at===id?'preview-site':''}" cx="${x}" cy="${y}" r="8" data-place="${id}" data-crossing="${id}" data-type="${type}" ${focus} aria-label="Construir ${labels[type]} ${id+1} · ${siteProduction(g,id)||'Sin producción'}"/>`;
  }).join('');
  const ghost=preview&&preview.type!=='fleet'&&g.moves[preview.type]?.includes(preview.at)
    ?preview.type==='route'
      ?line(g.map.edges[preview.at],'planned-route')
      :`<path class="planned-building" transform="translate(${g.map.vertices[preview.at].x} ${g.map.vertices[preview.at].y}) ${upright}" d="${preview.type==='post'?'M-9 9V-2L0-10 9-2V9Z':'M-13 9V-4L0-13 13-4V9Z'}"/>`
    :'';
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
    ${waterways}${tiles}${ports}${roads}${buildings}${moves}${ghost}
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
  const sides=[1,2,3,4,5,6].filter(value=>value!==n&&value!==7-n);
  const faces=[n,7-n,sides[0],7-sides[0],sides[1],7-sides[1]];
  return `<span class="die die-shell" role="img" aria-label="Dado de ${n}"><span aria-hidden="true" class="die-cube">${faces.map((value,i)=>
    `<span class="die-face face-${i}">${dicePips[value].map(cell=>`<i style="grid-area:${Math.ceil(cell/3)}/${(cell-1)%3+1}"></i>`).join('')}</span>`).join('')}</span></span>`;
}

const buildInfo={route:'Extiende tu red.',post:'Produce 1 por terreno vecino · +1 influencia.',exchange:'Mejora un puesto · produce el doble · +1 influencia.',card:'Roba una carta de influencia.',fleet:'Controla el puerto de salida para explorar y fundar en otra isla.'};
function construction(g,p,build){
  return `<div class="build-list">${Object.entries(cost).filter(([kind])=>kind!=='fleet'||g.map.lanes?.length).map(([kind,recipe])=>{
    const free=kind==='route'&&g.free;
    const missing=free?[]:recipe.map((n,i)=>Math.max(0,n-p.hand[i]));
    const available=kind==='card'?g.deckCount:g.moves[kind].length;
    const chosen=selected===kind;
    const cardReady=kind==='card'&&!missing.some(Boolean);
    const plan=chosen&&build?recipeQuote(g,room.me,kind):null;
    const help=chosen&&build&&missing.some(Boolean)?`<div class="recipe-help">
      ${plan?.blocked.length?`<small>Ya vendiste ${plan.blocked.map(i=>goods[i]).join(', ')} esta ronda.</small>`:plan?`<small>${plan.total} M por lo que falta · tienes ${p.coins} M</small><button type="button" data-local="recipe-buy" ${p.coins<plan.total?'disabled':''}>Comprar faltantes</button>`:`<button type="button" data-local="barter" data-recipe="${kind}">Canjear con la reserva</button>`}
      <button type="button" data-local="offer" data-recipe="${kind}">Negociar</button>
    </div>`:'';
    const hint=missing.some(Boolean)?'Falta '+bundleText(missing):build&&!available?(kind==='card'?'Mazo agotado':'Sin ubicación disponible'):build?'Disponible':buildInfo[kind];
    return `<div class="recipe ${selected===kind?'chosen':''}"><div><b>${labels[kind]}</b><small aria-label="Coste ${free?'gratis':bundleText(recipe)}">${free?'Gratis · '+g.free+' restantes':recipe.map((n,i)=>n?`<span class="material ${p.hand[i]<n?'short':''}" title="${goods[i]}: tienes ${p.hand[i]} de ${n}">${glyph[i]} ${n}</span>`:'').join(' ')}</small><span class="recipe-hint">${hint}</span></div><button aria-label="${kind==='card'?'Comprar carta':'Construir '+labels[kind]}" data-pick="${kind}" ${!build||!available?'disabled':''}>${cardReady?'Comprar':chosen?'Cancelar':'Elegir'}</button>${help}</div>`;
  }).join('')}</div>`;
}
function reserve(g,build){
  return `<section class="panel reserve" id="trade-panel" tabindex="-1" aria-label="Reserva"><div class="panel-head"><h2>Reserva</h2></div>
    <div class="reserve-stock">${goods.map((name,i)=>`<div>
      <span class="good" aria-hidden="true" style="--good:${terrain[i]}">${glyph[i]}</span>
      <span>${name}<small>${g.bank[i]} en reserva</small></span><b aria-label="Tu tasa al entregar ${name}: ${g.rates[i]} por 1">${g.rates[i]}:1</b>
    </div>`).join('')}</div>
    <p>Entrega la cantidad indicada de un mismo material y recibe 1 de otro. Los puertos requieren un puesto o una bolsa en el muelle.</p>
    <p>${build?'Puedes canjear ahora, antes o después de construir.':g.winner!==null?'La partida terminó.':g.active===room.me?'Podrás canjear después de resolver la tirada.':'Podrás canjear en tu turno, después de resolver la tirada.'}</p>
    <button class="primary" data-local="barter" ${!build?'disabled':''}>Intercambiar</button></section>`;
}
function rulesGuide(g){
  const bank=g?.bank;
  const tableRules=g?bank
    ?'En tu turno, después de resolver la tirada, puedes canjear antes o después de construir. Entrega 4 unidades iguales por 1 de otro material de la reserva. Un puesto o una bolsa en un puerto general te da 3:1 y en uno especializado, 2:1 al entregar su material. Si una tirada no alcanza para todos los beneficiarios de un material, nadie lo recibe. Si hay un solo beneficiario, recibe lo que queda.'
    :'Compra y vende en el mercado. Cada unidad negociada mueve el precio. Puedes comprar o vender cada tipo de material en una ronda, en una sola dirección. Los puertos mejoran tu cotización.'
    :'En Mercado usas monedas para comprar y vender. En Reserva clásica cambias materiales con la reserva a una tasa de 4:1 o mejor si tienes un puerto.';
  return `<ol class="rules">
    <li>Coloca dos puestos y conecta una ruta a cada uno. El segundo puesto te da un material de cada región vecina que produce.</li>
    <li>Si sale el número de una región, cada puesto vecino cobra un material y cada bolsa cobra dos.</li>
    <li>${tableRules} También puedes enviar ofertas a otros jugadores.</li>
    <li>Las rutas abren nuevos cruces. Cada puesto vale 1 de influencia y cada bolsa vale 2. Cada distinción vale 2.</li>
    <li>Con un 7, quien tiene ocho materiales o más descarta la mitad, redondeando hacia abajo. Mueve al Dragón vigía para bloquear una región y, si puedes, toma un material de un rival vecino.</li>
    <li>Las cartas de acción se pueden jugar a partir de tu siguiente turno, tras resolver la tirada. Juega como máximo una por turno. El prestigio cuenta desde la compra y los objetivos secretos al completar la victoria.</li>
    ${g?.map.lanes?.length?'<li>Construye una nave desde el puerto de salida para explorar una isla. Después puedes fundar un puesto en el desembarcadero. Al mejorar un puesto, elige la especialización de su bolsa.</li>':''}
    ${g?.rules.contracts?'<li>Si tienes un puesto o bolsa en un puerto habilitado, puedes entregar la carga de un contrato para ganar monedas e influencia.</li>':''}
    <li>Ganas al reunir ${g?.goal??10} de influencia durante tu turno.</li>
  </ol>`;
}
function coach(g){
  if(!guide||g.winner!==null)return '';
  const mine=g.active===room.me;
  const discard=g.phase==='discard'&&g.discard[room.me];
  const [title,detail,target]=discard
    ?['Descarta materiales','Elige qué entregar. Conserva los materiales de tu próxima construcción.','[data-local=discard]']
    :g.phase==='discard'
    ?['Esperando descartes',mine?'Cuando terminen, elige dónde mover al Dragón vigía.':'El Dragón vigía se moverá cuando terminen los descartes.',null]
    :!mine&&g.phase.startsWith('setup')
    ?['Prepara tu turno','Busca cruces con materiales distintos. El segundo puesto te dará una unidad de cada región productiva vecina.','[data-inspect]']
    :!mine
    ?['Revisa tu producción','Toca los números del mapa para ver qué regiones producen. Las tiradas de tus rivales también pueden llenar tu almacén.','[data-inspect]']
    :g.phase==='setupPost'
    ?['Funda tu puesto','Mira los números y los materiales de los cruces. Tener varios materiales cerca te da más opciones. Colocar el puesto inicial es gratis.','[name=crossing]']
    :g.phase==='setupRoute'
    ?['Conecta tu puesto','Elige un tramo en el mapa o en la lista. Revisa el cruce al otro extremo y confirma tu ruta gratis.','[name=route-choice]']
    :g.phase==='roll'
    ?['Tira los dados','Mira qué regiones coinciden con el resultado y revisa qué llegó al almacén.','[data-act=roll]']
    :g.phase==='audit'||card==='audit'
    ?['Mueve al Dragón vigía','Elige una región en el mapa o en la lista para bloquear su producción.','[name=dragon-region]']
    :g.free&&g.moves.route.length
    ?['Tienes rutas gratuitas',`Te quedan ${g.free}. Construye antes de ceder el turno.`,'[data-pick=route]']
    :!selected&&g.shipments.some(Boolean)
    ?['Carga lista','Ya puedes embarcar. Revisa la carga y la recompensa antes de confirmar.','[data-act=ship]:enabled']
    :selected==='card'
    ?['Consigue una carta','Cuesta 1 grano, 1 fibra y 1 metal. Solo tú verás la carta. Las acciones se habilitan desde tu próximo turno.','.recipe.chosen button']
    :selected
    ?['Prepara tu construcción',`Revisa la receta. Si te faltan materiales, ${g.bank?'busca un intercambio o negocia':'consulta el precio de comprarlos o negocia'}. Cuando puedas pagar, elige un lugar y confirma.`,'[data-place],.recipe.chosen button']
    :['Elige qué construir','Abre una receta para revisar su coste. Si te falta material, usa el acceso a la reserva o al mercado junto a los dados.','[data-pick]:enabled'];
  const previewTarget=preview?'[data-local=placement-confirm]':target;
  return `<section class="turn-guide" aria-label="Guía de partida">
    <div><b>${title}</b><p>${detail}</p></div>
    ${previewTarget?'<button data-local="guide-focus" data-target="'+previewTarget+'">Ir a la jugada</button>':''}
    <button class="quiet" data-local="guide-toggle">Ocultar guía</button>
  </section>`;
}
function freightEndpoints(g,route){
  const tile=g.map.tiles[route.origin];
  return `O · Región de ${goods[tile.g]} (${tile.n}) → P · Puerto general`;
}
function freightCard(g,p,order,index){
  const island=order.destination===undefined?null:g.map.tiles[order.destination].island;
  const missing=bundleText(order.cargo.map((amount,i)=>Math.max(0,amount-p.hand[i])));
  const ready=g.shipments[index];
  const reward=shipmentReward(g,room.me,order);
  const route=order.route;
  const routeRequirement={
    origin:'Funda un puesto o bolsa junto a la región de origen (O)',
    port:'Funda un puesto o bolsa en el puerto señalado (P)',
    route:'Conecta el origen y el puerto con tus propios tramos'
  }[g.shipmentRoute?.[index]];
  const requirements=[];
  if(g.winner===null&&order.owner===null){
    if(p.deliveries>=2)requirements.push('Límite de entregas alcanzado');
    else{
      if(routeRequirement)requirements.push(routeRequirement);
      if(!route&&g.shipmentAccess?.[index]===false)requirements.push(island?'Necesitas tu ruta marítima y un puesto o bolsa en el muelle':'Necesitas un puerto general o de '+goods[order.g]);
      if(missing)requirements.push('Falta '+missing);
      if(!requirements.length&&!ready&&g.shipmentAccess?.[index])requirements.push('Embarca en tu fase de construcción');
    }
  }
  return `<article><span class="good" style="--good:${terrain[order.g]}">${glyph[order.g]}</span>
    <div><b>${goods[order.g]}</b><small>${bundleText(order.cargo)} · ${order.owner===null?`Tu recompensa · ${reward} M + 1 influencia`:'Entregado'}</small>
      ${island?`<small>${island}</small>`:''}
      ${route?`<small>${freightEndpoints(g,route)}</small>`:''}</div>
    ${order.owner===null?`<button data-act="ship" data-at="${index}" ${ready?'':'disabled'}>Embarcar</button>`:`<span class="delivered">Enviado por ${esc(g.players[order.owner].name)}</span>`}
    ${requirements.length?`<ul class="freight-requirements">${requirements.map(text=>`<li>${text}</li>`).join('')}</ul>`:''}
  </article>`;
}

function dragonDestination(g,region){
  return Number.isInteger(region)&&region!==g.auditor&&g.map.tiles[region]&&g.map.tiles[region].g!==-2;
}
function dragonDestinationHelp(g,region){
  if(!dragonDestination(g,region))return '';
  const colonies=g.targets[region]?.length??0;
  if(colonies>1)return 'Al continuar, podrás elegir de qué colonia tomar un material al azar.';
  if(colonies===1)return 'Al mover al dragón, recibirás un material al azar de la colonia elegible.';
  return 'El dragón custodiará la región. Aquí no hay colonias de las que tomar materiales.';
}
function dragonPicker(g){
  const regions=g.map.tiles.flatMap((tile,index)=>{
    if(!dragonDestination(g,index))return [];
    const name=goods[tile.g]??'Tierras yermas';
    const label=tile.n?`${name} con ${tile.n}`:name;
    return [`<option value="${index}" ${dragonRegion===index?'selected':''}>Región ${index+1} · ${label}</option>`];
  });
  if(!regions.length)return '';
  return `<form id="dragon-destination" class="dragon-destination">
    <label>Destino del Dragón vigía<select name="dragon-region" required>
      <option value="">Elige una región</option>${regions.join('')}
    </select></label>
    <button type="submit" class="primary" data-local="dragon-submit" ${!dragonDestination(g,dragonRegion)?'disabled':''}>Mover dragón</button>
    <p data-dragon-help role="status">${dragonDestinationHelp(g,dragonRegion)}</p>
  </form>`;
}
function game(g){
  const diceTotal=g.lastDice.reduce((sum,die)=>sum+die,0);
  const receipt=rollReceipt?.id===g.id&&rollReceipt?.seat===room.me&&rollReceipt?.turn===g.turn&&rollReceipt?.serial===g.rollSerial
    ?rollReceipt.text:'';
  const me=room.me,p=g.players[me],active=g.active===me,build=active&&g.phase==='build';
  const owner=g.players[g.active];
  const guarded=g.map.tiles[g.auditor];
  const guardLocation=guarded?(goods[guarded.g]??guarded.island??'Tierras yermas')+
    (guarded.n?' · '+guarded.n:''):'';
  const inventory=`<section class="inventory-dock" aria-label="Tu almacén"><span class="dock-title">Tu almacén</span><div class="inventory" data-inventory>${p.hand.slice(0,g.bank?5:6).map((n,i)=>`<div data-cargo="${i}" aria-label="${n} ${goods[i]??'monedas'}"><span class="good" style="--good:${terrain[i]??'#e0b955'}" aria-hidden="true">${glyph[i]}</span><b>${n}</b><small>${goods[i]??'Monedas'}</small></div>`).join('')}</div></section>`;
  const canPreview=preview&&active&&g.moves[preview.type]?.includes(preview.at);
  const placingPost=active&&(g.phase==='setupPost'||(build&&selected==='post'&&cost.post.every((n,i)=>p.hand[i]>=n)));
  const crossingPicker=placingPost&&g.moves.post.length?`<label class="crossing-picker">Elegir cruce por lista
    <select name="crossing"><option value="">Ver cruces disponibles</option>
    ${g.moves.post.map(id=>`<option value="${id}" ${preview?.at===id?'selected':''}>Cruce ${id+1} · ${siteProduction(g,id)||'Sin producción'}</option>`).join('')}
    </select></label>`:'';
  const routePicker=active&&g.phase==='setupRoute'&&g.moves.route.length?`<label class="crossing-picker">Elegir tramo por lista
    <select name="route-choice"><option value="">Ver tramos disponibles</option>
    ${g.moves.route.map(id=>{
      const {a,b}=g.map.edges[id];
      const destination=a===g.anchor?b:a;
      return `<option value="${id}" ${preview?.type==='route'&&preview.at===id?'selected':''}>Tramo ${id+1} · Cruce ${destination+1} · ${siteProduction(g,destination)||'Sin producción'}</option>`;
    }).join('')}
    </select></label>`:'';
  const freePlacement=g.phase!=='build'||preview?.type==='route'&&g.free;
  const chooseSpecialty=canPreview&&preview.type==='exchange'&&g.harvest;
  const specialty=chooseSpecialty?specializations[preview.specialty]:null;
  const specialtyPicker=chooseSpecialty?`<div class="specialty-picker"><label for="placement-specialty">Especialización</label>
    <select id="placement-specialty" name="specialty" aria-describedby="specialty-benefit"><option value="">Elige una ventaja</option>${Object.entries(specializations).map(([key,entry])=>`<option value="${key}" ${preview.specialty===key?'selected':''}>${entry.name}</option>`).join('')}</select>
    <small id="specialty-benefit" aria-live="polite">${specialtyBenefit(g,me,preview)}</small></div>`:'';
  const openingCoverage=canPreview&&g.phase==='setupPost'?startingPostCoverage(g,me,preview.at):'';
  const portPreview=canPreview?previewPort(g,me,preview):'';
  const placementDescription=[openingCoverage?'opening-coverage':'',portPreview?'placement-port':''].filter(Boolean).join(' ');
  const confirmation=canPreview?`<div class="placement-review"><div><b>${labels[preview.type]}${preview.type==='fleet'?' · '+g.map.tiles[g.map.lanes[preview.at].tile].island:''}</b><span>${freePlacement?'Colocación gratis':bundleText(cost[preview.type])} · ${buildInfo[preview.type]}</span>
    ${['post','exchange'].includes(preview.type)?`<small>${siteProduction(g,preview.at)}</small>`:''}
    ${openingCoverage?`<small id="opening-coverage">${openingCoverage}</small>`:''}
    ${portPreview?`<small id="placement-port" ${chooseSpecialty?'aria-live="polite"':''}>${portPreview}</small>`:''}</div>${specialtyPicker}<button data-local="placement-cancel">Cancelar</button><button class="primary" data-local="placement-confirm" ${placementDescription?`aria-describedby="${placementDescription}"`:''} ${chooseSpecialty&&!specialty?'disabled':''}>Confirmar</button></div>`:'';
  const freeRoute=selected==='route'&&g.free;
  const missing=freeRoute?[]:cost[selected]?.map((n,i)=>Math.max(0,n-p.hand[i]))??[];
  let buildMessage='Comercia, construye o cede el turno.';
  if(card==='audit')buildMessage='Selecciona una región para auditar.';
  else if(missing.some(Boolean))buildMessage='Consigue '+bundleText(missing)+(selected==='card'?' para comprar una carta.':' para construir.');
  else if(selected==='card')buildMessage='Confirma la compra desde Construcción.';
  else if(selected)buildMessage=`Elige dónde construir. Coste: ${freeRoute?'gratis':bundleText(cost[selected])}.`;
  const message=g.winner!==null?`${g.players[g.winner].name} ganó con ${g.players[g.winner].points} de influencia.${g.goals?.length?' Reveló '+g.goals.join(' y ')+'.':''}`:g.phase==='discard'?(g.discard[me]?`Descarta ${g.discard[me]} mercancías.`:'Esperando los descartes de las otras colonias.'):!active?`Turno de ${owner.name}`:({
    setupPost:'Selecciona un cruce para fundar tu puesto.',
    setupRoute:'Selecciona un tramo junto a tu puesto.',
    roll:'Tira los dados para iniciar la producción.',
    build:buildMessage,
    audit:'Selecciona una región para mover al Dragón vigía.'
  }[g.phase]);
  const ownedSpecialties=Object.values(g.buildings).flatMap(b=>b.p===me&&b.specialty?[specializations[b.specialty]?.name]:[]);
  const event=seasonAt(g);
  const announced=seasonAt(g,g.round+1);
  const tideWarning=event||announced?`<section class="season-report" aria-label="Eventos de temporada">${[event,announced].filter(Boolean).map(id=>`<div><small>${id===event?'Esta ronda':'Próxima ronda'}</small><b>${seasons[id].name}</b><span>${seasons[id].effect}</span></div>`).join('')}</section>`:'';
  const marketBulletin=g.marketNews?.length?`<p class="market-bulletin">${g.marketNews.map(m=>`${goods[m.g]} ${m.delta>0?'↑':'↓'} · cosecha ${m.supply}, pedidos ${m.demand}`).join(' · ')}</p>`:'';
  const incoming=g.offers.filter(o=>o.to===me);
  const outgoing=g.offers.filter(o=>o.from===me);
  return `<div class="table">
  <div class="table-heading"><div><div class="eyebrow">${g.bank?'RESERVA CLÁSICA':localMode?'MESA LOCAL':'MESA '+room.code}</div><h1>La costa de Bruma</h1></div><div class="round"><span>${matchFormats[g.format]?.name??'Normal'} · RONDA</span><b>${String(g.round).padStart(2,'0')}</b></div></div>
  <div class="seats" style="--players:${g.players.length}">${g.players.map((p,i)=>`<div class="seat ${g.active===i?'current':''}" style="--seat:${playerColor(p,i)}"><i aria-hidden="true">${avatars[p.avatar]??''}</i><div><b>${esc(p.name)}${i===me?' <small>Tú</small>':''}</b><span>${p.count} mercancías · ${p.cardCount} ${p.cardCount===1?'carta':'cartas'}${g.bank?'':' · '+p.coins+' M'}${p.bot?' · '+(botProfiles[p.role]?.label??'Bot'):''}</span></div><strong title="Influencia">${p.points}<small>/${g.goal??10}</small></strong></div>`).join('')}</div>
  ${g.winner!==null?`<section class="victory" role="status"><span>✦</span><strong>${esc(g.players[g.winner].name)} gana la mesa</strong><button data-local="results">Ver estadísticas</button><button data-local="new-game">Nueva partida</button></section>`:''}
  ${incoming.length?`<section class="panel offers incoming-offers" aria-label="Ofertas recibidas"><h2>Ofertas recibidas</h2>${incoming.map(o=>`<div><b>${esc(g.players[o.from].name)}</b> ofrece ${bundleText(o.give)} por ${bundleText(o.get)}.${g.players[o.from].bot?' Responde antes de que el rival siga con su turno.':''} <button data-act="accept" data-offer="${o.id}">Aceptar</button> <button data-act="decline" data-offer="${o.id}">Rechazar</button> <button data-local="counter" data-offer="${o.id}">Contraoferta</button></div>`).join('')}</section>`:''}
  ${tideWarning}
  ${coach(g)}
  <div class="columns"><section class="board-pane"><div class="board-bottom"><span id="turn-status" tabindex="-1" role="status" aria-live="polite"${g.lastDice.length?' aria-describedby="turn-dice"':''}>${esc(message)}${receipt?` <strong class="production-receipt">${esc(receipt)}</strong>`:''}</span><div class="actions">${g.lastDice.length?`<div id="turn-dice" class="dice-tray" role="group" aria-label="Tirada de ${diceTotal}">${g.lastDice.map(die).join('')}<strong class="dice-total" aria-hidden="true">Total ${diceTotal}</strong></div>`:''}${active&&g.phase==='roll'?'<button class="primary" data-act="roll">Tirar dados</button>':''}${build?`<button data-local="jump-trade">${g.bank?'Ir a la reserva':'Ir al mercado'}</button><button data-local="jump-build">Construir</button><button class="primary" data-act="end">Ceder turno</button>`:''}${g.phase==='discard'&&g.discard[me]?'<button data-local="discard">Descartar</button>':''}</div></div>
    <div class="board-top"><span>${phases[g.phase]}</span><div class="camera-tools"><span id="clock"></span><div class="camera-orbit" hidden>
    <button type="button" data-local="orbit-left" aria-label="Girar el mapa a la izquierda">←</button>
    <button type="button" data-local="orbit-right" aria-label="Girar el mapa a la derecha">→</button>
    <button type="button" data-local="map-in" aria-label="Acercar el mapa">+</button>
    <button type="button" data-local="map-out" aria-label="Alejar el mapa">−</button>
    <button type="button" data-local="map-reset" aria-label="Restablecer la cámara">Inicio</button>
    </div><button type="button" data-local="camera" aria-label="Cambiar ángulo del mapa">${['Oeste','Este','Vista aérea'][camera]}</button>
    ${sceneUnavailable?'':'<button type="button" data-local="map-style">Mapa 3D</button>'}</div></div>
    ${guardLocation?`<p class="dragon-guard-status"><b aria-hidden="true">×</b> Producción bloqueada · ${esc(guardLocation)}</p>`:''}
    ${active&&(g.phase==='audit'||card==='audit')?dragonPicker(g):''}
    <div class="island-stage"><div class="island-markers"></div>${map(g)}</div><div id="map-tip" class="map-tip" role="status" hidden></div>${crossingPicker}${routePicker}${confirmation}${inventory}</section>
  <aside class="side">${g.bank?reserve(g,build):`<section class="panel market" id="trade-panel" tabindex="-1" aria-label="Mercado"><div class="panel-head"><h2>Mercado</h2><span class="live">● EN VIVO</span></div><div class="quotes">${goods.map((name,i)=>`<div class="quote" data-quote="${i}" style="--good:${terrain[i]}"><span class="good" style="--good:${terrain[i]}">${glyph[i]}</span><div><b>${name}</b><small class="quote-value">${g.prices[i]} M por unidad${priceMove(g.history[i])}</small></div>${spark(g.history[i])}<div class="quote-actions"><button data-act="sell" data-g="${i}" ${!build||!p.hand[i]||p.flow[i]===1?'disabled':''} aria-label="Vender ${name} por ${g.quotes[i].sell}">− ${g.quotes[i].sell}</button><button data-act="buy" data-g="${i}" ${!build||p.coins<g.quotes[i].buy||p.flow[i]===-1?'disabled':''} aria-label="Comprar ${name} por ${g.quotes[i].buy}">+ ${g.quotes[i].buy}</button></div></div>`).join('')}</div><div class="market-foot">− Vender <span>+ Comprar</span></div>${marketBulletin}</section>`}
  <section class="panel hand" tabindex="-1" aria-label="Construcción"><h2 class="construction-header">Construcción</h2>${construction(g,p,build)}${ownedSpecialties.length?`<p class="owned-specialties">Tus bolsas: ${ownedSpecialties.join(', ')}</p>`:''}<div class="extras"><button class="quiet" data-local="cards">Cartas · ${p.cardCount}</button><button class="quiet" data-local="offer" ${g.phase!=='build'?'disabled':''}>Negociar ↔</button></div></section></aside></div>
  ${g.freight.length?`<section class="panel freight"><div class="panel-head"><h2>Contratos de embarque</h2><span>${p.deliveries}/2 entregas</span></div><p>Los contratos costeros ordinarios salen de un puerto general o del producto principal. Para conectar O y P necesitas un edificio en cada extremo y tramos propios entre ambos. Los insulares requieren tu ruta marítima y un puesto en su muelle. Cada envío suma 1 de influencia.</p>${g.nextFreightRoute?`<p>Próxima ronda · ${freightEndpoints(g,g.nextFreightRoute)}</p>`:''}<div class="freight-list">${g.freight.map((order,index)=>freightCard(g,p,order,index)).join('')}</div></section>`:''}

  ${outgoing.length?`<section class="panel offers"><h2>Ofertas enviadas</h2>${outgoing.map(o=>`<div>Para <b>${esc(g.players[o.to].name)}</b> · ${bundleText(o.give)} por ${bundleText(o.get)}. <button data-act="cancel" data-offer="${o.id}">Retirar</button></div>`).join('')}</section>`:''}
  <section class="below"><div><h2>Distinciones</h2><p>Red comercial · ${p.network} de ${Math.max(5,...g.players.map(o=>o.network))} tramos <b>${g.awards.network===null?'Sin titular':esc(g.players[g.awards.network].name)}</b></p><p>${g.bank?'Auditorías · '+g.audits[me]+' jugadas':'Dominio del mercado · '+p.volume+' de '+Math.max(15,...g.players.map(o=>o.volume))+' unidades'} <b>${g.awards.market===null?'Sin titular':esc(g.players[g.awards.market].name)}</b></p></div><div><h2>Registro de mesa</h2>${g.log.slice(-4).reverse().map(n=>'<p>'+esc(n)+'</p>').join('')}</div></section>
  </div>`;
}
function clock(){
  const el=$('#clock');
  if(el)el.textContent=localMode?'':room.game.phase==='finished'?'':Math.max(0,Math.ceil((room.deadline-Date.now())/1000))+' s';
}
function render(change){
  $('#share').hidden=!room||localMode;$('#leave').hidden=!session;
  $('#leave').textContent=localMode?'Guardar y salir':'Salir';
  showConnection(connectionLost);
  const focused=document.activeElement;
  const control=app.contains(focused)&&focused?.closest('.board-pane,.turn-guide')?focused.dataset:null;
  const focusedPicker=control&&focused.matches('select[name=crossing],select[name=route-choice],select[name=specialty],select[name=dragon-region]')?focused.name:null;
  const selector=focused?.dataset.place!==undefined?`[data-type="${focused.dataset.type}"][data-place="${focused.dataset.place}"]`:null;
  app.innerHTML=room?.game?game(room.game):room?lobby():home();
  const dragonLandingDelay=drawIsland(change);
  syncMapPreviews();
  if(selector)activeMapTarget(selector)?.focus();
  else if(focused?.id==='turn-status'&&!dialog.open)$('#turn-status')?.focus({preventScroll:true});
  else if(control&&!dialog.open){
    const {act:turnControl,local:tool}=control;
    const sameControl=turnControl?app.querySelector(`[data-act="${turnControl}"]:enabled`)
      :tool?app.querySelector(`[data-local="${tool}"]:enabled`):null;
    const samePicker=focusedPicker?app.querySelector(`select[name="${focusedPicker}"]:enabled`):null;
    const rollStatus=turnControl==='roll'&&change?.rolled?$('#turn-status'):null;
    (sameControl??samePicker??rollStatus)?.focus({preventScroll:true});
  }
  clock();
  return dragonLandingDelay;
}
const inputBundle=(prefix,values=[])=>[...goods,...(room?.game?.bank?[]:['Monedas'])].map((g,i)=>`<label>${g}<input name="${prefix}${i}" type="number" min="0" max="99" required value="${values[i]??0}"></label>`).join('');
const selectGoods=(name,bank)=>`<select name="${name}" required><option value="">Elige un material</option>${goods.map((g,i)=>`<option value="${i}">${g}${bank?' · quedan '+bank[i]:''}</option>`).join('')}</select>`;
const getBundle=(data,prefix)=>glyph.map((_,i)=>Number(data.get(prefix+i)));
function updateBarterForm(form,refreshing=false){
  const {give,get}=form.elements;
  const {bank,rates,players}=room.game;
  const hand=players[room.me].hand;
  const recipe=cost[form.dataset.recipe];
  let notice='';
  for(const option of give.options){
    if(option.value==='')continue;
    const i=Number(option.value),rate=rates[i];
    option.disabled=hand[i]<rate||!bank.some((units,j)=>i!==j&&units>0);
    const label=`${rate} ${goods[i]} · tienes ${hand[i]}${recipe&&hand[i]-rate<recipe[i]?' · faltará para la construcción':''}`;
    if(option.textContent!==label)option.textContent=label;
  }
  if(give.selectedOptions[0]?.disabled){
    give.value='';
    notice='Ya no puedes entregar ese material. Elige otro.';
  }
  for(const option of get.options){
    if(option.value==='')continue;
    const i=Number(option.value),stock=bank[i];
    option.disabled=option.value===give.value||stock===0;
    const label=`${goods[i]} · ${stock?'quedan '+stock:'agotado'}`;
    if(option.textContent!==label)option.textContent=label;
  }
  if(get.selectedOptions[0]?.disabled){
    if(!bank[get.value])notice=`Ya no queda ${goods[get.value].toLowerCase()} en la reserva. Elige otro material.`;
    get.value='';
  }
  const status=form.querySelector('[role=status]');
  if((notice||!refreshing)&&notice!==status.textContent)status.textContent=notice;
  const confirm=form.querySelector('button[type=submit]');
  confirm.disabled=!form.checkValidity();
  confirm.textContent=confirm.disabled?'Confirmar intercambio':
    `Cambiar ${rates[give.value]} de ${goods[give.value]} por 1 de ${goods[get.value]}`;
}
function updateCardForm(form){
  const {first,second}=form.elements;
  const stock=room.game.bank;
  if(second&&stock){
    for(const [select,other] of [[first,second],[second,first]]){
      for(const option of select.options){
        option.disabled=option.value!==''&&stock[Number(option.value)]<=Number(option.value===other.value);
      }
      if(select.selectedOptions[0]?.disabled)select.value='';
    }
  }
  form.querySelector('button[type=submit]').disabled=!form.checkValidity();
}
async function playDevelopmentCard(entry){
  const g=room?.game;
  if(!entry||!g)return;
  const unavailable=cardAvailability(g,room.me,entry);
  if(unavailable)return tell(unavailable);
  const {kind}=entry;
  if(kind==='roads'){
    if(await action({type:'play',kind}))dialog.close();
    return;
  }
  if(kind==='audit'){
    dialog.close();selected='';preview=null;card='audit';render();
    app.querySelector('[name=dragon-region]')?.focus();
    return;
  }
  const two=kind==='windfall',stock=two?g.bank:null;
  modal(actionCards[kind].name,`<form id="card-form"><p>${actionCards[kind].effect}</p>
    <label>${two?'Primer material':'Material que quieres recibir'} ${selectGoods('first',stock)}</label>
    ${two?`<label>Segundo material ${selectGoods('second',stock)}</label>`:''}
    <button type="submit" class="primary" disabled>Jugar carta</button></form>`);
  updateCardForm(dialog.querySelector('#card-form'));
}
function openOffer(original,wanted){
  const g=room.game;
  const targets=g.players.flatMap((p,i)=>i!==room.me&&(g.active===room.me||i===g.active)?[`<option value="${i}" ${original?.from===i?'selected':''}>${esc(p.name)}</option>`]:[]);
  modal('Negociar',`<form id="offer-form">${original?'<input type="hidden" name="counter" value="'+original.id+'">':''}<label>Enviar a<select name="target">${targets.join('')}</select></label><div class="trade-fields"><fieldset><legend>Ofreces</legend>${inputBundle('give',original?.get)}</fieldset><fieldset><legend>Pides</legend>${inputBundle('get',original?.give??wanted)}</fieldset></div><button class="primary">Enviar oferta</button></form>`);
}
async function share(){
  const url=new URL(base);url.searchParams.set('sala',room.code);
  try{await navigator.clipboard.writeText(url.href);tell('Enlace copiado.');}
  catch{modal('Invitar a la mesa',`<label>Enlace de invitación<input readonly value="${esc(url.href)}" onclick="this.select()"></label>`);}
}
document.addEventListener('change',event=>{
  const {name,value}=event.target;
  if(name!=='crossing'&&name!=='route-choice')return;
  const type=name==='crossing'?'post':'route';
  const at=Number(value);
  const game=room?.game;
  if(!game||game.active!==room.me)return;
  if(value===''){
    preview=null;
    render();
    app.querySelector(`[name="${name}"]`)?.focus();
    return;
  }
  if(!game.moves[type]?.includes(at))return;
  preview={type,at,fromList:name};
  render();
  app.querySelector('[data-local=placement-confirm]')?.focus();
});
document.addEventListener('input',event=>{
  if(event.target.name==='specialty'&&preview?.type==='exchange'){
    const choice=specializations[event.target.value];
    preview.specialty=choice?event.target.value:undefined;
    $('#specialty-benefit').textContent=specialtyBenefit(room.game,room.me,preview);
    syncMapPreviews();
    const marketPreview=$('#placement-port');
    if(marketPreview){
      const prices=previewPort(room.game,room.me,preview);
      if(marketPreview.innerHTML!==prices)marketPreview.innerHTML=prices;
    }
    $('[data-local=placement-confirm]').disabled=!choice;
  }
  const form=event.target.closest('form');
  if(form?.id==='entry'&&event.target.name==='code'){
    const joinError=form.querySelector('#join-error');
    if(joinError)joinError.textContent='';
  }
  if(form?.id==='dragon-destination')updateDragonRegion(event.target);
  if(form?.id==='barter-form')updateBarterForm(form);
  if(form?.id==='card-form')updateCardForm(form);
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
let replacement;
async function startMatch(mode,body){
  if(pending)return;
  const previous=mode==='join'&&savedSeat(body.code.toUpperCase());
  if(previous)return resumeRemote(previous);
  pending=true;
  try{
    const data=await request(mode==='join'?'join':'create',body);
    if(mode==='solo')setGuide(guide);
    localStorage.setItem('mercado-profile',JSON.stringify({name:body.name,color:body.color,avatar:body.avatar}));
    useSeat(data);
  }catch(error){
    const joinError=mode==='join'&&$('#join-error');
    if(joinError)joinError.textContent=error.status?error.message:'No se pudo conectar con el servidor de la sala. Inténtalo de nuevo.';
    else tell(error.message);
  }finally{pending=false;}
}
function useSeat(data){
  session={code:data.room.code,token:data.token};
  localStorage.setItem(storage,JSON.stringify(session));
  if(!localMode){
    localStorage.setItem(seatKey(session.code),JSON.stringify(session));
    localStorage.setItem(recentRoomKey,session.code);
  }
  showConnection(false);
  receive(data.room);
}
async function resumeRemote(seat){
  if(!seat||pending)return;
  pending=true;
  try{
    const next=await request('room/'+seat.code,undefined,seat);
    useSeat({token:seat.token,room:next});
  }catch(e){
    if(e.status===401){
      forgetSeat(seat);
      render();
    }
    tell(e.status?e.message:'No se pudo conectar con la sala. Tu asiento se conserva.');
  }finally{pending=false;}
}
function forgetSeat(seat){
  if(localMode)return;
  const known=savedSeat(seat.code);
  if(known?.token===seat.token)localStorage.removeItem(seatKey(seat.code));
  if(localStorage.getItem(recentRoomKey)===seat.code&&!savedSeat(seat.code))localStorage.removeItem(recentRoomKey);
}
function updateDragonRegion(select){
  dragonRegion=select.value===''?null:Number(select.value);
  select.form.querySelector('button[type=submit]').disabled=dragonRegion===null;
  select.form.querySelector('[data-dragon-help]').textContent=dragonDestinationHelp(room.game,dragonRegion);
  syncMapPreviews();
}
async function moveDragonTo(t){
  const g=room?.game;
  if(!g||g.active!==room.me||g.winner!==null||(g.phase!=='audit'&&card!=='audit')||!dragonDestination(g,t))return;
  const picker=app.querySelector('[name=dragon-region]');
  if(picker&&picker.value!==String(t)){
    picker.value=String(t);
    updateDragonRegion(picker);
  }
  const target=g.targets[t];
  const choose=async victim=>{
    if(await action(card==='audit'?{type:'play',kind:'audit',t,victim}:{type:'move',t,victim})){
      card='';
      render();
      dialog.close();
      (app.querySelector('[data-local=jump-trade]')??$('#turn-status'))?.focus();
    }
  };
  if(target.length<2)return choose(target[0]);
  const options=target.map(i=>`<button data-victim="${i}">${esc(g.players[i].name)}</button>`).join(' ');
  modal('Elige una colonia',`<p>El Dragón vigía custodiará esta región. Recibirás un material al azar de la colonia que elijas.</p><div class="dragon-choices" data-dragon-choice>${options}</div>`);
  const choices=dialog.querySelectorAll('[data-victim]');
  choices.forEach(button=>button.onclick=()=>choose(Number(button.dataset.victim)));
  choices[0].focus();
}
document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(pending)return;
  const f=e.target,d=new FormData(f);
  if(f.id==='entry'){
    const joinError=f.querySelector('#join-error');
    if(joinError)joinError.textContent='';
    const mode=e.submitter?.value??'solo';
    const profile={name:d.get('name'),color:d.get('color'),avatar:d.get('avatar')};
    const body={...profile,code:d.get('code').trim(),solo:mode==='solo',size:Number(d.get('size')),
      settings:{...Object.fromEntries([...Object.keys(ruleLabels),'classic'].map(key=>[key,d.has(key)])),botLevel:d.get('botLevel'),format:d.get('format')}};
    if(mode==='solo'&&checkpoint()){
      replacement=body;
      modal('Empezar otra partida','<p>La partida guardada se reemplazará al empezar una nueva.</p><button class="primary" data-local="replace-save">Empezar nueva partida</button>');
      return;
    }
    return startMatch(mode,body);
  }
  if(f.id==='dragon-destination'){
    const region=d.get('dragon-region');
    if(region)return moveDragonTo(Number(region));
    return;
  }
  let a;
  if(f.id==='offer-form')a={type:'offer',to:Number(d.get('target')),give:getBundle(d,'give'),get:getBundle(d,'get'),counter:d.get('counter')??undefined};
  if(f.id==='barter-form'){
    const give=Number(d.get('give')),get=Number(d.get('get'));
    if(give===get){tell('Elige dos materiales distintos.');return;}
    a={type:'barter',give,get};
  }
  if(f.id==='discard-form')a={type:'discard',bundle:getBundle(d,'item')};
  if(f.id==='card-form')a=d.has('second')?{type:'play',kind:'windfall',goods:[Number(d.get('first')),Number(d.get('second'))]}:{type:'play',kind:'corner',g:Number(d.get('first'))};
  if(a&&await action(a))dialog.close();
});
document.addEventListener('click',async e=>{
  void sound.unlock();
  const el=e.target.closest('button,[data-place],[data-tile],[data-inspect]');
  if(!el||el.disabled)return;
  const d=el.dataset;
  if(el.id==='journal')return modal('Historial y logros',journalMarkup());
  if(el.id==='sound')return modal('Sonido',soundMarkup());
  if(d.local==='sound-toggle'){
    const channel=d.channel;
    if(channel!=='music'&&channel!=='effects')return;
    await sound.toggle(channel);
    if(dialog.open){
      modal('Sonido',soundMarkup());
      dialog.querySelector(`[data-channel="${channel}"]`)?.focus();
    }
    return;
  }
  if(d.local==='results'&&room?.game)return modal('Resumen de partida',resultMarkup(room.game));
  if(d.local==='resume-remote')return resumeRemote(recentSeat());
  if(d.local==='resume'){
    const saved=checkpoint();
    if(saved)useSeat(saved);
    return;
  }
  if(d.local==='replace-save'&&replacement){
    const body=replacement;
    replacement=undefined;
    dialog.close();
    return startMatch('solo',body);
  }
  if(el.id==='help'){
    return modal('Cómo jugar',rulesGuide(room?.game)+
      (room?.game?'<button data-local="guide-toggle">'+(guide?'Ocultar guía':'Activar guía durante la partida')+'</button>':''));
  }
  if(d.local==='guide-toggle'){
    const opened=dialog.open;
    if(opened)dialog.close();
    setGuide(!guide);
    render();
    (guide&&!opened?app.querySelector('[data-local=guide-focus]'):$('#help'))?.focus();
    return;
  }
  if(d.local==='jump-build'||d.local==='jump-trade'){
    const panel=app.querySelector(d.local==='jump-trade'?'#trade-panel':'.hand');
    panel.focus({preventScroll:true});
    panel.scrollIntoView({block:'nearest'});
    return;
  }
  if(d.local==='guide-focus'){
    const target=activeMapTarget(d.target)??app.querySelector(d.target);
    (target??app.querySelector('[data-act=end]'))?.focus();
    return;
  }
  if(el.id==='share'||d.local==='invite')return share();
  if(el.id==='leave'||d.local==='new-game'){
    if(pending)return;
    localStorage.removeItem(storage);
    rememberPurchase();
    session=null;room=null;selected='';card='';preview=null;dragonRegion=null;showConnection(false);render();return;
  }
  if(d.local==='map-style'){
    wants3D=!wants3D;
    try{localStorage.setItem('mercado-board-view',wants3D?'3d':'flat');}catch{}
    render();
    app.querySelector('[data-local=map-style]')?.focus();
    return;
  }
  if(scene3D){
    if(d.local==='orbit-left')return scene3D.controls.move(-45,0);
    if(d.local==='orbit-right')return scene3D.controls.move(45,0);
    if(d.local==='map-in')return scene3D.controls.scale(.12);
    if(d.local==='map-out')return scene3D.controls.scale(-.12);
    if(d.local==='map-reset')return scene3D.controls.reset();
  }
  if(d.local==='camera'){
    camera=(camera+1)%3;
    render();
    app.querySelector('[data-local="camera"]')?.focus();
    return;
  }
  if(d.local==='keep-card'||(d.local==='close'&&dialog.classList.contains('card-reveal')))return dismissCardReveal();
  if(d.local==='close'||d.local==='retry-save'){dialog.close();return;}
  const g=room?.game;
  if(d.act){
    const a={type:d.act};
    if(d.g!==undefined)a.g=Number(d.g);
    if(d.at!==undefined)a.at=Number(d.at);
    if(d.offer)a.id=d.offer;
    return action(a);
  }
  if(!g)return;
  if(d.pick){
    preview=null;
    const hand=g.players[room.me].hand;
    const cardReady=d.pick==='card'&&cost.card.every((n,i)=>n<=hand[i]);
    selected=selected===d.pick&&!cardReady?'':d.pick;
    card='';
    render();
    const pick=app.querySelector(`[data-pick="${d.pick}"]`);
    pick?.focus({preventScroll:true});
    if(!selected)return;
    if(cardReady){
      return modal('Comprar carta',`<p>Pagas ${bundleText(cost.card)} por una carta de influencia.</p><button class="primary" data-local="confirm-card">Confirmar compra</button>`);
    }
    activeMapTarget('[data-place]')?.focus();
    return;
  }
  if(d.place!==undefined){
    preview={type:d.type,at:Number(d.place)};
    render();
    ($('[name=specialty]')??$('[data-local="placement-confirm"]'))?.focus();
    return;
  }
  if(d.local==='placement-cancel'){
    const {at,type,fromList}=preview;
    preview=null;
    render();
    (fromList?app.querySelector(`[name="${fromList}"]`):
      activeMapTarget(`[data-place="${at}"][data-type="${type}"]`))?.focus();
    return;
  }
  if(d.local==='placement-confirm'){
    const specialty=preview?.type==='exchange'?preview.specialty:undefined;
    const choice=preview&&{type:preview.type,at:preview.at};
    if(choice&&await action({...choice,...(specialty?{specialty}:{})})){
      preview=null;
      render();
      (app.querySelector('[name=route-choice]')??activeMapTarget('[data-place]')??app.querySelector('[data-act=roll]')??app.querySelector('[data-act=end]'))?.focus();
    }
    return;
  }
  if(d.inspect!==undefined){describeMap(el);return;}
  if(d.tile!==undefined)return moveDragonTo(Number(d.tile));
  if(d.local==='confirm-card')return action({type:'card'});
  if(d.local==='recipe-buy'){
    const plan=recipeQuote(g,room.me,selected);
    if(plan&&!plan.blocked.length&&plan.missing.some(Boolean)){
      modal('Comprar materiales',`<p>Recibes ${bundleText(plan.missing)} por ${plan.total} M.</p><button class="primary" data-local="confirm-recipe-buy" data-recipe="${selected}" data-total="${plan.total}">Confirmar compra</button>`);
    }
    return;
  }
  if(d.local==='confirm-recipe-buy'){
    if(await action({type:'buy-recipe',kind:d.recipe,total:Number(d.total)}))dialog.close();
    return;
  }
  if(d.local==='barter'){
    if(!g.bank||g.active!==room.me||g.phase!=='build')return;
    const hand=g.players[room.me].hand;
    const recipe=cost[d.recipe];
    const needed=recipe?.map((n,i)=>Math.max(0,n-hand[i]));
    const receive=needed?.findIndex((n,i)=>n&&g.bank[i]>0)??-1;
    const affordable=g.rates.map((rate,i)=>hand[i]>=rate);
    if(!affordable.some(Boolean))return modal('Intercambiar con la reserva','<p>Todavía no tienes suficientes unidades iguales para pagar tu tasa.</p>');
    const eligible=affordable.map((canPay,i)=>canPay&&g.bank.some((units,j)=>i!==j&&units>0));
    if(!eligible.some(Boolean))return modal('Intercambiar con la reserva','<p>La reserva no tiene otro material disponible para tu canje.</p>');
    const options=goods.map((name,i)=>`<option value="${i}">${name}</option>`).join('');
    const stock=goods.map((name,i)=>`<option value="${i}" ${receive===i?'selected':''}>${name}</option>`).join('');
    modal('Intercambiar con la reserva',`<form id="barter-form" data-recipe="${recipe?d.recipe:''}"><label>Entregas<select name="give" required><option value="">Elige un material</option>${options}</select></label><label>Recibes 1<select name="get" required><option value="">Elige un material distinto</option>${stock}</select></label><p role="status"></p><button type="submit" class="primary" disabled>Confirmar intercambio</button></form>`);
    updateBarterForm($('#barter-form'));
    return;
  }
  if(d.local==='offer'||d.local==='counter'){
    const recipe=cost[d.recipe];
    const hand=g.players[room.me].hand;
    return openOffer(g.offers.find(o=>o.id===d.offer),recipe?.map((n,i)=>Math.max(0,n-hand[i])));
  }
  if(d.local==='discard'){
    const hand=g.players[room.me].hand;
    const needed=g.discard[room.me];
    const fields=goods.map((name,i)=>`<label>${name} <small>Tienes ${hand[i]}</small><input name="item${i}" type="number" min="0" max="${hand[i]}" value="0" required></label>`).join('');
    return modal('Descartar mercancías',`<form id="discard-form" data-needed="${needed}"><p id="discard-count" role="status">0 de ${needed} seleccionadas</p><div class="trade-fields">${fields}</div><button class="primary" disabled>Confirmar descarte</button></form>`);
  }
  if(d.local==='cards'){
    return modal('Cartas de influencia',`<section data-card-hand>${cardHandMarkup(g,room.me)}</section>`);
  }
  if(d.local==='play-new-card'){
    const purchase=dialog.querySelector('.revealed-card')?.dataset.purchase;
    return playDevelopmentCard(g.players[room.me].cards.find(c=>c.purchase===purchase));
  }
  if(d.card!==undefined)return playDevelopmentCard(g.players[room.me].cards[Number(d.card)]);
});
document.addEventListener('keydown',e=>{
  void sound.unlock();
  if(e.key==='Enter'&&!e.isComposing&&e.target.matches('#entry input[name="code"]')){
    e.preventDefault();
    const form=e.target.form;
    form.requestSubmit(form.querySelector('button[value="join"]'));
    return;
  }
  if(e.key==='Escape'&&preview&&!dialog.open){
    app.querySelector('[data-local=placement-cancel]')?.click();
    return;
  }
  if(['Enter',' '].includes(e.key)&&e.target.matches('[data-place],[data-tile],[data-inspect]')&&!e.target.matches('button')){
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
});
function portAtCrossing(game,vertex){
  return game.map.ports.find(({e})=>{
    const edge=game.map.edges[e];
    return edge.a===vertex||edge.b===vertex;
  });
}
function specialtyRegions(game,{at,specialty}){
  return game.map.vertices[at].tiles.filter(id=>{
    const tile=game.map.tiles[id];
    return tile.n&&specialtyYieldBonus(specialty,tile.g);
  });
}
function syncMapPreviews(){
  const game=room?.game;
  const regions=game&&preview?.type==='exchange'&&preview.specialty&&game.moves.exchange.includes(preview.at)
    ?specialtyRegions(game,preview).filter(id=>id!==game.auditor):[];
  for(const marker of app.querySelectorAll('.island-stage [data-region]')){
    const region=Number(marker.dataset.region);
    marker.classList.toggle('specialty-yield',regions.includes(region));
    marker.classList.toggle('yield-highlight',producedThisRoll(game,region));
    const destination=region===dragonRegion&&marker.hasAttribute('data-tile');
    marker.classList.toggle('dragon-region-preview',destination);
    if(destination)marker.setAttribute('aria-current','location');
    else marker.removeAttribute('aria-current');
  }
}
function specialtyBenefit(game,player,{at,specialty}){
  if(specialty==='agriculture'||specialty==='industry'){
    const affected=specialtyRegions(game,{at,specialty}).map(id=>{
      const tile=game.map.tiles[id];
      return `${goods[tile.g]} con ${tile.n}${id===game.auditor?' (custodiado por el Dragón vigía)':''}`;
    });
    if(affected.length)return '1 unidad adicional por cada región que produzca · '+affected.join(' · ')+'.';
    const materials=goods.filter((_,i)=>specialtyYieldBonus(specialty,i)).map(name=>name.toLowerCase());
    return `Busca un cruce vecino a ${materials.join(' o ')} para aprovecharla.`;
  }
  if(specialty!=='harbor')return specializations[specialty]?.benefit??'La especialización se mantiene toda la partida.';
  if(!game.rules.contracts)return 'La ventaja Portuaria requiere contratos de embarque.';
  if(!portAtCrossing(game,at))return 'Este cruce queda fuera de los muelles. La ventaja Portuaria requiere una bolsa en un muelle.';
  if(hasHarborBonus(game,player))return 'Otra bolsa Portuaria ya te da el máximo de 1 M adicional por embarque.';
  return 'Con esta bolsa en el muelle, cada embarque da 1 M adicional.';
}
function previewPort(game,player,{at,type,specialty}){
  const upgrading=type==='exchange'&&!game.bank;
  if(type!=='post'&&!upgrading)return '';
  if(!portAtCrossing(game,at))return '';
  const building={p:player,level:upgrading?2:1,specialty};
  const projected={...game,buildings:{...game.buildings,[at]:building}};
  return game.bank?previewBankRates(game,projected,player):previewMarketPrices(game,projected,player);
}
function previewBankRates(game,withPost,player){
  const improvements=new Map();
  goods.forEach((name,i)=>{
    const rate=bankRate(withPost,player,i);
    if(rate>=game.rates[i])return;
    if(!improvements.has(rate))improvements.set(rate,[]);
    improvements.get(rate).push(name.toLowerCase());
  });
  if(!improvements.size)return 'Puerto del cruce. Tus tasas actuales ya son iguales o mejores.';
  const list=new Intl.ListFormat('es');
  const terms=[...improvements].map(([rate,names])=>
    `${rate}:1 al entregar ${names.length===goods.length?'cualquier material':list.format(names)}`);
  return 'Canje con este puerto · '+terms.join(' · ')+'.';
}
function previewMarketPrices(game,withPost,player){
  const changes=new Map();
  goods.forEach((name,i)=>{
    const buy=quote(withPost,player,i,true);
    const sell=quote(withPost,player,i,false);
    const current=game.quotes[i];
    if(buy===current.buy&&sell===current.sell)return;
    const terms=`comprar a ${buy} M y vender a ${sell} M`;
    if(!changes.has(terms))changes.set(terms,[]);
    changes.get(terms).push(name);
  });
  if(!changes.size)return 'Puerto del cruce. Tus precios actuales ya son iguales o mejores.';
  const list=new Intl.ListFormat('es');
  const prices=[...changes].map(([terms,names])=>
    `${names.length===goods.length?'Todos los materiales':list.format(names)} · ${terms}`);
  return 'Precios estimados con este puerto<br>'+prices.join('<br>');
}
function startingPostCoverage(g,player,at){
  const posts=Object.keys(g.buildings).filter(vertex=>g.buildings[vertex].p===player);
  if(posts.length!==1)return '';
  const neighbors=[posts[0],at].flatMap(vertex=>g.map.vertices[vertex].tiles);
  const materials=new Set(neighbors.map(id=>g.map.tiles[id]).filter(tile=>tile.n&&tile.g>=0).map(tile=>tile.g));
  const covered=goods.filter((_,i)=>materials.has(i));
  const missing=goods.filter((_,i)=>cost.route[i]&&!materials.has(i)).map(name=>name.toLowerCase());
  const routeHint=missing.length?`Para rutas falta cubrir ${missing.join(' y ')}.`:'Madera y arcilla cubiertas para rutas.';
  return `Materiales vecinos de tus dos puestos · ${covered.join(', ')||'Ninguno'}.<br>${routeHint}`;
}
function siteProduction(g,id){
  const tiles=g.map.vertices[id].tiles.map(t=>({tile:g.map.tiles[t],blocked:t===g.auditor}));
  const productive=tiles.filter(({tile})=>tile.n);
  return productive.map(({tile,blocked})=>`${goods[tile.g]} con ${tile.n}${blocked?' (bloqueado)':''}`).join(' · ');
}
function describeMap(target){
  const tip=$('#map-tip'),g=room?.game;
  if(!tip||!g)return;
  const node=target?.closest?.('[data-crossing],[data-region],[data-port]');
  if(!node){tip.hidden=true;return;}
  const {region,crossing,port}=node.dataset;
  const tileName=t=>t.g===-2?t.island+' · sin explorar':t.n?`${goods[t.g]} · ${t.n} · ${6-Math.abs(t.n-7)} puntos de probabilidad`:'Tierras yermas';
  if(crossing!==undefined){
    const v=g.map.vertices[Number(crossing)];
    const tiles=v.tiles.map(i=>tileName(g.map.tiles[i]));
    const access=portAtCrossing(g,Number(crossing));
    tip.textContent=tiles.join('  |  ')+(access?'  |  Puerto '+(access.g<0?'general':'de '+goods[access.g]):'');
  }else if(region!==undefined){
    tip.textContent=(activeFreightRoute(g)?.origin===Number(region)?'Origen del contrato · ':'')+tileName(g.map.tiles[Number(region)])+(g.auditor===Number(region)?'  |  Producción bloqueada':'')
      +(producedThisRoll(g,Number(region))?'  |  Produjo en esta tirada':'');
  }else {
    const entry=g.map.ports.find(o=>o.e===Number(port));
    const name=entry.g<0?'Puerto general':`Puerto de ${goods[entry.g]}`;
    const benefit=g.bank?(entry.g<0?'3:1 para cualquier material':'2:1 al entregar '+goods[entry.g])
      :(entry.g<0?'Mejora la cotización de todos los materiales en 1 M':'Mejora la cotización de '+goods[entry.g]+' en 2 M');
    tip.textContent=(activeFreightRoute(g)?.port===Number(port)?'Destino del contrato · ':'')+`${name} · ${benefit}`;
  }
  tip.hidden=false;
}
app.addEventListener('pointerover',e=>describeMap(e.target));
app.addEventListener('pointerleave',()=>describeMap(null));
app.addEventListener('focusin',e=>describeMap(e.target));
app.addEventListener('focusout',e=>describeMap(e.relatedTarget));
async function poll(){
  const current=session;
  if(!current||pending||polling)return;
  if(localMode&&(document.hidden||dialog.querySelector('[data-local="retry-save"]')&&dialog.open))return;
  polling=true;
  try{
    const next=await request('room/'+current.code,undefined,current);
    if(session===current){
      const interruptedPreview=connectionLost&&preview;
      const reviewHadFocus=interruptedPreview&&document.activeElement?.closest('.placement-review');
      showConnection(false);
      receive(next);
      if(!pending&&pendingPurchase?.code===current.code&&
        (!dialog.open||dialog.querySelector('[data-local=confirm-card]'))&&revealPurchase(pendingPurchase.key)){
        rememberPurchase();
      }
      if(interruptedPreview&&!preview){
        if(reviewHadFocus&&document.activeElement===document.body){
          app.querySelector('[name=crossing],[name=route-choice]')?.focus();
        }
        tell('La partida avanzó mientras estabas sin conexión. Se cerró la revisión de construcción.');
      }
    }
  }catch(e){
    if(session!==current)return;
    if(e.status===401){
      forgetSeat(current);
      rememberPurchase();
      localStorage.removeItem(storage);session=null;room=null;showConnection(false);render();tell(e.message);
    }else if(!localMode)showConnection(true);
    else if(!dialog.open)modal('Mesa en pausa',`<p>${esc(e.message)}</p><button data-local="retry-save">Reintentar</button>`);
  }finally{polling=false;}
}
window.addEventListener('offline',()=>{if(!localMode&&session)showConnection(true);});
window.addEventListener('online',()=>{void poll();});
document.addEventListener('visibilitychange',sound.mix);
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
