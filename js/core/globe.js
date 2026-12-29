let sim=null,rot=3.14,tilt=.34,zoom=1,T=0,drag=null,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
var speed=1;

// ---------- Real NASA Blue Marble 3D WebGL Globe (Three.js) ----------
let glState=null;
function latLonToVec3(latDeg,lonDeg,r){
  const phi=(90-latDeg)*Math.PI/180;
  const theta=(lonDeg+180)*Math.PI/180;
  return new THREE.Vector3(
    -r*Math.sin(phi)*Math.cos(theta),
     r*Math.cos(phi),
     r*Math.sin(phi)*Math.sin(theta)
  );
}

function initThreeGlobe(cv){
  const w=cv.clientWidth||600,h=cv.clientHeight||400;
  const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setSize(w,h,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace||undefined;

  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(36,w/h,0.1,100);
  camera.position.set(0,0,4.1);

  // World group rotated by user drag (initial view faces Bangladesh / South Asia)
  const world=new THREE.Group();
  world.rotation.y=rot;
  world.rotation.x=tilt;
  scene.add(world);

  // Lighting: dramatic sunlit NASA terminator + subtle fill
  const sun=new THREE.DirectionalLight(0xfff6e8,2.35);
  sun.position.set(-4.5,1.8,4.0);
  scene.add(sun);
  const amb=new THREE.AmbientLight(0x4b6a9b,0.48);
  scene.add(amb);
  const rim=new THREE.DirectionalLight(0x7fb4ff,0.55);
  rim.position.set(3.5,-1.2,-3.2);
  scene.add(rim);

  // High-res real NASA Blue Marble Earth texture + bump + water specular
  const loader=new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const earthGeo=new THREE.SphereGeometry(1,96,96);
  const earthMat=new THREE.MeshPhongMaterial({
    color:0xffffff,
    specular:new THREE.Color(0x304868),
    shininess:22,
    bumpScale:0.018
  });

  // Load real NASA Blue Marble equirectangular textures
  loader.load('https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-blue-marble.jpg',tex=>{
    tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
    earthMat.map=tex;
    earthMat.needsUpdate=true;
    drawThreeFrame();
  });
  loader.load('https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-topology.png',tex=>{
    earthMat.bumpMap=tex;
    earthMat.needsUpdate=true;
  });
  loader.load('https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-water.png',tex=>{
    earthMat.specularMap=tex;
    earthMat.needsUpdate=true;
  });

  const earth=new THREE.Mesh(earthGeo,earthMat);
  world.add(earth);

  // Subtle procedural drifting cloud layer
  const cc=document.createElement('canvas');cc.width=512;cc.height=256;
  const cx=cc.getContext('2d');
  for(let i=0;i<150;i++){
    const x=Math.random()*512,y=24+Math.random()*208,rx=18+Math.random()*42,ry=5+Math.random()*13;
    const g=cx.createRadialGradient(x,y,2,x,y,rx);
    g.addColorStop(0,`rgba(255,255,255,${0.08+Math.random()*0.13})`);g.addColorStop(1,'rgba(255,255,255,0)');
    cx.save();cx.translate(x,y);cx.scale(1,ry/rx);cx.fillStyle=g;cx.beginPath();cx.arc(0,0,rx,0,Math.PI*2);cx.fill();cx.restore();
  }
  const cloudTex=new THREE.CanvasTexture(cc);cloudTex.wrapS=THREE.RepeatWrapping;
  const clouds=new THREE.Mesh(new THREE.SphereGeometry(1.012,64,64),new THREE.MeshPhongMaterial({map:cloudTex,transparent:true,opacity:0.7,depthWrite:false}));
  world.add(clouds);

  // Subtle realistic atmospheric limb scatter (ISS/NASA photo style)
  const atmoGeo=new THREE.SphereGeometry(1.04,64,64);
  const atmoMat=new THREE.ShaderMaterial({
    vertexShader:`
      varying vec3 vNormal;
      varying vec3 vView;
      void main(){
        vNormal=normalize(normalMatrix*normal);
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        vView=normalize(-mv.xyz);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 vNormal;
      varying vec3 vView;
      void main(){
        float f=pow(max(0.0,0.68-dot(vNormal,vView)),3.6);
        gl_FragColor=vec4(0.55,0.75,1.0,clamp(f*0.58,0.0,0.42));
      }`,
    blending:THREE.AdditiveBlending,
    side:THREE.BackSide,
    transparent:true,
    depthWrite:false
  });
  scene.add(new THREE.Mesh(atmoGeo,atmoMat));

  // Crisp subtle 3D starfield
  const starPos=new Float32Array(900*3);
  for(let i=0;i<900;i++){
    const r=14+Math.random()*16;
    const th=Math.random()*Math.PI*2;
    const ph=Math.acos(2*Math.random()-1);
    starPos[i*3]=r*Math.sin(ph)*Math.cos(th);
    starPos[i*3+1]=r*Math.cos(ph);
    starPos[i*3+2]=r*Math.sin(ph)*Math.sin(th);
  }
  const starGeo=new THREE.BufferGeometry();
  starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));
  const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xdce8ff,size:0.055,transparent:true,opacity:0.75}));
  scene.add(stars);

  // Orbital trajectory builder
  const makeOrbit=(incRad,nodeRad,r,color,dashed)=>{
    const pts=[];
    for(let i=0;i<=180;i++){
      const t=i/180*Math.PI*2;
      const lat=Math.asin(Math.sin(incRad)*Math.sin(t))*180/Math.PI;
      const lon=(nodeRad+Math.atan2(Math.cos(incRad)*Math.sin(t),Math.cos(t)))*180/Math.PI;
      pts.push(latLonToVec3(lat,lon,r));
    }
    const geo=new THREE.BufferGeometry().setFromPoints(pts);
    const mat=dashed
      ?new THREE.LineDashedMaterial({color,dashSize:0.07,gapSize:0.05,transparent:true,opacity:0.88})
      :new THREE.LineBasicMaterial({color,transparent:true,opacity:0.9});
    const line=new THREE.Line(geo,mat);
    if(dashed)line.computeLineDistances();
    return line;
  };
  const orbitR=1.22;
  world.add(makeOrbit(0.88,1.58,orbitR,0x78b4ff,false));
  world.add(makeOrbit(-0.84,1.58,orbitR,0xff5c6c,true));

  // Meghna-Sat 1 realistic 3D spacecraft
  const satGroup=window.TAB3D?window.TAB3D.makeSat(0.16):new THREE.Group();
  world.add(satGroup);

  // Debris marker SL-16 DEB (realistic tumbled rocket-body fragment)
  const debMesh=window.TAB3D?window.TAB3D.makeDebris(0.2):new THREE.Mesh(new THREE.SphereGeometry(0.028,16,16),new THREE.MeshBasicMaterial({color:0xff5c6c}));
  world.add(debMesh);

  // Closest Approach pulsing beacon ring
  const caPos=latLonToVec3(0,90.4,orbitR);
  const caDot=new THREE.Mesh(new THREE.SphereGeometry(0.022,16,16),new THREE.MeshBasicMaterial({color:0xff5c6c}));
  caDot.position.copy(caPos);
  world.add(caDot);
  const caRing=new THREE.Mesh(new THREE.RingGeometry(0.035,0.05,32),new THREE.MeshBasicMaterial({color:0xff5c6c,side:THREE.DoubleSide,transparent:true,opacity:0.75}));
  caRing.position.copy(caPos);
  caRing.lookAt(0,0,0);
  world.add(caRing);

  // Ground station marker (Southern Bangladesh 22.3°N, 90.4°E)
  const gMarker=new THREE.Mesh(new THREE.SphereGeometry(0.018,16,16),new THREE.MeshBasicMaterial({color:0x34d399}));
  gMarker.position.copy(latLonToVec3(22.3,90.4,1.005));
  world.add(gMarker);

  // Floating HTML name-tag overlay (crisp NASA Eyes style labels)
  const host=cv.parentElement;
  host.querySelectorAll('.gl-label').forEach(el=>el.remove());
  const makeTag=(cls,text)=>{
    const el=document.createElement('div');
    el.className='gl-label '+cls;
    el.textContent=text;
    host.appendChild(el);
    return el;
  };
  const labels={
    sat:makeTag('sat','MEGHNA-SAT 1'),
    deb:makeTag('deb','SL-16 DEB'),
    ca:makeTag('ca','CLOSEST APPROACH'),
    gnd:makeTag('gnd','BANGLADESH')
  };

  glState={cv,renderer,scene,camera,world,clouds,satGroup,debMesh,caDot,caRing,gMarker,orbitR,labels};
}

