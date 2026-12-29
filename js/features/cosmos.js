// ---------- Live Animated Astronomy Backdrop Canvas (Polished) ----------
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cv = document.createElement('canvas');
  cv.id = 'astro-cosmos-canvas';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);

  const ctx = cv.getContext('2d');
  if(!ctx) return;

  let w = 0, h = 0, dpr = 1;
  let stars = [];
  let meteors = [];
  let lastMeteor = 0;
  let mx = 0, my = 0, tx = 0, ty = 0; // gentle desktop parallax

  const STAR_COLORS = [
    [255, 255, 255],
    [186, 230, 253],
    [253, 230, 138],
    [196, 181, 253]
  ];

  let lastW = 0;
  function resize(force){
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    if(!force && lastW && nw === lastW && Math.abs(nh - h) < 120) return;
    lastW = nw;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = nw;
    h = nh;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(200, Math.max(75, Math.floor((w * h) / 8800)));
    stars = Array.from({ length: count }, () => {
      const rgb = STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)];
      const depth = 0.4 + Math.random() * 0.9;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.55 + depth * 1.15,
        a: 0.22 + Math.random() * 0.68,
        tw: 0.55 + Math.random() * 1.85,
        ph: Math.random() * Math.PI * 2,
        vx: (Math.random() - 0.5) * 0.055 * depth,
        vy: (Math.random() - 0.5) * 0.035 * depth,
        depth,
        rgb
      };
    });
  }

  function spawnMeteor(){
    const startX = Math.random() * w * 0.88;
    const startY = Math.random() * h * 0.42;
    const len = 100 + Math.random() * 95;
    const ang = (22 + Math.random() * 15) * (Math.PI / 180);
    const spd = 6.8 + Math.random() * 4.8;
    meteors.push({
      x: startX, y: startY,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      len, life: 1
    });
  }

  function drawRingedPlanet(t){
    const px = w * 0.86 + mx * -14;
    const py = h * 0.82 + my * -10;
    const pr = Math.min(w, h) * 0.145;
    if(pr < 42) return;

    ctx.save();
    ctx.translate(px, py);

    // Ambient cosmic halo behind the planet
    const halo = ctx.createRadialGradient(0, 0, pr * 0.5, 0, 0, pr * 2.3);
    halo.addColorStop(0, 'rgba(14, 116, 144, 0.14)');
    halo.addColorStop(0.55, 'rgba(59, 42, 140, 0.07)');
    halo.addColorStop(1, 'rgba(3, 7, 18, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, pr * 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-0.27 + Math.sin(t * 0.00016) * 0.018);

    // Back ring bands
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 2.08, pr * 0.43, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 15;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.72, pr * 0.34, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.12)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Planet sphere silhouette with atmospheric terminator
    const body = ctx.createRadialGradient(-pr * 0.36, -pr * 0.34, pr * 0.08, 0, 0, pr * 1.06);
    body.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
    body.addColorStop(0.45, 'rgba(9, 18, 40, 0.42)');
    body.addColorStop(0.88, 'rgba(56, 189, 248, 0.13)');
    body.addColorStop(1, 'rgba(3, 7, 18, 0)');
    ctx.beginPath();
    ctx.arc(0, 0, pr * 1.06, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();

    // Front ring bands
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 2.08, pr * 0.43, 0, 0, Math.PI);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 15;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.72, pr * 0.34, 0, 0, Math.PI);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.19)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 2.32, pr * 0.48, 0, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.08)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawDistantSatellite(t){
    const ang = (t * 0.00008) % (Math.PI * 2);
    const rx = w * 0.56;
    const ry = h * 0.36;
    const cx = w * 0.5 + mx * -8;
    const cy = h * 0.52 + my * -6;
    const sx = cx + Math.cos(ang) * rx;
    const sy = cy + Math.sin(ang) * ry;

    // Subtle faint orbital path arc
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.14, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.045)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating point to match ellipse tilt
    const ct = Math.cos(-0.14), st = Math.sin(-0.14);
    const dx = sx - cx, dy = sy - cy;
    const gx = cx + dx * ct - dy * st;
    const gy = cy + dx * st + dy * ct;

    const glint = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, 10);
    glint.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
    glint.addColorStop(0.35, 'rgba(56, 189, 248, 0.3)');
    glint.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.arc(gx, gy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function frame(t){
    if(document.hidden){ requestAnimationFrame(frame); return; }
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;

    ctx.clearRect(0, 0, w, h);
    drawRingedPlanet(t);
    drawDistantSatellite(t);

    // Subtle constellation links between nearby bright stars
    const bright = stars.filter(s => s.r > 1.38);
    ctx.lineWidth = 0.65;
    for(let i = 0; i < bright.length; i++){
      for(let j = i + 1; j < bright.length; j++){
        const ax = bright[i].x + mx * -12 * bright[i].depth;
        const ay = bright[i].y + my * -9 * bright[i].depth;
        const bx = bright[j].x + mx * -12 * bright[j].depth;
        const by = bright[j].y + my * -9 * bright[j].depth;
        const dist = Math.hypot(ax - bx, ay - by);
        if(dist < 130){
          ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - dist / 130) * 0.1})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
    }

    // Twinkling drifting stars with subtle depth parallax
    for(let i = 0; i < stars.length; i++){
      const s = stars[i];
      s.x += s.vx; s.y += s.vy;
      if(s.x < -3) s.x = w + 3;
      if(s.x > w + 3) s.x = -3;
      if(s.y < -3) s.y = h + 3;
      if(s.y > h + 3) s.y = -3;

      const px = s.x + mx * -12 * s.depth;
      const py = s.y + my * -9 * s.depth;
      const alpha = s.a * (0.55 + 0.45 * Math.sin(t * 0.0014 * s.tw + s.ph));
      const [r, g, b] = s.rgb;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Occasional gentle shooting stars / meteors
    if(t - lastMeteor > 4400 && Math.random() < 0.028){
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
      mg.addColorStop(0.4, `rgba(56, 189, 248, ${(m.life * 0.36).toFixed(3)})`);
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
