// Map coordinates stay authoritative for graphics, keyboard controls and game actions.
const height=0.40;
const seaLevel=-0.04;
const dragonFlightMs=1500;
const seatColors=[0xe98568,0x8eca9c,0xf0c769,0xb6a9ed];
const landColors=[0x5c8060,0xc4a05f,0x96ae74,0xb77b5d,0x788a8e,0xc8ad82];
const clampBoard=(value,min,max)=>Math.min(max,Math.max(min,value));
const fraction=n=>n-Math.floor(n);
const terrainNoise=(i,j)=>fraction(Math.sin(i*47.173+j*91.731)*18273.152);

export function boardLayout(map){
  const {vertices,edges,tiles,ports}=map;
  const cx=(Math.min(...vertices.map(v=>v.x))+Math.max(...vertices.map(v=>v.x)))/2;
  const cz=(Math.min(...vertices.map(v=>v.y))+Math.max(...vertices.map(v=>v.y)))/2;
  const xy=v=>[(v.x-cx)/55,(v.y-cz)/55];
  const points=vertices.map(xy);
  const centers=tiles.map(xy);
  const docks=new Map(ports.map(({e})=>{
    const {a,b,tiles:side}=edges[e];
    const [x,z]=[(points[a][0]+points[b][0])/2,(points[a][1]+points[b][1])/2];
    const [tx,tz]=centers[side[0]];
    const distance=Math.hypot(x-tx,z-tz);
    const nx=(x-tx)/distance,nz=(z-tz)/distance;
    return [e,{x,z,nx,nz,marker:[x+nx*.79,z+nz*.79]}];
  }));
  const radius=Math.max(...points.map(p=>Math.hypot(...p)),...Array.from(docks.values(),p=>Math.hypot(...p.marker)));
  const lanes=(map.lanes??[]).map(lane=>{
    const {marker}=docks.get(lane.port),to=points[lane.landing];
    return {from:marker,to,middle:marker.map((v,i)=>(v+to[i])/2)};
  });
  return {points,centers,docks,radius,lanes};
}

function mesh(T,geometry,material,parent,x,y,z,sx=1,sy=1,sz=1,angle=0){
  const object=new T.Mesh(geometry,material);
  object.position.set(x,y,z);
  object.scale.set(sx,sy,sz);
  object.rotation.y=angle;
  parent.add(object);
  return object;
}

