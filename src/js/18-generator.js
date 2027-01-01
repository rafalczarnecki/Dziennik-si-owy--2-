// ---------- generator następnego bloku ----------
// Układa kolejny blok z bieżącego planu i historii treningów (wszystko w telefonie, bez internetu). Zasady:
// • fazy na zmianę: po bloku siłowym (boje po 5–6 powt.) akumulacja (8–15 powt.), po akumulacji blok siłowy; 4. tydzień lżejszy;
// • boje główne zostają, a liczba ich serii zależy od wyniku (spadek: seria mniej, zastój z zapasem: seria więcej); ćwiczenie pomocnicze bez postępu w 3 treningach (albo trzeci blok z rzędu bez postępu) zmienia się na inne z tego wzorca;
// • nie wraca nic, co zamieniłeś na stałe albo oznaczyłeś bólem; twoje zamienniki zostają;
// • jedna partia na dzień; tył uda: jeden skłon i jedno uginanie w tygodniu, skłon w dniu najdalej od martwego ciągu wg twojego kalendarza;
// • najwyżej jedno ciężkie wyciskanie na przednie barki dziennie; superserie tylko z izolacji i brzucha, bez wspólnej okolicy;
// • partie priorytetowe celu ok. 11+ serii tygodniowo, pozostałe najwyżej ok. 10; czas dnia z twojej historii do ok. 1 h 50 min.
const MAIN_N=['Przysiad','Martwy ciąg klasyczny','Wyciskanie touch and go','Wyciskanie leżąc (WLZ)','Martwy ciąg sumo','Martwy ciąg z trap bar'];
const FDH=['Wyciskanie hantli na skosie dodatnim','Wyciskanie na skosie dodatnim','Pompki na poręczach','Wyciskanie hantli chwytem młotkowym'];
const isFD=n=>patOf(n)==='ohp'||FDH.includes(n);
const isBW=n=>BWX.includes(n)||/^(Podciąganie|Pompki na poręczach|Nordic)/.test(n);
// sprzęt: hantle / wyciąg i maszyny / masa ciała / sztanga; zamiennik najlepiej z tym samym sprzętem
const eqOf=n=>/hantl|Powell|Trap Y|Wznosy|goblet|Wejścia|bułgarski|Wykroki|Kas row/i.test(n)?'d':/wyciąg|Face pull|Ściąganie|Wood chopper|Prostowanie ramion|maszyn|suwnicy|Hack|Uginanie podudzi|Przywodzenie|Hammer/i.test(n)?'m':isBW(n)||/Hollow|Brzuszki/.test(n)?'b':'s';
const REG={bp:'b',bb:'b',bt:'b',klatka:'k',triceps:'r',biceps:'r',pion:'p',poziom:'p',prost:'p',czw:'n',dwu:'n',pos:'n',przyw:'n',brzuch:'c',skosne:'c'};
const regOf=n=>[...new Set(Object.entries(musOf(n)).filter(([,w])=>w===1).map(([m])=>REG[m]))];
// powtórzenia: [akumulacja, siła, szczyt z testem]
const REPT={squat:[8,6,5],dead:[6,5,4],bench:[8,6,5],close:[10,8,6],ohp:[10,8,6],squatM:[12,10,8],uni:[12,10,8],hinge:[10,8,8],glute:[12,10,8],addu:[15,12,12],vpull:[10,8,8],hpull:[12,10,8],lat:[15,12,12],rear:[15,12,12],curl:[12,10,10],ext:[12,10,10],ham:[12,10,10],rot:[15,12,12]};
const loOf=r=>r>=9?r-3:Math.max(1,r-2);
const RANK={main:0,comp:1,iso:2,core:3,cond:4}, ISO_ROT=['lat','rear','curl','ext','ham','addu','core','rot'];
const WD=['pon.','wt.','śr.','czw.','pt.','sob.','niedz.'];
const TCAP=6600;
function gRole(it){const p=patOf(it.n);if(it.sch==='rampa'||MAIN_N.includes(it.n))return 'main';if(p==='cond')return 'cond';if(p==='core'||p==='rot')return 'core';if(!p||['lat','rear','curl','ext','ham','addu'].includes(p))return 'iso';return 'comp'}
// dni tygodnia treningów planu (0 = poniedziałek) z ostatnich zapisów; bez danych dni rozłożone równo
function calendar(plan,n){
  const pick=f=>Array.from({length:n},(_,i)=>{const c={};S.sessions.filter(s=>f(s)&&s.day===i).slice(-6).forEach(s=>{const d=(new Date(s.date).getDay()+6)%7;c[d]=(c[d]||0)+1});
    const b=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return b?+b[0]:null});
  const ok=w=>!w.some(x=>x==null)&&new Set(w).size===n;
  let wd=pick(s=>s.plan===plan);
  if(!ok(wd))wd=pick(s=>PLANS[s.plan]&&PLANS[s.plan].days.length===n);
  return ok(wd)?{wd,known:true}:{wd:Array.from({length:n},(_,i)=>Math.round(i*7/n)),known:false};
}
// odstęp w dniach między dwoma dniami planu w tygodniowym cyklu (krótszy z dwóch kierunków)
const calGap=(wd,i,j)=>{const f=((wd[j]-wd[i])%7+7)%7;return f===0?7:Math.min(f,7-f)};
// czego nie proponować: ćwiczenia zamienione na stałe na inne z tego samego wzorca, z bólem, z bólem w profilu
// (zamiana na inny wzorzec, np. uginania nóg na skłon, znaczy „nie dubluj”, a nie „nie lubię”)
function genPrefs(){
  const out={},liked={},moved={};
  Object.entries(S.swaps||{}).forEach(([k,m])=>{const [p,d]=k.split('-'),D=PLANS[p]&&PLANS[p].days[+d];
    Object.entries(m||{}).forEach(([i,w])=>{if(!w||w.once||w.v)return; // wariant na 4 tygodnie (v) to nie twój wybór na stałe
      const o=D&&D.ex[+i];liked[w.name]=Math.max(liked[w.name]||0,w.since||1);if(o&&patOf(w.name)&&patOf(o[0])!==patOf(w.name)&&Date.now()-(w.since||0)<26*7*864e5)moved[o[0]]=1;
      if(o&&o[0]!==w.name&&(!patOf(w.name)||patOf(o[0])===patOf(w.name))&&(!out[o[0]]||out[o[0]].t<(w.since||1)))out[o[0]]={t:w.since||1,why:`zamieniłeś je na ${w.name}`}})});
  Object.keys(out).forEach(n=>{if(liked[n]>out[n].t)delete out[n]});
  // ból (znacznik albo uwaga): ćwiczenie pomocnicze odpoczywa 8 tygodni od ostatniego zgłoszenia, a po 2 zgłoszeniach w pół roku pół roku.
  // Boje nie są zamieniane po cichu: trafiają do ask, a decyzję podejmujesz w podglądzie bloku.
  const pain={},ask={},WK=7*864e5,now=Date.now();
  S.sessions.forEach(s=>s.ex.forEach(e=>{const t=Date.parse(s.date);if(isPain(e)&&now-t<=26*WK)(pain[e.name]=pain[e.name]||[]).push(t)}));
  Object.entries(pain).forEach(([n,ts])=>{const t=Math.max(...ts),c=ts.length;if(now-t>8*WK&&c<2)return;
    const why=c>1?`${c} razy zgłosiłeś przy nim ból (ostatnio ${fdate(t)})`:`zgłosiłeś przy nim ból (${fdate(t)})`;
    if(MAIN_N.includes(n))ask[n]={t,n:c,why};else out[n]={t,why}});
  String(S.profile||'').toLowerCase().split(/[.;\n]/).filter(x=>/b[óo]l|kontuzj|uraz/.test(x)).forEach(x=>Object.keys(G).forEach(n=>{
    const st=n.toLowerCase().slice(0,Math.max(6,n.length-2));if(x.includes(st)&&!out[n])out[n]={t:0,why:'w profilu jest przy nim ból'}}));
  const r={};Object.entries(out).forEach(([n,o])=>r[n]=o.why);
  // zdjęte przez ciebie w ostatnim pół roku na rzecz innego wzorca: nie są zakazane, ale idą na koniec listy zamienników
  return {out:r,liked,ask,moved};
}
// historia ćwiczenia: najlepsza seria (szac. 1RM) albo średnio powtórzeń/sekund na serię; bez lżejszych tygodni i gorszych dni
// stalled: co najmniej 3 treningi i ok. 2 tygodnie w tym samym zakresie bez poprawy ciężaru ani powtórzeń
// long: brak poprawy od co najmniej 4 tygodni w tym samym zakresie albo drugi blok z rzędu bez lepszego wyniku; dopiero to jest powód do wymiany ćwiczenia
// idle: ten sam ciężar i komplet powtórzeń za każdym razem, czyli nikt nie próbował dołożyć; to nie powód do zmiany ćwiczenia
function exHist(n,cur){
  const pts=[];
  S.sessions.forEach(s=>{const e=s.ex.find(x=>x.name===n);if(!e||!e.sets.length||badDay(e)||wasLight(s,e))return;
    const ws=e.sets.filter(x=>!x.top&&x.r);if(!ws.length)return;const kg=ws.some(x=>x.w), max=!kg&&isMaxEx(s,e), la=ws.filter(x=>x.rir!=null).pop();
    const v=kg?Math.max(...ws.filter(x=>x.w).map(x=>e1rm(x.w,Math.min(x.r,20)))):ws.reduce((a,x)=>a+x.r,0)/ws.length;
    pts.push({t:Date.parse(s.date),v,kg,plan:s.plan,reps:max?null:repsThen(s,e)||Math.min(...ws.map(x=>x.r)),minR:Math.min(...ws.map(x=>x.r)),
      work:ws.reduce((a,x)=>a+x.r*(kg?x.w||0:1),0)/ws.length,vr:kg?Math.max(...ws.filter(x=>x.w).map(x=>e1rm(x.w,Math.min(x.r,20)+Math.min(3,x.rir??0)))):v,top:Math.max(0,...ws.map(x=>x.w||0)),cut:ws.some(x=>x.parts&&x.parts.length),rir:la?la.rir:null,
      steps:kg?ws.slice(1).map((x,i)=>x.w&&ws[i].w?Math.round((x.w-ws[i].w)*100)/100:0):[]})});
  const last=pts[pts.length-1]||null, same=last?pts.filter(p=>p.reps===last.reps&&p.kg===last.kg):[];
  // ten sam wynik z większym zapasem to też postęp (porównujemy, gdy zapas jest wpisany w obu treningach)
  const better=(a,b)=>b.v>a.v*1.01||a.rir!=null&&b.rir!=null&&b.vr>a.vr*1.01||b.v>=a.v*.99&&b.work>a.work*1.015;
  const bi=last?same.reduce((k,p,i)=>last.t-p.t>=13*864e5?i:k,-1):-1, win=bi<0?[]:same.slice(bi);
  const stalled=win.length>=3&&!win.slice(1).some(p=>better(win[0],p)), weeks=win.length?Math.round((last.t-win[0].t)/(7*864e5)):0;
  const idle=stalled&&win.every(p=>p.top===win[0].top&&!p.cut&&(p.reps==null||p.minR>=p.reps)&&p.rir!==0);
  const sc=same.filter(p=>p.plan===(last&&last.plan)), up=f=>(sc[sc.length-1][f]-sc[0][f])/(sc[0][f]||1), prog=sc.length>=2?Math.max(up('v'),up('work'),sc.every(p=>p.rir!=null)?up('vr'):-1):null;
  // k ostatnich bloków z tym ćwiczeniem: żaden późniejszy nie dał wyniku lepszego niż pierwszy z nich o ponad 1%
  const flatB=k=>{const ids=[...new Set(pts.map(p=>p.plan))].slice(-k),kk=pts.filter(p=>ids.includes(p.plan)),rr=kk.every(p=>p.rir!=null)?'vr':'v',b=ids.map(id=>Math.max(...kk.filter(p=>p.plan===id&&p.kg===last.kg).map(p=>p[rr]),0));return ids.length===k&&ids[k-1]===cur&&b[0]>0&&Math.max(...b.slice(1))<=b[0]*1.01};
  const inCur=pts.filter(p=>p.plan===cur).length, li=last?same.reduce((k,p,i)=>last.t-p.t>=27*864e5?i:k,-1):-1, lw=li<0?[]:same.slice(li), long4=stalled&&lw.length>=4&&!lw.slice(1).some(p=>better(lw[0],p)), flat2=stalled&&inCur>=3&&flatB(2);
  return {n:pts.length,inCur,flat3:flatB(3),last,stalled,long:long4||flat2,idle,weeks:long4?Math.round((last.t-lw[0].t)/(7*864e5)):weeks,prog,lastT:last?last.t:0};
}
// ćwiczenie „na max” w planie tamtego treningu: liczba powtórzeń się zmienia, więc nie dzieli historii na osobne zakresy
function isMaxEx(s,e){const D=PLANS[s.plan]&&PLANS[s.plan].days[s.day];const x=D&&D.ex.find(q=>q[0]===e.name||q[0]===e.from)||((SYL[s.plan]||[])[s.day]||[]).find(q=>q[0]===e.name);return x?x[2]==='max':BWX.includes(e.name)}
// łagodniejsze warianty bojów, gdy po zgłoszonym bólu wybierzesz zamianę (żadnego trudniejszego, np. z deficytu)
const PAINALT={'Przysiad':['Przysiad goblet','Hack squat','Wypychanie nóg na suwnicy'],'Martwy ciąg klasyczny':['Martwy ciąg z bloków','Martwy ciąg z trap bar'],'Martwy ciąg sumo':['Martwy ciąg z bloków','Martwy ciąg z trap bar'],'Martwy ciąg z trap bar':['Martwy ciąg z bloków'],
  'Wyciskanie touch and go':['Wyciskanie hantli chwytem neutralnym','Floor press','Wyciskanie hantli'],'Wyciskanie leżąc (WLZ)':['Wyciskanie hantli chwytem neutralnym','Floor press','Wyciskanie hantli']};
