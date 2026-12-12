const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const palette=['#e7b85f','#faf0cd','#be745b','#8fb395','#afacd9'];

export function changes(previous,next){
  if(!previous||!next)return null;
  return {
    rolled:next.rollSerial!==previous.rollSerial,
    prices:next.prices.flatMap((p,i)=>p===previous.prices[i]?[]:[{i,delta:p-previous.prices[i]}]),
    routes:Object.keys(next.routes).filter(id=>previous.routes[id]===undefined),
    buildings:Object.keys(next.buildings).filter(id=>previous.buildings[id]?.level!==next.buildings[id].level),
    auditor:previous.auditor!==next.auditor,
    turn:previous.active!==next.active,
    victory:previous.winner===null&&next.winner!==null
  };
}
function point(anchor){
  const b=anchor?.getBoundingClientRect();
  if(!b||b.width===0||b.height===0)return null;
  const x=b.left+b.width/2,y=b.top+b.height/2;
  return x<0||x>innerWidth||y<0||y>innerHeight?null:{x,y};
}
function burst(anchor,{count=8,range=54,fall=false,delay=0,color}={}){
  const origin=point(anchor);
  if(!origin)return;
  const layer=document.querySelector('#effects');
  for(let i=0;i<count;i++){
    const el=document.createElement('i');
    const angle=(i/count)*Math.PI*2;
    const radius=range*(.65+(i%5)/9);
    const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius-(fall?65:0);
    el.className='fx-particle';
    el.style.cssText=`left:${origin.x}px;top:${origin.y}px;background:${color??palette[i%palette.length]}`;
    layer.append(el);
    const animation=el.animate([
      {opacity:0,transform:'translate(-50%,-50%) scale(.35)'},
      {opacity:1,offset:.15},
      {opacity:1,offset:.42,transform:`translate(${dx*.68}px,${dy*.68}px) rotate(${i*53}deg) scale(1)`},
      {opacity:0,transform:`translate(${dx}px,${dy+(fall?165:22)}px) rotate(${i*111}deg) scale(.45)`}
    ],{delay:delay+i%4*19,duration:fall?1280:690,easing:'cubic-bezier(.2,.66,.25,1)',fill:'both'});
    animation.finished.then(()=>el.remove(),()=>el.remove());
  }
}
function mark(selector,name){
  const element=document.querySelector(selector);
  element?.classList.add(name);
  return element;
}

export function playMotion(change,game){
  if(!change||reduced())return;
  if(change.rolled){
    document.querySelectorAll('.die').forEach((e,i)=>{
      e.classList.add('dice-tumble');
      e.style.setProperty('--offset',i*105+'ms');
    });
    game.production.forEach((id,i)=>{
      const tile=mark(`[data-region="${id}"]`,'producing');
      if(tile)tile.style.setProperty('--offset',340+i*85+'ms');
      burst(tile,{delay:400+i*85,count:7,range:39,color:'#ffe5a3'});
    });
  }
  for(const {i,delta} of change.prices){
    const row=mark(`[data-quote="${i}"]`,delta>0?'price-up':'price-down');
    const origin=point(row?.querySelector('.quote-value'));
    if(!origin)continue;
    const value=document.createElement('span');
    value.className='fx-price '+(delta>0?'positive':'negative');
    value.style.cssText=`left:${origin.x}px;top:${origin.y}px`;
    value.textContent=(delta>0?'+':'')+delta+' ¤';
    document.querySelector('#effects').append(value);
    value.addEventListener('animationend',()=>value.remove(),{once:true});
  }
  change.routes.forEach(id=>mark(`[data-route-id="${id}"]`,'route-draw'));
  change.buildings.forEach(id=>{
    const building=mark(`[data-building-id="${id}"]`,'building-drop');
    burst(building,{count:10,range:43,delay:190});
  });
  if(change.auditor){
    const marker=mark('.auditor-piece','auditor-arrival');
    burst(marker,{count:9,range:35,delay:200,color:'#ddd0f1'});
  }
  if(change.turn)mark('.seat.current','turn-arrival');
  if(change.victory)burst(mark('.victory','victory-arrival'),{count:42,range:260,fall:true});
}
