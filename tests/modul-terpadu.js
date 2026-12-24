// Uji modul terpadu, latihan kasus, dan rumus murninya.
(function(){const R=[];const T=(n,e,g)=>R.push((String(g).includes(e)?'PASS':'FAIL')+' | '+n+' | expect: '+e+' | got: '+String(g).slice(0,400));
const g=id=>document.getElementById(id), dx=p=>g(p+'Dx').value, plan=p=>g(p+'Plan').textContent;
const go=(k,o={})=>{openCustom(k); Object.entries(o).forEach(([i,v])=>{const e=g(i); if(!e){R.push('FAIL | kolom '+i+' tidak ada di '+k);return;} if(e.type==='checkbox') e.checked=v; else e.value=v;}); hubRun();};
const relv=(p,id)=>{const b=g(p+'B_'+id); return b?!b.hidden:g(p+'S_'+id).open;};
try{
Object.keys(HUBS).forEach(k=>{openCustom(k); const ids=[...document.querySelectorAll('#toolContainer [id]')].map(e=>e.id), d=ids.filter((x,i)=>ids.indexOf(x)!==i); T('ID unik '+k,'[]',d.length?d.join():'[]'); T('Tanpa undefined/NaN '+k,'ok',/undefined|NaN/.test(g('toolContainer').innerHTML)?'no':'ok');});
// pleura
go('pleura',{pleSide:'kanan',pleCtx:'pneu',pleLook:'keruh',ple_pp:4.5,ple_sp:6.5,ple_pl:1200,ple_sl:200,ple_uln:222,ple_glu:30,plePh:7.05});
T('Pleura eksudat + infeksi','eksudatif, dugaan infeksi pleura dengan risiko tinggi (pH 7,05)',dx('ple')); T('Pleura modul infeksi terbuka','true',relv('ple','inf')); T('Pleura nilai diteruskan','7.05',g('plPh').value);
go('pleura',{pleSide:'bilateral',pleCtx:'chf',ple_pp:2,ple_sp:6.5,ple_pl:80,ple_sl:200,ple_uln:222}); T('Pleura transudat','transudatif akibat gagal jantung',dx('ple'));
go('pleura',{ple_pp:5,ple_sp:7,ple_pl:500,ple_sl:200,ple_uln:222,pleLim:90,pleAda:70}); T('Pleura TB','diduga pleuritis tuberkulosis',dx('ple'));
// pneumotoraks
go('ptx',{ptxTens:true}); T('Tension','Dekompresi segera',g('ptxBox').textContent);
go('ptx',{ptxSym:'min'}); T('PSP gejala minimal konservatif','Konservatif',g('ptxBox').textContent);
go('ptx',{ptxType:'ssp',ptxSym:'sig',ptxSize:'yes'}); T('SSP bergejala selang dada','Selang dada',g('ptxBox').textContent);
go('ptx',{ptxIcd:'yes',ptxDay:6,ptxExp:'no',ptxUnd:'yes',ptxBub:'yes'}); T('Kebocoran persisten','kebocoran udara persisten',dx('ptx')); T('Rujuk bedah','true',relv('ptx','bed'));
// emboli paru
go('pe',{embAge:61,embHr:114,embSurg:true,embAlt:true,embDvt:true}); T('Wells 9','Wells 9',dx('emb')); T('Wells tinggi langsung CTPA','CTPA langsung',plan('emb'));
go('pe',{embAge:70,embHr:80,embDd:650}); T('D-dimer sesuai usia','Emboli paru disingkirkan',dx('emb'));
go('pe',{embAge:61,embHr:100,embSbp:120,embSp:94,embCt:'pos',embRv:'yes',embBio:'yes'}); T('ESC menengah-tinggi','risiko menengah-tinggi (ESC 2019)',dx('emb'));
go('pe',{embHemo:'persist',embCt:'pos'}); T('ESC tinggi','risiko tinggi (ESC 2019)',dx('emb'));
// AGD
const ab=(a,b,c)=>{const x=acidBase(a,b,c);return x.main+(x.add.length?'+'+x.add.join('+'):'');};
T('AGD asidosis metabolik','asidosis metabolik',ab(7.25,23,10)); T('AGD metabolik + respiratorik','asidosis metabolik+asidosis respiratorik',ab(7.1,38,11)); T('AGD PPOK akut pada kronik','akut pada kronik',ab(7.28,68,31)); T('AGD respiratorik akut','asidosis respiratorik akut',ab(7.24,60,25)); T('AGD kronik terkompensasi','kronik terkompensasi',ab(7.36,60,33)); T('AGD alkalosis respiratorik akut','alkalosis respiratorik akut',ab(7.5,30,23)); T('AGD alkalosis metabolik','alkalosis metabolik',ab(7.5,46,35)); T('AGD normal','normal',ab(7.4,40,24));
go('abg',{agPh:7.24,agCo2:60,agH:25,agO2:58,agFi:21,agAge:60}); T('AGD mekanisme hipoventilasi','hipoventilasi alveolar',dx('ag'));
go('abg',{agPh:7.25,agCo2:23,agH:10,agNa:140,agCl:104}); T('Celah anion tinggi','celah anion tinggi',dx('ag'));
// perioperatif
T('Gupta ASA','true',guptaRespScore?'true':''); go('periop'); T('Perioperatif terbuka','Resume',g('toolContainer').textContent);
// asma dan PPOK
go('asma',{as2Day:true,as2M:'2',as2Step:'0'}); T('Asma terkontrol sebagian + mMRC','Asma terkontrol sebagian, mMRC 2',dx('as2')); T('Asma tanpa ICS','mulai terapi berisi ICS',plan('as2'));
go('asma',{as2St:'ex'}); T('Asma eksaserbasi memilih tab','true',g('as2T_ak').getAttribute('aria-selected'));
go('ppok',{pp2_ratio:58,pp2_fev:46,pp2M:'2',pp2_mod:1,pp2_eos:340}); T('PPOK GOLD 3 grup E','PPOK GOLD 3 grup E, stabil',dx('pp2')); T('PPOK tripel','LABA + LAMA + ICS',plan('pp2'));
go('ppok',{pp2_ratio:.58,pp2_fev:46}); T('Tanpa gejala tidak diberi grup','PPOK GOLD 3, stabil',dx('pp2')); go('ppok',{pp2_ratio:75,pp2_fev:80}); T('Rasio normal','PPOK belum terkonfirmasi',dx('pp2'));
// sepsis
go('sepsis',{sepSrc:'paru',sepRr:28,sepSp:91,sepO2:'o2',sepSbp:80,sepDbp:40,sepHr:120,sepT:38.9,sepGcs:13,sepLac:4,sepVas:true,sepPlt:90,sepCr:2.4,sepBil:1}); T('Syok septik','Syok septik',dx('sep')); T('SOFA dihitung','SOFA-2 ',dx('sep'));
go('sepsis',{sepSrc:'uro',sepRr:16,sepSp:98,sepSbp:120,sepDbp:80,sepHr:80,sepT:37,sepGcs:15}); T('Infeksi tanpa disfungsi organ','tanpa bukti disfungsi organ',dx('sep'));
// umum
openCustom('umum'); [['alcWBC',8.4],['alcPct',20],['egAge',50],['egW',60],['egCr',1],['qtcQT',400],['qtcHR',60]].forEach(([i,v])=>g(i).value=v); calcUmum(); T('Umum ALC','ALC 1680',dx('um')); T('Umum CrCl','CrCl 75',dx('um')); T('Umum QTc','400',dx('um'));
// ILD
T('GAP 5 stadium II','5 II',(x=>x.s+' '+x.st)(gapScore('m',69,68,44,false))); T('GAP tanpa DLCO','3 I',(x=>x.s+' '+x.st)(gapScore('f',50,80,NaN,true))); T('GAP belum lengkap','null',gapScore('m',69,68,NaN,false));
const P=o=>ppfCrit({f0:80,f1:74,d0:60,d1:58,sym:true,rad:false,ruled:true,mo:10,...o}).met; T('PPF 2 domain','true',P()); T('PPF >12 bulan','false',P({mo:14})); T('PPF 1 domain','false',P({sym:false}));
T('HRCT UIP','UIP',hrctRead({hrHc:1,hrTb:1,hrRet:1},'bawah','perifer').uip); T('HRCT probable','probable UIP',hrctRead({hrTb:1,hrRet:1},'bawah','perifer').uip); T('HRCT HP fibrotik','alternatif',hrctRead({hrTb:1,hrMos:1},'difus','difus').uip);
T('HP definit','Definit',hpConf('typical',true,'typ')); T('HP tersingkir','Belum',hpConf('indeterminate',false,'none')); T('Nintedanib ALT 6x','true',afPlan({drug:'nin',alt:6}).stop); T('Nintedanib ALT 4x','false',afPlan({drug:'nin',alt:4}).stop); T('Pirfenidon ALT 4x bergejala','true',afPlan({drug:'pir',alt:4,sx:true}).stop);
go('ild',{ilAge:69,ilF:68,ilD:44,ilAlt:'no',ilMdd:'ipf',hrHc:true,hrTb:true,hrRet:true,hrCc:'bawah',hrAx:'perifer'}); T('ILD dx IPF','Fibrosis paru idiopatik (IPF), HRCT pola UIP',dx('il')); T('ILD GAP di dx','GAP 5 stadium II',dx('il'));
// paru kerja
const I=(z,q='1',b='')=>iloRead(q,z,'q','q',b); T('ILO 2/2','2/2',I([7,7,7,7,7,7]).pf); T('ILO zona rendah diabaikan','2',I([7,7,3,7,7,3]).skip); T('ILO kualitas 4','true',I([1],'4').bad);
T('PAK lengkap','Penyakit akibat kerja',pakConclude(['y','y','y','y','y','y'])); T('PAK bukan','Bukan',pakConclude(['y','n','','','',''])); T('PAK campuran','campuran',pakConclude(['y','y','y','y','n','y']));
go('pakerja',{pkJob:'Pemecah batu <b>x</b>',pkAgen:'silika',pkYr:22,pkHr:8,pkDis:'pneumo',pk1:'y',pk2:'y',pk3:'y',pk4:'y',pk5:'y',pk6:'y'}); T('Riwayat pajanan','Pemecah batu',g('pkRw').value); T('Paru kerja dx','akibat kerja',dx('pk'));
// pneumonia
T('CURB-65','5',curb65(80,1,1,1,1)); T('CURB-65 usia 64','0',curb65(64)); openCustom('psiport'); g('psiAge').value=74; ['psi_ams','psi_rr','psi_bun','capMulti','capShock'].forEach(i=>g(i).checked=true); calcPSI(); T('CURB-65 otomatis','CURB-65: 4 poin',g('capCurb').textContent); T('PIRO otomatis','3 poin',g('piroOut').textContent); T('HAP dx','Pneumonia nosokomial (HAP), risiko mortalitas tidak tinggi',g('hapDx').value);
// gagal napas dan TB
openCustom('gagalNapas'); g('gnFio2').value=60; g('gnPao2').value=55; calcGagalNapas(); T('FiO2 diteruskan','60',g('fadjFiO2').value); T('Penyesuaian FiO2 terbuka','true',g('gnS_fadj').open); openCustom('tbInt'); T('TPT dalam TB','TB aktif',g('tbiS_tpt').textContent);
// kegawatan onkologi kranial ke kaudal
T('11 kegawatan terurut','11',ONC_EM_ORDER.length); T('Semua kegawatan ada','ok',Object.keys(ONC_EM).every(k=>ONC_EM_ORDER.includes(k))?'ok':'no');
// latihan kasus
openCustom('kasus'); T('10 kasus','10',document.querySelectorAll('.ks-card').length); KASUS.forEach(k=>{ T('Alat kasus '+k.id,'ok',TOOLS[k.tool]?'ok':k.tool); ksOpen(k.id); k.st.forEach(s=>{ksPick(s.opts.findIndex(o=>o[1]===2)); ksNext();}); T('Skor penuh '+k.id,`Skor ${k.st.length*2} dari ${k.st.length*2}`,g('ksEnd').textContent); });
ksOpen('tb'); ksPick(1); const s0=ksPts(); ksPick(0); T('Jawaban terkunci',String(s0),ksPts()); LS.set('pfdKasus',{});
// singkatan didefinisikan sebelum isi
openCustom('ild'); T('Singkatan ILD','penyakit paru interstisial (interstitial lung disease, ILD)',document.querySelector('#toolContainer .sg-box').textContent); openAlgo('ph'); T('Singkatan algoritma','hipertensi pulmoner (pulmonary hypertension, PH)',document.querySelector('#algoContainer .sg-box').textContent); T('Singkatan tidak salah cocok','no',/\(respiratory/.test(singkatanHtml('PEEP 5'))?'yes':'no');
// id lama diarahkan ke modul final
T('Pengganti berujung ke alat','ok',Object.values(CALC_REPLACES).filter(v=>!TOOLS[v]).join()||'ok');
}catch(e){R.push('FAIL | '+e.stack);}
const pre=document.createElement('pre');pre.id='TESTOUT';pre.textContent=R.join('\n');document.body.appendChild(pre);
})();