// po bólu w ćwiczeniu pomocniczym: łagodniejsze zamienniki i lista tych, których wtedy nie proponujemy
const PAINACC={'Rumuński martwy ciąg':['Hip thrust'],'Wyciskanie leżąc wąsko':['Wyciskanie hantli chwytem neutralnym','Floor press'],'Wejścia na skrzynię':['Wypychanie nóg na suwnicy','Hack squat'],'Uginanie podudzi leżąc':['Uginanie podudzi siedząc']};
const PAINNO=['Good morning','JM press','Nordic curl','Pompki na poręczach','Wykroki chodzone','Przysiad bułgarski','Martwy ciąg z deficytu'];
const PHASE={acc:'Akumulacja',int:'Siła',real:'Szczyt i test'};
// ---------- cykl kilku bloków ----------
// Cykl to 3 bloki po 4 tygodnie (ok. 12 tygodni, tyle co przegląd z Claude): akumulacja → siła → szczyt z tygodniem testu.
// Cel cyklu: szacowane 1RM bojów (start z ostatnich 4 tygodni, cel ok. +3%). W bloku z testem schodzi liczba serii, ciężary zostają.
const MACRO_N=3, MPH=['acc','int','real'];
function macroPos(){const ms=S.macros||[];for(let k=ms.length-1;k>=0;k--){const m=ms[k],i=m.plans.indexOf(S.plan);if(i>=0)return i<MACRO_N-1?{m,idx:i+1}:{m:null,idx:0}}return {m:null,idx:0}}
const macroOf=id=>(S.macros||[]).find(m=>m.plans.includes(id))||null;
// najlepsze szacowane 1RM z serii do 12 powt. (bez lżejszych tygodni, testu i gorszych dni), w przedziale dat
// szac. 1RM z treningu: ostatnia seria z zapasem (bez wpisu 1, jak w teście), wcześniejsze z zapasem tylko, gdy jest wpisany
const e1ses=e=>{const w=e.sets.filter(x=>x.w&&x.r&&x.r<=12);return Math.max(0,...w.map((x,i)=>e1rir(x,i===w.length-1?1:0)))};
function bestE1(name,from=0,to=Infinity,plans){let b=0;S.sessions.forEach(s=>{const t=Date.parse(s.date);if(t<from||t>to||plans&&!plans.includes(s.plan))return;const e=s.ex.find(x=>x.name===name);
  if(!e||badDay(e)||wasLight(s,e))return;b=Math.max(b,e1ses(e))});return b}
// wynik testu w cyklu: ciężka trójka razem z zapasem (trójka z zapasem 2 to tyle co 5 powtórzeń do upadku). Bez wpisanego zapasu liczymy 1, dolną granicę z instrukcji
function testE1(m,name){let b=0;S.sessions.forEach(s=>{if(!m.plans.includes(s.plan)||!isTest(s.plan,s.week))return;const e=s.ex.find(x=>x.name===name);
  if(!e||badDay(e))return;e.sets.forEach((x,i)=>{if(x.w&&x.r&&x.r<=5)b=Math.max(b,x.top||i===0?e1rir(x,1):e1rm(x.w,x.r))})});return b}
const macroLifts=p=>[...new Set(p.days.flatMap(d=>d.ex.filter(x=>MAIN_N.includes(x[0])).map(x=>x[0])))];
// cel nowego cyklu: ok. +3%, a gdy jest poprzedni cykl, tempo z niego (80% osiągniętego przyrostu, od 2 do 6%)
function macroGoals(p){const o={},from=Date.now()-28*864e5,prev=(S.macros||[]).filter(m=>m.plans.length).slice(-1)[0];
  macroLifts(p).forEach(n=>{const b=bestE1(n,from)||bestE1(n);if(!b)return;const base=Math.round(b*2)/2;
    let pct=.03,why='';const g0=prev&&prev.goals&&prev.goals[n];
    if(g0&&g0.base){const r=macroRows(prev).find(x=>x.n===n),res=r&&Math.max(r.test||0,r.now||0);if(res){const gain=(res-g0.base)/g0.base;pct=Math.max(.02,Math.min(.06,gain*.8));why=`w cyklu ${prev.n} przyrost ${fmt(Math.round(gain*1000)/10)}%`}}
    // powrót po bólu: start z ostatnich 2 treningów tego boju, cel to ten sam poziom
    if(((p.gen||{}).ret||[]).includes(n)){const nb=Math.round(lastE1(n)*2)/2||base,goal=Math.ceil(nb/2.5)*2.5;o[n]={base:nb,goal,pct:Math.round((goal/nb-1)*1000)/10,why:'powrót po bólu, więc cel to poprzedni poziom'};return}
    // spadek: start z ostatnich 2 treningów, a cel to najpierw powrót do poziomu sprzed spadku
    if((liftTrend(n)||{}).k==='down'){const nb=Math.round(lastE1(n)*2)/2;if(nb&&nb<base){const goal=Math.max(Math.ceil(base/2.5)*2.5,Math.ceil((nb+2.5)/2.5)*2.5);o[n]={base:nb,goal,pct:Math.round((goal/nb-1)*1000)/10,why:'wynik spadł, więc cel to najpierw powrót do poprzedniego poziomu'};return}}
    o[n]={base,goal:Math.max(Math.ceil(base*(1+pct)/2.5)*2.5,Math.ceil((base+2.5)/2.5)*2.5),pct:Math.round(pct*1000)/10,why}});return o}
