// Uji tampilan ponsel vertikal dan memastikan elemen ponsel tidak muncul di desktop. Pakai: node tests/ponsel.js
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f==='/')f='/index.html';const p=path.join(root,f);if(!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':types[path.extname(p)]||'text/plain'});fs.createReadStream(p).pipe(r);}).listen(8770);
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  const buka=async o=>{const c=await b.newContext({serviceWorkers:'block',...o}),p=await c.newPage();p.on('pageerror',e=>{throw e;});await p.goto('http://localhost:8770/');await p.waitForFunction(()=>typeof homeJump==='function'&&typeof goHome==='function');return p;};
  const luap=p=>p.evaluate(async()=>{const o=[];for(const id of Object.keys(TOOLS)){runTool(id);await new Promise(r=>setTimeout(r,60));const t=document.getElementById('tmBody');if(document.documentElement.scrollWidth>innerWidth+1||t.scrollWidth>t.clientWidth+1)o.push(id);goHome();}return o;});
  const tampak=(p,s)=>p.locator(s).isVisible();
  try{
    for(const width of [360,430]){const p=await buka({viewport:{width,height:780},isMobile:true,hasTouch:true});assert.deepEqual(await luap(p),[],'luapan '+width);await p.context().close();}
    const p=await buka({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    assert(await tampak(p,'.bnav')&&!await tampak(p,'.mnav'),'menu bawah');
    await p.click('.bn-tut');await p.click('#tutSheet [data-top=ctt]');assert(await tampak(p,'#view-ctt')&&!await tampak(p,'#tutSheet'),'pilih tutorial');
    await p.evaluate(()=>window.scrollTo(0,1500));await p.click('#stepBar button:last-child');await p.waitForFunction(()=>/^Langkah 2/.test(document.querySelector('#stepBar span').textContent));
    await p.click('.bnav button:nth-child(2)');assert(await tampak(p,'#navDlg'),'dialog Semua Alat');await p.fill('#navQ','imt');await p.click('#navList button');assert(await tampak(p,'#toolContainer')&&!await tampak(p,'#navDlg'),'pilih alat dari dialog');
    await p.evaluate(()=>closeTool());await p.waitForFunction(()=>document.getElementById('view-ctt').classList.contains('active'));await p.evaluate(()=>goHome());await p.fill('#toolSearch','imt');assert(!await tampak(p,'.hm-hero'),'pembuka disembunyikan saat mencari');
    await p.evaluate(()=>{openCustom('kasus');ksOpen('titik');});await p.click('text=Periksa dengan USG toraks');await p.waitForTimeout(700);await p.tap('#ksFig .uz[data-z=kb]');await p.waitForTimeout(700);assert(await p.evaluate(()=>{const r=document.querySelector('.ks-us').getBoundingClientRect(),h=document.querySelector('.tm-head').getBoundingClientRect();return r.bottom<=innerHeight+1&&h.top===0;}),'citra USG terlihat tanpa menggeser kepala alat');
    await p.evaluate(()=>openCustom('gagalNapas'));await p.waitForSelector('#resBar:not([hidden])');await p.click('#resBar');await p.waitForSelector('#resBar',{state:'hidden'});
    await p.waitForFunction(()=>document.querySelector('#toolContainer .hub-res').getBoundingClientRect().top<innerHeight/2,null,{timeout:5000}).catch(()=>{throw new Error('gulir ke hasil');});
    const d=await buka({viewport:{width:1366,height:768}});
    for(const js of ["goHome()","navTop('tnm')","navTop('ctt')","openCustom('gagalNapas')"]){await d.evaluate(js);await d.waitForTimeout(150);for(const s of ['.bnav','#resBar','#stepBar','#tutSheet','#updBar'])assert(!await tampak(d,s),'desktop '+js+s);}
    assert(await tampak(d,'#backBtn .ph-x'),'teks Tutup di desktop');
    await d.evaluate(()=>goHome());await d.keyboard.press('Control+k');assert(await tampak(d,'#navDlg'),'Ctrl+K membuka pencarian');await d.keyboard.type('tb terint');await d.keyboard.press('Enter');
    await d.waitForFunction(()=>document.getElementById('tmBadge').textContent==='Infeksi'&&document.querySelectorAll('#tmToc button').length>2&&document.querySelectorAll('#tmRel button').length>0,null,{timeout:5000}).catch(()=>{throw new Error('lencana, lompat bagian, atau alat terkait');});
    await d.click('#tmRel button');await d.evaluate(()=>closeTool());await d.waitForFunction(()=>document.getElementById('view-home').classList.contains('active'),null,{timeout:5000}).catch(()=>{throw new Error('Tutup kembali ke beranda dari alat kedua');});
    await d.click('text=Tutorial ▾');assert(await tampak(d,'#tutSheet'),'menu Tutorial desktop');await d.click('#tutSheet [data-top=ctt]');assert(await tampak(d,'#view-ctt'),'buka tutorial dari menu');
    console.log('ponsel.js: lulus');
  }catch(e){console.error('ponsel.js: gagal',e.message);process.exitCode=1;}finally{await b.close();srv.close();}})();
