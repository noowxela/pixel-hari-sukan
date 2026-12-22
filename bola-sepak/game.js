'use strict';
/* ================= 3. Bola Sepak (penalties) ================= */
const football = (() => {
  const GX = -6.4, GY = -6.4, AX = [.7071, -.7071], NX = [.7071, .7071], GW = 3.9, GH = 2.7, R = .22, GR = 9.8, KICKS = 5;
  const W2 = (a, n) => [GX + AX[0] * a + NX[0] * n, GY + AX[1] * a + NX[1] * n];
  const L2 = (x, y) => { const dx = x - GX, dy = y - GY; return [dx * AX[0] + dy * AX[1], dx * NX[0] + dy * NX[1]]; };
  const YAW_GOAL = Math.atan2(-NX[1], -NX[0]), YAW_OUT = Math.atan2(NX[1], NX[0]), YAW_R = Math.atan2(AX[1], AX[0]), YAW_L = Math.atan2(-AX[1], -AX[0]);
  const DIRT = [138, 108, 74], NETBAR = [200, 200, 196], BALLC = [242, 242, 236], PATCH = [34, 34, 38];
  const SHOOTER = { shirt: [240, 200, 40], stripe: [30, 30, 32], legs: [30, 30, 32], hair: [24, 22, 22], skin: SK[2] };
  const KEEPER = { shirt: [240, 120, 40], stripe: [240, 120, 40], legs: [36, 36, 44], hair: [24, 22, 22], skin: SK[1] };
  const CROWD = [[10.4, 5.2, P([214, 60, 52], 1)], [11.4, 6.6, P([60, 96, 170], 0, { wear: 'tudung', tudung: [40, 40, 48] })], [10.6, 8.2, P([240, 236, 224], 2, { wear: 'songkok' })],
    [-11, 6, P([236, 186, 50], 3)], [-11.6, 7.6, P([90, 150, 110], 1, { wear: 'tudung', tudung: [220, 200, 150] })], [-10.2, 9, P([200, 200, 210], 2), .7]]
    .map(([a, n, pal, scale]) => { const [x, y] = W2(a, n); return { x, y, pal, scale }; });
  const G = {};
  function groundColor(x, y, ix, iy, i) {
    const [a, n] = L2(x, y);
    if (!edgeAt(a, n - 4.6, 17, 14.2, ix, iy)) return 0;
    const t = .07, sd = Math.hypot(a, n - 10), aa = Math.abs(a);
    const line = (Math.abs(n) < t && aa <= 16) || (Math.abs(n - 5) < t && aa <= 8.2) || (Math.abs(aa - 8.2) < t && n >= 0 && n <= 5) ||
      (Math.abs(n - 15.5) < t && aa <= 15) || (Math.abs(aa - 15) < t && n >= 0 && n <= 15.5) || (Math.abs(sd - 8.2) < t && n > 15.5) || sd < .15;
    if (line && hash(ix, iy) > .06) { kinds[i] = KIND_PAVE; return LINE; }
    const worn = Math.max(0, 1 - Math.hypot(a * .7, n - .8) / 1.6) + Math.max(0, 1 - sd / 1.1);
    if (worn + (noise(x * 2.5, y * 2.5) - .5) * .6 > .55) { kinds[i] = KIND_DIRT; return surface(DIRT, x, y, ix, iy); }
    return grassAt(x, y, ix, iy, i, Math.floor((n + 40) / 2.4) % 2 ? .16 : 0);
  }
  function bake() {
    bakeGround(groundColor);
    const P3 = (a, n, z) => { const [x, y] = W2(a, n); return [x, y, z]; };
    const [f0x, f0y] = W2(-14.5, -3.4), [f1x, f1y] = W2(14.5, -3.4);
    fence(f0x, f0y, f1x, f1y, 2.6);
    const netC = rgb(228, 228, 222);
    for (let a = -GW; a <= GW; a += .03) for (let s = 0; s <= 1; s += .012) {
      let n, z;
      if (s < .5) { n = -1.2 * s / .5; z = GH - .25 * s / .5; } else { const q = (s - .5) / .5; n = -1.2 - .4 * q; z = (GH - .25) * (1 - q); }
      const f = a * 3.2, g = (s < .5 ? -n : z) * 3.2;
      if (f - Math.floor(f) < .2 || g - Math.floor(g) < .2) plot(...P3(a, n, z), netC);
    }
    const prof = n => n >= -1.2 ? GH - (-n / 1.2) * .25 : (GH - .25) * (1 - (-n - 1.2) / .4);
    for (const sa of [-GW, GW]) for (let n = -1.6; n <= 0; n += .03) for (let z = 0; z <= GH; z += .03) {
      if (z > prof(n)) continue;
      const f = n * 3.2, g = z * 3.2;
      if (f - Math.floor(f) < .2 || g - Math.floor(g) < .2) plot(...P3(sa, n, z), netC);
    }
    for (const sa of [-GW, GW]) {
      capsule(P3(sa, 0, 0), P3(sa, 0, GH), .08, .08, () => WHITE, 'solid');
      capsule(P3(sa, 0, GH), P3(sa, -1.2, GH - .25), .03, .03, () => NETBAR, 'solid');
      capsule(P3(sa, -1.2, GH - .25), P3(sa, -1.6, 0), .03, .03, () => NETBAR, 'solid');
      for (let z = .3; z < GH; z += .3) castShadow(...P3(sa, 0, z), .09);
    }
    capsule(P3(-GW, 0, GH), P3(GW, 0, GH), .08, .08, () => WHITE, 'solid');
    for (let a = -GW; a <= GW; a += .25) { castShadow(...P3(a, 0, GH), .09); castShadow(...P3(a, -1.3, GH - .3), .5, 1, 1.4); }
    palm(...W2(-6.5, -5.2), 5.6, 11); palm(...W2(7.5, -5.6), 5.2, 13); palm(...W2(-12, -4.4), 4.8, 17);
    rainTree(...W2(12.5, -6.6), .9, 300, 60);
    const [kx, ky] = W2(11.8, 9.4); kapcai(kx, ky, YAW_L + .4, HOUSE.biru);
    flag(...W2(-13.2, -1.6));
    const [bx, by] = W2(-12.8, 4); bin(bx, by);
  }
  const aSweep = () => lerp(-GW - 1.3, GW + 1.3, pingpong(G.timer / 1.45));
  const zSweep = () => lerp(.15, GH + 1.1, pingpong(G.timer / 1.05));
  function hud() { setHud(G.goals + ' gol', G.marks.map(m => m ? '●' : '○').join('') + '·'.repeat(KICKS - G.marks.length) + (G.best ? ' · best ' + G.best + '/5' : '')); }
  function reset() { Object.assign(G, { kick: 0, goals: 0, marks: [], best: loadBest('fb'), cheer: 0 }); setupKick(); }
  function setupKick() {
    const [sx, sy] = W2(-1.7, 12.8), [kx, ky] = W2(0, .45);
    Object.assign(G, { phase: 'aimA', timer: 0, aimA: 0, aimZ: 0, ball: { a: 0, n: 10, z: R, va: 0, vn: 0, vz: 0, spin: 0, live: false, outcome: null, done: false, c: 0 },
      me: { x: sx, y: sy, sx, sy, moved: 0, kick: -1 }, keeper: { c: 0, t: -1, x: kx, y: ky } });
    hud(); setStatus('tap to lock the side');
  }
  function kick() {
    const b = G.ball, a = G.aimA, z = G.aimZ, T = .52;
    b.live = true; b.va = a / T; b.vn = -10 / T; b.vz = (z - R + .5 * GR * T * T) / T;
    const correct = Math.abs(a) < 1.1 ? 0 : Math.sign(a), pc = .26 + G.kick * .09;
    let c;
    if (Math.random() < pc) c = correct; else { const o = [-1, 0, 1].filter(v => v !== correct); c = o[Math.random() * 2 | 0]; }
    G.keeper.c = c; G.keeper.t = 0; b.c = c;
    const aa = Math.abs(a);
    let out;
    if (aa > GW + R + .05) out = 'wide';
    else if (z > GH + R + .05) out = 'over';
    else if (aa > GW - R - .02) out = 'post';
    else if (z > GH - R - .02) out = 'bar';
    else {
      const ex = c === 0 ? (a / 1.25) ** 2 + ((z - 1.1) / 1.35) ** 2 : ((a - c * 2.1) / 1.6) ** 2 + ((z - .9) / 1.25) ** 2;
      out = ex < 1 ? 'save' : 'goal';
    }
    b.outcome = out;
    G.phase = 'flight'; G.timer = 0; G.me.kick = 0; sound('kick');
    const [x, y] = W2(0, 10); puff(x, y, 4, rgb(150, 120, 84), 1.4, .8);
  }
  function result(goal, text) {
    G.marks.push(goal);
    if (goal) { G.goals++; G.cheer = 1.8; sound('cheer'); }
    setStatus(text); G.kick++; hud();
    G.phase = 'after'; G.timer = 0;
  }
  function stepBall(h) {
    const b = G.ball, o = b.outcome;
    b.a += b.va * h; b.n += b.vn * h; b.z += b.vz * h - .5 * GR * h * h; b.vz -= GR * h; b.spin += h * Math.hypot(b.va, b.vn) * 1.5;
    if (!b.done) {
      if (o === 'save' && b.n <= .75) {
        b.done = true; b.n = .75; b.vn = Math.abs(b.vn) * .3; b.va = b.va * .2 + b.c * 1.6; b.vz = 2.4; sound('save');
        result(false, pick(['ditepis! keeper power', 'selamat! keeper baca', 'aiyo, kena tangkap']));
      } else if ((o === 'post' || o === 'bar') && b.n <= .02) {
        b.done = true; b.n = .02; b.vn = Math.abs(b.vn) * .45;
        if (o === 'post') b.va = -Math.sign(b.a) * (Math.abs(b.va) * .5 + 1.2); else b.vz = -Math.abs(b.vz) * .4 - 1;
        sound('post'); result(false, o === 'post' ? 'kena tiang!' : 'kena palang!');
      } else if (o === 'goal' && b.n <= -1.15) {
        b.done = true; b.n = -1.15; b.vn = .5; b.va *= .15; b.vz = Math.min(b.vz, 0); sound('swish');
        result(true, pick(['GOL! masuk!', 'GOOOL!', 'sudut, cantik!']));
      } else if ((o === 'wide' || o === 'over') && b.n <= -.4) {
        b.done = true; result(false, o === 'wide' ? 'tersasar, tepi' : 'tinggi melambung');
      }
    }
    if (b.n < -3.2) { b.n = -3.2; b.vn = Math.abs(b.vn) * .2; }
    if (b.done && o === 'goal') { if (b.n < -1.4) { b.n = -1.4; b.vn = Math.abs(b.vn) * .3; } if (b.n > -.3) { b.n = -.3; b.vn = 0; } }
    if (b.z <= R) {
      b.z = R;
      if (b.vz < -1.2) { b.vz = -b.vz * .55; b.va *= .85; b.vn *= .85; sound('bounce', .4); }
      else { b.vz = 0; const sp = Math.hypot(b.va, b.vn), nx = Math.max(0, sp - 3 * h); if (sp > 0) { b.va *= nx / sp; b.vn *= nx / sp; } }
    }
  }
  function over() {
    G.phase = 'over'; G.timer = 0;
    if (G.goals > G.best) { G.best = G.goals; saveBest('fb', G.goals); }
    hud();
    setStatus(G.goals + '/5 gol · ' + (G.goals >= 4 ? 'Harimau Malaya material!' : G.goals >= 2 ? 'boleh tahan' : 'keeper menang hari ni') + ' · tap to main lagi');
  }
  function update(dt) {
    G.timer += dt; G.cheer = Math.max(0, G.cheer - dt);
    const me = G.me, k = G.keeper, b = G.ball;
    if (k.t >= 0) k.t += dt;
    if (me.kick >= 0) { me.kick += dt; if (me.kick > .5) me.kick = -1; }
    if (b.live) for (let s = 0; s < 4; s++) stepBall(dt / 4);
    if (G.phase === 'runup') {
      const t = clamp(G.timer / .55, 0, 1), [ex, ey] = W2(-.5, 10.55), px = me.x, py = me.y;
      me.x = lerp(me.sx, ex, ease(t)); me.y = lerp(me.sy, ey, ease(t));
      me.moved = Math.hypot(me.x - px, me.y - py) / dt;
      if (t >= 1) kick();
    } else me.moved = 0;
    if (G.phase === 'after' && G.timer > 2.1) { if (G.kick >= KICKS) over(); else setupKick(); }
  }
  function down() {
    if (G.phase === 'over') { if (G.timer > .6) reset(); return; }
    if (G.phase === 'aimA') { G.aimA = aSweep(); G.phase = 'aimZ'; G.timer = 0; setStatus('tap to lock the height'); sound('beep'); }
    else if (G.phase === 'aimZ') { G.aimZ = zSweep(); G.phase = 'runup'; G.timer = 0; setStatus(''); sound('beep'); }
  }
  function drawKeeper() {
    const k = G.keeper;
    let a, yaw = YAW_OUT, pose;
    if (k.t < 0) { a = Math.sin(clock * 2.2) * .35; pose = { crouch: .35, lean: .25, stance: .16, armR: .9, armL: .9 }; }
    else {
      const d = clamp((k.t - .06) / .36, 0, 1);
      if (k.c === 0) { a = 0; pose = { crouch: .1 * (1 - d), stance: .16, armR: lerp(.9, 2.9, d), armL: lerp(.9, 2.9, d), z: .25 * Math.sin(Math.PI * Math.min(d * 1.2, 1)) }; }
      else { a = k.c * 2 * ease(d); yaw = k.c > 0 ? YAW_R : YAW_L; pose = { crouch: .2, lean: 1.35 * ease(d), stance: .25, armR: lerp(.9, 2.6, d), armL: lerp(.9, 2.6, d), z: .35 * Math.sin(Math.PI * d) }; }
    }
    const [x, y] = W2(a, .45);
    person(x, y, yaw, pose, KEEPER);
  }
  function drawShooter() {
    const me = G.me;
    let pose;
    if (me.kick >= 0) { const t = me.kick / .5; pose = { stance: lerp(.6, .2, t), lean: -.15, crouch: .05, armR: .7, armL: -.5 }; }
    else if (me.moved > .3) pose = walkPose(me);
    else if (G.cheer > 0) pose = { stance: .15, armR: 3, armL: 3, z: Math.max(0, Math.sin(clock * 10)) * .15 };
    else pose = { crouch: .08, stance: .2, armR: .15, armL: .2 };
    person(me.x, me.y, YAW_GOAL, pose, SHOOTER);
  }
  function drawBall() {
    const b = G.ball, [x, y] = W2(b.a, b.n);
    sphere(x, y, b.z, R, BALLC, 'gloss');
    for (let k = 0; k < 2; k++) {
      const ang = b.spin + k * 3.14, c = Math.cos(ang) * R * .82, s = Math.sin(ang) * R * .82;
      sphere(x + NX[0] * c, y + NX[1] * c, b.z + s, .07, PATCH, 'solid');
    }
    castShadow(x, y, b.z - R, R * .96, 1, 0);
    if (b.z < R + .3) castShadow(x, y, 0, R * .8, 2, 0);
  }
  function draw() {
    frameStart();
    const [bx, by] = W2(G.ball.a, G.ball.n);
    crowd(CROWD, G.cheer, { x: bx, y: by });
    drawKeeper(); drawShooter(); drawBall();
    frameEnd();
    if (G.phase === 'aimA') {
      const a = aSweep(), inn = Math.abs(a) < GW - R, pts = [], [x, y] = W2(a, 0);
      for (let z = 0; z <= GH + .8; z += .05) { const q = project(x, y, z); pts.push([q.sx, q.sy]); }
      haloDots(pts); drawDots(pts, inn ? SIGNAL : INK);
      const q = project(x, y, GH + .95); drawArrow(q.sx, q.sy, clock);
    } else if (G.phase === 'aimZ') {
      const z = zSweep(), a = G.aimA, [x, y] = W2(a, 0), pts = [];
      for (let zz = 0; zz <= GH + .8; zz += .1) { const q = project(x, y, zz); pts.push([q.sx, q.sy]); }
      drawDots(pts, INK);
      const q = project(x, y, z); ring(q.sx, q.sy, 5, 5, Math.abs(a) < GW - R && z < GH - R);
    }
    present();
  }
  return { id: 'bola-sepak', title: 'Bola Sepak', scene: { originY: 14 }, bake, reset, update, draw, down, up() {},
    label: 'Football pitch with a goal and a keeper. Tap twice to aim and shoot a penalty.',
    rules: ['Five penalties against the keeper.', 'Tap once to lock the side while the line sweeps across the goal.',
      'Tap again to lock the height while the ring rises and falls. Yellow is on target, black is off.',
      'The keeper guesses a side and reads you better every kick. Top corners cannot be saved, but the post is close by.'] };
})();

SukanTaman.start(football);
