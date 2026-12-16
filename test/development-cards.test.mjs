import assert from 'node:assert/strict';
import {test} from 'node:test';
import {apply,cardAvailability,cost,create,legal,points} from '../engine.mjs';
import {roomView} from '../view.mjs';

const seats=['Luz','Sol','Nico'].map(name=>({name}));
function table(cards=[],classic=true){
  let seed=73;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const game=create(seats,rng,{classic});
  Object.assign(game,{active:0,turn:3,order:[0,1,2],phase:'build'});
  game.players[0].cards=cards.map(kind=>({kind,turn:0}));
  return {game,rng};
}
const view=(game,p)=>roomView({game,seats},p).game;
function give(s,p,materials){
  materials.forEach((n,i)=>{
    s.players[p].hand[i]+=n;
    if(s.bank)s.bank[i]-=n;
  });
}

test('Comprar cobra la receta y muestra la identidad solo al comprador',()=>{
  const {game,rng}=table();
  game.deck=['corner'];
  give(game,0,cost.card);
  const bought=apply(game,0,{type:'card',key:'purchase-1'},rng);
  assert.deepEqual(bought.players[0].hand,[0,0,0,0,0,0]);
  assert.deepEqual(bought.bank,[19,19,19,19,19]);
  assert.deepEqual(view(bought,0).players[0].cards,[{kind:'corner',turn:3,purchase:'purchase-1'}]);
  for(const rival of [1,2]){
    const rivalView=view(bought,rival);
    assert.equal(rivalView.deck,undefined);
    assert.equal(rivalView.players[0].cardCount,1);
    assert.equal(rivalView.players[0].cards,undefined);
    assert.doesNotMatch(JSON.stringify(rivalView),/corner|purchase-1/);
  }
  assert.throws(()=>apply(bought,0,{type:'play',kind:'corner',g:0},rng),/Carta no disponible/);
  assert.throws(()=>apply({...bought,active:1},0,{type:'play',kind:'corner',g:0},rng),/otra colonia/);
});

test('Acaparamiento recoge todo un material de cada rival y respeta una acción por turno',()=>{
  const {game,rng}=table(['corner','windfall']);
  give(game,0,[1,0,0,0,0]);
  give(game,1,[2,3,0,0,0]);
  give(game,2,[4,0,1,0,0]);
  const played=apply(game,0,{type:'play',kind:'corner',g:0},rng);
  assert.deepEqual(played.players.map(p=>p.hand[0]),[7,0,0]);
  assert.deepEqual(played.players.map(p=>p.hand[1]),[0,3,0]);
  assert.deepEqual(played.bank,game.bank);
  assert.throws(()=>apply(played,0,{type:'play',kind:'windfall',goods:[1,2]},rng),/Ya jugaste/);
});

test('Bonanza valida existencias al elegir dos materiales iguales o distintos',()=>{
  const {game,rng}=table(['windfall']);
  const pick=goods=>({type:'play',kind:'windfall',goods});
  give(game,1,[18,0,0,0,0]);
  assert.throws(()=>apply(game,0,pick([0,0]),rng),/no tiene esos materiales/);
  const different=apply(game,0,pick([0,1]),rng);
  assert.deepEqual(different.players[0].hand,[1,1,0,0,0,0]);
  const same=apply(game,0,pick([1,1]),rng);
  assert.equal(same.players[0].hand[1],2);
  assert.equal(same.bank[1],17);
  const market=table(['windfall'],false);
  assert.equal(apply(market.game,0,pick([0,0]),market.rng).players[0].hand[0],2);
});

test('Auditoría elige un rival, mueve al Auditor y roba un solo material',()=>{
  const {game,rng}=table(['audit']);
  const t=game.map.tiles.findIndex((_,i)=>i!==game.auditor);
  game.buildings[game.map.tiles[t].vs[0]]={p:1,level:1};
  give(game,1,[0,0,0,2,0]);
  const action={type:'play',kind:'audit',t,victim:1};
  assert.throws(()=>apply(game,0,{...action,victim:2},rng),/quién auditar/);
  assert.throws(()=>apply({...game,phase:'roll'},0,action,rng),/Completa la fase/);
  const played=apply(game,0,action,rng);
  assert.equal(played.auditor,t);
  assert.equal(played.audits[0],1);
  assert.equal(played.players[1].hand[3],1);
  assert.equal(played.players[0].hand[3],1);
  assert.deepEqual(played.bank,game.bank);
});

