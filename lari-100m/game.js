'use strict';
/* ================= 4. Lari 100m ================= */
const sprint = (() => {
  const K = .25, START = -12.5, FIN = START + 100 * K, LANES = [-2.25, -.75, .75, 2.25];
  const TRACK = [166, 84, 58], KERB = [176, 172, 162], TAPE = [250, 250, 248], BOXC = [120, 120, 126], DUST = rgb(196, 120, 86), SMOKE = rgb(220, 220, 214);
  const RUN = [
    { lane: 0, name: 'Merah', pal: P(HOUSE.merah, 2, { stripe: [244, 240, 230], legs: [30, 30, 36] }) },
    { lane: 1, name: 'Biru', pal: P(HOUSE.biru, 0, { stripe: [244, 240, 230], legs: [30, 30, 36] }) },
    { lane: 2, name: 'Kuning', me: true, pal: P(HOUSE.kuning, 1, { stripe: [30, 30, 34], legs: [30, 30, 36] }) },
    { lane: 3, name: 'Hijau', pal: P(HOUSE.hijau, 3, { stripe: [244, 240, 230], legs: [30, 30, 36] }) },
  ];
  const TIMES = { 0: 11.7, 1: 12.2, 3: 12.8 };
  const H4 = [HOUSE.merah, HOUSE.biru, HOUSE.kuning, HOUSE.hijau];
  const FANS = [];
  [-10, -4.5, 1, 6.5].forEach((x, k) => {
    FANS.push({ x: x + 1.1, y: -5.7, yaw: Math.PI / 2, pal: P(H4[k], (k + 1) % 4) });
    FANS.push({ x: x + 2.7, y: -5.9, yaw: Math.PI / 2, pal: P(H4[k], (k + 2) % 4, k % 2 ? { wear: 'tudung', tudung: [244, 240, 230] } : {}) });
  });
  const STARTER = P([240, 240, 236], 2, { legs: [40, 40, 48], wear: 'songkok' }), OFFICIAL = P([60, 70, 90], 1);
  const G = {};
  function groundColor(x, y, ix, iy, i) {
    if (!edgeAt(x, y + 1, 16.8, 11.8, ix, iy)) return 0;
    const ay = Math.abs(y);
    if (ay <= 3.25 && Math.abs(x) <= 16) {
      kinds[i] = KIND_DIRT;
      if (Math.abs(x - FIN) < .24 && ay <= 3) return ((ix / 3 | 0) + (iy / 3 | 0)) & 1 ? INK : LINE;
      const t = .06, lane = Math.abs(y + 3) < t || Math.abs(y + 1.5) < t || Math.abs(y) < t || Math.abs(y - 1.5) < t || Math.abs(y - 3) < t;
      if ((lane || (Math.abs(x - START) < .08 && ay <= 3)) && hash(ix, iy) > .06) return LINE;
      return surface(TRACK, x, y, ix, iy, Math.abs(x - START) < 2 ? .1 : 0);
    }
    if (ay <= 3.55) { kinds[i] = KIND_PAVE; return surface(KERB, x, y, ix, iy); }
    return grassAt(x, y, ix, iy, i, y < 0 ? .1 : 0);
  }
  function bake() {
    bakeGround(groundColor);
    for (let k = 0; k < 4; k++) { const q = project(START - 1.2, LANES[k], 0); groundText(String(k + 1), q.sx, q.sy, LINE); }
    for (const y of [-3.35, 3.35]) { box(FIN - .07, y - .07, 0, FIN + .07, y + .07, 1.5, WHITE, y > 0 ? 1 : 2); castShadow(FIN, y, .8, .1); }
    [-10, -4.5, 1, 6.5].forEach((x, k) => khemah(x, -8.8, 4, 2.2, H4[k], k * 5));
    palm(-7, -10.6, 5.4, 1); palm(4, -10.8, 5, 4); palm(12.5, -8.5, 5.6, 8); rainTree(-14, -5.2, .8, 260, 30);
    table(FIN + .6, -5.4);
    box(START - 1.6, -4.7, 0, START - 1, -4.1, .3, BOXC, 7); castShadow(START - 1.3, -4.4, .15, .35);
    kapcai(8.5, 7.6, -.4, HOUSE.biru); bench(-2.2, 7.4, 2.6); bin(2.6, 7.8);
  }
  function plan(r) {
    const T = TIMES[r.lane] + (Math.random() - .5) * .6, tau = .95, re = .14 + Math.random() * .06, tt = T - re;
    return { vmax: 100 / (tt - tau * (1 - Math.exp(-tt / tau))), tau, re, T };
  }
  const botM = (p, t) => { const tt = t - p.re; return tt <= 0 ? 0 : p.vmax * (tt - p.tau * (1 - Math.exp(-tt / p.tau))); };
  const botV = (p, t) => { const tt = t - p.re; return tt <= 0 ? 0 : p.vmax * (1 - Math.exp(-tt / p.tau)); };
  const meR = () => G.runners[2];
  function hudLine() {
    const m = meR(), t = m && m.fin != null ? m.fin : G.t;
    setHud(t.toFixed(2) + 's', 'lorong 3 · Kuning' + (G.pb ? ' · PB ' + G.pb.toFixed(2) : ''));
  }
  function toIdle() {
    Object.assign(G, { phase: 'idle', timer: 0, t: 0, taps: [], rate: 0, tape: true, cheer: 0, order: [],
      runners: RUN.map(r => ({ ...r, m: 0, v: 0, ph: Math.random() * 6, fin: null, plan: r.me ? null : plan(r) })) });
    hudLine(); setStatus('tap to go to your marks');
  }
  function reset() { G.falses = 0; G.pb = loadBest('sp'); toIdle(); }
  function finish(r) {
    G.order.push(r);
    if (G.tape) { G.tape = false; G.cheer = 1.2; sound('cheer'); }
    if (r.me) { sound('beep'); setStatus(r.fin.toFixed(2) + 's!'); }
  }
  function done() {
    G.phase = 'done'; G.timer = 0;
    const me = meR(), place = G.order.indexOf(me) + 1;
    if (!G.pb || me.fin < G.pb) { G.pb = me.fin; saveBest('sp', +me.fin.toFixed(2)); }
    const word = ['Johan! emas untuk Kuning', 'Naib johan, perak', 'Tempat ketiga, gangsa', 'Keempat… tahun depan boleh'][place - 1];
    if (place === 1) G.cheer = 2.4;
    hudLine(); setStatus(word + ' · ' + me.fin.toFixed(2) + 's · tap to race again');
  }
  function down() {
    if (G.phase === 'idle') { G.phase = 'marks'; G.timer = 0; setStatus('ke garisan… (on your marks)'); sound('whistle'); return; }
    if (G.phase === 'marks' || G.phase === 'set') {
      G.falses++; sound('whistle');
      if (G.falses >= 2) { G.phase = 'dq'; G.timer = 0; setStatus('false start dua kali · DQ lah · tap to try again'); }
      else { G.phase = 'false'; G.timer = 0; setStatus('false start! sabar, tunggu tembakan'); }
      return;
    }
    if (G.phase === 'race') { G.taps.push(G.t); if (G.taps.length % 2) sound('step'); return; }
    if ((G.phase === 'done' || G.phase === 'dq') && G.timer > .8) { G.falses = 0; toIdle(); }
  }
  function update(dt) {
    G.timer += dt; G.cheer = Math.max(0, G.cheer - dt);
    if (G.phase === 'marks' && G.timer > 1.2) { G.phase = 'set'; G.timer = 0; G.setFor = 1 + Math.random() * 1.2; setStatus('sedia… (set)'); }
    else if (G.phase === 'set' && G.timer > G.setFor) {
      G.phase = 'race'; G.timer = 0; G.t = 0; sound('gun'); setStatus('tap tap tap tap!');
      puff(START - 1.1, -4.6, 10, SMOKE, 1.2, 1.4, 2.1);
    } else if (G.phase === 'false' && G.timer > 1.4) { G.phase = 'marks'; G.timer = 0; setStatus('ke garisan…'); }
    if (G.phase !== 'race' && G.phase !== 'done') return;
    G.t += dt;
    const now = G.t;
    for (const r of G.runners) {
      if (r.me) {
        while (G.taps.length && G.taps[0] < now - .6) G.taps.shift();
        G.rate = lerp(G.rate, G.taps.length / .6, 1 - Math.exp(-dt * 6));
        const target = r.fin != null ? 2.5 : Math.min(11.6, G.rate * 1.35);
        r.v = Math.max(0, r.v + clamp(target - r.v, -3.5 * dt, 6.5 * dt));
        const pm = r.m; r.m += r.v * dt;
        if (r.fin == null && r.m >= 100) { r.fin = now - dt * (r.m - 100) / Math.max(.01, r.m - pm); finish(r); }
      } else if (r.fin == null) {
        r.m = botM(r.plan, now); r.v = botV(r.plan, now);
        if (r.m >= 100) { r.fin = r.plan.T; finish(r); }
      } else { r.v = Math.max(2.5, r.v - 6 * dt); r.m += r.v * dt; }
      r.m = Math.min(r.m, 112);
      r.ph += r.v * dt * 1.05;
      if (r.me && r.v > 3 && Math.random() < dt * 10) puff(START + r.m * K - .3, LANES[r.lane], 2, DUST, 1, .8);
    }
    if (G.phase === 'race') { hudLine(); if (G.runners.every(r => r.fin != null)) done(); }
  }
  function runnerPose(r) {
    const ph = G.phase;
    if (ph === 'idle' || ph === 'false' || ph === 'dq') return { stance: .15, armR: .1, armL: .12 };
    if (ph === 'marks') return { crouch: 1.55, lean: 1.2, stance: .32, armR: .12, armL: .12 };
    if (ph === 'set' || (ph === 'race' && r.v < .2)) return { crouch: 1.05, lean: 1.25, stance: .32, armR: .08, armL: .08 };
    if (r.fin != null && r.v < 3.2) return G.order[0] === r ? { stance: .15, armR: 3, armL: 3 } : { crouch: .1, lean: .4, stance: .15, armR: .3, armL: .3 };
    const s = Math.sin(r.ph * 1.9), amp = clamp(r.v / 9, .3, 1);
    return { crouch: .1, lean: lerp(.15, .32, amp), stance: s * .5 * amp, armR: s * amp, armL: -s * amp };
  }
  function draw() {
    frameStart();
    const lead = G.runners.reduce((a, r) => r.m > a.m ? r : a, G.runners[0]);
    crowd(FANS, G.cheer, G.phase === 'race' || G.phase === 'done' ? { x: START + lead.m * K, y: 0 } : null);
    const armUp = G.phase === 'set' || (G.phase === 'race' && G.t < .6);
    person(START - 1.3, -4.4, Math.PI / 2, { z: .3, stance: .12, armR: armUp ? 3 : .1, armL: .1 }, STARTER);
    person(FIN + 1, -5.9, Math.PI / 2, { stance: .1, armR: 1.4, armL: .2 }, OFFICIAL);
    person(FIN + 2, -5.9, Math.PI / 2, { stance: .1, armR: .2, armL: .2 }, OFFICIAL);
    for (const r of G.runners) {
      const pre = G.phase === 'marks' || G.phase === 'set';
      person(START + r.m * K - (pre ? .45 : 0), LANES[r.lane], 0, runnerPose(r), r.pal);
    }
    if (G.tape) dynamicAdd([FIN, -3.35, 1.15], [FIN, 3.35, 1.15], .03, .03, () => TAPE);
    else for (const s of [-1, 1]) dynamicAdd([FIN, s * 3.35, 1.15], [FIN + .5, s * 1.4, .45], .03, .03, () => TAPE);
    frameEnd();
    if (G.phase === 'idle') { const q = project(START + .2, LANES[2], 2.6); drawArrow(q.sx, q.sy, clock); }
    present();
  }
  return { id: 'lari-100m', title: 'Lari 100m', scene: { originY: 6 }, bake, reset, update, draw, down, up() {}, mash: true,
    label: 'School sports day running track. Tap as fast as you can after the gun.',
    rules: ['Hari Sukan 100 metres. You run for Kuning in lane 3.', 'Tap to go to your marks, then wait for the gun. Tapping before it is a false start; two and you are out.',
      'After the gun, tap as fast as you can (keyboard: space or ← → as fast as you can). Faster tapping, faster legs.',
      'Beat Merah, Biru and Hijau to the tape.'] };
})();

SukanTaman.start(sprint);
