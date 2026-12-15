import {createServer} from 'node:http';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {mkdirSync,readFileSync,readdirSync,renameSync,unlinkSync,writeFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {randomBytes,randomInt} from 'node:crypto';
import {apply,automatic,awaitingBotTrade,botOfferResponse,create,defaultRules,normalizeBotLevel,normalizeFormat} from './engine.mjs';
import {roomView as view} from './view.mjs';

const random=()=>randomInt(0,2**32)/2**32;
const token=()=>randomBytes(24).toString('hex');
const makeSeat=(name,now,color,avatar)=>({
  name:String(name??'').trim().slice(0,22)||'Invitado',token:token(),bot:false,
  last:now,missed:0,seen:new Set(),color,avatar
});
const assets=new Map([['/','index.html'],...['style.css','app.mjs','engine.mjs','view.mjs','local.mjs','motion.mjs','sound.mjs','board3d.mjs','vendor/three.module.min.js','vendor/three.core.min.js','vendor/LICENSE','sw.js','manifest.webmanifest','icon-192.png','icon-512.png','offline.html','art.css','art/bruma.jpg','art/terrain.jpg','art/mar-bruma.jpg','art/cartas.png'].map(file=>['/'+file,file])]);
const mime={'LICENSE':'text/plain; charset=utf-8','html':'text/html; charset=utf-8','css':'text/css; charset=utf-8','mjs':'text/javascript; charset=utf-8','js':'text/javascript; charset=utf-8','webmanifest':'application/manifest+json','png':'image/png','jpg':'image/jpeg'};
const timers={setupPost:45,setupRoute:30,roll:25,build:75,discard:40,audit:30};
const onlineGrace=60000;
const retention=7*24*3600000;
const expired=(room,time)=>time-room.last>retention;
const json=(res,code,body)=>res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(body));

async function input(req){
  let data='';
  for await(const part of req){
    data+=part;
    if(data.length>8192)throw Error('Solicitud demasiado grande.');
  }
  return JSON.parse(data||'{}');
}
function touch(r,now){
  r.deadline=now+1000*(timers[r.game.phase]??0);
}
function act(r,p,a,now,rng){
  const old=r.game;
  r.game=apply(old,p,a,rng,now);
  r.seq++;
  if(old.active!==r.game.active||old.phase!==r.game.phase||old.turn!==r.game.turn||old.step!==r.game.step){
    r.decisions=0;
    touch(r,now);
  }else r.decisions++;
  r.next=now+450;
}
function start(r,now,rng){
  while(r.seats.length<r.size)r.seats.push({...makeSeat('Rival',now),bot:true});
  r.game=create(r.seats.map(({name,bot,color,avatar})=>({name,bot,color,avatar})),rng,r.rules);
  r.game.players.forEach(({name,color,avatar},i)=>Object.assign(r.seats[i],{name,color,avatar}));
  r.seq++;
  r.decisions=0;
  touch(r,now);
  r.next=now+500;
}
function freshRoom(room){
  return {...room,seats:room.seats.map(seat=>({...seat,seen:new Set(seat.seen)}))};
}
function validSavedGame(game,seatCount){
  if(game==null)return true;
  return (Object.hasOwn(timers,game.phase)||game.phase==='finished')&&
    Array.isArray(game.players)&&game.players.length===seatCount&&
    game.players.every(player=>Array.isArray(player?.hand)&&Array.isArray(player.cards))&&
    Number.isInteger(game.active)&&game.active>=0&&game.active<seatCount&&
    [game.map?.tiles,game.map?.vertices,game.map?.edges,game.map?.ports,
      game.deck,game.offers,game.prices,game.freight].every(Array.isArray)&&
    game.rules&&game.routes&&game.buildings&&game.awards;
}
function openStore(directory,initialTime){
  const rooms=new Map();
  const unreadable=new Set();
  const filename=code=>join(directory,code+'.json');
  if(directory){
    mkdirSync(directory,{recursive:true,mode:0o700});
    for(const file of readdirSync(directory)){
      if(!/^[A-F0-9]{6}\.json$/.test(file))continue;
      const code=file.slice(0,6);
      const saved=readFileSync(filename(code),'utf8');
      let room;
      try{
        room=JSON.parse(saved);
      }catch(error){
        if(!(error instanceof SyntaxError))throw error;
      }
      if(room?.code!==code||!Number.isFinite(room.last)||!Array.isArray(room.seats)||
        room.seats.length===0||room.seats.some(seat=>!seat||typeof seat.token!=='string'||
          (seat.seen!==undefined&&!Array.isArray(seat.seen)))||
        !validSavedGame(room.game,room.seats.length)){
        unreadable.add(code);
        console.error('Sala inválida conservada para recuperación:',file);
        continue;
      }
      if(expired(room,initialTime)){unlinkSync(filename(code));continue;}
      for(const seat of room.seats){
        seat.seen=new Set(seat.seen);
        seat.last=0;
        seat.missed=0;
      }
      rooms.set(code,room);
    }
  }
  function commit(room){
    if(directory){
      const target=filename(room.code),temp=target+'.tmp';
      try{
        writeFileSync(temp,JSON.stringify({...room,savedAt:room.last},(_,value)=>value instanceof Set?[...value]:value),
          {mode:0o600,flush:true});
        renameSync(temp,target);
      }catch(cause){
        console.error('No se pudo guardar la sala',room.code,cause.message);
        throw Object.assign(Error('No se pudo guardar la jugada. Vuelve a intentarlo.'),{status:503,publicCode:'room-save-failed'});
      }
    }
    room.savedAt=room.last;
    rooms.set(room.code,room);
  }
  function remove(code){
    if(directory)unlinkSync(filename(code));
    rooms.delete(code);
  }
  return {rooms,commit,remove,hasCode:code=>rooms.has(code)||unreadable.has(code)};
}

