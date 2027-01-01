// ---------- podgląd ułożonego bloku ----------
let GENV=null,GPAIN={};
function genOpen(keep){if(keep!==true)GPAIN={};try{GENV=genPlan({pain:GPAIN})}catch(e){GENV=null;console.error(e)}if(!GENV)return toast('Nie udało się ułożyć planu z tego bloku');render();window.scrollTo(0,0)}
const rirTxt=r=>Array.isArray(r)?'RIR '+r.map(fmt).join('/'):r!=null&&r!==''?'RIR '+fmt(r):'';
const genNext=()=>Object.values(S.userPlans||{}).find(p=>p.gen&&p.gen.from===S.plan&&PLANS[p.id]&&p.id!==S.plan);
// koniec bloku: ostatni tydzień albo właśnie zakończony ostatni trening (aplikacja przeszła już na tydzień 1 kolejnego cyklu)
function blockEnd(){const P=PLANS[S.plan],W=P.weeks||4,last=[...S.sessions].reverse().find(s=>s.plan===S.plan);
  if(S.week>=W)return 'last';return S.week===1&&S.day===0&&last&&last.week>=W&&last.day===P.days.length-1?'done':''}
function genBanner(){
  const be=blockEnd();if(!be)return '';
  const nx=genNext(), m=macroOf(S.plan), endC=m&&m.plans.indexOf(S.plan)===MACRO_N-1;
  const res=endC?macroRows(m).map(r=>`${esc(r.n)}: ${fmt(r.base)} → ${r.test?`<b>${fmt(r.test)}</b> w teście`:r.now?`${fmt(r.now)} najlepiej w cyklu`:'brak wyniku'} (cel ${fmt(r.goal)}${(r.test||r.now)>=r.goal?' ✓':''})`).join('<br>'):'';
  if(endC&&be==='done'&&!nx)return `<div class="card"><p><b>Cykl ${m.n} zakończony.</b> Szacowane 1RM:<br>${res}</p><p class="meta">Szczegóły w Analizie. Następny blok zaczyna nowy cykl z nowym celem.</p><button class="ghost" data-gen="1">Ułóż pierwszy blok nowego cyklu</button></div>`;
  if(nx)return `<div class="card"><p><b>Następny blok jest gotowy:</b> ${esc(nx.name)}.</p><button class="ghost" data-genstart="${esc(nx.id)}">Zacznij ${esc(nx.name)} od tygodnia 1</button></div>`;
  return `<div class="card"><p><b>${be==='done'?'Blok zakończony.':'Ostatni tydzień bloku.'}</b> ${be==='done'?'Ułóż':'Po ostatnim treningu ułóż'} następny blok z historii: aplikacja dobierze ćwiczenia, serie i powtórzenia do twoich wyników, celu i czasu treningu.${be==='done'?' Możesz też powtórzyć ten sam blok: wtedy po prostu trenuj dalej.':''}</p><button class="ghost" data-gen="1">Ułóż następny blok</button></div>`;
}
function viewGen(){
  const {plan:p,ev}=GENV, g=GOAL(), goal=GOALS[S.goal]?S.goal:'sport', X=(p.extra||{})[goal]||[], cal=p.gen.cal, P0=PLANS[p.gen.from];
  const ph={acc:'<b>Akumulacja:</b> więcej powtórzeń (przysiad i wyciskanie po 8, martwy ciąg po 6, ćwiczenia pomocnicze 10–15) i umiarkowane ciężary.',
    int:'<b>Siła:</b> mniej powtórzeń (przysiad i wyciskanie po 6, martwy ciąg po 5, ćwiczenia pomocnicze 8–12) i większe ciężary.',
    real:'<b>Szczyt:</b> najcięższe serie cyklu (przysiad i wyciskanie po 5, martwy ciąg po 4, ćwiczenia pomocnicze 6–12), a w 4. tygodniu test zamiast zwykłego lżejszego tygodnia.'}[p.gen.phase]||'';
  let h=`<h2 class="sec">Następny blok<small>Ułożony z historii treningów. Nic się nie zmieni, dopóki go nie zapiszesz.</small></h2>
    <div class="card"><h3>${esc(p.name)} ${esc(PHASE[p.gen.phase]||'')}</h3><p>${ph} ${p.test?'Ćwiczenia pomocnicze w tygodniu testu: seria mniej i ok. 10% lżej.':'Czwarty tydzień lżejszy: seria mniej i ok. 10% lżej.'} Ciężary w polach kg przeliczą się same z ostatnich wyników. RIR (powtórzenia w zapasie) podany dla tygodni 1–4, np. 3/2/1/3.</p>
    <p class="meta">Na podstawie: ${esc(P0?P0.name:p.gen.from)}, ${pl(S.sessions.length,TR)} w historii. Ocena planu: <b>${ev.score}/100</b>.</p></div>`;
  {const M=GENV.macro,mm=M.id?(S.macros||[]).find(x=>x.id===M.id):null,nC=mm?mm.n:((S.macros||[]).length?S.macros[S.macros.length-1].n:0)+1,rows=mm?macroRows(mm):[];
   h+=`<div class="card"><h3>Cykl ${nC}, blok ${M.idx+1} z ${MACRO_N}</h3><p>${MPH.map((ph,i)=>(i===M.idx?'<b>':'')+(i+1)+'. '+PHASE[ph].toLowerCase()+(i===M.idx?'</b>':'')).join(' → ')}.
     ${M.idx===0?' Nowy cykl na ok. 12 tygodni: w akumulacji i sile partie priorytetowe mają ok. 11 serii tygodniowo, jeśli zmieszczą się w czasie, w bloku z testem serii jest mniej, a ciężary zostają.':M.idx===MACRO_N-1?' W 4. tygodniu tego bloku test: w bojach jedna ciężka trójka z 1–2 powtórzeniami w zapasie, bez podejścia na maksa.':''}</p>
     ${Object.keys(M.goals).length?`<p class="meta">Cel cyklu: szacowane 1RM w kg${M.idx===0?'. Możesz go zmienić o 2,5 kg.':'.'}</p>`+Object.entries(M.goals).map(([n,gl])=>{const r=rows.find(x=>x.n===n);
       return `<p class="genv mrow"><span>${esc(n)}${M.idx===0&&gl.why?`<br><small class="meta">+${fmt(gl.pct)}%: ${esc(gl.why)}</small>`:gl.prev&&gl.prev.length?`<br><small class="meta">${goalCh({goal:gl.goal,prev:gl.prev[0].goal})}</small>`:''}</span><span class="meta">${M.idx===0?'teraz '+fmt(gl.base):'start '+fmt(gl.base)+(r&&r.now?', teraz '+fmt(r.now):'')}</span><span>${M.idx===0?`<button class="chip sm" data-goalpm="${esc(n)}|-" aria-label="Cel mniej">−</button> <b>${fmt(gl.goal)}</b> <button class="chip sm" data-goalpm="${esc(n)}|+" aria-label="Cel więcej">+</button>`:`cel <b>${fmt(gl.goal)}</b>`}</span></p>`}).join(''):''}</div>`}
  p.days.forEach((d,i)=>{const sup={};[...d.ex.map(x=>[x[0],x[6]]),...(X[i]||[]).map(x=>[x[0],x[4]])].forEach(([n,s])=>{if(s)(sup[s]=sup[s]||[]).push(n)});
    const pair=(n,s)=>s&&sup[s]&&sup[s].length===2?sup[s].find(y=>y!==n):null;
    h+=`<div class="card"><h3>${esc((p.dayPrefix||'')+d.name)} <span class="meta">${cal?WD[cal[i]]+', ':''}ok. ${fdur(Math.round(ev.est[i]/300)*300)}</span></h3><ol class="genl">`+
      d.ex.map(x=>{const q=pair(x[0],x[6]);return `<li><b>${esc(x[0])}</b> ${x[1]}×${x[2]}${[x[3],rirTxt(x[4])].filter(Boolean).map(v=>', '+v).join('')}${q?`<br><span class="tagline">superseria z: ${esc(q)}</span>`:''}</li>`}).join('')+
      (X[i]||[]).map(x=>{const q=pair(x[0],x[4]);return `<li><b>${esc(x[0])}</b> ${x[1]}×${x[2]==='max'?esc(x[6]||'max'):(x[3]!=null?x[3]+'–':'')+x[2]} <span class="meta">${esc(g.sec.toLowerCase())}</span>${q?`<br><span class="tagline">superseria z: ${esc(q)}</span>`:''}</li>`}).join('')+'</ol></div>'});
  {const ask=genPrefs().ask,bk=new Set(Object.values(((PLANSRC[p.gen.from]||{}).gen||{}).back||{}).map(x=>x&&x.o)),L=Object.keys(ask).filter(n=>GPAIN[n]||bk.has(n)||p.days.some(d=>d.ex.some(x=>x[0]===n))),sw=n=>GPAIN[n]?GPAIN[n]==='swap':bk.has(n);
   if(L.length)h+=`<div class="card"><h3>Ból przy boju</h3><p class="meta">Aplikacja nie ocenia przyczyny. Jeśli ból wraca, skonsultuj go z lekarzem lub fizjoterapeutą.</p>${L.map(n=>`<p><b>${esc(n)}</b>: ${esc(ask[n].why)}.</p><div class="row"><button class="chip" data-genpain="${esc(n)}|keep" aria-pressed="${!sw(n)}">${bk.has(n)?'Wróć do boju':'Zostaw'}</button><button class="chip" data-genpain="${esc(n)}|swap" aria-pressed="${sw(n)}">${bk.has(n)?'Zostań przy wariancie':'Zamień na lżejszy wariant'}</button></div>`).join('')}</div>`}
  const why=p.gen.why||[];
  if(why.length)h+=`<div class="card"><h3>Co się zmienia i dlaczego</h3>${why.map(w=>`<p><b>${esc((p.dayPrefix||'')+p.days[w.d].name)}:</b> ${esc(w.t)}</p>`).join('')}</div>`;
  const [lo,hi]=g.vol, rows=Object.keys(MG).filter(m=>ev.vol[m]).map(m=>{const x=Math.round(ev.vol[m]*2)/2,pr=g.prio.includes(m),st=x>hi?'dużo':pr&&x<lo?'mało':x<LOV(m)?'mało':'';
    return `<p class="genv"><span>${pr?'★ ':''}${MG[m]}${st?` <em class="hi">${st}</em>`:''}</span><b>${fmt(x)}</b><span class="meta">${pr?lo+'–'+hi:LOV(m)+'–10'}</span></p>`}).join('');
  h+=`<div class="card"><h3>Bilans tygodnia</h3><p class="meta">Serie na partię w tygodniu (pośrednie liczone jako pół) i zakres celu ${esc(g.name)}. ★ = priorytet celu.</p>${rows}</div>`;
  const LV={err:'Błąd',warn:'Uwaga',info:'Informacja'};
  h+=`<div class="card"><h3>Kontrola planu</h3>${ev.issues.length?ev.issues.map(x=>`<p><b>${LV[x.lv]}:</b> ${esc(x.t)}</p>`).join(''):'<p>Bez uwag: jedna partia na dzień, martwy ciąg i skłony z odpoczynkiem, superserie bez wspólnej partii, bilans serii w celu, czas do ok. 1 h 50 min.</p>'}
    <p class="meta">Czas liczony z twoich zapisów (przerwy, przejścia, rozgrzewka i rozciąganie), z poprawką o różnicę z ostatnich treningów.</p></div>`;
  h+=`<button class="primary" data-genok="1">Zapisz i zacznij od tygodnia 1</button>
    <p class="row" style="margin-top:10px"><button class="ghost" data-gensave="1">Zapisz na później</button><button class="ghost" data-gendrop="1">Odrzuć</button></p>
    <p class="meta">Zapisany plan trafia do kopii zapasowej i do eksportu dla Claude razem z powodami zmian, więc przy przeglądzie co 2–3 miesiące widać, co i dlaczego ułożyła aplikacja.</p>`;
  return h;
}

