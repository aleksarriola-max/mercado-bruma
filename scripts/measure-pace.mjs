import {apply,automatic,create} from '../engine.mjs';

const seeds=Array.from({length:12},(_,index)=>index+1);
for(const classic of [false,true]){
  let completed=0,idle=0;
  const lengths=[];
  for(const seed of seeds){
    let state=seed;
    const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
    const seats=Array.from({length:4},()=>({bot:true}));
    let game=create(seats,rng,{classic});
    let decisions=0,acted=false;
    for(let actionCount=0;actionCount<4000&&game.winner===null;actionCount++){
      const actor=game.phase==='discard'?game.discard.findIndex(Boolean):game.active;
      const action=automatic(game,actor,decisions);
      if(action.type==='end'){
        completed++;
        if(!acted)idle++;
        acted=false;
      }else if(game.phase==='build')acted=true;
      const next=apply(game,actor,action,rng);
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
    medianTurns:(lengths[middle-1]+lengths[middle])/2
  });
}
