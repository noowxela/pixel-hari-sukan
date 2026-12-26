#!/usr/bin/env node
// Keeps the three hand-synced game lists in step: hub cards (index.html), the game menu
// (GAMES in shell.js) and the game folders. Also checks each game page loads the shared scripts.
import fs from 'node:fs';
const problems = [];
const hub = [...fs.readFileSync('index.html', 'utf8').matchAll(/href="([a-z0-9-]+)\/index\.html"/g)].map((m) => m[1]);
const shell = fs.readFileSync('shell.js', 'utf8');
const block = shell.match(/const GAMES = \[([\s\S]*?)\];/);
const menu = block ? [...block[1].matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]) : [];
const folders = fs.readdirSync('.').filter((d) => fs.existsSync(`${d}/index.html`) && fs.existsSync(`${d}/game.js`)).sort();
if (!menu.length) problems.push('could not read GAMES from shell.js');
const same = (a, b) => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);
if (!same(hub, folders)) problems.push(`hub cards in index.html [${hub}] != game folders [${folders}]`);
if (!same(menu, folders)) problems.push(`GAMES in shell.js [${menu}] != game folders [${folders}]`);
for (const id of folders) {
  const html = fs.readFileSync(`${id}/index.html`, 'utf8');
  for (const s of ['../engine.js', '../shell.js', 'game.js', '../style.css']) if (!html.includes(s)) problems.push(`${id}/index.html does not load ${s}`);
  if (!fs.existsSync(`img/${id}.png`)) problems.push(`img/${id}.png (hub still) is missing`);
}
for (const f of ['engine.js', 'shell.js']) {
  const r = await import('node:child_process').then(({ spawnSync }) => spawnSync(process.execPath, ['--check', f]));
  if (r.status !== 0) problems.push(`${f} has a syntax error`);
}
for (const id of folders) {
  const r = await import('node:child_process').then(({ spawnSync }) => spawnSync(process.execPath, ['--check', `${id}/game.js`]));
  if (r.status !== 0) problems.push(`${id}/game.js has a syntax error`);
}
if (problems.length) {
  console.error('game list / page check failed:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`games in sync: ${folders.join(', ')}`);