// lepszy z 2 ostatnich zwykłych treningów
const lastE1=n=>Math.max(0,...S.sessions.map(s=>{const e=s.ex.find(x=>x.name===n);return e&&!badDay(e)&&!wasLight(s,e)?e1ses(e):0}).filter(Boolean).slice(-2));
// kolejny blok tego samego cyklu po spadku: cel schodzi do wyniku osiągalnego w tygodniach, które zostały, ale nie poniżej startu cyklu
function macroDown(goals,idx,ret=[]){Object.entries(goals).forEach(([n,g])=>{if(ret.includes(n)||(liftTrend(n)||{}).k!=='down')return;const now=lastE1(n);if(!now)return;
  const ng=Math.max(Math.ceil((g.base||0)/2.5)*2.5,Math.ceil(now*(1+.03*(MACRO_N-idx)/MACRO_N)/2.5)*2.5);if(!(ng<g.goal))return;
  (g.prev=g.prev||[]).push({goal:g.goal,date:new Date().toISOString(),best:Math.round(now*2)/2,down:1});g.goal=ng});return goals}
// koniec bloku: warianty na 4 tygodnie wracają do bojów, a zastój w nich liczy się od nowa
function endVariants(id){Object.entries(S.swaps||{}).forEach(([k,m])=>{if(k.replace(/-\d+$/,'')!==id)return;Object.values(m||{}).forEach(w=>{if(w&&w.v)S.weak[w.v]={from:metricHist(w.v).length}})})}
// początek bloku: bój wracający po bólu zaczyna ok. 10% lżej, a zastój liczy się od nowa
function startReturns(p){(p&&p.gen&&p.gen.ret||[]).forEach(n=>{if(G[n])S.weak[n]={from:metricHist(n).length,rst:{t:Date.now(),ret:true}}})}
// opis zmiany celu w trakcie cyklu
const goalCh=r=>r.prev?`cel ${r.goal<r.prev?'obniżony':'podniesiony'} z ${fmt(r.prev)}`:'';
// cel osiągnięty przed testem: po 2 treningach z wynikiem na poziomie celu (albo 1 treningu wyraźnie, o 2%, powyżej) cel rośnie.
// Nowy cel: najlepszy wynik + ok. 3% w proporcji do tygodni, które zostały do końca cyklu (co najmniej +2,5 kg). Ćwiczenia i ciężary na treningu się nie zmieniają.
function macroCheck(){const m=macroOf(S.plan);if(!m||m.plans.indexOf(S.plan)<0||isTest(S.plan,S.week))return [];const from=macroStart(m),out=[];
  Object.entries(m.goals||{}).forEach(([n,g])=>{const per=S.sessions.filter(s=>m.plans.includes(s.plan)&&Date.parse(s.date)>=from).map(s=>{const e=s.ex.find(x=>x.name===n);
      if(!e||badDay(e)||wasLight(s,e))return 0;return e1ses(e)}).filter(Boolean);
    const best=Math.max(0,...per);if(!(per.filter(v=>v>=g.goal).length>=2||best>=g.goal*1.02))return;
    const wrem=Math.max(2,MACRO_N*4-Math.floor((Date.now()-from)/(7*864e5))),ng=Math.max(g.goal+2.5,Math.ceil(best*(1+.03*wrem/(MACRO_N*4))/2.5)*2.5);
    (g.prev=g.prev||[]).push({goal:g.goal,date:new Date().toISOString(),best:Math.round(best*2)/2});
    out.push(`${n}: cel ${fmt(g.goal)} kg osiągnięty (${fmt(Math.round(best*2)/2)} kg), nowy cel ${fmt(ng)} kg`);g.goal=ng});
  return out}
// cykle zapisane przed zmianą miary (start i cel bez zapasu): przeliczenie z tych samych treningów, procent celu bez zmian
function macroFix(){let ch=false;(S.macros||[]).forEach(m=>{if(m.mr)return;m.mr=1;ch=true;const st=macroStart(m);
  Object.entries(m.goals||{}).forEach(([n,g])=>{if(!g.base)return;const b=bestE1(n,st-28*864e5,st-1)||0;if(!(b>g.base))return;const k=b/g.base;g.base=Math.round(b*2)/2;g.goal=Math.ceil(g.goal*k/2.5-1e-6)*2.5;(g.prev||[]).forEach(q=>{q.goal=Math.ceil(q.goal*k/2.5-1e-6)*2.5})})});return ch}
function macroStart(m){const t=S.sessions.filter(s=>m.plans.includes(s.plan)).map(s=>Date.parse(s.date));return t.length?Math.min(...t):Date.parse(m.created)}
// podsumowanie cyklu: na każdy bój start, teraz (najlepsze w cyklu), cel i test
// najlepszy wynik tylko z treningów tego cyklu (bloki cyklu), żeby starsze cykle nie łapały późniejszych wyników
function macroRows(m){return Object.entries(m.goals||{}).map(([n,g])=>({n,base:g.base,goal:g.goal,prev:g.prev&&g.prev.length?g.prev[0].goal:null,now:Math.round(bestE1(n,0,Infinity,m.plans)*2)/2,test:Math.round(testE1(m,n)*2)/2}))}
function macroCard(){
  const ms=(S.macros||[]);if(!ms.length)return '';
  const cur=macroOf(S.plan), k=cur?cur.plans.indexOf(S.plan):-1;
  const one=(m,open)=>{const st=macroStart(m),end=st+MACRO_N*28*864e5,rows=macroRows(m),done=m.plans.length===MACRO_N&&rows.some(r=>r.test);
    const head=`<p><b>Cykl ${m.n}</b> <span class="meta">${fdate(st)} – ok. ${fdate(end)}${m===cur?`, blok ${k+1} z ${MACRO_N}: ${esc(PHASE[MPH[k]].toLowerCase())}, tydzień ${S.week}`:done?', zakończony':''}</span></p>`;
    const lifts=rows.map(r=>`<p class="genv mrow"><span>${esc(r.n)}${r.prev?`<br><small class="meta">${goalCh(r)}</small>`:''}</span><span class="meta">${fmt(r.base)} → <b>${fmt(r.goal)}</b></span><span>${r.test?`test <b>${fmt(r.test)}</b>${r.test>=r.goal?' ✓':''}`:r.now?`teraz ${fmt(r.now)}`:'–'}</span></p>`).join('');
    const blocks=m.plans.map((id,i)=>{const P=S.userPlans&&S.userPlans[id],gp=P&&P.gen&&P.gen.prio,du=S.sessions.filter(s=>s.plan===id&&s.dur&&!isLight(s.plan,s.week)&&!isTest(s.plan,s.week)).map(s=>s.dur);
      return `<p class="meta">${i+1}. ${esc(P?P.name:id)} ${esc(PHASE[MPH[i]].toLowerCase())}${gp?': '+Object.entries(gp).map(([mm,v])=>`${MG[mm].toLowerCase()} ${fmt(v)}`).join(', '):''}${du.length?`; trening średnio ${fdur(du.reduce((a,b)=>a+b,0)/du.length)}`:''}</p>`}).join('');
    return open?head+lifts+blocks:`<details><summary>${head}</summary>${lifts}${blocks}</details>`};
  const last=ms[ms.length-1];
  return `<div class="card"><h3>Cykle (kilka miesięcy)</h3><p class="meta">Cykl to 3 bloki: akumulacja, siła, szczyt z tygodniem testu. Szacowane 1RM w kg: start → <b>cel</b>, potem wynik testu (ciężka trójka) albo najlepszy wynik w cyklu.</p>
    ${one(cur||last,true)}${ms.filter(m=>m!==(cur||last)).reverse().map(m=>one(m,false)).join('')}</div>`;
}

function genName(P,phase){
  const m=/Blok\s+(\d+)\.(\d+)/.exec(P.name||''), a=m?+m[1]:1, b=m?+m[2]+1:1;
  let id='g'+a+b, k=0;
  const busy=x=>S.userPlans&&S.userPlans[x]&&(!S.userPlans[x].gen||S.sessions.some(s=>s.plan===x));
  while(busy(id+(k?String.fromCharCode(97+k):'')))k++;
  return {name:`Blok ${a}.${b}`,sub:`${PHASE[phase]}, z aplikacji`,id:id+(k?String.fromCharCode(97+k):'')};
}
// grupy dnia (superseria = jedna grupa) dla modelu czasu
function genGroups(items){const one=x=>({n:x.n,sets:x.sets,reps:repsOf(x.reps,x.lo)});
  const out=[],seen={};items.forEach(it=>{if(it.ss){if(seen[it.ss])return;seen[it.ss]=1;out.push(items.filter(x=>x.ss===it.ss).map(one))}else out.push([one(it)])});return out}

