import assert from 'node:assert/strict';
import {once} from 'node:events';
import {cp,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {createMercadoServer} from '../server.mjs';

test('Dos asientos recuperan su sala por HTTP después de reiniciar el servidor',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mercado-http-'));
  let dataDirectory=join(directory,'original');
  let server;
  async function stop(){
    if(server?.listening)await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
  }
  t.after(async ()=>{
    await stop();
    await rm(directory,{recursive:true,force:true});
  });
  let seed=4;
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

  async function play(seat,type,move,key){
    const response=await request(roomPath+'/action',{type,at:move,key},seat.body.token);
    assert.equal(response.status,200);
    return response.body;
  }
  assert.equal(started.body.game.active,0);
  const post=started.body.game.moves.post[0];
  const placed=await play(host,'post',post,'puesto-luz');
  const route=placed.game.moves.route[0];
  const advanced=await play(host,'route',route,'ruta-luz');
  assert.equal(advanced.game.active,1);
  const guestView=await request(roomPath,undefined,guest.body.token);
  const guestPost=guestView.body.game.moves.post[0];
  const played=await play(guest,'post',guestPost,'puesto-sol');
  assert.equal(played.game.phase,'setupRoute');

  await stop();
  const backup=join(directory,'recuperada');
  await cp(dataDirectory,backup,{recursive:true,errorOnExist:true,force:false});
  dataDirectory=backup;
  base=await start();
  const seats=[host,guest];
  const restored=await Promise.all(seats.map(({body})=>request(roomPath,undefined,body.token)));
  for(const [seat,result] of restored.entries()){
    assert.equal(result.status,200);
    assert.equal(result.body.me,seat);
    assert.equal(result.body.seq,played.seq);
    assert.equal(result.body.code,code);
    assert.equal(result.body.game.phase,'setupRoute');
    assert.equal(result.body.game.buildings[post].p,0);
    assert.equal(result.body.game.routes[route],0);
    assert.equal(result.body.game.buildings[guestPost].p,1);
    assert.equal(result.body.game.players[1-seat].hand,undefined);
  }
  const repeated=await request(roomPath+'/action',{type:'post',at:guestPost,key:'puesto-sol'},guest.body.token);
  assert.equal(repeated.status,200);
  assert.equal(repeated.body.seq,played.seq);
  const guestRoute=restored[1].body.game.moves.route[0];
  const continued=await play(guest,'route',guestRoute,'ruta-sol');
  assert.equal(continued.seq,played.seq+1);

  // Both seats should see the guest’s first move after recovery.
  const resumedViews=await Promise.all(seats.map(({body})=>request(roomPath,undefined,body.token)));
  for(const [seat,result] of resumedViews.entries()){
    assert.equal(result.status,200);
    assert.equal(result.body.me,seat);
    assert.equal(result.body.seq,continued.seq);
    assert.equal(result.body.game.routes[guestRoute],1);
    assert.equal(result.body.game.phase,continued.game.phase);
    assert.equal(result.body.game.active,continued.game.active);
    assert.equal(result.body.game.players[1-seat].hand,undefined);
  }
});
