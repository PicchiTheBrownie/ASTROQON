// ---------- Interactive 3D Satellite Mission Simulator (Three.js) ----------
window.SIM3D = (function(){
  let st = null;
  let rafId = null;
  let phase = -0.35;          // 0 = exact Closest Approach (TCA)
  let playing = true;
  let speed = 1;
  let burnPreview = false;
  let rotY = 3.10, rotX = 0.32, dist = 4.15;
  let targetRotY = rotY, targetRotX = rotX, targetDist = dist;
  let drag = null;
  let curParams = null;

  const PRESETS = {
    global: { rotY: 3.10, rotX: 0.32, dist: 4.15 },
    closeup:{ rotY: 3.14, rotX: 0.14, dist: 2.35 },
    polar:  { rotY: 3.14, rotX: 1.28, dist: 3.95 },
    bd:     { rotY: 3.14, rotX: 0.42, dist: 2.95 }
  };

  function v3(latDeg, lonDeg, r){
    const phi = (90 - latDeg) * Math.PI / 180;
    const theta = (lonDeg + 180) * Math.PI / 180;
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
       r * Math.cos(phi),
       r * Math.sin(phi) * Math.sin(theta)
    );
  }

  function orbitPoint(t, incRad, nodeRad, r){
    const lat = Math.asin(Math.sin(incRad) * Math.sin(t)) * 180 / Math.PI;
    const lon = (nodeRad + Math.atan2(Math.cos(incRad) * Math.sin(t), Math.cos(t))) * 180 / Math.PI;
    return v3(lat, lon, r);
  }

  function buildOrbitGeo(incRad, nodeRad, r, segs = 180){
    const pts = [];
    for(let i = 0; i <= segs; i++){
      pts.push(orbitPoint((i / segs) * Math.PI * 2, incRad, nodeRad, r));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }

  function statusHex(cls){
    if(cls === 'ok') return 0x34d399;
    if(cls === 'red') return 0xff5c6c;
    return 0xfbbf24;
  }

  function isOverEarth(clientX, clientY, cv){
    if(!st) return false;
    const rect = cv.getBoundingClientRect();
    if(!rect.width || !rect.height) return false;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const d = st.camera.position.z;
    const halfFov = st.camera.fov * Math.PI / 360;
    const rPx = (rect.height / 2) * (1.25 / Math.sqrt(Math.max(0.05, d * d - 1))) / Math.tan(halfFov);
    return Math.hypot(clientX - cx, clientY - cy) <= rPx;
  }

  function placeLabel(el, wp, cam, w, h){
    const p = wp.clone().project(cam);
    const behind = wp.z < -0.22 && Math.hypot(wp.x, wp.y) < 1.05;
    if(p.z > 1 || p.z < -1 || behind){ el.style.opacity = '0'; return; }
    el.style.opacity = '1';
    el.style.left = ((p.x * 0.5 + 0.5) * w) + 'px';
    el.style.top = ((-p.y * 0.5 + 0.5) * h) + 'px';
  }

  function buildScene(cv){
    const w = cv.clientWidth || 720, h = cv.clientHeight || 420;
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    if(THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    camera.position.set(0, 0, dist);

    const world = new THREE.Group();
    scene.add(world);

    // Sunlit space lighting
    const sun = new THREE.DirectionalLight(0xfff8eb, 2.45);
    sun.position.set(-4.8, 2.0, 4.2);
    scene.add(sun);
    scene.add(new THREE.AmbientLight(0x4b6a9b, 0.52));
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.72);
    rim.position.set(3.8, -1.4, -3.0);
    scene.add(rim);

    // Real NASA Blue Marble Earth
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const earthMat = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      specular: new THREE.Color(0x30507a),
      shininess: 24,
      bumpScale: 0.02
    });
    loader.load('https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-blue-marble.jpg', tex => {
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      earthMat.map = tex;
      earthMat.needsUpdate = true;
    });
    loader.load('https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-topology.png', tex => {
      earthMat.bumpMap = tex;
      earthMat.needsUpdate = true;
    });
    loader.load('https://cdn.jsdelivr.net/npm/three-globe@2.31.1/example/img/earth-water.png', tex => {
      earthMat.specularMap = tex;
      earthMat.needsUpdate = true;
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), earthMat);
    world.add(earth);

    // Subtle procedural drifting cloud layer for realistic ISS/NASA look
    const cc = document.createElement('canvas');
    cc.width = 512; cc.height = 256;
    const cx = cc.getContext('2d');
    cx.clearRect(0, 0, 512, 256);
    for(let i = 0; i < 160; i++){
      const x = Math.random() * 512, y = 24 + Math.random() * 208;
      const rx = 18 + Math.random() * 44, ry = 5 + Math.random() * 14;
      const g = cx.createRadialGradient(x, y, 2, x, y, rx);
      g.addColorStop(0, `rgba(255,255,255,${0.08 + Math.random() * 0.14})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      cx.save(); cx.translate(x, y); cx.scale(1, ry / rx);
      cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, rx, 0, Math.PI * 2); cx.fill();
      cx.restore();
    }
    const cloudTex = new THREE.CanvasTexture(cc);
    cloudTex.wrapS = THREE.RepeatWrapping;
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(1.012, 64, 64),
      new THREE.MeshPhongMaterial({ map: cloudTex, transparent: true, opacity: 0.72, depthWrite: false })
    );
    world.add(clouds);

    // Subtle atmospheric Fresnel limb glow
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vN; varying vec3 vV;
        void main(){
          vN = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec3 vN; varying vec3 vV;
        void main(){
          float f = pow(max(0.0, 0.72 - dot(vN, vV)), 3.2);
          gl_FragColor = vec4(0.28, 0.74, 1.0, clamp(f * 0.65, 0.0, 0.48));
        }`,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.045, 64, 64), atmoMat));

    // Faint equatorial reference grid ring
    const eqRing = new THREE.Mesh(
      new THREE.RingGeometry(1.008, 1.012, 128),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
    );
    eqRing.rotation.x = Math.PI / 2;
    world.add(eqRing);

    // Deep 3D spectral-tinted starfield
    const starCount = 1400;
    const sp = new Float32Array(starCount * 3);
    const sc = new Float32Array(starCount * 3);
    const pal = [new THREE.Color(0xffffff), new THREE.Color(0xc7e2ff), new THREE.Color(0xffe8c2), new THREE.Color(0x93c5fd)];
    for(let i = 0; i < starCount; i++){
      const r = 13 + Math.random() * 18;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      sp[i*3] = r * Math.sin(ph) * Math.cos(th);
      sp[i*3+1] = r * Math.cos(ph);
      sp[i*3+2] = r * Math.sin(ph) * Math.sin(th);
      const col = pal[Math.floor(Math.random() * pal.length)];
      sc[i*3] = col.r; sc[i*3+1] = col.g; sc[i*3+2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.058, vertexColors: true, transparent: true, opacity: 0.85 })));

    // Orbit lines (updated dynamically when altitude / miss changes)
    const satOrbit = new THREE.Line(
      buildOrbitGeo(0.88, 1.58, 1.24),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })
    );
    const debOrbit = new THREE.Line(
      buildOrbitGeo(-0.84, 1.58, 1.24),
      new THREE.LineDashedMaterial({ color: 0xff5c6c, dashSize: 0.075, gapSize: 0.045, transparent: true, opacity: 0.9 })
    );
    debOrbit.computeLineDistances();
    const burnOrbit = new THREE.Line(
      buildOrbitGeo(0.88, 1.66, 1.33),
      new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.06, gapSize: 0.04, transparent: true, opacity: 0.92 })
    );
    burnOrbit.computeLineDistances();
    burnOrbit.visible = burnPreview;
    world.add(satOrbit, debOrbit, burnOrbit);

    // Meghna-Sat 1 realistic gold-foil 3D spacecraft
    const satGroup = window.TAB3D ? window.TAB3D.makeSat(0.18) : new THREE.Group();
    // Thruster plume (visible during Burn Preview)
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.028, 0.14, 16),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    plume.rotation.x = Math.PI / 2;
    plume.position.z = -0.11;
    plume.visible = burnPreview;
    satGroup.add(plume);
    world.add(satGroup);

    // 3D Uncertainty Bubble (soft glowing shell + crisp wireframe)
    const uncFill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.15, depthWrite: false })
    );
    const uncWire = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true, transparent: true, opacity: 0.34, depthWrite: false })
    );
    satGroup.add(uncFill, uncWire);

    // Intruder debris SL-16 DEB (realistic tumbled rocket-body fragment)
    const debMesh = window.TAB3D ? window.TAB3D.makeDebris(0.24) : new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 1),
      new THREE.MeshStandardMaterial({ color: 0xff5c6c, emissive: 0x991b1b, emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.5 })
    );
    world.add(debMesh);

    // Closest Approach pulsing beacon & ring
    const caDot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    const caRing = new THREE.Mesh(
      new THREE.RingGeometry(0.04, 0.058, 32),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    const caRing2 = new THREE.Mesh(
      new THREE.RingGeometry(0.068, 0.078, 32),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
    );
    world.add(caDot, caRing, caRing2);

    // Bangladesh ground station + subtle radar beam cone
    const gMarker = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 16), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
    const gRing = new THREE.Mesh(
      new THREE.RingGeometry(0.03, 0.044, 24),
      new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    gMarker.position.copy(v3(22.3, 90.4, 1.006));
    gRing.position.copy(v3(22.3, 90.4, 1.008));
    gRing.lookAt(0, 0, 0);
    world.add(gMarker, gRing);

    // Dynamic miss-gap connector line between satellite and debris
    const linkGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const linkLine = new THREE.Line(linkGeo, new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.035, gapSize: 0.025, transparent: true, opacity: 0.85 }));
    world.add(linkLine);

    // Floating crisp HTML tags
    const host = cv.parentElement;
    host.querySelectorAll('.gl-label').forEach(el => el.remove());
    const makeTag = (cls, txt) => {
      const el = document.createElement('div');
      el.className = 'gl-label ' + cls;
      el.textContent = txt;
      host.appendChild(el);
      return el;
    };
    const labels = {
      sat: makeTag('sat', 'MEGHNA-SAT 1'),
      deb: makeTag('deb', 'SL-16 DEB'),
      ca:  makeTag('ca',  'CLOSEST APPROACH'),
      gnd: makeTag('gnd', 'BANGLADESH')
    };

    st = {
      cv, renderer, scene, camera, world, clouds,
      satOrbit, debOrbit, burnOrbit,
      satGroup, uncFill, uncWire, plume,
      debMesh, caDot, caRing, caRing2,
      gMarker, gRing, linkLine, labels,
      lastAlt: null, lastMiss: null
    };
  }

  function applyGeometry(p){
    if(!st || !p) return;
    const alt = Math.max(250, Math.min(2500, Number(p.alt) || 540));
    const miss = Math.max(0, Math.min(5000, Number(p.miss) || 0));
    const sigma = Math.max(50, Math.min(2000, Number(p.sigma) || 650));

    // Scale orbit shell radius visually from altitude
    const orbitR = 1.15 + ((alt - 250) / 2250) * 0.42;
    // Visually separate debris orbit node & slight inclination offset based on miss distance
    const sepLon = 1.58 + (miss / 5000) * 0.24;
    const sepR = orbitR + (miss / 5000) * 0.06;

    if(st.lastAlt !== orbitR || st.lastMiss !== sepLon){
      st.satOrbit.geometry.dispose();
      st.satOrbit.geometry = buildOrbitGeo(0.88, 1.58, orbitR);
      st.debOrbit.geometry.dispose();
      st.debOrbit.geometry = buildOrbitGeo(-0.84, sepLon, sepR);
      st.debOrbit.computeLineDistances();
      st.burnOrbit.geometry.dispose();
      st.burnOrbit.geometry = buildOrbitGeo(0.88, 1.69, orbitR + 0.11);
      st.burnOrbit.computeLineDistances();
      st.lastAlt = orbitR;
      st.lastMiss = sepLon;
    }

    // Store computed radii on state for frame updates
    st.orbitR = orbitR;
    st.sepLon = sepLon;
    st.sepR = sepR;

    // Uncertainty bubble visual radius (±50 m .. ±2000 m -> 0.06 .. 0.30)
    const bubR = 0.065 + (sigma / 2000) * 0.22;
    st.uncFill.scale.set(bubR, bubR, bubR);
    st.uncWire.scale.set(bubR, bubR, bubR);

    // Sync risk colors
    const col = statusHex(p.cls);
    const overlap = miss <= sigma;
    const bubCol = p.cls === 'ok' ? 0x34d399 : overlap ? 0xff5c6c : col;
    st.uncFill.material.color.setHex(bubCol);
    st.uncWire.material.color.setHex(bubCol);
    st.uncFill.material.opacity = overlap ? 0.22 : 0.12;
    st.caDot.material.color.setHex(col);
    st.caRing.material.color.setHex(col);
    st.caRing2.material.color.setHex(col);
    st.burnOrbit.visible = burnPreview;
    st.plume.visible = burnPreview;

    // Ground station position
    const lat = Number(p.lat), lon = Number(p.lon);
    if(isFinite(lat) && isFinite(lon)){
      st.gMarker.visible = st.gRing.visible = true;
      st.gMarker.position.copy(v3(lat, lon, 1.006));
      st.gRing.position.copy(v3(lat, lon, 1.008));
      st.gRing.lookAt(0, 0, 0);
    }else{
      st.gMarker.visible = st.gRing.visible = false;
    }
  }

  function renderFrame(){
    if(!st) return;
    const { cv, renderer, scene, camera, world, satGroup, debMesh, caDot, caRing, caRing2, gMarker, gRing, linkLine, labels } = st;
    if(!cv.isConnected){ destroy(); return; }

    const w = cv.clientWidth || 720, h = cv.clientHeight || 420;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if(cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)){
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    // Smooth camera damping
    rotY += (targetRotY - rotY) * 0.12;
    rotX += (targetRotX - rotX) * 0.12;
    dist += (targetDist - dist) * 0.12;
    camera.position.z = dist;
    world.rotation.y = rotY;
    world.rotation.x = rotX;
    if(st.clouds) st.clouds.rotation.y += 0.00045;

    if(playing && !drag){
      phase += 0.0065 * speed;
      if(phase > Math.PI) phase = -Math.PI;
      const sc = document.getElementById('simScrub');
      if(sc) sc.value = phase.toFixed(2);
    }

    const rSat = st.orbitR || 1.24;
    const rDeb = st.sepR || 1.24;
    const lonDeb = st.sepLon || 1.58;

    const satP = burnPreview
      ? orbitPoint(phase, 0.88, 1.69, rSat + 0.11)
      : orbitPoint(phase, 0.88, 1.58, rSat);
    const debP = orbitPoint(phase, -0.84, lonDeb, rDeb);
    satGroup.position.copy(satP);
    satGroup.lookAt(orbitPoint(phase + 0.05, 0.88, burnPreview ? 1.69 : 1.58, burnPreview ? rSat + 0.11 : rSat));
    debMesh.position.copy(debP);
    debMesh.rotation.x += 0.02;
    debMesh.rotation.y += 0.03;

    // Closest approach beacon at node intersection
    const caP = v3(0, 90.4, rSat);
    caDot.position.copy(caP);
    caRing.position.copy(caP); caRing.lookAt(0, 0, 0);
    caRing2.position.copy(caP); caRing2.lookAt(0, 0, 0);

    // Connector line between satellite & debris
    linkLine.geometry.setFromPoints([satP, debP]);
    linkLine.computeLineDistances();

    // Pulses
    const t = Date.now() / 320;
    const p1 = 1 + (Math.sin(t) * 0.5 + 0.5) * 1.15;
    caRing.scale.set(p1, p1, 1);
    caRing.material.opacity = 0.85 - (p1 - 1) * 0.55;
    const p2 = 1 + (Math.sin(t + 1.6) * 0.5 + 0.5) * 1.4;
    caRing2.scale.set(p2, p2, 1);
    caRing2.material.opacity = 0.45 - (p2 - 1) * 0.25;
    const pg = 1 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 0.9;
    gRing.scale.set(pg, pg, 1);
    if(burnPreview){
      const fl = 0.8 + Math.random() * 0.45;
      st.plume.scale.set(1, fl, 1);
    }

    world.updateMatrixWorld(true);
    renderer.render(scene, camera);

    // Update floating labels
    const wp = new THREE.Vector3();
    if(curParams){
      labels.deb.textContent = (curParams.intruder || 'SL-16 DEB').split('(')[0].trim();
      const sTxt = curParams.sigma ? ` · ±${curParams.sigma}m` : '';
      labels.sat.textContent = `MEGHNA-SAT 1${sTxt}`;
    }
    satGroup.getWorldPosition(wp); placeLabel(labels.sat, wp, camera, w, h);
    debMesh.getWorldPosition(wp);  placeLabel(labels.deb, wp, camera, w, h);
    caDot.getWorldPosition(wp);    placeLabel(labels.ca,  wp, camera, w, h);
    if(gMarker.visible){ gMarker.getWorldPosition(wp); placeLabel(labels.gnd, wp, camera, w, h); }
    else labels.gnd.style.opacity = '0';

    // Update time-to-TCA readout
    const tEl = document.getElementById('simTcaRead');
    if(tEl){
      const hrs = (-phase / Math.PI) * 26;
      const sign = hrs >= 0 ? 'T−' : 'T+';
      tEl.textContent = Math.abs(hrs) < 0.15 ? 'TCA NOW' : `${sign}${Math.abs(hrs).toFixed(1)} h`;
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function bindInput(cv){
    cv.onpointerdown = e => {
      if(!isOverEarth(e.clientX, e.clientY, cv)){ drag = null; return; }
      drag = [e.clientX, e.clientY];
      cv.style.cursor = 'grabbing';
      cv.setPointerCapture(e.pointerId);
    };
    cv.onpointerup = cv.onpointercancel = () => { drag = null; cv.style.cursor = 'default'; };
    cv.onpointermove = e => {
      if(!drag){
        cv.style.cursor = isOverEarth(e.clientX, e.clientY, cv) ? 'grab' : 'default';
        return;
      }
      targetRotY += (e.clientX - drag[0]) / 150;
      targetRotX = Math.max(-1.32, Math.min(1.32, targetRotX + (e.clientY - drag[1]) / 150));
      drag = [e.clientX, e.clientY];
    };
    if(!cv.dataset.touchBound){
      cv.dataset.touchBound = '1';
      let onEarth = false;
      cv.addEventListener('touchstart', e => {
        const t = e.touches[0];
        onEarth = !!(t && isOverEarth(t.clientX, t.clientY, cv));
      }, { passive: true });
      cv.addEventListener('touchmove', e => { if(onEarth) e.preventDefault(); }, { passive: false });
      cv.addEventListener('touchend', () => { onEarth = false; }, { passive: true });
      cv.addEventListener('touchcancel', () => { onEarth = false; }, { passive: true });
    }
    cv.onwheel = e => {
      if(!isOverEarth(e.clientX, e.clientY, cv)) return;
      e.preventDefault();
      targetDist = Math.max(2.15, Math.min(5.6, targetDist + e.deltaY / 380));
    };
  }

  function mount(cv, params){
    curParams = params;
    if(!cv || typeof THREE === 'undefined'){ return; }
    if(!st || st.cv !== cv){
      destroy();
      buildScene(cv);
      bindInput(cv);
      rafId = requestAnimationFrame(renderFrame);
    }
    applyGeometry(params);
  }

  function update(params){
    curParams = params;
    applyGeometry(params);
  }

  function destroy(){
    if(rafId){ cancelAnimationFrame(rafId); rafId = null; }
    if(st){
      try { st.renderer.dispose(); } catch(e){}
      st = null;
    }
  }

  return {
    mount, update, destroy,
    setPlaying(v){ playing = !!v; return playing; },
    isPlaying(){ return playing; },
    setSpeed(s){ speed = Number(s) || 1; },
    setPhase(p){ phase = Number(p) || 0; },
    toggleBurn(){ burnPreview = !burnPreview; if(curParams) applyGeometry(curParams); return burnPreview; },
    isBurnPreview(){ return burnPreview; },
    setCamera(name){
      const p = PRESETS[name] || PRESETS.global;
      targetRotY = p.rotY; targetRotX = p.rotX; targetDist = p.dist;
    }
  };
})();
