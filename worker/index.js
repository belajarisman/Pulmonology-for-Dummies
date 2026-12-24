// Menerima formulir masukan (POST /api/saran) lalu membuat issue di repo GitHub.
// Token hanya ada di server: wrangler secret put GITHUB_TOKEN. Jangan menaruhnya di js/ atau index.html.
const json = (o, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });
const JENIS = ['Saran', 'Koreksi isi klinis', 'Kesalahan aplikasi', 'Usulan kalkulator baru'];
// teks pengirim tidak boleh memanggil akun GitHub (@nama) atau membentuk Markdown/HTML
const clean = (s, n) => String(s ?? '').slice(0, n).replace(/@/g, '@\u200b').replace(/`/g, "'").trim();

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/api/saran') return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return json({ ok: false, error: 'Metode tidak didukung.' }, 405);
    if (req.headers.get('Origin') !== url.origin) return json({ ok: false, error: 'Asal permintaan tidak dikenal.' }, 403);
    if (Number(req.headers.get('Content-Length')) > 20000) return json({ ok: false, error: 'Masukan terlalu panjang.' }, 413);
    let d;
    try { d = await req.json(); } catch { d = null; }
    if (!d || typeof d !== 'object') return json({ ok: false, error: 'Format tidak valid.' }, 400);
    if (d.situs) return json({ ok: true }); // kolom jebakan terisi: bot
    const pesan = clean(d.pesan, 3000), alat = clean(d.alat, 120), kontak = clean(d.kontak, 120);
    const jenis = JENIS.includes(d.jenis) ? d.jenis : 'Saran';
    if (pesan.length < 10) return json({ ok: false, error: 'Tulis masukan minimal 10 karakter.' }, 400);
    if (!env.GITHUB_TOKEN || !env.GITHUB_REPO) return json({ ok: false, error: 'Pengiriman belum diaktifkan.' }, 503);
    // shortcut: tanpa pembatas laju, tambahkan Turnstile atau aturan rate limiting Cloudflare bila ada spam
    const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/issues`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'formulir-masukan' },
      body: JSON.stringify({
        title: `[${jenis}] ${(alat || pesan).replace(/\s+/g, ' ').slice(0, 70)}`,
        body: ['```text', 'Kalkulator: ' + (alat || '-'), 'Kontak: ' + (kontak || '-'), '', pesan, '```'].join('\n'),
      }),
    });
    if (!r.ok) { console.error('GitHub', r.status, await r.text()); return json({ ok: false, error: 'Server penyimpanan sedang bermasalah.' }, 502); }
    return json({ ok: true });
  },
};
