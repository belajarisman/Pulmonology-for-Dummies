// Uji worker masukan tanpa jaringan: node tests/worker.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../worker/index.js', import.meta.url), 'utf8');
const w = (await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))).default;
let sent; globalThis.fetch = async (u, o) => { sent = { u, o, b: JSON.parse(o.body) }; return new Response('{}', { status: 201 }); };
const env = { GITHUB_TOKEN: 't', GITHUB_REPO: 'a/b', ASSETS: { fetch: async () => new Response('aset') } };
const post = (b, h = {}, e = env) => w.fetch(new Request('https://x.dev/api/saran', { method: 'POST', headers: { Origin: 'https://x.dev', ...h }, body: JSON.stringify(b) }), e);
const ok = { jenis: 'Saran', pesan: 'Tolong @orang tambah ``` skor' };
assert.equal((await post(ok)).status, 200);
assert.equal(sent.u, 'https://api.github.com/repos/a/b/issues');
assert.ok(!/@orang/.test(sent.b.body + sent.b.title) && sent.b.body.match(/```/g).length === 2);
assert.equal((await post(ok, { Origin: 'https://lain.dev' })).status, 403);
assert.equal((await post({ pesan: 'pendek' })).status, 400);
assert.equal((await post(ok, {}, { ASSETS: env.ASSETS })).status, 503);
sent = null; assert.equal((await post({ ...ok, situs: 'x' })).status, 200); assert.equal(sent, null);
assert.equal(await (await w.fetch(new Request('https://x.dev/lain'), env)).text(), 'aset');
console.log('worker: semua uji lulus');
