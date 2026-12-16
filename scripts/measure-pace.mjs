import {apply,automatic,bankRate,cost,create,goods,legal} from '../engine.mjs';

function classicIdleCause(game,actor){
  const hand=game.players[actor].hand;
  const rates=goods.map((_,i)=>bankRate(game,actor,i));
  const recipes=['post','route','exchange','card']
    .filter(type=>type==='card'?game.deck.length:legal(game,actor,type).length)
    .map(type=>cost[type]);
  if(!recipes.length)return 'noLegalRecipe';
  let blockedByStock=false;
  for(const recipe of recipes){
    const missing=goods.map((_,i)=>Math.max(0,recipe[i]-hand[i]));
    const needed=missing.reduce((total,units)=>total+units,0);
    if(!needed)return 'canBuildOrBuy';
    const payments=goods.reduce((total,_,i)=>total+Math.floor(Math.max(0,hand[i]-recipe[i])/rates[i]),0);
    if(payments<needed)continue;
    if(missing.every((units,i)=>units<=game.bank[i]))return 'canTradeAndBuild';
    blockedByStock=true;
  }
  return blockedByStock?'bankOutOfStock':'notEnoughToFinishWithBank';
}

const seeds=Array.from({length:12},(_,index)=>index+1);
for(const classic of [false,true]){
  let completed=0,idle=0;
  const lengths=[];
  const completedRolls={seven:0,produced:0,noMaterials:0};
  const idleRolls={...completedRolls};
  const idleCauses={noLegalRecipe:0,canBuildOrBuy:0,canTradeAndBuild:0,bankOutOfStock:0,notEnoughToFinishWithBank:0};
  for(const seed of seeds){
    let state=seed;
    const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
    const seats=Array.from({length:4},()=>({bot:true}));
    let game=create(seats,rng,{classic});
    let decisions=0,acted=false,rollResult;
    for(let actionCount=0;actionCount<4000&&game.winner===null;actionCount++){
      const actor=game.phase==='discard'?game.discard.findIndex(Boolean):game.active;
      const action=automatic(game,actor,decisions);
      if(action.type==='end'){
        completed++;
        completedRolls[rollResult]++;
        if(!acted){
          idle++;
          idleRolls[rollResult]++;
          if(classic)idleCauses[classicIdleCause(game,actor)]++;
        }
        acted=false;
      }else if(game.phase==='build')acted=true;
      const next=apply(game,actor,action,rng);
      if(action.type==='roll'){
        const before=game.players[actor].hand,after=next.players[actor].hand;
        rollResult=next.lastDice[0]+next.lastDice[1]===7?'seven'
          :goods.some((_,i)=>after[i]>before[i])?'produced':'noMaterials';
      }
      decisions=next.turn===game.turn&&next.phase===game.phase?decisions+1:0;
      game=next;
    }
    if(game.winner===null)throw Error(`Semilla ${seed} sin ganador en 4000 acciones.`);
    lengths.push(game.turn+1);
  }
  lengths.sort((a,b)=>a-b);
  const middle=lengths.length/2;
  console.log({
    mode:classic?'Reserva clásica':'Mercado',
    games:lengths.length,
    completed,
    idle,
    medianTurns:(lengths[middle-1]+lengths[middle])/2,
    completedRolls,
    idleRolls,
    ...(classic?{idleCauses}:{})
  });
}
