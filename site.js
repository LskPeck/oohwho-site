/*
 * The home page's sky: thousands of points, each one a person. They begin as a planet and, as the page
 * scrolls, become orbits, two worlds that join into one, a horizon, and last the nine dots of the mark.
 */
document.documentElement.classList.add('js');
const says = document.querySelectorAll('.say,.points li');
if (says.length) {
  const seen = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) { e.target.classList.add('on'); seen.unobserve(e.target); } }, { threshold: 0.25 });
  says.forEach((s) => seen.observe(s));
}

const sky = document.querySelector('#sky');
if (sky) {
  const g = sky.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)');
  const scenes = [...document.querySelectorAll('[data-sky]')];
  const small = matchMedia('(max-width:820px)');
  const N = small.matches ? 8000 : 17000, TAU = Math.PI * 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (t) => t * t * t * (t * (6 * t - 15) + 10);

  const ball = new Float32Array(N * 3), rings = new Float32Array(N * 3), mark = new Float32Array(N * 2), far = new Float32Array(N * 3), late = new Float32Array(N), glint = new Float32Array(N), warm = new Uint8Array(N), land = new Float32Array(N);
  // The person who gets found: a point on the lit face, and a grain of the ring in the mark.
  let found = 0, best = 9;
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;
    const j = () => (rnd() - 0.5) * 0.026, v = [Math.cos(a) * r + j(), y + j(), Math.sin(a) * r + j()], len = Math.hypot(...v);
    ball.set(v.map((n) => n / len), i * 3);
    // Bright regions and quiet ones, so it reads as a world and not a grid.
    const [X, Y, Z] = v, f = Math.sin(3.3 * X + 1.7 * Y + 0.6) + Math.sin(2.9 * Y - 3.1 * Z + 2.1) + Math.sin(4.7 * Z + 2.3 * X + 4) + 0.7 * Math.sin(9 * X - 7 * Y + 5 * Z);
    land[i] = 0.3 + 0.95 * ease(clamp((f + 1.3) / 2.6));
    // Eight orbits, one for each chapter, thinning outwards.
    const k = Math.floor(rnd() * 8), rad = 0.5 + k * 0.17 + (rnd() + rnd() - 1) * 0.035, b = rnd() * TAU;
    rings.set([Math.cos(b) * rad, (rnd() - 0.5) * 0.012, Math.sin(b) * rad], i * 3);
    far.set([rnd(), rnd(), 0.15 + rnd() * rnd() * 0.85], i * 3);
    // Nine dots; the middle right one is the open ring.
    const d = i % 9, c = rnd() * TAU, hole = d === 5, q = hole ? 0.082 + rnd() * 0.052 : Math.sqrt(rnd()) * 0.098;
    mark.set([((d % 3) - 1) * 0.36 + Math.cos(c) * q, (Math.floor(d / 3) - 1) * 0.36 + Math.sin(c) * q], i * 2);
    warm[i] = hole ? 1 : 0;
    late[i] = rnd(); glint[i] = 0.55 + rnd() * 0.45;
    const m = Math.abs(ball[i * 3 + 1] - 0.42);
    if (hole && m < best) { best = m; found = i; }
  }

  let W = 0, H = 0, dpr = 1, spin = 0, p = 0, last = 0;
  const out = { x: 0, y: 0, a: 0, z: 0 };
  /** Centre and radius of each world. */
  const place = {
    globe: () => (small.matches ? [W * 0.68, H * 0.1 + Math.min(W * 0.58, H * 0.28), Math.min(W * 0.58, H * 0.28)] : [W * 0.79, H * 0.13 + Math.min(H * 0.62, W * 0.345), Math.min(H * 0.62, W * 0.345)]),
    twin: (local, side) => {
      const apart = 1 - ease(clamp((local - 0.36) / 0.3)), R = small.matches ? W * 0.27 : Math.min(H * 0.28, W * 0.145);
      return [W * (small.matches ? 0.5 : 0.73) + side * apart * R * 0.82, H * (small.matches ? 0.33 : 0.5) - side * apart * R * 0.3, R * (1 + 0.16 * (1 - apart)), apart];
    },
    horizon: () => { const R = Math.max(W * 0.85, H * 1.1); return [W * (small.matches ? 0.5 : 0.62), H * (small.matches ? 0.38 : 0.76) + R, R]; },
  };
  /** Where point i sits in a scene, and how bright it is. `local` runs 0 to 1 as the scene passes. */
  const at = {
    globe(i) { return world(i, ...place.globe(), spin, 0); },
    orbits(i) {
      const c = Math.cos(spin * 0.7), s = Math.sin(spin * 0.7), X = rings[i * 3], Z = rings[i * 3 + 2], x = X * c + Z * s, z = Z * c - X * s;
      const R = small.matches ? W * 0.34 : Math.min(H * 0.36, W * 0.165), tilt = 0.36, roll = -0.32;
      const u = x, v = z * tilt + rings[i * 3 + 1];
      out.x = W * (small.matches ? 0.5 : 0.71) + (u * Math.cos(roll) - v * Math.sin(roll)) * R;
      out.y = H * (small.matches ? 0.34 : 0.5) + (u * Math.sin(roll) + v * Math.cos(roll)) * R;
      out.z = z; out.a = Math.min(1, 0.2 + 0.72 * (z / 1.8 + 0.5)) * glint[i];
    },
    twins(i, local) {
      const side = i % 2 ? 1 : -1, [x, y, R, apart] = place.twin(local, side);
      world(i, x, y, R, spin * 1.4 + side * apart, 0);
    },
    stars(i) {
      out.x = far[i * 3] * W; out.y = ((far[i * 3 + 1] + spin * 0.012 * far[i * 3 + 2]) % 1) * H; out.z = 1;
      out.a = i % 9 ? 0 : 0.5 * far[i * 3 + 2];
    },
    horizon(i) { return world(i, ...place.horizon(), spin * 0.35, 1); },
    mark(i) {
      const R = small.matches ? W * 0.62 : Math.min(H * 0.62, W * 0.34);
      out.x = W * (small.matches ? 0.5 : 0.7) + mark[i * 2] * R; out.y = H * (small.matches ? 0.33 : 0.5) + mark[i * 2 + 1] * R; out.z = 1; out.a = 0.92 * glint[i];
    },
  };
  /** A lit sphere: sunlight from the upper left, a thin bright edge, and almost nothing on the far side. */
  function world(i, cx, cy, R, turn, rim) {
    const X = ball[i * 3], Y = ball[i * 3 + 1], Z = ball[i * 3 + 2], c = Math.cos(turn), s = Math.sin(turn);
    const x = X * c + Z * s, z0 = Z * c - X * s, y = Y * 0.94 - z0 * 0.342, z = z0 * 0.94 + Y * 0.342;
    out.x = cx + x * R; out.y = cy - y * R; out.z = z;
    const sun = rim ? Math.max(0, y * 2.6 - 1.6) : Math.max(0, -0.62 * x + 0.55 * y + 0.56 * z), edge = Math.pow(1 - Math.abs(z), 3);
    out.a = z < 0 ? 0.05 + (rim ? 0.25 : 0.1) * edge * (sun + 0.2) : Math.min(1, (0.05 + 1.25 * Math.pow(sun, 1.3)) * land[i] + 0.4 * edge * sun) * glint[i];
  }

  /** Sunlight on a world: a soft sheen on the lit side and air glowing along its edge. */
  function light(c, x, y, R, air, dx, dy, deep) {
    const ring = (r0, r1, stops) => { const f = c.createRadialGradient(x, y, r0, x, y, r1); for (const [o, a] of stops) f.addColorStop(o, `rgba(205,216,255,${a})`); return f; };
    c.fillStyle = ring(R, R + air, [[0, 0.5], [0.08, 0.3], [0.25, 0.13], [0.55, 0.04], [1, 0]]);
    c.beginPath(); c.arc(x, y, R + air, 0, TAU); c.arc(x, y, R, 0, TAU, true); c.fill();
    c.fillStyle = ring(R - air * 0.9, R, [[0, 0], [0.6, 0.06], [0.9, 0.2], [1, 0.42]]);
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(245,247,255,.95)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
    // Fades round to the night side.
    const m = c.createLinearGradient(x + dx * R, y + dy * R, x + dx * R * deep, y + dy * R * deep);
    m.addColorStop(0, '#000'); m.addColorStop(0.35, 'rgba(0,0,0,.55)'); m.addColorStop(1, 'transparent');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = m; c.fillRect(-1e4, -1e4, 2e4, 2e4); c.globalCompositeOperation = 'source-over';
  }
  const layer = { globe: document.createElement('canvas'), horizon: document.createElement('canvas'), twin: document.createElement('canvas') };
  const PAD = 1.3;
  function paint() {
    for (const [name, w, h] of [['globe', W, H], ['horizon', W, H], ['twin', 0, 0]]) {
      const c = layer[name], R = name === 'twin' ? place.twin(1, 1)[2] : 0, side = R * 2 * PAD;
      c.width = (w || side) * dpr; c.height = (h || side) * dpr;
      const x = c.getContext('2d'); x.scale(dpr, dpr);
      if (name === 'twin') light(x, side / 2, side / 2, R, R * 0.2, -0.75, -0.66, 0.1);
      else { const [cx, cy, r] = place[name](); if (name === 'globe') light(x, cx, cy, r, r * 0.17, -0.75, -0.66, 0.1); else light(x, cx, cy, r, H * 0.2, 0, -1, 0.72); }
    }
  }
  /** How much of a scene is on show while one turns into the next. */
  const share = (name, A, Z, t) => Math.max(A === name ? clamp(1 - t * 2.4) : 0, Z === name ? clamp(t * 2.4 - 1.4) : 0);

  const B = 14, lists = Array.from({ length: B * 2 }, () => []);
  function draw() {
    let k = 0, t = 0;
    const last = scenes.length - 1, q = Math.min(last, Math.max(0, p));
    k = Math.min(last, Math.floor(q)); t = k === last ? 0 : clamp((q - k - 0.22) / 0.56);
    if (still.matches) { k = Math.round(q); t = 0; }
    const A = scenes[k].dataset.sky, Z = scenes[Math.min(last, k + 1)].dataset.sky;
    const la = clamp(q - k + 0.5), lz = clamp(q - k - 0.5);
    for (const l of lists) l.length = 0;
    let fx = 0, fy = 0, fa = 0;
    const tint = (A === 'mark' ? 1 - t : 0) + (Z === 'mark' ? t : 0);
    for (let i = 0; i < N; i++) {
      at[A](i, la);
      let x = out.x, y = out.y, a = out.a, z = out.z;
      if (t > 0) {
        const m = ease(clamp(t * 1.5 - late[i] * 0.5));
        at[Z](i, lz);
        x += (out.x - x) * m; y += (out.y - y) * m; a += (out.a - a) * m; z += (out.z - z) * m;
      }
      if (i === found) { fx = x; fy = y; fa = clamp(z * 3); }
      if (a < 0.02 || x < 0 || y < 0 || x > W || y > H) continue;
      lists[Math.min(B - 1, (a * B) | 0) + (warm[i] && late[i] < tint ? B : 0)].push(x, y);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    for (const name of ['globe', 'horizon']) { const a = share(name, A, Z, t); if (a) { g.globalAlpha = a; g.drawImage(layer[name], 0, 0, W, H); } }
    const w = share('twins', A, Z, t);
    if (w) for (const side of [1, -1]) {
      const [x, y, R, apart] = place.twin(A === 'twins' ? la : lz, side);
      if (side < 0 && apart < 0.01) break;
      g.globalAlpha = w * (side < 0 ? clamp(apart * 6) : 1); g.drawImage(layer.twin, x - R * PAD, y - R * PAD, R * PAD * 2, R * PAD * 2);
    }
    g.globalAlpha = 1;
    for (let b = 0; b < B * 2; b++) {
      const l = lists[b]; if (!l.length) continue;
      const a = ((b % B) + 0.7) / B, s = 0.85 + a * (small.matches ? 0.75 : 0.95);
      g.fillStyle = b < B ? `rgba(240,240,250,${a})` : `rgba(255,74,28,${a})`;
      for (let j = 0; j < l.length; j += 2) g.fillRect(l[j], l[j + 1], s, s);
    }
    // The one who was found.
    const show = fa * clamp(1 - tint * 2) * (A === 'stars' ? t : Z === 'stars' ? 1 - t : 1);
    if (show > 0.02) { g.globalAlpha = show; g.strokeStyle = '#ff4a1c'; g.lineWidth = 2; g.beginPath(); g.arc(fx, fy, 7, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  }
  /** Which scene is in the middle of the screen. A scene taller than the screen holds its sky until its end is in view. */
  function where() {
    const mid = scrollY + innerHeight / 2, half = (s) => Math.min(s.offsetHeight, innerHeight) / 2;
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i], n = scenes[i + 1], c = s.offsetTop + s.offsetHeight - half(s);
      if (!n) return i;
      const d = n.offsetTop + half(n);
      if (mid < d) return i + Math.max(0, (mid - c) / (d - c));
    }
    return 0;
  }
  const sharp = () => Math.min(2, devicePixelRatio || 1);
  /** Phones can settle their address bar without saying the page has changed size, which would leave the sky stretched. So it is checked, not waited for. */
  const fits = () => sky.clientWidth === W && sky.clientHeight === H && sharp() === dpr;
  function size() { W = sky.clientWidth; H = sky.clientHeight; dpr = sharp(); sky.width = W * dpr; sky.height = H * dpr; paint(); if (still.matches) { p = where(); draw(); } }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!fits()) size();
    spin += dt * 0.075; p += (where() - p) * (1 - Math.exp(-dt * 7));
    draw();
    if (!still.matches) requestAnimationFrame(frame);
  }
  spin = 0.4; p = where(); size();
  const check = () => { if (!fits()) size(); };
  for (const e of ['resize', 'pageshow', 'load']) addEventListener(e, check);
  if (window.ResizeObserver) new ResizeObserver(check).observe(sky);
  if (still.matches) addEventListener('scroll', () => { p = where(); draw(); }, { passive: true }); else requestAnimationFrame(frame);
}
