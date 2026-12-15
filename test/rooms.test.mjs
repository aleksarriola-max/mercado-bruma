import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Readable} from 'node:stream';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {apply,automatic,canShip,cost,create,freightRouteAccess,points} from '../engine.mjs';
import {createMercadoServer} from '../server.mjs';
import {roomView} from '../view.mjs';

function call(server,url,body,authorization){
  return new Promise(resolve=>{
    const req=Object.assign(Readable.from(body?[JSON.stringify(body)]:[]),
      {url,method:body?'POST':'GET',headers:{authorization}});
    server.emit('request',req,{
      writeHead(status){this.status=status;return this;},
      end(content){
        const body=JSON.parse(content);
        resolve({status:this.status,...(body.code&&Number.isInteger(body.me)?{room:body}:body)});
      }
    });
  });
}

function routeTable(){
  let seed=73;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const seats=['Luz','Sol','Nico'].map((name,i)=>({name,token:'seat-'+i,seen:[]}));
  const opening=create(seats.map(({name})=>({name})),rng);
  opening.phase='build';
  opening.turn=seats.length-1;
  const preview=roomView({game:opening,seats},0).game.nextFreightRoute;
  const game=apply(opening,opening.active,{type:'end'},rng);
  const contract=game.freight[0];
  assert.deepEqual(contract.route,preview);
  assert.deepEqual(contract.route,{origin:14,port:76});
  game.active=0;
  game.phase='build';
  game.buildings={47:{p:0,level:1},59:{p:0,level:1}};
  game.routes={61:0};
  game.players[0].hand=contract.cargo.map((amount,i)=>amount+(cost.route[i]??0));
  return {rng,game,seats};
}

test('Un contrato de ruta exige ambos puestos y una conexión propia sin cortes',()=>{
  const {game,rng}=routeTable();
  const {route}=game.freight[0];
  assert.equal(freightRouteAccess({...game,buildings:{}},0,route),'origin');
  assert.equal(freightRouteAccess({...game,buildings:{47:game.buildings[47]}},0,route),'port');
  for(const routes of [game.routes,{...game.routes,77:1}]){
    const blocked={...game,routes};
    assert.equal(freightRouteAccess(blocked,0,route),'route');
    assert.equal(canShip(blocked,0,0),false);
    assert.throws(()=>apply(blocked,0,{type:'ship',at:0},rng),/puerto habilitado/);
  }
  const connected=apply(game,0,{type:'route',at:77},rng);
  const rivalPost={...connected,buildings:{...connected.buildings,48:{p:1,level:1}}};
  assert.equal(canShip(rivalPost,0,0),false);
  assert.equal(canShip(connected,0,0),true);
  const delivered=apply(connected,0,{type:'ship',at:0},rng);
  assert.equal(delivered.lastTrade.port,route.port);
  assert.equal(points(delivered,0),points(connected,0)+1);
  assert.deepEqual(delivered.players[0].hand,[0,0,0,0,0,4]);
});

test('La mesa local restaura una ruta incompleta y guarda el embarque al conectarla',async t=>{
  const {game,seats}=routeTable();
  const data=new Map([['mercado-bot-table-v2',JSON.stringify({game,seats,code:'LOCAL',seq:0})]]);
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)
  }});
  t.after(()=>storage?Object.defineProperty(globalThis,'localStorage',storage):delete globalThis.localStorage);
  const {localRequest}=await import('../local.mjs?route-contract');
  const path='room/LOCAL/action';
  assert.equal(localRequest('checkpoint').room.game.shipmentRoute[0],'route');
  assert.throws(()=>localRequest(path,{type:'ship',at:0}),/puerto habilitado/);
  assert.equal(localRequest(path,{type:'route',at:77}).game.shipments[0],true);
  assert.equal(localRequest(path,{type:'ship',at:0}).game.freight[0].owner,0);
  assert.equal(JSON.parse(data.get('mercado-bot-table-v2')).game.players[0].deliveries,1);
});

test('La sala privada valida la ruta y conserva el embarque al reconectar',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mercado-route-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const {game,seats}=routeTable();
  const code='AB1234',last=1_850_000_000_000;
  const options={dataDirectory:directory,now:()=>last,tickMs:0};
  await writeFile(join(directory,code+'.json'),JSON.stringify({game,seats,code,last,seq:0}));
  const service=createMercadoServer(options);
  const path='/api/room/'+code, action=path+'/action', token=seats[0].token;
  const ship={type:'ship',at:0,key:'deliver'};
  assert.equal((await call(service,path,undefined,token)).room.game.shipmentRoute[0],'route');
  assert.equal((await call(service,action,ship,token)).status,400);
  assert.equal((await call(service,action,{type:'route',at:77,key:'connect'},token)).room.game.shipments[0],true);
  assert.equal((await call(service,action,ship,token)).room.game.freight[0].owner,0);
  const restored=await call(createMercadoServer(options),path,undefined,seats[1].token);
  assert.equal(restored.room.game.lastTrade.port,game.freight[0].route.port);
  assert.equal(restored.room.game.players[0].deliveries,1);
});

