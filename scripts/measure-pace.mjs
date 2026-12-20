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

function openingCoverage(game){
  const bySeat=game.players.map(()=>({numbers:new Set(),materials:new Set()}));
  for(const [vertex,{p}] of Object.entries(game.buildings)){
    for(const id of game.map.vertices[vertex].tiles){
      const tile=game.map.tiles[id];
      if(tile.g<0||!tile.n)continue;
      bySeat[p].numbers.add(tile.n);
      bySeat[p].materials.add(tile.g);
    }
  }
  return bySeat.map(({numbers,materials})=>({
    outcomes:[...numbers].reduce((sum,number)=>sum+6-Math.abs(number-7),0),
    coversRoute:goods.every((_,i)=>!cost.route[i]||materials.has(i))
  }));
}

const openingBucket=()=>({seats:0,rolls:0,produced:0,completed:0,idle:0,routes:0});
const seeds=Array.from({length:12},(_,index)=>index+1);
const report=[];
for(const classic of [false,true]){
  let completed=0,idle=0;
  const lengths=[],perSeed=[];
  const opening={upToHalf:openingBucket(),overHalf:openingBucket()};
  const routeCoverage={both:openingBucket(),missing:openingBucket()};
  const completedRolls={seven:0,produced:0,noMaterials:0};
  const idleRolls={...completedRolls};
  const idleCauses={noLegalRecipe:0,canBuildOrBuy:0,canTradeAndBuild:0,bankOutOfStock:0,notEnoughToFinishWithBank:0};
  for(const seed of seeds){
    const completedBefore=completed,idleBefore=idle;
    let state=seed;
    const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
    const seats=Array.from({length:4},()=>({bot:true}));
    let game=create(seats,rng,{classic});
    let decisions=0,acted=false,rollResult;
    let openingBySeat;
    const openingTurnLimit=game.players.length*3;
    for(let actionCount=0;actionCount<4000&&game.winner===null;actionCount++){
      const actor=game.phase==='discard'?game.discard.findIndex(Boolean):game.active;
      const action=automatic(game,actor,decisions);
      const openingSeat=game.turn<openingTurnLimit?openingBySeat?.[actor]??[]:[];
      if(action.type==='end'){
        completed++;
        completedRolls[rollResult]++;
        for(const bucket of openingSeat)bucket.completed++;
        if(!acted){
          idle++;
          idleRolls[rollResult]++;
          for(const bucket of openingSeat)bucket.idle++;
          if(classic)idleCauses[classicIdleCause(game,actor)]++;
        }
        acted=false;
      }else if(game.phase==='build'){
        acted=true;
        if(action.type==='route')for(const bucket of openingSeat)bucket.routes++;
      }
      const next=apply(game,actor,action,rng);
      if(game.phase==='setupRoute'&&next.phase==='roll'){
        openingBySeat=openingCoverage(next).map(({outcomes,coversRoute})=>{
          const buckets=[outcomes<=18?opening.upToHalf:opening.overHalf,coversRoute?routeCoverage.both:routeCoverage.missing];
          for(const bucket of buckets)bucket.seats++;
          return buckets;
        });
      }
      if(action.type==='roll'){
        if(game.turn<openingTurnLimit){
          for(const [i,buckets] of openingBySeat.entries()){
            const produced=goods.some((_,g)=>next.players[i].hand[g]>game.players[i].hand[g]);
            for(const bucket of buckets){
              bucket.rolls++;
              if(produced)bucket.produced++;
            }
          }
        }
        const before=game.players[actor].hand,after=next.players[actor].hand;
        rollResult=next.lastDice[0]+next.lastDice[1]===7?'seven'
          :goods.some((_,i)=>after[i]>before[i])?'produced':'noMaterials';
      }
      decisions=next.turn===game.turn&&next.phase===game.phase?decisions+1:0;
      game=next;
    }
    if(game.winner===null)throw Error(`Semilla ${seed} sin ganador en 4000 acciones.`);
    lengths.push(game.turn+1);
    perSeed.push({seed,turns:game.turn+1,completed:completed-completedBefore,idle:idle-idleBefore});
  }
  lengths.sort((a,b)=>a-b);
  const middle=lengths.length/2;
  const summary={
    mode:classic?'Reserva clásica':'Mercado',
    games:lengths.length,
    completed,
    idle,
    medianTurns:(lengths[middle-1]+lengths[middle])/2,
    completedRolls,
    idleRolls,
    opening,
    routeCoverage,
    ...(classic?{idleCauses}:{})
  };
  report.push({summary,perSeed});
}
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2));
else for(const {summary} of report)console.log(summary);