// wczytanie z linku: #pakiet=… (dane w części po #, nie trafiają na serwer)
function hashImport(){
  const m=location.hash.match(/^#(?:pakiet|plan|kopia)=(.+)$/); if(!m)return;
  history.replaceState(null,'',location.pathname+location.search);
  let txt;try{const b=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'));txt=new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0)))}catch(e){return toast('Link jest uszkodzony. Poproś o nowy.')}
  // link może przysłać każdy, więc nic nie wczytuje się bez zgody
  let o;try{o=clean(JSON.parse(txt))}catch(e){return toast('Link jest uszkodzony. Poproś o nowy.')}
  const what=Array.isArray(o.sessions)?`kopię z ${o.sessions.length} treningami`:'plan: '+(o.plans||[o]).map(p=>p&&p.name||'bez nazwy').join(', ');
  if(!window.confirm(`Ten link chce wczytać ${what}.\n\nWczytaj tylko wtedy, gdy znasz nadawcę. Wczytać?`))return toast('Link odrzucony. Nic się nie zmieniło.');
  importAny(txt);
}
setTimeout(hashImport,0);
setTimeout(()=>{try{if(ghCfg().dirty)ghSync()}catch(e){}try{ghPlans()}catch(e){}},2500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')try{ghPlans()}catch(e){}});
installAll();
migrate();
render();