function genPlan(opt={}){
  const cur=opt.from||S.plan, P=PLANS[cur], src=PLANSRC[cur]; if(!P||!src)return null;
  const goal=GOALS[S.goal]?S.goal:'sport', g=GOALS[goal], prio=g.prio, n=P.days.length, pk=i=>cur+'-'+i;
  const cal=calendar(cur,n), pref=genPrefs(), H={}, hist=x=>H[x]||(H[x]=exHist(x,cur)), tm=tModel();
  let cap=TCAP;
  // miejsce w cyklu: blok 1 akumulacja, 2 siła, 3 szczyt z tygodniem testu
  const mp=opt.macro||macroPos(), idx=mp.idx, phase=MPH[idx], PI=idx, why=[], say=(d,t)=>why.push({d,t}), ramps=P.days.some(d=>d.ex.some(x=>x[3]==='rampa'));
  const sayS=(d,it,t)=>{it.sw={d,t}};
  const dn=i=>(P.dayPrefix||'')+P.days[i].name;
  // 1. tydzień z bieżącego planu: ćwiczenia (z twoimi stałymi zamiennikami) i dodatki celu
  const W=P.days.map((d,i)=>{const D=src.days[i]||{},sw=S.swaps[pk(i)]||{},off=S.sylOff[pk(i)]||[],ex=((src.extra||{})[goal]||[])[i]||[];
    const items=d.ex.map((x,j)=>{const w=sw[j],nm=w&&!w.once&&!w.v?w.name:x[0];if(w&&w.v&&w.name!==x[0])say(i,`${x[0]}: wraca do planu. ${w.name} był tylko tymczasowym wariantem.`);if(nm!==x[0])say(i,`${nm}: zostaje twój zamiennik (zamiast: ${x[0]}).`);
      return {n:nm,sets:x[1],s0:x[1],reps:x[2],sch:x[3]||'',rir:x[4]??null,ss:x[6]||null,x:false}});
    (D.add||[]).forEach(x=>items.push({n:x[0],sets:x[1],s0:x[1],reps:x[2],sch:'',rir:null,x:false}));
    if(S.syl!==false)ex.filter(x=>!off.includes(x[0])).forEach(x=>items.push({n:x[0],sets:x[1],s0:x[1],reps:x[2],lo:x[3]??null,ss:x[4]||null,rest:x[5]||null,lab:x[6]||null,x:true}));
    return {items,warmup:(D.warmup||DEF_ROUT.w).map(r=>r.slice()),stretch:(D.stretch||DEF_ROUT.s).map(r=>r.slice())}});
  const srcPat=W.map(d=>new Set(d.items.map(it=>patOf(it.n))));
  const dayOfIt=it=>W.findIndex(d=>d.items.includes(it));
  const all=()=>W.flatMap((d,i)=>d.items.map(it=>({it,i})));
  const has=x=>all().some(o=>o.it.n===x);
  const clashOn=(x,i,skip)=>{const m=primOf(x);return W[i].items.some(o=>o!==skip&&o.n!==x&&primOf(o.n).some(y=>m.includes(y)))};
  const dayT=i=>tGroups(genGroups(W[i].items),tm);
  const place=(it,i)=>{const d=W[i].items,r=RANK[gRole(it)];let k=d.length;
    if(!it.x){k=d.findIndex(o=>o.x||RANK[gRole(o)]>r);if(k<0)k=d.length}d.splice(k,0,it)};
  const move=(it,i,j)=>{W[i].items.splice(W[i].items.indexOf(it),1);if(it.ss)W[i].items.forEach(o=>{if(o.ss===it.ss)o.ss=null});it.ss=null;place(it,j)};
  const drop=(it,i)=>{W[i].items.splice(W[i].items.indexOf(it),1);if(it.ss)W[i].items.forEach(o=>{if(o.ss===it.ss)o.ss=null})};
  // kandydaci na zamianę: ten sam wzorzec, nie w tym tygodniu, bez zastoju, bez konfliktu partii w tym dniu; najpierw twoje zamienniki, potem najdawniej robione
  const hurtP=new Set(Object.keys(pref.out).filter(n=>/ból/.test(pref.out[n])).map(patOf));
  const cands=(it,i,pat)=>candsAll(it,i,pat).filter(x=>!(PAINNO.includes(x)&&(hurtP.has(patOf(x))||hurtP.has(patOf(it.n)))));
  const candsAll=(it,i,pat)=>{const p=pat||patOf(it.n),bw=x=>isBW(x)&&!(hist(x).last&&hist(x).last.minR>=8)?1:0;return [...new Set([...(pat?[]:ALT[it.n]||[]),...(MX[p]||[])])]
    .filter(c=>c!==it.n&&G[c]&&!MAIN_N.includes(c)&&!pref.out[c]&&!has(c)&&!clashOn(c,i,it)&&(!hist(c).stalled||hist(c).idle)
      &&!(p==='ham'&&(c==='Uginanie podudzi'||isBW(c)&&!hist(c).last)))
    .sort((a,b)=>(pref.moved[a]?1:0)-(pref.moved[b]?1:0)||(pref.liked[b]?1:0)-(pref.liked[a]?1:0)||(ISO_ROT.includes(p)?(MX[p]||[]).indexOf(a)-(MX[p]||[]).indexOf(b):(it.n?(eqOf(a)!==eqOf(it.n))-(eqOf(b)!==eqOf(it.n)):bw(a)-bw(b))||hist(a).lastT-hist(b).lastT))};
  // 2. wykluczone i bez postępu
  const idleSaid=new Set();
  const painSw=opt.pain||{}, back0=(src.gen||{}).back||{}, ret=[];
  all().forEach(({it,i})=>{
    // bój zamieniony w poprzednim bloku po bólu (gen.back): wraca, gdy zgłoszenie bólu wygasło albo tak zdecydujesz; do tego czasu zostaje wariant
    const o0=(back0[it.n]||{}).o;
    if(o0&&G[o0]&&MAIN_N.includes(o0)&&!has(o0)&&!pref.out[o0]){const a=pref.ask[o0];
      if(!a||painSw[o0]==='keep'){say(i,`${o0}: wraca do planu. ${it.n} był zamiennikiem po bólu. Pierwszy trening będzie ok. 10% lżejszy.`);it.n=o0;it.fresh=1;ret.push(o0);return}
      it.bk={o:o0};if(!pref.out[it.n]&&!pref.ask[it.n]){say(i,`${it.n}: zostaje zamiast: ${o0}, bo ${a.why}. Zdecyduj poniżej, czy bój ma wrócić.`);return}}
    const r=gRole(it);
    if(pref.ask[it.n]){const o=it.n,c=painSw[o]==='swap'&&(PAINALT[o]||[]).find(x=>G[x]&&!has(x)&&!pref.out[x]&&!pref.ask[x]);
      if(c){say(i,`${o} → ${c}: ${pref.ask[o].why}. Twoja decyzja, lżejszy wariant na ten blok.`);it.n=c;it.fresh=1;it.bk=it.bk||{o}}
      else say(i,`${o}: zostaje, choć ${pref.ask[o].why}. Zdecyduj poniżej.`);
      return}
    if(pref.out[it.n]){const hurt=/ból/.test(pref.out[it.n]),c=hurt?(PAINACC[it.n]||[]).find(x=>G[x]&&!has(x)&&!pref.out[x]&&!clashOn(x,i,it))||cands(it,i).find(x=>!PAINNO.includes(x)):cands(it,i)[0];if(c){say(i,`${it.n} → ${c}: ${pref.out[it.n]}.`);it.n=c}else{drop(it,i);say(i,`${it.n}: usunięte, bo ${pref.out[it.n]}.`)}return}
    if(r==='main'||r==='cond')return;
    const h=hist(it.n);
    if(h.idle){if(!idleSaid.has(it.n))say(i,`${it.n}: zostaje. Od ${h.weeks} tygodni ten sam wynik, ale serie są zaliczone, więc aplikacja poprowadzi powtórzeniami zamiast zmieniać ćwiczenie.`);idleSaid.add(it.n);return}
    if(h.stalled&&rstAgo(it.n,4)){say(i,`${it.n}: zostaje, bo właśnie odbudowujesz w nim wynik.`);return}
    const f3=h.flat3&&h.inCur>=3&&!(h.prog>0.02), again=h.stalled&&rstAgo(it.n,16);
    if(h.stalled&&!h.long&&!f3&&!again){say(i,`${it.n}: zostaje. Brak poprawy od ${h.weeks} tygodni to za krótko na wymianę. Jeśli w kolejnym bloku też nie ruszy, aplikacja zaproponuje inne ćwiczenie.`);return}
    if(h.stalled||f3){const c=cands(it,i)[0];if(c){say(i,`${it.n} → ${c}: ${again&&!h.long?'po odjęciu ciężaru nadal bez poprawy':h.long&&h.weeks<4?'drugi blok z rzędu bez lepszego wyniku':h.stalled?`bez poprawy od ${h.weeks} tygodni`:'trzeci blok z rzędu bez postępu'}.`);it.n=c;it.fresh=1}}});
  // 3. tył uda: jedno uginanie i jeden skłon; skłon w dniu najdalej od martwego ciągu
  const isH=it=>patOf(it.n)==='hinge', isC=it=>patOf(it.n)==='ham';
  const dl=W.findIndex(d=>d.items.some(it=>patOf(it.n)==='dead'&&gRole(it)==='main'));
  const far=dl<0?null:W.map((_,i)=>i).filter(i=>i!==dl).sort((a,b)=>calGap(cal.wd,b,dl)-calGap(cal.wd,a,dl)||a-b)[0];
  {const cs=all().filter(o=>isC(o.it)),hs=all().filter(o=>isH(o.it));
   if(cs.length>=2&&!hs.length){const o=cs.find(o=>o.i===far)||cs[cs.length-1],c=cands(o.it,o.i,'hinge')[0];
     if(c){say(o.i,`${o.it.n} → ${c}: dwa uginania nóg w tygodniu to ten sam ruch; skłon pracuje na tył uda w rozciągnięciu.`);Object.assign(o.it,{n:c,fresh:1})}}
   if(hs.length>=2){const o=hs.sort((a,b)=>(dl<0?0:calGap(cal.wd,a.i,dl)-calGap(cal.wd,b.i,dl)))[0],c=cands(o.it,o.i,'ham')[0];
     if(c){say(o.i,`${o.it.n} → ${c}: dwa skłony obok martwego ciągu to za dużo pracy dolnych pleców.`);Object.assign(o.it,{n:c,fresh:1})}}}
  if(far!=null)all().filter(o=>isH(o.it)&&o.i!==far).forEach(o=>{const c=W[far].items.find(isC);
    move(o.it,o.i,far);if(c)move(c,far,o.i);
    say(far,`${o.it.n} z dnia ${dn(o.i)} na ${dn(far)}: ${cal.known?`trenujesz ${WD[cal.wd[far]]}, najdalej od martwego ciągu (${WD[cal.wd[dl]]})`:'najdalej od martwego ciągu'}${c?`; ${c.n} na ${dn(o.i)}`:''}.`)});
  // 4. najwyżej jedno ciężkie wyciskanie na przednie barki dziennie
  W.forEach((d,i)=>{const f=d.items.filter(it=>isFD(it.n)).sort((a,b)=>(patOf(b.n)==='ohp')-(patOf(a.n)==='ohp'));
    f.slice(1).forEach(it=>{const to=W.map((_,j)=>j).filter(j=>j!==i&&!W[j].items.some(x=>isFD(x.n))&&!clashOn(it.n,j,it)).sort((a,b)=>dayT(a)-dayT(b))[0];
      if(to!=null&&dayT(to)+it.sets*tm.iv(it.n)+tm.tr(it.n)<=cap){move(it,i,to);say(to,`${it.n} z dnia ${dn(i)} na ${dn(to)}: ${dn(i)} ma już ${f[0].n}, dwa ciężkie wyciskania męczą przednie barki.`)}
      else{drop(it,i);say(i,`${it.n}: usunięte. Razem z ${f[0].n} za mocno męczy przednie barki, a w innych dniach nie mieści się w czasie albo dubluje partię.`)}})});
  // 5. zakresy powtórzeń, serie i RIR wg fazy (base: liczba serii poza blokiem z testem, żeby nowy cykl nie zaczynał się od obciętej)
  const base={};
  all().forEach(({it})=>{const r=gRole(it),p=patOf(it.n);
    if(r==='cond'||it.reps==='max'){if(!it.x)it.rir=it.rir??1;return}
    let reps=(REPT[p]||[12,10,10])[PI];
    if(r!=='main'&&(p==='bench'||p==='squat'))reps=(p==='bench'?[12,10,8]:[10,8,6])[PI];
    const h=hist(it.n);if(h.last&&!h.last.kg)reps=Math.max(3,Math.min(12,h.last.minR+Math.min(3,h.last.rir??1)-1));  // masa ciała: najsłabsza seria razem z jej zapasem, minus 1, żeby 1. tydzień nie był do upadku
    if(it.x){it.reps=reps;it.lo=loOf(reps);return}
    it.reps=reps;it.sch=r==='main'&&ramps?'rampa':'';it.rir=r==='main'?(phase==='real'?[2,2,1,2]:[3,2,1,3]):r==='comp'||p==='ham'?[2,2,1,3]:[1,1,1,3];
    const s0=it.sets,top=phase==='real'?3:4,b0=phase!=='real'&&src.gen&&(src.gen.base||{})[it.n]||it.sets;base[it.n]=Math.max(3,Math.min(4,b0));it.sets=r==='main'?top:Math.min(phase==='real'&&r==='comp'&&primOf(it.n).some(m=>prio.includes(m))?4:top,base[it.n]);if(it.sets!==s0)sayS(0,it,it.sets>s0?'wraca zwykła liczba serii':phase==='real'?'przed testem mniej serii, ciężary zostają':`w tej fazie ${r==='main'?'boje mają po 4 serie':'ćwiczenia pomocnicze mają 3–4 serie'}`)});
  // 5b. boje wg wyniku z ok. 4–12 tygodni: postęp bez zmian, spadek o serię mniej, zastój z zapasem ok. 2 powtórzeń o serię więcej (krok 8c, jeśli jest czas)
  const moreSets=[];
  all().forEach(({it,i})=>{if(gRole(it)!=='main'||it.fresh||!MAIN_N.includes(it.n))return;const t=liftTrend(it.n);if(!t||t.k==='up')return;
    const wk=pl(t.weeks,['tygodnia','tygodni','tygodni']);
    if(t.k==='down'){it.sets=Math.max(2,it.sets-1);it.sw=null;it.s0=it.sets;say(i,`${it.n}: wynik spadł, więc w tym bloku ${pl(it.sets,['seria','serie','serii'])}, żeby zejść ze zmęczenia. Ciężary przeliczą się z ostatnich treningów.`)}
    else if(phase!=='real'&&t.spare!=null&&t.spare>=1.5)moreSets.push({it,i,wk});
    else say(i,`${it.n}: brak progresu od ${wk}. ${phase==='real'?'Przed testem liczba serii się nie zwiększa.':t.spare==null?'Bez wpisanego zapasu (RIR) aplikacja nie dokłada serii.':'Serie kończysz blisko granicy, więc nie dokładam kolejnej: najpierw sen, jedzenie i przerwy.'}`)});
  // 6. superserie: tylko izolacja i brzuch, bez wspólnej okolicy
  W.forEach((d,i)=>{const gs={};d.items.forEach(it=>{if(it.ss)(gs[it.ss]=gs[it.ss]||[]).push(it)});
    Object.values(gs).forEach(q=>{if(q.length!==2){q.forEach(x=>x.ss=null);return}const [a,b]=q;
      const same=regOf(a.n).some(r=>regOf(b.n).includes(r)), heavy=q.some(x=>!['iso','core','cond'].includes(gRole(x)));
      if(same||heavy){a.ss=b.ss=null;say(i,`${a.n} i ${b.n} osobno, nie w superserii: ${same?'pracują na tę samą okolicę, druga seria byłaby robiona na zmęczonych mięśniach':'ćwiczenie złożone potrzebuje pełnej przerwy'}.`)}})});
  // 7. bilans serii i czas dnia. Partie priorytetowe celu do ok. 11 serii, pozostałe najwyżej 10; dzień do ok. 1 h 50 min.
  // Najpierw robimy miejsce (superseria z izolacji i brzucha, seria mniej tam, gdzie partia ma zapas), dopiero potem coś usuwamy,
  // i nigdy nie schodzimy poniżej minimum partii (np. tył uda 6 serii, brzuch 6).
  const vol=()=>{const v={};all().forEach(({it})=>Object.entries(musOf(it.n)).forEach(([m,w])=>v[m]=(v[m]||0)+it.sets*w));return v};
  // cel serii na partie priorytetowe: akumulacja i siła ok. 11 (cel sportowy), w bloku z testem dolna granica celu, żeby zejść ze zmęczenia
  const aim=Math.min(g.vol[1]-2,g.vol[0]+(phase==='real'?0:3)), PAT={bb:'lat',bt:'rear',pion:'vpull',biceps:'curl',triceps:'ext',poziom:'hpull'};
  const MINV={czw:6,dwu:6,pos:4,klatka:5,poziom:6,pion:6,triceps:4,bp:3,prost:3,brzuch:6,skosne:3};
  const floor=m=>prio.includes(m)?aim:(MINV[m]||0), floorT=m=>prio.includes(m)?g.vol[0]+(phase==='real'?0:2):(MINV[m]||0);
  // jedyne ćwiczenie danego wzorca w tygodniu (np. jedyny skłon, jedno uginanie nóg, jedno ćwiczenie jednonóż) zostaje
  const ESS=['squat','squatM','uni','dead','hinge','ham','bench','close','ohp','vpull','hpull','core','rot'];
  // wzorce, bez których plan ma dziurę: ich jedyne ćwiczenie zostaje nawet kosztem kilku minut ponad 2 h
  const CORE=['squat','dead','hinge','ham','bench','ohp','vpull','hpull','core'], keep=it=>CORE.includes(patOf(it.n))&&all().filter(o=>patOf(o.it.n)===patOf(it.n)).length<2;
  const only=it=>ESS.includes(patOf(it.n))&&all().filter(o=>patOf(o.it.n)===patOf(it.n)).length<2;
  const direct=it=>Object.entries(musOf(it.n)).filter(([,w])=>w===1).map(([m])=>m);
  const used=i=>new Set([...W[i].items.map(it=>it.ss),...Object.values(src.extra||{}).flatMap(e=>(e[i]||[]).map(x=>x[4]))].filter(Boolean));
  const newSS=i=>['Z','Y','X','W','V'].find(L=>!used(i).has(L));
  const pairOnce=i=>{const d=W[i].items,free=d.filter(it=>!it.ss&&['iso','core','cond'].includes(gRole(it)));let best=null;
    for(let a=0;a<free.length;a++)for(let b=a+1;b<free.length;b++){const A=free[a],B=free[b];if(regOf(A.n).some(r=>regOf(B.n).includes(r)))continue;
      const sc=gRole(A)===gRole(B)?1:0;if(!best||sc<best.sc)best={sc,p:[A,B]}}
    const L=best&&newSS(i);if(!L)return false;
    best.p.forEach(x=>{x.ss=L;d.splice(d.indexOf(x),1)});const k=d.findIndex(o=>o.x);d.splice(k<0?d.length:k,0,...best.p.slice().sort((x,y)=>x.x-y.x));
    say(i,`${best.p[0].n} + ${best.p[1].n} w superserii (różne partie), żeby trening zmieścił się w ok. 1 h 50 min.`);return true};
  // seria mniej: najpierw partie bez priorytetu i ćwiczenia lżejsze; przy dokładaniu serii na priorytet nie zdejmujemy serii z innego priorytetu
  const isP=it=>direct(it).some(m=>prio.includes(m));
  const trimOnce=(i,fin,min=3)=>{const v=vol(),slack=it=>Math.min(99,...direct(it).map(m=>(v[m]||0)-1-floorT(m)));
    const c=W[i].items.filter(it=>gRole(it)!=='main'&&it.sets>min&&slack(it)>=0&&(fin||!isP(it))).sort((a,b)=>isP(a)-isP(b)||(tCls(a.n)==='h')-(tCls(b.n)==='h')||slack(b)-slack(a))[0];
    if(!c)return false;c.sets--;sayS(i,c,'żeby trening zmieścił się w czasie');return true};
  const snap=i=>({items:W[i].items.slice(),st:W[i].items.map(it=>({it,sets:it.sets,ss:it.ss,sw:it.sw})),w:why.length});
  const restore=(i,s)=>{W[i].items=s.items;s.st.forEach(o=>{o.it.sets=o.sets;o.it.ss=o.ss;o.it.sw=o.sw});why.length=s.w};
  // usunięcie najmniej ważnego ćwiczenia: izolacja, potem brzuch, potem złożone; partie zostają powyżej minimum, jedyny wzorzec tygodnia zostaje.
  // keepP: nie ruszaj ćwiczeń na priorytet (gdy robimy miejsce dla innego priorytetu); hard: dzień ponad 2 h, wtedy też jedyny wzorzec i kondycja
  const dropOnce=(i,keepP,hard)=>{const v=vol(),val={cond:0,iso:1,core:2,comp:3};
    const r=W[i].items.filter(it=>val[gRole(it)]!=null&&(hard||gRole(it)!=='cond')&&!(keepP&&isP(it))&&(hard?!keep(it):!only(it))&&direct(it).every(m=>(v[m]||0)-it.sets>=(hard&&!prio.includes(m)?Math.min(3,floorT(m)):floorT(m))))
      .sort((a,b)=>val[gRole(a)]-val[gRole(b)])[0];
    if(r)drop(r,i);return r||null};
  const tighten=(i,need,fin)=>{let guard=20;while(dayT(i)+need>cap&&guard--){if(pairOnce(i)||trimOnce(i,fin))continue;break}return dayT(i)+need<=cap};
  const makeRoom=(i,need,canDrop)=>{const s=snap(i);let guard=4;
    while(!tighten(i,need)){if(!canDrop||!guard--)break;const r=dropOnce(i,true);if(!r)break;say(i,`${r.n}: usunięte, żeby zrobić miejsce na partię priorytetową celu (${direct(r).map(m=>MG[m].toLowerCase()).join(', ')||'ta partia'} mają dość pracy w innych ćwiczeniach).`)}
    if(dayT(i)+need<=cap)return true;restore(i,s);return false};
  // dwa przejścia: najpierw do ok. 1 h 50 min; jeśli partia priorytetowa jest nadal poniżej celu, drugie do ok. 1 h 55 min
  // w blokach 2–3 cyklu wzrost serii na priorytety może wydłużyć dzień do ok. 1 h 55 min (twój limit to 2 h)
  for(const pass of [0,1]){let guard=30;if(pass){const v=vol();if(!prio.some(x=>(v[x]||0)<(phase==='int'?aim:g.vol[0])))break;cap=TCAP+300}
   while(guard--){const v=vol(),m=prio.filter(x=>(v[x]||0)<(pass&&!idx?g.vol[0]:aim)).sort((a,b)=>(v[a]||0)-(v[b]||0))[0];if(!m)break;let ok=false;
     // a) seria więcej w ćwiczeniu na tę partię (najwyżej 4)
     for(const o of all().filter(({it})=>musOf(it.n)[m]===1&&gRole(it)!=='main'&&it.sets<4).sort((a,b)=>dayT(a.i)-dayT(b.i))){
       if(makeRoom(o.i,tm.iv(o.it.n))){o.it.sets++;sayS(o.i,o.it,`żeby ${MG[m].toLowerCase()} (priorytet celu) miały ok. ${aim} serii w tygodniu`);ok=true;break}}
     // b) nowe ćwiczenie na tę partię w dniu, w którym jej nie ma
     if(!ok&&phase!=='real'&&PAT[m])for(const i of W.map((_,i)=>i).filter(i=>!W[i].items.some(it=>musOf(it.n)[m]===1)).sort((a,b)=>dayT(a)-dayT(b))){
       const c=cands({n:''},i,PAT[m])[0];if(!c||!makeRoom(i,2*tm.iv(c)+tm.tr(c),true))continue;
       const r=(REPT[PAT[m]]||[12,10,10])[PI], it0={n:c,sets:3,fresh:1,ss:null};
       if(['lat','rear','curl','ext'].includes(PAT[m])&&S.syl!==false)Object.assign(it0,{x:true,reps:r,lo:loOf(r)});
       else Object.assign(it0,{x:false,reps:r,sch:'',rir:gRole(it0)==='comp'?[2,2,1,3]:[1,1,1,3]});
       place(it0,i);say(i,`${c}: nowe ćwiczenie, 3 serie, żeby ${MG[m].toLowerCase()} (priorytet celu) miały ok. ${aim} serii w tygodniu.`);ok=true;break}
     if(!ok)break}}
  cap=idx?TCAP+300:TCAP;
  Object.keys(MG).filter(m=>!prio.includes(m)).forEach(m=>{let v=vol(),guard=8;
    while((v[m]||0)>10&&guard--){const c=all().filter(({it})=>musOf(it.n)[m]===1&&gRole(it)!=='main'&&it.sets>3).sort((a,b)=>b.it.sets-a.it.sets)[0];if(!c)break;
      c.it.sets--;sayS(c.i,c.it,`${MG[m].toLowerCase()} mają dużo pracy z innych ćwiczeń`);v=vol()}});
  // 8. czas: jeśli dzień nadal jest za długi, usuń najmniej ważne ćwiczenie, ale tylko gdy jego partie zostają powyżej minimum
  const lost=[];
  W.forEach((d,i)=>{tighten(i,0,true);let guard=10;
    while(dayT(i)>cap&&guard--){const r=dropOnce(i,false,false);if(!r)break;lost.push(r);
      say(i,`${r.n}: usunięte, żeby trening zmieścił się w ok. 1 h 50 min (${direct(r).map(m=>MG[m].toLowerCase()).join(', ')||'ta partia'} mają dość pracy w innych ćwiczeniach).`);tighten(i,0,true)}
    // twardy limit 2 h: wtedy schodzi też jedyne ćwiczenie danego wzorca, ale nie boje i nie partie priorytetowe poniżej celu
    guard=6;while(dayT(i)>7200&&guard--)if(!trimOnce(i,true,2))break;
    guard=6;while(dayT(i)>7200&&guard--){const r=dropOnce(i,true,true);if(!r)break;lost.push(r);say(i,`${r.n}: usunięte, bo bez tego trening przekraczał 2 h.`);tighten(i,0,true)}});
  // usunięte ćwiczenie na brzuch, które rośnie, wchodzi na inny dzień w miejsce takiego, które nie rośnie albo rośnie wolniej (bez dokładania czasu ponad 2 h)
  lost.filter(r=>gRole(r)==='core'&&hist(r.n).prog>.02&&!has(r.n)).forEach(r=>{const o=all().find(o=>patOf(o.it.n)===patOf(r.n)&&!(hist(o.it.n).prog>=hist(r.n).prog)&&!clashOn(r.n,o.i,o.it));if(!o)return;
    const old=o.it.n;o.it.n=r.n;if(dayT(o.i)>7200){o.it.n=old;return}say(o.i,`${old} → ${r.n}: w innym dniu brakło na nie czasu, a robisz w nim postępy.`)});
  // 8b. oddanie serii, na które po cięciach znowu jest czas: najpierw ćwiczenia zbite do 2 serii i partie poniżej minimum (dzień do 2 h),
  // potem partie priorytetowe (dzień do ok. 1 h 55 min)
  {const add=(o,lim,why)=>{o.it.sets++;if(dayT(o.i)<=lim){const b=o.it.s0;if(o.it.sets!==b)sayS(o.i,o.it,why);return true}o.it.sets--;return false};
   all().filter(o=>o.it.sets<3&&o.it.sets<(base[o.it.n]||3)).forEach(o=>add(o,7200,'żeby trening zmieścił się w czasie'));
   const fill=(ms,goal,lim,why)=>ms.forEach(m=>{let g2=4;while(g2--&&(vol()[m]||0)<goal(m)){if(!all().filter(o=>musOf(o.it.n)[m]===1&&gRole(o.it)!=='main'&&o.it.sets<4).sort((a,b)=>(b.it.ss?1:0)-(a.it.ss?1:0)||dayT(a.i)-dayT(b.i)).some(o=>add(o,lim,why(m))))break}});
   if(phase!=='real'){fill(Object.keys(MINV).filter(m=>!prio.includes(m)),m=>MINV[m],7200,m=>`żeby zachować minimum pracy na partię (${MG[m].toLowerCase()})`);
     fill(prio,()=>aim,TCAP+300,m=>`więcej pracy na partię priorytetową (${MG[m].toLowerCase()})`);
     // jedna seria ponad to na partię priorytetową, która nadal jest poniżej celu, jeśli dzień skończy się do ok. 1 h 57 min
     prio.filter(m=>(vol()[m]||0)<aim).sort((x,y)=>(vol()[x]||0)-(vol()[y]||0)).some(m=>all().filter(o=>musOf(o.it.n)[m]===1&&gRole(o.it)!=='main'&&o.it.sets<4).sort((a,b)=>(b.it.ss?1:0)-(a.it.ss?1:0)||dayT(a.i)-dayT(b.i)).some(o=>add(o,7020,`więcej pracy na partię priorytetową (${MG[m].toLowerCase()})`)))}
   else fill(prio,()=>g.vol[0],7200,m=>`żeby partia priorytetowa nie spadła poniżej zakresu celu (${MG[m].toLowerCase()})`)}
  // 8c. bój w zastoju, a serie kończą się z zapasem: piąta seria, jeśli dzień skończy się do ok. 1 h 55 min
  moreSets.forEach(({it,i,wk})=>{const b=it.sets;it.sets=Math.min(5,b+1);const ok=it.sets>b&&dayT(i)<=TCAP+300;if(!ok)it.sets=b;else{it.sw=null;it.s0=it.sets}
    say(i,`${it.n}: brak progresu od ${wk}, a serie kończysz z zapasem ok. 2 powtórzeń. ${ok?`W tym bloku ${pl(it.sets,['seria','serie','serii'])}.`:'Na dodatkową serię nie ma czasu, więc dokładaj ciężar odważniej.'}`)});
  all().forEach(({it,i})=>{if(it.sw&&it.s0!=null&&it.sets!==it.s0)say(i,`${it.n}: ${pl(it.sets,['seria','serie','serii'])} (było ${it.s0}), ${it.sw.t}.`)});
  // kolejność w planie: w sile i szczycie boje na początku (liczy się wynik w bojach), w akumulacji ćwiczenie złożone na partię priorytetową może być pierwsze;
  // w każdej fazie izolacja i brzuch po ćwiczeniach złożonych
  W.forEach((d,i)=>{const rk=it=>{const r=RANK[gRole(it)];return r===1&&phase==='acc'&&isP(it)&&direct(it).some(m=>PAT[m]==='vpull')?0:r>=2?2:r},mx=d.items.filter(it=>!it.x),srt=mx.map((it,k)=>({it,k})).sort((a,b)=>rk(a.it)-rk(b.it)||a.k-b.k).map(o=>o.it);
    const f=mx[0],m=srt[0];if(f&&m!==f&&gRole(m)==='main')say(i,`${m.n} przed: ${f.n}. W tym bloku liczą się wyniki w bojach, więc robisz je na świeżo.`);
    let k=0;d.items=d.items.map(it=>it.x?it:srt[k++])});
  // kolejność dodatków celu: partner superserii z ćwiczeniem planu na początku, potem złożone, izolacja, brzuch; pary obok siebie
  W.forEach(d=>{const mx=d.items.filter(it=>!it.x),xs=d.items.filter(it=>it.x),mainSS=new Set(mx.map(it=>it.ss).filter(Boolean));
    const key=it=>mainSS.has(it.ss)?-1:RANK[gRole(it)];const srt=xs.map((it,k)=>({it,k})).sort((a,b)=>key(a.it)-key(b.it)||a.k-b.k).map(o=>o.it),out=[];
    srt.forEach(it=>{if(out.includes(it))return;out.push(it);const q=it.ss&&!mainSS.has(it.ss)?srt.find(o=>o!==it&&o.ss===it.ss):null;if(q&&!out.includes(q))out.push(q)});
    d.items=[...mx,...out]});
  // 9. rozgrzewka i rozciąganie: ruchy dla wzorców, które doszły do dnia
  const WU={hinge:'hinge',dead:'hinge',squat:'goblet',uni:'wykrok',vpull:'zwis'}, ST={hinge:'dwuglowe',ham:'dwuglowe',squat:'czworoglowe',uni:'czworoglowe',squatM:'czworoglowe',bench:'klatka',vpull:'najszerszy',hpull:'najszerszy'};
  W.forEach((d,i)=>{const ps=[...new Set(d.items.map(it=>patOf(it.n)))].filter(x=>!srcPat[i].has(x));
    ps.forEach(p=>{if(WU[p]&&!d.warmup.some(r=>r[0]===WU[p]))d.warmup.push([WU[p],60]);if(ST[p]&&!d.stretch.some(r=>r[0]===ST[p]))d.stretch.splice(Math.max(0,d.stretch.length-1),0,[ST[p],60])})});
  // 10. plan w formacie aplikacji
  const nm=genName(P,phase);
  const days=W.map((d,i)=>({name:P.days[i].name,ex:d.items.filter(it=>!it.x).map(it=>{const a=[it.n,it.sets,it.reps,it.sch||'',it.rir??''];if(it.ss)a.push(null,it.ss);return a}),warmup:d.warmup,stretch:d.stretch}));
  const mainN=new Set(days.flatMap(d=>d.ex.map(x=>x[0])));
  const extra={};Object.keys(GOALS).forEach(k=>{
    if(k===goal&&S.syl!==false){extra[k]=W.map(d=>d.items.filter(it=>it.x).map(it=>[it.n,it.sets,it.reps,it.lo??null,it.ss||null,it.rest||null,it.lab||null]));return}
    // inne cele: dodatki z bieżącego planu bez dubli i konfliktów z nowym dniem; superserie bez wspólnej okolicy
    extra[k]=days.map((d,i)=>{const e=(((src.extra||{})[k]||[])[i]||[]).filter(x=>!mainN.has(x[0])&&!clashes([...d.ex.map(y=>y[0]),x[0]]).length).map(x=>x.slice());
      const gs={};e.forEach(x=>{if(x[4])(gs[x[4]]=gs[x[4]]||[]).push(x)});Object.values(gs).forEach(q=>{if(q.length!==2||regOf(q[0][0]).some(r=>regOf(q[1][0]).includes(r)))q.forEach(x=>x[4]=null)});return e})});
  const plan={type:'dziennik-plan',v:1,id:nm.id,name:nm.name,sub:nm.sub,dayPrefix:P.dayPrefix||'',weeks:4,light:{weeks:[4]},days,extra};
  if(phase==='real')plan.test={weeks:[4]};
  ['alt','guide','moves','cues','patterns'].forEach(k=>{if(src[k])plan[k]=JSON.parse(JSON.stringify(src[k]))});
  // rampa: kroki 2,5–5 kg (wskazówka przy ćwiczeniu, jeśli nie masz własnej)
  days.forEach(d=>d.ex.forEach(x=>{if(x[3]==='rampa'&&!cueOf(x[0])&&!(plan.cues||{})[x[0]])(plan.cues=plan.cues||{})[x[0]]='Rampa: każda seria trochę cięższa, kroki 2,5–5 kg. Najciężej w ostatniej serii.'}));
  const back={};all().forEach(({it})=>{if(it.bk)back[it.n]=it.bk});
  plan.gen={at:new Date().toISOString(),from:cur,phase,back,ret,cal:cal.known?cal.wd:null,why,base,macro:{id:mp.m?mp.m.id:null,idx}};
  const ev=evalPlan(plan,{cur,cal,pref,hist});
  plan.gen.score=ev.score;plan.gen.issues=ev.issues.map(x=>({lv:x.lv,t:x.t}));plan.gen.est=ev.est.map(t=>Math.round(t));
  plan.gen.prio=Object.fromEntries(prio.map(m=>[m,Math.round((ev.vol[m]||0)*2)/2]));
  return {plan,ev,macro:{id:mp.m?mp.m.id:null,idx,mr:1,goals:idx===0?macroGoals(plan):macroDown(JSON.parse(JSON.stringify(mp.m.goals||{})),idx,ret)}};
}

