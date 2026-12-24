// Jalankan uji otomatis di browser headless.
// Syarat: Node 18+, lalu sekali saja: npm i -D playwright && npx playwright install chromium
// Pakai: node tests/run-tests.js   (otomatis menjalankan server lokal di port 8765)
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/')f='/index.html';const p=path.join(root,f);
  if(!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end();} r.writeHead(200,{'Content-Type':types[path.extname(p)]||'text/plain'});fs.createReadStream(p).pipe(r);}).listen(8765);
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});let fail=0;
  for(const t of ['regresi.js','fitur-baru.js','modul-terpadu.js','smoke.js']){
    const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.dismiss());
    await p.goto('http://localhost:8765/');await p.waitForFunction(()=>typeof openCustom==='function'&&document.getElementById('cttXs'));
    await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,t),'utf8')});
    const out=await p.evaluate(()=>{const e=document.getElementById('TESTOUT');const s=e?e.textContent:'NO OUT';if(e)e.remove();return s;});
    const lines=out.split('\n');const f=lines.filter(l=>l.startsWith('FAIL')||l==='NO OUT');fail+=f.length+errs.length;
    console.log(`${t}: ${lines.filter(l=>l.startsWith('PASS')).length} lulus, ${f.length} gagal${lines[0].startsWith('SMOKE')?' | '+lines[0]:''}`);
    f.concat(errs.map(e=>'ERROR '+e)).forEach(l=>console.log('  '+l.slice(0,300)));await p.close();}
  await b.close();srv.close();process.exit(fail?1:0);})();
