'use strict';
// Shared chrome and boot for every game: game menu (top centre), rules popup (top right), credits,
// the sound toggle, input, theme changes and the frame loop. Load after engine.js, before the game.
const SukanTaman = (() => {
  // add a game here and give it a folder with index.html and game.js
  const GAMES = [
    { id: 'bola-keranjang', title: 'Bola Keranjang' },
    { id: 'badminton', title: 'Badminton' },
    { id: 'bola-sepak', title: 'Bola Sepak' },
    { id: 'lari-100m', title: 'Lari 100m' },
    { id: 'lontar-peluru', title: 'Lontar Peluru' },
  ];

  function chrome(game) {
    const menu = document.createElement('nav');
    menu.id = 'menu';
    menu.setAttribute('aria-label', 'Games');
    const toggle = document.createElement('button');
    toggle.type = 'button'; toggle.className = 'link'; toggle.id = 'menu-btn';
    toggle.textContent = game.title + ' ▾';
    toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-controls', 'list');
    const list = document.createElement('ul');
    list.id = 'list'; list.hidden = true;
    const home = document.createElement('li'), homeLink = document.createElement('a');
    homeLink.href = '../index.html'; // explicit index.html, so the hub also opens from disk and under /pixel-hari-sukan/
    homeLink.textContent = 'All games';
    home.append(homeLink); list.append(home);
    for (const g of GAMES) {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '../' + g.id + '/index.html'; // explicit index.html, so the links also work when opened from disk
      a.textContent = g.title;
      if (g.id === game.id) a.setAttribute('aria-current', 'page');
      li.append(a); list.append(li);
    }
    menu.append(toggle, list);
    const setOpen = open => { list.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); };
    toggle.addEventListener('click', () => setOpen(list.hidden));
    document.addEventListener('pointerdown', e => { if (!menu.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { setOpen(false); toggle.focus(); } });

    const open = document.createElement('button');
    open.type = 'button'; open.id = 'rules-open'; open.className = 'link'; open.textContent = 'Rules';
    const dialog = document.createElement('dialog');
    dialog.id = 'rules'; dialog.setAttribute('aria-labelledby', 'rules-title');
    const title = document.createElement('h2');
    title.id = 'rules-title'; title.textContent = game.title;
    const steps = document.createElement('ol');
    for (const rule of game.rules) { const li = document.createElement('li'); li.textContent = rule; steps.append(li); }
    const row = document.createElement('div');
    row.className = 'row';
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'link'; close.textContent = 'Close';
    row.append(close);
    dialog.append(title, steps, row);
    open.addEventListener('click', () => { try { dialog.showModal(); } catch (e) { dialog.setAttribute('open', ''); } });
    close.addEventListener('click', () => dialog.close ? dialog.close() : dialog.removeAttribute('open'));
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

    const credits = document.createElement('div');
    credits.id = 'credits';
    const link = document.createElement('a');
    link.href = 'https://github.com/amirmushichge/pixel-plays'; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = 'Pixel Plays';
    credits.append('style & engine from ', link, ' by AmirMushich (MIT)');

    document.body.append(menu, open, dialog, credits);

    const mute = document.getElementById('mute');
    mute.addEventListener('click', () => {
      muted = !muted;
      mute.textContent = muted ? 'sound off' : 'sound on';
      mute.setAttribute('aria-pressed', String(muted));
    });
    return dialog;
  }

  function readBG() {
    const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
    BG = m && m.length >= 3 ? rgb(+m[0], +m[1], +m[2]) : rgb(255, 255, 255);
  }
  function resetWorld() {
    tufts.length = 0; leaves.length = 0; puffs = [];
    kinds.fill(0); ground.fill(0); shadowMask.fill(0); staticShadow.fill(0); pendingShadows.length = 0;
    zb.fill(-1e9); pix.fill(BG);
  }
  function bakeScene(game) {
    OY = H / 2 + (game.scene.originY || 0);
    readBG(); resetWorld(); game.bake();
    flushShadows(); bakeOcclusion(); staticShadow.set(shadowMask); applyShadows(groundZ);
    bakedPix.set(pix); bakedZ.set(zb); pristinePix.set(pix);
  }

  function start(game) {
    const rules = chrome(game);
    canvas.setAttribute('aria-label', game.label + ' Tap, click or press space.');
    bakeScene(game);
    game.reset();

    // a theme switch repaints the page colour the diorama dissolves into
    const rebake = () => bakeScene(game);
    new MutationObserver(rebake).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', rebake); } catch (e) { /* old browser */ }

    canvas.addEventListener('pointerdown', e => { e.preventDefault(); canvas.focus({ preventScroll: true }); ensureAudio(); game.down(); });
    addEventListener('pointerup', () => game.up());
    addEventListener('pointercancel', () => game.up());
    addEventListener('keydown', e => {
      if (rules.open) return;
      const tag = e.target && e.target.tagName;
      if ((tag === 'BUTTON' || tag === 'A') && (e.key === ' ' || e.key === 'Enter')) return;
      const mashKey = game.mash && (e.key === 'ArrowLeft' || e.key === 'ArrowRight');
      if (e.key !== ' ' && e.key !== 'Enter' && !mashKey) return;
      e.preventDefault();
      if (e.repeat) return;
      ensureAudio(); game.down();
    });
    addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') game.up(); });
    addEventListener('resize', fit);
    fit();
    canvas.focus({ preventScroll: true });

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(.04, (now - last) / 1000);
      last = now; clock += dt;
      stepPuffs(dt);
      game.update(dt); game.draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    // test hook: step the game by hand from the console or a headless browser
    window.__sukan = { game, step(dt) { clock += dt; stepPuffs(dt); game.update(dt); game.draw(); } };
  }
  return { GAMES, start };
})();