function placeLabel(el,worldPos,camera,w,h){
  const p=worldPos.clone().project(camera);
  // Hide if behind Earth horizon relative to camera distance
  const behind=worldPos.z < -0.18 && Math.hypot(worldPos.x,worldPos.y) < 1.05;
  if(p.z>1||p.z<-1||behind){el.style.opacity='0';return}
  const x=(p.x*0.5+0.5)*w;
  const y=(-p.y*0.5+0.5)*h;
  el.style.opacity='1';
  el.style.left=x+'px';
  el.style.top=y+'px';
}

function drawThreeFrame(){
  if(!glState)return;
  const {cv,renderer,scene,camera,world,clouds,satGroup,debMesh,caDot,caRing,gMarker,orbitR,labels}=glState;
  const w=cv.clientWidth||600,h=cv.clientHeight||400;
  if(cv.width!==Math.round(w*Math.min(devicePixelRatio||1,2))||cv.height!==Math.round(h*Math.min(devicePixelRatio||1,2))){
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
  }
  camera.position.z=4.1/Math.max(0.65,Math.min(1.65,zoom));
  world.rotation.y=rot;
  world.rotation.x=tilt;
  if(clouds)clouds.rotation.y+=0.0005;

  // Update satellite & debris positions along orbits
  const satPos=t=>{
    const lat=Math.asin(Math.sin(0.88)*Math.sin(t))*180/Math.PI;
    const lon=(1.58+Math.atan2(Math.cos(0.88)*Math.sin(t),Math.cos(t)))*180/Math.PI;
    return latLonToVec3(lat,lon,orbitR);
  };
  const debPos=t=>{
    const lat=Math.asin(Math.sin(-0.84)*Math.sin(t))*180/Math.PI;
    const lon=(1.58+Math.atan2(Math.cos(-0.84)*Math.sin(t),Math.cos(t)))*180/Math.PI;
    return latLonToVec3(lat,lon,orbitR);
  };
  const sp=satPos(T-0.35);
  satGroup.position.copy(sp);
  satGroup.lookAt(0,0,0);
  debMesh.position.copy(debPos(T-0.55));

  // Pulse Closest Approach ring
  const pulse=1+(Math.sin(Date.now()/260)*0.5+0.5)*1.1;
  caRing.scale.set(pulse,pulse,1);
  caRing.material.opacity=0.85-(pulse-1)*0.55;

  // Update ground marker if user changed lat/lon
  const a=cur();
  if(num(a.lat)!=null&&num(a.lon)!=null){
    gMarker.visible=true;
    gMarker.position.copy(latLonToVec3(num(a.lat),num(a.lon),1.005));
  }else{
    gMarker.visible=false;
  }

  world.updateMatrixWorld(true);
  renderer.render(scene,camera);

  // Position crisp HTML name tags over the 3D objects
  if(labels){
    const wp=new THREE.Vector3();
    labels.deb.textContent=(a.intruder||'SL-16 DEB').split('(')[0].trim();
    satGroup.getWorldPosition(wp);placeLabel(labels.sat,wp,camera,w,h);
    debMesh.getWorldPosition(wp);placeLabel(labels.deb,wp,camera,w,h);
    caDot.getWorldPosition(wp);placeLabel(labels.ca,wp,camera,w,h);
    if(gMarker.visible){gMarker.getWorldPosition(wp);placeLabel(labels.gnd,wp,camera,w,h)}
    else labels.gnd.style.opacity='0';
  }
}

