// Uji pemakaian luring: buka sekali, putuskan jaringan, lalu muat ulang. Pakai: node tests/luring.js
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
// subfolder /app/ meniru GitHub Pages
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0].replace(/^\/app/,'');if(f==='/')f='/index.html';const p=path.join(root,f);if(!q.url.startsWith('/app/')||!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':types[path.extname(p)]||'text/plain'});fs.createReadStream(p).pipe(r);}).listen(8767);
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  try{const c=await b.newContext(),p=await c.newPage();await p.goto('http://localhost:8767/app/');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>typeof openCustom==='function');
    const m=await p.evaluate(async()=>{const l=document.querySelector('link[rel=manifest]').href,j=await(await fetch(l)).json();return Promise.all(j.icons.map(async i=>(await fetch(new URL(i.src,l))).ok));});assert(m.length===3&&m.every(Boolean),'ikon');
    await c.setOffline(true);srv.closeAllConnections();srv.close();await p.reload();await p.waitForFunction(()=>typeof openCustom==='function',null,{timeout:15000});
    const t=await p.evaluate(()=>{openCustom('ild');return document.getElementById('toolContainer').textContent;});assert(/Baca HRCT/.test(t),'modul ILD');console.log('luring.js: lulus');
  }catch(e){console.error('luring.js: gagal',e.message);process.exitCode=1;}finally{await b.close();srv.close();}})();
