// ---------- Original ASTROQON Deep-Space & Orbital Backdrop Canvas ----------
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cv = document.createElement('canvas');
  cv.id = 'astro-cosmos-canvas';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);

  const ctx = cv.getContext('2d');
  if(!ctx) return;

  let w = 0, h = 0, dpr = 1, lastW = 0;
  let stars = [];
  let meteors = [];
  let dust = [];
  let lastMeteor = 0;
  let mx = 0, my = 0, tx = 0, ty = 0;

  const STAR_COLORS = [
    [255, 255, 255],
    [186, 230, 253],
    [165, 243, 252],
    [224, 231, 255]
  ];

  function resize(force){
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    if(!force && lastW && nw === lastW && Math.abs(nh - h) < 120) return;
    lastW = nw;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = nw; h = nh;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(210, Math.max(80, Math.floor((w * h) / 8400)));
    stars = Array.from({ length: count }, () => {
      const rgb = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
      const depth = 0.35 + Math.random() * 0.95;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.5 + depth * 1.15,
        a: 0.2 + Math.random() * 0.68,
        tw: 0.5 + Math.random() * 1.9,
        ph: Math.random() * Math.PI * 2,
        vx: (Math.random() - 0.5) * 0.05 * depth,
        vy: (Math.random() - 0.5) * 0.03 * depth,
        depth, rgb
      };
    });

    // Subtle floating nebula dust motes
    dust = Array.from({ length: 14 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 90 + Math.random() * 140,
      ph: Math.random() * Math.PI * 2,
      sp: 0.00018 + Math.random() * 0.00022,
      hue: Math.random() < 0.55 ? 'rgba(56,189,248,' : 'rgba(99,102,241,'
    }));
  }

  function spawnMeteor(){
    const startX = Math.random() * w * 0.85;
    const startY = Math.random() * h * 0.38;
    const len = 105 + Math.random() * 95;
    const ang = (24 + Math.random() * 14) * (Math.PI / 180);
    const spd = 6.5 + Math.random() * 4.5;
    meteors.push({
      x: startX, y: startY,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      len, life: 1
    });
  }

  // Original ASTROQON orbital telemetry arcs & Earth-horizon aurora glow
  function drawOrbitalHorizon(t){
    const cx = w * 0.5 + mx * -8;
    const R = Math.max(w * 1.15, 1100);
    const cy = h + R - Math.min(h * 0.14, 110) + my * -5;

    ctx.save();
    // Soft deep-blue & cyan atmospheric limb curve at bottom
    const limb = ctx.createRadialGradient(cx, cy, R - 26, cx, cy, R + 90);
    limb.addColorStop(0, 'rgba(3, 7, 18, 0)');
    limb.addColorStop(0.28, 'rgba(14, 165, 233, 0.10)');
    limb.addColorStop(0.5, 'rgba(56, 189, 248, 0.045)');
    limb.addColorStop(1, 'rgba(3, 7, 18, 0)');
    ctx.fillStyle = limb;
    ctx.beginPath();
    ctx.arc(cx, cy, R + 90, Math.PI * 1.15, Math.PI * 1.85);
    ctx.fill();

    // Subtle crisp orbital shell arc
    ctx.beginPath();
    ctx.arc(cx, cy, R + 2, Math.PI * 1.25, Math.PI * 1.75);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Slow sweeping orbital satellite nodes along upper sky ellipse
    const ocx = w * 0.52 + mx * -10;
    const ocy = h * 0.44 + my * -7;
    const orx = Math.min(w * 0.58, 760);
    const ory = Math.min(h * 0.34, 290);

    ctx.translate(ocx, ocy);
    ctx.rotate(-0.18);

    ctx.beginPath();
    ctx.ellipse(0, 0, orx, ory, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 10]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Two delicate counter-orbiting beacons
    [0, Math.PI * 1.15].forEach((offset, idx) => {
      const a = (t * (idx === 0 ? 0.00009 : -0.000065) + offset) % (Math.PI * 2);
      const sx = Math.cos(a) * orx;
      const sy = Math.sin(a) * ory;
      const glow = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 11);
      glow.addColorStop(0, idx === 0 ? 'rgba(224,242,254,0.9)' : 'rgba(167,243,208,0.75)');
      glow.addColorStop(0.35, idx === 0 ? 'rgba(56,189,248,0.32)' : 'rgba(52,211,153,0.22)');
      glow.addColorStop(1, 'rgba(3,7,18,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 11, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  // Soft spiral galaxy core in upper-left deep space
  function drawGalaxyCore(t){
    const gx = w * 0.14 + mx * -6;
    const gy = h * 0.18 + my * -5;
    const r = Math.min(w, h) * 0.22;
    if(r < 50) return;

    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(t * 0.000025 + 0.45);
    ctx.scale(1.35, 0.55);

    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    g.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
    g.addColorStop(0.32, 'rgba(99, 102, 241, 0.07)');
    g.addColorStop(0.68, 'rgba(56, 189, 248, 0.03)');
    g.addColorStop(1, 'rgba(3, 7, 18, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Two subtle spiral dust arms
    for(let arm = 0; arm < 2; arm++){
      ctx.beginPath();
      for(let i = 0; i < 42; i++){
        const ang = i * 0.14 + arm * Math.PI;
        const rad = i * (r / 44);
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if(i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.055)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame(t){
    if(document.hidden){ requestAnimationFrame(frame); return; }
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;

    ctx.clearRect(0, 0, w, h);

    // Soft breathing nebula dust
    for(let i = 0; i < dust.length; i++){
      const d = dust[i];
      const op = 0.022 + 0.014 * Math.sin(t * d.sp + d.ph);
      const dg = ctx.createRadialGradient(d.x, d.y, 4, d.x, d.y, d.r);
      dg.addColorStop(0, d.hue + op.toFixed(4) + ')');
      dg.addColorStop(1, d.hue + '0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawGalaxyCore(t);
    drawOrbitalHorizon(t);

    // Subtle constellation links
    const bright = stars.filter(s => s.r > 1.38);
    ctx.lineWidth = 0.6;
    for(let i = 0; i < bright.length; i++){
      for(let j = i + 1; j < bright.length; j++){
        const ax = bright[i].x + mx * -11 * bright[i].depth;
        const ay = bright[i].y + my * -8 * bright[i].depth;
        const bx = bright[j].x + mx * -11 * bright[j].depth;
        const by = bright[j].y + my * -8 * bright[j].depth;
        const dist = Math.hypot(ax - bx, ay - by);
        if(dist < 125){
          ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - dist / 125) * 0.095})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
    }

    // Crisp twinkling stars with depth parallax
    for(let i = 0; i < stars.length; i++){
      const s = stars[i];
      s.x += s.vx; s.y += s.vy;
      if(s.x < -3) s.x = w + 3;
      if(s.x > w + 3) s.x = -3;
      if(s.y < -3) s.y = h + 3;
      if(s.y > h + 3) s.y = -3;

      const px = s.x + mx * -11 * s.depth;
      const py = s.y + my * -8 * s.depth;
      const alpha = s.a * (0.52 + 0.48 * Math.sin(t * 0.0014 * s.tw + s.ph));
      const [r, g, b] = s.rgb;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Occasional meteors
    if(t - lastMeteor > 4200 && Math.random() < 0.03){
      spawnMeteor();
      lastMeteor = t;
    }
    for(let i = meteors.length - 1; i >= 0; i--){
      const m = meteors[i];
      m.x += m.vx; m.y += m.vy; m.life -= 0.017;
      if(m.life <= 0 || m.x > w + 130 || m.y > h + 130){
        meteors.splice(i, 1); continue;
      }
      const mag = Math.hypot(m.vx, m.vy) || 1;
      const tx2 = m.x - (m.vx / mag) * m.len;
      const ty2 = m.y - (m.vy / mag) * m.len;
      const mg = ctx.createLinearGradient(m.x, m.y, tx2, ty2);
      mg.addColorStop(0, `rgba(224, 242, 254, ${(m.life * 0.92).toFixed(3)})`);
      mg.addColorStop(0.4, `rgba(56, 189, 248, ${(m.life * 0.34).toFixed(3)})`);
      mg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.strokeStyle = mg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx2, ty2);
      ctx.stroke();
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('pointermove', e => {
    if(e.pointerType !== 'mouse') return;
    tx = (e.clientX / Math.max(1, w) - 0.5) * 2;
    ty = (e.clientY / Math.max(1, h) - 0.5) * 2;
  }, { passive: true });

  resize(true);
  window.addEventListener('resize', () => resize(false), { passive: true });
  requestAnimationFrame(frame);
})();
