'use strict';
/* ================= 1. Bola Keranjang ================= */
const basketball = (() => {
  const BASE = -8.4, HALF = 5.6, SIDE = 7.4, BOARD_X = -7.25, HX = -6.7, HZ = 3.05, RIM = .4, R = .2, GR = 9.8;
  const COURT = [58, 116, 104], KEY = [176, 88, 62], APRON = [150, 146, 138], BALL = [212, 104, 42], BOARD = [238, 238, 232], ORANGE = [226, 98, 36];
  const SEAM = rgb(70, 32, 20);
  const ME = { shirt: [198, 46, 44], stripe: [244, 240, 230], legs: [34, 34, 42], hair: [24, 22, 22], skin: SK[1] };
  const KID = { shirt: [244, 242, 234], stripe: [244, 242, 234], legs: [44, 72, 128], hair: [24, 22, 22], skin: SK[3] };
  const CROWD = [
    { x: 5.3, y: -7.0, pal: P([70, 120, 170], 0, { wear: 'tudung', tudung: [230, 150, 172] }) },
    { x: 6.5, y: -7.3, pal: P([238, 234, 222], 2, { wear: 'songkok', legs: [60, 70, 90] }) },
    { x: 7.6, y: -6.9, scale: .7, pal: P([236, 184, 52], 1) },
  ];
  const ANG = [-1.1, -.55, 0, .55, 1.1], SPOTS = [];
  for (let k = 0; k < 10; k++) { const near = k < 5, a = ANG[near ? k : 9 - k], d = near ? 4.5 : 7.1; SPOTS.push({ x: HX + Math.cos(a) * d, y: Math.sin(a) * d, d, pts: near ? 2 : 3 }); }
  const G = {};
  function lineAt(x, y) {
    const ay = Math.abs(y), t = .075, FT = BASE + 5.8;
    if (Math.abs(x - BASE) < t && ay <= SIDE + t) return true;
    if (Math.abs(ay - SIDE) < t && x >= BASE - t && x <= HALF + t) return true;
    if (Math.abs(x - HALF) < t && ay <= SIDE) return true;
    if (Math.abs(x - FT) < t && ay <= 2.45) return true;
    if (Math.abs(ay - 2.45) < t && x >= BASE && x <= FT) return true;
    if (Math.abs(Math.hypot(x - FT, y) - 1.8) < t && x >= FT) return true;
    if (Math.abs(Math.hypot(x - HX, y) - 6.75) < t && x >= HX) return true;
    if (Math.abs(ay - 6.75) < t && x >= BASE && x <= HX) return true;
    return Math.abs(Math.hypot(x - HALF, y) - 1.8) < t && x <= HALF;
  }
  function groundColor(x, y, ix, iy, i) {
    if (!edgeAt(x + 1.8, y, 16, 12.4, ix, iy)) return 0;
    const ay = Math.abs(y);
    if (x >= BASE - 1.1 && x <= HALF + 1.2 && ay <= SIDE + 1.1) {
      kinds[i] = KIND_PAVE;
      if (lineAt(x, y) && hash(ix, iy) > .06) return LINE;
      if (!(x >= BASE && x <= HALF && ay <= SIDE)) return surface(APRON, x, y, ix, iy);
      const key = x <= BASE + 5.8 && ay <= 2.45;
      return surface(key ? KEY : COURT, x, y, ix, iy, Math.max(0, 1 - Math.hypot(x - HX - 2, y) / 3.5) * .22);
    }
    return grassAt(x, y, ix, iy, i);
  }
  function bake() {
    bakeGround(groundColor);
    fence(-10.2, -9.2, -10.2, 9, 2.8);
    fence(-10.2, -9.2, 3.8, -9.2, 2.8);
    box(-9.2, -.14, 0, -8.92, .14, 3.56, STEEL, 1);
    for (let z = .3; z < 3.5; z += .35) castShadow(-9.06, 0, z, .16);
    box(-9.15, -.07, 3.38, BOARD_X - .07, .07, 3.5, STEEL, 2);
    box(BOARD_X - .08, -.9, 2.78, BOARD_X, .9, 3.86, BOARD, 3);
    for (let y = -.85; y <= .85; y += .28) for (let z = 2.9; z < 3.8; z += .3) castShadow(BOARD_X - .04, y, z, .16);
    const red = rgb(204, 52, 40);
    for (let y = -.3; y <= .3; y += .015) { plot(BOARD_X + .01, y, 3.1, red); plot(BOARD_X + .01, y, 3.5, red); }
    for (let z = 3.1; z <= 3.5; z += .015) { plot(BOARD_X + .01, -.3, z, red); plot(BOARD_X + .01, .3, z, red); }
    capsule([BOARD_X, 0, HZ], [HX - RIM, 0, HZ], .04, .04, () => ORANGE, 'solid');
    for (let a = 0; a < 6.283; a += .035) sphere(HX + Math.cos(a) * RIM, Math.sin(a) * RIM, HZ, .045, ORANGE, 'solid');
    const net = rgb(240, 240, 234);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; for (let t = 0; t <= 1; t += .03) { const r = lerp(RIM, .22, t), b = a + t * .6; plot(HX + Math.cos(b) * r, Math.sin(b) * r, HZ - .04 - t * .5, net); } }
    for (const t of [.35, .7]) for (let a = 0; a < 6.283; a += .04) { const r = lerp(RIM, .22, t); plot(HX + Math.cos(a) * r, Math.sin(a) * r, HZ - .04 - t * .5, net); }
    for (let a = 0; a < 6.283; a += .5) castShadow(HX + Math.cos(a) * RIM, Math.sin(a) * RIM, HZ, .06, 1, 0);
    rainTree(-12.6, 5.4, 1, 340, 0);
    palm(-11.8, -6.6, 5.6, 3); palm(-13.2, -2.8, 4.8, 7);
    wakaf(5, -11, 9);
    lamp(-9.6, 8.6); bench(-7.6, 9.3); bin(-4.6, 9.6);
    flag(-11.4, -9.8);
  }
  const spot = () => SPOTS[Math.min(G.shot, 9)];
  function facing(p) { const dx = HX - p.x, dy = -p.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
  function heldReady() { const me = G.me, [fx, fy] = facing(me); return { x: me.x + fx * .98, y: me.y + fy * .98, z: 1.28 - .06 + .95 - .16 }; }
  function heldCharge() { const me = G.me, [fx, fy] = facing(me), c = .15 + .4 * G.p, sh = 1.28 - c * .4 + .95; return { x: me.x + fx * .3, y: me.y + fy * .3, z: sh + 1.06 }; }
  const idealPower = () => .52 + (spot().d - 4.5) / 2.6 * .2;
  function hud() { setHud(G.score + ' mata', 'shot ' + Math.min(G.shot + 1, 10) + '/10 · ' + spot().pts + '-pointer' + (G.best ? ' · best ' + G.best : '')); }
  function reset() {
    Object.assign(G, { phase: 'ready', shot: 0, score: 0, makes: 0, p: 0, charge: 0, timer: 0, cheer: 0, release: -1, endAt: 0,
      me: { x: SPOTS[0].x, y: SPOTS[0].y, moved: 0 }, kid: { x: HX + 1.8, y: 3.2, moved: 0 },
      ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, held: 'me', spin: 0, shot: false, t: 0, T: 0 }, best: loadBest('bb') });
    hud(); setStatus('hold, then let go to shoot');
  }
  function release() {
    const s = spot(), me = G.me, e = (G.p - idealPower()) / .075, [fx, fy] = facing(me), st = heldCharge();
    const off = e * .26, jit = (Math.random() - .5) * .12, tx = HX + fx * off - fy * jit, ty = fy * off + fx * jit;
    const T = .8 + s.d * .05, ae = Math.abs(e);
    Object.assign(G.ball, { x: st.x, y: st.y, z: st.z, vx: (tx - st.x) / T, vy: (ty - st.y) / T, vz: (HZ - st.z + .5 * GR * T * T) / T, held: null, shot: true, t: 0, T, resolved: false, rattle: 0,
      outcome: ae <= .55 ? 'swish' : ae <= 1.05 ? 'rim-in' : ae <= 2.2 ? 'rim-out' : e < 0 ? 'air' : 'board' });
    G.phase = 'flight'; G.release = 0; G.timer = 0; setStatus(''); sound('shoot');
  }
  function afterShot() { G.shot++; if (G.shot >= 10) G.endAt = clock + 2.4; hud(); }
  function made(clean) {
    G.makes++; G.score += spot().pts; G.cheer = 1.5; sound('cheer');
    setStatus(clean ? pick(['swish! cantik', 'wah, terror lah', 'power!']) : pick(['masuk! nasib baik', 'rattle in, ok lah']));
    afterShot();
  }
  function missed(text) { setStatus(text); afterShot(); }
  function resolve() {
    const b = G.ball, o = b.outcome;
    b.resolved = true;
    if (o === 'swish') { b.x = lerp(b.x, HX, .7); b.y *= .3; b.vx *= .1; b.vy *= .1; b.vz = Math.min(b.vz, -2.2); sound('swish'); made(true); }
    else if (o === 'rim-in') { sound('rim'); b.x = Math.max(b.x, BOARD_X + R + .02); b.vz = 2.25; b.vx = (HX - b.x) / .46; b.vy = -b.y / .46; b.rattle = .46; }
    else if (o === 'rim-out') {
      sound('rim'); b.x = Math.max(b.x, BOARD_X + R + .02);
      const dx = b.x - HX, dy = b.y, d = Math.hypot(dx, dy) || 1;
      b.vz = 2.8; b.vx = dx / d * 2.6 + (Math.random() - .5); b.vy = dy / d * 2.6 + (Math.random() - .5) * 1.6;
      missed(pick(['aiyo, rim out', 'kena rim, keluar', 'hampir-hampir!']));
    } else if (o === 'air') missed(pick(['airball lah', 'pendek sikit, bro']));
    else missed(pick(['terlebih power, bro', 'kena board je']));
  }
  function stepBall(h) {
    const b = G.ball;
    b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h - .5 * GR * h * h; b.vz -= GR * h; b.t += h; b.spin += h * 6;
    if (b.shot && !b.resolved && b.t >= b.T) resolve();
    if (b.rattle > 0) { b.rattle -= h; if (b.rattle <= 0) { b.x = HX; b.y = 0; b.z = Math.min(b.z, HZ); b.vx = 0; b.vy = 0; b.vz = Math.min(b.vz, -1.4); sound('swish'); made(false); } }
    const free = !b.shot || b.resolved || b.outcome === 'board';
    if (free && b.vx < 0 && b.x - R < BOARD_X && b.x > BOARD_X - .4 && Math.abs(b.y) < .9 && b.z > 2.78 && b.z < 3.86) { b.x = BOARD_X + R; b.vx = -b.vx * .55; sound('board'); }
    if (b.z <= R) {
      b.z = R;
      if (b.vz < -1.2) { b.vz = -b.vz * .7; b.vx *= .84; b.vy *= .84; sound('bounce', clamp(b.vz / 6, .2, 1)); }
      else { b.vz = 0; const sp = Math.hypot(b.vx, b.vy), nx = Math.max(0, sp - 2.2 * h); if (sp > 0) { b.vx *= nx / sp; b.vy *= nx / sp; } }
    }
    if (b.x < -9.9) { b.x = -9.9; b.vx = Math.abs(b.vx) * .4; }
    if (b.x > 8) { b.x = 8; b.vx = -Math.abs(b.vx) * .4; }
    if (Math.abs(b.y) > 8.8) { b.y = Math.sign(b.y) * 8.8; b.vy *= -.4; }
  }
  function pass() {
    const b = G.ball, kid = G.kid, me = G.me, yaw = Math.atan2(me.y - kid.y, me.x - kid.x);
    const st = { x: kid.x + Math.cos(yaw) * .6, y: kid.y + Math.sin(yaw) * .6, z: 1.45 }, en = heldReady(), T = .85;
    Object.assign(b, { x: st.x, y: st.y, z: st.z, vx: (en.x - st.x) / T, vy: (en.y - st.y) / T, vz: (en.z - st.z + .5 * GR * T * T) / T, held: null, shot: false, t: 0, T, resolved: true, rattle: 0 });
    G.phase = 'pass';
  }
  function over() {
    G.phase = 'over'; G.timer = 0;
    if (G.score > G.best) { G.best = G.score; saveBest('bb', G.score); }
    hud();
    setStatus(G.score + ' mata · ' + G.makes + '/10 masuk · best ' + G.best + ' · tap to main lagi');
  }
  function update(dt) {
    G.timer += dt; G.cheer = Math.max(0, G.cheer - dt);
    if (G.release >= 0) { G.release += dt; if (G.release > .45) G.release = -1; }
    const b = G.ball, me = G.me, kid = G.kid, s = spot();
    if (b.held === null) for (let k = 0; k < 4; k++) stepBall(dt / 4);
    if (G.phase === 'over') { me.moved = 0; moveTo(kid, kid.x, kid.y, 0, dt); return; }
    moveTo(me, s.x, s.y, 3.4, dt);
    if (G.phase === 'charge') { G.charge += dt; G.p = pingpong(G.charge / .85); }
    if (G.shot >= 10 && clock > G.endAt) return over();
    if (G.phase === 'flight') {
      const loose = b.resolved && b.rattle <= 0 && b.t > b.T + .3;
      if (loose) {
        moveTo(kid, b.x, b.y, 4.8, dt);
        if (Math.hypot(kid.x - b.x, kid.y - b.y) < .55 && b.z < 1.1) { b.held = 'kid'; G.phase = 'fetched'; G.timer = 0; }
      } else moveTo(kid, HX + 1.8, 3.2, 2.4, dt);
    } else if (G.phase === 'fetched') {
      kid.moved = 0;
      if (G.shot < 10 && Math.hypot(me.x - s.x, me.y - s.y) < .05 && G.timer > .45) pass();
    } else if (G.phase === 'pass') {
      moveTo(kid, HX + 1.8, 3.2, 2.4, dt);
      if (b.t >= b.T) { b.held = 'me'; G.phase = 'ready'; setStatus('hold, then let go'); }
    } else moveTo(kid, HX + 1.8, 3.2, 2.4, dt);
  }
  function down() {
    if (G.phase === 'over') { if (G.timer > .6) reset(); return; }
    if (G.phase === 'ready' && Math.hypot(G.me.x - spot().x, G.me.y - spot().y) < .1) { G.phase = 'charge'; G.charge = 0; G.p = 0; setStatus(''); }
  }
  function up() { if (G.phase === 'charge') release(); }
  function drawMe() {
    const me = G.me, [fx, fy] = facing(me), yaw = Math.atan2(fy, fx), holding = G.ball.held === 'me';
    let pose;
    if (G.phase === 'charge') pose = { crouch: .15 + .4 * G.p, lean: .05, stance: .2, armR: 2.75, armL: 2.55 };
    else if (G.release >= 0) { const t = G.release / .45; pose = { crouch: 0, z: .32 * Math.sin(Math.PI * Math.min(1, t * 1.3)), lean: 0, stance: .12, armR: 3, armL: 2.7 }; }
    else if (me.moved > .3) pose = walkPose(me, holding ? { armR: 1.25, armL: 1.2 } : {});
    else if (holding) pose = { crouch: .15, lean: .08, stance: .2, armR: 1.25, armL: 1.2 };
    else pose = G.cheer > 0 ? { stance: .15, armR: 3, armL: 3 } : { crouch: .05, stance: .18, armR: .15, armL: .2 };
    person(me.x, me.y, yaw, pose, ME);
  }
  function drawKid() {
    const k = G.kid, b = G.ball, tgt = (G.phase === 'fetched' || G.phase === 'pass' || G.phase === 'ready' || G.phase === 'charge') ? G.me : b;
    const yaw = Math.atan2(tgt.y - k.y, tgt.x - k.x);
    const pose = k.moved > .3 ? walkPose(k, { scale: .72 }) : { scale: .72, crouch: .1, stance: .16, armR: .4, armL: .4 };
    if (b.held === 'kid') { pose.armR = 1.3; pose.armL = 1.25; }
    person(k.x, k.y, yaw, pose, KID);
  }
  function drawBall() {
    const b = G.ball;
    let p = b;
    if (b.held === 'me') p = G.phase === 'charge' ? heldCharge() : heldReady();
    else if (b.held === 'kid') { const k = G.kid, yaw = Math.atan2(G.me.y - k.y, G.me.x - k.x); p = { x: k.x + Math.cos(yaw) * .62, y: k.y + Math.sin(yaw) * .62, z: 1.45 }; }
    sphere(p.x, p.y, p.z, R, BALL, 'gloss');
    const sp = b.spin || 0;
    for (let t = 0; t < 6.283; t += .14) {
      const c = Math.cos(t) * R * 1.04, s = Math.sin(t) * R * 1.04;
      plot(p.x + c * Math.cos(sp), p.y + c * Math.sin(sp), p.z + s, SEAM);
      plot(p.x + c, p.y + s, p.z, SEAM);
    }
    castShadow(p.x, p.y, p.z - R, R * .96, 1, 0);
    if (p.z < R + .3) castShadow(p.x, p.y, 0, R * .8, 2, 0);
  }
  function draw() {
    frameStart();
    crowd(CROWD, G.cheer, G.ball.held === null ? G.ball : G.me);
    drawKid(); drawMe(); drawBall();
    frameEnd();
    if (G.phase === 'charge') { const q = project(G.me.x, G.me.y, 2.3), id = idealPower(); vmeter(q.sx + 12, q.sy, G.p, id - .079, id + .079); }
    else if (G.phase === 'ready' && G.shot === 0) { const q = project(G.me.x, G.me.y, 3.3); drawArrow(q.sx, q.sy, clock); }
    present();
  }
  return { id: 'bola-keranjang', title: 'Bola Keranjang', scene: { originY: 8 }, bake, reset, update, draw, down, up,
    label: 'Basketball court in a taman. Hold and release to shoot.',
    rules: ['Ten shots around the arc: five 2-pointers, then five 3-pointers.', 'Hold to load the shot. The bar rises and falls while you hold.',
      'Let go when the bar is between the yellow notches. Dead centre is a swish; the edges can rattle in.',
      'Too little is an airball, too much bangs off the board. The adik fetches the ball back for you.'] };
})();

SukanTaman.start(basketball);
