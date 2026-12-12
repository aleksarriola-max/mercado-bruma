import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,automatic,create,legal,empty} from '../engine.mjs';

function table(settings={}){
  let seed=551;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const game=create([{bot:true},{bot:true},{name:'Luz'}],rng,settings);
  game.active=0;
  game.phase='build';
  return {game,rng};
}

test('El rival mejora su producción antes de pagar una ruta que no necesita',()=>{
  const {game,rng}=table({contracts:false});
  game.players[0].role='adaptive';
  game.buildings[0]={p:0,level:1};
  game.buildings[3]={p:1,level:2};
  game.buildings[6]={p:1,level:2};
  game.players[0].hand=[2,2,1,2,3,0];
  assert.ok(legal(game,0,'route').length);
  const action=automatic(game,0);
  assert.equal(action.type,'exchange');
  assert.equal(apply(game,0,action,rng).buildings[0].level,2);
});

test('Dos rivales pueden intercambiar excedentes conservando la reserva',()=>{
  const {game,rng}=table({classic:true});
  game.players[0].role='adaptive';
  game.buildings[0]={p:0,level:1};
  game.players[0].hand=[0,0,0,1,3,0];
  game.players[1].hand=[2,0,0,0,0,0];
  game.bank=[17,19,19,18,16];
  assert.ok(legal(game,0,'route').length);
  const offer=automatic(game,0);
  assert.deepEqual(offer,{type:'bot-barter',to:1,give:4,get:0});
  const traded=apply(game,0,offer,rng);
  assert.deepEqual(traded.bank,game.bank);
  assert.deepEqual(traded.players[1].hand,[1,0,0,0,1,0]);
  assert.equal(automatic(traded,0,1).type,'route');
  assert.throws(()=>apply(traded,0,offer,rng),/no está disponible/);
  const humanTurn={...game,active:2};
  assert.throws(()=>apply(humanTurn,2,offer,rng),/no está disponible/);
  const conserved=traded.players.reduce((sum,p)=>sum.map((n,i)=>n+p.hand[i]),empty());
  assert.deepEqual(traded.bank.map((n,i)=>n+conserved[i]),[19,19,19,19,19]);
});
