'use strict';
/* ================= 2. Badminton ================= */
const badminton = (() => {
  const L = 6.7, SW = 2.59, DW = 3.05, SS = 1.98, LS = L - .76, NETZ = 1.55, NETW = DW + .12;
  const COURT = [52, 118, 92], SURR = [146, 142, 134], DRAIN = [46, 60, 64], LIP = [168, 164, 154], NETPOST = [60, 70, 76];
  const CORK = [214, 190, 150], FEATHER = [250, 250, 246], STRINGS = [232, 232, 222], GRIP = [60, 60, 66];
  const TEAM = [
    { shirt: [44, 92, 176], stripe: [240, 240, 236], legs: [32, 34, 44], hair: [22, 20, 20], skin: SK[2], racket: [200, 40, 40] },
    { shirt: [238, 236, 228], stripe: [238, 236, 228], legs: [60, 60, 68], hair: [150, 146, 140], skin: SK[0], racket: [30, 40, 60] },
  ];
  const CROWD = [
    { x: 6.4, y: -5.4, pal: P([220, 120, 60], 1) },
    { x: 7.6, y: -5.6, pal: P([90, 60, 130], 0, { wear: 'tudung', tudung: [244, 232, 210] }) },
    { x: 8.8, y: -5.3, scale: .7, pal: P([60, 160, 200], 3) },
    { x: -6.2, y: -5.9, pal: P([226, 90, 60], 2) },
    { x: -5.0, y: -6.0, pal: P([240, 240, 236], 1, { wear: 'songkok' }) },
  ];
  const BOT_SPEED = 4.8, REACH = 1.05, ME_SPEED = 4.0, WIN = 11, CAP = 15;
  const G = {};
  function lineAt(x, y) {
    const ax = Math.abs(x), ay = Math.abs(y), t = .06;
    if (Math.abs(ax - L) < t && ay <= DW + t) return true;
    if (Math.abs(ay - DW) < t && ax <= L + t) return true;
    if (Math.abs(ay - SW) < t && ax <= L) return true;
    if (Math.abs(ax - SS) < t && ay <= DW) return true;
    if (Math.abs(ax - LS) < t && ay <= DW) return true;
    return ay < t && ax >= SS && ax <= L;
  }
  function groundColor(x, y, ix, iy, i) {
    if (!edgeAt(x, y - .6, 15.5, 11.2, ix, iy)) return 0;
    const ax = Math.abs(x), ay = Math.abs(y), dr = Math.abs(y - (DW + 3.1));
    if (dr < .42) { kinds[i] = KIND_PAVE; return dr < .24 ? surface(DRAIN, x, y, ix, iy) : surface(LIP, x, y, ix, iy); } // longkang
    if (ax <= L + 1.8 && ay <= DW + 1.6) {
      kinds[i] = KIND_PAVE;
      if (lineAt(x, y) && hash(ix, iy) > .06) return LINE;
      if (ax <= L && ay <= DW) return surface(COURT, x, y, ix, iy, Math.max(0, 1 - Math.abs(ax - 4.2) / 2) * Math.max(0, 1 - ay / 3) * .2);
      return surface(SURR, x, y, ix, iy);
    }
    return grassAt(x, y, ix, iy, i);
  }
  function bake() {
    bakeGround(groundColor);
    const wire = rgb(40, 44, 48), tape = rgb(248, 246, 238);
    for (let y = -NETW; y <= NETW; y += .03) for (let z = .76; z <= NETZ; z += .03) {
      const f = y * 3.6, g = z * 3.6;
      if (z > NETZ - .07) plot(0, y, z, tape); else if (f - Math.floor(f) < .22 || g - Math.floor(g) < .22) plot(0, y, z, wire);
    }
    for (const y of [-NETW - .05, NETW + .05]) { box(-.06, y - .06, 0, .06, y + .06, NETZ + .05, NETPOST, y > 0 ? 1 : 2); for (let z = .2; z < 1.5; z += .3) castShadow(0, y, z, .08); }
    for (let y = -NETW; y <= NETW; y += .2) castShadow(0, y, 1.2, .08, 1, .6);
    lamp(-8.6, -4.8); lamp(8.6, -4.8);
    rainTree(-11.8, -7.2, .95, 320, 40);
    palm(10.6, -8.6, 5.2, 2); palm(-8.8, 8.4, 4.6, 5);
    wakaf(5.8, -9, 21);
    bench(-7.2, -6.9, 3);
    kapcai(-11.2, 2.4, .5, HOUSE.merah);
    flag(-11.6, -3.2);
    bin(9.6, 4.6);
  }
  const pace = () => clamp(G.rally / 9, 0, 1);
  function hud() {
    setHud(G.score[0] + ' – ' + G.score[1], 'kamu – uncle · first to 11' + (G.phase === 'over' ? '' : ' · ' + (G.server === 0 ? 'your serve' : 'uncle serves')));
  }
  function reset() {
    Object.assign(G, { phase: 'serve', score: [0, 0], server: 0, dir: 1, rally: 0, longest: 0, timer: 0, cheer: 0, lock: 0, s: null, serveTo: 1,
      who: [{ x: 3.4, y: 0, moved: 0, swing: -1, kind: 'over', tx: 3.4, ty: 0 }, { x: -3.4, y: 0, moved: 0, swing: -1, kind: 'over', tx: -3.4, ty: 0, react: 0, reach: true, hitT: 0, leave: false, stretch: 0 }] });
    startPoint();
  }
  function startPoint() {
    const sv = G.server, even = G.score[sv] % 2 === 0, sy = (even ? 1 : -1) * (sv === 0 ? -1 : 1) * 1.1;
    const me = G.who[0], bot = G.who[1];
    if (sv === 0) { me.x = 3.2; me.y = sy; bot.x = -3.3; bot.y = -sy; } else { bot.x = -3.2; bot.y = sy; me.x = 3.3; me.y = -sy; }
    me.tx = me.x; me.ty = me.y; bot.tx = bot.x; bot.ty = bot.y; me.swing = bot.swing = -1;
    G.serveTo = Math.sign(sv === 0 ? bot.y : me.y) || 1;
    G.rally = 0; G.s = null; G.phase = 'serve'; G.timer = 0; G.dir = Math.random() < .5 ? 1 : -1;
    hud(); setStatus(sv === 0 ? 'tap to serve when the ring is yellow' : 'uncle serving…');
  }
  function at(s, t) {
    const tt = clamp(t / s.T, 0, 1), q = 1 - Math.pow(1 - tt, 1.6);
    return { x: lerp(s.fx, s.tx, q), y: lerp(s.fy, s.ty, q), z: (1 - tt) * s.fz + s.H * Math.sin(Math.PI * q) };
  }
  function crossing(fx, fz, tx) { const q0 = fx / (fx - tx), tt0 = 1 - Math.pow(1 - q0, 1 / 1.6); return { base: (1 - tt0) * fz, sn: Math.max(.2, Math.sin(Math.PI * q0)) }; }
  function target(u, serve) {
    if (serve) return { x: lerp(-1.4, -7.1, u), y: G.serveTo * lerp(.3, 3.3, u), serve: true };
    return { x: lerp(-1.5, -7.2, u), y: lerp(-3.3, 3.3, u) * G.dir, serve: false };
  }
  function aim() {
    if (G.phase === 'serve' && G.server === 0) return target(pingpong(G.timer / 1.5), true);
    const s = G.s;
    if (G.phase !== 'rally' || !s || s.by !== 1 || s.hit || s.net) return null;
    const tt = s.t / s.T;
    if (tt < .56 || tt > .9) return null;
    const Pp = at(s, s.t), me = G.who[0];
    if (Math.hypot(me.x - Pp.x - .42, me.y - Pp.y - .36) > 1.1) return null; // could not get there
    return target((tt - .56) / .34, false);
  }
  function landIn(x, y, kind) {
    if (Math.abs(y) > SW || Math.abs(x) > L) return false;
    if (kind === 'serve') return Math.abs(x) >= SS && Math.sign(y) === G.serveTo;
    return true;
  }
  const isIn = t => landIn(t.x, t.y, t.serve ? 'serve' : 'rally');
  function strike(by, from, to, T, Hwant, kind, netErr) {
    let H = Hwant;
    if (from.x * to.x < 0) {
      const c = crossing(from.x, from.z, to.x);
      H = netErr ? Math.max(.1, (NETZ - .3 - c.base) / c.sn) : Math.max(Hwant, (NETZ + .3 - c.base) / c.sn);
    }
    G.s = { by, fx: from.x, fy: from.y, fz: from.z, tx: to.x, ty: to.y, T, H, t: 0, hit: false, landed: false, net: false, kind };
    const p = G.who[by]; p.swing = 0; p.kind = kind;
    G.rally++; G.longest = Math.max(G.longest, G.rally); G.phase = 'rally';
    sound(kind === 'smash' ? 'smash' : 'hit');
    if (by === 0) planBot();
    else { const P2 = at(G.s, G.s.T * .73), me = G.who[0]; me.tx = P2.x + .42; me.ty = P2.y + .36; }
    setStatus('');
  }
  function planBot() {
    const s = G.s, bot = G.who[1];
    bot.leave = !landIn(s.tx, s.ty, s.kind); bot.react = .12;
    bot.hitT = s.T * .8;
    const P2 = at(s, bot.hitT);
    bot.tx = bot.leave ? -3.4 : P2.x - .42; bot.ty = bot.leave ? 0 : P2.y - .36;
    const d = Math.hypot(bot.tx - bot.x, bot.ty - bot.y), avail = Math.max(.15, bot.hitT - bot.react);
    bot.stretch = d / (BOT_SPEED * avail);
    bot.reach = d <= BOT_SPEED * avail + REACH;
  }
  function botHit() {
    const s = G.s, bot = G.who[1], Pp = at(s, s.t), me = G.who[0];
    s.hit = true;
    const st = clamp(bot.stretch, 0, 1.2), miss = .02 + .2 * st * st * st + pace() * .03;
    const short = me.x > 3.9 ? Math.random() < .7 : Math.random() < .15;
    let tx = short ? lerp(2.1, 2.8, Math.random()) : lerp(5.4, 6.4, Math.random());
    let ty = -(Math.sign(me.y) || 1) * lerp(.9 + pace() * .6, 2.45, Math.random()), net = false;
    if (Math.random() < miss) { const k = Math.random(); if (k < .45) net = true; else if (k < .75) tx = lerp(6.9, 7.6, Math.random()); else ty = Math.sign(ty) * lerp(2.75, 3.3, Math.random()); }
    const T = lerp(1.2, .78, pace()) * (.7 + Math.hypot(tx - Pp.x, ty - Pp.y) / 16);
    const smash = !short && Pp.z > 2.1 && Math.random() < .35;
    strike(1, Pp, { x: tx, y: ty }, smash ? T * .7 : T, smash ? 1 : short ? 1.3 : 3.1, smash ? 'smash' : short ? 'drop' : 'clear', net);
  }
  function pointEnd(w, text) {
    if (G.phase !== 'rally') return;
    G.score[w]++; G.server = w; G.timer = 0;
    if (w === 0) G.cheer = 1.3;
    sound('point', w === 0 ? 1 : .4);
    const [a, b] = G.score;
    if ((Math.max(a, b) >= WIN && Math.abs(a - b) >= 2) || Math.max(a, b) >= CAP) {
      G.phase = 'over'; G.cheer = w === 0 ? 2.4 : 0;
      setStatus((w === 0 ? 'menang! ' : 'uncle menang ') + a + '–' + b + ' · longest rally ' + G.longest + ' · tap to main lagi');
    } else { G.phase = 'point'; setStatus(text); }
    hud();
  }
  function land(s) {
    puff(s.tx, s.ty, 3, rgb(230, 230, 220), 1.2, .6); sound('tap');
    if (G.phase !== 'rally') return;
    if (landIn(s.tx, s.ty, s.kind)) pointEnd(s.by, s.by === 0 ? (G.who[1].leave ? 'uncle ingat out, tapi masuk!' : pick(['cantik! uncle tak sempat', 'winner!', 'wah, terror lah'])) : (s.kind === 'smash' ? 'uncle smash!' : pick(['terlepas…', 'uncle punya point', 'alamak'])));
    else pointEnd(1 - s.by, s.by === 0 ? 'out lah' : 'uncle hit out, nasib baik');
  }
  function down() {
    if (G.phase === 'over') { if (G.timer > .6) reset(); return; }
    if (G.phase === 'point') { if (G.timer > .4) startPoint(); return; }
    if (G.lock > 0) return;
    const t = aim(), me = G.who[0];
    if (t) {
      if (G.phase === 'serve') strike(0, { x: me.x - .35, y: me.y - .3, z: .95 }, t, .95, 1.25, 'serve');
      else {
        const Pp = at(G.s, G.s.t), deep = t.x < -4.6, base = lerp(1.25, .82, pace());
        const T = base * (.7 + Math.hypot(t.x - Pp.x, t.y - Pp.y) / 16);
        G.s.hit = true;
        if (!deep && Pp.z > 2.15) strike(0, Pp, t, T * .62, .8, 'smash');
        else strike(0, Pp, t, T, deep ? 3.2 : 1.3, deep ? 'clear' : 'drop');
        G.dir *= -1;
      }
      return;
    }
    if (G.phase === 'rally') { me.swing = 0; me.kind = 'over'; G.lock = .2; }
  }
  function update(dt) {
    G.timer += dt; G.lock = Math.max(0, G.lock - dt); G.cheer = Math.max(0, G.cheer - dt);
    for (const p of G.who) if (p.swing >= 0) { p.swing += dt / .28; if (p.swing >= 1) p.swing = -1; }
    const me = G.who[0], bot = G.who[1], s = G.s;
    if (s && s.net) s.netP.z = Math.max(.06, s.netP.z - dt * 2.2);
    if (G.phase === 'serve') {
      me.moved = bot.moved = 0;
      if (G.server === 1 && G.timer > 1) {
        const fault = Math.random() < .06;
        strike(1, { x: bot.x + .35, y: bot.y + .3, z: .95 }, { x: fault ? 1.6 : lerp(2.2, 3.6, Math.random()), y: G.serveTo * lerp(.5, 2.2, Math.random()) }, .95, 1.25, 'serve');
      }
      return;
    }
    if (G.phase === 'rally' && s) {
      const prevX = at(s, s.t).x;
      if (!s.net) s.t += dt;
      const Pp = at(s, s.t);
      if (!s.net && !s.landed && prevX * Pp.x < 0 && Pp.z < NETZ && Math.abs(Pp.y) < NETW) {
        s.net = true; s.netP = { x: Math.sign(prevX) * .14, y: Pp.y, z: Pp.z }; sound('net');
        pointEnd(1 - s.by, s.by === 0 ? 'kena net, aiyo' : 'uncle kena net!');
      }
      if (s.by === 1 && !s.hit) {
        if (s.t / s.T >= .56) { me.tx = Pp.x + .42; me.ty = Pp.y + .36; }
        const left = .56 * s.T - s.t;
        if (s.t < .2) me.moved = 0; else moveTo(me, me.tx, me.ty, left > .02 ? Math.min(ME_SPEED, Math.max(2.5, Math.hypot(me.tx - me.x, me.ty - me.y) / left)) : ME_SPEED, dt);
        moveTo(bot, -3.4, bot.y * .4, 2.4, dt);
      } else if (s.by === 0 && !s.hit) {
        moveTo(me, 3.4, me.y * .4, 3, dt);
        if (s.t < bot.react) bot.moved = 0; else moveTo(bot, bot.tx, bot.ty, BOT_SPEED, dt);
        if (!bot.leave && bot.reach && !s.net && s.t >= bot.hitT) botHit();
      }
      if (G.s === s && !s.landed && !s.net && s.t >= s.T) { s.landed = true; land(s); }
    } else {
      me.moved = bot.moved = 0;
      if (G.phase === 'point' && G.timer > 1.9) startPoint();
    }
  }
  function poseOf(p, i) {
    const running = p.moved > 1.2, stride = running ? .16 + Math.sin(clock * 15) * .2 : .2;
    const base = { crouch: running ? .22 : .3, lean: running ? .24 : .16, stance: stride, armL: .6, armR: 1.9 };
    if (p.swing >= 0) {
      const t = ease(p.swing);
      if (p.kind === 'serve') return { ...base, crouch: .1, armR: lerp(-.6, 1.6, t), armL: lerp(1, .2, t) };
      return { ...base, crouch: .12, lean: lerp(-.15, .3, t), armR: lerp(3.4, 1.2, t), armL: lerp(2.2, .4, t), z: p.kind === 'smash' ? .3 * Math.sin(Math.PI * t) : 0 };
    }
    if (G.phase === 'serve' && G.server === i) return { crouch: .08, lean: .1, stance: .3, armR: -.5, armL: 1 };
    if (G.phase === 'over' && G.score[i] > G.score[1 - i]) return { stance: .15, armR: 3, armL: 3 };
    return base;
  }
  function drawPlayer(i) {
    const p = G.who[i], s = G.s, home = i === 0 ? Math.PI : 0;
    let yaw = home;
    if (s) {
      const Pp = s.net ? s.netP : s.landed ? { x: s.tx, y: s.ty } : at(s, s.t);
      const want = Math.atan2(Pp.y - p.y, Pp.x - p.x);
      let d = want - home; d = Math.atan2(Math.sin(d), Math.cos(d));
      yaw = home + clamp(d, -1.1, 1.1);
    }
    const pose = poseOf(p, i), hand = person(p.x, p.y, yaw, pose, TEAM[i]);
    const a = (pose.armR || 0) + .18, fx = Math.cos(yaw), fy = Math.sin(yaw);
    const dx = fx * Math.sin(a) - fy * .15, dy = fy * Math.sin(a) + fx * .15, dz = -Math.cos(a);
    const neck = [hand[0] + dx * .38, hand[1] + dy * .38, hand[2] + dz * .38], head = [hand[0] + dx * .66, hand[1] + dy * .66, hand[2] + dz * .66];
    dynamicAdd(hand, neck, .035, .035, () => GRIP);
    dynamicAdd(head, head, .17, .17, () => TEAM[i].racket);
    sphere(head[0], head[1], head[2] + .03, .11, STRINGS, 'solid');
  }
  function drawShuttle() {
    const s = G.s;
    let Pp, D;
    if (!s) { const sv = G.who[G.server], sg = G.server === 0 ? -1 : 1; Pp = { x: sv.x + sg * .45, y: sv.y + sg * .35, z: 1.05 }; D = [0, 0, -1]; }
    else if (s.net) { Pp = s.netP; D = [0, 0, -1]; }
    else if (s.landed) { Pp = { x: s.tx, y: s.ty, z: .07 }; D = [s.tx - s.fx, s.ty - s.fy, 0]; }
    else { Pp = at(s, s.t); const Q = at(s, Math.max(0, s.t - .03)); D = [Pp.x - Q.x, Pp.y - Q.y, Pp.z - Q.z]; }
    const n = Math.hypot(D[0], D[1], D[2]) || 1;
    sphere(Pp.x, Pp.y, Pp.z, .075, CORK, 'solid');
    for (const [k, r] of [[.1, .075], [.19, .1]]) sphere(Pp.x - D[0] / n * k, Pp.y - D[1] / n * k, Pp.z - D[2] / n * k, r, FEATHER, 'solid');
    castShadow(Pp.x, Pp.y, Math.max(0, Pp.z - .05), .1, 1, 0);
  }
  function draw() {
    frameStart();
    crowd(CROWD, G.cheer, G.s && !G.s.landed && !G.s.net ? at(G.s, G.s.t) : { x: 0, y: 0 });
    drawPlayer(1); drawPlayer(0); drawShuttle();
    frameEnd();
    const t = aim();
    if (t) { const q = project(t.x, t.y, 0); ring(q.sx, q.sy, 8, 4, isIn(t)); }
    present();
  }
  return { id: 'badminton', title: 'Badminton', scene: { originY: 10 }, bake, reset, update, draw, down, up() {},
    label: 'Outdoor badminton court in a taman. Tap to hit when the shuttle comes to you.',
    rules: ['You play the near court against Uncle. Your player runs on their own; you only choose when to hit.',
      "When the shuttle drops towards you, a ring slides diagonally across Uncle's court. Tap to send it there.",
      'A yellow ring is in, a black ring is out. Far from Uncle wins points; a high shuttle sent short becomes a smash.',
      'To serve, tap while the ring is yellow: past the short service line, in the diagonal box.',
      'Rally point, first to 11, win by two.'] };
})();

SukanTaman.start(badminton);
