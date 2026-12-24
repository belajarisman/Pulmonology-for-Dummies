// Luring: utamakan jaringan agar isi klinis selalu terbaru, pakai salinan tersimpan bila tidak ada internet.
// shortcut: tanpa batas waktu tunggu jaringan, tambahkan bila banyak pengguna dengan sinyal sangat lemah.
const SIMPAN='pfd-1';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const m=await (await fetch('data/manifest.json',{cache:'no-cache'})).json(), c=await caches.open(SIMPAN);
  await c.addAll(['./','css/app.css','js/boot.js','js/app.js','manifest.webmanifest','icons/icon-192.png','data/manifest.json',...m.files.map(f=>`data/${f}.json`)].map(u=>new Request(u,{cache:'no-cache'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/')) return;
  e.respondWith((async()=>{
    try{
      const r=await fetch(e.request);
      if(r.ok){ const salin=r.clone(); e.waitUntil(caches.open(SIMPAN).then(c=>c.put(u.origin+u.pathname,salin))); }
      return r;
    }catch(err){
      const r=await caches.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'&&await caches.match('./'));
      if(r) return r; throw err;
    }
  })());
});