test('Una sala privada llega a una victoria y conserva asientos y acciones al reiniciar',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mercado-rooms-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  let time=1_850_000_000_000,seed=73;
  const now=()=>time;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const options={dataDirectory:directory,now,rng,tickMs:0};
  let service=createMercadoServer(options);
  const host=await call(service,'/api/create',{name:'Luz',size:3,settings:{format:'quick'}});
  assert.equal(host.status,200);
  const code=host.room.code,path='/api/room/'+code,actionPath=path+'/action';
  const [guest,visitor]=await Promise.all(['Sol','Nico'].map(name=>call(service,'/api/join',{name,code})));
  const seats=[host,guest,visitor].sort((a,b)=>a.room.me-b.room.me);
  assert.equal(new Set(seats.map(s=>s.room.me)).size,3);
  assert.equal((await call(service,path,undefined,'incorrect')).status,401);
  const start=await call(service,actionPath,{type:'start',key:'opening'},host.token);
  assert.equal(start.status,200);
  assert.equal(start.room.game.goal,7);
  const load=async()=>{
    const disk=JSON.parse(await readFile(join(directory,code+'.json'),'utf8'));
    return disk.game;
  };
  let game=await load();
  const first=game.active,phase=game.phase;
  const opening={...automatic(game,first),key:'first-placement',expected:{turn:game.turn,step:game.step,phase}};
  const played=await call(service,actionPath,opening,seats[first].token);
  assert.equal(played.status,200);
  const original=await load();
  assert.equal(original.phase,'setupRoute');
  time+=180000;
  service=createMercadoServer(options);
  const rejoined=await call(service,path,undefined,seats[first].token);
  assert.equal(rejoined.status,200);
  assert.equal(rejoined.room.me,first);
  assert.equal(rejoined.room.game.id,original.id);
  assert.ok(rejoined.room.deadline>time);
  assert.equal(rejoined.room.game.players[(first+1)%3].hand,undefined);
  const repeated=await call(service,actionPath,opening,seats[first].token);
  assert.equal(repeated.status,200);
  assert.equal(repeated.room.seq,rejoined.room.seq);
  assert.equal((await call(service,actionPath,{...opening,key:'different-key'},seats[first].token)).status,409);
  game=await load();
  let decisions=0;
  for(let i=0;i<2800&&game.winner===null;i++){
    const p=game.phase==='discard'?game.discard.findIndex(Boolean):game.active;
    const action=automatic(game,p,decisions);
    const key='turn-'+i;
    let result=await call(service,actionPath,{...action,key},seats[p].token);
    assert.equal(result.status,200,JSON.stringify({i,action,error:result.error}));
    const updated=await load();
    decisions=updated.phase===game.phase&&updated.turn===game.turn&&updated.active===game.active?decisions+1:0;
    game=updated;
  }
  assert.notEqual(game.winner,null);
  const after=await call(createMercadoServer(options),path,undefined,host.token);
  assert.equal(after.room.game.winner,game.winner);
  assert.equal(after.room.game.phase,'finished');
});

test('Una sala ilegible se conserva y las demás se recuperan al arrancar',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mercado-recovery-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const options={dataDirectory:directory,tickMs:0};
  const host=await call(createMercadoServer(options),'/api/create',{name:'Luz',size:3});
  const code=host.room.code;
  const damaged=join(directory,code==='AAAAAA'?'BBBBBB.json':'AAAAAA.json');
  await writeFile(damaged,'{"interrumpido":');
  const restarted=createMercadoServer(options);
  const recovered=await call(restarted,'/api/room/'+code,undefined,host.token);
  assert.equal(recovered.status,200);
  assert.equal(recovered.room.code,code);
  assert.equal(await readFile(damaged,'utf8'),'{"interrumpido":');
});

