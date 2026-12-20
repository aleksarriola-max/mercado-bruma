import assert from 'node:assert/strict';
import {test} from 'node:test';
import {boardLayout,createBoard3D} from '../board3d.mjs';
import {create} from '../engine.mjs';
import * as three from '../vendor/three.module.min.js';

function makeGame(seed){
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  return create([{name:'Luz'},{bot:true},{bot:true}],rng);
}

test('El tablero 3D respeta el encuadre, la pose del Dragón vigía y la visibilidad',t=>{
  let rendered,board,frame,intersect,time=0,frames=0;
  const motion={matches:true,addEventListener(){},removeEventListener(){}};
  t.after(()=>board?.dispose());
  class Renderer {
    domElement={className:'',setAttribute(){},addEventListener(){}};
    setPixelRatio(){}
    setSize(){}
    render(scene,camera){rendered={scene,camera};frames++;}
    dispose(){}
  }
  class Observer {observe(){} disconnect(){}}
  for(const [key,value] of Object.entries({
    ResizeObserver:Observer,IntersectionObserver:class extends Observer{constructor(callback){super();intersect=callback;}},
    matchMedia:()=>motion,document:{hidden:false},performance:{now:()=>time},
    requestAnimationFrame:callback=>{frame=callback;return 1;},cancelAnimationFrame:()=>{},devicePixelRatio:1
  })){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  const listeners=new Map();
  const pointerHost={setPointerCapture(){},hasPointerCapture(){return false;},
    addEventListener(type,handler){listeners.set(type,handler);}};
  board=createBoard3D({...three,WebGLRenderer:Renderer},{onLoss:()=>{},pointerHost});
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

  const game=makeGame(73);
  game.phase='build';
  const stage={clientWidth:840,clientHeight:610,isConnected:true,prepend(){},
    classList:{add(){},toggle(){},contains(){return false;}},addEventListener(){}};
  const markers=game.map.tiles.map((_,region)=>({region,element:{style:{}}}));
  board.mount(stage,game,markers,null,null);
  const nearCenter=markers.find(({element:{style}})=>
    Math.abs(parseFloat(style.left)-50)<20&&Math.abs(parseFloat(style.top)-50)<20);
  assert.ok(nearCenter);
  game.production=[nearCenter.region];
  motion.matches=false;
  board.controls.move(12,0);
  board.mount(stage,game,markers,null,{rolled:true});
  const manual=rendered.camera.position.clone();
  frame(time+=1330);
  assert.ok(rendered.camera.position.equals(manual),'La producción debe respetar el ángulo manual');

  board.controls.reset();
  board.mount(stage,game,markers,null,{rolled:true});
  const reset=rendered.camera.position.clone();
  frame(time+=1330);
  assert.ok(rendered.camera.position.distanceTo(reset)>.1,'Restablecer la cámara vuelve a habilitar el acercamiento');
  const focused=rendered.camera.position.clone();
  board.mount({...stage},game,markers,null,{rolled:false});
  assert.ok(rendered.camera.position.distanceTo(focused)<.001,'Actualizar la presencia conserva el acercamiento');
  frame(time+=1000);
  assert.ok(rendered.camera.position.distanceTo(reset)<.001,'La animación vuelve al encuadre inicial');

  board.mount(stage,game,markers,null,{rolled:true});
  frame(time+=1330);
  board.detach();
  board.mount(stage,game,markers,null,null);
  assert.ok(rendered.camera.position.distanceTo(reset)<.001,'Salir del mapa 3D cancela el acercamiento');

  board.mount({...stage,contains:()=>true},game,markers,null,null);
  const pointer=(type,pointerId,clientX,clientY)=>listeners.get(type)({
    pointerId,clientX,clientY,pointerType:'touch',button:0,target:{closest:()=>null}
  });
  const orbitCenter=new three.Vector3(0,.35,0);
  const direction=reset.clone().sub(orbitCenter).normalize();
  pointer('pointerdown',1,120,100);
  pointer('pointerdown',2,220,100);
  board.mount({...stage,contains:()=>true},game,markers,null,{rolled:false});
  pointer('pointermove',2,244,100);
  const pinched=rendered.camera.position.clone();
  assert.ok(pinched.distanceTo(orbitCenter)<reset.distanceTo(orbitCenter));
  assert.ok(direction.distanceTo(pinched.clone().sub(orbitCenter).normalize())<.001);
  pointer('pointermove',2,220,100);
  assert.ok(rendered.camera.position.distanceTo(reset)<.001);
  pointer('pointercancel',2,220,100);
  pointer('pointermove',1,149,100);
  assert.ok(direction.distanceTo(rendered.camera.position.clone().sub(orbitCenter).normalize())>.01);
  board.controls.reset();
  assert.ok(rendered.camera.position.distanceTo(reset)<.001);
  board.detach();
  board.mount({...stage,contains:()=>true},game,markers,null,null);
  pointer('pointermove',1,172,100);
  assert.ok(rendered.camera.position.distanceTo(reset)<.001);

  board.mount(stage,game,markers,null,null);
  const dragon=rendered.scene.getObjectByName('Dragón vigía');
  const start=dragon.rotation.y;
  game.auditor=(game.auditor+1)%game.map.tiles.length;
  assert.equal(board.mount(stage,game,markers,null,{auditor:true}),1.5);
  assert.equal(dragon.rotation.y,start,'El dragón conserva su orientación al despegar');
  frame(time+=1500);
  const landing=dragon.rotation.y;
  assert.notEqual(landing,start,'El dragón se orienta hacia la región nueva');
  frame(time+=65);
  assert.equal(dragon.rotation.y,landing,'La pose no cambia al terminar el vuelo');
  motion.matches=true;
  board.mount(stage,game,markers,null,null);
  assert.equal(dragon.rotation.y,landing,'La actualización con movimiento reducido conserva la pose');

  motion.matches=false;
  board.mount(stage,game,markers,null,null);
  intersect([{target:stage,isIntersecting:false}]);
  const hiddenFrames=frames;
  frame(time+=65);
  assert.equal(frames,hiddenFrames,'El tablero fuera de pantalla no vuelve a dibujarse');
  intersect([{target:stage,isIntersecting:true}]);
  assert.equal(frames,hiddenFrames+1,'El tablero se dibuja al volver a estar visible');
  frame(time+=65);
  assert.equal(frames,hiddenFrames+2,'El ciclo de animación se reanuda');
});