export function createMercadoServer({dataDirectory,now=Date.now,rng=random,tickMs=250}={}){
  const {rooms,commit,remove,hasCode}=openStore(dataDirectory,now());
  const connected=(r,time)=>r.seats.some(seat=>!seat.bot&&seat.last>0&&time-seat.last<onlineGrace);
  function tick(){
    const time=now();
    for(const [code,room] of rooms){
      try{
        if(expired(room,time)){remove(code);continue;}
        const s=room.game;
        if(!s||s.winner!==null||time<room.next||!connected(room,time))continue;
        const auto=i=>room.seats[i].bot||room.seats[i].missed>=2
          ||time-room.seats[i].last>=onlineGrace&&time>=(room.rejoinedAt??0)+onlineGrace;
        let player,intent,timedOut=false;
        if(s.phase==='discard'){
          player=s.discard.findIndex((n,i)=>n&&(auto(i)||time>=room.deadline));
          if(player>=0)intent=automatic(s,player,0,time);
        }else{
          const response=botOfferResponse(s,auto,time);
          player=response?.player??s.active;
          if(response)intent=response.intent;
          else if(auto(player)){
            if(time>=room.deadline||!awaitingBotTrade(s,time))intent=automatic(s,player,room.decisions,time);
          }else if(time>=room.deadline){
            timedOut=true;
            intent=s.phase==='build'?{type:'end'}:automatic(s,player,0,time);
          }
        }
        if(intent){
          const next=freshRoom(room);
          if(timedOut)next.seats[player].missed++;
          act(next,player,intent,time,rng);
          commit(next);
        }
      }catch(error){
        console.error(code,room.game?.phase,error.message);
        room.next=time+1500;
      }
    }
  }
  const service=createServer(async(req,res)=>{
    try{
      const path=new URL(req.url,'http://localhost').pathname;
      if(req.method==='GET'&&assets.has(path)){
        const file=assets.get(path);
        const html=await readFile(new URL(file,import.meta.url));
        return res.writeHead(200,{'Content-Type':mime[file.split('.').pop()],'Cache-Control':'no-cache'}).end(html);
      }
      if(req.method==='POST'&&path==='/api/create'){
        const {name,size,solo,settings,color,avatar}=await input(req);
        const time=now();
        const rules=Object.fromEntries(Object.entries(defaultRules).map(([key,value])=>[
          key,typeof settings?.[key]==='boolean'?settings[key]:value
        ]));
        rules.botLevel=normalizeBotLevel(settings?.botLevel);
        rules.format=normalizeFormat(settings?.format);
        let code;
        do{code=randomBytes(3).toString('hex').toUpperCase();}while(hasCode(code));
        const seat=makeSeat(name,time,color,avatar);
        const room={code,size:size===3?3:4,rules,seats:[seat],last:time,seq:0};
        if(solo)start(room,time,rng);
        commit(room);
        return json(res,200,{token:seat.token,room:view(room,0,time)});
      }
      if(req.method==='POST'&&path==='/api/join'){
        const {name,code,color,avatar}=await input(req);
        const old=rooms.get(String(code).toUpperCase());
        const time=now();
        if(!old||expired(old,time)||old.game||old.seats.length>=old.size)throw Error('La sala no existe o ya cerró el acceso.');
        const room=freshRoom(old);
        const seat=makeSeat(name,time,color,avatar);
        room.seats.push(seat);
        room.last=seat.last;
        room.seq++;
        commit(room);
        return json(res,200,{token:seat.token,room:view(room,room.seats.length-1,time)});
      }
      const match=/^\/api\/room\/([A-F0-9]{6})(\/action)?$/.exec(path);
      if(!match)return json(res,404,{error:'Página desconocida.'});
      const reading=req.method==='GET'&&!match[2];
      const writing=req.method==='POST'&&!!match[2];
      if(!reading&&!writing)return json(res,405,{error:'Método no permitido.'});
      const a=writing?await input(req):null;
      const old=rooms.get(match[1]);
      const p=old?.seats.findIndex(seat=>!seat.bot&&seat.token===req.headers.authorization)??-1;
      const time=now();
      if(p<0||expired(old,time))return json(res,401,{error:'Tu asiento ya no está disponible.'});
      const wasEmpty=!connected(old,time);
      const room=writing||wasEmpty?freshRoom(old):old;
      const seat=room.seats[p];
      if(time-seat.last>15000)seat.missed=0;
      seat.last=room.last=time;
      if(wasEmpty){
        room.rejoinedAt=time;
        if(room.game?.winner===null){
          touch(room,time);
          room.next=time+500;
        }
        commit(room);
      }
      if(reading){
        if(dataDirectory&&time-(room.savedAt??0)>3600000)commit(room);
        return json(res,200,view(room,p,time));
      }
      if(typeof a.key!=='string'||!a.key||a.key.length>80)throw Error('Identificador de acción inválido.');
      if(seat.seen.has(a.key))return json(res,200,view(room,p,time));
      if(a.expected&&room.game&&['turn','phase','step'].some(key=>a.expected[key]!==room.game[key])){
        return json(res,409,{error:'El turno cambió. Revisa la mesa antes de repetir la jugada.'});
      }
      // Keep a committed reconnect snapshot separate from the mutation that follows.
      const next=wasEmpty?freshRoom(room):room;
      if(!next.game){
        if(a.type!=='start'||p!==0)throw Error('Solo el anfitrión puede abrir la mesa.');
        start(next,time,rng);
      }else act(next,p,a.type==='offer'?{...a,id:token().slice(0,16)}:a,time,rng);
      const accepted=next.seats[p];
      accepted.missed=0;
      accepted.seen.add(a.key);
      if(accepted.seen.size>512)accepted.seen.delete(accepted.seen.values().next().value);
      commit(next);
      return json(res,200,view(next,p,time));
    }catch(error){
      return json(res,error.status??400,{error:error.message,code:error.publicCode});
    }
  });
  if(tickMs>0){
    const timer=setInterval(tick,tickMs).unref();
    service.once('close',()=>clearInterval(timer));
  }
  return service;
}

const executable=process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url;
export const server=createMercadoServer(executable?
  {dataDirectory:process.env.MERCADO_DATA_DIR??fileURLToPath(new URL('./data/',import.meta.url))}:{});
const port=Number(process.env.PORT||4173);
if(executable)server.listen(port,process.env.HOST||'0.0.0.0',()=>{
  console.log(`Mercado está disponible en http://localhost:${server.address().port}`);
});
