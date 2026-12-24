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
