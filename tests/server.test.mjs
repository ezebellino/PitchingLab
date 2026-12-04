import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

test('Railway HTTP server: PORT, assets, health, HEAD and private files', async () => {
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('../', import.meta.url), env: { ...process.env, PORT: '0' }, stdio: ['ignore','pipe','pipe'],
  });
  try {
    const port = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Startup timeout')), 5000);
      child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Exited: ${code}`)); });
      let text = '';
      child.stdout.on('data', chunk => { text += chunk; const match = text.match(/listening on (\d+)/); if(match) {clearTimeout(timeout);resolve(match[1]);} });
    });
    const origin = `http://127.0.0.1:${port}`;
    for (const [path, type] of [['/','text/html'],['/index.html','text/html'],['/app.js?v=1','text/javascript'],['/style.css','text/css']]) {
      const r = await fetch(origin+path);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),new RegExp(type));assert.ok((await r.text()).length>0);
    }
    assert.deepEqual(await (await fetch(origin+'/health')).json(),{status:'ok'});
    const head=await fetch(origin+'/',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
    for(const path of ['/.git/config','/.env','/README.md','/package.json','/.openai/hosting.json','/%2e%2e/server.mjs','/unknown']) assert.equal((await fetch(origin+path)).status,404,path);
    assert.equal((await fetch(origin+'/',{method:'POST',body:'test'})).status,405);
  } finally {const exited=once(child,'exit');child.kill('SIGTERM');await exited;}
});
