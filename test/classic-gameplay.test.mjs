import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,bankRate,cost,create,goods,legal} from '../engine.mjs';
import {roomView} from '../view.mjs';

const seats=['Luz','Nico','Sol'].map(name=>({name}));

function table(){
  let seed=73;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  return {game:create(seats,rng,{classic:true}),rng};
}
const rates=(s,p)=>roomView({game:s,seats},p).game.rates;
const harbor=(s,g)=>s.map.ports.find(port=>port.g===g);

function giveMaterials(s,p,g,amount){
  s.players[p].hand[g]+=amount;
  s.bank[g]-=amount;
}

test('Tasas de la reserva según el puerto del jugador y el material que entrega',()=>{
  const {game,rng}=table();
  const p=game.active,rival=(p+1)%seats.length;
  const general=harbor(game,-1);
  game.phase='build';
  game.routes[general.e]=p;
  game.buildings[game.map.edges[general.e].a]={p:rival,level:1};
  assert.deepEqual(rates(game,p),[4,4,4,4,4]);

  for(const rate of [4,3,2]){
    for(const give of goods.keys()){
      const s=structuredClone(game);
      if(rate<=3)s.buildings[s.map.edges[general.e].a]={p,level:1};
      const port=harbor(s,give);
      if(rate===2)s.buildings[s.map.edges[port.e].a]={p,level:2};
      assert.deepEqual(rates(s,p),goods.map((_,i)=>rate===2?(i===give?2:3):rate));
      const get=(give+1)%goods.length;
      giveMaterials(s,p,give,rate-1);
      const trade={type:'barter',give,get};
      assert.throws(()=>apply(s,p,trade,rng),new RegExp('Necesitas '+rate));
      giveMaterials(s,p,give,1);
      const traded=apply(s,p,trade,rng);
      assert.equal(traded.players[p].hand[give],0);
      assert.equal(traded.players[p].hand[get],1);
      assert.equal(traded.bank[give],s.bank[give]+rate);
      assert.equal(traded.bank[get],s.bank[get]-1);
    }
  }

  const wood=harbor(game,0);
  game.buildings[game.map.edges[wood.e].a]={p,level:1};
  assert.equal(bankRate(game,p,0),2);
  assert.equal(bankRate(game,p,1),4);
  giveMaterials(game,p,0,2);
  giveMaterials(game,rival,1,19);
  assert.throws(()=>apply(game,p,{type:'barter',give:0,get:1},rng),/No queda grano/);
  assert.throws(()=>apply(game,p,{type:'barter',give:0,get:0},rng),/distintos/);
  assert.equal(game.players[p].hand[0],2);
});

test('Canje y obra en el mismo turno, tras tirar y antes de ceder',()=>{
  const {game,rng}=table();
  const p=game.active,rival=(p+1)%seats.length;
  const trade={type:'barter',give:4,get:0};
  game.phase='roll';
  game.buildings[0]={p,level:1};
  game.buildings[12]={p:rival,level:1};
  giveMaterials(game,p,4,8);
  giveMaterials(game,p,3,1);
  assert.throws(()=>apply(game,p,trade,rng),/Completa la fase/);
  const rolled=apply(game,p,{type:'roll'},()=>0);
  assert.equal(rolled.phase,'build');
  const route=legal(rolled,p,'route')[0];
  assert.throws(()=>apply(rolled,rival,trade,rng),/otra colonia/);
  assert.throws(()=>apply(rolled,rival,{type:'route',at:route},rng),/otra colonia/);
  const traded=apply(rolled,p,trade,rng);
  const built=apply(traded,p,{type:'route',at:route},rng);
  assert.equal(built.routes[route],p);
  cost.route.forEach((units,i)=>assert.equal(built.bank[i]-traded.bank[i],units));
  const tradedAgain=apply(built,p,{type:'barter',give:4,get:2},rng);
  assert.equal(tradedAgain.players[p].hand[2],built.players[p].hand[2]+1);
  const next=apply(tradedAgain,p,{type:'end'},rng);
  assert.equal(next.phase,'roll');
  assert.notEqual(next.active,p);
  assert.throws(()=>apply(next,p,trade,rng),/otra colonia/);
});

test('Un trato entre colonias requiere que participe quien tiene el turno',()=>{
  const {game,rng}=table();
  game.active=0;
  game.phase='build';
  giveMaterials(game,0,3,1);
  giveMaterials(game,1,0,1);
  const offer={type:'offer',id:'wood-for-clay',give:[1,0,0,0,0,0],get:[0,0,0,1,0,0]};
  assert.throws(()=>apply(game,1,{...offer,to:2},rng),/quien tiene el turno/);
  const proposed=apply(game,1,{...offer,to:0},rng);
  const traded=apply(proposed,0,{type:'accept',id:offer.id},rng);
  assert.equal(traded.players[0].hand[0],1);
  assert.equal(traded.players[1].hand[3],1);
  assert.deepEqual(traded.bank,game.bank);
  const next=apply(proposed,0,{type:'end'},rng);
  assert.equal(next.offers.length,0);
  assert.throws(()=>apply(next,0,{type:'accept',id:offer.id},rng),/ya no está disponible/);
});

test('La colocación inicial es gratuita y el siete retrasa los canjes hasta mover al Auditor',()=>{
  let {game,rng}=table();
  const trade={type:'barter',give:4,get:0};
  const placed=new Set();
  for(const p of game.draft){
    assert.equal(game.active,p);
    assert.throws(()=>apply(game,p,trade,rng),/Completa la fase/);
    const at=legal(game,p,'post')[0];
    const before=game.players[p].hand.slice();
    game=apply(game,p,{type:'post',at},rng);
    game=apply(game,p,{type:'route',at:legal(game,p,'route')[0]},rng);
    const expected=before.slice();
    if(placed.has(p)){
      for(const t of game.map.vertices[at].tiles){
        const g=game.map.tiles[t].g;
        if(g>=0)expected[g]++;
      }
    }
    assert.deepEqual(game.players[p].hand,expected);
    placed.add(p);
  }
  assert.equal(game.phase,'roll');
  const p=game.active;
  giveMaterials(game,p,4,8-game.players[p].hand.reduce((a,b)=>a+b,0));
  const dice=[0,.99];
  const rolled=apply(game,p,{type:'roll'},()=>dice.shift());
  assert.deepEqual(rolled.lastDice,[1,6]);
  assert.equal(rolled.phase,'discard');
  assert.throws(()=>apply(rolled,p,trade,rng),/Completa la fase/);
  const discard=[0,0,0,0,4,0];
  const audit=apply(rolled,p,{type:'discard',bundle:discard},rng);
  assert.equal(audit.phase,'audit');
  assert.throws(()=>apply(audit,p,trade,rng),/Completa la fase/);
  const t=audit.map.tiles.findIndex((tile,i)=>i!==audit.auditor&&tile.vs.every(v=>!audit.buildings[v]));
  assert.equal(apply(audit,p,{type:'move',t},rng).phase,'build');
});
