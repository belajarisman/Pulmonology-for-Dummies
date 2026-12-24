(function(){
const R=[];const txt=id=>{const e=document.getElementById(id);return e?e.innerText.replace(/\s+/g,' ').trim():'(none)';};
const setv=(id,v)=>{const e=document.getElementById(id); if(!e){R.push('MISSING '+id);return;} if(e.type==='checkbox') e.checked=!!v; else e.value=v;};
function T(name,expect,actual){R.push((actual.includes(expect)?'PASS':'FAIL')+' | '+name+' | expect: '+expect+' | got: '+actual.slice(0,230));}
function TN(name,notexp,actual){R.push((!actual.includes(notexp)?'PASS':'FAIL')+' | '+name+' | must NOT contain: '+notexp+' | got: '+actual.slice(0,200));}
try{
// ---- PE algorithm navigation
openAlgo('pe'); algoNext(2); const opts=[...document.querySelectorAll('.algo-opt-btn')].map(b=>b.innerText);
T('PE step2 option1','Ya, terdapat syok',opts[0]||''); T('PE step2 option2','Tidak, hemodinamik stabil',opts[1]||'');
algoChoose(1); T('PE stable -> pretest','probabilitas klinis pra-uji',txt('algoContainer'));
algoRestart(); algoNext(2); algoChoose(0); T('PE unstable -> high risk','kegagalan kardiopulmoner',txt('algoContainer'));
// PE classifier
openCustom('peCat');
const pe=(o)=>{['peAki','peUo','peAms','peCi','peMap'].forEach(i=>setv(i,false)); setv('peLact',''); setv('peSym','sym');setv('peSubseg','unknown');setv('peScore','unknown');setv('peRV','unknown');setv('peBio','unknown');setv('peHemo','normal');setv('peResp','none'); Object.entries(o).forEach(([k,v])=>setv(k,v)); calcPeCat(); return txt('peCatOut');};
T('PE shock (persistent hypotension + cardiogenic shock)','Kategori E1',pe({peHemo:'persist'}));
T('PE refractory/arrest','Kategori E2',pe({peHemo:'refract'}));
T('PE transient hypotension no hypoperfusion','Kategori D1',pe({peHemo:'transient'}));
T('PE normotensive shock (lactate 3.1)','Kategori D2',pe({peLact:'3.1'}));
T('PE normotensive + AKI','Kategori D2',pe({peAki:true}));
T('PE C3 (RV + troponin, high score)','Kategori C3',pe({peScore:'high',peRV:'yes',peBio:'yes'}));
T('PE C2','Kategori C2',pe({peScore:'high',peRV:'yes',peBio:'no'}));
T('PE C1','Kategori C1',pe({peScore:'high',peRV:'no',peBio:'no'}));
T('PE C with missing biomarker','Subkategori C1/C2/C3 belum',pe({peScore:'high',peRV:'no'}));
T('PE B2 low score','Kategori B2',pe({peScore:'low',peSubseg:'no'}));
T('PE A incidental','Kategori A',pe({peSym:'asym'}));
T('PE score unknown','Belum dapat diklasifikasi',pe({}));
T('PE C3 + O2 need -> C3R','Kategori C3R',pe({peScore:'high',peRV:'yes',peBio:'yes',peResp:'c'}));
T('PE lactate invalid','di luar rentang',pe({peLact:'55'}));
// ---- Pleural
openCustom('pleuralInf');
const pl=(o)=>{['plPus','plGram','plSept','plLoc','plThick','plFever'].forEach(i=>setv(i,false));['plPh','plGlu','plLdh'].forEach(i=>setv(i,''));setv('plVol','unknown');setv('plAccess','yes');Object.entries(o).forEach(([k,v])=>setv(k,v));calcPleural();return txt('plOut');};
T('Pleura pH 7.15','Risiko tinggi',pl({plPh:'7.15'})); T('Pleura pH 7.15 drain','Drain interkostal diindikasikan',pl({plPh:'7.15'}));
T('Pleura pH 7.25 LDH 1200','pertimbangkan drain',pl({plPh:'7.25',plLdh:'1200'}));
T('Pleura pH 7.30 glu 60 + septasi, LDH 500','beberapa fitur pendukung',pl({plPh:'7.30',plGlu:'60',plSept:true,plLdh:'500'}));
T('Pleura pH 7.45','Risiko rendah',pl({plPh:'7.45'}));
T('Pleura loculated only pH 7.30 LDH 400','Belum ada indikasi drain',pl({plPh:'7.30',plLdh:'400',plLoc:true}));
T('Pleura pH 7.10 not safely accessible','JANGAN pasang drain',pl({plPh:'7.10',plAccess:'no',plVol:'small'}));
T('Pleura pH 7.25 LDH unknown','Periksa LDH',pl({plPh:'7.25'}));
T('Pleura pH invalid 9','di luar rentang',pl({plPh:'9'}));
T('Pleura algo step 10 widget','Infeksi pleura (BTS 2023)',(openAlgo('efusi'),algoStack=[10],showAlgoStep(),txt('algoContainer')));
// ---- TNM
openView('tnm');
const tnm=(t,n,m,o)=>{sel.t=t;sel.n=n;sel.m=m;setv('lungHistology','adeno');setv('lungResect','resektabel');setv('lungOperability','fit');['iiiaBulky','iiiaInvasive','iiiaCrit','iiiaPneum'].forEach(i=>setv(i,false));setv('iiiaR0','unknown');setv('iiiaMM','unknown');if(o)Object.entries(o).forEach(([k,v])=>setv(k,v));renderTNM();return {stage:(stageOf(t,n,m)||{}).stage,res:txt('tnmResult'),wrap:document.getElementById('resectWrap')?.style.display,iiia:document.getElementById('iiiaParams')?.style.display};};
let r;
r=tnm('T1a','N0','M0'); T('TNM T1aN0M0','IA1',r.stage||'');
r=tnm('T1b','N0','M0'); T('TNM T1bN0M0','IA2',r.stage||'');
r=tnm('T1c','N0','M0'); T('TNM T1cN0M0','IA3',r.stage||'');
r=tnm('Tis','N0','M0'); R.push('INFO | Tis -> '+(r.stage||'none'));
r=tnm('T2a','N2a','M0',{iiiaR0:'yes',iiiaMM:'yes'}); T('IIIA single-station N2 stage','IIIA',r.stage||''); T('IIIA N2a params visible','block',r.iiia||''); T('IIIA N2a single station path','stasiun tunggal',r.res);
r=tnm('T1c','N2b','M0'); T('IIIA multistation stage','IIIA',r.stage||''); T('IIIA N2b no surgery','jalur bedah tidak diaktifkan',r.res); TN('IIIA N2b no potentially resectable','Potentially resectable',r.res);
r=tnm('T2a','N2a','M0',{iiiaBulky:true}); T('IIIA N2a bulky -> nonsurgical','N2 bulky',r.res);
r=tnm('T2a','N2b','M0'); T('IIIB stage','IIIB',r.stage||''); T('IIIB resect hidden','none',r.wrap||''); TN('IIIB no surgery path','Potentially resectable',r.res); T('IIIB note','jalur bedah tidak diaktifkan secara rutin',r.res);
r=tnm('T3','N3','M0'); T('IIIC stage','IIIC',r.stage||''); TN('IIIC no surgery','Potentially resectable',r.res);
r=tnm('T1a','N0','M1c1'); T('Stage IV','IVB',r.stage||'');
r=tnm('T2a','N2b','M0',{tnmMode:'pathologic',lungALK:'pos'}); T('pT2aN2b IIIB ALK adjuvant (NCCN 2027)','alektinib adjuvan',r.res);
r=tnm('T3','N2b','M0',{tnmMode:'pathologic'}); T('pT3N2b IIIB NCCN 2027 note','NCCN NSCLC v2.2027 memasukkan IIIB',r.res);
r=tnm('T4','N2a','M0',{tnmMode:'pathologic'}); T('pT4N2a IIIB adjuvant eligible','NCCN NSCLC v2.2027 memasukkan IIIB',r.res);
r=tnm('T2a','N3','M0',{tnmMode:'pathologic'}); TN('pT2N3 IIIB not adjuvant','memasukkan IIIB',r.res); T('Ref NCCN 2.2027','Version 2.2027',r.res);
setv('tnmMode','clinical');
// ---- Spirometry
openCustom('spirometry');
const sp=(o)=>{['spFevPre','spFvcPre','spFevPred','spFvcPred','spFevPost','spFvcPost','spZRatio','spZFev','spZFvc','spLlnRatio','spLlnFvc','spVc','spPefPre','spPefPost','spVcPct','spDlco'].forEach(i=>setv(i,''));Object.entries(o).forEach(([k,v])=>setv(k,v));calcSpirometry();return txt('spBox');};
T('Spiro obstruction LLN (z)','Gangguan ventilasi obstruktif',sp({spFevPre:1.8,spFvcPre:3.4,spZRatio:-2.4,spZFev:-2.8,spZFvc:-0.5}));
T('Spiro severity moderate','sedang (z −2,5 s.d. −4)',sp({spFevPre:1.8,spFvcPre:3.4,spZRatio:-2.4,spZFev:-2.8,spZFvc:-0.5}));
T('Spiro GOLD fixed ratio','memenuhi kriteria spirometri GOLD',sp({spFevPre:1.8,spFvcPre:3.4,spFevPost:1.9,spFvcPost:3.5,spFevPred:3.0,spZRatio:-2.4}));
T('Spiro restrictive pattern','kemungkinan restriksi',sp({spFevPre:2.0,spFvcPre:2.4,spZRatio:0.2,spZFvc:-2.3,spZFev:-2.0}));
T('Spiro mixed pattern','gangguan campuran',sp({spFevPre:1.2,spFvcPre:2.2,spZRatio:-2.1,spZFvc:-2.4,spZFev:-3.5}));
T('Spiro normal','dalam batas normal',sp({spFevPre:3.2,spFvcPre:4.0,spZRatio:-0.3,spZFvc:0.1,spZFev:-0.2}));
T('Spiro BDR positive','positif (>10%)',sp({spFevPre:2.0,spFvcPre:3.5,spFevPred:3.2,spFvcPred:4.0,spFevPost:2.4,spFvcPost:3.6,spZRatio:-1.9}));
T('Spiro BDR negative','negatif (≤10%)',sp({spFevPre:2.0,spFvcPre:3.5,spFevPred:3.2,spFvcPred:4.0,spFevPost:2.1,spFvcPost:3.55,spZRatio:-1.9}));
T('Spiro no LLN -> undetermined','belum dapat ditentukan',sp({spFevPre:2.0,spFvcPre:3.5}));
T('Spiro FEV1>FVC warning','VEP1 lebih besar dari KVP',sp({spFevPre:4.0,spFvcPre:3.0}));
// ---- Asthma
openCustom('asthmaSev');
const as=(o)=>{setv('asSpeak','sentences');setv('asCons','alert');['asRR','asHR','asSp','asPef'].forEach(i=>setv(i,''));['asAcc','asSilent','asCyan','asAna'].forEach(i=>setv(i,false));setv('asO2','air');Object.entries(o).forEach(([k,v])=>setv(k,v));calcAsthmaSev();return txt('asOut');};
T('Asthma mild (GINA fig 9)','Ringan',as({asRR:20,asHR:95,asSp:96,asPef:80}));
TN('Asthma mild no OCS phrase wrong','Sedang',as({asRR:20,asHR:95,asSp:96,asPef:80}));
T('Asthma moderate phrases','Sedang',as({asSpeak:'phrases',asRR:26,asHR:110,asSp:93,asPef:60}));
T('Asthma moderate ipratropium/OCS','prednisolon 40–50 mg',as({asSpeak:'phrases',asRR:26,asSp:93,asPef:60}));
T('Asthma severe SpO2<92','Berat atau mengancam jiwa',as({asRR:28,asSp:90}));
T('Asthma severe RR>30','Berat atau mengancam jiwa',as({asRR:32,asSp:95}));
T('Asthma severe PEF<50','Berat atau mengancam jiwa',as({asSp:95,asPef:45}));
T('Asthma acute life-threatening','Mengancam jiwa akut',as({asCons:'drowsy',asSp:88}));
T('Asthma silent chest ICU','Pindah ke ICU',as({asSilent:true,asSp:93}));
T('Asthma O2 target 92-95','92–95%',as({asSp:88,asRR:28}));
T('Asthma anaphylaxis epinephrine','epinefrin',as({asAna:true,asSp:95}));
T('Asthma incomplete data','Data belum lengkap',as({}));
TN('Asthma O2 sat on O2 not used for severe','Berat atau mengancam jiwa',as({asO2:'o2',asSp:90,asRR:22}));
openAlgo('asma'); algoStack=[4]; showAlgoStep(); T('Asthma poor response option','Memburuk atau tidak membaik',txt('algoContainer'));
algoStack=[10]; showAlgoStep(); T('Asthma ICU criteria','Kriteria ICU',txt('algoContainer'));
algoStack=[5]; showAlgoStep(); T('Asthma discharge criteria','rencana aksi asma tertulis',txt('algoContainer')); T('Asthma discharge follow-up','anak 2–5 hari',txt('algoContainer'));
algoStack=[2]; showAlgoStep(); T('Asthma 4 severity options','Mengancam jiwa akut',txt('algoContainer'));
algoStack=[13]; showAlgoStep(); T('Asthma moderate step','ipratropium 4 semprot',txt('algoContainer').toLowerCase());
// ---- COPD
openCustom('copdExac');
const cx=(o)=>{['cxVas','cxRR','cxHR','cxSp','cxDrop','cxCrp','cxFio2','cxPh','cxCo2','cxO2a','cxHco3'].forEach(i=>setv(i,''));['cxChronic','cxDistress','cxAms','cxArrest','cxNivFail'].forEach(i=>setv(i,false));setv('cxO2','air');setv('cxVent','');Object.entries(o).forEach(([k,v])=>setv(k,v));calcCopdExac();return txt('cxOut');};
T('COPD mild','Ringan',cx({cxVas:3,cxRR:20,cxHR:88,cxSp:94,cxDrop:2,cxCrp:5}));
T('COPD moderate','Sedang',cx({cxVas:6,cxRR:26,cxHR:100,cxSp:93,cxCrp:5}));
T('COPD severe (acidosis)','Berat',cx({cxVas:7,cxRR:28,cxHR:110,cxSp:88,cxCrp:30,cxPh:7.29,cxCo2:62,cxO2a:55}));
T('COPD acute hypercapnic RF','Asidosis respiratorik akut',cx({cxPh:7.29,cxCo2:62,cxHco3:26}));
T('COPD severe by PaO2<=60 (GOLD 2027)','Berat',cx({cxVas:6,cxRR:26,cxHR:100,cxSp:89,cxCrp:5,cxO2a:56,cxPh:7.40,cxCo2:40}));
T('COPD moderate PaO2 70-80 note','PaO2 70–80 mmHg',cx({cxVas:6,cxRR:26,cxHR:100,cxSp:93,cxCrp:5}));
TN('COPD old unverified warning removed','tidak ditemukan',cx({cxVas:6,cxRR:26,cxHR:100,cxSp:93,cxCrp:5}));
T('COPD mild without CRP','Ringan',cx({cxVas:3,cxRR:20,cxHR:88,cxSp:94,cxDrop:2}));
T('COPD hosp no RF','Tanpa gagal napas',cx({cxRR:22,cxHR:90,cxVent:'low',cxCo2:42,cxPh:7.40}));
T('COPD hosp RF','Gagal napas tanpa ancaman jiwa',cx({cxRR:28,cxHR:100,cxVent:'high',cxCo2:55,cxPh:7.36}));
T('COPD hosp ventilatory failure','Gagal ventilasi',cx({cxRR:30,cxVent:'fail',cxCo2:68,cxPh:7.22}));
T('COPD antibiotics 5 days','antibiotik total 5 hari',cx({cxVas:6,cxRR:26,cxHR:100,cxSp:93,cxCrp:5}));
TN('COPD PaO2<=60 on new O2 does not upgrade','Derajat berat',cx({cxVas:6,cxRR:26,cxHR:100,cxSp:93,cxCrp:5,cxO2:'o2',cxO2a:58,cxFio2:35}));
T('COPD NIV indication','Indikasi NIV',cx({cxPh:7.30,cxCo2:60}));
T('COPD IMV indication','Indikasi ventilasi invasif',cx({cxPh:7.18,cxCo2:85,cxNivFail:true}));
T('COPD on O2 caution','diukur dengan oksigen',cx({cxO2:'o2',cxSp:93,cxO2a:70,cxFio2:35}));
// ---- CAP
openCustom('psiport');
const cd=(o)=>{['cdT','cdHR','cdRR','cdBP','cdOx','cdPO','cdMS','cdComp','cdPath','cdHost','cdMDR','cdFlu','cdFung','cdDM','cdGI','cdOther'].forEach(i=>setv(i,false));setv('cdSet','out');setv('cdSpec','none');Object.entries(o).forEach(([k,v])=>setv(k,v));calcCapDur();return txt('cdOut');};
const stab={cdT:1,cdHR:1,cdRR:1,cdBP:1,cdOx:1,cdPO:1,cdMS:1};
T('CAP outpatient stable','minimal 3 hari',cd({...stab}));
T('CAP nonsevere inpatient','minimal 3 hari',cd({...stab,cdSet:'inns'}));
T('CAP nonsevere no steroid','jangan berikan kortikosteroid',cd({...stab,cdSet:'inns'}));
T('CAP severe stable','minimal 5 hari',cd({...stab,cdSet:'insev'}));
T('CAP not stable','Belum stabil klinis',cd({cdSet:'inns'}));
T('CAP severe steroid','dapat dipertimbangkan',cd({...stab,cdSet:'insev'}));
T('CAP severe with influenza','tidak otomatis',cd({...stab,cdSet:'insev',cdFlu:true}));
// ---- ARDS
openAlgo('ards'); algoStack=[8]; showAlgoStep();
const ar=(o)=>{ARDS_ITEMS.forEach(([k])=>setv('ard_'+k,'todo'));['ardPF','ardPplat','ardPeep','ardVt','ardCo2','ardPh','ardHrs'].forEach(i=>setv(i,''));Object.entries(o).forEach(([k,v])=>setv(k,v));calcArds();return txt('ardOut');};
T('ARDS prone only not refractory','Belum dapat disebut refrakter',ar({ard_prone:'done',ardPF:90}));
T('ARDS NMB only','Belum dapat disebut refrakter',ar({ard_nmb:'done',ardPF:90}));
T('ARDS steroid only','Belum dapat disebut refrakter',ar({ard_ster:'done',ardPF:90}));
const all={};ARDS_ITEMS.forEach(([k])=>all['ard_'+k]='done');
T('ARDS all done refractory','hipoksemia refrakter',ar({...all,ardPF:70,ardHrs:8}));
T('ARDS ECMO candidate','EOLIA',ar({...all,ardPF:70,ardHrs:8}));
T('ARDS combination w/ CI','hipoksemia refrakter',ar({...all,ard_nmb:'ci',ard_ster:'na',ardPF:100}));
T('ARDS mild PF 250','tidak tergolong hipoksemia refrakter',ar({ardPF:250}));
T('ARDS driving pressure','Driving pressure 16',ar({ardPF:120,ardPplat:28,ardPeep:12,ardVt:420}));
algoStack=[9]; showAlgoStep(); T('ARDS prone step goes to reassess not all-three','Lanjutkan',txt('algoContainer'));
algoNext(10); TN('ARDS reassess no all-three claim','Meskipun pronasi + NMB + steroid',txt('algoContainer'));
// GOLD
openCustom('gold'); setv('goldExac','one'); calcGOLD(); T('GOLD 2027 one moderate exac = E','Grup E',txt('goldTotalBox')); TN('GOLD no validation flag','Perlu validasi',txt('goldTotalBox'));
setv('goldExac','low'); setv('goldMmrc','0'); setv('goldCat',''); calcGOLD(); T('GOLD A LAMA','LAMA untuk semua',txt('goldTotalBox'));
}catch(e){R.push('ERROR '+e.stack);}
const pre=document.createElement('pre');pre.id='TESTOUT';pre.textContent=R.join('\n');document.body.appendChild(pre);
})();
