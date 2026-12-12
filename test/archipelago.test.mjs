import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,canShip,cost,create,legal,quote,seasonAt} from '../engine.mjs';
import {roomView} from '../view.mjs';

const players=[{name:'Luz'},{name:'Sol'},{name:'Nico'}];
function fixture(seed=98,settings={}){
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  return {game:create(players,rng,settings),rng};
}

test('Explorar habilita un desembarcadero propio y permite exportar desde su muelle',()=>{
  let {game,rng}=fixture();
  const p=game.active, lane=game.map.lanes[0];
  const mapView=()=>roomView({game,seats:players},p).game.map;
  assert.ok(game.map.lanes.length===2);
  assert.equal(mapView().tiles[lane.tile].g,-2);
  assert.equal(mapView().ports.find(o=>o.island===lane.tile).g,-2);
  assert.ok(!legal(game,p,'post').includes(lane.landing));
  game.phase='build';
  game.players[p].hand=[5,5,5,5,5,0];
  assert.throws(()=>apply(game,p,{type:'fleet',at:0},rng),/puerto/);
  game.buildings[game.map.edges[lane.port].a]={p,level:1};
  game=apply(game,p,{type:'fleet',at:0},rng);
  assert.deepEqual(game.players[p].hand.slice(0,5),cost.fleet.map(n=>5-n));
  assert.equal(mapView().tiles[lane.tile].g,game.map.tiles[lane.tile].g);
  assert.equal(game.fleets[0],p);
  assert.ok(legal(game,p,'post').includes(lane.landing));
  assert.throws(()=>apply(game,p,{type:'fleet',at:0},rng),/sin dueño/);
  game=apply(game,p,{type:'post',at:lane.landing},rng);
  const rival=(p+1)%players.length;
  const rivalTurn={...game,active:rival,buildings:{}};
  assert.ok(!legal(rivalTurn,rival,'post').includes(lane.landing));
  game.round=2;
  game.turn=5;
  game=apply(game,p,{type:'end'},rng);
  const id=game.freight.findIndex(o=>o.destination===lane.tile);
  assert.ok(id>=0);
  game.phase='build';
  game.active=p;
  game.players[p].hand=[4,4,4,4,4,0];
  assert.equal(canShip(game,p,id),true);
  const shipment=apply(game,p,{type:'ship',at:id},rng);
  assert.equal(shipment.players[p].hand[5],4+Number(seasonAt(game)==='festival'));
  assert.equal(shipment.players[p].deliveries,1);
  assert.equal(shipment.freight[id].owner,p);
  assert.equal(shipment.lastTrade.port,game.map.ports.find(o=>o.island===lane.tile).e);
});

test('Una bolsa especializada cambia la cotización y la cosecha mueve el precio',()=>{
  let {game,rng}=fixture(70,{contracts:false});
  const p=game.active;
  game.phase='build';
  game.buildings[0]={p,level:1};
  game.players[p].hand=[2,2,2,2,3,0];
  assert.throws(()=>apply(game,p,{type:'exchange',at:0},rng),/especialización/);
  game.prices[0]=5;
  const before=quote(game,p,0,true);
  game=apply(game,p,{type:'exchange',at:0,specialty:'trade'},rng);
  assert.equal(game.buildings[0].specialty,'trade');
  assert.ok(quote(game,p,0,true)<before);
  game.turn=2;
  game.prices[1]=2;
  game.harvest[1]=8;
  game=apply(game,p,{type:'end'},rng);
  assert.equal(game.prices[1],1);
  assert.deepEqual(game.marketNews.find(news=>news.g===1),{g:1,delta:-1,supply:8,demand:0});
  assert.equal(game.harvest[1],0);
});

test('La Reserva clásica conserva 19 regiones y permite mejorar sin especialización',()=>{
  const {game,rng}=fixture(98,{classic:true});
  const p=game.active;
  assert.equal(game.map.tiles.length,19);
  assert.deepEqual(legal(game,p,'fleet'),[]);
  game.phase='build';
  game.buildings[0]={p,level:1};
  game.players[p].hand=[0,2,0,0,3,0];
  assert.deepEqual(apply(game,p,{type:'exchange',at:0},rng).buildings[0],{p,level:2});
});
