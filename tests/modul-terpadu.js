// Uji modul terpadu, latihan kasus, dan rumus murninya.
(function(){const R=[];const T=(n,e,g)=>R.push((String(g).includes(e)?'PASS':'FAIL')+' | '+n+' | expect: '+e+' | got: '+String(g).slice(0,400));
const TN=(n,e,g)=>T(n,'ok',String(g).includes(e)?'ada: '+e:'ok');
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
go('alc',{alW:8.4,alP:20}); T('ALC','1680',dx('al')); go('egfr',{cgAge:50,cgW:60,cgCr:1}); T('CrCl','75',dx('cg')); go('qtc',{qtV:400,qtHr:60}); T('QTc','400',dx('qt'));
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
openCustom('kasus'); T('30 kasus','30',document.querySelectorAll('.ks-card').length); KASUS.forEach(k=>{ T('Alat kasus '+k.id,'ok',TOOLS[k.tool]?'ok':k.tool); ksOpen(k.id); k.st.forEach(s=>{ksPick(s.opts.findIndex(o=>o[1]===2)); ksNext();}); T('Skor penuh '+k.id,`Skor ${k.st.length*2} dari ${k.st.length*2}`,g('ksEnd').textContent); });
KASUS.forEach(k=>{ T('Data animasi '+k.id,'ok',k.v.every(v=>v.length===6&&v.every(Number.isFinite))&&k.ex.length===4&&[k,...k.st].every(x=>(!x.ex||x.ex.length===4&&x.ex.every(e=>!e||SNP[e[1]]))&&(!x.us||x.us.length===4&&x.us.every(u=>usg.PAT[u]))&&(!x.pk||x.pk.every(u=>PRK[u])))&&k.dz.every(z=>ksDz.call(null,(ks={k},z)))&&k.ds<k.st.length&&KS_DV[k.kat]?'ok':'no'); });
ksOpen('ptx'); T('Titik periksa kiri atas','menghilang',(document.querySelector('#ksFig .uz[data-z=ia]').dispatchEvent(new MouseEvent('click',{bubbles:true})),g('ksEx').textContent)); T('Titik periksa normal','Vesikuler normal',(ksExam(0),g('ksEx').textContent));
{const k=ks.k, best=k.st[0].opts.findIndex(o=>o[1]===2), bad=k.st[0].opts.findIndex(o=>o[1]===0); T('Langkah terbaik memakai tanda vital berikutnya',k.v[1].join(),ksVital(k,0,2).join()); T('Langkah salah menurunkan SpO2 kasus akut','ok',ksVital(k,0,0)[2]<k.v[0][2]?'ok':'no'); ksPick(bad); T('Umpan balik memburuk','memburuk sementara',g('ksStep').textContent); ksOpen('ptx'); ksPick(best); T('Umpan balik terbaik','mengikuti langkah terbaik',g('ksStep').textContent);}
// suara napas, perkusi, dan USG pada latihan kasus
{ const e=w=>w.reduce((a,x)=>a+x*x,0), bagian=(w,a,b)=>e(w.slice(w.length*a|0,w.length*b|0)); T('Semua suara terbentuk','ok',Object.keys(SNP).every(k=>{const w=snWave(k,2.4);return w.length===Math.round(2.4*SR)&&w.every(Number.isFinite)&&Math.max(...w)<=1&&e(w)>0;})?'ok':'no'); const v=snWave('v',2.4);
T('Vesikuler: inspirasi dominan','ok',bagian(v,0,.43)>2*bagian(v,.43,1)?'ok':'no'); const b=snWave('b',2.4); T('Bronkial: ekspirasi dominan','ok',bagian(b,.43,1)>bagian(b,0,.43)?'ok':'no'); const m=snWave('m',2.4); T('Mengi: ekspirasi dominan','ok',bagian(m,.35,1)>5*bagian(m,0,.35)?'ok':'no'); T('Suara menghilang jauh lebih lemah','ok',e(v)>100*e(snWave('0',2.4))?'ok':'no'); T('Hipersonor lebih lama daripada redup','ok',e(pkWave('h'))>10*e(pkWave('d'))?'ok':'no'); }
ksOpen('ptx'); ksMode('pk'); ksExam(2); T('Perkusi pneumotoraks','Hipersonor',g('ksEx').textContent); ksMode('us'); ksExam(2); T('USG pneumotoraks','Pneumotoraks',g('ksEx').textContent); T('Citra USG tampil','ok',document.querySelector('#ksOut canvas.ks-us')?'ok':'no'); ksOpen('empiem'); T('USG empiem bersekat','emp d',ksFind(1,'us')[0]+' '+ksFind(1,'pk')[0]);
ksOpen('intub'); T('Langkah USG memilih mode USG','us pul',ksMd+' '+ksFind(2,'us')[0]); T('Kelainan tidak bocor sebelum dijawab','belum diketahui',g('ksDzT').textContent); for(let i=0;i<4;i++){ksPick(ks.k.st[i].opts.findIndex(o=>o[1]===2));ksNext();} T('Temuan berubah pada langkah terakhir','ptx n 0',ksFind(0,'us')[0]+' '+ksFind(2,'us')[0]+' '+ksFind(0,'au')[0]); T('Kelainan langkah terakhir belum bocor','belum diketahui',g('ksDzT').textContent);
// kasus acak, paket, dan uji cepat
ksMenu(); ksKat='Paru Kerja & Lingkungan'; ksRandom(); T('Kasus acak mengikuti divisi','Paru Kerja',ks.k.kat); ksKat=''; ksRandom(1); T('Gawat darurat acak','1',String(ks.k.ac)); LS.set('pfdKasus',Object.fromEntries(KASUS.filter(k=>k.id!=='tb').map(k=>[k.id,1]))); ksMenu(); ksRandom(); T('Kasus acak mendahulukan yang belum dikerjakan','tb',ks.k.id);
ksPack(); T('Paket berisi 5 kasus berbeda','5',String(new Set(ksPak.ids).size)); { let n=0; for(let c=0;c<5;c++){ ks.k.st.forEach((s,j)=>{ const t=c===0&&j===0?0:2, x=s.opts.findIndex(o=>o[1]===t); n+=s.opts[x][1]; ksPick(x); ksNext(); }); if(c<4) ksPackNext(); } T('Skor paket dijumlahkan',`Skor paket ${n} dari ${ksPak.m}`,g('ksPkT').textContent); T('Paket selesai','Paket selesai',g('ksPkT').textContent); }
['au','us'].forEach(md=>{ ksDrill(md); for(let i=0;i<8;i++){ T('Pilihan uji '+md+i,'4 ya',dr.o.length+' '+(dr.o.includes(dr.q[dr.i])?'ya':'tidak')); drPick(i?dr.q[dr.i]:dr.o.find(x=>x!==dr.q[dr.i])); drNext(); } T('Hasil uji '+md,'7 dari 8 benar',g('drEnd').textContent); }); T('Skor uji tersimpan','7 7',LS.get('pfdDrill',{}).au+' '+LS.get('pfdDrill',{}).us); LS.set('pfdDrill',{}); ksMenu();
T('Status monitor','Kritis Waspada Stabil',[[140,38,82,76,40,37],[108,26,94,104,63,37],[80,16,97,120,80,36.7]].map(v=>ksState(v)[0]).join(' '));
ksMenu(); ksKat='Onkologi'; ksMenu(); T('Saringan kasus',String(KASUS.filter(k=>k.kat==='Onkologi').length),document.querySelectorAll('.ks-card').length); ksKat=''; ksMenu();
ksOpen('tb'); ksPick(1); const s0=ksPts(); ksPick(0); T('Jawaban terkunci',String(s0),ksPts()); LS.set('pfdKasus',{});
// eksaserbasi: resume mengikuti format buku saku
go('asma',{as2St:'ex',as2Bas:'persisten sedang',as2Day:true,as2Night:true,as2Rel:true,asSpeak:'phrases',asRR:28,asHR:118,asSp:93,asPef:55}); T('Resume eksaserbasi asma','Asma eksaserbasi derajat sedang pada asma persisten sedang tidak terkontrol',dx('as2'));
go('ppok',{pp2_ratio:58,pp2_fev:42,pp2_mod:2,pp2St:'ex',pp2M:'2',cxVas:6,cxRR:26,cxHR:98,cxSp:89,cxCrp:22}); T('Resume eksaserbasi PPOK','PPOK eksaserbasi derajat sedang pada PPOK GOLD 3 grup E',dx('pp2'));
T('Istilah tanpa "eksaserbasi akut"','ok',/eksaserbasi akut/i.test(JSON.stringify(PFD_DATA))?'no':'ok');
// dosis antimikroba (panduan Stanford)
const pt=o=>dsPatient({age:70,sex:'m',w:60,h:165,cr:2,rt:'no',...o}); T('CrCl Cockcroft-Gault','29.2',pt({}).crcl.toFixed(1));
const ds=(id,o={},j=0)=>{const r=dsPick(dsDrug(id),pt(o)); return r?r.t[j]:'kosong';};
T('Meropenem CrCl 29','1 g tiap 12 jam',ds('mero').replace(/\/12 jam/,' tiap 12 jam')); T('Levofloksasin pneumonia CrCl 29','750 mg tiap 48 jam',ds('levo',{},2));
T('Semua obat punya dosis di tiap fungsi ginjal','ok',DOSIS.OBAT.every(d=>[5,12,18,25,35,45,55,75,120].every(c=>{const r=dsPick(d,pt({cc:c})); return r&&r.t.length===d.ind.length&&r.t.every(Boolean);}))?'ok':'no');
['sepsis','pleura','ppok','tbInt','psiport','mikosis','bronkiektasis','ntm','abses'].forEach(k=>{openCustom(k); T('Kotak dosis '+k,'1',document.querySelectorAll('#toolContainer #dsAge').length);});
openCustom('dosis'); T('Tidak ada obat terpilih di awal','0',document.querySelectorAll('#toolContainer .tl-b[aria-pressed=true][data-ds]').length);
// mikosis, bronkiektasis, NTM, abses
T('EORTC terbukti, diyakini, mungkin','terbukti diyakini mungkin',[eortc(0,0,0,1),eortc(1,1,1,0),eortc(1,1,0,0)].join(' ')); T('Galaktomanan gabungan','true false',[gmPos(.7,.8),gmPos(.6,.8)].join(' '));
T('CPA dan aspergiloma','SA CCPA CFPA SAIA',[cpaType({mo:1,ig:1,cav:'one',ball:1}),cpaType({mo:1,ig:1,cav:'many'}),cpaType({mo:1,ig:1,cav:'one',fib2:1}),cpaType({mild:1,ig:1,cav:'one'})].join(' '));
T('ABPA ISHAM 2024','true false',[abpaCrit({pre:1,afige:1,ige:800,igg:1,eos:600}).met,abpaCrit({pre:1,afige:1,ige:300,igg:1,eos:600}).met].join(' '));
// kegawatan, TNM, tampilan bersyarat
T('Stage Tis dan T1mi','0 IA1',stageOf('Tis','N0','M0').stage+' '+stageOf('T1mi','N0','M0').stage); T('Pilihan Tis dan T1mi','ok',['Tis','T1mi'].every(v=>T_OPTIONS.includes(v))?'ok':'no');
const vis=(t,n,m)=>{openView('tnm');Object.assign(sel,{t,n,m});g('lungHistology').value='adeno';renderTNM();return ['resectWrap','opField'].map(i=>g(i).style.display==='none'?'-':'+').join('');};
T('Stage IVA menyembunyikan operabilitas','--',vis('T2a','N0','M1b')); T('Stage IIA menampilkan resektabilitas','+',vis('T2b','N0','M0')[0]);
// batas ukuran T: batas atas selalu masuk kategori yang lebih rendah
T('Batas ukuran T','T1a T1b T1b T1c T1c T2a T2a T2b T2b T3 T3 T4',[1,1.1,2,2.1,3,3.1,4,4.1,5,5.1,7,7.1].map(tOfSize).join(' ')); T('Ukuran kosong atau nol','null null',tOfSize(NaN)+' '+tOfSize(0));
const nc=(t,n,m,h,o={})=>{openView('tnm');Object.assign(sel,{t,n,m});const d={lungHistology:h,tnmMode:'clinical',lungDriver:'unknown',lungALK:'unknown',lungOtherDriver:'none',lungPdl1:'unknown',lungPS:'0',lungIci:'yes',lungResect:'resektabel',lungOperability:'fit',sclcExtent:'limited',lungMargin:'r0',lungHighRisk:'no',tSize:'',...o};Object.entries(d).forEach(([k,v])=>g(k).value=v);renderTNM();return g('tnmResult').textContent;}, fd=()=>g('finalDx').value;
g('tSize').value='4';tFromSize(); T('Ukuran 4 cm memilih T2a','T2a',sel.t); g('tSize').value='4.1';tFromSize(); T('Ukuran 4,1 cm memilih T2b','T2b',sel.t);
document.querySelector('#tGroup [data-v=T4]').click(); g('tSize').value='2';tFromSize(); T('T4 karena invasi tidak diturunkan oleh ukuran','T4',sel.t); T('Catatan T4 dipertahankan','dipertahankan',g('tSizeNote').textContent);
T('Tepat 4 cm N0 memenuhi neoadjuvan','perioperatif',nc('T2a','N0','M0','adeno',{tSize:'4',lungDriver:'none',lungALK:'neg'})); TN('3,9 cm N0 tanpa neoadjuvan','neoadjuvan/perioperatif',nc('T2a','N0','M0','adeno',{tSize:'3.9'}));
let q=nc('T2a','N0','M1b','squamous'); T('Skuamosa: EGFR dipertimbangkan','dipertimbangkan',q); T('Skuamosa tanpa peringatan EGFR','ok',g('penandaHayatiWarning').textContent?'no':'ok'); TN('Skuamosa: resume tanpa EGFR','EGFR',fd()); T('Skuamosa: paklitaksel','paklitaksel',q); TN('Skuamosa tanpa pemetreksat','pemetreksat',q);
q=nc('T2a','N0','M1b','adeno'); T('Adeno: panel dianjurkan','panel luas',q); T('Adeno: resume EGFR','EGFR belum diperiksa',fd()); T('Adeno: peringatan panel','Panel penanda hayati belum lengkap',g('penandaHayatiWarning').textContent);
q=nc('T2a','N1','M0','sclc'); T('KPKSK terbatas di kartu stage','Tahap terbatas',g('tnmStageSummary').textContent); T('Pilihan cakupan RT tersembunyi','none',g('sclcExtentField').style.display);
nc('T4','N1','M0','sclc'); T('KPKSK T4: cakupan RT ditanyakan','block',g('sclcExtentField').style.display); nc('T4','N1','M0','sclc',{sclcExtent:'extensive'}); T('KPKSK T4 terlalu luas','Tahap luas',g('tnmStageSummary').textContent); nc('T1a','N0','M1a','sclc'); T('KPKSK M1a selalu luas','Tahap luas',g('tnmStageSummary').textContent);
g('oncEmSel').value='mg';window._oncEm='mg';Object.assign(sel,{t:null,n:null,m:null});renderOncEm();renderTNM(); T('Kegawatan masuk resume sebelum TNM dipilih','Kegawatan onkologi: ',fd()); g('oncEmSel').value='none';window._oncEm='none';renderOncEm();renderTNM(); T('Resume kembali ke petunjuk','Pilih T, N, dan M.',fd());
// terapi lanjutan setelah RECIST
const nl=c=>nextLine({ps:'1',drv:'none',ici:'no',pat:'multi',pdl1:'unknown',...c}).list.join(' ');
T('PD belum ICI','nivolumab',nl({})); TN('PD setelah ICI tanpa nivolumab','nivolumab',nl({ici:'yes'})); T('PD setelah ICI: dosetaksel','dosetaksel',nl({ici:'yes'})); T('PD nonskuamosa: pemetreksat','pemetreksat',nl({ici:'yes'})); TN('PD skuamosa tanpa pemetreksat','pemetreksat',nl({ici:'yes',sq:true})); T('PD EGFR: amivantamab','amivantamab',nl({drv:'egfr'})); T('PD ALK: lorlatinib','lorlatinib',nl({drv:'alk'})); T('PD terbatas: terapi lokal','terapi lokal definitif',nl({pat:'lim'})); TN('PD terbatas tanpa dosetaksel','dosetaksel',nl({pat:'lim'})); T('PS 3-4 paliatif','paliatif',nl({ps:'3'})); TN('PS 3-4 tanpa dosetaksel','dosetaksel',nl({ps:'3'})); T('KPKSK PD: tarlatamab','tarlatamab',nl({sclc:true})); T('KPKSK interval panjang: ulang platinum','platinum doublet',nl({sclc:true,free:'long'})); TN('KPKSK interval pendek','platinum doublet',nl({sclc:true,free:'short'}));
openCustom('recist'); [['reBase1','100'],['reNadir1','40'],['reCurrent1','60']].forEach(([k,v])=>g(k).value=v); calcRECIST(); T('PD didahulukan walau masih 40% di bawah baseline','PD',window._recistLast); T('RECIST PD memunculkan lini lanjutan','dosetaksel',g('rcPOut').textContent); g('reCurrent1').value='44';calcRECIST(); T('Kenaikan <5 mm dari nadir bukan PD','PR',window._recistLast);
nc('T2a','N0','M1b','adeno',{lungDriver:'none',lungALK:'neg'}); g('cpTRe').value='PD';updateChemoPlan('cpT'); g('cpTIc').value='yes';updateChemoPlan('cpT'); pickLine2('doce75'); T('Lini lanjutan terhubung ke dosis','doce75',g('lungRegimen').value); T('Rencana siklus lini lanjutan','line2',g('cpTGrp').value);
T('Neoajuvan hanya stage klinis II-IIIA yang layak operasi','false true true false false',[neoEligible('IB','resektabel','clinical','fit'),neoEligible('IIA','resektabel','clinical','fit'),neoEligible('IIIA','resektabel','clinical','fit'),neoEligible('IVA','resektabel','clinical','fit'),neoEligible('IIA','resektabel','pathologic','fit')].join(' '));
T('Hipertensi pulmoner grup','ok',(go('ph',{}),dx('phx'))?'ok':'no');
// tutorial USG: setiap pola, uji diri, dan pembersihan label
openView('usg'); T('Tutorial USG tampil','ok',g('view-usg').classList.contains('active')?'ok':'no');
document.querySelectorAll('#view-usg .ctt-sc button').forEach(b=>{b.click(); T('USG pola '+b.dataset.p,'ok',g('usVals').children.length===4&&!/undefined/.test(g('view-usg').textContent)?'ok':'no');});
{const V=g('view-usg'), z=id=>{V.querySelector(`.uz[data-z=${id}]`).dispatchEvent(new MouseEvent('click',{bubbles:true}));return g('usTagB').textContent+' '+g('usVals').textContent;};
 V.querySelector('.ctt-sc button[data-p=ptx]').click(); const A=z('r1'), B=z('l1'); T('USG 10 titik','10',V.querySelectorAll('.uz').length); T('USG titik lain memberi pola lain','ok',A!==B?'ok':'no'); T('USG titik aktif ditandai','l1',V.querySelector('.uz[aria-pressed=true]')?.dataset.z||'');}
for(let k=0;k<12;k++) g('usNext').click(); T('USG langkah terakhir','Langkah 11 / 11',g('usCount').textContent); g('usQuizBtn').click(); T('USG uji diri menyembunyikan jawaban','Temuan ?',g('usTagB').textContent); g('usQuiz').querySelector('[data-a]').click(); T('USG uji diri memberi umpan balik','ok',g('usQuiz').querySelector('[role=status]')?'ok':'no'); goHome();
// ikon hanya bila tiap pilihan punya ikon sendiri
T('Ikon berulang menjadi daftar','ok',icoSet(['Demam','Demam tinggi'])===null&&icoSet(['Ya','Tidak'])===null?'ok':'no');
// singkatan didefinisikan sebelum isi
openCustom('ild'); T('Singkatan ILD','penyakit paru interstisial (interstitial lung disease, ILD)',document.querySelector('#toolContainer .sg-box').textContent); openCustom('ph'); T('Singkatan PH','hipertensi pulmoner (pulmonary hypertension, PH)',document.querySelector('#toolContainer .sg-box').textContent); T('Singkatan tidak salah cocok','no',/\(respiratory/.test(singkatanHtml('PEEP 5'))?'yes':'no');
// koreksi elektrolit, INR, dan penunjang
{const e='elektrolit', o=i=>g(i).textContent;
 go(e,{elW:60,elNa:115,elNaS:'ber'}); T('Hiponatremia berat bergejala','NaCl 3% 150 mL',plan('el')); T('Volume NaCl 3% untuk 5 mEq/L','458 mL',o('elNaO')); T('Batas 24 jam','melewati 125 mEq/L',plan('el')); T('Na <120 tanpa risiko: batas 10','10 mEq/L dalam 24 jam',plan('el'));
 go(e,{elW:60,elNa:115,elK:3}); T('Hipokalemia: batas Na 8','melewati 123 mEq/L',plan('el')); TN('Tanpa gejala: tanpa NaCl 3%','NaCl 3%',plan('el'));
 go(e,{elW:60,elNa:128,elGlu:600}); T('Hiponatremia hiperglikemia','terkoreksi 140',dx('el')); T('Hiperglikemia: jangan NaCl 3%','jangan memberi NaCl 3%',plan('el'));
 go(e,{elW:60,elNa:160}); T('Defisit air bebas','5,1 L',o('elNaO')); T('Hipernatremia: air 24 jam dibatasi','2,6 L dalam 24 jam',plan('el'));
 go(e,{elW:50,elK:2.4}); T('Hipokalemia berat: KCl IV','KCl IV 32 mEq dengan laju maksimal 10 mEq/jam',plan('el')); T('Pengenceran KCl perifer','minimal 800 mL',o('elKO')); g('elAk').value='sen'; hubRun(); T('KCl sentral','maksimal 20 mEq/jam',plan('el'));
 go(e,{elW:50,elK:3.2}); T('Hipokalemia ringan: oral','KCl oral',plan('el')); TN('Hipokalemia ringan: bukan segera','Segera',plan('el')); go(e,{elK:2.4}); T('Tanpa berat badan','Isi berat badan',plan('el')); TN('Tanpa berat badan: tanpa NaN','NaN',g('toolContainer').textContent);
 go(e,{elK:6.7,elEkg:true,elGlu:100}); T('Hiperkalemia: kalsium','kalsium glukonas 10% 30 mL',plan('el')); T('Hiperkalemia: D10 bila glukosa rendah','D10% 50 mL/jam',o('elKO')); T('Hiperkalemia berat: dialisis','dialisis',plan('el')); go(e,{elK:5.7}); TN('K 5,7 tanpa insulin','insulin',plan('el'));
 go(e,{elW:60,elNa:140,elCl:85,elH:34}); T('Defisit klorida','216 mEq',o('elClO')); go(e,{elW:60,elNa:120,elCl:88}); TN('Klorida turun karena air','hipokloremia',dx('el'));
 go(e,{elW:60,elCa:7,elAlb:2}); T('Ca terkoreksi 8,6','8,6 mg/dL',o('elCaO')); TN('Ca terkoreksi normal','hipokalsemia',dx('el')); go(e,{elW:60,elMg:.9}); T('MgSO4 dibatasi 8 g','MgSO4 8 g',plan('el'));
 go(e,{elW:60,elH:8,elPh:7.05}); T('Bikarbonat','160–240 mEq',plan('el')); go(e,{elW:60,elH:16,elPh:7.5}); T('HCO3 rendah kompensasi','jangan beri bikarbonat',plan('el'));
 const w=(i,m={})=>{go(e,{elW:60,elInr:i,elWar:'yes',...m});return plan('el');};
 T('INR 2,5','sesuai target',w(2.5)); T('INR 3,4','dosis yang sama',w(3.4)); T('INR 4','turunkan dosis mingguan',w(4)); T('INR 6','tanpa vitamin K rutin',w(6)); T('INR 11','vitamin K oral 2,5 mg',w(11)); T('INR 5 perdarahan mayor','2.100 unit',w(5,{elBl:'maj'})); T('PCC dibatasi 100 kg','5000',pccDose(8,130).u); T('PCC INR 3,9 dan 4','25 35',[pccDose(3.9,60).d,pccDose(4,60).d].join(' '));
 go(e,{elInr:2.8,elPro:'low'}); T('Torakosentesis INR 2,8','memenuhi ambang',plan('el')); go(e,{elInr:2.8,elPro:'high'}); T('Biopsi INR 2,8','melewati ambang',plan('el'));
 go(e,{elNa:140,elGlu:90,elUr:60,elOs:320,elCr:2,elUNa:20,elUCr:100}); T('Osmolalitas','295 mOsm/kg',o('elOsO')); T('Celah osmolal','25 mOsm/kg: meningkat',o('elOsO')); T('FENa','0,29%',o('elFeO'));
 go(e,{elW:50,elHb:6.5,elHbT:12,elBil:2.5,elAlb:2.6,elInr:1.8,elAsc:2}); T('Ganzoni','1.160 mg',o('elFeD')); T('Volume PRC langsung dari BB','PRC 500 mL untuk target Hb 9 g/dL',dx('el')); T('Volume PRC di kotak hasil','500 mL',o('elBox')); T('PRC per kantong','±2 kantong',plan('el'));
 go(e,{elW:60,elHb:7.5}); T('Hb 7,5 tanpa penyakit jantung','belum di bawah ambang',plan('el')); TN('Hb 7,5: resume tanpa kebutuhan PRC','PRC',dx('el')); g('elCor').checked=true; hubRun(); T('Hb 7,5 dengan penyakit jantung','PRC 600 mL untuk target Hb 10',dx('el')); T('Risiko kelebihan cairan','kelebihan cairan',plan('el'));
 go(e,{elW:60,elHb:6,elTt:10}); T('Target Hb pilihan pengguna','PRC 960 mL',dx('el')); go(e,{elHb:6}); T('Hb tanpa berat badan','Isi berat badan',plan('el')); TN('Hb tanpa berat badan: tanpa NaN','NaN',g('toolContainer').textContent); go(e,{elW:60,elHb:12.5}); T('Anemia ringan pria','anemia ringan',dx('el').toLowerCase()); g('elSex').value='f'; hubRun(); TN('Hb 12,5 wanita bukan anemia','nemia ringan',dx('el'));
 go(e,{elW:55,elPl:8}); T('Trombosit 8: 6 kantong','6 kantong TC (±360 mL)',plan('el')); go(e,{elW:55,elPl:15}); T('Trombosit 15 tanpa perdarahan','tidak di bawah ambang transfusi 10',plan('el')); g('elPro').value='lp'; hubRun(); T('Trombosit 15 pungsi lumbal','ambang 20',plan('el')); g('elPro').value='';
 g('elBs').value='bl'; g('elPl').value=40; hubRun(); T('Trombosit 40 berdarah','Segera. Trombosit di bawah ambang 50',plan('el')); g('elBs').value='den'; g('elPl').value=8; hubRun(); T('Dengue tanpa profilaksis','tidak dianjurkan',plan('el')); g('elBs').value='im'; hubRun(); T('TTP: jangan trombosit','jangan memberi trombosit',plan('el')); TN('TTP: tanpa dosis','kantong TC',g('toolContainer').querySelector('#elPlO').textContent);
 go(e,{elW:50,elBil:2.5,elAlb:2.6,elInr:1.8,elAsc:2}); T('Child-Pugh','Child-Pugh 10: kelas C',o('elCpO'));
 const seg=(n,s,m)=>{go(e,m);T(n,s,plan('el'));}, segN=(n,s,m)=>{go(e,m);TN(n,s,plan('el'));};
 seg('Hipoglikemia sadar: oral','15–20 g per oral',{elGlu:55}); seg('Hipoglikemia koma: D10%','D10% 200 mL atau D20% 100 mL',{elGlu:40,elCon:'kom'}); segN('Hipoglikemia koma: bukan oral','per oral',{elGlu:40,elCon:'kom'}); seg('Hipoglikemia tanpa akses IV','glukagon 1 mg IM',{elGlu:40,elCon:'kom',elIv:true}); seg('Hipoglikemia sulfonilurea','24–36 jam',{elGlu:60,elSu:true});
 const kad={elW:60,elNa:135,elK:4.2,elGlu:450,elKet:5,elPh:7.15,elH:11};
 go(e,kad); T('KAD sedang','etoasidosis diabetik sedang',dx('el')); T('KAD: insulin 0,1','0,10 unit/kg/jam = 6 unit/jam',plan('el').replace('0,1 unit','0,10 unit')); T('KAD: kalium','20–30 mEq per liter',plan('el')); TN('KAD: tanpa bikarbonat dari defisit','390',g('toolContainer').querySelector('#elHO').textContent); T('KAD pH 7,15: tanpa bikarbonat','tidak diberikan pada KAD',plan('el'));
 go(e,{...kad,elK:3.1}); T('KAD K 3,1: tunda insulin','tunda insulin',plan('el')); TN('KAD K 3,1: tanpa dosis insulin','unit/kg/jam = 6',plan('el').replace(/Saat glukosa.*$/s,'')); TN('KAD K 3,1: bukan KCl oral','KCl oral',plan('el'));
 seg('KAD pH 6,9: bikarbonat 100 mEq','100 mEq dalam 400 mL',{...kad,elPh:6.9}); T('KAD berat','diabetik berat',dx('el')); go(e,{...kad,elGlu:160,elDm:true}); T('KAD euglikemik','euglikemik',dx('el')); T('KAD euglikemik: dekstrosa sekarang','tambahkan sekarang',plan('el')); segN('KAD dengan K 6,3: tanpa D40%','D40%',{...kad,elK:6.3}); seg('KAD dengan edema paru: cairan hati-hati','250 mL berulang',{...kad,elSb:210,elDb:120,elOrg:'ed'}); seg('KAD: gangguan jantung','250 mL berulang',{...kad,elCor:true});
 const hh={elW:60,elNa:145,elK:4,elGlu:900,elKet:1,elPh:7.36,elH:22}; go(e,hh); T('HHS','eadaan hiperglikemia hiperosmolar',dx('el')); T('HHS: insulin 0,05','0,05 unit/kg/jam = 3 unit/jam',plan('el')); TN('HHS: bukan KAD','etoasidosis',dx('el')); TN('HHS: tanpa D5% dini','D5% IV',plan('el')); seg('HHS belum lengkap','Lengkapi keton',{elW:60,elNa:145,elGlu:900}); go(e,{...hh,elKet:5,elPh:7.1,elH:9}); T('Campuran KAD dan HHS','campuran KAD dan HHS',dx('el')); seg('Hiperglikemia biasa','140–180',{elGlu:220});
 const bp=(n,s,m)=>seg(n,s,{elSb:210,elDb:120,...m});
 bp('Ensefalopati: MAP 113–120','dari 150 menjadi 113–120 mmHg',{elOrg:'enc'}); bp('PIS: 130–140','130–140 mmHg dalam 30–60 menit',{elOrg:'ich'}); bp('PIS sistolik 240','tidak di bawah 130',{elOrg:'ich',elSb:240}); bp('Edema paru: nitrogliserin','Nitrogliserin IV mulai 5',{elOrg:'ed'}); bp('PIS 160/90: bukan emergensi','Tekanan darah di atas sasaran: sistolik 130–140',{elOrg:'ich',elSb:160,elDb:90}); bp('Diseksi: sistolik <120','<120 mmHg dan nadi <60',{elOrg:'ao'}); bp('Diseksi dengan asma','berisiko pada pasien ini',{elOrg:'ao',elAsm:true}); bp('Stroke iskemik 200/110 tanpa reperfusi','belum mencapai ambang',{elOrg:'isn',elSb:200,elDb:110}); bp('Stroke iskemik 230/120','maksimal 15%',{elOrg:'isn',elSb:230}); bp('Preeklamsia 165/100','MgSO4',{elOrg:'ec',elSb:165,elDb:100});
 bp('Urgensi: bertahap','24–48 jam; tanpa obat IV',{elOrg:'none'}); TN('Urgensi: bukan segera','Segera.',plan('el')); T('Urgensi: kaptopril','Kaptopril 25 mg',o('elHtO')); bp('Organ belum dinilai','nilai segera kerusakan organ',{}); go(e,{elSb:210,elDb:120,elOrg:'none',elK:5.8}); T('Urgensi K tinggi: tanpa kaptopril','hindari kaptopril',o('elHtO')); seg('TD 160/95','belum pada rentang krisis',{elSb:160,elDb:95}); seg('TD terbalik','periksa isian tekanan darah',{elSb:100,elDb:120}); go(e,{elSb:210,elOrg:'enc'}); TN('Diastolik kosong tanpa NaN','NaN',g('toolContainer').textContent);
 go(e); TN('Formulir kosong tanpa NaN','NaN',g('toolContainer').textContent);}
// id lama diarahkan ke modul final
T('Pengganti berujung ke alat','ok',Object.values(CALC_REPLACES).filter(v=>!TOOLS[v]).join()||'ok');
}catch(e){R.push('FAIL | '+e.stack);}
const pre=document.createElement('pre');pre.id='TESTOUT';pre.textContent=R.join('\n');document.body.appendChild(pre);
})();
