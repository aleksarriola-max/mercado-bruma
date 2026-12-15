import assert from 'node:assert/strict';
import {test} from 'node:test';
import {boardLayout,createBoard3D} from '../board3d.mjs';
import {create} from '../engine.mjs';
import * as three from '../vendor/three.module.min.js';

function makeGame(seed){
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  return create([{name:'Luz'},{bot:true},{bot:true}],rng);
}

test('La cámara 3D proyecta regiones, cruces y puertos para varios mapas y anchos',t=>{
  let rendered,board;
  t.after(()=>board?.dispose());
  class Renderer {
    domElement={className:'',setAttribute(){},addEventListener(){}};
    setPixelRatio(){}
    setSize(){}
    render(scene,camera){rendered={scene,camera};}
    dispose(){}
  }
  class Observer {observe(){} disconnect(){}}
  for(const [key,value] of Object.entries({
    ResizeObserver:Observer,matchMedia:()=>({matches:true,addEventListener(){},removeEventListener(){}}),
    requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},devicePixelRatio:1
  })){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  board=createBoard3D({...three,WebGLRenderer:Renderer},{onLoss:()=>{}});
  for(let seed=1;seed<=12;seed++){
    const game=makeGame(seed);
    const layout=boardLayout(game.map);
    assert.equal(layout.docks.size,11);
    assert.equal(layout.lanes.length,2);
    assert.equal(layout.points.length,game.map.vertices.length);
    assert.ok(layout.radius>3);
    const markers=[
      ...game.map.tiles.map((_,region)=>({region})),
      ...game.map.vertices.map((_,vertex)=>({vertex})),
      ...game.map.ports.map(({e:port})=>({port})),
      ...game.map.edges.map((_,edge)=>({edge})),
      ...game.map.lanes.map((_,lane)=>({lane})),
    ].map(position=>({element:{style:{}},...position}));
    for(const width of [360,840]){
      const stage={clientWidth:width,clientHeight:width/(width<600?1.12:1.37),prepend(){},classList:{add(){},toggle(name,on){this[name]=on;},contains(name){return !!this[name];}},addEventListener(){}};
      board.mount(stage,game,markers,null,null);
      assert.ok(rendered.scene.children.length>=5);
      assert.equal(rendered.camera.isPerspectiveCamera,true);
      for(const {element:{style}} of markers){
        assert.ok(parseFloat(style.left)>0&&parseFloat(style.left)<100,JSON.stringify(style));
        assert.ok(parseFloat(style.top)>0&&parseFloat(style.top)<100,JSON.stringify(style));
      }
      const previous=markers[0].element.style.left;
      board.controls.move(40,10);
      assert.notEqual(markers[0].element.style.left,previous);
      board.controls.reset();
      assert.equal(markers[0].element.style.left,previous);
    }
  }
});
