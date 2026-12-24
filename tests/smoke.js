(function(){
const R=[];const errs=[];
window.addEventListener('error',e=>errs.push('winerr '+e.message));
const oe=console.error;console.error=function(){errs.push('console '+[...arguments].join(' '));};
function tryit(lbl,f){const n=errs.length;try{f();}catch(e){R.push('FAIL | '+lbl+' | '+e.message);return;} if(errs.length>n)R.push('FAIL | '+lbl+' | '+errs.slice(n).join(';'));}
let n=0;
Object.entries(TOOLS).forEach(([tid,t])=>{t.id=t.id||tid;n++;tryit('tool '+t.id+' '+t.action,()=>{ (new Function(t.action))(); document.querySelectorAll('#app input,#app select,#content input,#content select,main input,main select').forEach(el=>{try{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}catch(e){}}); document.querySelectorAll('button').forEach(b=>{const oc=b.getAttribute('onclick')||''; if(/^calc[A-Za-z0-9]*\(\)/.test(oc)){try{(new Function(oc))();}catch(e){R.push('FAIL | btn '+t.id+' '+oc+' | '+e.message);}}});});});
Object.keys(ALGORITHMS).forEach(id=>{const A=ALGORITHMS[id];const steps=A.steps||A;Object.keys(steps).forEach(k=>{n++;tryit('algo '+id+' step '+k,()=>{openAlgo(id);algoStack.length=0;algoStack.push(isNaN(+k)?k:+k);showAlgoStep();});});});
Object.keys(GUIDES).forEach(id=>{n++;tryit('guide '+id,()=>openGuide(id));});
Object.keys(REFCARDS).forEach(id=>{n++;tryit('ref '+id,()=>openRef(id));});
Object.keys(CUSTOM_BUILDERS).forEach(id=>{n++;tryit('custom '+id,()=>openCustom(id));});
R.unshift('SMOKE checked '+n+' fail '+R.length);
const p=document.createElement('pre');p.id='TESTOUT';p.textContent=R.join('\n');document.body.appendChild(p);
})();
