import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Readable} from 'node:stream';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {automatic} from '../engine.mjs';
import {createMercadoServer} from '../server.mjs';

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
