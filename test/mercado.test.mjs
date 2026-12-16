import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Readable} from 'node:stream';
import {apply,automatic,awaitingBotTrade,botOfferResponse,canShip,create,points,recipeQuote,shipmentReward} from '../engine.mjs';
import {server} from '../server.mjs';
import {changes} from '../motion.mjs';

function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
}

test('Un embarque consume la carga, paga la recompensa y reclama el contrato',()=>{
  const rng=random(27);
  const game=create([{name:'Ana'},{name:'Beto'},{name:'Cora'}],rng);
  const player=game.active;
  const contract=game.freight[0];
  game.phase='build';
  game.players[player].hand=contract.cargo.slice();
  assert.equal(canShip(game,player,0),false);
  const port=game.map.ports.find(port=>port.g===-1);
  game.buildings[game.map.edges[port.e].a]={p:player,level:1};
  const influence=points(game,player);
  const next=apply(game,player,{type:'ship',at:0},rng);
  assert.equal(next.freight[0].owner,player);
  assert.deepEqual(changes(game,next).trade,{sequence:1,kind:'shipment',port:port.e,p:player});
  assert.equal(points(next,player),influence+1);
  assert.deepEqual(next.players[player].hand,[0,0,0,0,0,2]);
  assert.throws(()=>apply(next,player,{type:'ship',at:0},rng));
});

test('Portuaria da una sola moneda extra si la bolsa ocupa un muelle propio',()=>{
  const game=create([{name:'Ana'},{name:'Beto'},{name:'Cora'}],random(27));
  const player=game.active;
  const contract=game.freight[0];
  const docks=game.map.ports.flatMap(({e})=>[game.map.edges[e].a,game.map.edges[e].b]);
  const inland=game.map.vertices.findIndex((_,vertex)=>!docks.includes(vertex));
  const initial=shipmentReward(game,player,contract);
  game.buildings[inland]={p:player,level:2,specialty:'harbor'};
  game.buildings[docks[0]]={p:(player+1)%game.players.length,level:2,specialty:'harbor'};
  assert.equal(shipmentReward(game,player,contract),initial);

  game.buildings[docks[0]].p=player;
  assert.equal(shipmentReward(game,player,contract),initial+1);
  game.buildings[docks[1]]={p:player,level:2,specialty:'harbor'};
  assert.equal(shipmentReward(game,player,contract),initial+1);
});

test('Agrícola e Industrial suman una unidad solo en sus regiones productivas',()=>{
  for(const [specialty,eligible] of [['agriculture',[1,2]],['industry',[3,4]]]){
    for(const material of [0,1,2,3,4]){
      const rng=random(27);
      const game=create([{name:'Ana'},{name:'Beto'},{name:'Cora'}],rng);
      const player=game.active;
      const region=game.map.tiles.findIndex(tile=>tile.g===material&&!tile.island);
      const tile=game.map.tiles[region];
      game.map.tiles.forEach(other=>{if(other.n===2)other.n=3;});
      tile.n=2;
      game.buildings[tile.vs[0]]={p:player,level:2,specialty};
      game.phase='roll';
      game.dice=[2];
      const roll={type:'roll'};
      const produced=apply(game,player,roll,rng);
      const received=produced.players[player].hand[material]-game.players[player].hand[material];
      assert.equal(received,eligible.includes(material)?3:2);

      game.auditor=region;
      const blocked=apply(game,player,roll,rng);
      assert.equal(blocked.players[player].hand[material],game.players[player].hand[material]);
    }
  }
});

for(const size of [3,4]){
  test(`Partidas completas con ${size} bots y contratos opcionales`,()=>{
    for(let i=1;i<=12;i++){
      const rng=random(i);
      let game=create(Array.from({length:size},(_,p)=>({name:'Bot '+p,bot:true})),rng,{contracts:i%2===0}),decisions=0;
      for(let j=0;j<3500&&game.winner===null;j++){
        const p=game.phase==='discard'?game.discard.findIndex(Boolean):game.active;
        const next=apply(game,p,automatic(game,p,decisions),rng);
        decisions=next.active===game.active&&next.turn===game.turn&&next.phase===game.phase?decisions+1:0;
        game=next;
      }
      assert.notEqual(game.winner,null,`semilla ${i}`);
    }
  });
}

