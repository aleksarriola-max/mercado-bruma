import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {randomBytes, randomInt} from 'node:crypto';
import {apply,automatic,create,defaultRules,names} from './engine.mjs';
import {roomView as view} from './view.mjs';
const rooms=new Map();
const rng=()=>randomInt(0,2**32)/2**32;
const token=()=>randomBytes(24).toString('hex');
const human=(name)=>({name:String(name??'').trim().slice(0,22)||'Invitado',token:token(),bot:false,last:Date.now(),missed:0,seen:new Set()});
const assets=new Map([['/','index.html'],['/style.css','style.css'],['/app.mjs','app.mjs'],...['engine.mjs','view.mjs','local.mjs','motion.mjs','sw.js','manifest.webmanifest','icon-192.png','icon-512.png','offline.html','art.css','art/bruma.jpg','art/terrain.jpg','art/mar-bruma.jpg'].map(file=>['/'+file,file])]);
const mime={'html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','mjs':'text/javascript; charset=utf-8','js':'text/javascript; charset=utf-8','webmanifest':'application/manifest+json','png':'image/png','jpg':'image/jpeg'};
const timers={setupPost:45,setupRoute:30,roll:25,build:75,discard:40,audit:30};
const touch=r=>{r.deadline=Date.now()+1000*(timers[r.game.phase]??0);};
function act(r,p,a){
  const old=r.game;
  r.game=apply(old,p,a,rng);
  r.seq++;
  if(old.active!==r.game.active||old.phase!==r.game.phase||old.turn!==r.game.turn||old.step!==r.game.step){
    r.decisions=0;touch(r);
  } else r.decisions++;
  r.next=Date.now()+450;
}
function start(r){
  while(r.seats.length<r.size)r.seats.push({...human('Mesa '+names[r.seats.length]),bot:true});
  r.game=create(r.seats.map(({name,bot})=>({name,bot})),rng,r.rules);
  r.seq++;touch(r);
  r.next=Date.now()+500;
}
const json=(res,code,body)=>res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(body));
async function input(req){
  let data='';
  for await(const part of req){
    data+=part;
    if(data.length>8192)throw Error('Solicitud demasiado grande.');
  }
  return JSON.parse(data||'{}');
}
setInterval(()=>{
  const now=Date.now();
  for(const [key,r] of rooms){
    if(now-r.last>6*3600000){rooms.delete(key);continue;}
    const s=r.game;
    if(!s||s.winner!==null||now<r.next)continue;
    const auto=i=>r.seats[i].bot||now-r.seats[i].last>60000||r.seats[i].missed>=2;
    try {
      if(s.phase==='discard'){
        const i=s.discard.findIndex((n,i)=>n&&(auto(i)||now>=r.deadline));
        if(i>=0)act(r,i,automatic(s,i));
      } else if(auto(s.active))act(r,s.active,automatic(s,s.active,r.decisions));
      else if(now>=r.deadline){
        r.seats[s.active].missed++;
        act(r,s.active,s.phase==='build'?{type:'end'}:automatic(s,s.active));
      } else if(s.phase==='build'){
        const offer=s.offers.find(o=>auto(o.to)&&o.until>now);
        if(offer){
          const hand=s.players[offer.to].hand;
          const value=b=>b.reduce((n,x,g)=>n+x*(g===5?1:s.prices[g]),0);
          const accept=offer.get.every((x,g)=>x<=hand[g])&&offer.give.every((x,g)=>x<=s.players[offer.from].hand[g])&&value(offer.give)>=value(offer.get);
          act(r,offer.to,{type:accept?'accept':'decline',id:offer.id});
        }
      }
    } catch(error){console.error(r.code,s.phase,error.message);r.next=now+1500;}
  }
},250).unref();
export const server=createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname;
    if(req.method==='GET'&&assets.has(path)){
      const file=assets.get(path);
      const html=await readFile(new URL(file,import.meta.url));
      return res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-cache'}).end(html);
    }
    if(req.method==='POST'&&path==='/api/create'){
      const {name,size,solo,settings}=await input(req);
      const rules=Object.fromEntries(Object.entries(defaultRules).map(([key,value])=>[
        key,typeof settings?.[key]==='boolean'?settings[key]:value
      ]));
      let code;
      do {code=randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));
      const seat=human(name),r={code,size:size===3?3:4,rules,seats:[seat],last:Date.now(),seq:0};
      rooms.set(code,r);
      if(solo)start(r);
      return json(res,200,{token:seat.token,room:view(r,0)});
    }
    if(req.method==='POST'&&path==='/api/join'){
      const {name,code}=await input(req);
      const r=rooms.get(String(code).toUpperCase());
      if(!r||r.game||r.seats.length>=r.size)throw Error('La sala no existe o ya cerró el acceso.');
      const seat=human(name);
      r.seats.push(seat);r.last=Date.now();r.seq++;
      return json(res,200,{token:seat.token,room:view(r,r.seats.length-1)});
    }
    const match=/^\/api\/room\/([A-F0-9]{6})(\/action)?$/.exec(path);
    if(!match)return json(res,404,{error:'Página desconocida.'});
    const r=rooms.get(match[1]);
    const p=r?.seats.findIndex(s=>s.token===req.headers.authorization)??-1;
    if(p<0)return json(res,401,{error:'Tu asiento ya no está disponible.'});
    const seat=r.seats[p];
    const now=Date.now();
    if(now-seat.last>15000)seat.missed=0;
    seat.last=r.last=now;
    if(req.method==='GET'&&!match[2])return json(res,200,view(r,p));
    if(req.method!=='POST'||!match[2])return json(res,405,{error:'Método no permitido.'});
    const a=await input(req);
    if(typeof a.key!=='string'||a.key.length>80)throw Error('Identificador de acción inválido.');
    if(seat.seen.has(a.key))return json(res,200,view(r,p));
    if(!r.game){
      if(a.type!=='start'||p!==0)throw Error('Solo el anfitrión puede abrir la mesa.');
      start(r);
    } else act(r,p,a.type==='offer'?{...a,id:token().slice(0,16)}:a);
    seat.missed=0;
    seat.seen.add(a.key);
    if(seat.seen.size>512)seat.seen.delete(seat.seen.values().next().value);
    return json(res,200,view(r,p));
  } catch(error){
    return json(res,400,{error:error.message});
  }
});
const port=Number(process.env.PORT||4173);
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)server.listen(port,'0.0.0.0',()=>console.log(`Mercado está disponible en http://localhost:${port}`));
