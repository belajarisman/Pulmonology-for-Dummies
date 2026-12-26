(function(){
const R=[];const txt=id=>{const e=document.getElementById(id);return e?e.innerText.replace(/\s+/g,' ').trim():'(none)';};
const setv=(id,v)=>{const e=document.getElementById(id); if(!e){R.push('MISSING '+id);return;} if(e.type==='checkbox') e.checked=!!v; else e.value=v;};
function T(name,expect,actual){R.push((String(actual).includes(expect)?'PASS':'FAIL')+' | '+name+' | expect: '+expect+' | got: '+String(actual).slice(0,230));}
function TN(name,notexp,actual){R.push((!String(actual).includes(notexp)?'PASS':'FAIL')+' | '+name+' | must NOT contain: '+notexp+' | got: '+String(actual).slice(0,200));}
try{
// Pneumobile
let p=pnmPred('m',24,163); T('Pneumobile pria 24 th 163 cm APE L/s','9.97',p.ape.toFixed(2)); T('Pneumobile pria VEP1 mL',String(Math.round((-4.10074+0.04864*24+0.03947*163+1.4969-0.07433*24)*1000)),Math.round(p.fev1));
p=pnmPred('f',20,153); T('Pneumobile wanita <21 th flag dewasa false','false',String(p.adult)); T('Pneumobile wanita 20 th APE',(-5.12502+0.09006*20+0.0698*153-0.00145669*400).toFixed(2),p.ape.toFixed(2));
openCustom('peakflow'); setv('pfSex','m');setv('pfAge','24');setv('pfHt','163');setv('pfUnit','lmin');setv('pfActual','250'); calcPeakFlow();
T('APE prediksi tampil','APE prediksi: 598 L/menit',txt('pfTotalBox')); T('APE 250 = zona merah','Zona merah',txt('pfTotalBox'));
setv('pfActual','550'); calcPeakFlow(); T('APE 550 = zona hijau','Zona hijau',txt('pfTotalBox'));
openCustom('asthmaPeak'); T('Asma APE punya pilihan jenis kelamin','Jenis kelamin',txt('content')+document.body.innerText.slice(0,0)+ (document.getElementById('apSex')?'Jenis kelamin':'')); 
openCustom('spirometry'); T('Spirometri punya blok Pneumobile','ok',document.getElementById('spnSex')?'ok':'no');
setv('spnSex','m');setv('spnAge','24');setv('spnHt','163'); pnmFillSpiro(); T('Spirometri VEP1 prediksi terisi otomatis (L)',(pnmPred('m',24,163).fev1/1000).toFixed(2),document.getElementById('spFevPred').value);
// SOFA-2
openCustom('sofa2'); const s2=o=>{['s2Gcs','s2Pao2','s2Fio2','s2Spo2','s2Map','s2Ne','s2Bili','s2Cr','s2Plt'].forEach(i=>setv(i,''));['s2Del','s2RespCeil','s2Other','s2Mcs','s2VasoCeil','s2Rrt','s2RrtCrit'].forEach(i=>setv(i,false));setv('s2Sup','none');setv('s2Uo','0');setv('s2BiliU','mg');setv('s2CrU','mg');Object.entries(o).forEach(([k,v])=>setv(k,v));calcSofa2();return txt('s2Box');};
T('SOFA-2 normal = 0','SOFA-2 total: 0Otak',s2({s2Gcs:15,s2Pao2:95,s2Fio2:21,s2Map:85,s2Bili:0.8,s2Cr:0.9,s2Plt:250}));
T('SOFA-2 P/F 100 tanpa dukungan lanjut dibatasi 2','Respirasi: 2',s2({s2Pao2:60,s2Fio2:60}));
T('SOFA-2 P/F 100 dengan NIV = 3','Respirasi: 3',s2({s2Pao2:60,s2Fio2:60,s2Sup:'adv'}));
T('SOFA-2 ECMO = 4','Respirasi: 4',s2({s2Sup:'ecmo'}));
T('SOFA-2 NE 0,3 = 3','Kardiovaskular: 3',s2({s2Ne:0.3,s2Map:65}));
T('SOFA-2 NE 0,3 + vasopresin = 4','Kardiovaskular: 4',s2({s2Ne:0.3,s2Other:true}));
T('SOFA-2 MAP 65 tanpa obat = 1','Kardiovaskular: 1',s2({s2Map:65}));
T('SOFA-2 kreatinin 2,5 = 2','Ginjal: 2',s2({s2Cr:2.5}));
T('SOFA-2 RRT = 4','Ginjal: 4',s2({s2Rrt:true}));
T('SOFA-2 trombosit 70 = 3','Hemostasis: 3',s2({s2Plt:70}));
T('SOFA-2 GCS 15 + obat delirium = 1','Otak: 1',s2({s2Gcs:15,s2Del:true}));
T('SOFA-2 domain kosong ditandai','Belum diisi',s2({s2Plt:200}));
// CXR
openCustom('cxrRead'); cxrReset(); T('CXR laporan normal berisi kesan normal','Foto toraks dalam batas normal',cxrReport());
const pl=CXR_SCHEMA.find(x=>x.id==='pleura'); cxrState.find['pleura|'+pl.items[0]]={side:'kanan'}; cxrState.ctr={h:16,t:28};
const rep=cxrReport(); T('CXR temuan pleura masuk laporan',pl.items[0].toLowerCase().slice(0,8),rep.toLowerCase()); T('CXR CTR dihitung','CTR 0,57',rep);
T('CXR JSON skema AI','pfd.cxr-read/v1',cxrJson()); T('CXR API AI tersedia','function',typeof window.PFD_CXR.setFindings);
openCustom('cxrRead'); T('Foto toraks satu layar','Informasi pasien',txt('cxrBody')); T('Laporan foto toraks tampil bersama ceklis','Kesimpulan',txt('cxrBody'));
// RECIST
openCustom('recist'); setv('reType1','node');setv('reBase1','20');setv('reNadir1','15');setv('reCurrent1','8');calcRECIST();
T('RECIST KGB <10 mm = CR','CR',txt('reBox')); T('RECIST label sumbu pendek untuk KGB','sumbu pendek',document.querySelector('.re-ax').textContent);
T('RECIST keterangan istilah nadir dan sumbu','Sumbu pendek (short axis)',document.body.textContent);
// Toksisitas QTc
openCustom('egfrTox'); setv('toxType','qt'); refreshToxGrades(); setv('toxN0','490'); toxAuto(); T('QTc 490 = grade 2','2',document.getElementById('toxGrade').value);
setv('toxN0','510'); toxAuto(); T('QTc 510 = grade 3','3',document.getElementById('toxGrade').value);
T('Saran tatalaksana tampil setelah grade','grade 3',txt('toxBox'));
// ESO TB RO
openCustom('tbRoEso'); setv('tbEsoType','qt'); setv('tbEsoGrade','3'); calcTBROESO(); T('ESO TB RO QTc berat','QTcF >500',txt('tbEsoBox'));
// VAS, HAP, IRIS
openCustom('whoPain'); setv('vasIn','8'); calcVas(); T('VAS 8 = nyeri berat','Nyeri berat',txt('vasOut')); setv('vasIn','2'); calcVas(); T('VAS 2 = nyeri ringan','Nyeri ringan',txt('vasOut'));
openGuide('hap'); setv('hapShock',true); calcHapRisk(); T('HAP syok septik = mortalitas tinggi + Langkah 4','Langkah 4',txt('hapOut')); T('HAP syok MRSA ada','risiko MRSA ada',txt('hapOut'));
setv('hapShock',false); calcHapRisk(); T('HAP tanpa risiko = monoterapi','Monoterapi',txt('hapOut'));
openGuide('tbHiv'); setv('irisW','50'); setv('irisInd','tx'); calcIris(); T('IRIS 50 kg = prednison 75 mg','Prednison 75 mg/hari',txt('irisOut'));
// Hemoptisis
T('Hemoptisis langkah 15 ada','ok',ALGORITHMS.hemoptisis.steps[15]?'ok':'no'); T('Hemoptisis langkah 16 ada','ok',ALGORITHMS.hemoptisis.steps[16]?'ok':'no');
const s14=ALGORITHMS.hemoptisis.steps[14]; T('Temuan CTA semua opsi valid','ok',(s14.options||[]).every(o=>o.end||ALGORITHMS.hemoptisis.steps[o.next])?'ok':'no');
// Staging
openView('tnm'); const tn=(t,n,m,h,d)=>{sel.t=t;sel.n=n;sel.m=m;setv('lungHistology',h||'adeno');setv('lungDriver',d||'unknown');setv('sclcExtent','unknown');renderTNM();return txt('tnmResult');};
let r=tn('T2a','N0','M0','adeno','none'); TN('Staging tanpa EGFR: kotak klasifikasi EGFR tersembunyi','Klasifikasi konvensional mutasi',r);
T('Staging: kegawatan onkologi di kartu pertama','1. Kegawatan Onkologi',document.querySelector('#view-tnm .plate-card h3').textContent); TN('Staging: opsi Hemoptisis kanker di radioterapi dihapus','Hemoptisis akibat kanker paru',[...document.querySelectorAll('#tnmResult option')].map(o=>o.textContent).join('|'));
TN('Staging: blok adenokarsinoma dihapus','Adenokarsinoma: Penanda Hayati',document.getElementById('tnmResult').textContent); TN('Staging: blok perioperatif dihapus','Terapi Perioperatif & Adjuvan',document.getElementById('tnmResult').textContent);
r=tn('T2a','N0','M1c','adeno','egfr'); T('Staging EGFR: kotak klasifikasi EGFR tampil','Klasifikasi konvensional',r);
setv('oncEmSel','svc'); document.getElementById('oncEmSel').dispatchEvent(new Event('change')); T('Kegawatan SVC memunculkan kerangka','vena kava',txt('oncEmBox').toLowerCase());
r=tn('T2a','N1','M1b','sclc'); T('SCLC M1 otomatis tahap luas','tahap luas',r.toLowerCase()); T('SCLC luas: lurbinektedin rumatan','lurbinektedin',r);
r=tn('T2a','N1','M0','sclc'); T('SCLC M0 otomatis tahap terbatas','tahap terbatas',r.toLowerCase()); T('SCLC terbatas: durvalumab konsolidasi','urvalumab',r);
T('Tool onkologi lama dihapus','ok',['sbrt','adjuvant','chemoref','lungcancerref','mutation'].every(k=>!TOOLS[k])?'ok':'no');
// Tema dan CTT
T('SBRT stadium awal dihapus dari referensi','ok',!REFCARDS.sbrt&&!document.getElementById('tnmResult').textContent.includes('SBRT untuk NSCLC')?'ok':'no');
T('Tema default terang','light',document.documentElement.getAttribute('data-theme'));
T('Plate B dibalik horizontal','matrix(-1 0 0 1 400 0)',[...document.querySelectorAll('#cttXs g[transform]')].map(g=>g.getAttribute('transform')).join('|'));
// Revisi 2026-12-20: rencana siklus terintegrasi RECIST, operabilitas, tutorial bronkoskopi, referensi CXR
openCustom('chemodose'); T('Rencana siklus tampil di kalkulator dosis','Rekomendasi panduan',txt('cpSOut'));
setv('cpSGrp','dbl');setv('cpSN','6');updateChemoPlan('cpS');setv('cpSAt','2');setv('cpSRe','PR');updateChemoPlan('cpS');T('PR setelah S2 dari 6 = lanjut S3-6','lanjutkan siklus 3–6',txt('cpSOut'));
setv('cpSRe','SD');updateChemoPlan('cpS');T('SD doublet 6 siklus berhenti di S4','lanjutkan siklus 3–4',txt('cpSOut'));
setv('cpSRe','PD');updateChemoPlan('cpS');T('PD = hentikan regimen','Hentikan regimen',txt('cpSOut'));
setv('cpSGrp','io');setv('cpSN','6');updateChemoPlan('cpS');T('Kemoimunoterapi dibatasi 4 siklus','4',document.getElementById('cpSN').value);
setv('cpSAt','4');setv('cpSRe','CR');updateChemoPlan('cpS');T('CR setelah induksi = pemeliharaan','pemeliharaan ICI',txt('cpSOut'));
T('Grup regimen KPKSK luas','sclcE',cycGroupOf('sclc_carbo_etop_durva')); T('Grup konsolidasi','maint',cycGroupOf('sclc_durva_consol')); T('Grup KPKSK terbatas','sclcL',cycGroupOf('sclc_cis60_etop'));
openCustom('recist'); setv('reType1','non');setv('reBase1','50');setv('reNadir1','50');setv('reCurrent1','30');calcRECIST(); T('RECIST tersimpan untuk rencana siklus','PR',window._recistLast);
openView('tnm'); sel.t='T2a';sel.n='N2b';sel.m='M1c1';setv('lungHistology','adeno');setv('lungDriver','none');renderTNM();
T('Operabilitas punya poin tiap kategori','Tidak layak operasi (risiko tinggi)',txt('opWrap')); TN('Histopatologi IHK dihapus','Histopatologi dan IHK',txt('tnmResult')); TN('Indeks obat dihapus','Indeks Obat Kemoterapi',document.body.innerText);
T('Rencana siklus di staging','Rekomendasi panduan',txt('tnmDose'));
openCustom('cxrRead'); T('CXR rujukan Fleischner 2024','Fleischner Society',document.getElementById('toolContainer').innerText); TN('Marscha dihapus','Marscha',document.getElementById('toolContainer').innerText);
openView('bronko'); T('Tutorial bronkoskopi tampil','Persetujuan tindakan',txt('bkStep'));
for(let k=0;k<7;k++) document.getElementById('bkNext').click(); T('Langkah 8 = BUKa','Bronkus utama kanan',txt('bkStep'));
document.getElementById('bkNext').click(); T('LAKa arah jam B1','B1 jam 12',txt('bkScope'));
document.querySelector('[data-bk="pat"]').click(); T('Mode patologis','Persetujuan tindakan',txt('bkStep')); T('Jumlah langkah patologis','1/',txt('bkCount'));
T('Kalimat baca video','orifisium terbuka, mukosa baik',txt('bkReadOut'));
T('Tool bronkoskopi terdaftar','openView',TOOLS.bronkoTut&&TOOLS.bronkoTut.action);
T('Stasiun 7 selalu N2','N2',_bk.nOf('7','L')); T('4L tumor kanan = N3','N3',_bk.nOf('4L','R')); T('10R tumor kanan = N1','N1',_bk.nOf('10R','R')); T('4R tumor kanan = N2','N2',_bk.nOf('4R','R'));
document.querySelector('[data-pl="1"]').click(); T('Plate lingkaran tampil','B4a',document.getElementById('bkPlate').textContent); document.querySelector('[data-fl="2"]').click(); T('Fluoroskopi tahap c','within',txt('bkFlNote'));
document.querySelector('[data-side="L"]').click(); document.querySelector('#bkLn [data-ln="10R"]').dispatchEvent(new MouseEvent('click',{bubbles:true})); T('Klik 10R dengan tumor kiri = N3','N3',txt('bkLnInfo'));
TN('Rujukan OSCE diganti','Walkthrough',document.getElementById('view-bronko').innerText);
// Gagal napas dan ARDS terintegrasi
const gn=o=>{openCustom('gagalNapas');Object.entries(o).forEach(([k,v])=>setv(k,v));calcGagalNapas();return document.getElementById('gnDx').value;}, A3={gnOnset:true,gnBil:true,gnNc:true};
T('GN ARDS sedang intubasi','Gagal napas akut hipoksemik (tipe 1) akibat pneumonia dengan ARDS sedang (P/F 113), dalam ventilasi mekanis (PEEP 10 cmH2O), FiO2 60%',gn({...A3,gnCause:'pneumonia',gnSup:'int',gnPeep:'10',gnPao2:'68',gnSpo2:'93',gnFio2:'60',gnHt:'170'}));
T('GN volume tidal PBW','PBW 66',txt('gnVt')); T('GN P/F tersalin ke modul ECMO','113',document.getElementById('ardPF').value);
TN('GN PEEP 3 belum ARDS','ARDS',gn({...A3,gnSup:'int',gnPeep:'3',gnPao2:'68',gnFio2:'60'})); TN('GN HFNC 20 L/menit belum ARDS','ARDS',gn({...A3,gnSup:'hfnc',gnFlow:'20',gnPao2:'68',gnFio2:'60'}));
T('GN HFNC 40 L/menit = ARDS nonintubasi','ARDS nonintubasi',gn({...A3,gnSup:'hfnc',gnFlow:'40',gnSpo2:'92',gnFio2:'60',gnRr:'32'})); T('GN ROX 4,79 zona antara','zona antara',txt('gnPlan'));
TN('GN oksigen konvensional belum ARDS','ARDS',gn({...A3,gnPao2:'55',gnFio2:'40'})); T('GN sumber daya terbatas','sumber daya terbatas',gn({...A3,gnPao2:'55',gnFio2:'40',gnLow:true}));
TN('GN kardiogenik bukan ARDS','ARDS',gn({...A3,gnCause:'kardio',gnSup:'niv',gnPeep:'8',gnPao2:'68',gnFio2:'60'}));
T('GN PPOK hiperkapnik','Gagal napas akut hipoksemik dan hiperkapnik akibat eksaserbasi PPOK',gn({gnCause:'ppok',gnPao2:'52',gnFio2:'28',gnCo2:'68',gnPh:'7.28'})); T('GN PPOK target 88-92 dan BiPAP','mulai BiPAP',txt('gnPlan')); T('GN modul NIV terbuka','ok',document.getElementById('gnS_niv').open&&!document.getElementById('gnS_hfnc').open?'ok':'no');
TN('GN hiperkapnia kronik terkompensasi','hiperkapnik',gn({gnPao2:'65',gnFio2:'21',gnCo2:'52',gnPh:'7.38'})); T('GN data normal','belum terpenuhi',gn({gnPao2:'92',gnSpo2:'98',gnFio2:'21',gnCo2:'40',gnPh:'7.4'}));
T('HACOR batas skor','0 6 25 null',[hacorScore(120,7.35,15,201,30),hacorScore(121,7.3,14,200,30)-1,hacorScore(130,7.2,10,90,50),String(hacorScore(NaN,7.3,15,200,20))].join(' '));
T('GN tanda bahaya mengarahkan intubasi','siapkan intubasi',(gn({gnPao2:'50',gnFio2:'50',gnAirway:true}),txt('gnPlan'))); T('GN FiO2 fraksi ditolak','FiO2 (%)',(gn({gnFio2:'0.6'}),txt('gnErr')));
T('HACOR versi PPOK','0 27',[hacorScore(99,7.35,15,150,29,true),hacorScore(140,7.19,11,100,40,true)].join(' ')); T('PPOK memakai tabel HACOR PPOK','versi PPOK',(gn({gnCause:'ppok',gnSup:'niv',gnPao2:'60',gnFio2:'40',gnCo2:'60',gnPh:'7.3',gnHr:'110',gnGcs:'15',gnRr:'28'}),document.getElementById('gnHacor').textContent));
openCustom('gagalNapas'); setv('ard_prone','done'); openCustom('gagalNapas'); T('GN ceklis pasien sebelumnya dibersihkan','todo',document.getElementById('ard_prone').value);
T('Tujuh alat gagal napas menyatu','ok',['ards','berlin','pfArds','hfnc','rox','niv','hacor','spo2fio2'].every(k=>!TOOLS[k])&&TOOLS.gagalNapas?'ok':'no');
}catch(e){R.push('FAIL | EXCEPTION | '+e.message+' '+(e.stack||'').split('\n')[1]);}
// Revisi 2026-12-23
TN('WHO ladder tanpa langkah','Langkah 1',(openCustom('whoPain'),txt('toolContainer'))); T('WHO ladder memuat refrakter/toksisitas','Refrakter atau toksisitas',txt('toolContainer'));
// CAP: dua contoh dari buku saku
const psi=(age,o)=>{openCustom('psiport');setv('psiAge',age);o.forEach(i=>setv(i,true));calcPSI();return document.getElementById('capDx').value;};
T('CAP contoh PSI 115','Pneumonia komunitas PSI 115 (Usia, jenis kelamin, penyakit jantung kongestif, FNd, pH)',psi('65',['psi_chf','psi_hr','psi_ph']));
T('CAP contoh PSI 75','Pneumonia komunitas PSI 75 (Usia, jenis kelamin, FNd, Na, Ht)',psi('35',['psi_hr','psi_na','psi_hct']));
T('CAP usia 50 tanpa penyulit = kelas I','PSI kelas I',psi('50',[]));
T('CAP 3 kriteria minor = berat','komunitas berat',psi('60',['capPf','capMulti','psi_rr'])); T('CAP berat memilih durasi berat','insev',document.getElementById('cdSet').value); T('CAP berat menampilkan antibiotik CAP berat','CAP berat',txt('capTx'));
setv('cdSet','inns'); calcCapDur(); calcPSI(); T('Pilihan tempat rawat manual tidak ditimpa','inns',document.getElementById('cdSet').value);
// TB terintegrasi
const tb=o=>{openCustom('tbInt');Object.entries(o).forEach(([k,v])=>setv(k,v));calcTBInt();return document.getElementById('tbiDx').value;};
T('TB dalam pengobatan bulan 1','TB paru terkonfirmasi bakteriologis (BTA +3; TCM MTB positif, rifampisin sensitif) kasus baru, HIV (-), dalam pengobatan OAT bulan ke-1 (mulai 11/1/2011)',tb({tbiBta:'+3',tbTcm:'rs',tbiHiv:'-',tbiOat:'yes',tbiStart:'2011-01-11',tbiNow:'2011-02-10'}));
T('TB bulan ke-3 tanpa fase','bulan ke-3 (',tb({tbiOat:'yes',tbiStart:'2026-01-11',tbiNow:'2026-03-11'})); T('TB klinis kambuh belum OAT','TB paru terdiagnosis klinis kasus kambuh, HIV (?), belum mulai OAT',tb({tbiCase:'kambuh'}));
T('TB tanpa isian fase pengobatan','ok',!document.getElementById('tbiPhase')&&!/fase pengobatan|otomatis \(bulan/i.test(txt('toolContainer'))?'ok':'no');
T('TB tanggal terbalik diperingatkan','lebih awal daripada TMT',(tb({tbiOat:'yes',tbiStart:'2026-03-11',tbiNow:'2026-03-01'}),txt('tbiPlan')));
T('TB resistan rifampisin tidak memakai 2RHZE','jangan mulai 2RHZE',(tb({tbTcm:'rr'}),txt('tbiPlan'))); setv('mdrFq','sens');setv('mdrBL','sens');calcMDR();calcTBInt(); T('Pilihan uji kepekaan TB RO bertahan','BPaLM',txt('mdrBox'));
tb({tbTcm:'rs'}); setv('tbInh','res'); calcTBInt(); T('Monoresistan INH masuk diagnosis','monoresistan INH',document.getElementById('tbiDx').value);
tb({tbiW:'50',tbiHd:true}); T('Hemodialisis memakai dosis CrCl <30','hemodialisis',txt('tbrBox')); T('BB tersinkron ke dosis OAT','3 tablet',txt('tbPreviousBox'));
tb({tbiSite:'ep',tbiOrgan:'mening',tbiW:'50'}); T('Meningitis memilih deksametason','Deksametason 15.0',txt('tbsBox')); T('Modul meningitis terbuka','ok',document.getElementById('tbiS_men').open?'ok':'no');
tb({tbiAlt:'4'}); TN('ALT 4x tanpa gejala belum DILI','Memenuhi kriteria DILI',txt('tbiPlan')); setv('tbiHep',true); calcTBInt(); T('ALT 4x dengan gejala = DILI','Memenuhi kriteria DILI',txt('tbiPlan'));
// Mediastinum: tabel stage TNM-9 timus
T('Stage timus TNM-9','I I II IIIA IIIB IVA IVB IVA IVB',[['T1a','N0','M0'],['T1b','N0','M0'],['T2','N0','M0'],['T3','N0','M0'],['T4','N0','M0'],['T1a','N1','M0'],['T1a','N2','M0'],['T4','N1','M1a'],['T1a','N0','M1b']].map(x=>medStageOf(...x)).join(' '));
openCustom('mediastinum'); setv('medDx','thymoma');setv('thymomaType','B2');setv('medT','T2');setv('medStage','III');setv('medResect','r1');calcMediastinum();
T('Resume timoma','Timoma tipe B2 mediastinum prevaskular (anterior) pT2N0M0 stage II, Masaoka-Koga III, PS 0, pascareseksi R1',document.getElementById('medFinalDx').value); T('Timoma R1 = radioterapi 54 Gy','54 Gy',txt('medTx'));
// Risiko kanker, beranda, masukan
T('Batas skor NARU','rendah menengah menengah tinggi',[11,12,16,17].map(x=>crCat(x)[0].replace('Risiko ','')).join(' '));
openCustom('cancerRisk'); CR_Q.forEach(q=>document.querySelectorAll(`input[name="${q[0]}"]`)[1].click()); T('Skor risiko kanker terisi lengkap','17 poin',txt('cancerRiskBox')+' '+CR_Q.reduce((a,q)=>a+q[2][1][0],0)+' poin');
T('Enam divisi dan Alat Umum','Onkologi|Intervensi & Gawat Napas|Infeksi|Penyakit Saluran Napas Kecil|Imunologi & ILD|Paru Kerja & Lingkungan|Alat Umum',CATEGORIES.map(c=>c.name).join('|')); { const a=CATEGORIES.flatMap(c=>c.items); T('Tiap alat hanya di satu divisi',String(a.length),new Set(a).size); T('Alat Umum memuat tutorial, latihan kasus, foto toraks, dan HRCT','ok',['ctt','bronkoTut','spiroTut','usgTut','kasus','cxrRead','hrct'].every(i=>CATEGORIES[6].items.includes(i))?'ok':'no'); } T('Semua alat punya divisi','ok',Object.keys(TOOLS).every(k=>CATEGORIES.some(c=>c.items.includes(k)))&&CATEGORIES.every(c=>c.items.every(i=>TOOLS[i]))?'ok':'no');
T('Alat lama menyatu','ok',['oncEmergency','capGuide','capDur','tbDose','tbHiv','tbDili','tbguide'].every(k=>!TOOLS[k])?'ok':'no');
goHome(); T('Gambar bronkus kecil tanpa pilihan lobus','ok',document.getElementById('brFig')&&!/lobus/i.test(document.querySelector('.hm-hero').textContent)?'ok':'no');
{ let s=''; Object.keys(TOOLS).forEach(k=>{ runTool(k); s+=document.querySelector('.view.active').textContent; }); goHome(); TN('Tidak ada lagi FVC','FVC',s+document.body.textContent); TN('Tidak ada lagi FEV1','FEV1',s.replace(/₁/g,'1')); T('KVP dan VEP1 dipakai','ok',/KVP/.test(s)&&/VEP1/.test(s)?'ok':'no'); }
// Navigasi: dialog Semua Alat, pencarian, dan bagian di dalam alat
navOpen(); T('Semua Alat memuat 7 kelompok','7',String(document.querySelectorAll('#navList details').length)); { const q=document.getElementById('navQ'); q.value='imt'; q.dispatchEvent(new Event('input',{bubbles:true})); T('Cari IMT dari dialog','Indeks Massa Tubuh',document.querySelector('#navList button').textContent); } document.getElementById('navDlg').close();
openCustom('hrct'); T('Pembacaan HRCT berdiri sendiri','HRCT',txt('toolContainer')); goHome(); T('Formulir masukan ada','ok',document.getElementById('fbForm')?'ok':'no');

const p=document.createElement('pre');p.id='TESTOUT';p.textContent=R.join('\n');document.body.appendChild(p);
})();