test('Vista de mesa local y restauración en el navegador',async()=>{
  const data=new Map();
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)
  }});
  try{
    const {localRequest}=await import('../local.mjs?initial');
    const {room}=localRequest('create',{name:'Luz',size:3,settings:{contracts:false}});
    assert.equal(room.game.players.length,3);
    assert.equal(room.game.players[1].hand,undefined);
    assert.equal(room.game.freight.length,0);
    const {localRequest:resume}=await import('../local.mjs?reloaded');
    assert.equal(resume('room/LOCAL').game.players[0].name,'Luz');
  } finally {
    if(storage)Object.defineProperty(globalThis,'localStorage',storage);
    else delete globalThis.localStorage;
  }
});

test('Las animaciones se disparan por cambios de juego',()=>{
  const before={rollSerial:4,prices:[2,2],routes:{},buildings:{4:{level:1}},auditor:0,active:0,winner:null};
  const after={...before,rollSerial:5,prices:[3,2],routes:{5:0},buildings:{4:{level:2}},winner:0};
  assert.equal(changes(before,before).rolled,false);
  assert.deepEqual(changes(before,after),{rolled:true,prices:[{i:0,delta:1}],routes:['5'],buildings:['4'],auditor:false,trade:null,turn:false,victory:true});
});

test('El servidor sirve los recursos de instalación',async()=>{
  const get=url=>new Promise(resolve=>{
    server.emit('request',Object.assign(Readable.from([]),{url,method:'GET',headers:{}}),{
      writeHead(status,headers){this.status=status;this.headers=headers;return this;},
      end(body){resolve({status:this.status,headers:this.headers,body});}
    });
  });
  const manifest=await get('/manifest.webmanifest');
  assert.equal(manifest.status,200);
  assert.equal(manifest.headers['Content-Type'],'application/manifest+json');
  const metadata=JSON.parse(manifest.body);
  assert.equal(metadata.display,'standalone');
  for(const icon of metadata.icons){
    const reply=await get('/'+icon.src.replace('./',''));
    assert.equal(reply.status,200);
    assert.equal(reply.body.readUInt32BE(16),Number(icon.sizes.split('x')[0]));
  }
  assert.equal((await get('/sw.js')).status,200);
});

test('La reserva clásica mantiene 19 cartas por material durante una partida',()=>{
  const rng=random(41);
  let game=create([{name:'Ana'},{name:'Beto'},{name:'Cora'}],rng,{classic:true});
  let decisions=0;
  for(let j=0;j<1400&&game.winner===null;j++){
    const p=game.phase==='discard'?game.discard.findIndex(Boolean):game.active;
    const next=apply(game,p,automatic(game,p,decisions),rng);
    next.bank.forEach((stock,g)=>assert.equal(stock+next.players.reduce((n,player)=>n+player.hand[g],0),19));
    assert.ok(next.players.every(player=>player.hand[5]===0));
    decisions=next.active===game.active&&next.turn===game.turn&&next.phase===game.phase?decisions+1:0;
    game=next;
  }
  assert.notEqual(game.winner,null);
});

