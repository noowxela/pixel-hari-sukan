#!/usr/bin/env node
// Starts serve.mjs on a spare port, sends a malformed request target ("//"), and checks
// the server answers 400 and keeps serving. Before the fix, "//" crashed the process.
import { spawn } from 'node:child_process';
import net from 'node:net';
const PORT = 5399;
const srv = spawn(process.execPath, ['serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function raw(target) {
  return new Promise((resolve) => {
    const s = net.connect(PORT, '127.0.0.1', () => s.write(`GET ${target} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`));
    let d = '';
    s.on('data', (c) => (d += c));
    s.on('close', () => resolve(d.split('\r\n')[0]));
    s.on('error', () => resolve(''));
  });
}
let code = 1;
try {
  await sleep(800);
  const bad = await raw('//');
  const ok = await fetch(`http://127.0.0.1:${PORT}/`).then((r) => r.status).catch(() => 0);
  const alive = srv.exitCode === null;
  if (bad.includes('400') && ok === 200 && alive) { console.log(`serve.mjs: malformed request -> ${bad}; still serving`); code = 0; }
  else console.error(`serve.mjs: malformed request -> "${bad}", alive=${alive}, GET / -> ${ok}`);
} finally {
  srv.kill('SIGTERM');
}
process.exit(code);
