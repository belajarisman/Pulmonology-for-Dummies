// Memuat semua file JSON di data/ lalu menjalankan js/app.js.
(function(){
  var V='?v='+(document.documentElement.dataset.build||'');
  fetch('data/manifest.json'+V,{cache:'no-cache'}).then(function(r){return r.json();}).then(function(m){
    return Promise.all(m.files.map(function(f){ return fetch('data/'+f+'.json'+V,{cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error(f+'.json '+r.status); return r.json(); }).then(function(j){ return [f,j]; }); }));
  }).then(function(list){
    window.PFD_DATA={}; list.forEach(function(x){ window.PFD_DATA[x[0]]=x[1]; });
    var s=document.createElement('script'); s.src='js/app.js'+V; document.body.appendChild(s);
  }).catch(function(e){
    document.body.insertAdjacentHTML('afterbegin','<div style="padding:16px;margin:12px;border:2px solid #c92a2a;border-radius:10px;background:#fff5f5;color:#7a1010;font:15px sans-serif"><b>Data gagal dimuat.</b> '+e.message+'<br>Buka lewat server (mis. <code>npx serve</code> atau Cloudflare Pages), bukan dengan klik dua kali file index.html.</div>');
  });
})();
// Pemasangan dan pemakaian luring. Tidak ikut ke file tunggal karena boot.js tidak disertakan di sana.
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  var info=document.getElementById('pwaInfo'), btn=document.getElementById('pwaBtn'), txt=document.getElementById('pwaTxt'), ask=null;
  navigator.serviceWorker.register('sw.js').then(function(){ return navigator.serviceWorker.ready; }).then(function(){
    if(matchMedia('(display-mode: standalone)').matches) return;
    info.hidden=false; txt.textContent=(/iPhone|iPad/.test(navigator.userAgent)?'Pasang di iPhone atau iPad: buka di Safari, tekan Bagikan, lalu Tambah ke Layar Utama. ':'')+'Aplikasi sudah tersimpan dan dapat dibuka tanpa internet.';
  }).catch(function(e){ console.error(e); });
  addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); ask=e; info.hidden=btn.hidden=false; });
  btn.addEventListener('click',function(){ if(ask) ask.prompt(); ask=null; btn.hidden=true; });
}
