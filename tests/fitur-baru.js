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
T('Algoritma foto toraks ada','ok',ALGORITHMS.cxr&&Object.keys(ALGORITHMS.cxr.steps).length>=8?'ok':'no');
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
openGuide('whoPain'); setv('vasIn','8'); calcVas(); T('VAS 8 = nyeri berat','Nyeri berat',txt('vasOut')); setv('vasIn','2'); calcVas(); T('VAS 2 = nyeri ringan','Nyeri ringan',txt('vasOut'));
openGuide('hap'); setv('hapShock',true); calcHapRisk(); T('HAP syok septik = mortalitas tinggi + Langkah 4','Langkah 4',txt('hapOut')); T('HAP syok MRSA ada','risiko MRSA ada',txt('hapOut'));
setv('hapShock',false); calcHapRisk(); T('HAP tanpa risiko = monoterapi','Monoterapi',txt('hapOut'));
openGuide('tbHiv'); setv('irisW','50'); setv('irisInd','tx'); calcIris(); T('IRIS 50 kg = prednison 75 mg','Prednison 75 mg/hari',txt('irisOut'));
// Hemoptisis
T('Hemoptisis langkah 15 ada','ok',ALGORITHMS.hemoptisis.steps[15]?'ok':'no'); T('Hemoptisis langkah 16 ada','ok',ALGORITHMS.hemoptisis.steps[16]?'ok':'no');
const s14=ALGORITHMS.hemoptisis.steps[14]; T('Temuan CTA semua opsi valid','ok',(s14.options||[]).every(o=>o.end||ALGORITHMS.hemoptisis.steps[o.next])?'ok':'no');
// Staging
openView('tnm'); const tn=(t,n,m,h,d)=>{sel.t=t;sel.n=n;sel.m=m;setv('lungHistology',h||'adeno');setv('lungDriver',d||'unknown');setv('sclcExtent','unknown');renderTNM();return txt('tnmResult');};
let r=tn('T2a','N0','M0','adeno','none'); TN('Staging tanpa EGFR: kotak klasifikasi EGFR tersembunyi','Klasifikasi konvensional mutasi',r);
T('Staging: panel kegawatan onkologi ada','Kegawatan onkologi',r); TN('Staging: opsi Hemoptisis kanker di radioterapi dihapus','Hemoptisis akibat kanker paru',[...document.querySelectorAll('#tnmResult option')].map(o=>o.textContent).join('|'));
T('Staging: referensi onkologi terintegrasi','Penanda Hayati',r+' '+document.getElementById('tnmResult').textContent);
r=tn('T2a','N0','M1c','adeno','egfr'); T('Staging EGFR: kotak klasifikasi EGFR tampil','Klasifikasi konvensional',r);
setv('oncEmSel','svc'); document.getElementById('oncEmSel').dispatchEvent(new Event('change')); T('Kegawatan SVC memunculkan kerangka','vena kava',txt('oncEmBox').toLowerCase());
r=tn('T2a','N1','M1b','sclc'); T('SCLC M1 otomatis tahap luas','tahap luas',r.toLowerCase()); T('SCLC luas: lurbinektedin rumatan','lurbinektedin',r);
r=tn('T2a','N1','M0','sclc'); T('SCLC M0 otomatis tahap terbatas','tahap terbatas',r.toLowerCase()); T('SCLC terbatas: durvalumab konsolidasi','urvalumab',r);
T('Tool onkologi lama dihapus','ok',['sbrt','adjuvant','chemoref','lungcancerref','mutation'].every(k=>!TOOLS[k])?'ok':'no');
// Tema dan CTT
T('Tema default terang','light',document.documentElement.getAttribute('data-theme'));
T('Plate B dibalik horizontal','matrix(-1 0 0 1 400 0)',[...document.querySelectorAll('#cttXs g[transform]')].map(g=>g.getAttribute('transform')).join('|'));
}catch(e){R.push('FAIL | EXCEPTION | '+e.message+' '+(e.stack||'').split('\n')[1]);}
const p=document.createElement('pre');p.id='TESTOUT';p.textContent=R.join('\n');document.body.appendChild(p);
})();
