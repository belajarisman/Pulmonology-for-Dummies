// Uji pemakaian luring dan pembaruan versi. Pakai: node tests/luring.js
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
// ganti: isi pengganti berkas (null = galat 500), jeda: sinyal lemah. Subfolder /app/ meniru GitHub Pages.
const ganti={};let jeda=0;
const srv=http.createServer(async(q,r)=>{let f=q.url.split('?')[0].replace(/^\/app/,'');if(f==='/')f='/index.html';const p=path.join(root,f);if(jeda)await new Promise(s=>setTimeout(s,jeda));
  if(!q.url.startsWith('/app/')||!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end();}if(ganti[f]===null){r.writeHead(500);return r.end();}
  r.writeHead(200,{'Content-Type':types[path.extname(p)]||'text/plain'});r.end(ganti[f]||fs.readFileSync(p));}).listen(8767);
const baca=f=>fs.readFileSync(path.join(root,f),'utf8'), versi=v=>baca('data/manifest.json').replace(/"version":\s*"[^"]*"/,`"version":"${v}"`);
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  try{const c=await b.newContext(),p=await c.newPage(),siap=()=>p.waitForFunction(()=>typeof openCustom==='function',null,{timeout:15000});
    const cek=async()=>{await p.waitForFunction(()=>/^Versi/.test(document.getElementById('verTxt').textContent));await p.click('#verBtn');await p.waitForFunction(()=>/^Versi/.test(document.getElementById('verTxt').textContent));return p.evaluate(()=>[!document.getElementById('updBar').hidden,document.getElementById('verTxt').textContent,window.UJI||0]);};
    await p.goto('http://localhost:8767/app/');await siap();
    const m=await p.evaluate(async()=>{const l=document.querySelector('link[rel=manifest]').href,j=await(await fetch(l)).json();return Promise.all(j.icons.map(async i=>(await fetch(new URL(i.src,l))).ok));});assert(m.length===3&&m.every(Boolean),'ikon');
    let s=await cek();assert(!s[0]&&/terbaru/.test(s[1]),'versi sama tidak memunculkan pemberitahuan: '+s);
    // berkas berubah tanpa menaikkan nomor versi
    ganti['/js/app.js']=baca('js/app.js')+'\nwindow.UJI=1;';
    s=await cek();assert(s[0]&&s[2]===0,'berkas baru memunculkan pemberitahuan tanpa memuat ulang sendiri: '+s);
    await p.evaluate(()=>openCustom('asma'));await p.click('#updYa');await p.waitForFunction(()=>window.UJI===1);await p.waitForFunction(()=>/Asma/.test(document.getElementById('headerTitle').textContent)&&!document.getElementById('toolModal').hidden);
    await p.evaluate(()=>closeTool());s=await cek();assert(!s[0],'setelah dimuat ulang tidak ada pemberitahuan: '+s);
    assert.equal(await p.evaluate(async()=>(await caches.keys()).filter(k=>k.startsWith('pfd')).length<=2),true,'paket lama dibersihkan');
    // unggahan belum lengkap: satu berkas galat, versi lama tetap utuh
    ganti['/js/app.js']=baca('js/app.js')+'\nwindow.UJI=2;';ganti['/data/manifest.json']=versi('uji-2');ganti['/data/dosis.json']=null;
    await p.reload();await siap();s=await cek();assert(!s[0]&&s[2]===1&&/Belum dapat/.test(s[1]),'unggahan tidak lengkap diabaikan: '+s);
    // lengkap: langsung dipakai saat dibuka lagi
    delete ganti['/data/dosis.json'];await p.reload();await siap();s=await cek();assert(!s[0]&&s[2]===2&&/uji-2/.test(s[1]),'versi baru dipakai saat dibuka: '+s);
    // sinyal lemah: salinan lama terbuka cepat, lalu versi baru diberitahukan
    ganti['/js/app.js']=baca('js/app.js')+'\nwindow.UJI=3;';jeda=4000;const t0=Date.now();await p.reload();await siap();const dt=Date.now()-t0;assert(dt<4000&&await p.evaluate(()=>window.UJI)===2,'sinyal lemah '+dt+' ms');
    await p.waitForFunction(()=>!document.getElementById('updBar').hidden,null,{timeout:20000});jeda=0;
    await c.setOffline(true);srv.closeAllConnections();srv.close();await p.reload();await siap();
    const t=await p.evaluate(()=>{openCustom('ild');return [document.getElementById('toolContainer').textContent,window.UJI];});assert(/Baca HRCT/.test(t[0])&&t[1]===3,'modul ILD luring '+t[1]);console.log('luring.js: lulus (sinyal lemah terbuka dalam '+dt+' ms)');
  }catch(e){console.error('luring.js: gagal',e.message);process.exitCode=1;}finally{await b.close();srv.close();}})();
