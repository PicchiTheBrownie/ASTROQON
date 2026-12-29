// ---------- Realistic 3D Visuals & Procedural Textures for ASTROQON ----------
window.TAB3D = (function(){
  let active = null; // { renderer, raf, cv }

  function destroy(){
    if(!active) return;
    if(active.raf) cancelAnimationFrame(active.raf);
    try { active.renderer.dispose(); } catch(e){}
    active = null;
  }

  function statusCol(cls){
    if(cls === 'ok') return 0x34d399;
    if(cls === 'red') return 0xff5c6c;
    return 0xfbbf24;
  }

  function recCol(rec){
    const r = String(rec || '').toUpperCase();
    if(r.includes('MONITOR')) return 0x34d399;
    if(r.includes('IMMEDIATE')) return 0xff5c6c;
    return 0xfbbf24;
  }

  // Procedural solar-cell photovoltaic canvas texture
  let solarTexCache = null;
  function getSolarTexture(){
    if(solarTexCache) return solarTexCache;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 256, 128);
    g.addColorStop(0, '#0c234d'); g.addColorStop(0.5, '#173f82'); g.addColorStop(1, '#091b3d');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    x.strokeStyle = 'rgba(186,230,253,0.45)';
    x.lineWidth = 2;
    for(let i = 0; i <= 8; i++){ x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 128); x.stroke(); }
    for(let j = 0; j <= 4; j++){ x.beginPath(); x.moveTo(0, j * 32); x.lineTo(256, j * 32); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,0.12)';
    x.lineWidth = 1;
    for(let i = 0; i < 64; i++){ x.beginPath(); x.moveTo(i * 4, 0); x.lineTo(i * 4, 128); x.stroke(); }
    solarTexCache = new THREE.CanvasTexture(c);
    if(THREE.SRGBColorSpace) solarTexCache.colorSpace = THREE.SRGBColorSpace;
    return solarTexCache;
  }

  // Procedural radial glow sprite for cinematic bloom without post-processing cost
  let glowTexCache = null;
  function getGlowTexture(){
    if(glowTexCache) return glowTexCache;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.10)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    glowTexCache = new THREE.CanvasTexture(c);
    return glowTexCache;
  }

  function makeGlowSprite(color, size){
    const mat = new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(size, size, 1);
    return sp;
  }

  // Shared realistic Meghna-Sat 1 spacecraft builder
  function makeSat(scale = 1){
    const g = new THREE.Group();
    // Gold MLI thermal-foil bus
    const bus = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.26, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xe5a93c, metalness: 0.88, roughness: 0.28 })
    );
    // Silver optical payload bay
    const bay = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.22, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.2 })
    );
    bay.position.z = 0.22;
    // Camera lens
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0c4a6e, emissiveIntensity: 0.75, metalness: 0.9, roughness: 0.1 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.30;
    // Radiator / boom struts
    const boomMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 12), boomMat);
    boom.rotation.z = Math.PI / 2;
    // Solar array wings with real photovoltaic grid texture
    const pMat = new THREE.MeshStandardMaterial({
      map: getSolarTexture(),
      metalness: 0.58,
      roughness: 0.26,
      emissive: 0x0a2540,
      emissiveIntensity: 0.45
    });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.025, 0.34), pMat); pL.position.x = -0.72;
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.025, 0.34), pMat); pR.position.x = 0.72;
    // High-gain parabolic dish
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.25, side: THREE.DoubleSide })
    );
    dish.position.set(0, 0.21, 0.05);
    dish.rotation.x = Math.PI * 0.85;
    // Tiny cyan nav beacon
    const nav = makeGlowSprite(0x38bdf8, 0.22);
    nav.position.set(0, 0.18, 0.24);
    g.add(bus, bay, lens, boom, pL, pR, dish, nav);
    g.scale.setScalar(scale);
    return g;
  }

  // Realistic tumbled SL-16 rocket-body debris fragment
  function makeDebris(scale = 1){
    const g = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.11, 0.32, 16),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.46 })
    );
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.65, metalness: 0.5, roughness: 0.45 })
    );
    band.position.y = 0.05;
    const nozzle = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.11, 14, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.5, side: THREE.DoubleSide })
    );
    nozzle.position.y = -0.2;
    const halo = makeGlowSprite(0xff5c6c, 0.42);
    g.add(hull, band, nozzle, halo);
    g.scale.setScalar(scale);
    return g;
  }

  function addSpectralStars(scene, count = 320, spreadX = 12, spreadY = 7, zBase = -2.2){
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xc7e2ff),
      new THREE.Color(0xffe8c2),
      new THREE.Color(0x93c5fd)
    ];
    for(let i = 0; i < count; i++){
      pos[i*3] = (Math.random() - 0.5) * spreadX;
      pos[i*3+1] = (Math.random() - 0.5) * spreadY;
      pos[i*3+2] = zBase - Math.random() * 6.5;
      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.048, vertexColors: true, transparent: true, opacity: 0.82 })));
  }

  function setup(cv, camZ = 4.2){
    destroy();
    if(!cv || typeof THREE === 'undefined') return null;
    const w = cv.clientWidth || 480, h = cv.clientHeight || 220;
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    if(THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
    camera.position.set(0, 0.35, camZ);
    camera.lookAt(0, 0, 0);

    // Sunlit space lighting rig
    scene.add(new THREE.AmbientLight(0x4f6d9a, 0.62));
    const key = new THREE.DirectionalLight(0xfff5e4, 2.35);
    key.position.set(5, 3.5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.05);
    rim.position.set(-4.5, -1.8, -3);
    scene.add(rim);

    addSpectralStars(scene);
    return { cv, renderer, scene, camera };
  }

  function resize(s){
    const w = s.cv.clientWidth || 480, h = s.cv.clientHeight || 220;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if(s.cv.width !== Math.round(w * dpr) || s.cv.height !== Math.round(h * dpr)){
      s.renderer.setSize(w, h, false);
      s.camera.aspect = w / h;
      s.camera.updateProjectionMatrix();
    }
  }

  // 1) CDM-2026-884: Realistic Low-Earth-Orbit Conjunction Encounter
  function mountConjunction(cv, a, d){
    const s = setup(cv, 4.35);
    if(!s) return;
    const root = new THREE.Group();
    s.scene.add(root);

    // Subtle sunlit Earth limb horizon far below so it feels truly in LEO
    const earthLimb = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 64, 48),
      new THREE.MeshPhongMaterial({ color: 0x1e40af, emissive: 0x061630, shininess: 20 })
    );
    earthLimb.position.set(0, -5.25, -2.4);
    const limbGlow = new THREE.Mesh(
      new THREE.SphereGeometry(4.52, 64, 48),
      new THREE.ShaderMaterial({
        vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f=pow(max(0.0,0.78-dot(vN,vV)),3.0); gl_FragColor=vec4(0.24,0.72,1.0,clamp(f*0.72,0.0,0.52)); }`,
        blending: THREE.AdditiveBlending, side: THREE.BackSide, transparent: true, depthWrite: false
      })
    );
    limbGlow.position.copy(earthLimb.position);
    s.scene.add(earthLimb, limbGlow);

    const miss = Math.max(0, Number(a.miss) || 420);
    const sigma = Math.max(50, Number(a.sigma) || 650);
    const overlap = miss <= sigma;
    const col = overlap && d.cls !== 'ok' ? 0xff5c6c : statusCol(d.cls);

    // Crossing trajectory arcs
    const satPts = [], debPts = [];
    const sep = Math.min(1.55, 0.18 + (miss / 2200) * 1.35);
    for(let i = -30; i <= 30; i++){
      const x = i * 0.085;
      satPts.push(new THREE.Vector3(x, Math.sin(x * 0.45) * 0.14, 0));
      debPts.push(new THREE.Vector3(x * 0.72, sep * 0.55 - x * 0.22, x * 0.58 - sep * 0.28));
    }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(satPts), new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })));
    const debLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(debPts), new THREE.LineDashedMaterial({ color: 0xff5c6c, dashSize: 0.16, gapSize: 0.1, transparent: true, opacity: 0.88 }));
    debLine.computeLineDistances();
    root.add(debLine);

    // Uncertainty bubble + cinematic glow sprite
    const bubR = Math.max(0.45, Math.min(1.16, 0.35 + (sigma / 1000) * 0.76));
    const bubbleFill = new THREE.Mesh(
      new THREE.SphereGeometry(bubR, 36, 36),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: overlap ? 0.16 : 0.1, depthWrite: false })
    );
    const bubbleWire = new THREE.Mesh(
      new THREE.SphereGeometry(bubR, 18, 12),
      new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.34, depthWrite: false })
    );
    const centerGlow = makeGlowSprite(col, bubR * 1.9);
    centerGlow.material.opacity = 0.24;
    root.add(bubbleFill, bubbleWire, centerGlow);

    const sat = makeSat(0.62);
    const deb = makeDebris(0.95);
    root.add(sat, deb);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(bubR + 0.05, bubR + 0.1, 48),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.rotation.x = Math.PI / 2.2;
    root.add(ring);

    const linkGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const link = new THREE.Line(linkGeo, new THREE.LineDashedMaterial({ color: 0xf8fafc, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.82 }));
    root.add(link);

    const loop = () => {
      if(!cv.isConnected){ destroy(); return; }
      resize(s);
      const t = Date.now() / 1000;
      root.rotation.y = Math.sin(t * 0.32) * 0.38;
      root.rotation.x = 0.18 + Math.cos(t * 0.26) * 0.06;

      const u = Math.sin(t * 1.05);
      sat.position.set(u * 0.62, Math.sin(u * 0.45) * 0.08, 0);
      sat.rotation.y = Math.sin(t * 0.7) * 0.14;
      deb.position.set(-u * 1.15, sep * 0.55 + u * 0.34, -u * 0.9 - sep * 0.22);
      deb.rotation.x = t * 1.35;
      deb.rotation.z = t * 0.95;

      const p = 1 + (Math.sin(t * 3) * 0.5 + 0.5) * 0.18;
      ring.scale.set(p, p, 1);
      ring.material.opacity = 0.72 - (p - 1) * 2.1;
      link.geometry.setFromPoints([sat.position, deb.position]);
      link.computeLineDistances();

      s.renderer.render(s.scene, s.camera);
      active.raf = requestAnimationFrame(loop);
    };
    active = { renderer: s.renderer, cv, raf: requestAnimationFrame(loop) };
  }

  // 2) Analyze Alert: Realistic Meghna-Sat 1 Telemetry Core + Fuel Ring
  function mountSpacecraft(cv, a, d){
    const s = setup(cv, 3.85);
    if(!s) return;
    const root = new THREE.Group();
    s.scene.add(root);

    const sat = makeSat(0.96);
    root.add(sat);

    const fuelPct = num(a.fuelPct) != null
      ? Math.max(0, Math.min(100, num(a.fuelPct)))
      : (num(a.full) > 0 && num(a.fuel) != null ? Math.round((num(a.fuel) / num(a.full)) * 100) : 50);
    const fCol = fuelPct <= 20 ? 0xff5c6c : fuelPct <= 45 ? 0xfbbf24 : 0x34d399;

    const bgRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.44, 0.025, 14, 72),
      new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.48 })
    );
    bgRing.rotation.x = Math.PI / 2.55;
    const arc = Math.max(0.08, (fuelPct / 100) * Math.PI * 2);
    const fRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.44, 0.052, 16, 72, arc),
      new THREE.MeshBasicMaterial({ color: fCol, transparent: true, opacity: 0.94 })
    );
    fRing.rotation.x = Math.PI / 2.55;
    const sRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.016, 10, 64),
      new THREE.MeshBasicMaterial({ color: statusCol(d.cls), transparent: true, opacity: 0.62 })
    );
    sRing.rotation.y = Math.PI / 3;
    const coreGlow = makeGlowSprite(fCol, 1.3);
    coreGlow.material.opacity = 0.22;
    root.add(bgRing, fRing, sRing, coreGlow);

    const loop = () => {
      if(!cv.isConnected){ destroy(); return; }
      resize(s);
      const t = Date.now() / 1000;
      sat.rotation.y = t * 0.38;
      sat.rotation.z = Math.sin(t * 0.65) * 0.09;
      sat.position.y = Math.sin(t * 1.35) * 0.07;
      sRing.rotation.z = -t * 0.5;
      s.renderer.render(s.scene, s.camera);
      active.raf = requestAnimationFrame(loop);
    };
    active = { renderer: s.renderer, cv, raf: requestAnimationFrame(loop) };
  }

  // 3) History: Luminous 3D Alert Timeline Constellation
  function mountConstellation(cv, history){
    const s = setup(cv, 4.4);
    if(!s) return;
    const root = new THREE.Group();
    root.rotation.x = 0.25;
    s.scene.add(root);

    const list = (history || []).slice(0, 12);
    const n = Math.max(list.length, 3);
    const ringPts = [];
    for(let i = 0; i <= 96; i++){
      const th = (i / 96) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(Math.cos(th) * 1.85, Math.sin(th * 2) * 0.18, Math.sin(th) * 1.1));
    }
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })));

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.32, 1),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.46 })
    );
    const coreGlow = makeGlowSprite(0x38bdf8, 1.15);
    coreGlow.material.opacity = 0.32;
    root.add(core, coreGlow);

    const nodes = [];
    list.forEach((h, i) => {
      const th = (i / n) * Math.PI * 2;
      const col = recCol(h.rec);
      const grp = new THREE.Group();
      grp.position.set(Math.cos(th) * 1.85, Math.sin(th * 2) * 0.18, Math.sin(th) * 1.1);
      grp.add(new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 18, 18),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.85, roughness: 0.25 })
      ));
      grp.add(makeGlowSprite(col, 0.44));
      root.add(grp);
      root.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), grp.position.clone()]),
        new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.26 })
      ));
      nodes.push(grp);
    });

    const loop = () => {
      if(!cv.isConnected){ destroy(); return; }
      resize(s);
      const t = Date.now() / 1000;
      root.rotation.y = t * 0.2;
      core.rotation.x = t * 0.35;
      core.rotation.y = -t * 0.28;
      nodes.forEach((nd, i) => { nd.scale.setScalar(1 + Math.sin(t * 2.5 + i) * 0.14); });
      s.renderer.render(s.scene, s.camera);
      active.raf = requestAnimationFrame(loop);
    };
    active = { renderer: s.renderer, cv, raf: requestAnimationFrame(loop) };
  }

  // 4) Settings: Luminous Concentric 3D Risk Zones
  function mountThresholds(cv){
    const s = setup(cv, 4.1);
    if(!s) return;
    const root = new THREE.Group();
    s.scene.add(root);

    const makeZone = (r, color, op, wire) => new THREE.Mesh(
      new THREE.SphereGeometry(r, wire ? 18 : 32, wire ? 12 : 24),
      new THREE.MeshBasicMaterial({ color, wireframe: wire, transparent: true, opacity: op, depthWrite: false })
    );
    const zRed = makeZone(0.44, 0xff5c6c, 0.5, false);
    const zRedGlow = makeGlowSprite(0xff5c6c, 1.25); zRedGlow.material.opacity = 0.42;
    const zAmb = makeZone(0.88, 0xfbbf24, 0.3, true);
    const zGrn = makeZone(1.32, 0x34d399, 0.25, true);
    const eq = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.016, 10, 72),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.56 })
    );
    eq.rotation.x = Math.PI / 2.2;
    const orb = new THREE.Group();
    orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf8fafc })));
    orb.add(makeGlowSprite(0x38bdf8, 0.34));
    root.add(zRed, zRedGlow, zAmb, zGrn, eq, orb);

    const loop = () => {
      if(!cv.isConnected){ destroy(); return; }
      resize(s);
      const t = Date.now() / 1000;
      zAmb.rotation.y = t * 0.26;
      zGrn.rotation.y = -t * 0.15;
      zGrn.rotation.x = t * 0.12;
      orb.position.set(Math.cos(t * 0.85) * 1.52, Math.sin(t * 0.85) * 0.2, Math.sin(t * 0.85) * 1.52);
      s.renderer.render(s.scene, s.camera);
      active.raf = requestAnimationFrame(loop);
    };
    active = { renderer: s.renderer, cv, raf: requestAnimationFrame(loop) };
  }

  return { destroy, mountConjunction, mountSpacecraft, mountConstellation, mountThresholds, makeSat, makeDebris, makeGlowSprite };
})();
