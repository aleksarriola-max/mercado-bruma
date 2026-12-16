import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSound} from '../sound.mjs';

function audioFixture(t){
  const starts=[],stops=[];
  const settings={effects:true,reduced:false,time:2};
  const gain=()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}},connect(){}});
  class AudioContext {
    state='running';
    get currentTime(){return settings.time;}
    destination={};
    createGain(){return gain();}
    createOscillator(){
      return {frequency:{},connect(){},
        start(time){starts.push([time,this.frequency.value]);},
        stop(time){stops.push([time,this.frequency.value]);}};
    }
  }
  const globals={
    window:{AudioContext,matchMedia:()=>({matches:settings.reduced})},
    document:{hidden:false},
    localStorage:{getItem:()=>JSON.stringify({effects:settings.effects})}
  };
  for(const [name,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name]);
  }
  return {starts,stops,settings};
}

test('El aterrizaje solo suena con efectos activos y respeta el momento del tablero',async t=>{
  const {starts,settings}=audioFixture(t);
  const sound=createSound();
  await sound.unlock();
  sound.play(null);
  assert.equal(starts.length,0);
  sound.play({auditor:true},1.5);
  assert.deepEqual(starts.map(([time])=>time),[3.515,3.575]);
  sound.play({auditor:true});
  assert.deepEqual(starts.slice(2).map(([time])=>time),[2.015,2.075]);
  document.hidden=true;
  sound.play({auditor:true});
  assert.equal(starts.length,4);
  document.hidden=false;
  settings.effects=false;
  const muted=createSound();
  await muted.unlock();
  muted.play({auditor:true});
  assert.equal(starts.length,4);
});

test('Las monedas y mercancías tienen señales distintas después de los dados',async t=>{
  const {starts,settings}=audioFixture(t);
  const sound=createSound();
  await sound.unlock();
  sound.play({rolled:true,cargo:[0],coins:0});
  assert.equal(starts.length,3);

  starts.length=0;
  sound.play({rolled:true,cargo:[1],coins:0});
  assert.equal(starts.length,4);
  const [cargo]=starts.slice(3);

  starts.length=0;
  sound.play({rolled:true,cargo:[0],coins:1});
  assert.equal(starts.length,5);
  const [first,second]=starts.slice(3);
  assert.ok(first[0]>.8+starts[0][0]&&second[0]>first[0]);
  assert.notEqual(first[1],cargo[1]);

  starts.length=0;
  settings.reduced=true;
  sound.play({rolled:true,cargo:[0],coins:1});
  assert.equal(starts.length,5);
  assert.ok(starts[3][0]<first[0]&&starts[3][0]>starts[2][0]);
});

test('Silenciar y ocultar la pestaña cancela los efectos que aún no han empezado',async t=>{
  const {starts,stops,settings}=audioFixture(t);
  const sound=createSound();
  await sound.unlock();
  sound.play({rolled:true,coins:1});
  settings.time=2.3;
  document.hidden=true;
  sound.mix();
  const coinFrequencies=starts.slice(3).map(([,frequency])=>frequency);
  assert.deepEqual(stops.filter(([time])=>time===settings.time).map(([,frequency])=>frequency),coinFrequencies);

  document.hidden=false;
  sound.mix();
  assert.equal(starts.length,5);
  sound.play({auditor:true},1.5);
  settings.time=2.5;
  await sound.toggle('effects');
  const dragonFrequencies=starts.slice(5).map(([,frequency])=>frequency);
  assert.deepEqual(stops.filter(([time])=>time===settings.time).map(([,frequency])=>frequency),dragonFrequencies);
  await sound.toggle('effects');
  assert.equal(starts.length,10);
});