function waterMaterial(T){
  return new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec2 sea;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.0);
        sea=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 sea;
      void main(){
        vec2 p=sea;
        float swell=sin(p.x*2.7+p.y*1.7+time*.85)+sin(p.x*1.3-p.y*3.5-time*.6);
        float lines=sin(p.y*17.+p.x*11.+sin(p.x*5.+time)*2.2+swell-time*1.8);
        float streak=pow(max(0.,lines),14.)*(.28+.72*fract(sin(floor(p.x*7.)+floor(p.y*7.)*32.7)*43758.5));
        float light=max(0.,1.-length((p+vec2(3.,2.))*vec2(.10,.15)));
        vec3 water=mix(vec3(.025,.115,.164),vec3(.055,.285,.313),light);
        water+=(swell*.010+streak*.012)*vec3(.5,1.,1.);
        gl_FragColor=vec4(water,1.);
        #include <colorspace_fragment>
      }`
  });
}

export function createBoard3D(T,{onLoss,pointerHost,seatColor=(_,i)=>seatColors[i]}){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.domElement.className='island-canvas';
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    onLoss();
  });
  const scene=new T.Scene();
  scene.background=new T.Color(0x123749);
  const camera=new T.PerspectiveCamera(35,1,.1,130);
  scene.add(new T.HemisphereLight(0xffefd2,0x3d5b65,2.05));
  const sunlight=new T.DirectionalLight(0xffe0ad,2.1);
  sunlight.position.set(-3,9,-4);
  scene.add(sunlight);
  const sharedGeometries=new Set();
  const own=geometry=>(sharedGeometries.add(geometry),geometry);
  const mat=color=>new T.MeshStandardMaterial({color,roughness:.94,flatShading:true});
  const cube=own(new T.BoxGeometry(1,1,1));
  const pine=own(new T.ConeGeometry(1,1,5));
  const roof=own(new T.ConeGeometry(1,1,4));
  const stone=own(new T.DodecahedronGeometry(1,0));
  const post=own(new T.CylinderGeometry(1,1,1,6));
  const wave=waterMaterial(T);
  const ocean=mesh(T,own(new T.PlaneGeometry(180,180)),wave,scene,0,seaLevel,0);
  ocean.rotation.x=-Math.PI/2;
  const land=landColors.map(mat);
  const rock=mat(0x726350),sand=mat(0xd2bc8b),foam=mat(0x86bfb7),fog=mat(0x6f8f91);
  const fir=[mat(0x2d584e),mat(0x587951),mat(0x85965a)];
  const props=[fir[0],mat(0xd1ae65),fir[2],mat(0x87503b),mat(0x58626a),mat(0xa28c71)];
  const wood=mat(0x76503a),wall=mat(0xe8d1a6),waterline=mat(0x315e62);
  const near=[0x2f525b,0x8a5939,0xf5e7bd].map(mat);
  const playerColors=new Map();
  function pieceColor(game,index){
    const color=seatColor(game.players[index],index);
    if(!playerColors.has(color))playerColors.set(color,mat(color));
    return playerColors.get(color);
  }
  const shadowMaterial=new T.MeshBasicMaterial({color:0x253b32,opacity:.30,transparent:true,depthWrite:false});
  const shadowGeometry=own(new T.CircleGeometry(1,10));
  const scales=mat(0x243f47),copper=mat(0xb36f48),eyes=mat(0xffd37e);
  copper.side=T.DoubleSide;
  const dragon=new T.Group();
  dragon.name='Dragón vigía';
  dragon.visible=false;
  scene.add(dragon);
  const dragonShadow=mesh(T,shadowGeometry,shadowMaterial,scene,0,height+.018,0,.55,.32,1);
  dragonShadow.rotation.x=-Math.PI/2;
  dragonShadow.visible=false;
  mesh(T,stone,scales,dragon,0,.2,0,.32,.28,.61);
  mesh(T,stone,copper,dragon,0,.17,.13,.21,.16,.31);
  for(const side of [-1,1]){
    mesh(T,cube,scales,dragon,side*.12,.08,-.12,.095,.16,.19);
    mesh(T,cube,scales,dragon,side*.11,.08,.17,.08,.16,.17);
    mesh(T,pine,copper,dragon,side*.077,.51,.27,.056,.19,.055);
    mesh(T,stone,eyes,dragon,side*.094,.4,.365,.036,.034,.035);
  }
  mesh(T,stone,scales,dragon,0,.31,.20,.19,.3,.24);
  mesh(T,stone,scales,dragon,0,.41,.30,.22,.2,.23);
  mesh(T,cube,copper,dragon,0,.37,.415,.145,.083,.16);
  mesh(T,stone,scales,dragon,.06,.17,-.35,.13,.13,.29,-.35);
  mesh(T,stone,scales,dragon,.18,.14,-.49,.085,.09,.27,-.65);
  mesh(T,pine,copper,dragon,0,.36,-.13,.11,.14,.12);
  const wingShape=new T.Shape();
  wingShape.moveTo(0,0);
  wingShape.lineTo(.24,.17);
  wingShape.lineTo(.88,-.12);
  wingShape.quadraticCurveTo(.58,-.12,.63,-.40);
  wingShape.quadraticCurveTo(.37,-.31,.37,-.53);
  wingShape.lineTo(.07,-.28);
  wingShape.closePath();
  const wingGeometry=own(new T.ShapeGeometry(wingShape));
  const wings=[-1,1].map(side=>{
    const hinge=new T.Group();
    hinge.position.set(side*.13,.33,.04);
    dragon.add(hinge);
    const wing=new T.Mesh(wingGeometry,copper);
    wing.rotation.x=Math.PI/2;
    wing.scale.x=side;
    hinge.add(wing);
    return hinge;
  });
  let guarded=-1,dragonFlight=null,dragonHeading=.5;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let stage,world,dynamic,layout,mapKey,piecesKey,projection=[];
  let boats=[],cargoBoat=null,effects=[],departure=null,victoryOrbit=null,productionFocus=null;
  let initialPolar=.76,angle=-.43,polar=initialPolar,zoom=1,animation=0,lastFrame=-Infinity;
  let width=0,depth=0,viewDirty=true,manualView=false;
  const vector=new T.Vector3();
  const inverse=new T.Quaternion();
  const targetY=.35;
  let fitPoints=[];
  const observer=new ResizeObserver(()=>resize());
  let stageVisible=true;
  const visibilityObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
    const entry=entries.find(item=>item.target===stage);
    if(!entry||stageVisible===entry.isIntersecting)return;
    stageVisible=entry.isIntersecting;
    if(!stageVisible){
      if(animation)cancelAnimationFrame(animation);
      animation=0;
      return;
    }
    repaint(performance.now());
    scheduleFrame();
  }):null;
  const temp=new T.Object3D();

  function disposeGroup(group){
    group?.traverse(object=>{
      const g=object.geometry;
      if(g&&!sharedGeometries.has(g))g.dispose();
      if(object.isInstancedMesh)object.dispose();
    });
    group?.removeFromParent();
  }

  function polygon(vertices,heights,material,parent){
    const verts=[];
    for(let i=1;i<vertices.length-1;i++){
      for(const j of [0,i,i+1])verts.push(vertices[j][0],heights[j],vertices[j][1]);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geometry.computeVertexNormals();
    // Edge and ground faces can have either winding depending on the map.
    material.side=T.DoubleSide;
    return mesh(T,geometry,material,parent,0,0,0);
  }

  function terrain(map){
    disposeGroup(world);
    world=new T.Group();
    scene.add(world);
    layout=boardLayout(map);
    const {points,centers,docks}=layout;
    fitPoints=[...points,...Array.from(docks.values(),dock=>dock.marker)];
    const batches=new Map();
    function addInstance(geometry,material,x,y,z,sx,sy,sz,heading){
      const key=geometry.id+'-'+material.id;
      if(!batches.has(key))batches.set(key,{geometry,material,placements:[]});
      batches.get(key).placements.push([x,y,z,sx,sy,sz,heading]);
    }
    for(const lane of layout.lanes)seaTrail(lane,foam,world);
    map.tiles.forEach((tile,i)=>{
      const [x,z]=centers[i],kind=tile.g<0?5:tile.g;
      const corners=tile.vs.map(v=>points[v]);
      // The play surface uses exact engine vertices. The terrain props sit inside it.
      polygon(corners,corners.map(()=>height),tile.g===-2?fog:land[kind],world);
      corners.forEach(([px,pz],j)=>{
        const [qx,qz]=corners[(j+1)%corners.length];
        const rough=.018+terrainNoise(i,j)*.033;
        const ridge=[(px+qx)/2,(pz+qz)/2];
        // Low-profile hedges between regions leave space for roads and crossings.
        const len=Math.hypot(px-qx,pz-qz);
        addInstance(cube,rock,ridge[0],height+rough/2,ridge[1],len*.82,rough,.021,Math.atan2(pz-qz,qx-px));
      });
      for(let j=0;j<(kind===0?17:10);j++){
        const heading=j*2.4+i;
        const radius=(.46+terrainNoise(i,j+19)*.25)*(tile.island?.65:1);
        const px=x+Math.cos(heading)*radius,pz=z+Math.sin(heading)*radius;
        const size=.10+terrainNoise(i,j+51)*.14;
        if(kind===0){
          addInstance(post,wood,px,height+.10,pz,.02,.20,.02,0);
          addInstance(pine,fir[j%fir.length],px,height+.15+size,pz,size,size*2.1,size,heading);
        }else if(kind===1){
          addInstance(cube,props[kind],px,height+.034,pz,.24,.068,.085,Math.PI/5);
        }else{
          const tall=kind===4?size*2.1:size*.70;
          addInstance(stone,tile.g===-2?fog:props[kind],px,height+tall*.52,pz,size,tall,size*.78,heading);
          if(kind===2&&j%3===0)addInstance(stone,wall,px+.08,height+.048,pz,.057,.045,.048,heading);
        }
      }
    });
    map.edges.forEach(({a,b,tiles:adjacent})=>{
      if(adjacent.length!==1)return;
      const [x,z]=points[a],[u,v]=points[b];
      const [tx,tz]=centers[adjacent[0]];
      const mx=(x+u)/2,mz=(z+v)/2;
      const len=Math.hypot(mx-tx,mz-tz);
      const nx=(mx-tx)/len,nz=(mz-tz)/len;
      const outer=(d,bulge)=>[[x,z],[x+nx*d*.47,z+nz*d*.47],[mx+nx*d*bulge,mz+nz*d*bulge],[u+nx*d*.47,v+nz*d*.47],[u,v]];
      polygon(outer(.31,1.05),[seaLevel+.012,seaLevel+.012,seaLevel+.012,seaLevel+.012,seaLevel+.012],foam,world);
      polygon(outer(.23,1.10),[seaLevel+.024,seaLevel+.024,seaLevel+.024,seaLevel+.024,seaLevel+.024],sand,world);
      const mid=[mx+nx*.07,mz+nz*.07];
      polygon([[x,z],mid,[u,v],[u+nx*.09,v+nz*.09],[x+nx*.09,z+nz*.09]],
        [height,height-.10,height,seaLevel,seaLevel],rock,world);
    });
    for(const [id,{x,z,nx,nz}] of docks){
      if(map.ports.find(port=>port.e===id)?.g===-2)continue;
      const heading=Math.atan2(-nz,nx);
      mesh(T,cube,wood,world,x+nx*.37,height-.15,z+nz*.37,.77,.13,.21,heading);
      for(const sign of [-1,1]){
        mesh(T,post,wood,world,x+nx*.58+nz*.08*sign,height-.27,z+nz*.58-nx*.08*sign,.033,.54,.033,0);
        mesh(T,post,wood,world,x+nx*.17+nz*.08*sign,height-.20,z+nz*.17-nx*.08*sign,.026,.39,.026,0);
      }
    }
    for(const {geometry,material,placements} of batches.values()){
      const instances=new T.InstancedMesh(geometry,material,placements.length);
      placements.forEach(([x,y,z,sx,sy,sz,heading],i)=>{
        temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(0,heading,0);
        temp.updateMatrix();instances.setMatrixAt(i,temp.matrix);
      });
      world.add(instances);
    }
    boats=[0,1,2].map(i=>{
      const boat=new T.Group();
      mesh(T,cube,near[1],boat,0,.032,0,.25,.10,.61);
      mesh(T,cube,near[0],boat,0,.003,.06,.27,.035,.66);
      mesh(T,post,wood,boat,0,.25,0,.024,.50,.024);
      mesh(T,pine,near[2],boat,0,.24,.07,.19,.35,.25,Math.PI/2);
      world.add(boat);
      if(i===2){
        mesh(T,cube,wood,boat,-.065,.105,.12,.075,.075,.12);
        mesh(T,cube,sand,boat,.06,.10,.15,.085,.065,.10);
        boat.visible=false;
        cargoBoat=boat;
      }
      return {boat,offset:i*Math.PI+.42};
    }).slice(0,2);
  }

  function seaTrail({from,to},material,parent){
    const [x,z]=from,[u,v]=to;
    const length=Math.hypot(u-x,v-z);
    const dots=Math.max(4,Math.floor(length*8));
    for(let i=1;i<dots;i++){
      const t=i/dots;
      mesh(T,cube,material,parent,x+(u-x)*t,seaLevel+.033,z+(v-z)*t,.072,.018,.030,Math.atan2(z-v,u-x));
    }
  }

  function road(map,id,material,parent){
    const {a,b}=map.edges[id], [x,z]=layout.points[a], [u,v]=layout.points[b];
    const length=Math.hypot(u-x,v-z);
    return mesh(T,cube,material,parent,(u+x)/2,height+.052,(v+z)/2,length*.91,.09,.095,Math.atan2(z-v,u-x));
  }
  function house(id,level,material,parent,ghost=false){
    const [x,z]=layout.points[id],up=level===2;
    const group=new T.Group();
    group.position.set(x,height,z);
    parent.add(group);
    const size=up?.30:.23,stories=up?.40:.25;
    if(!ghost){
      const shadow=mesh(T,shadowGeometry,shadowMaterial,group,.035,.008,.04,.30,.24,1);
      shadow.rotation.x=-Math.PI/2;
    }
    mesh(T,cube,ghost?material:wall,group,0,stories/2,0,size,stories,size);
    mesh(T,roof,material,group,0,stories+.095,0,size*.80,.22,size*.80,Math.PI/4);
    if(!ghost){
      mesh(T,cube,wood,group,0,.075,size/2+.008,.075,.14,.026);
      if(up)mesh(T,post,material,group,.10,stories+.18,.01,.055,.22,.055);
    }
    return group;
  }

  function updatePieces(game,preview,change){
    const key=JSON.stringify([game.routes,game.buildings,game.auditor,game.fleets,preview]);
    if(key===piecesKey)return;
    piecesKey=key;
    disposeGroup(dynamic);
    dynamic=new T.Group();
    scene.add(dynamic);
    effects=[];
    for(const [id,p] of Object.entries(game.routes)){
      const way=road(game.map,id,pieceColor(game,p),dynamic);
      if(change?.routes.includes(id))effects.push({object:way,axis:'x',scale:way.scale.x,start:performance.now()});
    }
    for(const [id,b] of Object.entries(game.buildings)){
      const building=house(id,b.level,pieceColor(game,b.p),dynamic);
      if(change?.buildings.includes(id))effects.push({object:building,axis:'y',scale:1,start:performance.now()});
    }
    for(const [id,p] of Object.entries(game.fleets??{})){
      const lane=layout.lanes[id];
      seaTrail(lane,pieceColor(game,p),dynamic);
      const [x,z]=lane.middle;
      const heading=Math.atan2(lane.to[0]-lane.from[0],lane.to[1]-lane.from[1]);
      mesh(T,cube,wood,dynamic,x,.04,z,.24,.11,.49,heading);
      mesh(T,pine,pieceColor(game,p),dynamic,x,.24,z,.20,.32,.19,heading);
    }
    if(preview){
      if(preview.type==='fleet')seaTrail(layout.lanes[preview.at],sand,dynamic);
      else if(preview.type==='route')road(game.map,preview.at,sand,dynamic);
      else house(preview.at,preview.type==='exchange'?2:1,sand,dynamic,true);
    }
  }

  function resize(){
    if(!stage)return;
    width=stage.clientWidth;
    depth=stage.clientHeight;
    if(!width||!depth)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,width<600?1.35:1.55));
    renderer.setSize(width,depth,false);
    camera.aspect=width/depth;
    camera.updateProjectionMatrix();
    viewDirty=true;
    repaint(performance.now());
  }
  function repaint(time=0){
    if(!width||!depth||!layout)return;
    if(victoryOrbit){
      const t=clampBoard((time-victoryOrbit.start)/1900,0,1);
      angle=victoryOrbit.angle+(1-(1-t)**3)*.62;
      viewDirty=true;
      if(t===1)victoryOrbit=null;
    }
    let focusScale=1;
    if(productionFocus){
      const elapsed=time-productionFocus.start;
      const progress=clampBoard(elapsed/1300,0,1);
      focusScale+=.12*Math.sin(Math.PI*progress)**2;
      viewDirty=true;
      if(progress===1)productionFocus=null;
    }
    if(viewDirty){
      const dx=Math.sin(angle)*Math.sin(polar),dy=Math.cos(polar),dz=Math.cos(angle)*Math.sin(polar);
      camera.position.set(dx,targetY+dy,dz);
      camera.lookAt(0,targetY,0);
      inverse.copy(camera.quaternion).invert();
      const tangent=Math.tan(camera.fov*Math.PI/360);
      let distance=0;
      for(const [x,z] of fitPoints){
        vector.set(x,height+.25-targetY,z).applyQuaternion(inverse);
        const required=vector.z+Math.max(Math.abs(vector.x)/(tangent*camera.aspect*.86),Math.abs(vector.y)/(tangent*.82));
        distance=Math.max(distance,required);
      }
      // Center the initial placement on the mainland while the islands are unavailable.
      const placing=stage.classList.contains('placing-post')&&width<600;
      distance/=zoom*focusScale*(placing?1.12:1);
      camera.position.set(dx*distance,targetY+dy*distance,dz*distance);
      camera.updateMatrixWorld();
    }
    const t=motion.matches?0:time/1000;
    wave.uniforms.time.value=t;
    for(const {boat,offset} of boats){
      const phase=t*.063+offset,r=layout.radius+.42;
      boat.position.set(Math.cos(phase)*r,Math.sin(t*1.9+offset)*.027+.04,Math.sin(phase)*r);
      boat.rotation.set(Math.sin(t*1.5+offset)*.028,-phase,0);
    }
    cargoBoat.visible=!!departure;
    if(departure){
      const {x,z,nx,nz}=departure.dock;
      const elapsed=clampBoard((time-departure.start)/2100,0,1);
      const travel=.42+2.6*elapsed**1.65;
      cargoBoat.position.set(x+nx*travel,.07+Math.sin(elapsed*13)*.018,z+nz*travel);
      cargoBoat.rotation.set(0,Math.atan2(nx,nz),Math.sin(elapsed*10)*.045);
      cargoBoat.scale.setScalar(1-.75*clampBoard((elapsed-.81)/.19,0,1));
      if(elapsed===1){departure=null;cargoBoat.visible=false;}
    }
    if(guarded>=0){
      const [x,z]=layout.centers[guarded];
      const progress=dragonFlight&&!motion.matches?clampBoard((time-dragonFlight.start)/dragonFlightMs,0,1):1;
      const glide=1-(1-progress)**2;
      const [fromX,fromZ]=dragonFlight?.from??[x,z];
      const lift=Math.sin(progress*Math.PI)**1.15;
      dragon.position.set(fromX+(x-fromX)*glide-.18,height+.035+1.17*lift,fromZ+(z-fromZ)*glide-.34);
      const turn=clampBoard(progress*3,0,1);
      dragon.rotation.y=dragonFlight?dragonFlight.headingFrom+dragonFlight.headingDelta*turn:dragonHeading;
      dragon.rotation.x=-.15*lift;
      dragon.scale.setScalar(.96+.18*lift);
      dragonShadow.position.set(dragon.position.x,height+.018,dragon.position.z);
      dragonShadow.scale.set(.55+.12*lift,.34+.08*lift,1);
      const flap=Math.sin(progress*7*Math.PI)*.36;
      wings.forEach((wing,i)=>{
        const side=i===0?-1:1;
        wing.rotation.z=side*(.95*(1-lift)+flap*lift);
        wing.rotation.y=side*.56*(1-lift);
      });
      if(progress===1)dragonFlight=null;
    }
    effects=effects.filter(effect=>{
      const p=motion.matches?1:clampBoard((time-effect.start)/510,0,1);
      effect.object.scale[effect.axis]=effect.scale*(.07+.93*(1-(1-p)**3));
      return p<1;
    });
    renderer.render(scene,camera);
    if(!viewDirty)return;
    viewDirty=false;
    for(const {element,x,y,z} of projection){
      vector.set(x,y,z).project(camera);
      element.style.left=((vector.x+1)*50)+'%';
      element.style.top=((1-vector.y)*50)+'%';
    }
  }
  function scheduleFrame(){
    if(stageVisible&&!animation&&(!motion.matches||effects.length))animation=requestAnimationFrame(frame);
  }
  function frame(time){
    animation=0;
    if(!stage?.isConnected||!stageVisible)return;
    if(!document.hidden&&(!motion.matches||effects.length)&&time-lastFrame>32){
      repaint(time);
      lastFrame=time;
    }
    scheduleFrame();
  }
  const controls={
    move(dx,dy){
      manualView=true;
      victoryOrbit=null;
      productionFocus=null;
      angle-=dx*.008;
      polar=clampBoard(polar-dy*.009,.12,1.06);
      viewDirty=true;
      repaint(performance.now());
    },
    scale(delta){
      manualView=true;
      victoryOrbit=null;
      productionFocus=null;
      zoom=clampBoard(zoom+delta,.82,1.34);
      viewDirty=true;
      repaint(performance.now());
    },
    reset(){
      manualView=false;
      victoryOrbit=null;
      productionFocus=null;
      angle=-.43;
      polar=initialPolar;
      zoom=1;
      viewDirty=true;
      repaint(performance.now());
    }
  };
  // Capture on the stable app element so a refreshed stage keeps the active gesture.
  const pointers=new Map();
  let touchGesture=false,gameId;
  const gestureListeners=new AbortController();
  const listenerOptions={signal:gestureListeners.signal};
  const pinchDistance=()=>{
    const [first,second]=pointers.values();
    return Math.hypot(first.x-second.x,first.y-second.y);
  };
  pointerHost.addEventListener('pointerdown',event=>{
    if(!stage?.contains(event.target)||event.button!==0||event.target.closest('button')||pointers.size>=2)return;
    const isTouch=event.pointerType==='touch';
    if(pointers.size&&(!isTouch||!touchGesture))return;
    touchGesture=isTouch;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    pointerHost.setPointerCapture(event.pointerId);
  },listenerOptions);
  pointerHost.addEventListener('pointermove',event=>{
    const point=pointers.get(event.pointerId);
    if(!point)return;
    const dx=event.clientX-point.x,dy=event.clientY-point.y;
    const distance=pointers.size===2?pinchDistance():0;
    point.x=event.clientX;
    point.y=event.clientY;
    if(pointers.size===1)controls.move(dx,dy);
    else if(distance>0)controls.scale(zoom*(pinchDistance()/distance-1));
  },listenerOptions);
  const stopTracking=event=>pointers.delete(event.pointerId);
  pointerHost.addEventListener('pointerup',stopTracking,listenerOptions);
  pointerHost.addEventListener('pointercancel',stopTracking,listenerOptions);
  pointerHost.addEventListener('lostpointercapture',stopTracking,listenerOptions);
  function clearPointers(){
    for(const id of pointers.keys()){
      if(pointerHost.hasPointerCapture(id))pointerHost.releasePointerCapture(id);
    }
    pointers.clear();
  }
  function onMotionChange(){
    if(!stage)return;
    if(motion.matches){
      victoryOrbit=null;
      departure=null;
      productionFocus=null;
      viewDirty=true;
    }
    repaint(performance.now());
    scheduleFrame();
  }
  motion.addEventListener('change',onMotionChange);
  function releaseStage(){
    observer.disconnect();
    visibilityObserver?.disconnect();
    if(animation)cancelAnimationFrame(animation);
    animation=0;
    stage=null;
  }
  function detach(){
    clearPointers();
    releaseStage();
    productionFocus=null;
  }
  function mount(host,game,markers,preview,change){
    if(gameId!==game.id)clearPointers();
    gameId=game.id;
    releaseStage();
    stage=host;
    stageVisible=true;
    if(productionFocus&&(motion.matches||preview||change?.rolled||change?.victory||
      productionFocus.gameId!==game.id||productionFocus.phase!==game.phase||productionFocus.roll!==game.rollSerial)){
      productionFocus=null;
    }
    host.classList.toggle('placing-post',game.phase==='setupPost'&&markers.some(m=>m.vertex!==undefined));
    const key=JSON.stringify(game.map);
    if(key!==mapKey){
      const newBoard=layout?.points.length!==game.map.vertices.length||!layout?.points.every((point,i)=>{
        const [firstX,firstZ]=layout.points[0];
        const first=game.map.vertices[0],v=game.map.vertices[i];
        return Math.abs((point[0]-firstX)*55-(v.x-first.x))<.001&&Math.abs((point[1]-firstZ)*55-(v.y-first.y))<.001;
      });
      mapKey=key;
      terrain(game.map);
      piecesKey=null;departure=null;victoryOrbit=null;dragonFlight=null;
      if(newBoard){
        guarded=-1;
        dragonHeading=.5;
        initialPolar=host.clientWidth<600 ? .32 : .76;
        angle=-.43;
        polar=initialPolar;
        zoom=1;
        manualView=false;
      }
    }
    let dragonLandingDelay=0;
    if(guarded!==game.auditor){
      const from=layout.centers[guarded];
      const to=layout.centers[game.auditor];
      dragonFlight=null;
      if(from&&to&&change?.auditor&&!motion.matches){
        const headingFrom=dragon.rotation.y;
        const difference=Math.atan2(to[0]-from[0],to[1]-from[1])-headingFrom;
        const headingDelta=Math.atan2(Math.sin(difference),Math.cos(difference));
        dragonFlight={from,start:performance.now(),headingFrom,headingDelta};
        dragonHeading=headingFrom+headingDelta;
        dragonLandingDelay=dragonFlightMs/1000;
      }
      guarded=game.auditor;
    }
    dragon.visible=dragonShadow.visible=guarded>=0;
    updatePieces(game,preview,change);
    const dock=layout.docks.get(change?.trade?.port);
    if(dock&&!motion.matches)departure={dock,start:performance.now()};
    if(change?.victory&&!motion.matches)victoryOrbit={angle,start:performance.now()};
    projection=markers.map(marker=>{
      const point=marker.region!==undefined?layout.centers[marker.region]
        :marker.port!==undefined?layout.docks.get(marker.port).marker
        :marker.lane!==undefined?layout.lanes[marker.lane].middle
        :marker.vertex!==undefined?layout.points[marker.vertex]
        :game.map.edges[marker.edge]&&[0,1].map(axis=>(layout.points[game.map.edges[marker.edge].a][axis]+layout.points[game.map.edges[marker.edge].b][axis])/2);
      return {...marker,x:point[0],y:marker.region!==undefined?height+.28:height+.085,z:point[1]};
    });
    host.prepend(renderer.domElement);
    host.classList.add('has-3d');
    observer.observe(host);
    visibilityObserver?.observe(host);
    resize();
    const produced=game.production??[];
    if(change?.rolled&&!change.victory&&!motion.matches&&!preview&&!manualView&&produced.length>0&&produced.length<=3){
      const regions=projection.filter(marker=>produced.includes(marker.region));
      const points=regions.map(({x,y,z})=>vector.set(x,y,z).project(camera).clone());
      const clustered=points.length===produced.length&&points.every(point=>
        Math.abs(point.x)<.55&&Math.abs(point.y)<.55&&
        points.every(other=>Math.hypot(point.x-other.x,point.y-other.y)<.55));
      if(clustered)productionFocus={start:performance.now()+680,gameId:game.id,phase:game.phase,roll:game.rollSerial};
    }
    scheduleFrame();
    return dragonLandingDelay;
  }
  return {mount,controls,detach,dispose(){
    detach();
    gestureListeners.abort();
    motion.removeEventListener('change',onMotionChange);
    observer.disconnect();
    disposeGroup(world);
    disposeGroup(dynamic);
    for(const g of sharedGeometries)g.dispose();
    [wave,...land,rock,sand,foam,fog,...fir,...props,wood,wall,waterline,...near,...playerColors.values(),shadowMaterial,scales,copper,eyes]
      .forEach(m=>m.dispose());
    renderer.dispose();
  }};
}
