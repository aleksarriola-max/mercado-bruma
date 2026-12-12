import {bankRate,canShip,legal,longest,points,quote,victims} from './engine.mjs?v=reglas';

export function roomView(r,p){
  const summary={code:r.code,me:p,size:r.size,rules:r.rules,seq:r.seq,deadline:r.deadline,seats:r.seats.map(({name,bot,last})=>({name,bot,online:Date.now()-last<15000}))};
  if(!r.game)return summary;
  const s=r.game;
  const {deck,dice,players,offers,...state}=s;
  return {...summary,game:{...state,deckCount:deck.length,
    players:players.map(({hand,cards,flow,...player},i)=>({...player,coins:hand[5],count:hand.slice(0,5).reduce((a,b)=>a+b,0),
      points:points(s,i),network:longest(s,i),cardCount:cards.length,...(i===p?{hand,cards,flow}:{})})),
    shipments:s.freight.map((_,id)=>canShip(s,p,id)),
    offers:offers.filter(o=>o.until>Date.now()&&(o.to===p||o.from===p)),
    moves:Object.fromEntries(['route','post','exchange'].map(type=>[type,legal(s,p,type)])),
    rates:s.bank?Array.from({length:5},(_,i)=>bankRate(s,p,i)):null,
    quotes:s.prices.map((_,g)=>({buy:quote(s,p,g,true),sell:quote(s,p,g,false)})),
    targets:s.map.tiles.map((_,t)=>victims(s,p,t))}};
}
