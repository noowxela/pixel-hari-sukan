'use strict';
/* ================= 5. Lontar Peluru ================= */
const shotput = (() => {
  const C = { x: -9.4, y: 0 }, CR = 1.07, SECT = .3048, GR = 9.8, R = .16;
  const CIRCLE = [118, 116, 112], PAD = [176, 172, 162], SHOT = [64, 66, 72], STOP = [244, 242, 236];
  const ME = P(HOUSE.kuning, 1, { stripe: [30, 30, 34], legs: [30, 30, 36] }), JUDGE = P([236, 236, 230], 2, { legs: [40, 40, 48], wear: 'songkok' });
  const RIVALS = [{ name: 'Merah', c: HOUSE.merah }, { name: 'Biru', c: HOUSE.biru }, { name: 'Hijau', c: HOUSE.hijau }];
  const H3 = [HOUSE.merah, HOUSE.biru, HOUSE.hijau];
  const FANS = [];
  [-3, 2.4, 7.8].forEach((x, k) => { FANS.push({ x: x + 1, y: -6.9, pal: P(H3[k], k) }); FANS.push({ x: x + 2.6, y: -7.1, pal: P(H3[k], (k + 2) % 4, k === 1 ? { wear: 'tudung', tudung: [60, 60, 70] } : {}) }); });
  const G = {};
  function groundColor(x, y, ix, iy, i) {
    if (!edgeAt(x - 1, y + .6, 16.4, 11.8, ix, iy)) return 0;
    const dx = x - C.x, dy = y - C.y, r = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    if (r <= 1.65) { kinds[i] = KIND_PAVE; if (r <= CR) return surface(CIRCLE, x, y, ix, iy); if (r <= CR + .07) return LINE; return surface(PAD, x, y, ix, iy); }
    if (dx > 0 && Math.abs(Math.abs(ang) - SECT) * r < .06 && r < 26) { kinds[i] = KIND_PAVE; return LINE; }
    if (dx > 0 && Math.abs(ang) <= SECT) {
      const m = r - CR;
      for (const k of [5, 10, 15, 20]) if (Math.abs(m - k) < .05 && ((r * Math.abs(ang) * 3) % 1) < .65) { kinds[i] = KIND_PAVE; return LINE; }
      return grassAt(x, y, ix, iy, i, .14);
    }
    return grassAt(x, y, ix, iy, i);
  }
  function bake() {
    bakeGround(groundColor);
    for (const k of [5, 10, 15, 20]) { const rr = CR + k, a = SECT + 1 / rr, q = project(C.x + Math.cos(a) * rr, C.y + Math.sin(a) * rr, 0); groundText(String(k), q.sx, q.sy, LINE); }
    let prev = null;
    for (let a = -.55; a <= .551; a += .11) { const p = [C.x + Math.cos(a) * (CR + .1), C.y + Math.sin(a) * (CR + .1), .1]; if (prev) capsule(prev, p, .09, .09, () => STOP, 'solid'); prev = p; }
    khemah(-3, -9.6, 4, 2.2, HOUSE.merah, 1); khemah(2.4, -9.6, 4, 2.2, HOUSE.biru, 7); khemah(7.8, -9.2, 3.6, 2.2, HOUSE.hijau, 13);
    palm(-13.4, 5.2, 5.2, 2); palm(-11, 7.6, 4.6, 6); rainTree(-13.8, -6.4, .9, 300, 20);
    flag(-12.2, -3.8); bench(-6.8, -6.8, 2.6); bin(-7.8, 5.6);
  }
  const distOf = (x, y) => Math.hypot(x - C.x, y - C.y) - CR;
  function hud() {
    setHud(G.best > 0 ? G.best.toFixed(2) + ' m' : '— m',
      (G.phase === 'over' ? 'final' : 'percubaan ' + Math.min(G.attempt + 1, 3) + '/3') + ' · ' + (G.marks.length ? G.marks.map(m => m == null ? 'X' : m.toFixed(2)).join(' · ') : 'no mark yet') + (G.pb ? ' · PB ' + G.pb.toFixed(2) : ''));
  }
  function reset() {
    bakedPix.set(pristinePix);
    Object.assign(G, { attempt: 0, marks: [], best: 0, pb: loadBest('sh'), cheer: 0, pins: [], judge: { x: 1.5, y: -4.6, moved: 0, tx: 1.5, ty: -4.6 },
      rivals: RIVALS.map((r, k) => ({ ...r, d: +lerp(10.4, 14.8, Math.random()).toFixed(2), ang: (k - 1) * .14 + (Math.random() - .5) * .06 })) });
    ready();
  }
  function ready() {
    Object.assign(G, { phase: 'ready', timer: 0, hold: 0, p: 0, th: .3, ball: null, release: -1, me: { x: C.x - .7, y: C.y, yaw: Math.PI, crouch: .45, moved: 0 } });
    hud(); setStatus('hold to spin, let go when the arrow is yellow');
  }
  function foul(text) {
    G.marks.push(null); G.phase = 'foul'; G.timer = 0; sound('whistle'); setStatus(text); hud();
  }
  function throwShot() {
    const me = G.me, q = clamp(G.p, 0, 1), v = 6.2 + 7.4 * Math.pow(q, .85), th = G.th, da = (1 - ease(q)) * .45;
    const st = { x: me.x + Math.cos(da) * .5, y: me.y + Math.sin(da) * .5, z: 2.15 };
    G.ball = { x: st.x, y: st.y, z: st.z, vx: Math.cos(da) * Math.cos(th) * v, vy: Math.sin(da) * Math.cos(th) * v, vz: Math.sin(th) * v, live: true };
    G.phase = 'flight'; G.release = 0; me.yaw = da; me.crouch = .1; G.timer = 0; sound('shoot'); setStatus('');
  }
  function landed() {
    const b = G.ball;
    b.live = false; b.z = R;
    dent(b.x, b.y); puff(b.x, b.y, 7, rgb(150, 120, 84), 2, 1.1); sound('thud');
    const ang = Math.atan2(b.y - C.y, b.x - C.x);
    if (Math.abs(ang) > SECT) { foul('luar sektor! no mark'); G.phase = 'measure'; return; }
    const d = Math.floor(distOf(b.x, b.y) * 100) / 100;
    G.marks.push(d); G.pins.push({ x: b.x, y: b.y });
    const pb = d > G.best;
    if (pb) G.best = d;
    G.judge.tx = b.x - .4; G.judge.ty = b.y - .6;
    if (pb && G.rivals.every(r => d > r.d)) G.cheer = 1.6;
    setStatus(d.toFixed(2) + ' m' + (d >= 15 ? ' · wah, kuat!' : d >= 11 ? ' · boleh!' : ' · lagi kuat sikit'));
    G.phase = 'measure'; G.timer = 0; hud();
  }
  function over() {
    G.phase = 'over'; G.timer = 0;
    const place = 1 + G.rivals.filter(r => r.d > G.best).length;
    if (G.best > G.pb) { G.pb = G.best; saveBest('sh', G.best); }
    if (place === 1) G.cheer = 2.4;
    hud();
    setStatus(['Johan! emas untuk Kuning', 'Naib johan, perak', 'Tempat ketiga, gangsa', 'Keempat… makan lagi banyak nasi lemak'][place - 1] + ' · ' + (G.best > 0 ? G.best.toFixed(2) + ' m' : 'no mark') + ' · tap to main lagi');
  }
  function update(dt) {
    G.timer += dt; G.cheer = Math.max(0, G.cheer - dt);
    if (G.release >= 0) { G.release += dt; if (G.release > .4) G.release = -1; }
    const me = G.me, j = G.judge;
    moveTo(j, j.tx, j.ty, 3, dt);
    if (G.phase === 'charge') {
      G.hold += dt; G.p = G.hold / 1.25;
      G.th = (40 + 22 * Math.sin(G.hold * 2 * Math.PI / .95 - Math.PI / 2)) * Math.PI / 180;
      const q = Math.min(G.p, 1), e = ease(q);
      me.x = C.x - .7 + 1.15 * e; me.yaw = Math.PI * (1 - e); me.crouch = .55 - .35 * q;
      if (G.p > 1.18) { me.x = C.x + CR + .3; foul('terkeluar bulatan! foul (X)'); }
    } else if (G.phase === 'flight') {
      const b = G.ball;
      for (let k = 0; k < 4; k++) {
        const h = dt / 4;
        b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h - .5 * GR * h * h; b.vz -= GR * h;
        if (b.z <= R) { landed(); break; }
      }
    } else if ((G.phase === 'measure' && G.timer > 2.4) || (G.phase === 'foul' && G.timer > 2)) {
      G.attempt++;
      if (G.attempt >= 3) over(); else ready();
    }
  }
  function down() {
    if (G.phase === 'over') { if (G.timer > .6) reset(); return; }
    if (G.phase === 'ready') { G.phase = 'charge'; G.hold = 0; G.p = 0; setStatus(''); }
  }
  function up() { if (G.phase === 'charge') throwShot(); }
  function pin(x, y, color) {
    dynamicAdd([x, y, 0], [x, y, .85], .03, .03, () => WHITE);
    const rp = rampOf(color);
    for (let a = 0; a <= .45; a += .03) for (let z = 0; z <= .26; z += .03) plot(x + .7071 * a, y - .7071 * a, .85 - z, rp[3]);
  }
  function draw() {
    frameStart();
    crowd(FANS, G.cheer, G.ball && G.ball.live ? G.ball : null);
    for (const r of G.rivals) pin(C.x + Math.cos(r.ang) * (CR + r.d), C.y + Math.sin(r.ang) * (CR + r.d), r.c);
    for (const p of G.pins) pin(p.x, p.y, HOUSE.kuning);
    const j = G.judge;
    person(j.x, j.y, j.moved > .3 ? Math.atan2(j.ty - j.y, j.tx - j.x) : Math.PI * .75, j.moved > .3 ? walkPose(j) : { stance: .12, armR: .3, armL: .2 }, JUDGE);
    const me = G.me;
    let pose;
    if (G.phase === 'ready') pose = { crouch: .4, lean: .35, stance: .3, armR: 2.5, armL: 1.3 };
    else if (G.phase === 'charge') pose = { crouch: me.crouch, lean: .35, stance: .35, armR: 2.5, armL: 1.6 };
    else if (G.release >= 0) { const t = G.release / .4; pose = { crouch: 0, lean: lerp(.3, -.1, t), stance: .3, armR: lerp(2.4, 1.9, t), armL: .6, z: .15 * Math.sin(Math.PI * t) }; }
    else if (G.cheer > 0) pose = { stance: .15, armR: 3, armL: 3 };
    else pose = { stance: .2, armR: .3, armL: .3 };
    person(me.x, me.y, me.yaw, pose, ME);
    let bp = G.ball;
    if (!bp || (!bp.live && G.phase !== 'measure' && G.phase !== 'over')) {
      if (G.phase === 'ready' || G.phase === 'charge' || G.phase === 'foul') {
        const h = headOf(me.x, me.y, me.yaw, pose);
        bp = { x: h[0] - Math.sin(me.yaw) * .3, y: h[1] + Math.cos(me.yaw) * .3, z: h[2] - .12 };
      } else bp = null;
    }
    if (bp) { sphere(bp.x, bp.y, bp.z, R, SHOT, 'gloss'); castShadow(bp.x, bp.y, bp.z - R, R, 1, 0); }
    frameEnd();
    if (G.phase === 'charge') {
      const da = (1 - ease(Math.min(G.p, 1))) * .45, st = { x: me.x + Math.cos(da) * .5, y: me.y + Math.sin(da) * .5, z: 2.15 }, pts = [];
      for (let k = 2; k <= 10; k++) { const d = k * .26; const q = project(st.x + Math.cos(da) * Math.cos(G.th) * d, st.y + Math.sin(da) * Math.cos(G.th) * d, st.z + Math.sin(G.th) * d); pts.push([q.sx, q.sy], [q.sx + 1, q.sy]); }
      const good = Math.abs(G.th * 180 / Math.PI - 40) < 5.5;
      haloDots(pts); drawDots(pts, good ? SIGNAL : INK);
      const q = project(me.x, me.y, 2.2); vmeter(q.sx - 18, q.sy, G.p / 1.18, .85 / 1.18, 1 / 1.18, 1 / 1.18);
    } else if (G.phase === 'ready' && G.attempt === 0) { const q = project(me.x, me.y, 3); drawArrow(q.sx, q.sy, clock); }
    if (G.phase === 'measure' && G.pins.length && G.marks[G.marks.length - 1] != null) {
      const p = G.pins[G.pins.length - 1], a = Math.atan2(p.y - C.y, p.x - C.x), pts = [];
      const d = distOf(p.x, p.y), t1 = clamp(G.timer / 1.2, 0, 1);
      for (let s = 0; s <= d * t1; s += .2) { const q = project(C.x + Math.cos(a) * (CR + s), C.y + Math.sin(a) * (CR + s), .02); pts.push([q.sx, q.sy]); }
      drawDots(pts, SIGNAL);
    }
    present();
  }
  return { id: 'lontar-peluru', title: 'Lontar Peluru', scene: { originY: 8 }, bake, reset, update, draw, down, up,
    label: 'Shot put circle and throwing sector on a school field. Hold and release to throw.',
    rules: ['Three throws. The best one counts.', 'Hold to spin across the circle: power builds while you hold. Hold into the red and you step out: foul.',
      'The arrow swings between low and high. Let go when it turns yellow, around 40°.',
      'Let go too early and the shot flies weak and can land outside the sector.',
      'Beat the marks of Merah, Biru and Hijau for gold.'] };
})();

SukanTaman.start(shotput);