// ocena planu: 100 punktów minus błędy (15), ostrzeżenia (5) i uwagi (1)
function evalPlan(p,c={}){
  const goal=GOALS[S.goal]?S.goal:'sport', g=GOALS[goal], prio=g.prio, cur=c.cur||S.plan, ex=(p.extra||{})[goal]||[];
  const D=p.days.map((d,i)=>[...d.ex.map(x=>({n:x[0],sets:x[1],reps:x[2],sch:x[3]||'',ss:x[6]||null,x:false})),...(d.add||[]).map(x=>({n:x[0],sets:x[1],reps:x[2],x:false})),
    ...(S.syl!==false?(ex[i]||[]):[]).map(x=>({n:x[0],sets:x[1],reps:x[2],lo:x[3],ss:x[4]||null,x:true}))]);
  const all=D.flat(), I=[], add=(lv,t)=>I.push({lv,t});
  const cal=c.cal||calendar(cur,p.days.length), pref=c.pref||genPrefs(), hist=c.hist||(n=>exHist(n,cur));
  const dn=i=>(p.dayPrefix||'')+p.days[i].name+(cal.known?` (${WD[cal.wd[i]]})`:'');
  const guide=Object.assign({},G,p.guide||{});
  all.forEach(it=>{if(!guide[it.n])add('err',`${it.n}: ćwiczenie spoza bazy aplikacji (brak opisu i partii).`)});
  D.forEach((d,i)=>clashes(d.map(it=>it.n)).forEach(x=>add('err',`${dn(i)}: dwa ćwiczenia na ${MG[x.m].toLowerCase()} (${x.names.join(' + ')}).`)));
  D.forEach((d,i)=>{const gs={};d.forEach(it=>{if(it.ss)(gs[it.ss]=gs[it.ss]||[]).push(it)});
    Object.values(gs).forEach(q=>{if(q.length!==2)return;const [a,b]=q;
      if(regOf(a.n).some(r=>regOf(b.n).includes(r)))add('err',`${dn(i)}: superseria ${a.n} + ${b.n} męczy tę samą okolicę.`);
      else if(q.some(x=>!['iso','core','cond'].includes(gRole(x))))add('warn',`${dn(i)}: ćwiczenie złożone w superserii (${a.n} + ${b.n}).`)})});
  all.forEach(it=>{if((pref.ask||{})[it.n])add('warn',`${it.n}: ${pref.ask[it.n].why}. Zdecyduj, czy zostaje.`)});
  all.forEach(it=>{if(pref.out[it.n])add('err',`${it.n}: wraca, choć ${pref.out[it.n]}.`)});
  const back=D.map(d=>d.filter(it=>['dead','hinge'].includes(patOf(it.n))));
  for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++){if(!back[i].length||!back[j].length)continue;const gp=calGap(cal.wd,i,j),L=[...back[i],...back[j]].map(x=>x.n).join(' + ');
    if(gp<2)add('err',`${dn(i)} i ${dn(j)}: ${L} dzień po dniu, dolne plecy bez odpoczynku.`);
    else if(gp===2&&[...back[i],...back[j]].some(it=>patOf(it.n)==='dead'))add('warn',`${dn(i)} i ${dn(j)}: ${L} co 2 dni, za mało odpoczynku dla dolnych pleców.`)}
  const hs=all.filter(it=>patOf(it.n)==='hinge').length, cs=all.filter(it=>patOf(it.n)==='ham').length;
  if(cs>=2&&!hs)add('warn',`Tył uda: ${cs} uginania nóg i żadnego skłonu: ten sam ruch dwa razy.`);
  // brak całego wzorca ruchu to błąd planu, a nie oszczędność czasu
  if(D.length>=2)[[['squat','squatM','uni'],'przysiadu ani ćwiczenia jednonóż'],[['dead','hinge'],'martwego ciągu ani skłonu'],[['bench','close','ohp'],'wyciskania'],[['vpull'],'podciągania ani ściągania'],[['hpull'],'wiosłowania'],[['core','rot'],'ćwiczenia na brzuch']].forEach(([ps,t])=>{if(!all.some(it=>ps.includes(patOf(it.n))))add('err',`Brak ${t} w tygodniu.`)});
  {const P0=cur!==p.id&&PLANS[cur],had=ps=>P0&&P0.days.some((_,i)=>dayEx(cur,i,1).some(x=>ps.includes(patOf(x.ex[0]))));
   [[['hinge'],'rumuński martwy ciąg lub inny skłon'],[['ham'],'uginanie nóg']].forEach(([ps,t])=>{if(!all.some(it=>ps.includes(patOf(it.n)))&&had(ps)&&!Object.keys(pref.out).some(n=>ps.includes(patOf(n))&&/ból/.test(pref.out[n])))add('err',`Wypadło ćwiczenie na tył uda: ${t}. Było w poprzednim bloku.`)});
   if(P0&&p.gen&&p.gen.phase==='acc'){const a=all.reduce((q,it)=>q+it.sets,0),b=P0.days.flatMap((_,i)=>dayEx(cur,i,1)).reduce((q,x)=>q+setsFor(x.ex).length,0);if(a<b*.95)add('warn',`Akumulacja ma ${a} serii w tygodniu, a poprzedni blok miał ${b}. Ten blok powinien mieć co najmniej tyle samo.`)}}
  if(hs>=2)add('warn','Tył uda: dwa skłony w tygodniu obok martwego ciągu, za dużo pracy dolnych pleców.');
  D.forEach((d,i)=>{const f=d.filter(it=>isFD(it.n));if(f.length>1)add('warn',`${dn(i)}: dwa ciężkie wyciskania na przednie barki (${f.map(x=>x.n).join(' + ')}).`)});
  const m=tModel(), est=D.map(d=>tGroups(genGroups(d),m));
  est.forEach((t,i)=>{if(t>7800)add('err',`${dn(i)}: szacunkowo ${fdur(t)}, ponad 2 h.`);else if(t>7200)add('warn',`${dn(i)}: szacunkowo ${fdur(t)}, trochę ponad 2 h.`);else if(t>TCAP)add('warn',`${dn(i)}: szacunkowo ${fdur(t)}, blisko 2 h.`)});
  const v={};all.forEach(it=>Object.entries(musOf(it.n)).forEach(([mm,w])=>v[mm]=(v[mm]||0)+it.sets*w));
  prio.forEach(mm=>{const x=v[mm]||0;if(x<g.vol[0])add('err',`${MG[mm]}: ${fmt(x)} serii w tygodniu, poniżej celu ${g.vol[0]}–${g.vol[1]}.`);else if(x<g.vol[0]+2)add('warn',`${MG[mm]}: ${fmt(x)} serii, dolna granica celu.`);else if(x>g.vol[1])add('warn',`${MG[mm]}: ${fmt(x)} serii, ponad cel ${g.vol[1]}.`)});
  Object.keys(MG).filter(mm=>!prio.includes(mm)).forEach(mm=>{const x=v[mm]||0;if(x>12)add('warn',`${MG[mm]}: ${fmt(x)} serii, dużo jak na partię bez priorytetu.`);else if(x>10)add('info',`${MG[mm]}: ${fmt(x)} serii, głównie praca pośrednia z innych ćwiczeń.`)});
  ['czw','dwu','klatka','poziom','pion'].forEach(mm=>{if(!prio.includes(mm)&&(v[mm]||0)<4)add('warn',`${MG[mm]}: tylko ${fmt(v[mm]||0)} serii w tygodniu.`)});
  prio.forEach(mm=>{const k=D.filter(d=>d.some(it=>musOf(it.n)[mm]===1)).length;if(k<2)add('warn',`${MG[mm]} (priorytet): tylko ${k} dzień w tygodniu.`)});
  const sum=ps=>all.filter(it=>ps.includes(patOf(it.n))).reduce((a,it)=>a+it.sets,0), push=sum(['bench','close','ohp']), pull=sum(['vpull','hpull']);
  if(goal!=='sila'&&pull<push)add('warn',`Ciągnięcie ${pull} serii, wyciskanie ${push}: dla sylwetki ciągnięcia powinno być co najmniej tyle samo.`);
  if(!(p.light&&(p.light.weeks||[]).length))add('warn','Brak lżejszego tygodnia.');
  D.forEach((d,i)=>{const r=d.filter(it=>!it.x);r.forEach((it,k)=>{if(gRole(it)==='main'&&r.slice(0,k).some(o=>RANK[gRole(o)]>=(p.gen&&p.gen.phase!=='acc'?1:2)))add('warn',`${dn(i)}: ${it.n} po innym ćwiczeniu, a bój powinien być na początku.`)})});
  all.forEach(it=>{if(gRole(it)==='cond')return;const h=hist(it.n);if(h.long&&!h.idle&&h.last&&Number.isInteger(it.reps)&&it.reps===h.last.reps)add('warn',`${it.n}: bez postępu od ${h.weeks} tygodni, a zakres powtórzeń zostaje ten sam.`)});
  all.forEach(it=>{const h=hist(it.n);if(Number.isInteger(it.reps)&&h.last&&!h.last.kg&&it.reps>h.last.minR+3)add('warn',`${it.n}: plan ${it.reps} powtórzeń, ostatnio ${h.last.minR} w serii.`)});
  if(goal==='sport'){const a=all.filter(it=>['curl','ext'].includes(patOf(it.n))).reduce((s,it)=>s+it.sets,0);if(a>6)add('info',`Izolacja ramion ${a} serii: cel sylwetki sportowej zakłada mniej.`)}
  all.forEach(it=>{if(it.sch!=='rampa')return;const h=hist(it.n),st=(h.last&&h.last.steps)||[];if(st.some(s=>s>5))add('info',`${it.n}: ostatnio kroki rampy do ${fmt(Math.max(...st))} kg; aplikacja podpowie kroki 2,5–5 kg.`)});
  if(PLANS[cur]&&cur!==p.id){const prevX=PLANS[cur].days.flatMap((_,i)=>dayEx(cur,i).map(x=>x.ex)),prev=new Set(prevX.map(x=>x[0])),now=new Set(all.map(it=>it.n)),k=[...now].filter(x=>prev.has(x)).length/Math.max(1,now.size);
    const repsNew=all.some(it=>MAIN_N.includes(it.n)&&prevX.some(x=>x[0]===it.n&&x[2]!==it.reps));
    if(k<0.4)add('info',`Zostaje ${Math.round(k*100)}% ćwiczeń z poprzedniego bloku: trudniej porównać wyniki.`);else if(k>0.9&&!repsNew)add('info',`${Math.round(k*100)}% ćwiczeń i zakresy bojów bez zmian: mało nowego bodźca.`)}
  const score=Math.max(0,100-I.reduce((a,x)=>a+(x.lv==='err'?15:x.lv==='warn'?5:1),0));
  return {score,issues:I,vol:v,est};
}

