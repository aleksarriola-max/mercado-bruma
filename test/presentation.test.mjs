import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,create,quote,recipeQuote,seasonAt,seasons} from '../engine.mjs';

function seeded(){
  let n=228;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32);
}
const players=[{name:'Luz',color:'aqua',avatar:'wave'},{name:'Sol',color:'aqua'},{bot:true}];

test('La duración elegida cambia la meta de influencia y mantiene colores únicos',()=>{
  for(const [format,goal] of [['quick',7],['normal',10],['advanced',13]]){
    const rng=seeded();
    const game=create(players,rng,{format});
    const p=game.active;
    game.phase='build';
    game.players[p].hand=[0,2,0,0,3,0];
    game.buildings={0:{p,level:1},1:{p,level:1},2:{p,level:2},3:{p,level:2}};
    assert.equal(game.goal,goal);
    assert.equal(game.players[0].color,'aqua');
    assert.equal(game.players[0].avatar,'wave');
    assert.equal(new Set(game.players.map(player=>player.color)).size,3);
    const changed=apply(game,p,{type:'exchange',at:0,specialty:'finance'},rng);
    assert.equal(changed.winner,format==='quick'?p:null);
  }
});

test('Los cinco eventos tienen una ronda de anuncio y la feria conserva el coste de compra',()=>{
  const rng=seeded();
  const game=create(players,rng,{format:'quick'});
  const p=game.active;
  const schedule=Array.from({length:15},(_,i)=>seasonAt(game,i+1));
  assert.deepEqual(schedule.filter(Boolean),Object.keys(seasons));
  assert.equal(seasonAt(game,2),null);
  assert.equal(seasonAt(game,3),'harvest');
  assert.equal(seasonAt(create(players,rng,{classic:true}),3),null);
  game.round=12;
  game.phase='build';
  game.prices[0]=4;
  game.players[p].hand=[0,0,0,1,0,10];
  assert.equal(seasonAt(game),'fair');
  assert.equal(quote(game,p,0,true),3);
  const plan=recipeQuote(game,p,'route');
  assert.equal(plan.total,3);
  const bought=apply(game,p,{type:'buy-recipe',kind:'route',total:3},rng);
  assert.equal(bought.players[p].hand[5],7);
});

test('Gran cosecha aumenta el grano producido y lo registra en estadísticas',()=>{
  const rng=seeded();
  const game=create(players,rng,{format:'quick'});
  const p=game.active,tile=game.map.tiles.find(t=>t.g===1&&!t.island);
  game.phase='roll';
  game.round=3;
  game.dice=[tile.n];
  game.buildings[tile.vs[0]]={p,level:1};
  const next=apply(game,p,{type:'roll'},rng);
  assert.equal(next.players[p].hand[1],2);
  assert.equal(next.players[p].stats.produced,2);
});
