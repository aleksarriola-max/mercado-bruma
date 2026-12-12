import {apply,automatic,create,names} from './engine.mjs?v=relieve';
import {roomView} from './view.mjs?v=relieve';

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
  }else if(game.active!==0) {
    move(game.active,automatic(game,game.active,decisions));
  }else if(game.phase==='build'){
    const offer=game.offers.find(o=>o.to!==0&&o.until>Date.now());
    if(offer){
      const bot=game.players[offer.to];
      const value=b=>b.reduce((n,x,g)=>n+x*(g===5?1:game.prices[g]),0);
      const valid=offer.get.every((n,g)=>n<=bot.hand[g])&&offer.give.every((n,g)=>n<=game.players[offer.from].hand[g]);
      move(offer.to,{type:valid&&value(offer.give)>=value(offer.get)?'accept':'decline',id:offer.id});
    }
  }
}

export function localRequest(path,body){
  if(path==='create'){
    const size=body.size===3?3:4;
    const name=String(body.name??'').trim().slice(0,22)||'Invitado';
    const players=Array.from({length:size},(_,i)=>i?{name:'Mesa '+names[i],bot:true}:{name,bot:false});
    const game=create(players,Math.random,body.settings);
    table={game,code:'LOCAL',size,seq:0,seats:players,rules:game.rules};
    nextBot=Date.now()+700;decisions=0;save();
    return {token:'local',room:roomView(table,0)};
  }
  if(!table)throw Object.assign(Error('No hay una mesa guardada.'),{status:401});
  if(body)move(0,body.type==='offer'?{...body,id:body.key}:body);
  else advance();
  return roomView(table,0);
}
