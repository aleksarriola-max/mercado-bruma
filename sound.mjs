export function createSound(){
  const key='mercado-sound';
  let settings={music:false,effects:false};
  try{settings={...settings,...JSON.parse(localStorage.getItem(key))};}catch{}
  let context,musicBus,effectsBus,timer,step=0,nextBeat=0;
  const scheduledEffects=new Map();
  const tide=[
    [50,57,62,64,65,64,62,57],[48,55,60,62,64,62,60,55],
    [46,53,58,60,62,60,58,53],[45,52,57,60,64,60,57,52]
  ];
  function voice(bus,note,when,duration,gain,shape='sine'){
    const oscillator=context.createOscillator(),level=context.createGain();
    oscillator.type=shape;
    oscillator.frequency.value=440*2**((note-69)/12);
    level.gain.setValueAtTime(.0001,when);
    level.gain.exponentialRampToValueAtTime(gain,when+.024);
    level.gain.exponentialRampToValueAtTime(.0001,when+duration);
    oscillator.connect(level);
    level.connect(bus);
    if(bus===effectsBus){
      scheduledEffects.set(oscillator,when);
      oscillator.onended=()=>scheduledEffects.delete(oscillator);
    }
    oscillator.start(when);
    oscillator.stop(when+duration+.02);
  }
  function schedule(){
    if(context?.state!=='running')return;
    if(nextBeat<context.currentTime)nextBeat=context.currentTime+.035;
    while(nextBeat<context.currentTime+.23){
      const measure=tide[Math.floor(step/8)%tide.length];
      const beat=step%8;
      if(beat===0)voice(musicBus,measure[0]-12,nextBeat,2.5,.23);
      if(beat%3!==1)voice(musicBus,measure[beat],nextBeat,1.1,.11,'triangle');
      step++;
      nextBeat+=.42;
    }
  }
  function mix(){
    if(!context)return;
    const now=context.currentTime;
    musicBus.gain.setTargetAtTime(settings.music&&!document.hidden? .16 : 0,now,.035);
    const effectsAudible=settings.effects&&!document.hidden;
    effectsBus.gain.setTargetAtTime(effectsAudible? .24 : 0,now,.035);
    if(!effectsAudible){
      for(const [oscillator,startsAt] of scheduledEffects){
        if(startsAt<=now)continue;
        oscillator.stop(now);
        scheduledEffects.delete(oscillator);
      }
    }
    if(settings.music&&!document.hidden){
      if(timer===undefined){schedule();timer=setInterval(schedule,150);}
    }else if(timer!==undefined){
      clearInterval(timer);
      timer=undefined;
    }
  }
  async function unlock(){
    if(!settings.music&&!settings.effects)return;
    const Audio=window.AudioContext??window.webkitAudioContext;
    if(!Audio)return;
    if(!context){
      context=new Audio();
      musicBus=context.createGain();effectsBus=context.createGain();
      musicBus.gain.value=0;effectsBus.gain.value=0;
      musicBus.connect(context.destination);effectsBus.connect(context.destination);
    }
    try{if(context.state==='suspended')await context.resume();}catch{}
    mix();
  }
  async function toggle(channel){
    settings={...settings,[channel]:!settings[channel]};
    try{localStorage.setItem(key,JSON.stringify(settings));}catch{}
    mix();
    await unlock();
    if(settings[channel]&&channel==='effects')play({trade:true});
  }
  function play(change,dragonLandingDelay=0){
    if(!change||!settings.effects||document.hidden||context?.state!=='running')return;
    const now=context.currentTime+.015;
    if(change.auditor){
      const landing=now+dragonLandingDelay;
      voice(effectsBus,38,landing,.34,.34,'triangle');
      voice(effectsBus,50,landing+.06,.21,.15,'sine');
    }
    const notes=change.victory?[55,60,64,67,72]
      :change.trade?[67,74,79]
      :change.buildings?.length||change.routes?.length?[48,57]
      :change.rolled?[44,50,47]:[];
    notes.forEach((n,i)=>voice(effectsBus,n,now+i*.075,.24,.28,i===0?'triangle':'sine'));
    const gathered=change.cargo?.some(Boolean);
    if(change.rolled&&(change.coins||gathered)){
      const result=now+(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? .22 : .84);
      if(gathered)voice(effectsBus,76,result,.27,.18,'sine');
      if(change.coins){
        voice(effectsBus,81,result,.17,.19,'triangle');
        voice(effectsBus,86,result+.055,.14,.13,'sine');
      }
    }
  }
  return {unlock,toggle,play,settings:()=>({...settings}),mix};
}
