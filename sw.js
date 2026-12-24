// Luring dan pembaruan. Semua berkas disimpan sebagai satu paket utuh, sehingga versi lama dan baru tidak pernah bercampur.
// Paket baru dikenali dari isi berkas di server, jadi tidak ada nomor versi yang harus diubah di sini.
const AWAL='pfd2-', INTI=['./','css/app.css','js/boot.js','js/app.js','manifest.webmanifest','icons/icon-192.png'], PENANDA='data/manifest.json';
const TUNGGU=2500; // ms; sinyal lemah: buka salinan tersimpan, paket baru menyusul di belakang layar
let aktif, proses, kapan=0;

// PENANDA ditulis paling akhir, jadi paket yang terputus di tengah jalan tidak pernah dipakai.
async function terbaru(){
  const nama=(await caches.keys()).filter(k=>k.startsWith(AWAL)).sort().reverse();
  for(const n of nama) if(await (await caches.open(n)).match(PENANDA)) return n;
}
// Cloudflare dapat menyisipkan skrip yang selalu berubah ke HTML, jadi skrip tidak ikut dibandingkan.
const isi=async(u,r)=>{ const t=await r.clone().text(); return u==='./'?t.replace(/<script[\s\S]*?<\/script>/g,''):t; };
const ambil=async u=>{ const r=await fetch(u,{cache:'no-cache'}); if(!r.ok) throw new Error(u+' '+r.status); return r; };

async function siapkan(){
  const penanda=await ambil(PENANDA), daftar=[...INTI,...(await penanda.clone().json()).files.map(f=>`data/${f}.json`)];
  const baru=[...await Promise.all(daftar.map(async u=>[u,await ambil(u)])),[PENANDA,penanda]];
  const lama=await terbaru(), c=lama&&await caches.open(lama);
  const sama=c&&(await Promise.all(baru.map(async([u,r])=>{ const s=await c.match(u); return s&&await isi(u,s)===await isi(u,r); }))).every(Boolean);
  if(sama) return;
  const n=AWAL+Date.now(), t=await caches.open(n);
  for(const [u,r] of baru) await t.put(u,r);
  for(const k of await caches.keys()) if(k.startsWith('pfd')&&k!==n&&k!==aktif) await caches.delete(k);
}
const periksa=()=>proses||(proses=siapkan().then(()=>{ kapan=Date.now(); }).finally(()=>{ proses=null; }));

self.addEventListener('install',e=>e.waitUntil(periksa().then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>e.waitUntil((async()=>{
  aktif=aktif||await terbaru();
  let galat=false; try{ if(proses||e.data==='paksa'||Date.now()-kapan>6e4) await periksa(); }catch(err){ galat=true; }
  const n=await terbaru(), m=n&&await (await (await caches.open(n)).match(PENANDA)).json();
  e.ports[0].postMessage({galat,baru:n!==aktif,versi:m&&m.version});
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url), dasar=new URL(self.registration.scope).pathname, buka=e.request.mode==='navigate';
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/')) return;
  if(buka&&u.pathname!==dasar&&u.pathname!==dasar+'index.html') return;
  e.respondWith((async()=>{
    // Paket hanya berganti saat halaman dibuka atau dimuat ulang, tidak di tengah pemakaian.
    if(buka){ const p=periksa().catch(()=>{}); e.waitUntil(p); if(await terbaru()) await Promise.race([p,new Promise(r=>setTimeout(r,TUNGGU))]); aktif=await terbaru(); }
    const n=aktif=aktif||await terbaru(), r=n&&await (await caches.open(n)).match(buka?'./':u.pathname);
    return r||fetch(e.request);
  })());
});