test('Comprar faltantes respeta el puerto, la cotización y el presupuesto',()=>{
  const rng=random(31);
  const game=create([{name:'Luz'},{name:'Nico'},{name:'Cora'}],rng);
  const player=game.active;
  game.phase='build';
  const port=game.map.ports.find(port=>port.g===4);
  game.buildings[game.map.edges[port.e].a]={p:player,level:1};
  game.players[player].hand=[0,2,0,0,0,20];
  game.prices[4]=5;
  const plan=recipeQuote(game,player,'exchange');
  assert.deepEqual(plan,{missing:[0,0,0,0,3],blocked:[],total:11});
  const purchase={type:'buy-recipe',kind:'exchange',total:plan.total};
  assert.throws(()=>apply(game,player,{...purchase,total:10},rng),/cotización/);
  const next=apply(game,player,purchase,rng);
  assert.deepEqual(next.players[player].hand,[0,2,0,0,3,9]);
  assert.equal(next.prices[4],6);
  game.players[player].hand[5]=10;
  assert.throws(()=>apply(game,player,purchase,rng),/monedas/);
  assert.deepEqual(game.players[player].hand,[0,2,0,0,0,10]);
  game.players[player].flow[4]=-1;
  assert.throws(()=>apply(game,player,purchase,rng),/vendiste/);
});

test('Un bot clásico cambia su excedente para completar una ruta legal',()=>{
  const rng=random(52);
  const game=create([{name:'Ana'},{name:'Beto'},{name:'Cora'}],rng,{classic:true});
  const player=game.active;
  game.phase='build';
  game.buildings[0]={p:player,level:1};
  game.players[player].hand=[0,0,0,1,4,0];
  game.bank[3]--;
  game.bank[4]-=4;
  const trade=automatic(game,player);
  assert.deepEqual(trade,{type:'barter',give:4,get:0});
  const traded=apply(game,player,trade,rng);
  const build=automatic(traded,player,1);
  assert.equal(build.type,'route');
  assert.equal(apply(traded,player,build,rng).routes[build.at],player);
});

test('El rival ofrece su excedente y espera una respuesta humana sin repetir la oferta',()=>{
  const rng=random(86);
  let game=create([{name:'Luz'},{bot:true},{bot:true}],rng,{botLevel:'hard'});
  assert.equal(game.botLevel,'hard');
  assert.notEqual(game.players[1].role,game.players[2].role);
  const p=1;
  game.active=p;
  game.phase='build';
  game.turn=1;
  game.players[p].role='merchant';
  const material=game.map.tiles.find(t=>t.g===0);
  const site=game.map.vertices.findIndex((v,i)=>i!==material.vs[0]&&!v.tiles.some(t=>game.map.tiles[t].g===0));
  game.buildings[site]={p,level:1};
  game.buildings[material.vs[0]]={p:0,level:1};
  game.players[p].hand=[0,0,0,1,3,0];
  game.players[0].hand=[2,0,0,0,0,0];
  const offer=automatic(game,p);
  assert.equal(offer.type,'offer');
  assert.equal(offer.to,0);
  assert.deepEqual(offer.get,[1,0,0,0,0,0]);
  game=apply(game,p,offer,rng);
  assert.equal(awaitingBotTrade(game),true);
  assert.deepEqual(botOfferResponse(game,i=>i===0),{player:0,intent:{type:'accept',id:offer.id}});
  const declined=apply(game,0,{type:'decline',id:offer.id},rng);
  assert.notEqual(automatic(declined,p).type,'offer');
  assert.equal(awaitingBotTrade(game,game.offers[0].until),false);
  game=apply(game,0,{type:'accept',id:offer.id},rng);
  assert.equal(awaitingBotTrade(game),false);
  assert.equal(game.players[0].hand[4],1);
  assert.equal(automatic(game,p).type,'route');
});

test('Un fallo al guardar mantiene la última mesa local confirmada',async t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const data=new Map();
  let full=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key),
    setItem(key,value){
      if(full)throw Error('quota');
      data.set(key,value);
    }
  }});
  t.after(()=>previous?Object.defineProperty(globalThis,'localStorage',previous):delete globalThis.localStorage);
  const {localRequest}=await import('../local.mjs?storage-full');
  const first=localRequest('create',{size:3});
  full=true;
  assert.throws(()=>localRequest('create',{size:4}),/No se pudo guardar/);
  assert.deepEqual(localRequest('checkpoint'),first);
  full=false;
  assert.equal(localRequest('create',{size:4}).room.size,4);
});
