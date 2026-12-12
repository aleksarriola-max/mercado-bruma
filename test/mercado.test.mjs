import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Readable} from 'node:stream';
import {apply,automatic,canShip,create,points} from '../engine.mjs';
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
  assert.equal(points(next,player),influence+1);
  assert.deepEqual(next.players[player].hand,[0,0,0,0,0,2]);
  assert.throws(()=>apply(next,player,{type:'ship',at:0},rng));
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
  assert.deepEqual(changes(before,after),{rolled:true,prices:[{i:0,delta:1}],routes:['5'],buildings:['4'],auditor:false,turn:false,victory:true});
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
