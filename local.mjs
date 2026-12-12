import {apply,automatic,awaitingBotTrade,botOfferResponse,create} from './engine.mjs?v=salas-2';
import {roomView} from './view.mjs?v=salas-2';

const storageKey='mercado-bot-table-v2';
let table;
try{
  const stored=JSON.parse(localStorage.getItem(storageKey));
  if(stored?.game?.freight) table=stored;
}catch{}
let nextBot=0;
let decisions=0;

function save(){
  try {localStorage.setItem(storageKey,JSON.stringify(table));} catch {}
}
function move(p,intent){
  const game=table.game;
  const updated=apply(game,p,intent,Math.random);
  decisions=game.phase===updated.phase&&game.turn===updated.turn&&game.step===updated.step?decisions+1:0;
  table.game=updated;
  table.seq++;
  nextBot=Date.now()+650;
  save();
}
function advance(){
  const {game}=table;
  if(game.winner!==null||Date.now()<nextBot)return;
  if(game.phase==='discard'){
    const p=game.discard.findIndex((n,i)=>n&&i!==0);
    if(p>0)move(p,automatic(game,p));
    return;
  }
  const response=botOfferResponse(game,i=>i!==0);
  if(response){
    move(response.player,response.intent);
    return;
  }
  if(game.active!==0&&!awaitingBotTrade(game)){
    move(game.active,automatic(game,game.active,decisions));
  }
}

export function localRequest(path,body){
  if(path==='checkpoint')return table&&{room:roomView(table,0),token:'local'};
  if(path==='create'){
    const size=body.size===3?3:4;
    const name=String(body.name??'').trim().slice(0,22)||'Invitado';
    const players=Array.from({length:size},(_,i)=>i?{bot:true}:{name,bot:false,color:body.color,avatar:body.avatar});
    const game=create(players,Math.random,body.settings);
    game.players.forEach(({name,color,avatar},i)=>Object.assign(players[i],{name,color,avatar}));
    table={game,code:'LOCAL',size,seq:0,seats:players,rules:game.rules};
    nextBot=Date.now()+700;decisions=0;save();
    return {token:'local',room:roomView(table,0)};
  }
  if(!table)throw Object.assign(Error('No hay una mesa guardada.'),{status:401});
  if(body)move(0,body.type==='offer'?{...body,id:body.key}:body);
  else advance();
  return roomView(table,0);
}