// ---------- Fallback crisp 2D canvas if WebGL/CDN unavailable ----------
function drawFallback(cv){
  const r=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;
  if(!w||!h)return;
  cv.width=w*r;cv.height=h*r;
  const x=cv.getContext('2d');x.scale(r,r);
  const R=Math.min(w,h)*.34*zoom,cx=w/2,cy=h/2;
  const g=x.createRadialGradient(cx-R*.3,cy-R*.3,R*.1,cx,cy,R*1.2);
  g.addColorStop(0,'#22416e');g.addColorStop(.65,'#0b1830');g.addColorStop(.86,'rgba(120,185,255,.55)');g.addColorStop(1,'rgba(80,140,255,0)');
  x.fillStyle=g;x.beginPath();x.arc(cx,cy,R*1.2,0,Math.PI*2);x.fill();
  x.fillStyle='#cbd5e1';x.font='12px monospace';x.textAlign='center';
  x.fillText('Loading Earth view…',cx,cy);
}

function isOverEarth(clientX,clientY,cv){
  if(!glState)return false;
  const rect=cv.getBoundingClientRect();
  if(!rect.width||!rect.height)return false;
  const cx=rect.left+rect.width/2;
  const cy=rect.top+rect.height/2;
  const dist=glState.camera.position.z;
  const halfFov=glState.camera.fov*Math.PI/360;
  // Approximate projected pixel radius of the Earth sphere (r = 1.0, slight margin 1.04)
  const rPx=(rect.height/2)*(1.04/Math.sqrt(Math.max(0.01,dist*dist-1)))/Math.tan(halfFov);
  return Math.hypot(clientX-cx,clientY-cy)<=rPx;
}

