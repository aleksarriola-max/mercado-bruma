import {avatars,bankRate,canShip,charted,exportPort,freightRoute,freightRouteAccess,legal,longest,points,privatePrestige,quote,seatPalette,victims} from './engine.mjs?v=ritmo';

// Game snapshots are immutable after apply. Polling reuses their derived views
// while presence, the deadline and offer expiry continue to update.
const snapshots=new WeakMap();
function gameView(s,p){
  let seats=snapshots.get(s);
  if(!seats){seats=new Map();snapshots.set(s,seats);}
  if(seats.has(p))return seats.get(p);
  const {deck,dice,players,offers,...state}=s;
  const map={...s.map,
    tiles:s.map.tiles.map((tile,i)=>charted(s,i)?tile:{...tile,g:-2,n:0}),
    ports:s.map.ports.map(port=>port.island===undefined||charted(s,port.island)?port:{...port,g:-2})
  };
  const game={...state,map,deckCount:deck.length,
    players:players.map(({hand,cards,flow,...player},i)=>({...player,coins:hand[5],count:hand.slice(0,5).reduce((a,b)=>a+b,0),
      points:points(s,i)+(i===p?privatePrestige(s,i):0),network:longest(s,i),cardCount:cards.length,...(i===p?{hand,cards,flow}:{})})),
    shipments:s.freight.map((_,id)=>canShip(s,p,id)),
    shipmentAccess:s.freight.map(contract=>!!exportPort(s,p,contract)),
    shipmentRoute:s.freight.map(contract=>contract.route?freightRouteAccess(s,p,contract.route):null),
    nextFreightRoute:s.rules.contracts&&s.round%2===1&&s.winner===null?freightRoute(s.map,s.round+1):null,
    moves:Object.fromEntries(['route','post','exchange','fleet'].map(type=>[type,legal(s,p,type)])),
    rates:s.bank?Array.from({length:5},(_,i)=>bankRate(s,p,i)):null,
    quotes:s.prices.map((_,g)=>({buy:quote(s,p,g,true),sell:quote(s,p,g,false)})),
    targets:s.map.tiles.map((_,t)=>victims(s,p,t))
  };
  seats.set(p,game);
  return game;
}

export function roomView(r,p){
  const now=Date.now();
  const summary={code:r.code,me:p,size:r.size,rules:r.rules,seq:r.seq,deadline:r.deadline,
    seats:r.seats.map(({name,bot,last,color,avatar})=>({
      name,bot,color:Object.hasOwn(seatPalette,color)?color:undefined,
      avatar:Object.hasOwn(avatars,avatar)?avatar:undefined,online:now-last<15000
    }))
  };
  if(!r.game)return summary;
  const offers=r.game.offers.filter(o=>o.until>now&&(o.to===p||o.from===p));
  return {...summary,game:{...gameView(r.game,p),offers}};
}
