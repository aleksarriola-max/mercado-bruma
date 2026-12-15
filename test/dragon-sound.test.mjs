import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createSound} from '../sound.mjs';

test('El aterrizaje solo suena con efectos activos y respeta el momento del tablero',async t=>{
  const starts=[];
  let effects=true;
  const gain=()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}},connect(){}});
  class AudioContext {
    state='running';
    currentTime=2;
    destination={};
    createGain(){return gain();}
    createOscillator(){
      return {frequency:{},connect(){},start(time){starts.push(time);},stop(){}};
    }
  }
  const globals={
    window:{AudioContext},
    document:{hidden:false},
    localStorage:{getItem:()=>JSON.stringify({effects})}
  };
  for(const [name,value] of Object.entries(globals)){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name]);
  }
  const sound=createSound();
  await sound.unlock();
  sound.play(null);
  assert.equal(starts.length,0);
  sound.play({auditor:true},1.5);
  assert.deepEqual(starts,[3.515,3.575]);
  sound.play({auditor:true});
  assert.deepEqual(starts.slice(2),[2.015,2.075]);
  document.hidden=true;
  sound.play({auditor:true});
  assert.equal(starts.length,4);
  document.hidden=false;
  effects=false;
  const muted=createSound();
  await muted.unlock();
  muted.play({auditor:true});
  assert.equal(starts.length,4);
});