function globe(){
  const cv=$('#gl');
  if(!cv)return;
  if(typeof THREE==='undefined'){drawFallback(cv);return}
  if(!glState||glState.cv!==cv){
    if(glState?.renderer){try{glState.renderer.dispose()}catch(e){}}
    glState=null;
    initThreeGlobe(cv);
  }
  drawThreeFrame();

  cv.onpointerdown=e=>{
    if(!isOverEarth(e.clientX,e.clientY,cv)){drag=null;return}
    drag=[e.clientX,e.clientY];
    cv.style.cursor='grabbing';
    cv.setPointerCapture(e.pointerId);
  };
  cv.onpointerup=cv.onpointercancel=()=>{drag=null;cv.style.cursor='default'};
  cv.onpointermove=e=>{
    if(!drag){
      cv.style.cursor=isOverEarth(e.clientX,e.clientY,cv)?'grab':'default';
      return;
    }
    rot+=(e.clientX-drag[0])/160;
    tilt=Math.max(-1.15,Math.min(1.15,tilt+(e.clientY-drag[1])/160));
    drag=[e.clientX,e.clientY];
    drawThreeFrame();
  };
  if(!cv.dataset.touchBound){
    cv.dataset.touchBound='1';
    let touchOnEarth=false;
    cv.addEventListener('touchstart',e=>{
      const t=e.touches[0];
      touchOnEarth=!!(t&&isOverEarth(t.clientX,t.clientY,cv));
    },{passive:true});
    cv.addEventListener('touchmove',e=>{
      if(touchOnEarth)e.preventDefault();
    },{passive:false});
    cv.addEventListener('touchend',()=>{touchOnEarth=false},{passive:true});
    cv.addEventListener('touchcancel',()=>{touchOnEarth=false},{passive:true});
  }
  cv.onwheel=e=>{
    if(!isOverEarth(e.clientX,e.clientY,cv))return;
    e.preventDefault();
    zoom=Math.max(0.68,Math.min(1.65,zoom-e.deltaY/900));
    drawThreeFrame();
  };
}
