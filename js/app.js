// Logika aplikasi. Data klinis dimuat dari folder data/ oleh js/boot.js.
// ---------- Navigation ----------
const headers = {
  home: ['Pulmonology for Dummies','Kalkulator & algoritma klinis'],
  tnm: ['Staging Kanker Paru','TNM IASLC edisi 9'],
  ctt: ['Tutorial Selang Dada','Animasi anatomis WSD · BTS 2023'],
  spiro: ['Tutorial Spirometri','Animasi posisi, napas, dan kurva · ATS/ERS 2019'],
  bronko: ['Tutorial Bronkoskopi','Penelusuran segmen bronkus · OSCE'],
  usg: ['Tutorial USG Toraks','Mode B dan mode M · ERS 2021']
};
function openView(id){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-'+id).classList.add('active');
  document.getElementById('headerTitle').textContent = headers[id][0];
  document.getElementById('headerSub').textContent = headers[id][1];
  document.getElementById('backBtn').classList.add('show');
  window.scrollTo(0,0);
}
function goHome(){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-home').classList.add('active');
  document.getElementById('headerTitle').textContent = headers.home[0];
  document.getElementById('headerSub').textContent = headers.home[1];
  document.getElementById('backBtn').classList.remove('show');
  try{ history.replaceState({pfd:true,route:'home',scrollY:0},'',location.pathname+location.search); }catch(e){}
  window.scrollTo(0,0);
}

// ---------- TNM Staging (IASLC edisi 9, berlaku 1 Jan 2025) ----------
const T_OPTIONS = PFD_DATA["onkologi"].T_OPTIONS;
const N_OPTIONS = PFD_DATA["onkologi"].N_OPTIONS;
const M_OPTIONS = PFD_DATA["onkologi"].M_OPTIONS;

const TNM_INFO = PFD_DATA["onkologi"].TNM_INFO;

let sel = { t:null, n:null, m:null };

function buildSeg(containerId, options, key){
  const el = document.getElementById(containerId);
  el.innerHTML = options.map(o=>`<button type="button" class="seg-btn" data-v="${o}" aria-pressed="false" onclick="pick('${key}','${o}')">${o}${T_CM[o]?`<small>${T_CM[o]} cm</small>`:''}</button>`).join('');
}
const T_CM={T1a:'≤1',T1b:'>1–≤2',T1c:'>2–≤3',T2a:'>3–≤4',T2b:'>4–≤5',T3:'>5–≤7',T4:'>7'};
// Batas atas selalu termasuk kategori yang lebih rendah (TNM-9): tepat 4 cm = T2a, 4,1 cm = T2b
const tOfSize=cm=>!(cm>0)?null:cm<=1?'T1a':cm<=2?'T1b':cm<=3?'T1c':cm<=4?'T2a':cm<=5?'T2b':cm<=7?'T3':'T4';
const T_RANK=['T1a','T1b','T1c','T2a','T2b','T3','T4'];
function tFromSize(){
  const v=parseFloat(document.getElementById('tSize').value), k=tOfSize(v), note=document.getElementById('tSizeNote');
  if(!k){ note.textContent=''; renderTNM(); return; }
  const keep=window._tHand&&T_RANK.indexOf(sel.t)>T_RANK.indexOf(k); // T lebih tinggi karena invasi atau nodul terpisah tidak diturunkan oleh ukuran
  if(!keep){ pick('t',k); window._tHand=false; } else renderTNM();
  tSizeNote();
}
function tSizeNote(){
  const v=parseFloat(document.getElementById('tSize').value), k=tOfSize(v), note=document.getElementById('tSizeNote'); if(!note) return;
  const a=T_RANK.indexOf(sel.t), b=T_RANK.indexOf(k);
  note.textContent=!k||a<0?'':a>b?`Menurut ukuran saja ${k}; ${sel.t} dipertahankan karena invasi atau nodul terpisah.`:a<b?`Ukuran ${String(v).replace('.',',')} cm minimal ${k}; periksa kembali pilihan ${sel.t}.`:`${String(v).replace('.',',')} cm = ${k}${v===4?' (sudah memenuhi batas ≥4 cm untuk terapi perioperatif NCCN)':''}.`;
}
buildSeg('tGroup', T_OPTIONS, 't');
document.getElementById('tGroup').addEventListener('click',()=>{ window._tHand=true; tSizeNote(); });
buildSeg('nGroup', N_OPTIONS, 'n');
buildSeg('mGroup', M_OPTIONS, 'm');

function pick(key, val){
  sel[key] = val;
  const groupId = key==='t' ? 'tGroup' : key==='n' ? 'nGroup' : 'mGroup';
  document.querySelectorAll('#'+groupId+' .seg-btn').forEach(b=>{
    b.classList.toggle('selected', b.dataset.v === val); b.setAttribute('aria-pressed', b.dataset.v === val);
  });
  document.getElementById(key+'Code').textContent=val; document.getElementById(key+'Desc').innerHTML=TNM_INFO[val];
  const chosen=[sel.t,sel.n,sel.m].filter(Boolean).map(v=>`<b>${v}</b>: ${TNM_INFO[v]}`).join('<br>');
  document.getElementById('tnmSelectionInfo').innerHTML = chosen || 'Pilih kategori untuk melihat definisi singkat.';
  renderTNM();
}

function togglePathTNM(){
  renderTNM();
}

function stageOf(t,n,m){
  if(!t||!n||!m) return null;
  if(m==='M1c1'||m==='M1c2') return {stage:'IVB',tier:'late'};
  if(m==='M1a'||m==='M1b') return {stage:'IVA',tier:'late'};
  if(t==='TX'&&n==='N0') return {stage:'Okult',tier:'early'};
  if(t==='TX'||t==='T0') return null; // TNM-9 tidak memberi stage untuk TX/T0 dengan N+ M0
  const t1=['T1mi','T1a','T1b','T1c'].includes(t), t2a=t==='T2a', t2b=t==='T2b', t2=t2a||t2b;
  if(t==='Tis') return n==='N0'?{stage:'0',tier:'early'}:null; // karsinoma in situ hanya sah dengan N0 M0
  if(t==='T1a'||t==='T1mi') { if(n==='N0') return {stage:'IA1',tier:'early'}; }
  if(t==='T1b') { if(n==='N0') return {stage:'IA2',tier:'early'}; }
  if(t==='T1c') { if(n==='N0') return {stage:'IA3',tier:'early'}; }
  if(t1 && n==='N1') return {stage:'IIA',tier:'early'};
  if(t1 && n==='N2a') return {stage:'IIB',tier:'mid'};
  if(t1 && n==='N2b') return {stage:'IIIA',tier:'mid'};
  if(t1 && n==='N3') return {stage:'IIIB',tier:'late'};
  if(t2a && n==='N0') return {stage:'IB',tier:'early'};
  if(t2b && n==='N0') return {stage:'IIA',tier:'early'};
  if(t2 && n==='N1') return {stage:'IIB',tier:'mid'};
  if(t2a && n==='N2a') return {stage:'IIIA',tier:'mid'};
  if(t2a && n==='N2b') return {stage:'IIIB',tier:'late'};
  if(t2b && n==='N2a') return {stage:'IIIA',tier:'mid'};
  if(t2b && n==='N2b') return {stage:'IIIB',tier:'late'};
  if(t2 && n==='N3') return {stage:'IIIB',tier:'late'};
  if(t==='T3'&&n==='N0') return {stage:'IIB',tier:'mid'};
  if(t==='T3'&&n==='N1') return {stage:'IIIA',tier:'mid'};
  if(t==='T3'&&n==='N2a') return {stage:'IIIA',tier:'mid'};
  if(t==='T3'&&n==='N2b') return {stage:'IIIB',tier:'late'};
  if(t==='T3'&&n==='N3') return {stage:'IIIC',tier:'late'};
  if(t==='T4'&&(n==='N0'||n==='N1')) return {stage:'IIIA',tier:'mid'};
  if(t==='T4'&&(n==='N2a'||n==='N2b')) return {stage:'IIIB',tier:'late'};
  if(t==='T4'&&n==='N3') return {stage:'IIIC',tier:'late'};
  return null;
}

// Fase alur NCCN; tiap fase hanya tampil bila ada butir yang berlaku untuk stage dan kondisi pasien
const NCCN_PHASE=[['eval','Evaluasi sebelum terapi'],['awal','Terapi awal'],['lanjut','Setelah terapi awal'],['pantau','Surveilans dan evaluasi respons'],['prog','Bila progresi atau kambuh']];
const N_BIO='EGFR, KRAS, ALK, ROS1, BRAF, NTRK1/2/3, MET ekson 14, RET, HER2, dan NRG1';
const chemoNeo=sq=>sq?'sisplatin + gemsitabin atau dosetaksel; bila tidak layak sisplatin, karboplatin + paklitaksel atau gemsitabin':'sisplatin + pemetreksat; bila tidak layak sisplatin, karboplatin + pemetreksat atau paklitaksel';
const chemoCrt=sq=>sq?'karboplatin + paklitaksel atau sisplatin + etoposid':'karboplatin atau sisplatin + pemetreksat, karboplatin + paklitaksel, atau sisplatin + etoposid';

function sclcPlan(c){
  const {stage,mode,resect,ps,op,t,n,extent}=c, P={eval:[],awal:[],lanjut:[],pantau:[],prog:[]}, regimens=[], post=mode==='pathologic'||mode==='yp';
  const early=/^T[12]/.test(t||'')&&n==='N0'&&extent==='limited', fit=resect==='resektabel'&&op==='fit';
  if(!post){
    P.eval.push('CT toraks–abdomen–pelvis kontras, MRI otak kontras (CT kontras bila MRI tidak dapat dilakukan), dan FDG-PET/CT bila tahap terbatas. Kerjakan paralel dan jangan menunda terapi lebih dari sekitar 1 minggu.');
    P.eval.push('Penanda hayati tidak rutin; pertimbangkan pada bukan perokok atau perokok ringan, tahap luas atau relaps, dan dilema diagnosis.');
  }
  if(early) P.eval.push('<b>T1–2 N0 M0:</b> staging patologis mediastinum (EBUS atau mediastinoskopi) sebelum memutuskan operasi.');
  if(extent==='limited'){
    if(early&&post) P.lanjut.push('<b>Patologi pascabedah:</b> R0 N0, kemoterapi adjuvan 4 siklus; N1, kemoterapi adjuvan ± radioterapi mediastinum; N2, kemoterapi dan radioterapi mediastinum; R1/R2, kemoradiasi konkuren.');
    else if(early&&fit) P.awal.push('<b>Mediastinum negatif dan operabel:</b> lobektomi dengan diseksi atau sampling KGB mediastinum, lalu kemoterapi adjuvan.');
    else if(early) P.awal.push('<b>Tidak dioperasi:</b> SABR ke tumor primer lalu terapi sistemik, atau kemoradiasi konkuren.');
    if(!early||!fit&&!post) P.awal.push('<b>Tahap terbatas:</b> platinum + etoposid 4 siklus dengan radioterapi toraks konkuren sejak siklus 1–2 (kategori 1, PS 0–2): 45 Gy dua kali sehari dalam 3 minggu, atau 66–70 Gy sekali sehari. G-CSF tidak dianjurkan selama kemoradiasi konkuren.');
    if(!post) P.lanjut.push('<b>Tanpa progresi setelah kemoradiasi konkuren:</b> durvalumab 1500 mg tiap 28 hari hingga 24 bulan (kategori 1).');
    P.lanjut.push('<b>Radiasi kranial profilaksis (PCI) 25 Gy/10 fraksi atau surveilans MRI otak:</b> putuskan bersama pasien; hindari PCI pada PS buruk atau gangguan kognitif. Bila dipilih, PCI diberikan sebelum durvalumab.');
    regimens.push('cis_etop','sclc_cis60_etop','carbo_etop','sclc_cis25_etop','sclc_durva_consol');
    P.pantau.push('CT setelah seluruh kemoradiasi konkuren selesai; bila terapi sistemik saja atau sekuensial, CT tiap 2 siklus.');
  } else {
    if(c.ici==='no') P.awal.push('<b>Tahap luas, kontraindikasi ICI:</b> karboplatin atau sisplatin + etoposid 4–6 siklus tanpa ICI.');
    else P.awal.push('<b>Tahap luas:</b> karboplatin AUC 5 + etoposid + atezolizumab, atau karboplatin/sisplatin + etoposid + durvalumab, tiap 21 hari 4 siklus.');
    P.awal.push('<b>Metastasis otak:</b> bergejala, radioterapi otak dahulu; tanpa gejala, terapi sistemik boleh didahulukan dengan MRI otak tiap 2 siklus.');
    if(c.ici!=='no') P.lanjut.push('<b>Respons atau penyakit stabil setelah 4 siklus:</b> pemeliharaan atezolizumab atau durvalumab sampai progresi. Lurbinektedin 3,2 mg/m² + atezolizumab dapat dipilih setelah induksi dengan atezolizumab pada ECOG 0–1 tanpa riwayat metastasis otak.');
    P.lanjut.push('<b>Respons baik dengan sisa penyakit toraks:</b> pertimbangkan radioterapi toraks konsolidasi (mis. 30 Gy/10 fraksi) dan PCI atau surveilans MRI otak.');
    P.pantau.push('CT tiap 2–3 siklus selama terapi awal.');
    regimens.push(...(c.ici==='no'?['carbo_etop','cis_etop']:['sclc_carbo_etop_atezo','sclc_carbo_etop_durva','sclc_cis_etop_durva','carbo_etop','cis_etop','sclc_lurbi_atezo']));
  }
  P.pantau.push('Setelah terapi selesai: CT tiap 2–6 bulan, lebih sering pada 2 tahun pertama. MRI otak tiap 3–4 bulan pada tahun pertama dan tiap 6 bulan pada tahun kedua, dengan atau tanpa PCI. FDG-PET/CT tidak rutin.');
  P.prog.push(...nextLine({sclc:true,ps,ici:extent==='extensive'&&c.ici!=='no'?'yes':'no',pat:'',free:''}).list);
  return {phases:P,regimens,ref:'NCCN Guidelines Small Cell Lung Cancer Version 1.2027 (1 Juli 2026), SCL-1 sampai SCL-8 dan SCL-E.<sup>1</sup>'};
}

function nsclcPlan(c){
  const {stage,hist,mode,resect,driver,pdl1,margin,highRisk,intent,op,t,n,m,size,ge4,alk,od}=c, ps=parseInt(c.ps)||0;
  const P={eval:[],awal:[],lanjut:[],pantau:[],prog:[]}, reg=[];
  const sq=hist==='squamous', sub=egfrSubNorm(), egfrC=driver==='egfr'&&['del19','l858r'].includes(sub), noDrv=driver!=='egfr'&&alk!=='pos', noICI=!noDrv||c.ici==='no';
  const post=mode==='pathologic'||mode==='yp', IA=/^IA/.test(stage), II=['IIA','IIB'].includes(stage), III=/^III/.test(stage), IV=/^IV/.test(stage), N0=n==='N0';
  const canOp=resect==='resektabel'&&op==='fit', rsn=stage==='IIIA'?iiiaReasons(n):[], big=ge4||/^N[12]/.test(n||'');
  const crt=`Kemoradiasi konkuren definitif 60–70 Gy (2 Gy per fraksi) dengan ${chemoCrt(sq)}; sekuensial bila tidak sanggup konkuren.`;
  const consol=()=>{ P.lanjut.push(egfrC?'<b>Tanpa progresi setelah kemoradiasi:</b> osimertinib 80 mg per hari sampai progresi (EGFR ekson 19 delesi/L858R; kategori 1 pada stage III).':c.ici==='no'?'<b>Tanpa progresi setelah kemoradiasi:</b> observasi, karena ICI dikontraindikasikan.':`<b>Tanpa progresi setelah kemoradiasi konkuren, PS 0–1:</b> durvalumab konsolidasi hingga 12 bulan (kategori ${II?'2A pada stage II':'1 pada stage III'}).${driver==='unknown'&&!sq?' Periksa EGFR lebih dahulu, karena EGFR ekson 19 delesi/L858R mendapat osimertinib.':''}`);
    reg.push(...(sq?['carbo_pac','cis_etop']:['carbo_pem','cis75_pem','cis_pem','carbo_pac','cis_etop'])); };
  // evaluasi
  if(mode==='yc') P.eval.push('Restaging setelah terapi praoperatif: CT kontras ± FDG-PET/CT untuk menyingkirkan progresi sebelum operasi.');
  else if(!post&&stage!=='0') P.eval.push(IA?'Uji faal paru, bronkoskopi, dan FDG-PET/CT. Evaluasi patologis KGB mediastinum dipertimbangkan, terutama pada tumor sentral.':stage==='IB'?'Uji faal paru, bronkoskopi, FDG-PET/CT, dan evaluasi patologis KGB mediastinum; MRI otak opsional.':II||stage==='IIIA'?'Uji faal paru, bronkoskopi, FDG-PET/CT, MRI otak kontras, dan evaluasi patologis KGB mediastinum (EBUS/EUS atau mediastinoskopi).':III?'Uji faal paru, FDG-PET/CT, MRI otak kontras, dan konfirmasi patologis KGB N2/N3 (mediastinoskopi, EBUS/EUS, torakoskopi, atau biopsi supraklavikula).':'FDG-PET/CT dan MRI otak kontras; konfirmasi satu lokasi metastasis secara patologis bila memungkinkan.');
  if(m==='M1a') P.eval.push('Efusi pleura atau perikardium: torakosentesis atau perikardiosentesis; torakoskopi bila sitologi tidak konklusif. Efusi ganas berarti M1a.');
  if(BIO_STAGES.includes(stage)) P.eval.push(IV?(sq?`<b>Penanda hayati pada karsinoma sel skuamosa:</b> PD-L1 dianjurkan. EGFR, ALK, dan gen lain dapat <b>dipertimbangkan</b>, tidak wajib; dianjurkan bila terdapat komponen adenokarsinoma.`:`<b>Penanda hayati:</b> dianjurkan panel luas (${N_BIO}) dan PD-L1 sebelum terapi lini pertama.`):
    `<b>Penanda hayati:</b> EGFR, ALK, RET, dan PD-L1 dari jaringan bila terapi perioperatif atau konsolidasi direncanakan.${sq?' Pada stage IB–III, NCCN tidak membedakan histologi; pada karsinoma sel skuamosa kemungkinan positifnya lebih rendah.':''}`);
  // terapi awal
  if(stage==='0') P.awal.push('<b>Tis N0 M0 (karsinoma in situ):</b> adenokarsinoma in situ ditangani dengan reseksi sublobar yang bersifat kuratif; karsinoma skuamosa in situ sentral dapat direseksi atau diterapi endobronkus. Tidak ada indikasi terapi adjuvan.');
  else if(!post&&!IV){
    if(t==='T1mi') P.awal.push('<b>T1mi:</b> komponen invasif ≤5 mm; reseksi sublobar umumnya memadai.');
    const surg=IA||stage==='IB'||II||(stage==='IIIA'&&!rsn.length);
    if(stage==='IIIB'||stage==='IIIC') P.awal.push(`<b>Stage ${stage}:</b> jalur bedah tidak diaktifkan secara rutin. ${crt}`);
    else if(rsn.length) P.awal.push(`<b>IIIA dengan ${rsn.join(', ')}:</b> jalur bedah tidak diaktifkan. ${crt}`);
    else if(resect!=='resektabel') P.awal.push(N0&&!III?RT_TEXT.early:`<b>Tidak resektabel:</b> ${crt}`);
    else if(op==='unfit') P.awal.push(N0&&!III?RT_TEXT.early:`<b>Tidak layak operasi:</b> ${crt}`);
    else if(op==='uncertain') P.awal.push('<b>Operabilitas belum pasti:</b> lengkapi uji faal paru, DLCO, uji latih, dan penilaian risiko jantung sebelum memilih operasi atau '+(N0&&!III?'SABR.':'kemoradiasi definitif.'));
    if(surg&&canOp){
      if(/^T1(mi|a|b)$/.test(t)&&N0) P.awal.push('<b>Operasi:</b> reseksi anatomi dengan evaluasi KGB. Reseksi sublobar sangat dipertimbangkan pada tumor perifer T1a–b N0 (≤2 cm) dengan batas sayatan ≥2 cm atau minimal sebesar nodul.');
      else if(IA||stage==='IB') P.awal.push('<b>Operasi:</b> reseksi anatomi, umumnya lobektomi, dengan evaluasi minimal satu stasiun N1 dan tiga stasiun N2.');
      if(II||stage==='IIIA'||big){
        const neo=egfrC?'osimertinib ± platinum + pemetreksat sebelum operasi; ICI tidak diberikan (tanpa imunoterapi).':noICI?`kemoterapi platinum tanpa imunoterapi: ${chemoNeo(sq)}.`:!big?`tumor <4 cm dan N0, sehingga bila diberikan cukup kemoterapi platinum: ${chemoNeo(sq)}.`:'nivolumab + kemoterapi platinum, pembrolizumab + kemoterapi berbasis sisplatin, atau durvalumab + kemoterapi platinum, lalu ICI yang sama setelah operasi (kategori 1). Pastikan EGFR dan ALK negatif.';
        if(size===4&&N0) P.awal.push('<b>Ukuran tepat 4 cm:</b> tetap T2a (stage IB), tetapi sudah memenuhi batas ≥4 cm NCCN untuk terapi perioperatif dengan ICI.');
        P.awal.push(`<b>Berpotensi resektabel, terapi neoadjuvan/perioperatif:</b> ${neo}${driver==='unknown'&&!sq?' <b>EGFR/ALK belum diketahui:</b> periksa sebelum memilih regimen dengan ICI.':''}`);
        if(/^N2/.test(n)) P.awal.push(`<b>${II?'IIB dengan N2a (T1N2a)':'N2a, stasiun tunggal'}:</b> operasi hanya setelah terapi sistemik, pada pasien bugar dengan N2 stasiun tunggal, tidak bulky (<3 cm), dan cukup lobektomi.`);
        else P.awal.push('<b>Alternatif:</b> operasi langsung, lalu terapi sistemik adjuvan sesuai pTNM dan penanda hayati.');
        reg.push(...(sq?['cis_gem','carbo_pac']:['cis75_pem','cis_pem','carbo_pem','carbo_pac']));
      }
      if(/^T[34]/.test(t)&&/^N[01]$/.test(n)) P.awal.push('<b>Tumor sulkus superior:</b> MRI vertebra dan pintu toraks, kemoradiasi konkuren praoperatif, lalu operasi. Invasi dinding dada, jalan napas proksimal, atau mediastinum: operasi diutamakan; alternatifnya terapi sistemik atau kemoradiasi praoperatif.');
      P.lanjut.push('Setelah operasi, pilih pTNM atau ypTNM pada "Jenis penilaian stage" untuk melihat terapi adjuvan.');
    }
    if(stage==='IIIA'){
      if((document.getElementById('iiiaR0')?.value||'unknown')==='unknown'&&!rsn.length) P.eval.push('<b>IIIA:</b> kemungkinan reseksi R0 belum dinilai; putuskan bersama tim multidisiplin sebelum memilih jalur bedah.');
      if(document.getElementById('iiiaPneum')?.checked) P.awal.push('Bila butuh pneumonektomi setelah terapi induksi, risiko mortalitas lebih tinggi; pertimbangkan kemoradiasi definitif.');
      if(ps>=2) P.awal.push('PS ≥2: toleransi terapi multimodal terbatas; pertimbangkan kemoradiasi sekuensial.');
    }
    if(['IIIB','IIIC'].includes(stage)||rsn.length||((III||II)&&!N0&&!canOp&&op!=='uncertain')||(III&&!canOp&&op!=='uncertain')) consol();
  }
  // pascareseksi
  if(post&&!IV&&stage!=='0'){
    const adjOK=adjEligible(stage,t,n), must=stage==='IIB'||III&&adjOK, pre=mode==='yp';
    if(margin==='r0'){
      if(IA) P.lanjut.push('<b>R0 pada stage IA:</b> observasi, tanpa terapi adjuvan.');
      else if(pre) P.lanjut.push('<b>R0 setelah terapi neoadjuvan:</b> kemoterapi adjuvan tidak diulang bila sudah diberikan sebelum operasi.');
      else if(must) P.lanjut.push(`<b>R0:</b> kemoterapi adjuvan dianjurkan: ${chemoNeo(sq)}.`);
      else if(adjOK) P.lanjut.push(highRisk==='yes'?`<b>R0 dengan faktor risiko tinggi:</b> kemoterapi adjuvan dianjurkan: ${chemoNeo(sq)}.`:'<b>R0 tanpa faktor risiko tinggi:</b> kemoterapi adjuvan tidak rutin. Faktor risiko tinggi: diferensiasi buruk, invasi vaskular, reseksi baji, invasi pleura viseral, atau Nx.');
      if(!pre&&(must||highRisk==='yes'&&adjOK)) reg.push(...(sq?['cis_gem','carbo_pac']:['cis75_pem','cis_pem','carbo_pem']));
      if(/^N2/.test(n)) P.lanjut.push('<b>N2 risiko tinggi</b> (ekstensi ekstrakapsular, multistasiun, atau sampling KGB tidak memadai): pertimbangkan radioterapi pascabedah 50–54 Gy setelah kemoterapi; tidak dianjurkan pada pN0–1 R0.');
    } else {
      const R=margin.toUpperCase();
      P.lanjut.push(`<b>Margin ${R}:</b> ${IA?'re-reseksi (diutamakan) atau radioterapi.':N0&&['IB','IIA'].includes(stage)?'re-reseksi (diutamakan) ± kemoterapi, atau radioterapi ± kemoterapi.':margin==='r1'?'re-reseksi lalu kemoterapi, atau kemoradiasi sekuensial maupun konkuren.':'re-reseksi lalu kemoterapi, atau kemoradiasi konkuren.'}`);
      if(!IA) reg.push(...(sq?['carbo_pac','cis_etop']:['carbo_pem','cis75_pem','carbo_pac']));
    }
    if(stage==='IIIB'&&adjOK) P.lanjut.push('NCCN NSCLC v2.2027 memasukkan IIIB (T2–T3 N2b; T4 N2) ke kriteria terapi adjuvan. IIIB dengan N3 tidak termasuk.');
    if(adjOK&&egfrC) P.lanjut.push('<b>EGFR ekson 19 delesi/L858R:</b> osimertinib adjuvan 80 mg per hari hingga 3 tahun, setelah kemoterapi adjuvan atau bila tidak layak platinum (kategori 1); juga setelah osimertinib neoadjuvan. ICI adjuvan tidak dianjurkan.');
    if(adjOK&&alk==='pos') P.lanjut.push(big?'<b>ALK positif, tumor ≥4 cm atau N positif:</b> alektinib adjuvan 600 mg dua kali sehari selama 2 tahun (kategori 1); alternatif ensartinib setelah kemoterapi adjuvan.':'<b>ALK positif, tumor <4 cm dan N0:</b> belum memenuhi kriteria alektinib adjuvan (≥4 cm atau N positif); ensartinib dapat dipertimbangkan setelah kemoterapi adjuvan.');
    if(adjOK&&od==='ret'&&stage!=='IIIB') P.lanjut.push('<b>RET fusi:</b> selperkatinib adjuvan pada stage IB–IIIA (kategori 1).');
    if(adjOK&&noDrv&&od!=='ret'&&c.ici!=='no'&&big) P.lanjut.push(pre?'<b>Tanpa EGFR/ALK:</b> lanjutkan ICI yang sama dengan neoadjuvan (pembrolizumab hingga 39 minggu, durvalumab, atau nivolumab).':`<b>Tanpa EGFR/ALK, ≥4 cm atau N positif:</b> setelah kemoterapi adjuvan, ${pdl1==='zero'?'pembrolizumab hingga 1 tahun dapat dibahas, tetapi manfaat pada PD-L1 <1% belum jelas.':pdl1==='unknown'?'periksa PD-L1: atezolizumab bila ≥1%, atau pembrolizumab hingga 1 tahun.':'atezolizumab atau pembrolizumab hingga 1 tahun (kategori 1).'}${driver==='unknown'?' Pastikan EGFR dan ALK negatif.':''}`);
  }
  // stage IV
  if(IV){
    if(m==='M1b') P.awal.push('<b>Metastasis terbatas (umumnya ≤3–5 lokasi), PS 0–2:</b> terapi lokal definitif pada tumor primer dan metastasis (operasi, SABR, atau radioterapi) bersama terapi sistemik setelah restaging.');
    P.awal.push('<b>Metastasis otak:</b> SRS lebih diutamakan pada jumlah terbatas; WBRT 30 Gy/10 fraksi pada penyakit difus. Nyeri tulang: 8 Gy/1, 20 Gy/5, atau 30 Gy/10 fraksi.');
    const drv=driver==='egfr'?{del19:'EGFR ekson 19 delesi/L858R',l858r:'EGFR ekson 19 delesi/L858R'}[sub]||'EGFR':'';
    if(driver==='egfr') P.awal.push(sub==='ex20'?'<b>EGFR ekson 20 insersi:</b> amivantamab + karboplatin + pemetreksat (kategori 1, nonskuamosa).':egfrC?'<b>'+drv+':</b> osimertinib, osimertinib + platinum + pemetreksat (nonskuamosa), atau lazertinib + amivantamab (kategori 1).':sub==='rare'?'<b>EGFR G719X, L861Q, S768I:</b> afatinib atau osimertinib; alternatif erlotinib, gefitinib, atau lazertinib + amivantamab.':sub==='t790m'?'<b>EGFR T790M setelah TKI generasi 1–2:</b> osimertinib 80 mg per hari.':EGFR_SUB_TX[document.getElementById('lungDriverDetail')?.value]||'');
    else if(alk==='pos') P.awal.push('<b>ALK positif:</b> alektinib 2 × 600 mg, brigatinib 90 mg per hari selama 7 hari lalu 180 mg, lorlatinib 100 mg per hari, atau ensartinib. Seritinib dan krizotinib hanya pada kondisi tertentu.');
    else if(OTHER_DRIVER_TX[od]) P.awal.push(OTHER_DRIVER_TX[od]);
    const late=od==='kras'||od==='nrg1', chemoOnly=sq?'karboplatin + paklitaksel, atau sisplatin + gemsitabin':'karboplatin atau sisplatin + pemetreksat, ± bevasizumab bila tidak ada hemoptisis baru';
    if(noDrv&&(od==='none'||late)){
      if(ps>=3) P.awal.push(`<b>PS ${ps}:</b> perawatan paliatif terbaik.${ps===3&&c.ici!=='no'?' Atezolizumab tunggal dapat dipertimbangkan pada PS 3.':''}`);
      else {
        if(driver==='unknown'&&!sq) P.awal.push('<b>Hasil panel belum ada:</b> tunggu bila klinis memungkinkan. Bila harus segera mulai, beri kemoterapi platinum dan tunda ICI satu siklus.');
        const io=sq?'karboplatin + paklitaksel atau nab-paklitaksel + pembrolizumab, atau platinum + paklitaksel + cemiplimab':'karboplatin atau sisplatin + pemetreksat + pembrolizumab atau cemiplimab';
        P.awal.push(c.ici==='no'?`<b>Kontraindikasi ICI:</b> ${chemoOnly}.`:pdl1==='high'?`<b>Tanpa driver, PD-L1 ≥50%:</b> pembrolizumab, atezolizumab, atau cemiplimab tunggal (kategori 1). Kemoimunoterapi diutamakan bila beban penyakit tinggi: ${io}.`:`<b>Tanpa driver, ${pdl1==='mid'?'PD-L1 1–49%':pdl1==='zero'?'PD-L1 <1%':'PD-L1 belum diketahui'}:</b> kemoimunoterapi: ${io}.${pdl1==='mid'?' Pembrolizumab tunggal hanya bila tidak sanggup kombinasi (kategori 2B).':''}`);
      }
    }
    reg.push(...(sq?['carbo_pac','cis_gem']:['carbo_pem','cis75_pem','cis_pem','carbo_pac']));
    P.lanjut.push(!noDrv||od!=='none'&&!late?'Teruskan terapi target sampai progresi atau toksisitas. Bila driver baru ditemukan saat kemoterapi, selesaikan atau hentikan kemoterapi lalu beralih ke terapi target; waspadai pneumonitis bila TKI dimulai setelah ICI.':`<b>Respons atau stabil setelah 4 siklus (hingga 6 bila toleran):</b> pemeliharaan ${c.ici==='no'?(sq?'gemsitabin (kategori 2B) atau observasi':'pemetreksat ± bevasizumab'):sq?'ICI yang sama':'pembrolizumab atau cemiplimab ± pemetreksat'}${c.ici==='no'?'':'; ICI lini pertama diberikan hingga 2 tahun'}.`);
    P.pantau.push('CT setelah siklus 2, lalu tiap 2–4 siklus; selama pemeliharaan atau lini lanjutan tiap 6–12 minggu.');
    P.prog.push(...nextLine({sq,drv:driver==='egfr'?'egfr':alk==='pos'?'alk':od,ps,pdl1,ici:noDrv&&c.ici!=='no'?'yes':c.ici==='no'?'x':'no',pat:''}).list);
  } else if(stage!=='0'){
    P.pantau.push((IA||stage==='IB'||II)&&(canOp||post)?'Anamnesis, pemeriksaan fisis, dan CT toraks tiap 6 bulan selama 2–3 tahun, lalu CT dosis rendah tiap tahun.':'Anamnesis, pemeriksaan fisis, dan CT toraks tiap 3–6 bulan selama 3 tahun, tiap 6 bulan selama 2 tahun, lalu CT dosis rendah tiap tahun.');
    P.pantau.push('FDG-PET/CT dan MRI otak tidak rutin bila tanpa gejala.');
    P.prog.push('<b>Kambuh lokoregional:</b> FDG-PET/CT dan MRI otak kontras, biopsi, lalu re-reseksi, radioterapi/SABR, atau kemoradiasi konkuren sesuai lokasi.','<b>Kambuh jauh:</b> tata laksana seperti stage IV; periksa panel penanda hayati bila belum lengkap.');
  }
  if(ps>=3&&!IV) P.awal.push(`PS ${ps}: evaluasi penyebab yang dapat diperbaiki dan tujuan terapi; terapi sistemik sangat individual.`);
  return {phases:P,regimens:reg,ref:'NCCN Guidelines NSCLC Version 2.2027 (4 Desember 2026): NSCL-2 sampai NSCL-39, NSCL-E, NSCL-J, dan NSCL-K.<sup>7</sup>'};
}
function lungTreatmentPlan(c){
  const r=c.hist==='unknown'?{phases:{eval:['Jenis kanker belum ditegakkan; lengkapi diagnosis histopatologi sebelum menetapkan terapi spesifik.']},regimens:[],ref:''}:c.hist==='sclc'?sclcPlan(c):nsclcPlan(c);
  r.regimens=[...new Set(r.regimens)]; return r;
}
const phasesHtml=r=>NCCN_PHASE.filter(([k])=>r.phases[k]?.filter(Boolean).length).map(([k,h],i)=>`<li class="nc-p"><h4>${h}</h4><ul>${r.phases[k].filter(Boolean).map(x=>`<li>${x}</li>`).join('')}</ul></li>`).join('');

// Terapi lanjutan NCCN setelah progresi. c: {sclc,sq,drv,ici:'yes'|'no'|'x' (sudah/belum/kontraindikasi),pdl1,ps,pat:'multi'|'lim'|'cns'|'',free}
const NEXT_DRV=PFD_DATA["onkologi"].LANJUT;
function nextLine(c){
  const L=[], reg=[], ps=parseInt(c.ps)||0, any=!c.pat;
  if(c.sclc){
    if(ps>=3) return {list:[`<b>PS ${ps}:</b> kontrol gejala, perawatan paliatif, dan radioterapi paliatif pada lokasi bergejala (30 Gy/10, 20 Gy/5, atau 8 Gy/1 fraksi).`],reg};
    if(c.pat==='cns'||any) L.push('<b>Progresi hanya di otak:</b> lanjutkan terapi sistemik dan beri radioterapi otak (SRS bila jumlah terbatas).');
    if(c.pat!=='cns'){
      L.push(`<b>Pilihan utama (PS 0–2):</b> tarlatamab (kategori 1, setelah platinum), uji klinis, irinotekan, lurbinektedin bila belum pernah, atau topotekan oral/IV${c.free==='long'||any?`; ${any?'bila interval bebas penyakit panjang, ':''}ulang platinum doublet${c.ici==='x'?'':' ± ICI'}`:''}.`);
      L.push(`<b>Pilihan lain:</b> CAV, dosetaksel, gemsitabin, etoposid oral, paklitaksel, atau temozolomid${c.ici==='no'?'; nivolumab atau pembrolizumab karena belum pernah mendapat ICI':''}.`);
      reg.push('sclc_lurbi','sclc_topo','doce75');
    }
    return {list:L,reg};
  }
  const D=NEXT_DRV[c.drv];
  if(ps>=3&&!D) return {list:[`<b>PS ${ps}:</b> perawatan paliatif terbaik; radioterapi paliatif bila bergejala.`],reg};
  if(D) L.push('Biopsi ulang jaringan dan/atau ctDNA untuk mencari mekanisme resistansi dan transformasi menjadi KPKSK.');
  if(c.pat==='cns'||any) L.push(`<b>Progresi hanya di otak:</b> SRS atau terapi lokal lain, lalu lanjutkan ${D?'terapi target':'terapi sistemik'} yang sama.`);
  if(c.pat==='lim'||any) L.push(`<b>Progresi terbatas (≤3–5 lokasi):</b> terapi lokal definitif (SABR, operasi, atau ablasi termal), lalu lanjutkan ${D?'terapi target':'terapi sistemik'} yang sama.`);
  if(c.pat==='multi'||any){
    if(D) L.push(...D);
    if(c.ici==='no'&&!D) L.push(`<b>Progresi multipel, belum pernah ICI:</b> nivolumab, ${c.pdl1==='zero'?'':'pembrolizumab (PD-L1 ≥1%), '}atau atezolizumab (kategori 1).`);
    if(c.ici==='yes'&&!D) L.push('<b>Progresi multipel setelah ICI:</b> jangan mengulang PD-1/PD-L1. Beralih ke kemoterapi lini kedua di bawah.');
    if(!D||ps<3) L.push(`<b>Kemoterapi lini lanjutan (PS 0–2)</b>, pilih yang belum pernah diberikan: dosetaksel ± ramusirumab, ${c.sq?'':'pemetreksat, '}gemsitabin, atau nab-paklitaksel. Trastuzumab derukstekan bila HER2 IHK 3+${c.sq?'':'; telisotuzumab vedotin bila c-Met tinggi (≥50% sel IHK 3+) dan EGFR <i>wild-type</i>'}.`);
    L.push('Progresi berikutnya: pilih dari daftar yang sama yang belum dipakai (kemoterapi kategori 2B), atau perawatan paliatif terbaik bila PS 3–4.');
    reg.push('doce75',...(c.sq?[]:['pem500']),'gem1250');
  }
  return {list:L,reg};
}

const OTHER_DRIVER_TX=PFD_DATA["onkologi"].OTHER_DRIVER_TX;
const LUNG_REGIMENS=PFD_DATA["onkologi"].LUNG_REGIMENS;


function pickEgfrRx(el){const o=el.closest('.rx-opt'),b=document.getElementById('egfrRxPick');if(!o||!b)return;b.innerHTML=`<b>Terpilih:</b> ${o.querySelector('b').textContent.trim()}: ${o.querySelector('small').textContent}`;}
function lungTargetBox(stage,hist,driver,intent,mode){
  if(hist==='sclc'||hist==='unknown'||driver!=='egfr'||!['IVA','IVB'].includes(stage)) return '';
  const sub=egfrSubNorm();
  let drugs=[];
  if(sub==='ex20') drugs=[
    ['Pilihan lini pertama — Amivantamab + karboplatin + pemetreksat','Amivantamab sesuai berat badan + karboplatin berbasis AUC + pemetreksat 500 mg/m²; dilanjutkan pemeliharaan sesuai regimen dan indikasi.'],
    ['Setelah terapi berbasis platinum — Amivantamab','Amivantamab dapat dipertimbangkan sesuai indikasi setelah terapi berbasis platinum.']
  ];
  else if(['del19','l858r'].includes(sub)) drugs=[
    ['Osimertinib <span class="rx-tag">Gen 3 · utama</span>','1 × 80 mg PO per hari.','Lini pertama (NCCN)'],
    ['Lazertinib + amivantamab','Lazertinib 1 × 240 mg PO per hari + amivantamab IV sesuai berat badan; profilaksis antikoagulan saat inisiasi dan profilaksis dermatologis (NCCN 2027).','Lini pertama (NCCN)'],
    ['Platinum + pemetreksat + osimertinib','Karbo/sisplatin + pemetreksat 500 mg/m² + osimertinib 1 × 80 mg (FLAURA2), lalu pemeliharaan.','Lini pertama (NCCN)'],
    ['Gefitinib <span class="rx-tag">Gen 1</span>','1 × 250 mg PO per hari.','Alternatif TKI'],
    ['Erlotinib <span class="rx-tag">Gen 1</span>','1 × 150 mg PO per hari; turunkan dosis bila toksisitas.','Alternatif TKI'],
    ['Afatinib <span class="rx-tag">Gen 2</span>','1 × 40 mg PO per hari; turunkan dosis bila toksisitas.','Alternatif TKI']
  ];
  else if(sub==='rare') drugs=[
    ['Afatinib — mutasi EGFR sensitif yang tidak umum','Afatinib 40 mg per oral sekali sehari; preferred untuk G719X, L861Q, dan S768I (NCCN).'],
    ['Lazertinib + amivantamab — mutasi EGFR tidak umum','Ditambahkan NCCN v1.2027 untuk lini pertama dan terapi berikutnya (CHRYSALIS-2).'],
    ['Osimertinib — mutasi tidak umum tertentu','Osimertinib 80 mg per oral sekali sehari pada kondisi spesifik sesuai jenis mutasi dan pedoman.']
  ];
  else if(sub==='ex20fqea'||sub==='compound') drugs=[
    ['Osimertinib <span class="rx-tag">Gen 3</span>','1 × 80 mg PO per hari.','Pilihan TKI'],
    ['Afatinib <span class="rx-tag">Gen 2</span>','1 × 40 mg PO per hari; turunkan dosis bila toksisitas.','Pilihan TKI']
  ];
  else if(sub==='t790m') drugs=[
    ['Osimertinib — EGFR T790M','Osimertinib 80 mg per oral sekali sehari, terutama untuk resistansi didapat T790M setelah EGFR-TKI generasi awal bila T790M terkonfirmasi dan sesuai indikasi.']
  ];
  if(!drugs.length) return '';
  const groups=[];drugs.forEach((d,i)=>{const g=d[2]||'Pilihan terapi';let G=groups.find(x=>x.g===g);if(!G){G={g,items:[]};groups.push(G);}G.items.push([d,i]);});
  return `<div class="pathway-block"><h4>Terapi target sesuai mutasi EGFR</h4><p class="mini-note" style="margin-top:0">Pilih satu terapi untuk rencana pasien.</p>${groups.map(G=>`<div class="rx-group"><p class="rx-group-title">${G.g}</p><div class="rx-list" role="radiogroup">${G.items.map(([d,i])=>`<label class="rx-opt"><input type="radio" name="egfrRx" value="${i}" ${i===0?'checked':''} onchange="pickEgfrRx(this)"><span><b>${d[0]}</b><small>${d[1]}</small></span></label>`).join('')}</div></div>`).join('')}<div class="rx-pick" id="egfrRxPick"><b>Terpilih:</b> ${drugs[0][0].replace(/<[^>]+>/g,'').trim()}: ${drugs[0][1]}</div><div class="mini-note"><b>Catatan:</b> pilihan terapi mengikuti jenis mutasi, lini terapi, kondisi pasien, dan indikasi/label obat terbaru. Kalkulator sitotoksik tetap tersedia bila kemoterapi diindikasikan.</div></div>`;
}

// ---------- Rencana siklus kemoterapi terintegrasi CT-RECIST ----------
const CYC_GUIDE={
  dbl:{t:'Kemoterapi doublet platinum (KPKBSK)',plan:4,max:6,rek:'4 siklus tiap 21 hari; dapat diteruskan hingga maksimal 6 siklus bila terdapat respons dan toleransi baik. Hentikan setelah 4 siklus bila tidak ada respons.<sup>9</sup>',pel:'pemeliharaan lanjutan pemetreksat pada adenokarsinoma/nonskuamosa, atau observasi ketat; evaluasi CT tiap 6–12 minggu.<sup>7</sup>'},
  io:{t:'Kemoimunoterapi platinum + ICI (KPKBSK)',plan:4,max:4,rek:'4 siklus platinum + ICI tiap 21 hari, lalu pemeliharaan ICI (± pemetreksat pada nonskuamosa).<sup>7</sup>',pel:'pemeliharaan ICI (± pemetreksat pada nonskuamosa) sampai progresi atau toksisitas tidak dapat diterima, umumnya hingga 2 tahun; evaluasi CT tiap 6–12 minggu.<sup>7</sup>'},
  sclcL:{t:'KPKSK tahap terbatas',plan:4,max:4,rek:'4 siklus sisplatin/karboplatin + etoposid tiap 21 hari bersamaan dengan radioterapi toraks sedini mungkin.<sup>1</sup>',pel:'konsolidasi durvalumab bila tanpa progresi pascakemoradiasi; pertimbangkan PCI atau surveilans MRI otak.<sup>1</sup>'},
  sclcE:{t:'KPKSK tahap luas + ICI',plan:4,max:4,rek:'4 siklus platinum + etoposid + atezolizumab/durvalumab tiap 21 hari.<sup>1</sup>',pel:'pemeliharaan atezolizumab/durvalumab (atau lurbinektedin + atezolizumab) sampai progresi atau toksisitas.<sup>1</sup>'},
  line2:{t:'Terapi lini lanjutan',plan:0,max:0,rek:'Diberikan sampai progresi atau toksisitas. Evaluasi CT tiap 6–12 minggu.<sup>1,7</sup>',pel:''},
  maint:{t:'Pemeliharaan / konsolidasi',plan:0,max:0,rek:'Diberikan sampai progresi atau toksisitas (durvalumab konsolidasi maksimal 24 bulan). Evaluasi CT tiap 6–12 minggu.<sup>1,7</sup>',pel:''}
};
function cycGroupOf(key){ return /^(doce75|pem500|sclc_topo|sclc_lurbi)$/.test(key)?'line2':/durva_consol|lurbi/.test(key)?'maint':/_(atezo|durva)$/.test(key)?'sclcE':/^sclc_/.test(key)?'sclcL':'dbl'; }
function cycEvalPoints(n){ const a=[]; for(let i=2;i<=n;i+=2) a.push(i); if(n&&a[a.length-1]!==n) a.push(n); return a; } // NCCN: CT setelah siklus 2, lalu tiap 2–4 siklus
function chemoPlanHtml(p,group){
  const g=group||'dbl', opt=(v,l,s)=>`<option value="${v}"${v===s?' selected':''}>${l}</option>`;
  return `<div class="pathway-block cyc-plan" id="${p}Plan"><h4>Rekomendasi panduan dan rencana siklus terintegrasi CT-RECIST</h4>
  <div class="clinical-grid"><div class="field"><label for="${p}Grp">Konteks regimen</label><select id="${p}Grp" onchange="updateChemoPlan('${p}')">${Object.entries(CYC_GUIDE).map(([k,x])=>opt(k,x.t,g)).join('')}</select></div>
  <div class="field"><label for="${p}N">Rencana siklus</label><select id="${p}N" onchange="updateChemoPlan('${p}')">${[2,3,4,5,6].map(i=>opt(String(i),i+' siklus','4')).join('')}</select></div>
  <div class="field"><label for="${p}At">CT evaluasi setelah siklus ke-</label><select id="${p}At" onchange="updateChemoPlan('${p}')"></select></div>
  <div class="field"><label for="${p}Re">Hasil CT (RECIST 1.1)</label><select id="${p}Re" onchange="updateChemoPlan('${p}')">${opt('','Belum dievaluasi',window._recistLast||'')}${[['CR','CR (respons komplet)'],['PR','PR (respons parsial)'],['SD','SD (penyakit stabil)'],['PD','PD (penyakit progresif)']].map(([v,l])=>opt(v,l,window._recistLast||'')).join('')}</select></div></div>
  ${p==='rcP'?'':`<button type="button" class="mini-btn" onclick="openCustom('recist')">Hitung RECIST 1.1 dari ukuran lesi</button>`}
  <div id="${p}Nx" class="clinical-grid nx-f" hidden></div>
  <div id="${p}Out" class="cyc-out"></div></div>`;
}
// Isian tambahan hanya muncul saat PD; di halaman staging, histologi, driver, PD-L1, dan PS dibaca dari isian yang sudah ada
function nxFields(p){
  const box=document.getElementById(p+'Nx'), pd=document.getElementById(p+'Re').value==='PD'; box.hidden=!pd; if(!pd) return;
  const f=(id,l,o,v)=>`<div class="field"><label for="${p+id}">${l}</label><select id="${p+id}" data-plain onchange="updateChemoPlan('${p}')">${o.map(([a,b])=>`<option value="${a}"${a===v?' selected':''}>${b}</option>`).join('')}</select></div>`;
  const grp=document.getElementById(p+'Grp').value, small=p==='cpT'?document.getElementById('lungHistology').value==='sclc':/^sclc/.test(grp), key=grp+small; if(box.dataset.k===key) return; box.dataset.k=key;
  const hadIo=['io','sclcE','sclcL','maint'].includes(grp);
  box.innerHTML=(p==='cpT'?'':(small?'':f('Hi','Histologi',[['nsq','Adenokarsinoma atau nonskuamosa'],['sq','Karsinoma sel skuamosa'],...(['line2','maint'].includes(grp)?[['sclc','KPKSK']]:[])],'nsq')+f('Dr','Penanda hayati',[['none','Tanpa driver atau belum diketahui'],['egfr','EGFR'],['alk','ALK'],['ros1','ROS1'],['braf','BRAF V600E'],['kras','KRAS G12C'],['met','MET ekson 14'],['ret','RET'],['ntrk','NTRK'],['her2','HER2'],['nrg1','NRG1']],'none')+f('Pl','PD-L1',[['unknown','Belum diperiksa'],['high','≥50%'],['mid','1–49%'],['zero','<1%']],'unknown'))+f('Ps','ECOG PS',[['1','0–2'],['3','3–4']],'1'))
    +f('Ic','Imunoterapi (ICI) sebelumnya',[['no','Belum pernah'],['yes','Sudah'],['x','Kontraindikasi']],hadIo?'yes':'no')+f('Pa','Pola progresi',[['multi','Banyak lokasi atau bergejala'],['lim','Terbatas (≤3–5 lokasi)'],['cns','Hanya di otak']],'multi')+(small?f('Fr','Interval bebas penyakit',[['short','Pendek'],['long','Panjang']],'short'):'');
}
function pdHtml(p){
  const v=(id,d)=>document.getElementById(p+id)?.value||d, tn=p==='cpT', g=id=>document.getElementById(id)?.value, grp=v('Grp','dbl');
  const c=tn?{sclc:g('lungHistology')==='sclc',sq:g('lungHistology')==='squamous',drv:g('lungDriver')==='egfr'?'egfr':g('lungALK')==='pos'?'alk':g('lungOtherDriver'),pdl1:g('lungPdl1'),ps:g('lungPS')}:{sclc:/^sclc/.test(grp)||v('Hi')==='sclc',sq:v('Hi')==='sq',drv:v('Dr','none'),pdl1:v('Pl','unknown'),ps:v('Ps','1')};
  const r=nextLine({...c,ici:v('Ic','no'),pat:v('Pa','multi'),free:v('Fr','short')}), one=v('Pa','multi')!=='multi';
  const btn=tn?r.reg.filter(k=>LUNG_REGIMENS[k]).map(k=>`<button type="button" class="mini-btn" onclick="pickLine2('${k}')">Hitung dosis ${LUNG_REGIMENS[k].drugs[0][0].toLowerCase()}</button>`).join(''):'';
  return `<b>Penyakit progresif: terapi lanjutan menurut NCCN</b><ul><li>${one?'Regimen saat ini dapat diteruskan bila semua lokasi progresif diterapi lokal.':'Hentikan regimen saat ini.'} Pastikan CT sebanding dengan CT dasar atau nadir.${v('Ic','no')==='yes'?' Bila klinis stabil pada ICI, konfirmasi ulang 4–8 minggu (iRECIST) untuk menyingkirkan pseudoprogresi.':''}</li>${r.list.map(x=>`<li>${x}</li>`).join('')}</ul>${btn?`<div class="nx-b">${btn}</div>`:''}<p class="tn-note">Sumber: ${c.sclc?'NCCN SCLC v1.2027, SCL-8 dan SCL-E.<sup>1</sup>':'NCCN NSCLC v2.2027, NSCL-21 sampai NSCL-39 dan NSCL-K.<sup>7</sup>'}</p>`;
}
function pickLine2(k){
  const s=document.getElementById('lungRegimen'); if(![...s.options].some(o=>o.value===k)) s.add(new Option(LUNG_REGIMENS[k].label,k)); s.value=k;
  document.getElementById('cpTRe').value=''; calcLungRegimen(); const g=document.getElementById('cpTGrp'); g.value='line2'; updateChemoPlan('cpT'); s.scrollIntoView({block:'center'});
}
function updateChemoPlan(p){
  const $=id=>document.getElementById(p+id), out=$('Out'); if(!out) return; nxFields(p);
  const g=CYC_GUIDE[$('Grp').value]||CYC_GUIDE.dbl;
  let n=parseInt($('N').value)||4; if(g.max&&n>g.max){ n=g.max; $('N').value=String(n); }
  $('N').disabled=!g.plan;
  const pts=g.plan?cycEvalPoints(n):[], atSel=$('At'), prevAt=atSel.value;
  atSel.innerHTML=pts.length?pts.map(i=>`<option value="${i}">Siklus ${i}</option>`).join(''):'<option value="0">Selama pemeliharaan</option>';
  if(pts.includes(+prevAt)) atSel.value=prevAt;
  const at=parseInt(atSel.value)||0, re=$('Re').value;
  const tl=g.plan?`<div class="cyc-tl" aria-label="Linimasa siklus">${Array.from({length:n},(_,i)=>i+1).map(i=>`<span class="cyc-c${i<=at&&re?' done':''}">S${i}</span>${pts.includes(i)?`<span class="cyc-ct${i===at&&re?' on':''}">CT</span>`:''}`).join('')}<span class="cyc-c end">${g===CYC_GUIDE.dbl&&n<=4?'Pemeliharaan / observasi':'Pemeliharaan'}</span></div>`:'';
  const left=Math.max(n-at,0), next=pts.find(i=>i>at);
  let act;
  if(!re) act=g.plan?`Jadwalkan CT toraks (beserta lokasi penyakit lain yang diketahui) setelah siklus 2 dengan protokol yang sama seperti CT dasar, lalu tiap 2–4 siklus; nilai dengan RECIST 1.1.<sup>7,10</sup>`:'Evaluasi CT tiap 6–12 minggu atau bila ada indikasi klinis; nilai dengan RECIST 1.1.<sup>7,10</sup>';
  else if(re==='PD') act=pdHtml(p);
  else if(!g.plan) act=re==='SD'||re==='PR'||re==='CR'?`<b>${re}: lanjutkan pemeliharaan/konsolidasi.</b> Evaluasi CT berikutnya 6–12 minggu lagi; pantau toksisitas imun dan PS.`:'';
  else if(left>0){
    const stopSd=re==='SD'&&g===CYC_GUIDE.dbl&&n>4;
    act=`<b>${re==='SD'?'Penyakit stabil':'Respons '+(re==='CR'?'komplet':'parsial')}: lanjutkan siklus ${at+1}–${stopSd?4:n}</b> (sisa ${(stopSd?4:n)-at} siklus)${next&&!(stopSd&&next>4)?`, CT ulang setelah siklus ${next}`:''}.${stopSd?' Bila tetap stabil tanpa respons, hentikan doublet pada siklus 4 dan lanjut pemeliharaan atau observasi.<sup>9</sup>':''}${re==='CR'||re==='PR'?' Konfirmasi respons pada CT berikutnya (≥4 minggu).<sup>10</sup>':''}`;
  } else act=`<b>${re}: siklus induksi selesai.</b> Lanjut ${g.pel||'observasi ketat dengan CT tiap 6–12 minggu.'}`;
  out.innerHTML=`<p class="tn-note"><b>Rekomendasi panduan:</b> ${g.rek}</p>${tl}<div class="cyc-act">${act}</div>`;
}
function lungDoseBox(regimens){
  if(!regimens.length) return '';
  return `<div class="pathway-block"><h4>Kemoterapi berbasis platinum & dosis</h4><div class="mini-note"><b>Syarat kemoterapi (PDPI, Kanker Paru KPKBSK 2018):</b> Hb >10 g/dL, leukosit >4.000, trombosit >100.000, granulosit >1.500/µL, CCT >60 mL/menit, PS <2. Siklus tiap 21 hari (hari 1). Ganti sisplatin dengan karboplatin AUC 5 bila lansia atau gangguan ginjal. <b>Premedikasi pemetreksat:</b> asam folat 400 µg/hari, vitamin B12 IM, deksametason. Evaluasi CT (RECIST 1.1) setelah siklus 2, lalu tiap 2–4 siklus.<sup>7,10</sup> <span>Protokol lokal memakai sisplatin 60 mg/m²; dosis NCCN 75 mg/m² juga tersedia di daftar.</span></div><div class="clinical-grid"><div class="field tn-w2"><label>Pilih regimen contoh</label><select id="lungRegimen" onchange="calcLungRegimen()">${regimens.map(k=>`<option value="${k}">${LUNG_REGIMENS[k].label}</option>`).join('')}</select></div><div class="field"><label>AUC karboplatin</label><select id="lungAuc" onchange="calcLungRegimen()"><option value="3">AUC 3</option><option value="4">AUC 4</option><option value="5" selected>AUC 5</option><option value="6">AUC 6</option><option value="7">AUC 7</option><option value="8">AUC 8</option></select></div><div class="field"><label>Tinggi (cm)</label><input id="lungHeight" type="number" oninput="calcLungRegimen()"></div><div class="field"><label>Berat (kg)</label><input id="lungWeight" type="number" oninput="calcLungRegimen()"></div><div class="field"><label>CrCl/GFR (mL/menit)</label><input id="lungGfr" type="number" oninput="calcLungRegimen()"></div><div class="field"><label>Reduksi dosis (%)</label><input id="lungReduction" type="number" value="0" min="0" max="100" oninput="calcLungRegimen()"></div></div><div class="inline-result" id="lungDoseResult">Isi tinggi, berat, dan CrCl/GFR untuk menghitung.</div>${chemoPlanHtml('cpT',cycGroupOf(regimens[0]))}<div class="mini-note"><b>Syarat ringkas kemoterapi:</b> diagnosis patologi dan indikasi jelas; PS umumnya 0–2; fungsi sumsum, ginjal, hati, pendengaran/neuropati memadai; komorbid terkontrol; kehamilan/interaksi ditinjau; persetujuan pasien. Sisplatin biasanya memerlukan fungsi ginjal baik dan hidrasi. Verifikasi regimen, siklus, hari pemberian, batas GFR, premedikasi, dan protokol institusi.</div></div>`;
}
function calcLungRegimen(){
  const key=document.getElementById('lungRegimen')?.value,h=parseFloat(document.getElementById('lungHeight')?.value),w=parseFloat(document.getElementById('lungWeight')?.value),gfr=parseFloat(document.getElementById('lungGfr')?.value),red=parseFloat(document.getElementById('lungReduction')?.value)||0,auc=parseFloat(document.getElementById('lungAuc')?.value)||5,box=document.getElementById('lungDoseResult');
  const gs=document.getElementById('cpTGrp');if(gs&&key&&gs.dataset.k!==key){gs.dataset.k=key;gs.value=cycGroupOf(key);updateChemoPlan('cpT');}
  if(!key||!h||!w||!box){if(box)box.innerHTML='Isi tinggi dan berat badan.';return;}
  const bsa=Math.sqrt(h*w/3600),factor=(100-red)/100,lines=LUNG_REGIMENS[key].drugs.map(d=>d[2]==='flat'?`${d[0]}: ${d[1]} mg (dosis tetap)`:d[2]==='AUC'?(gfr?`${d[0]}: ${(auc*(gfr+25)*factor).toFixed(0)} mg (Calvert AUC ${auc})`:`${d[0]}: isi CrCl/GFR untuk rumus Calvert`):`${d[0]}: ${(d[1]*bsa*factor).toFixed(0)} mg (${d[1]} ${d[2]})`);
  box.innerHTML=`<b>BSA ${bsa.toFixed(2)} m²</b><br>${lines.join('<br>')}<br>Reduksi matematis: ${red}%.<br><span class="mini-note">Rumus Calvert: dosis karboplatin (mg) = target AUC × (GFR + 25). AUC 3–8 tersedia sebagai pilihan kalkulator; AUC aktual harus mengikuti regimen/pedoman.</span>`;
}
function stageAllowsResection(stage){return ['0','IA1','IA2','IA3','IB','IIA','IIB','IIIA'].includes(stage);}
function iiiaReasons(n){
  const r=[]; if(n==='N2b') r.push('N2 multistasiun (N2b)');
  if(document.getElementById('iiiaBulky')?.checked) r.push('N2 bulky');
  if(document.getElementById('iiiaInvasive')?.checked) r.push('penyakit mediastinum invasif/ekstranodal');
  if(document.getElementById('iiiaCrit')?.checked) r.push('keterlibatan struktur kritis');
  if((document.getElementById('iiiaR0')?.value||'unknown')==='no') r.push('reseksi R0 tidak mungkin');
  if((document.getElementById('iiiaMM')?.value||'unknown')==='no') r.push('terapi multimodal tidak feasible');
  return r;
}
function adjEligible(stage,t,n){ t=t||''; return ['IB','IIA','IIB','IIIA'].includes(stage)||(stage==='IIIB'&&((/^T[23]/.test(t)&&n==='N2b')||(/^T4/.test(t)&&/^N2/.test(n||'')))); }
function toggleDriverDetail(){const d=document.getElementById('lungDriver')?.value,w=document.getElementById('driverDetailWrap');if(w)w.style.display=d==='egfr'?'block':'none';}
// Isian hanya tampil bila mengubah keputusan: bedah sampai IIIA, penanda hayati mulai IB (NCCN), pascareseksi hanya M0
const BIO_STAGES=['IB','IIA','IIB','IIIA','IIIB','IIIC','IVA','IVB'];
function surgicalPath(stage,hist,t,n){ return !!stage&&stageAllowsResection(stage)&&(hist!=='sclc'||(/^T[12]/.test(t||'')&&n==='N0')); }
// NCCN SCLC: M0 = tahap terbatas, kecuali volume atau nodul multipel tidak dapat dicakup radioterapi definitif
const sclcAsk=(hist,t,n,m)=>hist==='sclc'&&m==='M0'&&(/^T[34]/.test(t||'')||/^N[23]/.test(n||''));
const sclcExtentOf=(hist,t,n,m)=>hist!=='sclc'||!m?'':/^M1/.test(m)?'extensive':sclcAsk(hist,t,n,m)&&document.getElementById('sclcExtent').value==='extensive'?'extensive':'limited';
function toggleTnmFields(stage,hist,t,n,m,mode,resect){
  const show=(id,on)=>{const el=document.getElementById(id);if(el)el.style.display=on?'block':'none';};
  const nsclc=hist!=='sclc'&&hist!=='unknown', bio=nsclc&&BIO_STAGES.includes(stage), surg=surgicalPath(stage,hist,t,n), post=!!stage&&!/^M1/.test(m||'')&&['pathologic','yp'].includes(mode);
  ['driverField','alkField','pdl1Field'].forEach(id=>show(id,bio));
  show('resectWrap',surg); show('iiiaParams',stage==='IIIA'&&nsclc); show('opField',surg&&resect==='resektabel'); show('opWrap',surg&&resect==='resektabel'); show('postOpFields',post);
  show('iciField',(nsclc&&bio)||(hist==='sclc'&&!!stage)); show('sclcExtentField',sclcAsk(hist,t,n,m));
  document.getElementById('workupMolRow').hidden=!!stage&&!bio;
  document.getElementById('workupMolTx').textContent=hist==='sclc'?'Penanda hayati tidak rutin':hist==='unknown'||!stage?'Penanda hayati sesuai histologi dan stage':/^IV/.test(stage)?(hist==='squamous'?'PD-L1; panel EGFR, ALK, dan lainnya dipertimbangkan':'PD-L1 dan panel luas (EGFR, ALK, ROS1, KRAS, dan lainnya)'):'EGFR, ALK, RET, dan PD-L1 dari jaringan';
  const opt=nsclc&&hist==='squamous'?' (dipertimbangkan, tidak wajib)':''; ['egfrOpt','alkOpt'].forEach(id=>{ document.getElementById(id).textContent=opt; });
  const hint=document.getElementById('tnmStatusHint'); if(hint) hint.textContent=!stage?'Pilih T, N, M, dan histologi untuk menampilkan isian yang relevan.':/^IV/.test(stage)?'Stage IV: resektabilitas dan operabilitas tidak ditampilkan karena bukan kandidat bedah kuratif.':['IIIB','IIIC'].includes(stage)?`Stage ${stage}: jalur bedah tidak dibuka secara rutin.`:!surg?'Jalur bedah hanya untuk KPKSK T1–2 N0 M0.':nsclc&&!bio?'Penanda hayati belum diperlukan sebelum stage IB.':'';
  document.querySelectorAll('#view-tnm .seg-row[data-for=tnmMode] [data-val]').forEach(b=>{ b.hidden=b.dataset.val!=='clinical'&&/^M1/.test(m||''); });
}
function egfrSubNorm(){const v=document.getElementById('lungDriverDetail')?.value||'del19';return v==='major'?'rare':v==='rare'?'rare2':v;}
function driverLabel(){const d=document.getElementById('lungDriver')?.value||'unknown',sub=document.getElementById('lungDriverDetail')?.value||'';if(d==='egfr'){const m={del19:'EGFR ex19del',l858r:'EGFR L858R',major:'EGFR mutasi tidak umum kelompok mayor (G719X/S768I/L861Q)',rare:'EGFR mutasi tidak umum kelompok jarang',ex20fqea:'EGFR ex20ins A763_Y764insFQEA',ex20:'EGFR ex20ins',compound:'EGFR mutasi majemuk',t790m:'EGFR T790M (resistensi didapat)',c797:'EGFR resistensi pasca-osimertinib (C797X)',struct:'EGFR perubahan struktural besar'};return m[sub]||'EGFR positif';}return d==='none'?'EGFR Wild type':'EGFR belum diperiksa';}
function pdl1Label(){const v=document.getElementById('lungPdl1')?.value||'unknown';return ({unknown:'PD-L1 belum diperiksa',high:'PD-L1 ≥50%',mid:'PD-L1 1–49%',zero:'PD-L1 <1%'}[v]||'PD-L1 belum diperiksa');}
const LESION_SITE=PFD_DATA["onkologi"].LESION_SITE;
function showLesionSite(){const v=document.getElementById('lesionSite')?.value,b=document.getElementById('lesionSiteBox');if(!b)return;const d=LESION_SITE[v];b.innerHTML=d?`<div class="mini-note" style="margin-top:8px;border-left:3px solid var(--accent);padding-left:10px"><b>${d[0]}</b><ul style="margin:6px 0 0;padding-left:18px">${d.slice(1).map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'';}


const RT_TEXT=PFD_DATA["onkologi"].RT_TEXT;

// NCCN: neoadjuvan untuk tumor ≥4 cm atau N positif yang resektabel, operabel, dan belum dioperasi
function neoEligible(stage,resect,mode,op,ge4){ return mode==='clinical'&&resect==='resektabel'&&op==='fit'&&(['IIA','IIB','IIIA'].includes(stage)||stage==='IB'&&!!ge4); }
const tumorGe4=t=>{ const v=parseFloat(document.getElementById('tSize')?.value); return v>0?v>=4:['T2b','T3','T4'].includes(t); };
function therapyIntentOptions(stage,hist,resect,mode,op,ge4){
  if(hist==='sclc'||hist==='unknown')return '';
  const opts=[];
  if(neoEligible(stage,resect,mode,op,ge4))opts.push('<option value="neoadjuvant">Neoadjuvan / perioperatif</option>');
  if(['pathologic','yp'].includes(mode)&&adjEligible(stage,sel.t,sel.n))opts.push('<option value="adjuvant">Adjuvan pascareseksi</option>');
  if(!opts.length)return '';
  return `<div class="pathway-block therapy-intent-box"><h4>Fase terapi</h4><div class="field"><label>Pilih fase terapi sebelum kalkulator regimen</label><select id="lungTherapyIntent" onchange="renderTNM()"><option value="standard">Definitif / sesuai kondisi</option>${opts.join('')}</select></div><div class="mini-note">Pilihan fase dibatasi oleh stage dan konteks resektabilitas/operabilitas. Adjuvan tidak ditampilkan bila staging/kondisi tidak mendukung.</div></div>`;
}
function renderTNM(){
  const $=(id,d)=>document.getElementById(id)?.value||d;
  const t=sel.t,n=sel.n,m=sel.m,stageObj=stageOf(t,n,m),stage=stageObj?.stage; window._dxBase='';
  const side=$('lungSide')==='left'?'kiri':'kanan',hist=$('lungHistology','unknown');
  const histLabel={unknown:'jenis ?',adeno:'adenokarsinoma',squamous:'karsinoma sel skuamosa',othernsclc:'KPKBSK tipe lain/NOS',sclc:'KPKSK'}[hist];
  const modeEl=document.getElementById('tnmMode'); if(modeEl&&/^M1/.test(m||'')) modeEl.value='clinical'; // pTNM/ycTNM/ypTNM berarti pascareseksi atau pascaneoadjuvan, tidak berlaku pada M1
  const ps=$('lungPS','0'), mode=$('tnmMode','clinical'), op=$('lungOperability','fit'), ge4=tumorGe4(t);
  let resect=$('lungResect','resektabel'); if(['IIIB','IIIC'].includes(stage)||(stage==='IIIA'&&iiiaReasons(n).length))resect='unresektabel';
  toggleTnmFields(stage,hist,t,n,m,mode,resect);
  const want=$('lungTherapyIntent','standard'), nsclc=hist!=='sclc'&&hist!=='unknown';
  const intent=nsclc&&((want==='neoadjuvant'&&neoEligible(stage,resect,mode,op,ge4))||(want==='adjuvant'&&['pathologic','yp'].includes(mode)&&adjEligible(stage,t,n)))?want:'standard';
  const driver=$('lungDriver','unknown'), pdl1=$('lungPdl1','unknown'), alk=$('lungALK','unknown'), extent=sclcExtentOf(hist,t,n,m), bio=nsclc&&BIO_STAGES.includes(stage), sq=hist==='squamous';
  const result=document.getElementById('tnmResult'), dx=document.getElementById('finalDx'), dose=document.getElementById('tnmDose');
  document.getElementById('tnmStageSummary').innerHTML=stageCardHtml(stage,t,n,m,mode,hist,extent); syncSegRows(); if(dose){dose.innerHTML='';dose.hidden=true;}
  // NCCN: panel dianjurkan pada nonskuamosa/NOS, hanya dipertimbangkan pada skuamosa
  document.getElementById('penandaHayatiWarning').innerHTML=bio&&!sq&&driver==='unknown'?(/^IV/.test(stage)?'<b>Panel penanda hayati belum lengkap.</b> NCCN menganjurkan EGFR, ALK, driver lain, dan PD-L1 sebelum terapi lini pertama.':'<b>EGFR belum diperiksa.</b> Periksa EGFR, ALK, RET, dan PD-L1 sebelum terapi perioperatif atau konsolidasi.'):'';
  const stop=(txt,html)=>{ if(dx) dx.value=window._dxHint=txt; result.innerHTML=html; emRun(); };
  if(!stageObj) return t&&n&&m?stop(`${t}${n}${m}: tidak memiliki stage pada matriks TNM-9.`,`<div class="mini-note"><b>${t}${n}${m}</b> tidak memiliki stage pada matriks TNM-9. Lengkapi evaluasi tumor primer (pencitraan, bronkoskopi) dan konfirmasi patologis.</div>`):stop('Pilih T, N, dan M.','<div class="mini-note">Pilih T, N, dan M untuk menentukan stage dan alur NCCN.</div>');
  if(stage==='Okult') return stop('Karsinoma okult paru (TX N0 M0).','<h3 class="tn-ch">4. Alur Tata Laksana NCCN</h3><div class="pathway-block"><b>Karsinoma okult</b><ul><li>Sel ganas ditemukan pada dahak atau bilasan bronkus tanpa tumor tampak pada pencitraan maupun bronkoskopi; TNM-9 tidak memberi stage berangka.<sup>2</sup></li><li>Lanjutkan lokalisasi tumor: CT toraks resolusi tinggi, bronkoskopi (autofluoresens/NBI bila tersedia), dan pemantauan ketat. Terapi ditentukan setelah lesi terlokalisasi.</li></ul></div>');
  const modeLabel={pathologic:'pTNM',yc:'ycTNM',yp:'ypTNM'}[mode]||'cTNM';
  let diagnosis=hist==='unknown'?`Kanker paru ${side} jenis ? ${t}${n}${m} stage ${stage} PS ${ps}`:`${histLabel} paru ${side} ${t}${n}${m} stage ${stage} PS ${ps}`;
  if(extent) diagnosis+=`, ${extent==='limited'?'tahap terbatas':'tahap luas'}`;
  if(bio) diagnosis+=[!sq||driver!=='unknown'?driverLabel():'',!sq||alk!=='unknown'?{pos:'ALK positif',neg:'ALK negatif'}[alk]||'ALK belum diperiksa':'',pdl1Label()].filter(Boolean).map(x=>', '+x).join('');
  const plan=lungTreatmentPlan({stage,hist,mode,resect,driver,pdl1,ps,margin:$('lungMargin','r0'),highRisk:$('lungHighRisk','no'),intent,op,extent,t,n,m,ge4,alk,od:$('lungOtherDriver','none'),ici:$('lungIci','yes'),size:parseFloat($('tSize'))});
  if(dx)dx.value=diagnosis; window._dxBase=diagnosis;
  const sub=(h,x)=>x?`<div class="tn-sub"><h4>${h}</h4>${x}</div>`:'', strip=x=>x.replace(/^<div class="pathway-block"[^>]*>/,'').replace(/<\/div>$/,'').replace(/<h4>[^<]*<\/h4>/,'');
  const target=lungTargetBox(stage,hist,driver,intent,mode);
  result.innerHTML=`<h3 class="tn-ch">4. Alur Tata Laksana NCCN</h3><p class="tn-note">${modeLabel} · paru ${side} · stage ${stage}${extent?` · ${extent==='limited'?'tahap terbatas':'tahap luas'}`:''}. Hanya cabang yang berlaku untuk pasien ini yang ditampilkan.</p>${therapyIntentOptions(stage,hist,resect,mode,op,ge4)}<ol class="nc-flow">${phasesHtml(plan)}</ol>${sub('Dosis terapi target EGFR',target&&strip(target))}${driver==='egfr'&&bio?egfrClassBox():''}${hist==='sclc'?oncRefsHtml():''}${plan.ref?`<p class="tn-note">Rujukan: ${plan.ref}</p>`:''}`;
  const doseHtml=lungDoseBox(plan.regimens);
  if(dose&&doseHtml){dose.hidden=false;dose.innerHTML=`<div class="tn-h"><h3 class="tn-ch">5. Kalkulator Dosis dan Rencana Siklus (CT-RECIST)</h3><span class="pill badge-prussian">Terintegrasi</span></div>${strip(doseHtml)}`;updateChemoPlan('cpT');calcLungRegimen();}
  const ti=document.getElementById('lungTherapyIntent');if(ti&&intent!=='standard')ti.value=intent;if(document.getElementById('targetDrug'))calcTargetDose();
  emRun();
}

// ---------- Kegawatan onkologi toraks (terintegrasi di Kerangka Tata laksana) ----------
const ONC_EM=PFD_DATA["onkologi"].ONC_EM;
const ONC_EM_ORDER=['brain','mg','svc','cao','hemoptisis','tamponade','mpe','mscc','fn','hyperca','tls']; // kranial ke kaudal, lalu sistemik
const YN=[['','Belum dinilai'],['no','Tidak'],['yes','Ya']];
// ---------- Penilaian derajat kegawatan onkologi ----------
// Klasifikasi hemoptisis (Busroh) dipakai bersama oleh kegawatan onkologi dan kalkulator hemoptisis
function hemoGrade(vol,hb,stop,cons,life){
  if(life) return {mas:true,g:'Hemoptisis masif yang mengancam jiwa',why:'terdapat gangguan jalan napas, gagal napas, atau gangguan hemodinamik berapa pun volumenya'};
  if(!Number.isFinite(vol)) return null;
  if(stop==='yes') return {mas:false,g:'Hemoptisis non-masif, perdarahan berhenti',why:`volume ${fmt(vol)} mL/24 jam dan perdarahan sudah berhenti`};
  if(vol>=600) return {mas:true,g:'Hemoptisis masif',why:'volume ≥600 mL/24 jam dan belum berhenti'};
  if(vol>=250&&hb<10) return {mas:true,g:'Hemoptisis masif',why:'volume 250–600 mL/24 jam, Hb <10 g/dL, dan belum berhenti'};
  if(vol>=250&&cons==='yes') return {mas:true,g:'Hemoptisis masif',why:'volume 250–600 mL/24 jam dan belum berhenti setelah 48 jam terapi konservatif'};
  return {mas:false,g:'Hemoptisis non-masif',why:vol>=250?(Number.isFinite(hb)?'volume 250–600 mL/24 jam, Hb ≥10 g/dL, belum 48 jam konservatif':'volume 250–600 mL/24 jam; lengkapi Hb karena menentukan kriteria masif'):'volume <250 mL/24 jam'};
}
const corrCa=(ca,alb)=>ca+0.8*(4-(Number.isFinite(alb)?alb:4));
// {f: isian [tipe, id, label, pilihan/petunjuk], c: v => {g,t,p,dx}}; tipe s = pilihan, n = angka, c = centang
const EM_GRADE={
  brain:{h:'Kelas prognosis RPA dan derajat edema',f:[['s','kps','Karnofsky (KPS)',[['','Belum dinilai'],['hi','≥70'],['lo','<70']]],['n','age','Usia (tahun)'],['s','ctl','Tumor primer terkontrol',YN],['s','ext','Metastasis ekstrakranial',YN],['s','ede','Edema atau tekanan intrakranial',[['','Belum dinilai'],['0','Tanpa gejala'],['1','Ringan–sedang'],['2','Berat atau herniasi']]]],
    c(v){ const k=v.kps==='lo'?'III':v.kps==='hi'&&v.age<65&&v.ctl==='yes'&&v.ext==='no'?'I':v.kps==='hi'&&(v.age>=65||v.ctl==='no'||v.ext==='yes')?'II':''; if(!k&&!v.ede) return null;
      const m={I:'7,1',II:'4,2',III:'2,3'}[k], e={0:'edema tanpa gejala',1:'edema dengan gejala ringan–sedang',2:'edema berat'}[v.ede];
      return {g:k?`RPA kelas ${k}`:'Kelas RPA belum lengkap',t:(k?`Median kesintasan historis sekitar ${m} bulan. `:'')+(e||''),p:[v.ede==='2'?'Deksametason hingga 16 mg/hari terbagi, elevasi kepala, dan konsultasi bedah saraf segera.':v.ede==='1'?'Deksametason 4–8 mg/hari, lalu diturunkan bertahap.':v.ede==='0'?'Tanpa gejala: deksametason tidak rutin.':'',k==='III'?'Kelas III: utamakan kontrol gejala; WBRT atau SRS hanya pada pasien terpilih.':k?'Lesi terbatas: SRS lebih diutamakan daripada WBRT.':''],dx:`metastasis otak${e?' dengan '+e:''}${k?`, RPA kelas ${k}`:''}`}; }},
  mg:{h:'Kelas MGFA dan ancaman krisis',f:[['s','sev','Kelemahan',[['','Belum dinilai'],['1','Okular saja'],['2','Ringan'],['3','Sedang'],['4','Berat']]],['s','dom','Otot yang dominan',[['','Belum dinilai'],['a','Ekstremitas atau aksial'],['b','Bulbar atau pernapasan']]],['n','fvc','KVP (mL/kg)'],['c','tube','Terintubasi atau memerlukan ventilasi']],
    c(v){ if(!v.sev&&!v.tube) return null; const R={1:'I',2:'II',3:'III',4:'IV'}, k=v.tube?'V':v.sev==='1'?'I':R[v.sev]+(v.dom||''), cr=k==='V', near=!cr&&(k==='IVb'||v.fvc<20);
      return {g:`MGFA kelas ${k}`,t:cr?'Krisis miastenia.':near?'Krisis mengancam (kelas IVb atau KVP <20 mL/kg).':'Belum memenuhi krisis; pantau KVP serial.',p:[cr||near?'Rawat ICU, amankan jalan napas sejak dini, lalu IVIG atau plasmaferesis.':'Pantau KVP tiap 4–6 jam dan nilai kemampuan menelan.',v.fvc<15?'KVP <15 mL/kg: siapkan intubasi elektif.':''],dx:`${cr?'krisis miastenia':near?'miastenia gravis dengan krisis mengancam':'miastenia gravis'} (MGFA ${k})`}; }},
  svc:{h:'Derajat Yu',f:[['c','a','Hanya temuan radiologis, tanpa gejala'],['c','b','Edema kepala atau leher, sianosis, pletora'],['c','c','Gangguan fungsi: disfagia, batuk, gangguan gerak kepala atau penglihatan'],['c','d','Edema serebral atau laring ringan–sedang (sakit kepala, pusing), atau sinkop saat membungkuk'],['c','e','Edema serebral berat (bingung, penurunan kesadaran)'],['c','f','Stridor akibat edema laring berat'],['c','g','Gangguan hemodinamik: sinkop tanpa pencetus, hipotensi']],
    c(v){ const n=v.e||v.f||v.g?4:v.d?3:v.c?2:v.b?1:v.a?0:-1; if(n<0) return null; const t=['Asimtomatik.','Ringan.','Sedang.','Berat.','Mengancam jiwa.'][n];
      return {g:`Derajat ${n}`,t,p:[n>=4?'Amankan jalan napas dan pasang sten endovaskular segera; histopatologi menyusul.':n===3?'Sten endovaskular dalam waktu dekat; ambil jaringan bila aman.':'Tegakkan histopatologi lebih dahulu, lalu terapi sesuai jenis tumor.','Derajat 5 berarti kematian akibat SVKS.'].slice(0,n>=3?1:2),dx:`sindrom vena kava superior derajat ${n} (Yu)`}; }},
  cao:{h:'Derajat stenosis (Freitag)',f:[['n','pct','Penyempitan lumen (%)'],['s','typ','Jenis lesi',[['','Belum dinilai'],['intrinsik','Intrinsik'],['ekstrinsik','Ekstrinsik'],['campuran','Campuran']]],['s','loc','Lokasi',[['','Belum dinilai'],['trakea','Trakea'],['karina','Karina'],['bronkus utama','Bronkus utama']]],['c','str','Stridor atau distres napas']],
    c(v){ if(!Number.isFinite(v.pct)) return null; const n=v.pct<=0?0:v.pct<=25?1:v.pct<=50?2:v.pct<=75?3:v.pct<=90?4:5;
      return {g:`Derajat ${n}`,t:`Penyempitan ${fmt(v.pct)}%${n>=3?', obstruksi bermakna (>50%).':'.'}`,p:[v.str||n>=4?'Bronkoskopi terapeutik segera; siapkan bronkoskopi rigid dan hindari sedasi dalam sebelum jalan napas aman.':n===3?'Rencanakan bronkoskopi terapeutik dini.':'Pantau; terapi tumor sesuai histologi.',v.typ==='intrinsik'?'Lesi intrinsik: debulking (elektrokauter, APC, laser, krioterapi).':v.typ?'Komponen ekstrinsik: pertimbangkan sten saluran napas.':''],dx:`obstruksi saluran napas sentral${v.loc?' '+v.loc:''}${v.typ?' '+v.typ:''} derajat ${n}`}; }},
  hemoptisis:{h:'Kriteria hemoptisis masif',f:[['n','vol','Volume dalam 24 jam (mL)'],['n','hb','Hb (g/dL)'],['s','stop','Perdarahan sudah berhenti?',YN],['s','cons','Belum berhenti setelah 48 jam konservatif',YN],['c','life','Gangguan jalan napas, gagal napas, atau hipotensi']],
    c(v){ const r=hemoGrade(v.vol,v.hb,v.stop,v.cons,v.life); return r&&{g:r.g,t:`Alasan: ${r.why}.`,p:[r.mas?'Amankan jalan napas, sisi sakit di bawah, lalu bronkoskopi dan embolisasi arteri bronkus.':'Terapi konservatif dan CT toraks kontras; pantau volume tiap 24 jam.'],dx:r.g[0].toLowerCase()+r.g.slice(1)}; }},
  tamponade:{h:'Ukuran efusi dan tanda tamponade',f:[['n','mm','Tebal efusi perikardium saat diastol (mm)'],['c','hipo','Hipotensi atau syok'],['c','jvp','Vena jugularis meningkat'],['c','pul','Pulsus paradoksus >10 mmHg'],['c','col','Kolaps diastolik atrium atau ventrikel kanan']],
    c(v){ const n=['hipo','jvp','pul','col'].filter(k=>v[k]).length; if(!Number.isFinite(v.mm)&&!n) return null; const s=!Number.isFinite(v.mm)?'':v.mm<10?'ringan':v.mm<=20?'sedang':'besar', tam=v.hipo&&n>=2||n>=3||(v.col&&v.pul);
      return {g:`${s?`Efusi ${s}`:'Efusi perikardium'}${tam?' dengan tamponade':''}`,t:`${n} dari 4 tanda tamponade.`,p:[tam?'Perikardiosentesis segera dengan panduan ekokardiografi.':n?'Ulangi ekokardiografi dan pantau hemodinamik ketat; tamponade merupakan diagnosis klinis.':'Pantau; drainase bila bergejala atau untuk diagnosis.'],dx:`${tam?'tamponade jantung':'efusi perikardium'}${s?` dengan efusi ${s}`:''}`}; }},
  mpe:{h:'Skor LENT',f:[['n','ldh','LDH cairan pleura (U/L)'],['s','ecog','ECOG PS',[['','Belum dinilai'],['0','0'],['1','1'],['2','2'],['3','3–4']]],['n','nlr','Rasio neutrofil-limfosit darah'],['s','tum','Jenis tumor',[['2','Kanker paru atau lainnya'],['1','Payudara, ginekologi, ginjal'],['0','Mesotelioma, hematologi']]]],
    c(v){ if(!v.ecog||!Number.isFinite(v.ldh)||!Number.isFinite(v.nlr)) return null; const s=(v.ldh>1500?1:0)+ +v.ecog+(v.nlr>9?1:0)+ +v.tum, k=s<=1?['risiko rendah','319']:s<=4?['risiko sedang','130']:['risiko tinggi','44'];
      return {g:`LENT ${s}: ${k[0]}`,t:`Median kesintasan sekitar ${k[1]} hari.`,p:[s>=5?'Utamakan torakosentesis paliatif atau kateter pleura menetap agar masa rawat singkat.':'Pleurodesis talk atau kateter pleura menetap sesuai pengembangan paru dan pilihan pasien.'],dx:`efusi pleura ganas, skor LENT ${s} (${k[0]})`}; }},
  mscc:{h:'Derajat kompresi (ESCC Bilsky) dan status neurologis',f:[['s','esc','Derajat ESCC pada MRI',[['','Belum dinilai'],['0','0: tulang saja'],['1a','1a: epidural'],['1b','1b: menekan duramater'],['1c','1c: menyentuh medula'],['2','2: medula tertekan, CSS terlihat'],['3','3: medula tertekan, CSS hilang']]],['s','neu','Kemampuan berjalan',[['','Belum dinilai'],['jalan mandiri','Mandiri'],['jalan dengan bantuan','Dengan bantuan'],['tidak dapat berjalan','Tidak dapat']]],['c','sfi','Gangguan sfingter'],['c','sta','Nyeri mekanik atau kolaps vertebra (dugaan tidak stabil)']],
    c(v){ if(!v.esc&&!v.neu) return null; const hi=v.esc==='2'||v.esc==='3';
      return {g:v.esc?`ESCC derajat ${v.esc}`:'ESCC belum dinilai',t:(hi?'Kompresi derajat tinggi. ':v.esc?'Kompresi derajat rendah. ':'')+(v.neu?`Pasien ${v.neu}${v.sfi?' dengan gangguan sfingter':''}.`:''),p:['Deksametason segera bila ada defisit neurologis atau kompresi derajat tinggi.',hi?'KPKBSK (relatif radioresisten): dekompresi bedah lalu radioterapi. KPKSK (radiosensitif): radioterapi segera.':v.esc?'Radioterapi (konvensional atau stereotaktik) umumnya memadai.':'',v.sta?'Curiga tidak stabil: imobilisasi, hitung SINS, dan konsultasi bedah tulang belakang.':''],dx:`kompresi medula spinalis metastatik${v.esc?` ESCC ${v.esc}`:''}${v.neu?`, ${v.neu}`:''}${v.sfi?', gangguan sfingter':''}`}; }},
  fn:{h:'Skor MASCC',f:[['s','bur','Beban gejala',[['5','Tidak ada atau ringan'],['3','Sedang'],['0','Berat']]],['c','bp','Tekanan darah sistolik >90 mmHg (+5)'],['c','copd','Tanpa PPOK (+4)'],['c','sol','Tumor padat atau tanpa infeksi jamur sebelumnya (+4)'],['c','dry','Tanpa dehidrasi (+3)'],['c','out','Rawat jalan saat demam mulai (+3)'],['c','yng','Usia <60 tahun (+2)']],
    c(v){ const s=+v.bur+(v.bp?5:0)+(v.copd?4:0)+(v.sol?4:0)+(v.dry?3:0)+(v.out?3:0)+(v.yng?2:0), lo=s>=21;
      return {g:`MASCC ${s}: ${lo?'risiko rendah':'risiko tinggi'}`,t:lo?'Skor ≥21.':'Skor <21; lengkapi semua butir sebelum menyimpulkan.',p:[lo?'Dapat dipertimbangkan antibiotik oral atau rawat singkat bila klinis stabil dan akses pemantauan baik.':'Rawat inap dan antibiotik IV antipseudomonas dalam 1 jam.'],dx:`neutropenia febril ${lo?'risiko rendah':'risiko tinggi'} (MASCC ${s})`}; }},
  hyperca:{h:'Derajat hiperkalsemia',f:[['n','ca','Kalsium total (mg/dL)'],['n','alb','Albumin (g/dL)'],['c','sx','Delirium, dehidrasi berat, atau QT pendek']],
    c(v){ if(!Number.isFinite(v.ca)) return null; const c=corrCa(v.ca,v.alb), k=c<10.5?'':c<12?'ringan':c<14?'sedang':'berat';
      return {g:k?`Hiperkalsemia ${k}`:'Kalsium terkoreksi tidak meningkat',t:`Kalsium terkoreksi ${fmt(c,1)} mg/dL${Number.isFinite(v.alb)?'':' (albumin dianggap 4 g/dL)'}.`,p:!k?[]:[k==='berat'||v.sx?'NaCl 0,9% IV, kalsitonin 4 IU/kg tiap 12 jam selama 48–72 jam, dan antiresorptif segera.':k==='sedang'?'NaCl 0,9% IV dan antiresorptif (asam zoledronat atau denosumab).':'Hidrasi, hentikan tiazid dan suplemen kalsium, obati tumor.'],dx:k?`hiperkalsemia keganasan ${k} (Ca terkoreksi ${fmt(c,1)} mg/dL)`:''}; }},
  tls:{h:'Kriteria Cairo–Bishop',f:[['n','ua','Asam urat (mg/dL)'],['n','k','Kalium (mEq/L)'],['n','p','Fosfat (mg/dL)'],['n','ca','Kalsium terkoreksi (mg/dL)'],['n','cr','Kreatinin (kelipatan batas atas normal)','mis. 1,8'],['s','ar','Aritmia',[['0','Tidak ada'],['2','Tanpa terapi segera'],['3','Bergejala, terkendali alat/obat'],['4','Mengancam jiwa']]],['s','sz','Kejang',[['0','Tidak ada'],['2','Singkat, terkendali'],['3','Sulit terkendali'],['4','Status epileptikus']]]],
    c(v){ const L=[[v.ua>=8,'asam urat'],[v.k>=6,'kalium'],[v.p>=4.5,'fosfat'],[v.ca<=7,'kalsium']].filter(a=>a[0]).map(a=>a[1]); if(![v.ua,v.k,v.p,v.ca].some(Number.isFinite)) return null;
      const cg=!(v.cr>=1.5)?0:v.cr===1.5?1:v.cr<=3?2:v.cr<=6?3:4, g=Math.max(cg,+v.ar,+v.sz), lab=L.length>=2, cl=lab&&g>0;
      return {g:cl?`SLT klinis derajat ${g}`:lab?'SLT laboratorium':'Belum memenuhi SLT laboratorium',t:`${L.length} dari 4 kelainan (${L.join(', ')||'tidak ada'}); perlu ≥2 dalam 24 jam yang sama. Perubahan ≥25% dari nilai awal juga dihitung.`,p:[lab?'Hidrasi agresif, rasburikase (periksa G6PD), dan pantau elektrolit tiap 4–6 jam.':'Profilaksis sesuai risiko dan ulangi elektrolit tiap 8–12 jam.',cl&&g>=3?'Konsultasi nefrologi untuk dialisis.':''],dx:lab?`sindrom lisis tumor ${cl?`klinis derajat ${g}`:'laboratorium'} (Cairo–Bishop)`:''}; }}
};
const EM_REF={brain:'Gaspar L, dkk. Int J Radiat Oncol Biol Phys. 1997;37(4):745–51.',mg:'Jaretzki A, dkk. Neurology. 2000;55(1):16–23.',svc:'Yu JB, dkk. J Thorac Oncol. 2008;3(8):811–4.',cao:'Freitag L, dkk. Eur Respir J. 2007;30(1):7–12.',hemoptisis:'Kriteria Busroh, buku saku PPDS Pulmonologi.',mpe:'Clive AO, dkk. Thorax. 2014;69(12):1098–104. doi:10.1136/thoraxjnl-2014-205285',mscc:'Bilsky MH, dkk. J Neurosurg Spine. 2010;13(3):324–8.',fn:'Klastersky J, dkk. J Clin Oncol. 2000;18(16):3038–51.',tls:'Cairo MS, Bishop M. Br J Haematol. 2004;127(1):3–11.'};
window._emV={};
function emGradeHtml(k){
  const e=EM_GRADE[k]; if(!e) return '';
  const st=window._emV[k]||{}, f=([t,id,l,o])=>t==='s'?selField('em_'+id,l,o,'emRun',st[id]):t==='n'?numField('em_'+id,l,'emRun',o||''):chkField('em_'+id,l,'emRun');
  return `<div class="em-g"><h4>${e.h}</h4>${grid(e.f.filter(x=>x[0]!=='c').map(f).join(''))}${e.f.filter(x=>x[0]==='c').map(f).join('')}<div class="score-total" id="emOut" aria-live="polite"></div>${EM_REF[k]?`<p class="tn-note">Sumber: ${EM_REF[k]}</p>`:''}</div>`;
}
function emRun(){
  const k=window._oncEm, e=EM_GRADE[k], out=document.getElementById('emOut'), v={};
  if(e&&out) e.f.forEach(([t,id])=>{ const x=document.getElementById('em_'+id); v[id]=t==='c'?x.checked:t==='n'?parseFloat(x.value):x.value; });
  const r=e&&out?e.c(v):null; if(e) window._emV[k]=v;
  if(out) out.innerHTML=r?`<b>${r.g}</b>${r.t}${r.p.filter(Boolean).length?liHtml(r.p.filter(Boolean)):''}`:'Isi data untuk menentukan derajat.';
  const dx=document.getElementById('finalDx'), tail=r&&r.dx||(k&&k!=='none'&&ONC_EM[k]?ONC_EM[k].t[0].toLowerCase()+ONC_EM[k].t.slice(1).replace(/<[^>]+>/g,''):'');
  if(dx) dx.value=[window._dxBase||(tail?'':window._dxHint),tail&&`Kegawatan onkologi: ${tail}`].filter(Boolean).join('\n');
}
function emRestore(){ const v=window._emV[window._oncEm]; if(v) Object.entries(v).forEach(([id,x])=>{ const e=document.getElementById('em_'+id); if(!e) return; if(e.type==='checkbox') e.checked=!!x; else e.value=Number.isNaN(x)?'':x; }); emRun(); }
function oncEmHtml(v){
  if(!v||v==='none') return '<p class="tn-note">Tidak ada kegawatan onkologi. Bila muncul, tata laksana kegawatan didahulukan; stabilkan ABC sebelum melanjutkan terapi kanker definitif.</p>';
  const e=ONC_EM[v]; if(!e) return '';
  return `<div class="pathway-block onc-em-box"><b>${e.t}</b> <span class="pill badge-carmine">${e.k}</span>${e.risk?`<p>${e.risk}</p>`:''}${emGradeHtml(v)}<div class="em-2"><div><p><b>Tata laksana akut</b></p><ul>${e.a.map(x=>`<li>${x}</li>`).join('')}</ul></div><div><p><b>Tata laksana definitif</b></p><ul>${e.d.map(x=>`<li>${x}</li>`).join('')}</ul></div></div>${e.alg?`<button type="button" class="mini-btn" onclick="openCustom('${e.alg==='efusi'?'pleura':e.alg}')">Buka kalkulator terkait</button>`:''}<p class="tn-note">Setelah stabil, lanjutkan ke penentuan stage dan alur NCCN di bawah. Libatkan onkologi, paru, bedah, radiasi, dan ICU sesuai kebutuhan.</p></div>`;
}
function oncEmPanel(){
  const v=window._oncEm||'none';
  return `<div class="onc-em" id="oncEmWrap"><div class="field"><label for="oncEmSel">Apakah terdapat kegawatan onkologi? (urutan kepala ke kaudal, lalu sistemik)</label><select id="oncEmSel" class="clin-select" onchange="window._oncEm=this.value;renderOncEm()"><option value="none"${v==='none'?' selected':''}>Tidak ada</option>${ONC_EM_ORDER.map((k,i)=>`<option value="${k}"${k===v?' selected':''}>${i+1}. ${ONC_EM[k].t}</option>`).join('')}</select></div><div id="oncEmBox">${oncEmHtml(v)}</div></div>`;
}
document.getElementById('tnmEm').insertAdjacentHTML('beforeend',oncEmPanel());
function renderOncEm(){ const b=document.getElementById('oncEmBox'); if(b) b.innerHTML=oncEmHtml(window._oncEm); emRestore(); }
// ---------- Referensi onkologi terintegrasi (pengganti 5 alat terpisah) ----------
const SCLC_REF=PFD_DATA["onkologi"].SCLC_REF;
function refBlock(x,open){ const secs=x.sections||x.steps; return `<details class="pathway-block onc-ref"${open?' open':''}><summary><b>${x.title}</b>${x.sub?` <small class="tn-note">${x.sub}</small>`:''}</summary>${x.warning?`<div class="warning-note">${x.warning}</div>`:''}${secs.map(z=>`<h5>${z.h}</h5><ul>${z.items.map(i=>`<li>${i}</li>`).join('')}</ul>`).join('')}</details>`; }
function oncRefsHtml(){ return `<div class="tn-sub onc-refs"><h4>Referensi KPKSK terintegrasi</h4>${refBlock(SCLC_REF,false)}</div>`; }
function copyDiagnosis(id='finalDx',msg='dxCopied'){const el=document.getElementById(id),st=document.getElementById(msg);if(!el)return;const ok=()=>{if(st)st.textContent='Resume disalin.';};const fb=()=>{el.removeAttribute('readonly');el.select();try{document.execCommand('copy');ok();}catch(e){if(st)st.textContent='Salin manual: teks sudah terseleksi.';}el.setAttribute('readonly','');};navigator.clipboard?navigator.clipboard.writeText(el.value).then(ok,fb):fb();}
// ---------- v4 staging layout helpers ----------
const EGFR_CLASS=PFD_DATA["onkologi"].EGFR_CLASS;
const EGFR_SUB_TX=PFD_DATA["onkologi"].EGFR_SUB_TX;
function egfrClassBox(){
  const d=document.getElementById('lungDriver')?.value, sub=document.getElementById('lungDriverDetail')?.value;
  const on=k=>d==='egfr'&&(k===sub||(k==='ex20'&&sub==='ex20fqea')||(k==='t790m'&&sub==='c797'));
  return `<div class="tn-sub"><h4>Klasifikasi konvensional mutasi reseptor faktor pertumbuhan epidermal (<i>epidermal growth factor receptor</i>, EGFR)</h4>${EGFR_CLASS.map(g=>`<div class="eg-g"><b>${g.h}</b>${g.d?`<p>${g.d}</p>`:''}<ul>${g.items.map(([k,x])=>`<li${on(k)?' class="on"':''}>${x}</li>`).join('')}</ul></div>`).join('')}<p class="tn-note">Klasifikasi dan respons per subtipe: Robichaux 2021; Yang 2015; Cho 2020; Leonetti 2019.<sup>3–6</sup></p></div>`;
}
function syncSegRows(){ document.querySelectorAll('#view-tnm .seg-row[data-for]').forEach(r=>{ const v=document.getElementById(r.dataset.for).value; r.querySelectorAll('[data-val]').forEach(b=>b.classList.toggle('active',b.dataset.val===v)); }); }
function survData(stage){ return ({'IA1':[92.8,68.4],'IA2':[92.8,68.4],'IA3':[92.8,68.4],'IB':[92.8,68.4],'IIA':[78.7,45.1],'IIB':[78.7,45.1],'IIIA':[66.5,26.2],'IIIB':[54.3,17.3],'IVA':[31.3,5.8],'IVB':[31.3,5.8]})[stage]||null; }
function stageCardHtml(stage,t,n,m,mode,hist,extent){
  const pre={clinical:'c',pathologic:'p',yc:'yc',yp:'yp'}[mode]||'c';
  const f=(t&&n&&m)?`${pre}${t} ${n} ${m}`:'pilih T, N, M';
  const s=hist==='sclc'?null:survData(stage);
  const big=!stage?'Belum ada':stage==='Okult'?'Karsinoma okult':'Stage '+stage;
  return `<span class="tn-st-l">Stage IASLC Edisi 9</span><span class="tn-st-v${!stage||stage==='Okult'?' sm':''}">${big}</span><span class="tn-st-f mono">${f}</span>`+
    (extent?`<span class="tn-st-x${extent==='extensive'?' ext':''}">Tahap ${extent==='extensive'?'luas (<i>extensive stage</i>)':'terbatas (<i>limited stage</i>)'}</span><span class="tn-src">${extent==='limited'?'Stage I–III M0 yang dapat dicakup aman oleh radioterapi definitif.':/^M1/.test(m)?'M1a, M1b, atau M1c selalu tahap luas.':'Volume tumor/KGB atau nodul multipel terlalu luas untuk radioterapi definitif.'}</span>`:'')+
    (s?`<div class="tn-surv"><div><b class="c-pr">${s[0]}%</b><span>Kesintasan 1 tahun</span></div><div><b class="c-ok">${s[1]}%</b><span>Kesintasan 5 tahun</span></div></div><span class="tn-src">Estimasi historis KPKBSK: kohort SEER-18 AS (JAMA Oncology 2021), stadium AJCC edisi sebelumnya dipetakan ke grup stadium. Bukan kesintasan TNM 9 yang tervalidasi.</span>`:
     hist==='sclc'&&stage?`<p class="tn-src">KPKSK: tahap terbatas, median kesintasan ±1–2 tahun dengan terapi optimal; tahap luas, median ±1 tahun.</p>`:stage&&stage!=='Okult'?'<p class="tn-src">Kesintasan tidak tersedia untuk subkelompok ini pada tabel sumber.</p>':'');
}
{
  const v=document.getElementById('view-tnm');
  v.addEventListener('click',e=>{ const b=e.target.closest('.seg-row[data-for] [data-val]'); if(!b) return; const s=document.getElementById(b.closest('.seg-row').dataset.for); s.value=b.dataset.val; s.dispatchEvent(new Event('change')); syncSegRows(); });
  document.getElementById('egfrPick').addEventListener('change',e=>{ const x=e.target.value, d=document.getElementById('lungDriver'); if(x==='unknown'||x==='none') d.value=x; else { d.value='egfr'; document.getElementById('lungDriverDetail').value=x; } renderTNM(); });
  document.getElementById('ngsPick').addEventListener('change',e=>{ const x=e.target.value, a=document.getElementById('lungALK'), o=document.getElementById('lungOtherDriver');
    a.value=x==='alk'?'pos':x==='unknown'?'unknown':'neg'; o.value=OTHER_DRIVER_TX[x]?x:'none'; renderTNM(); });
  syncSegRows();
}
// ---------- Algoritma Klinis (mesin navigasi) ----------
const ALGORITHMS = PFD_DATA["algoritma"].ALGORITHMS;

// ---------- Klasifikasi PE AHA/ACC 2026 ----------
function peCatWidget(){
  const sel=(id,opts)=>`<select id="${id}" onchange="calcPeCat()">${opts.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select>`;
  return `<div class="calc-card"><h4>Kategori klinis PE (AHA/ACC 2026)</h4><div class="calc-grid">
  <div><label>Presentasi</label>${sel('peSym',[['sym','Simtomatik'],['asym','Asimtomatik / temuan insidental']])}</div>
  <div><label>Lokasi trombus</label>${sel('peSubseg',[['unknown','Tidak diketahui'],['no','Bukan subsegmental'],['yes','Subsegmental saja']])}</div>
  <div><label>Skor keparahan klinis (sPESI/PESI/Hestia/Bova)</label>${sel('peScore',[['unknown','Belum dinilai'],['low','Rendah: sPESI 0, PESI ≤85, Hestia 0, atau Bova ≤4'],['high','Meningkat: sPESI ≥1, PESI >85, Hestia ≥1, atau Bova >4']])}</div>
  <div><label>Disfungsi RV (CT RV/LV >0,9 atau ekokardiografi, mis. TAPSE <17 mm)</label>${sel('peRV',[['unknown','Belum dinilai'],['no','Tidak ada'],['yes','Ada']])}</div>
  <div><label>Biomarker jantung (troponin atau BNP/NT-proBNP)</label>${sel('peBio',[['unknown','Belum diperiksa'],['no','Normal'],['yes','Meningkat']])}</div>
  <div><label>Laktat (mmol/L, opsional)</label><input type="number" step="0.1" id="peLact" oninput="calcPeCat()"></div>
  <div><label>Hemodinamik</label>${sel('peHemo',[['normal','Normotensi, tanpa hipotensi'],['transient','Hipotensi transien/rekuren (TDS <90 atau turun >40 mmHg <15 menit, respons cairan)'],['persist','Hipotensi persisten/rekuren dengan syok kardiogenik (SCAI C)'],['refract','Syok refrakter (SCAI D–E) atau henti jantung']])}</div>
  <div><label>Status respirasi</label>${sel('peResp',[['none','Tanpa hipoksemia/takipnea'],['c','SpO2 <90%, RR ≥30, atau butuh O2'],['d','Butuh O2 >6 L/menit kanula hidung atau NRM'],['e','Butuh NIV atau ventilasi invasif']])}</div>
  </div>
  <p class="calc-sub">Tanda hipoperfusi (syok normotensif)</p>
  <div class="calc-checks">
    <label><input type="checkbox" id="peAki" onchange="calcPeCat()"> Cedera ginjal akut</label>
    <label><input type="checkbox" id="peUo" onchange="calcPeCat()"> Produksi urin &lt;0,5 mL/kg/jam</label>
    <label><input type="checkbox" id="peAms" onchange="calcPeCat()"> Perubahan status mental</label>
    <label><input type="checkbox" id="peCi" onchange="calcPeCat()"> Indeks jantung &lt;2,2 L/menit/m²</label>
    <label><input type="checkbox" id="peMap" onchange="calcPeCat()"> MAP &lt;60 mmHg</label>
  </div>
  <div id="peCatOut" class="calc-out"></div></div>`;
}
function calcPeCat(){
  const out=document.getElementById('peCatOut'); if(!out) return;
  const errs=[], L=vNum('peLact',0,30,'Laktat'); if(L.err) errs.push(L.err);
  const sym=vSel('peSym'), sub=vSel('peSubseg'), sc=vSel('peScore'), rv=vSel('peRV'), bio=vSel('peBio'), hemo=vSel('peHemo'), resp=vSel('peResp');
  const hypo=(L.v!==null&&L.v>2)||['peAki','peUo','peAms','peCi','peMap'].some(vChk);
  let cat='',note=[],tx=[];
  if(hemo==='refract') cat='E2';
  else if(hemo==='persist') cat='E1';
  else if(hemo==='transient') cat=hypo?'D2':'D1';
  else if(hypo) cat='D2';
  else if(sym==='asym') cat='A';
  else if(sc==='unknown'){ cat=''; note.push('Skor keparahan klinis belum dinilai: kategori B atau C belum dapat ditentukan. Hitung sPESI/PESI/Hestia/Bova.'); }
  else if(sc==='low'){ cat=sub==='yes'?'B1':sub==='no'?'B2':'B'; if(rv==='yes'||bio==='yes') note.push('Skor rendah tetapi RV/biomarker abnormal: perlu validasi klinis. Pertimbangkan rawat inap dan pemantauan.'); }
  else { if(rv==='unknown'||bio==='unknown'){ cat='C'; note.push('Subkategori C1/C2/C3 belum dapat ditentukan: periksa '+[rv==='unknown'?'fungsi RV':'',bio==='unknown'?'troponin/BNP':''].filter(Boolean).join(' dan ')+' serta laktat (kelas 1).'); if(rv==='yes'&&bio==='yes') cat='C3'; else if(rv==='yes'||bio==='yes') note.push('Minimal C2 karena satu parameter sudah abnormal.'); }
    else cat=(rv==='yes'&&bio==='yes')?'C3':(rv==='yes'||bio==='yes')?'C2':'C1'; }
  const L1=cat.charAt(0), lvl={none:0,c:1,d:2,e:3}[resp], need={C:1,D:2,E:3}[L1]||9;
  const R=(cat&&lvl>=need)?'R':'';
  if(cat && ['A','B'].includes(L1) && lvl>=1) note.push('Ada hipoksemia/takipnea: nilai ulang kategori; pasien dengan kebutuhan O2 umumnya tidak tergolong A/B.');
  const T={
    A:['Rawat jalan dengan alat bantu keputusan wajar (kelas 2a)','Trombolisis sistemik berbahaya (kelas 3); terapi kateter/trombektomi tidak dianjurkan'],
    B:['Pulang dini/rawat jalan wajar bila stabil dan dukungan memadai (kelas 2a)','Trombolisis sistemik berbahaya (kelas 3); terapi kateter/trombektomi tidak dianjurkan'],
    C1:['Rawat inap; periksa troponin/BNP dan laktat serta pencitraan RV (kelas 1)','Trombolisis sistemik berbahaya (kelas 3); terapi kateter/trombektomi tidak dianjurkan','Aktivasi PERT (kelas 1 untuk C–E)'],
    C2:['Rawat inap dengan pemantauan; laktat serial','Trombolisis sistemik berbahaya (kelas 3); terapi kateter/trombektomi tidak dianjurkan','Aktivasi PERT'],
    C3:['Rawat dengan pemantauan ketat (unit perawatan intermediet/ICU)','Peran trombolisis sistemik dan terapi berbasis kateter belum jelas; putuskan bersama PERT','Siapkan rencana eskalasi bila hemodinamik memburuk'],
    D1:['Terapi lanjutan dapat dipertimbangkan: trombolisis sistemik, terapi kateter, atau trombektomi mekanik','Hindari sedasi dalam dan ventilasi mekanis kecuali perlu (kelas 3)','Aktivasi PERT, pemantauan ICU'],
    D2:['Syok normotensif: terapi lanjutan dapat dipertimbangkan (trombolisis, kateter, trombektomi)','Hindari sedasi dalam dan ventilasi mekanis kecuali perlu (kelas 3)','Aktivasi PERT, pemantauan ICU, laktat serial'],
    E1:['Terapi lanjutan wajar: trombolisis sistemik, kateter, trombektomi mekanik, atau embolektomi bedah','Bila intubasi: siapkan vasopresor, inotropik, dan VA-ECMO'],
    E2:['Trombolisis sistemik wajar; VA-ECMO','Embolektomi bedah tidak dianjurkan dibanding VA-ECMO']
  };
  const key=T[cat]?cat:(L1==='B'?'B':L1==='C'?'C1':'');
  tx=key?T[key]:[];
  if(cat==='C'&&!T.C) tx=['Rawat inap; lengkapi pemeriksaan RV, troponin/BNP, dan laktat (kelas 1) untuk menentukan subkategori','Aktivasi PERT'];
  out.innerHTML=errBox(errs)+(cat?`<span class="cat">Kategori ${cat}${R}</span>`:'<span class="cat">Belum dapat diklasifikasi</span>')+
    (R?'<div>Modifier R: komponen respirasi bermakna untuk kategori ini.</div>':'')+
    (note.length?`<div class="calc-warn"><ul>${note.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'')+
    (tx.length?`<b>Arah tata laksana</b><ul>${tx.map(x=>`<li>${x}</li>`).join('')}</ul>`:'')+
    '<div style="margin-top:8px">Semua kategori: LMWH lebih dipilih daripada UFH dan DOAC daripada AVK (kelas 1), kecuali reperfusi direncanakan.</div>'+
    refLine('2026 AHA/ACC/ACCP/ACEP/CHEST/SCAI/SHM/SIR/SVM/SVN Guideline for Acute Pulmonary Embolism (Circulation 2026; DOI 10.1161/CIR.0000000000001415). Definisi subkategori diambil dari ringkasan sekunder (LITFL, CritCareEdu); validasi dengan teks lengkap. Kategori ini terpisah dari stratifikasi ESC 2019.');
}

// ---------- Infeksi pleura BTS 2023 ----------
function pleuralWidget(){
  return `<div class="calc-card"><h4>Infeksi pleura (BTS 2023)</h4><div class="calc-grid">
  <div><label>pH cairan pleura</label><input type="number" step="0.01" id="plPh" oninput="calcPleural()" placeholder="mis. 7,25"></div>
  <div><label>Glukosa cairan pleura (mg/dL)</label><input type="number" id="plGlu" oninput="calcPleural()"></div>
  <div><label>LDH cairan pleura (IU/L)</label><input type="number" id="plLdh" oninput="calcPleural()"></div>
  <div><label>Volume efusi</label><select id="plVol" onchange="calcPleural()"><option value="unknown">Belum dinilai</option><option value="small">Kecil</option><option value="moderate">Sedang</option><option value="large">Besar</option></select></div>
  <div><label>Cairan dapat diakses aman pada USG?</label><select id="plAccess" onchange="calcPleural()"><option value="unknown">Belum dinilai</option><option value="yes">Ya</option><option value="no">Tidak (terlalu sedikit/tidak aman)</option></select></div>
  </div>
  <div class="calc-checks">
    <label><input type="checkbox" id="plPus" onchange="calcPleural()"> Pus makroskopik</label>
    <label><input type="checkbox" id="plGram" onchange="calcPleural()"> Gram/biakan cairan pleura positif</label>
    <label><input type="checkbox" id="plSept" onchange="calcPleural()"> Septasi pada USG</label>
    <label><input type="checkbox" id="plLoc" onchange="calcPleural()"> Lokulasi</label>
    <label><input type="checkbox" id="plThick" onchange="calcPleural()"> Penebalan pleura / enhancement pleura pada CT kontras</label>
    <label><input type="checkbox" id="plFever" onchange="calcPleural()"> Demam/infeksi menetap atau tidak membaik dengan antibiotik</label>
  </div>
  <div id="plOut" class="calc-out"></div></div>`;
}
function calcPleural(){
  const out=document.getElementById('plOut'); if(!out) return;
  const errs=[], ph=vNum('plPh',6.0,8.0,'pH'), glu=vNum('plGlu',0,1000,'Glukosa'), ldh=vNum('plLdh',0,100000,'LDH');
  [ph,glu,ldh].forEach(x=>x.err&&errs.push(x.err));
  const vol=vSel('plVol'), acc=vSel('plAccess'), pus=vChk('plPus'), gram=vChk('plGram');
  const feats=[]; if(glu.v!==null&&glu.v<=72) feats.push('glukosa ≤72 mg/dL (4,0 mmol/L)'); if(vol==='large') feats.push('volume besar'); if(vChk('plSept')) feats.push('septasi USG'); if(vChk('plLoc')) feats.push('lokulasi'); if(vChk('plThick')) feats.push('penebalan/enhancement pleura CT'); if(vChk('plFever')) feats.push('demam/infeksi menetap');
  let risk='', act=[], warn=[];
  if(pus||gram){ risk='Empiem / infeksi pleura terbukti'; act.push('Selang dada diindikasikan'); }
  else if(ph.v!==null){
    if(ph.v<=7.20){ risk='Risiko tinggi (pH ≤7,20)'; act.push('Selang dada diindikasikan'); }
    else if(ph.v<7.40){ risk='Risiko intermediat (pH >7,20 dan <7,40)';
      if(ldh.v===null){ act.push('Periksa LDH cairan pleura untuk menentukan perlunya selang dada'); }
      else if(ldh.v>900){ act.push(`LDH ${ldh.v} IU/L (>900): pertimbangkan selang dada${feats.length?', didukung oleh '+feats.join(', '):'; cari fitur pendukung (glukosa rendah, volume besar, septasi, enhancement pleura CT, demam menetap)'}`); }
      else if(feats.length>=2){ act.push('LDH ≤900 IU/L tetapi ada beberapa fitur pendukung ('+feats.join(', ')+'): pertimbangkan selang dada berdasarkan penilaian klinis'); }
      else { act.push('Belum ada indikasi selang dada saat ini: antibiotik, nilai ulang klinis dan USG, torakosentesis ulang bila tidak membaik'); }
    } else { risk='Risiko rendah (pH ≥7,40)'; act.push('Tidak ada indikasi selang dada segera berdasarkan pH; antibiotik dan pemantauan klinis'); if(feats.length) warn.push('Ada fitur klinis/radiologis ('+feats.join(', ')+'): nilai ulang, pH tunggal tidak menyingkirkan efusi kompleks.'); }
  } else if(glu.v!==null && glu.v<60){ risk='pH tidak tersedia: glukosa <60 mg/dL (3,3 mmol/L)'; act.push('Probabilitas tinggi efusi parapneumonik kompleks; dapat dipakai untuk keputusan selang dada sesuai konteks klinis (BTS 2023)'); }
  else { risk='Belum dapat distratifikasi'; act.push('Ukur pH cairan pleura dengan analisator gas darah (bukan pada pus)'); }
  const wantsDrain=act.some(a=>/diindikasikan|pertimbangkan selang dada|keputusan selang dada/.test(a));
  if(wantsDrain && acc!=='yes'){ warn.push(acc==='no'?'Cairan tidak dapat diakses aman: JANGAN pasang selang dada sekarang. Lanjutkan antibiotik, ulangi USG/CT, pertimbangkan drainase dengan panduan radiologi intervensi atau konsultasi bedah toraks.':'Akses cairan belum dinilai: pastikan dengan USG bahwa volume cairan aman sebelum memasang selang dada.'); }
  if(wantsDrain && acc==='yes') act.push('Selang dada berdiameter kecil ≤14F dengan panduan USG; tPA/DNase bila koleksi residual; VATS bila gagal terapi medis');
  if(vChk('plLoc')||vChk('plSept')) warn.push('Septasi/lokulasi bukan pemicu tunggal selang dada menurut BTS 2023, tetapi mendukung keputusan selang dada pada risiko intermediat.');
  warn.push('Sampel pH: anaerob, tanpa kontaminasi lidokain/heparin (menurunkan pH), segera dianalisis (penundaan menaikkan pH). Artritis reumatoid dan keganasan dapat menyerupai pH rendah.');
  out.innerHTML=errBox(errs)+`<span class="cat">${risk}</span><ul>${act.map(x=>`<li>${x}</li>`).join('')}</ul>`+(warn.length?`<div class="calc-warn"><ul>${warn.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'')+refLine('BTS Guideline for Pleural Disease, Roberts dkk., Thorax 2023;78(Suppl 3):s1–s42. Ambang glukosa: 4,0 mmol/L sebagai fitur pendukung; 3,3 mmol/L bila pH tidak tersedia.');
}

// ---------- ARDS checklist ----------
window._ards=window._ards||{};
const ARDS_ITEMS=[['lpv','Ventilasi protektif paru optimal (VT 4–8 mL/kg BB prediksi)'],['pplat','Tekanan plateau ≤30 cmH2O dievaluasi'],['peep','PEEP dioptimalkan (PEEP lebih tinggi tanpa RM berkepanjangan)'],['prone','Posisi pronasi >12 jam/hari (bila indikasi)'],['nmb','Blokade neuromuskular (bila indikasi)'],['ster','Kortikosteroid (bila indikasi, ≤14 hari sejak awitan)'],['hemo','Evaluasi hemodinamik dan fungsi RV'],['comp','Evaluasi komplikasi ventilasi (barotrauma, VAP, auto-PEEP)']];
function ardsWidget(){
  const st=[['todo','Belum dilakukan'],['done','Sudah dilakukan'],['ci','Kontraindikasi'],['na','Tidak tersedia / tidak indikasi']];
  return `<div class="calc-card"><h4>Status intervensi (independen)</h4>${ARDS_ITEMS.map(([k,l])=>`<div class="st-row"><span>${l}</span><select id="ard_${k}" onchange="calcArds()">${st.map(o=>`<option value="${o[0]}" ${(window._ards[k]||'todo')===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div>`).join('')}
  <p class="calc-sub">Nilai ulang saat ini</p><div class="calc-grid">
  <div><label>P/F (mmHg)</label><input type="number" id="ardPF" oninput="calcArds()" value="${window._ards.pf||''}"></div>
  <div><label>Tekanan plateau (cmH2O)</label><input type="number" id="ardPplat" oninput="calcArds()" value="${window._ards.pplat||''}"></div>
  <div><label>PEEP (cmH2O)</label><input type="number" id="ardPeep" oninput="calcArds()" value="${window._ards.peep||''}"></div>
  <div><label>Volume tidal (mL)</label><input type="number" id="ardVt" oninput="calcArds()" value="${window._ards.vt||''}"></div>
  <div><label>PaCO2 (mmHg)</label><input type="number" id="ardCo2" oninput="calcArds()" value="${window._ards.co2||''}"></div>
  <div><label>pH arteri</label><input type="number" step="0.01" id="ardPh" oninput="calcArds()" value="${window._ards.ph||''}"></div>
  <div><label>Durasi P/F rendah (jam)</label><input type="number" id="ardHrs" oninput="calcArds()" value="${window._ards.hrs||''}"></div>
  <div><label>Kebutuhan vasopresor</label><select id="ardVaso" onchange="calcArds()"><option value="none">Tidak ada</option><option value="low">Dosis rendah/stabil</option><option value="high">Meningkat/tinggi</option></select></div>
  </div><div id="ardOut" class="calc-out"></div></div>`;
}
function calcArds(){
  const out=document.getElementById('ardOut'); if(!out) return;
  ARDS_ITEMS.forEach(([k])=>window._ards[k]=vSel('ard_'+k,'todo'));
  const errs=[], pf=vNum('ardPF',20,700,'P/F'), pl=vNum('ardPplat',5,80,'Plateau'), pe=vNum('ardPeep',0,30,'PEEP'), vt=vNum('ardVt',100,1500,'Volume tidal'), co2=vNum('ardCo2',10,200,'PaCO2'), ph=vNum('ardPh',6.5,7.8,'pH'), hrs=vNum('ardHrs',0,240,'Durasi');
  [pf,pl,pe,vt,co2,ph,hrs].forEach(x=>x.err&&errs.push(x.err));
  Object.assign(window._ards,{pf:pf.v||'',pplat:pl.v||'',peep:pe.v||'',vt:vt.v||'',co2:co2.v||'',ph:ph.v||'',hrs:hrs.v||''});
  const lines=[], dp=(pl.v!==null&&pe.v!==null)?pl.v-pe.v:null, crs=(dp&&vt.v)?vt.v/dp:null;
  if(pl.v!==null) lines.push(`Tekanan plateau ${pl.v} cmH2O ${pl.v>30?'(>30: turunkan VT)':'(target ≤30 tercapai)'}`);
  if(dp!==null) lines.push(`Driving pressure ${dp} cmH2O ${dp>=15?'(≥15: pertimbangkan turunkan VT)':'(<15)'}`);
  if(crs) lines.push(`Komplians statis ±${crs.toFixed(0)} mL/cmH2O`);
  const pending=ARDS_ITEMS.filter(([k])=>window._ards[k]==='todo').map(x=>x[1]);
  const severe=pf.v!==null&&pf.v<150;
  let verdict='';
  if(pf.v===null) verdict='Isi P/F untuk menilai respons.';
  else if(!severe) verdict='P/F ≥150: tidak tergolong hipoksemia refrakter. Lanjutkan ventilasi protektif dan nilai penyapihan.';
  else if(pending.length) verdict=`Belum dapat disebut refrakter: masih ada intervensi yang belum dilakukan atau belum diputuskan (${pending.length}).`;
  else verdict='Semua intervensi yang sesuai telah dilakukan/dinilai dan P/F masih <150: hipoksemia refrakter. Evaluasi kandidat VV-ECMO di pusat berpengalaman.';
  const ecmo=(pf.v!==null&&((pf.v<80&&(hrs.v||0)>=6)||(pf.v<50&&(hrs.v||0)>=3)))||(ph.v!==null&&co2.v!==null&&ph.v<7.25&&co2.v>=60&&(hrs.v||0)>=6);
  out.innerHTML=errBox(errs)+`<span class="cat">${severe&&!pending.length?'Hipoksemia refrakter':'Status saat ini'}</span><div>${verdict}</div>`+
    (pending.length&&severe?`<b>Belum dilakukan</b><ul>${pending.map(x=>`<li>${x}</li>`).join('')}</ul>`:'')+
    (lines.length?`<b>Mekanik</b><ul>${lines.map(x=>`<li>${x}</li>`).join('')}</ul>`:'')+
    (ecmo?'<div class="calc-warn">Memenuhi ambang kriteria EOLIA untuk evaluasi VV-ECMO (P/F <80 ≥6 jam, P/F <50 ≥3 jam, atau pH <7,25 dengan PaCO2 ≥60 ≥6 jam). Keputusan berdasarkan seleksi pasien dan pusat ECMO.</div>':'')+
    (vSel('ardVaso')==='high'?'<div class="calc-warn">Kebutuhan vasopresor meningkat: nilai fungsi RV (cor pulmonale akut), PEEP berlebih, dan sepsis.</div>':'')+
    refLine('ATS Clinical Practice Guideline ARDS 2024 (Qadir dkk., AJRCCM 2024); Global Definition of ARDS (Matthay dkk., AJRCCM 2024); EOLIA (Combes dkk., NEJM 2018).');
}
// ---------- Derajat eksaserbasi asma ----------
function asthmaSevWidget(){
  return `<div class="calc-card"><h4>Derajat eksaserbasi (GINA 2026, Gambar 9)</h4><div class="calc-grid">
  <div><label>Bicara dan posisi</label><select id="asSpeak" onchange="calcAsthmaSev()"><option value="sentences">Bicara kalimat, bisa berbaring</option><option value="phrases">Bicara frasa, lebih suka duduk</option><option value="none">Tidak mampu bicara, minum, atau berbaring</option></select></div>
  <div><label>Kesadaran</label><select id="asCons" onchange="calcAsthmaSev()"><option value="alert">Sadar, tidak gelisah</option><option value="drowsy">Mengantuk atau bingung</option></select></div>
  <div><label>Frekuensi napas (/menit)</label><input type="number" id="asRR" oninput="calcAsthmaSev()"></div>
  <div><label>Denyut jantung (/menit)</label><input type="number" id="asHR" oninput="calcAsthmaSev()"></div>
  <div><label>SpO2 (%)</label><input type="number" id="asSp" oninput="calcAsthmaSev()"></div>
  <div><label>SpO2 diukur pada</label><select id="asO2" onchange="calcAsthmaSev()"><option value="air">Udara ruang</option><option value="o2">Oksigen suplemental</option></select></div>
  <div><label>APE (% terbaik/prediksi)</label><input type="number" id="asPef" oninput="calcAsthmaSev()"></div>
  </div><details class="calc-sub" style="margin:6px 0"><summary>Hitung % APE dari prediksi Pneumobile</summary><div class="calc-grid">
  <div><label>Jenis kelamin</label><select id="asPnmSex" onchange="asPnmCalc()"><option value="m">Laki-laki</option><option value="f">Perempuan</option></select></div>
  <div><label>Usia (tahun)</label><input type="number" id="asPnmAge" oninput="asPnmCalc()"></div>
  <div><label>Tinggi (cm)</label><input type="number" id="asPnmHt" oninput="asPnmCalc()"></div>
  <div><label>APE aktual (L/menit)</label><input type="number" id="asPnmApe" oninput="asPnmCalc()"></div></div><div id="asPnmOut" class="calc-sub"></div></details><div class="calc-checks">
  <label><input type="checkbox" id="asAcc" onchange="calcAsthmaSev()"> Penggunaan otot bantu napas</label>
  <label><input type="checkbox" id="asSilent" onchange="calcAsthmaSev()"> Dada senyap (<i>silent chest</i>) atau suara napas sangat lemah</label>
  <label><input type="checkbox" id="asCyan" onchange="calcAsthmaSev()"> Sianosis</label>
  <label><input type="checkbox" id="asAna" onchange="calcAsthmaSev()"> Gambaran anafilaksis</label>
  </div><div id="asOut" class="calc-out"></div></div>`;
}
function asPnmCalc(){ const P=pnmPred(document.getElementById('asPnmSex')?.value,parseFloat(document.getElementById('asPnmAge')?.value),parseFloat(document.getElementById('asPnmHt')?.value)), a=parseFloat(document.getElementById('asPnmApe')?.value), o=document.getElementById('asPnmOut'); if(!o) return; if(!P){o.textContent='Isi usia dan tinggi badan.';return;} if(!(a>0)){o.textContent=`APE prediksi ${P.apeMin.toFixed(0)} L/menit.`;return;} const pct=Math.round(a/P.apeMin*100); document.getElementById('asPef').value=pct; o.textContent=`APE prediksi ${P.apeMin.toFixed(0)} L/menit; APE aktual = ${pct}% prediksi (diisikan otomatis).`; calcAsthmaSev(); }
function calcAsthmaSev(){
  const out=document.getElementById('asOut'); if(!out) return;
  const errs=[], rr=vNum('asRR',4,80,'Frekuensi napas'), hr=vNum('asHR',20,250,'Denyut jantung'), sp=vNum('asSp',40,100,'SpO2'), pef=vNum('asPef',5,150,'APE');
  [rr,hr,sp,pef].forEach(x=>x.err&&errs.push(x.err));
  const air=vSel('asO2')==='air', spk=vSel('asSpeak');
  const acute=[], sev=[], mod=[];
  if(vSel('asCons')==='drowsy') acute.push('mengantuk/bingung'); if(vChk('asCyan')) acute.push('sianosis');
  if(spk==='none') sev.push('tidak mampu bicara, minum, atau berbaring'); if(vChk('asSilent')) sev.push('dada senyap'); if(rr.v!==null&&rr.v>30) sev.push('frekuensi napas >30'); if(sp.v!==null&&air&&sp.v<92) sev.push('SpO2 <92% udara ruang'); if(pef.v!==null&&pef.v<50) sev.push('APE <50%');
  if(spk==='phrases') mod.push('bicara frasa, lebih suka duduk'); if(vChk('asAcc')) mod.push('otot bantu napas'); if(sp.v!==null&&air&&sp.v>=92&&sp.v<94) mod.push('SpO2 92–93%'); if(pef.v!==null&&pef.v>=50&&pef.v<=70) mod.push('APE 50–70%');
  let cat, basis;
  if(acute.length){ cat='Mengancam jiwa akut'; basis=acute.concat(sev); }
  else if(sev.length){ cat='Berat atau mengancam jiwa'; basis=sev; }
  else if(mod.length){ cat='Sedang'; basis=mod; }
  else if(sp.v!==null&&air) { cat='Ringan'; basis=['bicara kalimat, tanpa otot bantu, SpO2 ≥94%'+(pef.v!==null?', APE >70%':'')]; }
  else { cat='Belum dapat ditentukan'; basis=[]; }
  const icu=vSel('asCons')==='drowsy'||vChk('asSilent');
  const o2=sp.v===null?'SpO2 belum diisi.':!air?'Sudah dengan oksigen: titrasi ke target 92–95%; turunkan bila >95%.':sp.v<92?'SpO2 <92%: berikan oksigen, titrasi ke target 92–95%.':'Oksigen bila perlu dan tersedia; target 92–95%.';
  const tx={ 'Ringan':'Salbutamol 4 semprot pMDI + spacer atau budesonid-formoterol 160/4,5 mcg 2 semprot; ulangi sekali setelah 30–60 menit bila perlu. OCS tidak diperlukan.',
    'Sedang':'Salbutamol 4–6 semprot pMDI + spacer (atau 2,5 mg nebulisasi) hingga 3 kali, jarak 20–30 menit; ipratropium 4 semprot bersama salbutamol hingga 3 kali bila perlu dan tersedia; mulai OCS (dewasa prednisolon 40–50 mg pagi hari 5–7 hari; anak 1–2 mg/kg maks. 40 mg 3–5 hari).',
    'Berat atau mengancam jiwa':'Rujuk ke fasilitas akut, mulai terapi segera: salbutamol 6–10 semprot (atau 5 mg nebulisasi) ulangi tiap 20–30 menit; ipratropium 4 semprot tiap pemberian salbutamol hingga 3 kali; oksigen target 92–95%; kortikosteroid sistemik; pantau kontinu.',
    'Mengancam jiwa akut':'Terapi seperti derajat berat dan rujuk ke ICU.'};
  out.innerHTML=errBox(errs)+`<span class="cat">${cat}</span>`+(basis.length?`<div>Dasar: ${basis.join(', ')}</div>`:'<div class="calc-warn">Data belum lengkap: isi SpO2 udara ruang. Nilai yang kosong tidak dianggap normal.</div>')+
    (vChk('asAna')?'<div class="calc-warn"><b>Anafilaksis dengan asma: berikan epinefrin (IM atau nasal) lebih dahulu.</b></div>':'')+
    (icu?'<div class="calc-warn">Pindah ke ICU bila mengantuk, bingung, atau silent chest (GINA 2026).</div>':'')+
    (tx[cat]?`<div style="margin-top:6px"><b>Terapi awal:</b> ${tx[cat]}</div>`:'')+
    `<div style="margin-top:6px"><b>Oksigen:</b> ${o2}</div><div class="calc-sub">Jangan rutin foto toraks, AGD, atau antibiotik; jangan beri sedatif. Oksimetri dapat menilai terlalu tinggi pada kulit gelap; sesuaikan target di ketinggian. Anak &lt;18 tahun: gunakan skor klinis tervalidasi (mis. PRAM).</div>`+refLine('GINA 2026 Summary Guide, Gambar 9: tata laksana eksaserbasi asma di layanan primer.');
}
// ---------- Eksaserbasi PPOK ----------
function copdExacWidget(){
  return `<div class="calc-card"><h4>Derajat eksaserbasi PPOK (Rome) dan AGD</h4><div class="calc-grid">
  <div><label>Sesak VAS (0–10)</label><input type="number" id="cxVas" oninput="calcCopdExac()"></div>
  <div><label>Frekuensi napas (/menit)</label><input type="number" id="cxRR" oninput="calcCopdExac()"></div>
  <div><label>Denyut jantung (/menit)</label><input type="number" id="cxHR" oninput="calcCopdExac()"></div>
  <div><label>SpO2 istirahat (udara ruang atau O2 biasa) (%)</label><input type="number" id="cxSp" oninput="calcCopdExac()"></div>
  <div><label>Penurunan SpO2 dari biasa (%)</label><input type="number" id="cxDrop" oninput="calcCopdExac()"></div>
  <div><label>CRP (mg/L)</label><input type="number" id="cxCrp" oninput="calcCopdExac()"></div>
  <div><label>SpO2/AGD diambil pada</label><select id="cxO2" onchange="calcCopdExac()"><option value="air">Udara ruang</option><option value="usual">Oksigen dosis biasa (LTOT)</option><option value="o2">Oksigen suplemental baru</option></select></div>
  <div><label>Alat dan aliran/FiO2</label><select id="cxDev" onchange="calcCopdExac()"><option value="">Tidak ada / tidak diketahui</option><option value="nc">Kanula hidung</option><option value="venturi">Masker Venturi</option><option value="mask">Masker sederhana/NRM</option><option value="hfnc">HFNC</option><option value="niv">NIV</option></select></div>
  <div><label>FiO2 (%) bila diketahui</label><input type="number" id="cxFio2" oninput="calcCopdExac()"></div>
  <div><label>Respons O2 via Venturi (rawat inap)</label><select id="cxVent" onchange="calcCopdExac()"><option value="">Belum dinilai</option><option value="low">Membaik dengan FiO2 24–35%</option><option value="high">Membaik dengan FiO2 &gt;35%</option><option value="fail">Tidak membaik / butuh FiO2 &gt;40%</option></select></div>
  <div><label>pH arteri</label><input type="number" step="0.01" id="cxPh" oninput="calcCopdExac()"></div>
  <div><label>PaCO2 (mmHg)</label><input type="number" id="cxCo2" oninput="calcCopdExac()"></div>
  <div><label>PaO2 (mmHg)</label><input type="number" id="cxO2a" oninput="calcCopdExac()"></div>
  <div><label>HCO3 (mmol/L)</label><input type="number" step="0.1" id="cxHco3" oninput="calcCopdExac()"></div>
  </div><div class="calc-checks">
  <label><input type="checkbox" id="cxChronic" onchange="calcCopdExac()"> Riwayat hiperkapnia kronik</label>
  <label><input type="checkbox" id="cxDistress" onchange="calcCopdExac()"> Distres napas: otot bantu, paradoks abdomen</label>
  <label><input type="checkbox" id="cxAms" onchange="calcCopdExac()"> Penurunan kesadaran / tidak kooperatif</label>
  <label><input type="checkbox" id="cxArrest" onchange="calcCopdExac()"> Henti napas/jantung, aspirasi masif, atau hemodinamik sangat tidak stabil</label>
  <label><input type="checkbox" id="cxNivFail" onchange="calcCopdExac()"> Gagal/intoleran NIV</label>
  </div><div id="cxOut" class="calc-out"></div></div>`;
}
function calcCopdExac(){
  const out=document.getElementById('cxOut'); if(!out) return;
  const errs=[], g=(id,a,b,l)=>{const r=vNum(id,a,b,l); if(r.err) errs.push(r.err); return r.v;};
  const vas=g('cxVas',0,10,'VAS'), rr=g('cxRR',4,80,'RR'), hr=g('cxHR',20,250,'HR'), sp=g('cxSp',40,100,'SpO2'), drop=g('cxDrop',0,60,'Penurunan SpO2'), crp=g('cxCrp',0,600,'CRP'), fio2=g('cxFio2',21,100,'FiO2'), ph=g('cxPh',6.6,7.8,'pH'), co2=g('cxCo2',10,200,'PaCO2'), po2=g('cxO2a',20,600,'PaO2'), hco3=g('cxHco3',5,60,'HCO3');
  const o2=vSel('cxO2'), vent=vSel('cxVent');
  const crit=[[vas,v=>v>=5,'VAS ≥5'],[rr,v=>v>=24,'RR ≥24'],[hr,v=>v>=95,'HR ≥95'],[sp,(v)=>v<92||(drop!==null&&drop>3),'SaO2 <92% dan/atau turun >3%'],[crp,v=>v>=10,'CRP ≥10 mg/L']];
  const known=crit.filter(c=>c[0]!==null), met=known.filter(c=>c[1](c[0])).map(c=>c[2]);
  const acid=(ph!==null&&co2!==null&&ph<7.35&&co2>45), hyperc=co2!==null&&co2>45;
  const roomAir=o2!=='o2';
  const hypoxSev=po2!==null&&po2<=60&&roomAir;
  const clinicalKnown=[vas,rr,hr,sp].filter(x=>x!==null).length; // CRP: bila tersedia
  let sev;
  if(met.length>=3&&(acid||hypoxSev)) sev='Berat';
  else if(acid) sev='Berat';
  else if(met.length>=3) sev='Sedang';
  else if(clinicalKnown===4&&(met.length+(5-known.length))<3) sev='Ringan';
  else sev='Belum dapat ditentukan';
  const lines=[];
  if(sev==='Belum dapat ditentukan') lines.push(`Baru ${known.length}/5 parameter Rome terisi (${met.length} abnormal). Nilai yang kosong tidak dianggap normal; CRP boleh kosong bila tidak tersedia.`);
  else lines.push(`Kriteria terpenuhi: ${met.length?met.join(', '):'tidak ada'}${acid?'; hiperkapnia dengan asidosis (PaCO2 >45 dan pH <7,35)':''}${hypoxSev&&met.length>=3?'; hipoksemia PaO2 ≤60 mmHg':''}.`);
  if(sev==='Sedang') lines.push('Pada derajat sedang, AGD (bila diambil) dapat menunjukkan hipoksemia PaO2 70–80 mmHg (GOLD 2027, Gambar 4.2).'+(po2!==null&&po2<=60&&!roomAir?' PaO2 ≤60 diukur dengan O2 suplemental baru: tidak dipakai untuk menaikkan derajat.':''));
  if(sev==='Berat') lines.push('Derajat berat: gambaran klinis seperti sedang ditambah hipoksemia PaO2 ≤60 mmHg dan/atau hiperkapnia dengan asidosis (PaCO2 >45 dan pH <7,35).');
  if(sev==='Ringan') lines.push('Ringan: VAS <5, RR <24, HR <95, SaO2 ≥92% (udara ruang atau O2 biasa) dengan penurunan ≤3%, CRP <10 mg/L bila tersedia. Rome: <3 dari 5 kriteria.');
  if(ph!==null&&co2!==null){
    let t='';
    if(co2>45){ if(ph<7.35) t=(hco3!==null&&hco3>30)||vChk('cxChronic')?'Asidosis respiratorik akut pada kronik (acute-on-chronic)':'Asidosis respiratorik akut'; else t=(hco3!==null&&hco3>28)?'Hiperkapnia kronik terkompensasi':'Hiperkapnia tanpa asidosis'; }
    else t='Tanpa hiperkapnia';
    lines.push(`AGD: ${t}${ph<=7.25?'; asidosis berat (pH ≤7,25)':''}.`);
  }
  if(po2!==null&&fio2!==null) lines.push(`P/F ${Math.round(po2/(fio2/100))} (PaO2 ${po2} pada FiO2 ${fio2}%).`);
  if(o2==='o2'&&(po2!==null||sp!==null)) lines.push('<span style="color:var(--red,#c1121f)">SpO2/PaO2 diukur dengan oksigen suplemental baru: jangan ditafsirkan seperti udara ruang. Catat alat dan aliran/FiO2.</span>');
  // klasifikasi rawat inap GOLD 2027
  let hosp=null;
  const anyHosp=rr!==null||hr!==null||co2!==null||vent||vChk('cxAms')||vChk('cxDistress');
  if(anyHosp){
    if(vChk('cxAms')||vent==='fail'||(co2!==null&&co2>60)||(ph!==null&&ph<=7.25)) hosp='Gagal ventilasi (ventilatory failure)';
    else if((rr!==null&&rr>24)||(hr!==null&&hr>95)||vChk('cxDistress')||vent==='high'||(co2!==null&&co2>=50)||(vChk('cxChronic')&&hyperc)) hosp='Gagal napas tanpa ancaman jiwa';
    else hosp='Tanpa gagal napas';
  }
  const niv=(ph!==null&&co2!==null&&ph<=7.35&&co2>=45)||vChk('cxDistress');
  const imv=vChk('cxArrest')||vChk('cxNivFail')||(vChk('cxAms')&&acid)||(ph!==null&&ph<7.25&&vChk('cxAms'));
  const act=[];
  act.push('Oksigen terkontrol: target SpO2 88–92%; AGD ulang 30–60 menit setelah mulai/ubah O2');
  if(sev!=='Ringan'&&sev!=='Belum dapat ditentukan') act.push('SABA ± antikolinergik kerja pendek; kortikosteroid sistemik hingga 5 hari (prednison 40 mg); antibiotik total 5 hari bila dahak purulen/indikasi; metilxantin tidak dianjurkan');
  if(imv) act.push('<b>Indikasi ventilasi invasif</b>: gagal/intoleran NIV, henti napas/jantung, penurunan kesadaran berat, aspirasi masif, hemodinamik tidak stabil');
  else if(niv) act.push('<b>Indikasi NIV</b> (pH ≤7,35 dan PaCO2 ≥45 mmHg, atau sesak berat dengan kelelahan otot napas); HFNT juga diindikasikan pada gagal napas akut; evaluasi ulang AGD dalam 1–2 jam');
  out.innerHTML=errBox(errs)+`<span class="cat">${sev}</span><ul>${lines.map(x=>`<li>${x}</li>`).join('')}</ul>`+
   (hosp?`<b>Klasifikasi pasien rawat inap:</b> ${hosp}<div class="calc-sub">Tanpa gagal napas: RR ≤24, HR ≤95, tanpa otot bantu, status mental normal, hipoksemia membaik dengan Venturi 24–35%, PaCO2 tidak naik. Gagal napas: RR >24, HR >95, otot bantu, status mental baik, butuh Venturi >35%, PaCO2 naik dari dasar atau 50–60. Gagal ventilasi: perubahan status mental akut, hipoksemia tidak membaik atau butuh FiO2 >40%, PaCO2 >60 atau naik dari dasar, dan asidosis pH ≤7,25.</div>`:'')+
   `<b>Tindakan</b><ul>${act.map(x=>`<li>${x}</li>`).join('')}</ul>`+
   '<div class="calc-warn">Di layanan tanpa laboratorium (mis. layanan primer), derajat dapat dinilai dengan VAS, RR, HR, dan SaO2 saja.</div>'+refLine('GOLD 2027 Report, Gambar 4.2 dan klasifikasi rawat inap; Celli dkk., Am J Respir Crit Care Med 2021;204:1251–8; ERS/ATS NIV guideline 2017.');
}
// ---------- CAP: durasi antibiotik & kortikosteroid ----------
function capDurWidget(){
  return `<div class="calc-card"><h4>CAP: durasi antibiotik dan kortikosteroid (ATS 2025)</h4><div class="calc-grid">
  <div><label>Tempat perawatan / derajat</label><select id="cdSet" onchange="calcCapDur()"><option value="out">Rawat jalan</option><option value="inns">Rawat inap, CAP non-berat</option><option value="insev">Rawat inap, CAP berat (kriteria ATS/IDSA)</option></select></div>
  <div><label>Kondisi khusus</label><select id="cdSpec" onchange="calcCapDur()"><option value="none">Tidak ada</option><option value="shock">Dengan syok septik</option><option value="resp">Dengan gagal napas</option></select></div>
  </div><p class="calc-sub">Stabilitas klinis (semua terpenuhi)</p><div class="calc-checks">
  <label><input type="checkbox" id="cdT" onchange="calcCapDur()"> Suhu ≤37,8 °C</label><label><input type="checkbox" id="cdHR" onchange="calcCapDur()"> HR ≤100/menit</label><label><input type="checkbox" id="cdRR" onchange="calcCapDur()"> RR ≤24/menit</label><label><input type="checkbox" id="cdBP" onchange="calcCapDur()"> TDS ≥90 mmHg</label><label><input type="checkbox" id="cdOx" onchange="calcCapDur()"> SpO2 ≥90% atau PaO2 ≥60 udara ruang</label><label><input type="checkbox" id="cdPO" onchange="calcCapDur()"> Asupan oral baik</label><label><input type="checkbox" id="cdMS" onchange="calcCapDur()"> Status mental normal</label>
  </div><p class="calc-sub">Faktor yang memperpanjang durasi</p><div class="calc-checks">
  <label><input type="checkbox" id="cdComp" onchange="calcCapDur()"> Komplikasi (empiem, abses, meningitis, endokarditis)</label><label><input type="checkbox" id="cdPath" onchange="calcCapDur()"> Patogen perlu terapi lebih lama (S. aureus/MRSA, P. aeruginosa, bakteremia)</label><label><input type="checkbox" id="cdHost" onchange="calcCapDur()"> Imunokompromais / beban penyakit tinggi</label><label><input type="checkbox" id="cdMDR" onchange="calcCapDur()"> Risiko organisme MDR</label>
  </div><p class="calc-sub">Peringatan kortikosteroid</p><div class="calc-checks">
  <label><input type="checkbox" id="cdFlu" onchange="calcCapDur()"> Influenza</label><label><input type="checkbox" id="cdFung" onchange="calcCapDur()"> Infeksi jamur invasif (mis. aspergilosis)</label><label><input type="checkbox" id="cdDM" onchange="calcCapDur()"> Diabetes tidak terkontrol</label><label><input type="checkbox" id="cdGI" onchange="calcCapDur()"> Perdarahan saluran cerna (baru)</label><label><input type="checkbox" id="cdOther" onchange="calcCapDur()"> Risiko efek samping steroid lain</label>
  </div><div id="cdOut" class="calc-out"></div></div>`;
}
function calcCapDur(){
  const out=document.getElementById('cdOut'); if(!out) return;
  const set=vSel('cdSet'), spec=vSel('cdSpec'), stable=['cdT','cdHR','cdRR','cdBP','cdOx','cdPO','cdMS'].every(vChk), longer=['cdComp','cdPath','cdHost','cdMDR'].some(vChk);
  const severe=set==='insev'||spec!=='none';
  let dur;
  if(!stable) dur='Belum stabil klinis: lanjutkan antibiotik dan nilai ulang tiap hari. Durasi dihitung setelah stabilitas tercapai.';
  else if(longer) dur='Ada komplikasi/patogen/faktor host: durasi lebih panjang dan individual (mis. 7–14 hari atau lebih sesuai sumber infeksi). Kursus singkat tidak berlaku.';
  else if(severe) dur='CAP berat yang sudah stabil: <b>minimal 5 hari</b> (ATS 2025, rekomendasi kuat).';
  else dur='Stabil klinis, non-berat: <b>kurang dari 5 hari, minimal 3 hari</b> (ATS 2025, kondisional).';
  const ci=[['cdFlu','influenza'],['cdFung','infeksi jamur invasif'],['cdDM','diabetes tidak terkontrol'],['cdGI','perdarahan saluran cerna'],['cdOther','risiko efek samping lain']].filter(x=>vChk(x[0])).map(x=>x[1]);
  let st;
  if(!severe) st='CAP non-berat: <b>jangan berikan kortikosteroid sistemik rutin</b> (ATS 2025, rekomendasi kuat).';
  else if(ci.length) st=`CAP berat dengan ${ci.join(', ')}: kortikosteroid <b>tidak otomatis</b>; ${vChk('cdFlu')||vChk('cdFung')?'umumnya dihindari (influenza/jamur dikecualikan dari bukti).':'pertimbangkan manfaat-risiko secara individual.'}`;
  else st='CAP berat: kortikosteroid sistemik <b>dapat dipertimbangkan</b> (ATS 2025, kondisional), terutama bila dimulai ≤24 jam sejak memenuhi kriteria berat, di ICU, dengan gagal napas atau penanda inflamasi tinggi. Contoh: hidrokortison 200 mg/hari (CAPE COD).';
  if(spec==='shock') st+=' Syok septik: ikuti juga panduan sepsis (hidrokortison 200 mg/hari).';
  renderCapTx();
  out.innerHTML=`<span class="cat">${severe?'CAP berat':set==='out'?'CAP rawat jalan':'CAP non-berat rawat inap'}</span><b>Durasi antibiotik</b><div>${dur}</div><b style="display:block;margin-top:8px">Kortikosteroid</b><div>${st}</div>`+refLine('ATS Clinical Practice Guideline: Diagnosis and Management of Community-acquired Pneumonia (Am J Respir Crit Care Med 2025;212:24–). Kriteria stabilitas klinis menurut ATS/IDSA 2019.');
}
// ---------- Validasi input umum ----------
function vNum(id,min,max,label){
  const el=document.getElementById(id); if(!el) return {v:null,err:null};
  const raw=(el.value||'').trim(); if(raw==='') return {v:null,err:null};
  const v=parseFloat(raw.replace(',','.'));
  if(!Number.isFinite(v)) return {v:null,err:`${label}: bukan angka.`};
  if(v<min||v>max) return {v:null,err:`${label}: ${v} di luar rentang yang masuk akal (${min}–${max}). Nilai diabaikan.`};
  return {v,err:null};
}
function vSel(id,def){ const el=document.getElementById(id); return el?el.value:(def||'unknown'); }
function vChk(id){ const el=document.getElementById(id); return !!(el&&el.checked); }
function errBox(errs){ return errs.length?`<div class="calc-warn"><b>Periksa input:</b><ul>${errs.map(e=>`<li>${e}</li>`).join('')}</ul></div>`:''; }
function refLine(t){ return `<div class="calc-ref"><b>Referensi:</b> ${t}</div>`; }

// ================= HOME CATEGORIES (A-H) =================
const TOOLS = PFD_DATA["alat"].TOOLS;
const CATEGORIES = PFD_DATA["alat"].CATEGORIES;
const SVG_I=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const STAR_ON='<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
const STAR_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
const CHEV=SVG_I('<path d="m9 18 6-6-6-6"/>');
let homeCat='Semua';
const dvOf=n=>{ const c=CATEGORIES.find(c=>c.name===n); return c?` data-dv="${c.dv}"`:''; }; // rona divisi
const relBtn=id=>TOOLS[id]?`<button type="button" class="seg-btn" onclick="runTool('${id}')"${dvOf(CATEGORIES.find(c=>c.items.includes(id))?.name)}>${TOOLS[id].label}</button>`:'';
function renderHome(){
  const el=document.getElementById('homeList'); if(!el) return;
  const nq=norm(document.getElementById('toolSearch')?.value||'');
  const onlyFav=LS.get('pfdFavOnly','0')==='1'||LS.get('pfdFavOnly',0)===1;
  const favs=LS.get('pfdFavorites',[]);
  const ok=id=>TOOLS[id]&&(!nq||toolRank(id,nq)>0)&&(!onlyFav||favs.includes(id));
  const catOf={}; CATEGORIES.forEach(c=>c.items.forEach(id=>{ if(!catOf[id]) catOf[id]=c.name; }));
  const inCat=(n,id)=>CATEGORIES.find(c=>c.name===n).items.includes(id);
  const all=[]; CATEGORIES.forEach(c=>c.items.forEach(id=>{ if(ok(id)&&!all.includes(id)) all.push(id); }));
  const count=n=>n==='Semua'?all.length:all.filter(id=>inCat(n,id)).length;
  const tabs=document.getElementById('catTabs');
  if(tabs) tabs.innerHTML=['Semua',...CATEGORIES.map(c=>c.name)].map(n=>`<button type="button" class="seg-btn" data-c="${n}"${dvOf(n)} aria-pressed="${n===homeCat}">${n==='Semua'?'Semua Alat':n}<small>(${count(n)})</small></button>`).join('');
  let ids=homeCat==='Semua'?all:all.filter(id=>inCat(homeCat,id));
  if(nq) ids=ids.map((id,i)=>[id,toolRank(id,nq),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(x=>x[0]);
  const card=(id,tag)=>{ const t=TOOLS[id], f=favs.includes(id), c=catOf[id]||'';
    return `<article class="plate-card hm-card" role="button" tabindex="0" data-id="${id}"${dvOf(c)}>${tag?`<span class="tag dv-t">${c}</span>`:''}<h4>${t.label}</h4><p>${t.sub}</p><button type="button" class="fav${f?' on':''}" data-fav="${id}" aria-pressed="${f}" aria-label="${f?'Hapus':'Tambah'} ${t.label.replace(/"/g,'')} ${f?'dari':'ke'} favorit">${f?STAR_ON:STAR_OFF}</button></article>`; };
  // tanpa pencarian: kartu dikelompokkan menurut divisi; saat mencari: satu daftar menurut kecocokan
  const flat=nq||onlyFav, cats=CATEGORIES.filter(c=>homeCat==='Semua'||c.name===homeCat);
  el.innerHTML=!ids.length?`<p class="hm-empty">${onlyFav?'Belum ada alat favorit. Tekan ikon bintang pada kartu.':'Alat tidak ditemukan. Coba singkatan lain, mis. CURB, P/F, Light, TNM.'}</p>`:flat?`<div class="hm-grid">${ids.map(id=>card(id,1)).join('')}</div>`
    :cats.map(c=>{ const it=ids.filter(id=>c.items.includes(id)); return `<section class="hm-sec" data-dv="${c.dv}"><h3>${c.name}<small>${it.length} alat</small></h3><div class="hm-grid">${it.map(id=>card(id)).join('')}</div>${homeCat!=='Semua'&&c.rel?`<div class="rel"><b>Alat terkait</b>${c.rel.map(relBtn).join('')}</div>`:''}</section>`; }).join('');
  const ft=document.getElementById('favToggle'); if(ft) ft.setAttribute('aria-pressed',onlyFav);
  const fs=document.getElementById('favStar'); if(fs) fs.textContent=onlyFav?'★':'☆';
  const fc=document.getElementById('favCount'); if(fc) fc.textContent=favs.length;
}
function toggleFavorite(id){
  const favs=LS.get('pfdFavorites',[]);
  LS.set('pfdFavorites',favs.includes(id)?favs.filter(x=>x!==id):[...favs,id]); renderHome(); syncModalFav();
}
function toggleFavoritesFilter(){ LS.set('pfdFavOnly',LS.get('pfdFavOnly','0')==='1'?'0':'1'); renderHome(); }
function resetHomeFilters(){ const el=document.getElementById('toolSearch'); if(el) el.value=''; homeCat='Semua'; LS.set('pfdFavOnly','0'); renderHome(); }
function clearToolSearch(){ const el=document.getElementById('toolSearch'); if(el){el.value='';el.focus();} renderHome(); }
function resetToolSearch(){}


// ================= GUIDED CLINICAL ALGORITHMS =================
const GUIDES = PFD_DATA["panduan"].GUIDES;

function doseTBReintro(w){
  return {
    R:`Rifampisin ${Math.min(w*10,600).toFixed(0)} mg/hari (10 mg/kg; maks 600 mg)`,
    H:`Isoniazid ${Math.min(w*5,300).toFixed(0)} mg/hari (5 mg/kg; maks 300 mg)`,
    Z:`Pyrazinamide ${Math.min(w*25,2000).toFixed(0)} mg/hari (25 mg/kg; maks 2.000 mg)`,
    E:`Etambutol ${Math.min(w*15,1600).toFixed(0)} mg/hari (15 mg/kg; verifikasi weight-band/program)`
  };
}
function buildTBReintro(){
  return `<div class="pathway-block"><h3>Perhitungan dosis reintroduksi OAT</h3><div class="mini-note">Kerangka reintroduksi setelah DILI: setelah hepatitis membaik dan ALT/bilirubin memenuhi kriteria restart, WHO menganjurkan reintroduksi berurutan dengan pemantauan fungsi hati. Pada DS-TB, rifampisin dapat dimulai bersama etambutol; setelah 3–7 hari bila stabil, isoniazid dapat ditambahkan. Pyrazinamide perlu kehati-hatian dan dapat dihindari setelah DILI berat/jaundice. </div><div class="clinical-grid"><div class="field"><label>Berat badan (kg)</label><input type="number" id="reintroW" min="1" oninput="calcTBReintro()"></div><div class="field"><label>OAT yang sudah berhasil direintroduksi</label><select id="reintroDone" onchange="calcTBReintro()"><option value="none">Belum ada</option><option value="E">Etambutol</option><option value="R">Rifampisin ± Etambutol</option><option value="H">Isoniazid</option><option value="Z">Pyrazinamide</option></select></div><div class="field"><label>Hasil fungsi hati setelah obat terakhir</label><select id="reintroLft" onchange="calcTBReintro()"><option value="stable">Stabil</option><option value="worse">Memburuk</option></select></div></div><div class="inline-result" id="reintroBox">Isi berat badan.</div><div class="mini-note"><b>Prinsip:</b> bila setelah satu OAT selesai diobservasi dan fungsi hati tetap stabil, sistem menampilkan obat berikutnya untuk reintroduksi. Bila ALT/AST memburuk atau gejala hepatitis muncul, hentikan obat terakhir yang ditambahkan dan evaluasi ulang—jangan lanjutkan otomatis.</div></div>`;
}
function calcTBReintro(){
  const w=parseFloat(document.getElementById('reintroW')?.value),done=document.getElementById('reintroDone')?.value||'none',lft=document.getElementById('reintroLft')?.value||'stable',box=document.getElementById('reintroBox'); if(!box)return;
  if(!Number.isFinite(w)||w<=0){box.innerHTML='Isi berat badan.';return;}
  if(lft==='worse'){box.innerHTML='<b>Jangan lanjutkan reintroduksi otomatis.</b><br>Hentikan obat terakhir yang ditambahkan, periksa fungsi hati dan evaluasi penyebab DILI bersama tim TB.';return;}
  const d=doseTBReintro(w), next=done==='none'?`<b>Langkah 1:</b> ${d.R} + ${d.E}.<br>Evaluasi klinis dan fungsi hati; bila stabil setelah 3–7 hari, lanjut ke isoniazid.`:done==='E'?`<b>Langkah berikut:</b> ${d.R}.<br>Bila stabil 3–7 hari, pertimbangkan ${d.H}.`:done==='R'?`<b>Langkah berikut:</b> ${d.H}.<br>Periksa fungsi hati setelah 3–7 hari berikutnya.`:done==='H'?`<b>Langkah berikut:</b> lanjutkan R + H + E. <br><b>Pyrazinamide:</b> jangan direintroduksi otomatis setelah DILI berat/jaundice; pertimbangkan perpanjangan regimen tanpa Z sesuai pedoman/tim TB.`:`<b>Catatan:</b> urutan perlu disesuaikan dengan obat penyebab DILI dan DST; konsultasikan tim TB.`;
  box.innerHTML=`${next}<br><br><span class="mini-note">${d.R}<br>${d.H}<br>${d.Z}<br>${d.E}</span>`;
}
function buildMDRAlgorithm(){
  return `<div class="pathway-block"><h3>Algoritma Tata Laksana TBC Berdasarkan Hasil TCM dan Uji Kepekaan</h3>
  
  <div id="tbMdrInputs"></div><div class="inline-result" id="mdrBox"></div>
  <div class="pathway-block"><h4>Alur ringkas</h4><ol><li>Terduga TBC → TCM.</li><li>MTB negatif → penatalaksanaan sesuai kondisi klinis.</li><li>MTB positif + rifampisin sensitif → uji kepekaan INH bila ada riwayat pengobatan sebelumnya → monoresistan INH atau TBC sensitif obat.</li><li>MTB positif + rifampisin resistan → uji kepekaan genotipik dan fenotipik → klasifikasi RR/MDR, pre-XDR, atau XDR.</li></ol></div>
  <div class="pathway-block"><h4>Konteks Indonesia: paduan TB RO jangka pendek 9–11 bulan</h4><div class="mini-note">Untuk aplikasi ini, alur program Indonesia ditampilkan terpisah dari algoritma WHO terbaru. Kelayakan harus dinilai berdasarkan DST, riwayat OAT lini kedua, kontak, lokasi/berat penyakit, usia, kehamilan/menyusui, dan HIV.</div><ul><li>Tidak resistan FQ.</li><li>Tidak ada kontak TB pre-XDR/XDR.</li><li>Tidak pernah mendapat OAT lini kedua ≥1 bulan.</li><li>Tidak ada resistansi/dugaan tidak efektif terhadap komponen paduan jangka pendek, dengan pengecualian sesuai ketentuan resistansi INH.</li><li>Tidak hamil/menyusui untuk kerangka paduan yang dimaksud.</li><li>Bukan TB paru berat atau TB ekstraparu berat.</li><li>HIV dapat ditata laksana dengan paduan sesuai program.</li><li>Anak usia >6 tahun sesuai kriteria program.</li></ul><p><b>Durasi:</b> 9–11 bulan. Variasi dapat mencakup etionamid atau modifikasi linezolid sesuai protokol program.</p></div>
  <div class="pathway-block"><h4>WHO Module 4 — pembaruan April 2025</h4><ul><li><b>6 bulan:</b> BPaLM (usia ≥14 tahun; BPaL bila resistan FQ) atau <b>BDLLfxC</b> — dapat dipakai pada anak, kehamilan, dan pre-XDR.</li><li><b>9 bulan semua-oral</b> (FQ sensitif): BLMZ, BLLfxCZ, atau BDLLfxZ.</li><li><b>Individual ≥18 bulan</b> bila tidak memenuhi regimen pendek, resistansi luas, atau intoleransi.</li></ul></div>
  <div class="pathway-block"><h4>Modifikasi Linezolid pada BPaLM/BPaL</h4><ul><li>Penurunan dosis/penghentian sementara Lzd hanya setelah 9 minggu pertama 600 mg/hari selesai.</li><li>Bdq, Pa, dan Mfx tetap dilanjutkan bila Lzd diubah sesuai protokol.</li><li>Penghentian tunggal Lzd pada 9 minggu pertama tidak diperbolehkan dalam kerangka program.</li><li>Jika komponen BPaL/M dihentikan >14 hari → anggap gagal regimen pendek dan evaluasi regimen jangka panjang.</li><li>Penghentian permanen Lzd dapat dilakukan setelah total Lzd 600 mg minimal 9 minggu bila toksisitas bermakna, misalnya neuritis optik/neuropati derajat 3–4, anemia berulang, atau trombositopenia berat.</li><li>Dosis 300 mg/hari dapat dipertimbangkan setelah 600 mg/hari minimal 9 minggu untuk toksisitas derajat 1–2/mielosupresi, sampai akhir pengobatan.</li><li>Bila sisa durasi &lt;8 minggu dan pasien sudah konversi biakan dahak, BPaL/M dapat diselesaikan tanpa Lzd sesuai kerangka program.</li></ul></div>
  <div class="pathway-block"><h4>Kondisi khusus</h4><p><b>Menyusui:</b> tampilkan status khusus dan keputusan regimen harus mengikuti program TB RO. Kerangka nasional tidak memasukkan pasien menyusui ke paduan jangka pendek; pemantauan bayi dan risiko transmisi harus dipertimbangkan.</p><p><b>Gangguan ginjal:</b> bila CrCl &lt;30 mL/menit atau hemodialisis, interval/dosis obat yang diekskresikan ginjal perlu disesuaikan; keputusan dilakukan bersama tim TB dan penyakit dalam.</p><div class="mini-note">Contoh dosis: INH tanpa penyesuaian; Z 25–35 mg/kg/kali 3×/minggu; E 15–25 mg/kg/kali 3×/minggu; streptomisin 12–15 mg/kg/kali 2–3×/minggu; amikasin 12–15 mg/kg/kali 2–3×/minggu; levofloksasin 750–1000 mg/kali 3×/minggu; moksifloksasin tanpa penyesuaian. Verifikasi dengan pedoman nasional/renal dosing terbaru sebelum digunakan.</div></div></div>`;
}
function calcMDR(){const t=document.getElementById('tbTcm')?.value,box=document.getElementById('mdrBox');if(!box)return;const el=document.getElementById('tbMdrInputs'),kind=['','neg','rs'].includes(t)?t:'rr',wrap=el.dataset.k===kind?null:el;el.dataset.k=kind;if(!t){if(wrap)wrap.innerHTML='';box.innerHTML='Pilih hasil TCM di bagian 1. Pilihan uji kepekaan dan regimen akan muncul setelah hasil TCM ditentukan.';return;}if(t==='neg'){if(wrap)wrap.innerHTML='';box.innerHTML='<b>MTB negatif.</b><br>Evaluasi diagnosis lain atau ulangi pemeriksaan bila kecurigaan klinis tetap tinggi.';return;}if(t==='rs'){if(wrap)wrap.innerHTML='<div class="field"><label>Uji kepekaan INH</label><select id="tbInh" onchange="calcTBInt()"><option value="unknown">Belum diperiksa</option><option value="sens">INH sensitif</option><option value="res">INH resistan</option></select></div>';const v=document.getElementById('tbInh')?.value||'unknown';box.innerHTML=v==='res'?'<b>TB monoresistan INH.</b><br>Masuk ke algoritma TB monoresistan INH; jangan memilih paduan lain sebelum hasil uji kepekaan dan riwayat terapi dinilai.':v==='sens'?'<b>TBC sensitif obat.</b><br>Gunakan paduan TBC sensitif obat sesuai program.':'<b>Lengkapi uji kepekaan INH.</b><br>Cabang terapi belum dapat dipilih sebelum hasil tersedia.';return;}if(wrap)wrap.innerHTML='<div class="clinical-grid"><div class="field"><label>Resistansi fluorokuinolon</label><select id="mdrFq" onchange="calcMDR()"><option value="unknown">Belum diketahui</option><option value="sens">Sensitif</option><option value="res">Resistan</option></select></div><div class="field"><label>Resistansi bedaquiline/linezolid</label><select id="mdrBL" onchange="calcMDR()"><option value="unknown">Belum diketahui</option><option value="sens">Tidak resistan</option><option value="res">Resistan</option></select></div><div class="field"><label>Kandidat BPaLM</label><select id="mdrBpalM" onchange="calcMDR()"><option value="yes">Ya</option><option value="no">Tidak</option></select></div><div class="field"><label>Kandidat paduan 9 bulan</label><select id="mdr9mo" onchange="calcMDR()"><option value="yes">Ya</option><option value="no">Tidak</option></select></div></div>';const fq=document.getElementById('mdrFq')?.value||'unknown',bl=document.getElementById('mdrBL')?.value||'unknown',six=document.getElementById('mdrBpalM')?.value==='yes',nine=document.getElementById('mdr9mo')?.value==='yes';let out='<b>MTB positif + '+(t==='ri'?'rifampisin indeterminate: ulangi TCM sebelum memakai cabang ini.':'rifampisin resistan.')+'</b><br>Cabang ini tetap pada algoritma TBC resistan obat; lengkapi uji kepekaan sebelum memilih regimen.';if(fq==='unknown'||bl==='unknown')out+='<br><br><b>Belum dapat memilih regimen definitif.</b> Lengkapi uji kepekaan fluorokuinolon serta bedaquiline/linezolid.';else if(fq==='res'&&bl==='res')out+='<br><br><b>Resistansi kompleks:</b> evaluasi regimen individual jangka lebih panjang bersama tim TB RO.';else if(fq==='res')out+='<br><br><b>Pre-XDR:</b> BPaL atau BDLLfxC 6 bulan bila memenuhi kriteria (WHO 2025); bila tidak, regimen individual.';else if(fq==='sens'&&six)out+='<br><br><b>RR/MDR:</b> BPaLM atau BDLLfxC 6 bulan bila seluruh kriteria terpenuhi.';else if(fq==='sens'&&nine)out+='<br><br><b>RR/MDR:</b> regimen 9 bulan semua-oral (BLMZ, BLLfxCZ, atau BDLLfxZ) bila memenuhi kriteria program.';else out+='<br><br><b>RR/MDR:</b> regimen alternatif/lebih panjang individual setelah DST lengkap.';box.innerHTML=out;}

function buildTBROAdverseEffects(){return ''; }

// ---------- WHO Analgesic Ladder: slider VAS dan tata laksana yang sesuai ----------
const VAS_TX=[
  ['Tidak nyeri','Tanpa analgesik rutin',['Nilai ulang berkala. Lanjutkan analgesik yang sudah mengendalikan nyeri.']],
  ['Nyeri ringan','Tangga 1: nonopioid ± adjuvan',['Parasetamol 500–1.000 mg tiap 6 jam (maks 4 g/hari; kurangi pada gangguan hati atau malnutrisi).','Atau NSAID, mis. ibuprofen 400 mg tiap 8 jam, bila fungsi ginjal, lambung, dan risiko perdarahan memungkinkan.']],
  ['Nyeri sedang','Tangga 2: opioid lemah atau opioid kuat dosis rendah ± nonopioid ± adjuvan',['Tramadol 50–100 mg tiap 6 jam (maks 400 mg/hari) atau kodein 30–60 mg tiap 4–6 jam.','Pada nyeri kanker, morfin oral dosis rendah sering lebih rasional daripada menunda analgesia.','Berikan laksatif sejak awal; antiemetik bila perlu.']],
  ['Nyeri berat','Tangga 3: opioid kuat ± nonopioid ± adjuvan',['Opioid kuat dapat dimulai langsung tanpa melewati tangga 1 dan 2.','Belum pernah opioid: morfin lepas cepat 5–10 mg oral tiap 4 jam, titrasi tiap hari. Lansia atau gangguan ginjal: mulai lebih rendah atau pilih fentanil.','Dosis penyelamat 10–15% dosis harian total untuk nyeri sela.','Berikan laksatif; pantau sedasi, frekuensi napas, delirium, dan fungsi ginjal.']]
];
function vasWidget(){
  const seg=Array.from({length:11},(_,i)=>`<button type="button" class="vas-c" data-v="${i}" aria-label="VAS ${i}" onclick="document.getElementById('vasIn').value=${i};calcVas()" style="background:${i===0?'#1e6b33':i<=3?'#4b6f0a':i<=6?'#a34e00':'#c92a2a'}">${i}</button>`).join('');
  return `<div class="calc-card vas"><h4>Skala nyeri VAS (0–10)</h4><div class="vas-bar" role="group" aria-label="Pilih skor VAS">${seg}</div><input type="range" id="vasIn" min="0" max="10" step="1" value="0" oninput="calcVas()" aria-label="Skor VAS"><div class="vas-lab"><span>0 Tidak nyeri</span><span>1–3 Ringan</span><span>4–6 Sedang</span><span>7–10 Berat</span></div><div class="calc-checks"><label><input type="checkbox" id="vasNeu" onchange="calcVas()"> Ada komponen neuropatik</label><label><input type="checkbox" id="vasRef" onchange="calcVas()"> Refrakter atau toksisitas opioid</label></div></div>
  <div id="vasOut" class="calc-out" aria-live="polite"></div>
  <div class="calc-warn" id="vasRefBox"><b>Refrakter atau toksisitas</b><p><b>Refrakter:</b> nyeri tetap tidak terkendali walaupun dosis sudah dititrasi. <b>Toksisitas:</b> sedasi, depresi napas, delirium, mioklonus, mual menetap, atau konstipasi berat membatasi kenaikan dosis.</p><ul><li>Rotasi opioid atau ganti rute (subkutan/intravena); saat rotasi, kurangi dosis ekuianalgesik 25–50%.</li><li>Radioterapi paliatif untuk metastasis tulang, blok saraf atau intervensi nyeri, dan prosedur ortopedi sesuai penyebab.</li><li>Depresi napas: hentikan opioid, beri oksigen, dan nalokson dititrasi.</li><li>Libatkan tim perawatan paliatif dan catat total dosis opioid harian.</li></ul></div>
  <div class="disclaimer">Dosis untuk dewasa. Sesuaikan dengan fungsi ginjal/hati, usia, interaksi, dan formularium setempat.</div>`;
}
function calcVas(){
  const v=parseInt(document.getElementById('vasIn')?.value||'0'), o=document.getElementById('vasOut'); if(!o) return;
  document.querySelectorAll('.vas-c').forEach(b=>b.classList.toggle('on',+b.dataset.v===v));
  const [n,t,items]=VAS_TX[v===0?0:v<=3?1:v<=6?2:3];
  o.innerHTML=`<span class="cat">VAS ${v}: ${n}</span><b>${t}</b><ul>${items.map(x=>`<li>${x}</li>`).join('')}${vChk('vasNeu')?'<li><b>Adjuvan neuropatik:</b> gabapentin mulai 300 mg malam, pregabalin 75 mg, amitriptilin 10–25 mg malam, atau duloksetin 30 mg; titrasi bertahap.</li>':''}</ul>`;
  document.getElementById('vasRefBox').classList.toggle('on',vChk('vasRef'));
}

// ---------- HAP: risiko mortalitas & MRSA (IDSA/ATS 2016) ----------
function hapRiskWidget(){
  const c=(id,l)=>`<label><input type="checkbox" id="${id}" onchange="calcHapRisk()"> ${l}</label>`;
  return `<div class="calc-card"><h4>Penentuan risiko (IDSA/ATS 2016)</h4><p class="calc-sub">Risiko mortalitas tinggi</p><div class="calc-checks">${c('hapVent','Butuh dukungan ventilasi karena HAP')}${c('hapShock','Syok septik')}</div><p class="calc-sub">Risiko MRSA</p><div class="calc-checks">${c('hapIv90','Antibiotik IV dalam 90 hari terakhir')}${c('hapMrsaUnit','Unit dengan MRSA >20% isolat S. aureus, atau prevalensi tidak diketahui')}${c('hapMrsaCol','Kolonisasi/infeksi MRSA sebelumnya (pertimbangan klinis)')}</div><p class="calc-sub">Risiko Pseudomonas/gram negatif MDR</p><div class="calc-checks">${c('hapStruct','Penyakit paru struktural (bronkiektasis, fibrosis kistik)')}${c('hapGram','Pewarnaan Gram dahak: banyak basil gram negatif dominan')}</div><div id="hapOut" class="calc-out"></div></div>`;
}
function calcHapRisk(){
  const o=document.getElementById('hapOut'); if(!o) return; const k=id=>document.getElementById(id)?.checked;
  const high=k('hapVent')||k('hapShock'), iv=k('hapIv90'), mrsa=iv||k('hapMrsaUnit')||k('hapMrsaCol')||high, dbl=high||iv||k('hapStruct')||k('hapGram');
  let step,tx;
  if(high||iv){ step='Langkah 4'; tx='Dua antipseudomonas dari golongan berbeda (hindari 2 β-laktam) + anti-MRSA (vankomisin atau linezolid).'; }
  else if(mrsa){ step='Langkah 3'; tx=(dbl?'Dua antipseudomonas berbeda golongan':'Satu antipseudomonas')+' + anti-MRSA (vankomisin atau linezolid).'; }
  else if(dbl){ step='Langkah 3–4'; tx='Dua antipseudomonas dari golongan berbeda; tanpa anti-MRSA bila tidak ada risiko MRSA.'; }
  else { step='Langkah 2'; tx='Monoterapi satu antipseudomonas (piperasilin-tazobaktam, sefepim, levofloksasin, imipenem, atau meropenem).'; }
  o.innerHTML=`<span class="cat">Risiko mortalitas ${high?'tinggi':'tidak tinggi'} · risiko MRSA ${mrsa?'ada':'tidak ada'}</span><div><b>${step}:</b> ${tx}</div><div class="w-note">Sesuaikan antibiogram lokal; de-eskalasi setelah biakan; durasi 7 hari.</div>`;
  const dx=document.getElementById('hapDx'); if(dx) dx.value=`Pneumonia ${vSel('hapType')==='vap'?'terkait ventilator (VAP)':'nosokomial (HAP)'}, risiko mortalitas ${high?'tinggi':'tidak tinggi'}, ${mrsa?'dengan':'tanpa'} faktor risiko MRSA, ${dbl?'dengan':'tanpa'} faktor risiko Pseudomonas atau gram negatif resisten multiobat`;
}

// ---------- Steroid IRIS pada TB-HIV ----------
function irisWidget(){
  return `<div class="calc-card"><h4>Kalkulator steroid IRIS</h4><div class="calc-grid"><div><label>Berat badan (kg)</label><input type="number" id="irisW" oninput="calcIris()"></div><div><label>Indikasi</label><select id="irisInd" onchange="calcIris()"><option value="tx">Terapi IRIS paradoksal sedang–berat</option><option value="pro">Profilaksis IRIS (CD4 ≤100 saat mulai ART, respons OAT baik)</option></select></div></div><div id="irisOut" class="calc-out"></div></div>`;
}
function calcIris(){
  const o=document.getElementById('irisOut'); if(!o) return; const w=parseFloat(document.getElementById('irisW')?.value), ind=document.getElementById('irisInd')?.value;
  if(ind==='pro'){ o.innerHTML='<span class="cat">Prednison 40 mg/hari selama 2 minggu, lalu 20 mg/hari selama 2 minggu</span><div class="w-note">Mulai bersamaan dengan ART (PredART). Hindari bila rifampisin-resisten, sarkoma Kaposi, atau hepatitis B aktif tanpa terapi.</div>'; return; }
  if(!(w>0)){ o.textContent='Isi berat badan.'; return; }
  o.innerHTML=`<span class="cat">Prednison ${(1.5*w).toFixed(0)} mg/hari × 2 minggu, lalu ${(0.75*w).toFixed(0)} mg/hari × 2 minggu</span><div>Dosis 1,5 mg/kg/hari lalu 0,75 mg/kg/hari (Meintjes 2010). Lanjutkan OAT dan ART; singkirkan kegagalan OAT, resistansi, dan infeksi lain.</div><div class="w-note">Ringan: NSAID. Hindari steroid pada sarkoma Kaposi.</div>`;
}

// ---------- SOFA-2 (Ranzani dkk., JAMA 2025) ----------
function sofa2Html(){
  const n=(id,l,st)=>`<div class="field"><label>${l}</label><input type="number" step="${st||'any'}" id="${id}" oninput="calcSofa2()"></div>`;
  const c=(id,l)=>`<label class="score-check"><input type="checkbox" id="${id}" onchange="calcSofa2()"> ${l}</label>`;
  return `<div class="mini-note">Gunakan nilai terburuk dalam 24 jam. Domain yang kosong tidak dihitung dan ditandai.</div>
  <div class="pathway-block"><h4>Otak</h4><div class="clinical-grid">${n('s2Gcs','GCS (3–15); pasien tersedasi: GCS terakhir sebelum sedasi','1')}</div>${c('s2Del','Mendapat obat untuk delirium (minimal 1 poin)')}</div>
  <div class="pathway-block"><h4>Respirasi</h4><div class="clinical-grid">${n('s2Pao2','PaO2 (mmHg)')}${n('s2Fio2','FiO2 (%)')}${n('s2Spo2','SpO2 (%) bila PaO2 tidak ada (hanya bila SpO2 <98%)')}<div class="field"><label>Dukungan</label><select id="s2Sup" onchange="calcSofa2()"><option value="none">Tanpa dukungan ventilasi lanjut</option><option value="adv">HFNC, CPAP, BiPAP/NIV, ventilasi invasif, atau ventilasi rumah jangka panjang</option><option value="ecmo">ECMO untuk gagal napas</option></select></div></div>${c('s2RespCeil','Dukungan ventilasi tidak tersedia atau dibatasi (ceiling of treatment)')}</div>
  <div class="pathway-block"><h4>Kardiovaskular</h4><div class="clinical-grid">${n('s2Map','MAP (mmHg)')}${n('s2Ne','Norepinefrin + epinefrin (µg/kg/menit, basa; infus ≥1 jam)')}</div>${c('s2Other','Vasopresor/inotropik lain (vasopresin, dopamin, dobutamin, dll.)')}${c('s2Mcs','Dukungan sirkulasi mekanik (VA-ECMO, IABP, LVAD, pompa mikroaksial)')}${c('s2VasoCeil','Vasoaktif tidak tersedia atau dibatasi: pakai ambang MAP')}</div>
  <div class="pathway-block"><h4>Hati</h4><div class="clinical-grid">${n('s2Bili','Bilirubin total')}<div class="field"><label>Satuan</label><select id="s2BiliU" onchange="calcSofa2()"><option value="mg">mg/dL</option><option value="umol">µmol/L</option></select></div></div></div>
  <div class="pathway-block"><h4>Ginjal</h4><div class="clinical-grid">${n('s2Cr','Kreatinin')}<div class="field"><label>Satuan</label><select id="s2CrU" onchange="calcSofa2()"><option value="mg">mg/dL</option><option value="umol">µmol/L</option></select></div><div class="field"><label>Produksi urin</label><select id="s2Uo" onchange="calcSofa2()"><option value="0">Tidak oliguria / tidak diketahui</option><option value="1">&lt;0,5 mL/kg/jam selama 6–12 jam</option><option value="2">&lt;0,5 mL/kg/jam selama ≥12 jam</option><option value="3">&lt;0,3 mL/kg/jam ≥24 jam atau anuria ≥12 jam</option></select></div></div>${c('s2Rrt','Sedang menjalani terapi pengganti ginjal (termasuk kronik)')}${c('s2RrtCrit','Memenuhi kriteria TPG tetapi tidak dilakukan: kreatinin >1,2 mg/dL atau oliguria <0,3 mL/kg/jam >6 jam, DAN K ≥6,0 mmol/L atau pH ≤7,20 dengan HCO3 ≤12 mmol/L')}</div>
  <div class="pathway-block"><h4>Hemostasis</h4><div class="clinical-grid">${n('s2Plt','Trombosit (×10³/µL)')}</div></div>
  <div class="score-total" id="s2Box">Isi parameter.</div>
  <div class="disclaimer">SOFA-2: Ranzani OT, Singer M, Salluh JIF, dkk. JAMA 2025 (Sepsis-3 task force update). Total 0–24. Vasopresor dihitung bila infus kontinu ≥1 jam. Masih memerlukan validasi lokal; bukan algoritme terapi.</div>`;
}
function calcSofa2(){
  const b=document.getElementById('s2Box'); if(!b) return; const v=id=>{const x=parseFloat(document.getElementById(id)?.value);return Number.isFinite(x)?x:null;}, k=id=>document.getElementById(id)?.checked, sel=id=>document.getElementById(id)?.value;
  const D={}, miss=[];
  // otak
  const g=v('s2Gcs'); if(g!==null){ D.Otak=g>=15?(k('s2Del')?1:0):g>=13?1:g>=9?2:g>=6?3:4; } else if(k('s2Del')) D.Otak=1; else miss.push('Otak');
  // respirasi
  const sup=sel('s2Sup'), adv=sup!=='none'||k('s2RespCeil'), pao2=v('s2Pao2'), fio=v('s2Fio2'), spo2=v('s2Spo2');
  if(sup==='ecmo') D.Respirasi=4;
  else if(fio){ const F=fio>1?fio/100:fio; let r=null,cut;
    if(pao2!==null){ r=pao2/F; cut=[300,225,150,75]; } else if(spo2!==null&&spo2<98){ r=spo2/F; cut=[300,250,200,120]; }
    if(r!==null){ let p=r>cut[0]?0:r>cut[1]?1:r>cut[2]?2:r>cut[3]?3:4; if(p>=3&&!adv) p=2; D.Respirasi=p; D._rr=Math.round(r)+(pao2!==null?' (P/F)':' (S/F)'); } else miss.push('Respirasi');
  } else miss.push('Respirasi');
  // kardiovaskular
  const map=v('s2Map'), ne=v('s2Ne')||0, oth=k('s2Other');
  if(k('s2Mcs')) D.Kardiovaskular=4;
  else if(k('s2VasoCeil')&&map!==null) D.Kardiovaskular=map>=70?0:map>=60?1:map>=50?2:map>=40?3:4;
  else if(ne>0.4) D.Kardiovaskular=4;
  else if(ne>0.2) D.Kardiovaskular=oth?4:3;
  else if(ne>0) D.Kardiovaskular=oth?3:2;
  else if(oth) D.Kardiovaskular=2;
  else if(map!==null) D.Kardiovaskular=map<70?1:0; else miss.push('Kardiovaskular');
  // hati
  let bi=v('s2Bili'); if(bi!==null){ if(sel('s2BiliU')==='umol') bi=bi/17.1; D.Hati=bi<=1.2?0:bi<=3?1:bi<=6?2:bi<=12?3:4; } else miss.push('Hati');
  // ginjal
  let cr=v('s2Cr'); const uo=parseInt(sel('s2Uo')||'0'); if(cr!==null&&sel('s2CrU')==='umol') cr=cr/88.4;
  if(k('s2Rrt')||k('s2RrtCrit')) D.Ginjal=4;
  else if(cr!==null||uo>0){ const pc=cr===null?0:cr<=1.2?0:cr<=2?1:cr<=3.5?2:3; D.Ginjal=Math.max(pc,uo); } else miss.push('Ginjal');
  // hemostasis
  const pl=v('s2Plt'); if(pl!==null) D.Hemostasis=pl>150?0:pl>100?1:pl>80?2:pl>50?3:4; else miss.push('Hemostasis');
  const keys=['Otak','Respirasi','Kardiovaskular','Hati','Ginjal','Hemostasis'].filter(x=>D[x]!==undefined), tot=keys.reduce((a,x)=>a+D[x],0);
  b.innerHTML=`<b>SOFA-2 total: ${tot}${miss.length?' (sebagian)':''}</b>${keys.map(x=>`${x}: ${D[x]}${x==='Respirasi'&&D._rr?` · rasio ${D._rr}`:''}`).join('<br>')}${miss.length?`<br><span style="color:var(--amber)">Belum diisi: ${miss.join(', ')}</span>`:''}<br><span class="mini-note">Kenaikan akut ≥2 poin dari baseline akibat infeksi mendukung disfungsi organ (sepsis).</span>`;
}

// ---------- Pembacaan foto toraks (siap integrasi AI) ----------
let cxrState={info:{},tech:{proyeksi:'PA',penanda:'penanda R/L sesuai',rotasi:'simetris',inspirasi:'cukup',kekerasan:'cukup'},find:{},ctr:{},kesan:'',img:null};
const CXR_SCHEMA=PFD_DATA["foto-toraks"].CXR_SCHEMA;
const cxrSec=id=>CXR_SCHEMA.find(x=>x.id===id);
function cxrFormHtml(ids){
  return ids.map(id=>{ const S=cxrSec(id); let h=`<div class="cxr-sec"><h5>${S.h}</h5>`;
    if(S.fields) h+=`<div class="calc-grid">${S.fields.map(([k,l,t,o])=>{ const grp=id==='info'?'info':'tech', val=(cxrState[grp][k]??''); return `<div><label>${l}</label>${t==='sel'?`<select data-cxi="${grp}.${k}">${o.map(x=>`<option value="${x}"${x===val?' selected':''}>${x||'-'}</option>`).join('')}</select>`:`<input type="${t}" data-cxi="${grp}.${k}" value="${String(val).replace(/"/g,'&quot;')}">`}</div>`; }).join('')}</div>`;
    if(S.items) h+=`<div class="cxr-g">${S.items.map(it=>{ const f=cxrState.find[id+'|'+it]; const sides=S.sides||['kanan','kiri','bilateral'];
      return `<span class="cxr-i"><label><input type="checkbox" data-cxf="${id}|${it}"${f?' checked':''}> ${it}</label>${f&&sides.some(Boolean)?`<select data-cxs="${id}|${it}" aria-label="Sisi">${['',...sides.filter(Boolean)].map(x=>`<option value="${x}"${f.side===x?' selected':''}>${x||'sisi'}</option>`).join('')}</select>`:''}${f&&S.zones?`<select data-cxz="${id}|${it}" aria-label="Lokasi">${['',...S.zones].map(x=>`<option value="${x}"${f.zone===x?' selected':''}>${x||'lokasi'}</option>`).join('')}</select>`:''}</span>`; }).join('')}</div>`;
    if(S.ctr){ const r=cxrCtr(); h+=`<div class="calc-grid"><div><label>Diameter transversal jantung (cm)</label><input type="number" step="0.1" data-cxi="ctr.h" value="${cxrState.ctr.h??''}"></div><div><label>Diameter transversal internal toraks (cm)</label><input type="number" step="0.1" data-cxi="ctr.t" value="${cxrState.ctr.t??''}"></div></div><div class="calc-sub" id="cxrCtrOut">${r?`CTR ${r.toFixed(2).replace('.',',')} (${Math.round(r*100)}%)${r>0.5?(cxrState.tech.proyeksi==='PA'?' &gt;50% pada PA: sesuai kardiomegali':' &gt;50% pada AP: dapat dibesarkan oleh proyeksi'):''}`:'Isi kedua diameter untuk menghitung CTR.'}</div>`; }
    if(S.tips) h+=`<ul class="w-note">${S.tips.map(t=>`<li>${t}</li>`).join('')}</ul>`;
    return h+'</div>'; }).join('');
}
function cxrCtr(){ const a=parseFloat(cxrState.ctr.h), b=parseFloat(cxrState.ctr.t); return a>0&&b>0?a/b:null; }
function cxrFindings(){ return Object.entries(cxrState.find).map(([k,f])=>{ const [sec,item]=k.split('|'); return {section:sec,finding:item,side:f.side||null,zone:f.zone||null}; }); }
function cxrPhrase(f){ return `${f.finding.charAt(0).toLowerCase()+f.finding.slice(1)}${f.side?' '+f.side:''}${f.zone?' '+f.zone:''}`; }
function cxrReport(){
  const I=cxrState.info, T=cxrState.tech, F=cxrFindings(), by=id=>F.filter(f=>f.section===id), r=cxrCtr();
  const line=id=>{ const S=cxrSec(id), x=by(id); if(id==='trakea') return x.length?`Trakea deviasi${x[0].side?' '+x[0].side:''}.`:S.normal; return x.length?`Tampak ${x.map(cxrPhrase).join(', ')}.`:S.normal; };
  const jant=()=>{ const x=by('jantung'); const parts=[]; if(r) parts.push(`CTR ${r.toFixed(2).replace('.',',')} (${Math.round(r*100)}%).`); parts.push(x.length?`Tampak ${x.map(cxrPhrase).join(', ')}.`:(r&&r>0.5?'Bayangan jantung tampak membesar.':cxrSec('jantung').normal)); return parts.join(' '); };
  const id=[I.nama||'Pasien',I.jk,I.usia?I.usia+' tahun':''].filter(Boolean).join(', ')+`, foto toraks dilakukan${I.tgl?' pada tanggal '+I.tgl:''}${I.tempat?' di '+I.tempat:''}.`;
  const tek=`Foto proyeksi ${T.proyeksi}, ${T.rotasi}, inspirasi ${T.inspirasi}, kekerasan ${T.kekerasan}${T.penanda!=='penanda R/L sesuai'?', '+T.penanda:''}.`;
  const auto=F.length?F.map(f=>cxrPhrase(f).replace(/^./,c=>c.toUpperCase())):['Foto toraks dalam batas normal'];
  const kes=(cxrState.kesan||'').trim()?cxrState.kesan.trim().split(/\n+/):auto;
  return ['INFORMASI PASIEN',id,'','TEKNIK',tek,'','TULANG DAN JARINGAN LUNAK',line('tulang'),'','PLEURA',line('pleura'),'','DIAFRAGMA',line('diafragma'),'','TRAKEA',line('trakea'),'','PARU',line('paru'),'','JANTUNG DAN MEDIASTINUM',jant(),'','KESAN/KESIMPULAN',...kes.map((k,i)=>`${i+1}. ${k}`)].join('\n');
}
function cxrJson(){ return JSON.stringify({schema:'pfd.cxr-read/v1',generatedAt:new Date().toISOString(),patient:cxrState.info,technique:cxrState.tech,findings:cxrFindings(),measurements:{heartDiameterCm:parseFloat(cxrState.ctr.h)||null,thoraxDiameterCm:parseFloat(cxrState.ctr.t)||null,ctr:cxrCtr()},impression:(cxrState.kesan||'').trim()||null,image:cxrState.img?{attached:true}:null},null,2); }
function cxrReportHtml(){ return `<div class="cxr-sec"><h5>Kesimpulan dan laporan</h5><label class="cxr-k" for="cxrKesanFull">Kesan (opsional; satu baris per butir, kosongkan untuk kesan otomatis)</label><textarea id="cxrKesanFull" rows="3">${(cxrState.kesan||'').replace(/</g,'&lt;')}</textarea><pre class="cxr-report" id="cxrReport">${cxrReport().replace(/</g,'&lt;')}</pre><div class="calc-actions"><button type="button" class="mini-btn" onclick="cxrCopy('report')">Salin laporan</button><button type="button" class="mini-btn" onclick="cxrCopy('json')">Salin JSON terstruktur</button><button type="button" class="mini-btn" onclick="cxrReset()">Kosongkan</button></div><span class="rs-copied" id="cxrCopied" role="status"></span></div>`; }
const CXR_STEPS=['info','teknik','tulang','pleura','diafragma','trakea','paru','jantung'];
const cxrBodyHtml=()=>{ const form=ids=>`<div class="cxr-form" data-secs="${ids.join()}">${ids[0]==='report'?cxrReportHtml():cxrFormHtml(ids)}</div>`; return `<div class="hub2"><div class="hub-in">${form(CXR_STEPS)}</div><aside class="hub-res" aria-label="Laporan">${form(['report'])}</aside></div>`; };
function cxrToolHtml(){
  const ai=!!(window.PFD_CXR_AI&&typeof window.PFD_CXR_AI.analyze==='function');
  return `<div id="cxrBody">${cxrBodyHtml()}</div>
  <div class="pathway-block cxr-ai"><h4>Gambar foto toraks (opsional)</h4><input type="file" id="cxrImg" accept="image/*" onchange="cxrLoadImg(this)"><div id="cxrImgPrev">${cxrState.img?`<img src="${cxrState.img}" alt="Pratinjau foto toraks">`:''}</div>${ai?'<button type="button" class="mini-btn" id="cxrAiBtn" onclick="cxrRunAi()">Analisis AI</button>':''}<div class="w-note">Gambar hanya ditampilkan di perangkat ini dan tidak dikirim ke mana pun.</div>
  <h4>Prompt analisis untuk AI online</h4><div class="w-note">Salin prompt ini ke AI pilihan Anda (misalnya ChatGPT, Gemini, atau Claude) bersama foto yang <b>sudah dianonimkan</b> (potong nama, nomor RM, tanggal, nama RS). Jawaban akan memakai istilah dan urutan ceklis di bawah. Hasil AI hanya untuk riset dan edukasi, <b>bukan dasar keputusan klinis</b>; cocokkan setiap temuan dengan foto dan ceklis.</div><textarea id="cxrPrompt" rows="6" readonly aria-label="Prompt analisis foto toraks">${cxrPrompt().replace(/</g,'&lt;')}</textarea><button type="button" class="mini-btn" onclick="cxrCopyPrompt()">Salin prompt</button> <span class="rs-copied" id="cxrPromptMsg" role="status"></span></div>
  <div class="disclaimer">Rujukan: Bankier AA, MacMahon H, Colby T, Gevenois PA, Goo JM, Leung ANC, et al. Fleischner Society: glossary of terms for thoracic imaging. Radiology. 2024;310(2):e232558 (istilah temuan); American College of Radiology, Society for Pediatric Radiology, Society of Thoracic Radiology. ACR–SPR–STR practice parameter for the performance of chest radiography (teknik dan kualitas). Bukan pengganti ekspertise radiologi.</div>`;
}
function cxrRefresh(){
  document.querySelectorAll('.cxr-form').forEach(el=>{ const secs=el.dataset.secs.split(','); el.innerHTML=secs[0]==='report'?cxrReportHtml():cxrFormHtml(secs); });
  cxrBind();
}
function cxrBind(){
  document.querySelectorAll('[data-cxi]').forEach(el=>{ const [g,k]=el.dataset.cxi.split('.'); const set=()=>{ cxrState[g][k]=el.value; }; el.oninput=()=>{ set(); const r=document.getElementById('cxrReport'); if(r) r.textContent=cxrReport(); if(g==='ctr'){ const o=document.getElementById('cxrCtrOut'); const v=cxrCtr(); if(o) o.innerHTML=v?`CTR ${v.toFixed(2).replace('.',',')} (${Math.round(v*100)}%)${v>0.5?' &gt;50%':''}`:'Isi kedua diameter untuk menghitung CTR.'; } }; if(el.tagName==='SELECT') el.onchange=()=>{ set(); cxrRefresh(); }; });
  document.querySelectorAll('[data-cxf]').forEach(el=>el.onchange=()=>{ const k=el.dataset.cxf; if(el.checked) cxrState.find[k]={}; else delete cxrState.find[k]; cxrRefresh(); });
  document.querySelectorAll('[data-cxs]').forEach(el=>el.onchange=()=>{ (cxrState.find[el.dataset.cxs]||{}).side=el.value; cxrRefresh(); });
  document.querySelectorAll('[data-cxz]').forEach(el=>el.onchange=()=>{ (cxrState.find[el.dataset.cxz]||{}).zone=el.value; cxrRefresh(); });
  const k=document.getElementById('cxrKesanFull'); if(k) k.oninput=()=>{ cxrState.kesan=k.value; const r=document.getElementById('cxrReport'); if(r) r.textContent=cxrReport(); };
}
function cxrCopy(kind){ const t=kind==='json'?cxrJson():cxrReport(), st=document.getElementById('cxrCopied'); const ok=()=>{ if(st) st.textContent=kind==='json'?'JSON tersalin.':'Laporan tersalin.'; }; if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok,()=>{ if(st) st.textContent='Salin manual dari kotak laporan.'; }); }
function cxrReset(){ cxrState={info:{},tech:{proyeksi:'PA',penanda:'penanda R/L sesuai',rotasi:'simetris',inspirasi:'cukup',kekerasan:'cukup'},find:{},ctr:{},kesan:'',img:null}; cxrRefresh(); const p=document.getElementById('cxrImgPrev'); if(p) p.innerHTML=''; }
function cxrLoadImg(inp){ const f=inp.files&&inp.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ cxrState.img=r.result; const p=document.getElementById('cxrImgPrev'); if(p) p.innerHTML=`<img src="${r.result}" alt="Pratinjau foto toraks">`; }; r.readAsDataURL(f); }
async function cxrRunAi(){ if(!(window.PFD_CXR_AI&&cxrState.img)) return; try{ const res=await window.PFD_CXR_AI.analyze({image:cxrState.img,schema:CXR_SCHEMA}); (res&&res.findings||[]).forEach(f=>{ if(f.section&&f.finding) cxrState.find[f.section+'|'+f.finding]={side:f.side||'',zone:f.zone||''}; }); if(res&&res.impression) cxrState.kesan=res.impression; cxrRefresh(); }catch(e){ console.error(e); } }
function cxrPrompt(){ const sides=S=>(S.sides||['kanan','kiri','bilateral']).filter(Boolean);
  const tek=cxrSec('teknik').fields.map(([k,l,t,o])=>`- ${l}: ${o.join(' / ')}`).join('\n');
  const sec=CXR_SCHEMA.filter(S=>S.items).map(S=>`${S.h.toUpperCase()}\n- Pilihan temuan: ${S.items.join('; ')}${sides(S).length?`\n- Sisi: ${sides(S).join(' / ')}`:''}${S.zones?`\n- Lokasi: ${S.zones.join(' / ')}`:''}\n- Kalimat bila normal: "${S.normal}"`).join('\n\n');
  return `Anda membantu dokter membaca foto toraks untuk tujuan edukasi. Foto terlampir sudah dianonimkan. Baca secara sistematis dengan urutan: teknik, tulang dan jaringan lunak, pleura, diafragma, trakea, paru, jantung dan mediastinum, lalu kesan.

Aturan:
1. Gunakan HANYA istilah temuan dari daftar di bawah, tulis persis sama, tambahkan sisi dan lokasi bila relevan.
2. Bila suatu bagian normal, pakai kalimat normal yang disediakan.
3. Bila foto tidak cukup jelas untuk menilai suatu bagian, tulis "tidak dapat dinilai" beserta alasannya. Jangan menebak.
4. Perkirakan CTR hanya bila batas jantung dan toraks terlihat jelas; sebutkan proyeksinya.
5. Jawab dalam bahasa Indonesia, tanpa nama pasien.

TEKNIK (pilih satu per baris)
${tek}

${sec}

Format jawaban, isi tiap bagian:
TEKNIK
TULANG DAN JARINGAN LUNAK
PLEURA
DIAFRAGMA
TRAKEA
PARU
JANTUNG DAN MEDIASTINUM (sertakan CTR bila dapat dinilai)
KESAN/KESIMPULAN (bernomor)
TINGKAT KEYAKINAN (rendah/sedang/tinggi) dan hal yang perlu dikonfirmasi dokter atau radiolog

Akhiri dengan: "Hasil AI, belum diverifikasi dokter. Bukan dasar keputusan klinis."`; }
function cxrCopyPrompt(){ const st=document.getElementById('cxrPromptMsg'), t=cxrPrompt(); const fail=()=>{ if(st) st.textContent='Salin manual dari kotak prompt.'; const a=document.getElementById('cxrPrompt'); if(a) a.select(); }; if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(()=>{ if(st) st.textContent='Prompt tersalin.'; },fail); else fail(); }
window.PFD_CXR={schema:CXR_SCHEMA,getState:()=>cxrState,report:cxrReport,json:cxrJson,setFindings(list){ (list||[]).forEach(f=>{ cxrState.find[f.section+'|'+f.finding]={side:f.side||'',zone:f.zone||''}; }); cxrRefresh(); }};
function guideHtml(id){
  const g=GUIDES[id];
  return (g.warning?`<div class="warning-note">${g.warning}</div>`:'')+g.steps.map((s,i)=>`<div class="algo-step ${i===0?'algo-start':'algo-action'}"><div class="algo-stepnum">Langkah ${i+1}</div><h3>${s.h}</h3><ul>${s.items.map(x=>`<li>${x}</li>`).join('')}</ul>${s.widget&&typeof window[s.widget]==='function'?`<div class="algo-widget">${window[s.widget]()}</div>`:''}</div>`).join('');
}
function openGuide(id){
  const g=GUIDES[id];
  document.getElementById('headerTitle').textContent=g.title;
  document.getElementById('headerSub').textContent=g.sub||'Algoritma klinis';
  document.getElementById('toolContainer').innerHTML=guideHtml(id)+`<div class="disclaimer">Gunakan bersama pedoman resmi terbaru, formularium/protokol institusi, dan penilaian klinis individual.</div>`;
  g.steps.forEach(st=>{ if(st.widgetInit&&typeof window[st.widgetInit]==='function') try{window[st.widgetInit]();}catch(e){console.error(e);} });
  openTool();
}

function openTool(id,def){
  const box=document.getElementById('toolContainer'); box.insertAdjacentHTML('afterbegin',flowHtml(id,def)+singkatanHtml(box.textContent));
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-tool').classList.add('active');
  document.getElementById('backBtn').classList.add('show');
  window.scrollTo(0,0);
}

// ================= REFERENCE CARDS =================
const REFCARDS = PFD_DATA["referensi"].REFCARDS;
REFCARDS.icdNoExpansion={title:'Paru Tidak Mengembang Pasca ICD/CTT',sub:'Evaluasi mekanis, kebocoran udara, Paru terjerat, dan REPE',sections:[{h:'Langkah 1',items:['Ulangi CXR dan cek undulasi/swinging pada water seal.','Tanpa undulasi: cek kinking, sumbatan, malposisi, dislodgement, sambungan, port water seal, dan level air.']},{h:'Langkah 2',items:['Bila ada undulasi, cek gelembung. Gelembung menetap → pertimbangkan kebocoran udara persisten/Fistel bronkopleura/malposisi.','Tidak gelembung tetapi paru tetap kolaps → pertimbangkan Paru terjerat, obstruksi bronkus, efusi/hematoma terlokulasi.']},{h:'Langkah 3',items:['Koreksi penyebab mekanis dan ulangi CXR.','Kebocoran persisten: pertimbangkan suction bertekanan rendah, blood patch/pleurodesis, atau konsul bedah toraks sesuai kasus.','CT toraks untuk Paru terjerat; bronkoskopi bila dicurigai obstruksi.','Waspadai edema paru re-ekspansi (REPE) setelah kolaps lama/suction dini.']} ]};
REFCARDS.evaluationTNM={title:'Kategori Evaluasi TNM (E)',sub:'Penanda jenis pemeriksaan diagnostik',sections:[
 {h:'E1–E4',items:['E1: Pemeriksaan fisis.','E2: Pencitraan.','E3a: Pengambilan sampel jaringan — sitologi.','E3b: Pengambilan sampel jaringan — histologi.','E4: Reseksi.']},
 {h:'Contoh',items:['cT2aN2aM0 E3a: konfirmasi sitologis status N digunakan untuk staging sebelum terapi.','pT1cN0M0 E4: staging berdasarkan reseksi definitif.']},
 {h:'Restaging (y)',items:['ycTNM: digunakan setelah terapi parsial atau lengkap tanpa reseksi.','ypTNM: digunakan setelah terapi parsial atau lengkap dan setelah reseksi.']}
]};
function openRef(id){
  const r = REFCARDS[id];
  document.getElementById('headerTitle').textContent = r.title;
  document.getElementById('headerSub').textContent = r.sub||'Referensi klinis';
  let html = r.sections.map(s=>`<div class="refcard-section"><h4>${s.h}</h4><ul>${s.items.map(i=>`<li>${i}</li>`).join('')}</ul></div>`).join('');
  document.getElementById('toolContainer').innerHTML = html;
  openTool();
}

// ================= SCORE ENGINE (checkbox / radio, jumlah poin) =================
const SCORES = {
meds:{title:'Skor MEDS — Sepsis IGD',sub:'Mortality in Emergency Department Sepsis',
  fields:[
    {id:'terminal',type:'checkbox',label:'Penyakit terminal (perkiraan harapan hidup <30 hari)',points:6},
    {id:'tachypnea',type:'checkbox',label:'Takipnea atau hipoksia',points:3},
    {id:'shock',type:'checkbox',label:'Syok septik',points:3},
    {id:'platelet',type:'checkbox',label:'Trombosit <150.000/mm³',points:3},
    {id:'bands',type:'checkbox',label:'Hitung jenis batang >5%',points:3},
    {id:'age',type:'checkbox',label:'Usia >65 tahun',points:3},
    {id:'lrti',type:'checkbox',label:'Infeksi saluran napas bawah',points:2},
    {id:'nursing',type:'checkbox',label:'Penghuni panti werda/rumah perawatan',points:2},
    {id:'mental',type:'checkbox',label:'Gangguan kesadaran',points:2}
  ],
  interpret:t=> t<=4 ? {cat:'Risiko sangat rendah (0–4)',text:'Mortalitas derivasi sekitar 1,1%.'} : t<=7 ? {cat:'Risiko rendah (5–7)',text:'Mortalitas derivasi sekitar 4,4%.'} : t<=12 ? {cat:'Risiko sedang (8–12)',text:'Mortalitas derivasi sekitar 9,3%.'} : t<=15 ? {cat:'Risiko tinggi (13–15)',text:'Mortalitas derivasi sekitar 16,1%.'} : {cat:'Risiko sangat tinggi (>15)',text:'Mortalitas derivasi sekitar 39%. Skor membantu prognosis, bukan pengganti tata laksana sepsis atau keputusan admisi.'}
},
piro:{title:'Skor PIRO — CAP ICU',sub:'Prediksi mortalitas 28 hari pada CAP berat',
  fields:[
    {id:'comorbid',type:'checkbox',label:'Komorbid: PPOK atau imunokompromis',points:1},
    {id:'age',type:'checkbox',label:'Usia >70 tahun',points:1},
    {id:'bacteremia',type:'checkbox',label:'Bakteremia',points:1},
    {id:'multilobar',type:'checkbox',label:'Opasitas multilobus pada foto toraks',points:1},
    {id:'shock',type:'checkbox',label:'Syok',points:1},
    {id:'hypoxemia',type:'checkbox',label:'Hipoksemia berat',points:1},
    {id:'aki',type:'checkbox',label:'Gagal ginjal akut',points:1},
    {id:'ards',type:'checkbox',label:'Acute respiratory distress syndrome',points:1}
  ],
  interpret:t=> t<=2 ? {cat:'Risiko rendah (0–2)',text:'Risiko mortalitas 28 hari relatif lebih rendah pada kohort CAP yang dirawat di ICU.'} : t===3 ? {cat:'Risiko menengah (3)',text:'Risiko mortalitas 28 hari meningkat; pantau kebutuhan ventilasi dan disfungsi organ.'} : t===4 ? {cat:'Risiko tinggi (4)',text:'Risiko mortalitas 28 hari tinggi; gunakan bersama penilaian klinis ICU.'} : {cat:'Risiko sangat tinggi (≥5)',text:'Risiko mortalitas 28 hari sangat tinggi. Probabilitas absolut berbeda antar-populasi; PIRO tidak menentukan terapi secara mandiri.'}
},
wells:{title:"Kriteria Wells (Emboli Paru)",sub:'Probabilitas pra-uji PE',
  fields:[
    {id:'dvt',type:'checkbox',label:'Tanda dan gejala klinis DVT',points:3},
    {id:'alt',type:'checkbox',label:'PE adalah diagnosis paling mungkin / sama mungkin',points:3},
    {id:'hr',type:'checkbox',label:'Denyut jantung >100/menit',points:1.5},
    {id:'immob',type:'checkbox',label:'Imobilisasi ≥3 hari ATAU bedah dalam 4 minggu terakhir',points:1.5},
    {id:'prev',type:'checkbox',label:'PE/DVT sebelumnya terdiagnosis objektif',points:1.5},
    {id:'hemop',type:'checkbox',label:'Hemoptisis',points:1},
    {id:'malig',type:'checkbox',label:'Keganasan (terapi dalam 6 bulan atau paliatif)',points:1}
  ],
  interpret:t=> t<=4 ? {cat:'PE Tidak Mungkin (≤4 poin)',text:'Pertimbangkan D-dimer sensitivitas tinggi. Di bawah ambang → PE dapat disingkirkan. Di atas ambang → lanjut CTPA/V-Q scan.'} : {cat:'PE Mungkin (>4 poin)',text:'Langsung ke pencitraan konfirmasi (CTPA atau V/Q scan); pemeriksaan D-dimer tidak diperlukan untuk menyingkirkan PE.'}
},
geneva:{title:'Skor Geneva (Revisi)',sub:'Probabilitas pra-uji PE',
  fields:[
    {id:'age',type:'checkbox',label:'Usia >65 tahun',points:1},
    {id:'prev',type:'checkbox',label:'DVT/PE sebelumnya',points:3},
    {id:'surg',type:'checkbox',label:'Bedah (anestesi umum) atau fraktur tungkai bawah dalam 1 bulan',points:2},
    {id:'malig',type:'checkbox',label:'Keganasan aktif',points:2},
    {id:'unipain',type:'checkbox',label:'Nyeri tungkai bawah unilateral',points:3},
    {id:'hemop',type:'checkbox',label:'Hemoptisis',points:2},
    {id:'palp',type:'checkbox',label:'Nyeri palpasi tungkai bawah + edema unilateral',points:4},
    {id:'hrrad',type:'radio',label:'Denyut jantung',options:[{label:'<75/menit',points:0},{label:'75–94/menit',points:3},{label:'≥95/menit',points:5}]}
  ],
  interpret:t=> t<=3 ? {cat:'Risiko rendah (0–3)',text:'Pertimbangkan aturan PERC untuk konfirmasi sebelum pemeriksaan lebih lanjut.'} : t<=10 ? {cat:'Risiko sedang (4–10)',text:'Pertimbangkan pemeriksaan D-dimer sensitivitas tinggi.'} : {cat:'Risiko tinggi (≥11)',text:'Pertimbangkan langsung ke CTPA.'}
},
stopbang:{title:'Skor STOP-BANG',sub:'Skrining apnea tidur obstruktif',
  fields:[
    {id:'snore',type:'checkbox',label:'Mendengkur keras (terdengar melalui pintu tertutup)',points:1},
    {id:'tired',type:'checkbox',label:'Sering lelah/fatigue/mengantuk siang hari',points:1},
    {id:'apnea',type:'checkbox',label:'Diamati berhenti bernapas saat tidur',points:1},
    {id:'bp',type:'checkbox',label:'Tekanan darah tinggi (diobati atau tidak)',points:1},
    {id:'bmi',type:'checkbox',label:'BMI >35 kg/m²',points:1},
    {id:'agec',type:'checkbox',label:'Usia >50 tahun',points:1},
    {id:'neck',type:'checkbox',label:'Lingkar leher >40 cm',points:1},
    {id:'gender',type:'checkbox',label:'Jenis kelamin laki-laki',points:1}
  ],
  interpret:t=> t<=2 ? {cat:'Risiko rendah OSA (0–2)',text:'Skrining tidak menunjukkan OSA bermakna.'} : t<=4 ? {cat:'Risiko sedang OSA (3–4)',text:'Pertimbangkan evaluasi lebih lanjut sesuai konteks klinis.'} : {cat:'Risiko tinggi OSA (5–8)',text:'Pertimbangkan modifikasi perioperatif (dosis narkotik, pemantauan PACU diperpanjang) dan rujukan polisomnografi.'}
},
ariscat:{title:'Skor ARISCAT',sub:'Risiko komplikasi pulmonal pascaoperasi (bedah non-kardiotoraks)',
  fields:[
    {id:'age',type:'radio',label:'Usia',options:[{label:'≤50 tahun',points:0},{label:'51–80 tahun',points:3},{label:'>80 tahun',points:16}]},
    {id:'spo2',type:'radio',label:'SpO2 praoperasi',options:[{label:'≥96%',points:0},{label:'91–95%',points:8},{label:'≤90%',points:24}]},
    {id:'infeksi',type:'checkbox',label:'Infeksi respirasi dalam 1 bulan terakhir',points:17},
    {id:'anemia',type:'checkbox',label:'Anemia praoperasi (Hb ≤10 g/dL)',points:11},
    {id:'insisi',type:'radio',label:'Lokasi insisi bedah',options:[{label:'Perifer',points:0},{label:'Abdomen atas',points:15},{label:'Intratoraks',points:24}]},
    {id:'durasi',type:'radio',label:'Durasi bedah',options:[{label:'≤2 jam',points:0},{label:'2–3 jam',points:16},{label:'>3 jam',points:23}]},
    {id:'emergensi',type:'checkbox',label:'Prosedur emergensi',points:8}
  ],
  interpret:t=> t<26 ? {cat:'Risiko rendah (<26)',text:'Perawatan perioperatif standar: mobilisasi dini, analgesia adekuat, spirometri insentif, fisioterapi dada dasar.'} : t<=44 ? {cat:'Risiko sedang (26–44)',text:'Tambahkan optimalisasi praoperasi (berhenti merokok, koreksi anemia), manuver recruitment intraoperatif, higiene pulmonal agresif pascaoperasi.'} : {cat:'Risiko tinggi (≥45)',text:'Pertimbangkan program latihan otot inspirasi praoperasi, hindari driving pressure tinggi intraoperatif, dukungan respirasi dini (CPAP/BiPAP) pascaoperasi dengan pemantauan ICU waspada.'}
},
cat:{title:'CAAT™ / COPD Assessment Test (CAT™)',sub:'Dampak gejala PPOK terhadap kesehatan pasien (0–5 tiap item)',
  fields:['Batuk','Dahak','Rasa sesak di dada','Sesak napas (aktivitas)','Keterbatasan aktivitas di rumah','Kepercayaan diri keluar rumah','Kualitas tidur','Energi/tenaga'].map((lbl,i)=>({
    id:'c'+i,type:'radio',label:lbl,options:[0,1,2,3,4,5].map(v=>({label:String(v)+(v===0?' (tidak ada dampak)':v===5?' (dampak sangat berat)':''),points:v}))
  })),
  interpret:t=> t<10 ? {cat:'Dampak kesehatan rendah (<10)',text:'Fokus berhenti merokok, perawatan preventif, bronkodilator sesuai kebutuhan.'} : {cat:'Dampak sedang–tinggi (≥10)',text:'Sesuai kriteria GOLD grup B atau E — pertimbangkan LABA+LAMA sebagai terapi awal; ICS bila eosinofil darah ≥300 pada grup E. Lihat juga kalkulator Kriteria GOLD.'}
},
news2:{title:'Skor NEWS2 — Skala SpO2 1',sub:'Pasien umum (target SpO2 94–98%) · NICE NG51/NG254, SSC 2026',
  fields:[
    {id:'spo2',type:'radio',def:3,label:'Saturasi oksigen — Skala 1',options:[{label:'≤91%',points:3},{label:'92–93%',points:2},{label:'94–95%',points:1},{label:'≥96%',points:0}]},
    {id:'o2',type:'checkbox',label:'Menggunakan oksigen tambahan (bukan udara ruangan)',points:2},
    {id:'rr',type:'radio',def:2,label:'Frekuensi napas (napas/menit)',options:[{label:'≤8',points:3},{label:'9–11',points:1},{label:'12–20',points:0},{label:'21–24',points:2},{label:'≥25',points:3}]},
    {id:'sbp',type:'radio',def:3,label:'Tekanan darah sistolik (mmHg)',options:[{label:'≤90',points:3},{label:'91–100',points:2},{label:'101–110',points:1},{label:'111–219',points:0},{label:'≥220',points:3}]},
    {id:'hr',type:'radio',def:2,label:'Denyut jantung (/menit)',options:[{label:'≤40',points:3},{label:'41–50',points:1},{label:'51–90',points:0},{label:'91–110',points:1},{label:'111–130',points:2},{label:'≥131',points:3}]},
    {id:'avpu',type:'radio',def:0,label:'Kesadaran (ACVPU)',options:[{label:'Alert',points:0},{label:'New Confusion / Voice / Pain / Unresponsive',points:3}]},
    {id:'temp',type:'radio',def:2,label:'Suhu tubuh (°C)',options:[{label:'≤35,0',points:3},{label:'35,1–36,0',points:1},{label:'36,1–38,0',points:0},{label:'38,1–39,0',points:1},{label:'≥39,1',points:2}]}
  ],
  interpret:t=> t===0 ? {cat:'Risiko sangat rendah (0)',text:'Pemantauan rutin minimal tiap 12 jam.'} : t<=4 ? {cat:'Risiko rendah (1–4)',text:'Pemantauan tiap 4–6 jam; perawat menilai perlunya eskalasi. NICE NG51/NG254: sepsis tidak mungkin bila tidak ada kecurigaan klinis lain.'} : t<=6 ? {cat:'Risiko sedang (5–6)',text:'Reviu segera oleh klinisi berkompeten. Bila curiga sepsis: antibiotik ≤3 jam (≤1 jam bila sepsis probable menurut SSC 2026). Pemantauan minimal tiap jam.'} : {cat:'Risiko tinggi (≥7)',text:'Respons darurat oleh tim senior/kritis; bila curiga sepsis: antibiotik ≤1 jam, biakan, laktat, resusitasi cairan, pertimbangkan HDU/ICU.'}
},
news2s2:{title:'Skor NEWS2 — Skala SpO2 2',sub:'Gagal napas hiperkapnik (target SpO2 88–92%)',
  fields:[
    {id:'spo2',type:'radio',def:3,label:'Saturasi oksigen — Skala 2 (hanya bila target 88–92% ditetapkan klinisi)',options:[{label:'≤83%',points:3},{label:'84–85%',points:2},{label:'86–87%',points:1},{label:'88–92%, atau ≥93% dengan udara ruangan',points:0},{label:'93–94% dengan O2',points:1},{label:'95–96% dengan O2',points:2},{label:'≥97% dengan O2',points:3}]},
    {id:'o2',type:'checkbox',label:'Menggunakan oksigen tambahan (bukan udara ruangan)',points:2},
    {id:'rr',type:'radio',def:2,label:'Frekuensi napas (napas/menit)',options:[{label:'≤8',points:3},{label:'9–11',points:1},{label:'12–20',points:0},{label:'21–24',points:2},{label:'≥25',points:3}]},
    {id:'sbp',type:'radio',def:3,label:'Tekanan darah sistolik (mmHg)',options:[{label:'≤90',points:3},{label:'91–100',points:2},{label:'101–110',points:1},{label:'111–219',points:0},{label:'≥220',points:3}]},
    {id:'hr',type:'radio',def:2,label:'Denyut jantung (/menit)',options:[{label:'≤40',points:3},{label:'41–50',points:1},{label:'51–90',points:0},{label:'91–110',points:1},{label:'111–130',points:2},{label:'≥131',points:3}]},
    {id:'avpu',type:'radio',def:0,label:'Kesadaran (ACVPU)',options:[{label:'Alert',points:0},{label:'New Confusion / Voice / Pain / Unresponsive',points:3}]},
    {id:'temp',type:'radio',def:2,label:'Suhu tubuh (°C)',options:[{label:'≤35,0',points:3},{label:'35,1–36,0',points:1},{label:'36,1–38,0',points:0},{label:'38,1–39,0',points:1},{label:'≥39,1',points:2}]}
  ],
  interpret:t=> t===0 ? {cat:'Risiko sangat rendah (0)',text:'Pemantauan rutin minimal tiap 12 jam.'} : t<=4 ? {cat:'Risiko rendah (1–4)',text:'Pemantauan tiap 4–6 jam; perawat menilai perlunya eskalasi. NICE NG51/NG254: sepsis tidak mungkin bila tidak ada kecurigaan klinis lain.'} : t<=6 ? {cat:'Risiko sedang (5–6)',text:'Reviu segera oleh klinisi berkompeten. Bila curiga sepsis: antibiotik ≤3 jam (≤1 jam bila sepsis probable menurut SSC 2026). Pemantauan minimal tiap jam.'} : {cat:'Risiko tinggi (≥7)',text:'Respons darurat oleh tim senior/kritis; bila curiga sepsis: antibiotik ≤1 jam, biakan, laktat, resusitasi cairan, pertimbangkan HDU/ICU.'}
},
bsi:{title:'Bronchiectasis Severity Index (BSI)',sub:'Chalmers JD dkk. Am J Respir Crit Care Med 2014;189:576–85',
  fields:[
    {id:'age',type:'radio',def:0,label:'Usia (tahun)',options:[{label:'<50',points:0},{label:'50–69',points:2},{label:'70–79',points:4},{label:'≥80',points:6}]},
    {id:'bmi',type:'radio',def:1,label:'IMT (kg/m²)',options:[{label:'<18,5',points:2},{label:'≥18,5',points:0}]},
    {id:'fev',type:'radio',def:0,label:'VEP1 % prediksi',options:[{label:'>80%',points:0},{label:'50–80%',points:1},{label:'30–49%',points:2},{label:'<30%',points:3}]},
    {id:'hosp',type:'checkbox',label:'Rawat inap karena eksaserbasi dalam 2 tahun terakhir',points:5},
    {id:'exac',type:'radio',def:0,label:'Eksaserbasi dalam 1 tahun terakhir',options:[{label:'0–2 kali',points:0},{label:'≥3 kali',points:2}]},
    {id:'mrc',type:'radio',def:0,label:'Skala sesak MRC',options:[{label:'1–3',points:0},{label:'4',points:2},{label:'5',points:3}]},
    {id:'pseudo',type:'checkbox',label:'Kolonisasi Pseudomonas aeruginosa',points:3},
    {id:'other',type:'checkbox',label:'Kolonisasi mikroorganisme lain',points:1},
    {id:'rad',type:'checkbox',label:'Keterlibatan ≥3 lobus atau bronkiektasis kistik pada HRCT',points:1}
  ],
  interpret:t=> t<=4 ? {cat:'Ringan (0–4)',text:'Mortalitas 1 tahun 0–2,8%; rawat inap 1 tahun 0–3,4% (mortalitas 4 tahun 0–5,3%). Tata laksana dasar: fisioterapi dada/bersihan saluran napas, rehabilitasi paru, vaksinasi, terapi penyebab (ERS 2017).'} : t<=8 ? {cat:'Sedang (5–8)',text:'Mortalitas 1 tahun 0,8–4,8%; rawat inap 1 tahun 1,0–7,2% (mortalitas 4 tahun 4–11,3%). Evaluasi kolonisasi, eradikasi P. aeruginosa bila isolasi baru; pertimbangkan antibiotik jangka panjang bila ≥3 eksaserbasi/tahun (ERS 2017).'} : {cat:'Berat (≥9)',text:'Mortalitas 1 tahun 7,6–10,5%; rawat inap 1 tahun 16,7–52,6% (mortalitas 4 tahun 9,9–29,2%). Rujuk ke layanan spesialis, optimalkan terapi jangka panjang (makrolid atau antibiotik inhalasi), dan pertimbangkan evaluasi transplantasi pada kasus terpilih.'}
},
dic:{title:'Skor ISTH Overt DIC',sub:'Diagnosis DIC pada sepsis (ulang tiap 6–24 jam)',
  fields:[
    {id:'plt',type:'radio',def:0,label:'Trombosit (/µL)',options:[{label:'>100.000',points:0},{label:'50.000–100.000',points:1},{label:'<50.000',points:2}]},
    {id:'dd',type:'radio',def:0,label:'Peningkatan D-dimer / FDP',options:[{label:'Tidak meningkat',points:0},{label:'Meningkat sedang',points:2},{label:'Meningkat tinggi',points:3}]},
    {id:'pt',type:'radio',def:0,label:'Pemanjangan PT',options:[{label:'<3 detik',points:0},{label:'3–6 detik',points:1},{label:'>6 detik',points:2}]},
    {id:'fib',type:'radio',def:0,label:'Fibrinogen',options:[{label:'>100 mg/dL',points:0},{label:'≤100 mg/dL',points:1}]}
  ],
  interpret:t=> t>=5 ? {cat:'Overt DIC (≥5)',text:'Terapi penyebab dasar (OAT adekuat, tata laksana sepsis). Transfusi berbasis perdarahan: trombosit bila perdarahan dan <50.000 (tanpa perdarahan <10.000–20.000); FFP 10–15 mL/kg bila PT/aPTT >1,5×; kriopresipitat bila fibrinogen <100–150 mg/dL. Profilaksis DVT pada DIC tanpa perdarahan. Ulangi skor tiap 6–24 jam.'} : {cat:'Tidak sesuai overt DIC (<5)',text:'Sugestif non-overt DIC bila ada kelainan; ulangi pemeriksaan tiap 1–2 hari atau 6–24 jam bila klinis memburuk.'}
}
};
let currentScore = null, scoreState = {};
function openScore(id){
  currentScore = id; scoreState = {};
  const s = SCORES[id];
  document.getElementById('headerTitle').textContent = s.title;
  document.getElementById('headerSub').textContent = s.sub||'Kalkulator skor';
  s.fields.forEach(f=>{ scoreState[f.id] = f.type==='radio' ? (f.options[f.def||0].points) : 0; });
  renderScore();
  openTool(id,'score');
}
function renderScore(){
  const s=SCORES[currentScore], chk=s.fields.filter(f=>f.type==='checkbox'), rad=s.fields.filter(f=>f.type==='radio');
  document.getElementById('toolContainer').innerHTML=`<div class="hub2"><div class="hub-in">${chk.map(f=>`<label class="score-check"><input type="checkbox" onchange="scoreCheck('${f.id}',${f.points},this.checked)"> <span>${f.label} <b>(+${f.points})</b></span></label>`).join('')}<div class="cr-grid">${rad.map((f,i)=>`<fieldset class="cr-q"><legend><span>${i+1}</span> ${f.label}</legend><div class="cr-opts" style="--n:${Math.min(f.options.length,4)}">${f.options.map((o,k)=>`<label class="cr-o"><input type="radio" name="sc_${f.id}" ${k===(f.def||0)?'checked':''} onchange="scoreRadio('${f.id}',${o.points})"><span class="cr-t">${icoFor(o.label)||icoFor(f.label)?crI(ICO[icoFor(o.label)||icoFor(f.label)]):''}<span>${o.label.replace(/</g,'&lt;')}</span><small>${o.points} poin</small></span></label>`).join('')}</div></fieldset>`).join('')}</div></div><aside class="hub-res" aria-label="Hasil"><div class="score-total" id="scoreTotalBox" aria-live="polite"></div></aside></div>`;
  updateScoreTotal();
}
function scoreCheck(id,points,checked){ scoreState[id] = checked ? points : 0; updateScoreTotal(); }
function scoreRadio(id,points){ scoreState[id] = points; updateScoreTotal(); }
function updateScoreTotal(){
  const s = SCORES[currentScore];
  const total = Object.values(scoreState).reduce((a,b)=>a+b,0);
  const r = s.interpret(total);
  let extra='';if(currentScore.startsWith('news2')&&Object.entries(scoreState).some(([k,v])=>k!=='o2'&&v===3))extra+='<div class="mini-note" style="margin-top:8px">Ada satu parameter bernilai 3: reviu segera oleh klinisi dalam 30 menit walaupun skor total rendah.</div>';if(currentScore==='wells'){const unstable='<li><b>Bila tidak stabil:</b> resusitasi, oksigenasi sesuai kebutuhan, ekokardiografi bedside, dan pertimbangkan reperfusi emergensi bila sesuai.</li>'; const advice=total<=4?'<li><b>Wells ≤4:</b> lakukan D-dimer sensitivitas tinggi bila sesuai. Bila negatif, emboli paru dapat disingkirkan pada populasi yang sesuai; bila positif, lanjutkan pencitraan CTPA atau V/Q.</li>':'<li><b>Wells &gt;4:</b> lanjutkan pencitraan CTPA atau V/Q; D-dimer tidak digunakan untuk menyingkirkan emboli paru pada kelompok ini.</li>'; extra='<div class="pathway-block"><h4>Saran tata laksana</h4><ul>'+unstable+advice+'</ul></div>';}document.getElementById('scoreTotalBox').innerHTML = `<b>${total} poin</b>${r.cat}<br>${r.text}${extra}`;
}

// ================= CUSTOM CALCULATORS =================
function openCustom(id){
  document.getElementById('headerTitle').textContent = CUSTOM_TITLES[id][0];
  document.getElementById('headerSub').textContent = CUSTOM_TITLES[id][1];
  document.getElementById('toolContainer').innerHTML = CUSTOM_BUILDERS[id]();
  [document.getElementById('toolContainer'),...document.querySelectorAll('#toolContainer [role=tabpanel]')].forEach(splitRes);
  openTool(id,'calc');
  const init={chemodose:()=>updateChemoPlan('cpS'),tbRoEso:calcTBROESO,mediastinum:calcMediastinum,psiport:()=>{window._capAuto='';calcPSI();calcHapRisk();},tbInt:initTBInt,gagalNapas:initGagalNapas,whoPain:calcVas,mesothelioma:calcMeso,egfrTox:refreshToxGrades,tpt:calcTPT,asthmaPeak:calcAsthmaPeak,cancerRisk:calcCancerRisk,recist:initRECIST,peCat:calcPeCat,pleuralInf:calcPleural,copdExac:calcCopdExac,asthmaSev:calcAsthmaSev,sofa2:calcSofa2,cxrRead:cxrBind,peakflow:calcPeakFlow,kasus:ksMenu};
  window._hub=''; if(HUBS[id]) hubInit(id); else if(init[id]) init[id]();
}
const CUSTOM_TITLES = PFD_DATA["alat"].CUSTOM_TITLES;
const CUSTOM_BUILDERS = {
psiport:()=>tabsHtml('pna',[['cap','CAP: PSI/PORT dan CURB-65',capHtml()],
  ['hap','HAP dan VAP',selField('hapType','Jenis pneumonia nosokomial',[['hap','HAP: awitan ≥48 jam setelah masuk rumah sakit'],['vap','VAP: awitan >48 jam setelah intubasi']],'calcHapRisk')+hapRiskWidget()+dxCard('hapDx')+guidePart('hap')+(GUIDES.hap.warning?`<div class="disclaimer">${GUIDES.hap.warning}</div>`:'')],
  ['piro','PIRO: CAP di ICU','<p class="tn-note">Infiltrat multilobar, syok, hipoksemia, dan usia diambil dari tab CAP.</p>'+[['piCom','Komorbid: PPOK atau imunokompromis'],['piBac','Bakteremia'],['piAki','Gagal ginjal akut'],['piArds','ARDS']].map(x=>chkField(x[0],x[1],'calcPSI')).join('')+'<div id="piroOut" aria-live="polite"></div>'],
  ['dos','Dosis antibiotik',doseBox('ceftri,ampisul,amoxclav,azi,levo,moxi,piptaz,cefepime,mero,linez,vankoiv')],
  ['vak','Vaksinasi pneumokokus',refPart('pcv')]]),
peakflow:()=>`
  <div class="pathway-block"><h4>Data pasien (Pneumobile)</h4><div class="clinical-grid">${pnmFields('pf','calcPeakFlow',true)}</div></div>
  <div class="pathway-block"><h4>Hasil pengukuran</h4><div class="clinical-grid"><div class="field"><label>Satuan APE</label><select id="pfUnit" onchange="calcPeakFlow()"><option value="lmin">L/menit</option><option value="ls">L/detik</option></select></div><div class="field"><label>APE aktual</label><input type="number" id="pfActual" oninput="calcPeakFlow()"></div><div class="field"><label>APE terbaik pribadi (opsional)</label><input type="number" id="pfBest" oninput="calcPeakFlow()"></div><div class="field"><label>Hasil VEP1 (mL, opsional)</label><input type="number" id="pfFev" oninput="calcPeakFlow()"></div><div class="field"><label>Hasil KVP (mL, opsional)</label><input type="number" id="pfFvc" oninput="calcPeakFlow()"></div></div></div>
  <div class="score-total" id="pfTotalBox">Pilih jenis kelamin, isi usia dan tinggi badan.</div>
  <div class="disclaimer">${PNM_NOTE} Zona: hijau ≥80%, kuning 50–79%, merah &lt;50% dari nilai terbaik pribadi (bila ada) atau prediksi.</div>`,
o2calc:()=>`
  <div class="pathway-block"><h4>Kandungan & penghantaran oksigen</h4><div class="clinical-grid">
  <div class="field"><label>Hb (g/dL)</label><input type="number" step="0.1" id="o2Hb" oninput="calcO2()"></div>
  <div class="field"><label>SaO2 (%)</label><input type="number" id="o2Sa" oninput="calcO2()"></div>
  <div class="field"><label>PaO2 (mmHg)</label><input type="number" id="o2Pa" oninput="calcO2()"></div>
  <div class="field"><label>Curah jantung (L/menit, opsional)</label><input type="number" step="0.1" id="o2CO" oninput="calcO2()"></div></div></div>
  <div class="pathway-block"><h4>Durasi tabung oksigen</h4><div class="clinical-grid">
  <div class="field"><label>Tekanan terbaca (bar)</label><input type="number" id="o2P" oninput="calcO2()"></div>
  <div class="field"><label>Tekanan cadangan (bar)</label><input type="number" id="o2Pr" value="20" oninput="calcO2()"></div>
  <div class="field"><label>Volume air tabung (L)</label><input type="number" step="0.1" id="o2V" oninput="calcO2()"></div>
  <div class="field"><label>Aliran (L/menit)</label><input type="number" step="0.5" id="o2Flow" oninput="calcO2()"></div></div></div>
  <div class="pathway-block"><h4>Konsumsi O2 murni pada HFNC</h4><div class="clinical-grid">
  <div class="field"><label>Aliran total HFNC (L/menit)</label><input type="number" id="o2HfFlow" oninput="calcO2()"></div>
  <div class="field"><label>FiO2 (%)</label><input type="number" id="o2HfFio2" oninput="calcO2()"></div></div></div>
  <div class="score-total" id="o2Box">Isi kelompok nilai mana pun untuk menghitung.</div>
  <div class="disclaimer">CaO2 = 1,34 × Hb × SaO2 + 0,003 × PaO2 (mL O2/dL). DO2 = CO × CaO2 × 10 (mL/menit). Durasi tabung (menit) = (P terbaca − P cadangan) × volume air ÷ aliran. Konsumsi O2 HFNC ≈ aliran total × (FiO2 − 0,209) ÷ 0,791.</div>`,
peCat:()=>peCatWidget(),
pleuralInf:()=>pleuralWidget(),
copdExac:()=>copdExacWidget(),
asthmaSev:()=>asthmaSevWidget(),
steroid:()=>`
  <div class="field"><label>Dari steroid</label><select id="stFrom" onchange="calcSteroid()">
    <option value="hydrocortisone">Hidrokortison</option><option value="cortisone">Kortison</option>
    <option value="prednisone" selected>Prednison/Prednisolon</option><option value="methylprednisolone">Metilprednisolon</option>
    <option value="dexamethasone">Deksametason</option><option value="betamethasone">Betametason</option>
    <option value="triamcinolone">Triamsinolon</option></select></div>
  <div class="field"><label>Dosis (mg)</label><input type="number" id="stDose" oninput="calcSteroid()" placeholder="mis. 40"></div>
  <div class="field"><label>Ke steroid</label><select id="stTo" onchange="calcSteroid()">
    <option value="hydrocortisone">Hidrokortison</option><option value="cortisone">Kortison</option>
    <option value="prednisone">Prednison/Prednisolon</option><option value="methylprednisolone" selected>Metilprednisolon</option>
    <option value="dexamethasone">Deksametason</option><option value="betamethasone">Betametason</option>
    <option value="triamcinolone">Triamsinolon</option></select></div>
  <div class="score-total" id="stTotalBox">Isi dosis untuk menghitung.</div>
  <div class="disclaimer">Berdasarkan potensi glukokortikoid relatif standar. Untuk pasien steroid kronik dosis suprafisiologis, pertimbangkan tapering; hindari penghentian mendadak setelah >2–3 minggu terapi (risiko krisis adrenal). Dosis stres akut: 2–3× dosis biasa, atau hidrokortison 50 mg tiap 6–8 jam.</div>`,
fio2adjust:()=>`
  <div class="formula-box">FiO2 baru ≈ FiO2 sekarang × (PaO2 target ÷ PaO2 sekarang)</div>
  <div class="field"><label>FiO2 saat ini (%)</label><input type="number" id="fadjFiO2" min="21" max="100" oninput="calcFiO2Adjust()" placeholder="mis. 60"></div>
  <div class="field"><label>PaO2 saat ini (mmHg)</label><input type="number" id="fadjPaO2" oninput="calcFiO2Adjust()" placeholder="mis. 55"></div>
  <div class="field"><label>PaO2 target (mmHg)</label><input type="number" id="fadjTarget" value="60" oninput="calcFiO2Adjust()"></div>
  <div class="field"><label>PaCO2 (mmHg, opsional)</label><input type="number" id="fadjPCO2" oninput="calcFiO2Adjust()"></div>
  <div class="field"><label>HCO3− (mmol/L, opsional)</label><input type="number" id="fadjHCO3" oninput="calcFiO2Adjust()"></div>
  <div class="score-total" id="fadjBox">Isi FiO2 dan PaO2 untuk menghitung.</div>
  <div class="disclaimer">Perkiraan proporsional ini hanya panduan awal dan paling tidak andal pada pirau berat/ARDS. Titrasi terhadap SpO2/PaO2, PEEP, ventilasi, hemodinamik, dan protokol ARDS; FiO2 tidak boleh melebihi 100%.</div>`,
infusion:()=>`
  <div class="formula-box">Laju (mL/jam) = dosis (mcg/kg/menit) × BB × 60 ÷ konsentrasi (mcg/mL)</div>
  <div class="field"><label>Berat badan (kg)</label><input type="number" id="infWeight" oninput="calcInfusion()"></div>
  <div class="field"><label>Dosis target (mcg/kg/menit)</label><input type="number" step="0.01" id="infDose" oninput="calcInfusion()"></div>
  <div class="field"><label>Jumlah obat dalam larutan (mg)</label><input type="number" step="0.01" id="infDrug" oninput="calcInfusion()"></div>
  <div class="field"><label>Volume akhir larutan (mL)</label><input type="number" id="infVolume" oninput="calcInfusion()"></div>
  <div class="score-total" id="infBox">Isi semua parameter untuk menghitung.</div>
  <div class="disclaimer">Kalkulator ini hanya konversi matematis. Verifikasi obat, konsentrasi, dosis maksimum, satuan, kompatibilitas, serta laju pompa secara independen sebelum pemberian.</div>`,
spirometry:()=>`
  <button type="button" class="mini-btn sp-link" onclick="openView('spiro')">Tonton tutorial dan animasi spirometri</button>
  <div class="pathway-block"><h4>Prediksi Pneumobile (opsional)</h4><div class="clinical-grid">${pnmFields('spn','pnmFillSpiro',true)}</div><div class="mini-note" id="spPnmOut">Isi untuk mengisi VEP1/KVP prediksi otomatis bila kolom prediksi kosong.</div></div>
  <div class="pathway-block"><h4>Pre-BD</h4>
  <div class="clinical-grid"><div class="field"><label>VEP1 pre-BD (L)</label><input type="number" step="0.01" id="spFevPre" oninput="calcSpirometry()"></div><div class="field"><label>KVP pre-BD (L)</label><input type="number" step="0.01" id="spFvcPre" oninput="calcSpirometry()"></div><div class="field"><label>VEP1 prediksi (L)</label><input type="number" step="0.01" id="spFevPred" oninput="calcSpirometry()"></div><div class="field"><label>KVP prediksi (L)</label><input type="number" step="0.01" id="spFvcPred" oninput="calcSpirometry()"></div></div></div>
  <div class="pathway-block"><h4>Z-score / LLN (ERS/ATS 2022, persamaan GLI)</h4>
  <div class="clinical-grid"><div class="field"><label>z-score VEP1/KVP</label><input type="number" step="0.01" id="spZRatio" oninput="calcSpirometry()"></div><div class="field"><label>z-score VEP1</label><input type="number" step="0.01" id="spZFev" oninput="calcSpirometry()"></div><div class="field"><label>z-score KVP</label><input type="number" step="0.01" id="spZFvc" oninput="calcSpirometry()"></div><div class="field"><label>LLN VEP1/KVP (mis. 0,68; bila z tidak ada)</label><input type="number" step="0.01" id="spLlnRatio" oninput="calcSpirometry()"></div><div class="field"><label>LLN KVP (L, bila z tidak ada)</label><input type="number" step="0.01" id="spLlnFvc" oninput="calcSpirometry()"></div></div>
  <div class="mini-note">LLN = z-score −1,645 (persentil ke-5). Ambil z-score/LLN dari laporan alat spirometri (GLI 2012 atau GLI Global 2022).</div></div>
  <div class="pathway-block"><h4>Post-BD</h4>
  <div class="clinical-grid"><div class="field"><label>VEP1 post-BD (L)</label><input type="number" step="0.01" id="spFevPost" oninput="calcSpirometry()"></div><div class="field"><label>KVP post-BD (L)</label><input type="number" step="0.01" id="spFvcPost" oninput="calcSpirometry()"></div></div></div>
  <div class="pathway-block"><h4>Parameter tambahan</h4><div class="clinical-grid"><div class="field"><label>KV (L, opsional untuk udara terperangkap)</label><input type="number" step="0.01" id="spVc" oninput="calcSpirometry()"></div><div class="field"><label>APE pre-BD (L/menit, opsional)</label><input type="number" id="spPefPre" oninput="calcSpirometry()"></div><div class="field"><label>APE post-BD (L/menit, opsional)</label><input type="number" id="spPefPost" oninput="calcSpirometry()"></div><div class="field"><label>KV % prediksi (opsional)</label><input type="number" id="spVcPct" oninput="calcSpirometry()"></div><div class="field"><label>DLCO % prediksi (opsional)</label><input type="number" id="spDlco" oninput="calcSpirometry()"></div></div></div>
  <div class="score-total" id="spBox">Isi minimal VEP1 dan KVP pre-BD.</div>
  <div class="sp-mini" id="spCurve"></div>
  <div class="disclaimer">Interpretasi fisiologis memakai ERS/ATS 2022 (LLN/z-score). Diagnosis klinis PPOK tetap memakai kriteria GOLD (VEP1/KVP post-BD <0,70) dalam konteks klinis yang sesuai; keduanya ditampilkan terpisah. Spirometri normal tidak menyingkirkan penyakit paru. Restriksi harus dikonfirmasi dengan TLC. Kriteria kualitas: 3 manuver acceptable, 2 reprodusibel (beda ≤150 mL), maksimal 8 kali.</div>`,
chemodose:()=>`
  <div class="formula-box">BSA Mosteller = √[(tinggi cm × berat kg)/3600]. Dosis = BSA × mg/m². Perhitungan AUC karboplatin: dosis (mg) = target AUC × (GFR/CrCl + 25). Verifikasi metode GFR/CrCl dan batas fungsi ginjal sesuai protokol.</div>
  <div class="field"><label>Tinggi badan (cm)</label><input type="number" id="chHeight" oninput="calcChemoDose()"></div>
  <div class="field"><label>Berat badan (kg)</label><input type="number" id="chWeight" oninput="calcChemoDose()"></div>
  <div class="field"><label>Dosis regimen (mg/m², opsional)</label><input type="number" step="0.1" id="chMgM2" oninput="calcChemoDose()"></div>
  <div class="field"><label>Target AUC karboplatin</label><select id="chAuc" onchange="calcChemoDose()"><option value="">Tidak dihitung</option><option value="3">AUC 3</option><option value="4">AUC 4</option><option value="5">AUC 5</option><option value="6">AUC 6</option><option value="7">AUC 7</option><option value="8">AUC 8</option></select></div>
  <div class="field"><label>GFR/CrCl untuk perhitungan Calvert (mL/menit)</label><input type="number" step="0.1" id="chGfr" oninput="calcChemoDose()"></div>
  <label class="score-check"><input type="checkbox" id="chCap125" checked onchange="calcChemoDose()"> Gunakan batas GFR 125 mL/menit untuk perhitungan karboplatin</label>
  <div class="score-total" id="chBox">Isi tinggi dan berat badan untuk menghitung BSA.</div>
  ${chemoPlanHtml('cpS')}
  <p class="tn-note">Rujukan: <sup>1</sup>NCCN SCLC v1.2027; <sup>7</sup>NCCN NSCLC v2.2027; <sup>9</sup>Azzoli CG, et al. J Clin Oncol. 2009;27(36):6251–66; <sup>10</sup>Eisenhauer EA, et al. Eur J Cancer. 2009;45(2):228–47.</p>
  <div class="disclaimer">Jangan mengeksekusi order kemoterapi dari kalkulator ini saja. Verifikasi protokol, diagnosis, cycle day, batas dosis, fungsi organ, hasil laboratorium, premedikasi, dan pembulatan dosis dengan farmasis onkologi.</div>`,
fleischner:()=>`
  <div class="warning-note">Hanya untuk nodul insidental pada dewasa ≥35 tahun. Tidak berlaku untuk skrining, pasien dengan kanker aktif, atau imunosupresi.</div>
  <div class="field"><label>Tipe nodul</label><select id="flType" onchange="calcFleischner()"><option value="solid">Solid</option><option value="ground">Subsolid kaca asahan</option><option value="part">Subsolid part-solid</option></select></div>
  <div class="field"><label>Jumlah</label><select id="flCount" onchange="calcFleischner()"><option value="single">Tunggal</option><option value="multiple">Multipel</option></select></div>
  <div class="field"><label>Ukuran maksimum (mm)</label><input type="number" id="flSize" oninput="calcFleischner()"></div>
  <div class="field"><label>Risiko klinis</label><select id="flRisk" onchange="calcFleischner()"><option value="low">Rendah</option><option value="high">Tinggi</option></select></div>
  <div class="field"><label>Komponen solid (mm, bila part-solid)</label><input type="number" id="flSolid" oninput="calcFleischner()"></div>
  <div class="score-total" id="flBox">Isi ukuran nodul.</div>
  <div class="disclaimer">Gunakan CT thin-section dan kelola berdasarkan nodul paling mencurigakan. Morfologi, pertumbuhan, lokasi lobus atas, usia, dan merokok memodifikasi risiko.</div>`,
mediastinum:()=>mediastinumHtml(),
tbInt:()=>tbIntHtml(),
gagalNapas:()=>gagalNapasHtml(),
whoPain:()=>vasWidget(),
mesothelioma:()=>`
  <div class="pathway-block">
    <h4>TNM Mesotelioma Pleura — IASLC 9th Edition</h4>
    <div class="mini-note compact-note">Pilih T, N, dan M. Keterangan tiap komponen ditampilkan terpisah agar tidak bertumpuk.</div>
    <div class="clinical-grid">
      <div class="field"><label>T — Tumor primer</label><select id="mesoT" onchange="calcMeso()"><option value="T1">T1</option><option value="T2">T2</option><option value="T3">T3</option><option value="T4">T4</option></select></div>
      <div class="field"><label>N — Kelenjar getah bening</label><select id="mesoN" onchange="calcMeso()"><option value="N0">N0</option><option value="N1">N1</option><option value="N2">N2</option></select></div>
      <div class="field"><label>M — Metastasis</label><select id="mesoM" onchange="calcMeso()"><option value="M0">M0</option><option value="M1">M1</option></select></div>
    </div>
    <div class="clinical-grid">
      <div class="field"><label>Histologi</label><select id="mesoHist" onchange="calcMeso()"><option value="epi">Epithelioid</option><option value="biph">Biphasic</option><option value="sarco">Sarcomatoid</option></select></div>
      <div class="field"><label>Kandidat reseksi multimodalitas?</label><select id="mesoResect" onchange="calcMeso()"><option value="yes">Ya</option><option value="no">Tidak</option></select></div>
    </div>
    <div id="mesoTNMInfo" class="meso-tnm-card"></div>
  </div>
  <div class="score-total" id="mesoBox"></div>
  <div class="disclaimer">Diagnosis memerlukan histopatologi dan imunohistokimia. Reseksi hanya pada pasien sangat terpilih di pusat berpengalaman; keputusan wajib multidisiplin.</div>`,
recist:()=>`
  <div class="pathway-block"><h4>Komponen RECIST 1.1</h4><ol><li><b>Subjektif:</b> keluhan stabil / perbaikan / perburukan.</li><li><b>Semisubjektif:</b> berat badan.</li><li><b>Objektif:</b> evaluasi Pindai tomografi terkomputasi, idealnya dengan protokol dan ketebalan slice yang konsisten (5 mm sesuai kerangka aplikasi).</li></ol></div>
  <div class="pathway-block"><h4>Lesi target / measurable</h4><ul><li><b>Massa:</b> ≥10 mm pada CT (ketebalan irisan ≤5 mm) atau pemeriksaan fisis dengan jangka sorong; ≥20 mm pada foto toraks.</li><li><b>KGB:</b> ≥15 mm sumbu pendek pada CT.</li><li>Bila terdapat beberapa lesi target di beberapa organ: pilih lesi terbesar dan paling reproducible; maksimal 5 lesi total dan maksimal 2 lesi per organ.</li></ul></div>
  <div class="pathway-block"><h4>Istilah pengukuran</h4><ul><li><b>Sumbu panjang (long axis):</b> diameter terpanjang lesi non-nodal pada bidang aksial; dipakai untuk massa/lesi padat (target bila ≥10 mm).</li><li><b>Sumbu pendek (short axis):</b> diameter terpanjang yang tegak lurus terhadap sumbu panjang; dipakai untuk KGB (target bila ≥15 mm; normal &lt;10 mm).</li><li><b>Nadir:</b> jumlah diameter (SLD) terkecil yang pernah tercatat sejak baseline, termasuk baseline bila belum pernah mengecil. Nadir menjadi acuan PD (≥20% dan ≥5 mm dari nadir); baseline menjadi acuan PR (≥30%).</li></ul></div>
  <div id="recistLesions"></div>
  <div class="pathway-block"><h4>Lesi non-target / non-measurable</h4><ul><li>Massa &lt;10 mm; KGB ≥10 sampai &lt;15 mm sumbu pendek.</li><li>True unmeasurable: efusi pleura, efusi perikard, asites, lesi leptomeningeal.</li><li>Organomegali yang terukur secara fisik tetapi tidak terukur secara radiologis.</li></ul></div>
  <div class="score-group"><div class="qlabel"><b>Lesi baru</b></div><label class="score-check"><input type="checkbox" id="reNew" onchange="calcRECIST()"> Lesi baru teridentifikasi</label></div>
  <div class="result-panel"><div class="result-body"><h3 style="margin-top:0">Overall Response / Lesi target</h3><div class="score-total" id="reBox">Tambahkan lesi target.</div><div class="mini-note" id="reReason"></div></div></div>
  <div class="tx-block"><h4>Evaluasi lesi target</h4><table class="ref-table"><tr><td>CR</td><td>Semua lesi target non-nodal hilang dan semua KGB &lt;10 mm sumbu pendek.</td></tr><tr><td>PR</td><td>Lesi target mengecil ≥30% dari baseline.</td></tr><tr><td>SD</td><td>Tidak masuk PR atau PD.</td></tr><tr><td>PD</td><td>Jumlah diameter naik ≥20% dan ≥5 mm dari nadir, atau terdapat lesi baru.</td></tr></table></div>
  <div class="pathway-block"><h4>Evaluasi lesi non-target</h4><ul><li><b>CR:</b> semua lesi non-target hilang.</li><li><b>Non-CR/Non-PD:</b> lesi non-target persisten.</li><li><b>PD:</b> lesi non-target baru/progresi yang jelas sesuai evaluasi keseluruhan.</li></ul></div>
  ${chemoPlanHtml('rcP')}
  <p class="tn-note">Rujukan: <sup>1</sup>NCCN SCLC v1.2027; <sup>7</sup>NCCN NSCLC v2.2027; <sup>9</sup>Azzoli CG, et al. J Clin Oncol. 2009;27(36):6251–66; <sup>10</sup>Eisenhauer EA, et al. Eur J Cancer. 2009;45(2):228–47.</p>
  <div class="disclaimer">RECIST 1.1 harus diterapkan sesuai protokol pencitraan dan penelitian/klinis yang digunakan. Ukuran baseline, nadir, dan current harus berasal dari pemeriksaan yang comparable.</div>`,
egfrTox:()=>`<div class="field"><label>1. Pilihan efek samping kemoterapi</label><select id="toxType" onchange="refreshToxGrades()">${Object.entries(TOX).map(([k,x])=>`<option value="${k}">${x.n}</option>`).join('')}</select></div><div class="pathway-block"><h4>2. Grade CTCAE v5.0</h4><div id="toxNums" class="clinical-grid"></div><div class="field"><label>Grade (otomatis dari angka bila diisi; dapat diubah manual)</label><select id="toxGrade" onchange="calcEgfrTox()"></select></div><div id="toxDef" class="mini-note"></div></div><div class="pathway-block"><h4>3. Saran tata laksana</h4><div class="score-total" id="toxBox"></div></div><div class="disclaimer">Grade mengikuti CTCAE v5.0. Keputusan tunda, reduksi, atau penghentian disesuaikan dengan label obat, regimen, dan protokol institusi.</div>`,
tpt:()=>`
  <div class="field"><label>TB aktif sudah disingkirkan?</label><select id="tptActive" onchange="calcTPT()"><option value="no">Belum</option><option value="yes">Ya</option></select></div>
  <div class="field"><label>Kehamilan</label><select id="tptPreg" onchange="calcTPT()"><option value="no">Tidak</option><option value="yes">Ya</option></select></div>
  <div class="field"><label>Regimen TPT</label><select id="tptReg" onchange="calcTPT()"><option value="6H">6H</option><option value="3RH">3RH</option><option value="3HP">3HP</option><option value="1HP">1HP</option><option value="4R">4R</option><option value="6Lfx">6Lfx (kontak TB MDR/RR)</option></select></div>
  <div class="score-total" id="tptBox"></div>
  <div class="disclaimer">Bila kemudian terbukti TB bakteriologis: hentikan TPT dan mulai regimen OAT. Selesai semua dosis disebut pengobatan lengkap, bukan “sembuh”. Periksa interaksi rifapentine/rifampisin.</div>`,
  asthmaPeak:()=>`<div class="pathway-block"><h4>Data pasien (Pneumobile)</h4><div class="clinical-grid">${pnmFields('ap','calcAsthmaPeak',false)}</div></div><div class="pathway-block"><h4>Pengukuran APE</h4><div class="clinical-grid"><div class="field"><label>Satuan APE</label><select id="apUnit" onchange="calcAsthmaPeak()"><option value="lmin">L/menit</option><option value="ls">L/detik</option></select></div><div class="field"><label>APE pagi</label><input type="number" id="apMorning" oninput="calcAsthmaPeak()"></div><div class="field"><label>APE malam</label><input type="number" id="apNight" oninput="calcAsthmaPeak()"></div><div class="field"><label>APE terbaik pribadi (opsional)</label><input type="number" id="apBest" oninput="calcAsthmaPeak()"></div><div class="field"><label>Kenaikan VEP1/APE pasca-bronkodilator (%)</label><input type="number" id="apPostBD" oninput="calcAsthmaPeak()"></div></div></div><div class="score-group"><div class="qlabel"><b>Kontrol gejala GINA — dalam 4 minggu terakhir</b></div><label class="score-check"><input type="checkbox" id="gcDay" onchange="calcAsthmaPeak()"> Gejala siang &gt;2×/minggu</label><label class="score-check"><input type="checkbox" id="gcNight" onchange="calcAsthmaPeak()"> Terbangun malam karena asma</label><label class="score-check"><input type="checkbox" id="gcReliever" onchange="calcAsthmaPeak()"> Reliever SABA &gt;2×/minggu</label><label class="score-check"><input type="checkbox" id="gcActivity" onchange="calcAsthmaPeak()"> Aktivitas terbatas karena asma</label></div><div class="score-total" id="asthmaPeakBox">Isi APE pagi dan malam.</div><div class="disclaimer">${PNM_NOTE}</div>`,
  cancerRisk:()=>cancerRiskHtml(),
  sofa2:()=>sofa2Html(),
  tbRoEso:()=>`<div class="calc-card"><div class="field"><label>1. Efek samping obat (ESO)</label><select id="tbEsoType" onchange="calcTBROESO()"><option value="qt">Pemanjangan QTcF</option><option value="aki">Gagal ginjal akut</option><option value="k">Hipokalemia</option><option value="liver">Peningkatan fungsi hati</option><option value="optic">Neuritis optik</option><option value="gi">Saluran pencernaan</option><option value="neuropathy">Neuropati perifer</option><option value="depression">Depresi</option><option value="sleep">Gangguan tidur</option><option value="suicide">Percobaan bunuh diri</option><option value="thyroid">Hipotiroidisme</option><option value="skin">Perubahan warna kulit</option><option value="mucocut">Gejala mukokutaneus</option><option value="arth">Atralgia/artritis</option><option value="tendon">Tendinopati</option><option value="heme">Hematologi</option></select></div><div class="field"><label>2. Derajat keparahan</label><select id="tbEsoGrade" onchange="calcTBROESO()"><option value="1">Derajat 1 (ringan)</option><option value="2">Derajat 2 (sedang)</option><option value="3">Derajat 3 (berat)</option><option value="4">Derajat 4 (mengancam nyawa)</option></select></div><div class="mini-note">3. Saran tata laksana ditampilkan setelah ESO dan derajat dipilih.</div></div><div class="score-total" id="tbEsoBox"></div>`,
  cxrRead:()=>cxrToolHtml(),

};
function calcTBMeningitis(){const ids=['tm_sym5','tm_sys','tm_contact','tm_focal','tm_cn','tm_ams','tm_clear','tm_cells','tm_lymph','tm_prot','tm_glu','tm_hydro','tm_meningeal','tm_tuberculoma','tm_infarct','tm_basal','tm_cxr','tm_miliary','tm_extra','tm_afbculture','tm_naat'];const pts={tm_sym5:4,tm_sys:2,tm_contact:2,tm_focal:1,tm_cn:1,tm_ams:1,tm_clear:1,tm_cells:1,tm_lymph:1,tm_prot:1,tm_glu:1,tm_hydro:1,tm_meningeal:2,tm_tuberculoma:2,tm_infarct:1,tm_basal:2,tm_cxr:2,tm_miliary:4,tm_extra:2,tm_afbculture:4,tm_naat:4};let t=ids.reduce((a,id)=>a+(document.getElementById(id)?.checked?pts[id]:0),0),img=document.getElementById('tm_imaging')?.value==='yes';let cat=img?(t>=12?'Kemungkinan besar (probable)':t>=6?'Mungkin (possible)':'Di bawah ambang possible'):(t>=10?'Kemungkinan besar (probable)':t>=6?'Mungkin (possible)':'Di bawah ambang possible');const b=document.getElementById('tbMeningitisBox');if(b)b.innerHTML=`<b>Total ${t} poin</b>${cat}<br>${img?'Ambang CT/MRI: possible 6–11; probable ≥12.':'Tanpa CT/MRI: possible 6–9; probable ≥10.'}`;}
function calcAsthmaPeak(){
  const b=document.getElementById('asthmaPeakBox'); if(!b) return;
  const r=pnmRead('ap'), unit=document.getElementById('apUnit')?.value||'lmin', toL=x=>unit==='ls'?x*60:x;
  const am=parseFloat(document.getElementById('apMorning')?.value),an=parseFloat(document.getElementById('apNight')?.value),best=parseFloat(document.getElementById('apBest')?.value),post=parseFloat(document.getElementById('apPostBD')?.value);
  const P=r.pred, predTxt=P?`APE prediksi Pneumobile (${r.sex==='m'?'laki-laki':'perempuan'}): <b style="display:inline;font-size:inherit">${P.apeMin.toFixed(0)} L/menit</b> (${P.ape.toFixed(2)} L/detik)`:'Isi jenis kelamin, usia, dan tinggi badan untuk APE prediksi.';
  const q=['gcDay','gcNight','gcReliever','gcActivity'].filter(id=>document.getElementById(id)?.checked).length;
  const ctrl=q===0?'Terkontrol baik':q<=2?'Terkontrol sebagian':'Tidak terkontrol';
  if(!(am>0&&an>0)){ b.innerHTML=`${predTxt}<br>Isi APE pagi dan malam untuk menghitung variabilitas.<br>Kontrol gejala GINA: <b style="display:inline;font-size:inherit">${ctrl}</b> (${q}/4 ya)`; return; }
  const m=toL(am), n=toL(an), v=Math.abs(n-m)/((n+m)/2)*100, ref=best>0?toL(best):(P?P.apeMin:null);
  const varTxt=v>10?'>10% → variabilitas berlebih (mendukung asma bila dirata-rata 1–2 minggu)':'≤10% → tidak berlebih pada pengukuran ini';
  const pc=x=>ref?` (${(x/ref*100).toFixed(0)}% ${best>0?'terbaik pribadi':'prediksi'})`:'';
  b.innerHTML=`<b>Variabilitas diurnal APE: ${v.toFixed(1)}%</b>${varTxt}<br>APE pagi ${m.toFixed(0)} L/menit${pc(m)} · malam ${n.toFixed(0)} L/menit${pc(n)}<br>${predTxt}${ref?`<br>${apeZone(Math.min(m,n)/ref*100)[0]} berdasarkan APE terendah`:''}<br>Kontrol gejala GINA (4 minggu terakhir): <b style="display:inline;font-size:inherit">${ctrl}</b> (${q}/4 ya)${Number.isFinite(post)?`<br>Kenaikan pasca-bronkodilator ${post}%${post>=12?' (≥12%: reversibilitas bermakna bila juga ≥200 mL pada VEP1)':''}`:''}<br><span style="opacity:.85">Derajat berat asma menurut GINA ditentukan setelah beberapa bulan terapi.</span>`;
}

// ---------- Kartu resume diagnosis yang dapat disalin (dipakai CAP, TB, mediastinum) ----------
const dxCard=id=>`<div class="plate-card tn-card dx-card"><div class="tn-h"><h4 class="tn-sh">Resume Diagnosis Klinis</h4><button type="button" class="btn-primary tn-copy" onclick="copyDiagnosis('${id}','${id}Msg')">Salin Teks</button></div><textarea id="${id}" class="clin-input tn-dx" readonly aria-label="Resume diagnosis klinis"></textarea><span class="tn-copied" id="${id}Msg" role="status"></span></div>`;
const optHtml=(a,v)=>a.map(o=>`<option value="${o[0]}"${o[0]===v?' selected':''}>${o[1]}</option>`).join('');
const selField=(id,l,a,fn,v)=>`<div class="field"><label for="${id}">${l}</label><select id="${id}" onchange="${fn}()">${optHtml(a,v)}</select></div>`;
const numField=(id,l,fn,ph)=>`<div class="field"><label for="${id}">${l}</label><input type="number" inputmode="decimal" step="any" min="0" id="${id}" oninput="${fn}()"${ph?` placeholder="${ph}"`:''}></div>`;
const chkField=(id,l,fn)=>`<label class="score-check"><input type="checkbox" id="${id}" onchange="${fn}()"> <span>${l}</span></label>`;

// ---------- TB terintegrasi ----------
const TB_PARTS={
tbDose:()=>`
  <div class="field"><label>Berat badan (kg)</label><input type="number" id="tbW" oninput="calcTBDose()" placeholder="mis. 55"></div>
  <div id="tbDoseBox" class="score-total">Isi berat badan.</div>
  <div class="tb-dose-grid"><div class="pathway-block tb-dose-card"><h4>Paduan sebelumnya</h4><div class="mini-note">2RHZE/4RH; dosis harian berbasis berat badan. 4KDT: R 150 mg + H 75 mg + Z 400 mg + E 275 mg. 2KDT: R 150 mg + H 75 mg. Band: 30–37 kg 2 tab, 38–54 kg 3 tab, 55–70 kg 4 tab, ≥71 kg 5 tab.</div><div id="tbPreviousBox" class="mini-note">Isi berat badan untuk melihat perhitungan dosis.</div></div><div class="pathway-block tb-dose-card"><h4>Kemenkes 2025</h4><div class="mini-note">Paduan 6 bulan: 2HRZE/4HR dengan KDT sesuai weight band.</div><div id="tbKemenkesBox" class="mini-note">Isi berat badan untuk melihat jumlah tablet.</div></div></div>
  <div class="disclaimer">KDT = kombinasi dosis tetap. Gunakan paduan yang sesuai program dan kondisi pasien; verifikasi petunjuk teknis nasional terbaru, usia, fungsi organ, kehamilan, dan kondisi khusus.</div>`,
tbSteroid:()=>`
  <div class="field"><label>Berat badan (kg)</label><input type="number" id="tbsW" oninput="calcTBSteroid()"></div>
  <div class="field"><label>Indikasi</label><select id="tbsInd" onchange="calcTBSteroid()"><option value="meningitis">Meningitis TB</option><option value="pericarditis">Perikarditis TB</option><option value="pleuritis">Pleuritis TB berat</option><option value="miliary">TB milier berat</option><option value="iris">TB-IRIS sedang/berat</option></select></div>
  <div class="score-total" id="tbsBox">Isi berat badan.</div>
  <div class="disclaimer">Steroid bukan terapi rutin semua TB. Taper individual dan monitor glukosa, infeksi, GI, tekanan darah, serta interaksi. Durasi OAT: meningitis/tuberkuloma umumnya lebih panjang; spondilitis/TBEB/limfadenitis mengikuti lokasi dan respons.</div>`,
tbRenal:()=>`
  <div class="field"><label>Berat badan (kg)</label><input type="number" id="tbrW" oninput="calcTBRenal()"></div>
  <div class="field"><label>CrCl (mL/menit)</label><input type="number" id="tbrCrcl" oninput="calcTBRenal()"></div>
  <div class="field"><label>Hemodialisis?</label><select id="tbrHd" onchange="calcTBRenal()"><option value="no">Tidak</option><option value="yes">Ya</option></select></div>
  <div class="score-total" id="tbrBox">Isi berat badan dan CrCl.</div>
  <div class="disclaimer">Pada CrCl &lt;30 atau hemodialisis, interval Z/E disesuaikan dan diberikan setelah dialisis pada hari dialisis. Streptomisin dihindari bila memungkinkan karena nefrotoksik.</div>`,
tbMeningitis:()=>`<div class="mini-note">Skor diagnosis meningitis tuberkulosis berdasarkan kriteria klinis, CSS, pencitraan, dan bukti TB di lokasi lain.</div><div class="score-group"><div class="qlabel"><b>Klinis</b></div><label class="score-check"><input type="checkbox" id="tm_sym5" onchange="calcTBMeningitis()"> Durasi gejala &gt;5 hari (+4)</label><label class="score-check"><input type="checkbox" id="tm_sys" onchange="calcTBMeningitis()"> Gejala sistemik TB (+2)</label><label class="score-check"><input type="checkbox" id="tm_contact" onchange="calcTBMeningitis()"> Kontak erat TB/TST/IGRA positif (+2)</label><label class="score-check"><input type="checkbox" id="tm_focal" onchange="calcTBMeningitis()"> Defisit neurologis fokal (+1)</label><label class="score-check"><input type="checkbox" id="tm_cn" onchange="calcTBMeningitis()"> Paresis saraf kranial (+1)</label><label class="score-check"><input type="checkbox" id="tm_ams" onchange="calcTBMeningitis()"> Gangguan kesadaran (+1)</label></div><div class="score-group"><div class="qlabel"><b>CSS</b></div><label class="score-check"><input type="checkbox" id="tm_clear" onchange="calcTBMeningitis()"> CSS jernih (+1)</label><label class="score-check"><input type="checkbox" id="tm_cells" onchange="calcTBMeningitis()"> 10–500 sel/µL (+1)</label><label class="score-check"><input type="checkbox" id="tm_lymph" onchange="calcTBMeningitis()"> Dominasi limfosit &gt;50% (+1)</label><label class="score-check"><input type="checkbox" id="tm_prot" onchange="calcTBMeningitis()"> Protein CSS &gt;1 g/L (+1)</label><label class="score-check"><input type="checkbox" id="tm_glu" onchange="calcTBMeningitis()"> Rasio glukosa CSS/plasma &lt;50% atau glukosa CSS &lt;2,2 mmol/L (+1)</label></div><div class="score-group"><div class="qlabel"><b>Pencitraan kranial</b></div><label class="score-check"><input type="checkbox" id="tm_hydro" onchange="calcTBMeningitis()"> Hidrosefalus (+1)</label><label class="score-check"><input type="checkbox" id="tm_meningeal" onchange="calcTBMeningitis()"> Penyangatan meningeal basal (+2)</label><label class="score-check"><input type="checkbox" id="tm_tuberculoma" onchange="calcTBMeningitis()"> Tuberkuloma (+2)</label><label class="score-check"><input type="checkbox" id="tm_infarct" onchange="calcTBMeningitis()"> Infark (+1)</label><label class="score-check"><input type="checkbox" id="tm_basal" onchange="calcTBMeningitis()"> Hiperdensitas basal (+2)</label></div><div class="score-group"><div class="qlabel"><b>Bukti TB di lokasi lain</b></div><label class="score-check"><input type="checkbox" id="tm_cxr" onchange="calcTBMeningitis()"> Foto toraks mengarah TB aktif (+2)</label><label class="score-check"><input type="checkbox" id="tm_miliary" onchange="calcTBMeningitis()"> TB milier (+4)</label><label class="score-check"><input type="checkbox" id="tm_extra" onchange="calcTBMeningitis()"> Bukti TB ekstraneural (+2)</label><label class="score-check"><input type="checkbox" id="tm_afbculture" onchange="calcTBMeningitis()"> BTA/biakan MTB positif dari sumber lain (+4)</label><label class="score-check"><input type="checkbox" id="tm_naat" onchange="calcTBMeningitis()"> NAAT positif dari spesimen ekstraneural (+4)</label></div><div class="field"><label>Pencitraan kranial tersedia?</label><select id="tm_imaging" onchange="calcTBMeningitis()"><option value="no">Tidak</option><option value="yes">Ya, CT/MRI</option></select></div><div class="score-total" id="tbMeningitisBox">Isi parameter untuk menghitung.</div><div class="disclaimer">Tanpa CT/MRI: 6–9 = mungkin, ≥10 = kemungkinan besar. Dengan CT/MRI: 6–11 = mungkin, ≥12 = kemungkinan besar.</div>`,
};
// Definisi dari Buku Saku Panduan Praktik PPDS Paru FK UIN Jakarta bagian 2; dua terakhir tidak ada di buku saku.
const TB_CASE={
  baru:['Kasus baru','Belum pernah mendapat OAT atau pernah mendapat OAT <1 bulan (KDT <28 dosis).'],
  kambuh:['Kasus kambuh','Pernah sembuh TB, lalu didiagnosis kembali sebagai TB (klinis atau bakteriologis).'],
  gagal:['Kasus gagal pengobatan','Gagal konversi pada akhir fase lanjutan. Harus dicek kemungkinan TB RO (TCM, LPA-2, DST).'],
  putus:['Kasus putus obat (lost to follow up)','Pernah mendapat OAT >1 bulan, lalu putus >2 bulan.'],
  lain:['Kasus lain-lain','Pernah mendapat OAT, tetapi hasil akhir pengobatan sebelumnya tidak diketahui (tidak tercantum di buku saku).'],
  unk:['Riwayat pengobatan tidak diketahui','Riwayat OAT tidak dapat dipastikan (tidak tercantum di buku saku).']
};
const TB_CASE_TXT={baru:'kasus baru',kambuh:'kasus kambuh',gagal:'kasus gagal pengobatan',putus:'kasus putus obat',lain:'kasus lain-lain',unk:'riwayat pengobatan tidak diketahui'};
const TB_ORGAN=[['pleura','Pleuritis TB'],['kgb','Limfadenitis TB'],['mening','Meningitis TB'],['perikard','Perikarditis TB'],['spondil','Spondilitis TB'],['sendi','TB tulang/sendi lain'],['abd','TB abdomen'],['uro','TB urogenital'],['kulit','TB kulit'],['laring','TB laring'],['lain','TB ekstraparu lain']];
const secHtml=(p,id,h,body)=>`<details class="pathway-block tbi-sec" id="${p}S_${id}"><summary><b>${h}</b> <span class="pill badge-carmine" id="${p}B_${id}" hidden>Relevan</span></summary>${body}</details>`;
// modul dibuka/ditutup hanya saat relevansinya berubah, agar pilihan pengguna tidak ditimpa
function secSync(p,rel){
  const k='_'+p+'Open', key=JSON.stringify(rel); if(key===window[k]) return; const old=window[k]?JSON.parse(window[k]):{}; window[k]=key;
  Object.entries(rel).forEach(([id,on])=>{ document.getElementById(p+'B_'+id).hidden=!on; if(!!old[id]!==!!on) document.getElementById(p+'S_'+id).open=!!on; });
}
const tbSec=(id,h,body)=>secHtml('tbi',id,h,body);
function tbIntHtml(){
  const f='calcTBInt', today=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
  return `<div class="pathway-block"><h4>1. Lokasi dan bukti diagnosis</h4><div class="clinical-grid">
  ${selField('tbiSite','Lokasi TB',[['paru','TB paru'],['ep','TB ekstraparu'],['both','TB paru dan ekstraparu'],['milier','TB milier']],f)}
  <div id="tbiOrganW">${selField('tbiOrgan','Organ ekstraparu',TB_ORGAN,f)}</div>
  ${selField('tbiBta','BTA',[['','Belum diperiksa'],['neg','Negatif'],['scanty','Scanty'],['+1','+1'],['+2','+2'],['+3','+3']],f)}
  ${selField('tbTcm','TCM',[['','Belum diperiksa'],['neg','MTB negatif'],['rs','MTB positif, rifampisin sensitif'],['rr','MTB positif, rifampisin resistan'],['ri','MTB positif, rifampisin indeterminate']],f)}
  ${selField('tbiCult','Biakan M. tuberculosis',[['','Belum ada hasil'],['neg','Negatif'],['pos','Positif']],f)}
  </div></div>
  <div class="pathway-block"><h4>2. Tipe kasus dan status HIV</h4><div class="clinical-grid">
  ${selField('tbiCase','Tipe kasus (riwayat pengobatan)',Object.entries(TB_CASE).map(([k,v])=>[k,v[0]]),f)}
  ${selField('tbiHiv','Status HIV',[['?','Belum diketahui'],['-','Negatif'],['+','Positif']],f)}
  <div id="tbiArtW">${selField('tbiArt','Terapi antiretroviral (ARV)',[['no','Belum ARV'],['yes','Dalam terapi ARV']],f)}</div>
  </div><div class="mini-note" id="tbiCaseDef" role="status"></div></div>
  <div class="pathway-block"><h4>3. Status OAT</h4><div class="clinical-grid">
  ${selField('tbiOat','Status OAT',[['no','Belum mulai OAT'],['yes','Dalam pengobatan OAT']],f)}
  <div id="tbiStartW" class="field"><label for="tbiStart">Tanggal mulai terapi (TMT)</label><input type="date" id="tbiStart" onchange="${f}()"></div>
  <div id="tbiNowW" class="field"><label for="tbiNow">Tanggal penilaian</label><input type="date" id="tbiNow" value="${today}" onchange="${f}()"></div>
  </div></div>
  <div class="pathway-block"><h4>4. Data untuk dosis dan penyulit</h4><div class="clinical-grid">${numField('tbiW','Berat badan (kg)',f,'mis. 50')}${numField('tbiCrcl','CrCl (mL/menit, opsional)',f)}${numField('tbiAlt','ALT/AST (kali batas atas normal, opsional)',f)}</div>
  ${chkField('tbiHd','Hemodialisis',f)}${chkField('tbiHep','Gejala hepatitis (mual, muntah, nyeri perut, ikterus)',f)}${chkField('tbiIris','Curiga TB-IRIS setelah mulai ARV',f)}</div>
  ${dxCard('tbiDx')}
  <div class="pathway-block" id="tbiPlan" aria-live="polite"></div>
  <h3 class="tn-ch tbi-h">Modul terkait</h3><p class="tn-note">Berat badan, CrCl, dan hasil TCM diambil dari data di atas. Modul yang relevan terbuka otomatis.</p>
  ${tbSec('dose','Dosis OAT sensitif obat',TB_PARTS.tbDose())}
  ${tbSec('ro','TB monoresistan INH dan TB RO',buildMDRAlgorithm()+guideHtml('tbMono'))}
  ${tbSec('eso','Efek samping obat TB RO',CUSTOM_BUILDERS.tbRoEso())}
  ${tbSec('renal','Gangguan ginjal',TB_PARTS.tbRenal())}
  ${tbSec('dos','Dosis obat menurut fungsi ginjal (Stanford)',doseBox('rif,inh,emb,pza,levo,moxi,linez,amik'))}
  ${tbSec('hiv','TB-HIV',guideHtml('tbHiv'))}
  ${tbSec('men','Skor diagnosis meningitis TB',TB_PARTS.tbMeningitis())}
  ${tbSec('ster','Dosis steroid pada TB',TB_PARTS.tbSteroid())}
  ${tbSec('dili','DILI akibat OAT dan reintroduksi',guideHtml('tbDili')+buildTBReintro())}
  ${tbSec('eval','Evaluasi pengobatan',guideHtml('tbEval'))}
  ${tbSec('tpt','Terapi pencegahan TB (TPT) untuk kontak dan kelompok berisiko',CUSTOM_BUILDERS.tpt())}
  ${tbSec('ref','Rujukan regimen',REFCARDS.tbguide.sections.map(s=>`<h4>${s.h}</h4><ul>${s.items.map(x=>`<li>${x}</li>`).join('')}</ul>`).join(''))}
  ${refLine('Buku Saku Panduan Praktik PPDS Paru FK UIN Jakarta, bagian 2 (tipe kasus dan format diagnosis); WHO consolidated guidelines on tuberculosis, Module 4 (2025). WHO memakai batas putus obat ≥2 bulan berturut-turut.')}`;
}
function initTBInt(){
  // Isian yang sudah ada di data utama disembunyikan pada modul agar tidak diisi dua kali.
  ['tbW','tbsW','tbrW','tbrCrcl','tbrHd','reintroW'].forEach(id=>{const e=document.getElementById(id);if(e)e.closest('.field').hidden=true;});
  const iw=document.getElementById('irisW'); if(iw) iw.parentElement.hidden=true;
  window._tbiOpen=''; window._tbiSter=''; calcTBMeningitis(); calcTPT(); calcTBROESO(); calcTBInt();
}
function tbiMonth(start,now){ // bulan kalender ke-n sejak TMT
  const a=new Date(start+'T00:00'), b=new Date(now+'T00:00'); if(isNaN(a)||isNaN(b)) return null; if(b<a) return 0;
  return (b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth()-(b.getDate()<a.getDate()?1:0)+1;
}
const tglID=s=>{const [y,m,d]=s.split('-');return `${+d}/${+m}/${y}`;};
function calcTBInt(){
  const g=id=>document.getElementById(id), v=id=>g(id).value; if(!g('tbiDx')) return;
  const site=v('tbiSite'),org=v('tbiOrgan'),ep=site==='ep'||site==='both',hiv=v('tbiHiv'),oat=v('tbiOat')==='yes',tcm=v('tbTcm'),kase=v('tbiCase');
  g('tbiOrganW').hidden=!ep; g('tbiArtW').hidden=hiv!=='+'; ['tbiStartW','tbiNowW'].forEach(i=>g(i).hidden=!oat);
  g('tbiCaseDef').innerHTML=`<b>${TB_CASE[kase][0]}:</b> ${TB_CASE[kase][1]}`;
  // bukti bakteriologis
  const bta=v('tbiBta'),cult=v('tbiCult'),ev=[];
  if(bta&&bta!=='neg') ev.push('BTA '+bta);
  if(['rs','rr','ri'].includes(tcm)) ev.push('TCM MTB positif, rifampisin '+({rs:'sensitif',rr:'resistan',ri:'indeterminate'}[tcm]));
  if(cult==='pos') ev.push('biakan M. tuberculosis positif');
  calcMDR(); const inhR=tcm==='rs'&&vSel('tbInh')==='res', rr=tcm==='rr', ds=!rr&&!inhR;
  const organ=TB_ORGAN.find(o=>o[0]===org)[1], loc={paru:'TB paru',milier:'TB milier',ep:`TB ekstraparu (${organ})`,both:`TB paru dan ekstraparu (${organ})`}[site];
  const month=oat&&v('tbiStart')?tbiMonth(v('tbiStart'),v('tbiNow')):null;
  const oatTxt=!oat?'belum mulai OAT':!month?'dalam pengobatan OAT bulan ke-? (mulai ?)':`dalam pengobatan OAT bulan ke-${month} (mulai ${tglID(v('tbiStart'))})`;
  g('tbiDx').value=`${loc}${rr?' resistan rifampisin':inhR?' monoresistan INH':''} ${ev.length?`terkonfirmasi bakteriologis (${ev.join('; ')})`:'terdiagnosis klinis'} ${TB_CASE_TXT[kase]}, HIV (${hiv})${hiv==='+'?(v('tbiArt')==='yes'?' dalam terapi ARV':' belum ARV'):''}, ${oatTxt}`;
  // sinkron ke modul
  const put=(id,x)=>{const e=g(id);if(e)e.value=x;}, w=v('tbiW'), cr=parseFloat(v('tbiCrcl')), hd=vChk('tbiHd');
  ['tbW','tbsW','tbrW','reintroW','irisW'].forEach(id=>put(id,w)); put('tbrHd',hd?'yes':'no'); put('tbrCrcl',hd&&!(cr<30)?'29':v('tbiCrcl')); // hemodialisis selalu memakai dosis CrCl <30
  const steroid=vChk('tbiIris')?'iris':ep&&org==='mening'?'meningitis':ep&&org==='perikard'?'pericarditis':ep&&org==='pleura'?'pleuritis':site==='milier'?'miliary':'';
  if(steroid&&steroid!==window._tbiSter) put('tbsInd',steroid); window._tbiSter=steroid;
  calcTBDose(); calcTBSteroid(); calcTBRenal(); calcTBReintro(); calcIris();
  // rencana
  const L=[], W=[], alt=parseFloat(v('tbiAlt')), hep=vChk('tbiHep'), renal=cr<30||hd, stop=alt>=5||(alt>=3&&hep);
  if(oat&&month===0) W.push('Tanggal penilaian lebih awal daripada TMT. Periksa kembali tanggal.');
  if(!ev.length) L.push(!bta&&!tcm&&!cult?'Belum ada pemeriksaan bakteriologis: kirim TCM (alat diagnosis utama) dan biakan sebelum menetapkan diagnosis klinis.':'Diagnosis klinis: bukti bakteriologis belum ada. Pertimbangkan TCM/biakan ulang dan diagnosis banding.');
  if(tcm==='ri') W.push('Hasil rifampisin indeterminate: ulangi TCM dengan spesimen baru.');
  if(kase!=='baru') L.push(`${TB_CASE[kase][0]}: pastikan uji kepekaan (TCM, LPA lini 1 dan 2, biakan/DST) sebelum memilih paduan.`);
  if(rr) L.push('Rifampisin resistan: jangan mulai 2RHZE/4RH. Rujuk ke layanan TB RO, lengkapi uji fluorokuinolon dan bedakuilin/linezolid pada modul TB RO.');
  else if(inhR) L.push('Monoresistan INH: 6 bulan rifampisin, etambutol, pirazinamid, dan levofloksasin bila fluorokuinolon dapat digunakan (modul TB RO).');
  else L.push(ep&&org==='mening'?'Meningitis TB: 2RHZE/10RH (12 bulan) ditambah deksametason.':ep&&['spondil','sendi'].includes(org)?'TB tulang/sendi: 2RHZE dilanjutkan RH, total 9–12 bulan sesuai pedoman nasional dan respons.':'Paduan standar 2RHZE/4RH; dosis harian mengikuti berat badan.');
  if(oat&&month&&ds){ if(month>6&&!(ep&&['mening','spondil','sendi'].includes(org))) W.push(`Bulan ke-${month} melewati durasi standar 6 bulan: nilai alasan perpanjangan, kepatuhan, dan kemungkinan gagal pengobatan.`);
    L.push(month<=2?'Evaluasi berikutnya: dahak pada akhir bulan ke-2 (akhir fase awal).':month<=5?'Evaluasi berikutnya: dahak pada akhir bulan ke-5. Hasil positif berarti gagal pengobatan menurut pedoman nasional.':'Evaluasi berikutnya: dahak pada akhir pengobatan untuk menetapkan sembuh atau pengobatan lengkap.'); }
  if(hiv==='?') L.push('Tawarkan tes HIV kepada semua pasien TB.');
  if(hiv==='+') L.push(v('tbiArt')==='yes'?'Lanjutkan ARV; periksa interaksi dengan rifampisin.':(ep&&org==='mening'?'Mulai ARV 4–8 minggu setelah OAT karena meningitis TB.':'Mulai ARV dalam 2 minggu setelah OAT, berapa pun nilai CD4.')+' Berikan profilaksis kotrimoksazol 960 mg/hari sesuai pedoman.');
  if(renal) L.push('Gangguan ginjal berat atau hemodialisis: interval pirazinamid dan etambutol menjadi 3 kali/minggu (modul Gangguan ginjal).');
  if(stop) W.push('Memenuhi kriteria DILI (ALT/AST ≥5 kali batas atas normal, atau ≥3 kali disertai gejala): hentikan OAT hepatotoksik dan ikuti modul DILI.'); else if(alt>=2||hep) L.push('Fungsi hati atau gejala perlu dipantau; ulangi ALT/AST dan bilirubin.');
  if(steroid) L.push(steroid==='pleuritis'?'Pleuritis TB: steroid tidak rutin; pertimbangkan hanya pada kasus berat terpilih.':'Hitung dosis steroid pada modul Dosis steroid.');
  g('tbiPlan').innerHTML=`<h4>Rencana sesuai kondisi</h4><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul>${W.length?`<div class="calc-warn"><ul>${W.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}`;
  // modul relevan
  secSync('tbi',{dose:ds,ro:rr||inhR||kase!=='baru',renal:renal,hiv:hiv==='+',men:ep&&org==='mening',ster:!!steroid,dili:stop||alt>=2||hep,eval:oat,eso:rr&&oat,tpt:false,ref:false});
}

// ---------- Gagal napas dan ARDS terintegrasi ----------
const GN_CAUSE=[['','Belum jelas'],['pneumonia','Pneumonia'],['sepsis','Sepsis nonparu'],['aspirasi','Aspirasi'],['kardio','Edema paru kardiogenik'],['ppok','Eksaserbasi PPOK'],['asma','Eksaserbasi asma'],['neuro','Penyakit neuromuskular atau dinding dada'],['pe','Emboli paru'],['lain','Penyebab lain']];
const GN_DANGER=[['gnArrest','Henti napas atau henti jantung'],['gnAirway','Tidak mampu melindungi saluran napas, muntah, atau risiko aspirasi tinggi'],['gnHemo','Hemodinamik tidak stabil atau vasopresor meningkat'],['gnFace','Trauma, luka bakar, atau bedah wajah; obstruksi saluran napas atas'],['gnPtx','Pneumotoraks belum teratasi']];
const algoPart=(id,ks)=>ks.map(k=>{const s=ALGORITHMS[id].steps[k];return `<h4>${s.title}</h4>${s.desc?`<p>${s.desc}</p>`:''}<ul>${(s.bullets||[]).map(x=>`<li>${x}</li>`).join('')}</ul>`;}).join('');
// HACOR hipoksemik (Duan 2017) atau versi PPOK (Duan 2019); null bila data belum lengkap
function hacorScore(hr,ph,gcs,pf,rr,copd){
  if(![hr,ph,gcs,pf,rr].every(Number.isFinite)) return null;
  if(copd) return (hr<100?0:hr<120?1:hr<140?2:3)+(ph>=7.35?0:ph>=7.3?2:ph>=7.25?3:ph>=7.2?5:8)+(gcs>=15?0:gcs>=14?2:gcs>=13?4:gcs>=12?6:11)+(pf>=150?0:pf>100?1:2)+(rr<30?0:rr<35?1:rr<40?2:3);
  return (hr>120?1:0)+(ph>=7.35?0:ph>=7.3?2:ph>=7.25?3:4)+(gcs>=15?0:gcs>=13?2:gcs>=11?5:10)+(pf>200?0:pf>175?2:pf>150?3:pf>125?4:pf>100?5:6)+(rr<=30?0:rr<=35?1:rr<=40?2:rr<=45?3:4);
}
function gagalNapasHtml(){
  const f='calcGagalNapas', sec=(i,h,b)=>secHtml('gn',i,h,b);
  return `<div class="pathway-block"><h4>1. Penyebab dan kriteria ARDS</h4><div class="clinical-grid">${selField('gnCause','Penyebab utama',GN_CAUSE,f)}</div>
  ${chkField('gnOnset','Awitan akut ≤1 minggu sejak faktor risiko atau gejala baru',f)}${chkField('gnBil','Opasitas bilateral pada foto toraks atau CT, atau garis B/konsolidasi bilateral pada USG paru',f)}${chkField('gnNc','Tidak terutama disebabkan edema kardiogenik, kelebihan cairan, atau atelektasis',f)}</div>
  <div class="pathway-block"><h4>2. Tanda vital dan AGD</h4><div class="clinical-grid">${numField('gnSpo2','SpO2 (%)',f)}${numField('gnFio2','FiO2 (%)',f,'21–100')}${numField('gnPao2','PaO2 (mmHg)',f)}${numField('gnCo2','PaCO2 (mmHg)',f)}${numField('gnPh','pH arteri',f)}${numField('gnRr','Frekuensi napas (/menit)',f)}${numField('gnHr','Denyut jantung (/menit)',f)}${numField('gnGcs','GCS (3–15)',f)}</div></div>
  <div class="pathway-block"><h4>3. Dukungan napas saat ini</h4><div class="clinical-grid">
  ${selField('gnSup','Dukungan',[['o2','Udara ruang atau oksigen konvensional'],['hfnc','HFNC'],['niv','NIV atau CPAP'],['int','Intubasi, ventilasi mekanis']],f)}
  <div id="gnFlowW">${numField('gnFlow','Aliran HFNC (L/menit)',f)}</div>
  <div id="gnHW">${selField('gnH','Lama HFNC',[['2','2 jam'],['6','6 jam'],['12','12 jam']],f)}</div>
  <div id="gnPeepW">${numField('gnPeep','PEEP atau EPAP (cmH2O)',f)}</div>
  <div id="gnHtW">${numField('gnHt','Tinggi badan (cm)',f)}</div>
  <div id="gnSexW">${selField('gnSex','Jenis kelamin',[['m','Laki-laki'],['f','Perempuan']],f)}</div></div>
  <div id="gnLowW">${chkField('gnLow','Sumber daya terbatas: HFNC, NIV, atau ventilator tidak tersedia',f)}</div></div>
  <div class="pathway-block"><h4>4. Tanda bahaya dan kontraindikasi NIV</h4>${GN_DANGER.map(x=>chkField(x[0],x[1],f)).join('')}</div>
  <div id="gnErr"></div><div class="score-total" id="gnBox" aria-live="polite"></div>
  ${dxCard('gnDx')}
  <div class="pathway-block" id="gnPlan" aria-live="polite"></div>
  <h3 class="tn-ch tbi-h">Modul terkait</h3><p class="tn-note">Modul yang relevan terbuka otomatis dan memakai data di atas.</p>
  ${sec('def','Definisi dan derajat ARDS',`<div id="gnDef"></div><details><summary>Definisi lengkap Global 2024 dan Berlin 2012</summary>${REFCARDS.berlin.sections.map(s=>`<h4>${s.h}</h4><ul>${s.items.map(x=>`<li>${x}</li>`).join('')}</ul>`).join('')}</details>`)}
  ${sec('hfnc','HFNC dan indeks ROX',`<div class="calc-out" id="gnRox"></div>${algoPart('hfnc',[5,6,7,10])}`)}
  ${sec('niv','NIV dan skor HACOR',`<div class="calc-out" id="gnHacor"></div>${algoPart('niv',[3,4,7,15,8,9,10,12,13])}`)}
  ${sec('ards','Tata laksana ARDS',`<div id="gnVt"></div>${algoPart('ards',[4,9,15,16,11,6])}`)}
  ${sec('ref','ARDS refrakter dan ECMO',ardsWidget()+algoPart('ards',[12,13,14]))}
  ${sec('o2','Terapi oksigen dan penyapihan',refPart('o2therapy'))}
  ${sec('fadj','Penyesuaian FiO2',CUSTOM_BUILDERS.fio2adjust())}
  ${sec('calc','Kalkulator oksigen: CaO2, DO2, durasi tabung, dan konsumsi HFNC',CUSTOM_BUILDERS.o2calc())}
  <div class="disclaimer">Skor tidak menggantikan penilaian klinis. Jangan menunda intubasi bila kondisi memburuk.</div>
  ${refLine('Matthay MA, dkk. Am J Respir Crit Care Med. 2024;209:37–47 (definisi global ARDS). Qadir N, dkk. Am J Respir Crit Care Med. 2024;209:24–36 (ATS 2024). Roca O, dkk. Am J Respir Crit Care Med. 2019;199:1368–76 (ROX). Duan J, dkk. Intensive Care Med. 2017;43:192–9 dan Ann Intensive Care. 2019;9:108 (HACOR hipoksemik dan PPOK). Combes A, dkk. N Engl J Med. 2018;378:1965–75 (EOLIA).')}`;
}
function initGagalNapas(){
  window._ards={}; window._gnOpen='';
  ARDS_ITEMS.forEach(([k])=>document.getElementById('ard_'+k).value='todo'); ['ardPplat','ardVt','ardHrs'].forEach(i=>document.getElementById(i).value='');
  ['fadjFiO2','fadjPaO2','fadjPCO2','o2Sa','o2Pa','ardPF','ardPeep','ardCo2','ardPh'].forEach(i=>document.getElementById(i).parentElement.hidden=true); // disalin dari isian utama
  calcGagalNapas();
}
function calcGagalNapas(){
  const g=id=>document.getElementById(id); if(!g('gnDx')) return;
  const errs=[], n=(id,a,b,l)=>{const r=vNum(id,a,b,l); if(r.err) errs.push(r.err); return r.v===null?NaN:r.v;}, ok=Number.isFinite;
  const spo2=n('gnSpo2',30,100,'SpO2'), fp=n('gnFio2',21,100,'FiO2 (%)'), pao2=n('gnPao2',15,700,'PaO2'), co2=n('gnCo2',10,200,'PaCO2'), ph=n('gnPh',6.5,7.8,'pH'), rr=n('gnRr',4,80,'Frekuensi napas'), hr=n('gnHr',20,250,'Denyut jantung'), gcs=n('gnGcs',3,15,'GCS');
  const sup=vSel('gnSup'), flow=n('gnFlow',5,80,'Aliran HFNC'), peep=n('gnPeep',0,30,'PEEP/EPAP'), ht=n('gnHt',120,220,'Tinggi badan'), cause=vSel('gnCause'), low=sup==='o2'&&vChk('gnLow');
  g('gnFlowW').hidden=g('gnHW').hidden=sup!=='hfnc'; g('gnPeepW').hidden=!['niv','int'].includes(sup); g('gnHtW').hidden=g('gnSexW').hidden=sup!=='int'; g('gnLowW').hidden=sup!=='o2';
  g('gnErr').innerHTML=errBox(errs);
  const fi=fp/100, pf=pao2/fi, sf=spo2/fi, sfOk=spo2<=97&&ok(sf);
  // jenis gagal napas
  const hypox=pao2<60||spo2<90||pf<=300||(!ok(pf)&&sfOk&&sf<=315), hyper=co2>45&&ph<7.35, comp=co2>45&&ph>=7.35, enough=ok(pao2)||ok(spo2)||(ok(co2)&&ok(ph));
  const type=!enough?'':hyper&&hypox?'hipoksemik dan hiperkapnik':hyper?'hiperkapnik (tipe 2)':hypox?'hipoksemik (tipe 1)':'';
  // ARDS: hitungan memakai mesin P/F, S/F yang sudah ada
  const nc=vChk('gnNc')&&cause!=='kardio', supOk=sup==='int'?peep>=5:sup==='hfnc'?flow>=30:sup==='niv'?peep>=5:low;
  const ar=CALCS.pfArds.compute({sup:sup==='int'?'int':sup==='o2'?'oth':'ni',pao2,spo2,fio2:fi,peep,onset:vChk('gnOnset'),bil:vChk('gnBil'),nc,ht,sex:vSel('gnSex')});
  const ards=!!ar&&supOk&&/^ARDS/.test(ar.label), sev=ards&&sup==='int'?ar.label.replace('ARDS ',''):'', ratio=ok(pf)?`P/F ${fmt(pf,0)}`:sfOk?`S/F ${fmt(sf,0)}`:'';
  const danger=GN_DANGER.filter(x=>vChk(x[0])).map(x=>x[1]), cName=GN_CAUSE.find(x=>x[0]===cause)[1].toLowerCase().replace('ppok','PPOK');
  const supTxt={o2:'dengan oksigen konvensional atau udara ruang',hfnc:`dengan HFNC${ok(flow)?` ${flow} L/menit`:''}`,niv:`dengan NIV/CPAP${ok(peep)?` (EPAP/PEEP ${peep} cmH2O)`:''}`,int:`dalam ventilasi mekanis${ok(peep)?` (PEEP ${peep} cmH2O)`:''}`}[sup]+(ok(fp)?`, FiO2 ${fp}%`:'');
  const ardsTxt=ards?`ARDS ${sev||(sup==='o2'?'(definisi sumber daya terbatas)':'nonintubasi')}`:'';
  g('gnDx').value=!enough?'Isi SpO2 atau AGD untuk menyusun diagnosis.':type?`Gagal napas akut ${type}${cause?` akibat ${cName}`:''}${ardsTxt?` dengan ${ardsTxt}`:''}${ratio?` (${ratio})`:''}, ${supTxt}`:sup!=='o2'?`Kriteria gagal napas tidak terpenuhi pada data saat ini${ratio?` (${ratio})`:''}, ${supTxt}`:'Kriteria gagal napas akut belum terpenuhi';
  g('gnBox').innerHTML=!enough?'Isi SpO2 dan FiO2, atau AGD, untuk mulai menilai.':`<b>${ardsTxt||(type?'Gagal napas '+type:'Kriteria gagal napas belum terpenuhi')}</b>${[ratio,comp?'PaCO2 tinggi dengan pH terkompensasi (kemungkinan kronik)':''].filter(Boolean).join(' · ')}`;
  // rencana
  const L=[], W=[], ppok=cause==='ppok'||hyper||comp, rox=sup==='hfnc'&&[spo2,fi,rr].every(ok)?CALCS.rox.compute({spo2,fio2:fi,rr,h:vSel('gnH')}):null, hs=sup==='niv'?hacorScore(hr,ph,gcs,pf,rr,cause==='ppok'):null;
  if(sup!=='int'&&danger.length) W.push(`${danger.join('; ')}: hindari NIV dan siapkan intubasi${vChk('gnPtx')?'; pasang selang dada lebih dulu bila pneumotoraks':''}.`);
  if(sup!=='int'&&gcs<=8) W.push('GCS ≤8: siapkan intubasi untuk melindungi saluran napas, kecuali narkosis PPOK dengan NIV terpantau di ICU.');
  if(sup!=='int'&&rr>35) W.push('Frekuensi napas >35/menit: nilai kelelahan otot napas dan kebutuhan intubasi.');
  if(ph<7.25&&co2>45&&sup!=='int') W.push('pH <7,25: NIV hanya di ICU dengan kesiapan intubasi segera.');
  if(ok(spo2)&&spo2>97) W.push('SpO2 >97%: rasio S/F tidak valid; gunakan P/F atau turunkan FiO2.');
  if(rox&&rox.level==='high') W.push(`ROX ${rox.score}: risiko gagal HFNC tinggi. Pertimbangkan intubasi, jangan ditunda bila klinis memburuk.`);
  if(hs>5) W.push(`HACOR ${hs}: risiko gagal NIV tinggi. Pertimbangkan intubasi dini.`);
  if(sup==='int'&&ok(pf)&&pf<150&&ards) W.push('P/F <150: posisi telungkup >12 jam/hari bila tidak ada kontraindikasi, dan pertimbangkan blokade neuromuskular pada fase dini.');
  if(enough) L.push(`Target SpO2 ${ppok&&!ards?'88–92% (risiko hiperkapnia)':ards&&sup==='int'?'88–95%':'92–96%'}.`);
  if(sup==='o2'&&type&&!danger.length) L.push(hyper?(cause==='asma'?'Asma dengan hiperkapnia adalah tanda ancaman jiwa: terapi asma maksimal, rawat ICU, dan siapkan intubasi. Bukti NIV lemah.':'Gagal napas hiperkapnik: mulai BiPAP, periksa AGD ulang dalam 1–2 jam.'):cause==='kardio'?'Edema paru kardiogenik: CPAP atau NIV bersama diuretik dan nitrat bila tekanan darah memungkinkan.':'Hipoksemik: mulai HFNC 30–40 L/menit bila hipoksemia menetap dengan oksigen konvensional; hitung ROX pada jam ke-2, 6, dan 12.');
  if(sup==='hfnc'&&hyper) L.push('Ada hiperkapnia dengan asidosis: NIV lebih sesuai daripada HFNC; ROX tidak divalidasi pada kondisi ini.');
  if(sup==='hfnc') L.push(rox?`ROX ${rox.score}: ${rox.label.toLowerCase()}.`:'Isi SpO2, FiO2, dan frekuensi napas untuk menghitung ROX.');
  if(sup==='niv') L.push(hs===null?'Isi denyut jantung, pH, GCS, PaO2, FiO2, dan frekuensi napas untuk menghitung HACOR (dinilai 1 jam setelah mulai NIV).':`HACOR ${hs}: ${hs>5?'risiko tinggi':'risiko rendah, lanjutkan NIV dan nilai ulang berkala'}.`);
  if(sup==='int') L.push(ards?`${ardsTxt}: ventilasi protektif paru, cairan konservatif${sev!=='ringan'?', PEEP lebih tinggi tanpa manuver rekrutmen lama, dan pertimbangkan kortikosteroid dalam 14 hari sejak awitan':''}.`:'Ventilasi protektif paru; nilai kesiapan uji napas spontan tiap hari.');
  if(cause) { const c={pneumonia:'Pneumonia: antibiotik empiris sesuai kalkulator CAP atau HAP.',sepsis:'Sepsis: antibiotik, resusitasi, dan kendali sumber infeksi sesuai panduan sepsis.',ppok:'PPOK: bronkodilator kerja singkat, kortikosteroid sistemik, dan antibiotik bila ada indikasi.',pe:'Emboli paru: stratifikasi risiko dan antikoagulan; hindari PEEP berlebih pada gagal ventrikel kanan.',neuro:'Neuromuskular atau dinding dada: NIV lebih awal; nilai kapasitas vital dan kemampuan batuk.'}[cause]; if(c) L.push(c); } else if(type) L.push('Cari penyebab: foto toraks atau USG paru, EKG, ekokardiografi, dan pemeriksaan emboli paru bila sesuai.');
  g('gnPlan').innerHTML=`<h4>Rencana sesuai kondisi</h4>${L.length?`<ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p>Isi data untuk menampilkan rencana.</p>'}${W.length?`<div class="calc-warn"><ul>${W.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}`;
  // isi modul
  const crit=[[hypox&&(pf<=300||(!ok(pf)&&sfOk&&sf<=315)),'P/F ≤300, atau S/F ≤315 bila SpO2 ≤97%'],[vChk('gnOnset'),'Awitan ≤1 minggu'],[vChk('gnBil'),'Opasitas bilateral'],[nc,'Bukan terutama kardiogenik'],[supOk,'Dukungan: intubasi atau NIV/CPAP dengan PEEP ≥5, HFNC ≥30 L/menit, atau sumber daya terbatas']];
  g('gnDef').innerHTML=`<ul>${crit.map(([y,t])=>`<li><b>${y?'Terpenuhi':'Belum'}:</b> ${t}</li>`).join('')}</ul><p><b>${ards?ardsTxt+'.':'Kriteria ARDS belum lengkap.'}</b> Derajat hanya untuk pasien intubasi: ringan P/F 201–300, sedang 101–200, berat ≤100.</p>`;
  g('gnRox').innerHTML=rox?`<span class="cat">ROX ${rox.score}: ${rox.label}</span><div>${rox.note}</div>`:'Pilih HFNC, lalu isi SpO2, FiO2, dan frekuensi napas.';
  g('gnHacor').innerHTML=hs===null?'Pilih NIV, lalu isi denyut jantung, pH, GCS, PaO2, FiO2, dan frekuensi napas.':`<span class="cat">HACOR ${hs}: ${hs>5?'risiko tinggi gagal NIV':'risiko rendah'}</span><div>Ambang >5, dinilai 1–2 jam setelah mulai NIV. Tabel poin yang dipakai: ${cause==='ppok'?'versi PPOK (Duan 2019)':'versi gagal napas hipoksemik (Duan 2017)'}.</div>`;
  g('gnVt').innerHTML=ar&&ar.note&&sup==='int'?`<div class="calc-out">${ar.note}</div>`:'<p>Isi tinggi badan pada pasien intubasi untuk menghitung volume tidal.</p>';
  const put=(id,x)=>{g(id).value=ok(x)?x:'';}; put('ardPF',Math.round(pf)); put('ardPeep',sup==='int'?peep:NaN); put('ardCo2',co2); put('ardPh',ph); calcArds();
  put('fadjFiO2',fp); put('fadjPaO2',pao2); put('fadjPCO2',co2); calcFiO2Adjust(); put('o2Sa',spo2); put('o2Pa',pao2); put('o2HfFlow',sup==='hfnc'?flow:NaN); put('o2HfFio2',sup==='hfnc'?fp:NaN); calcO2();
  secSync('gn',{def:hypox,hfnc:sup==='hfnc'||(sup==='o2'&&hypox&&!hyper&&cause!=='kardio'),niv:sup==='niv'||(sup!=='int'&&(hyper||(hypox&&cause==='kardio'))),ards:ards,ref:ards&&sup==='int'&&pf<150,o2:sup==='o2'&&hypox,fadj:ok(fp)&&ok(pao2)&&(pao2<60||pao2>100),calc:false});
}

// ---------- CAP terintegrasi dengan PSI/PORT ----------
const PSI_ITEMS={psi_nh:[10,'penghuni panti'],psi_neo:[30,'keganasan'],psi_liver:[20,'penyakit hati'],psi_chf:[10,'penyakit jantung kongestif'],psi_cva:[10,'penyakit serebrovaskular'],psi_renal:[10,'penyakit ginjal'],psi_ams:[20,'penurunan kesadaran'],psi_rr:[20,'FNp'],psi_sbp:[20,'TDS'],psi_temp:[15,'suhu'],psi_hr:[10,'FNd'],psi_ph:[30,'pH'],psi_bun:[20,'BUN'],psi_na:[20,'Na'],psi_glu:[10,'glukosa'],psi_hct:[10,'Ht'],psi_pao2:[10,'PaO2'],psi_eff:[10,'efusi pleura']};
function psiCompute(age,sex,on){
  const cls1=age<=50&&!['psi_neo','psi_liver','psi_chf','psi_cva','psi_renal','psi_ams','psi_rr','psi_sbp','psi_temp','psi_hr'].some(k=>on.includes(k));
  const total=on.reduce((a,k)=>a+PSI_ITEMS[k][0],sex==='f'?age-10:age);
  return {total,cls:cls1?'I':total<=70?'II':total<=90?'III':total<=130?'IV':'V'};
}
function capHtml(){ return `
  <div class="field"><label>Usia (tahun)</label><input type="number" id="psiAge" oninput="calcPSI()" placeholder="mis. 65"></div>
  <div class="field"><label>Jenis kelamin</label><select id="psiSex" onchange="calcPSI()"><option value="m">Laki-laki</option><option value="f">Perempuan</option></select></div>
  <div class="score-group">
    <div class="qlabel"><b>Demografi & komorbiditas</b></div>
    <label class="score-check"><input type="checkbox" id="psi_nh" onchange="calcPSI()"> Penghuni panti jompo (+10)</label>
    <label class="score-check"><input type="checkbox" id="psi_neo" onchange="calcPSI()"> Penyakit neoplasma/keganasan (+30)</label>
    <label class="score-check"><input type="checkbox" id="psi_liver" onchange="calcPSI()"> Penyakit hati (+20)</label>
    <label class="score-check"><input type="checkbox" id="psi_chf" onchange="calcPSI()"> Gagal jantung kongestif (+10)</label>
    <label class="score-check"><input type="checkbox" id="psi_cva" onchange="calcPSI()"> Penyakit serebrovaskular (+10)</label>
    <label class="score-check"><input type="checkbox" id="psi_renal" onchange="calcPSI()"> Penyakit ginjal (+10)</label>
  </div>
  <div class="score-group">
    <div class="qlabel"><b>Pemeriksaan fisis</b></div>
    <label class="score-check"><input type="checkbox" id="psi_ams" onchange="calcPSI()"> Perubahan status mental (+20)</label>
    <label class="score-check"><input type="checkbox" id="psi_rr" onchange="calcPSI()"> Frekuensi napas ≥30/menit (+20)</label>
    <label class="score-check"><input type="checkbox" id="psi_sbp" onchange="calcPSI()"> Tekanan sistolik <90 mmHg (+20)</label>
    <label class="score-check"><input type="checkbox" id="psi_temp" onchange="calcPSI()"> Suhu <35°C atau ≥40°C (+15)</label>
    <label class="score-check"><input type="checkbox" id="psi_hr" onchange="calcPSI()"> Nadi ≥125/menit (+10)</label>
  </div>
  <div class="score-group">
    <div class="qlabel"><b>Laboratorium & radiologi</b></div>
    <label class="score-check"><input type="checkbox" id="psi_ph" onchange="calcPSI()"> pH arteri <7,35 (+30)</label>
    <label class="score-check"><input type="checkbox" id="psi_bun" onchange="calcPSI()"> BUN ≥30 mg/dL (+20)</label>
    <label class="score-check"><input type="checkbox" id="psi_na" onchange="calcPSI()"> Natrium <130 mmol/L (+20)</label>
    <label class="score-check"><input type="checkbox" id="psi_glu" onchange="calcPSI()"> Glukosa ≥250 mg/dL (+10)</label>
    <label class="score-check"><input type="checkbox" id="psi_hct" onchange="calcPSI()"> Hematokrit <30% (+10)</label>
    <label class="score-check"><input type="checkbox" id="psi_pao2" onchange="calcPSI()"> PaO2 <60 mmHg atau SpO2 <90% (+10)</label>
    <label class="score-check"><input type="checkbox" id="psi_eff" onchange="calcPSI()"> Efusi pleura pada foto toraks (+10)</label>
  </div>
  ${capExtraHtml()}
  <div class="score-total" id="psiTotalBox">Isi usia untuk mulai menghitung.</div>
  <div class="calc-out" id="capCurb" aria-live="polite"></div>
  ${dxCard('capDx')}
  <div class="pathway-block"><h4>Tata laksana empiris sesuai kondisi</h4><div id="capTx"></div></div>
  ${capDurWidget()}
  <div class="disclaimer">Bobot poin mengikuti PSI/PORT (Fine dkk.). Skor tidak menggantikan penilaian klinis; nilai juga kemungkinan sepsis pada setiap pasien. Kriteria CAP berat dan antibiotik: ATS/IDSA 2019 dengan pembaruan ATS 2025.</div>`; }
function capExtraHtml(){
  const f='calcPSI', c=(i,l)=>chkField(i,l,f);
  return `<div class="score-group"><div class="qlabel"><b>Kriteria CAP berat (ATS/IDSA)</b></div><p class="mini-note">Berat bila ada 1 kriteria mayor atau ≥3 kriteria minor. FNp ≥30, perubahan status mental, dan BUN dari isian PSI ikut dihitung sebagai kriteria minor.</p>
  ${c('capShock','Mayor: syok septik yang memerlukan vasopresor')}${c('capVent','Mayor: gagal napas yang memerlukan ventilasi mekanis')}
  ${c('capPf','Minor: PaO2/FiO2 ≤250')}${c('capMulti','Minor: infiltrat multilobar')}${c('capBun','Minor: BUN ≥20 mg/dL')}${c('capLeuko','Minor: leukosit <4.000/µL')}${c('capPlt','Minor: trombosit <100.000/µL')}${c('capCold','Minor: suhu <36 °C')}${c('capFluid','Minor: hipotensi yang memerlukan resusitasi cairan agresif')}${c('capDbp','CURB-65: tekanan diastolik ≤60 mmHg')}</div>
  <div class="score-group"><div class="qlabel"><b>Faktor pemilih antibiotik</b></div>${c('capComorb','Komorbid lain: penyakit paru kronik, diabetes, alkoholisme, atau asplenia')}${c('capMdr','Risiko MRSA/Pseudomonas: pernah terisolasi, atau rawat inap dan antibiotik parenteral dalam 90 hari')}${c('capVirus','Uji virus respirasi positif')}</div>`;
}
function calcPSI(){
  const age=parseFloat(document.getElementById('psiAge').value), box=document.getElementById('psiTotalBox'), dx=document.getElementById('capDx');
  if(!(age>0)){ box.innerHTML='Isi usia untuk mulai menghitung.'; dx.value='Isi usia untuk menyusun diagnosis.'; document.getElementById('capTx').innerHTML='<p>Isi usia untuk menampilkan tata laksana.</p>'; document.getElementById('capCurb').textContent='CURB-65 dihitung setelah usia diisi.'; document.getElementById('piroOut').innerHTML='<div class="calc-out">Isi usia pada tab CAP untuk menghitung PIRO.</div>'; return; }
  const on=Object.keys(PSI_ITEMS).filter(vChk), r=psiCompute(age,vSel('psiSex'),on);
  const minor=[['psi_rr','FNp ≥30/menit'],['psi_ams','perubahan status mental'],['capPf','PaO2/FiO2 ≤250'],['capMulti','infiltrat multilobar'],['capLeuko','leukopenia'],['capPlt','trombositopenia'],['capCold','hipotermia'],['capFluid','hipotensi']].filter(x=>vChk(x[0])).map(x=>x[1]);
  if(vChk('capBun')||vChk('psi_bun')) minor.push('BUN ≥20 mg/dL');
  const major=[['capShock','syok septik'],['capVent','ventilasi mekanis']].filter(x=>vChk(x[0])).map(x=>x[1]), severe=major.length>0||minor.length>=3;
  const txt={I:'risiko rendah, pertimbangkan rawat jalan',II:'risiko rendah, rawat jalan',III:'risiko rendah, rawat jalan atau observasi singkat',IV:'risiko sedang, rawat inap',V:'risiko tinggi, rawat inap dan pertimbangkan ICU'}[r.cls];
  box.innerHTML=`<b>${r.cls==='I'?'Kelas I':r.total+' poin'}</b>${r.cls==='I'?'':`Kelas ${r.cls}: `}${txt}.${severe?`<br>Memenuhi kriteria CAP berat (${[...major,...minor].join(', ')}): rawat di ICU atau ruang intermediat.`:''}`;
  dx.value=`Pneumonia komunitas ${severe?'berat ':''}PSI ${r.cls==='I'?'kelas I':r.total} (${['Usia','jenis kelamin',...on.map(k=>PSI_ITEMS[k][1])].join(', ')})`;
  // tempat rawat mengikuti hasil, kecuali pengguna mengubahnya setelah hasil terakhir
  const auto=(severe?'insev':['IV','V'].includes(r.cls)||vChk('psi_pao2')?'inns':'out')+'|'+(vChk('capShock')?'shock':vChk('capVent')?'resp':'none');
  if(auto!==window._capAuto){ window._capAuto=auto; const [s,p]=auto.split('|'); document.getElementById('cdSet').value=s; document.getElementById('cdSpec').value=p; }
  calcCapDur();
  const cu=curb65(age,vChk('psi_ams'),vChk('capBun')||vChk('psi_bun'),vChk('psi_rr'),vChk('psi_sbp')||vChk('capDbp'));
  document.getElementById('capCurb').innerHTML=`<span class="cat">CURB-65: ${cu} poin</span><div>${cu<2?'Risiko rendah: pertimbangkan rawat jalan.':cu===2?'Risiko sedang: pertimbangkan rawat inap.':'Risiko tinggi: rawat inap dan nilai kebutuhan ICU.'} Dihitung otomatis dari isian di atas; ATS/IDSA lebih menganjurkan PSI.</div>`;
  document.getElementById('piroOut').innerHTML=scOut(scRead('','piro',{comorbid:vChk('piCom'),age:age>70,bacteremia:vChk('piBac'),multilobar:vChk('capMulti'),shock:vChk('capShock'),hypoxemia:vChk('capPf')||vChk('psi_pao2'),aki:vChk('piAki'),ards:vChk('piArds')}));
}
const curb65=(age,conf,urea,rr,bp)=>[conf,urea,rr,bp,age>=65].filter(Boolean).length;
function renderCapTx(){
  const o=document.getElementById('capTx'); if(!o||!(parseFloat(document.getElementById('psiAge').value)>0)) return;
  const set=vSel('cdSet'), sev=set==='insev'||vSel('cdSpec')!=='none', com=['capComorb','psi_chf','psi_liver','psi_renal','psi_neo'].some(vChk);
  const keys=[sev?'insev':set==='inns'?'inns':com?'out1':'out0',...(vChk('capMdr')?['mdr']:[]),'eval'];
  o.innerHTML=(vChk('capVirus')?`<div class="calc-warn">${set==='out'&&!com&&!sev?'Uji virus positif, rawat jalan tanpa komorbid: ATS 2025 menyarankan tidak meresepkan antibiotik empiris (bukti sangat rendah). Pertimbangkan temuan pencitraan.':'Uji virus positif: antibiotik empiris tetap disarankan karena ada komorbid atau pasien dirawat inap.'}</div>`:'')+
    keys.map(k=>GUIDES.capGuide.steps.find(s=>s.k===k)).map(s=>`<h5>${s.h.replace(/^\d+\. /,'')}</h5><ul>${s.items.map(x=>`<li>${x}</li>`).join('')}</ul>`).join('')+`<p class="tn-note">${GUIDES.capGuide.warning}</p>`;
}

// ---------- Tumor mediastinum: diagnosis, TNM-9 timus, Masaoka-Koga, tata laksana ----------
const MED_COMP={pre:['prevaskular (anterior)','timoma/karsinoma timus, limfoma, tumor sel germinal, tiroid substernal, kista timus'],visceral:['viseral (medial)','limfadenopati, kista bronkogenik/perikardial, lesi trakea-esofagus, kelainan vaskular'],para:['paravertebral (posterior)','tumor neurogenik, lesi vertebra, hematopoiesis ekstramedular']};
const MED_DX=[['unknown','Belum tegak'],['thymoma','Timoma'],['thymicca','Karsinoma timus'],['lymphoma','Limfoma'],['seminoma','Tumor sel germinal: seminoma'],['nsgct','Tumor sel germinal: nonseminoma'],['teratoma','Teratoma matur'],['neuro','Tumor neurogenik'],['goiter','Tiroid substernal'],['cyst','Kista mediastinum']];
const MED_T=[['T1a','Terbatas pada timus atau lemak mediastinum, dengan atau tanpa pleura mediastinal, ≤5 cm'],['T1b','Seperti T1a, ukuran >5 cm'],['T2','Invasi perikardium, paru, atau nervus frenikus'],['T3','Invasi vena brakiosefalika, vena kava superior, dinding dada, atau arteri/vena pulmonalis ekstraperikardial'],['T4','Invasi aorta, cabang arkus aorta, arteri pulmonalis intraperikardial, miokardium, trakea, atau esofagus']];
const MED_N=[['N0','Tidak ada metastasis KGB regional'],['N1','KGB anterior (peritimus)'],['N2','KGB intratoraks dalam atau servikal']];
const MED_M=[['M0','Tidak ada penyebaran'],['M1a','Nodul pleura atau perikardium terpisah'],['M1b','Nodul intraparenkim paru atau organ jauh']];
function medStageOf(t,n,m){ return m==='M1b'||n==='N2'?'IVB':m==='M1a'||n==='N1'?'IVA':{T1a:'I',T1b:'I',T2:'II',T3:'IIIA',T4:'IIIB'}[t]; }
function mediastinumHtml(){
  const f='calcMediastinum';
  return `<div class="pathway-block"><h4>1. Petunjuk diagnosis</h4><div class="clinical-grid">
  ${selField('medComp','Kompartemen (ITMIG)',Object.entries(MED_COMP).map(([k,v])=>[k,v[0][0].toUpperCase()+v[0].slice(1)]),f)}
  ${numField('medAge','Usia (tahun)',f)}${selField('medSex','Jenis kelamin',[['m','Laki-laki'],['f','Perempuan']],f)}
  ${selField('medLook','Gambaran CT/MRI dominan',[['solid','Massa padat'],['fat','Mengandung lemak atau kadar lemak-cairan'],['cyst','Kista unilokular tanpa komponen padat'],['thy','Bersambung dengan tiroid servikal']],f)}
  ${numField('medAfp','AFP (kali batas atas normal)',f)}${numField('medHcg','β-hCG (kali batas atas normal)',f)}</div>
  ${chkField('medMG','Miastenia gravis atau sindrom paraneoplastik lain (aplasia sel darah merah, hipogamaglobulinemia)',f)}${chkField('medB','Gejala B, LDH meningkat, atau limfadenopati luas',f)}${chkField('medSvc','Sindrom vena kava superior atau kompresi saluran napas',f)}
  <div class="mini-note" id="medHint" role="status"></div></div>
  <div class="pathway-block"><h4>2. Diagnosis</h4><div class="clinical-grid">${selField('medDx','Diagnosis histologis/klinis',MED_DX,f)}
  <div id="thymomaTypeField">${selField('thymomaType','Tipe histologis timoma (WHO)',[['na','Belum diketahui'],['A','Tipe A'],['AB','Tipe AB'],['B1','Tipe B1'],['B2','Tipe B2'],['B3','Tipe B3']],f)}</div>
  ${selField('medPS','Status tampilan (ECOG)',['0','1','2','3','4'].map(x=>[x,'PS '+x]),f)}</div></div>
  <div class="pathway-block" id="medStageW"><h4>3. Staging timus TNM edisi 9 dan Masaoka-Koga</h4><div class="clinical-grid">
  ${selField('medT','T',MED_T.map(x=>[x[0],x[0]]),f)}${selField('medN','N',MED_N.map(x=>[x[0],x[0]]),f)}${selField('medM','M',MED_M.map(x=>[x[0],x[0]]),f)}
  ${selField('medStage','Masaoka-Koga',[['na','Belum ditentukan'],['I','I: terkapsulasi, tanpa invasi kapsul'],['II','II: invasi kapsul, lemak, atau melekat pada pleura mediastinal'],['III','III: invasi organ sekitar'],['IVa','IVa: penyebaran pleura/perikardium'],['IVb','IVb: metastasis limfogen/hematogen']],f)}
  ${selField('medResect','Status reseksi',[['yes','Belum operasi, resektabel'],['border','Belum operasi, berpotensi resektabel setelah induksi'],['no','Tidak resektabel atau metastatik'],['r0','Pascareseksi R0'],['r1','Pascareseksi R1 (mikroskopik)'],['r2','Pascareseksi R2 (makroskopik)']],f)}</div>
  <div class="mini-note" id="medTnmInfo"></div></div>
  ${dxCard('medFinalDx')}
  <div class="score-total" id="medBox"></div>
  <div class="pathway-block" id="medTx" aria-live="polite"></div>
  <div class="disclaimer">Keputusan melalui tim multidisiplin. Periksa dosis, fungsi organ, dan edisi pedoman berlisensi sebelum terapi.</div>
  ${refLine('Ruffini E, dkk. J Thorac Oncol. 2023;18(12):1655-71 (usulan TNM edisi 9 timus). NCCN Thymomas and Thymic Carcinomas v1.2024; pembaruan lini sistemik dari Kim HS, Padda SK. Mediastinum. 2026;10:35 (mengutip NCCN v1.2026). Proto C, dkk. Ann Oncol. 2024;35(9):817-26 (RELEVENT). Batas AFP/β-hCG dan paduan tumor sel germinal/limfoma: kerangka umum, verifikasi dengan onkologi medis.')}`;
}
const MED_OTHER={
  unknown:['Tegakkan diagnosis histologis',['CT toraks kontras; MRI bila perlu membedakan kista dari massa padat, atau menilai invasi vaskular dan saraf.','Laki-laki <40 tahun dengan massa prevaskular: periksa AFP, β-hCG, dan LDH sebelum biopsi.','Bila gambaran khas timoma dan jelas resektabel, langsung reseksi; hindari biopsi transpleura karena risiko semaian tumor.','Bila curiga limfoma, tumor sel germinal, atau tidak resektabel: biopsi inti atau biopsi bedah, bukan hanya sitologi.']],
  lymphoma:['Limfoma: terapi sistemik, bukan reseksi',['Biopsi inti atau eksisi dengan imunohistokimia dan sitometri arus. Tunda steroid sebelum biopsi bila kondisi memungkinkan.','Stadium Lugano dengan PET/CT; periksa LDH, HIV, dan hepatitis B/C.','Rujuk hematologi-onkologi: paduan mengikuti subtipe (mis. limfoma Hodgkin klasik, limfoma sel B besar mediastinum primer, limfoma limfoblastik).']],
  seminoma:['Seminoma: kemoterapi berbasis sisplatin',['AFP harus normal; AFP meningkat berarti ada komponen nonseminoma.','Kemoterapi BEP 3 siklus atau EP 4 siklus pada risiko baik. Bila ada metastasis viseral nonparu: 4 siklus.','Pascakemoterapi: nilai residu dengan CT, lalu PET/CT bila residu >3 cm. Reseksi primer bukan terapi awal.','Tawarkan penyimpanan sperma sebelum kemoterapi.']],
  nsgct:['Nonseminoma mediastinum primer: risiko buruk (IGCCCG)',['Kemoterapi 4 siklus BEP atau VIP. VIP sering dipilih bila direncanakan bedah toraks besar, karena menghindari bleomisin.','Pantau AFP dan β-hCG tiap siklus.','Reseksi seluruh residu setelah penanda tumor menurun/normal.','Tawarkan penyimpanan sperma sebelum kemoterapi; waspadai keganasan hematologis terkait.']],
  teratoma:['Teratoma matur: reseksi lengkap',['Pastikan AFP dan β-hCG normal.','Reseksi bedah lengkap; tidak memerlukan kemoterapi atau radioterapi bila matur murni.']],
  neuro:['Tumor neurogenik: MRI lalu reseksi',['MRI spinal untuk mencari perluasan intraspinal (bentuk <i>dumbbell</i>) sebelum operasi.','Reseksi (VATS atau torakotomi) pada lesi bergejala, membesar, atau curiga ganas. Lesi jinak kecil tanpa gejala dapat diobservasi.','Bila hipertensi episodik atau anak: periksa katekolamin/metanefrin. Tumor ganas memerlukan terapi multimodalitas.']],
  goiter:['Tiroid substernal',['Periksa TSH dan nilai kompresi trakea. Pertimbangkan risiko tirotoksikosis akibat kontras beryodium.','Tiroidektomi bila ada gejala kompresi, pertumbuhan, atau curiga ganas; rujuk bedah dan endokrin.']],
  cyst:['Kista mediastinum',['MRI bila CT meragukan. Kista unilokular sederhana tanpa gejala dapat diobservasi.','Reseksi bila bergejala, membesar, terinfeksi, ada komponen padat, atau diagnosis belum pasti.']]
};
function medThymicTx(ca,st,mk,rs){
  const L=[], chemo=ca?'karboplatin AUC 6 + paklitaksel 200 mg/m² tiap 3 minggu':'CAP (sisplatin 50 mg/m², doksorubisin 50 mg/m², siklofosfamid 500 mg/m²) tiap 3 minggu';
  const surv=`CT toraks tiap ${ca?'3–6':'6'} bulan selama 2 tahun, lalu tiap tahun sampai ${ca?5:10} tahun.`;
  if(st==='IVB'&&!['r0','r1','r2'].includes(rs)) rs='no';
  if(rs==='yes') L.push(['Bedah',[`Timektomi total dengan eksisi lengkap tumor dan jaringan yang terinvasi (target R0).${st==='IVA'?' Reseksi deposit pleura/perikardium atau KGB bila layak, umumnya setelah kemoterapi induksi.':''}`,'Biopsi praoperasi tidak diperlukan bila gambaran khas dan jelas resektabel.','Periksa antibodi reseptor asetilkolin; stabilkan miastenia gravis sebelum operasi. Hindari reseksi kedua nervus frenikus.',...(['IIIA','IIIB','IVA'].includes(st)?['Bila R0 diragukan, pilih status "berpotensi resektabel setelah induksi".']:[])]],['Setelah operasi',['Isi status R0, R1, atau R2 untuk terapi adjuvan dan jadwal surveilans.']]);
  if(rs==='border') L.push(['Terapi multimodalitas',['Biopsi untuk konfirmasi histologis.',`Kemoterapi induksi: ${chemo}.`,'Evaluasi ulang resektabilitas dengan CT/PET-CT. Bila resektabel: reseksi, lalu pertimbangkan radioterapi pascaoperasi.','Bila tetap tidak resektabel: radioterapi definitif 60–70 Gy dengan atau tanpa kemoterapi.']]);
  if(rs==='no') L.push(st==='IVB'?['Penyakit metastatik',[`Terapi sistemik lini pertama: ${chemo}.`,'Radioterapi untuk kontrol lokal atau paliasi; bedah atau terapi lokal hanya pada kasus sangat terpilih.']]:['Tidak resektabel, terbatas di toraks',[`Kemoradiasi: radioterapi 60–70 Gy bersama atau berurutan dengan ${chemo}.`]]);
  if(rs==='r0') L.push(['Adjuvan setelah R0',mk==='I'?['Masaoka-Koga I tanpa invasi kapsul: tidak perlu terapi adjuvan.']:mk==='na'?['Tentukan Masaoka-Koga dari laporan patologi: ada invasi kapsul berarti pertimbangkan radioterapi pascaoperasi.']:['Ada invasi kapsul atau stage II–IV: pertimbangkan radioterapi pascaoperasi 45–50 Gy. Manfaat pada stage II masih diperdebatkan; putuskan melalui tim multidisiplin.']],['Surveilans',[mk==='I'?`CT toraks tiap 6–12 bulan selama 2 tahun, lalu tiap tahun sampai ${ca?5:10} tahun.`:surv]]);
  if(rs==='r1') L.push(['Adjuvan setelah R1',[`Radioterapi pascaoperasi 54 Gy${ca?' dengan atau tanpa kemoterapi':''}.`]],['Surveilans',[surv]]);
  if(rs==='r2') L.push(['Residu makroskopik (R2)',[`Radioterapi definitif 60–70 Gy ${ca?'bersama kemoterapi':'dengan atau tanpa kemoterapi'} (${chemo}).`]],['Surveilans',[surv]]);
  if(['no','border','r2'].includes(rs)||st==='IVB') L.push(['Pilihan sistemik lain',ca?['Lini pertama alternatif: ramusirumab + karboplatin-paklitaksel (RELEVENT, fase II).','Lini berikutnya: lenvatinib, sunitinib, atau pembrolizumab. Skrining penyakit autoimun sebelum pembrolizumab.']:['Lini berikutnya: oktreotid ± prednison bila pencitraan reseptor somatostatin positif, pemetreksed, everolimus, paklitaksel, gemsitabin ± kapesitabin, atau etoposid.','Pembrolizumab tidak dianjurkan pada timoma karena risiko efek samping autoimun berat.']]);
  return L;
}
function calcMediastinum(){
  const g=id=>document.getElementById(id), v=id=>g(id).value; if(!g('medFinalDx')) return;
  const comp=v('medComp'),dx=v('medDx'),age=parseFloat(v('medAge')),male=v('medSex')==='m',look=v('medLook'),afp=parseFloat(v('medAfp')),hcg=parseFloat(v('medHcg')),mg=vChk('medMG'),b=vChk('medB'),svc=vChk('medSvc');
  const thymic=dx==='thymoma'||dx==='thymicca', ca=dx==='thymicca'; g('medStageW').hidden=!thymic; g('thymomaTypeField').hidden=dx!=='thymoma';
  // diagnosis yang diarahkan
  const H=[];
  if(comp==='pre'){
    if(afp>1) H.push('AFP meningkat: nonseminoma (seminoma murni tidak meningkatkan AFP)'); else if(hcg>1) H.push('β-hCG meningkat dengan AFP normal: seminoma atau nonseminoma');
    if(look==='fat') H.push('lemak: teratoma matur, timolipoma, lipoma'); if(look==='cyst') H.push('kista unilokular: kista timus atau perikardium'); if(look==='thy') H.push('bersambung dengan tiroid: tiroid substernal');
    if(mg) H.push('sindrom paraneoplastik: timoma'); if(b) H.push('gejala B/LDH/limfadenopati: limfoma');
    if(!H.length&&look==='solid'&&age>0) H.push(age>=40?'massa padat pada usia ≥40 tahun: timoma':male?'laki-laki <40 tahun: limfoma atau tumor sel germinal, periksa AFP dan β-hCG':'perempuan <40 tahun: limfoma atau timoma');
  } else if(look==='cyst') H.push(comp==='visceral'?'kista bronkogenik, perikardial, atau duplikasi esofagus':'kista neurenterik atau meningokel');
  g('medHint').innerHTML=`<b>Diagnosis banding kompartemen:</b> ${MED_COMP[comp][1]}.${H.length?`<br><b>Mengarah ke:</b> ${H.join('; ')}.`:''}`;
  const name=MED_DX.find(x=>x[0]===dx)[1], ps=v('medPS'), mk=v('medStage'), rs=v('medResect'), type=v('thymomaType'), extra=mg?' dengan sindrom paraneoplastik (miastenia gravis/lainnya)':'', W=[];
  if(svc) W.push('Kompresi vena kava superior atau saluran napas: stabilkan lebih dulu, hindari sedasi dalam dan posisi telentang, pilih biopsi dengan anestesi lokal, dan rujuk segera.');
  let L, head, sub;
  if(thymic){
    const t=v('medT'),n=v('medN'),m=v('medM'),st=medStageOf(t,n,m), post=['r0','r1','r2'].includes(rs), d=(a,k)=>a.find(x=>x[0]===k)[1];
    g('medTnmInfo').innerHTML=`<b>${t}:</b> ${d(MED_T,t)}.<br><b>${n}:</b> ${d(MED_N,n)}.<br><b>${m}:</b> ${d(MED_M,m)}.`;
    const exp=m==='M1b'||n!=='N0'?['IVb']:m==='M1a'?['IVa']:/^T1/.test(t)?['I','II']:['III'];
    if(mk!=='na'&&!exp.includes(mk)) W.push(`Masaoka-Koga ${mk} tidak sejalan dengan ${t}${n}${m} (umumnya ${exp.join(' atau ')}). Periksa kembali temuan operasi/patologi.`);
    if(st==='IVB'&&!post&&rs!=='no') W.push('Stage IVB: terapi utama sistemik, kerangka ditampilkan sebagai penyakit metastatik.');
    g('medFinalDx').value=`${ca?'Karsinoma timus':'Timoma'+(type==='na'?'':' tipe '+type)} mediastinum ${MED_COMP[comp][0]} ${post?'p':'c'}${t}${n}${m} stage ${st}${mk==='na'?'':`, Masaoka-Koga ${mk}`}, PS ${ps}${post?`, pascareseksi ${rs.toUpperCase()}`:''}${extra}`;
    head='Stage '+st; sub=`${t} ${n} ${m} (TNM edisi 9)${mk==='na'?'':` · Masaoka-Koga ${mk}`}`; L=medThymicTx(ca,st,mk,rs);
  } else {
    g('medFinalDx').value=dx==='unknown'?`Tumor mediastinum ${MED_COMP[comp][0]}, histologi belum tegak, PS ${ps}${extra}`:`${name.replace('Tumor sel germinal: ','Tumor sel germinal ')} mediastinum ${MED_COMP[comp][0]}, PS ${ps}${extra}`;
    [sub,L]=[MED_OTHER[dx][0],[['Langkah',MED_OTHER[dx][1]]]]; head=name;
    if(dx==='seminoma'&&afp>1) W.push('AFP meningkat tidak sesuai dengan seminoma murni: kelola sebagai nonseminoma.');
  }
  g('medBox').innerHTML=`<b>${head}</b>${sub}`;
  g('medTx').innerHTML=`<h4>Kerangka tata laksana</h4>${W.length?`<div class="calc-warn"><ul>${W.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}${L.map(([h,a])=>`<h5>${h}</h5><ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`).join('')}`;
}

// ---------- Faktor risiko kanker paru (kuesioner NARU, rujukan skrining IASTO/PDPI) ----------
const crI=p=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const CR_IC={male:'<circle cx="10" cy="14" r="5.5"/><path d="M14 10l6-6M15 4h5v5"/>',female:'<circle cx="12" cy="8.5" r="5.5"/><path d="M12 14v7M8.5 18h7"/>',old:'<circle cx="10" cy="5" r="2.5"/><path d="M10 8c-2 1-3 4-3 7l2 1v5M10 12l4 2M17 12v9M14.5 12H17"/>',adult:'<circle cx="12" cy="5" r="2.5"/><path d="M8 21v-6l-1-5a5 3 0 0 1 10 0l-1 5v6M12 15v6"/>',young:'<circle cx="12" cy="6" r="2.5"/><path d="M12 9v6M7 8l5 2 5-2M9 21l3-6 3 6"/>',
  ok:'<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l3 3 5-6"/>',x:'<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',no:'<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l3 3 5-6"/>',yes:'<path d="M12 4l9 16H3zM12 10v4M12 17v.01"/>',maybe:'<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 16.5v.01"/>',lungs:'<path d="M12 4v8M12 12c-1 1-3 1.5-4 1M12 12c1 1 3 1.5 4 1"/><path d="M8.5 6C5 6 3 11 3 15.5 3 18.5 4.5 20 7 20c2.5 0 3.5-1.5 3.5-4V9M15.5 6C19 6 21 11 21 15.5c0 3-1.5 4.5-4 4.5-2.5 0-3.5-1.5-3.5-4V9"/>',ribbon:'<path d="M8 21l7-12a3.5 3.5 0 1 0-6 0l7 12"/>',time:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  smoke:'<path d="M3 15h13v4H3zM19 15v4M21.5 15v4M18 11c0-2-3-2-3-4s2-2 2-4M21.5 11c0-3-2-3-2-5"/>',quit:'<path d="M3 15h13v4H3zM19 15v4M4 4l16 16"/>',passive:'<circle cx="7" cy="7" r="2.5"/><path d="M3 20v-4a4 4 0 0 1 8 0v4M14 9c2 0 2-2 4-2s2 2 3 2M14 13c2 0 2-2 4-2s2 2 3 2"/>'};
const CR_YN=[[1,'Tidak','no'],[2,'Ragu','maybe'],[3,'Ya','yes']];
const CR_Q=[
  ['crSex','Jenis kelamin',[[3,'Laki-laki','male'],[1,'Perempuan','female']]],
  ['crAge','Usia',[[1,'<45 tahun','young'],[2,'45–65 tahun','adult'],[3,'>65 tahun','old']]],
  ['crCancer','Riwayat kanker',[[1,'Tidak pernah','no'],[2,'Pernah, <5 tahun lalu','time'],[3,'Pernah, >5 tahun lalu','ribbon']]],
  ['crFamily','Riwayat kanker pada keluarga',[[1,'Tidak ada','no'],[2,'Kanker jenis lain','ribbon'],[3,'Kanker paru','lungs']]],
  ['crSmoke','Merokok atau pajanan asap rokok',[[1,'Tidak merokok','no'],[2,'Perokok pasif','passive'],[3,'Bekas perokok, berhenti <15 tahun','quit'],[4,'Perokok aktif dalam 1 tahun ini','smoke']]],
  ['crWork','Pajanan karsinogen di tempat kerja',CR_YN],
  ['crEnv','Tempat tinggal berpolusi tinggi',CR_YN],
  ['crHome','Lingkungan dalam rumah tidak sehat',CR_YN],
  ['crLung','Riwayat penyakit paru kronik',[[1,'Tidak ada','no'],[2,'PPOK','time'],[3,'Pernah TB','lungs']]]
];
function cancerRiskHtml(){
  return `<div class="mini-note"><b>Acuan skrining IASTO.</b> Kuesioner 9 pertanyaan ini dikenal sebagai skor NARU (Kenali Paru) dan dipakai bersama rujukan skrining kanker paru <i>Indonesian Association for the Study of Thoracic Oncology</i> (IASTO) dan PDPI untuk menentukan siapa yang perlu tomografi terkomputasi dosis rendah (<i>low-dose computed tomography</i>, LDCT).</div>
  ${CR_Q.map(([id,l,o],i)=>`<fieldset class="cr-q"><legend><span>${i+1}</span> ${l}</legend><div class="cr-opts" style="--n:${o.length}">${o.map(([p,t,ic])=>`<label class="cr-o"><input type="radio" name="${id}" value="${p}" onchange="calcCancerRisk()"><span class="cr-t">${crI(CR_IC[ic])}<span>${t.replace('<','&lt;').replace('>','&gt;')}</span><small>${p} poin</small></span></label>`).join('')}</div></fieldset>`).join('')}
  <div class="score-total" id="cancerRiskBox" aria-live="polite"></div>
  ${refLine('Febiyanti M, Tarigan SP, Soeroso NN, Eyanoer PC. J Society Medicine. 2024;3(10):294–301 (skor NARU dan rujukan konsensus skrining IASTO/PDPI). Skor ini menilai risiko, bukan menegakkan diagnosis.')}`;
}
function crCat(t){ return t<=11?['Risiko rendah','Edukasi berhenti merokok dan hindari pajanan. Nilai ulang bila faktor risiko berubah atau muncul gejala.']:t<=16?['Risiko menengah','Rujuk ke dokter paru untuk menilai kelayakan LDCT.']:['Risiko tinggi','Rujuk ke dokter paru untuk skrining LDCT dan konseling berhenti merokok.']; }
function calcCancerRisk(){
  const b=document.getElementById('cancerRiskBox'); if(!b) return;
  const v=CR_Q.map(([id])=>+(document.querySelector(`input[name="${id}"]:checked`)?.value||0)), n=v.filter(Boolean).length, t=v.reduce((a,x)=>a+x,0);
  if(n<9){ b.innerHTML=`<b>${n} dari 9 terjawab</b>Skor sementara ${t}. Lengkapi semua pertanyaan untuk melihat kategori.`; return; }
  const [c,tx]=crCat(t), hi=CR_Q.filter((q,i)=>v[i]>=3&&!['crSex','crAge'].includes(q[0])).map(q=>q[1].toLowerCase());
  b.innerHTML=`<b>${t} poin: ${c}</b><div class="cr-g" aria-hidden="true"><i style="left:${(t-9)/19*100}%"></i></div><div class="cr-gl" aria-hidden="true"><span>≤11 rendah</span><span>12–16 menengah</span><span>≥17 tinggi</span></div>${tx}${hi.length?`<br>Faktor yang paling menyumbang: ${hi.join(', ')}.`:''}<br>Bila sudah ada batuk darah, penurunan berat badan, atau kelainan foto toraks: lakukan pemeriksaan diagnostik, bukan skrining.`;
}


// ---------- Persamaan prediksi Pneumobile (RSP 2014) ----------
function pnmPred(sex,age,ht){
  if(!(age>0&&ht>0)) return null;
  const a=age>=21?1:0; let fev1,fvc,ape;
  if(sex==='m'){ fev1=(-4.10074+0.04864*age+0.03947*ht+1.4969*a-0.07433*age*a)*1000; fvc=(-5.44018+0.06114*age+0.04849*ht+1.62398*a-0.07768*a*age)*1000; ape=-10.8604+0.12766*age+0.11169*ht-0.0000319344*age*age*age; }
  else { fev1=(-2.3938+0.01684*age+0.02935*ht+0.85319*a-0.03894*a*age)*1000; fvc=(-3.37068+0.02824*age+0.03583*ht+1.00051*a-0.04546*a*age)*1000; ape=-5.12502+0.09006*age+0.0698*ht-0.00145669*age*age; }
  return {fev1,fvc,ape,apeMin:ape*60,adult:a===1};
}
function pnmFields(pre,fn,withW){
  return `<div class="field"><label>Jenis kelamin</label><select id="${pre}Sex" onchange="${fn}()"><option value="m">Laki-laki</option><option value="f">Perempuan</option></select></div><div class="field"><label>Usia (tahun)</label><input type="number" id="${pre}Age" min="5" max="100" oninput="${fn}()"></div><div class="field"><label>Tinggi badan (cm)</label><input type="number" id="${pre}Ht" min="100" max="220" oninput="${fn}()"></div>${withW?`<div class="field"><label>Berat badan (kg, opsional untuk IMT)</label><input type="number" id="${pre}Wt" oninput="${fn}()"></div>`:''}`;
}
function pnmRead(pre){ const v=id=>parseFloat(document.getElementById(pre+id)?.value); const sex=document.getElementById(pre+'Sex')?.value||'m', age=v('Age'), ht=v('Ht'), wt=v('Wt'); return {sex,age,ht,wt,pred:pnmPred(sex,age,ht),bmi:(wt>0&&ht>0)?wt/((ht/100)**2):null}; }
const PNM_NOTE='Persamaan prediksi Pneumobile (workbook RSP, Sept–Okt 2014; usia ≥21 dan <21 tahun dibedakan pada VEP1/KVP). Belum ada publikasi atau validasi eksternal; gunakan bersama nilai terbaik pribadi dan konteks klinis.';
function apeZone(pct){ return pct>=80?['Zona hijau','≥80%','var(--ok)']:pct>=50?['Zona kuning','50–79%','var(--amber)']:['Zona merah','<50%','var(--red)']; }
function calcPeakFlow(){
  const box=document.getElementById('pfTotalBox'); if(!box) return;
  const r=pnmRead('pf'), unit=document.getElementById('pfUnit')?.value||'lmin';
  const toLmin=x=>unit==='ls'?x*60:x;
  const act=parseFloat(document.getElementById('pfActual')?.value), best=parseFloat(document.getElementById('pfBest')?.value);
  const fev=parseFloat(document.getElementById('pfFev')?.value), fvc=parseFloat(document.getElementById('pfFvc')?.value);
  if(!r.pred){ box.innerHTML='Pilih jenis kelamin, isi usia dan tinggi badan.'; return; }
  const P=r.pred, out=[`<b>APE prediksi: ${P.apeMin.toFixed(0)} L/menit</b>(${P.ape.toFixed(2)} L/detik) · VEP1 prediksi ${P.fev1.toFixed(0)} mL · KVP prediksi ${P.fvc.toFixed(0)} mL`];
  if(r.bmi) out.push(`IMT ${r.bmi.toFixed(1)} kg/m²`);
  if(Number.isFinite(act)&&act>0){
    const a=toLmin(act), pct=a/P.apeMin*100, ref=Number.isFinite(best)&&best>0?toLmin(best):null, pctB=ref?a/ref*100:null, z=apeZone(pctB??pct);
    out.push(`APE aktual ${a.toFixed(0)} L/menit = <b style="display:inline;font-size:inherit">${pct.toFixed(0)}% prediksi</b>${ref?` · ${pctB.toFixed(0)}% nilai terbaik pribadi`:''}`);
    out.push(`<span style="color:${z[2]};font-weight:700">${z[0]} (${z[1]} ${ref?'nilai terbaik pribadi':'prediksi'})</span>`);
  }
  if(Number.isFinite(fev)&&fev>0) out.push(`VEP1 ${fev.toFixed(0)} mL = ${(fev/P.fev1*100).toFixed(0)}% prediksi`);
  if(Number.isFinite(fvc)&&fvc>0) out.push(`KVP ${fvc.toFixed(0)} mL = ${(fvc/P.fvc*100).toFixed(0)}% prediksi`);
  if(fev>0&&fvc>0) out.push(`VEP1/KVP (hasil ukur) = ${(fev/fvc*100).toFixed(0)}%`);
  box.innerHTML=out.join('<br>');
}
function calcO2(){
  const v=id=>parseFloat(document.getElementById(id)?.value), box=document.getElementById('o2Box'), out=[];
  const hb=v('o2Hb'),sa=v('o2Sa'),pa=v('o2Pa'),co=v('o2CO');
  if(hb&&sa){ const ca=1.34*hb*(sa/100)+0.003*(pa||0); out.push(`CaO2: <b>${ca.toFixed(1)} mL/dL</b>${pa?'':' (tanpa komponen O2 terlarut)'}`); if(co) out.push(`DO2: <b>${(co*ca*10).toFixed(0)} mL/menit</b> (normal ±1.000)`); }
  const P=v('o2P'),Pr=v('o2Pr')||0,V=v('o2V'),F=v('o2Flow');
  if(P&&V&&F){ const m=(P-Pr)*V/F; out.push(m>0?`Durasi tabung: <b>${Math.floor(m)} menit</b> (±${(m/60).toFixed(1)} jam)`:'Tekanan terbaca sudah di bawah cadangan.'); }
  const hf=v('o2HfFlow'),fi=v('o2HfFio2');
  if(hf&&fi){ const c=hf*((fi/100)-0.209)/0.791; out.push(`Konsumsi O2 murni HFNC: <b>${Math.max(0,c).toFixed(1)} L/menit</b> (≈${(Math.max(0,c)*60).toFixed(0)} L/jam)`); }
  box.innerHTML=out.length?out.join('<br>'):'Isi kelompok nilai mana pun untuk menghitung.';
}
const STEROID_TABLE = {hydrocortisone:20,cortisone:25,prednisone:5,methylprednisolone:4,dexamethasone:0.75,betamethasone:0.6,triamcinolone:4};
const STEROID_LABELS = {hydrocortisone:'Hidrokortison',cortisone:'Kortison',prednisone:'Prednison/Prednisolon',methylprednisolone:'Metilprednisolon',dexamethasone:'Deksametason',betamethasone:'Betametason',triamcinolone:'Triamsinolon'};
function calcSteroid(){
  const from = document.getElementById('stFrom').value, to = document.getElementById('stTo').value;
  const dose = parseFloat(document.getElementById('stDose').value);
  const box = document.getElementById('stTotalBox');
  if(!dose){ box.innerHTML='Isi dosis untuk menghitung.'; return; }
  const result = dose * (STEROID_TABLE[to]/STEROID_TABLE[from]);
  box.innerHTML = `<b>${result.toFixed(1)} mg ${STEROID_LABELS[to]}</b>Setara dengan ${dose} mg ${STEROID_LABELS[from]}, berdasarkan potensi glukokortikoid relatif standar.`;
}

function calcFiO2Adjust(){
  const fio2=parseFloat(document.getElementById('fadjFiO2').value), pao2=parseFloat(document.getElementById('fadjPaO2').value), target=parseFloat(document.getElementById('fadjTarget').value);
  const pco2=parseFloat(document.getElementById('fadjPCO2').value), hco3=parseFloat(document.getElementById('fadjHCO3').value), box=document.getElementById('fadjBox');
  if(!fio2||!pao2||!target){ box.innerHTML='Isi FiO2, PaO2 saat ini, dan PaO2 target.'; return; }
  if(fio2<21||fio2>100||pao2<=0||target<=0){ box.innerHTML='Periksa input: FiO2 harus 21–100% dan PaO2 harus >0.'; return; }
  const raw=fio2*(target/pao2), suggested=Math.min(100,Math.max(21,raw));
  const severity=pao2<60?'Hipoksemia berat berdasarkan PaO2 <60 mmHg. ':'PaO2 tidak berada di bawah 60 mmHg. ';
  const limit=raw>100?'Hasil matematis melebihi 100%; eskalasi dukungan tidak dapat mengandalkan FiO2 saja. ':raw<21?'Hasil matematis di bawah udara ruangan; gunakan minimal 21%. ':'';
  const gas=(pco2||hco3)?`<br>Data tambahan: PaCO2 ${pco2||'—'} mmHg; HCO3− ${hco3||'—'} mmol/L. Interpretasi asam-basa memerlukan pH.`:'';
  box.innerHTML=`<b>FiO2 baru ≈ ${suggested.toFixed(0)}%</b>${severity}${limit}Nilai proporsional mentah: ${raw.toFixed(1)}%.${gas}`;
}

function calcInfusion(){
  const weight=parseFloat(document.getElementById('infWeight').value), dose=parseFloat(document.getElementById('infDose').value), drug=parseFloat(document.getElementById('infDrug').value), volume=parseFloat(document.getElementById('infVolume').value), box=document.getElementById('infBox');
  if(!weight||!dose||!drug||!volume){ box.innerHTML='Isi semua parameter untuk menghitung.'; return; }
  if([weight,dose,drug,volume].some(v=>v<=0)){ box.innerHTML='Semua nilai harus lebih besar dari 0.'; return; }
  const concentration=(drug*1000)/volume;
  const mlMin=(dose*weight)/concentration, mlHour=mlMin*60;
  box.innerHTML=`<b>${mlHour.toFixed(2)} mL/jam</b>${mlMin.toFixed(4)} mL/menit<br>Konsentrasi: ${concentration.toFixed(2)} mcg/mL.<br>Dosis total: ${(dose*weight).toFixed(2)} mcg/menit.`;
}

function pnmFillSpiro(){
  const r=pnmRead('spn'), o=document.getElementById('spPnmOut'); if(!o) return;
  if(!r.pred){ o.textContent='Isi jenis kelamin, usia, dan tinggi badan.'; calcSpirometry(); return; }
  [['spFevPred',r.pred.fev1],['spFvcPred',r.pred.fvc]].forEach(([id,v])=>{ const e=document.getElementById(id); if(e&&(!e.value||e.dataset.auto==='1')){ e.value=(v/1000).toFixed(2); e.dataset.auto='1'; } });
  calcSpirometry();
}
function pnmSpiroInfo(){
  const r=pnmRead('spn'), o=document.getElementById('spPnmOut'); if(!o||!r.pred) return;
  const pef=parseFloat(document.getElementById('spPefPre')?.value);
  o.innerHTML=`Prediksi Pneumobile: VEP1 ${(r.pred.fev1/1000).toFixed(2)} L · KVP ${(r.pred.fvc/1000).toFixed(2)} L · APE ${r.pred.apeMin.toFixed(0)} L/menit${pef>0?` · APE pre-BD = ${(pef/r.pred.apeMin*100).toFixed(0)}% prediksi`:''}${r.bmi?` · IMT ${r.bmi.toFixed(1)}`:''}. ${PNM_NOTE}`;
}
function calcSpirometry(){
  const box=document.getElementById('spBox'), errs=[]; if(typeof pnmSpiroInfo==='function') pnmSpiroInfo();
  const g=(id,lo,hi,lb)=>{const r=vNum(id,lo,hi,lb); if(r.err) errs.push(r.err); return r.v;};
  const fevPre=g('spFevPre',0.1,8,'VEP1 pre-BD'), fvcPre=g('spFvcPre',0.1,10,'KVP pre-BD'), fevPred=g('spFevPred',0.2,8,'VEP1 prediksi'), fvcPred=g('spFvcPred',0.2,10,'KVP prediksi');
  const fevPost=g('spFevPost',0.1,8,'VEP1 post-BD'), fvcPost=g('spFvcPost',0.1,10,'KVP post-BD');
  const zR=g('spZRatio',-8,5,'z VEP1/KVP'), zF=g('spZFev',-10,5,'z VEP1'), zV=g('spZFvc',-10,5,'z KVP'), llnR=g('spLlnRatio',0.3,1,'LLN VEP1/KVP'), llnF=g('spLlnFvc',0.2,10,'LLN KVP');
  const vc=g('spVc',0.1,10,'KV'), pefPre=g('spPefPre',30,1000,'APE pre'), pefPost=g('spPefPost',30,1000,'APE post'), vcPct=g('spVcPct',5,200,'KV %'), dl=g('spDlco',5,200,'DLCO %');
  if(fevPre===null||fvcPre===null){ box.innerHTML=errBox(errs)+'Isi minimal VEP1 dan KVP pre-BD.'; drawSpiroMini(0,0); return; }
  if(fevPre>fvcPre*1.05) errs.push('VEP1 lebih besar dari KVP: periksa input atau kualitas manuver.');
  if(fevPost!==null&&fvcPost!==null&&fevPost>fvcPost*1.05) errs.push('VEP1 post-BD lebih besar dari KVP post-BD: periksa input.');
  const preRatio=fevPre/fvcPre, postRatio=(fevPost!==null&&fvcPost!==null)?fevPost/fvcPost:null;
  const phys=[], clin=[], other=[];
  // 1. ERS/ATS 2022
  let obs=null, lowF=null, basis='';
  if(zR!==null){ obs=zR<-1.645; basis='z-score'; } else if(llnR!==null){ obs=preRatio<llnR; basis='LLN'; }
  if(zV!==null) lowF=zV<-1.645; else if(llnF!==null) lowF=fvcPre<llnF;
  if(obs===null){ phys.push('<b>Pola belum dapat ditentukan menurut ERS/ATS 2022</b>: isi z-score atau LLN VEP1/KVP. Rasio tetap <0,70 tidak dipakai sebagai pengganti LLN di sini.'); }
  else {
    let pat;
    if(obs&&lowF===true) pat='Kemungkinan gangguan campuran (obstruksi + KVP rendah); konfirmasi dengan TLC';
    else if(obs) pat='Gangguan ventilasi obstruktif';
    else if(lowF===true) pat='KVP di bawah LLN dengan rasio normal: kemungkinan restriksi atau pola nonspesifik (PRISm); konfirmasi TLC';
    else if(lowF===false) pat='Spirometri dalam batas normal (tidak menyingkirkan penyakit paru)';
    else pat=obs?'Gangguan ventilasi obstruktif':'Rasio normal; status KVP belum dapat dinilai (isi z/LLN KVP)';
    phys.push(`<b>${pat}</b> (berdasarkan ${basis}${zR!==null?`, z VEP1/KVP ${zR.toFixed(2)}`:`, rasio ${(preRatio*100).toFixed(1)}% vs LLN ${(llnR*100).toFixed(0)}%`}).`);
    if(zF!==null&&(obs||lowF)){ const sev=zF>=-2.5?'ringan (z −1,65 s.d. −2,5)':zF>=-4?'sedang (z −2,5 s.d. −4)':'berat (z < −4)'; phys.push(`Derajat (z-score VEP1 ${zF.toFixed(2)}): ${sev}.`); }
    else if(obs||lowF) phys.push('Derajat ERS/ATS 2022 memerlukan z-score VEP1.');
  }
  // 2. BDR
  const bd=[];
  if(fevPost!==null&&fevPred){ const b=(fevPost-fevPre)/fevPred*100; bd.push(['VEP1',b]); }
  if(fvcPost!==null&&fvcPred){ const b=(fvcPost-fvcPre)/fvcPred*100; bd.push(['KVP',b]); }
  if(bd.length){ const pos=bd.some(x=>x[1]>10); phys.push(`Respons bronkodilator (ERS/ATS 2022, perubahan / nilai prediksi × 100): ${bd.map(x=>`${x[0]} ${x[1].toFixed(1)}%`).join(', ')} → <b>${pos?'positif (>10%)':'negatif (≤10%)'}</b>.`); }
  else if(fevPost!==null) phys.push('Respons bronkodilator ERS/ATS 2022 memerlukan nilai prediksi VEP1/KVP.');
  // 3. GOLD (diagnosis klinis PPOK)
  if(postRatio!==null){ const gold=postRatio<0.70; let gr='';
    if(gold&&fevPred){ const pp=fevPost/fevPred*100; gr=pp>=80?'GOLD 1 (ringan)':pp>=50?'GOLD 2 (sedang)':pp>=30?'GOLD 3 (berat)':'GOLD 4 (sangat berat)'; gr=`, ${gr}, VEP1 post-BD ${pp.toFixed(0)}% prediksi`; }
    clin.push(`VEP1/KVP post-BD ${(postRatio*100).toFixed(1)}%: ${gold?'<b>memenuhi kriteria spirometri GOLD untuk PPOK</b> (<0,70)'+gr:'tidak memenuhi kriteria GOLD (≥0,70)'}. Diagnosis PPOK memerlukan gejala dan pajanan yang sesuai.`);
    if(obs!==null&&gold!==obs) clin.push('Catatan: hasil LLN (ERS/ATS) dan rasio tetap GOLD berbeda. Rasio tetap cenderung overdiagnosis pada lansia dan underdiagnosis pada usia muda; interpretasikan dengan klinis.'); }
  else clin.push('Kriteria GOLD memakai nilai post-BD; isi VEP1 dan KVP post-BD.');
  // 4. Lain-lain
  if(vc&&vc>0) other.push(`Udara terperangkap ((KV−KVP)/KV): ${((vc-fvcPre)/vc*100).toFixed(1)}%.`);
  if(pefPre&&pefPost){ const pr=(pefPost-pefPre)/pefPre*100; other.push(`Kenaikan APE ${pr.toFixed(1)}%.`); }
  if(dl) other.push(`DLCO ${dl}% prediksi: ${dl>=80?'normal (nilai dengan LLN bila tersedia)':dl>60?'penurunan ringan':dl>=40?'penurunan sedang':'penurunan berat'}.`);
  if(fevPred){ const pct=fevPre/fevPred*100; other.push(`Referensi lama (ATS/ERS 2005, PDPI): VEP1 pre-BD ${pct.toFixed(0)}% prediksi${fvcPred?`, KVP ${(fvcPre/fvcPred*100).toFixed(0)}% prediksi`:''}. Ambang persentase tetap (80%) tidak dipakai untuk interpretasi utama.`); }
  if(fevPost!==null){ const dml=(fevPost-fevPre)*1000, dpc=(fevPost-fevPre)/fevPre*100; other.push(`Kriteria lama ATS/ERS 2005 (≥12% dan ≥200 mL dari baseline): ${dpc.toFixed(1)}%, ${dml.toFixed(0)} mL.`); }
  box.innerHTML=errBox(errs)+`<b>Interpretasi fisiologis (ERS/ATS 2022)</b>${phys.join('<br>')}<br><br><b>Kriteria klinis PPOK (GOLD 2027)</b><br>${clin.join('<br>')}${other.length?`<br><br><b>Informasi tambahan</b><br>${other.join('<br>')}`:''}`+refLine('Stanojevic dkk., ERS/ATS technical standard on interpretive strategies for routine lung function tests, Eur Respir J 2022;60:2101499. GOLD 2027 Report.');
  drawSpiroMini(fevPre,fvcPre,fevPred,fvcPred);
}

function calcChemoDose(){
  const h=parseFloat(document.getElementById('chHeight').value), w=parseFloat(document.getElementById('chWeight').value), mgm2=parseFloat(document.getElementById('chMgM2').value), auc=parseFloat(document.getElementById('chAuc').value), gfr=parseFloat(document.getElementById('chGfr').value), box=document.getElementById('chBox');
  if(!h||!w){ box.innerHTML='Isi tinggi dan berat badan untuk menghitung BSA.'; return; }
  if(h<=0||w<=0){ box.innerHTML='Tinggi dan berat badan harus lebih besar dari 0.'; return; }
  const bsa=Math.sqrt((h*w)/3600), lines=[`BSA Mosteller: ${bsa.toFixed(2)} m².`];
  if(mgm2>0) lines.push(`Dosis berbasis BSA: ${(bsa*mgm2).toFixed(1)} mg untuk ${mgm2} mg/m².`);
  if(auc>0&&gfr>0){ const capped=document.getElementById('chCap125')?.checked && gfr>125 ? 125 : gfr; const carbo=auc*(capped+25); lines.push(`Karboplatin (Calvert): ${carbo.toFixed(0)} mg untuk AUC ${auc} (GFR yang dihitung: ${capped.toFixed(1)} mL/menit).`); if(gfr>125) lines.push('GFR/CrCl >125 mL/menit: periksa kebijakan cap fungsi ginjal pada protokol institusi.'); }
  else if((auc>0&&!gfr)||(gfr>0&&!auc)) lines.push('Isi AUC dan GFR/CrCl bersamaan untuk menghitung karboplatin.');
  box.innerHTML=`<b>Hasil perhitungan</b>${lines.join('<br>')}`;
}

function calcFleischner(){
  const type=document.getElementById('flType').value,count=document.getElementById('flCount').value,risk=document.getElementById('flRisk').value,size=parseFloat(document.getElementById('flSize').value),solid=parseFloat(document.getElementById('flSolid').value)||0,box=document.getElementById('flBox');
  if(!size){box.innerHTML='Isi ukuran nodul.';return;}
  let rec='';
  if(type==='solid'){
    if(count==='single') rec=size<6?(risk==='low'?'Tidak perlu pemantauan rutin.':'CT 12 bulan dapat dipertimbangkan.'):(size<=8?'CT 6–12 bulan, lalu pertimbangkan CT 18–24 bulan.':'Pertimbangkan CT sekitar 3 bulan, PET/CT, dan/atau sampling jaringan.');
    else rec=size<6?(risk==='low'?'Tidak perlu pemantauan rutin.':'Pertimbangkan CT 12 bulan.'):(size<=8?'CT 3–6 bulan, lalu CT 18–24 bulan.':'CT 3–6 bulan; kelola berdasarkan nodul paling mencurigakan, pertimbangkan PET/biopsi.');
  } else if(count==='multiple'){
    rec=size<6?'CT 3–6 bulan; bila stabil pertimbangkan CT pada 2 dan 4 tahun pada pasien terpilih.':'CT 3–6 bulan; tata laksana berikutnya berdasarkan nodul paling mencurigakan.';
  } else if(type==='ground'){
    rec=size<6?'Tidak perlu pemantauan rutin; pertimbangkan CT 2 dan 4 tahun bila morfologi mencurigakan/berisiko.':'CT 6–12 bulan untuk memastikan persistensi, lalu CT setiap 2 tahun sampai total 5 tahun.';
  } else {
    rec=size<6?'Tidak perlu pemantauan rutin.':solid<6?'CT 3–6 bulan untuk memastikan persistensi; bila komponen solid tetap <6 mm, CT tahunan selama 5 tahun.':'Komponen solid ≥6 mm: sangat mencurigakan; evaluasi diagnostik lebih lanjut (CT dekat, PET/CT sesuai ukuran, biopsi/reseksi).';
  }
  box.innerHTML=`<b>Rekomendasi Fleischner</b>${rec}`;
}


function calcMeso(){
  const t=document.getElementById('mesoT').value,n=document.getElementById('mesoN').value,m=document.getElementById('mesoM').value,h=document.getElementById('mesoHist').value,r=document.getElementById('mesoResect').value,box=document.getElementById('mesoBox');
  let stage='';
  if(m==='M1') stage='IV';
  else if(t==='T4') stage='IIIB';
  else if(t==='T3') stage='IIIA';
  else if(t==='T2' && (n==='N1'||n==='N2')) stage='IIIA';
  else if(t==='T2' && n==='N0') stage='II';
  else if(t==='T1' && n==='N2') stage='IIIA';
  else if(t==='T1' && n==='N1') stage='II';
  else stage='I';
  let tx;
  if(['I','II','IIIA'].includes(stage)&&r==='yes'&&h==='epi') tx='Pertimbangkan multimodalitas di pusat berpengalaman: kemoterapi platinum+pemetreksat ± imunoterapi sesuai protokol, reseksi terpilih, dan radioterapi pada indikasi.';
  else tx='Umumnya terapi sistemik: nivolumab+ipilimumab atau platinum+pemetreksat ± pilihan imunoterapi sesuai histologi/pedoman; radioterapi paliatif untuk gejala. Pleurodesis/kateter pleura untuk efusi berulang.';
  if(h!=='epi') tx+=' Histologi biphasic/sarcomatoid biasanya kurang menguntungkan untuk pembedahan dan mendukung pendekatan sistemik.';
  const ti={
    T1:'T1: keterlibatan pleura ipsilateral dengan ketebalan pleura yang memenuhi kriteria T1; tidak ada invasi struktur lokal yang lebih lanjut.',
    T2:'T2: invasi diafragma dan/atau parenkim paru sesuai definisi TNM.',
    T3:'T3: invasi struktur lokal yang masih berpotensi direseksi secara radikal pada kasus terpilih.',
    T4:'T4: invasi struktur lokal yang membuat penyakit tidak dapat direseksi secara radikal.',
    N0:'N0: tidak ada metastasis kelenjar getah bening regional.',
    N1:'N1: metastasis kelenjar getah bening regional ipsilateral sesuai peta nodal.',
    N2:'N2: metastasis kelenjar getah bening mediastinal/subkarina kontralateral atau sesuai definisi IASLC.',
    M0:'M0: tidak ada metastasis jauh.',
    M1:'M1: terdapat metastasis jauh.'
  };
  const inf=document.getElementById('mesoTNMInfo');
  if(inf) inf.innerHTML=`<div class="meso-tnm-row"><span class="meso-tnm-code">${t}</span>${ti[t]}</div><div class="meso-tnm-row"><span class="meso-tnm-code">${n}</span>${ti[n]}</div><div class="meso-tnm-row"><span class="meso-tnm-code">${m}</span>${ti[m]}</div><div class="field-hint">Pengelompokan stage yang digunakan aplikasi: T1N0M0 = I; T1N1/T2N0M0 = II; T1N2, T2N1–2, T3N0–2 = IIIA; T4N0–2 = IIIB; M1 = IV.</div>`;
  box.innerHTML=`<b>Stage ${stage}</b> — ${t} ${n} ${m}.<br>${tx}`;
}
let recistCount=0;
function initRECIST(){
  recistCount=0;
  const wrap=document.getElementById('recistLesions');
  if(wrap) wrap.innerHTML='';
  for(let i=0;i<5;i++) addRecistLesion();
  calcRECIST();
  updateChemoPlan('rcP');
}
function addRecistLesion(){
  if(recistCount>=5) return;
  recistCount++;
  const n=recistCount;
  const wrap=document.getElementById('recistLesions');
  if(!wrap) return;
  wrap.insertAdjacentHTML('beforeend',`<div class="pathway-block" id="recLesion${n}">
    <div class="field"><label>Target lesion ${n}${n===1?' — wajib':''}</label><select id="reType${n}" onchange="calcRECIST()"><option value="non">Lesi non-nodal</option><option value="node">Kelenjar getah bening</option></select></div>
    <div class="clinical-grid"><div class="field"><label>Baseline (mm, <span class="re-ax" data-n="${n}">sumbu panjang</span>)</label><input type="number" min="0" id="reBase${n}" oninput="calcRECIST()"></div><div class="field"><label>Nadir (mm, ukuran terkecil sejak baseline)</label><input type="number" min="0" id="reNadir${n}" oninput="calcRECIST()"></div><div class="field"><label>Current (mm, <span class="re-ax" data-n="${n}">sumbu panjang</span>)</label><input type="number" min="0" id="reCurrent${n}" oninput="calcRECIST()"></div></div>
  </div>`);
}
function calcRECIST(){
  document.querySelectorAll('.re-ax').forEach(e=>{ e.textContent=document.getElementById('reType'+e.dataset.n)?.value==='node'?'sumbu pendek':'sumbu panjang'; });
  const newLes=document.getElementById('reNew')?.checked;
  const vals=[];
  const firstBase=parseFloat(document.getElementById('reBase1')?.value), firstNadir=parseFloat(document.getElementById('reNadir1')?.value), firstCurrent=parseFloat(document.getElementById('reCurrent1')?.value);
  const box=document.getElementById('reBox'), reason=document.getElementById('reReason');
  if(!box) return;
  if(!Number.isFinite(firstBase)||!Number.isFinite(firstNadir)||!Number.isFinite(firstCurrent)){
    box.innerHTML='Lesi target 1 wajib diisi lengkap.'; if(reason) reason.textContent='Target lesion 2–5 dapat dibiarkan kosong.'; return;
  }
  for(let i=1;i<=5;i++){
    const b=parseFloat(document.getElementById('reBase'+i)?.value), n=parseFloat(document.getElementById('reNadir'+i)?.value), c=parseFloat(document.getElementById('reCurrent'+i)?.value);
    if(Number.isFinite(b)&&Number.isFinite(n)&&Number.isFinite(c)) vals.push({b,n,c,node:document.getElementById('reType'+i)?.value==='node'});
  }
  const base=vals.reduce((a,x)=>a+x.b,0), nadir=vals.reduce((a,x)=>a+x.n,0), cur=vals.reduce((a,x)=>a+x.c,0);
  const fromBase=(cur-base)/base*100, fromNadir=nadir?((cur-nadir)/nadir*100):0, abs=cur-nadir;
  let result='SD', why='Tidak memenuhi kriteria PR atau PD.';
  if(newLes){result='PD';why='Lesi baru teridentifikasi.';}
  else if(vals.every(x=>x.node?x.c<10:x.c===0)){result='CR';why='Semua lesi target non-nodal menghilang dan semua KGB target <10 mm sumbu pendek.';}
  else if(fromNadir>=20 && abs>=5){result='PD';why=`${fromNadir.toFixed(1)}% kenaikan dari nadir dan kenaikan absolut ${abs.toFixed(1)} mm.`;}
  else if(fromBase<=-30){result='PR';why=`${Math.abs(fromBase).toFixed(1)}% penurunan dari baseline.`;}
  box.innerHTML=`<b>${result}</b>JUMLAH DIAMETER LESI: ${cur.toFixed(0)} mm<br>Baseline: ${base.toFixed(0)} mm · Nadir: ${nadir.toFixed(0)} mm · Current: ${cur.toFixed(0)} mm<br>DARI BASELINE: ${fromBase.toFixed(1)}% · DARI NADIR: ${fromNadir.toFixed(1)}% · PERUBAHAN ABSOLUT: ${abs.toFixed(0)} mm`;
  if(reason) reason.textContent='ALASAN PENILAIAN: '+why;
  window._recistLast=result; ['cpT','cpS','rcP'].forEach(p=>{const r=document.getElementById(p+'Re'); if(r){r.value=result; updateChemoPlan(p);}});
}

const TOX={
 rash:{n:'Ruam/dermatitis akneiform',nums:[['Luas permukaan tubuh terkena (%)',v=>v<10?1:v<=30?2:3]],g:{1:'Papul/pustul <10% luas permukaan tubuh (LPT) ± pruritus/nyeri tekan.',2:'10–30% LPT ± gejala; dampak psikososial; membatasi ADL instrumental.',3:'>30% LPT; membatasi perawatan diri; superinfeksi lokal perlu antibiotik oral.',4:'Luas berapa pun dengan superinfeksi luas perlu antibiotik IV; mengancam jiwa.'},tx:{1:'Lanjutkan dosis. Hidrokortison 1% atau klindamisin 1% topikal, pelembap, tabir surya.',2:'Lanjutkan dosis; tambahkan doksisiklin 100 mg 2×/hari atau minosiklin 100 mg/hari oral; nilai ulang dalam 2 minggu.',3:'Tunda obat sampai ≤grade 2 (umumnya ≤2 minggu), lanjutkan dengan dosis diturunkan; antibiotik oral; biakan bila superinfeksi.',4:'Hentikan obat; rawat inap, antibiotik IV, konsultasi dermatologi.'}},
 diarrhea:{n:'Diare',nums:[['Frekuensi BAB di atas baseline (kali/24 jam)',v=>v<4?1:v<=6?2:3]],g:{1:'<4 kali/24 jam di atas baseline.',2:'4–6 kali/24 jam di atas baseline; membatasi ADL instrumental.',3:'≥7 kali/24 jam; inkontinensia; perlu rawat inap; membatasi perawatan diri.',4:'Mengancam jiwa; perlu intervensi segera.'},tx:{1:'Loperamid 4 mg lalu 2 mg tiap BAB cair (maks. 16 mg/hari); hidrasi oral; diet rendah residu.',2:'Seperti grade 1 + periksa elektrolit/ginjal; tunda obat bila menetap >48 jam meski loperamid.',3:'Tunda obat sampai ≤grade 1; rehidrasi IV, koreksi elektrolit, singkirkan infeksi (C. difficile); lanjutkan dengan dosis diturunkan.',4:'Hentikan obat; rawat intensif, cairan IV, evaluasi infeksi/kolitis.'}},
 vomiting:{n:'Muntah',nums:[['Episode muntah (kali/24 jam)',v=>v<=2?1:v<=5?2:3]],g:{1:'1–2 episode/24 jam (terpisah 5 menit).',2:'3–5 episode/24 jam.',3:'≥6 episode/24 jam; perlu NGT, nutrisi parenteral, atau rawat inap.',4:'Mengancam jiwa.'},tx:{1:'Antiemetik sesuai risiko emetogenik regimen (5-HT3 antagonis ± deksametason ± NK1 antagonis).',2:'Optimalkan antiemetik; cek elektrolit dan hidrasi.',3:'Rawat, cairan IV, koreksi elektrolit; tinjau profilaksis siklus berikutnya.',4:'Perawatan intensif.'}},
 stomatitis:{n:'Stomatitis/mukositis oral',nums:[],g:{1:'Asimtomatik atau gejala ringan; tidak perlu intervensi.',2:'Nyeri sedang atau ulkus tanpa mengganggu asupan oral; perlu modifikasi diet.',3:'Nyeri berat; mengganggu asupan oral.',4:'Mengancam jiwa; perlu intervensi segera.'},tx:{1:'Higiene mulut, kumur salin/bikarbonat; lanjutkan dosis.',2:'Analgesik topikal, kortikosteroid topikal; tunda bila tidak membaik.',3:'Tunda obat sampai ≤grade 1; analgesik sistemik, nutrisi; lanjut dengan dosis diturunkan.',4:'Hentikan obat; rawat dan dukungan nutrisi.'}},
 liver:{n:'Hepatotoksisitas (ALT/AST/bilirubin)',nums:[['ALT/AST (kali ULN)',v=>v<=1?0:v<=3?1:v<=5?2:v<=20?3:4],['Bilirubin total (kali ULN)',v=>v<=1?0:v<=1.5?1:v<=3?2:v<=10?3:4]],g:{1:'ALT/AST >ULN–3×ULN; bilirubin >ULN–1,5×ULN.',2:'ALT/AST >3–5×ULN; bilirubin >1,5–3×ULN.',3:'ALT/AST >5–20×ULN; bilirubin >3–10×ULN.',4:'ALT/AST >20×ULN; bilirubin >10×ULN.'},tx:{1:'Lanjutkan; pantau fungsi hati mingguan.',2:'Pantau 2–3×/minggu; tunda bila menetap atau naik.',3:'Tunda obat sampai ≤grade 1, lanjutkan dengan dosis diturunkan; singkirkan hepatitis virus, obstruksi, metastasis hati, obat lain.',4:'Hentikan permanen. ALT >3×ULN bersama bilirubin >2×ULN (hukum Hy): hentikan dan evaluasi.'}},
 creat:{n:'Nefrotoksisitas (kreatinin, mis. sisplatin)',nums:[['Kreatinin (kali ULN)',v=>v<=1?0:v<=1.5?1:v<=3?2:v<=6?3:4]],g:{1:'>ULN–1,5×ULN.',2:'>1,5–3,0×baseline; >1,5–3,0×ULN.',3:'>3,0×baseline; >3,0–6,0×ULN.',4:'>6,0×ULN.'},tx:{1:'Hidrasi; hitung ulang CrCl sebelum siklus.',2:'Ganti sisplatin dengan karboplatin bila CrCl <60 mL/menit; sesuaikan dosis.',3:'Tunda; hentikan sisplatin; konsultasi nefrologi.',4:'Hentikan; pertimbangkan dialisis.'}},
 ild:{n:'Pneumonitis/penyakit paru interstisial',nums:[],g:{1:'Asimtomatik; temuan klinis/diagnostik saja.',2:'Simptomatik; perlu intervensi medis; membatasi ADL instrumental.',3:'Gejala berat; membatasi perawatan diri; butuh oksigen.',4:'Gangguan napas mengancam jiwa; perlu intervensi segera (intubasi).'},tx:{1:'TKI EGFR: tunda dan evaluasi; hentikan permanen bila ILD terkonfirmasi. ICI: pertimbangkan tunda, CT ulang 3–4 minggu.',2:'Tunda obat; prednison 1–2 mg/kg/hari, taper 4–6 minggu; singkirkan infeksi. TKI EGFR: hentikan permanen bila terkonfirmasi.',3:'Hentikan permanen; rawat; metilprednisolon 1–2 mg/kg/hari IV; antibiotik empiris bila curiga infeksi.',4:'Hentikan permanen; ICU; metilprednisolon 1–2 mg/kg/hari IV; pertimbangkan imunosupresan tambahan bila tidak membaik 48 jam.'}},
 qt:{n:'Pemanjangan QTc',nums:[['QTc rerata (ms)',v=>v<450?0:v<=480?1:v<=500?2:3],['Kenaikan dari baseline (ms)',v=>v>60?3:0]],g:{1:'QTc rerata 450–480 ms.',2:'QTc rerata 481–500 ms.',3:'QTc ≥501 ms pada ≥2 EKG terpisah, atau naik >60 ms dari baseline.',4:'Torsade de pointes, VT polimorfik, atau tanda aritmia serius.'},tx:{1:'Lanjutkan; koreksi K ≥4 mmol/L dan Mg ≥2 mg/dL; tinjau obat lain yang memperpanjang QT; EKG berkala.',2:'Seperti grade 1; EKG ulang lebih sering; pertimbangkan tunda bila faktor risiko banyak.',3:'Tunda obat sampai QTc <481 ms atau kembali ke baseline, lalu lanjutkan dengan dosis diturunkan (mis. osimertinib 40 mg).',4:'Hentikan permanen; MgSO4 2 g IV, koreksi elektrolit, pacu/kardioversi sesuai ACLS; konsultasi kardiologi.'}},
 eye:{n:'Toksisitas okular (keratitis)',nums:[],g:{1:'Asimtomatik; temuan klinis saja.',2:'Simptomatik; perlu intervensi; membatasi ADL instrumental.',3:'Penurunan visus (lebih buruk dari 20/40 tetapi lebih baik dari 20/200); membatasi perawatan diri.',4:'Perforasi; visus terkoreksi 20/200 atau lebih buruk.'},tx:{1:'Air mata buatan; lanjutkan.',2:'Rujuk oftalmologi; tunda bila tidak membaik.',3:'Tunda obat sampai membaik; oftalmologi segera; lanjutkan dosis diturunkan bila diizinkan label.',4:'Hentikan permanen; oftalmologi darurat.'}},
 neuropathy:{n:'Neuropati perifer sensorik',nums:[],g:{1:'Asimtomatik.',2:'Gejala sedang; membatasi ADL instrumental.',3:'Gejala berat; membatasi perawatan diri.',4:'Mengancam jiwa.'},tx:{1:'Lanjutkan; pantau.',2:'Pertimbangkan reduksi dosis taksan/platinum/vinka; duloksetin untuk nyeri neuropatik.',3:'Tunda/hentikan agen penyebab; ganti regimen.',4:'Hentikan.'}},
 anemia:{n:'Anemia',nums:[['Hb (g/dL)',v=>v>=10?1:v>=8?2:3]],g:{1:'Hb <LLN–10,0 g/dL.',2:'Hb <10,0–8,0 g/dL.',3:'Hb <8,0 g/dL; perlu transfusi.',4:'Mengancam jiwa; perlu intervensi segera.'},tx:{1:'Lanjutkan; cari penyebab reversibel (besi, folat, B12, perdarahan).',2:'Lanjutkan; pertimbangkan suplementasi/ESA sesuai indikasi.',3:'Transfusi PRC bila simptomatik atau Hb <7–8 g/dL; tunda siklus bila perlu.',4:'Transfusi segera; cari perdarahan/hemolisis.'}},
 neutropenia:{n:'Neutropenia',nums:[['ANC (/µL)',v=>v>=1500?1:v>=1000?2:v>=500?3:4]],g:{1:'ANC <LLN–1.500/µL.',2:'ANC <1.500–1.000/µL.',3:'ANC <1.000–500/µL.',4:'ANC <500/µL.'},tx:{1:'Lanjutkan.',2:'Lanjutkan atau tunda sesuai regimen; syarat siklus berikut ANC ≥1.500/µL.',3:'Tunda sampai ANC ≥1.500/µL; pertimbangkan reduksi dosis atau G-CSF profilaksis siklus berikutnya.',4:'Tunda; G-CSF sesuai indikasi. Bila demam ≥38,3°C (atau ≥38,0°C >1 jam): neutropenia febril, antibiotik antipseudomonas IV ≤1 jam.'}},
 thrombocytopenia:{n:'Trombositopenia',nums:[['Trombosit (×10³/µL)',v=>v>=75?1:v>=50?2:v>=25?3:4]],g:{1:'<LLN–75.000/µL.',2:'<75.000–50.000/µL.',3:'<50.000–25.000/µL.',4:'<25.000/µL.'},tx:{1:'Lanjutkan.',2:'Tunda bila di bawah syarat siklus (umumnya ≥100.000/µL); pantau perdarahan.',3:'Tunda; reduksi dosis siklus berikutnya; hindari antiplatelet/antikoagulan bila memungkinkan.',4:'Tunda; transfusi trombosit bila <10.000/µL atau ada perdarahan.'}}
};
function refreshToxGrades(){
  const type=document.getElementById('toxType')?.value, x=TOX[type], sel=document.getElementById('toxGrade'), nb=document.getElementById('toxNums'); if(!sel||!x) return;
  sel.innerHTML=[1,2,3,4].map(g=>`<option value="${g}">Grade ${g}</option>`).join('');
  if(nb) nb.innerHTML=x.nums.length?x.nums.map((n,i)=>`<div class="field"><label>${n[0]}</label><input type="number" step="any" id="toxN${i}" oninput="toxAuto()"></div>`).join(''):'<div class="mini-note">Grade ditentukan secara klinis; pilih grade di bawah.</div>';
  calcEgfrTox();
}
function toxAuto(){
  const x=TOX[document.getElementById('toxType')?.value]; if(!x) return; let g=0;
  x.nums.forEach((n,i)=>{ const v=parseFloat(document.getElementById('toxN'+i)?.value); if(Number.isFinite(v)) g=Math.max(g,n[1](v)); });
  const sel=document.getElementById('toxGrade'); if(sel&&g>0) sel.value=String(Math.min(4,g));
  calcEgfrTox(g===0&&x.nums.some((n,i)=>Number.isFinite(parseFloat(document.getElementById('toxN'+i)?.value))));
}
function calcEgfrTox(normal){
  const type=document.getElementById('toxType')?.value, x=TOX[type], g=parseInt(document.getElementById('toxGrade')?.value||1), box=document.getElementById('toxBox'), df=document.getElementById('toxDef'); if(!box||!x) return;
  if(df) df.innerHTML=`<b>Grade ${g}:</b> ${x.g[g]}`;
  box.innerHTML=normal?`<b>${x.n}: dalam batas normal / belum mencapai grade 1</b>Tidak perlu penyesuaian dosis.`:`<b>${x.n} — CTCAE grade ${g}</b>${x.tx[g]}`;
}

function calcTBROESO(){
 const t=document.getElementById('tbEsoType')?.value,g=parseInt(document.getElementById('tbEsoGrade')?.value||1),b=document.getElementById('tbEsoBox');if(!b)return;
 const causes={qt:'Lfx/Mfx/Cfx, Bdq, Dlm',aki:'Aminoglikosida',k:'Kapreomisin/amikasin/kanamisin/streptomisin',liver:'Z, H, Eto/Pto, Pa, Lfx/Mfx, Bdq, PAS, Cfz',optic:'E, Lzd, Eto, Cfz, INH',gi:'Eto/Pto, Cfz, INH, E, Z, Lfx/Mfx, Lzd, Bdq, Dlm, PAS',neuropathy:'Cs, Lzd, INH, Lfx; jarang Eto',depression:'INH, Lfx, Mfx, Pto, Eto, Cs',sleep:'Lfx, Mfx, Cs',suicide:'Cs',thyroid:'Pto, Eto, PAS',skin:'Cfz, Z, fluorokuinolon',mucocut:'Cfz, R',arth:'Z, Lfx, Mfx, Eto, INH, Bdq',tendon:'Lfx, Mfx',heme:'Lzd'};
 const names={qt:'Pemanjangan QTcF',aki:'Gagal ginjal akut',k:'Hipokalemia',liver:'Peningkatan fungsi hati',optic:'Neuritis optik',gi:'Saluran pencernaan',neuropathy:'Neuropati perifer',depression:'Depresi',sleep:'Gangguan tidur',suicide:'Percobaan bunuh diri',thyroid:'Hipotiroidisme',skin:'Perubahan warna kulit',mucocut:'Gejala mukokutaneus',arth:'Atralgia/artritis',tendon:'Tendinopati',heme:'Hematologi'};
 let tx=g===1?'Lanjutkan dengan terapi suportif dan monitoring.':g===2?'Evaluasi penyebab, lakukan pemeriksaan yang sesuai, terapi suportif, dan pertimbangkan hold/reduksi obat penyebab bila diperlukan.':g===3?'Hentikan sementara obat tersangka yang relevan, lakukan intervensi aktif dan pertimbangkan rawat inap; konsultasikan tim TB RO.':'Kondisi gawat: hentikan obat tersangka yang relevan, resusitasi/tata laksana emergensi dan rawat inap.';
 if(t==='qt'){tx=g<=2?'QTcF 450–500 ms: monitor ECG dan koreksi faktor risiko/elektrolit.':'QTcF >500 ms dan/atau gejala: hentikan obat penyebab yang relevan, rawat bila perlu, koreksi K/Mg/Ca dan evaluasi ECG serial.';}
 if(t==='aki')tx+=' Pantau kreatinin/diuresis dan hentikan sementara obat nefrotoksik sesuai penilaian klinis.';
 if(t==='k')tx+=' Koreksi kalium dan evaluasi magnesium serta obat penyebab.';
 if(t==='liver')tx+=' Periksa ALT/AST, bilirubin dan gejala; hentikan/atur ulang obat hepatotoksik sesuai algoritma DILI.';
 if(t==='optic')tx+=' Hentikan obat tersangka dan lakukan evaluasi mata segera.';
 if(t==='suicide')tx='Hentikan obat tersangka dan lakukan penilaian psikiatri serta keselamatan segera; rawat bila berisiko tinggi.';
 if(t==='heme')tx+=' Pantau darah lengkap; untuk toksisitas linezolid berat pertimbangkan hold/reduksi sesuai kriteria program.';
 b.innerHTML=`<b>${names[t]} — Derajat ${g}</b><br><b>Obat yang dapat berperan:</b> ${causes[t]}<br>${tx}<div class="mini-note"><b>Prinsip:</b> deteksi dini, penanganan cepat, pemantauan teratur, edukasi pasien/keluarga, dan dokumentasi ESO.</div>`;
}

function calcTPT(){
  const r=document.getElementById('tptReg').value,preg=document.getElementById('tptPreg').value==='yes',active=document.getElementById('tptActive').value==='yes',box=document.getElementById('tptBox');
  const data={
    '6H':'Isoniazid setiap hari 6 bulan: target 180 dosis.',
    '3RH':'Isoniazid + rifampisin setiap hari 3 bulan: target 84 dosis.',
    '3HP':'Isoniazid + rifapentine setiap minggu 3 bulan: target 12 dosis.',
    '1HP':'Isoniazid + rifapentine setiap hari 1 bulan: target 28 dosis.',
    '4R':'Rifampisin setiap hari 4 bulan: target 120 dosis (WHO 2024).',
    '6Lfx':'Levofloksasin setiap hari 6 bulan untuk kontak serumah TB MDR/RR (WHO 2024); pastikan sumber tidak resistan fluorokuinolon.'
  };
  let warn=!active?'TB aktif belum disingkirkan—jangan mulai TPT sebelum evaluasi lengkap. ':'';
  if(preg&&(r==='3HP'||r==='1HP')) warn+='Regimen rifapentine 3HP/1HP tidak direkomendasikan pada kehamilan menurut bahan sumber; pilih regimen yang sesuai pedoman obstetri/TB. ';
  box.innerHTML=`<b>${r}</b>${data[r]}<br>${warn||'Periksa interaksi, hepatotoksisitas, neuropati, dan kebutuhan piridoksin.'}`;
}

function calcTBDose(){
  const w=parseFloat(document.getElementById('tbW')?.value),box=document.getElementById('tbDoseBox'),prev=document.getElementById('tbPreviousBox'),kem=document.getElementById('tbKemenkesBox');
  if(!box)return;
  if(!w){box.innerHTML='Isi berat badan.';if(prev)prev.innerHTML='Isi berat badan untuk melihat perhitungan dosis.';if(kem)kem.innerHTML='Isi berat badan untuk melihat jumlah tablet.';return;}
  const bandsPrev=[['<30','Gunakan tabel program/anak; jangan ekstrapolasi tabel dewasa.'],['30–37','2 tablet/hari'],['38–54','3 tablet/hari'],['≥55','4 tablet/hari']];
  let prevTabs=w<30?'Gunakan tabel program untuk BB <30 kg.':w<38?'2 tablet/hari':w<55?'3 tablet/hari':w<71?'4 tablet/hari':'5 tablet/hari';
  const calc=(med,mid,lo,hi,max)=>{const m=Math.min(w*mid,max||Infinity),l=Math.min(w*lo,max||Infinity),u=Math.min(w*hi,max||Infinity);return `${med}: ${m.toFixed(0)} mg/hari (rentang ${l.toFixed(0)}–${u.toFixed(0)} mg${max?`, maks ${max} mg`:''})`;};
  if(prev)prev.innerHTML=`<b>4KDT: ${prevTabs}</b><br>Fase intensif: 4KDT; fase lanjutan: 2KDT dengan jumlah tablet sesuai weight band.<br><br>${calc('Rifampisin',10,8,12,600)}<br>${calc('Isoniazid',5,4,6,300)}<br>${calc('Pyrazinamide',25,20,30)}<br>${calc('Ethambutol',15,15,20)}`;
  const bands=[[25,30,2],[30,35,3],[35,50,4],[50,65,4],[65,80,5]];
  const f=bands.find(x=>w>=x[0]&&w<x[1]);
  const mk=(mg)=>(mg*f[2]/w).toFixed(1);
  if(kem)kem.innerHTML=f?`<b>${f[2]} tablet/hari</b><br>HRZE 75/150/400/275 mg: ${f[2]} tablet/hari pada fase intensif.<br>HR 75/150 mg: ${f[2]} tablet/hari pada fase lanjutan.<br><span style="color:var(--red)">Dosis efektif: R ${mk(150)}, H ${mk(75)}, Z ${mk(400)}, E ${mk(275)} mg/kg. Bila di luar rentang WHO (R 8–12, H 4–6, Z 20–30, E 15–20 mg/kg), cocokkan ulang dengan tabel resmi Juknis TB SO Kemenkes 2025.</span>`:'Di luar rentang tabel Kemenkes 2025 (25–<80 kg).';
  box.innerHTML=`<b>2RHZE/4RH — dua acuan ditampilkan berdampingan.</b><br>Berat badan: ${w} kg.`;
}

function calcTBSteroid(){
  const w=parseFloat(document.getElementById('tbsW').value),ind=document.getElementById('tbsInd').value,box=document.getElementById('tbsBox');
  if(!w){box.innerHTML='Isi berat badan.';return;}
  let text='';
  if(ind==='meningitis') text=`Deksametason ${(0.3*w).toFixed(1)}–${(0.4*w).toFixed(1)} mg/hari (0,3–0,4 mg/kg/hari IV), diturunkan bertahap selama 6–8 minggu (WHO; Thwaites 2004), atau prednisolon setara. OAT meningitis: 2HRZE/10HR (12 bulan) atau regimen intensif 6 bulan sesuai pedoman.`;
  if(ind==='pericarditis') text=`Prednisolon ${w.toFixed(0)} mg/hari (1 mg/kg/hari), taper dalam total sekitar 11 minggu sesuai protokol.`;
  if(ind==='pleuritis') text=`Prednisolon ${(0.75*w).toFixed(1)} mg/hari (0,75 mg/kg/hari), kemudian taper individual. Catatan: steroid TIDAK direkomendasikan rutin untuk pleuritis TB (ATS/CDC/IDSA 2016, bukti lemah); pertimbangkan hanya pada kasus berat terpilih.`;
  if(ind==='miliary') text=`Deksametason IV ${(0.3*w).toFixed(1)}–${(0.4*w).toFixed(1)} mg/hari selama sekitar 1 bulan, lalu oral 4 mg/hari sekitar 1 bulan menurut bahan lokal; verifikasi indikasi meninges/perikard dan protokol.`;
  if(ind==='iris') text=`Prednison ${(1.5*w).toFixed(0)} mg/hari (1,5 mg/kg/hari) selama 2 minggu, lalu ${(0.75*w).toFixed(0)} mg/hari (0,75 mg/kg/hari) selama 2 minggu untuk IRIS sedang–berat, setelah menyingkirkan kegagalan terapi/resistansi/infeksi lain. Profilaksis (CD4 ≤100): prednison 40 mg/hari 2 minggu lalu 20 mg/hari 2 minggu.`;
  box.innerHTML=`<b>Perkiraan dosis</b>${text}`;
}

function calcTBRenal(){
  const w=parseFloat(document.getElementById('tbrW').value),cr=parseFloat(document.getElementById('tbrCrcl').value),hd=document.getElementById('tbrHd').value==='yes',box=document.getElementById('tbrBox');
  if(!w||!cr){box.innerHTML='Isi berat badan dan CrCl.';return;}
  if(cr>=30){box.innerHTML='<b>CrCl ≥30 mL/menit</b>Umumnya R/H/Z/E memakai dosis standar, tetapi verifikasi fungsi ginjal dinamis dan pedoman obat.';return;}
  box.innerHTML=`<b>CrCl <30 mL/menit${hd?' + hemodialisis':''}</b>Rifampisin: dosis harian tetap.<br>Isoniazid: dosis harian tetap + piridoksin.<br>Pyrazinamide: ${(25*w).toFixed(0)} mg, 3×/minggu.<br>Ethambutol: ${(15*w).toFixed(0)} mg, 3×/minggu; monitor visus.<br>Streptomisin: ${(15*w).toFixed(0)} mg, 3×/minggu hanya bila sangat diperlukan dan dengan monitoring kadar/renal.<br>${hd?'Berikan obat yang dijadwalkan setelah hemodialisis pada hari dialisis. Hemodialisis tidak menghilangkan kebutuhan penyesuaian interval.':''}`;
}

// ================= v3 WORKSPACE: deterministic calculators =================
const U={
  id:[{u:'',f:x=>x}],
  mmhg:[{u:'mmHg',f:x=>x},{u:'kPa',f:x=>x*7.50062}],
  fio2:[{u:'%',f:x=>x/100},{u:'fraksi',f:x=>x}],
  urea:[{u:'mg/dL ureum',f:x=>x/6.006},{u:'mmol/L urea',f:x=>x},{u:'mg/dL BUN',f:x=>x/2.801}],
  temp:[{u:'°C',f:x=>x},{u:'°F',f:x=>(x-32)*5/9}],
  prot:[{u:'g/dL',f:x=>x},{u:'g/L',f:x=>x/10}],
  glu:[{u:'mg/dL',f:x=>x},{u:'mmol/L',f:x=>x*18.016}],
  fib:[{u:'g/L',f:x=>x},{u:'mg/dL',f:x=>x/100}],
  plt:[{u:'×10³/µL',f:x=>x},{u:'×10⁹/L',f:x=>x},{u:'/µL',f:x=>x/1000}],
  peep:[{u:'cmH2O',f:x=>x},{u:'mmHg',f:x=>x*1.3595}],
  len:[{u:'cm',f:x=>x},{u:'inci',f:x=>x*2.54}],
  ratio:[{u:'rasio',f:x=>x},{u:'%',f:x=>x/100}]
};
const fmt=(x,d=1)=>Number.isFinite(x)?x.toLocaleString('id-ID',{maximumFractionDigits:d,minimumFractionDigits:0}):'–';
const LVL={low:'Rendah',moderate:'Sedang',high:'Tinggi',critical:'Kritis'};
const T=(t,d,k)=>({t,d,k:k||'step'}); // k: step | test | refer | warn
const CXR_ITEMS=CXR_SCHEMA.filter(x=>x.items).map(x=>({h:x.h,items:x.items,sides:x.sides}));
const CALCS={
curb65:{title:'CURB-65',sub:'Derajat keparahan pneumonia komunitas',cat:'Infeksi',kw:'curb curb65 cap pneumonia komunitas ureum bun keparahan rawat inap',
  fields:[
    {id:'c',type:'bool',label:'Konfusi baru (disorientasi orang, tempat, atau waktu)'},
    {id:'urea',type:'num',label:'Ureum / BUN',units:U.urea,hint:'Ambang >7 mmol/L (≈42 mg/dL ureum ≈19 mg/dL BUN)'},
    {id:'rr',type:'num',label:'Frekuensi napas',unit:'/menit'},
    {id:'sbp',type:'num',label:'Tekanan darah sistolik',unit:'mmHg'},
    {id:'dbp',type:'num',label:'Tekanan darah diastolik',unit:'mmHg'},
    {id:'age',type:'num',label:'Usia',unit:'tahun'}],
  example:{c:false,urea:[55,0],rr:32,sbp:118,dbp:64,age:71},
  exampleNote:'Laki-laki 71 tahun, demam dan batuk 3 hari, ureum 55 mg/dL, RR 32/menit, TD 118/64.',
  compute(v){
    const miss=['urea','rr','sbp','dbp','age'].filter(k=>!Number.isFinite(v[k]));
    if(miss.length===5&&!v.c) return null;
    const crit=[['Konfusi baru',v.c],[`Ureum >7 mmol/L (${fmt(v.urea)} mmol/L)`,v.urea>7],[`Napas ≥30/menit (${fmt(v.rr,0)})`,v.rr>=30],[`TD sistolik <90 atau diastolik ≤60 (${fmt(v.sbp,0)}/${fmt(v.dbp,0)})`,v.sbp<90||v.dbp<=60],[`Usia ≥65 tahun (${fmt(v.age,0)})`,v.age>=65]];
    const s=crit.filter(x=>x[1]).length, b=s<=1?0:s===2?1:2;
    const warn=[];
    if(miss.length) warn.push('Data belum lengkap: parameter kosong dihitung 0 poin.');
    if(v.sbp<90) warn.push('Hipotensi: skrining sepsis/syok septik (MAP target ≥65 mmHg), hitung NEWS2.');
    return {score:s,unit:'dari 5',label:['Risiko rendah','Risiko sedang','Risiko tinggi'][b],level:s<=1?'low':s===2?'moderate':s===3?'high':'critical',
      note:`Mortalitas 30 hari kelompok derivasi: ${['±1,5% (skor 0–1)','±9,2% (skor 2)','±22% (skor 3–5)'][b]}.`,
      met:crit.filter(x=>x[1]).map(x=>x[0]),warn,
      tree:{pre:[T('Konfirmasi pneumonia','Gejala + infiltrat baru pada foto toraks; nilai SpO2 (SpO2 <92% tetap alasan rawat inap).','test')],
        branches:[
          {k:'Skor 0–1',on:b===0,steps:[T('Pertimbangkan rawat jalan','Bila tidak hipoksemia, komorbid stabil, dapat minum obat oral, dan dukungan sosial memadai.'),T('Antibiotik oral sesuai pedoman','Kontrol klinis 48–72 jam.')]},
          {k:'Skor 2',on:b===1,steps:[T('Rawat inap singkat atau rawat jalan dengan pengawasan ketat','Antibiotik sesuai pedoman CAP rawat inap non-berat.')]},
          {k:'Skor 3–5',on:b===2,steps:[T('Rawat inap, CAP berat','Biakan darah dan dahak sebelum antibiotik tanpa menunda terapi.'),T('Nilai kebutuhan ICU','Skor 4–5 atau kriteria severe CAP ATS/IDSA (1 mayor atau ≥3 minor).','refer')]}],
        post:[T('Evaluasi 48–72 jam','Stabilitas klinis, hasil biakan, de-eskalasi; alihkan ke oral bila stabil.')]}};
  },
  refs:['Lim WS, van der Eerden MM, Laing R, dkk. Defining community acquired pneumonia severity on presentation to hospital. Thorax. 2003;58:377–82.','Metlay JP, Waterer GW, Long AC, dkk. Diagnosis and treatment of adults with community-acquired pneumonia. ATS/IDSA. Am J Respir Crit Care Med. 2019;200:e45–67.'],
  pitfalls:['ATS/IDSA 2019 lebih menyarankan PSI untuk keputusan rawat jalan/inap; CURB-65 tidak dipakai sendiri untuk menentukan ICU.','Tidak divalidasi untuk HAP/VAP, imunokompromais berat, atau pneumonia aspirasi.','Skor rendah tidak menyingkirkan hipoksemia, sepsis, atau efusi parapneumonik.','Satuan ureum lab Indonesia sering mg/dL; pilih satuan yang benar sebelum membaca skor.']},

wellsPe:{title:'Kriteria Wells (PE)',sub:'Probabilitas pra-uji emboli paru',cat:'Intervensi & Gawat Napas',kw:'wells pe emboli paru dvt d-dimer ctpa',
  fields:[
    {id:'unstable',type:'bool',label:'Syok atau hipotensi persisten (TD sistolik <90 mmHg)',hint:'Bila ya, jangan gunakan skor: jalur PE risiko tinggi.'},
    {type:'h',label:'Kriteria Wells'},
    {id:'dvt',type:'bool',label:'Tanda dan gejala klinis DVT',pts:3},
    {id:'alt',type:'bool',label:'PE adalah diagnosis paling mungkin',pts:3},
    {id:'hr',type:'num',label:'Laju nadi',unit:'/menit',hint:'>100/menit = 1,5 poin'},
    {id:'imm',type:'bool',label:'Imobilisasi ≥3 hari atau operasi dalam 4 minggu',pts:1.5},
    {id:'prev',type:'bool',label:'Riwayat DVT/PE',pts:1.5},
    {id:'hemo',type:'bool',label:'Hemoptisis',pts:1},
    {id:'ca',type:'bool',label:'Keganasan aktif (terapi ≤6 bulan atau paliatif)',pts:1},
    {id:'age',type:'num',label:'Usia (untuk ambang D-dimer)',unit:'tahun'}],
  example:{alt:true,hr:112,imm:true,age:63},
  exampleNote:'Perempuan 63 tahun, 10 hari pascaoperasi lutut, sesak mendadak, nadi 112/menit.',
  compute(v){
    const items=[['Tanda klinis DVT',v.dvt,3],['PE diagnosis paling mungkin',v.alt,3],[`Nadi >100/menit (${fmt(v.hr,0)})`,v.hr>100,1.5],['Imobilisasi/operasi',v.imm,1.5],['Riwayat DVT/PE',v.prev,1.5],['Hemoptisis',v.hemo,1],['Keganasan aktif',v.ca,1]];
    const s=items.reduce((a,x)=>a+(x[1]?x[2]:0),0);
    if(!s&&!v.unstable&&!Number.isFinite(v.hr)) return null;
    const dd=v.age>50?`${fmt(v.age*10,0)} µg/L FEU (usia × 10)`:'500 µg/L FEU';
    if(v.unstable) return {score:'–',unit:'',label:'PE risiko tinggi (tidak stabil)',level:'critical',met:['Syok/hipotensi persisten'],warn:['Skor Wells tidak berlaku pada pasien tidak stabil.'],
      tree:{pre:[],branches:[{k:'Tidak stabil',on:true,steps:[T('Ekokardiografi di sisi tempat tidur','Disfungsi ventrikel kanan mendukung PE bila CTPA tidak segera tersedia.','test'),T('CTPA segera bila stabil untuk dipindahkan'),T('Heparin UFH IV dan pertimbangkan reperfusi','Trombolisis sistemik bila PE terkonfirmasi atau sangat mungkin.','refer')]}],post:[]}};
    const likely=s>4, three=s<2?'low':s<=6?'moderate':'high';
    return {score:fmt(s),unit:'poin',label:likely?'PE mungkin (skor >4)':'PE tidak mungkin (skor ≤4)',level:likely?'high':three==='low'?'low':'moderate',
      note:`Tiga tingkat: ${s<2?'rendah (<2)':s<=6?'sedang (2–6)':'tinggi (>6)'}.`,met:items.filter(x=>x[1]).map(x=>`${x[0]} (+${fmt(x[2])})`),warn:[],
      tree:{pre:[T('Pastikan hemodinamik stabil','Bila syok/hipotensi persisten, langsung jalur PE risiko tinggi.','warn')],
        branches:[
          {k:'Skor ≤4',on:!likely,steps:[T('Bila gestalt klinis sangat rendah (<15%), terapkan PERC','PERC negatif: PE disingkirkan tanpa D-dimer.'),T('Periksa D-dimer',`Ambang ${dd}. Negatif: PE disingkirkan; positif: CTPA.`,'test')]},
          {k:'Skor >4',on:likely,steps:[T('CTPA langsung','V/Q scan bila kontras kontraindikasi.','test'),T('Antikoagulan empiris sambil menunggu','Bila risiko perdarahan rendah dan pencitraan tertunda.')]}],
        post:[T('PE terkonfirmasi: stratifikasi risiko ESC','sPESI, fungsi ventrikel kanan, troponin; lanjutkan di alat Emboli Paru.','refer')]}};
  },
  refs:['Wells PS, Anderson DR, Rodger M, dkk. Derivation of a simple clinical model to categorize patients probability of pulmonary embolism. Thromb Haemost. 2000;83:416–20.','Konstantinides SV, Meyer G, Becattini C, dkk. 2019 ESC Guidelines for acute pulmonary embolism. Eur Heart J. 2020;41:543–603.'],
  pitfalls:['Hanya untuk pasien stabil hemodinamik.','Item "PE diagnosis paling mungkin" subjektif dan paling memengaruhi skor.','Tidak divalidasi pada kehamilan; gunakan algoritma YEARS yang disesuaikan kehamilan.','D-dimer kurang berguna pada rawat inap lama, kanker aktif, pascaoperasi, dan kehamilan lanjut.']},

geneva:{title:'Skor Geneva Revisi',sub:'Probabilitas pra-uji PE tanpa item subjektif',cat:'Intervensi & Gawat Napas',kw:'geneva pe emboli paru revisi',
  fields:[
    {id:'age',type:'num',label:'Usia',unit:'tahun',hint:'>65 tahun = 1 poin'},
    {id:'prev',type:'bool',label:'Riwayat DVT/PE',pts:3},
    {id:'surg',type:'bool',label:'Operasi (anestesi umum) atau fraktur tungkai bawah ≤1 bulan',pts:2},
    {id:'ca',type:'bool',label:'Keganasan aktif (atau dinyatakan sembuh <1 tahun)',pts:2},
    {id:'pain',type:'bool',label:'Nyeri tungkai bawah unilateral',pts:3},
    {id:'hemo',type:'bool',label:'Hemoptisis',pts:2},
    {id:'hr',type:'num',label:'Laju nadi',unit:'/menit',hint:'75–94 = 3 poin; ≥95 = 5 poin'},
    {id:'palp',type:'bool',label:'Nyeri palpasi vena dalam tungkai + edema unilateral',pts:4}],
  example:{age:68,surg:true,pain:true,hr:98},
  exampleNote:'Laki-laki 68 tahun, 3 minggu pascaoperasi panggul, nyeri betis kanan, nadi 98/menit.',
  compute(v){
    const hrp=v.hr>=95?5:v.hr>=75?3:0;
    const items=[[`Usia >65 (${fmt(v.age,0)})`,v.age>65,1],['Riwayat DVT/PE',v.prev,3],['Operasi/fraktur ≤1 bulan',v.surg,2],['Keganasan aktif',v.ca,2],['Nyeri tungkai unilateral',v.pain,3],['Hemoptisis',v.hemo,2],[`Nadi ${fmt(v.hr,0)}/menit`,hrp>0,hrp],['Nyeri palpasi vena + edema unilateral',v.palp,4]];
    const s=items.reduce((a,x)=>a+(x[1]?x[2]:0),0);
    if(!s&&!Number.isFinite(v.age)&&!Number.isFinite(v.hr)) return null;
    const b=s<=3?0:s<=10?1:2;
    return {score:s,unit:'poin',label:['Probabilitas rendah','Probabilitas sedang','Probabilitas tinggi'][b],level:['low','moderate','high'][b],
      note:`Prevalensi PE pada studi validasi: ${['±8%','±28%','±74%'][b]}.`,met:items.filter(x=>x[1]).map(x=>`${x[0]} (+${x[2]})`),warn:[],
      tree:{pre:[T('Pastikan hemodinamik stabil','Syok/hipotensi persisten: jalur PE risiko tinggi tanpa skor.','warn')],
        branches:[{k:'Rendah/sedang (0–10)',on:b<2,steps:[T('D-dimer','Ambang disesuaikan usia bila >50 tahun (usia × 10 µg/L). Negatif: PE disingkirkan; positif: CTPA.','test')]},
          {k:'Tinggi (≥11)',on:b===2,steps:[T('CTPA langsung','D-dimer tidak dipakai untuk menyingkirkan.','test'),T('Antikoagulan empiris','Bila risiko perdarahan rendah dan pencitraan tertunda.')]}],
        post:[T('PE terkonfirmasi: stratifikasi risiko ESC','sPESI, ventrikel kanan, troponin.','refer')]}};
  },
  refs:['Le Gal G, Righini M, Roy PM, dkk. Prediction of pulmonary embolism in the emergency department: the revised Geneva score. Ann Intern Med. 2006;144:165–71.','Konstantinides SV dkk. 2019 ESC Guidelines for acute pulmonary embolism. Eur Heart J. 2020;41:543–603.'],
  pitfalls:['Hanya untuk pasien stabil.','Lebih objektif daripada Wells, tetapi tetap harus dikombinasikan dengan D-dimer atau pencitraan.']},

light:{title:'Kriteria Light',sub:'Eksudat vs transudat dan efusi komplikata',cat:'Intervensi & Gawat Napas',kw:'light efusi pleura eksudat transudat ldh protein empiem parapneumonik',
  fields:[
    {type:'h',label:'Kriteria Light'},
    {id:'pp',type:'num',label:'Protein cairan pleura',units:U.prot},
    {id:'sp',type:'num',label:'Protein serum',units:U.prot},
    {id:'pl',type:'num',label:'LDH cairan pleura',unit:'U/L'},
    {id:'sl',type:'num',label:'LDH serum',unit:'U/L'},
    {id:'uln',type:'num',label:'Batas atas normal LDH serum lab',unit:'U/L',hint:'Sesuai laboratorium setempat'},
    {type:'h',label:'Tambahan (opsional)'},
    {id:'sa',type:'num',label:'Albumin serum',units:U.prot},
    {id:'pa',type:'num',label:'Albumin cairan pleura',units:U.prot},
    {id:'glu',type:'num',label:'Glukosa cairan pleura',units:U.glu},
    {id:'ph',type:'num',label:'pH cairan pleura',unit:'',hint:'Ukur dengan analisator gas darah'},
    {id:'look',type:'seg',def:null,label:'Makroskopis',opts:[['jernih','Jernih'],['keruh','Keruh'],['pus','Pus']]}],
  example:{pp:[4.2,0],sp:[6.5,0],pl:520,sl:260,uln:250,glu:[45,0],ph:7.12,look:'keruh'},
  exampleNote:'Pneumonia hari ke-7, efusi kanan; hasil pungsi pleura terlampir.',
  compute(v){
    const r1=v.pp/v.sp, r2=v.pl/v.sl, r3=v.pl/v.uln;
    if(![r1,r2,r3].some(Number.isFinite)) return null;
    const crit=[[`Protein pleura/serum >0,5 (${fmt(r1,2)})`,r1>.5],[`LDH pleura/serum >0,6 (${fmt(r2,2)})`,r2>.6],[`LDH pleura >2/3 batas atas serum (${fmt(r3*100,0)}%)`,r3>2/3]];
    const exu=crit.some(x=>x[1]), comp=v.ph<7.2||v.glu<60||v.look==='pus';
    const warn=[]; const grad=v.sa-v.pa;
    if(exu&&grad>1.2) warn.push(`Gradien albumin serum−pleura ${fmt(grad,1)} g/dL (>1,2): curigai transudat yang salah klasifikasi (mis. gagal jantung dengan diuretik).`);
    const missing=[r1,r2,r3].filter(x=>!Number.isFinite(x)).length; if(missing) warn.push(`${missing} dari 3 kriteria belum dapat dihitung.`);
    const lv=comp?'high':exu?'moderate':'low';
    return {score:exu?'Eksudat':'Transudat',unit:'',label:comp?'Efusi parapneumonik komplikata / empiem':exu?'Memenuhi ≥1 kriteria Light':'Tidak memenuhi kriteria Light',level:lv,
      met:crit.filter(x=>x[1]).map(x=>x[0]).concat(v.ph<7.2?[`pH ${fmt(v.ph,2)} (<7,2)`]:[],v.glu<60?[`Glukosa ${fmt(v.glu,0)} mg/dL (<60)`]:[],v.look==='pus'?['Pus makroskopis']:[]),warn,
      tree:{pre:[T('Konfirmasi efusi dan lokasi pungsi','USG toraks untuk memandu pungsi di segitiga aman.','test')],
        branches:[{k:'Transudat',on:!exu,steps:[T('Cari penyebab sistemik','Gagal jantung, sirosis, sindrom nefrotik, hipoalbuminemia.'),T('Terapi penyakit dasar','Torakosentesis terapeutik bila sesak.')]},
          {k:'Eksudat',on:exu&&!comp,steps:[T('Lengkapi analisis','Hitung jenis sel, glukosa, pH, ADA, sitologi, Gram dan biakan, TCM bila curiga TB.','test'),T('Limfosit dominan dengan ADA tinggi','Curigai TB pleura; pertimbangkan biopsi pleura.')]},
          {k:'Komplikata/empiem',on:comp,steps:[T('Drainase dengan selang dada','pH <7,2, glukosa <60 mg/dL, pus, atau Gram/biakan positif.','refer'),T('Antibiotik sesuai pola kuman','Lihat Tutorial Selang Dada untuk teknik pemasangan.')]}],
        post:[T('Efusi eksudatif tak terdiagnosis','Setelah 2 kali sitologi negatif: biopsi pleura tertutup atau torakoskopi medis.','refer')]}};
  },
  refs:['Light RW, Macgregor MI, Luchsinger PC, Ball WC. Pleural effusions: the diagnostic separation of transudates and exudates. Ann Intern Med. 1972;77:507–13.','Roberts ME, Rahman NM, Maskell NA, dkk. British Thoracic Society guideline for pleural disease. Thorax. 2023;78(Suppl 3):s1–42.'],
  pitfalls:['Sensitivitas tinggi untuk eksudat, sehingga ±25% transudat pada gagal jantung dengan diuretik terklasifikasi eksudat.','Batas atas LDH berbeda tiap laboratorium.','pH harus diukur dengan analisator gas darah dari sampel anaerob, bukan kertas lakmus.']},

pfArds:{title:'P/F, S/F & derajat ARDS',sub:'Definisi global ARDS 2023 + volume tidal',cat:'Intervensi & Gawat Napas',kw:'pf p/f s/f sf pao2 fio2 horowitz ards berlin global ventilator pbw volume tidal peep',
  fields:[
    {id:'sup',type:'seg',label:'Status dukungan napas',opts:[['int','Intubasi'],['ni','Non-intubasi: HFNO ≥30 L/menit atau NIV/CPAP PEEP ≥5'],['oth','Oksigen konvensional / sumber daya terbatas']]},
    {id:'pao2',type:'num',label:'PaO2',units:U.mmhg},
    {id:'spo2',type:'num',label:'SpO2',unit:'%',hint:'S/F hanya valid bila SpO2 ≤97%'},
    {id:'fio2',type:'num',label:'FiO2',units:U.fio2,min:.21,max:1},
    {id:'peep',type:'num',label:'PEEP',units:U.peep},
    {type:'h',label:'Kriteria definisi'},
    {id:'onset',type:'bool',label:'Awitan akut ≤1 minggu sejak faktor risiko atau gejala baru'},
    {id:'bil',type:'bool',label:'Opasitas bilateral (foto toraks, CT, atau USG paru)'},
    {id:'nc',type:'bool',label:'Tidak terutama disebabkan edema kardiogenik/kelebihan cairan/atelektasis'},
    {type:'h',label:'Volume tidal protektif'},
    {id:'ht',type:'num',label:'Tinggi badan',units:U.len},
    {id:'sex',type:'seg',label:'Jenis kelamin',opts:[['m','Laki-laki'],['f','Perempuan']]}],
  example:{sup:'int',pao2:[68,0],spo2:93,fio2:[60,0],peep:[10,0],onset:true,bil:true,nc:true,ht:[170,0],sex:'m'},
  exampleNote:'Pneumonia berat hari ke-3, terintubasi, PEEP 10, FiO2 60%, PaO2 68 mmHg.',
  compute(v){
    const pf=v.pao2/v.fio2, sfOk=v.spo2<=97, sf=v.spo2/v.fio2;
    if(!Number.isFinite(pf)&&!Number.isFinite(sf)) return null;
    const warn=[];
    if(v.fio2<.21||v.fio2>1) warn.push('FiO2 di luar 21–100%: periksa satuan.');
    if(Number.isFinite(sf)&&!sfOk) warn.push('SpO2 >97%: rasio S/F tidak valid, gunakan P/F.');
    const hyp=pf<=300||(sfOk&&sf<=315);
    const supOk=v.sup==='oth'||(v.sup==='int'&&v.peep>=5)||v.sup==='ni';
    if(v.sup==='int'&&!(v.peep>=5)) warn.push('Pasien intubasi: syarat PEEP ≥5 cmH2O belum terisi/terpenuhi.');
    const def=v.onset&&v.bil&&v.nc;
    const ards=hyp&&def&&supOk;
    let sev=null;
    if(ards&&v.sup==='int'){ const P=Number.isFinite(pf)?pf:null, S=sfOk?sf:null;
      sev=P!=null?(P<=100?3:P<=200?2:1):(S<=148?3:S<=235?2:1); }
    const pbw=Number.isFinite(v.ht)?(v.sex==='f'?45.5:50)+.91*(v.ht-152.4):NaN;
    const vt=Number.isFinite(pbw)&&pbw>0?`PBW ${fmt(pbw,1)} kg: VT 6 mL/kg = ${fmt(pbw*6,0)} mL (rentang 4–8 mL/kg: ${fmt(pbw*4,0)}–${fmt(pbw*8,0)} mL).`:'';
    const label=ards?(v.sup==='int'?['','ARDS ringan','ARDS sedang','ARDS berat'][sev]:v.sup==='ni'?'ARDS non-intubasi (tanpa derajat)':'ARDS (definisi sumber daya terbatas)'):hyp?(def?'Hipoksemia, kriteria dukungan napas belum terpenuhi':'Hipoksemia, kriteria definisi ARDS belum lengkap'):'Tidak memenuhi ambang hipoksemia ARDS';
    const level=ards?(sev===3?'critical':sev===2||v.sup!=='int'?'high':'moderate'):hyp?'moderate':'low';
    const met=[]; if(Number.isFinite(pf)) met.push(`P/F ${fmt(pf,0)} mmHg${pf<=300?' (≤300)':''}`); if(Number.isFinite(sf)&&sfOk) met.push(`S/F ${fmt(sf,0)}${sf<=315?' (≤315)':''}`);
    if(v.onset) met.push('Awitan ≤1 minggu'); if(v.bil) met.push('Opasitas bilateral'); if(v.nc) met.push('Bukan terutama kardiogenik');
    if(Number.isFinite(pf)&&pf<150) warn.push('P/F <150: pertimbangkan posisi telungkup ≥12–16 jam/hari.');
    return {score:Number.isFinite(pf)?fmt(pf,0):fmt(sf,0),unit:Number.isFinite(pf)?'P/F mmHg':'S/F',label,level,note:vt,met,warn,
      tree:{pre:[T('Tangani penyebab dan nilai ulang','Sepsis, pneumonia, aspirasi; foto toraks/USG paru; ekokardiografi bila ragu kardiogenik.','test')],
        branches:[
          {k:'Non-intubasi',on:ards&&v.sup!=='int',steps:[T('HFNO/NIV dengan pemantauan ketat','Hitung ROX berkala; jangan menunda intubasi bila memburuk.','warn')]},
          {k:'Ringan (P/F 201–300)',on:sev===1,steps:[T('Ventilasi protektif paru','VT 4–8 mL/kg PBW, Pplat <30 cmH2O, SpO2 88–95%, pH 7,30–7,45.'),T('Manajemen cairan konservatif')]},
          {k:'Sedang (P/F 101–200)',on:sev===2,steps:[T('Ventilasi protektif + PEEP lebih tinggi','Tanpa manuver rekrutmen berkepanjangan.'),T('Kortikosteroid (conditional)','Mis. deksametason 20 mg/hari 5 hari lalu 10 mg/hari 5 hari.'),T('Telungkup bila P/F <150','≥12–16 jam/hari.')]},
          {k:'Berat (P/F ≤100)',on:sev===3,steps:[T('Posisi telungkup ≥12–16 jam/hari'),T('NMBA fase dini (conditional)'),T('Rujuk pusat VV-ECMO bila refrakter','Kriteria EOLIA.','refer')]}],
        post:[T('Weaning bila memenuhi kriteria','Hemodinamik stabil, PEEP <8, P/F >200, FiO2 <40%.')]}};
  },
  refs:['Matthay MA, Arabi Y, Arroliga AC, dkk. A new global definition of acute respiratory distress syndrome. Am J Respir Crit Care Med. 2024;209:37–47.','Qadir N, Sahetya S, Munshi L, dkk. An update on management of adult patients with ARDS: an official ATS clinical practice guideline. Am J Respir Crit Care Med. 2024;209:24–36.','ARDS Network. Ventilation with lower tidal volumes as compared with traditional tidal volumes. N Engl J Med. 2000;342:1301–8.'],
  pitfalls:['P/F dipengaruhi PEEP dan FiO2; nilai pada PEEP ≥5 cmH2O.','S/F hanya valid bila SpO2 ≤97%.','Pasien non-intubasi tidak dibagi derajat keparahan pada definisi global.','Di layanan sumber daya terbatas, syarat PEEP dan alat bantu napas tidak diwajibkan.']},

rox:{title:'Indeks ROX',sub:'Prediksi keberhasilan HFNC',cat:'Intervensi & Gawat Napas',kw:'rox hfnc kaht high flow intubasi',
  fields:[
    {id:'spo2',type:'num',label:'SpO2',unit:'%'},
    {id:'fio2',type:'num',label:'FiO2',units:U.fio2},
    {id:'rr',type:'num',label:'Frekuensi napas',unit:'/menit'},
    {id:'h',type:'seg',label:'Waktu sejak mulai HFNC',opts:[['2','2 jam'],['6','6 jam'],['12','12 jam']]}],
  example:{spo2:92,fio2:[60,0],rr:32,h:'6'},
  exampleNote:'Pneumonia COVID-19 dengan HFNC 50 L/menit, jam ke-6.',
  compute(v){
    const r=(v.spo2/(v.fio2*100))*100/v.rr; if(!Number.isFinite(r)) return null;
    const cut={2:2.85,6:3.47,12:3.85}[v.h||'2'];
    const b=r>=4.88?0:r>=cut?1:2;
    return {score:fmt(r,2),unit:'ROX',label:['Risiko intubasi rendah','Zona antara, evaluasi ketat','Risiko gagal HFNC tinggi'][b],level:['low','moderate','high'][b],
      note:`Ambang jam ke-${v.h||2}: risiko tinggi <${fmt(cut,2)}, risiko rendah ≥4,88.`,met:[`SpO2/FiO2 ${fmt(v.spo2/v.fio2,0)}`,`RR ${fmt(v.rr,0)}/menit`],warn:v.spo2>97?['SpO2 >97% membuat ROX kurang sensitif; titrasi FiO2 dulu.']:[],
      tree:{pre:[T('Pastikan HFNC adekuat','Aliran ≥30–60 L/menit, suhu 31–37 °C, FiO2 dititrasi ke target SpO2.')],
        branches:[{k:'≥4,88',on:b===0,steps:[T('Lanjutkan HFNC','Ulang ROX pada jam 2, 6, 12.')]},
          {k:'Zona antara',on:b===1,steps:[T('Evaluasi ketat tiap 1–2 jam','Nilai kerja napas, AGD, dan tren ROX.'),T('Siapkan intubasi','Bila tren menurun atau klinis memburuk.','warn')]},
          {k:'Di bawah ambang',on:b===2,steps:[T('Pertimbangkan intubasi','Jangan tunda intubasi bila klinis memburuk.','refer')]}],post:[]}};
  },
  refs:['Roca O, Caralt B, Messika J, dkk. An index combining respiratory rate and oxygenation to predict outcome of nasal high-flow therapy. Am J Respir Crit Care Med. 2019;199:1368–76.'],
  pitfalls:['Divalidasi pada pneumonia dengan HFNC; tidak untuk gagal napas hiperkapnik PPOK.','Gunakan nilai stabil, bukan saat pasien batuk atau bergerak.']},

aaGrad:{title:'Gradien A-a O2',sub:'PAO2, gradien, dan mekanisme hipoksemia',cat:'Intervensi & Gawat Napas',kw:'aa a-a aado2 gradien alveolar arterial pao2 pao2 hipoksemia pirau hipoventilasi',
  fields:[
    {id:'fio2',type:'num',label:'FiO2',units:U.fio2},
    {id:'pao2',type:'num',label:'PaO2',units:U.mmhg},
    {id:'paco2',type:'num',label:'PaCO2',units:U.mmhg},
    {id:'age',type:'num',label:'Usia',unit:'tahun'},
    {id:'patm',type:'num',label:'Tekanan atmosfer (opsional)',unit:'mmHg',hint:'Kosongkan untuk 760 mmHg (permukaan laut)'}],
  example:{fio2:[21,0],pao2:[57,0],paco2:[60,0],age:56},
  exampleNote:'Laki-laki 56 tahun perokok, sesak 3 hari, AGD udara ruangan pH 7,31, PaCO2 60, PaO2 57 (contoh Panduan OSCE).',
  compute(v){
    const pb=Number.isFinite(v.patm)?v.patm:760, PA=v.fio2*(pb-47)-v.paco2/.8, g=PA-v.pao2;
    if(!Number.isFinite(g)) return null;
    const nl=Number.isFinite(v.age)?v.age/4+4:NaN, high=Number.isFinite(nl)?g>nl:g>15;
    return {score:fmt(g,1),unit:'mmHg',label:high?'Gradien meningkat':'Gradien normal',level:high?'moderate':'low',
      note:`PAO2 ${fmt(PA,1)} mmHg; gradien normal sesuai usia ${Number.isFinite(nl)?fmt(nl,1):'(isi usia)'} mmHg.`,
      met:[`PAO2 = FiO2 × (${pb} − 47) − PaCO2/0,8`,v.pao2<60?`Hipoksemia: PaO2 ${fmt(v.pao2,0)} mmHg`:null].filter(Boolean),warn:v.fio2>.5?['Pada FiO2 tinggi gradien membesar secara fisiologis; tafsirkan hati-hati.']:[],
      tree:{pre:[T('Ada hipoksemia?','PaO2 <60 mmHg atau SpO2 rendah.','test')],
        branches:[{k:'Gradien normal',on:!high,steps:[T('Hipoventilasi atau FiO2 inspirasi rendah','PaCO2 tinggi: depresi napas, neuromuskular, obesitas, PPOK berat; atau ketinggian.')]},
          {k:'Gradien meningkat',on:high,steps:[T('ketidakseimbangan V/Q, pirau, atau gangguan difusi','Pneumonia, edema, emboli paru, ARDS, PPOK.'),T('Uji respons oksigen','Membaik dengan O2: ketidakseimbangan V/Q atau difusi; refrakter: pirau.','test')]}],post:[]}};
  },
  refs:['Panduan OSCE & CBD Integrasi Pulmonologi. Station 1: contoh perhitungan AaDO2.','West JB, Luks AM. West’s respiratory physiology: the essentials. 11th ed. Philadelphia: Wolters Kluwer; 2021.'],
  pitfalls:['Gradien normal naik dengan usia dan FiO2.','Rumus memakai RQ 0,8 dan tekanan uap air 47 mmHg; sesuaikan tekanan atmosfer di dataran tinggi.']},

news2:{title:'NEWS2',sub:'Skor peringatan dini perburukan klinis',cat:'Infeksi',kw:'news news2 early warning sepsis perburukan vital',
  fields:[
    {id:'sc',type:'seg',label:'Skala SpO2',opts:[['1','Skala 1'],['2','Skala 2 (hiperkapnik, target 88–92%)']]},
    {id:'rr',type:'num',label:'Frekuensi napas',unit:'/menit'},
    {id:'spo2',type:'num',label:'SpO2',unit:'%'},
    {id:'o2',type:'seg',label:'Oksigen tambahan',opts:[['air','Udara ruangan'],['o2','Oksigen']]},
    {id:'sbp',type:'num',label:'TD sistolik',unit:'mmHg'},
    {id:'hr',type:'num',label:'Laju nadi',unit:'/menit'},
    {id:'avpu',type:'seg',label:'Kesadaran',opts:[['a','Alert'],['cvpu','Konfusi baru / V / P / U']]},
    {id:'t',type:'num',label:'Suhu',units:U.temp}],
  example:{sc:'1',rr:24,spo2:93,o2:'o2',sbp:98,hr:112,avpu:'a',t:[38.6,0]},
  exampleNote:'Pneumonia rawat inap hari ke-2, mendapat O2 nasal 3 L/menit.',
  compute(v){
    const p=[],add=(n,pt,val)=>{p.push([n,pt,val]);};
    if(Number.isFinite(v.rr)) add('Napas',v.rr<=8?3:v.rr<=11?1:v.rr<=20?0:v.rr<=24?2:3,`${v.rr}/menit`);
    if(Number.isFinite(v.spo2)){ const s=v.spo2,o=v.o2==='o2';
      const pt=v.sc==='2'?(s<=83?3:s<=85?2:s<=87?1:s<=92?0:!o?0:s<=94?1:s<=96?2:3):(s<=91?3:s<=93?2:s<=95?1:0);
      add(`SpO2 skala ${v.sc||1}`,pt,`${s}%`);}
    add('Oksigen',v.o2==='o2'?2:0,v.o2==='o2'?'ya':'udara');
    if(Number.isFinite(v.sbp)) add('TD sistolik',v.sbp<=90?3:v.sbp<=100?2:v.sbp<=110?1:v.sbp<=219?0:3,`${v.sbp} mmHg`);
    if(Number.isFinite(v.hr)) add('Nadi',v.hr<=40?3:v.hr<=50?1:v.hr<=90?0:v.hr<=110?1:v.hr<=130?2:3,`${v.hr}/menit`);
    add('Kesadaran',v.avpu==='cvpu'?3:0,v.avpu==='cvpu'?'CVPU':'Alert');
    if(Number.isFinite(v.t)) add('Suhu',v.t<=35?3:v.t<=36?1:v.t<=38?0:v.t<=39?1:2,`${fmt(v.t,1)} °C`);
    if(p.length<=2&&!Number.isFinite(v.rr)) return null;
    const s=p.reduce((a,x)=>a+x[1],0), red=p.some(x=>x[1]===3);
    const b=s>=7?3:s>=5?2:red?1:0;
    const warn=p.length<7?['Belum semua 7 parameter terisi.']:[];
    if(v.sc==='2') warn.push('Skala 2 hanya untuk gagal napas hiperkapnik terkonfirmasi atas keputusan dokter.');
    if(s>=5) warn.push('NEWS2 ≥5: lakukan skrining sepsis.');
    return {score:s,unit:'poin',label:['Risiko klinis rendah','Rendah-sedang (ada skor 3 tunggal)','Risiko klinis sedang','Risiko klinis tinggi'][b],level:['low','moderate','high','critical'][b],
      met:p.filter(x=>x[1]>0).map(x=>`${x[0]} ${x[2]} (+${x[1]})`),warn,
      tree:{pre:[],branches:[
        {k:'0–4',on:b===0,steps:[T('Pemantauan','Skor 0: minimal tiap 12 jam; 1–4: minimal tiap 4–6 jam, perawat menilai perlu eskalasi.')]},
        {k:'Skor 3 tunggal',on:b===1,steps:[T('Pemantauan minimal tiap jam'),T('Tinjauan segera oleh dokter jaga','Tentukan penyebab dan rencana.','refer')]},
        {k:'5–6',on:b===2,steps:[T('Pemantauan minimal tiap jam'),T('Respons segera dokter kompeten','Nilai pasien akut; pertimbangkan sepsis dan tingkat perawatan.','refer')]},
        {k:'≥7',on:b===3,steps:[T('Pemantauan kontinu'),T('Respons darurat tim kritis','Pertimbangkan transfer HCU/ICU.','refer')]}],post:[]}};
  },
  refs:['Royal College of Physicians. National Early Warning Score (NEWS) 2: standardising the assessment of acute-illness severity in the NHS. London: RCP; 2017.'],
  pitfalls:['Tidak untuk anak di bawah 16 tahun dan kehamilan.','Skala 2 tidak boleh dipakai rutin pada semua PPOK.','Skor rendah tidak mengalahkan kekhawatiran klinis.']},

dic:{title:'Skor ISTH Overt DIC',sub:'Diagnosis DIC pada sepsis',cat:'Infeksi',kw:'dic isth koagulopati sepsis trombosit d-dimer fibrinogen pt',
  fields:[
    {id:'under',type:'bool',label:'Ada penyakit dasar yang berhubungan dengan DIC (sepsis, keganasan, trauma, dll.)'},
    {id:'plt',type:'num',label:'Trombosit',units:U.plt},
    {id:'dd',type:'seg',label:'D-dimer / FDP',opts:[['0','Tidak meningkat'],['2','Meningkat sedang'],['3','Meningkat tinggi']]},
    {id:'pt',type:'num',label:'Pemanjangan PT',unit:'detik',hint:'Selisih PT pasien terhadap kontrol'},
    {id:'fib',type:'num',label:'Fibrinogen',units:U.fib}],
  example:{under:true,plt:[42,0],dd:'3',pt:4,fib:[1.6,0]},
  exampleNote:'Sepsis TB milier, perdarahan bekas pungsi, trombosit 42.000/µL.',
  compute(v){
    const pp=!Number.isFinite(v.plt)?0:v.plt>100?0:v.plt>=50?1:2, dp=+(v.dd||0), tp=!Number.isFinite(v.pt)?0:v.pt<3?0:v.pt<=6?1:2, fp=v.fib<=1?1:0;
    if(!Number.isFinite(v.plt)&&!Number.isFinite(v.pt)&&!Number.isFinite(v.fib)&&!dp) return null;
    const s=pp+dp+tp+fp, overt=s>=5;
    const warn=[]; if(!v.under) warn.push('Algoritma ISTH hanya dipakai bila ada penyakit dasar yang berhubungan dengan DIC.');
    return {score:s,unit:'dari 8',label:overt?'Overt DIC':'Belum overt DIC',level:overt?'critical':s>=3?'moderate':'low',
      met:[[`Trombosit ${fmt(v.plt,0)} ×10³/µL`,pp],['D-dimer/FDP',dp],[`PT +${fmt(v.pt,1)} detik`,tp],[`Fibrinogen ${fmt(v.fib,2)} g/L`,fp]].filter(x=>x[1]>0).map(x=>`${x[0]} (+${x[1]})`),warn,
      tree:{pre:[T('Terapi penyebab dasar','Kontrol sumber infeksi, antibiotik/OAT, resusitasi sepsis.')],
        branches:[{k:'Skor ≥5',on:overt,steps:[T('Transfusi berbasis perdarahan','Trombosit bila berdarah dan <50.000/µL (tanpa perdarahan <10.000–20.000 atau sebelum tindakan); FFP 10–15 mL/kg bila PT/aPTT >1,5×; kriopresipitat bila fibrinogen <1–1,5 g/L.'),T('Profilaksis DVT pada DIC tanpa perdarahan','Hindari antifibrinolitik rutin.','warn'),T('Ulang skor tiap 6–24 jam','DIC bersifat dinamis.','test')]},
          {k:'Skor <5',on:!overt,steps:[T('Ulang skor tiap 6–24 jam','Tren menurunnya trombosit dan naiknya D-dimer bermakna.','test')]}],post:[]}};
  },
  refs:['Taylor FB Jr, Toh CH, Hoots WK, Wada H, Levi M. Towards definition, clinical and laboratory criteria, and a scoring system for DIC. Thromb Haemost. 2001;86:1327–30.','Panduan OSCE & CBD Integrasi Pulmonologi. Station 2: sepsis TB sampai DIC.'],
  pitfalls:['Ambang D-dimer "sedang" dan "tinggi" bergantung laboratorium.','Penyakit hati berat dapat meniru pola DIC.']},

goldAbe:{title:'GOLD PPOK: derajat & grup ABE',sub:'Spirometri, gejala, eksaserbasi, terapi awal',cat:'Penyakit Saluran Napas Kecil',kw:'gold ppok copd abe mmrc cat eosinofil laba lama ics',
  fields:[
    {id:'ratio',type:'num',label:'VEP1/KVP pasca-bronkodilator',units:U.ratio},
    {id:'fev',type:'num',label:'VEP1 % prediksi',unit:'%'},
    {id:'mmrc',type:'seg',def:null,label:'Skala sesak mMRC',opts:[['0','0'],['1','1'],['2','2'],['3','3'],['4','4']]},
    {id:'cat',type:'num',label:'Skor CAT',unit:'0–40'},
    {id:'mod',type:'num',label:'Eksaserbasi sedang 12 bulan terakhir',unit:'kali'},
    {id:'hosp',type:'num',label:'Eksaserbasi rawat inap 12 bulan terakhir',unit:'kali'},
    {id:'eos',type:'num',label:'Eosinofil darah',unit:'sel/µL'}],
  example:{ratio:[0.58,0],fev:46,mmrc:'2',cat:18,mod:2,hosp:0,eos:340},
  exampleNote:'Pekerja tambang 58 tahun, sesak progresif, 2 eksaserbasi rawat jalan setahun terakhir.',
  compute(v){
    if(!Number.isFinite(v.ratio)&&!Number.isFinite(v.cat)&&v.mmrc==null) return null;
    const obs=v.ratio<.7, g=v.fev>=80?1:v.fev>=50?2:v.fev>=30?3:Number.isFinite(v.fev)?4:null;
    const E=(v.mod>=1)||(v.hosp>=1), sym=(+v.mmrc>=2)||(v.cat>=10), grp=E?'E':sym?'B':'A';
    const warn=[]; if(Number.isFinite(v.ratio)&&!obs) warn.push('VEP1/KVP ≥0,70: diagnosis PPOK belum terkonfirmasi secara spirometri.');
    const ics=grp==='E'&&v.eos>=300;
    return {score:grp,unit:g?`GOLD ${g}`:'',label:`Grup ${grp}${g?`, obstruksi GOLD ${g}`:''}`,level:grp==='A'?'low':grp==='B'?'moderate':g===4?'critical':'high',
      met:[obs?`VEP1/KVP ${fmt(v.ratio,2)} (<0,70)`:null,g?`VEP1 ${fmt(v.fev,0)}% prediksi`:null,sym?`Gejala tinggi (mMRC ${v.mmrc??'–'}, CAT ${fmt(v.cat,0)})`:null,E?`Eksaserbasi: ${fmt(v.mod,0)} sedang, ${fmt(v.hosp,0)} rawat inap`:null,v.eos>=300?`Eosinofil ${fmt(v.eos,0)}/µL (≥300)`:null].filter(Boolean),warn,
      tree:{pre:[T('Konfirmasi spirometri pasca-BD','VEP1/KVP <0,70; singkirkan TB, bronkiektasis, pneumokoniosis, keganasan dengan foto toraks.','test')],
        branches:[{k:'Grup A',on:grp==='A',steps:[T('LAMA','Mis. tiotropium; bronkodilator kerja singkat bila LAMA tidak tersedia.')]},
          {k:'Grup B',on:grp==='B',steps:[T('LABA + LAMA','Mis. indakaterol/glikopironium, tiotropium/olodaterol, umeklidinium/vilanterol.')]},
          {k:'Grup E',on:grp==='E',steps:[T('LABA + LAMA'),T(ics?'Tambahkan ICS (terapi tripel)':'Pertimbangkan ICS bila eosinofil ≥300/µL',ics?'Eosinofil ≥300/µL.':'ICS tidak rutin pada eosinofil rendah.')]}],
        post:[T('Untuk semua grup','UBM, vaksinasi (influenza, pneumokokus, COVID-19, RSV, Tdap, zoster), rehabilitasi paru, teknik inhaler, pelega SABA bila perlu; nilai LTOT bila hipoksemia kronik berat.')]}};
  },
  refs:['Global Initiative for Chronic Obstructive Lung Disease. Global strategy for the diagnosis, management, and prevention of COPD: 2027 report.','Panduan OSCE & CBD Integrasi Pulmonologi. Station 4: PPOK etiotipe P.'],
  pitfalls:['Rasio tetap 0,70 dapat overdiagnosis pada lansia; pertimbangkan LLN.','Grup E sejak GOLD 2026: minimal satu eksaserbasi sedang atau berat dalam setahun, bukan derajat GOLD 1–4.','ICS tidak untuk grup A/B dan kurang bermanfaat bila eosinofil <100/µL.']},

stopBang:{title:'STOP-BANG',sub:'Skrining obstructive sleep apnea',cat:'Penyakit Saluran Napas Kecil',kw:'stop bang stopbang osa sleep apnea mendengkur preoperatif',
  fields:[
    {type:'h',label:'STOP'},
    {id:'s',type:'bool',label:'Snoring: mendengkur keras'},{id:'t',type:'bool',label:'Tired: sering lelah/mengantuk siang hari'},
    {id:'o',type:'bool',label:'Observed: henti napas saat tidur disaksikan orang lain'},{id:'p',type:'bool',label:'Pressure: hipertensi (diobati atau tidak)'},
    {type:'h',label:'BANG'},
    {id:'b',type:'bool',label:'BMI >35 kg/m²'},{id:'a',type:'bool',label:'Age: usia >50 tahun'},
    {id:'n',type:'bool',label:'Neck: lingkar leher >40 cm'},{id:'g',type:'bool',label:'Gender: laki-laki'}],
  example:{s:true,o:true,p:true,a:true,g:true},
  exampleNote:'Laki-laki 56 tahun, hipertensi, istri melihat henti napas saat tidur; rencana kolesistektomi.',
  compute(v){
    const k=['s','t','o','p','b','a','n','g'], n=['Mendengkur','Lelah siang hari','Henti napas disaksikan','Hipertensi','BMI >35','Usia >50','Leher >40 cm','Laki-laki'];
    const s=k.filter(x=>v[x]).length; if(!s) return null;
    const stop=['s','t','o','p'].filter(x=>v[x]).length, hi=s>=5||(stop>=2&&(v.g||v.b||v.n));
    const b=hi?2:s>=3?1:0;
    return {score:s,unit:'dari 8',label:['Risiko OSA rendah','Risiko OSA sedang','Risiko OSA tinggi'][b],level:['low','moderate','high'][b],met:k.map((x,i)=>v[x]?n[i]:null).filter(Boolean),warn:[],
      tree:{pre:[],branches:[{k:'0–2',on:b===0,steps:[T('OSA kecil kemungkinannya','Tetap evaluasi bila gejala kuat.')]},
        {k:'3–4',on:b===1,steps:[T('Pertimbangkan uji tidur','Bila gejala mengganggu atau komorbid kardiovaskular.','test')]},
        {k:'≥5 atau STOP ≥2 + laki-laki/BMI >35/leher >40',on:b===2,steps:[T('Polisomnografi atau HSAT','Rujuk klinik tidur.','refer'),T('Perioperatif','Informasikan anestesi, batasi opioid/sedatif, CPAP bila sudah terdiagnosis.','warn')]}],post:[]}};
  },
  refs:['Chung F, Abdullah HR, Liao P. STOP-Bang questionnaire: a practical approach to screen for obstructive sleep apnea. Chest. 2016;149:631–8.'],
  pitfalls:['Alat skrining dengan sensitivitas tinggi dan spesifisitas rendah, bukan diagnosis.','Lingkar leher diukur setinggi kartilago tiroid.']}
};
// ================= MODUL TERPADU: satu isian, modul terkait terbuka otomatis =================
// Setiap modul: {p:prefiks id, intake, mods:[[id,judul,isi]], calc, tabs, hide, init, refs, note}
const HUBS={}, hubEl=id=>document.getElementById(id), liHtml=a=>`<ul>${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
const abbr=(id,en,s)=>`${id} (<i>${en}</i>, ${s})`;
// baris tab umum; p = awalan id panel
const tabsHtml=(p,mods)=>`<div class="hub-tabs" role="tablist" aria-label="Bagian modul">${mods.map(([id,t],i)=>`<button type="button" role="tab" class="seg-btn" id="${p}T_${id}" aria-controls="${p}S_${id}" aria-selected="${!i}" tabindex="${i?-1:0}" onclick="window._hubPick=1;tabShow('${p}','${id}',1)">${t}<span class="hub-dot" id="${p}B_${id}" hidden> · relevan</span></button>`).join('')}</div>${mods.map(([id,t,b],i)=>`<section role="tabpanel" class="pathway-block tbi-sec" id="${p}S_${id}" aria-labelledby="${p}T_${id}"${i?' hidden':''}>${b}</section>`).join('')}`;
function hubHtml(key){
  const h=HUBS[key], p=h.p, mods=h.mods('hubRun');
  const box=`<aside class="hub-res" aria-label="Hasil"><div id="${p}Err"></div><div class="score-total" id="${p}Box" aria-live="polite"></div>${dxCard(p+'Dx').replace('Resume Diagnosis Klinis',h.dxT||'Resume Diagnosis Klinis')}<div class="pathway-block" id="${p}Plan" aria-live="polite"></div></aside>`;
  const body=!mods.length?'':h.tabs?tabsHtml(p,mods)
    :`<h3 class="tn-ch tbi-h">Modul terkait</h3><p class="tn-note">Modul yang relevan terbuka otomatis dan memakai data di atas.</p>${mods.map(([id,t,b])=>secHtml(p,id,t,b)).join('')}`;
  return `<div class="hub2"><div class="hub-in">${h.intake('hubRun')}</div>${box}</div>`+body+(h.note?`<div class="disclaimer">${h.note}</div>`:'')+refLine(h.refs);
}
function tabShow(p,id,focus){
  document.querySelectorAll(`[role=tab][id^="${p}T_"]`).forEach(b=>{ const on=b.id===`${p}T_${id}`; b.setAttribute('aria-selected',on); b.tabIndex=on?0:-1; hubEl(b.getAttribute('aria-controls')).hidden=!on; if(on&&focus) b.focus(); });
}
function hubSync(h,rel){
  if(!h.tabs) return secSync(h.p,rel);
  Object.entries(rel).forEach(([id,on])=>{ hubEl(h.p+'B_'+id).hidden=!on; });
  const first=Object.keys(rel).find(k=>rel[k]); if(first&&!window._hubPick) tabShow(h.p,first); // tab pilihan pengguna tidak ditimpa
}
function hubInit(key){
  const h=HUBS[key]; window._hub=key; window['_'+h.p+'Open']=''; window._hubPick=0;
  (h.hide||[]).forEach(id=>{ const e=hubEl(id); (e.type==='checkbox'?e.closest('label'):e.parentElement).hidden=true; });
  if(h.init) h.init(); hubRun();
}
function hubRun(){
  const h=HUBS[window._hub]; if(!h||!hubEl(h.p+'Dx')) return;
  const errs=[], p=h.p, r=h.calc({
    n:(id,a,b,l)=>{const r=vNum(id,a,b,l); if(r.err) errs.push(r.err); return r.v===null?NaN:r.v;}, s:id=>vSel(id,''), c:vChk,
    put:(id,v)=>{hubEl(id).value=typeof v==='number'?(Number.isFinite(v)?+v.toFixed(3):''):v;}, tick:(id,v)=>{hubEl(id).checked=!!v;}, show:(id,on)=>{hubEl(id).hidden=!on;}});
  hubEl(p+'Err').innerHTML=errBox(errs); hubEl(p+'Box').innerHTML=r.box; hubEl(p+'Dx').value=r.dx;
  hubEl(p+'Plan').innerHTML=`<h4>Rencana sesuai kondisi</h4>${r.plan&&r.plan.length?liHtml(r.plan):'<p>Isi data untuk menampilkan rencana.</p>'}${r.warn&&r.warn.length?`<div class="calc-warn">${liHtml(r.warn)}</div>`:''}`;
  Object.entries(r.out||{}).forEach(([id,x])=>{hubEl(id).innerHTML=x;});
  if(h.after) h.after(r);
  hubSync(h,r.open);
}
// widget lama di dalam modul memakai fungsinya sendiri; perubahan apa pun juga menghitung ulang modul
hubEl('toolContainer').addEventListener('input',e=>{ if(HUBS[window._hub]&&!/^hubRun/.test(e.target.getAttribute('oninput')||e.target.getAttribute('onchange')||'')) hubRun(); });
hubEl('toolContainer').addEventListener('keydown',e=>{ const t=e.target.closest('.hub-tabs [role=tab]'); if(!t||!/^Arrow(Left|Right)$/.test(e.key)) return; const a=[...t.parentElement.children], n=a[(a.indexOf(t)+(e.key==='ArrowRight'?1:-1)+a.length)%a.length]; n.click(); });
// ---------- skor dan kalkulator lama sebagai bagian modul ----------
const scEmbed=(p,id,skip=[])=>SCORES[id].fields.filter(x=>!skip.includes(x.id)).map(x=>x.type==='checkbox'?chkField(`${p}_${x.id}`,`${x.label} (+${x.points})`,'hubRun'):selField(`${p}_${x.id}`,x.label,[['','Belum dinilai'],...x.options.map((o,i)=>[i,`${o.label} (+${o.points})`])],'hubRun')).join('');
// over: nilai dari isian utama, true/false untuk centang atau poin; undefined berarti belum dinilai
function scRead(p,id,over={}){
  let t=0; const miss=[], met=[];
  SCORES[id].fields.forEach(x=>{ let v=x.id in over?over[x.id]:x.type==='checkbox'?vChk(`${p}_${x.id}`):vSel(`${p}_${x.id}`,'')===''?undefined:x.options[+vSel(`${p}_${x.id}`)].points;
    if(v===true) v=x.points; if(v===undefined){ miss.push(x.label); return; } if(v){ t+=v; met.push(x.label.split(' (')[0]); } });
  return {t,miss,met,r:SCORES[id].interpret(t)};
}
const scOut=(x,unit='poin')=>`<div class="calc-out"><span class="cat">${fmt(x.t)} ${unit}: ${x.r.cat}</span><div>${x.r.text}</div>${x.miss.length?`<div class="calc-warn">Belum dinilai (dihitung 0): ${x.miss.join('; ')}.</div>`:''}</div>`;
const cvEmbed=(p,id,skip=[])=>CALCS[id].fields.filter(x=>x.id&&!skip.includes(x.id)).map(x=>{ const i=`${p}_${x.id}`; return x.type==='bool'?chkField(i,x.label,'hubRun'):x.type==='seg'?selField(i,x.label,x.def===null?[['','Belum dinilai'],...x.opts]:x.opts,'hubRun'):`<div class="field"><label for="${i}">${x.label}${x.unit?` (${x.unit})`:''}</label><div class="cx-num"><input type="number" inputmode="decimal" step="any" min="0" id="${i}" oninput="hubRun()">${x.units&&x.units.length>1?`<select class="cx-unit" id="${i}_u" aria-label="Satuan ${x.label}" onchange="hubRun()">${x.units.map((u,k)=>`<option value="${k}">${u.u}</option>`).join('')}</select>`:x.units?`<span class="cx-u">${x.units[0].u}</span>`:''}</div>${x.hint?`<span class="field-hint">${x.hint}</span>`:''}</div>`; }).join('');
function cvRead(x,p,id,over={}){
  const v={}; CALCS[id].fields.forEach(f=>{ if(!f.id) return; const i=`${p}_${f.id}`; if(f.id in over) v[f.id]=over[f.id]; else if(f.type==='bool') v[f.id]=x.c(i); else if(f.type==='seg') v[f.id]=x.s(i)||null;
    else { const n=x.n(i,0,1e6,f.label); const u=f.units&&f.units[+vSel(i+'_u','0')||0]; v[f.id]=u&&Number.isFinite(n)?u.f(n):n; if(f.units===U.ratio&&v[f.id]>1.5) v[f.id]=n/100; } /* 58 pada satuan rasio berarti 58% */ });
  return v;
}
const cvOut=r=>r?`<div class="calc-out"><span class="cat">${[r.score,r.unit].filter(Boolean).join(' ')}: ${r.label}</span>${r.note?`<div>${r.note}</div>`:''}${r.met.length?liHtml(r.met):''}${r.warn.length?`<div class="calc-warn">${r.warn.join(' ')}</div>`:''}${(b=>b?`<b>${b.k}</b>${liHtml(b.steps.map(s=>s.t+(s.d?`: ${s.d}`:'')))}`:'')(r.tree.branches.find(b=>b.on))}</div>`:'<div class="calc-out">Isi data untuk menghitung.</div>';
const refPart=id=>REFCARDS[id].sections.map(s=>`<h4>${s.h}</h4>${liHtml(s.items)}`).join('');
const guidePart=(id,ks)=>GUIDES[id].steps.filter((_,i)=>!ks||ks.includes(i)).map(s=>`<h4>${s.h.replace(/^\d+\. /,'')}</h4>${liHtml(s.items)}`).join('');
const blk=(h,b)=>`<div class="pathway-block"><h4>${h}</h4>${b}</div>`, grid=(...a)=>`<div class="clinical-grid">${a.join('')}</div>`, ok=Number.isFinite;
const SIDES=[['','Belum diisi'],['kanan','Kanan'],['kiri','Kiri'],['bilateral','Bilateral']];
const mMRC=[['','Belum dinilai'],['0','0: sesak hanya saat aktivitas berat'],['1','1: sesak saat berjalan cepat atau menanjak'],['2','2: berjalan lebih lambat daripada sebaya atau harus berhenti saat berjalan biasa'],['3','3: berhenti untuk bernapas setelah sekitar 100 m atau beberapa menit'],['4','4: terlalu sesak untuk keluar rumah atau saat berpakaian']];

// ---------- 1. Penyakit pleura ----------
HUBS.pleura={p:'ple',hide:['plPh','plGlu','plLdh','plPus','plGram'],
  intake:f=>blk('1. Klinis dan makroskopis',grid(selField('pleSide','Sisi efusi',SIDES,f),selField('pleCtx','Dugaan penyebab klinis',[['','Belum jelas'],['chf','Gagal jantung'],['sir','Sirosis hati'],['nef','Sindrom nefrotik'],['pneu','Pneumonia atau infeksi paru'],['tb','Tuberkulosis'],['ca','Keganasan'],['oth','Penyebab lain']],f),selField('pleLook','Tampilan cairan',[['','Belum dipungsi'],['jernih','Jernih atau serosa'],['keruh','Keruh'],['pus','Pus'],['darah','Hemoragik'],['susu','Seperti susu']],f)))+
    blk('2. Kriteria Light',grid(cvEmbed('ple','light',['glu','ph','look'])))+
    blk('3. Analisis cairan pleura lain',grid(numField('plePh','pH cairan pleura',f,'mis. 7,25'),`<div>${cvEmbed('ple','light',['pp','sp','pl','sl','uln','sa','pa','ph','look'])}</div>`,numField('pleLim','Limfosit (%)',f),numField('pleAda','ADA (U/L)',f),numField('pleTg','Trigliserida (mg/dL)',f),selField('pleSit','Sitologi',[['','Belum ada hasil'],['neg','Negatif'],['pos','Sel ganas positif']],f),selField('pleTcm','TCM atau biakan TB cairan/jaringan pleura',[['','Belum ada hasil'],['neg','Negatif'],['pos','Positif']],f))+chkField('pleGram','Pewarnaan Gram atau biakan bakteri cairan pleura positif',f)),
  mods:()=>[['light','Hasil kriteria Light','<div id="pleLight"></div>'],['trans','Transudat',algoPart('efusi',[7,4])],['inf','Infeksi pleura: stratifikasi dan drainase (BTS 2023)',pleuralWidget()+algoPart('efusi',[11,16,12])],['tb','Pleuritis tuberkulosis',liHtml(['Dugaan kuat: eksudat dominan limfosit dengan ADA tinggi (ambang yang lazim ≥40 U/L); sesuaikan dengan prevalensi TB dan metode laboratorium.','Upayakan konfirmasi bakteriologis: TCM dan biakan dahak, cairan pleura, serta biopsi pleura bila memungkinkan.','ADA juga dapat tinggi pada empiem, limfoma, dan pleuritis reumatoid.'])+'<button type="button" class="mini-btn" onclick="openCustom(\'tbInt\')">Buka TB Terintegrasi</button>'],['dos','Dosis antibiotik infeksi pleura',doseBox('ampisul,amoxclav,ceftri,metro,clinda,piptaz,mero,vankoiv,linez')],['ca','Efusi pleura ganas dan kilotoraks',algoPart('efusi',[13,14])],['und','Efusi eksudatif tanpa diagnosis',algoPart('efusi',[15,8])]],
  calc(x){
    const ph=x.n('plePh',6,8,'pH'), look=x.s('pleLook'), v=cvRead(x,'ple','light',{ph,look}), L=CALCS.light.compute(v), ctx=x.s('pleCtx'), side=x.s('pleSide'), lim=x.n('pleLim',0,100,'Limfosit'), ada=x.n('pleAda',0,1000,'ADA'), tg=x.n('pleTg',0,5000,'Trigliserida'), pus=look==='pus', gram=x.c('pleGram');
    x.put('plPh',ph); x.put('plGlu',v.glu); x.put('plLdh',v.pl); x.tick('plPus',pus); x.tick('plGram',gram); calcPleural();
    const exu=L&&L.score==='Eksudat', tran=L&&!exu, grad=v.sa-v.pa, pseudo=exu&&grad>1.2, ca=x.s('pleSit')==='pos', tbP=x.s('pleTcm')==='pos', tbS=!tbP&&ada>=40&&!(lim<50)&&!pus, chy=tg>110;
    const lowPh=ph<=7.2||(!ok(ph)&&v.glu<60), inf=pus||gram||(lowPh&&!ca&&(ctx==='pneu'||!['tb','ca'].includes(ctx))), para=!inf&&ctx==='pneu';
    const T=[]; if(pus) T.push('empiem'); else if(gram) T.push('infeksi pleura terbukti (Gram/biakan positif)'); else if(inf) T.push('dugaan infeksi pleura dengan risiko tinggi'+(ok(ph)?` (pH ${fmt(ph,2)})`:'')); else if(para) T.push('efusi parapneumonik'+(ph<7.4?' risiko intermediat':''));
    if(ca) T.push('efusi pleura ganas'); if(tbP) T.push('pleuritis tuberkulosis terkonfirmasi bakteriologis'); else if(tbS) T.push('diduga pleuritis tuberkulosis'); if(chy) T.push('kilotoraks');
    if(!T.length&&(tran||pseudo)) { const c={chf:'gagal jantung',sir:'sirosis hati',nef:'sindrom nefrotik'}[ctx]; if(c) T.push('akibat '+c); }
    const jen=pseudo?'eksudatif menurut Light, kemungkinan transudat (gradien albumin >1,2 g/dL)':exu?'eksudatif':tran?'transudatif':'', any=L||pus||gram||ca||tbP||ok(ph)||ok(v.glu)||chy;
    const plan=[], warn=[]; if(!any) plan.push('Torakosentesis diagnostik dengan panduan ultrasonografi, kecuali efusi bilateral dengan penyebab transudat yang jelas.','Kirim protein, LDH, glukosa, pH, hitung jenis sel, sitologi, dan biakan; tambahkan ADA dan TCM bila TB mungkin.');
    if(inf) plan.push('Selang dada bila cairan dapat diakses dengan aman, antibiotik sesuai pola kuman, dan nilai kebutuhan terapi intrapleura. Rincian ada pada modul infeksi pleura.'); else if(para) plan.push('Antibiotik sesuai pneumonia; ikuti stratifikasi pH, LDH, dan ultrasonografi pada modul infeksi pleura.');
    if(tran&&!T.some(t=>/empiem|infeksi/.test(t))) plan.push('Obati penyakit dasar; torakosentesis terapeutik bila sesak.'); if(pseudo) plan.push('Nilai kembali kemungkinan gagal jantung dengan diuretik sebelum mengejar penyebab eksudat.');
    if(ca) plan.push('Efusi ganas: torakosentesis untuk menilai pengembangan paru, lalu pilih pleurodesis atau kateter pleura menetap sesuai pengembangan paru dan preferensi pasien.'); if(tbP) plan.push('Mulai OAT sesuai TB ekstraparu.'); else if(tbS) plan.push('Kejar konfirmasi TB; di wilayah prevalensi tinggi OAT dapat dimulai berdasarkan keputusan klinis.'); if(chy) plan.push('Kilotoraks: cari limfoma, trauma, atau pascabedah; atur diet rendah lemak rantai panjang.');
    if(exu&&!T.length) plan.push('Eksudat belum terdiagnosis: CT toraks kontras dan pertimbangkan biopsi pleura atau torakoskopi bila sitologi negatif.');
    if(ph<7.2&&(tbP||tbS||ca)) warn.push('pH rendah juga dapat terjadi pada TB pleura dan keganasan; jangan menyimpulkan empiem hanya dari pH.'); if(L&&L.warn.length) warn.push(...L.warn.filter(w=>/belum dapat/.test(w)));
    return {box:any?`<b>${T.length?T[0][0].toUpperCase()+T[0].slice(1):exu?'Eksudat':tran?'Transudat':'Data belum lengkap'}</b>${jen?'Efusi '+jen+'.':'Kriteria Light belum dapat dihitung.'}`:'Isi hasil analisis cairan pleura untuk mulai menilai.',
      dx:any||side?`Efusi pleura${side?' '+side:''}${jen?' '+jen:''}${T.length?`${T[0].startsWith('akibat')?' ':', '}${T.join(', ')}`:any?', penyebab belum ditegakkan':', belum dipungsi'}`:'Isi data untuk menyusun diagnosis.',plan,warn,
      out:{pleLight:cvOut(L).replace(/<b>(Komplikata|Eksudat|Transudat)[\s\S]*$/,'</div>')},open:{light:!!L,trans:!!(tran||pseudo),inf:inf||para,tb:tbP||tbS||ctx==='tb',ca:ca||chy||ctx==='ca',und:exu&&!T.length}};
  },
  note:'Skor dan kriteria tidak menggantikan penilaian klinis. Batas atas LDH mengikuti laboratorium setempat; pH diukur dengan analisator gas darah.',
  refs:'Roberts ME, dkk. British Thoracic Society Guideline for pleural disease. Thorax. 2023;78(Suppl 3):s1–42. Light RW, dkk. Ann Intern Med. 1972;77:507–13.'};

// ---------- 2. Pneumotoraks dan komplikasi selang dada ----------
HUBS.ptx={p:'ptx',
  intake:f=>blk('1. Penilaian awal',grid(selField('ptxSide','Sisi',SIDES,f),selField('ptxType','Jenis',[['psp','Spontan primer'],['ssp','Spontan sekunder (ada penyakit paru)'],['iat','Iatrogenik'],['tra','Traumatik']],f),selField('ptxSym','Gejala',[['min','Tidak ada atau minimal'],['sig','Bermakna (nyeri atau sesak mengganggu)']],f),selField('ptxSize','Ukuran memungkinkan intervensi (≥2 cm di lateral atau apeks pada foto toraks, atau aman pada CT/USG)',YN,f))+
    chkField('ptxTens','Tension: gangguan hemodinamik, distres napas berat, atau deviasi trakea',f)+'<p class="calc-sub">Karakteristik risiko tinggi (BTS 2023)</p>'+chkField('ptxHyp','Hipoksia bermakna',f)+chkField('ptxBil','Pneumotoraks bilateral',f)+chkField('ptxAge','Usia ≥50 tahun dengan riwayat merokok bermakna',f)+chkField('ptxHem','Hemopneumotoraks',f))+
    blk('2. Selang dada',grid(selField('ptxIcd','Selang dada sudah terpasang?',[['no','Belum'],['yes','Sudah']],f),`<div id="ptxDayW">${numField('ptxDay','Hari sejak pemasangan',f)}</div>`,`<div id="ptxExpW">${selField('ptxExp','Paru mengembang pada foto toraks',YN,f)}</div>`,`<div id="ptxUndW">${selField('ptxUnd','Undulasi pada sekat air',YN,f)}</div>`,`<div id="ptxBubW">${selField('ptxBub','Gelembung menetap',YN,f)}</div>`)+`<div id="ptxRepW">${chkField('ptxRepe','Sesak, batuk, atau hipoksemia baru dalam 24 jam setelah paru mengembang',f)}</div>`),
  mods:()=>[['tens','Dekompresi segera',algoPart('pneumotoraks',[3])],['cons','Tata laksana konservatif dan ambulatori',algoPart('pneumotoraks',[10,11,12])],['int','Aspirasi jarum dan selang dada',algoPart('pneumotoraks',[14,4,6])],['icd','Paru tidak mengembang setelah selang dada','<div class="calc-out" id="ptxIcdOut"></div>'+refPart('icdNoExpansion')],['repe','Edema reekspansi paru (<i>re-expansion pulmonary edema</i>, REPE)',liHtml(['Faktor risiko: kolaps >3 hari, pneumotoraks luas, usia muda, dan suction dini.','Beri oksigen, posisikan sisi sakit di atas, hentikan suction, dan pantau ketat. CPAP atau NIV hanya bila selang dada berfungsi.','Hindari diuretik berlebihan karena pasien dapat hipovolemik.'])],['bed','Rujukan bedah dan pencegahan berulang',algoPart('pneumotoraks',[7])]],
  calc(x){
    const type=x.s('ptxType'), side=x.s('ptxSide'), sig=x.s('ptxSym')==='sig', size=x.s('ptxSize'), tens=x.c('ptxTens'), icd=x.s('ptxIcd')==='yes', risk=[['ptxHyp','hipoksia bermakna'],['ptxBil','bilateral'],['ptxAge','usia ≥50 tahun dan riwayat merokok'],['ptxHem','hemopneumotoraks']].filter(a=>x.c(a[0])).map(a=>a[1]); if(type==='ssp') risk.push('penyakit paru dasar');
    ['ptxDayW','ptxExpW','ptxUndW','ptxBubW','ptxRepW'].forEach(i=>x.show(i,icd));
    const day=x.n('ptxDay',0,120,'Hari pemasangan'), exp=x.s('ptxExp'), und=x.s('ptxUnd'), bub=x.s('ptxBub'), repe=icd&&x.c('ptxRepe');
    const name={psp:'spontan primer',ssp:'spontan sekunder',iat:'iatrogenik',tra:'traumatik'}[type], plan=[], warn=[]; let prob='', act='';
    if(tens) warn.push('Dekompresi segera tanpa menunggu foto toraks, lalu pasang selang dada.');
    if(!icd){
      if(tens) act='Dekompresi segera';
      else if(type==='tra') act='Selang dada pada sebagian besar kasus traumatik; ikuti ATLS';
      else if(risk.length&&sig) act=size==='no'?'Risiko tinggi tetapi belum aman untuk intervensi':'Selang dada';
      else if(!sig) act=risk.length?'Konservatif dengan rawat inap':'Konservatif';
      else act=size==='no'?'Konservatif, CT bila perlu':'Konservatif, alat ambulatori, atau aspirasi jarum sesuai prioritas pasien';
      if(!tens) plan.push(...({'Selang dada':[`Ada karakteristik risiko tinggi (${risk.join(', ')}): pasang selang dada berdiameter kecil dengan panduan USG.`],'Konservatif':['Gejala minimal: tata laksana konservatif tanpa memandang ukuran, dengan edukasi tanda bahaya.'],'Konservatif dengan rawat inap':['Gejala minimal tetapi ada risiko tinggi: rawat inap, oksigen sesuai kebutuhan, dan foto ulang.'],'Risiko tinggi tetapi belum aman untuk intervensi':['Rawat inap; lakukan CT toraks untuk menentukan akses aman sebelum selang dada.']}[act]||[act+'.']));
      if(sig&&size==='') warn.push('Ukuran untuk intervensi belum dinilai.');
      plan.push('Berhenti merokok; tunda terbang sampai resolusi terbukti pada foto toraks dan jangan menyelam kecuali sudah menjalani tata laksana definitif.');
    } else {
      if(repe) prob='diduga REPE'; else if(exp==='no') prob=und==='no'?'paru belum mengembang, diduga masalah mekanis selang':bub==='yes'?'paru belum mengembang dengan kebocoran udara':bub==='no'&&und==='yes'?'paru belum mengembang tanpa kebocoran, diduga paru terjerat atau obstruksi bronkus':'paru belum mengembang'; else if(exp==='yes') prob=bub==='yes'?'paru mengembang, masih ada kebocoran udara':'paru mengembang';
      if(bub==='yes'&&day>=5) prob+=' persisten';
      if(repe) plan.push('Tangani sebagai REPE: oksigen, hentikan suction, pantau ketat, dan pertimbangkan dukungan ventilasi.');
      if(exp==='no'&&und==='no') plan.push('Periksa tekukan, sumbatan, sambungan, lubang samping, dan posisi selang; ulangi foto toraks atau USG.');
      if(bub==='yes') plan.push(day>=5?'Kebocoran udara persisten: diskusikan dengan bedah toraks; pilihan meliputi VATS, pleurodesis, <i>blood patch</i>, atau katup endobronkus pada pasien yang tidak layak bedah.':'Kebocoran udara: periksa kebocoran sambungan, lanjutkan drainase, dan nilai ulang tiap hari.');
      if(exp==='no'&&und==='yes'&&bub==='no') plan.push('CT toraks untuk paru terjerat; bronkoskopi bila dicurigai obstruksi bronkus.');
      if(exp==='yes'&&bub==='no') plan.push('Paru mengembang tanpa kebocoran: pertimbangkan pelepasan selang dada sesuai protokol, lalu foto ulang.'); if(!prob) plan.push('Isi pengembangan paru, undulasi, dan gelembung untuk menilai fungsi selang dada.');
    }
    const T=`Pneumotoraks ${name}${side?' '+side:''}${tens?' dengan tension':''}`;
    return {box:`<b>${icd?(prob?prob[0].toUpperCase()+prob.slice(1):'Nilai fungsi selang dada'):act}</b>${risk.length?'Risiko tinggi: '+risk.join(', ')+'.':'Tidak ada karakteristik risiko tinggi yang ditandai.'}`,dx:`${T}, ${sig?'gejala bermakna':'gejala minimal'}${risk.length?`, risiko tinggi (${risk.join(', ')})`:''}${icd?`, terpasang selang dada${ok(day)?` hari ke-${day}`:''}${prob?`, ${prob}`:''}`:''}`,plan,warn,
      out:{ptxIcdOut:prob?prob[0].toUpperCase()+prob.slice(1)+'.':'Isi bagian 2 setelah selang dada terpasang.'},open:{tens,cons:!icd&&!tens&&/Konservatif/.test(act),int:!icd&&(tens||/Selang|aspirasi/.test(act)),icd:icd&&(exp==='no'||bub==='yes'),repe,bed:icd&&bub==='yes'&&day>=5}};
  },
  note:'Alur BTS 2023 berlaku untuk pneumotoraks spontan. Pneumotoraks traumatik mengikuti ATLS.',
  refs:'Roberts ME, dkk. British Thoracic Society Guideline for pleural disease. Thorax. 2023;78(Suppl 3):s1–42.'};

// ---------- 3. Emboli paru ----------
HUBS.pe={p:'emb',tabs:1,hide:['peScore','peRV','peBio','peHemo','peSym','peSubseg'],
  intake:f=>blk('1. Data pasien',grid(numField('embAge','Usia (tahun)',f),numField('embHr','Denyut jantung (/menit)',f),numField('embSbp','Tekanan darah sistolik (mmHg)',f),numField('embSp','SpO2 (%)',f),selField('embHemo','Hemodinamik',[['normal','Stabil'],['transient','Hipotensi sementara atau berulang'],['persist','Hipotensi persisten dengan syok kardiogenik'],['refract','Syok refrakter atau henti jantung']],f)))+
    blk('2. Faktor klinis',[['embAlt','PE adalah diagnosis paling mungkin'],['embDvt','Tanda klinis DVT: edema tungkai dan nyeri palpasi vena dalam'],['embPain','Nyeri tungkai bawah unilateral'],['embPalp','Nyeri palpasi vena dalam tungkai dan edema unilateral'],['embPrev','Riwayat DVT atau PE'],['embSurg','Operasi dengan anestesi umum dalam 4 minggu'],['embFrac','Fraktur tungkai bawah dalam 1 bulan'],['embImm','Imobilisasi ≥3 hari'],['embHemop','Hemoptisis'],['embCa','Keganasan aktif'],['embCard','Gagal jantung atau penyakit paru kronik']].map(a=>chkField(a[0],a[1],f)).join(''))+
    blk('3. Hasil pemeriksaan',grid(numField('embDd','D-dimer (µg/L FEU)',f),selField('embCt','CTPA atau V/Q',[['','Belum dilakukan'],['pos','Emboli paru'],['sub','Emboli paru subsegmental saja'],['inc','Emboli paru, temuan insidental tanpa gejala'],['neg','Tidak ada emboli paru']],f),selField('embRv','Disfungsi ventrikel kanan (CT RV/LV >0,9 atau ekokardiografi)',YN,f),selField('embBio','Troponin atau BNP/NT-proBNP meningkat',YN,f))),
  mods:()=>[['pre','Skor pra-uji','<h4>Kriteria Wells</h4><div id="embWells"></div><h4>Skor Geneva revisi</h4><div id="embGen"></div>'+algoPart('pe',[10,12])],['tx','Diagnosis dan tata laksana',algoPart('pe',[3,4,5,7,6])],['cls','Klasifikasi risiko','<div class="calc-out" id="embEsc"></div>'+peCatWidget()+algoPart('pe',[15,16,17])]],
  calc(x){
    const c=x.c, age=x.n('embAge',15,110,'Usia'), hr=x.n('embHr',20,250,'Denyut jantung'), sbp=x.n('embSbp',30,280,'Tekanan sistolik'), sp=x.n('embSp',40,100,'SpO2'), hemo=x.s('embHemo'), un=hemo!=='normal', dd=x.n('embDd',0,100000,'D-dimer'), ct=x.s('embCt'), rv=x.s('embRv')||'unknown', bio=x.s('embBio')||'unknown';
    const anyC=['embAlt','embDvt','embPain','embPalp','embPrev','embSurg','embFrac','embImm','embHemop','embCa'].some(c), W=CALCS.wellsPe.compute({unstable:false,dvt:c('embDvt'),alt:c('embAlt'),hr,imm:c('embImm')||c('embSurg'),prev:c('embPrev'),hemo:c('embHemop'),ca:c('embCa'),age}), G=CALCS.geneva.compute({age,prev:c('embPrev'),surg:c('embSurg')||c('embFrac'),ca:c('embCa'),pain:c('embPain'),hemo:c('embHemop'),hr,palp:c('embPalp')});
    const conf=['pos','sub','inc'].includes(ct), sp6=[[age>80,'usia >80 tahun'],[c('embCa'),'keganasan'],[c('embCard'),'penyakit kardiopulmoner kronik'],[hr>=110,'denyut jantung ≥110/menit'],[sbp<100,'tekanan sistolik <100 mmHg'],[sp<90,'SpO2 <90%']], sPesi=sp6.filter(a=>a[0]).length, full=[age,hr,sbp,sp].every(ok), sKnown=full||sPesi>0;
    x.put('peHemo',hemo); x.put('peRV',rv); x.put('peBio',bio); x.put('peSym',ct==='inc'?'asym':'sym'); x.put('peSubseg',ct==='sub'?'yes':ct==='pos'?'no':'unknown'); x.put('peScore',!sKnown?'unknown':sPesi?'high':'low'); calcPeCat();
    const cut=age>50?age*10:500, likely=W&&W.label.startsWith('PE mungkin'), ddNeg=dd<cut, escOk=un||sKnown, esc=un?'tinggi':rv==='yes'&&bio==='yes'?'menengah-tinggi':sPesi||rv==='yes'||bio==='yes'?'menengah-rendah':'rendah', cat=(hubEl('peCatOut').querySelector('.cat')||{}).textContent||'', cOk=/^Kategori/.test(cat);
    const plan=[], warn=[]; let head='';
    if(un&&!conf) { head='Dugaan emboli paru risiko tinggi'; warn.push('Pasien tidak stabil: jangan memakai Wells, Geneva, atau D-dimer. Lakukan CTPA segera atau ekokardiografi di sisi tempat tidur.'); }
    else if(conf) head=`Emboli paru, ESC 2019 risiko ${escOk?esc:'belum dapat ditentukan'}`;
    else if(ct==='neg') head='Emboli paru tidak terbukti pada pencitraan';
    else if(W&&!likely&&ddNeg) head='Emboli paru dapat disingkirkan'; else if(W) head=likely?'Emboli paru mungkin: lanjutkan pencitraan':ok(dd)?'D-dimer positif: lanjutkan pencitraan':'Emboli paru tidak mungkin: periksa D-dimer'; else head='Isi denyut jantung atau faktor klinis untuk mulai menilai.';
    if(conf||un) plan.push(un?'Mulai heparin tidak terfraksi bila tidak ada kontraindikasi, aktifkan tim respons emboli paru, dan putuskan reperfusi sesuai kategori.':'Mulai antikoagulan: DOAC atau LMWH bila tidak ada kontraindikasi.'); 
    if(conf&&!un) plan.push(esc==='menengah-tinggi'?'Pantau ketat; reperfusi penyelamatan bila hemodinamik memburuk. Trombolisis sistemik rutin tidak dianjurkan.':esc==='rendah'&&escOk?'Pertimbangkan pulang dini bila kriteria Hestia dan dukungan sosial memadai.':'Rawat inap dan lengkapi penilaian ventrikel kanan serta troponin.','Tentukan durasi antikoagulan minimal 3 bulan, lalu nilai perpanjangan sesuai faktor risiko.');
    if(!conf&&!un&&W&&ct!=='neg') plan.push(likely?'CTPA langsung; mulai antikoagulan empiris bila pencitraan tertunda dan risiko perdarahan rendah.':!ok(dd)?`Periksa D-dimer sensitivitas tinggi; ambang untuk pasien ini ${fmt(cut,0)} µg/L FEU.`:ddNeg?'Cari diagnosis alternatif dan edukasi tanda bahaya.':`D-dimer ${fmt(dd,0)} µg/L FEU melewati ambang ${fmt(cut,0)}: lakukan CTPA.`);
    if(G&&W&&!conf&&(G.level==='high')!==likely) warn.push('Hasil Wells dan Geneva berbeda. Pakai satu skor secara konsisten; bila probabilitas dinilai tinggi, lanjutkan pencitraan.');
    if(ok(dd)&&likely&&!conf) warn.push('D-dimer tidak dipakai untuk menyingkirkan emboli paru pada probabilitas tinggi.'); if(conf&&!full&&!un) warn.push('Data sPESI belum lengkap: isi usia, denyut jantung, tekanan sistolik, dan SpO2.');
    const skor=[W?`Wells ${W.score}`:'',G?`Geneva revisi ${G.score}`:''].filter(Boolean).join(', ');
    return {box:`<b>${head}</b>${conf?`${cOk?cat+' (AHA/ACC 2026). ':''}sPESI ${sPesi}${full?'':' (sementara)'}.`:skor}`,dx:conf?`Emboli paru${ct==='sub'?' subsegmental':ct==='inc'?' insidental':''}, risiko ${escOk?esc:'belum dapat ditentukan'} (ESC 2019)${cOk?`, ${cat.toLowerCase().replace(/kategori (.*)/,(_,k)=>'kategori '+k.toUpperCase())} (AHA/ACC 2026)`:''}, sPESI ${sPesi}`:un?'Dugaan emboli paru dengan hemodinamik tidak stabil':W||anyC?`${ct==='neg'?'Emboli paru tidak terbukti pada pencitraan':head.startsWith('Emboli paru dapat')?'Emboli paru disingkirkan':'Dugaan emboli paru'} (${skor}${ok(dd)?`, D-dimer ${fmt(dd,0)} µg/L FEU`:''})`:'Isi data untuk menyusun diagnosis.',plan,warn,
      out:{embWells:un?'<div class="calc-out">Tidak berlaku pada pasien tidak stabil.</div>':cvOut(W),embGen:un?'<div class="calc-out">Tidak berlaku pada pasien tidak stabil.</div>':cvOut(G),embEsc:`<span class="cat">ESC 2019: risiko ${conf||un?(escOk?esc:'belum dapat ditentukan'):'ditentukan setelah emboli paru terkonfirmasi'}</span><div>sPESI ${sPesi}${sPesi?`: ${sp6.filter(a=>a[0]).map(a=>a[1]).join(', ')}`:''}. ESC dan AHA/ACC adalah dua sistem terpisah.</div>`},open:{pre:!conf&&!un,tx:un||(likely&&!conf),cls:conf}};
  },
  note:'Skor pra-uji hanya untuk pasien dengan hemodinamik stabil dan tidak tervalidasi pada kehamilan.',
  refs:'Konstantinides SV, dkk. 2019 ESC Guidelines for acute pulmonary embolism. Eur Heart J. 2020;41:543–603. 2026 AHA/ACC Guideline for acute pulmonary embolism. Circulation. 2026. doi:10.1161/CIR.0000000000001415. Wells PS, dkk. Thromb Haemost. 2000;83:416–20. Le Gal G, dkk. Ann Intern Med. 2006;144:165–71.'};

// ---------- 5. Analisis gas darah dan mekanisme hipoksemia ----------
// d: [gangguan utama, gangguan tambahan]; kompensasi memakai rumus klinis standar
function acidBase(ph,c,h){
  if(![ph,c,h].every(ok)) return null; const A=[], up=c-40, low=ph<7.35, high=ph>7.45; let main='', exp='';
  const met=()=>{ const e=1.5*h+8; main='asidosis metabolik'; exp=`PaCO2 harapan ${fmt(e-2,0)}–${fmt(e+2,0)} mmHg (Winter)`; if(c>e+2) A.push('asidosis respiratorik'); if(c<e-2) A.push('alkalosis respiratorik'); };
  const alk=()=>{ const e=40+.7*(h-24); main='alkalosis metabolik'; exp=`PaCO2 harapan ${fmt(e-5,0)}–${fmt(Math.min(e+5,55),0)} mmHg`; if(c>Math.max(e+5,55)) A.push('asidosis respiratorik'); if(c<e-5) A.push('alkalosis respiratorik'); };
  const res=()=>{ const a=24+.1*up, k=24+.35*up; exp=`HCO3 harapan ${fmt(a,0)} (akut) sampai ${fmt(k,0)} mmol/L (kronik)`; if(h<a-3){main='asidosis respiratorik'; A.push('asidosis metabolik');} else if(h>k+4){main='asidosis respiratorik'; A.push('alkalosis metabolik');} else main='asidosis respiratorik '+(!low?'kronik terkompensasi':h<=a+2?'akut':'akut pada kronik'); };
  const rak=()=>{ const d=-up, a=24-.2*d, k=24-.5*d; exp=`HCO3 harapan ${fmt(a,0)} (akut) sampai ${fmt(k,0)} mmol/L (kronik)`; if(h<k-3){main='alkalosis respiratorik'; A.push('asidosis metabolik');} else if(h>a+3){main='alkalosis respiratorik'; A.push('alkalosis metabolik');} else main='alkalosis respiratorik '+(!high?'kronik terkompensasi':h>=a-2?'akut':'kronik'); };
  if(low) h<22?met():c>45?res():main='asidemia dengan data tidak konsisten'; else if(high) h>26?alk():c<35?rak():main='alkalemia dengan data tidak konsisten';
  else if(c>45&&h>26) ph<7.4?res():alk(); else if(c<35&&h<22) ph>=7.4?rak():met(); else if(c>45||c<35||h<22||h>26) main='gangguan asam basa ringan atau campuran'; else main='keseimbangan asam basa normal';
  return {main,add:A,exp};
}
HUBS.abg={p:'ag',
  intake:f=>blk('1. Asam basa',grid(numField('agPh','pH',f,'mis. 7,32'),numField('agCo2','PaCO2 (mmHg)',f),numField('agH','HCO3− (mmol/L)',f)))+blk('2. Oksigenasi',grid(numField('agO2','PaO2 (mmHg)',f),numField('agFi','FiO2 (%)',f,'udara ruang 21'),numField('agAge','Usia (tahun)',f),numField('agAtm','Tekanan atmosfer (mmHg, opsional)',f,'760')))+blk('3. Celah anion (opsional)',grid(numField('agNa','Natrium (mmol/L)',f),numField('agCl','Klorida (mmol/L)',f),numField('agAlb','Albumin (g/dL)',f),numField('agLac','Laktat (mmol/L)',f))),
  mods:()=>[['ab','Langkah asam basa','<div id="agAb"></div>'],['ag','Celah anion dan rasio delta','<div id="agAg"></div>'],['aa','Gradien A-a dan mekanisme hipoksemia','<div id="agAa"></div>'],['res','Penyebab gangguan respiratorik',liHtml(['Asidosis respiratorik: PPOK, asma berat, depresi pusat napas, neuromuskular, dinding dada, dan obesitas.','Alkalosis respiratorik: hipoksemia, emboli paru, sepsis, nyeri, cemas, kehamilan, dan penyakit hati.'])],['met','Penyebab gangguan metabolik',liHtml(['Asidosis dengan celah anion tinggi: laktat, ketoasidosis, uremia, dan toksin.','Asidosis dengan celah anion normal: diare, asidosis tubulus ginjal, dan pemberian salin berlebih.','Alkalosis: muntah, diuretik, hipokalemia, dan pascahiperkapnia.'])]],
  calc(x){
    const ph=x.n('agPh',6.5,7.9,'pH'), c=x.n('agCo2',8,200,'PaCO2'), h=x.n('agH',2,70,'HCO3'), o=x.n('agO2',15,700,'PaO2'), f=x.n('agFi',21,100,'FiO2 (%)'), age=x.n('agAge',1,110,'Usia'), atm=x.n('agAtm',300,800,'Tekanan atmosfer'), na=x.n('agNa',90,200,'Natrium'), cl=x.n('agCl',50,160,'Klorida'), alb=x.n('agAlb',.5,6,'Albumin'), lac=x.n('agLac',0,30,'Laktat');
    const B=acidBase(ph,c,h), warn=[], hx=ok(ph)&&ok(c)?.0307*c*Math.pow(10,ph-6.1):NaN; if(ok(hx)&&ok(h)&&Math.abs(hx-h)>4) warn.push(`Data tidak konsisten: pH dan PaCO2 memberi HCO3 ${fmt(hx,0)} mmol/L, bukan ${fmt(h,0)}. Periksa ulang angka.`);
    const ag=na-cl-h, agc=ok(alb)?ag+2.5*(4-alb):ag, hi=agc>12, dr=hi&&h<24?(agc-12)/(24-h):NaN;
    const A=[o,f,c].every(ok)?CALCS.aaGrad.compute({fio2:f/100,pao2:o,paco2:c,age,patm:atm}):null, pf=o/(f/100), hyp=o<60, gHigh=A&&A.label==='Gradien meningkat';
    const mech=!A?'':hyp||pf<300?(gHigh?(c>45?'hipoventilasi disertai V/Q <i>mismatch</i>, pirau, atau gangguan difusi':'V/Q <i>mismatch</i>, pirau, atau gangguan difusi'):c>45?'hipoventilasi alveolar':'FiO2 inspirasi rendah atau ketinggian'):'';
    const M=B?[B.main,...B.add]:[], txt=M.join(' disertai '), res=/respiratorik/.test(txt), met=/metabolik/.test(txt), agT=hi&&/asidosis metabolik/.test(txt)?' dengan celah anion tinggi':'';
    const plan=[]; if(ph<7.35&&c>45) plan.push('Nilai kerja napas dan kesadaran; pertimbangkan NIV pada PPOK bila pH ≤7,35 dan PaCO2 ≥45 mmHg.'); if(hi&&met) plan.push('Celah anion tinggi: periksa laktat, keton, ureum, kreatinin, dan riwayat toksin.'); if(hyp) plan.push('Hipoksemia: titrasi oksigen ke target 92–96%, atau 88–92% bila berisiko hiperkapnia.'); if(gHigh&&hyp) plan.push('Gradien A-a meningkat: cari pneumonia, edema paru, emboli paru, atau ARDS dengan foto toraks dan pemeriksaan sesuai klinis.'); if(B&&!plan.length) plan.push('Tafsirkan bersama klinis dan bandingkan dengan AGD sebelumnya.');
    if(f>50&&A) warn.push('Pada FiO2 tinggi gradien A-a membesar secara fisiologis; pakai P/F untuk menilai oksigenasi.'); if(lac>2) warn.push(`Laktat ${fmt(lac)} mmol/L meningkat: nilai hipoperfusi.`);
    const hT=hyp?`hipoksemia${o<40?' berat':''} (PaO2 ${fmt(o,0)} mmHg${ok(pf)?`, P/F ${fmt(pf,0)}`:''})`:'', Cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
    return {box:B||A?`<b>${Cap(txt||'Oksigenasi')}${agT}</b>${[hT?Cap(hT):'',A?`Gradien A-a ${A.score} mmHg (${gHigh?'meningkat':'normal'})`:''].filter(Boolean).join(' · ')}`:'Isi pH, PaCO2, dan HCO3, atau PaO2 dan FiO2.',
      dx:B||hT?Cap([txt+agT,hT,mech&&hT?`mekanisme: ${mech.replace(/<\/?i>/g,'')}`:''].filter(Boolean).join(', ')):'Isi data untuk menyusun interpretasi.',plan,warn,
      out:{agAb:B?liHtml([`pH ${fmt(ph,2)}: ${ph<7.35?'asidemia':ph>7.45?'alkalemia':'normal'}.`,`Gangguan utama: ${B.main}.`,B.exp?`Kompensasi: ${B.exp}.`:'Kompensasi tidak dinilai.',B.add.length?`Gangguan tambahan: ${B.add.join(', ')}.`:'Tidak ada gangguan tambahan dari kompensasi.']):'<p>Isi pH, PaCO2, dan HCO3.</p>',
        agAg:ok(ag)?liHtml([`Celah anion ${fmt(ag)} mmol/L${ok(alb)?`; terkoreksi albumin ${fmt(agc)} mmol/L`:' (isi albumin untuk koreksi)'}: ${hi?'tinggi':'tidak tinggi'}.`,ok(dr)?`Rasio delta ${fmt(dr)}: ${dr<.4?'asidosis metabolik celah anion normal lebih dominan':dr<=.8?'campuran celah anion tinggi dan normal':dr<=2?'sesuai asidosis metabolik celah anion tinggi murni':'curigai alkalosis metabolik atau HCO3 awal yang tinggi'}.`:'Rasio delta dihitung bila celah anion tinggi dan HCO3 <24.']):'<p>Isi natrium, klorida, dan HCO3.</p>',agAa:cvOut(A)+(mech?`<p><b>Mekanisme yang mungkin:</b> ${mech}.</p>`:'')},open:{ab:!!B,ag:ok(ag),aa:!!A,res,met}};
  },
  note:'Pastikan sampel arteri, tanpa gelembung udara, dan segera dianalisis. Rumus kompensasi adalah perkiraan; gangguan rangkap tiga perlu penilaian klinis.',
  refs:'Berend K, de Vries APJ, Gans ROB. Physiological approach to assessment of acid-base disturbances. N Engl J Med. 2014;371:1434–45. West JB, Luks AM. West’s respiratory physiology. 11th ed. Philadelphia: Wolters Kluwer; 2021.'};

// ---------- 6. Risiko pulmonal perioperatif ----------
const guptaRespScore=o=>(o.age>=65)+(o.age>=75)+(o.asa===3?1:o.asa>=4?2:0)+o.fn+(o.copd?1:0)+(['sepsis','septic_shock'].includes(o.sep)?2:0)+(o.em?1:0)+({anorectal:0,breast:0,endocrine:0,neurosurgery:2,thoracic:3,vascular:2}[o.surg]??1);
const guptaPneuScore=o=>(o.age>=80?4:o.age>=70?3:o.age>=60?2:o.age>=50?1:0)+Math.max(0,o.asa-1)+(o.copd?2:0)+o.fn*2+({none:0,sirs:2,sepsis:3,septic_shock:5}[o.sep])+(o.smoke?1:0)+({anorectal:0,breast:0,endocrine:0,plastic:0,neurosurgery:2,thoracic:4,vascular:2}[o.surg]??1);
const stepTxt=(v,a)=>(a.find(z=>v<=z[0])||a[a.length-1])[1];
const guptaRespRisk=s=>stepTxt(s,[[2,'~0,1%'],[4,'~0,3%'],[6,'~0,7%'],[8,'~1,4%'],[10,'~2,8%'],[12,'~5,4%'],[14,'~9,9%'],[1e9,'~17% atau lebih']]), guptaPneuRisk=s=>stepTxt(s,[[2,'<0,5%'],[5,'0,5–1,5%'],[8,'1,5–3,0%'],[11,'3,0–5,5%'],[14,'5,5–9,0%'],[17,'9,0–15,0%'],[1e9,'>15,0%']]);
// kategori faal paru praoperasi dari [VEP1/KVP ringan, KV ringan, VEP1/KVP sedang, KV sedang]
const PREOP_OP={extra:['di luar abdomen dan toraks',60,60,30,30],lower:['abdomen bawah',60,60,60,35],upper:['abdomen atas atau toraks tanpa reseksi paru',60,60,60,40],uni:['reseksi paru unilateral',60,60,40,60],bi:['reseksi paru bilateral',60,75,50,60],pneum:['pneumonektomi',60,45,60,35]};
const preopOp=(s,r,vc)=>{const a=PREOP_OP[s]; return r>a[1]&&vc>a[2]?'ringan':r>a[3]&&vc>a[4]?'sedang':'berat';};
HUBS.periop={p:'po',
  intake:f=>blk('1. Pasien',grid(numField('poAge','Usia (tahun)',f),selField('poAsa','Kelas ASA',[1,2,3,4,5].map(i=>[i,i]),f),selField('poFn','Status fungsional',[[0,'Mandiri'],[1,'Ketergantungan sebagian'],[2,'Ketergantungan total']],f),selField('poSep','Sepsis praoperasi',[['none','Tidak ada'],['sirs','SIRS'],['sepsis','Sepsis'],['septic_shock','Syok septik']],f),numField('poSp','SpO2 udara ruang (%)',f),numField('poHb','Hemoglobin (g/dL)',f))+chkField('poCopd','PPOK',f)+chkField('poSmoke','Merokok dalam 12 bulan terakhir',f)+chkField('poInf','Infeksi respirasi dalam 1 bulan terakhir',f))+
    blk('2. Operasi',grid(selField('poSurg','Jenis operasi',[['general','Bedah umum'],['anorectal','Anorektal'],['breast','Payudara'],['endocrine','Endokrin'],['ent','THT'],['gynecologic','Ginekologi'],['neurosurgery','Bedah saraf'],['orthopedic','Ortopedi'],['plastic','Bedah plastik'],['thoracic','Toraks'],['urologic','Urologi'],['vascular','Vaskular'],['other','Lainnya']],f),selField('poInc','Lokasi insisi',[['','Belum diisi'],[0,'Perifer'],[15,'Abdomen atas'],[24,'Intratoraks']],f),selField('poDur','Perkiraan durasi',[['','Belum diisi'],[0,'≤2 jam'],[16,'>2–3 jam'],[23,'>3 jam']],f),selField('poOp','Kelompok untuk penilaian faal paru',Object.entries(PREOP_OP).map(([k,a])=>[k,a[0][0].toUpperCase()+a[0].slice(1)]),f))+chkField('poEm','Prosedur emergensi',f))+
    blk('3. Uji faal paru dan AGD (bila ada)',grid(numField('poR','VEP1/KVP (%)',f),numField('poVc','Kapasitas vital (% prediksi)',f),numField('poCo2','PaCO2 (mmHg)',f),numField('poO2','PaO2 (mmHg)',f))),
  mods:()=>[['ar','Skor ARISCAT','<div id="poAr"></div>'],['pf','Risiko operasi berdasarkan faal paru','<div id="poPf"></div>'],['gu','Gagal napas dan pneumonia pascaoperasi (Gupta, versi sederhana)','<div id="poGu"></div>'+refPart('guptapneu')],['op','Optimalisasi perioperatif',liHtml(['Berhenti merokok sesegera mungkin; makin lama jeda sebelum operasi makin baik.','Optimalkan bronkodilator pada asma dan PPOK; tunda operasi elektif bila ada infeksi respirasi atau eksaserbasi.','Latihan otot inspirasi, latihan napas dalam, dan edukasi batuk efektif.','Intraoperasi: volume tidal 6–8 mL/kg berat badan prediksi, PEEP, dan pulihkan blokade neuromuskular sepenuhnya.','Pascaoperasi: analgesia hemat opioid, mobilisasi dini, higiene mulut, dan posisi kepala 30–45°.'])]],
  calc(x){
    const o={age:x.n('poAge',18,110,'Usia'),asa:+x.s('poAsa'),fn:+x.s('poFn'),sep:x.s('poSep'),surg:x.s('poSurg'),copd:x.c('poCopd'),smoke:x.c('poSmoke'),em:x.c('poEm')}, sp=x.n('poSp',40,100,'SpO2'), hb=x.n('poHb',3,25,'Hemoglobin'), inc=x.s('poInc'), dur=x.s('poDur');
    const A=scRead('','ariscat',{age:ok(o.age)?(o.age>80?16:o.age>50?3:0):undefined,spo2:ok(sp)?(sp<=90?24:sp<=95?8:0):undefined,infeksi:x.c('poInf'),anemia:ok(hb)?hb<=10:undefined,insisi:inc===''?undefined:+inc,durasi:dur===''?undefined:+dur,emergensi:o.em}), full=!A.miss.length;
    const r=x.n('poR',10,100,'VEP1/KVP'), vc=x.n('poVc',5,160,'Kapasitas vital'), co=x.n('poCo2',10,150,'PaCO2'), o2=x.n('poO2',20,300,'PaO2'), sv=[r,vc].every(ok), pf=[];
    const agd=ok(co)&&ok(o2)?(co<45&&o2>60?'ringan':co<=50&&o2>=40?'sedang':'berat'):'', spi=sv?(r>55&&vc>60?'ringan':r>=40&&vc>=40?'sedang':'berat'):'', op=sv?preopOp(x.s('poOp'),r,vc):''; if(agd) pf.push(`AGD: risiko ${agd}`); if(sv) pf.push(`Spirometri: risiko ${spi}`,`Pembedahan ${PREOP_OP[x.s('poOp')][0]}: risiko ${op}`);
    const g1=ok(o.age)?guptaRespScore(o):NaN, g2=ok(o.age)?guptaPneuScore(o):NaN, lung=['uni','bi','pneum'].includes(x.s('poOp')), warn=[], plan=[];
    if(ok(o.age)){ plan.push(A.r.text); if(!full) warn.push(`ARISCAT sementara: ${A.miss.join(', ')} belum diisi.`); if([agd,spi,op].includes('berat')) plan.push('Faal paru risiko berat: diskusikan tujuan, pilihan teknik, dan rencana ICU bersama bedah dan anestesi.'); if(x.c('poInf')&&!o.em) plan.push('Infeksi respirasi baru: tunda operasi elektif bila memungkinkan.'); }
    if(lung) warn.push('Reseksi paru: tentukan kelayakan dengan VEP1 dan DLCO prediksi pascaoperasi (ppo) serta uji latih, tidak hanya dengan tabel ini.');
    const kat=A.r.cat.replace('Risiko ','').replace(/ \(.*/,'');
    return {box:ok(o.age)?`<b>ARISCAT ${A.t}${full?'':' (sementara)'}: risiko ${kat}</b>${pf.join(' · ')}`:'Isi usia untuk mulai menilai.',dx:ok(o.age)?`Risiko komplikasi paru pascaoperasi ${kat} (ARISCAT ${A.t}${full?'':', data belum lengkap'})${op?`, risiko berdasarkan faal paru ${op} untuk ${PREOP_OP[x.s('poOp')][0]}`:''}, ASA ${o.asa}`:'Isi usia untuk menyusun kesimpulan.',plan,warn,
      out:{poAr:scOut(A),poPf:pf.length?liHtml(pf):'<p>Isi VEP1/KVP dan kapasitas vital, atau PaCO2 dan PaO2.</p>',poGu:ok(g1)?`<div class="calc-out"><b>Gagal napas:</b> skor ${g1}, estimasi ${guptaRespRisk(g1)}<br><b>Pneumonia:</b> skor ${g2}, estimasi ${guptaPneuRisk(g2)}<div class="calc-warn">Versi sederhana untuk edukasi, bukan model regresi asli Gupta. Jangan dipakai sebagai angka risiko individual.</div></div>`:'<p>Isi usia.</p>'},open:{ar:ok(o.age),pf:!!pf.length||lung,gu:o.sep!=='none'||o.asa>=4,op:A.t>=26}};
  },
  note:'ARISCAT dikembangkan pada bedah nonjantung. Skor membantu perencanaan, bukan alasan tunggal untuk membatalkan operasi.',
  refs:'Canet J, dkk. Prediction of postoperative pulmonary complications in a population-based surgical cohort. Anesthesiology. 2010;113:1338–50. Gupta H, dkk. Chest. 2011;140:1207–15 (gagal napas). Gupta H, dkk. Mayo Clin Proc. 2013;88:1241–9 (pneumonia).'};

// ---------- 7. Asma ----------
const cap1=s=>s?s[0].toUpperCase()+s.slice(1):s, catOf=id=>((hubEl(id)||{querySelector(){}}).querySelector('.cat')||{}).textContent||'';
const EX_TR=[['','Belum diketahui'],['infeksi saluran napas','Infeksi saluran napas'],['pajanan alergen, asap, atau polusi','Alergen, asap, atau polusi'],['ketidakpatuhan obat','Tidak patuh obat'],['obat (penyekat beta atau OAINS)','Obat: Penyekat beta atau OAINS']];
HUBS.asma={p:'as2',tabs:1,hide:['pfSex','pfAge','pfHt','pfUnit','pfBest','apSex','apAge','apHt','gcDay','gcNight','gcReliever','gcActivity'],
  intake:f=>blk('1. Data pasien',grid(selField('as2Sex','Jenis kelamin',[['m','Laki-laki'],['f','Perempuan']],f),numField('as2Age','Usia (tahun)',f),numField('as2Ht','Tinggi badan (cm)',f),selField('as2St','Kondisi saat ini',[['st','Stabil, kontrol rutin'],['ex','Eksaserbasi']],f),selField('as2Bas','Derajat asma dasar',[['','Belum dinilai'],['intermiten','Intermiten'],['persisten ringan','Persisten ringan'],['persisten sedang','Persisten sedang'],['persisten berat','Persisten berat']],f)))+
    `<div id="as2WEx">${blk('Penilaian eksaserbasi',asthmaSevWidget()+selField('as2Tr','Pencetus',EX_TR,f))}</div>`+
    blk('2. Kontrol gejala 4 minggu terakhir (GINA)',chkField('as2Day','Gejala siang >2 kali/minggu',f)+chkField('as2Night','Terbangun malam karena asma',f)+chkField('as2Rel','Pelega SABA >2 kali/minggu',f)+chkField('as2Act','Aktivitas terbatas karena asma',f)+grid(selField('as2M','Skala sesak mMRC',mMRC,f),numField('as2Ex','Eksaserbasi dengan kortikosteroid oral dalam 12 bulan (kali)',f),selField('as2Step','Terapi pengontrol saat ini',[['','Belum diisi'],['0','Tanpa ICS'],['1','Langkah 1–2'],['3','Langkah 3'],['4','Langkah 4'],['5','Langkah 5']],f))),
  mods:()=>[['ctl','Kontrol gejala','<div id="as2Ctl"></div><h4>Pilihan pengontrol dewasa dan remaja ≥12 tahun (jalur 1, dianjurkan GINA)</h4>'+liHtml(['Langkah 1–2: ICS dosis rendah-formoterol bila perlu.','Langkah 3: ICS-formoterol dosis rendah sebagai pengontrol sekaligus pelega (MART).','Langkah 4: ICS-formoterol dosis sedang (MART).','Langkah 5: tambahkan LAMA, nilai fenotipe, dan rujuk untuk terapi biologik.','SABA saja tanpa ICS tidak dianjurkan.'])],['ak','Tata laksana eksaserbasi',algoPart('asma',[3,13,6,9,10,5])],['pf','Pemantauan APE',CUSTOM_BUILDERS.asthmaPeak()+'<h4>Zona APE saat ini</h4>'+CUSTOM_BUILDERS.peakflow()]],
  calc(x){
    [['Sex',x.s('as2Sex')],['Age',vSel('as2Age','')],['Ht',vSel('as2Ht','')]].forEach(([k,v])=>['pf','ap','asPnm'].forEach(p=>x.put(p+k,v))); x.put('pfUnit',vSel('apUnit')); x.put('pfBest',vSel('apBest',''));
    [['gcDay','as2Day'],['gcNight','as2Night'],['gcReliever','as2Rel'],['gcActivity','as2Act']].forEach(([a,b])=>x.tick(a,x.c(b))); calcAsthmaPeak(); calcPeakFlow(); calcAsthmaSev();
    x.n('as2Age',5,110,'Usia'); x.n('as2Ht',100,220,'Tinggi badan'); const q=['as2Day','as2Night','as2Rel','as2Act'].filter(x.c).length, ctl=!q?'terkontrol baik':q<=2?'terkontrol sebagian':'tidak terkontrol', m=x.s('as2M'), ex=x.n('as2Ex',0,50,'Eksaserbasi'), step=x.s('as2Step'), akut=x.s('as2St')==='ex', sev=catOf('asOut');
    const am=x.n('apMorning',0,1000,'APE pagi'), pm=x.n('apNight',0,1000,'APE malam'), va=am>0&&pm>0?Math.abs(pm-am)/((pm+am)/2)*100:NaN, plan=[], warn=[], sevK=sev&&!/Belum/.test(sev), bas=x.s('as2Bas'), tr=x.s('as2Tr'); x.show('as2WEx',akut);
    if(akut){ plan.push(sevK?`Eksaserbasi ${sev.toLowerCase()}: ikuti terapi awal pada tab Tata laksana eksaserbasi dan nilai ulang dalam 1 jam.`:'Isi penilaian eksaserbasi untuk menentukan derajat.','Sebelum pulang: terapi berisi ICS, rencana aksi tertulis, dan kontrol 2–7 hari.'); }
    else { plan.push(q?'Sebelum menaikkan langkah terapi, periksa teknik inhaler, kepatuhan, pajanan, dan komorbid.':'Bila terkontrol baik ≥3 bulan dan risiko eksaserbasi rendah, pertimbangkan menurunkan langkah terapi.'); if(q&&step&&step!=='5') plan.push('Bila faktor di atas sudah diatasi dan gejala menetap, naikkan satu langkah pengontrol.'); }
    if(step==='0') warn.push('Pasien belum memakai ICS: mulai terapi berisi ICS. SABA saja meningkatkan risiko eksaserbasi berat.'); if(ex>=1) warn.push('Riwayat eksaserbasi dalam 12 bulan adalah faktor risiko kejadian berikutnya, walaupun gejala terkontrol.'); if(ex>1||step==='5') plan.push('Rujuk ahli paru: eksaserbasi berulang atau kebutuhan terapi langkah 5.');
    if(va>10) plan.push('Variabilitas diurnal APE >10% mendukung asma bila dihitung sebagai rerata 1–2 minggu.'); if(+m>=2&&!q) warn.push('mMRC ≥2 tetapi gejala asma terkontrol: cari penyebab sesak lain, misalnya PPOK, obesitas, jantung, atau ILD.');
    const h=akut?`Asma eksaserbasi${sevK?` derajat ${sev.toLowerCase()}`:''}`:`Asma ${bas?bas+' ':''}${ctl}`;
    return {box:`<b>${h}</b>${akut?'Kontrol sebelum serangan: '+ctl:`${q}/4 kriteria GINA`}${m?` · mMRC ${m}`:''}`,dx:`${h}${akut?` pada asma ${bas?bas+' ':''}${ctl}${tr?`, pencetus ${tr}`:''}`:''}${m?`, mMRC ${m}`:''}${ok(va)?`, variabilitas APE ${fmt(va)}%`:''}${ex>=1?`, ${ex} eksaserbasi dalam 12 bulan`:''}${step?`, terapi pengontrol ${step==='0'?'belum memakai ICS':'langkah '+(step==='1'?'1–2':step)}`:''}`,plan,warn,
      out:{as2Ctl:`<div class="calc-out"><span class="cat">${cap1(ctl)} (${q}/4)</span><div>0 = terkontrol baik, 1–2 = terkontrol sebagian, 3–4 = tidak terkontrol. mMRC menilai beban sesak dan bukan bagian dari kriteria kontrol GINA.</div></div>`},open:{ctl:!akut,ak:akut,pf:!akut&&(ok(va)||x.n('pfActual',0,1000,'APE')>0)}};
  },
  note:'Diagnosis asma memerlukan gejala khas dan bukti hambatan arus udara yang bervariasi. Derajat berat asma ditentukan setelah beberapa bulan terapi.',
  refs:'Global Initiative for Asthma. Global strategy for asthma management and prevention, 2026. Skala mMRC: Mahler DA, Wells CK. Chest. 1988;93:580–6.'};

// ---------- 8. PPOK ----------
HUBS.ppok={p:'pp2',tabs:1,
  intake:f=>blk('1. Diagnosis dan gejala',grid(cvEmbed('pp2','goldAbe',['cat','mmrc']),selField('pp2M','Skala sesak mMRC',mMRC,f),selField('pp2St','Kondisi saat ini',[['st','Stabil'],['ex','Eksaserbasi']],f)))+`<div id="pp2WEx">${blk('2. Penilaian eksaserbasi',copdExacWidget()+selField('pp2Tr','Pencetus',[['','Belum diketahui'],['infeksi bakteri','Infeksi bakteri: Dahak purulen'],['infeksi virus','Infeksi virus'],['polusi atau asap','Polusi atau asap'],['ketidakpatuhan obat','Tidak patuh obat']],f))}</div>`,
  mods:()=>[['st','Stabil: CAT dan grup ABE','<h4>Uji penilaian PPOK (<i>COPD Assessment Test</i>, CAT)</h4>'+grid(scEmbed('pp2c','cat'))+'<div id="pp2Cat"></div><h4>Derajat GOLD dan grup ABE</h4><div id="pp2Abe"></div>'],['tx','Tata laksana eksaserbasi',algoPart('ppok',[3,4,6,9,12,11,13,5])],['dos','Dosis antibiotik',doseBox('amoxclav,doxy,azi,levo,cipro,ceftri','Antibiotik bila dahak makin purulen disertai sesak atau volume dahak bertambah, atau bila perlu ventilasi mekanis.')]],
  calc(x){
    calcCopdExac(); const C=scRead('pp2c','cat'), cat=C.miss.length?NaN:C.t, m=x.s('pp2M'), v=cvRead(x,'pp2','goldAbe',{cat,mmrc:m===''?null:m}), G=CALCS.goldAbe.compute(v), akut=x.s('pp2St')==='ex', sev=catOf('cxOut'), sevK=sev&&!/Belum/.test(sev), tr=x.s('pp2Tr'), plan=[], warn=G?[...G.warn]:[]; x.show('pp2WEx',akut);
    const no=v.ratio>=.7, sym=m!==''||ok(cat), hist=ok(v.mod)||ok(v.hosp), grp=G&&!no&&(hist||G.score==='E')&&(sym||G.score==='E')?G.score:'', gd=G&&G.unit&&!no?G.unit:'';
    if(G&&!grp&&!no) warn.push('Isi gejala (mMRC atau CAT) dan jumlah eksaserbasi agar grup dapat ditentukan.');
    if(grp==='A') plan.push('Grup A: LAMA; bronkodilator kerja singkat bila LAMA tidak tersedia.'); if(grp==='B') plan.push('Grup B: LABA + LAMA.'); if(grp==='E') plan.push(v.eos>=300?'Grup E dengan eosinofil ≥300/µL: LABA + LAMA + ICS.':'Grup E: LABA + LAMA; pertimbangkan ICS bila eosinofil ≥300/µL.');
    if(akut) plan.unshift(sevK?`Eksaserbasi ${sev.toLowerCase()}: ikuti tindakan pada tab Tata laksana eksaserbasi.`:'Isi penilaian eksaserbasi untuk menentukan derajat Rome.','Singkirkan pneumonia, emboli paru, gagal jantung, dan pneumotoraks.'); if(G) plan.push('Berhenti merokok, vaksinasi, rehabilitasi paru, dan periksa teknik inhaler pada setiap kunjungan.');
    const id=`PPOK${gd?` ${gd}`:''}${grp?` grup ${grp}`:''}`, det=[ok(v.fev)?`VEP1 ${fmt(v.fev,0)}% prediksi`:'',m?`mMRC ${m}`:'',ok(cat)?`CAT ${cat}`:'',ok(v.eos)?`eosinofil ${fmt(v.eos,0)}/µL`:''].filter(Boolean).join(', ');
    return {box:G||akut?`<b>${no?'Kriteria spirometri PPOK belum terpenuhi':akut?`Eksaserbasi PPOK${sevK?` ${sev.toLowerCase()}`:''}`:id}</b>${det}`:'Isi spirometri pascabronkodilator dan gejala.',dx:no?'Sesak kronik, VEP1/KVP pascabronkodilator ≥0,70: PPOK belum terkonfirmasi':G||akut?`${akut?`PPOK eksaserbasi${sevK?` derajat ${sev.toLowerCase()}`:''}${gd||grp?` pada ${id}`:''}${tr?`, pencetus ${tr}`:''}`:`${id}, stabil`}${det?` (${det})`:''}`:'Isi data untuk menyusun diagnosis.',plan,warn,
      out:{pp2Cat:C.miss.length===8?'<div class="calc-out">Isi kedelapan butir CAT.</div>':scOut(C),pp2Abe:cvOut(G)},open:{st:!akut,tx:akut,dos:tr==='infeksi bakteri'}};
  },
  init:calcCopdExac,
  note:'Grup ABE hanya untuk PPOK yang sudah terkonfirmasi spirometri dan dinilai saat stabil.',
  refs:'Global Initiative for Chronic Obstructive Lung Disease. 2027 report. Celli BR, dkk. An updated definition and severity classification of COPD exacerbations: the Rome proposal. Am J Respir Crit Care Med. 2021;204:1251–8. Jones PW, dkk. Eur Respir J. 2009;34:648–54 (CAT).'};

// ---------- 10. Sepsis dan kegawatan infeksi ----------
const sofaTotal=()=>{const m=/total: (\d+)/.exec(hubEl('s2Box').textContent); return m?+m[1]:NaN;};
HUBS.sepsis={p:'sep',hide:['s2Gcs','s2Pao2','s2Fio2','s2Spo2','s2Map','s2Bili','s2BiliU','s2Cr','s2CrU','s2Plt'],
  intake:f=>blk('1. Dugaan infeksi',grid(selField('sepSrc','Sumber infeksi',[['','Belum ada dugaan infeksi'],['paru','Paru atau saluran napas bawah'],['tb','Tuberkulosis'],['pleura','Empiem'],['uro','Saluran kemih'],['abd','Intraabdomen'],['kulit','Kulit dan jaringan lunak'],['kateter','Kateter pembuluh darah'],['unk','Belum diketahui']],f),numField('sepAge','Usia (tahun)',f)))+
    blk('2. Tanda vital',grid(numField('sepRr','Frekuensi napas (/menit)',f),numField('sepSp','SpO2 (%)',f),selField('sepO2','Oksigen',[['air','Udara ruang'],['o2','Dengan oksigen']],f),selField('sepSc','Skala SpO2 NEWS2',[['1','Skala 1'],['2','Skala 2 (target 88–92%)']],f),numField('sepSbp','Tekanan sistolik (mmHg)',f),numField('sepDbp','Tekanan diastolik (mmHg)',f),numField('sepHr','Denyut jantung (/menit)',f),numField('sepT','Suhu (°C)',f),numField('sepGcs','GCS (3–15)',f)))+
    blk('3. Laboratorium dan perfusi',grid(numField('sepLac','Laktat (mmol/L)',f),numField('sepPao2','PaO2 (mmHg)',f),numField('sepFi','FiO2 (%)',f),numField('sepPlt','Trombosit (×10³/µL)',f),numField('sepBil','Bilirubin total (mg/dL)',f),numField('sepCr','Kreatinin (mg/dL)',f),numField('sepPt','Pemanjangan PT (detik)',f),selField('sepDd','D-dimer/FDP',[['','Belum diperiksa'],['0','Tidak meningkat'],['2','Meningkat sedang'],['3','Meningkat tinggi']],f),numField('sepFib','Fibrinogen (mg/dL)',f),numField('sepBand','Netrofil batang (%)',f))+chkField('sepVas','Memerlukan vasopresor untuk MAP ≥65 mmHg setelah resusitasi cairan',f)+chkField('sepTerm','Penyakit terminal (harapan hidup <30 hari)',f)+chkField('sepNh','Penghuni panti atau rumah perawatan',f)),
  mods:()=>[['news','Skrining: NEWS2','<div id="sepNews"></div>'],['sofa','Disfungsi organ: SOFA-2',sofa2Html()],['tx','Tata laksana (SSC 2026)',guidePart('sepsis',[0,1,2,3])],['dos','Dosis antibiotik',doseBox('ceftri,piptaz,cefepime,mero,vankoiv,linez,amik,metro,levo')],['meds','Prognosis di IGD: MEDS','<div id="sepMeds"></div>'],['dic','Koagulasi: ISTH overt DIC','<div id="sepDic"></div>'+guidePart('sepsis',[5])],['tb','Sepsis TB',guidePart('sepsis',[4])]],
  calc(x){
    const age=x.n('sepAge',14,110,'Usia'), rr=x.n('sepRr',4,80,'Frekuensi napas'), sp=x.n('sepSp',40,100,'SpO2'), sbp=x.n('sepSbp',30,280,'Tekanan sistolik'), dbp=x.n('sepDbp',15,180,'Tekanan diastolik'), hr=x.n('sepHr',20,250,'Denyut jantung'), t=x.n('sepT',28,43,'Suhu'), gcs=x.n('sepGcs',3,15,'GCS'), lac=x.n('sepLac',0,30,'Laktat'), pa=x.n('sepPao2',15,700,'PaO2'), fi=x.n('sepFi',21,100,'FiO2 (%)'), pl=x.n('sepPlt',1,2000,'Trombosit'), bil=x.n('sepBil',0,60,'Bilirubin'), cr=x.n('sepCr',.1,25,'Kreatinin'), pt=x.n('sepPt',0,120,'PT'), fib=x.n('sepFib',10,1500,'Fibrinogen'), band=x.n('sepBand',0,90,'Netrofil batang');
    const src=x.s('sepSrc'), vas=x.c('sepVas'), map=ok(sbp)&&ok(dbp)?(sbp+2*dbp)/3:NaN;
    x.put('s2Gcs',gcs); x.put('s2Pao2',pa); x.put('s2Fio2',ok(fi)?fi:x.s('sepO2')==='air'?21:NaN); x.put('s2Spo2',sp); x.put('s2Map',map); x.put('s2Bili',bil); x.put('s2BiliU','mg'); x.put('s2Cr',cr); x.put('s2CrU','mg'); x.put('s2Plt',pl); calcSofa2();
    const N=CALCS.news2.compute({sc:x.s('sepSc'),rr,spo2:sp,o2:x.s('sepO2'),sbp,hr,avpu:gcs<15?'cvpu':'a',t}), S=sofaTotal(), D=CALCS.dic.compute({under:!!src,plt:pl,dd:x.s('sepDd')||null,pt,fib:fib/100}), shock=!!src&&vas&&lac>2, dys=S>=2, sepsis=!!src&&(dys||shock);
    const M=scRead('','meds',{terminal:x.c('sepTerm'),tachypnea:ok(rr)||ok(sp)?rr>20||sp<90:undefined,shock,platelet:ok(pl)?pl<150:undefined,bands:ok(band)?band>5:undefined,age:ok(age)?age>65:undefined,lrti:src==='paru'||src==='tb',nursing:x.c('sepNh'),mental:ok(gcs)?gcs<15:undefined});
    const any=[rr,sp,sbp,hr,t,gcs,lac,pl,bil,cr].some(ok)||vas, st=shock?'syok septik':sepsis?'sepsis':src&&N&&N.score>=5?'kemungkinan sepsis (disfungsi organ belum lengkap dinilai)':src?'infeksi tanpa bukti disfungsi organ pada data saat ini':'', plan=[], warn=[];
    if(!src&&N&&N.score>=5) warn.push('NEWS2 ≥5: cari sumber infeksi dan nilai disfungsi organ.'); if(src&&!ok(lac)) warn.push('Laktat belum diisi.'); if(vas&&!ok(lac)) warn.push('Syok septik memerlukan vasopresor dan laktat >2 mmol/L setelah resusitasi cairan.'); if(map<65&&!vas) warn.push(`MAP ${fmt(map,0)} mmHg: mulai resusitasi dan siapkan norepinefrin.`);
    if(shock||sepsis) plan.push('Ambil biakan, lalu berikan antimikroba dalam ≤1 jam.'); else if(/kemungkinan/.test(st)) plan.push('Nilai cepat penyebab; berikan antimikroba dalam ≤3 jam bila dugaan infeksi menetap.');
    if(shock||map<65||lac>2) plan.push('Kristaloid seimbang ≥30 mL/kg dalam 3 jam pertama, dipandu waktu pengisian kapiler dan laktat.'); if(shock) plan.push('Norepinefrin dengan target MAP 65 mmHg (60–65 mmHg pada usia ≥65 tahun) dan hidrokortison 200 mg/hari.'); if(src==='tb') plan.push('Sepsis TB: mulai OAT segera bila dugaan kuat atau terkonfirmasi.'); if(src==='pleura') plan.push('Empiem: kendalikan sumber dengan selang dada.'); if(D&&D.score>=5) plan.push('Overt DIC: atasi penyebab; transfusi hanya bila ada perdarahan atau rencana tindakan.'); if(sepsis) plan.push('Kendalikan sumber infeksi dan pindahkan ke ICU bila perlu dukungan organ.');
    return {box:any?`<b>${cap1(st||'Belum ada dugaan infeksi')}</b>${[N?`NEWS2 ${N.score}`:'',ok(S)&&/:/.test(hubEl('s2Box').textContent)?`SOFA-2 ${S}`:'',ok(map)?`MAP ${fmt(map,0)} mmHg`:'',ok(lac)?`laktat ${fmt(lac)} mmol/L`:''].filter(Boolean).join(' · ')}`:'Isi tanda vital untuk memulai skrining.',
      dx:any&&src?`${cap1(st)}, sumber ${hubEl('sepSrc').selectedOptions[0].textContent.toLowerCase()} (${[N?`NEWS2 ${N.score}`:'',`SOFA-2 ${S}`,ok(lac)?`laktat ${fmt(lac)} mmol/L`:'',D?`ISTH ${D.score}${D.score>=5?' overt DIC':''}`:'',`MEDS ${M.t}${M.miss.length?' sementara':''}`].filter(Boolean).join('; ')})`:'Isi sumber infeksi dan tanda vital untuk menyusun diagnosis.',plan,warn,
      out:{sepNews:cvOut(N),sepMeds:scOut(M),sepDic:cvOut(D)},open:{news:!!N,sofa:!!src&&any,tx:sepsis||/kemungkinan/.test(st),meds:false,dic:!!D,tb:src==='tb'}};
  },
  note:'Sepsis = infeksi dengan kenaikan SOFA ≥2 dari nilai awal. Bila nilai awal tidak diketahui, aplikasi menganggapnya 0. SOFA-2 masih memerlukan validasi lokal.',
  refs:'Surviving Sepsis Campaign 2026. Singer M, dkk. JAMA. 2016;315:801–10 (Sepsis-3). Ranzani OT, dkk. JAMA. 2025 (SOFA-2). Shapiro NI, dkk. Crit Care Med. 2003;31:670–5 (MEDS). Taylor FB Jr, dkk. Thromb Haemost. 2001;86:1327–30 (ISTH).'};
// ---------- Kalkulator umum: IMT, ALC, CrCl, QTc ----------
const gaugeHtml=(v,min,max,cuts,labs)=>`<div class="cr-g" aria-hidden="true" style="background:linear-gradient(90deg,${cuts.map(([to,c],i)=>`${c} ${i?((cuts[i-1][0]-min)/(max-min)*100).toFixed(1):0}% ${((to-min)/(max-min)*100).toFixed(1)}%`).join(',')})"><i style="left:${Math.max(0,Math.min(100,(v-min)/(max-min)*100))}%"></i></div><div class="cr-gl" aria-hidden="true">${labs.map(x=>`<span>${x}</span>`).join('')}</div>`;
const G_OK='#5b8a3c',G_MID='#c68b17',G_BAD='#6d28d9',G_LOW='#00a3af', SEXS=[['m','Laki-laki'],['f','Perempuan']];
const cgCrCl=(age,w,cr,sex)=>(140-age)*w/(72*cr)*(sex==='f'?0.85:1);
HUBS.bmi={p:'im',intake:f=>blk('Data tubuh',grid(numField('imW','Berat badan (kg)',f,'mis. 62'),numField('imH','Tinggi badan (cm)',f,'mis. 165'))),mods:()=>[],
  calc(x){ const w=x.n('imW',20,300,'Berat badan'), h=x.n('imH',100,230,'Tinggi badan')/100, b=w/(h*h); if(!ok(b)) return {box:'Isi berat dan tinggi badan.',dx:'Isi data untuk menyusun ringkasan.',open:{}};
    const [k,p]=b<18.5?['Berat badan kurang','Cari penyebab malnutrisi (TB, PPOK, kanker) dan rencanakan dukungan nutrisi.']:b<23?['Normal','Pertahankan asupan dan aktivitas.']:b<25?['Berat badan berlebih','Atur asupan dan tingkatkan aktivitas.']:b<30?['Obesitas I','Turunkan berat badan; skrining apnea tidur bila bergejala.']:['Obesitas II','Turunkan berat badan terstruktur; skrining apnea tidur dan hipoventilasi. Dosis obat perlu berat badan terkoreksi.'];
    return {box:`<b>${fmt(b)} kg/m²: ${k}</b>${gaugeHtml(b,15,35,[[18.5,G_LOW],[23,G_OK],[25,G_MID],[35,G_BAD]],['<18,5','18,5–22,9','23–24,9','≥25'])}Berat badan pada IMT normal: ${fmt(18.5*h*h)}–${fmt(22.9*h*h)} kg.`,dx:`IMT ${fmt(b)} kg/m², ${k.toLowerCase()} (WHO Asia-Pasifik)`,plan:[p],open:{}}; },
  refs:'World Health Organization, IASO, IOTF. The Asia-Pacific perspective: redefining obesity and its treatment. 2000.'};
HUBS.alc={p:'al',intake:f=>blk('Hitung jenis leukosit',grid(numField('alW','Leukosit (×10³/µL)',f,'mis. 8,4'),numField('alP','Limfosit (%)',f,'mis. 20'))),mods:()=>[],
  calc(x){ const a=x.n('alW',0.1,500,'Leukosit')*10*x.n('alP',0,100,'Limfosit'); if(!ok(a)) return {box:'Isi leukosit dan persentase limfosit.',dx:'Isi data untuk menyusun ringkasan.',open:{}};
    const [k,p]=a>=1000?['tidak ada limfopenia',['Rentang lazim dewasa sekitar 1.000–4.800 sel/µL.']]:a>=500?['limfopenia ringan–sedang',['Ulangi bila menetap; tinjau obat, infeksi virus, dan status gizi.','Tawarkan pemeriksaan HIV bila penyebab tidak jelas.']]:['limfopenia berat',['Periksa HIV dan CD4; cari keganasan, obat imunosupresif, dan penyakit kritis.','Nilai kebutuhan profilaksis infeksi oportunistik.']];
    return {box:`<b>${fmt(a,0)} sel/µL: ${k}</b>${gaugeHtml(a,0,3000,[[500,G_BAD],[1000,G_MID],[3000,G_OK]],['<500','500–999','≥1.000'])}`,dx:`ALC ${a.toFixed(0)} sel/µL, ${k}`,plan:p,open:{}}; },
  note:'ALC hanya memperkirakan CD4 secara kasar dan tidak menggantikan pemeriksaan CD4.',refs:'Common Terminology Criteria for Adverse Events (CTCAE) v5.0 untuk batas limfopenia.'};
HUBS.egfr={p:'cg',intake:f=>blk('Data pasien',grid(numField('cgAge','Usia (tahun)',f,'mis. 58'),numField('cgW','Berat badan (kg)',f,'mis. 60'),numField('cgCr','Kreatinin serum (mg/dL)',f,'mis. 0,9'),selField('cgSex','Jenis kelamin',SEXS,f),numField('cgMe','CrCl terukur, urine 24 jam (mL/menit, opsional)',f))+chkField('cgAki','Gagal ginjal akut atau kreatinin belum stabil',f)),mods:()=>[],
  calc(x){ const c=cgCrCl(x.n('cgAge',15,110,'Usia'),x.n('cgW',20,300,'Berat badan'),x.n('cgCr',0.1,25,'Kreatinin'),x.s('cgSex')), m=x.n('cgMe',0,250,'CrCl terukur'); if(!ok(c)) return {box:'Isi usia, berat badan, dan kreatinin.',dx:'Isi data untuk menyusun ringkasan.',open:{}};
    const k=c>=90?'normal':c>=60?'menurun ringan':c>=30?'menurun sedang':c>=15?'menurun berat':'gagal ginjal', warn=[]; if(x.c('cgAki')) warn.push('Estimasi tidak valid saat kreatinin belum stabil; dosis mengikuti kondisi klinis dan pemantauan kadar.'); if(ok(m)) warn.push(`CrCl terukur ${fmt(m)} mL/menit, selisih ${fmt(m-c)} mL/menit dari estimasi.`);
    return {box:`<b>${c.toFixed(1)} mL/menit: ${k}</b>${gaugeHtml(c,0,120,[[15,G_BAD],[30,'#a7418f'],[60,G_MID],[120,G_OK]],['<15','15–29','30–59','≥60'])}`,dx:`CrCl ${c.toFixed(1)} mL/menit (Cockcroft–Gault), fungsi ginjal ${k}`,plan:[c<=60?'Periksa kebutuhan penyesuaian dosis atau interval obat.':'Umumnya tidak perlu penyesuaian dosis.','Sisplatin umumnya memerlukan CrCl >60 mL/menit.'],warn,open:{}}; },
  after(){ hubEl('cgPlan').insertAdjacentHTML('beforeend','<button type="button" class="mini-btn" onclick="openCustom(\'dosis\')">Hitung penyesuaian dosis antimikroba</button>'); },
  refs:'Cockcroft DW, Gault MH. Prediction of creatinine clearance from serum creatinine. Nephron. 1976;16(1):31–41.'};
const QTC_F={bazett:['Bazett',(q,r)=>q/Math.sqrt(r)],fridericia:['Fridericia',(q,r)=>q/Math.cbrt(r)],framingham:['Framingham',(q,r)=>q+154*(1-r)],hodges:['Hodges',(q,r)=>q+1.75*(60/r-60)],rautaharju:['Rautaharju',(q,r)=>q*(120+60/r)/180]};
HUBS.qtc={p:'qt',intake:f=>blk('Data EKG',grid(selField('qtMode','Cara mengukur QT',[['ms','Milidetik'],['box','Kotak kecil']],f),numField('qtV','QT terukur',f,'mis. 400 ms atau 10 kotak'),numField('qtHr','Laju jantung (denyut/menit)',f,'mis. 75'),selField('qtSex','Jenis kelamin',SEXS,f),selField('qtF','Rumus',Object.entries(QTC_F).map(([k,v])=>[k,v[0]]),f)))+'<p class="tn-note">Pada 25 mm/detik, 1 kotak kecil = 40 ms. Jangan mengikutkan gelombang U.</p>',mods:()=>[],
  calc(x){ const q=x.n('qtV',1,1000,'QT')*(x.s('qtMode')==='box'?40:1), hr=x.n('qtHr',20,300,'Laju jantung'), r=60/hr; if(!ok(q)||!ok(r)) return {box:'Isi QT dan laju jantung.',dx:'Isi data untuk menyusun ringkasan.',open:{}};
    const [n,fn]=QTC_F[x.s('qtF')], c=fn(q,r), up=x.s('qtSex')==='f'?460:450, k=c<350?'memendek':c<=up?'normal':c<=500?'memanjang':'memanjang bermakna';
    return {box:`<b>QTc ${c.toFixed(0)} ms: ${k}</b>${gaugeHtml(c,320,560,[[350,G_LOW],[up,G_OK],[500,G_MID],[560,G_BAD]],['<350',`≤${up}`,`${up+1}–500`,'>500'])}Rumus ${n}, RR ${r.toFixed(2)} detik. ${Object.values(QTC_F).filter(f=>f[0]!==n).map(f=>`${f[0]} ${f[1](q,r).toFixed(0)}`).join(', ')} ms.`,dx:`QTc ${c.toFixed(0)} ms (${n}), ${k}`,
      plan:c>500?['Hentikan obat pemanjang QT; pertahankan K ≥4 mEq/L dan Mg ≥2 mg/dL.','Pantau EKG kontinu karena risiko torsades de pointes meningkat.']:c>up?['Koreksi kalium, magnesium, dan kalsium; tinjau obat pemanjang QT (makrolid, fluorokuinolon, bedakuilin, klofazimin, azol).','Ulangi EKG setelah koreksi atau setelah obat baru.']:c<350?['Ukur ulang dan pertimbangkan sindrom QT pendek atau hiperkalsemia.']:['Tidak ada pemanjangan QT.'],warn:hr>100||hr<60?['Bazett kurang akurat pada takikardia atau bradikardia; utamakan Fridericia.']:[],open:{}}; },
  refs:'Rautaharju PM, Surawicz B, Gettes LS. AHA/ACCF/HRS recommendations for the standardization and interpretation of the electrocardiogram, part IV. Circulation. 2009;119(10):e241–50.'};
// ---------- Koreksi elektrolit, transfusi, INR, dan penunjang ----------
// volume (L) cairan ber-Na s agar Na naik d mmol/L: Adrogué–Madias untuk volume bebas (tbw liter)
const naVol=(na,tbw,s,d)=>d*tbw/(s-na-d);
// PCC empat faktor menurut INR sebelum terapi; berat dihitung maksimal 100 kg
const pccDose=(inr,w)=>{ const [d,m]=inr<4?[25,2500]:inr<=6?[35,3500]:[50,5000]; return {d,u:Math.min(d*Math.min(w,100),m)}; };
// [id, label, singkat, MAP turun [min,maks] % atau null, sasaran, obat]
const HT_ORG=[['','Belum dinilai'],['none','Tidak ada'],
  ['enc','Ensefalopati hipertensif','ensefalopati hipertensif',[20,25],'dalam jam pertama','nic'],
  ['ich','Perdarahan intraserebral','perdarahan intraserebral',null,'','nic'],
  ['isr','Stroke iskemik, akan atau sudah reperfusi','stroke iskemik dengan reperfusi',null,'TD <185/110 mmHg sebelum trombolisis, lalu <180/105 mmHg selama 24 jam','nic'],
  ['isn','Stroke iskemik tanpa reperfusi','stroke iskemik tanpa reperfusi',[0,15],'dalam 24 jam pertama','nic'],
  ['acs','Sindrom koroner akut','sindrom koroner akut',null,'sistolik <140 mmHg segera','ntg'],
  ['ed','Edema paru akut','edema paru akut',null,'sistolik <140 mmHg segera','ntg'],
  ['ao','Diseksi aorta','diseksi aorta',null,'sistolik <120 mmHg dan nadi <60 kali/menit dalam jam pertama','lab'],
  ['ec','Preeklamsia berat atau eklamsia','preeklamsia berat atau eklamsia',null,'sistolik <160 dan diastolik <105 mmHg','nic'],
  ['ren','Gangguan ginjal akut','gangguan ginjal akut',[20,25],'dalam 3–24 jam','nic'],
  ['oth','Lainnya, mis. retinopati berat','kerusakan organ target',[0,25],'dalam jam pertama, lalu sekitar 160/100 mmHg dalam 2–6 jam, dan normal dalam 24–48 jam','nic']];
// PRC (mL): 4 mL/kg menaikkan Hb sekitar 1 g/dL; trombosit: 1 kantong donor acak (±60 mL) per 10 kg
const prcVol=(w,hb,t)=>4*w*(t-hb), tcUnit=w=>Math.ceil(w/10);
HUBS.elektrolit={p:'el',dxT:'Ringkasan Koreksi',
  intake:f=>blk('1. Pasien',grid(numField('elW','Berat badan (kg)',f,'mis. 60'),selField('elSex','Jenis kelamin',SEXS,f),selField('elVol','Status volume',[['','Belum dinilai'],['hipo','Hipovolemia'],['eu','Euvolemia'],['hiper','Hipervolemia (edema, asites, gagal jantung)']],f))+chkField('elRen','Gangguan ginjal berat atau oliguria',f))+
    blk('2. Elektrolit, glukosa, dan pH (isi yang tersedia)',grid(numField('elNa','Natrium (mEq/L)',f),numField('elK','Kalium (mEq/L)',f),numField('elCl','Klorida (mEq/L)',f),numField('elGlu','Glukosa darah (mg/dL)',f),numField('elCa','Kalsium total (mg/dL)',f),numField('elAlb','Albumin (g/dL)',f),numField('elMg','Magnesium (mg/dL)',f),numField('elH','HCO3− (mmol/L)',f),numField('elPh','pH arteri',f,'mis. 7,32'))+
      `<div id="elNaW">${selField('elNaS','Gejala hiponatremia',[['','Tidak ada atau ringan'],['sed','Sedang: mual tanpa muntah, bingung, nyeri kepala'],['ber','Berat: muntah, kejang, distres kardiorespirasi, somnolen, atau GCS ≤8']],f)}${chkField('elOds','Risiko demielinasi osmotik: malnutrisi, alkohol, atau penyakit hati lanjut',f)}</div>`+
      `<div id="elKW">${chkField('elEkg','Perubahan EKG atau aritmia',f)}${chkField('elSx','Kelemahan otot, tetani, atau kejang',f)}</div><div id="elAkW">${selField('elAk','Akses kalium intravena',[['per','Vena perifer, tanpa monitor EKG'],['sen','Vena sentral dengan monitor EKG kontinu']],f)}</div>`+
      `<div id="elConW">${selField('elCon','Kesadaran',[['','Sadar penuh, dapat menelan'],['som','Mengantuk, bingung, atau sulit menelan'],['kom','Stupor, koma, atau kejang']],f)}</div><div id="elLoW">${chkField('elIv','Akses intravena belum ada',f)}${chkField('elSu','Memakai sulfonilurea atau insulin kerja panjang',f)}</div>`+
      `<div id="elHiW">${grid(numField('elKet','Beta-hidroksibutirat (mmol/L)',f,'mis. 4,5'),selField('elUk','Keton urine',[['','Belum diperiksa'],['neg','Negatif atau 1+'],['pos','2+ atau lebih']],f))}${chkField('elDm','Riwayat diabetes',f)}</div>`)+
    blk('3. Hemoglobin dan trombosit',grid(numField('elHb','Hemoglobin (g/dL)',f,'mis. 6,5'),numField('elTt','Target Hb setelah transfusi (g/dL, opsional)',f,'otomatis'),numField('elPl','Trombosit (×10³/µL)',f,'mis. 45'),numField('elMcv','MCV (fL, opsional)',f))+selField('elBs','Keadaan perdarahan dan trombosit',[['','Tidak ada'],['bl','Perdarahan aktif'],['crit','Perdarahan otak atau area kritis lain'],['den','Dengue tanpa perdarahan mayor'],['im','TTP, HIT, atau ITP']],f)+chkField('elCor','Penyakit kardiovaskular',f))+
    blk('4. INR dan rencana tindakan',grid(numField('elInr','INR',f,'mis. 2,5'),selField('elWar','Memakai warfarin?',[['no','Tidak'],['yes','Ya']],f),selField('elPro','Rencana tindakan',[['','Tidak ada'],['low','Risiko perdarahan rendah, mis. torakosentesis'],['high','Risiko perdarahan tinggi, mis. biopsi paru'],['lp','Pungsi lumbal'],['sur','Operasi mayor']],f))+
      `<div id="elWarW">${grid(selField('elTar','Target INR',[['2','2,0–3,0'],['2.5','2,5–3,5']],f),selField('elBl','Perdarahan',[['','Tidak ada'],['min','Minor'],['maj','Mayor atau mengancam jiwa']],f))}</div>`+chkField('elLiv','Penyakit hati kronik',f))+
    blk('5. Tekanan darah',grid(numField('elSb','Sistolik (mmHg)',f,'mis. 210'),numField('elDb','Diastolik (mmHg)',f,'mis. 125'))+`<div id="elHtW">${selField('elOrg','Kerusakan organ target akut',HT_ORG.map(o=>[o[0],o[1]]),f)}${chkField('elAsm','Asma, PPOK dengan bronkospasme, bradikardia, atau blok AV',f)}</div>`),
  mods:f=>[['gl','Hipoglikemia dan hiperglikemia','<div id="elGlO"></div>'],['ht','Hipertensi urgensi dan emergensi','<div id="elHtO"></div>'],['na','Natrium','<div id="elNaO"></div>'],['k','Kalium','<div id="elKO"></div>'],['cl','Klorida','<div id="elClO"></div>'],['ca','Kalsium dan magnesium','<div id="elCaO"></div>'],['hc','Bikarbonat','<div id="elHO"></div>'],['inr','Tata laksana INR','<div id="elInrO"></div>'],
    ['os','Osmolalitas serum','<p class="tn-note">Natrium dan glukosa diambil dari isian utama.</p>'+grid(numField('elUr','Ureum (mg/dL)',f),numField('elOs','Osmolalitas terukur (mOsm/kg, opsional)',f))+'<div id="elOsO"></div>'],
    ['fe','FENa pada gangguan ginjal akut','<p class="tn-note">Natrium serum diambil dari isian utama.</p>'+grid(numField('elCr','Kreatinin serum (mg/dL)',f),numField('elUNa','Natrium urine (mEq/L)',f),numField('elUCr','Kreatinin urine (mg/dL)',f))+'<div id="elFeO"></div>'],
    ['hb','Anemia dan volume transfusi','<div id="elHbO"></div><h4>Defisit besi (Ganzoni)</h4>'+numField('elHbT','Target Hb untuk terapi besi (g/dL)',f)+'<div id="elFeD"></div>'],['pl','Trombosit','<div id="elPlO"></div>'],
    ['cp','Skor Child-Pugh','<p class="tn-note">Albumin dan INR diambil dari isian utama.</p>'+grid(numField('elBil','Bilirubin total (mg/dL)',f),selField('elAsc','Asites',[[1,'Tidak ada'],[2,'Ringan atau terkendali diuretik'],[3,'Sedang sampai berat meski diuretik']],f),selField('elEnc','Ensefalopati',[[1,'Tidak ada'],[2,'Derajat 1–2'],[3,'Derajat 3–4']],f))+'<div id="elCpO"></div>']],
  calc(x){
    const w=x.n('elW',30,250,'Berat badan'), tbw=w*(x.s('elSex')==='f'?.5:.6), vol=x.s('elVol'), ren=x.c('elRen'), ekg=x.c('elEkg'), sx=x.c('elSx'), liv=x.c('elLiv');
    const na=x.n('elNa',90,200,'Natrium'), k=x.n('elK',1,10,'Kalium'), cl=x.n('elCl',50,160,'Klorida'), glu=x.n('elGlu',20,2000,'Glukosa'), ca=x.n('elCa',3,20,'Kalsium'), alb=x.n('elAlb',.5,6,'Albumin'), mg=x.n('elMg',.2,15,'Magnesium'), h=x.n('elH',2,70,'HCO3'), ph=x.n('elPh',6.5,7.9,'pH'), inr=x.n('elInr',.5,20,'INR');
    const ur=x.n('elUr',1,600,'Ureum'), osT=x.n('elOs',150,500,'Osmolalitas terukur'), eff=2*na+glu/18, os=eff+ur/6;
    const D=[], now=[], plan=[], warn=[], O={}, needW=ok(w)?'':'Isi berat badan untuk menghitung dosis.', P=(id,a)=>{O[id]=liHtml(a.filter(Boolean));};
    // Glukosa: KAD dan HHS menurut konsensus ADA/EASD 2024
    const sb=x.n('elSb',50,300,'Sistolik'), db=x.n('elDb',20,200,'Diastolik'), hypo=glu<70, dm=x.c('elDm'), con=x.s('elCon'), bo=x.n('elKet',0,25,'Beta-hidroksibutirat'), uk=x.s('elUk'), ketK=ok(bo)||!!uk, ket=ok(bo)?bo>=3:uk==='pos', acK=ph<7.3||h<18, hyO=glu>=600&&(eff>300||os>320);
    const dka=!hypo&&ok(glu)&&(glu>=200||dm)&&ket&&acK, hhs=hyO&&!dka&&!(ph<7.3)&&!(h<15)&&!(bo>=3), kri=dka||hhs, hold=k<3.5, frag=vol==='hiper'||ren||x.c('elCor')||(sb>=140&&/^(ed|acs)$/.test(x.s('elOrg'))), G=[];
    if(hypo){
      const ivg='glukosa 20 g IV dalam 15 menit: D10% 200 mL atau D20% 100 mL', inj=con==='kom'||con==='som';
      D.push(`hipoglikemia${inj?' dengan gangguan kesadaran':''} (glukosa ${fmt(glu,0)} mg/dL)`);
      now.push(inj?`Hipoglikemia: ${x.c('elIv')?`glukagon 1 mg IM satu kali bila tersedia sambil memasang akses IV, lalu ${ivg}`:ivg}. Hentikan infus insulin bila sedang berjalan. Periksa ulang glukosa setelah 10 menit; ulangi bila masih <70 mg/dL.`:'Hipoglikemia: karbohidrat cepat serap 15–20 g per oral (3–4 sendok teh munjung gula dalam air atau 150–200 mL jus buah). Periksa ulang setelah 10–15 menit; ulangi sampai tiga kali, lalu beralih ke glukosa IV.');
      if(x.c('elSu')) warn.push('Sulfonilurea atau insulin kerja panjang: hipoglikemia dapat berulang 24–36 jam, lebih lama pada gangguan ginjal; pantau dan pertimbangkan infus glukosa kontinu.');
      G.push('D40% 50 mL juga berisi 20 g glukosa, tetapi risiko flebitis dan ekstravasasi lebih besar; utamakan D10% atau D20%.',frag&&'Gangguan ginjal atau jantung: pilih volume terkecil (D20%).','Setelah glukosa >70 mg/dL dan pasien pulih: karbohidrat kerja panjang 20 g (40 g bila mendapat glukagon). Bila puasa, pertimbangkan D10% 100 mL/jam.','Glukagon kurang efektif pada malnutrisi, penyakit hati, alkohol, atau sulfonilurea.','Jangan melewatkan dosis insulin berikutnya; tinjau dosis yang menyebabkan hipoglikemia. Pantau glukosa 24–48 jam.','Pada pasien tanpa diabetes, cari sepsis, insufisiensi adrenal, gagal hati, atau obat.');
    } else if(kri){
      const g=ph<7||h<10||bo>6||con==='kom'?'berat':ph<=7.25||h<15||con==='som'?'sedang':'ringan', mix=dka&&hyO, rate=dka?.1:.05, u=v=>ok(w)?` = ${fmt(v*w)} unit/jam`:'', sure=dka||(ketK&&ok(ph)&&ok(h));
      D.push(dka?`ketoasidosis diabetik ${g}${mix?' dengan hiperosmolalitas (campuran KAD dan HHS)':glu<200?' euglikemik':''} (glukosa ${fmt(glu,0)} mg/dL)`:`${sure?'':'kemungkinan '}keadaan hiperglikemia hiperosmolar (glukosa ${fmt(glu,0)} mg/dL, osmolalitas efektif ${fmt(eff,0)} mOsm/kg)`);
      now.push(`${dka?'KAD':'HHS'}, cairan: ${frag?'bolus kristaloid isotonik 250 mL berulang dengan pemantauan hemodinamik ketat karena risiko kelebihan cairan':'NaCl 0,9% atau kristaloid seimbang 500–1.000 mL/jam selama 2–4 jam pertama'}.`);
      now.push(hold?`Kalium ${fmt(k)} mEq/L: tunda insulin sampai K >3,5 mEq/L; ganti kalium 10 mEq/jam.`:`${dka?'KAD':'HHS'}, insulin reguler IV ${fmt(rate,2)} unit/kg/jam${u(rate)}${ok(k)?'':', hanya setelah K diketahui dan >3,5 mEq/L'}.`);
      if(!hold) plan.push(k>=5?'Kalium ≥5,0 mEq/L: belum perlu penggantian; periksa ulang 2 jam setelah insulin dimulai, lalu tiap 4 jam.':'Kalium: tambahkan 20–30 mEq per liter cairan saat K <5,0 mEq/L; sasaran 4–5 mEq/L. Periksa 2 jam setelah insulin dimulai, lalu tiap 4 jam.');
      plan.push(dka?`${glu<250?'Glukosa sudah <250 mg/dL: tambahkan sekarang':'Saat glukosa <250 mg/dL: tambahkan'} dekstrosa 5–10% dan turunkan insulin menjadi 0,05 unit/kg/jam${u(.05)}; sasaran sekitar 200 mg/dL sampai ketoasidosis teratasi.`:'Turunkan glukosa maksimal 90–120 mg/dL per jam, osmolalitas 3–8 mOsm/kg per jam, dan Na maksimal 10 mEq/L dalam 24 jam.','Cari pencetus: infeksi, putus insulin, infark miokard, glukokortikoid, atau penghambat SGLT2.');
      if(g==='berat'&&dka||con==='kom') plan.push('Rawat di ICU.');
      if(!sure) warn.push('Lengkapi keton, pH, dan HCO3 untuk memastikan HHS dan menyingkirkan KAD.');
      if(ren&&!hold) warn.push('Gangguan ginjal atau oliguria: kurangi penggantian kalium pada krisis hiperglikemia dan periksa kadar lebih sering.');
      G.push(dka&&`Derajat ${g}: ringan pH >7,25 atau HCO3 15–18; sedang pH 7,00–7,25 atau HCO3 10–<15; berat pH <7,00, HCO3 <10, keton >6 mmol/L, atau stupor.`,dka&&g!=='berat'&&!mix&&'KAD ringan atau sedang tanpa penyulit dapat memakai insulin kerja cepat subkutan tiap 1–2 jam menurut protokol rumah sakit.',!dka&&'Bila keton 3 mmol/L atau lebih, atau ada asidosis, pakai insulin 0,1 unit/kg/jam seperti KAD.','NaCl 0,45% hanya bila osmolalitas tidak turun meski cairan dan insulin cukup. Ganti defisit cairan dalam 24–48 jam.',dka?'Teratasi bila keton <0,6 mmol/L dan pH ≥7,3 atau HCO3 ≥18 mmol/L, idealnya glukosa <200 mg/dL.':'Teratasi bila osmolalitas <300 mOsm/kg, glukosa <250 mg/dL, urine >0,5 mL/kg/jam, dan kesadaran membaik.',`Beralih ke subkutan: beri insulin basal 1–2 jam sebelum infus dihentikan. Kebutuhan harian ${ok(w)?`sekitar ${fmt(.5*w,0)}–${fmt(.6*w,0)} unit (0,5–0,6 unit/kg), atau ${fmt(.3*w,0)} unit (0,3 unit/kg)`:'0,5–0,6 unit/kg, atau 0,3 unit/kg'} bila rentan hipoglikemia, mis. gangguan ginjal.`,'Fosfat hanya diganti bila <1,0 mmol/L disertai kelemahan otot atau gangguan napas atau jantung.');
    } else if(glu>=180){
      D.push(`hiperglikemia (glukosa ${fmt(glu,0)} mg/dL)`);
      plan.push(glu>=250||acK||ket?`Hiperglikemia belum memenuhi kriteria KAD atau HHS${ketK&&ok(ph+h+na)?'':' dengan data yang ada; lengkapi keton, pH, HCO3, dan natrium'}. ${ket||acK?'Nilai ulang segera karena ada ketosis atau HCO3/pH rendah.':'Hidrasi, lalu insulin subkutan basal dan koreksi.'}`:'Hiperglikemia pada pasien rawat inap: mulai atau sesuaikan insulin bila glukosa menetap ≥180 mg/dL pada dua pemeriksaan dalam 24 jam; sasaran 100–180 mg/dL, atau 140–180 mg/dL di ICU.');
      G.push('KAD: glukosa ≥200 mg/dL atau riwayat diabetes, keton ≥3 mmol/L (atau urine ≥2+), dan pH <7,3 atau HCO3 <18 mmol/L.','HHS: glukosa ≥600 mg/dL, osmolalitas efektif >300 atau total >320 mOsm/kg, keton <3 mmol/L, pH ≥7,3, dan HCO3 ≥15 mmol/L.');
    } else G.push(ok(glu)?`Glukosa ${fmt(glu,0)} mg/dL: tidak ada hipoglikemia atau krisis hiperglikemia.${acK&&!ket?' Pada pengguna penghambat SGLT2 dengan asidosis, periksa keton.':''}`:'Isi glukosa darah.');
    P('elGlO',G);
    // Tekanan darah
    const org=x.s('elOrg'), ho=HT_ORG.find(o=>o[0]===org), map=(sb+2*db)/3, htK=sb>180||db>120, dmg=!!ho[2], htIn=sb>=140||db>=90, H=[], asm=x.c('elAsm');
    // ambang terapi per keadaan; selebihnya memakai batas krisis
    const htT=htIn&&dmg&&({ich:sb>=140,isn:sb>=220||db>=120,isr:sb>=185||db>=110,ao:sb>=120,ec:sb>=160||db>=110,acs:sb>160||db>100,ed:sb>160||db>100}[org]??htK), emg=dmg&&htT, urg=htK&&!dmg, preg=org==='ec';
    if(db>=sb) warn.push('Diastolik harus lebih rendah daripada sistolik; periksa isian tekanan darah.');
    else if(emg){
      const m=ho[3], tg=org==='ich'?(sb>220?'sistolik diturunkan bertahap, tidak di bawah 130 mmHg':'sistolik 130–140 mmHg dalam 30–60 menit, idealnya dalam 6 jam sejak awitan'):m?`MAP turun ${m[0]?`${m[0]}–${m[1]}`:`maksimal ${m[1]}`}%${ok(map)?` (dari ${fmt(map,0)} menjadi ${m[0]?`${fmt(map*(1-m[1]/100),0)}–${fmt(map*(1-m[0]/100),0)}`:`tidak kurang dari ${fmt(map*(1-m[1]/100),0)}`} mmHg)`:''} ${ho[4]}`:ho[4];
      const nic='nikardipin IV mulai 5 mg/jam, naikkan 2,5 mg/jam tiap 5–15 menit, maksimal 15 mg/jam', ntg='nitrogliserin IV mulai 5 mcg/menit, naikkan tiap 5 menit, maksimal 200 mcg/menit', lab='labetalol IV 20 mg, lalu 20–80 mg tiap 10 menit bila tersedia';
      const nm=htK?'hipertensi emergensi':'tekanan darah di atas sasaran'; D.push(`${nm} ${htK?'dengan':'pada'} ${ho[2]} (TD ${fmt(sb,0)}/${fmt(db,0)} mmHg)`);
      now.push(`${cap1(nm)}: ${tg}. ${cap1(ho[5]==='ntg'?ntg:ho[5]==='lab'?(asm?'penyekat beta berisiko pada pasien ini; tentukan obat pengendali nadi bersama kardiologi, lalu '+nic:lab+' untuk mengendalikan nadi lebih dahulu; tambahkan '+nic+' bila sistolik belum tercapai'):nic)}. Rawat di ICU dengan pemantauan TD kontinu.`);
      if(preg) plan.push('Preeklamsia berat atau eklamsia: MgSO4 menurut protokol obstetri dan konsultasi obstetri segera. Hindari ACEi, ARB, dan nitroprusid.');
      if(org==='ao') plan.push('Diseksi aorta: atasi nyeri, CT angiografi, dan konsultasi bedah toraks kardiovaskular segera.');
      if(org==='ich') plan.push('Perdarahan intraserebral: konsultasi bedah saraf dan pulihkan koagulasi bila memakai antikoagulan.');
      if(org==='isn'||org==='isr') plan.push('Stroke iskemik: hindari penurunan TD yang cepat di luar sasaran.');
      H.push(ok(map)&&`MAP ${fmt(map,0)} mmHg = (sistolik + 2 × diastolik) ÷ 3.`,'Nikardipin tidak dipakai pada gagal jantung akut. Nitroprusid: risiko toksisitas sianida pada dosis >2 mcg/kg/menit.',ho[5]!=='lab'&&org!=='ed'&&!asm&&`Pilihan lain: ${lab}.`,'Penyekat beta dihindari pada asma, bradikardia, blok AV, dan gagal jantung akut.','Periksa kreatinin, urinalisis, EKG, troponin, foto toraks, funduskopi, dan CT kepala sesuai gejala.','Mulai obat oral saat TD stabil, lalu turunkan infus bertahap.');
    } else if(urg){
      const known=org==='none';
      D.push(`${known?'hipertensi urgensi':'krisis hipertensi, kerusakan organ target belum dinilai'} (TD ${fmt(sb,0)}/${fmt(db,0)} mmHg)`);
      if(!known) plan.push('Krisis hipertensi: nilai segera kerusakan organ target (saraf, jantung, paru, ginjal, mata, aorta, kehamilan). Bila ada, tatalaksana sebagai emergensi.');
      plan.push(`${known?'Hipertensi urgensi':'Bila tidak ada kerusakan organ (urgensi)'}: ulangi pengukuran setelah istirahat, atasi nyeri dan cemas, lalu lanjutkan atau sesuaikan obat oral. Turunkan TD bertahap ke sekitar 160/100 mmHg dalam 24–48 jam; tanpa obat IV.`);
      H.push(k>5?'Kalium tinggi: hindari kaptopril; pilih amlodipin atau penyekat kalsium lain.':`Kaptopril 25 mg oral adalah pilihan yang lazim; onset 15–60 menit.${ren?' Hati-hati pada gangguan ginjal.':''} Hindari pada kehamilan, stenosis arteri renalis bilateral, dan hiperkalemia.`,'Jangan memberi nifedipin kerja singkat oral atau sublingual karena TD dapat turun mendadak.','MAP tidak turun lebih dari 25% dalam beberapa jam pertama. Kontrol rawat jalan dalam beberapa hari.');
    } else if(htIn){
      D.push(`tekanan darah tinggi (TD ${ok(sb)?fmt(sb,0):'?'}/${ok(db)?fmt(db,0):'?'} mmHg)`);
      plan.push(dmg?`Tekanan darah belum mencapai ambang terapi akut untuk ${ho[2]}; obati penyakit dasarnya dan pantau TD.`:'Tekanan darah belum pada rentang krisis (>180/120 mmHg): ulangi pengukuran dan atur obat oral.');
    }
    if(!H.length) H.push(ok(sb)||ok(db)?'Emergensi ditentukan oleh kerusakan organ target akut, bukan oleh angka TD saja.':'Isi tekanan darah.');
    P('elHtO',H);
    // Natrium
    const naC=glu>400?na+.024*(glu-100):glu>100?na+.016*(glu-100):na, low=naC<135, high=naC>145, trans=na<135&&!low, sev=naC<125?'berat':naC<130?'sedang':'ringan', s=x.s('elNaS'), ods=x.c('elOds')||liv||na<105||k<3.5, lim=ods?8:10, corr=naC!==na?`Na terkoreksi glukosa ${fmt(naC)} mEq/L.`:'';
    if(low){
      D.push(`hiponatremia ${sev}${s?` dengan gejala ${s==='ber'?'berat':'sedang'}`:''} (Na ${fmt(na)} mEq/L)`);
      if(s) now.push(`Hiponatremia bergejala: NaCl 3% 150 mL IV dalam 20 menit, lalu periksa Na.${s==='ber'?' Ulangi sampai dua kali atau sampai Na naik 5 mEq/L.':''} Hentikan bila gejala membaik.`);
      else plan.push({hipo:'Hiponatremia hipovolemik: NaCl 0,9% dan atasi penyebab kehilangan cairan.',eu:'Hiponatremia euvolemik: restriksi cairan; periksa osmolalitas serum, osmolalitas urine, dan natrium urine untuk SIADH, terutama pada KPKSK, TB, atau pneumoni.',hiper:'Hiponatremia hipervolemik: restriksi cairan dan obati penyakit dasar.'}[vol]||'Hiponatremia: tentukan status volume; periksa osmolalitas serum, osmolalitas urine, dan natrium urine.');
      plan.push(`Batas kenaikan Na: ${lim} mEq/L dalam 24 jam pertama (Na tidak melewati ${fmt(na+lim)} mEq/L), lalu maksimal 8 mEq/L tiap 24 jam sampai 130 mEq/L.`);
      const v=d=>fmt(naVol(na,tbw,513,d)*1000,0);
      P('elNaO',[corr,s&&(ok(w)?`Perkiraan volume NaCl 3%: ${v(5)} mL untuk naik 5 mEq/L; ${v(lim)} mL mencapai batas 24 jam (Adrogué–Madias, air tubuh ${fmt(tbw)} L).`:needW),s&&w<=60&&`Berat badan ≤60 kg: koreksi berlebih lebih sering; pertimbangkan bolus 2 mL/kg (${fmt(2*w,0)} mL).`,ods&&`Risiko demielinasi osmotik (${[na<105&&'Na <105',k<3.5&&'hipokalemia',(x.c('elOds')||liv)&&'faktor klinis'].filter(Boolean).join(', ')}): sasaran 4–6 mEq/L per hari, batas 8 mEq/L.`,'Rumus sering meremehkan kenaikan Na sebenarnya. Periksa Na setelah tiap bolus, pada jam ke-6 dan ke-12, lalu tiap hari sampai stabil.','Bila koreksi berlebih: hentikan cairan hipertonik, pantau urine, dan konsultasikan pemberian cairan bebas elektrolit dengan atau tanpa desmopresin.']);
      if(k<3.5) warn.push('Penggantian kalium ikut menaikkan natrium; hitung dalam batas koreksi 24 jam.');
    } else if(high){
      const def=tbw*(naC/140-1), v=def*Math.min(1,10/(naC-140));
      D.push(`hipernatremia (Na ${fmt(na)} mEq/L${corr?`, terkoreksi glukosa ${fmt(naC)}`:''})`);
      plan.push(kri?'Hipernatremia pada krisis hiperglikemia: dahulukan cairan isotonik; hitung air bebas setelah glukosa <250 mg/dL.':`Hipernatremia: ${vol==='hipo'?'pulihkan volume dengan NaCl 0,9% lebih dahulu, lalu ':''}${ok(w)?`beri air bebas sekitar ${fmt(v)} L dalam 24 jam pertama (${fmt(v*1000/24,0)} mL/jam)`:'beri air bebas sesuai defisit'} lewat enteral atau D5% IV.`,'Turunkan Na maksimal 10 mEq/L dalam 24 jam; periksa Na tiap 2–4 jam pada fase akut.');
      P('elNaO',[corr,ok(w)?`Defisit air bebas ${fmt(def)} L = ${fmt(tbw)} × (${fmt(naC)} ÷ 140 − 1).`:needW,'Tambahkan kehilangan cairan yang masih berlangsung (urine, diare, demam); angka di atas belum mencakupnya.','Pantau glukosa bila memakai D5%. Cari diabetes insipidus bila urine tetap encer.']);
    } else {
      if(trans){ D.push(`hiponatremia akibat hiperglikemia (Na ${fmt(na)}, terkoreksi ${fmt(naC)} mEq/L)`); plan.push('Na terkoreksi glukosa normal: turunkan glukosa; jangan memberi NaCl 3% hanya berdasarkan Na terukur.'); }
      P('elNaO',[ok(na)?corr||'Natrium dalam rentang 135–145 mEq/L.':'Isi natrium.']);
    }
    // Kalium
    const kLo=k<3.5, kHi=k>=5.5, iv=k<2.5||(kLo&&(ekg||sx||kri)), sen=x.s('elAk')==='sen';
    if(kLo){
      const d=.4*w*(4-k), q=Math.min(d,100), r=sen?20:10;
      D.push(`hipokalemia ${k<2.5?'berat':k<3?'sedang':'ringan'} (K ${fmt(k)} mEq/L)`);
      (iv?now:plan).push(iv?`Hipokalemia: KCl IV ${ok(w)?`${fmt(q,0)} mEq `:''}dengan laju maksimal ${r} mEq/jam${sen?' dan monitor EKG kontinu':'; laju lebih cepat memerlukan vena sentral dan monitor EKG'}. Jangan memberi KCl secara bolus.`:'Hipokalemia: KCl oral 40–100 mEq per hari dalam dosis terbagi; pilih IV bila tidak dapat minum obat.');
      P('elKO',[ok(w)?`Dosis awal menurut rumus praktis: 0,4 × ${fmt(w)} kg × (4,0 − ${fmt(k)}) = ${fmt(d,0)} mEq${d>100?', dibatasi 100 mEq per 24 jam':''}.`:needW,`Defisit total tubuh dapat jauh lebih besar, sekitar ${fmt(200*(4-k),0)}–${fmt(400*(4-k),0)} mEq; ganti bertahap selama beberapa hari.`,
        ok(w)&&`Bila IV: ${fmt(q,0)} mEq = ${fmt(q,0)} mL KCl 7,46% (1 mEq/mL). ${sen?'Konsentrasi lewat vena sentral mengikuti protokol rumah sakit':`Encerkan dalam NaCl 0,9% minimal ${fmt(q/40*1000,0)} mL (≤40 mEq/L)`}; lama infus minimal ${fmt(q/r)} jam pada ${r} mEq/jam.`,'Jangan memakai pelarut dekstrosa karena dapat memperberat hipokalemia.','Periksa ulang K setelah setiap ±60 mEq atau lebih cepat bila ada aritmia.','Periksa dan koreksi magnesium; hipokalemia sulit teratasi bila Mg rendah.']);
      if(ren) warn.push('Gangguan ginjal atau oliguria: kurangi dosis kalium dan magnesium dari angka di atas, dan periksa kadar lebih sering.');
    } else if(kHi){
      const g=k>=6.5?'berat':k>=6?'sedang':'ringan', ins=k>=6;
      D.push(`hiperkalemia ${g}${ekg?' dengan perubahan EKG':''} (K ${fmt(k)} mEq/L)`);
      if(ekg) now.push('Hiperkalemia dengan perubahan EKG: kalsium glukonas 10% 30 mL IV dalam 10 menit; ulangi EKG.');
      if(ins) now.push(kri?'Hiperkalemia pada krisis hiperglikemia: infus insulin ikut menurunkan K; jangan menambahkan bolus glukosa selama glukosa ≥250 mg/dL. Salbutamol nebulisasi 10–20 mg dapat ditambahkan.':'Hiperkalemia: insulin reguler 10 unit dengan glukosa 25 g IV (62,5 mL D40%), ditambah salbutamol nebulisasi 10–20 mg.');
      plan.push(`Hiperkalemia: hentikan sumber kalium dan obat pemicu (ACEi/ARB, spironolakton, kotrimoksazol, NSAID, suplemen kalium)${ins?'':'; ulangi K dan cari penyebab'}.`);
      if(k>=6.5) plan.push('K ≥6,5 mEq/L: monitor EKG kontinu dan konsultasi nefrologi atau ICU untuk dialisis, terutama bila oliguria atau refrakter.');
      P('elKO',['Singkirkan pseudohiperkalemia (hemolisis, trombositosis) tanpa menunda terapi bila EKG berubah.',ins&&!kri&&(glu<126?`Glukosa ${fmt(glu,0)} mg/dL (<126): lanjutkan D10% 50 mL/jam selama 5 jam setelah insulin.`:!ok(glu)?'Periksa glukosa: bila <126 mg/dL, lanjutkan D10% 50 mL/jam selama 5 jam setelah insulin.':''),ins&&'Pantau glukosa sampai 6 jam (menit 30, 60, 90, 120, lalu tiap jam) dan K pada jam ke-1, 2, 4, 6, dan 24.',ins&&'Salbutamol tidak dipakai sebagai terapi tunggal; hati-hati pada penyakit jantung iskemik.','Pengikat kalium (natrium zirkonium siklosilikat atau patiromer) sesuai ketersediaan. Natrium bikarbonat IV tidak rutin.']);
    } else P('elKO',[ok(k)?`Kalium ${fmt(k)} mEq/L${k>5?': sedikit meningkat; ulangi dan tinjau obat.':' dalam rentang 3,5–5,0 mEq/L.'}`:'Isi kalium.']);
    // Klorida: dikoreksi terhadap Na agar gangguan air bebas tidak dihitung sebagai defisit klorida
    const clC=cl*140/na, clv=ok(clC)?clC:cl, alk=h>26;
    if(clv<98){ const d=.2*w*(103-clv);
      D.push(`hipokloremia (Cl ${fmt(cl)} mEq/L)`); plan.push(`Hipokloremia${alk?' dengan HCO3 tinggi':''}: ${vol==='hiper'?'hindari beban NaCl karena hipervolemia; tinjau diuretik':low&&s?'jangan menambah NaCl 0,9% di luar target koreksi natrium':'beri NaCl 0,9%'+(ok(w)?` sekitar ${fmt(d/154)} L secara bertahap`:'')+' bila klorida urine <20 mEq/L atau hipovolemia'}${kLo?'; KCl ikut mengganti klorida':''}.`);
      P('elClO',[ok(clC)&&`Klorida terkoreksi natrium ${fmt(clC)} mEq/L.`,ok(w)?`Perkiraan defisit klorida: 0,2 × ${fmt(w)} × (103 − ${fmt(clv)}) = ${fmt(d,0)} mEq, setara NaCl 0,9% ${fmt(d/154*1000,0)} mL.`:needW,'Rumus defisit klorida kurang akurat memperkirakan kebutuhan; ulangi Cl dan HCO3 selama terapi.','Klorida urine <20 mEq/L: muntah, aspirasi lambung, atau pascadiuretik. Nilai lebih tinggi: diuretik aktif atau kelebihan mineralokortikoid.']);
    } else if(clv>106){ D.push(`hiperkloremia (Cl ${fmt(cl)} mEq/L)`); plan.push('Hiperkloremia: kurangi NaCl 0,9%, pilih kristaloid seimbang bila sesuai, dan nilai asidosis dengan celah anion normal.');
      P('elClO',[ok(clC)&&`Klorida terkoreksi natrium ${fmt(clC)} mEq/L.`,'Penyebab: salin berlebih, diare, asidosis tubulus ginjal, atau kompensasi alkalosis respiratorik.']);
    } else P('elClO',[ok(cl)?`Klorida${ok(clC)?` terkoreksi natrium ${fmt(clC)} mEq/L`:''} dalam rentang 98–106 mEq/L${cl<98||cl>106?'; perubahan nilai terukur mengikuti gangguan natrium dan air, jadi koreksi natriumnya':''}.`:'Isi klorida.']);
    // Kalsium dan magnesium
    const cc=corrCa(ca,alb), caLo=cc<8.5, caHi=cc>=10.5, mLo=mg<1.8, A=[];
    if(ok(ca)) A.push(`Kalsium terkoreksi ${fmt(cc)} mg/dL${ok(alb)?'':' (albumin dianggap 4 g/dL)'}; periksa kalsium ion bila meragukan.`);
    if(caLo){ const e=cc<7.6||sx||ekg; D.push(`hipokalsemia (Ca terkoreksi ${fmt(cc)} mg/dL)`); (e?now:plan).push(e?'Hipokalsemia berat atau bergejala: kalsium glukonas 10% 10–20 mL dalam 50–100 mL D5% IV selama 10 menit dengan monitor EKG; ulangi sampai gejala hilang.':'Hipokalsemia ringan: kalsium oral; periksa Mg, fosfat, vitamin D, dan hormon paratiroid.'); if(e) A.push('Lanjutkan infus: 100 mL kalsium glukonas 10% dalam 1 L NaCl 0,9% atau D5%, 50–100 mL/jam, titrasi menurut kadar kalsium.'); }
    if(caHi){ const g=cc>=14?'berat':cc>=12?'sedang':'ringan'; D.push(`hiperkalsemia ${g} (Ca terkoreksi ${fmt(cc)} mg/dL)`); plan.push(`Hiperkalsemia ${g}: hidrasi NaCl 0,9% bila tidak hipervolemia, hentikan tiazid dan suplemen kalsium; pada keganasan lihat Kegawatan Onkologi di Staging Kanker Paru.`); }
    if(mLo){ const e=ekg||sx, g=Math.min((mg<1?.15:mg<1.6?.1:.05)*w,8); D.push(`hipomagnesemia (Mg ${fmt(mg)} mg/dL)`); (e?now:plan).push(e?'Hipomagnesemia dengan aritmia atau kejang: MgSO4 2–4 g IV dalam 5–10 menit dengan monitor.':`Hipomagnesemia: MgSO4 ${ok(w)?`${fmt(g)} g `:''}IV dengan laju maksimal 1 g/jam.`); A.push(ok(w)?`Dosis MgSO4 menurut kadar: ${fmt(mg<1?.15:mg<1.6?.1:.05,2)} g/kg = ${fmt(g)} g (maksimal 8 g per pemberian), minimal ${fmt(g)} jam.`:needW,'Awasi refleks patela, napas, dan tekanan darah selama pemberian.'); if(ren&&!kLo) warn.push('Gangguan ginjal atau oliguria: kurangi dosis magnesium dan periksa kadar lebih sering.'); }
    else if(ok(mg)) A.push(mg>2.6?'Magnesium tinggi: hentikan sumber magnesium; bila bergejala beri kalsium IV dan pertimbangkan dialisis.':'Magnesium dalam rentang 1,8–2,6 mg/dL.'); if(mg>2.6) D.push(`hipermagnesemia (Mg ${fmt(mg)} mg/dL)`);
    P('elCaO',A.length?A:['Isi kalsium atau magnesium.']);
    // Bikarbonat
    const bd=.5*w*(24-h), acid=h<22;
    if(acid){ D.push(`HCO3 rendah (${fmt(h)} mmol/L)`); const give=ph<(dka?7:7.1); plan.push(dka?(give?'KAD dengan pH <7,0: pertimbangkan natrium bikarbonat 100 mEq dalam 400 mL air steril tiap 2 jam sampai pH >7,0.':'Bikarbonat tidak diberikan pada KAD dengan pH ≥7,0 atau belum diketahui.'):give?`Asidemia berat (pH ${fmt(ph,2)}): pertimbangkan natrium bikarbonat ${ok(w)?`${fmt(bd/3,0)}–${fmt(bd/2,0)} mEq `:''}IV dalam beberapa jam sambil mengobati penyebab.`:'HCO3 rendah: obati penyebabnya. Bikarbonat IV umumnya baru dipertimbangkan pada pH <7,0–7,1; bila pH ≤7,20 disertai gangguan ginjal akut berat, putuskan bersama ICU atau nefrologi.');
      P('elHO',[dka?'Pada KAD, dosis tidak dihitung dari defisit bikarbonat karena insulin memperbaiki asidosis.':ok(w)?`Defisit bikarbonat: 0,5 × ${fmt(w)} × (24 − ${fmt(h)}) = ${fmt(bd,0)} mEq. Dosis awal sepertiga sampai setengahnya: ${fmt(bd/3,0)}–${fmt(bd/2,0)} mEq (1 mEq = 1 mL Meylon 8,4%), bila ada indikasi.`:needW,!ok(ph)&&'Isi pH: HCO3 rendah juga dapat berupa kompensasi alkalosis respiratorik, yang tidak boleh diberi bikarbonat.','Periksa ulang AGD 30–60 menit setelah pemberian. Risiko: hipernatremia, hipokalemia, hipokalsemia, dan beban cairan.']);
      if(k<3.5||caLo) warn.push('Koreksi kalium dan kalsium sebelum memberi bikarbonat karena keduanya dapat turun lagi.'); if(ph>7.45) warn.push('pH alkalemia: HCO3 rendah adalah kompensasi; jangan beri bikarbonat.');
    } else P('elHO',[ok(h)?alk?'HCO3 tinggi: nilai alkalosis metabolik atau kompensasi hiperkapnia kronik (PPOK) lewat Analisis Gas Darah.':'HCO3 dalam rentang 22–26 mmol/L.':'Isi HCO3.']);
    // INR
    const war=x.s('elWar')==='yes', lo=+x.s('elTar')||2, hi=lo+1, bl=war?x.s('elBl'):'', pro=x.s('elPro'), prc=pro==='low'||pro==='high', I=[]; let inrOn=false;
    if(ok(inr)){
      if(war){
        const st=inr>hi?'di atas target':inr<lo?'di bawah target':'sesuai target'; inrOn=st!=='sesuai target'||!!bl; D.push(`INR ${fmt(inr)} ${st} (warfarin, target ${fmt(lo)}–${fmt(hi)})${bl?`, perdarahan ${bl==='maj'?'mayor':'minor'}`:''}`);
        if(bl==='maj'){ const c=pccDose(inr,w); now.push(`Perdarahan mayor: hentikan warfarin, vitamin K 5–10 mg IV pelan, dan ${inr<2?'nilai kebutuhan PCC bersama hematologi (INR <2 di luar tabel dosis)':`PCC empat faktor ${c.d} unit/kg${ok(w)?` = ${fmt(c.u,0)} unit`:''}`}.`); I.push(inr>=2&&'Dosis PCC: INR 2–<4, 25 unit/kg (maks. 2.500); INR 4–6, 35 unit/kg (maks. 3.500); INR >6, 50 unit/kg (maks. 5.000). Bulatkan ke 500 unit terdekat.',`Bila PCC tidak tersedia: FFP ${ok(w)?`sekitar ${fmt(15*w,0)} mL (15 mL/kg)`:'15 mL/kg'}; awasi kelebihan cairan.`,'Periksa INR 30–60 menit setelah PCC.'); }
        else if(bl==='min') plan.push(`Perdarahan minor: ${inr>=lo?'tunda warfarin, ':''}atasi sumber perdarahan, dan pertimbangkan vitamin K oral 1–2,5 mg bila INR di atas target.`);
        else if(inr>10) now.push('INR >10 tanpa perdarahan: hentikan warfarin sementara dan beri vitamin K oral 2,5 mg; ulangi INR dalam 24 jam.');
        else if(inr>=4.5) plan.push('INR 4,5–10 tanpa perdarahan: tunda warfarin sementara tanpa vitamin K rutin; ulangi INR, lalu mulai kembali dengan dosis lebih rendah setelah INR mendekati target.');
        else if(inr>hi+.5||inr<lo-.5) plan.push(`INR ${st}: periksa kepatuhan, diet, dan interaksi obat; ${inr>hi?'turunkan':'naikkan'} dosis mingguan sekitar 5–10% dan ulangi INR dalam 1–2 minggu.`);
        else if(inr>hi||inr<lo) plan.push('INR menyimpang ≤0,5 dari target pada pasien yang sebelumnya stabil: lanjutkan dosis yang sama dan ulangi INR dalam 1–2 minggu.');
        else plan.push('INR sesuai target: lanjutkan dosis warfarin.');
        I.push('Rifampisin menurunkan INR. Makrolid, fluorokuinolon, kotrimoksazol, metronidazol, dan azol dapat meningkatkannya; periksa INR lebih sering saat obat dimulai atau dihentikan.');
      } else { inrOn=inr>1.3; if(inrOn) D.push(`INR ${fmt(inr)} memanjang tanpa warfarin`); I.push(inrOn?'Cari penyebab: penyakit hati, defisiensi vitamin K, DIC, atau antikoagulan lain. Obati penyebabnya, bukan angka INR.':'INR tidak memanjang.'); if(inrOn&&!prc) plan.push('INR memanjang tanpa warfarin: cari penyebab; plasma tidak diberikan hanya untuk memperbaiki angka INR.'); }
      if(prc){ inrOn=true; const c=pro==='low'?(liv?Infinity:3):liv?2.5:1.8, no=inr>c;
        plan.push(`${pro==='low'?'Tindakan risiko rendah':'Tindakan risiko tinggi'}: INR ${no?'melewati':'memenuhi'} ambang SIR 2019 (${c===Infinity?'tanpa batas INR pada penyakit hati kronik':`≤${fmt(c)}`})${no?'; tunda bila elektif dan koreksi penyebab':''}. Trombosit sebaiknya ≥${pro==='low'?20:liv?30:50} ×10³/µL.`); I.push('Selang dada tidak disebut tersendiri dalam daftar SIR yang diperiksa; nilai risikonya menurut ukuran selang dan urgensi. Tension pneumotoraks tidak menunggu koreksi INR.'); }
    } else I.push('Isi INR.');
    P('elInrO',I);
    // Penunjang
    P('elOsO',ok(eff)?[ok(os)?`Osmolalitas hitung ${fmt(os,0)} mOsm/kg = 2 × Na + glukosa ÷ 18 + ureum ÷ 6.`:'Isi ureum untuk osmolalitas hitung.',`Osmolalitas efektif ${fmt(eff,0)} mOsm/kg${eff<275?': hipotonik':eff>295?': hipertonik':''}.`,ok(osT-os)&&`Celah osmolal ${fmt(osT-os,0)} mOsm/kg${osT-os>10?': meningkat; pertimbangkan metanol, etilen glikol, etanol, atau manitol':' (tidak meningkat)'}.`]:['Isi natrium dan glukosa pada isian utama.']);
    const fe=x.n('elUNa',1,400,'Natrium urine')*x.n('elCr',.1,30,'Kreatinin serum')/(na*x.n('elUCr',1,800,'Kreatinin urine'))*100;
    P('elFeO',ok(fe)?[`FENa ${fmt(fe,2)}%: ${fe<1?'mendukung penyebab prarenal':'mendukung cedera tubulus'}.`,'Tidak andal bila ada diuretik, sepsis, atau penyakit ginjal kronik.']:['Isi natrium serum, kreatinin serum, serta natrium dan kreatinin urine.']);
    const hb=x.n('elHb',2,25,'Hemoglobin'), tt=x.n('elTt',6,13,'Target Hb transfusi'), ht=x.n('elHbT',7,18,'Target Hb terapi besi'), mcv=x.n('elMcv',40,160,'MCV'), bs=x.s('elBs'), bleed=bs==='bl'||bs==='crit'||bl==='maj';
    const th=x.c('elCor')?8:7, tgt=ok(tt)?tt:th+2, v=prcVol(w,hb,tgt), anem=hb<(x.s('elSex')==='f'?12:13), need=hb<th, over=vol==='hiper'||ren||x.c('elCor')||alb<3; let volT='';
    if(anem){
      const g=hb<8?'berat':hb<11?'sedang':'ringan', mo=mcv<80?' mikrositik':mcv>100?' makrositik':ok(mcv)?' normositik':''; D.push(`anemia ${g}${mo} (Hb ${fmt(hb)} g/dL)`);
      if(v>0) volT=`PRC ${fmt(v,0)} mL untuk target Hb ${fmt(tgt)} g/dL`;
      const bag=v>0?` (±${fmt(v/250)} kantong isi 250 mL)`:'';
      if(bleed) now.push(`Anemia dengan perdarahan: hentikan sumber perdarahan dan transfusi menurut hemodinamik${volT?`; perkiraan awal ${volT}${bag}`:''}. Rumus tidak menghitung perdarahan yang masih berlangsung.`);
      else if(need) plan.push(`Anemia di bawah ambang transfusi ${th} g/dL: ${volT||'PRC'}${bag}. Beri satu kantong, lalu nilai klinis dan Hb sebelum kantong berikutnya.`);
      else plan.push(`Anemia: Hb belum di bawah ambang transfusi ${th} g/dL; transfusi hanya bila bergejala. Cari penyebab${mcv<80?': feritin dan saturasi transferin, anemia penyakit kronik, atau talasemia':mcv>100?': vitamin B12, folat, obat, penyakit hati, atau hipotiroid':': feritin, saturasi transferin, retikulosit, dan fungsi ginjal'}.`);
      if((need||bleed)&&over) warn.push('Risiko kelebihan cairan akibat transfusi: beri per satu kantong, pelan, pantau SpO2 dan balans cairan, serta pertimbangkan diuretik.');
    }
    P('elHbO',ok(hb)?[!anem?'Hemoglobin tidak menunjukkan anemia menurut WHO 2024.':v>0?`Volume PRC = 4 × ${fmt(w)} kg × (${fmt(tgt)} − ${fmt(hb)}) = ${fmt(v,0)} mL, sekitar ${fmt(v/250)} kantong isi 250 mL. Sesuaikan dengan volume pada label kantong.`:ok(w)?`Hb sudah mencapai target ${fmt(tgt)} g/dL; tidak perlu transfusi.`:needW,anem&&!need&&!bleed&&v>0&&'Angka ini hanya perkiraan. Hb belum di bawah ambang, sehingga transfusi tidak rutin.',anem&&ok(w)&&`Tiap 1 g/dL memerlukan sekitar ${fmt(4*w,0)} mL PRC.`,anem&&!ok(tt)&&`Target otomatis ${tgt} g/dL (ambang + 2); ubah pada isian target bila perlu.`,anem&&ok(w)&&`Laju bila tidak berdarah: maksimal ${fmt(Math.min(5*w,150),0)} mL/jam, lebih pelan bila berisiko kelebihan cairan. Selesaikan tiap kantong dalam 4 jam.`,anem&&'Ambil sampel feritin, besi, B12, dan folat sebelum transfusi.']:['Isi hemoglobin pada isian utama.']);
    P('elFeD',[ht>hb?(ok(w)?`${fmt(w)} × (${fmt(ht)} − ${fmt(hb)}) × 2,4 + ${w<35?'15 mg/kg':'500'} = ${fmt(w*(ht-hb)*2.4+(w<35?15*w:500),0)} mg besi. Hanya untuk anemia defisiensi besi; pakai berat ideal bila IMT >30.`:needW):ok(ht)&&ok(hb)?'Target harus lebih tinggi daripada Hb saat ini.':'Isi target Hb untuk menghitung defisit besi.']);
    // Trombosit: ambang tertinggi antara keadaan pasien dan tindakan (AABB/ICTMG 2025)
    const pl=x.n('elPl',0,3000,'Trombosit'), pTh=Math.max(bs==='crit'?100:bleed?50:bs==='den'||bs==='im'?0:10,{low:20,lp:20,high:liv?30:50,sur:50}[pro]||0), n=tcUnit(w), tcT=ok(w)?`${n} kantong TC (±${fmt(n*60,0)} mL) atau 1 kantong aferesis`:'1 kantong TC per 10 kg', pNeed=pl<pTh;
    if(pl<150){
      D.push(`trombositopenia ${pl<50?'berat':pl<100?'sedang':'ringan'} (${fmt(pl,0)} ×10³/µL)`);
      if(bs==='im') (bleed?now:plan).push('TTP, HIT, atau ITP: jangan memberi trombosit kecuali perdarahan mengancam jiwa; konsultasi hematologi segera.');
      else if(pNeed) (bleed?now:plan).push(`Trombosit di bawah ambang ${pTh} ×10³/µL: transfusi ${tcT}.`);
      else plan.push(bs==='den'&&!pTh?'Dengue tanpa perdarahan mayor: transfusi trombosit profilaksis tidak dianjurkan, berapa pun nilainya.':`Trombosit tidak di bawah ambang transfusi ${pTh} ×10³/µL: pantau dan cari penyebab.`);
    } else if(pl>450) { D.push(`trombositosis (${fmt(pl,0)} ×10³/µL)`); plan.push('Trombositosis: cari infeksi, peradangan, defisiensi besi, atau keganasan.'); }
    P('elPlO',ok(pl)?[pl<150&&bs!=='im'&&`Dosis: 1 kantong per 10 kg = ${tcT}${pNeed?'':', hanya bila ada indikasi'}.`,pl<150&&bs!=='im'&&'Satu kantong TC menaikkan trombosit sekitar 5–10 ×10³/µL pada dewasa 70 kg. Berikan dalam 30–60 menit; periksa ulang 15–60 menit setelah selesai.',pl<150&&'Ambang (×10³/µL): tanpa perdarahan 10; kateter vena sentral 10; pungsi lumbal dan tindakan risiko rendah 20; tindakan risiko tinggi, operasi mayor, atau perdarahan aktif 50; perdarahan otak 100.',pl<150&&'Singkirkan pseudotrombositopenia dengan apusan darah. Tinjau heparin, linezolid, rifampisin, kotrimoksazol, dan kemoterapi; pertimbangkan sepsis, DIC, dan penyakit hati.',pl>=150&&(pl>450?'Trombositosis berat dapat menyebabkan pseudohiperkalemia.':'Trombosit dalam rentang 150–450 ×10³/µL.')]:['Isi trombosit pada isian utama.']);
    const bil=x.n('elBil',.1,60,'Bilirubin'), cp=ok(bil+alb+inr)?(bil<2?1:bil<=3?2:3)+(alb>3.5?1:alb>=2.8?2:3)+(inr<1.7?1:inr<=2.3?2:3)+ +x.s('elAsc')+ +x.s('elEnc'):NaN, cls=cp<=6?'A':cp<=9?'B':'C';
    P('elCpO',[ok(cp)?`Child-Pugh ${cp}: kelas ${cls} (A 5–6, B 7–9, C 10–15).`:'Isi bilirubin, albumin, dan INR.',ok(cp)&&war&&'INR dipengaruhi warfarin, sehingga skor dapat terlalu tinggi.']); if(ok(cp)&&liv) D.push(`Child-Pugh ${cls} (${cp})`);
    x.show('elNaW',low); x.show('elAkW',kLo); x.show('elKW',kLo||kHi||caLo||mLo); x.show('elWarW',war); const hiS=!hypo&&(glu>=200||(ok(glu)&&acK)); x.show('elConW',hypo||hiS); x.show('elLoW',hypo); x.show('elHiW',hiS); x.show('elHtW',htIn);
    const any=[na,k,cl,glu,ca,mg,h,inr,hb,pl,sb,db].some(ok), T=cap1(D.join('; ')), dose=low||high||kLo||clv<98||mLo||acid||kri||bl==='maj'||(anem&&(need||bleed))||pNeed; if(dose&&!ok(w)) warn.unshift(needW);
    return {box:any?`<b>${now.length?'Perlu tindakan segera':D.length?'Perlu koreksi atau evaluasi':'Tidak ada kelainan pada data yang diisi'}</b>${D.length?liHtml(D.map(cap1)):''}${volT?`<p>Volume transfusi: ${volT}${need||bleed?'':' (belum ada indikasi rutin)'}</p>`:''}`:'Isi satu atau lebih hasil laboratorium atau tekanan darah.',
      dx:D.length?T+(volT&&(need||bleed)?`; kebutuhan ${volT}`:''):any?'Hasil yang diperiksa dalam batas yang diharapkan':'Isi data untuk menyusun ringkasan.',plan:[...now.map(t=>`<b>Segera.</b> ${t}`),...plan],warn,out:O,
      open:{gl:hypo||glu>=180||kri,ht:emg||urg,na:low||high||trans,k:kLo||kHi,cl:clv<98||clv>106,ca:caLo||caHi||mLo||mg>2.6,hc:acid,inr:inrOn,os:false,fe:false,hb:anem,pl:pl<150||pl>450,cp:false}};
  },
  after(){ if(ok(parseFloat(hubEl('elH').value))) hubEl('elPlan').insertAdjacentHTML('beforeend','<button type="button" class="mini-btn" onclick="openCustom(\'abg\')">Buka Analisis Gas Darah</button>'); },
  note:'Untuk pasien dewasa. Semua angka adalah perkiraan awal; dosis berikutnya mengikuti pemeriksaan ulang. Rumus kalium (0,4 × berat badan) dan klorida (0,2 × berat badan) adalah rumus praktis yang belum divalidasi kuat. Rumus volume PRC berlaku untuk pasien yang tidak sedang berdarah. Protokol lokal glukosa dan hipertensi didahulukan bila berbeda.',
  refs:'Spasovski G, dkk. Clinical practice guideline on diagnosis and treatment of hyponatraemia. Nephrol Dial Transplant. 2014;29(Suppl 2):i1–39. Society for Endocrinology. Emergency management of symptomatic hyponatraemia. 2022. Miller NE, dkk. Am Fam Physician. 2023;108(5):476–86 (natrium). Mohmand HK, dkk. Clin J Am Soc Nephrol. 2007;2(6):1110–7 (keterbatasan rumus Na). UK Kidney Association. Management of hyperkalaemia in adults. Juli 2026. Viera AJ, Wouk N. Am Fam Physician. 2015;92(6):487–95 (kalium). MSD Manual Professional: hypokalemia, hypomagnesemia, metabolic acidosis, metabolic alkalosis. Guffey JD, dkk. Ann Pharmacother. 2018;52(6):522–6 (klorida). Turner J, dkk. Endocr Connect. 2019;8(6):X1 (hipokalsemia). ACCP. Fluids, electrolytes, acid-base disorders, and nutrition support. 2015 (magnesium, bikarbonat). Holbrook A, dkk. Chest. 2012;141(2 Suppl):e152S–84S dan Witt DM, dkk. Blood Adv. 2018;2(22):3257–91 (INR). Carson JL, dkk. JAMA. 2023;330(19):1892–902 (ambang PRC). Metcalf RA, dkk. JAMA. 2025;334(7):606–17 (trombosit). SHOT. Paediatric transfusion bookmark. 2020 dan NHS Scotland. Single unit transfusion guidance (volume PRC 4 mL/kg). World Health Organization. Haemoglobin cutoffs to define anaemia. 2024. Patel IJ, dkk. J Vasc Interv Radiol. 2019;30(8):1168–84 (INR pratindakan). Umpierrez GE, dkk. Hyperglycemic crises in adults with diabetes: a consensus report. Diabetologia. 2024. doi:10.1007/s00125-024-06183-8 (KAD, HHS). Joint British Diabetes Societies. Hospital management of hypoglycaemia in adults with diabetes, melalui panduan NNUH (hipoglikemia). American Diabetes Association. Diabetes care in the hospital. Diabetes Care. 2025;48(Suppl 1):S321–34 (glukosa rawat inap). AHA/ACC. High blood pressure guideline. Hypertension. 2025;82(10):e212–316, melalui Koga M. Hypertens Res. 2026. doi:10.1038/s41440-025-02517-0 (TD pada stroke iskemik). AHA/ASA. Spontaneous intracerebral hemorrhage guideline. 2026, melalui ringkasan HCPLive. Cermin Dunia Kedokteran, tinjauan krisis hipertensi (sasaran TD dan dosis obat). MSD Manual Professional: hypertensive emergencies.'};
// ---------- Hemoptisis ----------
const HM_CAUSE={'':['','Belum jelas',''],tb:['TB paru aktif','TB paru aktif','Obati TB sesuai modul TB; periksa TCM dan kepekaan obat.'],btb:['bekas TB atau bronkiektasis','Bekas TB atau bronkiektasis','Obati infeksi bronkiektasis dan rencanakan bersihan jalan napas setelah perdarahan berhenti.'],asp:['aspergiloma','Aspergiloma','Aspergiloma: nilai reseksi bila faal paru memadai; antijamur oral bila tidak dapat dioperasi (lihat modul mikosis).'],ca:['keganasan paru','Keganasan paru','Keganasan: tindakan endobronkus atau radioterapi hemostatik; bahas di MDT.'],inf:['pneumoni atau abses paru','Pneumoni atau abses paru','Antibiotik sesuai pola infeksi dan biakan.'],dah:['perdarahan alveolar difus','Perdarahan alveolar difus (DAH)','DAH: periksa ANCA, anti-GBM, ANA, dan urinalisis; pertimbangkan glukokortikoid dosis tinggi setelah infeksi disingkirkan. BAE tidak berperan.'],pe:['emboli paru dengan infark','Emboli paru dengan infark','Lihat modul emboli paru; timbang antikoagulan terhadap volume perdarahan.'],avm:['malformasi arteriovenosa pulmoner','Malformasi arteriovenosa pulmoner','Embolisasi arteri pulmoner; skrining telangiektasia hemoragik herediter.'],kv:['stenosis mitral atau gagal jantung kiri','Stenosis mitral atau gagal jantung kiri','Turunkan tekanan atrium kiri dan rujuk ke kardiologi.']};
const HM_SRC={'':['Belum dilakukan',''],bron:['Hipertrofi arteri bronkus','arteri bronkus'],ras:['Pseudoaneurisma arteri pulmoner (Rasmussen)','pseudoaneurisma arteri pulmoner (Rasmussen)'],fis:['Fistel aortobronkus','fistel aortobronkus'],none:['Sumber tidak terlihat','']};
HUBS.hemoptisis={p:'hm',
  intake:f=>blk('1. Volume dan kegawatan',grid(numField('hmVol','Volume darah dalam 24 jam (mL)',f,'mis. 300'),numField('hmHb','Hb (g/dL)',f,'mis. 9,5'),numField('hmSp','SpO2 (%)',f,'mis. 95'),selField('hmStop','Perdarahan sudah berhenti?',YN,f),`<div id="hmConsW">${selField('hmCons','Belum berhenti setelah 48 jam terapi konservatif?',YN,f)}</div>`)+chkField('hmLife','Gangguan jalan napas, gagal napas, atau hipotensi',f)+chkField('hmAnt','Memakai antikoagulan atau antiplatelet',f)+chkField('hmCop','PPOK atau risiko hiperkapnia',f))+
    blk('2. Penyebab dan sumber',grid(selField('hmSide','Sisi perdarahan',SIDES,f),selField('hmCause','Dugaan penyebab',Object.entries(HM_CAUSE).map(([k,v])=>[k,v[1]]),f),selField('hmCt','Temuan CTA toraks',Object.entries(HM_SRC).map(([k,v])=>[k,v[0]]),f),`<div id="hmBaeW">${selField('hmBae','Hasil embolisasi arteri bronkus (BAE)',[['','Belum dilakukan'],['ok','Terkendali'],['gagal','Menetap atau berulang']],f)}</div>`)),
  mods:()=>[['stab','Stabilisasi dan proteksi jalan napas',algoPart('hemoptisis',[5,7])],['cons','Hemoptisis non-masif',algoPart('hemoptisis',[3,4])],['bron','Bronkoskopi',algoPart('hemoptisis',[9])],['bae','CTA dan BAE',algoPart('hemoptisis',[8,10])],['ras','Pseudoaneurisma arteri pulmoner (Rasmussen)',algoPart('hemoptisis',[15])],['fis','Fistel aortobronkus',algoPart('hemoptisis',[16])],['fail','Perdarahan menetap atau berulang',algoPart('hemoptisis',[13])],['post','Setelah perdarahan terkendali',algoPart('hemoptisis',[12])]],
  calc(x){
    const vol=x.n('hmVol',0,5000,'Volume darah'), hb=x.n('hmHb',2,25,'Hb'), sp=x.n('hmSp',30,100,'SpO2'), stop=x.s('hmStop'), life=x.c('hmLife')||sp<88, ct=x.s('hmCt'), cs=x.s('hmCause'), side=x.s('hmSide');
    x.show('hmConsW',vol>=250&&vol<600&&stop!=='yes');
    const g=hemoGrade(vol,hb,stop,x.s('hmCons'),life), mas=!!g&&g.mas, canBae=cs!=='dah'&&cs!=='avm'&&ct!=='fis'&&(mas||ct==='bron'||ct==='ras'); x.show('hmBaeW',canBae);
    if(!g) return {box:'Isi volume darah dalam 24 jam atau tandai kegawatan.',dx:'Isi data untuk menyusun diagnosis.',open:{}};
    const bae=canBae?x.s('hmBae'):'', plan=[], warn=[];
    if(mas){ plan.push(`Baringkan dengan sisi ${side&&side!=='bilateral'?side:'sakit'} di bawah; oksigen dengan target SpO2 ${x.c('hmCop')?'88–92%':'94–98%'}; dua akses IV besar; silang serasi PRC.`); if(life) plan.push('Intubasi dengan pipa endotrakea ≥8,0; isolasi paru dengan <i>endobronchial blocker</i> atau pipa lumen ganda bila perlu.');
      if(bae!=='ok') plan.push('Bronkoskopi untuk lokalisasi dan kendali perdarahan, lalu CTA toraks.'); }
    else plan.push(stop==='yes'?'Cari penyebab dengan CT toraks; bronkoskopi bila berisiko kanker atau berulang.':'Rawat inap bila volume >100 mL/24 jam; asam traneksamat 3×500 mg IV; pantau volume tiap 24 jam.','CT toraks dengan kontras; bronkoskopi bila berulang, menetap, atau berisiko kanker.');
    if(hb<10) plan.push('Transfusi PRC dengan target Hb >10 g/dL.'); if(x.c('hmAnt')) plan.push('Hentikan sementara antikoagulan atau antiplatelet, lalu pertimbangkan pemulihan koagulasi.');
    if(ct==='ras') plan.push('Embolisasi arteri pulmoner dengan koil, <i>plug</i>, atau <i>stent-graft</i>; BAE saja tidak cukup.'); else if(ct==='fis') warn.push('Fistel aortobronkus: rujuk bedah vaskular segera untuk TEVAR.'); else if(canBae&&!bae&&(mas||ct==='bron')) plan.push('BAE sebagai terapi definitif lini pertama.');
    if(bae==='ok') plan.push('Pantau ketat 24–48 jam dan obati penyebab untuk mencegah perdarahan ulang.'); if(bae==='gagal') plan.push('Ulangi angiografi termasuk arteri kolateral dan pulmoner; bila gagal, konsultasi bedah toraks. Pada kanker lanjut, pertimbangkan radioterapi hemostatik.');
    if(HM_CAUSE[cs][2]) plan.push(HM_CAUSE[cs][2]); if(sp<88&&!x.c('hmLife')) warn.push('SpO2 <88% dihitung sebagai kegawatan.');
    return {box:`<b>${g.g}</b>${ok(vol)?gaugeHtml(vol,0,800,[[250,G_OK],[600,G_MID],[800,G_BAD]],['<250 mL','250–599 mL','≥600 mL']):''}Alasan: ${g.why}.`,
      dx:[g.g+(HM_CAUSE[cs][0]?` akibat ${HM_CAUSE[cs][0]}`:''),side&&`sisi ${side}`,HM_SRC[ct][1]&&`sumber ${HM_SRC[ct][1]}`,ok(vol)&&`volume ${fmt(vol)} mL/24 jam`,bae==='ok'?'terkendali setelah BAE':bae==='gagal'?'menetap atau berulang setelah BAE':''].filter(Boolean).join(', '),plan,warn,
      open:{stab:mas,cons:!mas,bron:mas&&bae!=='ok',bae:canBae&&!bae&&ct!=='ras',ras:ct==='ras',fis:ct==='fis',fail:bae==='gagal',post:bae==='ok'}};
  },
  note:'Kriteria masif mengikuti klasifikasi Busroh. Ambang volume bukan satu-satunya penentu: gangguan jalan napas atau hemodinamik berapa pun volumenya ditangani sebagai hemoptisis yang mengancam jiwa.',
  refs:'Olsen KM, Manouchehr-Pour S, Donnelly EF, Henry TS, Berry MF, Boiselle PM, dkk. ACR Appropriateness Criteria hemoptysis. J Am Coll Radiol. 2020;17(5S):S148–59. doi:10.1016/j.jacr.2020.01.043'};

// ---------- Hipertensi pulmoner ----------
// probabilitas ekokardiografi (ESC/ERS 2022): TRV m/s; sign = tanda lain dari ≥2 kategori
const phProb=(trv,sign)=>trv>3.4?'tinggi':trv>2.8?(sign?'tinggi':'menengah'):(sign?'menengah':'rendah');
function phHemo(m,w,pvr){ // mPAP dan PAWP mmHg, PVR WU
  if(!ok(m)) return ''; if(m<=20) return 'bukan hipertensi pulmoner'; if(!ok(w)) return 'hipertensi pulmoner, PAWP belum ada'; if(w<=15) return !ok(pvr)?'prakapiler, PVR belum ada':pvr>2?'prakapiler':'tidak terklasifikasi'; return !ok(pvr)?'pascakapiler, PVR belum ada':pvr>2?'gabungan pra- dan pascakapiler':'pascakapiler terisolasi';
}
// empat strata risiko PAH (ESC/ERS 2022): rerata FC, uji jalan 6 menit, dan NT-proBNP dibulatkan
function pahRisk(fc,wd,nt){ const a=[fc?{1:1,2:1,3:3,4:4}[fc]:null,ok(wd)?(wd>440?1:wd>=320?2:wd>=165?3:4):null,ok(nt)?(nt<300?1:nt<650?2:nt<=1100?3:4):null].filter(Boolean); return a.length?{n:a.length,s:Math.round(a.reduce((p,q)=>p+q)/a.length)}:null; }
const PH_G={'':['Belum ditentukan',''],1:['Grup 1: PAH','hipertensi arteri paru (grup 1)'],2:['Grup 2: penyakit jantung kiri','akibat penyakit jantung kiri (grup 2)'],3:['Grup 3: penyakit paru atau hipoksia','akibat penyakit paru atau hipoksia (grup 3)'],4:['Grup 4: sumbatan arteri pulmoner (CTEPH)','akibat CTEPH (grup 4)'],5:['Grup 5: multifaktorial','dengan mekanisme multifaktorial (grup 5)']}, PH_S=['','rendah','menengah-rendah','menengah-tinggi','tinggi'];
HUBS.ph={p:'phx',
  intake:f=>blk('1. Ekokardiografi',grid(numField('phxTrv','TRV maksimal (m/detik)',f,'mis. 3,2'))+chkField('phxSign','Tanda lain dari ≥2 kategori: ventrikel (RV/LV >1, septum mendatar), arteri pulmoner (akselerasi <105 ms, diameter >25 mm), atau IVC dan atrium kanan melebar',f))+
    `<div id="phxW2">${blk('2. Kateterisasi jantung kanan dan V/Q',grid(numField('phxM','mPAP (mmHg)',f,'mis. 38'),numField('phxW','PAWP (mmHg)',f,'mis. 10'),numField('phxCo','Curah jantung (L/menit)',f,'mis. 4'),numField('phxPvr','PVR (WU, bila sudah dihitung)',f),selField('phxVq','Pemindaian V/Q',[['','Belum dilakukan'],['no','Tanpa defek tidak sepadan'],['yes','Ada defek perfusi tidak sepadan']],f)))}${blk('3. Grup penyebab',selField('phxG','Grup klinis',['',1,2,3,4,5].map(k=>[k,PH_G[k][0]]),f))}</div>`+
    `<div id="phxRW">${blk('4. Risiko PAH',grid(selField('phxT','Waktu penilaian',[['new','Saat diagnosis'],['fu','Kontrol 3–6 bulan dengan terapi']],f),selField('phxFc','Kelas fungsional WHO',[['','Belum dinilai'],['1','I: tanpa keterbatasan'],['2','II: sesak saat aktivitas biasa'],['3','III: sesak saat aktivitas ringan'],['4','IV: sesak saat istirahat atau sinkop']],f),numField('phxWd','Uji jalan 6 menit (m)',f,'mis. 380'),numField('phxNt','NT-proBNP (ng/L)',f,'mis. 520'))+chkField('phxCom','Komorbid kardiopulmoner (obesitas, diabetes, PJK, DLCO rendah)',f))}</div>`,
  mods:()=>[['dx','Pemeriksaan awal dan lanjutan',algoPart('ph',[2,5])],['g1','Terapi PAH',algoPart('ph',[8,10,12,13])],['g2','Grup 2: penyakit jantung kiri',algoPart('ph',[14])],['g3','Grup 3: penyakit paru',algoPart('ph',[15])],['g4','CTEPH dan grup 5',liHtml(['Antikoagulan seumur hidup pada CTEPH.','Rujuk ke pusat CTEPH: endarterektomi pulmoner bila lesi dapat dijangkau; angioplasti balon atau riociguat bila tidak dapat dioperasi atau PH menetap.','Grup 5: obati penyakit dasar dan rujuk ke pusat PH.'])]],
  calc(x){
    const trv=x.n('phxTrv',0.5,7,'TRV'), sign=x.c('phxSign'), m=x.n('phxM',5,120,'mPAP'), w=x.n('phxW',0,50,'PAWP'), co=x.n('phxCo',0.5,20,'Curah jantung'), pi=x.n('phxPvr',0,60,'PVR'), vq=x.s('phxVq'), pr=ok(trv)||sign?phProb(ok(trv)?trv:0,sign):'';
    x.show('phxW2',pr!=='rendah'||ok(m)); const pvr=ok(pi)?pi:(m-w)/co, hm=phHemo(m,w,pvr), no=m<=20, G=pr==='rendah'&&!ok(m)||no?'':x.s('phxG'); x.show('phxRW',G==='1');
    const R=G==='1'?pahRisk(x.s('phxFc'),x.n('phxWd',0,1000,'Uji jalan 6 menit'),x.n('phxNt',0,70000,'NT-proBNP')):null, fu=x.s('phxT')==='fu', com=x.c('phxCom'), plan=[], warn=[];
    if(!pr&&!hm) return {box:'Isi TRV atau hasil kateterisasi jantung kanan.',dx:'Isi data untuk menyusun diagnosis.',open:{}};
    if(no) plan.push('mPAP ≤20 mmHg: bukan hipertensi pulmoner. Cari penyebab gejala lain.');
    else if(!hm) plan.push(pr==='rendah'?'Hipertensi pulmoner kecil kemungkinannya; cari penyebab gejala lain dan ulangi ekokardiografi bila ada faktor risiko PAH atau CTEPH.':'Lengkapi uji faal paru dengan DLCO, HRCT, gas darah, dan V/Q; rujuk ke pusat PH untuk kateterisasi jantung kanan.');
    if(!no&&vq==='yes') plan.push('Defek perfusi tidak sepadan mengarah ke CTEPH: lanjutkan antikoagulan ≥3 bulan, lalu angiografi pulmoner dan rujuk ke pusat CTEPH.'); if(!no&&pr!=='rendah'&&!vq) warn.push('V/Q belum dilakukan; CTEPH belum tersingkir.');
    if(G&&!hm) warn.push('Grup penyebab ditetapkan sebelum kateterisasi; terapi PAH memerlukan konfirmasi hemodinamik.');
    if(G==='1'&&/pascakapiler/.test(hm)) warn.push('PAWP >15 mmHg tidak sesuai dengan PAH; pertimbangkan grup 2.'); if(G==='2') plan.push('Optimalkan terapi gagal jantung dan katup; obat PAH tidak dianjurkan.');
    if(G==='3') plan.push('Optimalkan terapi penyakit paru, oksigen jangka panjang, dan rehabilitasi paru. PH-ILD: pertimbangkan treprostinil inhalasi.',...(pvr>5?['PVR >5 WU menunjukkan PH berat: rujuk ke pusat PH dan transplantasi.']:[]));
    if(G==='4') plan.push('Antikoagulan seumur hidup; nilai endarterektomi pulmoner, angioplasti balon, atau riociguat.'); if(G==='5') plan.push('Obati penyakit dasar dan rujuk ke pusat PH.');
    if(G==='1'){ if(!R) plan.push('Isi kelas fungsional, uji jalan 6 menit, atau NT-proBNP untuk menentukan terapi.');
      else if(!fu) plan.push(com?'Ada komorbid kardiopulmoner: mulai monoterapi PDE5i atau ERA, lalu tambah secara individual.':R.s===4?'Risiko tinggi: terapi awal tiga obat, yaitu ERA + PDE5i + prostasiklin IV atau SC.':'Risiko rendah atau menengah: terapi awal ERA + PDE5i.');
      else plan.push(R.s===1?'Risiko rendah: lanjutkan terapi.':com?'Ada komorbid kardiopulmoner: tambahkan PDE5i atau ERA secara individual.':R.s===2?'Tambahkan selexipag, ganti PDE5i dengan riociguat, atau tambahkan sotatercept.':'Tambahkan prostasiklin IV atau SC dan/atau sotatercept; rujuk untuk evaluasi transplantasi paru.');
      if(R&&R.n<3) warn.push(`Risiko dihitung dari ${R.n} dari 3 parameter.`); plan.push('Kontrol tiap 3–6 bulan dengan target risiko rendah.'); }
    const conf=hm&&!no, nm=conf?`Hipertensi pulmoner ${hm.replace('hipertensi pulmoner, ','')}${G?(G==='1'?', ':' ')+PH_G[G][1]:''}`:no?'Tidak terbukti hipertensi pulmoner':`Diduga hipertensi pulmoner${G?(G==='1'?', dugaan ':' ')+PH_G[G][1]:''}, probabilitas ekokardiografi ${pr}`;
    return {box:`<b>${conf||no?cap1(hm):`Probabilitas ${pr}`}</b>${ok(trv)?gaugeHtml(trv,2,4.2,[[2.8,G_OK],[3.4,G_MID],[4.2,G_BAD]],['≤2,8','2,9–3,4','>3,4 m/s']):''}${conf&&ok(pvr)?`PVR ${fmt(pvr)} WU. `:''}${R?`Risiko PAH ${PH_S[R.s]}.`:''}`,
      dx:!conf&&!G&&pr==='rendah'?'Probabilitas hipertensi pulmoner rendah pada ekokardiografi':[nm,conf&&`mPAP ${fmt(m)} mmHg${ok(w)?`, PAWP ${fmt(w)} mmHg`:''}${ok(pvr)?`, PVR ${fmt(pvr)} WU`:''}`,R&&`risiko ${PH_S[R.s]}`,G==='1'&&x.s('phxFc')&&`WHO FC ${['','I','II','III','IV'][x.s('phxFc')]}`].filter(Boolean).join(', '),plan,warn,
      open:{dx:!conf&&!no&&pr!=='rendah',g1:G==='1',g2:G==='2',g3:G==='3',g4:G==='4'||G==='5'||vq==='yes'}};
  },
  refs:'1. Humbert M, Kovacs G, Hoeper MM, Badagliacca R, Berger RMF, Brida M, dkk. 2022 ESC/ERS Guidelines for the diagnosis and treatment of pulmonary hypertension. Eur Respir J. 2023;61(1):2200879. doi:10.1183/13993003.00879-2022<br>2. Chin KM, Gaine SP, Gerges C, Jing ZC, Mathai SC, Tamura Y, dkk. Treatment algorithm for pulmonary arterial hypertension. Eur Respir J. 2024;64(4):2401325. doi:10.1183/13993003.01325-2024'};

// ---------- Dosis antimikroba menurut fungsi ginjal ----------
const DOSIS=PFD_DATA["dosis"], dsDrug=id=>DOSIS.OBAT.find(d=>d.id===id), dsF=['dsAge','dsSex','dsW','dsH','dsCr','dsCl','dsRt'];
// Berat acuan mengikuti rumus sumber (IBW perempuan 45 kg); CrCl memakai berat aktual, atau berat terkoreksi bila IMT ≥30
function dsPatient(o){
  const {age,sex,w,h,cr,cl,rt}=o, m=h/100, bmi=w/(m*m), ibw=(sex==='f'?45:50)+2.3*Math.max(0,h/2.54-60), ob=bmi>=30, adj=ibw+0.4*(w-ibw), lbw=sex==='f'?1.07*w-148*w*w/(h*h):1.10*w-128*w*w/(h*h);
  const cg=cgCrCl(age,ob?adj:w,cr,sex), crcl=ok(cl)?cl:cg;
  return {bmi,ibw,adj,lbw,ob,w,bsa:Math.sqrt(w*h/3600),crcl,cg:!ok(cl),ckg:(140-age)*(sex==='f'?0.85:1)/(72*cr),rt:rt||'no'};
}
const dsKg=(P,d)=>P.ob&&d.w==='adj'?[P.adj,'berat terkoreksi']:P.ob&&d.w==='lean'?[P.lbw,'berat tanpa lemak']:[P.w,'berat aktual'];
// "5 mg/kg" menjadi "5 mg/kg = 300 mg"
function dsMg(t,P,d){
  if(d.id==='rif') return t; // 10 mg/kg pada rifampisin hanya untuk ≤45 kg
  const num=s=>parseFloat(s.replace(/\./g,'').replace(',','.')), rnd=(x,u)=>{ const s=u==='unit'?10000:x>=100?10:x>=20?5:1; return Math.round(Math.min(x,d.max||1e9)/s)*s; };
  return t.replace(/([\d.]+(?:,\d+)?)(?:–([\d.]+(?:,\d+)?))? (mg|unit)\/(kg|m²)(\/hari)?/g,(m,a,b,u,per,day)=>{ const k=per==='kg'?dsKg(P,d)[0]:P.bsa; if(!ok(k)) return m; const x=rnd(num(a)*k,u), y=b?rnd(num(b)*k,u):x; return `${m} = <b>${fmt(x,0)}${y!==x?'–'+fmt(y,0):''} ${u}${day||''}</b>`; });
}
function dsPick(d,P){ // {t:[dosis per indikasi], k:status, gap}
  if(d.prot) return {t:['ikuti protokol dan pemantauan kadar'],k:'Protokol khusus'};
  if(P.rt==='hd'||P.rt==='crrt'){ const t=P.rt==='hd'?d.hd:d.crrt; return {t:t||d.ind.map(()=>'tidak ada data'),k:!t?'Tidak ada data':d.same?'Tanpa penyesuaian':P.rt==='hd'?'Dosis HD':'Dosis CRRT'}; }
  const c=d.perkg?P.ckg:P.crcl; if(!ok(c)) return null; const i=d.rows.findIndex(r=>c>=r[0]);
  return {t:d.rows[i][1],k:d.same?'Tanpa penyesuaian':i===0?'Dosis penuh':'Dosis disesuaikan',gap:d.gap&&c>=d.gap[0]&&c<=d.gap[1]&&'Sumber tidak mencantumkan penyesuaian pada rentang CrCl ini; ditampilkan dosis penuh.',low:d.low&&c<d.low[0]&&d.low[1]};
}
const dsFields=f=>grid(numField('dsAge','Usia (tahun)',f,'mis. 58'),selField('dsSex','Jenis kelamin',SEXS,f),numField('dsW','Berat badan (kg)',f,'mis. 60'),numField('dsH','Tinggi badan (cm)',f,'mis. 165'),numField('dsCr','Kreatinin serum (mg/dL)',f,'mis. 1,4'),numField('dsCl','CrCl yang sudah diketahui (opsional)',f),selField('dsRt','Terapi pengganti ginjal',[['no','Tidak'],['hd','HD intermiten'],['crrt','CRRT']],f));
// nilai pasien dibawa antarmodul selama halaman terbuka
function dsRead(errs){
  const n=(id,a,b,l)=>{ const r=vNum(id,a,b,l); if(r.err) errs.push(r.err); return r.v===null?NaN:r.v; };
  window._dsP=Object.fromEntries(dsF.map(id=>[id,hubEl(id).value]));
  return dsPatient({age:n('dsAge',15,110,'Usia'),sex:vSel('dsSex'),w:n('dsW',25,300,'Berat badan'),h:n('dsH',120,220,'Tinggi badan'),cr:n('dsCr',0.1,25,'Kreatinin'),cl:n('dsCl',0,250,'CrCl'),rt:vSel('dsRt')});
}
const dsRestore=()=>Object.entries(window._dsP||{}).forEach(([k,v])=>{ if(hubEl(k)&&v) hubEl(k).value=v; });
const dsKidney=P=>P.rt==='hd'?'HD intermiten 3×/minggu':P.rt==='crrt'?'CRRT (CVVHD atau CVVHDF)':ok(P.crcl)?`CrCl ${fmt(P.crcl)} mL/menit${P.cg?' (Cockcroft–Gault)':''}`:'';
function dsCard(d,P,pick){
  const r=dsPick(d,P), kg=/mg\/kg|unit\/kg/.test(JSON.stringify(d.rows)), msgs=r?[r.gap,r.low,P.ob&&d.ob&&'Obesitas: sumber merujuk ke panduan dosis obesitas terpisah.'].filter(Boolean):[], rows=r?r.t.map((t,i)=>[d.ind[i]||'',dsMg(t,P,d)]).filter((_,i)=>pick===undefined||pick<0||i===pick):[];
  return `<div class="ds-c"><h4>${d.n} <small>${d.r}</small></h4>${r?`<span class="pill ${r.k==='Dosis disesuaikan'?'badge-carmine':'badge-prussian'}">${r.k}</span><dl>${rows.map(([i,t])=>`<dt>${i}</dt><dd>${t}</dd>`).join('')}</dl>${kg&&ok(P.w)?`<p class="tn-note">Memakai ${dsKg(P,d)[1]} ${fmt(dsKg(P,d)[0])} kg.</p>`:''}`:'<p class="tn-note">Isi data ginjal pasien.</p>'}${msgs.length?`<div class="calc-warn">${msgs.join(' ')}</div>`:''}${d.note?`<p class="tn-note">${d.note}</p>`:''}</div>`;
}
const DS_REF='Stanford Health Care. Antimicrobial dosing reference guide. Disetujui ABX Subcommittee, Agustus 2026.';
// kotak dosis di dalam modul lain; ids = obat yang relevan
const doseBox=(ids,intro='')=>`${intro?`<p class="tn-note">${intro}</p>`:''}<div class="ds-box" data-ids="${ids}">${dsFields('dsBoxRun')}<div id="dsBoxErr"></div><p class="calc-out" id="dsBoxK" aria-live="polite">Isi usia, berat badan, dan kreatinin, atau CrCl yang sudah diketahui.</p><div class="ds-g" id="dsBoxOut"></div><button type="button" class="mini-btn" onclick="window._dsPick='${ids}'.split(',');openCustom('dosis')">Pilih obat lain di kalkulator dosis</button></div>${refLine(DS_REF)}`;
function dsBoxRun(){
  const b=document.querySelector('.ds-box'); if(!b) return; const errs=[], P=dsRead(errs), k=dsKidney(P);
  hubEl('dsBoxErr').innerHTML=errBox(errs); hubEl('dsBoxK').innerHTML=k?`<b>${k}</b>`:'Isi usia, berat badan, dan kreatinin, atau CrCl yang sudah diketahui.';
  hubEl('dsBoxOut').innerHTML=k?b.dataset.ids.split(',').map(id=>dsCard(dsDrug(id),P)).join(''):'';
}
new MutationObserver(()=>{ const b=document.querySelector('.ds-box:not([data-on])'); if(b){ b.dataset.on=1; dsRestore(); dsBoxRun(); } }).observe(hubEl('toolContainer'),{childList:true});
let dsSel=new Map(); // id obat → indeks indikasi (-1 = semua)
function dsList(){
  const g=vSel('dsG',''), q=norm(vSel('dsQ','')), L=DOSIS.OBAT.filter(d=>q?norm(d.n).includes(q):d.g===g);
  hubEl('dsList').innerHTML=L.length?L.map(d=>`<button type="button" class="tl-b" aria-pressed="${dsSel.has(d.id)}" onclick="dsToggle('${d.id}')"><b>${d.n}</b><small>${d.r}</small></button>`).join(''):'<p class="tn-note">Obat tidak ada di dalam sumber.</p>';
}
function dsToggle(id){ if(dsSel.has(id)) dsSel.delete(id); else dsSel.set(id,dsDrug(id).ind.length>1?-1:0); hubRun(); }
HUBS.dosis={p:'dsx',dxT:'Ringkasan Dosis',
  intake:f=>blk('1. Data pasien',dsFields(f))+blk('2. Pilih obat',grid(`<div class="field"><label for="dsQ">Cari nama obat</label><input type="search" id="dsQ" placeholder="mis. meropenem" autocomplete="off" oninput="${f}()"></div>`,`<div class="field"><label for="dsG">Golongan</label><select id="dsG" data-plain onchange="hubEl('dsQ').value='';${f}()">${optHtml(DOSIS.GRUP)}</select></div>`)+'<div class="tl-s long ds-l" id="dsList" role="group" aria-label="Daftar obat"></div>')+blk('3. Indikasi dan dosis','<div class="ds-g" id="dsOut"></div>'),
  mods:()=>[['wt','Berat acuan dan cara hitung','<div id="dsWt"></div>']],
  init(){ dsRestore(); if(window._dsPick){ dsSel=new Map(window._dsPick.map(id=>[id,dsDrug(id).ind.length>1?-1:0])); hubEl('dsG').value=dsDrug(window._dsPick[0]).g; window._dsPick=null; } },
  calc(){
    const errs=[], P=dsRead(errs), k=dsKidney(P), S=[...dsSel].map(([id,i])=>[dsDrug(id),i]), plan=[], warn=[...errs]; dsList();
    const line=([d,i])=>{ const r=dsPick(d,P); return r?`${d.n} ${d.r==='IV/PO'?'':d.r+' '}${(i<0?r.t.map((t,j)=>`${d.ind[j]}: ${t}`).join('; '):`${dsMg(r.t[i],P,d)}${d.ind.length>1?`, indikasi ${d.ind[i][0].toLowerCase()+d.ind[i].slice(1)}`:''}`)}`.replace(/<[^>]+>/g,''):''; };
    if(P.rt==='hd') plan.push('Berikan dosis setelah HD pada hari dialisis; dosis HD mengasumsikan jadwal 3×/minggu.'); if(P.rt==='crrt') plan.push('Dosis CRRT berlaku untuk CVVHD dan CVVHDF; CVVH umumnya memerlukan dosis lebih rendah.');
    if(k&&S.length) plan.push('Dosis pertama pada sepsis umumnya tidak dikurangi; penyesuaian berlaku mulai dosis berikutnya.','Nilai ulang dosis saat fungsi ginjal berubah.'); if(S.some(([,i])=>i<0)) plan.push('Pilih indikasi pada tiap obat agar teks salinan hanya memuat satu dosis.');
    if(P.rt==='no'&&P.crcl>130) warn.push('CrCl >130 mL/menit: risiko kadar obat kurang pada pasien kritis; pertimbangkan infus diperpanjang dan pemantauan kadar.');
    return {box:k?`<b>${k}</b>${P.rt==='no'?gaugeHtml(P.crcl,0,120,[[10,G_BAD],[30,'#a7418f'],[50,G_MID],[120,G_OK]],['<10','10–29','30–50','>50']):''}${ok(P.bmi)?`IMT ${fmt(P.bmi)} kg/m²${P.ob?', obesitas: berat terkoreksi dipakai':''}.`:''}`:'Isi usia, berat badan, dan kreatinin, atau CrCl yang sudah diketahui.',
      dx:k&&S.length?`${k}\n${S.map(line).join('\n')}`:'Isi data pasien dan pilih obat untuk menyusun dosis.',plan,warn,
      out:{dsOut:S.length?S.map(([d,i])=>`<div>${d.ind.length>1?`<div class="field"><label for="dsI_${d.id}">Indikasi ${d.n}</label><select id="dsI_${d.id}" data-plain onchange="dsSel.set('${d.id}',+this.value);hubRun()"><option value="-1">Semua indikasi</option>${d.ind.map((t,j)=>`<option value="${j}"${j===i?' selected':''}>${t.replace(/<[^>]+>/g,'')}</option>`).join('')}</select></div>`:''}${dsCard(d,P,i)}</div>`).join(''):'<p class="tn-note">Pilih satu obat atau lebih pada bagian 2.</p>',
        dsWt:liHtml([`Berat ideal (IBW): ${fmt(P.ibw)} kg. Laki-laki 50 kg, perempuan 45 kg, ditambah 2,3 kg tiap inci di atas 60 inci.`,`Berat terkoreksi (AdjBW): ${fmt(P.adj)} kg = IBW + 0,4 × (berat aktual − IBW); dipakai bila IMT ≥30.`,`Berat tanpa lemak (LBW): ${fmt(P.lbw)} kg; dipakai untuk etambutol dan pirazinamid pada obesitas.`,`Luas permukaan tubuh (Mosteller): ${fmt(P.bsa,2)} m².`,'CrCl dihitung dengan rumus Cockcroft–Gault memakai berat aktual, atau berat terkoreksi bila IMT ≥30.'])},open:{wt:P.ob}};
  },
  note:'Dosis berasal dari satu rumah sakit di Amerika Serikat; cocokkan dengan pola kuman, formularium, dan protokol setempat. Estimasi CrCl tidak valid pada gagal ginjal akut. Catatan pemantauan (kalium, CK, QTc, dan sejenisnya) ditambahkan di luar sumber.',
  refs:DS_REF};

// ---------- Mikosis dan aspergilosis paru ----------
const MK_F=[['ipa','IPA: Aspergilosis paru invasif'],['cpa','CPA: Aspergilosis paru kronik, aspergiloma'],['abpa','ABPA: Aspergilosis bronkopulmoner alergi'],['muk','Mukormikosis: Sering pada ketoasidosis diabetik'],['krip','Kriptokokosis: Antigen kriptokokus (CrAg)'],['pcp','PCP: Pneumoni pneumosistis'],['histo','Histoplasmosis: Pajanan guano atau tanah'],['kand','Kandidosis paru: Jarang, sering hanya kolonisasi']];
const MK_HOST=[['mkNeu','Neutropenia <500/µL selama >10 hari'],['mkHem','Keganasan hematologi aktif'],['mkSct','Transplantasi sel punca alogenik atau GVHD berat'],['mkSot','Transplantasi organ padat'],['mkSte','Kortikosteroid ≥0,3 mg/kg/hari prednison selama ≥3 minggu dalam 60 hari'],['mkImm','Imunosupresan sel T atau sel B dalam 90 hari'],['mkPid','Imunodefisiensi primer berat']];
const MK_CT=[['mkHalo','Lesi padat berbatas tegas, dengan atau tanpa tanda halo'],['mkCres','Tanda bulan sabit'],['mkCav','Kavitas'],['mkWed','Konsolidasi baji, segmental, atau lobar'],['mkRev','Tanda halo terbalik']];
const MK_LV={terbukti:['Terbukti','<i>proven</i>'],diyakini:['Diyakini','<i>probable</i>'],mungkin:['Mungkin','<i>possible</i>']};
// EORTC/MSGERC 2020: galaktomanan serum ≥1,0, BAL ≥1,0, atau serum ≥0,7 bersama BAL ≥0,8
const gmPos=(s,b)=>s>=1||b>=1||(s>=0.7&&b>=0.8);
const eortc=(host,ct,myco,tissue)=>tissue?'terbukti':host&&ct&&myco?'diyakini':host&&ct?'mungkin':'';
// subtipe CPA (ESCMID/ERS 2016)
function cpaType(o){ // mo ≥3 bulan; cav '', one, many; ball, nod, fib2, ig, micro, mild (imunokompromais ringan, 1–3 bulan), prog
  if(o.mild&&o.cav&&(o.ig||o.micro)) return 'SAIA'; if(!(o.ig||o.micro)||!o.mo) return '';
  if(o.fib2&&o.cav) return 'CFPA'; if(o.cav==='one'&&o.ball&&!o.prog) return 'SA'; if(o.cav) return 'CCPA'; return o.nod?'NOD':'';
}
const CPA_N={SA:['aspergiloma simpel','<i>simple aspergilloma</i>, SA'],CCPA:['aspergilosis paru kronik kavitas','<i>chronic cavitary pulmonary aspergillosis</i>, CCPA'],CFPA:['aspergilosis paru kronik dengan fibrosis','<i>chronic fibrosing pulmonary aspergillosis</i>, CFPA'],NOD:['nodul aspergilus','<i>Aspergillus nodule</i>'],SAIA:['aspergilosis invasif subakut','<i>subacute invasive aspergillosis</i>, SAIA']};
// ISHAM-ABPA 2024
function abpaCrit(o){ // pre, afige kUA/L, skin, ige IU/mL, igg, eos /µL, img
  const sens=o.afige>=0.35||(!ok(o.afige)&&o.skin), n=[o.igg,o.eos>=500,o.img].filter(Boolean).length;
  return {sens,n,met:!!(o.pre&&sens&&(o.ige>=500?n>=2:o.ige<500&&n===3)),low:o.ige<500};
}
const hubBlank=()=>[...document.querySelectorAll('.hub-in input,.hub-in select')].every(e=>e.type==='checkbox'?!e.checked:e.tagName==='SELECT'?e.selectedIndex<1:!e.value);
const BLANK={box:'Isi data untuk menilai kriteria.',dx:'Isi data untuk menyusun diagnosis.',plan:[],warn:[],open:{}};
HUBS.mikosis={p:'mk',
  intake:f=>`<div class="pathway-block"><h4>1. Bentuk penyakit yang dicurigai</h4><div class="field"><label for="mkF">Bentuk mikosis paru</label><select id="mkF" data-tile onchange="${f}()">${optHtml(MK_F)}</select></div></div>`+
    `<div id="mkWHost">${blk('2. Faktor pejamu',MK_HOST.map(a=>chkField(a[0],a[1],f)).join('')+chkField('mkIcu','ICU tanpa faktor di atas: influenza berat, COVID-19, PPOK, atau sirosis',f)+`<div id="mkWDm">${chkField('mkDm','Diabetes tidak terkontrol atau ketoasidosis',f)}</div>`)}${blk('3. Temuan CT toraks',MK_CT.map(a=>chkField(a[0],a[1],f)).join(''))}${blk('4. Mikologi',grid(`<div id="mkWGs">${numField('mkGmS','Galaktomanan serum (indeks)',f,'mis. 1,2')}</div>`,`<div id="mkWGb">${numField('mkGmB','Galaktomanan BAL (indeks)',f,'mis. 1,0')}</div>`)+chkField('mkHyf','Hifa pada mikroskopi dahak, BAL, atau sikatan',f)+chkField('mkCul','Biakan kapang positif dari saluran napas bawah',f)+chkField('mkPcr','PCR jamur positif pada ≥2 sampel atau serum dan BAL',f)+chkField('mkTis','Hifa pada jaringan dengan kerusakan jaringan, atau biakan dari lokasi steril',f))}</div>`+
    `<div id="mkWCpa">${blk('2. Gambaran klinis dan CT',grid(selField('cpMo','Gejala atau perubahan radiologis ≥3 bulan',YN,f),selField('cpCav','Kavitas',[['','Tidak ada'],['one','Tunggal'],['many','Lebih dari satu']],f),selField('cpProg','Gejala bermakna atau progresif secara radiologis',YN,f))+chkField('cpBall','Bola jamur di dalam kavitas',f)+chkField('cpNod','Nodul <3 cm',f)+chkField('cpFib','Fibrosis luas ≥2 lobus',f)+chkField('cpHem','Hemoptisis',f)+chkField('cpMild','Imunokompromais ringan dengan perjalanan 1–3 bulan (diabetes, alkohol, steroid)',f))}${blk('3. Bukti <i>Aspergillus</i> dan eksklusi',chkField('cpIg','IgG <i>Aspergillus</i> atau presipitin positif',f)+chkField('cpMic','Mikroskopi, biakan, PCR, atau galaktomanan BAL positif',f)+grid(selField('cpEx','TB aktif, NTM, dan keganasan sudah disingkirkan',YN,f),selField('cpOp','Layak operasi dan lesi terlokalisasi',YN,f)))}</div>`+
    `<div id="mkWAb">${blk('2. Kriteria ISHAM-ABPA 2024',chkField('abPre','Asma, fibrosis kistik, PPOK, atau bronkiektasis; atau gambaran klinis dan radiologis yang sesuai',f)+chkField('abSk','Uji kulit <i>Aspergillus</i> positif',f)+chkField('abIgg','IgG <i>A. fumigatus</i> positif',f)+grid(numField('abAf','IgE spesifik <i>A. fumigatus</i> (kUA/L)',f,'mis. 2,1'),numField('abIge','IgE total (IU/mL)',f,'mis. 1.800'),numField('abEos','Eosinofil darah (sel/µL)',f,'mis. 700')))}${blk('3. Pencitraan dan perjalanan penyakit',chkField('abBr','Bronkiektasis',f)+chkField('abMp','Sumbat mukus atau tanda jari dalam sarung tangan',f)+chkField('abHam','Mukus beratenuasi tinggi (HAM)',f)+chkField('abFlt','Opasitas berpindah',f)+chkField('abCpf','Fibrosis, kavitas, bola jamur, atau fibrotoraks',f)+grid(selField('abPh','Fase penyakit',[['new','Baru terdiagnosis'],['ex','Eksaserbasi: gejala memburuk >14 hari dan IgE naik ≥50%'],['rem','Remisi: stabil ≥6 bulan tanpa steroid'],['dep','Bergantung obat: kambuh saat obat diturunkan'],['adv','Lanjut: ≥10 segmen dengan kor pulmonal atau gagal napas']],f)))}</div>`+
    `<div id="mkWKr">${blk('2. Data klinis dan mikologi',chkField('krAg','CrAg serum positif',f)+chkField('krMic','Biakan, sitologi, atau CrAg BAL positif',f)+chkField('krTis','Ragi berkapsul pada jaringan paru',f)+chkField('krHiv','HIV atau imunosupresi',f)+chkField('krCns','Meningitis, penyakit diseminata, atau CrAg titer tinggi',f)+chkField('krSev','Gagal napas atau lesi paru luas',f))}</div>`+
    `<div id="mkWPc">${blk('2. Data klinis dan laboratorium',grid(numField('pcCd','CD4 (sel/µL)',f,'mis. 80'),numField('pcPa','PaO2 udara ruangan (mmHg)',f,'mis. 65'),numField('pcAa','Gradien A-a (mmHg)',f,'mis. 40'))+chkField('pcImm','Steroid ≥20 mg/hari selama ≥4 minggu, transplantasi, atau keganasan',f)+chkField('pcCt','Opasitas kaca asahan difus bilateral',f)+chkField('pcBdg','PCR <i>P. jirovecii</i> atau 1,3-β-D-glukan positif',f)+chkField('pcMic','Organisme terlihat pada dahak terinduksi, BAL, atau jaringan',f)+chkField('pcG6','Defisiensi G6PD',f))}</div>`+
    `<div id="mkWHi">${blk('2. Data klinis dan mikologi',chkField('hiExp','Pajanan gua, kelelawar, unggas, atau tanah terkontaminasi',f)+chkField('hiAg','Antigen atau antibodi <i>Histoplasma</i> positif',f)+chkField('hiMic','Biakan atau histopatologi positif',f)+chkField('hiImm','HIV atau imunosupresi',f)+chkField('hiSev','Hipoksemia, infiltrat difus, atau diseminasi',f)+chkField('hiChr','Kavitas kronik',f))}</div>`+
    `<div id="mkWKa">${blk('2. Data klinis dan mikologi',chkField('kaSp','<i>Candida</i> tumbuh dari dahak atau BAL',f)+chkField('kaBl','Kandidemia atau kandidiasis diseminata',f)+chkField('kaTis','Ragi atau pseudohifa di dalam jaringan paru',f))}</div>`,
  mods:()=>[['crit','Kriteria diagnosis','<h4>Aspergilosis dan kapang invasif (EORTC/MSGERC 2020)</h4>'+liHtml(['Terbukti (<i>proven</i>): hifa dalam jaringan dengan kerusakan jaringan, atau biakan dari lokasi steril.','Diyakini (<i>probable</i>): faktor pejamu + gambaran CT + bukti mikologi.','Mungkin (<i>possible</i>): faktor pejamu + gambaran CT tanpa bukti mikologi.'])+'<h4>CPA (ESCMID/ERS 2016)</h4>'+liHtml(['Kavitas atau nodul dengan gejala atau perubahan radiologis ≥3 bulan, bukti infeksi atau respons imun terhadap <i>Aspergillus</i>, dan diagnosis lain tersingkir.'])+'<h4>ABPA (ISHAM 2024)</h4>'+liHtml(['Wajib: IgE spesifik ≥0,35 kUA/L (atau uji kulit) dan IgE total ≥500 IU/mL.','Ditambah ≥2 dari: IgG positif, eosinofil ≥500/µL, dan pencitraan yang sesuai.'])],
    ['dose','Dosis antijamur menurut fungsi ginjal',doseBox('vori,isavu,posa,amfob,kaspo,fluko,tmp','Itrakonazol dan flusitosin tidak tercantum di sumber dosis ini.')],
    ['tdm','Pemantauan obat dan interaksi',liHtml(['Vorikonazol: kadar palung 1–5,5 mg/L pada hari ke-4–7; pantau fungsi hati, QTc, dan gangguan penglihatan.','Itrakonazol: kadar palung ≥0,5 mg/L; hindari pada gagal jantung; kapsul diminum dengan makanan.','Posakonazol: kadar palung >1 mg/L; pantau kalium dan tekanan darah.','Amfoterisin B liposomal: pantau kreatinin, kalium, dan magnesium.','Rifampisin menurunkan kadar azol secara bermakna; hindari kombinasi pada pasien TB dan pilih alternatif.'])]],
  calc(x){
    const F=x.s('mkF'), c=x.c, mold=F==='ipa'||F==='muk'; Object.entries({mkWHost:mold,mkWCpa:F==='cpa',mkWAb:F==='abpa',mkWKr:F==='krip',mkWPc:F==='pcp',mkWHi:F==='histo',mkWKa:F==='kand',mkWDm:F==='muk',mkWGs:F==='ipa',mkWGb:F==='ipa'}).forEach(([k,v])=>x.show(k,v));
    const plan=[], warn=[]; let head='', why='', dx='', op={crit:true};
    const lv=(k,n)=>{ head=`${MK_LV[k][0]}: ${n}`; dx=`${n} ${MK_LV[k][0].toLowerCase()} (${MK_LV[k][1].replace(/<[^>]+>/g,'')})`; op={dose:true}; };
    if(mold){
      const host=MK_HOST.some(a=>c(a[0]))||(F==='muk'&&c('mkDm')), ct=MK_CT.some(a=>c(a[0])&&(a[0]!=='mkRev'||F==='muk')), gs=x.n('mkGmS',0,20,'Galaktomanan serum'), gb=x.n('mkGmB',0,20,'Galaktomanan BAL'), my=c('mkHyf')||c('mkCul')||c('mkPcr')||(F==='ipa'&&gmPos(gs,gb)), k=eortc(host,ct,my,c('mkTis')), n=F==='ipa'?'aspergilosis paru invasif':'mukormikosis paru', hs=[...MK_HOST,['mkDm','Diabetes tidak terkontrol']].filter(a=>c(a[0])&&(a[0]!=='mkDm'||F==='muk')).map(a=>a[1].split(' (')[0].replace(/^./,z=>z.toLowerCase()));
      why=`Faktor pejamu ${host?'ada':'tidak ada'}, CT ${ct?'sesuai':'belum sesuai'}, mikologi ${my||c('mkTis')?'positif':'negatif atau belum ada'}.`;
      if(k){ lv(k,n); if(hs.length) dx+=`, faktor pejamu ${hs.join(', ')}`; } else { head='Kriteria belum terpenuhi'; dx=`Dugaan ${n}, kriteria EORTC/MSGERC belum terpenuhi`; }
      if(!host&&c('mkIcu')) warn.push('Kriteria EORTC/MSGERC tidak dirancang untuk pasien ICU tanpa faktor pejamu klasik. Pakai definisi FUNDICU 2024, lakukan bronkoskopi dengan galaktomanan BAL, dan mulai terapi bila kecurigaan tinggi.');
      if(F==='ipa'){ plan.push(k||c('mkIcu')?'Vorikonazol 6 mg/kg IV tiap 12 jam 2 dosis lalu 4 mg/kg tiap 12 jam, atau isavukonazol 200 mg tiap 8 jam 6 dosis lalu 200 mg/hari.':'Lengkapi CT toraks, galaktomanan serum dan BAL, serta biakan jamur.'); if(k) plan.push('Alternatif: posakonazol atau amfoterisin B liposomal 3 mg/kg/hari. Lama terapi minimal 6–12 minggu.','Kurangi imunosupresi bila mungkin; ulangi CT setelah ≥2 minggu.'); if(k==='mungkin') plan.push('Bronkoskopi dengan BAL untuk mencari bukti mikologi.'); }
      else { if(k||c('mkRev')) plan.push('Amfoterisin B liposomal 5–10 mg/kg/hari segera; jangan menunggu histopatologi.','Debridemen atau reseksi bedah dini bila memungkinkan.','Setelah stabil: isavukonazol atau posakonazol oral sampai resolusi dan imunosupresi membaik.'); else plan.push('Lengkapi CT toraks dan biopsi atau BAL untuk mikroskopi dan biakan.'); plan.push('Kendalikan glukosa dan asidosis; hentikan deferoksamin.'); warn.push('Vorikonazol tidak aktif terhadap Mucorales. Galaktomanan negatif tidak menyingkirkan mukormikosis.'); }
    } else if(F==='cpa'){
      const cav=x.s('cpCav'), prog=x.s('cpProg')==='yes', t=cpaType({mo:x.s('cpMo')==='yes',cav,ball:c('cpBall'),nod:c('cpNod'),fib2:c('cpFib'),ig:c('cpIg'),micro:c('cpMic'),mild:c('cpMild'),prog}), ex=x.s('cpEx'), opb=x.s('cpOp')==='yes';
      if(t){ head=cap1(CPA_N[t][0]); op={dose:true}; dx=`${ex==='yes'?'':'Dugaan '}${ex==='yes'?cap1(CPA_N[t][0]):CPA_N[t][0]} (${CPA_N[t][1].replace(/<[^>]+>/g,'')})${c('cpBall')&&t!=='SA'?' dengan bola jamur':''}${c('cpHem')?', hemoptisis':''}`; why=ex==='yes'?'Kriteria CPA terpenuhi.':'Diagnosis lain belum tersingkir.'; }
      else { head='Kriteria CPA belum terpenuhi'; why='Perlu kavitas atau nodul, perjalanan ≥3 bulan, dan bukti <i>Aspergillus</i>.'; dx='Dugaan aspergilosis paru kronik, kriteria belum terpenuhi'; plan.push('Periksa IgG <i>Aspergillus</i>, biakan jamur dahak, dan CT toraks; ulangi pencitraan dalam 3 bulan.'); }
      if(ex!=='yes') warn.push('Singkirkan TB aktif (TCM dan biakan), NTM, dan keganasan sebelum menegakkan CPA.');
      if(t==='SA') plan.push(c('cpHem')||opb?'Reseksi bedah bila faal paru memadai, terutama bila ada hemoptisis.':'Tanpa gejala dan stabil: pantau klinis serta CT tiap 3–6 bulan.'); if(t==='SA'&&!opb&&c('cpHem')) plan.push('Tidak layak operasi: pertimbangkan antijamur oral jangka panjang atau instilasi intrakavitas.');
      if(t==='CCPA'||t==='CFPA') plan.push(prog||c('cpHem')||t==='CFPA'?'Itrakonazol 200 mg 2×/hari atau vorikonazol 150–200 mg 2×/hari selama ≥12 bulan; uji acak 2022 menunjukkan kekambuhan 10% pada 12 bulan dibandingkan 38% pada 6 bulan.':'Gejala minimal dan stabil: dapat dipantau tiap 3–6 bulan.'); if(t==='NOD') plan.push('Reseksi atau biopsi untuk menyingkirkan kanker. Nodul tunggal yang terangkat lengkap umumnya tidak perlu antijamur.'); if(t==='SAIA') plan.push('Obati seperti IPA: vorikonazol sebagai pilihan pertama, umumnya ≥6 bulan.');
      if(c('cpHem')) plan.push('Hemoptisis: asam traneksamat, lalu BAE bila sedang sampai masif (lihat modul hemoptisis).');
    } else if(F==='abpa'){
      const af=x.n('abAf',0,1000,'IgE spesifik'), ige=x.n('abIge',0,100000,'IgE total'), eos=x.n('abEos',0,50000,'Eosinofil'), img=['abBr','abMp','abHam','abFlt','abCpf'].some(c), r=abpaCrit({pre:c('abPre'),afige:af,skin:c('abSk'),ige,igg:c('abIgg'),eos,img}), ty=c('abCpf')?'ABPA-CPF':c('abHam')?'ABPA-HAM':c('abMp')?'ABPA-MP':c('abBr')?'ABPA-B':'ABPA-S', ph=x.s('abPh');
      head=r.met?`Kriteria ABPA terpenuhi: ${ty}`:'Kriteria ABPA belum terpenuhi'; why=`Sensitisasi ${r.sens?'positif':'belum terbukti'}, IgE total ${ok(ige)?fmt(ige,0)+' IU/mL':'belum diperiksa'}, ${r.n} dari 3 kriteria tambahan.${r.met&&r.low?' IgE <500 IU/mL dapat diterima karena kriteria lain lengkap.':''}`;
      const pn={new:'fase akut',ex:'eksaserbasi',rem:'remisi',dep:'bergantung obat',adv:'lanjut'}[ph]; dx=r.met?`Aspergilosis bronkopulmoner alergi (${ty}), ${pn}`:'Dugaan aspergilosis bronkopulmoner alergi, kriteria ISHAM 2024 belum terpenuhi'; op=r.met?{dose:true}:{crit:true};
      if(!r.met) plan.push('Lengkapi IgE spesifik, IgE total, IgG <i>A. fumigatus</i>, eosinofil, dan CT toraks.'); else {
        if(ph==='new'||ph==='ex') plan.push('Prednisolon 0,5 mg/kg/hari 2 minggu, selang sehari 8 minggu, lalu turunkan 5 mg tiap 2 minggu (total 3–5 bulan), <b>atau</b> itrakonazol 400 mg/hari terbagi 2 selama 4 bulan.'); if(ph==='ex') plan.push('Eksaserbasi berulang (≥2 dalam 1–2 tahun): kombinasi prednisolon dan itrakonazol.');
        if(ph==='rem') plan.push('Hentikan obat dan pantau klinis serta IgE total tiap 3–6 bulan.'); if(ph==='dep') plan.push('Itrakonazol jangka panjang, atau biologis (omalizumab, mepolizumab, benralizumab, atau dupilumab).'); if(ph==='adv') plan.push('Obati penyakit aktif, oksigen jangka panjang, rehabilitasi, dan evaluasi transplantasi paru.');
        plan.push('Nilai respons minggu ke-8: gejala membaik ≥50% dan IgE turun ≥20%.'); if(c('abMp')||c('abHam')) plan.push('Kolaps akibat sumbat mukus: bronkoskopi terapeutik bila tidak membaik dalam beberapa minggu.'); }
      if(ok(af)&&af<0.35&&c('abPre')) warn.push('IgE spesifik <i>A. fumigatus</i> <0,35 kUA/L: pertimbangkan mikosis bronkopulmoner alergi (ABPM) akibat jamur lain.'); warn.push('Singkirkan TB dan strongiloidiasis sebelum memulai kortikosteroid.');
    } else if(F==='krip'){
      const t=c('krTis'), m=c('krMic'), a=c('krAg'), cns=c('krCns'), sev=c('krSev'); if(t||m) lv(t?'terbukti':'diyakini','kriptokokosis paru'); else { head=a?'Dugaan kriptokokosis paru':'Data belum cukup'; dx=a?'Dugaan kriptokokosis paru, CrAg serum positif':'Dugaan kriptokokosis paru, mikologi belum ada'; } why='CrAg serum positif menunjukkan penyakit invasif pada pasien imunokompromais.'; if(cns) dx+=', dengan keterlibatan sistem saraf pusat atau diseminata';
      if(cns||sev) plan.push('Induksi amfoterisin B liposomal 3–4 mg/kg/hari + flusitosin 25 mg/kg tiap 6 jam selama ≥2 minggu.','Konsolidasi flukonazol 400–800 mg/hari 8 minggu, lalu rumatan 200 mg/hari ≥12 bulan.'); else if(t||m||a) plan.push('Penyakit ringan–sedang terbatas di paru: flukonazol 400 mg/hari selama 6–12 bulan.');
      plan.push('Periksa CrAg serum, HIV, dan CD4.'); if(!cns) plan.push('Pungsi lumbal pada pasien imunokompromais, bergejala neurologis, atau CrAg serum titer tinggi.'); if(c('krHiv')&&cns) warn.push('Tunda ARV 4–6 minggu setelah terapi antijamur pada meningitis kriptokokus.');
    } else if(F==='pcp'){
      const cd=x.n('pcCd',0,3000,'CD4'), pa=x.n('pcPa',20,150,'PaO2'), aa=x.n('pcAa',0,600,'Gradien A-a'), host=cd<200||c('pcImm'), sev=pa<70||aa>=35, k=c('pcMic')?'terbukti':host&&c('pcCt')&&c('pcBdg')?'diyakini':host&&c('pcCt')?'mungkin':''; const known=ok(pa)||ok(aa);
      why=`Risiko pejamu ${host?'ada':'belum tampak'}. ${known?`Derajat ${sev?'sedang–berat':'ringan'}.`:'Isi PaO2 atau gradien A-a untuk menentukan derajat.'}`; if(k){ lv(k,'pneumoni pneumosistis'); if(known) dx+=`, derajat ${sev?'sedang–berat':'ringan'}`; } else { head='Kriteria belum terpenuhi'; dx='Dugaan pneumoni pneumosistis, data belum lengkap'; }
      plan.push('Trimetoprim/sulfametoksazol 15–20 mg/kg/hari TMP terbagi tiap 6–8 jam selama 21 hari (HIV) atau 14–21 hari (non-HIV).'); if(sev) plan.push('Mulai dalam 72 jam: prednison 40 mg 2×/hari 5 hari, 40 mg/hari 5 hari, lalu 20 mg/hari 11 hari.'); plan.push('Profilaksis sekunder setelah terapi selesai; mulai ARV dalam 2 minggu pada HIV.');
      if(c('pcG6')) warn.push('Defisiensi G6PD: hindari dapson dan primakuin; alternatif atovakuon atau pentamidin.'); warn.push('Panduan Stanford mencantumkan 10–15 mg/kg/hari TMP; dosis lebih rendah makin banyak dipakai pada PCP ringan dan gangguan ginjal.');
    } else if(F==='histo'){
      const m=c('hiMic'), a=c('hiAg'), sev=c('hiSev'), chr=c('hiChr'); if(m) lv('terbukti','histoplasmosis paru'); else if(a&&(c('hiExp')||c('hiImm'))) lv('diyakini','histoplasmosis paru'); else { head='Data belum cukup'; dx='Dugaan histoplasmosis paru, mikologi belum ada'; } if(m||a) dx+=sev?', derajat berat':chr?', kronik kavitas':''; why='Gambaran dapat menyerupai TB; periksa keduanya bersamaan.';
      plan.push(sev?'Amfoterisin B liposomal 3 mg/kg/hari 1–2 minggu, lalu itrakonazol 200 mg 2×/hari selama ≥12 minggu (≥12 bulan bila diseminata).':chr?'Itrakonazol 200 mg 3×/hari 3 hari, lalu 1–2×/hari selama ≥12 bulan.':'Gejala >4 minggu: itrakonazol 200 mg 3×/hari 3 hari, lalu 1–2×/hari selama 6–12 minggu. Ringan <4 minggu umumnya sembuh sendiri.','Periksa kadar itrakonazol setelah 2 minggu.');
    } else {
      const t=c('kaTis'), b=c('kaBl'); if(t) lv('terbukti','kandidosis paru'); else { head=c('kaSp')?'Kemungkinan besar kolonisasi':'Data belum cukup'; dx=c('kaSp')?'<i>Candida</i> pada saluran napas, kemungkinan besar kolonisasi'.replace(/<[^>]+>/g,''):'Dugaan kandidosis paru, data belum lengkap'; } if(b) dx+=', dengan kandidemia atau kandidiasis diseminata'; why='Kandidosis paru hanya dapat dipastikan dengan histopatologi.';
      plan.push(t||b?'Ekinokandin (misalnya kaspofungin 70 mg lalu 50 mg/hari), kemudian flukonazol bila peka. Lanjutkan 14 hari setelah biakan darah negatif.':'Jangan mengobati <i>Candida</i> dari dahak atau BAL tanpa bukti invasif; cari patogen lain.'); if(b) plan.push('Cabut kateter vena sentral, periksa mata, dan pertimbangkan ekokardiografi.');
    }
    return hubBlank()?{...BLANK,open:op}:{box:`<b>${head}</b>${why}`,dx:cap1(dx),plan,warn,open:op};
  },
  after(){ dsBoxRun(); },
  note:'Dahak positif jamur saja tidak membuktikan mikosis paru; tafsirkan bersama faktor pejamu dan CT.',
  refs:'1. Donnelly JP, Chen SC, Kauffman CA, Steinbach WJ, Baddley JW, Verweij PE, dkk. Revision and update of the consensus definitions of invasive fungal disease from the EORTC/MSGERC. Clin Infect Dis. 2020;71(6):1367–76.<br>2. Patterson TF, Thompson GR, Denning DW, Fishman JA, Hadley S, Herbrecht R, dkk. Practice guidelines for the diagnosis and management of aspergillosis: 2016 update by the IDSA. Clin Infect Dis. 2016;63(4):e1–60.<br>3. Denning DW, Cadranel J, Beigelman-Aubry C, Ader F, Chakrabarti A, Blot S, dkk. Chronic pulmonary aspergillosis: rationale and clinical guidelines for diagnosis and management. Eur Respir J. 2016;47(1):45–68.<br>4. Sehgal IS, Dhooria S, Muthu V, Prasad KT, Aggarwal AN, Chakrabarti A, dkk. Efficacy of 12-months oral itraconazole versus 6-months oral itraconazole to prevent relapses of chronic pulmonary aspergillosis. Lancet Infect Dis. 2022;22(7):1052–61. doi:10.1016/S1473-3099(22)00057-3<br>5. Agarwal R, Sehgal IS, Muthu V, Denning DW, Chakrabarti A, Soundappan K, dkk. Revised ISHAM-ABPA working group clinical practice guidelines. Eur Respir J. 2024;63(4):2400061. doi:10.1183/13993003.00061-2024<br>6. Bassetti M, Giacobbe DR, Agvald-Ohman C, Akova M, Alastruey-Izquierdo A, Arikan-Akdagli S, dkk. Invasive fungal diseases in adult patients in intensive care unit (FUNDICU). Intensive Care Med. 2024;50(4):502–15. doi:10.1007/s00134-024-07341-7<br>7. Cornely OA, dkk. Global guideline for the diagnosis and management of mucormycosis. Lancet Infect Dis. 2019;19(12):e405–21.<br>8. Chang CC, dkk. Global guideline for the diagnosis and management of cryptococcosis. Lancet Infect Dis. 2024;24(8):e495–512.<br>9. Cornely OA, dkk. Global guideline for the diagnosis and management of candidiasis. Lancet Infect Dis. 2025;25(5):e280–93. doi:10.1016/S1473-3099(24)00749-7<br>10. Thompson GR, Le T, Chindamporn A, Kauffman CA, Alastruey-Izquierdo A, Ampel NM, dkk. Global guideline for the diagnosis and management of the endemic mycoses. Lancet Infect Dis. 2021;21(12):e364–74. doi:10.1016/S1473-3099(21)00191-2'};

// ---------- Bronkiektasis ----------
const BX_SX=[['bxCo','Batuk bertambah'],['bxVo','Volume atau kekentalan dahak bertambah'],['bxPu','Dahak makin purulen'],['bxSe','Sesak atau toleransi aktivitas memburuk'],['bxFa','Lelah atau malaise'],['bxHe','Hemoptisis']];
const BX_ET=[['','Belum diketahui'],['pasca-TB','Pasca-TB'],['pascainfeksi','Pascainfeksi lain'],['ABPA','ABPA'],['NTM','NTM'],['imunodefisiensi','Imunodefisiensi'],['PPOK atau asma','PPOK atau asma'],['penyakit jaringan ikat','Penyakit jaringan ikat'],['diskinesia silia primer atau fibrosis kistik','Diskinesia silia primer atau fibrosis kistik'],['aspirasi atau obstruksi','Aspirasi atau obstruksi bronkus'],['idiopatik','Idiopatik']];
const bxFaced=o=>(o.fev<50?2:0)+(o.age>=70?2:0)+(o.pa?1:0)+(o.lob>=3?1:0)+(o.mm>=3?1:0);
HUBS.bronkiektasis={p:'bx',
  intake:f=>blk('1. Data dasar',grid(numField('bxAge','Usia (tahun)',f,'mis. 62'),numField('bxBmi','IMT (kg/m²)',f,'mis. 19'),numField('bxFev','VEP1 (% prediksi)',f,'mis. 55'),numField('bxLob','Jumlah lobus terkena pada CT',f,'mis. 3'),selField('bxMm','Skala sesak mMRC',mMRC,f))+chkField('bxCys','Bronkiektasis kistik pada CT',f)+chkField('bxHos','Rawat inap karena eksaserbasi dalam 2 tahun',f))+
    blk('2. Eksaserbasi dan kuman',grid(numField('bxEx','Eksaserbasi dalam 1 tahun terakhir (kali)',f,'mis. 2'),selField('bxBug','Biakan dahak',[['','Belum ada'],['none','Tidak tumbuh patogen'],['paNew','Pseudomonas: baru pertama kali ditemukan'],['paChr','Pseudomonas kronik: ≥2 biakan berjarak ≥3 bulan dalam 1 tahun'],['oth','Kuman lain: H. influenzae, S. aureus, Klebsiella']],f),selField('bxEt','Penyebab',BX_ET,f)))+
    blk('3. Kondisi saat ini: gejala memburuk ≥48 jam',BX_SX.map(a=>chkField(a[0],a[1],f)).join('')+chkField('bxTx','Dokter menilai perlu perubahan terapi',f)+`<div id="bxWSev">${chkField('bxSev','Berat: hipoksemia, frekuensi napas ≥25/menit, bingung, hipotensi, demam ≥38 °C, atau tidak dapat minum obat',f)}</div>`)+
    blk('4. Pemeriksaan penyebab yang sudah dilakukan',[['bxDl','Darah lengkap dan hitung jenis'],['bxIg','IgG, IgA, dan IgM serum'],['bxAb','IgE total dan IgE spesifik <i>Aspergillus</i>'],['bxAf','BTA, TCM, dan biakan mikobakteri (termasuk NTM)'],['bxSp','Spirometri']].map(a=>chkField(a[0],a[1],f)).join('')),
  mods:()=>[['bsi','BSI dan FACED','<div id="bxBsi"></div><div id="bxFac"></div>'],['cln','Bersihan saluran napas',liHtml(['Ajarkan teknik oleh fisioterapis, 10–30 menit, 1–2×/hari: teknik siklus aktif pernapasan, drainase autogenik, atau ELTGOL.','Alat getar tekanan positif ekspirasi bila teknik manual kurang efektif.','NaCl hipertonik inhalasi (3–7%) bila dahak sulit keluar; berikan bronkodilator sebelumnya dan pantau bronkospasme.','Rehabilitasi paru pada pasien dengan toleransi aktivitas menurun.','rhDNase tidak dianjurkan pada bronkiektasis nonfibrosis kistik.'])],['ex','Antibiotik eksaserbasi',liHtml(['Ambil biakan dahak sebelum antibiotik, lalu sesuaikan dengan hasil biakan sebelumnya.','Tanpa Pseudomonas: amoksisilin/klavulanat 875 mg 2×/hari, doksisiklin 100 mg 2×/hari, atau fluorokuinolon respirasi bila alergi.','Pseudomonas: siprofloksasin 500–750 mg 2×/hari; bila berat, seftazidim, sefepim, piperasilin/tazobaktam, atau meropenem IV.','Lama terapi umumnya 14 hari. CHEST 2026 memperbolehkan <10 atau ≥10 hari sesuai respons dan kuman.'])],['lt','Terapi jangka panjang',liHtml(['Makrolid (azitromisin 250 mg/hari atau 500 mg 3×/minggu) selama 6–12 bulan bila eksaserbasi ≥2×/tahun; singkirkan NTM dan periksa EKG lebih dahulu.','Antibiotik inhalasi (kolistin, tobramisin, atau gentamisin) pada kolonisasi Pseudomonas kronik dengan risiko eksaserbasi tinggi.','Brensokatib 10 atau 25 mg/hari dapat dipertimbangkan bila eksaserbasi ≥2×/tahun (CHEST 2026); periksa ketersediaannya di Indonesia.','ICS tidak rutin, kecuali ada asma, ABPA, atau PPOK dengan eosinofilia.','Reseksi bedah pada penyakit terlokalisasi yang refrakter.'])],['dose','Dosis antibiotik menurut fungsi ginjal',doseBox('amoxclav,doxy,azi,cipro,levo,ceftaz,cefepime,piptaz,mero,tobra')]],
  calc(x){
    const age=x.n('bxAge',15,110,'Usia'), bmi=x.n('bxBmi',8,70,'IMT'), fev=x.n('bxFev',5,150,'VEP1'), lob=x.n('bxLob',0,6,'Jumlah lobus'), ex=x.n('bxEx',0,20,'Eksaserbasi'), mm=x.s('bxMm'), bug=x.s('bxBug'), pa=bug==='paChr', c=x.c, et=x.s('bxEt'), hos=c('bxHos');
    const b=scRead('bx','bsi',{age:ok(age)?(age<50?0:age<70?2:age<80?4:6):undefined,bmi:ok(bmi)?(bmi<18.5?2:0):undefined,fev:ok(fev)?(fev>80?0:fev>=50?1:fev>=30?2:3):undefined,hosp:hos,exac:ok(ex)?(ex>=3?2:0):undefined,mrc:mm===''?undefined:+mm>=4?3:+mm===3?2:0,pseudo:pa,other:bug==='oth',rad:lob>=3||c('bxCys')});
    const fmiss=[[age,'usia'],[fev,'VEP1'],[lob,'lobus'],[mm===''?NaN:+mm,'mMRC']].filter(a=>!ok(a[0])).map(a=>a[1]), F=bxFaced({fev,age,pa,lob,mm:+mm}), fc=F<=2?'ringan':F<=4?'sedang':'berat', bc=b.r.cat.split(' (')[0].toLowerCase();
    const sx=BX_SX.filter(a=>c(a[0])).length, exa=sx>=3&&c('bxTx'), sev=exa&&c('bxSev'), hi=ex>=2||hos, plan=[], warn=[]; x.show('bxWSev',sx>=3);
    if(![age,bmi,fev,lob,ex].some(ok)&&!sx&&!bug&&!et&&!mm&&!hos) return {box:'Isi data dasar pasien.',dx:'Isi data untuk menyusun diagnosis.',open:{}};
    if(exa){ plan.push('Ambil biakan dahak dan BTA, lalu mulai antibiotik empiris sesuai biakan sebelumnya.',sev?'Rawat inap dengan antibiotik IV; periksa AGD dan foto toraks.':`Antibiotik oral 14 hari: ${pa||bug==='paNew'?'siprofloksasin 500–750 mg 2×/hari':'amoksisilin/klavulanat 875 mg 2×/hari atau doksisiklin 100 mg 2×/hari'}.`,'Tingkatkan frekuensi bersihan saluran napas.'); if(c('bxHe')) plan.push('Hemoptisis: asam traneksamat; bila volumenya bermakna, buka modul hemoptisis.'); }
    else plan.push('Stabil: tidak perlu antibiotik. Lakukan bersihan saluran napas setiap hari.');
    if(sx>=3&&!c('bxTx')) warn.push('Tiga gejala atau lebih sudah memburuk; eksaserbasi ditegakkan bila gejala ≥48 jam dan dokter mengubah terapi.');
    if(bug==='paNew') plan.push('Pseudomonas baru: ERS 2025 menyarankan eradikasi, misalnya siprofloksasin 500–750 mg 2×/hari 2 minggu dengan atau tanpa antibiotik inhalasi 3 bulan. CHEST 2026 tidak membuat rekomendasi, jadi putuskan bersama pasien.');
    if(hi) plan.push(pa?'Risiko eksaserbasi tinggi dengan Pseudomonas kronik: antibiotik inhalasi jangka panjang, dengan atau tanpa makrolid.':'Risiko eksaserbasi tinggi: makrolid jangka panjang setelah NTM disingkirkan dan QTc diperiksa.','Pertimbangkan brensokatib bila tersedia.');
    const lack=[['bxDl','darah lengkap'],['bxIg','imunoglobulin serum'],['bxAb','IgE total dan IgE spesifik Aspergillus'],['bxAf','BTA, TCM, dan biakan mikobakteri'],['bxSp','spirometri']].filter(a=>!c(a[0])).map(a=>a[1]); if(lack.length) plan.push(`Lengkapi pemeriksaan penyebab: ${lack.join(', ')}.`); if(et==='NTM') warn.push('NTM: jangan memberi makrolid tunggal karena memicu resistansi. Buka modul NTM.');
    if(et==='imunodefisiensi') plan.push('Rujuk ke imunologi untuk imunoglobulin pengganti.'); if(et==='ABPA') plan.push('Buka modul mikosis untuk terapi ABPA.'); plan.push('Vaksinasi influenza, pneumokokus, dan COVID-19; berhenti merokok.');
    return {box:`<b>${exa?`Eksaserbasi${sev?' berat':''}`:'Stabil'} · BSI ${b.t} (${bc})</b>${gaugeHtml(b.t,0,26,[[5,G_OK],[9,G_MID],[26,G_BAD]],['Ringan 0–4','Sedang 5–8','Berat ≥9'])}FACED ${F} (${fc}).`,
      dx:`Bronkiektasis ${exa?`terinfeksi, eksaserbasi${sev?' berat':''}`:'stabil'}${et?`, penyebab ${et}`:''}, BSI ${b.t} (${bc}), FACED ${F} (${fc})${pa?', kolonisasi Pseudomonas aeruginosa kronik':bug==='paNew'?', Pseudomonas aeruginosa baru ditemukan':''}${c('bxHe')?', hemoptisis':''}`,plan,warn:[...warn,...(b.miss.length?['BSI belum lengkap; butir kosong dihitung 0.']:[])],
      out:{bxBsi:'<h4>BSI</h4>'+scOut(b),bxFac:`<h4>FACED</h4><div class="calc-out"><span class="cat">${F} poin: ${fc}</span>${fmiss.length?`<div class="calc-warn">Belum diisi: ${fmiss.join(', ')}.</div>`:''}<div>VEP1 <50% (2), usia ≥70 tahun (2), kolonisasi Pseudomonas (1), >2 lobus (1), mMRC 3–4 (1).</div></div>`},open:{bsi:false,cln:!exa,ex:exa,lt:hi,dose:exa}};
  },
  after(){ dsBoxRun(); },
  note:'BSI memakai skala MRC 1–5; nilai mMRC dikonversi otomatis (mMRC 3 = MRC 4, mMRC 4 = MRC 5). Berlaku untuk bronkiektasis dewasa di luar fibrosis kistik.',
  refs:'1. Chalmers JD, dkk. European Respiratory Society clinical practice guideline for the management of adult bronchiectasis. Eur Respir J. 2025;66(6). doi:10.1183/13993003.01126-2025<br>2. Thomson R, Thornton C, Aksamit T, Barker A, Basavaraj A, Burr L, dkk. Management of adult bronchiectasis: an American College of Chest Physicians clinical practice guideline. Chest. 2026;170(4):1060–73. doi:10.1016/j.chest.2026.06.057<br>3. Hill AT, Haworth CS, Aliberti S, Barker A, Blasi F, Boersma W, dkk. Pulmonary exacerbation in adults with bronchiectasis: a consensus definition for clinical research. Eur Respir J. 2017;49(6):1700051. doi:10.1183/13993003.00051-2017<br>4. Chalmers JD, dkk. The bronchiectasis severity index. Am J Respir Crit Care Med. 2014;189(5):576–85.<br>5. Martínez-García MA, dkk. Multidimensional approach to non-cystic fibrosis bronchiectasis: the FACED score. Eur Respir J. 2014;43(5):1357–67.'};

// ---------- Mikobakterium nontuberkulosis ----------
const NT_SP=[['','Belum diketahui'],['mac','M. avium complex: MAC, paling sering'],['abs','M. abscessus: Tumbuh cepat, sulit diobati'],['kan','M. kansasii: Mirip TB, respons baik'],['xen','M. xenopi: Jarang'],['gor','M. gordonae: Umumnya kontaminan']], NT_N={mac:'M. avium complex',abs:'M. abscessus',kan:'M. kansasii',xen:'M. xenopi',gor:'M. gordonae'};
// kriteria ATS/ERS/ESCMID/IDSA 2020: klinis + radiologis + mikrobiologis, diagnosis lain tersingkir
const ntmCrit=o=>{ const micro=o.sp>=2||o.bal||o.bx; return {micro,met:!!(o.sx&&o.rad&&micro&&o.ex)}; };
const ntmBaces=o=>(o.bmi<18.5?1:0)+(o.age>=65?1:0)+(o.cav?1:0)+(o.esr?1:0)+(o.male?1:0);
HUBS.ntm={p:'nt',
  intake:f=>blk('1. Kriteria klinis dan radiologis',grid(selField('ntSx','Gejala paru atau sistemik',YN,f),selField('ntRad','Pencitraan',[['','Belum sesuai'],['nod','Nodular–bronkiektasis: bronkiektasis multifokal dengan nodul kecil'],['cav','Kavitas: fibrokavitas, sering lobus atas']],f),selField('ntEx','TB dan diagnosis lain sudah disingkirkan',YN,f)))+
    blk('2. Kriteria mikrobiologis',grid(numField('ntSpu','Jumlah biakan dahak positif (hari berbeda, spesies sama)',f,'mis. 2'),selField('ntSpc','Spesies',NT_SP,f),`<div id="ntWMac">${selField('ntMac','Kepekaan makrolid',[['','Belum diuji'],['s','Peka'],['r','Resisten atau erm(41) terinduksi']],f)}</div>`,`<div id="ntWRif">${selField('ntRif','Kepekaan rifampisin',[['','Belum diuji'],['s','Peka'],['r','Resisten']],f)}</div>`)+chkField('ntBal','Biakan bilasan bronkus atau BAL positif',f)+chkField('ntBx','Biopsi: granuloma atau BTA, dengan biakan NTM positif',f)+chkField('ntAfb','BTA mikroskopis positif',f))+
    blk('3. Derajat penyakit dan prognosis (BACES)',grid(numField('ntAge','Usia (tahun)',f,'mis. 66'),numField('ntBmi','IMT (kg/m²)',f,'mis. 18'),selField('ntSex','Jenis kelamin',[['','Belum diisi'],...SEXS],f),selField('ntEsr','LED meningkat',YN,f))+chkField('ntSev','Penyakit berat, luas, atau pernah diobati',f))+
    `<div id="ntWFu">${blk('4. Pemantauan terapi',grid(selField('ntFu','Status biakan',[['','Belum mulai terapi'],['on','Terapi <6 bulan'],['conv','Sudah konversi biakan'],['fail','Belum konversi setelah ≥6 bulan']],f),numField('ntCm','Bulan sejak konversi',f,'mis. 4')))}</div>`,
  mods:()=>[['mac','<i>M. avium</i> complex',liHtml(['Nodular–bronkiektasis tidak berat: azitromisin 500 mg, rifampisin 600 mg, dan etambutol 25 mg/kg, 3×/minggu.','Kavitas, berat, atau pernah diobati: azitromisin 250–500 mg, rifampisin 450–600 mg, dan etambutol 15 mg/kg setiap hari, ditambah amikasin IV 2–3 bulan pertama.','Belum konversi setelah ≥6 bulan: tambahkan amikasin liposomal inhalasi (ALIS) bila tersedia, atau amikasin IV.','Resisten makrolid: rifampisin, etambutol, dan klofazimin dengan amikasin IV; nilai reseksi dan konsultasi ahli.','Lama terapi ≥12 bulan setelah konversi biakan.'])],['abs','<i>M. abscessus</i>',liHtml(['Identifikasi subspesies dan gen erm(41) sebelum memilih makrolid.','Fase awal (peka makrolid): ≥3 obat aktif, misalnya amikasin IV + imipenem atau sefoksitin atau tigesiklin + azitromisin, dengan klofazimin atau linezolid.','Resisten makrolid: ≥4 obat aktif berdasarkan uji kepekaan.','Fase lanjutan: ≥2–3 obat oral atau inhalasi. Rujuk ke pusat berpengalaman; reseksi pada penyakit terlokalisasi.'])],['kan','<i>M. kansasii</i> dan <i>M. xenopi</i>',liHtml(['<i>M. kansasii</i> peka rifampisin: rifampisin, etambutol, dan isoniazid atau makrolid setiap hari selama ≥12 bulan. Resisten rifampisin: ganti dengan fluorokuinolon.','<i>M. xenopi</i>: ≥3 obat (rifampisin, etambutol, dan makrolid atau moksifloksasin) setiap hari; tambahkan amikasin bila kavitas atau berat. Lama ≥12 bulan setelah konversi.'])],['mon','Pemantauan',liHtml(['Biakan dahak tiap 1–2 bulan sampai konversi, lalu tiap 2–3 bulan.','Etambutol: ketajaman dan persepsi warna tiap bulan. Makrolid: EKG dan pendengaran. Amikasin: audiometri, kreatinin, dan kadar obat.','Rifampisin: fungsi hati, darah lengkap, dan interaksi obat.','Gagal terapi: biakan tetap positif setelah 6 bulan; ulangi uji kepekaan dan nilai kepatuhan.'])],['dose','Dosis obat menurut fungsi ginjal',doseBox('azi,rif,emb,inh,amik,imi,moxi,linez,tedi')]],
  calc(x){
    const c=x.c, rad=x.s('ntRad'), sp=x.n('ntSpu',0,50,'Jumlah biakan'), S=x.s('ntSpc'), mr=x.s('ntMac'), ex=x.s('ntEx')==='yes', r=ntmCrit({sx:x.s('ntSx')==='yes',rad,sp,bal:c('ntBal'),bx:c('ntBx'),ex}), age=x.n('ntAge',15,110,'Usia'), bmi=x.n('ntBmi',8,70,'IMT'), sex=x.s('ntSex'), esr=x.s('ntEsr'), cav=rad==='cav', B=ntmBaces({bmi,age,cav,esr:esr==='yes',male:sex==='m'}), miss=[!ok(age)&&'usia',!ok(bmi)&&'IMT',!sex&&'jenis kelamin',!esr&&'LED'].filter(Boolean), sev=cav||c('ntSev'), fu=x.s('ntFu'), cm=x.n('ntCm',0,60,'Bulan sejak konversi'), plan=[], warn=[];
    x.show('ntWMac',S==='mac'||S==='abs'); x.show('ntWRif',S==='kan'); x.show('ntWFu',r.met); const lack=[x.s('ntSx')!=='yes'&&'gejala',!rad&&'pencitraan yang sesuai',!r.micro&&'≥2 biakan dahak, 1 bilasan/BAL, atau biopsi positif',!ex&&'eksklusi TB dan diagnosis lain'].filter(Boolean);
    if(!r.met){ plan.push(`Belum terpenuhi: ${lack.join('; ')}.`,'Kumpulkan ≥3 dahak pagi pada hari berbeda dalam jarak ≥1 minggu; bila tidak ada dahak, lakukan bronkoskopi.'); if(c('ntAfb')) plan.push('BTA positif dengan TCM MTB negatif: curigai NTM dan kirim identifikasi spesies.'); if(sp===1) plan.push('Satu biakan dahak positif dapat berupa kontaminasi lingkungan; ulangi biakan.'); }
    else {
      if(S==='gor') warn.push('M. gordonae hampir selalu kontaminan; nilai ulang sebelum mengobati.');
      else {
        plan.push(cav||c('ntAfb')||c('ntSev')?'Mulai terapi; kavitas, BTA positif, atau penyakit berat bukan calon observasi.':'Terapi umumnya dianjurkan; observasi hanya pada penyakit ringan yang stabil sesuai pilihan pasien.');
        if(S==='mac') plan.push(mr==='r'?'MAC resisten makrolid: rifampisin, etambutol, dan klofazimin dengan amikasin IV 2–3 bulan; nilai reseksi.':sev?'Azitromisin 250–500 mg, rifampisin 450–600 mg, dan etambutol 15 mg/kg setiap hari + amikasin IV 2–3 bulan pertama.':'Azitromisin 500 mg, rifampisin 600 mg, dan etambutol 25 mg/kg, 3×/minggu.');
        else if(S==='abs') plan.push(mr==='r'?'Resisten makrolid: ≥4 obat aktif, termasuk ≥2 obat IV pada fase awal.':'≥3 obat aktif pada fase awal, termasuk amikasin IV dan imipenem, sefoksitin, atau tigesiklin.','Rujuk ke pusat berpengalaman.');
        else if(S==='kan') plan.push(x.s('ntRif')==='r'?'Resisten rifampisin: 3 obat berbasis fluorokuinolon sesuai uji kepekaan.':'Rifampisin 600 mg, etambutol 15 mg/kg, dan isoniazid 300 mg atau azitromisin setiap hari selama ≥12 bulan.'); else if(S==='xen') plan.push(`≥3 obat setiap hari: rifampisin, etambutol, dan makrolid atau moksifloksasin${sev?' + amikasin IV':''}.`); else plan.push('Identifikasi spesies dan uji kepekaan sebelum memilih paduan.');
        if((S==='mac'||S==='abs')&&!mr) warn.push('Uji kepekaan makrolid belum ada. Makrolid tunggal tidak boleh diberikan.');
        if(fu==='fail') plan.push(S==='mac'?'Refrakter: tambahkan ALIS bila tersedia, atau amikasin IV; ulangi uji kepekaan.':'Refrakter: ulangi uji kepekaan, ubah paduan, dan nilai reseksi.'); if(fu==='conv') plan.push(ok(cm)?(cm>=12?'Sudah ≥12 bulan setelah konversi: terapi dapat dihentikan bila klinis stabil, lalu pantau kekambuhan.':`Lanjutkan ${fmt(12-cm)} bulan lagi sampai 12 bulan setelah konversi.`):'Lanjutkan sampai ≥12 bulan setelah konversi.'); if(!fu) plan.push('Sebelum terapi: EKG, audiometri, tes buta warna, fungsi hati, dan kreatinin.');
      } }
    const nm=S?NT_N[S]:'', st={on:'dalam terapi',conv:'sudah konversi biakan',fail:'refrakter, belum konversi setelah ≥6 bulan'}[fu];
    return hubBlank()?BLANK:{box:`<b>${r.met?'Memenuhi kriteria penyakit paru NTM':'Belum memenuhi kriteria'}</b>${gaugeHtml(B,0,5,[[1.5,G_OK],[3.5,G_MID],[5,G_BAD]],['0','BACES','5'])}BACES ${B} dari 5${miss.length?` (belum diisi: ${miss.join(', ')})`:''}. Mortalitas 5 tahun 1,2% pada skor 0 dan 82,9% pada skor 5.`,
      dx:r.met?`Penyakit paru akibat mikobakterium nontuberkulosis (NTM)${nm?', '+nm:''}, tipe ${cav?'kavitas':'nodular–bronkiektasis'}${mr==='r'&&(S==='mac'||S==='abs')?', resisten makrolid':S==='kan'&&x.s('ntRif')==='r'?', resisten rifampisin':''}, BACES ${B}${st?', '+st:''}`:`Diduga penyakit paru NTM${nm?` (${nm})`:''}, kriteria ATS/ERS/ESCMID/IDSA 2020 belum terpenuhi`,plan,warn,
      open:{mac:r.met&&S==='mac',abs:r.met&&S==='abs',kan:r.met&&(S==='kan'||S==='xen'),mon:r.met&&!!fu,dose:r.met&&!!S&&S!=='gor'}};
  },
  after(){ dsBoxRun(); },
  note:'Di Indonesia, singkirkan TB dengan TCM dan biakan sebelum mengobati NTM. Paduan obat perlu disesuaikan dengan uji kepekaan dan ketersediaan obat.',
  refs:'1. Daley CL, Iaccarino JM, Lange C, Cambau E, Wallace RJ, Andrejak C, dkk. Treatment of nontuberculous mycobacterial pulmonary disease: an official ATS/ERS/ESCMID/IDSA clinical practice guideline. Clin Infect Dis. 2020;71(4):e1–36. doi:10.1093/cid/ciaa1125<br>2. Kim HJ, Kwak N, Hong H, Kang N, Im Y, Jhun BW, dkk. BACES score for predicting mortality in nontuberculous mycobacterial pulmonary disease. Am J Respir Crit Care Med. 2021;203(2):230–6. doi:10.1164/rccm.202004-1418OC<br>3. Moreira-Sousa D, Martins B, Aguiar A, Pinheiro M, Akkerman O, Aksamit TR, dkk. Consensus on the management of refractory nontuberculous mycobacterial pulmonary disease. Eur Respir J. 2026;67(1). doi:10.1183/13993003.00400-2025'};

// ---------- Abses paru ----------
HUBS.abses={p:'ab2',
  intake:f=>blk('1. Gambaran CT',grid(numField('abD','Diameter terbesar (cm)',f,'mis. 5'),selField('abNo','Jumlah',[['tunggal','Tunggal'],['multipel','Multipel']],f),selField('abSi','Sisi',SIDES,f),numField('abWk','Lama gejala (minggu)',f,'mis. 3')))+
    blk('2. Faktor risiko dan penyebab',[['abAsp','Risiko aspirasi: kesadaran menurun, alkohol, disfagia, atau kejang'],['abDen','Kesehatan gigi buruk'],['abObs','Obstruksi bronkus: tumor atau benda asing'],['abIm','Imunokompromais atau diabetes tidak terkontrol'],['abSe','Endokarditis, emboli septik, atau pengguna obat suntik'],['abNos','Didapat di rumah sakit atau baru memakai antibiotik IV'],['abPs','Riwayat Pseudomonas atau Klebsiella resisten'],['abMr','Risiko MRSA: kolonisasi, pascainfluenza, atau nekrosis luas'],['abAl','Alergi berat penisilin']].map(a=>chkField(a[0],a[1],f)).join(''))+
    blk('3. Kegawatan dan respons terapi',[['abSs','Sepsis atau gagal napas'],['abHm','Hemoptisis'],['abEm','Ruptur ke pleura: empiem atau piopneumotoraks']].map(a=>chkField(a[0],a[1],f)).join('')+grid(selField('abTb','TB (TCM dan BTA)',[['','Belum diperiksa'],['neg','Negatif'],['pos','Positif']],f),numField('abDay','Hari antibiotik ke-',f,'mis. 10'),`<div id="ab2WR">${selField('abRe','Respons klinis',[['','Belum dinilai'],['ok','Membaik'],['no','Demam atau sepsis menetap']],f)}</div>`)),
  mods:()=>[['abx','Antibiotik empiris',liHtml(['Komunitas: ampisilin/sulbaktam 3 g IV tiap 6 jam, atau seftriakson 2 g/hari + metronidazol 500 mg tiap 8 jam.','Alergi berat penisilin: klindamisin 600 mg IV tiap 8 jam, atau moksifloksasin 400 mg/hari.','Rumah sakit atau risiko Pseudomonas: piperasilin/tazobaktam 4,5 g tiap 6 jam atau meropenem 1 g tiap 8 jam.','Risiko MRSA: tambahkan vankomisin atau linezolid.','Beralih ke oral (amoksisilin/klavulanat) setelah bebas demam dan klinis stabil. Total 3–6 minggu atau sampai kavitas menutup atau tersisa parut stabil.'])],['drn','Drainase dan bedah',liHtml(['Drainase postural dan fisioterapi dada bila sadar dan tidak ada hemoptisis masif.','Drainase perkutan dengan panduan CT atau USG: sepsis menetap setelah 7–14 hari, diameter >6 cm, atau tidak layak bedah.','Drainase endoskopik: abses sentral atau dekat bronkus; hati-hati tumpahan pus ke paru sehat.','Reseksi bedah: gagal terapi, hemoptisis masif, dugaan kanker, atau fistel bronkopleura.'])],['dd','Diagnosis banding kavitas',liHtml(['TB paru, kanker paru berkavitas, aspergiloma, dan infark paru terinfeksi.','Granulomatosis dengan poliangiitis, bula terinfeksi, dan hidatidosis.','Dinding tebal tidak teratur, usia >50 tahun, atau perokok tanpa risiko aspirasi: bronkoskopi untuk mencari kanker.'])],['dose','Dosis antibiotik menurut fungsi ginjal',doseBox('ampisul,amoxclav,ceftri,metro,clinda,moxi,piptaz,mero,linez,vankoiv')]],
  calc(x){
    const c=x.c, d=x.n('abD',0.5,20,'Diameter'), wk=x.n('abWk',0,104,'Lama gejala'), day=x.n('abDay',0,180,'Hari antibiotik'), mul=x.s('abNo')==='multipel', si=x.s('abSi'), tb=x.s('abTb'), sec=c('abObs')||c('abIm')||c('abSe'), nos=c('abNos')||c('abPs'), al=c('abAl'), plan=[], warn=[]; x.show('ab2WR',day>=3); const re=day>=3?x.s('abRe'):'';
    const fail=re==='no'&&day>=7, cause=[c('abAsp')&&'aspirasi',c('abDen')&&'infeksi gigi',c('abObs')&&'obstruksi bronkus',c('abIm')&&'imunokompromais',c('abSe')&&'emboli septik'].filter(Boolean);
    const empty=!ok(d)&&!cause.length&&!ok(wk); if(empty) return {box:'Isi diameter abses atau faktor risiko.',dx:'Isi data untuk menyusun diagnosis.',open:{}};
    if(tb!=='neg') warn.push(tb==='pos'?'TB positif: obati sebagai TB paru dan nilai ulang diagnosis abses.':'Periksa TCM TB dan BTA pada setiap kavitas.');
    plan.push(`Antibiotik empiris: ${nos?(al?'meropenem 1 g IV tiap 8 jam bila riwayat alergi memungkinkan, atau fluorokuinolon + metronidazol':'piperasilin/tazobaktam 4,5 g IV tiap 6 jam atau meropenem 1 g IV tiap 8 jam'):al?'klindamisin 600 mg IV tiap 8 jam atau moksifloksasin 400 mg/hari':'ampisilin/sulbaktam 3 g IV tiap 6 jam'}${c('abMr')?', ditambah vankomisin atau linezolid':''}.`,'Biakan darah dan dahak (aerob, jamur) sebelum antibiotik bila tidak menunda terapi.');
    plan.push(re==='ok'?'Respons baik: beralih ke oral dan lanjutkan sampai total 3–6 minggu dengan foto toraks serial.':'Lama terapi 3–6 minggu; nilai respons klinis pada hari ke-7.');
    if(fail) plan.push('Gagal respons setelah ≥7 hari: ulangi CT, bronkoskopi, dan drainase perkutan atau endoskopik.'); else if(d>6) plan.push('Diameter >6 cm: respons terhadap antibiotik saja lebih rendah; siapkan drainase dan konsultasi bedah toraks sejak awal.');
    if(c('abObs')) plan.push('Bronkoskopi dini untuk membuka obstruksi dan mengambil jaringan.'); if(c('abSe')) plan.push('Ekokardiografi dan biakan darah berulang.'); if(mul&&!c('abSe')) plan.push('Abses multipel: cari emboli septik dan imunodefisiensi.'); if(c('abEm')) plan.push('Pasang selang dada dan buka modul penyakit pleura.'); if(c('abHm')) plan.push('Nilai volume di modul hemoptisis.'); if(c('abSs')) warn.push('Sepsis: antibiotik dalam 1 jam, resusitasi, dan pertimbangkan ICU.'); if(c('abAsp')) plan.push('Nilai fungsi menelan dan perbaiki kebersihan mulut.');
    const T=`Abses paru ${sec?'sekunder':'primer'}${ok(wk)?(wk>6?' kronik':' akut'):''}`;
    return {box:`<b>${T}</b>${ok(d)?gaugeHtml(d,0,10,[[2,G_LOW],[6,G_MID],[10,G_BAD]],['<2 cm','2–6 cm','>6 cm']):''}${ok(d)&&d<=2?'Diameter ≤2 cm lebih sesuai dengan pneumoni nekrotikans.':fail?'Gagal respons: pertimbangkan drainase.':ok(wk)?(wk>6?'Gejala >6 minggu.':'Gejala ≤6 minggu.'):''}`,
      dx:[T,si&&(si==='bilateral'?'bilateral':`sisi ${si}`),mul?'multipel':'tunggal',ok(d)&&`diameter terbesar ${fmt(d)} cm`,cause.length&&`faktor risiko ${cause.join(', ')}`,c('abEm')&&'ruptur ke rongga pleura',c('abHm')&&'hemoptisis',c('abSs')&&'dengan sepsis atau gagal napas',fail&&`tidak respons setelah ${fmt(day)} hari antibiotik`].filter(Boolean).join(', '),plan,warn,
      open:{abx:true,drn:fail||d>6||c('abEm'),dd:tb!=='neg'||c('abObs'),dose:false}};
  },
  after(){ dsBoxRun(); },
  note:'Dosis dan lama terapi disesuaikan dengan biakan, fungsi ginjal, dan pola kuman setempat.',
  refs:'1. Kuhajda I, Zarogoulidis K, Tsirgogianni K, Tsavlis D, Kioumis I, Kosmidis C, dkk. Lung abscess: etiology, diagnostic and treatment options. Ann Transl Med. 2015;3(13):183. doi:10.3978/j.issn.2305-5839.2015.07.08<br>2. Lin Q, Jin M, Luo Y, Zhou M, Cai C. Efficacy and safety of percutaneous tube drainage in lung abscess. Expert Rev Respir Med. 2020;14(9):949–56. doi:10.1080/17476348.2020.1770086<br>3. Ibsen H, Dahl VN, Kristensen K, Tsorokh A, Bendstrup E, Fløe A, dkk. Efficacy and safety of antibiotic and invasive management of lung abscess: a systematic review. Respir Med. 2025;250:108533. doi:10.1016/j.rmed.2025.108533<br>4. Kostopanagiotou K, Grigoropoulos I, Thomas K, Tomos P. Surgical management for necrotizing pneumonia and lung abscess. Thorac Surg Clin. 2026;36(3):235–48. doi:10.1016/j.thorsurg.2026.02.005'};

Object.keys(HUBS).forEach(k=>{CUSTOM_BUILDERS[k]=()=>hubHtml(k);});

// ---------- ILD ----------
const HR_F=[['hrHc','Sarang tawon (<i>honeycombing</i>)'],['hrTb','Bronkiektasis traksi'],['hrRet','Retikulasi'],['hrGgo','Opasitas kaca asahan luas atau dominan'],['hrCons','Konsolidasi'],['hrMos','Atenuasi mosaik atau tanda tiga densitas'],['hrAir','Udara terperangkap pada fase ekspirasi'],['hrCl','Mikronodul sentrilobular berbatas tidak tegas'],['hrTib','Pola pohon tumbuh (<i>tree-in-bud</i>)'],['hrPl','Mikronodul perilimfatik'],['hrRan','Mikronodul acak (<i>random</i>)'],['hrCy','Kista berdinding tipis'],['hrCrz','Pola garis keras (<i>crazy-paving</i>)'],['hrSs','Subpleura relatif bebas (<i>subpleural sparing</i>)'],['hrPq','Plakat pleura'],['hrEf','Efusi pleura dan penebalan septum interlobular halus']];
// o: himpunan temuan, cc: atas|bawah|difus|tengah, ax: perifer|sentral|difus
function hrctRead(o,cc,ax){
  const fib=o.hrHc||o.hrTb||o.hrRet, sad=o.hrMos||o.hrAir||o.hrCl, alt=o.hrCons||o.hrMos||o.hrAir||o.hrCl||o.hrTib||o.hrPl||o.hrRan||o.hrCy||o.hrCrz||o.hrGgo||o.hrSs||cc==='atas'||ax==='sentral', L=[], add=(n,w)=>L.push([n,w]);
  let uip='';
  if(fib) uip=alt?'alternatif':cc==='bawah'&&ax==='perifer'?(o.hrHc?'UIP':o.hrTb?'probable UIP':'indeterminate'):'indeterminate';
  if(uip==='UIP') add('Pola UIP','sarang tawon, dominan subpleura dan basal, tanpa tanda diagnosis lain'); if(uip==='probable UIP') add('Pola <i>probable UIP</i>','retikulasi dengan bronkiektasis traksi, dominan subpleura dan basal, tanpa sarang tawon'); if(uip==='indeterminate') add('Pola <i>indeterminate for UIP</i>','fibrosis tanpa distribusi atau ciri yang khas');
  if(fib&&sad) add('Pneumonitis hipersensitif (HP) fibrotik','fibrosis disertai tanda penyakit saluran napas kecil'); else if(!fib&&sad&&(o.hrGgo||o.hrCl)&&!o.hrTib) add('HP nonfibrotik','opasitas kaca asahan atau mikronodul sentrilobular dengan udara terperangkap');
  if(o.hrPq&&fib) add('Asbestosis','fibrosis dengan plakat pleura; tanyakan pajanan asbes');
  if((o.hrGgo||o.hrRet)&&!o.hrHc&&(o.hrSs||(o.hrGgo&&cc==='bawah'&&!sad))) add('Pneumoni interstisial nonspesifik (NSIP)','opasitas kaca asahan atau retikulasi basal; subpleura relatif bebas; cari penyakit jaringan ikat');
  if(o.hrCons) add('<i>Organizing pneumonia</i>, pneumoni eosinofilik kronik, infeksi, atau keganasan',ax==='perifer'?'konsolidasi perifer':'konsolidasi');
  if(o.hrPl) add(cc==='atas'||ax==='sentral'?'Sarkoidosis atau silikosis':'Sarkoidosis, silikosis, atau karsinomatosis limfangitik','mikronodul perilimfatik'); if(o.hrRan) add('TB milier, metastasis hematogen, atau jamur','mikronodul acak'); if(o.hrTib) add('Infeksi saluran napas kecil (TB endobronkus, NTM) atau aspirasi','pola pohon tumbuh');
  if(o.hrCy) add(cc==='atas'?'Histiositosis sel Langerhans paru':'Limfangioleiomiomatosis atau pneumoni interstisial limfositik','kista berdinding tipis'); if(o.hrCrz) add('Proteinosis alveolar, perdarahan alveolar, infeksi pneumosistis, atau edema','pola garis keras'); if(o.hrEf) add('Edema paru atau karsinomatosis limfangitik','penebalan septum dan efusi');
  if(o.hrGgo&&!fib&&!sad&&!o.hrCrz&&!L.length) add('Infeksi, perdarahan alveolar, edema, atau ILD akut','opasitas kaca asahan tanpa fibrosis');
  const hp=fib&&sad?(cc==='atas'||(cc==='bawah'&&ax==='perifer'&&o.hrHc)||ax==='sentral'?'compatible':'typical'):!fib&&sad?(o.hrGgo||o.hrCl?(o.hrMos||o.hrAir)&&(o.hrGgo||o.hrMos)&&o.hrCl||(o.hrGgo&&o.hrAir)||(o.hrMos&&o.hrCl)?'typical':'compatible':'compatible'):'indeterminate';
  return {fib,uip,hp,list:L};
}
// Skor GAP (Ley 2012): stadium dan mortalitas 1, 2, 3 tahun
function gapScore(sex,age,fvc,dlco,no){
  if(![age,fvc].every(ok)||(!ok(dlco)&&!no)) return null;
  const s=(sex==='m'?1:0)+(age>65?2:age>60?1:0)+(fvc<50?2:fvc<=75?1:0)+(no?3:dlco<=35?2:dlco<=55?1:0), i=s<=3?0:s<=5?1:2;
  return {s,st:['I','II','III'][i],m:[[5.6,10.9,16.3],[16.2,29.9,42.1],[39.2,62.1,76.8]][i]};
}
// Kriteria PPF ATS/ERS/JRS/ALAT 2022: ≥2 dari 3 domain dalam 1 tahun
function ppfCrit(o){
  const dF=o.f0-o.f1, dD=o.d0-o.d1, fis=dF>=5||dD>=10, n=[o.sym,fis,o.rad].filter(Boolean).length, inYr=!(o.mo>12);
  return {dF,dD,fis,n,met:n>=2&&inYr&&o.ruled,inYr};
}
// Keyakinan diagnosis HP (ATS/JRS/ALAT 2020): baris pemeriksaan × pola HRCT × pajanan
const HP_CONF={none:['Sedang','Rendah','Rendah','Belum tersingkir','Belum tersingkir','Belum tersingkir'],bal:['Tinggi','Sedang','Sedang','Rendah','Rendah','Belum tersingkir'],balind:['Definit','Tinggi','Sedang','Sedang','Rendah','Belum tersingkir'],prob:['Definit','Tinggi','Tinggi','Sedang','Sedang','Rendah'],typ:['Definit','Definit','Definit','Definit','Definit','Tinggi']};
const hpConf=(hr,exp,lab)=>HP_CONF[lab][{typical:0,compatible:2,indeterminate:4}[hr]+(exp?0:1)];
const AF_NAME={nin:'nintedanib',pir:'pirfenidon',ner:'nerandomilast'};
function afPlan(o){ // o: drug, alt, sx, diar, cp, gfr, preg, bleed, mo, ind, inh, fluv
  const L=[], W=[], D=o.drug; if(!D) return {L,W,stop:false};
  let stop=false; const S=t=>{stop=true;W.push(t);};
  if(D==='nin'){ L.push('Dosis 150 mg dua kali sehari bersama makanan; 100 mg dua kali sehari bila tidak toleran atau Child-Pugh A.','Periksa ALT, AST, dan bilirubin sebelum mulai, berkala dalam 3 bulan pertama, lalu sesuai klinis.','Diare: hidrasi dan loperamid sejak awal; turunkan dosis atau hentikan sementara bila menetap.'); if(['b','c'].includes(o.cp)) S('Child-Pugh B atau C: nintedanib tidak dianjurkan.'); if(o.preg) S('Kehamilan: nintedanib tidak boleh diberikan. Uji kehamilan sebelum terapi dan kontrasepsi sampai ≥3 bulan setelah dosis terakhir.'); if(o.bleed) W.push('Antikoagulan atau risiko perdarahan: gunakan hanya bila manfaat melebihi risiko dan pantau ketat.'); if(o.ind) W.push('Penginduksi P-gp/CYP3A4 seperti rifampisin menurunkan kadar nintedanib: hindari.');
    if(o.alt>5||(o.alt>3&&o.sx)) S('ALT/AST >5 kali, atau >3 kali dengan gejala hati: hentikan nintedanib.'); else if(o.alt>3) W.push('ALT/AST >3 sampai 5 kali tanpa gejala: hentikan sementara atau turunkan ke 100 mg dua kali sehari.'); }
  if(D==='pir'){ L.push('Titrasi: 267 mg tiga kali sehari (hari 1–7), 534 mg tiga kali sehari (hari 8–14), lalu 801 mg tiga kali sehari bersama makanan.','Periksa ALT, AST, dan bilirubin sebelum mulai, tiap bulan selama 6 bulan, lalu tiap 3 bulan.','Pakai tabir surya SPF ≥50 dan hindari pajanan sinar matahari; ulangi titrasi bila terapi terhenti ≥14 hari.'); if(o.cp==='c') S('Child-Pugh C: pirfenidon tidak dianjurkan.'); if(o.gfr<15) S('Gagal ginjal dengan dialisis: pirfenidon tidak dianjurkan.'); if(o.inh) W.push('Fluvoksamin sebaiknya dihindari; siprofloksasin 750 mg dua kali sehari memerlukan pengurangan dosis pirfenidon.');
    if(o.alt>5||(o.alt>3&&o.sx)) S('ALT/AST >5 kali, atau >3 kali dengan gejala atau hiperbilirubinemia: hentikan pirfenidon permanen.'); else if(o.alt>3) W.push('ALT/AST >3 sampai 5 kali tanpa gejala: singkirkan penyebab lain, turunkan atau hentikan sementara, dan ulangi pemeriksaan.'); }
  if(D==='ner'){ L.push('Dosis 18 mg dua kali sehari; 9 mg dua kali sehari bila tidak toleran, kecuali bila dipakai bersama pirfenidon.','Pantau berat badan, diare, dan suasana hati atau depresi.','Verifikasi izin edar dan ketersediaan di Indonesia sebelum meresepkan.'); if(o.cp==='c') S('Child-Pugh C: nerandomilast tidak dianjurkan.'); if(o.gfr<15) S('eGFR <15 mL/menit: nerandomilast tidak dianjurkan.'); if(o.preg) S('Kehamilan: risiko kehilangan janin; jangan berikan tanpa penilaian spesialis.'); if(o.inh) W.push('Penghambat kuat CYP3A: turunkan ke 9 mg dua kali sehari.'); if(o.ind) W.push('Penginduksi kuat CYP3A: hindari.'); }
  if(o.diar) W.push(D==='pir'?'Diare: singkirkan infeksi, pastikan obat diminum bersama makanan, dan pertimbangkan penurunan dosis.':'Diare: rehidrasi, loperamid, dan penyesuaian dosis bila menetap.');
  return {L,W,stop};
}
const HR_GUIDE=['<b>Retikular:</b> penebalan septum halus mengarah ke edema; noduler ke limfangitik atau sarkoidosis; ireguler ke fibrosis.','<b>Mikronodul:</b> sentrilobular tidak menyentuh pleura; perilimfatik menyentuh pleura, fisura, dan berkas bronkovaskular; acak tersebar merata.','<b>Atas:</b> pneumokoniosis, penyakit terkait rokok, histiositosis sel Langerhans, HP, dan sarkoidosis.','<b>Bawah:</b> UIP, aspirasi, dan edema.','<b>Sentral:</b> sarkoidosis dan edema. <b>Perifer:</b> UIP, <i>organizing pneumonia</i>, dan pneumoni eosinofilik kronik.','<b>Sarang tawon</b> adalah kista subpleura berdinding tebal yang bertumpuk; bedakan dari emfisema paraseptal dan bronkiektasis traksi.','Ulangi posisi telungkup bila opasitas basal mungkin hanya atelektasis dependen, dan ekspirasi bila HP dipertimbangkan.'];
const hrForm=f=>`<p class="tn-note">Urutan baca: kualitas gambar, pola dominan, letak dalam lobulus, sebaran paru, tanda fibrosis, lalu cocokkan dengan klinis.</p>`+grid(selField('hrQ','Langkah 1. Kualitas HRCT',[['ok','Irisan ≤1,5 mm, inspirasi penuh, terlentang'],['pr','Memadai, tetapi tanpa telungkup atau ekspirasi'],['bad','Tidak memadai']],f),selField('hrDom','Langkah 2. Pola dominan',[['','Belum dinilai'],['ret','Retikular'],['nod','Mikronodular'],['hi','Atenuasi tinggi: kaca asahan atau konsolidasi'],['lo','Atenuasi rendah: kista, emfisema, sarang tawon']],f),selField('hrCc','Langkah 3a. Sebaran atas-bawah',[['','Belum dinilai'],['atas','Dominan atas'],['tengah','Dominan tengah'],['bawah','Dominan bawah'],['difus','Difus']],f),selField('hrAx','Langkah 3b. Sebaran aksial',[['','Belum dinilai'],['perifer','Perifer atau subpleura'],['sentral','Sentral atau peribronkovaskular'],['difus','Difus']],f))+'<p class="calc-sub">Langkah 4. Temuan yang terlihat</p>'+HR_F.map(a=>chkField(a[0],a[1],f)).join('');
const hrOutHtml=(H,seen,cc,ax)=>`<div class="calc-out">${!seen?'Centang temuan untuk melihat pola.':`<span class="cat">${H.fib?'Ada tanda fibrosis':'Tanpa tanda fibrosis'}${H.uip?`; kategori UIP: ${H.uip}`:''}</span>${H.list.length?`<b>Pola yang sesuai</b><ul>${H.list.map(a=>`<li>${a[0]}: ${a[1]}.</li>`).join('')}</ul>`:'<div>Temuan tidak khas; bahas dengan radiolog.</div>'}${!cc||!ax?'<div class="calc-warn">Isi sebaran paru agar kategori lebih tepat.</div>':''}`}</div>`;
HUBS.ild={p:'il',tabs:1,
  intake:f=>blk('1. Klinis',grid(selField('ilSex','Jenis kelamin',[['m','Laki-laki'],['f','Perempuan']],f),numField('ilAge','Usia (tahun)',f),selField('ilOn','Awitan',[['kr','Kronik (>3 bulan)'],['sub','Subakut (4–12 minggu)'],['ak','Akut (<4 minggu)']],f),selField('ilM','Skala sesak mMRC',mMRC,f))+chkField('ilExp','Pajanan antigen organik (burung, jamur, jerami, pelembap udara) atau IgG spesifik positif',f)+chkField('ilDust','Pajanan debu anorganik (silika, asbes, batu bara, logam)',f)+chkField('ilCtd','Tanda penyakit jaringan ikat atau autoantibodi bermakna',f)+chkField('ilDrug','Obat atau radiasi yang berpotensi menyebabkan ILD',f)+chkField('ilSmk','Perokok atau bekas perokok',f)+chkField('ilFam','Riwayat fibrosis paru dalam keluarga',f))+
    blk('2. Faal paru',grid(numField('ilF','KVP (% prediksi)',f),numField('ilD','DLCO (% prediksi)',f)))+chkField('ilDn','DLCO tidak dapat dilakukan karena sesak berat',f),
  mods:f=>[['hr','Baca HRCT',hrForm(f)+'<div id="hrOut"></div><details><summary>Panduan pola dan letak</summary>'+liHtml(HR_GUIDE)+'</details>'],
    ['dx','Alur diagnosis',grid(selField('ilAlt','Penyebab yang diketahui',[['','Belum lengkap dinilai'],['no','Sudah dicari, tidak ditemukan'],['yes','Ditemukan']],f),selField('ilHp','Pemeriksaan untuk HP',[['none','Tanpa limfositosis BAL dan tanpa histopatologi'],['bal','Limfositosis BAL tanpa histopatologi'],['balind','Limfositosis BAL dan histopatologi indeterminate'],['prob','Histopatologi probable HP'],['typ','Histopatologi khas HP']],f),selField('ilMdd','Diagnosis kerja hasil diskusi multidisiplin',[['','Belum ada'],['ipf','Fibrosis paru idiopatik (IPF)'],['hp','HP fibrotik'],['hpn','HP nonfibrotik'],['ctd','ILD terkait penyakit jaringan ikat'],['nsip','NSIP idiopatik'],['sar','Sarkoidosis fibrotik'],['pno','Pneumokoniosis'],['drug','ILD lantar obat'],['un','ILD fibrotik tak terklasifikasi']],f))+'<div id="ilDxOut"></div>'],
    ['gap','GAP untuk IPF','<div id="ilGap"></div>'],
    ['ppf','Fibrosis paru progresif',grid(numField('ppMo','Jarak kedua pemeriksaan (bulan)',f),numField('ppF0','KVP awal (% prediksi)',f),numField('ppD0','DLCO awal terkoreksi Hb (% prediksi)',f))+'<p class="tn-note">KVP dan DLCO sekarang diambil dari data di atas.</p>'+chkField('ppSym','Gejala respirasi memburuk',f)+chkField('ppRad','Fibrosis bertambah pada HRCT: traksi, kaca asahan baru dengan traksi, retikulasi, sarang tawon, atau kehilangan volume',f)+chkField('ppRul','Penyebab lain sudah disingkirkan (infeksi, gagal jantung, emboli paru, obat)',f)+'<div id="ppOut"></div>'],
    ['af','Antifibrotik',grid(selField('afD','Obat',[['','Belum dipilih'],['nin','Nintedanib'],['pir','Pirfenidon'],['ner','Nerandomilast']],f),numField('afAlt','ALT/AST tertinggi (kali batas atas normal)',f),selField('afCp','Fungsi hati',[['n','Tanpa sirosis'],['a','Child-Pugh A'],['b','Child-Pugh B'],['c','Child-Pugh C']],f),numField('afGfr','eGFR (mL/menit)',f))+chkField('afSx','Gejala hepatitis atau hiperbilirubinemia',f)+chkField('afDi','Diare',f)+chkField('afPr','Hamil atau mungkin hamil',f)+chkField('afBl','Antikoagulan atau risiko perdarahan',f)+chkField('afIn','Penghambat kuat CYP (ketokonazol, klaritromisin, fluvoksamin, siprofloksasin)',f)+chkField('afRi','Penginduksi enzim (rifampisin, karbamazepin, fenitoin)',f)+'<div id="afOut"></div>'],
    ['ae','Eksaserbasi dan perawatan penunjang','<h4>Kriteria eksaserbasi IPF (2016)</h4>'+liHtml(['Diagnosis IPF sudah ada atau ditegakkan bersamaan.','Sesak memburuk akut, umumnya <1 bulan.','CT: opasitas kaca asahan atau konsolidasi bilateral baru di atas pola UIP.','Tidak sepenuhnya dijelaskan oleh gagal jantung atau kelebihan cairan.'])+'<h4>Penunjang</h4>'+liHtml(['Rehabilitasi paru, vaksinasi, berhenti merokok, dan oksigen bila hipoksemia saat istirahat.','Nilai hipertensi pulmoner, OSA, kanker paru, dan refluks yang bergejala. Obat antasam dan bedah antirefluks tidak dianjurkan hanya untuk memperbaiki luaran IPF.','Rujuk dini untuk transplantasi paru dan perawatan paliatif sesuai kebutuhan.'])]],
  calc(x){
    const age=x.n('ilAge',10,110,'Usia'), fvc=x.n('ilF',10,160,'KVP'), dl=x.n('ilD',5,160,'DLCO'), no=x.c('ilDn'), sex=x.s('ilSex'), cc=x.s('hrCc'), ax=x.s('hrAx'), o=Object.fromEntries(HR_F.map(a=>[a[0],x.c(a[0])])), seen=Object.values(o).some(Boolean), bad=x.s('hrQ')==='bad', H=hrctRead(o,cc,ax), m=x.s('ilMdd'), alt=x.s('ilAlt'), c=x.c;
    const G=gapScore(sex,age,fvc,dl,no), P=ppfCrit({f0:x.n('ppF0',10,160,'KVP awal'),f1:fvc,d0:x.n('ppD0',5,160,'DLCO awal'),d1:dl,sym:c('ppSym'),rad:c('ppRad'),ruled:c('ppRul'),mo:x.n('ppMo',0,120,'Jarak pemeriksaan')}), hp=seen&&!bad?hpConf(H.hp,c('ilExp'),x.s('ilHp')):'';
    const A=afPlan({drug:x.s('afD'),alt:x.n('afAlt',0,200,'ALT/AST'),sx:c('afSx'),diar:c('afDi'),cp:x.s('afCp'),gfr:x.n('afGfr',0,200,'eGFR'),preg:c('afPr'),bleed:c('afBl'),ind:c('afRi'),inh:c('afIn')});
    const NM={ipf:'fibrosis paru idiopatik (IPF)',hp:'pneumonitis hipersensitif fibrotik',hpn:'pneumonitis hipersensitif nonfibrotik',ctd:'ILD terkait penyakit jaringan ikat',nsip:'NSIP idiopatik',sar:'sarkoidosis fibrotik',pno:'pneumokoniosis',drug:'ILD lantar obat',un:'ILD fibrotik tak terklasifikasi'}, uipT={UIP:'pola UIP','probable UIP':'pola probable UIP',indeterminate:'pola indeterminate for UIP',alternatif:'pola mengarah ke diagnosis selain IPF'}[H.uip]||'', cue=[c('ilExp')&&'HP',c('ilDust')&&'pneumokoniosis',c('ilCtd')&&'ILD terkait penyakit jaringan ikat',c('ilDrug')&&'ILD lantar obat atau radiasi'].filter(Boolean);
    const plan=[], warn=[], ipfOk=['UIP','probable UIP'].includes(H.uip)&&alt==='no'&&!cue.length;
    if(bad) warn.push('Kualitas HRCT tidak memadai: ulangi sebelum menetapkan pola.');
    if(!m){ if(cue.length) plan.push(`Ada petunjuk ke arah ${cue.join(', ')}: lengkapi pemeriksaan penyebab sebelum menyebut IPF.`); if(alt!=='no') plan.push('Cari penyebab: riwayat pajanan dan obat, ANA, RF, anti-CCP, panel miositis dan sklerosis sistemik, serta IgG spesifik bila ada pajanan.');
      if(ipfOk) plan.push(`${H.uip==='UIP'?'Pola UIP':'Pola probable UIP'} tanpa penyebab lain: IPF dapat ditegakkan melalui diskusi multidisiplin. Biopsi paru tidak diperlukan pada konteks klinis yang sesuai.`); else if(seen&&['indeterminate','alternatif'].includes(H.uip)) plan.push('Diskusi multidisiplin; pertimbangkan BAL dengan hitung jenis sel. Biopsi (kriobiopsi di pusat berpengalaman atau bedah) hanya bila hasilnya mengubah tata laksana dan risikonya dapat diterima.'); }
    if(m==='ipf'){ plan.push('IPF: tawarkan antifibrotik dan rujuk dini untuk penilaian transplantasi bila memenuhi syarat.'); if(cue.length) warn.push(`IPF memerlukan penyingkiran penyebab lain, tetapi ada petunjuk ${cue.join(', ')}.`); if(P.met) warn.push('Kriteria PPF hanya untuk ILD selain IPF.'); }
    const ppf=P.met&&m!=='ipf'; if(ppf) plan.push('PPF: optimalkan terapi penyebab, lalu pertimbangkan nintedanib (saran bersyarat ATS/ERS/JRS/ALAT 2022). Nerandomilast menunjukkan manfaat pada uji 2025; sesuaikan dengan ketersediaan.'); else if(P.n>=2&&m!=='ipf') warn.push(!P.inYr?'Kriteria PPF harus terpenuhi dalam 1 tahun.':'Dua domain PPF terpenuhi: singkirkan penyebab lain sebelum menetapkan PPF.');
    if(m==='hp'||m==='hpn') plan.push('HP: hentikan pajanan. Pertimbangkan kortikosteroid atau imunosupresan pada penyakit bergejala dengan inflamasi.'); if(m==='ctd') plan.push('ILD terkait penyakit jaringan ikat: tata laksana bersama reumatologi.'); if(m==='pno'||c('ilDust')) plan.push('Pajanan debu: lengkapi penilaian pada modul Paru Kerja.');
    if(x.s('ilOn')==='ak') warn.push('Awitan akut: singkirkan infeksi, edema, perdarahan alveolar, dan eksaserbasi.'); if(A.stop) warn.push(...A.W);
    const D=[m?cap1(NM[m]):seen?`Penyakit paru interstisial (ILD) ${H.fib?'fibrotik':'nonfibrotik'}, penyebab belum ditegakkan`:'Dugaan ILD', seen&&uipT?`HRCT ${uipT}`:'', ppf?'memenuhi kriteria PPF':'', ok(fvc)?`KVP ${fmt(fvc,0)}% prediksi`:'', ok(dl)?`DLCO ${fmt(dl,0)}% prediksi`:no?'DLCO tidak dapat dilakukan':'', m==='ipf'&&G?`GAP ${G.s} stadium ${G.st}`:'', x.s('ilM')?`mMRC ${x.s('ilM')}`:'', x.s('afD')?`dalam rencana terapi ${AF_NAME[x.s('afD')]}`:''].filter(Boolean), any=seen||m||ok(fvc)||cue.length;
    return {box:any?`<b>${D[0]}</b>${D.slice(1).join(' · ')}`:'Isi data klinis, lalu buka tab Baca HRCT.',dx:any?D.join(', '):'Isi data untuk menyusun diagnosis.',plan,warn,
      out:{hrOut:hrOutHtml(H,seen,cc,ax),
        ilDxOut:liHtml([`Langkah 1. Pastikan ILD: singkirkan gagal jantung, infeksi, dan keganasan. ${seen?'HRCT sudah dinilai.':'HRCT belum dinilai.'}`,`Langkah 2. Cari penyebab. ${cue.length?'Petunjuk: '+cue.join(', ')+'.':'Belum ada petunjuk yang ditandai.'}`,`Langkah 3. Cocokkan pola HRCT. ${uipT?cap1(uipT)+'.':'Belum ada pola fibrotik.'}`,`Langkah 4. Keyakinan HP: ${hp?hp.toLowerCase()+' (pola HRCT '+H.hp+')':'isi HRCT'}.`,'Langkah 5. Diskusi multidisiplin; pertimbangkan BAL atau biopsi bila diagnosis belum meyakinkan.','Langkah 6. Pantau gejala, KVP, dan DLCO tiap 3–6 bulan; ulangi HRCT bila memburuk.'])+'<p class="tn-note">Klasifikasi ERS/ATS 2025 membagi pola menjadi interstisial (fibrotik atau nonfibrotik) dan pengisian alveol, memasukkan penyebab sekunder, menambah <i>bronchiolocentric interstitial pneumonia</i>, serta mengganti istilah AIP menjadi DAD idiopatik dan DIP menjadi <i>alveolar macrophage pneumonia</i>.</p>',
        ilGap:G?`<div class="calc-out"><span class="cat">GAP ${G.s} dari 8: stadium ${G.st}</span><div>Perkiraan mortalitas 1, 2, dan 3 tahun: ${G.m.map(v=>fmt(v)+'%').join(', ')}.</div>${m&&m!=='ipf'?'<div class="calc-warn">Skor GAP dikembangkan untuk IPF. Untuk ILD lain gunakan ILD-GAP.</div>':''}</div>`:'<div class="calc-out">Isi usia, KVP, dan DLCO pada data di atas.</div>',
        ppOut:`<div class="calc-out"><span class="cat">${m==='ipf'?'Tidak berlaku untuk IPF':ppf?'Memenuhi kriteria PPF':'Kriteria PPF belum terpenuhi'} (${P.n}/3 domain)</span>${liHtml([`Gejala memburuk: ${c('ppSym')?'ya':'tidak'}`,`Fisiologis: ${P.fis?'ya':'tidak'}${ok(P.dF)?`; KVP turun ${fmt(P.dF)} poin (ambang ≥5)`:''}${ok(P.dD)?`; DLCO turun ${fmt(P.dD)} poin (ambang ≥10)`:''}`,`Radiologis: ${c('ppRad')?'ya':'tidak'}`])}</div>`,
        afOut:x.s('afD')?`<div class="calc-out"><span class="cat">${A.stop?'Hentikan atau jangan mulai':A.W.length?'Perlu penyesuaian':'Dapat dilanjutkan dengan pemantauan'}: ${AF_NAME[x.s('afD')]}</span>${liHtml(A.L)}${A.W.length?`<div class="calc-warn">${liHtml(A.W)}</div>`:''}</div>`:'<div class="calc-out">Pilih obat untuk melihat dosis dan pemantauan.</div>'},
      open:{hr:seen,dx:!!cue.length||alt!=='',gap:m==='ipf',ppf:P.n>0&&m!=='ipf',af:m==='ipf'||ppf||!!x.s('afD'),ae:x.s('ilOn')==='ak'}};
  },
  note:'Diagnosis ILD ditetapkan melalui diskusi multidisiplin. Pola yang ditampilkan adalah kemungkinan berdasarkan temuan yang dicentang, bukan hasil pembacaan radiolog.',
  refs:'Raghu G, dkk. Am J Respir Crit Care Med. 2022;205:e18–47 (IPF dan PPF). Raghu G, dkk. Am J Respir Crit Care Med. 2020;202:e36–69 (HP). Ryerson CJ, dkk. Eur Respir J. 2025;66(6) (klasifikasi ERS/ATS). Ley B, dkk. Ann Intern Med. 2012;156:684–91 (GAP). Collard HR, dkk. Am J Respir Crit Care Med. 2016;194:265–75. Informasi produk nintedanib, pirfenidon, dan nerandomilast (FDA). Panduan lengkap ILD dan HRCT; Imunologi dan Interstitial Lung Disease.'};

// ---------- Pembacaan HRCT (Alat Umum) ----------
HUBS.hrct={p:'hc',tabs:1,dxT:'Laporan HRCT Siap Salin',
  intake:f=>blk('1. Pembacaan',hrForm(f)),
  mods:()=>[['pola','Pola yang sesuai','<div id="hrOut"></div>'],['pandu','Panduan pola dan letak',liHtml(HR_GUIDE)],['uip','Kategori UIP','<div id="hrUip"></div>'+liHtml(['<b>UIP:</b> sarang tawon, dengan atau tanpa bronkiektasis traksi, dominan subpleura dan basal.','<b><i>Probable UIP</i>:</b> retikulasi dengan bronkiektasis traksi, dominan subpleura dan basal, tanpa sarang tawon.','<b><i>Indeterminate for UIP</i>:</b> fibrosis tanpa distribusi atau ciri yang khas.','<b>Mengarah ke diagnosis lain:</b> kista, atenuasi mosaik, kaca asahan dominan, mikronodul banyak, konsolidasi, atau dominan atas dan peribronkovaskular.'])]],
  calc(x){
    const o=Object.fromEntries(HR_F.map(a=>[a[0],x.c(a[0])])), seen=Object.values(o).some(Boolean), cc=x.s('hrCc'), ax=x.s('hrAx'), q=x.s('hrQ'), dom=x.s('hrDom'), H=hrctRead(o,cc,ax), T=t=>t.replace(/<[^>]+>/g,''), low=t=>/^[A-Z][a-z]/.test(t)?t[0].toLowerCase()+t.slice(1):t;
    const Q={ok:'irisan ≤1,5 mm, inspirasi penuh, terlentang',pr:'memadai, tanpa posisi telungkup atau ekspirasi',bad:'tidak memadai'}[q], DM={ret:'retikular',nod:'mikronodular',hi:'atenuasi tinggi',lo:'atenuasi rendah'}[dom], CC={atas:'dominan atas',tengah:'dominan tengah',bawah:'dominan bawah',difus:'difus atas-bawah'}[cc], AX={perifer:'perifer atau subpleura',sentral:'sentral atau peribronkovaskular',difus:'difus aksial'}[ax];
    const U={UIP:'pola UIP','probable UIP':'pola probable UIP',indeterminate:'pola indeterminate for UIP',alternatif:'pola mengarah ke diagnosis selain IPF'}[H.uip], K=[H.fib?'tampak tanda fibrosis':'tanpa tanda fibrosis',U,H.list.length&&!(H.list.length===1&&/UIP/.test(H.list[0][0]))?'pertimbangkan '+H.list.filter(a=>!/UIP/.test(a[0])).map(a=>low(T(a[0]))).join('; '):''].filter(Boolean);
    const plan=[], warn=[];
    if(q==='bad') warn.push('Kualitas HRCT tidak memadai: ulangi sebelum menetapkan pola.'); if(seen&&(!cc||!ax)) warn.push('Isi sebaran atas-bawah dan aksial agar kategori lebih tepat.');
    if(seen){ if(H.fib) plan.push('Lanjutkan ke modul ILD Terintegrasi untuk riwayat pajanan, keyakinan HP, dan diskusi multidisiplin.'); if(o.hrTib||o.hrRan) plan.push('Kirim TCM dan biakan dahak karena infeksi termasuk TB perlu disingkirkan.'); if(o.hrCons) plan.push('Konsolidasi yang menetap setelah terapi memerlukan evaluasi keganasan dan <i>organizing pneumonia</i>.'); if(q==='pr'&&(o.hrGgo||o.hrRet)) plan.push('Pertimbangkan posisi telungkup bila kelainan basal mungkin atelektasis dependen, dan ekspirasi bila dicurigai udara terperangkap.'); plan.push('Bandingkan dengan pencitraan sebelumnya dan tetapkan kesan akhir bersama radiolog.'); }
    return {box:seen?`<b>${cap1(U||(H.fib?'tampak tanda fibrosis':'tanpa tanda fibrosis'))}</b>${H.list.filter(a=>!/UIP/.test(a[0])).map(a=>a[0]).join(' · ')||'Lengkapi temuan dan sebaran.'}`:'Isi pembacaan untuk melihat pola.',
      dx:seen?`HRCT toraks. Kualitas: ${Q}. ${DM?`Pola dominan: ${DM}. `:''}Temuan: ${HR_F.filter(a=>o[a[0]]).map(a=>T(a[1]).toLowerCase()).join(', ')}. ${CC||AX?`Sebaran: ${[CC,AX].filter(Boolean).join(', ')}. `:''}Kesan: ${K.join(', ')}.`:'Isi pembacaan untuk menyusun laporan.',plan,warn,
      out:{hrOut:hrOutHtml(H,seen,cc,ax),hrUip:`<div class="calc-out"><span class="cat">${U?cap1(U):seen?'Kategori UIP tidak berlaku tanpa tanda fibrosis':'Belum dinilai'}</span></div>`},open:{pola:seen}};
  },
  note:'Alat ini membantu urutan membaca dan menyusun laporan. Pola yang ditampilkan berasal dari temuan yang Anda centang, bukan dari pembacaan gambar otomatis.',
  refs:'Raghu G, dkk. Am J Respir Crit Care Med. 2022;205:e18–47 (kategori UIP). Raghu G, dkk. Am J Respir Crit Care Med. 2020;202:e36–69 (HP). Panduan lengkap ILD dan HRCT.'};

// ---------- Paru kerja ----------
const PK_AGEN=[['','Belum diisi'],['silika','Silika: tambang, pemecah batu, keramik, <i>sandblasting</i>'],['batubara','Batu bara: tambang bawah tanah atau terbuka'],['asbes','Asbes: semen atap, insulasi, galangan kapal, rem'],['logam','Logam: las, berilium, kobalt, aluminium, besi'],['hmw','Alergen berat molekul tinggi: tepung, lateks, hewan, enzim'],['lmw','Bahan kimia berat molekul rendah: isosianat, resin, solder, garam platina'],['iritan','Gas atau asap iritan: klorin, amonia, sulfur dioksida'],['organik','Debu organik: kapas, jerami, jamur, unggas'],['lain','Lainnya']].map(a=>[a[0],a[1].replace(/<\/?i>/g,'')]);
const PK_L=['Diagnosis klinis sudah tegak','Ada pajanan di tempat kerja','Pajanan terbukti dapat menyebabkan penyakit ini','Besar pajanan cukup (intensitas, lama, dan masa laten)','Faktor individu tidak lebih berperan','Faktor di luar pekerjaan tidak lebih berperan'];
const ILO_PF=['0/-','0/0','0/1','1/0','1/1','1/2','2/1','2/2','2/3','3/2','3/3','3/+'], ILO_SH=[['p','p: bulat ≤1,5 mm'],['q','q: bulat >1,5–3 mm'],['r','r: bulat >3–10 mm'],['s','s: ireguler ≤1,5 mm'],['t','t: ireguler >1,5–3 mm'],['u','u: ireguler >3–10 mm']];
const ILO_SY={aa:'aorta aterosklerotik',at:'penebalan pleura apikal bermakna',ax:'penyatuan opasitas kecil',bu:'bula',ca:'keganasan toraks selain mesotelioma',cg:'nodul nonpneumokoniosis berkalsifikasi',cn:'kalsifikasi pada opasitas kecil',co:'kelainan ukuran atau bentuk jantung',cp:'kor pulmonal',cv:'kavitas',di:'distorsi struktur intratoraks',ef:'efusi pleura',em:'emfisema',es:'kalsifikasi kulit telur pada KGB',fr:'fraktur iga',hi:'pembesaran KGB hilus atau mediastinum',ho:'paru sarang lebah',id:'batas diafragma tidak tegas',ih:'batas jantung tidak tegas',kl:'garis Kerley',me:'mesotelioma',pa:'atelektasis pelat',pb:'pita parenkim',pi:'penebalan fisura interlobar',px:'pneumotoraks',ra:'atelektasis bulat',rp:'pneumokoniosis reumatoid',tb:'tuberkulosis',od:'penyakit lain'};
function iloRead(q,z,s1,s2,big){ // z: subkategori 6 zona atau null; zona ≥3 subkategori lebih rendah diabaikan
  if(q==='4') return {bad:true}; const v=z.filter(k=>k!==null); if(!v.length) return null;
  const mx=Math.max(...v), used=v.filter(k=>mx-k<3), avg=Math.round(used.reduce((a,b)=>a+b,0)/used.length), cat=avg<3?0:avg<6?1:avg<9?2:3;
  return {pf:ILO_PF[avg],cat,skip:v.length-used.length,sh:cat?`${s1}/${s2}`:'',big:big||'0',pos:cat>=1||!!big};
}
// kesimpulan 7 langkah: '' belum, y ya, n tidak
function pakConclude(a){ if(a[0]==='n') return 'Diagnosis klinis belum tegak'; if(a.slice(1,4).includes('n')) return 'Bukan penyakit akibat kerja'; if(a.every(x=>x==='y')) return 'Penyakit akibat kerja'; if(a.slice(0,4).every(x=>x==='y')&&a.slice(4).includes('n')) return 'Penyakit diperberat pekerjaan atau penyebab campuran'; return 'Belum dapat disimpulkan'; }
HUBS.pakerja={p:'pk',tabs:1,
  intake:f=>blk('1. Riwayat pekerjaan dan pajanan',grid(...[['pkJob','Pekerjaan dan tugas utama'],['pkOrg','Perusahaan atau jenis industri'],['pkAg','Agen lain atau rincian pajanan'],['pkPast','Pekerjaan sebelumnya (jenis dan tahun)'],['pkOut','Pajanan di luar kerja (hobi, rumah, sampingan)']].map(a=>`<div class="field"><label for="${a[0]}">${a[1]}</label><input type="text" id="${a[0]}" oninput="${f}()"></div>`),selField('pkAgen','Kelompok pajanan utama',PK_AGEN,f),numField('pkYr','Lama kerja dengan pajanan (tahun)',f),numField('pkHr','Lama pajanan per hari (jam)',f),numField('pkLat','Jarak sejak pajanan pertama (tahun)',f),selField('pkApd','Pemakaian respirator',[['','Belum diisi'],['no','Tidak pernah'],['some','Kadang atau tidak sesuai'],['yes','Selalu dan sesuai']],f),selField('pkVent','Ventilasi tempat kerja',[['','Belum diisi'],['buruk','Buruk'],['cukup','Cukup'],['baik','Baik, ada penghisap lokal']],f),numField('pkPy','Merokok (bungkus-tahun)',f))+chkField('pkCo','Rekan kerja mengalami keluhan serupa',f)+chkField('pkMeas','Ada pengukuran pajanan yang melewati nilai ambang batas',f))+
    blk('2. Diagnosis klinis',grid(selField('pkDis','Diagnosis penyakit paru',[['','Belum ditegakkan'],['asma','Asma'],['pneumo','Pneumokoniosis'],['ppok','PPOK'],['hp','Pneumonitis hipersensitif'],['ca','Kanker paru'],['meso','Mesotelioma'],['tb','TB paru (silikotuberkulosis bila ada silikosis)'],['lain','Penyakit paru lain']],f),selField('pkM','Skala sesak mMRC',mMRC,f),numField('pkF','KVP (% prediksi)',f),numField('pkV','VEP1 (% prediksi)',f))),
  mods:f=>[['al','7 langkah diagnosis',PK_L.map((l,i)=>selField('pk'+(i+1),`${i+1}. ${l}`,[['','Belum dinilai'],['y','Ya'],['n','Tidak']],f)).join('')+'<div id="pkAl"></div>'+`<details><summary>Rincian tiap langkah</summary>${guidePart('ppak')}</details>`],
    ['oa','Asma kerja','<p class="calc-sub">Lima pertanyaan kunci</p>'+chkField('oaNew','Asma baru, kambuh, atau memburuk setelah mulai bekerja',f)+chkField('oaOff','Gejala membaik pada hari libur atau cuti',f)+chkField('oaPre','Sudah menderita asma sebelum bekerja di tempat ini',f)+chkField('oaRin','Rinitis atau konjungtivitis saat bekerja',f)+chkField('oaSens','Ada bahan penyensitisasi yang dikenal di tempat kerja',f)+chkField('oaAcc','Satu kali pajanan iritan kadar tinggi, gejala muncul ≤24 jam dan menetap ≥3 bulan, tanpa penyakit paru sebelumnya',f)+grid(selField('oaPef','APE serial ≥4 kali/hari selama ±4 minggu (2 minggu kerja, 2 minggu libur)',[['','Belum dilakukan'],['pos','Pola memburuk saat kerja'],['neg','Tidak ada perbedaan']],f),selField('oaIgE','Uji tusuk kulit atau IgE spesifik',[['','Belum dilakukan'],['pos','Positif'],['neg','Negatif']],f),selField('oaSic','Uji provokasi spesifik',[['','Tidak dilakukan'],['pos','Positif (VEP1 turun ≥15%)'],['neg','Negatif']],f),selField('oaBhr','Reversibilitas atau hiperresponsivitas bronkus',[['','Belum dilakukan'],['pos','Positif'],['neg','Negatif saat masih bekerja']],f))+'<div id="oaOut"></div>'],
    ['ilo','Pneumokoniosis dan ILO',grid(selField('ilQ','Kualitas foto',[['1','1: baik'],['2','2: dapat diterima, tanpa cacat teknis yang mengganggu'],['3','3: ada cacat teknis, masih dapat diklasifikasi'],['4','4: tidak dapat diklasifikasi']],f),selField('ilS1','Bentuk utama',ILO_SH,f),selField('ilS2','Bentuk kedua',ILO_SH,f),selField('ilBig','Opasitas besar',[['','0: tidak ada'],['A','A: total >10–50 mm'],['B','B: total >50 mm, tidak melebihi luas zona kanan atas'],['C','C: melebihi luas zona kanan atas']],f))+'<p class="calc-sub">Kerapatan (<i>profusion</i>) tiap zona</p>'+grid(...['Kanan atas','Kanan tengah','Kanan bawah','Kiri atas','Kiri tengah','Kiri bawah'].map((l,i)=>selField('ilZ'+i,l,[['','Belum dinilai'],...ILO_PF.map((p,k)=>[k,p])],f)))+'<p class="calc-sub">Pleura</p>'+grid(selField('ilPq','Plakat pleura',[['','Tidak ada'],['tanpa kalsifikasi','Ada, tanpa kalsifikasi'],['dengan kalsifikasi','Ada, dengan kalsifikasi']],f),selField('ilPs','Sisi',[['kanan','Kanan'],['kiri','Kiri'],['bilateral','Bilateral']],f),selField('ilPw','Lebar pada proyeksi tepi',[['','Tidak dinilai'],['a','a: 3–5 mm'],['b','b: >5–10 mm'],['c','c: >10 mm']],f),selField('ilPe','Panjang',[['','Tidak dinilai'],['1','1: sampai 1/4 dinding lateral'],['2','2: >1/4 sampai 1/2'],['3','3: >1/2']],f))+chkField('ilDpt','Penebalan pleura difus dengan sudut kostofrenikus tumpul',f)+`<details><summary>Simbol ILO</summary>${Object.entries(ILO_SY).map(([k,l])=>chkField('sy_'+k,`<b>${k}</b>: ${l}`,f)).join('')}</details><div id="ilOut"></div>`],
    ['rw','Riwayat pajanan siap salin',dxCard('pkRw').replace('Resume Diagnosis Klinis','Riwayat Pajanan')],
    ['pv','Tindak lanjut dan pencegahan',guidePart('ppakPrev',[1,2,3,4])+'<h4>Dasar penilaian gangguan</h4>'+liHtml(['Nilai mMRC, KVP, VEP1, DLCO, dan uji latih (VO2max) setelah terapi optimal.','Bedakan gangguan fungsi (dinilai dokter) dari kecacatan (kemampuan memenuhi tuntutan pekerjaan).','Ikuti ketentuan pelaporan dan jaminan kecelakaan kerja yang berlaku.'])]],
  calc(x){
    const c=x.c, d=x.s('pkDis'), ag=x.s('pkAgen'), agT=ag?PK_AGEN.find(a=>a[0]===ag)[1].split(':')[0].toLowerCase():'', yr=x.n('pkYr',0,70,'Lama kerja'), hr=x.n('pkHr',0,24,'Jam pajanan'), lat=x.n('pkLat',0,80,'Jarak sejak pajanan'), py=x.n('pkPy',0,300,'Bungkus-tahun'), fvc=x.n('pkF',10,160,'KVP'), fev=x.n('pkV',10,160,'VEP1'), S=[1,2,3,4,5,6].map(i=>x.s('pk'+i)), done=S.some(Boolean), K=done?pakConclude(S):'', plan=[], warn=[];
    const rads=c('oaAcc'), ev=[x.s('oaPef')==='pos'&&'APE serial mendukung',x.s('oaIgE')==='pos'&&'sensitisasi terbukti',x.s('oaSic')==='pos'&&'uji provokasi spesifik positif'].filter(Boolean), q=c('oaNew')||c('oaOff'), dxA=x.s('oaBhr')==='pos'||d==='asma';
    let oa=''; if(rads) oa=dxA?'Asma kerja lantar iritan (RADS)':'Dugaan RADS, perlu bukti hiperresponsivitas bronkus'; else if(x.s('oaSic')==='pos'||(dxA&&q&&!c('oaPre')&&ev.length)) oa=`Asma kerja akibat sensitisasi${ag==='hmw'?' (berat molekul tinggi)':ag==='lmw'?' (berat molekul rendah)':''}`; else if(c('oaPre')&&(q||x.s('oaPef')==='pos')) oa='Asma diperberat pekerjaan (work-exacerbated asthma)'; else if(q) oa='Dugaan asma kerja, belum terkonfirmasi';
    const z=[0,1,2,3,4,5].map(i=>{const v=x.s('ilZ'+i);return v===''?null:+v;}), I=iloRead(x.s('ilQ'),z,x.s('ilS1'),x.s('ilS2'),x.s('ilBig')), sy=Object.keys(ILO_SY).filter(k=>c('sy_'+k)), pq=x.s('ilPq'), pl=pq?`plakat pleura ${x.s('ilPs')} ${pq}${x.s('ilPw')||x.s('ilPe')?` (${[x.s('ilPw')&&'lebar '+x.s('ilPw'),x.s('ilPe')&&'panjang '+x.s('ilPe')].filter(Boolean).join(', ')})`:''}`:'';
    const ilo=I&&!I.bad?`ILO ${[`kerapatan ${I.pf}`,I.sh,I.big!=='0'?`opasitas besar ${I.big}`:'',pl,c('ilDpt')?'penebalan pleura difus':'',sy.length?'simbol '+sy.join(', '):''].filter(Boolean).join('; ')}`:pl?`ILO ${pl}`:'';
    const pn=I&&I.pos?({silika:'silikosis',batubara:'pneumokoniosis batu bara',asbes:'asbestosis',logam:'pneumokoniosis akibat debu logam'}[ag]||'pneumokoniosis')+(I.big!=='0'?' dengan fibrosis masif progresif':''):'';
    if(I&&I.bad) warn.push('Kualitas 4: ulangi foto toraks, jangan diklasifikasi.'); if(I&&I.pos&&!ag) warn.push('Opasitas ILO tidak khas untuk pneumokoniosis tanpa riwayat pajanan.'); if(pn&&ag!=='logam'&&lat<10) warn.push('Masa laten <10 tahun: pertimbangkan pajanan sangat tinggi (bentuk akut atau dipercepat) atau diagnosis lain seperti TB dan sarkoidosis.');
    if(ag==='silika') plan.push('Pajanan silika atau silikosis meningkatkan risiko TB: skrining gejala, TCM bila dicurigai, dan pertimbangkan TPT setelah TB aktif disingkirkan.'); if(ag==='asbes') plan.push('Pajanan asbes: anjurkan berhenti merokok dan waspadai kanker paru serta mesotelioma.');
    if(pn) plan.push('Hentikan atau kurangi pajanan, konfirmasi dengan HRCT bila meragukan, dan pantau faal paru berkala.'); if(/^Asma kerja akibat/.test(oa)) plan.push('Hindari pajanan penyebab sepenuhnya sedini mungkin; mengurangi pajanan adalah pilihan kedua. Terapi asma mengikuti GINA.'); if(/RADS|diperberat/.test(oa)) plan.push('Kendalikan pajanan iritan; pekerja umumnya dapat kembali bekerja bila lingkungan aman dan asma terkontrol.'); if(/^Dugaan asma/.test(oa)) plan.push('Lakukan spirometri, uji provokasi, dan APE serial selagi pasien masih bekerja.'); if(x.s('oaBhr')==='neg'&&q) plan.push('Hiperresponsivitas negatif selagi masih terpajan membuat asma kerja kurang mungkin.');
    if(K==='Belum dapat disimpulkan') plan.push('Lengkapi langkah yang belum dinilai; minta data lingkungan kerja atau lakukan kunjungan kerja.'); if(K==='Penyakit akibat kerja') plan.push('Laporkan sesuai ketentuan, beri rekomendasi kerja, dan lakukan pengendalian pajanan bagi rekan kerja.'); if(py>=20) warn.push('Riwayat merokok bermakna: nilai kontribusinya pada langkah 5.');
    const dn={asma:'asma',pneumo:'pneumokoniosis',ppok:'PPOK',hp:'pneumonitis hipersensitif',ca:'kanker paru',meso:'mesotelioma',tb:'TB paru',lain:'penyakit paru'}[d]||'', name=d==='asma'&&oa&&!/^Dugaan asma/.test(oa)?oa:(d==='pneumo'||!d)&&pn?cap1(pn):dn?cap1(dn):oa||'', agS=agT?`pajanan ${agT}${ok(yr)?` ${fmt(yr)} tahun`:''}`:'', any=name||done||ag;
    const t=i=>vSel(i,'').trim(), txt=(l,v)=>v?`${l}: ${v}`:'', sel=i=>x.s(i)?hubEl(i).selectedOptions[0].textContent:'';
    const rw=['RIWAYAT PAJANAN KERJA',txt('Pekerjaan dan tugas',t('pkJob')),txt('Industri',t('pkOrg')),txt('Pajanan utama',sel('pkAgen')),txt('Rincian pajanan',t('pkAg')),ok(yr)?`Lama kerja terpajan: ${fmt(yr)} tahun${ok(hr)?`, ${fmt(hr)} jam/hari`:''}`:'',ok(lat)?`Jarak sejak pajanan pertama: ${fmt(lat)} tahun`:'',txt('Respirator',sel('pkApd').toLowerCase()),txt('Ventilasi',sel('pkVent').toLowerCase()),c('pkMeas')?'Pengukuran pajanan melewati nilai ambang batas':'',c('pkCo')?'Rekan kerja mengalami keluhan serupa':'',txt('Pekerjaan sebelumnya',t('pkPast')),txt('Pajanan di luar kerja',t('pkOut')),ok(py)?`Merokok: ${fmt(py)} bungkus-tahun`:'',c('oaOff')?'Gejala membaik pada hari libur':''].filter(Boolean);
    return {box:any?`<b>${K||name||'Riwayat pajanan tercatat'}</b>${[K?name:'',agS,ilo].filter(Boolean).join(' · ')}`:'Isi riwayat pajanan dan diagnosis klinis.',dx:any?[name||'Diagnosis klinis belum ditegakkan',agS,K?K.toLowerCase():'atribusi pekerjaan belum dinilai',ilo,ok(fvc)?`KVP ${fmt(fvc,0)}% prediksi`:'',ok(fev)?`VEP1 ${fmt(fev,0)}% prediksi`:'',x.s('pkM')?`mMRC ${x.s('pkM')}`:''].filter(Boolean).join(', '):'Isi data untuk menyusun diagnosis.',plan,warn,
      out:{pkAl:`<div class="calc-out"><span class="cat">7. Kesimpulan: ${K||'isi langkah 1 sampai 6'}</span></div>`,oaOut:`<div class="calc-out"><span class="cat">${oa||'Belum ada petunjuk asma kerja'}</span>${ev.length?liHtml(ev.map(cap1)):''}</div>`,ilOut:`<div class="calc-out"><span class="cat">${I&&I.bad?'Foto tidak dapat diklasifikasi':ilo||'Isi kerapatan zona paru'}</span>${I&&!I.bad?`<div>Kategori ${I.cat}${I.cat?'':' (negatif)'}${I.skip?`; ${I.skip} zona diabaikan karena ≥3 subkategori lebih rendah`:''}. ${pn?cap1(pn)+' bila sesuai dengan pajanan.':''}</div>`:''}</div>`},open:{al:done||!!d,oa:d==='asma'||!!oa||['hmw','lmw','iritan'].includes(ag),ilo:d==='pneumo'||['silika','batubara','asbes','logam'].includes(ag),rw:false,pv:K==='Penyakit akibat kerja'},rw};
  },
  after(r){ hubEl('pkRw').value=r.rw.length>1?r.rw.join('\n'):'Isi riwayat pekerjaan dan pajanan.'; },
  note:'Klasifikasi ILO dibuat untuk epidemiologi dan surveilans dengan membandingkan foto standar ILO; hasil di sini tidak menggantikan pembaca terlatih. Kerapatan akhir dihitung sebagai rerata zona yang dipakai; sesuaikan dengan foto standar.',
  refs:'International Labour Organization. Guidelines for the use of the ILO International Classification of Radiographs of Pneumoconioses. Revised edition 2022. Geneva: ILO; 2022. Tarlo SM, dkk. Chest. 2008;134(3 Suppl):1S–41S (asma kerja). Imunologi dan Interstitial Lung Disease (tujuh langkah, asma kerja, pneumokoniosis).'};
['ild','hrct','pakerja'].forEach(k=>{CUSTOM_BUILDERS[k]=()=>hubHtml(k);});

// ---------- Latihan kasus ----------
const KASUS=PFD_DATA["kasus"].KASUS;
let ks=null, ksKat=''; // ks: {k, i, ans:[indeks], ord:[urutan pilihan tiap langkah], ex:{titik diperiksa}}
const ksBest=()=>LS.get('pfdKasus',{}), ksMax=k=>k.st.length*2, ksPts=()=>ks.ans.reduce((a,x,i)=>a+ks.k.st[i].opts[x][1],0);
const KS_DV=Object.fromEntries(CATEGORIES.map(c=>[c.name,c.dv]));
CUSTOM_BUILDERS.kasus=()=>'<div id="ksBox"></div>';
let ksPak=null; // paket kasus acak: {ids, n, p, m}
const acak=a=>{ a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const ksPool=ac=>KASUS.filter(k=>(!ksKat||k.kat===ksKat)&&(!ac||k.ac));
function ksMenu(){
  ks=dr=ksPak=null; ksSn.stop(); const b=ksBest(), d=LS.get('pfdDrill',{}), n=KASUS.filter(k=>k.id in b).length, kats=CATEGORIES.map(c=>c.name).filter(c=>KASUS.some(k=>k.kat===c)), L=ksPool().sort((a,b)=>kats.indexOf(a.kat)-kats.indexOf(b.kat)), dl=ksKat?`divisi ${ksKat}`:'semua divisi';
  const q=(f,t,x,p)=>`<button type="button" class="ks-q${p?' pr':''}" onclick="${f}"><b>${t}</b><span>${x}</span></button>`;
  hubEl('ksBox').innerHTML=`<p class="tn-note">Dengarkan suara napas, lakukan perkusi dan USG toraks, baca monitor, lalu tentukan langkah. Tanda vital berubah mengikuti keputusan Anda. Langkah terbaik bernilai 2, langkah yang masih dapat diterima bernilai 1.</p>
  <div class="ks-top"><div class="ks-pg"><b>${n} dari ${KASUS.length} kasus sudah dikerjakan</b><div class="ctt-prog" aria-hidden="true"><i style="width:${n/KASUS.length*100}%"></i></div></div></div>
  <div class="ks-qs">${q('ksRandom()','Kasus acak',`Satu pasien dari ${dl}`,1)}${q('ksPack()','Paket 5 kasus acak',`Skor total dari ${dl}`)}${ksPool(1).length?q('ksRandom(1)','Gawat darurat acak','Pasien dengan kondisi yang dapat memburuk'):''}${q("ksDrill('au')",'Uji suara napas',d.au!=null?`Terbaik ${d.au} dari 8`:'Dengar, lalu tebak 8 suara')}${q("ksDrill('us')",'Uji USG emergensi',d.us!=null?`Terbaik ${d.us} dari 8`:'Lihat, lalu tebak 8 citra')}</div>
  <div class="hm-cats ks-f" role="group" aria-label="Saring kasus">${['',...kats].map(c=>`<button type="button" class="seg-btn"${c?` data-dv="${KS_DV[c]}"`:''} aria-pressed="${c===ksKat}" onclick="ksKat='${c}';ksMenu()">${c||'Semua'}<small>(${c?KASUS.filter(k=>k.kat===c).length:KASUS.length})</small></button>`).join('')}</div>
  <div class="ks-list">${L.map(k=>`<button type="button" class="ks-card" data-dv="${KS_DV[k.kat]}" onclick="ksOpen('${k.id}')"><span class="pill dv-t">${k.kat}</span><b>${k.t}</b><span>${k.id in b?`Skor terbaik ${b[k.id]}/${ksMax(k)}`:`${k.st.length} langkah, belum dikerjakan`}</span></button>`).join('')}</div><div class="disclaimer">Pasien pada latihan ini rekaan untuk belajar, bukan data pasien nyata. Suara napas dan citra USG dibuat dengan simulasi, bukan rekaman. Skor terbaik hanya tersimpan di perangkat ini.</div>`;
}
function ksRandom(ac){ const b=ksBest(), now=ks&&ks.k.id, P=ksPool(ac).filter(k=>k.id!==now), A=P.length?P:ksPool(ac), L=A.filter(k=>!(k.id in b)); ksPak=null; ksOpen(acak(L.length?L:A)[0].id); } // yang belum dikerjakan didahulukan
function ksPack(){ const ids=acak(ksPool()).slice(0,5).map(k=>k.id); ksPak={ids,n:0,p:0,m:0}; ksOpen(ids[0]); }
function ksPackNext(){ ksOpen(ksPak.ids[++ksPak.n]); }
// Gambar kelainan: "jenis:letak". Letak ka, kb, ia, ib (kanan/kiri, atas/bawah), k atau i (satu sisi), hi (hilus kiri)
const KS_AT={ka:[112,116],kb:[100,184],ia:[208,116],ib:[220,184],hi:[186,152]};
const KS_BRO='<path d="M160,60V118M160,118L112,158M160,118L208,158M112,158L92,196M112,158L98,140M208,158L228,196M208,158L222,140"/>';
function ksDz(z){
  const [k,at,x]=z.split(':'), [cx,cy]=KS_AT[at]||[0,0], R=at==='k', c=(r,cl,dx=0,dy=0)=>`<circle class="${cl}" cx="${cx+dx}" cy="${cy+dy}" r="${r}"/>`, mir=g=>R?g:`<g transform="translate(320 0) scale(-1 1)">${g}</g>`;
  if(k==='kon') return `<ellipse class="us-kon" cx="${cx}" cy="${cy}" rx="27" ry="20"/>`;
  if(k==='mas') return `<path class="kz-mas" d="M${cx-17},${cy-4} l5,-12 l12,-4 l13,5 l6,13 l-4,13 l-13,6 l-13,-5 Z"/>`;
  if(k==='nod') return at==='ka'&&ks.k.dz.length===1?c(6,'kz-mas'):[[0,0],[-13,9],[11,-12],[12,10],[-8,-13]].map(([a,b])=>c(3.6,'kz-mas',a,b)).join('');
  if(k==='kav') return c(17,'kz-kav')+(x==='jamur'?c(8,'kz-mas',0,5):x==='cair'?`<path class="kz-fl" d="M${cx-15.5},${cy+5} A17,17 0 0 0 ${cx+15.5},${cy+5} Z"/>`:'');
  if(k==='hem') return `<ellipse class="kz-hem" cx="${cx}" cy="${cy}" rx="26" ry="22"/>`;
  if(k==='bx') return [[-14,-10],[2,-4],[-6,10],[12,8]].map(([a,b])=>c(6,'kz-kav',a,b)).join('');
  if(k==='svc') return '<path class="kz-mas" d="M128,84 l16,-8 l12,10 l0,26 l-14,10 l-16,-10 Z"/><path class="kz-vn" d="M140,40C132,60 112,64 92,78M150,40C150,56 146,64 144,74M92,78C82,96 88,120 80,140M232,82C244,104 234,122 246,146"/>';
  if(k==='emb') return '<path class="kz-pa" d="M160,170V132M160,132C148,122 128,130 110,146M160,132C172,122 192,130 210,146"/><path class="kz-cl" d="M140,127C132,128 124,134 116,140M180,127C188,128 196,134 204,140"/>';
  if(k==='obs') return `<g class="kz-br nar">${KS_BRO}</g><g class="kz-mk"><circle cx="126" cy="146" r="3"/><circle cx="196" cy="148" r="3"/><circle cx="98" cy="184" r="3"/><circle cx="222" cy="184" r="3"/></g>`;
  if(k==='bil') return '<path class="us-b" d="M84,140V228M100,120V222M118,112V222M134,116V226M186,118V206M204,112V222M222,120V226M238,140V230"/>';
  if(k==='ptx') return mir('<path class="us-air" d="M140,104 C112,92 84,112 72,150 C62,186 58,220 60,250 C90,236 118,232 142,240 C146,200 146,140 140,104Z"/><path class="us-lg" d="M141,136 C126,132 116,150 114,176 C112,200 120,214 142,214 C146,190 146,160 141,136Z"/>');
  if(k==='ef') return mir('<path class="us-ef" d="M60,250 C90,236 118,232 142,240 L143,214 C116,214 82,198 64,176 Z"/>');
  return '';
}
const KS_PT=[['ka','Dada kanan atas',92,152],['kb','Dada kanan bawah',84,222],['ia','Dada kiri atas',228,152],['ib','Dada kiri bawah',236,222]];
// ---------- Suara napas dan perkusi sintetis (bukan rekaman) ----------
const SR=22050, SV=[[330,.5,1,0,.42],[260,.5,.45,.45,.68]], SA=[[420,14,1,0,.4],[430,14,1,.46,.92],[905,18,.4,.02,.38],[915,18,.4,.48,.88]], SB=[[720,.8,1,0,.36],[780,.8,1.1,.44,.94]], SC=[[330,1,8,.03,.3],[290,.8,4,.5,.68]];
// d: derau [pusat Hz, Q, kuat, mulai, selesai]; t: nada [Hz, kuat, mulai, selesai]; c: letupan [Hz, kuat, jumlah, mulai, selesai]; waktu sebagai bagian siklus napas; p: puncak volume
const SNP={
  v:{n:'Vesikuler',x:'Lembut; inspirasi lebih panjang dan lebih jelas daripada ekspirasi.',d:SV,p:.5},
  m:{n:'Mengi',x:'Bernada tinggi seperti siulan, terutama saat ekspirasi yang memanjang.',d:[[330,.5,.3,0,.3]],t:[[430,.6,.36,.95],[590,.4,.42,.9],[395,.15,.05,.28]],p:.6},
  r:{n:'Ronki basah kasar',x:'Letupan bernada rendah pada awal sampai tengah inspirasi, dapat terdengar saat ekspirasi.',d:SV,c:SC,p:.7},
  rh:{n:'Ronki basah halus',x:'Letupan pendek bernada tinggi di akhir inspirasi, seperti membuka perekat.',d:SV,c:[[900,1,20,.2,.42]],p:.6},
  b:{n:'Bronkial',x:'Keras dan bernada tinggi; ekspirasi sama panjang atau lebih panjang daripada inspirasi, dengan jeda di antaranya.',d:SB,p:.7},
  a:{n:'Amforik',x:'Bergema seperti meniup mulut botol; pikirkan kavitas besar.',d:SA,p:.7},
  sq:{n:'<i>Squawk</i>',x:'Mencicit pendek di akhir inspirasi, sering disertai ronki basah halus.',d:SV,t:[[620,.8,.27,.38]],c:[[900,.6,8,.22,.42]],p:.6},
  0:{n:'Menghilang',x:'Hampir tidak terdengar; pikirkan udara atau cairan di rongga pleura, atau paru yang tidak berventilasi.',d:[[200,.5,1,0,.42]],p:.02},
  d:{n:'Menurun',d:SV,p:.15}, br:{n:'Bronkial dengan ronki basah',d:SB,c:SC,p:.7}, ar:{n:'Amforik dengan ronki basah',d:SA,c:SC,p:.7}
};
// perkusi: nada dasar Hz, lama luruh detik, puncak volume
const PRK={s:['Sonor, sesuai paru berisi udara normal',140,.13,.6],d:['Redup, sesuai cairan atau paru yang padat',230,.045,.35],h:['Hipersonor, sesuai udara berlebih',100,.3,.9]};
function snRnd(){ let s=11; return ()=>(s=s*16807%2147483647)/2147483647; }
function snScale(o,p){ let m=0; for(const x of o) m=Math.max(m,Math.abs(x)); for(let i=0;i<o.length;i++) o[i]*=p/m; return o; }
function snWave(k,T){ // satu siklus napas berdurasi T detik
  const S=SNP[k], n=Math.round(T*SR), o=new Float32Array(n), r=snRnd(), P2=2*Math.PI;
  S.d.forEach(([f,q,g,a,b])=>{ // derau melewati dua tapis lolos pita berurutan agar desis nada tinggi teredam
    const w=P2*f/SR, al=Math.sin(w)/(2*q), a0=1+al, b0=al/a0, a1=-2*Math.cos(w)/a0, a2=(1-al)/a0, m=(b-a)*n|0, z=a*n|0, G=g*Math.sqrt(q*SR/f)*.12, X=[0,0,0,0,0,0,0,0];
    const bp=(x,k)=>{ const y=b0*(x-X[k+1])-a1*X[k+2]-a2*X[k+3]; X[k+1]=X[k]; X[k]=x; X[k+3]=X[k+2]; X[k+2]=y; return y; };
    for(let i=0;i<m;i++) o[z+i]+=bp(bp(r()*2-1,0),4)*G*Math.pow(Math.sin(Math.PI*i/m),.7);
  });
  (S.t||[]).forEach(([f,g,a,b])=>{ const m=(b-a)*n|0, z=a*n|0; let h=0; for(let i=0;i<m;i++){ h+=P2*f*(1+.012*Math.sin(P2*4.5*i/SR)-.05*i/m)/SR; o[z+i]+=g*Math.pow(Math.sin(Math.PI*i/m),.5)*(Math.sin(h)+.35*Math.sin(2*h)+.15*Math.sin(3*h)); } });
  (S.c||[]).forEach(([f,g,k,a,b])=>{ for(let j=0;j<k;j++){ const z=(a+(b-a)*(j+r()*.9)/k)*n|0, F=f*(.8+.4*r()), G=g*(1+r()), L=Math.min(n-z,SR/F*7|0); for(let i=0;i<L;i++) o[z+i]+=G*Math.sin(P2*F*i/SR)*Math.exp(-i*F/SR/1.3); } });
  return snScale(o,S.p);
}
function pkWave(k){ // tiga ketukan
  const [,f,l,p]=PRK[k], n=Math.round(1.5*SR), o=new Float32Array(n), r=snRnd();
  for(let j=0;j<3;j++){ const z=j*.48*SR|0; for(let i=0;i<.46*SR;i++){ const t=i/SR, e=Math.exp(-t/l), w=2*Math.PI*f*t; o[z+i]=e*(Math.sin(w)+.5*Math.sin(2.1*w)*e+.3*Math.sin(3.3*w)*e*e)+(t<.006?(r()-.5)*.7:0); } }
  return snScale(o,p);
}
const ksSn=(()=>{ // pemutar: berhenti sendiri setelah beberapa siklus atau saat halaman ditinggalkan
  let ac, src, gn, tm, op; const opt=()=>op||(op=LS.get('pfdSuara',{on:true,vol:.8}));
  const stop=()=>{ clearInterval(tm); if(src){ try{ src.stop(); }catch(e){} src=null; } };
  return {opt,stop,set(o){ op={...opt(),...o}; LS.set('pfdSuara',op); if(gn) gn.gain.value=op.vol; if(!op.on) stop(); },
    play(w,n){ stop(); if(!opt().on) return true; try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); ac.resume(); gn=ac.createGain(); gn.gain.value=op.vol; gn.connect(ac.destination); const b=ac.createBuffer(1,w.length,SR); b.copyToChannel(w,0); src=ac.createBufferSource(); src.buffer=b; src.loop=n>1; src.connect(gn); src.start(); src.stop(ac.currentTime+w.length/SR*n); tm=setInterval(()=>{ const e=document.getElementById('ksBox'); if(!e||!e.offsetParent) stop(); },300); return true; }catch(e){ return false; } }};
})();
// Fonogram dan pemutaran; el diisi gambar gelombang dengan garis jalan
function ksPlay(el,md,c,T){
  const w=md==='pk'?pkWave(c):snWave(c,T), n=md==='pk'?1:4, ok=ksSn.play(w,n);
  el.innerHTML=`<div class="ks-fo"><canvas width="640" height="96" aria-hidden="true"></canvas><i class="ks-ph" style="animation-duration:${w.length/SR}s;animation-iteration-count:${n}"></i></div>${md==='pk'?'':'<div class="ks-fl" aria-hidden="true"><span>Inspirasi</span><span>Ekspirasi</span></div>'}${ok?'':'<p class="mini-note">Perangkat ini tidak dapat memutar suara; lihat gambar gelombangnya.</p>'}`;
  const cv=el.querySelector('canvas'), x=cv.getContext('2d'), s=w.length/cv.width; x.strokeStyle=getComputedStyle(cv).color; x.lineWidth=1.2; x.beginPath();
  for(let i=0;i<cv.width;i++){ let m=0; for(let j=i*s|0;j<(i+1)*s;j+=4) m=Math.max(m,Math.abs(w[j]||0)); const h=Math.max(.7,m*46); x.moveTo(i+.5,48-h); x.lineTo(i+.5,48+h); } x.stroke();
}
let usg; // diisi blok tutorial USG toraks: {PAT, draw}
function ksUsg(cv,k,z,lab){ const id=cv._id=(cv._id||0)+1, t0=performance.now(), rm=matchMedia('(prefers-reduced-motion: reduce)').matches; let l=-99; const f=now=>{ if(cv._id!==id||!cv.isConnected||!cv.offsetParent) return; if(now-l>=45){ l=now; usg.draw(cv,k,z,1+(now-t0)/1000,lab); } if(!rm) requestAnimationFrame(f); }; requestAnimationFrame(f); }
const KS_MD=[['au','Auskultasi'],['pk','Perkusi'],['us','USG toraks']], KS_UZ=['r1','r4','l1','l4'];
let ksMd='au';
const ksAt=f=>{ for(let j=Math.min(ks.i,ks.k.st.length-1);j>=0;j--) if(ks.k.st[j][f]) return ks.k.st[j][f]; return ks.k[f]; }; // temuan dapat berubah mulai langkah tertentu
function ksFind(i,md){ // temuan di titik i: [kode, teks, tidak normal]
  const z=KS_PT[i][0], s=z[0], dz=ks.k.dz, h=x=>dz.includes(x), e=ksAt('ex')[i], U=ksAt('us'), P=ksAt('pk');
  const u=U?U[i]:h('ptx:'+s)?'ptx':h('ef:'+s)&&z[1]==='b'?'ef':h('kon:'+z)?'kon':h('hem:'+z)||h('bil')?'b':'n';
  if(md==='us') return [u,`${usg.PAT[u].n}. ${usg.PAT[u].x}`,u!=='n'];
  if(md==='pk'){ const c=P?P[i]:u==='ptx'?'h':/^(ef|emp|kon)$/.test(u)?'d':'s'; return [c,PRK[c][0],c!=='s']; }
  return e?[e[1],e[0],true]:['v','Vesikuler normal',false];
}
function ksMark(){ document.querySelectorAll('#ksFig .uz').forEach((g,i)=>{ const on=i===ks.pt, sn=!!ks.ex[ksMd+i]; g.classList.toggle('on',on); g.classList.toggle('sn',sn); g.classList.toggle('ab',sn&&ksFind(i,ksMd)[2]); g.setAttribute('aria-pressed',on); }); }
function ksExam(i){
  const [c,t]=ksFind(i,ksMd), o=hubEl('ksOut'); ks.pt=i; ks.ex[ksMd+i]=1; ksMark(); hubEl('ksEx').innerHTML=`<b>${KS_PT[i][1]}:</b> ${t}`;
  if(ksMd==='us'){ ksSn.stop(); o.innerHTML='<canvas class="ks-us" width="320" height="260" role="img" aria-label="Simulasi citra USG toraks"></canvas>'; ksUsg(o.firstChild,c,KS_UZ[i],true); }
  else { ksPlay(o,ksMd,c,Math.max(1.7,Math.min(4,60/ksVital(ks.k,Math.min(ks.i,ks.k.st.length-1),null)[1]))); ksMon.sync(); }
  if(innerWidth<960) ksTo(o);
}
function ksTo(e,top){ // menggulir isi alat saja; scrollIntoView ikut menggeser kepala alat di ponsel
  const b=e.closest('.tm-body'), r=e.getBoundingClientRect(), B=b.getBoundingClientRect(), m=document.querySelector('.ks-mon'), st=getComputedStyle(m).position==='sticky'?m.offsetHeight:0;
  const d=top?r.top-B.top-st-10:Math.max(0,r.bottom-B.bottom+12); if(d) b.scrollBy({top:d,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function ksMode(m,go){
  ksMd=m; ks.pt=-1; ksSn.stop(); hubEl('ksOut').innerHTML=''; hubEl('ksAu').hidden=m==='us'; ksMark();
  document.querySelectorAll('#ksMd button').forEach(b=>{ const on=b.dataset.m===m; b.classList.toggle('selected',on); b.setAttribute('aria-pressed',on); });
  hubEl('ksEx').textContent={au:'Klik titik di dada untuk mendengar suara napas.',pk:'Klik titik di dada untuk mendengar bunyi perkusi.',us:'Klik titik di dada untuk melihat citra USG.'}[m];
  if(go) ksTo(document.querySelector('.ks-fg'),1);
}
const ksAudio=()=>{ const o=ksSn.opt(); return `<div class="ks-au" id="ksAu"><button type="button" class="mini-btn" aria-pressed="${o.on}" onclick="ksSn.set({on:!ksSn.opt().on});this.setAttribute('aria-pressed',ksSn.opt().on);this.textContent='Suara: '+(ksSn.opt().on?'nyala':'mati')">Suara: ${o.on?'nyala':'mati'}</button><label>Volume <input type="range" min="0" max="1" step="0.05" value="${o.vol}" oninput="ksSn.set({vol:+this.value})"></label></div>`; };
// ---------- Uji cepat: suara napas dan USG emergensi ----------
let dr=null; // {md, q:[kode], i, ok, o:[pilihan], a:jawaban}
const DR={au:['Uji suara napas','Suara apa yang Anda dengar?',['v','m','r','rh','b','a','sq','0'],c=>SNP[c]],us:['Uji USG emergensi','Pola apa yang tampak?',['n','ptx','lp','pul','b','kon','ef','emp'],c=>usg.PAT[c]]};
function ksDrill(md){ ks=ksPak=null; dr={md,q:acak(DR[md][2]),i:-1,ok:0}; drNext(); }
function drNext(){ if(++dr.i>=dr.q.length) return drEnd(); const c=dr.q[dr.i]; dr.a=null; dr.o=acak([c,...acak(DR[dr.md][2].filter(x=>x!==c)).slice(0,3)]); drShow(); drPlay(); hubEl('drQ').focus({preventScroll:true}); }
function drPlay(){ const c=dr.q[dr.i], o=hubEl('drOut'); if(dr.md==='us') ksUsg(o.firstChild,c,'r1',dr.a!=null); else { ksPlay(o,'au',c,2.8); o.classList.toggle('hid',dr.a==null); } } // gelombang disembunyikan sebelum dijawab agar dinilai dengan pendengaran
function drShow(){
  const [t,q,,F]=DR[dr.md], c=dr.q[dr.i], done=dr.a!=null, us=dr.md==='us';
  hubEl('ksBox').innerHTML=`<button type="button" class="algo-prev" onclick="ksMenu()">‹ Semua kasus</button><div class="dr-g"><div class="pathway-block"><div class="ks-sh"><p class="algo-stepnum">${t} · soal ${dr.i+1} dari ${dr.q.length} · benar ${dr.ok}</p></div><div id="drOut">${us?'<canvas class="ks-us" width="320" height="260" role="img" aria-label="Simulasi citra USG toraks"></canvas>':''}</div>${us?'':`<button type="button" class="btn-primary dr-p" onclick="drPlay()">Putar suara lagi</button>${ksAudio()}<p class="mini-note">Bila tidak terdengar, naikkan volume dan matikan mode senyap ponsel. Penyuara telinga membantu.</p>`}</div>
  <div class="pathway-block"><h4 id="drQ" tabindex="-1">${q}</h4><div class="ks-opts">${dr.o.map((x,n)=>`<button type="button" class="ks-opt${done?x===c?' ok':x===dr.a?' no':'':''}"${done?' disabled':''} onclick="drPick('${x}')"><i aria-hidden="true">${'ABCD'[n]}</i><span>${F(x).n}${done&&(x===c||x===dr.a)?`<small>${F(x).x}</small>`:''}</span></button>`).join('')}</div>${done?`<p class="ks-fx ${dr.a===c?'ok':'no'}" role="status">${dr.a===c?'Benar.':`Belum tepat. Jawabannya: ${F(c).n}.`}</p><button type="button" class="btn-primary" id="drNx" onclick="drNext()">${dr.i+1<dr.q.length?'Soal berikutnya':'Lihat hasil'}</button>`:''}</div></div>`;
}
function drPick(x){ if(dr.a!=null) return; dr.a=x; if(x===dr.q[dr.i]) dr.ok++; drShow(); drPlay(); hubEl('drNx').focus({preventScroll:true}); }
function drEnd(){
  const {md,ok,q}=dr, b=LS.get('pfdDrill',{}); ksSn.stop(); if(!(b[md]>=ok)){ b[md]=ok; LS.set('pfdDrill',b); }
  hubEl('ksBox').innerHTML=`<button type="button" class="algo-prev" onclick="ksMenu()">‹ Semua kasus</button><div class="score-total" id="drEnd" tabindex="-1"><b>${ok} dari ${q.length} benar</b>${ok>=7?'Sangat baik.':ok>=5?'Cukup baik; ulangi yang masih tertukar.':'Dengarkan atau lihat kembali contohnya, lalu ulangi.'}</div><div class="pathway-block"><h4>Rangkuman</h4><ul>${DR[md][2].map(c=>`<li><b>${DR[md][3](c).n}:</b> ${DR[md][3](c).x}</li>`).join('')}</ul></div><div class="calc-actions"><button type="button" class="btn-primary" onclick="ksDrill('${md}')">Ulangi</button><button type="button" class="mini-btn" onclick="ksDrill('${md==='us'?'au':'us'}')">${md==='us'?'Uji suara napas':'Uji USG emergensi'}</button><button type="button" class="mini-btn" onclick="${md==='us'?"runTool('usgTut')":'ksMenu()'}">${md==='us'?'Buka Tutorial USG Toraks':'Pilih kasus'}</button></div>`;
  hubEl('drEnd').focus();
}
const KS_VT=[['Nadi','/menit','hr'],['SpO2','%','sp'],['Frekuensi napas','/menit','rr'],['Tekanan darah','mmHg','bp'],['Suhu','°C','tp']];
// Salah langkah pada kasus akut memperburuk tanda vital sementara; langkah terbaik memakai nilai langkah berikutnya
function ksVital(k,i,pts){
  const at=j=>k.v[Math.min(j,k.v.length-1)], v=at(i);
  if(pts===2) return at(i+1);
  return pts===0&&k.ac?[v[0]+12,v[1]+4,Math.max(70,v[2]-4),v[3]-(v[3]>90?10:4),v[4]-4,v[5]]:v;
}
const ksState=v=>v[2]<88||v[3]<90||v[0]>=130||v[1]>30?['Kritis','crit']:v[2]<92||v[3]<100||v[0]>110||v[1]>24||v[5]>=38.3?['Waspada','warn']:['Stabil','ok'];
const ksMon=(()=>{
  const W=640,H=210,g=(x,m,w)=>Math.exp(-(((x-m)/w)**2)), rm=matchMedia('(prefers-reduced-motion: reduce)');
  const ecg=p=>.13*g(p,.18,.03)-.13*g(p,.262,.01)+g(p,.285,.013)-.27*g(p,.312,.012)+.27*g(p,.52,.05), ple=p=>g(p,.28,.1)+.38*g(p,.52,.12);
  let cv,c,cur,to,x,last,raf=0,hb,br,Y,pause=false;
  const step=(dt,draw)=>{ // dt detik; 110 piksel per detik
    cur=cur.map((a,i)=>a+(to[i]-a)*Math.min(1,dt*1.6)); hb=(hb+dt*cur[0]/60)%1; br=(br+dt*cur[1]/60)%1;
    const nx=x+dt*110, y=[62-46*ecg(hb),132-34*ple((hb+.72)%1)*Math.min(1,cur[2]/92),182-18*Math.sin(br*6.283)];
    if(draw&&Y){ c.fillStyle='#0b1622'; c.fillRect(x+1,0,nx-x+22,H); ['#6ee7b7','#2dd4bf','#fbbf24'].forEach((s,i)=>{ c.strokeStyle=s; c.lineWidth=2.2; c.beginPath(); c.moveTo(x,Y[i]); c.lineTo(nx,y[i]); c.stroke(); }); }
    x=nx; Y=y; if(x>=W){ x=0; c.fillStyle='#0b1622'; c.fillRect(0,0,22,H); }
  };
  const nums=()=>{ const q=i=>Math.round(cur[i]), d={hr:q(0),sp:q(2),rr:q(1),bp:q(3)+'/'+q(4),tp:cur[5].toFixed(1).replace('.',',')}; for(const k in d){ const e=document.querySelector(`#ksVit [data-v=${k}]`); if(e&&e.textContent!==String(d[k])) e.textContent=d[k]; } const s=ksState(cur), e=hubEl('ksSt'); if(e&&e.className!=='ks-st '+s[1]){ e.className='ks-st '+s[1]; e.textContent=s[0]; } };
  const lung=()=>{ const l=hubEl('ksLung'), b=Math.sin(br*6.283); if(l) l.style.transform=`scale(${1+.014*b},${1+.034*b})`; };
  const still=()=>{ cur=[...to]; x=0; Y=null; c.fillStyle='#0b1622'; c.fillRect(0,0,W,H); while(x<W-4) step(.02,true); nums(); };
  const loop=t=>{ raf=0; if(!cv.isConnected||!cv.offsetParent) return; if(pause) return; const dt=Math.min(.1,last?(t-last)/1000:.016); last=t; for(let a=dt;a>0;a-=.012) step(Math.min(a,.012),true); nums(); lung(); raf=requestAnimationFrame(loop); };
  const run=()=>{ last=0; if(rm.matches||pause) still(); else if(!raf) raf=requestAnimationFrame(loop); };
  return {start(v){ cv=hubEl('ksMon'); c=cv.getContext('2d'); cur=[...v]; to=[...v]; x=0; hb=br=0; Y=null; pause=false; c.fillStyle='#0b1622'; c.fillRect(0,0,W,H); run(); },
    set(v){ to=[...v]; run(); }, sync(){ br=.75; }, // .75 = awal inspirasi, agar gerak dada seiring suara
    toggle(b){ pause=!pause; b.textContent=pause?'Putar':'Jeda'; b.setAttribute('aria-pressed',pause); run(); }};
})();
function ksOpen(id){
  const k=KASUS.find(x=>x.id===id);
  dr=null; ks={k,i:0,ans:[],ex:{},pt:-1,ord:k.st.map(s=>acak(s.opts.map((_,i)=>i)))};
  hubEl('ksBox').innerHTML=`<button type="button" class="algo-prev" onclick="ksMenu()">‹ Semua kasus</button>${ksPak?`<p class="ks-pk"><b>Paket acak:</b> kasus ${ksPak.n+1} dari ${ksPak.ids.length}${ksPak.m?`, skor sementara ${ksPak.p} dari ${ksPak.m}`:''}</p>`:''}<div class="ks-play" data-dv="${KS_DV[k.kat]}">
  <aside class="ks-scene" aria-label="Pasien simulasi">
    <div class="ks-mon"><div class="ks-mh"><b>Monitor pasien</b><span id="ksSt" class="ks-st"></span><button type="button" onclick="ksMon.toggle(this)" aria-pressed="false">Jeda</button></div><canvas id="ksMon" width="640" height="210" role="img" aria-label="Simulasi gelombang EKG, pletismografi, dan napas"></canvas>
      <div class="ks-vit" id="ksVit">${KS_VT.map(([n,u,k])=>`<div class="kv-${k}"><span>${n}</span><b data-v="${k}"></b><small>${u}</small></div>`).join('')}</div></div>
    <figure class="plate-card ks-fg"><figcaption><b>Periksa pasien</b><span id="ksDzT"></span></figcaption><div class="seg-group" id="ksMd" role="group" aria-label="Cara pemeriksaan">${KS_MD.map(([m,n])=>`<button type="button" class="seg-btn" data-m="${m}" onclick="ksMode('${m}')">${n}</button>`).join('')}</div>
      <div class="ks-fb"><svg id="ksFig" viewBox="20 30 280 226" role="group" aria-label="Pilih titik pemeriksaan di dada"><path d="M126,34 C126,56 120,66 96,74 C62,84 44,96 40,132 L34,292 H286 L280,132 C276,96 258,84 224,74 C200,66 194,56 194,34 Z" fill="var(--skin)" stroke="var(--skin-d)" stroke-width="2"/>
      <g id="ksLung"><path class="us-lg rt" d="M140,104 C112,92 84,112 72,150 C62,186 58,220 60,250 C90,236 118,232 142,240 C146,200 146,140 140,104Z"/><path class="us-lg lt" d="M180,104 C208,92 236,112 248,150 C258,186 262,220 260,250 C236,238 214,234 194,240 C184,226 182,208 190,194 C180,170 178,140 180,104Z"/><g class="kz-br">${KS_BRO}</g><g id="ksDz"></g></g>
      ${KS_PT.map(([z,n,x,y],i)=>`<g class="uz" data-z="${z}" role="button" tabindex="0" aria-pressed="false" aria-label="${n}" onclick="ksExam(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();ksExam(${i})}"><circle class="uh" cx="${x}" cy="${y}" r="24"/><circle class="ud" cx="${x}" cy="${y}" r="13"/><path class="ks-ste" d="M${x-5},${y-6}v4a4,4 0 0 0 8,0v-4M${x-1},${y+2}v2a3,3 0 0 0 6,0v-2"/></g>`).join('')}</svg>
      <div><p id="ksEx" class="ks-ex" aria-live="polite"></p><div id="ksOut"></div>${ksAudio()}</div></div></figure>
  </aside><div class="ks-main" id="ksStep"></div></div>`;
  ksMon.start(k.v[0]); ksMode('au'); ksShow();
}
function ksShow(){
  const {k,i,ans,ord}=ks, s=k.st[i], done=ans.length>i, pts=done?s.opts[ans[i]][1]:null, v=ksVital(k,i,pts), see=i>=k.ds&&(done||!s.m); // langkah USG: kelainan baru ditampilkan setelah dijawab
  if(!done&&(s.us||s.ex)){ ks.ex={}; ksMode(ksMd); } if(!done&&s.m) ksMode(s.m);
  ksMon.set(v); hubEl('ksDz').innerHTML=see?k.dz.map(ksDz).join(''):''; hubEl('ksDzT').textContent=see?'Kelainan ditampilkan':'Kelainan belum diketahui';
  hubEl('ksLung').classList.toggle('pxr',see&&k.dz.includes('ptx:k')); hubEl('ksLung').classList.toggle('pxl',see&&k.dz.includes('ptx:i')); hubEl('ksLung').classList.toggle('nobr',see&&k.dz.some(z=>/^(obs|emb)/.test(z)));
  hubEl('ksStep').innerHTML=`<div class="pathway-block"><h4>${k.t}</h4><p>${k.intro}</p>${k.st.slice(0,i+1).filter(x=>x.info).map(x=>`<p class="ks-info">${x.info}</p>`).join('')}</div>
  <div class="pathway-block"><div class="ks-sh"><p class="algo-stepnum">Langkah ${i+1} dari ${k.st.length} · skor ${ksPts()}</p><ol class="ks-dots" aria-hidden="true">${k.st.map((q,j)=>`<li class="${j<ans.length?['no','mid','ok'][q.opts[ans[j]][1]]:j===i?'now':''}"></li>`).join('')}</ol></div><h4 id="ksQ" tabindex="-1">${s.q}</h4>${s.m&&!done?`<button type="button" class="mini-btn" onclick="ksMode('us',1)">Periksa dengan USG toraks</button>`:''}<div class="ks-opts">${ord[i].map((j,n)=>{const o=s.opts[j], cls=!done?'':o[1]===2?' ok':ans[i]===j?(o[1]?' mid':' no'):''; return `<button type="button" class="ks-opt${cls}"${done?' disabled':''} onclick="ksPick(${j})"><i aria-hidden="true">${'ABCD'[n]}</i><span>${o[0]}${done?`<small>${o[1]===2?'Langkah terbaik. ':ans[i]===j?(o[1]?'Dapat diterima, bukan yang terbaik. ':'Kurang tepat. '):''}${o[2]}</small>`:''}</span></button>`;}).join('')}</div>${done?`${k.ac&&pts!==1?`<p class="ks-fx ${pts?'ok':'no'}">${pts?'Kondisi pasien mengikuti langkah terbaik; lihat monitor.':'Kondisi pasien memburuk sementara; lihat monitor.'}</p>`:''}<button type="button" class="btn-primary" id="ksNext" onclick="ksNext()">${i+1<k.st.length?'Langkah berikutnya':'Lihat hasil'}</button>`:''}</div><p class="ks-sr" role="status">${done?`${s.opts[ans[i]][1]} poin. ${s.opts[ans[i]][2]}`:''}</p>`;
  hubEl('ksStep').insertAdjacentHTML('beforeend',singkatanHtml(hubEl('ksStep').textContent)); // hanya teks yang sudah tampil, agar diagnosis tidak bocor
  hubEl(done?'ksNext':'ksQ').focus({preventScroll:done||i===0});
}
function ksPick(j){ if(ks.ans.length===ks.i){ ks.ans.push(j); ksShow(); } }
function ksNext(){
  if(++ks.i<ks.k.st.length) return ksShow();
  const {k,ans}=ks, p=ksPts(), m=ksMax(k), b=ksBest(); if(!(b[k.id]>=p)){ b[k.id]=p; LS.set('pfdKasus',b); }
  ksMon.set(k.v[k.v.length-1]); ksSn.stop(); if(ksPak){ ksPak.p+=p; ksPak.m+=m; } const pn=ksPak&&ksPak.n+1<ksPak.ids.length;
  hubEl('ksStep').innerHTML=`<div class="score-total" id="ksEnd" tabindex="-1"><b>Skor ${p} dari ${m}</b>${p/m>=.8?'Sangat baik.':p/m>=.6?'Cukup baik; tinjau langkah yang terlewat.':'Perlu diulang; baca kembali materi terkait.'}</div><div class="pathway-block"><h4>Ringkasan langkah</h4><ol>${k.st.map((s,i)=>`<li>${s.q}<br><b>${s.opts[ans[i]][1]}/2</b>: ${s.opts[ans[i]][0]}${s.opts[ans[i]][1]<2?`<br>Langkah terbaik: ${s.opts.find(o=>o[1]===2)[0]}`:''}</li>`).join('')}</ol><p><b>Pesan utama:</b> ${k.pearl}</p></div>${ksPak?`<div class="${pn?'formula-box':'score-total'}" id="ksPkT"><b>Skor paket ${ksPak.p} dari ${ksPak.m}</b> ${pn?`Kasus ${ksPak.n+1} dari ${ksPak.ids.length} selesai.`:'Paket selesai.'}</div>`:''}<div class="calc-actions">${ksPak?`<button type="button" class="btn-primary" onclick="${pn?'ksPackNext()':'ksPack()'}">${pn?'Kasus berikutnya dalam paket':'Paket acak baru'}</button>`:`<button type="button" class="btn-primary" onclick="ksRandom()">Kasus acak berikutnya</button><button type="button" class="mini-btn" onclick="ksOpen('${k.id}')">Ulangi kasus</button>`}<button type="button" class="mini-btn" onclick="ksMenu()">Pilih kasus lain</button><button type="button" class="mini-btn" onclick="runTool('${k.tool}')">Buka ${TOOLS[k.tool].label}</button></div>`;
  hubEl('ksEnd').focus();
}

// ---------- Daftar singkatan: setiap alat mendefinisikan singkatan yang dipakainya sebelum isi ----------
// pola: padanan Indonesia (istilah Inggris, SINGKATAN)
const SINGKATAN=PFD_DATA["singkatan"];
function singkatanHtml(text){
  const a=Object.entries(SINGKATAN).filter(([k])=>new RegExp(`(^|[^A-Za-z0-9])${k.replace(/[/+]/g,'\\$&')}(?![A-Za-z0-9])`).test(text));
  return a.length?`<details class="sg-box"><summary>Singkatan di halaman ini (${a.length})</summary><ul>${a.map(([k,[id,en]])=>`<li>${id}${en?` (<i>${en}</i>, ${k})`:` (${k})`}</li>`).join('')}</ul></details>`:'';
}

// legacy entries replaced by the new engine, so search and favourites point to one tool
const CALC_REPLACES={bsi:'bronkiektasis',wells:'pe',geneva:'pe',light:'pleura',rox:'gagalNapas',aagrad:'abg',spo2fio2:'gagalNapas',news2:'sepsis',news2s2:'sepsis',dic:'sepsis',gold:'ppok',stopbang:'stopBang',tbguide:'tbInt',tbDose:'tbInt',tbHiv:'tbInt',tbRenal:'tbInt',tbMono:'tbInt',tbEval:'tbInt',tbSteroid:'tbInt',tbMeningitis:'tbInt',tbDili:'tbInt',capGuide:'psiport',capDur:'psiport',oncEmergency:'tnm',ards:'gagalNapas',berlin:'gagalNapas',pfArds:'gagalNapas',hfnc:'gagalNapas',niv:'gagalNapas',hacor:'gagalNapas',efusi:'pleura',pleuralInf:'pleura',pneumotoraks:'ptx',icdNoExpansion:'ptx',peCat:'pe',wellsPe:'pe',o2therapy:'gagalNapas',fio2adjust:'gagalNapas',o2calc:'gagalNapas',aaGrad:'abg',ariscat:'periop',preopLung:'periop',guptaresp:'periop',guptapneu:'periop',asthmaSev:'asma',asthmaPeak:'asma',peakflow:'asma',copdExac:'ppok',cat:'ppok',goldAbe:'ppok',curb65:'psiport',hap:'psiport',piro:'psiport',pcv:'psiport',tpt:'tbInt',tbRoEso:'tbInt',meds:'sepsis',sofa2:'sepsis',cxrAlgo:'cxrRead',ppokWork:'pakerja',ppakPrev:'pakerja'};
const KW=PFD_DATA["alat"].KW;
{
  // register new calculators in the existing tool list
  Object.entries(CALCS).forEach(([id,c])=>{ TOOLS[id]={label:c.title,sub:c.sub,action:`openCalc('${id}')`,kw:c.kw,isNew:1}; });
  Object.entries(CALC_REPLACES).forEach(([old,id])=>{ if(old===id) return; CATEGORIES.forEach(cat=>{ const i=cat.items.indexOf(old); if(i>=0){ if(cat.items.includes(id)) cat.items.splice(i,1); else cat.items[i]=id; } }); delete TOOLS[old]; });
  Object.entries(KW).forEach(([id,k])=>{ if(TOOLS[id]) TOOLS[id].kw=k; });
  // favourites saved under replaced ids follow the new tool
  try{ const f=JSON.parse(localStorage.getItem('pfdFavorites')||'[]'); const g=[...new Set(f.map(x=>CALC_REPLACES[x]||x))]; if(g.join()!==f.join()) localStorage.setItem('pfdFavorites',JSON.stringify(g)); }catch(e){}
}
const norm=s=>(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function toolRank(id,q){
  const t=TOOLS[id]; if(!t) return 0; if(!q) return 1;
  const hay=norm(`${t.label} ${t.sub} ${t.kw||''}`), cq=q.replace(/ /g,''), lab=norm(t.label);
  if(norm(t.kw||'').split(' ').includes(cq)||lab.replace(/ /g,'').startsWith(cq)) return 4;
  if(lab.startsWith(q)) return 3;
  if(q.split(' ').every(w=>hay.includes(w))) return 2;
  if(cq.length>=2&&hay.replace(/ /g,'').includes(cq)) return 1;
  return 0;
}
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
function runTool(id){
  LS.set('pfdRecent',[id,...LS.get('pfdRecent',[]).filter(x=>x!==id)].slice(0,6));
  const u=LS.get('pfdUse',{}); u[id]=(u[id]||0)+1; LS.set('pfdUse',u);
  const r=LS.get('pfdRecent',[]).filter(x=>x!==id); r.unshift(id); LS.set('pfdRecent',r.slice(0,8));
  document.body.dataset.tool=id;
  const t=TOOLS[id], m=t&&/^(\w+)\('([^']*)'\)$/.exec(t.action); if(m&&typeof window[m[1]]==='function') window[m[1]](m[2]);
  renderDir();
}
// ---------- directory (left panel) ----------
function renderDir(){}
// ---------- calculator form (middle) and result (right) ----------
let calcId=null, calcV={}, calcUnits={}, cxr={};
function fieldHtml(f){
  if(f.type==='h') return `<p class="section-label">${f.label}</p>`;
  const hint=f.hint?`<span class="field-hint">${f.hint}</span>`:'';
  if(f.type==='bool') return `<label class="cx-bool"><input type="checkbox" id="cf_${f.id}" data-f="${f.id}"><span>${f.label}</span>${f.pts?`<em>+${fmt(f.pts)}</em>`:''}</label>${hint}`;
  if(f.type==='seg') return `<div class="field"><span class="cx-lbl">${f.label}</span><div class="seg-group" role="group" aria-label="${f.label}">${f.opts.map(o=>`<button type="button" class="seg-btn" data-f="${f.id}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>${hint}</div>`;
  const unit=f.units?`<select class="cx-unit" data-u="${f.id}" aria-label="Satuan ${f.label}">${f.units.map((u,i)=>`<option value="${i}">${u.u}</option>`).join('')}</select>`:(f.unit?`<span class="cx-u">${f.unit}</span>`:'');
  return `<div class="field"><label for="cf_${f.id}">${f.label}</label><div class="cx-num"><input type="number" inputmode="decimal" step="any" id="cf_${f.id}" data-f="${f.id}">${unit}</div>${hint}<span class="cx-conv" id="cv_${f.id}"></span><span class="cx-err" id="ce_${f.id}" role="alert"></span></div>`;
}
function readCalc(){
  const c=CALCS[calcId], v={};
  c.fields.forEach(f=>{
    if(!f.id) return;
    if(f.type==='bool') v[f.id]=document.getElementById('cf_'+f.id).checked;
    else if(f.type==='seg') v[f.id]=calcV[f.id]??null;
    else { const raw=document.getElementById('cf_'+f.id).value, x=raw===''?NaN:parseFloat(raw.replace(',','.')), ui=calcUnits[f.id]||0;
      const base=f.units?f.units[ui].f(x):x; v[f.id]=base;
      const cv=document.getElementById('cv_'+f.id), err=document.getElementById('ce_'+f.id);
      if(cv){ const u0=f.units&&f.units[0], shown=u0?(base-u0.f(0))/(u0.f(1)-u0.f(0)):NaN; cv.textContent=f.units&&ui>0&&Number.isFinite(base)?`= ${fmt(shown,2)} ${u0.u}`:''; }
      if(err) err.textContent=Number.isFinite(x)&&x<0?'Nilai tidak boleh negatif.':(f.min!=null&&Number.isFinite(base)&&(base<f.min||base>f.max))?`Di luar rentang ${f.min*100}–${f.max*100}%; periksa satuan.`:''; }
  });
  return v;
}
function saveCalc(){ const c=CALCS[calcId], st={}; c.fields.forEach(f=>{ if(!f.id) return; if(f.type==='bool') st[f.id]=document.getElementById('cf_'+f.id).checked; else if(f.type==='seg') st[f.id]=calcV[f.id]; else st[f.id]=[document.getElementById('cf_'+f.id).value,calcUnits[f.id]||0]; }); LS.set('pfdCalc:'+calcId,st); }
function loadCalc(st){
  const c=CALCS[calcId]; calcV={}; calcUnits={};
  c.fields.forEach(f=>{ if(!f.id) return; const x=st?.[f.id];
    if(f.type==='bool') document.getElementById('cf_'+f.id).checked=!!x;
    else if(f.type==='seg'){ calcV[f.id]=x??('def' in f?f.def:f.opts[0][0]); }
    else { const val=Array.isArray(x)?x[0]:x, ui=Array.isArray(x)?x[1]:0; document.getElementById('cf_'+f.id).value=val??''; calcUnits[f.id]=ui||0; const s=document.querySelector(`[data-u="${f.id}"]`); if(s) s.value=String(ui||0); } });
  document.querySelectorAll('#calcForm .seg-btn').forEach(b=>b.classList.toggle('selected',calcV[b.dataset.f]===b.dataset.v));
}
function openCalc(id){
  const c=CALCS[id]; if(!c) return; calcId=id; document.body.dataset.tool=id;
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-calc').classList.add('active');
  document.getElementById('headerTitle').textContent=c.title; document.getElementById('headerSub').textContent=c.sub;
  document.getElementById('backBtn').classList.add('show');
  document.getElementById('calcHead').innerHTML=`<h2>${c.title}</h2><p>${c.sub}</p>`;
  document.getElementById('calcForm').innerHTML=c.fields.map(fieldHtml).join('');
  document.getElementById('calcCase').textContent=''; document.getElementById('calcFlow').innerHTML=flowHtml(id,'calc');
  loadCalc(LS.get('pfdCalc:'+id,null)); calcUpdate(); renderDir(); window.scrollTo(0,0);
}
function calcUpdate(){
  const c=CALCS[calcId]; if(!c) return; const v=readCalc(); let r=null;
  try{ r=c.compute(v); }catch(e){ console.error(e); }
  const box=document.getElementById('wsRes'), bar=document.getElementById('calcBar');
  const refs=`<details class="rs-sec" open><summary>Referensi &amp; batasan rumus</summary><h5>Pitfall</h5><ul>${c.pitfalls.map(x=>`<li>${x}</li>`).join('')}</ul><h5>Rujukan</h5><ol class="rs-refs">${c.refs.map(x=>`<li>${x}</li>`).join('')}</ol></details>`;
  if(!r){ box.innerHTML=`<div class="rs-empty"><b>Belum ada hasil</b><p>Isi parameter di panel tengah, atau tekan <em>Contoh kasus</em> untuk simulasi.</p></div>${cxrHtml()}${refs}`; bar.innerHTML='<span>Isi parameter untuk melihat hasil</span>'; bindCxr(); return; }
  const step=s=>`<li class="tr-${s.k}"><b>${s.t}</b>${s.d?`<span>${s.d}</span>`:''}</li>`;
  const tr=r.tree, act=tr.branches.find(b=>b.on);
  box.innerHTML=`<div class="rs-main lv-${r.level}"><div class="rs-top"><span class="rs-chip">${LVL[r.level]}</span><span class="rs-name">${c.title}</span></div><div class="rs-score"><b>${r.score}</b><span>${r.unit}</span></div><p class="rs-label">${r.label}</p>${r.note?`<p class="rs-note">${r.note}</p>`:''}</div>`+
    (r.met.length?`<div class="rs-sec"><h5>Kriteria terpenuhi</h5><ul class="rs-met">${r.met.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'')+
    (r.warn.length?`<div class="rs-warn" role="note">${r.warn.map(x=>`<p>${x}</p>`).join('')}</div>`:'')+
    `<div class="rs-sec"><h5>Alur tata laksana</h5><ol class="tree">${tr.pre.map(step).join('')}<li class="tr-fork"><b>Cabang sesuai hasil</b><ol class="br">${tr.branches.map(b=>`<li class="${b.on?'on':''}"><span class="br-k">${b.k}${b.on?' · hasil ini':''}</span>${b.on?`<ol class="br-steps">${b.steps.map(step).join('')}</ol>`:''}</li>`).join('')}</ol></li>${tr.post.map(step).join('')}</ol></div>`+
    `<button type="button" class="btn-primary rs-copy" id="rsCopy">Salin ringkasan klinis</button><span class="rs-copied" id="rsCopied" role="status"></span>`+cxrHtml()+refs;
  bar.innerHTML=`<span class="cb-chip lv-${r.level}">${LVL[r.level]}</span><b>${r.score} ${r.unit}</b><span>${r.label}</span><a href="#wsRes">Lihat hasil</a>`;
  bindCxr();
  document.getElementById('rsCopy').addEventListener('click',()=>copySummary(c,v,r,act));
  saveCalc();
}
function cxrHtml(){
  const n=Object.keys(cxr).filter(k=>cxr[k]&&k!=='kesan').length;
  return `<details class="rs-sec cxr"${n||cxr.kesan?' open':''}><summary>Checklist foto toraks${n?` (${n} temuan)`:' (opsional)'}</summary>`+CXR_ITEMS.map(g=>`<h5>${g.h}</h5><div class="cxr-g">${g.items.map(it=>`<span class="cxr-i"><label><input type="checkbox" data-cx="${it}"${cxr[it]?' checked':''}> ${it}</label>${cxr[it]?`<select data-cs="${it}" aria-label="Sisi ${it}">${['',...(g.sides||['kanan','kiri','bilateral']).filter(Boolean)].map(s=>`<option${cxr[it]===s||(cxr[it]===true&&s==='')?' selected':''} value="${s}">${s||'sisi'}</option>`).join('')}</select>`:''}</span>`).join('')}</div>`).join('')+
    `<label class="cxr-k" for="cxrKesan">Kesan</label><textarea id="cxrKesan" rows="2">${(cxr.kesan||'').replace(/</g,'&lt;')}</textarea><button type="button" class="mini-btn" id="cxrReset">Kosongkan checklist</button> <button type="button" class="mini-btn" onclick="openCustom('cxrRead')">Pembacaan foto toraks lengkap + laporan</button></details>`;
}
function bindCxr(){
  document.querySelectorAll('[data-cx]').forEach(el=>el.addEventListener('change',()=>{ if(el.checked) cxr[el.dataset.cx]=true; else delete cxr[el.dataset.cx]; calcUpdate(); }));
  document.querySelectorAll('[data-cs]').forEach(el=>el.addEventListener('change',()=>{ cxr[el.dataset.cs]=el.value||true; }));
  const k=document.getElementById('cxrKesan'); if(k) k.addEventListener('input',()=>{ cxr.kesan=k.value; });
  const rs=document.getElementById('cxrReset'); if(rs) rs.addEventListener('click',()=>{ cxr={}; calcUpdate(); });
}
function copySummary(c,v,r,act){
  const inputs=c.fields.filter(f=>f.id).map(f=>{ const x=v[f.id];
    if(f.type==='bool') return x?`- ${f.label}: ya`:null;
    if(f.type==='seg') return x!=null?`- ${f.label}: ${(f.opts.find(o=>o[0]===x)||[,''])[1]}`:null;
    if(!Number.isFinite(x)) return null; const raw=document.getElementById('cf_'+f.id).value, ui=calcUnits[f.id]||0;
    return `- ${f.label}: ${raw} ${f.units?f.units[ui].u:(f.unit||'')}`.trim(); }).filter(Boolean);
  const cx=Object.keys(cxr).filter(k=>k!=='kesan'&&cxr[k]).map(k=>cxr[k]===true?k:`${k} ${cxr[k]}`);
  const d=new Date(), tgl=`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
  const txt=[`${c.title}: ${r.score} ${r.unit} (${LVL[r.level].toLowerCase()}), ${r.label}`.replace(/\s+/g,' '),`Tanggal: ${tgl}`,'',
    'Input:',...inputs,'',r.met.length?'Kriteria terpenuhi: '+r.met.join('; '):'',r.note?r.note:'',
    act?`Rencana (${act.k}): `+act.steps.map(s=>s.t+(s.d?` (${s.d})`:'')).join('; '):'',
    r.warn.length?'Peringatan: '+r.warn.join(' '):'',
    cx.length||cxr.kesan?`Foto toraks: ${cx.join(', ')||'-'}${cxr.kesan?`. Kesan: ${cxr.kesan}`:''}`:'',
    '',`Rujukan: ${c.refs[0]}`].filter((x,i,a)=>x!==''||a[i-1]!=='').join('\n').trim();
  const done=ok=>{ const s=document.getElementById('rsCopied'); if(s) s.textContent=ok?'Ringkasan tersalin.':'Tidak bisa menyalin otomatis; teks ditampilkan di bawah untuk disalin manual.'; if(!ok){ s.insertAdjacentHTML('afterend',`<textarea class="rs-fallback" rows="8">${txt.replace(/</g,'&lt;')}</textarea>`); } };
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(()=>done(true),()=>done(false)); else done(false);
}
{
  const form=document.getElementById('calcForm');
  form.addEventListener('input',e=>{ if(e.target.matches('input')) calcUpdate(); });
  form.addEventListener('change',e=>{ const u=e.target.closest('[data-u]'); if(!u) return;
    const f=CALCS[calcId].fields.find(x=>x.id===u.dataset.u), inp=document.getElementById('cf_'+f.id), old=calcUnits[f.id]||0, nu=+u.value, x=parseFloat(inp.value);
    if(Number.isFinite(x)){ const base=f.units[old].f(x), back=f.units[nu].f(1)-f.units[nu].f(0), off=f.units[nu].f(0); inp.value=+((base-off)/back).toFixed(f.units===U.fio2||f.units===U.ratio?2:2); }
    calcUnits[f.id]=nu; calcUpdate(); });
  form.addEventListener('click',e=>{ const b=e.target.closest('.seg-btn[data-f]'); if(!b) return; calcV[b.dataset.f]=b.dataset.v; document.querySelectorAll(`#calcForm .seg-btn[data-f="${b.dataset.f}"]`).forEach(x=>x.classList.toggle('selected',x===b)); calcUpdate(); });
  document.getElementById('calcReset').addEventListener('click',()=>{ loadCalc(null); document.getElementById('calcCase').textContent=''; LS.set('pfdCalc:'+calcId,null); calcUpdate(); document.getElementById('calcForm').querySelector('input,button')?.focus(); });
  document.getElementById('calcEx').addEventListener('click',()=>{ const c=CALCS[calcId]; const st={}; Object.entries(c.example).forEach(([k,x])=>{ st[k]=typeof x==='number'?[String(x),0]:Array.isArray(x)?[String(x[0]),x[1]]:x; }); loadCalc(st); document.getElementById('calcCase').textContent='Contoh kasus: '+c.exampleNote; calcUpdate(); });
}

// ================= TAMPILAN BERSAMA: ikon, kartu pilihan, alur penggunaan =================
const ICO={...CR_IC,
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',ekg:'<path d="M3 12h4l2-6 4 12 2.5-6H21"/>',bp:'<circle cx="8" cy="9" r="5"/><path d="M8 9l2.5-2.5M8 14v3a3 3 0 0 0 3 3h1a3 3 0 0 0 3-3v-3"/><path d="M15 6h5v8h-5z"/>',
  drop:'<path d="M12 3.5s6 6.7 6 11a6 6 0 0 1-12 0c0-4.3 6-11 6-11z"/>',blood:'<path d="M12 3.5s6 6.7 6 11a6 6 0 0 1-12 0c0-4.3 6-11 6-11z"/><path d="M9.5 14.5h5M12 12v5"/>',thermo:'<path d="M10 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',wind:'<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  brain:'<path d="M12 5a3 3 0 0 0-5.5 1.5A3.5 3.5 0 0 0 4.5 12a3.5 3.5 0 0 0 2 5.5A3 3 0 0 0 12 19zM12 5a3 3 0 0 1 5.5 1.5 3.5 3.5 0 0 1 2 5.5 3.5 3.5 0 0 1-2 5.5A3 3 0 0 1 12 19z"/>',kidney:'<path d="M9 4c-3.5 0-5 3-5 8s1.5 8 5 8c2.5 0 3-2 2-4-.8-1.5-.8-6.5 0-8 1-2 .5-4-2-4zM15 4c3.5 0 5 3 5 8s-1.5 8-5 8c-1.3 0-2-.6-2.2-1.5"/>',liver:'<path d="M3 9c4-3 11-4 18-2 0 6-5 9-9 9-1 2-3 3-5 3-3 0-4-4-4-10z"/>',bone:'<path d="M7 9.5a2.5 2.5 0 1 1 2.5-2.5L17 14.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1-2.5-2.5L7 9.5z"/>',
  scan:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 6v12M9.5 8.5C8 9.5 7 12 7 15M14.5 8.5c1.5 1 2.5 3.5 2.5 6.5"/>',usg:'<path d="M9 3h6v5l-3 3-3-3zM5 20a9 9 0 0 1 14 0M8 17a5 5 0 0 1 8 0"/>',scope:'<path d="M9 3h4v9H9zM7 21h12M11 12a5 5 0 0 1 5 6M8 15h6"/>',lab:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M8 15h8"/>',dna:'<path d="M7 3c0 6 10 6 10 12M17 3c0 6-10 6-10 12M7 15c0 3 2 4 2 6M17 15c0 3-2 4-2 6M8 6h8M8 18h8"/>',
  bug:'<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',fungus:'<path d="M4 11a8 7 0 0 1 16 0zM10 11v6a2 2 0 0 0 4 0v-6M9 7.5v.01M14 6.5v.01"/>',pill:'<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.5 8.5l5 7"/>',iv:'<path d="M8 3h8v8a4 4 0 0 1-8 0zM12 15v6M8 7h8"/>',syringe:'<path d="M14 4l6 6M17 7l-9 9H5v-3l9-9M4 20l2-2M10 9l3 3"/>',
  mask:'<path d="M5 8c4-3 10-3 14 0v5c-2 4-4 6-7 6s-5-2-7-6zM5 10H2M19 10h3M9 13h6"/>',tube:'<path d="M7 3v7c0 6 10 4 10 11M11 3v7M7 6h4"/>',knife:'<path d="M4 20l9-9M13 11l5-7c2 3 1 7-2 10z"/>',bed:'<path d="M3 6v13M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-8v5"/><circle cx="6.5" cy="11.5" r="1.5"/>',home:'<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>',icu:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M6 10h3l1.5-3 3 6 1.5-3h3M9 20h6"/>',
  walk:'<circle cx="13" cy="4.5" r="2"/><path d="M13 8l-3 5 3 3v5M10 13l-3 7M12 9l4 3h3"/>',moon:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',weight:'<path d="M5 8h14l1.5 12h-17zM9 8a3 3 0 0 1 6 0"/>',ruler:'<path d="M3 16L16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2"/>',person:'<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-5 3-8 7-8s7 3 7 8"/>',family:'<circle cx="8" cy="7" r="2.5"/><circle cx="16.5" cy="9" r="2"/><path d="M3 20c0-5 2-8 5-8s5 3 5 8M14 20c0-4 1-6 2.5-6S20 16 20 20"/>',preg:'<circle cx="11" cy="4.5" r="2"/><path d="M10 8c-2 2-2 5-1 7v6M10 8c4 1 6 4 5 7h-4"/>',
  factory:'<path d="M3 20V10l6 4v-4l6 4V5h4v15zM7 17h.01M11 17h.01M15 17h.01"/>',dust:'<path d="M4 8h.01M8 5h.01M13 7h.01M18 5h.01M6 13h.01M11 12h.01M16 12h.01M20 10h.01M4 18h.01M9 17h.01M14 18h.01M19 16h.01"/>',bird:'<path d="M4 14c4 0 5-7 10-7 3 0 4 2 4 4 0 5-4 8-9 8l-3 2M18 9l3 1-3 1M14 9.5v.01"/>',water:'<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0"/>',cough:'<circle cx="8" cy="9" r="5"/><path d="M8 11h3M15 8h4M15 12l4 2M14 15l3 4M4 21c0-3 1-5 3-6"/>',voice:'<path d="M5 9h3l5-4v14l-5-4H5zM16 9a4 4 0 0 1 0 6"/>',eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',leg:'<path d="M9 3h6l-1 9 1 6 4 1v2h-8l-1-8z"/>',belly:'<path d="M8 3c0 4-3 6-3 10a7 7 0 0 0 14 0c0-4-3-6-3-10M12 13v.01"/>',
  cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',shield:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',shieldx:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 9l6 6M15 9l-6 6"/>',copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',form:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',chart:'<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>',steth:'<path d="M5 3v5a4 4 0 0 0 8 0V3M9 12v3a5 5 0 0 0 10 0v-2"/><circle cx="19" cy="11" r="2"/>',flow:'<rect x="3" y="4" width="7" height="5" rx="1"/><rect x="14" y="15" width="7" height="5" rx="1"/><path d="M6.5 9v5a3.5 3.5 0 0 0 3.5 3.5h4"/>',none:'<circle cx="12" cy="12" r="8.5"/><path d="M8 12h8"/>'};
// Kata kunci pertama yang cocok menentukan ikon; urutan dari yang khusus ke yang umum
const ICO_KEY=[[/laki-laki/,'male'],[/perempuan|wanita/,'female'],[/hamil|menyusui/,'preg'],[/bilateral|kedua paru|\bkanan\b|\bkiri\b|lobus|multilobar|kavitas|paru dasar|ppok|bronkiektasis|penyakit paru|infiltrat|konsolidasi|fibrosis/,'lungs'],
  [/berhenti merokok|bekas perokok/,'quit'],[/perokok|merokok|asap/,'smoke'],[/batuk darah|hemoptisis|perdarahan|hemato|trombosit|hemoglobin|\bhb\b|anemia|transfus|bekuan/,'blood'],[/batuk|dahak|sputum/,'cough'],
  [/oksigen/,'wind'],[/tanda bulan sabit|tanda halo/,'scan'],[/pelega|saba\b/,'pill'],[/konfusi|serebro|kesadaran|\bmental|gcs|\botak|delirium|kejang|neurolog|serebral|bingung|mengantuk|\bssp\b/,'brain'],[/ginjal|kreatinin|ureum|urine|dialisis/,'kidney'],[/hati\b|hepat|bilirubin|sirosis|ikterik/,'liver'],[/syok|tekanan darah|sistolik|diastolik|hipotensi|hipertensi|vasopresor/,'bp'],[/aritmia|ekg|\bqt|nadi|takikardia|laju jantung/,'ekg'],[/jantung|koroner|perikard|kardio|infark/,'heart'],
  [/suhu|demam|hipotermia/,'thermo'],[/saturasi|spo2|spo₂|oksigen|\bo2\b|hipoks|pao2|fio2/,'mask'],[/sesak|napas|mengi|dispne|frekuensi napas|takipnea/,'wind'],[/hiv|imunokomp|imunosup|steroid|neutropen|transplantasi|imun/,'shieldx'],[/jamur|aspergil|mikosis|kandida|spora/,'fungus'],[/bakter|pseudomonas|mrsa|infeksi|kuman|kolonisasi|gram|sepsis|\btb\b|tuberkulosis|ntm|mikobakter/,'bug'],
  [/kanker|keganasan|tumor|metastas|neoplas/,'ribbon'],[/keluarga|kontak serumah/,'family'],[/ct\b|hrct|foto toraks|radiolog|pencitraan|pet|mri|opasitas/,'scan'],[/usg|ultrason|ekokard/,'usg'],[/biopsi|patolog|sitolog|mikroskop|histolog|bronkoskop|\bbal\b/,'scope'],[/mutasi|genetik|ngs|egfr|alk\b|driver|hla/,'dna'],
  [/operasi|bedah|reseksi|pneumonektomi|insisi|torakotomi/,'knife'],[/intubasi|ventilator|ventilasi|selang dada|\bett\b|drain/,'tube'],[/icu|intensif/,'icu'],[/rawat inap|rumah sakit|imobilisasi|tirah baring|panti|bed/,'bed'],[/rawat jalan|di rumah|mandiri/,'home'],[/infus|\biv\b|intravena/,'iv'],[/suntik|injeksi|vaksin/,'syringe'],[/antibiotik|obat|terapi|oral|kortikosteroid|antikoagulan|tablet/,'pill'],
  [/pekerjaan|kerja|industri|pabrik|tambang/,'factory'],[/debu|silika|asbes|serat/,'dust'],[/burung|unggas|kelembap/,'bird'],[/edema tungkai|dvt|nyeri tungkai|tungkai/,'leg'],[/edema|efusi|cairan|dehidrasi/,'water'],[/nyeri|perut|disfagia|muntah|mual|aspirasi/,'belly'],[/suara|bicara|stridor|serak|mendengkur/,'voice'],[/tidur|lelah|malam/,'moon'],[/aktivitas|berjalan|jalan|latihan|ambulat|naik tangga/,'walk'],
  [/leher|ukuran|diameter|\bcm\b|\bmm\b/,'ruler'],[/\bimt\b|bmi|berat badan|obes/,'weight'],[/usia|umur|tahun/,'old'],[/hari|minggu|bulan|jam|durasi|riwayat|sebelumnya|pernah/,'cal'],[/laboratorium|\blab\b|ige|igg|eosinofil|leukosit|albumin|laktat|ldh|protein|\bph\b|glukosa|natrium|kalium|galaktomanan|serolog/,'lab'],[/tulang|vertebra|\biga\b|sendi/,'bone'],[/mata|penglihatan/,'eye'],
  [/ragu/,'maybe']];
const icoFor=t=>{ const s=t.trim().toLowerCase(); if(/^(ya|ada|positif|terbukti|sudah|mungkin|layak|resektabel|mandiri)\b/.test(s)) return 'ok'; if(/^belum/.test(s)) return 'maybe'; if(/^(tidak|tanpa|negatif|normal|bukan)\b/.test(s)&&s.length<32) return 'x'; const k=ICO_KEY.find(x=>x[0].test(s)); return k?k[1]:''; };
// Ikon hanya dipakai bila setiap pilihan punya ikon sendiri; berulang, kurang, atau terlalu banyak berarti kembali ke daftar teks
const icoSet=ts=>{ const k=ts.map(icoFor); return ts.length>1&&ts.length<=8&&k.every(x=>x&&!['ok','x','maybe'].includes(x))&&new Set(k).size===k.length?k:null; };
const svgI=k=>crI(ICO[k]||ICO.form).replace('<svg','<svg class="tl-i"');
// Pilihan pendek ditampilkan sebagai kartu; <select> asli tetap menjadi sumber nilai sehingga rumus tidak berubah
function tileOk(s){
  const o=[...s.options]; if(s.multiple||s.matches('.cx-unit,[data-plain]')||s.querySelector('optgroup')) return false; if(s.dataset.tile!==undefined) return true;
  const n=o.filter(x=>x.value!=='').length, max=Math.max(0,...o.map(x=>x.text.length));
  return n>=2&&n<=6&&(max<=34||(n<=5&&max<=70)||(n<=5&&o.every(x=>x.value===''||/^[^:]{1,28}: /.test(x.text))));
}
function tileSelect(s){
  const sig=[...s.options].map(o=>o.value+'|'+o.text+(o.hidden||o.disabled?'-':'')).join('~'); let g=s.nextElementSibling; if(!(g&&g.classList.contains('tl-s'))) g=null;
  if(s.dataset.tl===sig&&g) return; s.dataset.tl=sig;
  if(!tileOk(s)){ if(g) g.remove(); s.classList.remove('tl-src'); return; }
  const lab=s.labels&&s.labels[0]?s.labels[0].textContent.trim():s.getAttribute('aria-label')||'Pilihan';
  if(!g){ g=document.createElement('div'); g.className='tl-s'; g.setAttribute('role','group'); s.after(g); g.addEventListener('click',e=>{ const b=e.target.closest('[data-tv]'); if(!b||s.disabled) return; const off=s.value===b.dataset.tv&&[...s.options].some(o=>o.value===''); s.value=off?'':b.dataset.tv; s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true})); syncTiles(); const nb=document.getElementById(s.id)?.nextElementSibling?.querySelector(`[data-tv="${b.dataset.tv}"]`); if(nb&&nb!==document.activeElement) nb.focus({preventScroll:true}); }); }
  g.setAttribute('aria-label',lab); s.classList.add('tl-src');
  const vis=[...s.options].filter(o=>o.value!==''&&!o.hidden&&!o.disabled), ic=icoSet(vis.map(o=>o.text));
  g.innerHTML=vis.map((o,i)=>{ const m=/^([^:]{1,28}): (.+)$/.exec(o.text), t=m?m[1]:o.text, sub=o.dataset.s||(m?m[2]:''), k=ic&&ic[i], b=document.createElement('b'), sm=document.createElement('small'); b.textContent=t; sm.textContent=sub; return `<button type="button" class="tl-b" data-tv="${o.value.replace(/"/g,'&quot;')}" aria-pressed="false">${k?svgI(k):''}${b.outerHTML}${sub?sm.outerHTML:''}</button>`; }).join('');
  // kata terpanjang menentukan lebar minimal kartu supaya kata tidak terpotong
  g.style.setProperty('--tm',Math.max(72,...[...s.options].flatMap(o=>o.text.split(/[\s/–]+/)).map(w=>w.length*7.4+22))+'px');
  g.classList.toggle('long',!!g.querySelector('small')||[...s.options].some(o=>o.text.length>24));
}
function syncTiles(){ document.querySelectorAll('.view.active .tl-s').forEach(g=>{ const s=g.previousElementSibling; if(s&&s.matches('select')) g.querySelectorAll('.tl-b').forEach(b=>{ b.setAttribute('aria-pressed',b.dataset.tv===s.value); b.disabled=s.disabled; }); }); }
// Isian di kiri, hasil dan resume di kanan; berlaku untuk alat yang belum memakai hubHtml
function splitRes(root){
  const kids=[...root.children], i=kids.findIndex(e=>e.matches('.score-total,.inline-result,.result-panel,.dx-card,.calc-out[id]')); if(i<1||root.querySelector(':scope>.hub2')) return;
  let k=i+1; while(kids[k]&&(kids[k].matches('.calc-out,.dx-card,.score-total,.inline-result,.calc-warn')||(kids[k].matches('.pathway-block')&&(/Plan$/.test(kids[k].id)&&!kids[k].matches('.cyc-plan')||/^(Tata laksana|Rencana)/.test(kids[k].textContent.trim()))))) k++;
  const g=document.createElement('div'), a=document.createElement('div'), b=document.createElement('aside'); g.className='hub2'; a.className='hub-in'; b.className='hub-res'; b.setAttribute('aria-label','Hasil');
  a.append(...kids.slice(0,i)); b.append(...kids.slice(i,k)); g.append(a,b); root.prepend(g);
}
const wrapRun=(els,cls)=>{ const w=document.createElement('div'); w.className=cls; els[0].before(w); els.forEach(e=>w.append(e)); };
// Deretan saudara sejenis dibungkus menjadi kisi supaya memakai lebar layar
function wrapRuns(root,sel,cls,skip,min){
  const seen=new Set(); root.querySelectorAll(sel).forEach(e=>{ if(seen.has(e)||e.parentElement.closest(skip)) return; const run=[e]; let n=e.nextElementSibling; while(n&&n.matches(sel)){ run.push(n); n=n.nextElementSibling; } run.forEach(x=>seen.add(x)); if(run.length>=min) wrapRun(run,cls); });
}
function decorate(root){
  root.querySelectorAll('input[type=number]:not([inputmode])').forEach(i=>{ if(!(i.min<0)) i.inputMode='decimal'; });
  root.querySelectorAll('select').forEach(tileSelect);
  root.querySelectorAll('.score-check:not(.tl),.score-opt:not(.tl),.calc-checks label:not(.tl),.cx-bool:not(.tl)').forEach(l=>{ const i=l.querySelector('input[type=checkbox]'); if(!i) return; l.classList.add('tl'); if(l.textContent.length>95) l.classList.add('wide'); if(l.querySelector('i,b,sub,sup')){ const t=document.createElement('span'); t.append(...[...l.childNodes].filter(n=>n!==i)); l.append(t); } });
  wrapRuns(root,'.score-check,.cx-bool','tl-g','.tl-g',1);
  const grp=new Map(); root.querySelectorAll('label.tl').forEach(l=>grp.set(l.parentElement,[...(grp.get(l.parentElement)||[]),l]));
  grp.forEach(ls=>{ if(ls.every(l=>l.dataset.ig)) return; const ic=icoSet(ls.map(l=>l.textContent)); ls.forEach((l,i)=>{ l.dataset.ig=1; l.classList.toggle('ls',!ic); l.querySelector('.tl-i')?.remove(); if(ic) l.querySelector('input').insertAdjacentHTML('afterend',svgI(ic[i])); }); });
  wrapRuns(root,'.field','clinical-grid','.clinical-grid,.tn-stat,.cx-form',2);
  syncTiles();
}
{
  let busy=false; const run=()=>{ busy=false; ['toolContainer','calcForm','view-tnm'].forEach(id=>decorate(document.getElementById(id))); };
  const mo=new MutationObserver(()=>{ if(!busy){ busy=true; queueMicrotask(run); } });
  ['toolContainer','calcForm','view-tnm'].forEach(id=>mo.observe(document.getElementById(id),{childList:true,subtree:true}));
  ['change','input','click'].forEach(t=>document.addEventListener(t,()=>requestAnimationFrame(syncTiles)));
  run();
}
// ---------- Alur penggunaan di awal setiap alat ----------
const ALUR=PFD_DATA["alat"].ALUR;
const ALUR_DEF={score:[['form','Pilih kriteria','Tekan kartu yang sesuai'],['chart','Baca skor','Total dihitung langsung'],['flow','Ikuti saran','Sesuai kategori risiko']],calc:[['form','Isi data','Periksa satuan'],['chart','Baca hasil','Kategori dan kriteria'],['flow','Tata laksana','Cabang sesuai hasil'],['copy','Salin ringkasan','Untuk rekam medis']]};
const flowHtml=(id,def)=>{ const a=ALUR[id]||ALUR_DEF[def]; return a?`<ol class="flow" aria-label="Alur penggunaan">${a.map(([k,t,s])=>`<li>${svgI(k)}<div><b>${t}</b><span>${s}</span></div></li>`).join('')}</ol>`:''; };
document.getElementById('tnmFlow').innerHTML=flowHtml('tnm')+singkatanHtml(document.getElementById('view-tnm').textContent+' ICI SABR EGFR'); document.getElementById('tnmStageSummary').innerHTML=stageCardHtml();
// ---------- v4 shell: top views, tool modal, theme ----------
const TOP_VIEWS=['home','tnm','ctt','spiro','bronko','usg'];
const ROUTE_LABEL={algo:'Algoritma interaktif',score:'Kalkulator skor',guide:'Panduan & referensi',ref:'Panduan & referensi',custom:'Kalkulator klinis',calc:'Kalkulator klinis',view:'Kalkulator klinis'};
let lastTop='home', lastFocus=null;
function navTop(v){ if(v==='home') goHome(); else openView(v); }
function toolIdFromState(){
  const st=history.state||{}; const fn={score:'openScore',guide:'openGuide',ref:'openRef',custom:'openCustom',calc:'openCalc',view:'openView'}[st.route];
  if(!fn) return document.body.dataset.tool||null;
  return Object.keys(TOOLS).find(k=>TOOLS[k].action===`${fn}('${st.id}')`)||null;
}
function syncModalFav(){
  const b=document.getElementById('tmFav'), id=document.body.dataset.tool; if(!b) return;
  b.hidden=!id||!TOOLS[id]; if(b.hidden) return;
  const on=LS.get('pfdFavorites',[]).includes(id); b.setAttribute('aria-pressed',on); b.firstChild.firstChild.textContent=on?'★':'☆';
}
function toggleModalFav(){ const id=document.body.dataset.tool; if(id) toggleFavorite(id); }
const isTool=r=>!!r&&r!=='home'&&r!=='view';
function closeTool(){
  const st=history.state;
  if(st&&st.pfd&&isTool(st.route)) history.go(-(st.depth||1)); else navTop(lastTop); // depth: jumlah alat yang dibuka berurutan
}
function toggleTheme(){
  const r=document.documentElement, dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme=dark?'light':'dark'; LS.set('pfdTheme',r.dataset.theme);
}
{ const t=LS.get('pfdTheme',null); document.documentElement.dataset.theme=(t==='dark')?'dark':'light'; }
{
  const modal=document.getElementById('toolModal');
  const sync=()=>{
    const a=document.querySelector('.view.active'); const v=a?a.id.replace('view-',''):'home';
    const inModal=!!(a&&modal.contains(a));
    document.body.dataset.v=v;
    if(!inModal){ lastTop=TOP_VIEWS.includes(v)?v:'home'; delete document.body.dataset.tool; }
    else { const id=toolIdFromState(); if(id) document.body.dataset.tool=id; }
    document.querySelectorAll('main>.view').forEach(s=>s.classList.toggle('bg',inModal&&s.id==='view-'+lastTop));
    document.querySelectorAll('[data-top]').forEach(b=>{ const on=b.dataset.top===lastTop; b.classList.toggle('active',on); b.ariaCurrent=on?'page':null; });
    const was=!modal.hidden; modal.hidden=!inModal; document.body.classList.toggle('tm-open',inModal);
    if(inModal){
      const id=document.body.dataset.tool, cat=id&&CATEGORIES.find(c=>c.items.includes(id));
      modal.toggleAttribute('data-dv',!!cat); if(cat) modal.dataset.dv=cat.dv;
      const bd=document.getElementById('tmBadge'); bd.textContent=cat?cat.name:(ROUTE_LABEL[(history.state||{}).route]||'Alat klinis'); bd.dataset.c=cat?cat.name:'Semua'; bd.title='Lihat semua alat di divisi ini';
      const near=cat?[...cat.items,...(cat.rel||[])].filter(x=>x!==id):[]; document.getElementById('tmRel').innerHTML=near.length?`<b>Lanjut ke alat lain</b>${near.map(relBtn).join('')}`:'';
      document.getElementById('tmBody').scrollTop=0; syncModalFav();
      if(!was){ lastFocus=document.activeElement; document.getElementById('headerTitle').focus({preventScroll:true}); }
    } else if(was&&lastFocus&&document.contains(lastFocus)){ lastFocus.focus({preventScroll:true}); lastFocus=null; }
  };
  const vo=new MutationObserver(()=>queueMicrotask(sync)); document.querySelectorAll('.view').forEach(s=>vo.observe(s,{attributes:true,attributeFilter:['class']}));
  sync();
  document.addEventListener('keydown',e=>{
    if(document.getElementById('navDlg').open) return;
    if((e.key==='k'&&(e.ctrlKey||e.metaKey))||(e.key==='/'&&!(modal.hidden&&document.body.dataset.v==='home')&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))){ e.preventDefault(); navOpen(); return; }
    if(e.key==='Escape'&&!modal.hidden){ e.preventDefault(); closeTool(); return; }
    if(e.key==='Tab'&&!modal.hidden){ const f=[...modal.querySelectorAll('button,[href],input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null); if(!f.length) return;
      if(e.shiftKey&&document.activeElement===f[0]){ e.preventDefault(); f[f.length-1].focus(); } else if(!e.shiftKey&&document.activeElement===f[f.length-1]){ e.preventDefault(); f[0].focus(); } }
    if(e.key==='/'&&modal.hidden&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){ const el=document.getElementById('toolSearch'); if(document.body.dataset.v==='home'&&el){ e.preventDefault(); el.focus(); } }
  });
  const list=document.getElementById('homeList');
  list.addEventListener('click',e=>{ const fv=e.target.closest('[data-fav]'); if(fv){ e.stopPropagation(); toggleFavorite(fv.dataset.fav); return; } const c=e.target.closest('.hm-card'); if(c) runTool(c.dataset.id); });
  list.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('hm-card')){ e.preventDefault(); runTool(e.target.dataset.id); } });
  document.getElementById('catTabs').addEventListener('click',e=>{ const b=e.target.closest('[data-c]'); if(b){ homeCat=b.dataset.c; renderHome(); } });
  document.getElementById('toolSearch').addEventListener('keydown',e=>{ if(e.key==='Enter'){ const c=document.querySelector('#homeList .hm-card'); if(c) runTool(c.dataset.id); } if(e.key==='Escape'){ e.target.value=''; renderHome(); } });
}

// ---------- Ponsel: menu bawah, ringkasan hasil, dan tombol langkah yang tetap terjangkau ----------
function homeJump(k){
  if(document.body.dataset.v!=='home') goHome();
  resetHomeFilters(); if(k==='fav') toggleFavoritesFilter();
  window.scrollTo(0,0);
}
function goCat(n){ // dari dalam alat ke daftar divisi di beranda
  goHome(); resetHomeFilters(); homeCat=n; renderHome();
  const y=document.querySelector('.hm-stick'); window.scrollTo(0,Math.max(0,y.offsetTop-document.querySelector('.app-hd').offsetHeight));
}
new ResizeObserver(([e])=>document.documentElement.style.setProperty('--hdh',Math.round(e.target.offsetHeight)+'px')).observe(document.querySelector('.app-hd')); // bilah lekat berada tepat di bawah kepala halaman
// ---------- Semua Alat: cari dan pindah alat dari halaman mana pun ----------
const navDlg=document.getElementById('navDlg'), navQ=document.getElementById('navQ');
function navRender(){
  const q=norm(navQ.value), cur=document.body.dataset.tool, wide=matchMedia('(min-width:701px)').matches, all=[...new Set(CATEGORIES.flatMap(c=>c.items))], cat=id=>CATEGORIES.find(c=>c.items.includes(id));
  const it=(id,sub)=>TOOLS[id]?`<button type="button" class="nv-i${id===cur?' on':''}" data-id="${id}"${id===cur?' aria-current="true"':''}${dvOf(cat(id)?.name)}><b>${TOOLS[id].label}</b>${sub?`<small>${cat(id)?.name||''}</small>`:''}</button>`:'';
  const row=(t,a)=>a.length?`<section class="nv-r"><h3>${t}</h3><div>${a.map(id=>it(id)).join('')}</div></section>`:'';
  const hit=q?all.map((id,i)=>[id,toolRank(id,q),i]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(x=>x[0]):[];
  document.getElementById('navList').innerHTML=q?(hit.length?`<div class="nv-s">${hit.map(id=>it(id,1)).join('')}</div>`:'<p class="hm-empty">Alat tidak ditemukan. Coba singkatan lain.</p>')
    :row('Terakhir dibuka',LS.get('pfdRecent',[]).filter(x=>TOOLS[x]&&x!==cur).slice(0,5))+row('Favorit',LS.get('pfdFavorites',[]))
    +`<div class="nv-g">${CATEGORIES.map(c=>`<details data-dv="${c.dv}"${wide||c.items.includes(cur)?' open':''}><summary>${c.name}<small>${c.items.length}</small></summary>${c.items.map(id=>it(id)).join('')}</details>`).join('')}</div>`;
}
function navOpen(){ navQ.value=''; navRender(); if(!navDlg.open) navDlg.showModal(); if(matchMedia('(hover:hover)').matches) navQ.focus(); }
navQ.addEventListener('input',navRender);
navDlg.addEventListener('click',e=>{ const b=e.target.closest('.nv-i'); if(b){ navDlg.close(); runTool(b.dataset.id); } else if(e.target===navDlg) navDlg.close(); });
navDlg.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target===navQ){ const b=navDlg.querySelector('.nv-i'); if(b&&navQ.value.trim()){ e.preventDefault(); b.click(); } return; }
  if(!/^Arrow(Up|Down)$/.test(e.key)) return;
  const a=[navQ,...navDlg.querySelectorAll('.nv-i')].filter(x=>x.offsetParent), i=a.indexOf(document.activeElement); e.preventDefault(); a[(i+(e.key==='ArrowDown'?1:-1)+a.length)%a.length].focus();
});
document.getElementById('tutSheet').addEventListener('beforetoggle',e=>{ // di layar lebar menu tutorial muncul di bawah tombolnya
  const b=[...document.querySelectorAll('[data-tut]')].find(x=>x.offsetParent), r=e.newState==='open'&&b&&b.getBoundingClientRect(); if(r){ e.target.style.setProperty('--tx',Math.min(r.left,innerWidth-300)+'px'); e.target.style.setProperty('--ty',r.bottom+8+'px'); }
});
// ---------- Lompat ke bagian: dibuat dari judul yang sedang tampil ----------
{
  const lab=e=>[...(e.matches('summary')?e.firstElementChild||e:e).childNodes].filter(n=>n.nodeType===3||/^(I|SUB)$/.test(n.tagName)).map(n=>n.textContent).join('').replace(/^\s*\d+\.\s*/,'').replace(/\s*\(.*$/,'').trim(); let list=[], sig='', q=0;
  const find=()=>{
    if(document.body.dataset.v==='tnm') return [...document.querySelectorAll('#view-tnm h3,#view-tnm h4')].filter(e=>e.offsetParent&&(/^\d+\. /.test(e.textContent)||/^Kategori T/.test(e.textContent)));
    const v=document.body.dataset.v==='tool'&&document.getElementById('toolContainer'); if(!v||document.body.dataset.tool==='kasus') return [];
    return [...v.querySelectorAll('h3.tn-ch,h4,h5,details.tbi-sec>summary,.hub-tabs [role=tab]')].filter(e=>e.offsetParent&&!e.closest('aside,[role=tabpanel]')&&(e.matches('summary,[role=tab]')||!e.closest('details'))&&lab(e)&&!/^(Modul terkait|Resume|Langkah)/.test(lab(e)));
  };
  const box=()=>document.getElementById(document.body.dataset.v==='tnm'?'tnmToc':'tmToc');
  const mark=()=>{ if(!list.length) return; const top=box().getBoundingClientRect().bottom+60; let k=0; list.forEach((e,i)=>{ if(!e.matches('[role=tab]')&&e.getBoundingClientRect().top<top) k=i; });
    [...box().children].forEach((b,i)=>{ const on=list[i].matches('[role=tab]')?false:i===k; if(b.classList.contains('on')!==on){ b.classList.toggle('on',on); if(on) box().scrollTo({left:b.offsetLeft-box().offsetWidth/3}); } }); };
  const sync=()=>{ q=0; const a=find(), n=a.length>=3?a:[], g=document.body.dataset.v+n.map(lab).join('|'); list=n; if(g!==sig){ sig=g; ['tnmToc','tmToc'].forEach(i=>{ document.getElementById(i).hidden=true; }); const b=box(); b.hidden=!n.length; b.innerHTML=n.map((e,i)=>`<button type="button" data-i="${i}">${/^Kategori T/.test(e.textContent)?'T, N, dan M':lab(e)}</button>`).join(''); } mark(); };
  const ask=()=>{ if(!q) q=requestAnimationFrame(sync); };
  ['tnmToc','tmToc'].forEach(i=>document.getElementById(i).addEventListener('click',e=>{ const b=e.target.closest('[data-i]'), t=b&&list[+b.dataset.i]; if(!t) return;
    if(t.matches('[role=tab]')) t.click(); else if(t.matches('summary')) t.parentElement.open=true;
    t.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); }));
  ['change','click'].forEach(e=>document.addEventListener(e,ask)); document.addEventListener('scroll',()=>requestAnimationFrame(mark),{capture:true,passive:true});
  const mo=new MutationObserver(ask); mo.observe(document.getElementById('toolContainer'),{childList:true,subtree:true}); mo.observe(document.body,{attributes:true,attributeFilter:['data-v','data-tool']}); ask();
}
{
  const $=id=>document.getElementById(id), mq=matchMedia('(max-width:700px)'), res=$('resBar'), step=$('stepBar'); let q=0;
  const target=()=>({tnm:$('tnmStageSummary'),tool:document.querySelector('#toolContainer .hub-res')})[document.body.dataset.v];
  const tutBar=()=>document.querySelector('main>.view.active>.ctt-bar');
  const sync=()=>{ q=0;
    const r=mq.matches&&target(), t=mq.matches&&tutBar();
    res.hidden=!(r&&r.offsetHeight&&r.getBoundingClientRect().top>innerHeight-120);
    if(!res.hidden){ const s=r.querySelector('.score-total,.inline-result')||r, k=s===r?'.tn-st-v,.tn-st-f,h3,h4,h5':'b'; $('resTxt').textContent=[...(s.querySelector(k)?s.querySelectorAll(k):[s])].slice(0,2).map(e=>e.textContent.trim()).filter(x=>x&&x!=='—').join(' · ')||'Hasil muncul setelah data diisi.'; }
    step.hidden=!(t&&t.getBoundingClientRect().bottom<60);
    if(!step.hidden){ step.children[1].textContent=t.querySelector('.ctt-count').textContent+': '+(document.querySelector('.view.active .ctt-step h3')?.textContent||''); [['Prev',0],['Next',2]].forEach(([k,i])=>{ step.children[i].disabled=t.querySelector(`[id$=${k}]`).disabled; }); }
  };
  const ask=()=>{ if(!q) q=requestAnimationFrame(sync); };
  ['input','change','click'].forEach(e=>document.addEventListener(e,ask)); addEventListener('resize',ask); document.addEventListener('scroll',ask,{capture:true,passive:true});
  new MutationObserver(ask).observe($('toolContainer'),{childList:true,subtree:true,characterData:true});
  new MutationObserver(ask).observe(document.body,{attributes:true,attributeFilter:['data-v']});
  res.addEventListener('click',()=>target().scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}));
  [['Prev',0],['Next',2]].forEach(([k,i])=>step.children[i].addEventListener('click',()=>tutBar().querySelector(`[id$=${k}]`).click()));
}

// ================= v1.1 NATIVE-LIKE NAVIGATION =================
(function(){
  const initial={route:'home',scrollY:0};
  if(!history.state || !history.state.pfd) history.replaceState({pfd:true,...initial},'',location.href);
  const originals={
    openView:window.openView, openCustom:window.openCustom, openRef:window.openRef,
    openGuide:window.openGuide, openScore:window.openScore, openCalc:window.openCalc
  };
  function saveScroll(){ if(history.state?.pfd) history.replaceState({...history.state,scrollY:window.scrollY},'',location.href); }
  function push(route,id){
    saveScroll(); const c=history.state||{}, depth=isTool(route)?(isTool(c.route)?(c.depth||1)+1:1):0;
    history.pushState({pfd:true,route,id,depth,scrollY:0},'',location.pathname+location.search+'#'+route+(id?'-'+id:''));
  }
  window.openView=function(id){ originals.openView(id); push('view',id); };
  window.openCustom=function(id){ originals.openCustom(id); push('custom',id); };
  window.openRef=function(id){ originals.openRef(id); push('ref',id); };
  window.openGuide=function(id){ originals.openGuide(id); push('guide',id); };
  window.openScore=function(id){ originals.openScore(id); push('score',id); };
  window.openCalc=function(id){ originals.openCalc(id); push('calc',id); };

  window.goHome=function(){
    // Back di dalam aplikasi selalu kembali langsung ke Home agar tidak membutuhkan 2 klik
    // ketika terdapat state bertingkat (guide → tool → view).
    document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
    document.getElementById('view-home').classList.add('active');
    document.getElementById('headerTitle').textContent=headers.home[0];
    document.getElementById('headerSub').textContent=headers.home[1];
    document.getElementById('backBtn').classList.remove('show');
    try{ history.replaceState({pfd:true,route:'home',scrollY:0},'',location.pathname+location.search); }catch(e){}
    if(typeof resetToolSearch==='function') resetToolSearch();
    window.scrollTo(0,0);
  };

  function restore(st){
    if(!st || !st.pfd || st.route==='landing' || st.route==='home'){
      document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
      document.getElementById('view-home').classList.add('active');
      document.getElementById('headerTitle').textContent='Pulmonology for Dummies';
      document.getElementById('headerSub').textContent='Kalkulator & algoritma klinis';
      document.getElementById('backBtn').classList.remove('show');
      resetToolSearch();
      requestAnimationFrame(()=>window.scrollTo(0,st?.scrollY||0));
      return;
    }
    const fn=originals[st.route==='view'?'openView':st.route==='custom'?'openCustom':st.route==='ref'?'openRef':st.route==='guide'?'openGuide':st.route==='score'?'openScore':'openCalc'];
    if(fn) fn(st.id);
    requestAnimationFrame(()=>window.scrollTo(0,st.scrollY||0));
  }
  window.addEventListener('popstate',e=>restore(e.state));
  if(history.state.route!=='home') setTimeout(()=>restore(history.state)); // setelah dimuat ulang, kembali ke alat yang tadi dibuka
  window.addEventListener('scroll',()=>{ if(history.state?.pfd) history.replaceState({...history.state,scrollY:window.scrollY},'',location.href); },{passive:true});
})();


// ================= CHEST TUBE TUTORIAL (BTS 2023, ATLS 10) =================
{
  const TRI='Batas segitiga aman: tepi lateral m. pektoralis mayor, tepi anterior m. latissimus dorsi, dan garis horizontal setinggi papila mammae (ICS 5); apeks di bawah aksila.';
  const NVB='Selalu masuk tepat di atas tepi superior iga bawah. Vena, arteri, dan nervus interkostal berjalan di alur kosta tepi inferior iga atas.';
  const CUT={t:'Insisi kulit 0,5–1 cm',d:'Insisi kulit sejajar iga sepanjang 0,5–1 cm hingga subkutis, tepat di atas iga bawah.',k:'Trik menghemat waktu: sayat bisturi sekali langsung dalam.',m:'pt drape',x:'cut'};
  const CLAMP={t:'Diseksi tumpul dengan klem bengkok',d:'Masukkan klem bengkok melalui insisi, buka-tutup secara tumpul melewati otot interkostal tepat di atas tepi superior iga bawah sampai menembus pleura parietal.',k:'Tetap rapat ke tepi atas iga bawah agar menjauh dari berkas neurovaskular di bawah iga atas.',warn:1,m:'pt drape',x:'clamp'};
  const STEPS={
  pn:[
    {t:'Informed consent 1: dekompresi jarum',d:'Perkenalkan diri, jelaskan diagnosis tension pneumotoraks dan tujuan dekompresi jarum (mengeluarkan udara yang terperangkap), prosedur bius lokal dan tusukan jarum, serta komplikasi (nyeri, perdarahan, infeksi). Beri kesempatan bertanya, lalu minta tanda tangan informed consent.',k:'Pemasangan butuh 2 kali IC: dekompresi jarum, lalu ICD.',m:'lines',x:'idle'},
    {t:'Persiapan dekompresi',d:'Operator: kompeten, cuci tangan 6 langkah, APD. Alat: kassa, alkohol swab, betadin, duk steril, spuit 10 cc, lidokain, abbocath 14G. Pasien: IC, cek ABC, berikan O2, buka baju, posisi berbaring.',k:'Konfirmasi sisi kanan/kiri dengan pemeriksaan fisis dan pencitraan, lalu tandai sisi sebelum tindakan.',m:'lines',x:'idle'},
    {t:'Lokasi dekompresi: ICS 2 linea midklavikula',d:'Tentukan linea midklavikula sisi sakit setinggi ICS 2 dan tandai dengan spidol.',k:'ATLS edisi 10 untuk dewasa: ICS 4–5 di antara LAA dan LMA lebih sering mencapai rongga pleura pada dinding dada tebal; ICS 2 LMK tetap lokasi alternatif. Ikuti protokol institusi.',m:'lines nd',x:'idle'},
    {t:'Asepsis-antisepsis dan anestesi lokal',d:'Lakukan asepsis-antisepsis, pasang duk steril, lalu infiltrasi lidokain lapis demi lapis sambil aspirasi (tarikan ringan) hingga pleura parietal.',k:NVB,m:'lines nd',x:'lido'},
    {t:'Tusuk abbocath 14G menembus pleura parietal',d:'Tusukkan abbocath tegak lurus dinding dada di tepi atas iga bawah sampai menembus pleura parietal. Cabut mandrin dan pastikan terdengar udara keluar.',say:'Saya mengubah tension pneumotoraks menjadi simple pneumotoraks. Tindakan dilanjutkan dengan pemasangan ICD.',k:'Tempel plester putih di bawah abbocath sebagai pengingat untuk mencabutnya di akhir.',m:'lines nd',x:'abbo'},
    {t:'Informed consent 2 dan persiapan ICD',d:'Jelaskan pemasangan selang dada (ICD/WSD): bius lokal, sayatan kecil, selang disambung ke botol berisi air, dan komplikasinya; minta tanda tangan IC. Alat: kassa, alkohol swab, betadin, plester, duk steril, spuit 10 cc, lidokain, bisturi, hecting set, silk 1.0, selang ICD No. 24, SCT tersambung botol air. Pasien duduk, lengan sisi sakit diangkat ke atas atau ke bahu kontralateral.',k:'Mengangkat lengan membuka aksila dan melebarkan segitiga aman.',m:'lines pose',x:'idle'},
    {t:'Lokasi ICD: segitiga aman, ICS 5',d:'Konfirmasi pemeriksaan fisis dan pencitraan. Tentukan segitiga aman, pilih ICS 5 linea aksilaris anterior, lalu tandai dengan spidol.',say:'Saya pasang di triangle of safety, linea aksilaris anterior setinggi ICS 5.',k:TRI,m:'lines tri pt',x:'idle'},
    {t:'Asepsis, duk steril, anestesi lidokain',d:'Asepsis-antisepsis, pasang duk steril, lalu anestesi lidokain sambil aspirasi sampai pleura parietal. Aspirasi udara menandakan rongga pleura tercapai.',k:NVB,m:'pt asep drape',x:'lido'},
    CUT,CLAMP,
    {t:'Insersi selang ICD No. 24',d:'Pastikan ujung trokar tidak keluar dari ujung selang. Masukkan selang tegak lurus, lalu arahkan ke atas-belakang (apikal) hingga batas kulit ±10 cm, kemudian sambungkan ke SCT.',k:'Karena pneumotoraks, selang TIDAK diklem.',warn:1,m:'pt drape',x:'tube',w:'on'},
    {t:'Evaluasi patensi: undulasi, gelembung, produksi',d:'Air di selang harus naik-turun mengikuti napas (undulasi), gelembung udara keluar di botol, dan catat produksi cairan.',k:'Undulasi hilang: curigai sumbatan, kinking, salah posisi, atau paru sudah mengembang. Lihat tabel troubleshooting di bawah.',m:'pt drape tube',x:'tube',w:'on air'},
    {t:'Fiksasi tabac sac dan cabut jarum dekompresi',d:'Jahit tabac sac dengan silk 1.0, ikat 1–2 kali dengan jari lalu gulung rapi. Lepas sambungan selang–SCT, lepas duk, sambung kembali SCT (dengan duk terpotong tidak perlu melepas SCT). Tutup luka dengan kassa. Cabut abbocath dan tutup bekas tusukan dengan kassa betadin.',m:'tube dress',x:'suture',w:'on air'},
    {t:'Penutup',d:'Tanyakan apakah sesak berkurang dan rencanakan foto toraks evaluasi. Lepas APD dan cuci tangan 6 langkah, lalu buat laporan tindakan.',k:'Paru kembali mengembang: pleura viseral menempel lagi ke pleura parietal.',m:'tube dress',x:'done',w:'on'}
  ],
  em:[
    {t:'Informed consent 1: pungsi pleura',d:'Jelaskan tujuan mengeluarkan cairan rongga pleura dengan bius lokal. Bila keluar nanah, dilanjutkan pemasangan selang dada; bila bukan nanah, dialirkan dengan selang infus. Jelaskan komplikasi dan minta tanda tangan IC.',m:'lines',x:'idle'},
    {t:'Persiapan dan lokasi pungsi',d:'Alat tambahan: infus set, botol sampel, dan penampung cairan. Lokasi: segitiga aman, linea aksilaris anterior ICS 5, tandai dengan spidol.',k:TRI,m:'lines tri pt',x:'idle'},
    {t:'Proof pungsi',d:'Asepsis-antisepsis, duk steril, anestesi lidokain sambil aspirasi. Nilai hasil aspirasi: cairan keruh kekuningan atau pus.',say:'Karena hasilnya nanah, diagnosisnya empiem toraks kanan, dilanjutkan pemasangan ICD.',k:NVB,m:'pt asep drape',x:'proof'},
    {t:'Informed consent 2 dan persiapan ICD',d:'Jelaskan prosedur pemasangan ICD dan komplikasinya, minta tanda tangan IC. Siapkan ICD No. 24, silk 1.0, SCT dengan botol air, dan botol sampel. Lokasi sama dengan pungsi; ulangi asepsis-antisepsis, duk steril, dan anestesi lidokain sambil aspirasi (pus).',m:'pt asep drape',x:'lido'},
    CUT,CLAMP,
    {t:'Insersi selang ICD No. 24',d:'Masukkan selang tegak lurus, lalu dorong ke arah atas-belakang sampai batas kulit ±10 cm.',k:'Pedoman BTS: ujung selang diarahkan ke basal untuk cairan dan ke apikal untuk udara.',m:'pt drape',x:'tube'},
    {t:'Klem selang dan ambil sampel pus',d:'Klem selang, lalu buka dan tampung sampel pus minimal 75 mL ke botol sampel.',m:'pt drape tube',x:'clampt'},
    {t:'Sambung SCT dan evaluasi',d:'Sambungkan ke SCT, lepas klem, lalu evaluasi undulasi, gelembung, dan produksi.',k:'Cairan dikeluarkan maksimal 1.500 mL per hari.',warn:1,m:'pt drape tube',x:'tube',w:'on pus'},
    {t:'Fiksasi tabac sac dan tutup luka',d:'Jahit tabac sac dengan silk 1.0. Klem selang, lepas SCT dan duk steril, sambung kembali SCT, lalu lepas klem. Tutup luka dengan kassa.',m:'tube dress',x:'suture',w:'on pus'},
    {t:'Edukasi dan pemeriksaan pus',d:'Edukasi foto toraks evaluasi. Kirim pus untuk analisis cairan pleura, ADA, biakan dan resistansi MO, amoeba, serta PCR MTB. Lepas APD, cuci tangan, dan buat laporan.',m:'tube dress',x:'done',w:'on pus'}
  ]};
  const WSD_TXT={'':'Belum tersambung ke sistem salir.','on':'Tersambung: undulasi mengikuti napas menandakan selang paten.','on air':'Undulasi dan gelembung: udara pleura keluar melalui segel.','on pus':'Undulasi dan produksi pus tertampung di botol penampung.'};
  const SYS={
    '1b':['1 botol','Satu botol berfungsi sebagai segel air sekaligus penampung. Ujung pipa terendam ±2 cm; bila cairan bertambah, kedalaman segel ikut naik sehingga tahanan meningkat. Cocok untuk pneumotoraks dengan sedikit cairan.'],
    '2b':['2 botol','Botol pertama menampung cairan, botol kedua menjadi segel air 2 cm. Kedalaman segel tetap walau produksi cairan banyak, sehingga lebih sesuai untuk efusi atau empiem produktif.'],
    '3b':['3 botol','Ditambah botol pengatur hisap: kedalaman pipa udara di botol ketiga (umumnya 10–20 cm) membatasi tekanan negatif. Gelembung halus terus-menerus di botol ketiga berarti hisap bekerja; gelembung di botol segel berarti kebocoran udara. Hisap tidak rutin; bila dipakai, tekanan rendah −10 s.d. −20 cmH2O.'],
    'dry':['Katup kering','Katup satu arah mekanik (mis. Sinapi) menggantikan segel air: tidak perlu diisi air dan tetap aman bila terguling, sehingga mendukung mobilisasi. Undulasi dinilai dari indikator atau selang, bukan dari kolom air.'],
    'dig':['Hisap digital','Unit hisap portabel teregulasi (mis. Medela Thopaz+, ATMOS S 201 Thorax) menjaga tekanan intrapleural target dan mengukur kebocoran udara (mL/menit) secara digital, membantu keputusan pencabutan selang dan mobilisasi dini.']
  };
  const SYS_OK={pn:['1b','2b','3b','dry','dig'],em:['1b','2b']};
  const tubeIn=(x,y)=>`<path d="M8,26 H${x} V${y}" class="wp"/>`;
  const bottle=(x,w,lvl,label,extra='')=>`<rect x="${x}" y="58" width="${w}" height="146" rx="12" class="wb"/><rect class="wl" x="${x+3}" y="${lvl}" width="${w-6}" height="${201-lvl}" rx="9"/>${extra}<text x="${x+w/2}" y="218" text-anchor="middle" class="wt">${label}</text>`;
  const bub=(x,y,c='bub')=>`<g class="${c}"><circle cx="${x}" cy="${y}" r="4"/><circle cx="${x-2}" cy="${y}" r="3"/><circle cx="${x+2}" cy="${y}" r="3.4"/></g>`;
  const col=(x,y)=>`<rect class="col" x="${x-3}" y="${y-22}" width="6" height="22"/>`;
  function wsdSvg(sys){
    let g='';
    if(sys==='1b') g=bottle(150,110,140,'Segel air + penampung',`<rect class="prod" x="153" y="176" width="104" height="25" rx="8"/>`)+tubeIn(196,162)+col(196,160)+bub(196,168)+`<path d="M240,58 V30 H262" class="wp thin"/><text x="266" y="34" class="ws">Ventilasi udara</text><path d="M206,140 V162" class="dim"/><text x="210" y="156" class="ws red">2 cm</text>`;
    if(sys==='2b') g=bottle(40,96,178,'Penampung',`<rect class="prod" x="43" y="160" width="90" height="41" rx="8"/>`)+tubeIn(76,110)+`<path d="M116,58 V36 H246 V162" class="wp"/>`+bottle(196,100,140,'Segel air 2 cm')+col(246,160)+bub(246,168)+`<path d="M280,58 V30 H300" class="wp thin"/><text x="304" y="34" class="ws">Ventilasi</text><path d="M256,140 V162" class="dim"/><text x="260" y="156" class="ws red">2 cm</text>`;
    if(sys==='3b') g=bottle(20,82,186,'Penampung',`<rect class="prod" x="23" y="170" width="76" height="31" rx="8"/>`)+tubeIn(50,110)+`<path d="M86,58 V40 H156 V162" class="wp"/>`+bottle(126,82,140,'Segel air')+col(156,160)+bub(156,168)+`<path d="M190,58 V40 H262 V70" class="wp"/>`+bottle(232,90,100,'Pengatur hisap')+`<path d="M300,20 V176" class="wp thin"/>${bub(300,182,'sucb')}<path d="M246,58 V20 H354" class="wp thin"/><text x="352" y="14" text-anchor="end" class="ws">ke hisap dinding</text><path d="M314,100 V176" class="dim"/><text x="318" y="140" class="ws red">20 cm</text>`;
    if(sys==='dry') g=`<rect x="170" y="58" width="150" height="146" rx="12" class="wb"/><rect class="prod" x="173" y="166" width="144" height="35" rx="9"/><text x="245" y="218" text-anchor="middle" class="wt">Ruang penampung kering</text>`+tubeIn(134,40)+`<rect x="112" y="40" width="44" height="40" rx="8" class="wv"/><path class="flap" d="M126,60 L148,48" /><path d="M156,60 H196 V100" class="wp"/><text x="134" y="98" text-anchor="middle" class="ws">Katup satu arah</text><g class="arw"><path d="M200,112 l-6,-10 h12 Z"/></g><path d="M290,58 V30 H310" class="wp thin"/><text x="314" y="34" class="ws">Ventilasi</text>`;
    if(sys==='dig') g=tubeIn(70,110)+`<rect x="40" y="110" width="70" height="94" rx="10" class="wb"/><rect class="prod" x="43" y="170" width="64" height="31" rx="7"/><text x="75" y="218" text-anchor="middle" class="wt">Kanister</text><path d="M110,140 H150" class="wp"/><rect x="150" y="58" width="190" height="146" rx="16" class="wd"/><rect x="164" y="72" width="162" height="84" rx="8" class="wscr"/><text x="174" y="94" class="wsc">−20 cmH2O</text><text x="174" y="116" class="wsc sm air-txt">Kebocoran: 120 mL/mnt</text><text x="174" y="116" class="wsc sm noair-txt">Kebocoran: 0 mL/mnt</text><path class="trend" d="M174,146 L194,138 L214,142 L234,130 L254,136 L274,126 L294,132 L314,124"/><circle cx="245" cy="182" r="10" class="wv"/><text x="245" y="218" text-anchor="middle" class="wt">Unit hisap digital</text>`;
    return `<svg viewBox="0 0 360 226" role="img" aria-label="Skema sistem salir dada: ${SYS[sys][0]}"><text x="8" y="18" class="ws b">Dari pasien</text>${g}</svg>`;
  }
  const PLB={idle:'Anatomi lapisan',lido:'Infiltrasi & aspirasi',proof:'Pungsi percobaan',abbo:'Dekompresi jarum',cut:'Insisi kulit',clamp:'Tepi atas iga bawah',tube:'Insersi ke arah apikal',clampt:'Klem & sampel pus',suture:'Fiksasi tabac sac',done:'Paru mengembang'};
  const IC_I='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></svg>';
  const IC_W='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/></svg>';
  const $=id=>document.getElementById(id);
  const map=$('cttMap'),xs=$('cttXs'),wsd=$('cttWsd');
  let sc='pn',i=0,quiz=false,shown=false,sys='1b';
  $('cttRibs').innerHTML=[2,3,4,5,6,7,8,9,10].map(k=>{
    const y0=30*k+40,pts=[];
    for(let x=60;x<=360;x+=20){const u=(x-70)/280;pts.push(x+','+(y0+70*u+8*Math.sin(Math.PI*u)).toFixed(1));}
    const d='M'+pts.join(' L');
    return `<path d="${d}" stroke="#8a6a50" stroke-opacity=".35" stroke-width="13"/><path d="${d}" style="stroke:var(--bone)" stroke-opacity=".85" stroke-width="8"/>`;
  }).join('');
  function renderSys(){
    if(!SYS_OK[sc].includes(sys)) sys='1b';
    $('wsdSys').innerHTML=SYS_OK[sc].map(k=>`<button type="button" class="seg-btn${k===sys?' active':''}" aria-pressed="${k===sys}" data-sys="${k}">${SYS[k][0]}</button>`).join('');
    $('wsdSvg').innerHTML=wsdSvg(sys); wsd.dataset.s=sys; $('wsdInfo').textContent=SYS[sys][1]; $('plD').textContent=SYS[sys][0];
  }
  function render(){
    const S=STEPS[sc],s=S[i];
    const posv=(sc==='pn'&&i<5)?'sup':'sit'; $('cttPos').dataset.p=posv;
    $('cttPosTxt').textContent=posv==='sup'?'Berbaring telentang, O2 terpasang, buka baju (dekompresi jarum).':'Duduk atau setengah duduk 30–45°, lengan sisi sakit diangkat ke belakang kepala atau ke bahu kontralateral untuk membuka aksila.';
    $('plC').textContent=posv==='sup'?'Telentang':'Semi-Fowler 30–45°';
    map.dataset.m=s.m; xs.dataset.x=s.x; xs.dataset.sc=sc; wsd.dataset.w=s.w||'';
    $('plA').textContent=/nd/.test(s.m)?'ICS 2 LMK':/pt|tri/.test(s.m)?'ICS 5 LAA–LMA':'Garis aksila';
    $('plB').textContent=PLB[s.x]||'';
    $('cttWsdTxt').textContent=WSD_TXT[s.w||'']||'';
    const hide=quiz&&!shown;
    $('cttStep').innerHTML=`<div class="st-top"><span class="pill badge-prussian up">Langkah ${i+1}</span><span class="st-sc">${sc==='pn'?'Tension pneumotoraks':'Empiem toraks'}</span></div>`+
      (hide?`<h3>Langkah ${i+1}: apa yang Anda lakukan?</h3><p>Sebutkan tindakan, alat, dan titik kritis langkah ini berdasarkan gambar, lalu cocokkan jawaban Anda.</p><button type="button" class="btn-carmine" id="cttReveal">Tampilkan jawaban</button>`:
      `<h3>${i+1}. ${s.t}</h3><p>${s.d}</p>`+(s.say?`<div class="ctt-say">“${s.say}”</div>`:'')+(s.k?`<div class="ctt-key${s.warn?' warn':''}">${s.warn?IC_W:IC_I}<span><b>${s.warn?'Peringatan':'Mutiara klinis'}:</b> ${s.k}</span></div>`:''));
    $('cttCount').textContent=`Langkah ${i+1} / ${S.length}`;
    $('cttBar').style.width=((i+1)/S.length*100)+'%';
    $('cttPrev').disabled=i===0; $('cttNext').disabled=i===S.length-1;
    $('cttList').innerHTML=S.map((x,j)=>`<li><button type="button" data-j="${j}" class="${j<i?'done':''}"${j===i?' aria-current="step"':''}><b>${j+1}</b><span>${quiz&&(j>i||(j===i&&!shown))?'Langkah tersembunyi':x.t}</span></button></li>`).join('');
  }
  function go(n){ i=Math.max(0,Math.min(STEPS[sc].length-1,n)); shown=false; render(); }
  function replayTri(){ map.classList.remove('tri-go'); void map.getBoundingClientRect(); map.classList.add('tri-go'); }
  $('cttPrev').addEventListener('click',()=>go(i-1));
  $('cttNext').addEventListener('click',()=>go(i+1));
  $('cttQuiz').addEventListener('click',()=>{ quiz=!quiz; shown=false; const b=$('cttQuiz'); b.setAttribute('aria-pressed',quiz); b.textContent='Uji Diri: '+(quiz?'Aktif':'Nonaktif'); render(); });
  $('cttStep').addEventListener('click',e=>{ if(e.target.id==='cttReveal'){ shown=true; render(); } });
  $('cttList').addEventListener('click',e=>{const b=e.target.closest('button[data-j]'); if(b) go(+b.dataset.j);});
  $('triReplay').addEventListener('click',()=>{ if(!/tri/.test(map.dataset.m)) map.dataset.m=(map.dataset.m+' tri').trim(); replayTri(); });
  $('wsdSys').addEventListener('click',e=>{ const b=e.target.closest('[data-sys]'); if(b){ sys=b.dataset.sys; renderSys(); } });
  document.querySelectorAll('#view-ctt .ctt-sc button').forEach(b=>b.addEventListener('click',()=>{
    sc=b.dataset.sc; i=0; shown=false;
    document.querySelectorAll('#view-ctt .ctt-sc button').forEach(x=>{ x.setAttribute('aria-pressed',x===b?'true':'false'); x.classList.toggle('active',x===b); });
    renderSys(); render();
  }));
  document.addEventListener('keydown',e=>{
    if(!$('view-ctt').classList.contains('active')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if(e.key==='ArrowRight') go(i+1); else if(e.key==='ArrowLeft') go(i-1);
  });
  new MutationObserver(r=>{ const was=/tri/.test(r[0].oldValue||''); if(/tri/.test(map.dataset.m)){ if(!was) replayTri(); } else map.classList.remove('tri-go'); }).observe(map,{attributes:true,attributeOldValue:true,attributeFilter:['data-m']});
  $('cttScPn').classList.add('active');
  renderSys(); render();
}


// ================= SPIROMETRY TUTORIAL (ATS/ERS 2019) =================
const SPIRO_PRESETS={
  n:{name:'Contoh normal',fvc:4.1,a:.8,t1:.45,t2:1.5,rv:1.5,vcF:1.01},
  o:{name:'Contoh obstruktif',fvc:3.6,a:.5,t1:.35,t2:3,rv:2.6,vcF:1.08},
  r:{name:'Contoh restriktif',fvc:2.5,a:.9,t1:.38,t2:1,rv:1.0,vcF:1.01}
};
const SPIRO_PRED={fev1:3.4,fvc:4.2};
const spVexp=(P,t)=>t<=0?0:P.fvc*(P.a*(1-Math.exp(-t/P.t1))+(1-P.a)*(1-Math.exp(-t/P.t2)));
function spiroResult(P){ const fev1=spVexp(P,1),fvc=spVexp(P,6),pef=P.fvc*(P.a/P.t1+(1-P.a)/P.t2); return {fev1,fvc,ratio:fev1/fvc,pef}; }
{
  const $=id=>document.getElementById(id);
  const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
  const STEPS=[
    {t:'Perkenalan, kontraindikasi, dan informed consent',d:'Jelaskan tujuan spirometri: menilai fungsi ventilasi, diagnosis, progresivitas, evaluasi terapi, prognosis, dan toleransi operasi. Tanyakan kontraindikasi: riwayat stroke, serangan jantung, operasi mata/dada/perut baru-baru ini. Jelaskan prosedur (nose clip dan mouthpiece), beri kesempatan bertanya, lalu minta tanda tangan informed consent.',m:'rest',f:'none'},
    {t:'Persiapan alat, pasien, dan operator',d:'Alat terkalibrasi dalam 1 minggu, mouthpiece, nose clip. Pasien tidak memakai baju ketat, tidak makan kenyang, merokok, atau olahraga 2 jam sebelumnya; bebas SABA 6 jam, LABA 12 jam, teofilin 24 jam. Operator kompeten, terlatih, cuci tangan 6 langkah, dan memakai sarung tangan.',k:'Siapkan 2 mouthpiece: satu untuk demonstrasi, satu untuk probandus. ATS/ERS 2019 lebih ketat bila menilai respons bronkodilator: LABA 24 jam, LAMA 36–48 jam.',m:'rest',f:'none'},
    {t:'Antropometri dan input data',d:'Ukur tinggi badan tanpa topi, alas kaki, dan jaket, menghadap pemeriksa; ukur berat badan menghadap tembok. Cek tanda vital/SpO2 bila alat tersedia. Masukkan nama, usia, jenis kelamin, tinggi badan, dan ras ke mesin.',k:'Tinggi badan menentukan nilai prediksi, sehingga salah ukur beberapa cm mengubah persen prediksi.',m:'rest',f:'anthro'},
    {t:'Posisi pasien dan pemasangan alat',d:'Pasien duduk tegak bersandar, kaki menapak lantai, dagu sedikit terangkat. Mouthpiece di antara gigi dengan bibir mencucu rapat, lalu pasang nose clip. Mulai dengan napas biasa.',k:'Posisi duduk lebih aman karena manuver paksa dapat memicu sinkop (ATS/ERS 2019).',m:'tidal',f:'pose'},
    {t:'Manuver 1: lambat (SVC)',d:'Demonstrasikan dulu dengan mouthpiece operator, lalu ganti mouthpiece probandus dan pandu: napas biasa 3 kali, tarik napas sedalam-dalamnya, hembuskan perlahan sampai habis.',k:'Saat inspirasi maksimal diafragma turun dan mendatar, paru mencapai TLC; lalu kembali perlahan menuju RV.',m:'svc',f:'breath'},
    {t:'Manuver 2: paksa (KVP)',d:'Jelaskan bedanya: hembusan dihentakkan. Demonstrasikan ulang dengan mouthpiece operator, ganti ke mouthpiece probandus, lalu pandu dengan suara keras dan gestur penuh semangat.',say:'Siap-siap Pak, tarik napas panjang, buang HENTAKKAN... terus... terus... terus... ya cukup!',k:'Semangat dan instruksi operator menentukan usaha maksimal pasien; hentakan yang ragu menurunkan VEP1 dan APE.',m:'fvc',f:'breath'},
    {t:'Nilai akseptabilitas dan repeatabilitas',d:'Kumpulkan minimal 3 manuver yang dapat diterima (akseptabel): mulai tegas dengan BEV ≤5% KVP atau ≤0,100 L, tanpa batuk di detik pertama, tanpa penutupan glotis atau kebocoran, dan akhir ekspirasi berupa plateau <0,025 L selama ≥1 detik. Repeatabilitas: selisih dua nilai KVP tertinggi dan dua nilai VEP1 tertinggi ≤0,150 L.',k:'Pada kurva arus–volume, puncak APE tajam di awal dan kurva turun sampai menyentuh sumbu volume.',m:'fvc',f:'breath'},
    {t:'Batas pengulangan dan penutup',d:'Umumnya tidak lebih dari 8 manuver paksa pada dewasa; bila kriteria belum terpenuhi, ulangi di hari lain. Tentukan perlu tidaknya uji bronkodilator sesuai indikasi klinis. Buang mouthpiece, cuci tangan 6 langkah, buat dan cetak laporan, lalu sampaikan hasil ke pasien.',k:'Uji bronkodilator: ulang spirometri 10–15 menit setelah salbutamol 400 µg (IDT + spacer); ERS/ATS 2022: positif bila VEP1 atau KVP naik >10% dari nilai prediksi.',m:'rest',f:'none'},    {t:'Interpretasi hasil',d:'Pilih pola contoh di atas, perhatikan bentuk kedua kurva, lalu kirim nilainya ke kalkulator untuk interpretasi lengkap.',m:'fvc',f:'breath',interp:1}
  ];
  const INTERP={n:'Normal: VEP1/KVP ≥0,70, KVP dan VEP1 ≥80% prediksi; kurva arus–volume berbentuk segitiga.',o:'Obstruktif: VEP1/KVP <0,70 dan kurva arus–volume cekung (scooping) setelah puncak.',r:'Restriktif: KVP kecil dengan rasio normal atau tinggi; kurva sempit namun bentuknya terjaga. Konfirmasi dengan TLC.'};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let i=0,pk='n',quiz=null,t0=performance.now(),raf=0;
  const P=()=>SPIRO_PRESETS[pk];
  const vols=()=>{const p=P(),r=spiroResult(p),tlc=p.rv+r.fvc*p.vcF;return {p,r,tlc,frc:p.rv+.38*p.fvc,vc:r.fvc*p.vcF};};
  const DUR={rest:1,tidal:7.5,svc:19.5,fvc:18.5};
  function state(mode,t){
    const {p,r,tlc,frc,vc}=vols(), tid=x=>frc+.25*(1-Math.cos(2*Math.PI*x/3.75));
    if(mode==='rest') return {v:frc,ph:'Istirahat'};
    if(mode==='tidal'||t<7.5) return {v:tid(t%7.5),ph:'Napas biasa'};
    if(t<9.5) return {v:frc+(tlc-frc)*ease((t-7.5)/2),ph:'Tarik napas sedalam-dalamnya'};
    if(t<10) return {v:tlc,ph:'TLC, tahan sebentar'};
    if(mode==='fvc'){
      if(t<16) return {v:tlc-spVexp(p,t-10),ph:t<11?'HENTAKKAN!':'Terus... terus...'};
      const e=tlc-r.fvc; return {v:e+(frc-e)*ease((t-16)/2.5),ph:'Ya cukup, napas kembali'};
    }
    if(t<17){const u=(t-10)/7;return {v:tlc-vc*(1-(1-u)**2),ph:'Hembuskan perlahan sampai habis'};}
    const e=tlc-vc; return {v:e+(frc-e)*ease((t-17)/2.5),ph:'Napas kembali'};
  }
  function drawFig(v,ph){
    const {p,tlc}=vols(), lo=Math.min(p.rv,1.0), f=Math.max(0,Math.min(1,(v-lo)/(6.6-lo)));
    const sx=.86+.16*f, sy=.78+.3*f, yb=122+106*sy, h=26-16*f;
    $('spLung').setAttribute('transform',`translate(164 122) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-164 -122)`);
    $('spDia').setAttribute('d',`M122,${yb.toFixed(1)} Q164,${(yb-2*h).toFixed(1)} 206,${yb.toFixed(1)}`);
    $('spDiaLbl').setAttribute('y',(yb+16).toFixed(0));
    $('spPhase').textContent=ph;
    const near=(a,b)=>Math.abs(a-b)<.08;
    $('spVolLbl').textContent=near(v,tlc)?'TLC: diafragma turun':v<=p.rv+.15?'Menuju RV: diafragma naik':'';
  }
  function axis(svg,W,H,m,xmax,ymax,xl,yl,xs,ys){
    let g='';
    for(let x=0;x<=xmax+1e-9;x+=xs){const X=m.l+x/xmax*(W-m.l-m.r);g+=`<path d="M${X},${H-m.b}V${m.t}" stroke="var(--line)"/><text x="${X}" y="${H-m.b+16}" text-anchor="middle">${+x.toFixed(1)}</text>`;}
    for(let y=0;y<=ymax+1e-9;y+=ys){const Y=H-m.b-y/ymax*(H-m.t-m.b);g+=`<path d="M${m.l},${Y}H${W-m.r}" stroke="var(--line)"/><text x="${m.l-6}" y="${Y+4}" text-anchor="end">${+y.toFixed(1)}</text>`;}
    g+=`<text x="${W-m.r}" y="${H-4}" text-anchor="end">${xl}</text><text x="${m.l}" y="${m.t-6}">${yl}</text>`;
    return g;
  }
  function drawGraphs(mode,t){
    const vt=$('spVT'),fv=$('spFV'); if(!vt.clientWidth) return;
    const {p,r,tlc}=vols(), D=DUR[mode];
    // volume-time
    {const W=vt.clientWidth,H=vt.clientHeight,m={l:34,r:12,t:18,b:30},xmax=mode==='rest'?18:Math.ceil(D/2)*2,ymax=7;
     const X=x=>m.l+x/xmax*(W-m.l-m.r),Y=y=>H-m.b-y/ymax*(H-m.t-m.b);
     let g=axis(vt,W,H,m,xmax,ymax,'detik','L',W<380?6:2,1);
     g+=`<path d="M${m.l},${Y(tlc)}H${W-m.r}" stroke="var(--red)" stroke-dasharray="4 4"/><text x="${W-m.r}" y="${Y(tlc)-5}" text-anchor="end" class="red b">TLC</text>`;
     g+=`<path d="M${m.l},${Y(p.rv)}H${W-m.r}" stroke="var(--blue)" stroke-dasharray="4 4"/><text x="${W-m.r}" y="${Y(p.rv)+15}" text-anchor="end" class="blue b">RV</text>`;
     if(mode!=='rest'){let d='';for(let s=0;s<=t;s+=.04){d+=(d?'L':'M')+X(s).toFixed(1)+','+Y(state(mode,s).v).toFixed(1);}
       g+=`<path d="${d}" fill="none" stroke="var(--blue)" stroke-width="2.6" stroke-linejoin="round"/>`;
       const c=state(mode,Math.min(t,D));g+=`<circle cx="${X(Math.min(t,D))}" cy="${Y(c.v)}" r="5" fill="var(--red)"/>`;
       if(mode==='fvc'&&t>=11){g+=`<path d="M${X(11)},${Y(tlc)}V${Y(tlc-r.fev1)}" stroke="var(--red)" stroke-width="2"/><text x="${X(11)+6}" y="${Y(tlc-r.fev1/2)}" class="red b">VEP1</text>`;}
       if(mode==='fvc'&&t>=16){g+=`<path d="M${X(16.2)},${Y(tlc)}V${Y(tlc-r.fvc)}" stroke="var(--ink)" stroke-width="2"/><text x="${X(16.2)+6}" y="${Y(tlc-r.fvc/2)}" class="b">KVP</text>`;}
     } else g+=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Kurva muncul saat napas dimulai</text>`;
     vt.innerHTML=g;}
    // flow-volume
    {const W=fv.clientWidth,H=fv.clientHeight,m={l:34,r:12,t:18,b:30},xmax=5,ymax=10;
     const X=x=>m.l+x/xmax*(W-m.l-m.r),Y=y=>H-m.b-y/ymax*(H-m.t-m.b);
     let g=axis(fv,W,H,m,xmax,ymax,'volume (L)','L/detik',1,2);
     const curve=(Q,tend)=>{let d='';for(let s=0;s<=tend;s+=.02){const fl=(spVexp(Q,s+.01)-spVexp(Q,Math.max(0,s-.01)))/(s<.01?.01+s:.02)*(1-Math.exp(-s/.05));d+=(d?'L':'M')+X(spVexp(Q,s)).toFixed(1)+','+Y(fl).toFixed(1);}return d;};
     if(pk!=='n'||quiz) g+=`<path d="${curve(SPIRO_PRESETS.n,6)}" fill="none" stroke="var(--muted)" stroke-dasharray="5 4" stroke-width="1.6"/><text x="${X(3.2)}" y="${Y(5.2)}" class="sm">Normal</text>`;
     if(mode==='fvc'&&t>10){const te=Math.min(t-10,6);g+=`<path d="${curve(p,te)}" fill="none" stroke="var(--red)" stroke-width="2.8" stroke-linejoin="round"/>`;
       if(te>.15) g+=`<text x="${X(spVexp(p,.06))+8}" y="${Y(r.pef)-4}" class="red b">APE</text>`;}
     else if(mode!=='fvc') g+=`<text x="${W/2}" y="${H/2}" text-anchor="middle">Muncul saat manuver paksa</text>`;
     fv.innerHTML=g;}
  }
  function frame(now){
    raf=0; const s=STEPS[i]; if(!$('view-spiro').classList.contains('active')) return;
    const D=DUR[s.m]; let t=reduce.matches?D:((now-t0)/1000)%(D+1.5);
    if(t>D) t=D;
    const st=state(s.m,reduce.matches?0:t);
    drawFig(st.v,reduce.matches?'Diam (gerak dikurangi)':st.ph);
    $('spFlow').setAttribute('opacity',st.ph.startsWith('HENT')||st.ph.startsWith('Terus')||st.ph.startsWith('Hembus')?'.9':'0');
    drawGraphs(s.m,t);
    if(!reduce.matches&&s.m!=='rest') raf=requestAnimationFrame(frame);
  }
  const kick=()=>{t0=performance.now(); if(!raf) raf=requestAnimationFrame(frame);};
  function vals(){const r=spiroResult(P());
    $('spVals').innerHTML=`<div><span>VEP1</span><b>${r.fev1.toFixed(2)} L</b><small>${(r.fev1/SPIRO_PRED.fev1*100).toFixed(0)}% prediksi</small></div><div><span>KVP</span><b>${r.fvc.toFixed(2)} L</b><small>${(r.fvc/SPIRO_PRED.fvc*100).toFixed(0)}% prediksi</small></div><div><span>VEP1/KVP</span><b>${(r.ratio*100).toFixed(0)}%</b><small>${r.ratio<.7?'&lt;70%':'≥70%'}</small></div><div><span>APE</span><b>${r.pef.toFixed(1)} L/dtk</b><small>aliran puncak</small></div>`;
    $('spPat').textContent=P().name+', prediksi VEP1 3,40 L, KVP 4,20 L';}
  function render(){
    const s=STEPS[i];
    $('spFig').dataset.f=s.f;
    const k=s.interp?INTERP[pk]:s.k;
    $('spStep').innerHTML=`<div class="st-top"><span class="pill badge-prussian up">Fase ${i+1}</span><span class="st-sc">${quiz?'Uji Diri':P().name}</span></div><h3>${s.t}</h3><p>${s.d}</p>`+(s.say?`<div class="ctt-say">“${s.say}”</div>`:'')+(k?`<div class="ctt-key"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></svg><span>${k}</span></div>`:'');
    $('spCount').textContent=`Fase ${i+1} / ${STEPS.length}`;
    $('spBar').style.width=((i+1)/STEPS.length*100)+'%';
    $('spPrev').disabled=i===0; $('spNext').disabled=i===STEPS.length-1;
    $('spList').innerHTML=STEPS.map((x,j)=>`<li><button type="button" data-j="${j}" class="${j<i?'done':''}"${j===i?' aria-current="step"':''}><b>${j+1}</b><span>${x.t}</span></button></li>`).join('');
    vals(); showQuiz(); $('spTagFV').textContent=quiz?'Pola ?':PN[pk]; kick();
  }
  const go=n=>{i=Math.max(0,Math.min(STEPS.length-1,n));render();};
  const PN={n:'Normal',o:'Obstruktif',r:'Restriktif'};
  const btns=()=>document.querySelectorAll('#view-spiro .ctt-sc button');
  function setPk(k){pk=k; btns().forEach(x=>{const on=!quiz&&x.dataset.p===k;x.classList.toggle('active',on);x.setAttribute('aria-pressed',on);});
    $('spTagFV').textContent=quiz?'Pola ?':PN[k];}
  function showQuiz(){const q=$('spQuiz'),on=!!quiz;
    q.hidden=!on; $('spPat').hidden=on; $('spVals').hidden=on&&!quiz.ans; $('spQuizBtn').setAttribute('aria-pressed',on);
    $('spQuizBtn').textContent=on?'Keluar Uji Diri':'Uji Diri: Tebak Pola';
    if(!on) return;
    q.innerHTML=`<p class="tn-note"><b>Tebak pola kurva ini.</b> Lihat bentuk kurva arus–volume dibanding garis putus-putus normal dan panjang kurva volume–waktu.</p><div class="seg-row" role="group" aria-label="Jawaban">${Object.keys(PN).map(k=>`<button type="button" class="seg-btn" data-a="${k}">${PN[k]}</button>`).join('')}</div>`+(quiz.ans?`<div class="ctt-key${quiz.ans===pk?'':' warn'}" role="status"><span><b>${quiz.ans===pk?'Benar':'Belum tepat, jawabannya '+PN[pk]}.</b> ${INTERP[pk]}</span></div><button type="button" class="btn-ghost" data-a="next">Soal berikutnya</button>`:'');}
  function startQuiz(){const ks=Object.keys(PN).filter(k=>k!==pk); quiz={}; setPk(ks[Math.floor(Math.random()*ks.length)]); go(5);}
  $('spQuizBtn').addEventListener('click',()=>{ if(quiz){quiz=null;setPk(pk);render();} else startQuiz(); });
  $('spQuiz').addEventListener('click',e=>{const b=e.target.closest('button[data-a]'); if(!b) return;
    if(b.dataset.a==='next'){startQuiz();return;} if(quiz.ans) return; quiz.ans=b.dataset.a; setPk(pk); render(); $('spQuiz').querySelector('[role=status]')?.focus?.();});
  $('spPrev').addEventListener('click',()=>{go(i-1);});
  $('spNext').addEventListener('click',()=>{go(i+1);});
  $('spList').addEventListener('click',e=>{const b=e.target.closest('button[data-j]');if(b){go(+b.dataset.j);}});
  document.querySelectorAll('#view-spiro .ctt-sc button').forEach(b=>b.addEventListener('click',()=>{
    quiz=null; setPk(b.dataset.p); render();
  }));
  document.addEventListener('keydown',e=>{
    if(!$('view-spiro').classList.contains('active')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if(e.key==='ArrowRight'){go(i+1);} else if(e.key==='ArrowLeft'){go(i-1);}
  });
  $('spSend').addEventListener('click',()=>{
    const r=spiroResult(P());
    openCustom('spirometry');
    const set=(id,v)=>{const el=$(id); if(el) el.value=v;};
    set('spFevPre',r.fev1.toFixed(2)); set('spFvcPre',r.fvc.toFixed(2)); set('spFevPred',SPIRO_PRED.fev1.toFixed(2)); set('spFvcPred',SPIRO_PRED.fvc.toFixed(2));
    calcSpirometry();
  });
  const spRO=new ResizeObserver(()=>{if($('view-spiro').classList.contains('active')) kick();});
  spRO.observe($('spVT'));
  new MutationObserver(()=>{if($('view-spiro').classList.contains('active')) kick();}).observe($('view-spiro'),{attributes:true,attributeFilter:['class']});
  render();
}
// ---------- Tutorial USG toraks ----------
{
  const $=id=>document.getElementById(id), V=$('view-usg'), W=320, H=260, PL=84, AL=PL*2;
  const PAT={
    n:{n:'Paru normal',m:'Tanda pantai',c:'',v:[['Geseran paru','Ada','pleura berkilau bergerak'],['Artefak','Garis A','berjarak sama dari pleura'],['Mode M','Tanda pantai','pasir di bawah pleura'],['Arti','Paru terisi udara','di titik yang diperiksa']],x:'Geseran paru ada dengan garis A. Pneumotoraks dapat disingkirkan pada titik yang diperiksa.'},
    ptx:{n:'Pneumotoraks',m:'Tanda kode batang',c:'ptx',v:[['Geseran paru','Tidak ada','pleura diam'],['Artefak','Garis A','tanpa garis B'],['Mode M','Kode batang','garis sejajar'],['Langkah lanjut','Cari titik paru','geser ke lateral']],x:'Geseran paru hilang, hanya garis A, dan mode M berpola kode batang. Pastikan dengan titik paru.'},
    lp:{n:'Titik paru',m:'Pantai dan kode batang bergantian',c:'ptx',v:[['Geseran paru','Hilang timbul','mengikuti napas'],['Artefak','Garis A','pada kedua sisi'],['Mode M','Berselang-seling','pantai lalu kode batang'],['Arti','Memastikan pneumotoraks','spesifisitas 100% pada studi BLUE']],x:'Batas antara paru yang menempel dan udara pleura bergerak mengikuti napas. Titik paru memastikan pneumotoraks.'},
    b:{n:'Sindrom interstisial',m:'Pasir dengan garis tegak',c:'ild',v:[['Geseran paru','Ada','hilang bila radang berat'],['Artefak','Garis B ≥3','per sela iga, sampai dasar layar'],['Garis A','Terhapus','oleh garis B'],['Arti','Edema, ILD, pneumonia','nilai sebaran dan pleura']],x:'Tiga atau lebih garis B tegak dari pleura sampai dasar layar dan menghapus garis A.'},
    kon:{n:'Konsolidasi',m:'Tanpa tanda sinusoid',c:'pneumonia',v:[['Ekotekstur','Seperti hati','hepatisasi'],['Batas dalam','Tidak rata','tanda robekan'],['Bronkogram udara','Dinamik','bergerak saat inspirasi'],['Arti','Pneumonia','statik: pikirkan atelektasis']],x:'Jaringan menyerupai hati dengan bronkogram udara yang bergerak dan batas dalam tidak rata.'},
    ef:{n:'Efusi sederhana',m:'Tanda sinusoid',c:'pleura',v:[['Isi','Anekoik','homogen, tanpa sekat'],['Batas','Tanda segi empat','pleura, iga, dan garis paru'],['Mode M','Tanda sinusoid','garis paru mendekat saat inspirasi'],['Arti','Transudat atau eksudat','perlu analisis cairan']],x:'Ruang anekoik antara pleura parietal dan garis paru; garis paru mendekat saat inspirasi (tanda sinusoid).'},
    emp:{n:'Efusi bersepta',m:'Garis paru hampir diam',c:'pleura',v:[['Isi','Ekogenik','gema halus melayang'],['Sekat','Ada','fibrin membentuk kantong'],['Mode M','Sinusoid lemah','cairan kental atau terlokulasi'],['Arti','Eksudat','curiga infeksi pleura atau empiem']],x:'Cairan ekogenik bersekat menunjukkan eksudat. Curigai infeksi pleura, lalu ambil cairan untuk pH dan biakan.'}
  };
  PAT.cur={n:'Batas paru dan diafragma',m:'Paru dan organ bergantian',c:'',v:[['Tanda tirai','Ada','paru menutupi organ saat inspirasi'],['Diafragma','Bergerak','garis terang di atas hati atau limpa'],['Cairan','Tidak ada','tanpa ruang gelap'],['Arti','Tanpa efusi','di titik yang diperiksa']],x:'Tepi paru turun menutupi hati atau limpa saat inspirasi (tanda tirai). Tidak ada cairan di atas diafragma.'};
  // Kasus menentukan pola di tiap titik; titik yang tidak disebut tampak normal
  const SC={
    n:{n:'Paru normal',x:'Geseran paru dan garis A di semua titik, tanda tirai di posterolateral.'},
    ptx:{n:'Pneumotoraks kanan',at:{r1:'ptx',r2:'ptx',r3:'lp'},x:'Udara terkumpul di anterior pada pasien telentang, titik paru di lateral, dan paru masih menempel di zona 4.'},
    b:{n:'Sindrom interstisial difus',x:'Garis B di kedua sisi, misalnya pada edema paru atau ILD.'},
    kon:{n:'Pneumonia lobus bawah kanan',at:{r3:'b',r4:'kon',pl:'kon'},x:'Konsolidasi di zona 4 dan posterolateral kanan, dengan garis B setempat di zona 3.'},
    ef:{n:'Efusi sederhana kanan',at:{r4:'ef',pl:'ef'},x:'Cairan anekoik di bagian bawah; bagian anterior normal.'},
    emp:{n:'Efusi bersepta kanan',at:{r4:'emp',pl:'emp'},x:'Cairan ekogenik bersekat di bagian bawah; bagian anterior normal.'}
  };
  const patAt=(c,z)=>c==='b'?'b':(SC[c].at||{})[z]||(z==='pl'||z==='pk'?'cur':'n');
  const Z={r1:[96,124,'Zona 1 kanan','Anterior atas, garis midklavikula. Tempat udara terkumpul pada pasien telentang.'],r2:[104,196,'Zona 2 kanan','Anterior bawah. Nilai garis A dan garis B.'],r3:[62,150,'Zona 3 kanan','Lateral atas, garis aksilaris. Geser dari anterior untuk mencari titik paru.'],l3:[258,150,'Zona 3 kiri','Lateral atas, garis aksilaris.'],r4:[62,214,'Zona 4 kanan','Lateral bawah, dekat diafragma.'],l1:[224,124,'Zona 1 kiri','Anterior atas, garis midklavikula.'],l2:[216,196,'Zona 2 kiri','Anterior bawah, dekat jantung. Denyut jantung ikut menggerakkan garis pleura (denyut paru).'],l4:[258,214,'Zona 4 kiri','Lateral bawah, dekat diafragma dan limpa.'],pk:[270,264,'Posterolateral kiri','Di belakang garis aksilaris posterior, tepat di atas diafragma. Kenali limpa sebagai patokan.'],pl:[50,264,'Posterolateral kanan','Di belakang garis aksilaris posterior, tepat di atas diafragma. Tempat cairan dan konsolidasi terkumpul.']};
  const STEPS=[
    {t:'Indikasi dan persiapan',p:'n',z:'r1',d:'Indikasi: sesak napas akut, trauma toraks, dugaan efusi pleura atau pneumotoraks, serta panduan torakosentesis dan pemasangan selang dada. Perkenalkan diri, jelaskan tujuan, minta persetujuan, dan cuci tangan. Posisi pasien telentang atau setengah duduk; untuk efusi, pasien duduk membungkuk.',k:'Pada pasien tidak stabil, USG dikerjakan di tempat tidur tanpa menunda resusitasi.'},
    {t:'Pilih probe dan atur alat',p:'n',z:'r1',d:'Probe linear frekuensi tinggi untuk garis pleura dan pneumotoraks; probe konveks frekuensi rendah untuk efusi, konsolidasi, dan diafragma. Atur kedalaman, letakkan fokus pada garis pleura, lalu matikan penghalus citra (<i>compound</i> dan <i>harmonic imaging</i>) agar artefak terlihat.',k:'Artefak adalah informasi diagnostik pada USG paru. Penghalus citra dapat menghapus garis B.'},
    {t:'Kenali tanda kelelawar',p:'n',z:'r1',d:'Letakkan <i>probe</i> tegak lurus kulit, sejajar sumbu tubuh, penanda ke arah kepala. Cari dua iga dengan bayangan gelap di bawahnya. Garis terang di antara dan sedikit di bawah kedua iga adalah garis pleura.',k:'Tanda kelelawar (<i>bat sign</i>): dua iga sebagai sayap dan garis pleura sebagai badan. Temukan pola ini sebelum menilai yang lain.'},
    {t:'Nilai geseran paru',p:'n',z:'r1',d:'Perhatikan garis pleura selama 2–3 siklus napas. Pada paru normal, pleura viseral bergeser terhadap pleura parietal sehingga garis pleura tampak berkilau dan bergerak. Tanda ini disebut geseran paru (<i>lung sliding</i>).',k:'Geseran paru menyingkirkan pneumotoraks hanya pada titik yang diperiksa; ulangi pada beberapa sela iga.'},
    {t:'Konfirmasi dengan mode M',p:'ptx',z:'r1',d:'Letakkan garis mode M pada pleura di antara dua iga. Paru yang bergeser memberi tanda pantai (<i>seashore sign</i>): garis sejajar di atas pleura dan butiran pasir di bawahnya. Bila tidak ada geseran, seluruh layar menjadi garis sejajar seperti kode batang (<i>barcode sign</i>).',k:'Klik zona 1 kiri pada gambar untuk membandingkan dengan sisi yang normal.'},
    {t:'Cari titik paru',p:'ptx',z:'r3',d:'Bila geseran paru hilang dan tidak ada garis B, geser probe ke lateral dan posterior sepanjang sela iga sampai tampak batas antara paru yang bergeser dan yang diam.',k:'Titik paru (<i>lung point</i>) memastikan pneumotoraks. Letaknya makin lateral pada pneumotoraks yang makin luas, dan tidak ditemukan bila paru kolaps total.'},
    {t:'Bedakan garis A dan garis B',p:'b',z:'r2',d:'Garis A mendatar dan berulang dengan jarak sama dari kulit ke pleura. Garis B tegak, berasal dari pleura, mencapai dasar layar tanpa memudar, bergerak bersama geseran paru, dan menghapus garis A. Positif bila ≥3 garis B pada satu sela iga.',k:'Garis B di kedua sisi pada ≥2 zona mendukung sindrom interstisial difus. Pleura tidak rata lebih mendukung ILD atau pneumonia daripada edema kardiogenik.'},
    {t:'Periksa titik posterolateral: efusi',p:'ef',z:'pl',d:'Letakkan probe di posterolateral, lalu kenali diafragma serta hati atau limpa sebelum menilai cairan. Efusi tampak sebagai ruang gelap di atas diafragma, dibatasi pleura parietal, bayangan dua iga, dan garis paru (tanda segi empat, <i>quad sign</i>). Ukur jarak terlebar antara kedua pleura pada akhir ekspirasi.',k:'Selalu tandai diafragma lebih dulu agar jarum tidak ditusukkan di bawahnya.'},
    {t:'Nilai isi cairan dan sekat',p:'emp',z:'pl',d:'Bedakan cairan anekoik, ekogenik homogen, dan kompleks dengan sekat. Cairan ekogenik atau bersekat menunjukkan eksudat. Cairan anekoik dapat berupa transudat maupun eksudat.',k:'Demam dengan cairan bersekat: lakukan torakosentesis segera untuk pH, glukosa, LDH, dan biakan.'},
    {t:'Nilai konsolidasi',p:'kon',z:'r4',d:'Paru yang terisi cairan radang tampak padat seperti hati. Cari bronkogram udara dan batas dalam yang tidak rata (tanda robekan, <i>shred sign</i>). Periksa aliran darah dengan Doppler warna bila perlu membedakan pneumonia, infark, dan massa.',k:'Bronkogram udara yang bergerak saat inspirasi mendukung pneumonia dan melawan atelektasis obstruktif.'},
    {t:'Rangkum dan laporkan',p:'n',z:'r2',d:'Periksa zona 1–4 dan titik posterolateral pada kedua sisi. Laporkan tiap sisi: geseran paru, garis A atau B, konsolidasi, efusi beserta ukuran dan isinya, serta gerak diafragma. Simpan citra, bersihkan probe, dan cuci tangan.',k:'Tafsirkan bersama klinis. Pola USG yang sama dapat berasal dari penyakit berbeda.'}
  ];
  // Derau berulang dibuat sekali; tekstur digeser untuk meniru gerak paru
  const N=512, noise=new Float32Array(N*N), row=new Float32Array(H); { let s=7; const r=()=>(s=(s*16807)%2147483647)/2147483647; for(let i=0;i<N*N;i++) noise[i]=r(); for(let y=0;y<N;y++) for(let x=0;x<N;x++) noise[y*N+x]=(noise[y*N+x]*2+noise[y*N+(x+1)%N]+noise[y*N+(x+2)%N])/4; for(let y=0;y<H;y++) row[y]=r(); }
  const nz=(x,y)=>noise[((y|0)&511)*N+((x|0)&511)], sp=(x,y)=>.35+1.3*nz(x,y);
  const BX=[92,128,170,214], shred=x=>172+10*Math.sin(x/11)+7*Math.sin(x/4.3+1), breath=t=>Math.sin(t*Math.PI/2), curX=b=>178+48*b;
  const lungY=(k,b)=>k==='ef'?176-20*b:182-4*b, lpX=b=>160+52*b, SEP=[[78,20],[132,-26],[186,24],[232,-18]];
  // Kecerahan 0–255 pada titik mode B; b = fase napas −1 sampai 1
  function px(k,x,y,b,t){
    const dl=Math.abs(x-32), dr=Math.abs(x-288), rib=Math.min(dl,dr), rh=60+rib*rib/70;
    if(rib<44&&y>=rh-2){ return y<rh+5?215*sp(x,y):Math.max(4,24-(y-rh)*.4)*sp(x,y*3); }
    if(y<14) return 120*sp(x,y*2); if(y<34) return (58+26*Math.sin(y*1.3+nz(x/9,y)*3))*sp(x*.6,y*2); if(y<PL-3) return (72+34*Math.sin(y*.95+nz(x/14,3)*4))*sp(x*.5,y*2);
    const slide=k==='ptx'?0:k==='pul'?2.4*Math.sin(t*7.5):k==='lp'?(x<lpX(b)?9*b:0):(k==='ef'||k==='emp'||(k==='cur'&&x>=curX(b)))?0:10*b+(zn==='l2'&&k==='n'?2.6*Math.sin(t*7.5):0), u=x-slide+200;
    if(y<PL+3) return 236*(.62+.6*nz(u*1.5,4));
    const dep=y-PL;
    if(k==='cur'&&x>=curX(b)-3){ // tirai: di kaudal tepi paru tampak diafragma lalu hati atau limpa
      if(x<curX(b)) return 150*Math.exp(-dep/90)*sp(x,y); if(dep<13) return 46*sp(x*.5,y*2); if(dep<16) return 215*(.6+.6*nz(x*1.5,y));
      const v=zn==='pk'?9:Math.min(Math.hypot((x-238-8*b)/15,(dep-66)/7),Math.hypot((x-206-8*b)/8,(dep-118)/5)); return v<1?10:(v<1.25?120:66*Math.exp(-dep/260))*sp(x-8*b,y);
    }
    if(k==='ef'||k==='emp'){
      const L=lungY(k,b)+(k==='emp'?4*Math.sin(x/17):3*Math.sin(x/30));
      if(Math.abs(y-L)<2.6) return 225*(.6+.6*nz(x*1.5,y));
      if(y>L) return (52*Math.exp(-(y-L)/60)+(((x+40)%58)<7?80:0))*sp(x,y);
      if(k==='ef') return 5+5*nz(x,y);
      for(const [sx,bow] of SEP){ const q=(y-PL)/(L-PL), cx=sx+bow*Math.sin(q*3.1)+3*Math.sin(t*1.7+sx); if(Math.abs(x-cx)<1.7) return 165*sp(x,y); }
      if(Math.abs(y-(132+9*Math.sin(x/21)+2*Math.sin(t*1.4)))<1.4) return 140*sp(x,y);
      return 34*sp(x+6*Math.sin(t*.8+y/20),y+4*Math.sin(t*.6+x/24));
    }
    if(k==='kon'){
      const S=shred(u);
      if(y>S+3) return (70*Math.exp(-(y-S)/55)+(Math.sin(u/7)>.55?95:0))*sp(u,y);
      if(y>S-2) return 220*sp(u,y);
      const ax=118+dep*.42, ax2=206-dep*.3, mv=((dep-10*b)%17+17)%17; if(dep>14&&dep<72&&(Math.abs(u-200-ax)<2.4||Math.abs(u-200-ax2)<2.4)&&mv<10) return 235*sp(u,y);
      return 88*sp(u*.7,y);
    }
    if(k==='b'){ let g=30*Math.exp(-dep/90)*sp(u,y); BX.forEach((c,i)=>{ const w=3+dep*.028+i%2, d=Math.abs(u-200-c)/w; if(d<2.2) g+=190*Math.exp(-d*d)*(.7+.5*nz(u,y)); }); return g; }
    let g=(64*Math.exp(-dep/62)+8)*sp(u,y);
    const fade=Math.max(0,1-Math.pow((x-160)/104,4)); if(Math.abs(y-AL)<2.2) g+=120*fade; if(Math.abs(y-AL-PL)<2) g+=55*fade; return g;
  }
  // Satu kolom mode M pada waktu t: di atas pleura selalu garis sejajar
  function mpx(k,y,t,c){
    const st=(40+130*row[y]*row[y])*(y<14?1.1:.8), b=breath(t), sand=e=>(120*Math.exp(-(y-PL)/110)+14)*(.15+1.7*nz(c*7+y*3+e,y*5+c*13));
    if(y<PL-2) return st; if(y<PL+3) return 230;
    if(k==='cur'&&curX(b)<160) return y-PL<13?st*.6:y-PL<16?215:62*sp(c*.4+y*.7,y); if(k==='ptx') return st*.9*Math.exp(-(y-PL)/190); if(k==='lp') return lpX(b)>160?sand(0):st*.9*Math.exp(-(y-PL)/190);
    if(k==='ef'||k==='emp'){ const L=lungY(k,b); return Math.abs(y-L)<2.6?225:y<L?(k==='ef'?7:34*sp(c*3,y)):sand(5)*.6; }
    if(k==='kon') return y<172?88*sp(c*2,y):sand(9)*.8; if(k==='b') return sand(3)*(.6+.9*(b>0?1:.35)); return sand(0);
  }
  const cb=$('usB').getContext('2d'), cm=$('usM').getContext('2d'), ib=cb.createImageData(W,H), im=cm.createImageData(W,H), ix=cb.createImageData(W,H);
  const put=(I,x,y,v)=>{ const o=(y*W+x)*4, q=v>255?255:v; I.data[o]=q; I.data[o+1]=q; I.data[o+2]=Math.min(255,q*1.04+3); I.data[o+3]=255; };
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let i=0, sc='n', zn='r1', pk='n', seen={}, quiz=null, raf=0, last=0, t=1, pause=reduce.matches, col=0;
  const tag=(c,s,x,y,a)=>{ c.font='600 11.5px Figtree,system-ui,sans-serif'; c.textAlign=a||'left'; c.lineWidth=3.5; c.lineJoin='round'; c.strokeStyle='rgba(0,0,0,.85)'; c.strokeText(s,x,y); c.fillStyle='#ffe08a'; c.fillText(s,x,y); };
  function labels(b,cx){
    if(!cx&&quiz&&!quiz.ans) return; cx=cx||cb; tag(cx,'Iga',12,54); tag(cx,'Bayangan iga',6,238);
    if(pk==='ef'||pk==='emp'){ const L=lungY(pk,b); tag(cx,'Pleura parietal',160,PL-7,'center'); tag(cx,pk==='ef'?'Cairan anekoik':'Cairan bersekat',160,PL+34,'center'); tag(cx,'Garis paru',160,L+18,'center'); return; }
    tag(cx,'Garis pleura',160,PL-7,'center'); if(pk==='b') tag(cx,'Garis B',160,232,'center'); else if(pk==='cur'){ const x=curX(b); tag(cx,'Paru',x/2+22,PL+40,'center'); tag(cx,'Diafragma',Math.min(262,x+48),PL+34,'center'); tag(cx,zn==='pk'?'Limpa':'Hati',Math.min(262,x+48),PL+98,'center'); } else if(pk==='kon'){ tag(cx,'Bronkogram udara',160,PL+26,'center'); tag(cx,'Batas tidak rata',160,206,'center'); } else tag(cx,'Garis A',160,AL-7,'center');
    if(pk==='lp'){ const x=lpX(b); cx.strokeStyle='#ff8a8a'; cx.setLineDash([4,4]); cx.lineWidth=1.5; cx.beginPath(); cx.moveTo(x,PL+4); cx.lineTo(x,H); cx.stroke(); cx.setLineDash([]); tag(cx,'Titik paru',x,PL+22,'center'); }
  }
  usg={PAT:{...PAT,pul:{n:'Denyut paru tanpa geseran',x:'Garis pleura tidak bergeser, tetapi berdenyut mengikuti jantung. Pleura masih menempel sehingga pneumotoraks tersingkir di titik ini; pikirkan paru yang tidak berventilasi, misalnya intubasi satu paru.'}},
    draw(cv,k,z,tt,lab){ const p0=pk, z0=zn, b=breath(tt), c=cv.getContext('2d'); pk=k; zn=z; for(let y=0;y<H;y++) for(let x=0;x<W;x++) put(ix,x,y,px(k,x,y,b,tt)); c.putImageData(ix,0,0); if(lab) labels(b,c); pk=p0; zn=z0; }};
  function drawB(){ const b=breath(t); for(let y=0;y<H;y++) for(let x=0;x<W;x++) put(ib,x,y,px(pk,x,y,b,t)); cb.putImageData(ib,0,0); labels(b); $('usLung').style.transform=`scale(${1+.012*b},${1+.03*b})`; }
  const mCol=(x,tt)=>{ col++; for(let y=0;y<H;y++) put(im,x,y,mpx(pk,y,tt,col)); };
  function drawM(){ cm.putImageData(im,0,0); if(quiz&&!quiz.ans) return; tag(cm,'Pleura',6,PL-7); tag(cm,PAT[pk].m,160,H-12,'center'); }
  const DT=.045; // detik per kolom mode M; lebar layar sekitar 14 detik
  const fillM=()=>{ for(let x=0;x<W;x++) mCol(x,t-(W-1-x)*DT); };
  function shiftM(n){ const d=im.data; for(let y=0;y<H;y++){ const o=y*W*4; d.copyWithin(o,o+n*4,o+W*4); } for(let j=0;j<n;j++) mCol(W-n+j,t-(n-1-j)*DT); }
  const active=()=>V.classList.contains('active');
  function frame(now){
    raf=0; if(!active()||pause) return;
    if(now-last>=DT*1000){ const n=last?Math.min(4,Math.round((now-last)/(DT*1000))):1; last=now; t+=n*DT; shiftM(n); drawB(); drawM(); }
    raf=requestAnimationFrame(frame);
  }
  const kick=()=>{ if(!active()) return; fillM(); drawB(); drawM(); last=0; if(!raf&&!pause) raf=requestAnimationFrame(frame); };
  const btns=()=>V.querySelectorAll('.ctt-sc button'), PTS=['r1','r2','r3','r4','pl','l1','l2','l3','l4','pk'];
  // Gambar penyakit di atas paru; disembunyikan selama uji diri belum dijawab
  const DZ={n:'',ptx:'<path class="us-air" d="M140,104 C112,92 84,112 72,150 C62,186 58,220 60,250 C90,236 118,232 142,240 C146,200 146,140 140,104Z"/><path class="us-lg" d="M141,120 C122,116 106,132 98,158 C86,190 68,212 62,248 C90,236 118,232 142,240 C146,205 146,150 141,120Z"/>',
    b:'<path class="us-b" d="M84,140V228M100,120V222M118,112V222M134,116V226M186,118V206M204,112V222M222,120V226M238,140V230"/>',
    kon:'<path class="us-kon" d="M64,216 C80,196 108,200 118,214 C122,224 118,230 112,232 C92,234 74,240 60,250Z"/>',
    ef:'<path class="us-ef" d="M60,250 C90,236 118,232 142,240 L143,226 C116,226 82,212 64,190 Z"/>',
    emp:'<path class="us-ef emp" d="M60,250 C90,236 118,232 142,240 L143,222 C116,222 82,206 64,184 Z"/><path class="us-sep" d="M76,206 L72,242M94,216 L96,234M114,222 L110,232"/>'};
  function show(){
    pk=patAt(sc,zn); seen[zn]=pk;
    const P=PAT[pk], S=SC[sc], z=Z[zn], hid=quiz&&!quiz.ans, ab=x=>x!=='n'&&x!=='cur', done=PTS.filter(x=>seen[x]);
    btns().forEach(x=>{ const on=!quiz&&(x.dataset.p==='lp'?pk==='lp':x.dataset.p===sc&&pk!=='lp'); x.classList.toggle('active',on); x.setAttribute('aria-pressed',on); });
    V.querySelectorAll('.uz').forEach(g=>{ const k=g.dataset.z, f=seen[k]; g.classList.toggle('on',k===zn); g.classList.toggle('sn',!!f); g.classList.toggle('ab',!hid&&!!f&&ab(f)); g.setAttribute('aria-pressed',k===zn); });
    $('usProbe').style.transform=`translate(${z[0]}px,${z[1]}px) rotate(${zn[0]==='r'||zn==='pl'?(z[0]<70?-52:0):(z[0]>250?52:0)}deg)`;
    $('usZone').textContent=z[2]; $('usZoneTx').textContent=z[3];
    $('usDz').innerHTML=hid?'':DZ[sc]; $('usLung').classList.toggle('ptx',!hid&&sc==='ptx');
    $('usSeen').innerHTML=`<b>${done.length} dari ${PTS.length} titik diperiksa.</b> `+(hid?'Klik titik lain untuk membandingkan sisi kanan dan kiri.':`${S.n}: ${S.x}`+(ab(pk)||sc==='n'?'':' Titik ini normal; klik titik lain untuk menemukan kelainannya.'));
    $('usTagB').textContent=hid?'Temuan ?':P.n; $('usTagM').textContent=hid?'?':P.m; $('usFT').textContent=hid?'Klik titik pemeriksaan, lalu tentukan diagnosisnya':z[2]+': '+P.n;
    $('usB').setAttribute('aria-label',hid?'Citra mode B tanpa label':'Mode B: '+P.x); $('usM').setAttribute('aria-label',hid?'Citra mode M tanpa label':'Mode M: '+P.m);
    $('usVals').hidden=hid; $('usVals').innerHTML=P.v.map(([a,b,c])=>`<div><span>${a}</span><b>${b}</b><small>${c}</small></div>`).join('');
    const q=$('usQuiz'); q.hidden=!quiz; $('usQuizBtn').setAttribute('aria-pressed',!!quiz); $('usQuizBtn').textContent=quiz?'Keluar Uji Diri':'Uji Diri: Tebak Kasus'; $('usSend').disabled=hid||!P.c;
    if(quiz) q.innerHTML=`<div class="seg-row" role="group" aria-label="Jawaban">${Object.keys(SC).map(k=>`<button type="button" class="seg-btn" data-a="${k}">${SC[k].n}</button>`).join('')}</div>`+(quiz.ans?`<div class="ctt-key${quiz.ans===sc?'':' warn'}" role="status"><span><b>${quiz.ans===sc?'Benar':'Belum tepat, jawabannya '+S.n.toLowerCase()}.</b> ${S.x}</span></div><button type="button" class="btn-primary" data-a="next">Kasus Berikutnya</button>`:'');
    kick();
  }
  const setCase=(c,z)=>{ if(c!==sc) seen={}; sc=c; if(z) zn=z; };
  function render(){
    const s=STEPS[i];
    $('usStep').innerHTML=`<div class="st-top"><span class="pill badge-prussian up">Langkah ${i+1}</span></div><h3>${s.t}</h3><p>${s.d}</p><div class="ctt-key"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/></svg><span>${s.k}</span></div>`;
    $('usCount').textContent=`Langkah ${i+1} / ${STEPS.length}`; $('usBar').style.width=((i+1)/STEPS.length*100)+'%'; $('usPrev').disabled=i===0; $('usNext').disabled=i===STEPS.length-1;
    $('usList').innerHTML=STEPS.map((x,j)=>`<li><button type="button" data-j="${j}" class="${j<i?'done':''}"${j===i?' aria-current="step"':''}><b>${j+1}</b><span>${x.t}</span></button></li>`).join('');
    show();
  }
  const go=n=>{ i=Math.max(0,Math.min(STEPS.length-1,n)); quiz=null; setCase(STEPS[i].p,STEPS[i].z); render(); };
  const startQuiz=()=>{ const ks=Object.keys(SC).filter(k=>k!==sc); quiz={}; seen={}; sc=ks[Math.floor(Math.random()*ks.length)]; zn='r1'; show(); };
  const setPause=v=>{ pause=v; $('usPlay').textContent=v?'Putar':'Jeda'; $('usPlay').setAttribute('aria-pressed',v); if(!v) kick(); };
  // Tombol kasus memindahkan probe ke titik dengan kelainan utama
  const BEST={n:'r1',ptx:'r1',lp:'r3',b:'r2',kon:'r4',ef:'pl',emp:'pl'};
  btns().forEach(b=>b.addEventListener('click',()=>{ const p=b.dataset.p; quiz=null; setCase(p==='lp'?'ptx':p,BEST[p]); show(); }));
  const pickZ=e=>{ const g=e.target.closest('.uz'); if(!g||(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')) return; e.preventDefault(); zn=g.dataset.z; show();
    if(matchMedia('(max-width:1099px)').matches) $('usB').scrollIntoView({block:'nearest',behavior:reduce.matches?'auto':'smooth'}); }; // di ponsel citra berada di bawah gambar toraks
  $('usFig').addEventListener('click',pickZ); $('usFig').addEventListener('keydown',pickZ);
  $('usPrev').addEventListener('click',()=>go(i-1)); $('usNext').addEventListener('click',()=>go(i+1));
  $('usList').addEventListener('click',e=>{ const b=e.target.closest('button[data-j]'); if(b) go(+b.dataset.j); });
  $('usPlay').addEventListener('click',()=>setPause(!pause));
  $('usQuizBtn').addEventListener('click',()=>{ if(quiz){ quiz=null; seen={}; show(); } else startQuiz(); });
  $('usQuiz').addEventListener('click',e=>{ const b=e.target.closest('button[data-a]'); if(!b) return; if(b.dataset.a==='next') return startQuiz(); if(quiz.ans) return; quiz.ans=b.dataset.a; show(); });
  $('usSend').addEventListener('click',()=>{ const c=PAT[pk].c; if(c==='pneumonia') openCustom('psiport'); else if(c) openCustom(c); });
  document.addEventListener('keydown',e=>{ if(!active()||!$('toolModal').hidden||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if(e.key==='ArrowRight') go(i+1); else if(e.key==='ArrowLeft') go(i-1); });
  new MutationObserver(kick).observe(V,{attributes:true,attributeFilter:['class']});
  setPause(pause); render();
}
// Illustrative exhaled volume-time curve for the spirometry calculator
function drawSpiroMini(fev1,fvc,fevPred,fvcPred){
  const box=document.getElementById('spCurve'); if(!box) return;
  if(!(fev1>0&&fvc>0&&fev1<fvc)){box.innerHTML='';return;}
  box.innerHTML='<div class="sp-gt">Kurva volume–waktu ilustratif dari VEP1/KVP</div><div class="spg"><svg></svg></div>';
  const svg=box.querySelector('svg'),W=svg.clientWidth||600,H=svg.clientHeight||200,m={l:34,r:12,t:18,b:30};
  const tau=r=>-1/Math.log(1-r),xmax=6,ymax=Math.ceil(Math.max(fvc,fvcPred||0)+.5);
  const X=x=>m.l+x/xmax*(W-m.l-m.r),Y=y=>H-m.b-y/ymax*(H-m.t-m.b);
  const path=(F,r)=>{let d='';for(let s=0;s<=6;s+=.05){d+=(d?'L':'M')+X(s).toFixed(1)+','+Y(F*(1-Math.exp(-s/tau(r))*1)).toFixed(1);}return d;};
  let g='';
  for(let x=0;x<=6;x++){g+=`<path d="M${X(x)},${H-m.b}V${m.t}" stroke="var(--line)"/><text x="${X(x)}" y="${H-m.b+16}" text-anchor="middle">${x}</text>`;}
  for(let y=0;y<=ymax;y++){g+=`<path d="M${m.l},${Y(y)}H${W-m.r}" stroke="var(--line)"/><text x="${m.l-6}" y="${Y(y)+4}" text-anchor="end">${y}</text>`;}
  if(fevPred>0&&fvcPred>fevPred) g+=`<path d="${path(fvcPred,fevPred/fvcPred)}" fill="none" stroke="var(--muted)" stroke-dasharray="5 4" stroke-width="1.6"/><text x="${X(5.9)}" y="${Y(fvcPred)-6}" text-anchor="end">Prediksi</text>`;
  g+=`<path d="${path(fvc,fev1/fvc)}" fill="none" stroke="var(--red)" stroke-width="2.6"/><circle cx="${X(1)}" cy="${Y(fev1)}" r="5" fill="var(--red)"/><text x="${X(1)+8}" y="${Y(fev1)+16}" class="red b">VEP1 ${fev1.toFixed(2)} L</text><text x="${X(5.9)}" y="${Y(fvc)+16}" text-anchor="end" class="b">KVP ${fvc.toFixed(2)} L</text>`;
  g+=`<text x="${W-m.r}" y="${H-4}" text-anchor="end">detik</text><text x="${m.l}" y="${m.t-6}">L</text>`;
  svg.innerHTML=g;
}

try{renderHome();}catch(e){console.error(e);}

// ---------- Tutorial bronkoskopi (Kurimoto & Morita 2020; ceklis OSCE) ----------
(function(){
  const V=document.getElementById('view-bronko'); if(!V) return;
  const $=id=>document.getElementById(id);
  // Koordinat skema tampak depan (paru kanan di kiri gambar)
  const N={mul:[180,6],tp:[180,34],td:[180,86],kar:[180,112],buka:[146,136],laka:[118,124],b1r:[104,72],b2r:[66,100],b3r:[62,140],ti:[134,172],ml:[108,196],b4r:[66,204],b5r:[92,238],b6r:[160,204],lbka:[132,232],b7r:[160,284],b8r:[90,286],b9r:[110,306],b10r:[134,314],
    buki:[222,148],laki:[254,152],up:[272,118],b12l:[290,72],b3l:[318,120],lin:[290,178],b4l:[326,172],b5l:[310,212],b6l:[238,206],lbki:[248,234],b8l:[292,284],b9l:[270,306],b10l:[246,314]};
  const E=[['mul','tp'],['tp','td'],['td','kar'],['kar','buka'],['buka','laka'],['laka','b1r'],['laka','b2r'],['laka','b3r'],['buka','ti'],['ti','ml'],['ml','b4r'],['ml','b5r'],['ti','b6r'],['ti','lbka'],['lbka','b7r'],['lbka','b8r'],['lbka','b9r'],['lbka','b10r'],
    ['kar','buki'],['buki','laki'],['laki','up'],['up','b12l'],['up','b3l'],['laki','lin'],['lin','b4l'],['lin','b5l'],['buki','b6l'],['buki','lbki'],['lbki','b8l'],['lbki','b9l'],['lbki','b10l']];
  const LB={b1r:'B1',b2r:'B2',b3r:'B3',b4r:'B4',b5r:'B5',b6r:'B6',b7r:'B7',b8r:'B8',b9r:'B9',b10r:'B10',b12l:'B1+2',b3l:'B3',b4l:'B4',b5l:'B5',b6l:'B6',b8l:'B8',b9l:'B9',b10l:'B10',kar:'Karina',ti:'TI'};
  const OK='Orifisium terbuka, mukosa baik, tidak terdapat massa atau sekret.';
  const PREP=[
    {t:'Persetujuan tindakan',at:'mul',p:[],x:'"Selamat pagi Bapak, saya dr. ... yang bertugas pagi ini. Saya dan tim akan melakukan bronkoskopi. <b>Tujuan</b> pemeriksaan ini diagnostik dan dapat juga terapeutik karena Bapak dicurigai menderita tumor paru. <b>Prosedur</b>: Bapak akan dibius, teropong dimasukkan melalui mulut hingga saluran napas, saluran dinilai di monitor, dan biopsi bila diperlukan. <b>Komplikasi</b>: perdarahan, infeksi, paru kolaps, hingga kematian; tim akan bekerja sebaik mungkin untuk memperkecil risiko. Ada yang ingin ditanyakan? Bila setuju, Bapak atau keluarga menandatangani lembar persetujuan tindakan (<i>informed consent</i>)."'},
    {t:'Persiapan alat, pasien, dan operator',at:'mul',p:[],x:'<b>Alat</b>: menara dan bronkoskop tersambung listrik, layar dan lampu menyala; lidokain, gel xylocaine, epinefrin; jarum, forseps, sikatan; obat emergensi. <b>Pasien</b>: persetujuan ditandatangani, tanpa makan 4 jam (cairan jernih sampai 2 jam), premedikasi, pembekuan dan trombosit diperiksa bila ada faktor risiko, klopidogrel dihentikan 7 hari bila akan biopsi, gambaran radiologi ditampilkan, anestesi lokal semprot lidokain pada pangkal lidah, posisi telentang, <i>mouthpiece</i>, oksigen, monitor, infus, mata ditutup kasa, kepala memakai <i>headcap</i>. <b>Operator</b>: kompeten, cuci tangan 6 langkah, APD lengkap.'},
    {t:'Pemeriksaan skop',at:'mul',p:[],x:'Pastikan lampu skop menyala dan angulasi berfungsi baik (dikerjakan, bukan hanya diucapkan). Asisten mengoleskan gel xylocaine pada selang skop.'},
    {t:'Pita suara',at:'tp',p:['mul','tp'],x:'Skop masuk melalui <i>mouthpiece</i>, menelusuri lidah hingga orofaring dan tampak pita suara. <b>Pita suara simetris, mukosa baik, tidak terdapat massa atau sekret.</b> Berikan instilasi lidokain.',v:[['Pita suara kanan',9],['Pita suara kiri',3]]},
    {t:'Trakea proksimal',at:'tp',p:['mul','tp'],x:'Masuk ke trakea proksimal. <b>'+OK+'</b> Berikan instilasi lidokain.',v:[]},
    {t:'Trakea distal',at:'td',p:['tp','td'],x:'Trakea distal. <b>'+OK+'</b>',v:[]},
    {t:'Karina',at:'kar',p:['td','kar'],x:'<b>Karina lancip di arah jam 6 dan 12, tidak terdapat massa atau sekret.</b> Berikan instilasi lidokain.',v:[['BUKa',null],['BUKi',null]]}
  ];
  const RIGHT=[
    {t:'Bronkus utama kanan',at:'buka',p:['kar','buka'],x:'Menilai bronkus kanan terlebih dahulu. Bronkus utama kanan, tampak lobus atas kanan dan trunkus intermedius. <b>Semuanya '+OK.toLowerCase()+'</b> Berikan instilasi lidokain.',v:[['LAKa',null],['TI',null]]},
    {t:'Lobus atas kanan: B1, B2, B3',at:'laka',p:['buka','laka','b1r','b2r','b3r'],x:'Lobus atas kanan. Terdapat <b>B1 apikal, B2 posterior, B3 anterior</b>. Semuanya '+OK.toLowerCase(),v:[['B1',12],['B2',4],['B3',7]]},
    {t:'Trunkus intermedius',at:'ti',p:['buka','ti'],x:'Di trunkus intermedius tampak lobus medius, lobus bawah kanan, dan B6 kanan. Semuanya '+OK.toLowerCase(),v:[['Lobus medius',null],['LBKa',null],['B6',null]]},
    {t:'Lobus medius: B4, B5',at:'ml',p:['ti','ml','b4r','b5r'],x:'Pada lobus medius tampak <b>B4 lateral, B5 medial</b>. Semuanya '+OK.toLowerCase(),v:[['B4',3],['B5',9]]},
    {t:'B6 kanan',at:'b6r',p:['ti','b6r'],x:'Lanjut ke <b>B6 apikobasal (superior)</b> kanan. '+OK,v:[]},
    {t:'Lobus bawah kanan: B7–B10',at:'lbka',p:['ti','lbka','b7r','b8r','b9r','b10r'],x:'Lobus bawah kanan, tampak <b>B7 mediobasal, B8 anterobasal, B9 laterobasal, dan B10 posterobasal</b>. Semuanya '+OK.toLowerCase(),v:[['B7',null],['B8',null],['B9',null],['B10',null]]}
  ];
  const LEFT=[
    {t:'Bronkus utama kiri',at:'buki',p:['kar','buki'],x:'Kembali ke karina, lalu menilai cabang bronkus kiri. Bronkus utama kiri, tampak lobus atas kiri dan lobus bawah kiri. Semuanya '+OK.toLowerCase()+' Berikan instilasi lidokain.',v:[['LAKi',null],['LBKi',null]]},
    {t:'Lobus atas kiri',at:'laki',p:['buki','laki'],x:'Lobus atas kiri, tampak divisi superior (<i>upper division</i>) dan lingula. Semuanya '+OK.toLowerCase(),v:[['Divisi superior',null],['Lingula',null]]},
    {t:'Divisi superior: B1+2, B3',at:'up',p:['laki','up','b12l','b3l'],x:'Di divisi superior terdapat <b>B1+2 apikoposterior, B3 anterior</b>. Semuanya '+OK.toLowerCase(),v:[]},
    {t:'Lingula: B4, B5',at:'lin',p:['laki','lin','b4l','b5l'],x:'Lanjut ke lingula. <b>B4 superior, B5 inferior</b>. Semuanya '+OK.toLowerCase(),v:[]},
    {t:'B6 kiri',at:'b6l',p:['buki','b6l'],x:'<b>B6 apikobasal (superior)</b> kiri. '+OK,v:[]},
    {t:'Lobus bawah kiri: B8–B10',at:'lbki',p:['buki','lbki','b8l','b9l','b10l'],x:'Lobus bawah kiri. <b>B8 anteromediobasal</b> (sebagian penguji menyebut anterobasal), <b>B9 laterobasal, B10 posterobasal</b>. Semuanya '+OK.toLowerCase()+' Evaluasi bronkus kiri selesai.',v:[]}
  ];
  const END=[{t:'Selesai dan laporan',at:'mul',p:[],x:'Tarik skop dengan lembut. Bangunkan pasien: "Tindakan sudah selesai, Bapak akan diobservasi di ruang pemulihan." Lepas APD, cuci tangan 6 langkah, buat dan cetak laporan. Sampaikan hasil kepada pasien; bila stabil pasien kembali ke ruang rawat, bila belum stabil dapat dirawat di ICU.'}];
  const PAT=[
    {t:'Bronkus utama kanan: massa',at:'buka',p:['kar','buka'],mass:1,x:'Bronkus utama kanan: <b>tampak massa infiltratif menutup total muara BUKa, mukosa hiperemis. Kesan: massa infiltratif pada muara BUKa.</b> Berikan instilasi lidokain dan epinefrin, lalu nilai sisi sehat (bronkus kiri) terlebih dahulu.',v:[['Massa',null]]}
  ].concat(LEFT,[
    {t:'Biopsi aspirasi jarum',at:'buka',p:['kar','buka'],mass:1,x:'Kembali ke massa BUKa. Periksa fungsi jarum (keluar, masuk). Masukkan jarum melalui <i>working channel</i> hingga ujungnya tampak di layar; <b>fiksasi dengan kelingking</b>. Teknik <i>hub against the wall</i>: ujung menempel lesi, jarum keluar, isap, lepas fiksasi, <i>jiggling</i> 15 kali, isap dilepas, jarum masuk, tarik. Sediaan disemprotkan ke gelas objek, dibuat apusan, difiksasi <b>alkohol 96%</b>.'},
    {t:'Evaluasi perdarahan',at:'buka',p:['kar','buka'],mass:1,x:'Perdarahan minimal, pastikan tidak ada darah ke bronkus kontralateral, perdarahan ditangani, tindakan dilanjutkan.'},
    {t:'Biopsi forseps',at:'buka',p:['kar','buka'],mass:1,x:'Periksa fungsi forseps (buka-tutup). Masukkan hingga tampak sedikit bagian biru gagang di layar; <b>fiksasi dengan kelingking</b>. Buka forseps, tempelkan pada lesi, gigit, hitung sampai 10, tarik. Lepaskan sampel dengan jarum spuit ke dalam <b>formalin 10%</b>. Evaluasi perdarahan.'},
    {t:'Sikatan bronkus',at:'buka',p:['kar','buka'],mass:1,x:'Periksa fungsi sikat (keluar, masuk). Masukkan hingga ujung sikat tampak; <b>fiksasi dengan kelingking</b>. Sikat pada sisi tepi lesi 15–20 kali, tarik. Oleskan sikat pada gelas objek, buat apusan, fiksasi <b>alkohol 96%</b>. Evaluasi perdarahan; tindakan selesai.'}
  ],[{t:'Selesai dan edukasi',at:'mul',p:[],x:'Tarik skop dengan lembut, bangunkan pasien, observasi di ruang pemulihan. Lepas APD, cuci tangan, buat laporan. Jelaskan bahwa sampel sitologi dan histopatologi sudah dikirim ke laboratorium patologi anatomi.'}]);
  const SETS={fis:PREP.concat(RIGHT,LEFT,END),pat:PREP.concat(PAT)};
  let mode='fis', i=0;
  const line=(a,b,c)=>`<line x1="${N[a][0]}" y1="${N[a][1]}" x2="${N[b][0]}" y2="${N[b][1]}" class="${c}"/>`;
  function tree(s){
    const on=new Set(s.p), path=E.filter(([a,b])=>on.has(a)&&on.has(b));
    const tip=N[s.at];
    return `<g class="bk-lung"><path d="M150 60 C110 50 40 90 34 180 C30 250 50 310 150 320 L160 140 Z"/><path d="M210 60 C250 50 326 90 334 180 C338 250 318 310 214 320 L200 140 Z"/></g>
      <g class="bk-br">${E.map(([a,b])=>line(a,b,'')).join('')}</g>
      <g class="bk-path">${path.map(([a,b])=>line(a,b,'')).join('')}</g>
      ${Object.entries(LB).map(([k,l])=>`<text x="${N[k][0]+(k.endsWith('l')?6:-6)}" y="${N[k][1]-5}" text-anchor="${k.endsWith('l')?'start':'end'}" class="sm${on.has(k)?' b red':''}">${l}</text>`).join('')}
      ${s.mass?`<circle cx="${N.buka[0]}" cy="${N.buka[1]}" r="9" class="bk-mass"/>`:''}
      <g class="bk-tip" style="transform:translate(${tip[0]}px,${tip[1]}px)"><circle r="7" class="ring"/><circle r="4"/></g>`;
  }
  function scope(s){
    const v=s.v||[];
    if(!v.length) return `<p class="tn-note">${s.at==='mul'?'Skop belum berada di saluran napas.':'Pada langkah ini cukup sebutkan orifisium, mukosa, sekret, dan temuan lain.'}</p>`;
    const clock=v.every(x=>x[1]!=null), pos=h=>{const a=(h%12)/12*2*Math.PI; return [60+38*Math.sin(a),60-38*Math.cos(a)];};
    if(!clock) return `<div class="bk-chips">${v.map(x=>`<span class="pill badge-prussian">${x[0]}</span>`).join('')}</div><p class="tn-note">Orifisium yang harus disebutkan pada langkah ini.</p>`;
    return `<svg viewBox="0 0 120 120" class="bk-scope" role="img" aria-label="Posisi orifisium menurut arah jam"><circle cx="60" cy="60" r="56" class="lumen"/>${v.map(x=>{const [cx,cy]=pos(x[1]);return `<ellipse cx="${cx}" cy="${cy}" rx="11" ry="9" class="ori"/><text x="${cx}" y="${cy+3}" text-anchor="middle" class="sm b">${x[0]}</text>`;}).join('')}</svg><p class="tn-note">Arah jam: ${v.map(x=>`${x[0]} jam ${x[1]}`).join(', ')}.${s.at==='laka'?' Posisi tipikal; variasi sering terjadi.<sup>1</sup>':''}</p>`;
  }
  function render(){
    const S=SETS[mode], s=S[i];
    $('bkTree').innerHTML=tree(s);
    $('bkStep').innerHTML=`<p class="num">Langkah ${i+1} dari ${S.length}</p><h3>${s.t}</h3><p>${s.x}</p>`;
    $('bkScope').innerHTML=scope(s); $('bkLoc').textContent=s.t;
    $('bkCount').textContent=`${i+1}/${S.length}`; $('bkBar').style.width=((i+1)/S.length*100)+'%';
    $('bkPrev').disabled=i===0; $('bkNext').disabled=i===S.length-1;
    $('bkList').innerHTML=S.map((x,k)=>`<li><button type="button" data-k="${k}" class="${k<i?'done':''}"${k===i?' aria-current="step"':''}><b>${k+1}</b><span>${x.t}</span></button></li>`).join('');
  }
  $('bkPrev').onclick=()=>{ if(i>0){i--;render();} };
  $('bkNext').onclick=()=>{ if(i<SETS[mode].length-1){i++;render();} };
  $('bkList').addEventListener('click',e=>{ const b=e.target.closest('button[data-k]'); if(b){ i=+b.dataset.k; render(); } });
  V.querySelectorAll('[data-bk]').forEach(b=>b.addEventListener('click',()=>{ mode=b.dataset.bk; i=0; V.querySelectorAll('[data-bk]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b);}); render(); }));
  document.addEventListener('keydown',e=>{ if(!V.classList.contains('active')||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if(e.key==='ArrowRight') $('bkNext').click(); if(e.key==='ArrowLeft') $('bkPrev').click(); });
  // Penyusun kalimat pembacaan video
  const R=[['bkLok','Lokasi',['Trakea proksimal','Trakea distal','Karina','Bronkus utama kanan','Muara lobus atas kanan','Trunkus intermedius','Lobus medius','Lobus bawah kanan','Bronkus utama kiri','Lobus atas kiri','Lingula','Lobus bawah kiri']],
    ['bkOri','Orifisium',['terbuka','tertutup total','tertutup hampir total','menyempit','terdapat sikatriks','tersumbat']],
    ['bkMuk','Mukosa',['baik','hiperemis','edematosa','hipervaskular','hiperemis dan edematosa']],
    ['bkSek','Sekret',['tidak terdapat sekret','sekret serosa','sekret mukoid','sekret serohemoragik']],
    ['bkLain','Lain-lain',['tidak terdapat massa','karina tumpul','massa infiltratif mudah berdarah','permukaan tidak rata','massa berbenjol-benjol','massa nekrotik (perkijuan)','tertutup lapisan nekrotik yang mudah berdarah','nodul putih/granulasi','benda asing']],
    ['bkKes','Kesan',['dalam batas normal','stenosis kompresi','stenosis sikatriks','stenosis edematosa','stenosis infiltratif']]];
  $('bkRead').innerHTML=R.map(([id,l,o])=>`<div class="field"><label for="${id}">${l}</label><select id="${id}">${o.map(x=>`<option>${x}</option>`).join('')}</select></div>`).join('');
  const read=()=>{ const g=id=>$(id).value; $('bkReadOut').textContent=`${g('bkLok')}: orifisium ${g('bkOri')}, mukosa ${g('bkMuk')}, ${g('bkSek')}, ${g('bkLain')}. Kesan: ${g('bkKes')}.`; };
  $('bkRead').addEventListener('change',read); read();
  window.bkCopy=()=>{ const t=$('bkReadOut').textContent, m=$('bkCopied'); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{m.textContent='Disalin.';},()=>{m.textContent='Salin manual dari kotak di atas.';}); };
  // Plate lingkaran (skema mengikuti gambar percabangan khas Kurimoto & Morita 2020)
  const PL=[
    {k:'RUL',t:'Lobus atas kanan',g:[['B1',110,58,[]],['B2',150,132,[]],['B3',70,132,[]]],o:{},n:'Percabangan khas tiga cabang: B1 ke apeks (jam 12), B2 ke dorsokranial (jam 4), B3 ke ventral (jam 7–8). Lipatan longitudinal pars membranasea bronkus utama kanan berlanjut ke B2.'},
    {k:'RML',t:'Lobus medius kanan',g:[['B4',148,110,[['a',0,-16],['b',0,16]]],['B5',72,110,[['a',0,-16],['b',0,16]]]],o:{t:'kranial',r:'lateral',b:'kaudal',l:'medial'},n:'B4 ke lateral, B5 ke medial. Arah jam 12 = kranial, jam 3 = lateral, jam 6 = kaudal, jam 9 = medial.'},
    {k:'RLB',t:'Basal kanan (dari lobus bawah)',g:[['B7',62,110,[['b',0,-14],['a',0,14]]],['B8',140,62,[['b',-14,0],['a',14,0]]],['B9',145,112,[['b',-14,0],['a',14,0]]],['B10',100,154,[['b',-10,-12],['c',-18,8],['a',12,10]]]],o:{t:'ventral',r:'lateral',b:'dorsal',l:'medial'},n:'B7 di sisi medial; B8, B9, B10 berurutan dari ventral ke dorsal. B6 terletak lebih proksimal di dinding dorsal.'},
    {k:'LUD',t:'Divisi superior kiri',g:[['B1+2',72,110,[['a',4,-22],['b',-14,0],['c',4,22]]],['B3',148,110,[['c',-4,-22],['b',14,0],['a',-4,22]]]],o:{},n:'B1+2 dan B3 berdampingan; masing-masing bercabang tiga (a, b, c).'},
    {k:'LIN',t:'Lingula',g:[['B4',75,110,[['a',-12,10],['b',8,-12]]],['B5',145,110,[['a',0,-16],['b',0,16]]]],o:{},n:'Lingula bercabang menjadi B4 (superior) dan B5 (inferior); bronkus lobus bawah kiri tampak di bawah karina lingula.'},
    {k:'LB6',t:'B6 kiri (dari lobus bawah)',g:[['B6',110,110,[['b',-28,-22],['a',-28,22],['c',30,0]]]],o:{t:'kaudal',r:'medial',b:'kranial',l:'lateral'},n:'Dilihat dari bronkus lobus bawah kiri: B6a dan B6b di sisi lateral, B6c di sisi medial. Trunkus basalis berada di arah kaudal.'},
    {k:'LLB',t:'Basal kiri (dari lobus bawah)',g:[['B8',72,64,[['a',-14,0],['b',14,0]]],['B9',80,114,[['a',-14,0],['b',14,0]]],['B10',150,112,[['b',-10,-14],['c',14,0],['a',-4,16]]]],o:{t:'ventral',r:'medial',b:'dorsal',l:'lateral'},n:'Tanpa B7 tersendiri pada umumnya; B8, B9, B10 berurutan dari ventral ke dorsal. B6 di dinding dorsal yang lebih proksimal.'}
  ];
  let pl=0;
  function plate(p){
    const tag=(pos,txt)=>{ const P={t:[110,12],r:[222,112],b:[110,214],l:[-2,112]}[pos]; const w=txt.length*5.4+10; return `<rect x="${P[0]-w/2}" y="${P[1]-8}" width="${w}" height="13" rx="2" class="tag"/><text x="${P[0]}" y="${P[1]+2}" text-anchor="middle" class="sm">${txt}</text>`; };
    return `<circle cx="110" cy="110" r="88" class="lumen"/>`+p.g.map(([l,x,y,s])=>{ const r=s.length>2?38:s.length?32:20;
      return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*0.86}" class="ori"/>`+(s.length?s.map(([a,dx,dy])=>`<text x="${x+dx}" y="${y+dy+3}" text-anchor="middle" class="sm">${l}${a}</text>`).join('')+(s.length===2?`<line x1="${x}" y1="${y-r*0.5}" x2="${x}" y2="${y+r*0.5}" class="spur"/>`:''):`<text x="${x}" y="${y+3}" text-anchor="middle" class="sm b">${l}</text>`);
    }).join('')+Object.entries(p.o).map(([k,v])=>tag(k,v)).join('');
  }
  function renderPl(){ const p=PL[pl]; $('bkPlate').innerHTML=plate(p); $('bkPlTag').textContent=p.t; $('bkPlNote').innerHTML=p.n+'<sup>1</sup>';
    $('bkPlSel').innerHTML=PL.map((x,k)=>`<button type="button" class="seg-btn${k===pl?' active':''}" aria-pressed="${k===pl}" data-pl="${k}">${x.t}</button>`).join(''); }
  $('bkPlSel').addEventListener('click',e=>{ const b=e.target.closest('[data-pl]'); if(b){ pl=+b.dataset.pl; renderPl(); } });
  renderPl();
  // Stasiun KGB IASLC 2009 yang dapat dijangkau EBUS
  const LN={'2R':[100,38,'R','Paratrakea atas kanan','Atas: apeks paru kanan dan tepi atas manubrium. Bawah: perpotongan tepi kaudal vena brakiosefalika kiri dengan trakea.'],
    '2L':[158,42,'L','Paratrakea atas kiri','Atas: apeks paru kiri dan tepi atas manubrium. Bawah: tepi atas arkus aorta.'],
    '4R':[98,96,'R','Paratrakea bawah kanan','Atas: perpotongan tepi kaudal vena brakiosefalika kiri dengan trakea. Bawah: tepi bawah vena azigos.'],
    '4L':[160,104,'L','Paratrakea bawah kiri','Atas: tepi atas arkus aorta. Bawah: tepi atas arteri pulmonalis kiri.'],
    '7':[130,160,'M','Subkarina','Atas: karina. Bawah: tepi atas bronkus lobus bawah kiri dan tepi bawah bronkus intermedius kanan.'],
    '10R':[86,140,'R','Hilus kanan','Atas: tepi bawah vena azigos. Bawah: daerah interlobar.'],
    '10L':[178,146,'L','Hilus kiri','Atas: tepi atas arteri pulmonalis. Bawah: daerah interlobar.'],
    '11R':[60,190,'R','Interlobar kanan','Di antara pangkal bronkus lobus; di kanan dibagi 11s (antara lobus atas dan bronkus intermedius) dan 11i (antara lobus medius dan lobus bawah).'],
    '11L':[204,196,'L','Interlobar kiri','Di antara pangkal bronkus lobus atas dan bawah kiri.']};
  let side='R', ln='7';
  const nOf=s=>{ const [, , sd]=LN[s], hil=/^1[01]/.test(s); if(sd==='M') return 'N2'; if(sd===side) return hil?'N1':'N2'; return 'N3'; };
  function renderLn(){
    $('bkLn').innerHTML=`<path d="M118 6 H142 V128 L196 186 L186 196 L130 140 L76 186 L60 226 L48 222 L64 178 L66 172 L118 128 Z" class="air"/>
      <path d="M150 74 C150 40 210 40 214 78" class="ves"/><text x="216" y="70" class="sm">arkus aorta</text>
      <path d="M112 112 C96 98 84 100 80 112" class="ves"/><text x="20" y="112" class="sm">v. azigos</text>`+
      Object.entries(LN).map(([k,[x,y]])=>{ const n=nOf(k); return `<g class="st ${n}${k===ln?' on':''}" data-ln="${k}" tabindex="0" role="button" aria-label="Stasiun ${k}, ${n}"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y+3.5}" text-anchor="middle" class="sm b">${k}</text></g>`; }).join('');
    const [, , , nm, bd]=LN[ln], n=nOf(ln);
    $('bkLnTag').textContent='Stasiun '+ln;
    $('bkLnInfo').innerHTML=`<p class="num">Stasiun ${ln} · tumor ${side==='R'?'kanan':'kiri'}</p><h3>${nm}: ${n}</h3><p>${bd}<sup>4</sup></p><p class="tn-note">KGB mediastinum dan subkarina ipsilateral = N2; hilus atau interlobar ipsilateral = N1; mediastinum atau hilus kontralateral = N3.</p>`;
  }
  $('bkLn').addEventListener('click',e=>{ const g=e.target.closest('[data-ln]'); if(g){ ln=g.dataset.ln; renderLn(); } });
  $('bkLn').addEventListener('keydown',e=>{ const g=e.target.closest('[data-ln]'); if(g&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); ln=g.dataset.ln; renderLn(); } });
  V.querySelectorAll('[data-side]').forEach(b=>b.addEventListener('click',()=>{ side=b.dataset.side; V.querySelectorAll('[data-side]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b);}); renderLn(); }));
  renderLn();
  // Fluoroskopi: memilih ulang bronkus (Kurimoto & Morita 2020, Gbr. 3.13)
  const FL=[
    {t:'a. Lesi tidak tervisualisasi',tip:[150,126],pr:[176,150],n:'Probe/GS sampai di dekat lesi, tetapi EBUS tidak menampakkan lesi: probe masuk cabang yang salah.'},
    {t:'b. Tekuk ke arah lesi, tarik',tip:[150,126],pr:[166,112],bend:1,n:'Dengan tuas angulasi atas/bawah, arahkan probe ke lesi; pertahankan tekukan sambil menarik probe/GS perlahan sampai ujungnya bergeser ke percabangan menuju lesi.'},
    {t:'c. Masukkan ulang ke cabang lesi',tip:[150,126],pr:[186,102],bend:1,ok:1,n:'Dorong kembali probe/GS ke cabang yang mengarah ke lesi, lalu pastikan dengan EBUS bahwa probe berada di dalam lesi (within) sebelum biopsi.'}];
  let fl=0;
  function renderFl(){ const f=FL[fl];
    $('bkFl').innerHTML=`<rect width="240" height="200" class="scr"/><path d="M118 0 V70 L150 126" class="br"/><path d="M150 126 L176 150 M150 126 L186 102 M150 126 L130 170" class="br thin"/>
      <circle cx="194" cy="94" r="16" class="les"/><path d="M118 0 V70 L${f.tip[0]} ${f.tip[1]}" class="scope"/>
      <path d="M${f.tip[0]} ${f.tip[1]} ${f.bend?'Q 160 112 ':'L '}${f.pr[0]} ${f.pr[1]}" class="probe${f.ok?' ok':''}"/><circle cx="${f.pr[0]}" cy="${f.pr[1]}" r="3.5" class="pt${f.ok?' ok':''}"/>
      <text x="200" y="124" class="sm">lesi</text><text x="124" y="40" class="sm">skop</text>`;
    $('bkFlTag').textContent=f.t; $('bkFlNote').innerHTML=f.n+'<sup>1</sup>';
    $('bkFlSel').innerHTML=FL.map((x,k)=>`<button type="button" class="seg-btn${k===fl?' active':''}" aria-pressed="${k===fl}" data-fl="${k}">${x.t}</button>`).join(''); }
  $('bkFlSel').addEventListener('click',e=>{ const b=e.target.closest('[data-fl]'); if(b){ fl=+b.dataset.fl; renderFl(); } });
  renderFl();
  window._bk={nOf:(s,sd)=>{ const o=side; side=sd; const r=nOf(s); side=o; return r; }};
  render();
})();

// ---------- Fig. I: pohon bronkus kecil di samping judul ----------
const BR_PATHS={
  rul:['M120 22V80L98 94L80 82L64 70','M120 22V80L98 94L80 82L58 98','M120 22V80L98 94L80 82L86 62'],
  rml:['M120 22V80L98 94L92 118L82 134L68 140','M120 22V80L98 94L92 118L82 134L92 152'],
  rll:['M120 22V80L98 94L92 118L68 136L50 146','M120 22V80L98 94L92 118L68 136L56 164','M120 22V80L98 94L92 118L68 136L74 168'],
  lul:['M120 22V80L150 98L166 84L160 64','M120 22V80L150 98L166 84L184 96','M120 22V80L150 98L166 108L160 128','M120 22V80L150 98L166 108L148 122'],
  lll:['M120 22V80L150 98L172 130L192 146','M120 22V80L150 98L172 130L182 164','M120 22V80L150 98L172 130L164 160']
};
{
  const f=document.getElementById('brFig'), g=document.getElementById('brTree'), lung=document.getElementById('brLung'), dia=document.getElementById('brDia'), dots=[]; let on=!matchMedia('(prefers-reduced-motion:reduce)').matches, t=1000, last=0;
  const mk=(n,a)=>{ const e=document.createElementNS('http://www.w3.org/2000/svg',n); Object.entries(a).forEach(([k,v])=>e.setAttribute(k,v)); return g.appendChild(e); };
  Object.values(BR_PATHS).flat().forEach(d=>{ const p=mk('path',{d}), len=p.getTotalLength(); [0,.12,.24].forEach(o=>dots.push({p,len,o,c:mk('circle',{r:2.4,class:'br-dot'})})); });
  const draw=()=>{ // siklus 4 detik (15 kali/menit), inspirasi 1/3 dan ekspirasi 2/3
    const x=(t/4000)%1, v=x<1/3?Math.sin(x*3*Math.PI/2):Math.cos((x-1/3)*1.5*Math.PI/2);
    lung.setAttribute('transform',`translate(120 105) scale(${1+.035*v} ${1+.05*v}) translate(-120 -105)`); dia.setAttribute('transform',`translate(0 ${9*v})`);
    dots.forEach(d=>{ const pt=d.p.getPointAtLength(Math.max(0,Math.min(1,v*1.24-d.o))*d.len); d.c.setAttribute('cx',pt.x); d.c.setAttribute('cy',pt.y); });
  };
  const tick=now=>{ const dt=Math.min(now-last,60); last=now; if(!on) return; if(f.offsetParent){ t+=dt; draw(); } requestAnimationFrame(tick); };
  f.addEventListener('click',()=>{ on=!on; f.setAttribute('aria-pressed',!on); if(on) requestAnimationFrame(tick); });
  draw(); if(on) requestAnimationFrame(tick);
}

// ---------- Masukan dan saran ----------
async function sendFeedback(e){
  e.preventDefault(); const f=e.target, st=document.getElementById('fbMsg'), b=f.querySelector('[type=submit]'), d=Object.fromEntries(new FormData(f));
  if(d.pesan.trim().length<10){ st.textContent='Tulis masukan minimal 10 karakter.'; f.pesan.focus(); return; }
  b.disabled=true; st.textContent='Mengirim…';
  let err='';
  try{
    const r=await fetch('api/saran',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}), j=await r.json().catch(()=>({}));
    if(r.ok&&j.ok){ f.reset(); st.textContent='Terima kasih, masukan Anda sudah terkirim.'; b.disabled=false; return; }
    err=j.error||'';
  }catch(e){}
  st.textContent=`Masukan belum terkirim. ${err} Tekan "Salin teks" agar isinya tidak hilang.`;
  b.disabled=false;
}
function copyFeedback(){ const f=document.getElementById('fbForm'), st=document.getElementById('fbMsg'), t=`[${f.jenis.value}] ${f.alat.value}\n${f.pesan.value}`; const fail=()=>{ f.pesan.select(); st.textContent='Salin manual: teks sudah terseleksi.'; }; navigator.clipboard?navigator.clipboard.writeText(t).then(()=>{st.textContent='Teks disalin.';},fail):fail(); }