test('Infraestructura conserva la carta si no hay tramo y permite hasta dos obras gratis',()=>{
  const {game,rng}=table(['roads']);
  const action={type:'play',kind:'roads'};
  assert.match(cardAvailability(game,0,game.players[0].cards[0]),/tramo disponible/);
  assert.throws(()=>apply(game,0,action,rng),/tramo disponible/);
  assert.equal(game.players[0].cards.length,1);
  game.buildings[0]={p:0,level:1};
  const awarded=apply(game,0,action,rng);
  const build=s=>apply(s,0,{type:'route',at:legal(s,0,'route')[0]},rng);
  const one=build(awarded);
  assert.equal(one.free,1);
  assert.equal(apply(one,0,{type:'end'},rng).free,0);
  const two=build(one);
  assert.equal(two.free,0);
  assert.equal(Object.values(two.routes).filter(p=>p===0).length,2);
  assert.deepEqual(two.bank,game.bank);
  assert.throws(()=>build(two),/materiales/);
});

test('El prestigio de Reserva clásica suma en privado y puede ganar al comprar el décimo punto',()=>{
  const {game,rng}=table();
  assert.equal(game.goal,10);
  assert.equal(game.deck.filter(kind=>kind==='prestige').length,5);
  assert.ok(!game.deck.some(kind=>kind.startsWith('objective')));
  const {game:market}=table([],false);
  assert.equal(market.deck.filter(kind=>kind.startsWith('objective')).length,5);
  assert.ok(!market.deck.includes('prestige'));
  game.buildings={0:{p:0,level:2},3:{p:0,level:2},6:{p:0,level:2},9:{p:0,level:1},12:{p:0,level:1}};
  game.deck=['prestige','prestige'];
  give(game,0,cost.card.map(n=>n*2));
  const first=apply(game,0,{type:'card',key:'private'},rng);
  assert.equal(first.winner,null);
  assert.equal(view(first,0).players[0].points,9);
  assert.equal(view(first,1).players[0].points,8);
  assert.throws(()=>apply(first,0,{type:'play',kind:'prestige'},rng),/Carta no disponible/);
  const win=apply(first,0,{type:'card',key:'winner'},rng);
  assert.equal(win.winner,0);
  assert.equal(win.phase,'finished');
  assert.equal(view(win,0).players[0].points,10);
  assert.equal(view(win,1).players[0].points,10);
  assert.equal(view(win,1).players[0].cards,undefined);
});

test('Una partida guardada con objetivos secretos conserva el criterio de victoria',()=>{
  for(const classic of [false,true]){
    const {game,rng}=table(['objective4'],classic);
    game.buildings={0:{p:0,level:2},3:{p:0,level:2},6:{p:0,level:2},9:{p:0,level:2},12:{p:0,level:1}};
    game.phase='roll';
    const saved=JSON.parse(JSON.stringify(game));
    const won=apply(saved,0,{type:'roll'},rng);
    assert.equal(won.winner,0);
    assert.equal(points(won,0),10);
    assert.deepEqual(won.goals,['Nueva frontera']);
  }
});

for(const classic of [false,true]){
  test(`La tirada solo señala regiones ocupadas y libres en ${classic?'Reserva clásica':'Mercado'}`,()=>{
    const {game}=table([],classic);
    const [guarded,paid,empty]=game.map.tiles.flatMap((tile,id)=>tile.g===0?[id]:[]).slice(0,3);
    assert.ok(empty!==undefined);
    const paidVertex=game.map.tiles[paid].vs.find(v=>!game.map.tiles[empty].vs.includes(v));
    assert.ok(paidVertex!==undefined);
    for(const tile of game.map.tiles)tile.n=3;
    for(const id of [guarded,paid,empty])game.map.tiles[id].n=2;
    const guardedVertex=game.map.tiles[guarded].vs.find(v=>
      !game.map.tiles[paid].vs.includes(v)&&!game.map.tiles[empty].vs.includes(v));
    assert.ok(guardedVertex!==undefined);
    game.buildings[guardedVertex]={p:1,level:1};
    game.buildings[paidVertex]={p:0,level:1};
    game.auditor=guarded;
    game.phase='roll';
    game.rules.balanced=false;
    const rolled=apply(game,0,{type:'roll'},()=>0);
    assert.deepEqual(rolled.production,[paid]);
    assert.equal(rolled.players[0].hand[0],1);
    assert.equal(rolled.players[1].hand[0],0);
    if(classic)assert.equal(rolled.bank[0],game.bank[0]-1);
    assert.deepEqual(view(rolled,1).production,[paid]);
  });
}

test('El Dragón amistoso se posa sin tomar materiales de un rival protegido',()=>{
  const {game,rng}=table(['audit'],false);
  game.rules.friendly=true;
  const region=game.map.tiles.findIndex((tile,id)=>!tile.island&&id!==game.auditor);
  game.buildings[game.map.tiles[region].vs[0]]={p:1,level:1};
  give(game,1,[2,0,0,0,0]);
  assert.deepEqual(view(game,0).targets[region],[]);
  const played=apply(game,0,{type:'play',kind:'audit',t:region},rng);
  assert.equal(played.auditor,region);
  assert.equal(played.players[1].hand[0],2);
  assert.equal(played.players[0].hand[0],0);
});
