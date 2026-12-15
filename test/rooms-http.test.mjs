import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {createMercadoServer} from '../server.mjs';

test('Dos asientos recuperan su sala por HTTP después de reiniciar el servidor',async t=>{
  const dataDirectory=await mkdtemp(join(tmpdir(),'mercado-http-'));
  let server;
  async function stop(){
    if(server?.listening)await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
  }
  t.after(async ()=>{
    await stop();
    await rm(dataDirectory,{recursive:true,force:true});
  });
  let seed=73;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  async function start(){
    server=createMercadoServer({dataDirectory,tickMs:0,rng});
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    return 'http://127.0.0.1:'+server.address().port;
  }
  let base=await start();
  async function request(path,body,token){
    const headers={};
    if(token)headers.authorization=token;
    if(body)headers['content-type']='application/json';
    const response=await fetch(base+path,{
      method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined
    });
    return {status:response.status,body:await response.json()};
  }
  const host=await request('/api/create',{name:'Luz',size:3});
  assert.equal(host.status,200);
  const code=host.body.room.code;
  const guest=await request('/api/join',{name:'Sol',code});
  assert.equal(guest.status,200);
  const roomPath='/api/room/'+code;
  const action={type:'start',key:'abrir-sala'};
  const started=await request(roomPath+'/action',action,host.body.token);
  assert.equal(started.status,200);
  assert.equal(started.body.game.phase,'setupPost');

  await stop();
  base=await start();
  const seats=[host,guest];
  const restored=await Promise.all(seats.map(({body})=>request(roomPath,undefined,body.token)));
  for(const [seat,result] of restored.entries()){
    assert.equal(result.status,200);
    assert.equal(result.body.me,seat);
    assert.equal(result.body.seq,started.body.seq);
    assert.equal(result.body.code,code);
    assert.equal(result.body.game.phase,'setupPost');
  }
  const repeated=await request(roomPath+'/action',action,host.body.token);
  assert.equal(repeated.status,200);
  assert.equal(repeated.body.seq,started.body.seq);
});