test('Una invitación y un asiento caducan aunque todavía no haya pasado el limpiador',async ()=>{
  let time=1_850_000_000_000;
  const server=createMercadoServer({tickMs:0,now:()=>time});
  const host=await call(server,'/api/create',{name:'Luz',size:3});
  const code=host.room.code;
  time+=7*24*3600*1000+1;
  assert.equal((await call(server,'/api/join',{name:'Sol',code})).status,400);
  assert.equal((await call(server,'/api/room/'+code,undefined,host.token)).status,401);
});


test('Un archivo con una partida incompleta queda aislado de las salas sanas',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mercado-game-recovery-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const options={dataDirectory:directory,tickMs:0};
  const server=createMercadoServer(options);
  const healthy=await call(server,'/api/create',{name:'Luz',size:3});
  const damaged=await call(server,'/api/create',{name:'Sol',size:3});
  const path=join(directory,damaged.room.code+'.json');
  const saved=JSON.parse(await readFile(path,'utf8'));
  saved.game={phase:'build'};
  const content=JSON.stringify(saved);
  await writeFile(path,content);

  const restarted=createMercadoServer(options);
  assert.equal((await call(restarted,'/api/room/'+healthy.room.code,undefined,healthy.token)).status,200);
  assert.equal((await call(restarted,'/api/room/'+damaged.room.code,undefined,damaged.token)).status,401);
  assert.equal(await readFile(path,'utf8'),content);
});

test('Una oferta restaurada vence según el reloj de la sala',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mercado-reloj-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const {game,seats,rng}=routeTable();
  game.players[0].hand[0]=2;
  game.players[1].hand[1]=2;
  const code='AB1234',path='/api/room/'+code;
  let time=1_850_000_000_000;
  const options={dataDirectory:directory,now:()=>time,rng,tickMs:0};
  await writeFile(join(directory,code+'.json'),JSON.stringify({game,seats,code,last:time,seq:0}));
  const service=createMercadoServer(options);
  const proposed=await call(service,path+'/action',{
    type:'offer',to:1,give:[1,0,0,0,0,0],get:[0,1,0,0,0,0],key:'ofrecer-madera'
  },seats[0].token);
  assert.equal(proposed.status,200);
  const [offer]=proposed.room.game.offers;
  assert.equal(offer.until,time+45000);
  time=offer.until-1;
  const restarted=createMercadoServer(options);
  const before=await call(restarted,path,undefined,seats[1].token);
  assert.deepEqual(before.room.game.offers,[offer]);
  assert.equal(before.room.seats[1].online,true);
  time=offer.until;
  const expired=await call(restarted,path,undefined,seats[1].token);
  assert.deepEqual(expired.room.game.offers,[]);
  const rejected=await call(restarted,path+'/action',{type:'accept',id:offer.id,key:'aceptar-tarde'},seats[1].token);
  assert.equal(rejected.status,400);
  const after=await call(restarted,path,undefined,seats[1].token);
  assert.equal(after.room.seq,proposed.room.seq);
  assert.deepEqual(after.room.game.players[1].hand,before.room.game.players[1].hand);
});

test('Una construcción rechazada por el guardado se puede reintentar una sola vez',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mercado-reintento-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const time=1_850_000_000_000;
  const {game,seats,rng}=routeTable();
  const options={dataDirectory:directory,now:()=>time,rng,tickMs:0};
  const code='AB1234',path='/api/room/'+code,token=seats[0].token;
  const filename=join(directory,code+'.json');
  await writeFile(filename,JSON.stringify({game,seats,code,last:time,seq:0}));
  const service=createMercadoServer(options);
  const opened=await call(service,path,undefined,token);
  const original=await readFile(filename,'utf8');
  const intent={type:'route',at:77,key:'conectar-ruta'};
  await mkdir(filename+'.tmp');

  const failed=await call(service,path+'/action',intent,token);
  assert.equal(failed.status,503);
  assert.equal(failed.code,'room-save-failed');
  assert.equal(await readFile(filename,'utf8'),original);
  const unchanged=await call(service,path,undefined,token);
  assert.equal(unchanged.room.seq,opened.room.seq);
  assert.equal(unchanged.room.game.routes[intent.at],undefined);

  await rm(filename+'.tmp',{recursive:true});
  const recovered=await call(service,path+'/action',intent,token);
  assert.equal(recovered.status,200);
  assert.equal(recovered.room.seq,opened.room.seq+1);
  assert.equal(recovered.room.game.routes[intent.at],0);

  const restarted=createMercadoServer(options);
  const repeated=await call(restarted,path+'/action',intent,token);
  assert.equal(repeated.status,200);
  assert.equal(repeated.room.seq,recovered.room.seq);
  assert.equal(repeated.room.game.routes[intent.at],0);
});
