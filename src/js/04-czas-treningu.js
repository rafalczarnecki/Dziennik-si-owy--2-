// ---------- czas treningu: model z twojej historii ----------
// czas dnia = od startu do 1. serii (rozgrzewka) + w każdej grupie (serie − 1) × odstęp między seriami + przejście do następnej grupy + od ostatniej serii do końca (rozciąganie).
// Odstępy to mediany z twoich zapisów: ćwiczenie robione osobno, a dla nowych klasa (ciężkie / złożone / izolacja i brzuch).
// Superseria to jedna grupa: seria wypada co ok. 70–90% odstępu z ćwiczeń robionych osobno (wsp. z twoich zapisów) i odpada jedno przejście.
// Na koniec poprawka o średnią różnicę między rzeczywistym a szacowanym czasem ostatnich treningów.
const HEAVYN=['Wyciskanie touch and go','Wyciskanie leżąc (WLZ)','Wyciskanie z pauzą 2 s','Larsen press','Spoto press','Wyciskanie leżąc wąsko','Floor press','OHP','Wyciskanie na skosie dodatnim','Good morning'];
const ISOP=['lat','rear','curl','ext','ham','addu','core','rot','cond'];
const tCls=n=>{const p=patOf(n);return p==='squat'||p==='dead'||HEAVYN.includes(n)?'h':!p||ISOP.includes(p)?'i':'c'};
const T_IV={h:280,c:210,i:170}, T_TR={h:430,c:230,i:190};
const med=a=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
function sesGroups(s){
  const by={};s.ex.forEach(e=>by[e.name]=e);
  return (s.order&&s.order.length?s.order:s.ex.map(e=>[e.name])).map(g=>{const mem=g.map(n=>by[n]).filter(e=>e&&e.sets.length);
    const ts=mem.flatMap(e=>e.sets.map(x=>x.t)).filter(Boolean).sort((a,b)=>a-b);return ts.length?{mem,ts}:null}).filter(Boolean);
}
function tGroups(groups,m){
  let t=m.pre+m.post+(m.cal||0);
  groups.forEach((g,i)=>{const N=g.reduce((a,x)=>a+x.sets,0);t+=Math.max(0,N-1)*g.reduce((a,x)=>a+m.ivR(x.n,x.reps),0)/g.length*(g.length>1?m.f:1)+(i?m.tr(g[0].n):0)});
  return t;
}
// powtórzenia w serii do modelu czasu: dla zakresu środek, dla „max” i ćwiczeń na czas brak
const repsOf=(r,lo)=>Number.isInteger(r)?(Number.isInteger(lo)?Math.round((r+lo)/2):r):null;
let TM=null;
function tModel(){
  const key=S.sessions.length+'|'+(S.sessions.length&&S.sessions[S.sessions.length-1].date);
  if(TM&&TM.k===key)return TM.m;
  const solo={},grp={},rr={},tr={h:[],c:[],i:[]},cl={h:[],c:[],i:[]},pre=[],post=[];
  const ses=S.sessions.filter(s=>s.start&&s.dur).slice(-30);
  ses.forEach(s=>{const G=sesGroups(s);if(!G.length)return;
    const a=(G[0].ts[0]-s.start)/1000,b=s.dur-(G[G.length-1].ts[G[G.length-1].ts.length-1]-s.start)/1000;
    if(a>0&&a<3600)pre.push(a);if(b>0&&b<3600)post.push(b);
    G.forEach((g,i)=>{
      if(i){const d=(g.ts[0]-G[i-1].ts[G[i-1].ts.length-1])/1000;if(d>0&&d<1800)tr[tCls(g.mem[0].name)].push(d)}
      g.mem.forEach(e=>{const t=e.sets.map(x=>x.t).filter(Boolean);for(let k=1;k<t.length;k++){const d=(t[k]-t[k-1])/1000;if(d<=20||d>=900)continue;
        if(g.mem.length===1){(solo[e.name]=solo[e.name]||[]).push(d);cl[tCls(e.name)].push(d)}else(grp[e.name]=grp[e.name]||[]).push(d/g.mem.length);
        const rk=e.sets.filter(x=>x.t)[k];if(rk&&rk.r&&!UNIT[e.name])(rr[e.name]=rr[e.name]||[]).push(rk.r)}})})});
  const rat=Object.keys(grp).filter(n=>grp[n].length>=2&&(solo[n]||[]).length>=2).map(n=>med(grp[n])/med(solo[n]));
  const f=rat.length>=3?Math.max(.7,Math.min(.9,med(rat))):.75;
  const ivc={},trc={};['h','c','i'].forEach(k=>{ivc[k]=cl[k].length>=3?med(cl[k]):T_IV[k];trc[k]=tr[k].length>=3?med(tr[k]):T_TR[k]});
  const m={iv:n=>(solo[n]||[]).length>=2?med(solo[n]):(grp[n]||[]).length>=2?med(grp[n])/f:ivc[tCls(n)],tr:n=>trc[tCls(n)],f,
    ivR:(n,r)=>{const b=m.iv(n);if(r==null||UNIT[n])return b;const h=(rr[n]||[]).length>=2?med(rr[n]):10;return Math.max(30,b+Math.max(-8,Math.min(8,r-h))*3)},
    pre:pre.length>=3?med(pre):900,post:post.length>=3?med(post):400,cal:0,n:ses.length};
  const res=ses.slice(-12).map(s=>{const G=sesGroups(s);return G.length?s.dur-tGroups(G.map(g=>g.mem.map(e=>({n:e.name,sets:e.sets.length,reps:UNIT[e.name]?null:med(e.sets.map(x=>x.r||0))}))),m):null}).filter(x=>x!=null);
  if(res.length>=3)m.cal=Math.max(-600,Math.min(1500,res.reduce((a,b)=>a+b,0)/res.length));
  TM={k:key,m};return m;
}
// grupy dnia z listy dayEx: superseria = jedna grupa
function dayGroups(items){const one=x=>({n:x.ex[0],sets:setsFor(x.ex).length,reps:repsOf(x.ex[2],x.syl?x.syl.lo:x.add?x.add.lo:null)});
  const out=[],seen={};items.forEach(it=>{if(it.ss){if(seen[it.ss])return;seen[it.ss]=1;out.push(items.filter(x=>x.ss===it.ss).map(one))}else out.push([one(it)])});return out}
function dayEst(plan,day){return Math.round(tGroups(dayGroups(dayEx(plan,day)),tModel())/300)*300}
const planEst=plan=>PLANS[plan].days.map((d,i)=>({n:(PLANS[plan].dayPrefix||'')+d.name,t:dayEst(plan,i)}));
const VMAX=20;
function weekStart(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
const weekSessions=()=>S.sessions.filter(x=>Date.parse(x.date)>=weekStart());
function doneThisWeek(){return [...new Set(weekSessions().flatMap(x=>x.ex.filter(e=>e.sets.length).map(e=>e.name)))]}
// seria dużo lżejsza od najcięższej (poniżej 80%) działa jak rozgrzewka, więc w „zrobione” liczy się jako pół
const hardSets=e=>{const m=Math.max(0,...e.sets.map(x=>x.w||0));return e.sets.reduce((a,x)=>a+(m&&x.w&&x.w<m*.8?.5:1),0)};
function volumeDone(){const v={};weekSessions().forEach(x=>x.ex.forEach(e=>{const n=hardSets(e);Object.entries(musOf(e.name)).forEach(([m,w])=>v[m]=(v[m]||0)+n*w)}));return v}
// czy dodanie ćwiczenia dubluje tydzień lub przeciąża partię
function fitsWeek(name,sets=3,plan=S.plan){
  const items=weekItems(plan), names=items.map(i=>i.ex[0]);
  if(names.includes(name))return false;
  const v=volume(plan);
  return !Object.entries(musOf(name)).some(([m,w])=>w===1&&(v[m]||0)+sets>GOAL().vol[1]);
}
// ciężka praca dolnych pleców (martwy ciąg, skłony) w dwóch kolejnych dniach planu: lista [{a,b,names}]
const backHeavy=n=>['dead','hinge'].includes(patOf(n));
function seqWarn(dayNames){
  const out=[];for(let i=0;i+1<dayNames.length;i++){const x=dayNames[i].list.filter(backHeavy),y=dayNames[i+1].list.filter(backHeavy);
    if(x.length&&y.length)out.push({a:dayNames[i].n,b:dayNames[i+1].n,names:[...x,...y]})}
  return out;
}
const planSeq=plan=>seqWarn(PLANS[plan].days.map((d,i)=>({n:(PLANS[plan].dayPrefix||'')+d.name,list:dayEx(plan,i).map(x=>x.ex[0])})));
function rulesCard(plan=S.plan){
  const P=PLANS[plan], rows=P.days.map((d,i)=>({d,c:dayClashes(plan,i)}));
  const bad=rows.filter(r=>r.c.length);
  return `<div class="card"><h3>Jedna partia, jedno ćwiczenie</h3>${bad.length?bad.map(r=>`<p><b>${esc((P.dayPrefix||'')+r.d.name)}:</b> ${esc(clashText(r.c))}</p>`).join('')+'<p class="meta">Te dni mają po dwa ćwiczenia bezpośrednie na tę samą partię.</p>':`<p>${esc(P.name)}: każdy dzień ma najwyżej jedno ćwiczenie bezpośrednie na daną partię.</p>`}<p class="meta">Praca pośrednia (np. triceps przy wyciskaniu) się nie liczy.</p>${planSeq(plan).map(w=>`<p><b>${esc(w.a)} → ${esc(w.b)}:</b> ${esc(w.names.join(' + '))}</p><p class="meta">Dolne plecy pracują ciężko w dwóch treningach z rzędu. Lepiej rozdzielić te ćwiczenia innym dniem.</p>`).join('')}</div>`;
}
// dolna granica tygodniowych serii dla partii bez priorytetu (brzuch i skośne pracują też przy innych ćwiczeniach)
const LOV=m=>['brzuch','skosne'].includes(m)?3:4;
function volumeCard(plan=S.plan){
  const v=volume(plan), dn=volumeDone(), r2=x=>Math.round((x||0)*2)/2;
  const g=GOAL(), [lo,hi]=g.vol;
  const rows=Object.keys(MG).filter(m=>v[m]||dn[m]).map(m=>{const x=r2(v[m]),y=r2(dn[m]),pr=g.prio.includes(m);
    const st=x>hi?'dużo':pr&&x<lo?'mało':x<LOV(m)?'mało':'';
    // pasek pełny przy górnej granicy celu; jasne pole = zakres celu dla tej partii
    const tLo=pr?lo:LOV(m), tHi=pr?hi:10, sc=v=>Math.min(100,v/hi*100);
    return `<div class="vrow"><span>${pr?'★ ':''}${MG[m]}${st?` <em class="${st==='dużo'?'hi':''}">${st}</em>`:''}</span><span class="vbar"><s style="left:${sc(tLo)}%;width:${sc(tHi)-sc(tLo)}%"></s><i style="width:${sc(x)}%" class="${st==='dużo'?'hi':''}"></i><u style="width:${sc(y)}%"></u></span><b>${fmt(x)}</b><b class="dn">${fmt(y)}</b></div>`}).join('');
  return `<div class="card"><h3>Bilans tygodnia: ${esc(PLANS[plan].name)}</h3><p class="meta">Liczba serii na partię mięśniową: <b>plan</b> na cały tydzień (z zamiennikami i dodatkami) oraz <b class="dn">zrobione</b> od poniedziałku. Seria pośrednia (np. triceps przy wyciskaniu) liczy się jako pół; w „zrobione” tak samo seria lżejsza niż 80% najcięższej.${normWeek(plan)!==S.week?' <b>Trwa lżejszy tydzień: „plan” pokazuje zwykły.</b>':''} Cel: <b>${g.name}</b>. Partie priorytetowe (★) celują w ${lo}–${hi} serii tygodniowo, pozostałym wystarcza ok. 4–10. Bilans liczy serie, a nie ciężar. Jasne pole na pasku to zakres celu dla danej partii.</p>
    <div class="vrow vhead"><span></span><span></span><b>plan</b><b class="dn">zrob.</b></div>${rows}</div>`;
}
function sylAll(){return (SYL[S.plan][S.day]||[]).filter(x=>!(S.sylOff[pkey()]||[]).includes(x[0]))}
function estimate(){return dayEst(S.plan,S.day)}
const fdur=sec=>{const m=Math.round(sec/60),h=Math.floor(m/60);return h?h+' h '+(m%60)+' min':m+' min'};
// jeden aktywny trening: zmiana dnia w trakcie przenosi czas startu, a nie tworzy drugiego zegara
function markStart(){const k=dkey();if(S.starts[k])return;
  if(S.post&&!(rt&&rt.id[0]==='s'))S.post=null;
  const prev=Object.values(S.starts||{}).filter(t=>Date.now()-t<5*3600e3).sort()[0];
  S.starts={};S.starts[k]=prev||Date.now();save();clockTick();const b=document.querySelector('[data-startnow]');if(b)b.remove()}
// zegar treningu: najnowszy rozpoczęty trening (starsze niż 5 h pomijane)
function clockTick(){
  const el=$('#clock'); if(!el)return;
  let st=Math.max(0,...Object.values(S.starts||{}).filter(t=>Date.now()-t<5*3600e3));
  if(!st&&S.post&&S.post.running&&S.post.start&&Date.now()-S.post.start<5*3600e3)st=S.post.start;
  if(!st){el.hidden=true;return}
  const sec=Math.floor((Date.now()-st)/1000), hms=Math.floor(sec/3600)+':'+String(Math.floor(sec/60)%60).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
  el.hidden=false; el.classList.toggle('over',sec>7200);
  el.innerHTML=`<span>${sec>7200?'Ponad 2 h treningu':'Trenujesz'}</span><b>${hms}</b>`;
}
setInterval(clockTick,1000);
function longAlert(){
  const list=S.sessions.filter(s=>s.plan===S.plan&&s.day===S.day&&s.dur!=null);
  if(list.length<2)return '';
  const [a,b]=list.slice(-2);
  if(a.dur<=7200||b.dur<=7200||S.longOk[pkey()]===b.date)return '';
  const pk=pkey(), syl=sylAll().filter(x=>!Object.entries(musOf(x[0])).some(([m,w])=>w===1&&GOAL().prio.includes(m))), last=syl.length?syl[syl.length-1][0]:null;
  let btn='';
  if(last)btn+=`<button class="ghost" data-sylrm="${esc(last)}" data-ref="${b.date}">Usuń z tego dnia: ${esc(last)}</button>`;
  if(!S.shortRest[pk])btn+=`<button class="ghost" data-short="1" data-ref="${b.date}">Przerwy 90 s na ćwiczeniach pomocniczych</button>`;
  return `<div class="stall"><p><b>Dwa ostatnie treningi tego dnia trwały ponad 2 h</b> (${fdur(a.dur)} i ${fdur(b.dur)}). Wybierz, co skrócić:</p>
    <div class="row">${btn}</div>
    <p class="meta">Sprawdź też, czy przerwy nie wydłużają się przez telefon. Jeśli to nie wystarczy, zapytaj trenera, czy można zdjąć jedną serię z ćwiczeń pomocniczych.</p>
    <button class="link" data-longok="${b.date}">Zostaw bez zmian</button></div>`;
}
// warianty do wyboru: nie dublują planu tygodnia, nie łamią zasady jednej partii dziennie
function variantsFor(list,name,idx){
  const busy=new Set([...weekItems().map(i=>i.ex[0]),...doneThisWeek()]);
  return [...new Set(list)].filter(n=>n!==name&&!busy.has(n)&&!clashesWith(n,S.plan,S.day,idx)).slice(0,2);
}
function stallBox(name,pi,orig,idx){
  if(isLight(S.plan,S.week)||isTest(S.plan,S.week)||rstWait(name))return '';
  const st=stallInfo(name); if(!st)return '';
  const w=S.weak[name]||{}, L=liftOf(name), N=esc(name);
  if(w.dismissed===st.n)return '';
  const r1=x=>fmt(Math.round(x*2)/2), down=st.k==='down', head=`<p><b>${down?'Wynik spada.':`Brak progresu od ${pl(st.weeks,['tygodnia','tygodni','tygodni'])}.`}</b> Szacowane 1RM: ${down?'było':'najlepiej'} ${r1(st.ref)} kg, ostatnio ${r1(st.last)} kg.</p>`;
  const later=`<button class="link" data-dismiss="${N}">Nie teraz</button>`;
  // blok z testem: bój zostaje, bo to w nim jest test
  if(testBlock())return `<div class="stall">${head}<p>To blok z testem, więc nie zmieniaj teraz ćwiczenia. Zadbaj o sen i przerwy, a następny blok uwzględni ten wynik.</p>${later}</div>`;
  // najpierw regeneracja i odjęcie ciężaru; wariant dopiero, gdy to już było w ostatnich 16 tygodniach
  if(!rstAgo(name,16))return `<div class="stall">${head}<p><b>1. Sprawdź regenerację:</b> sen, jedzenie i masa ciała, stres, przerwy ok. 3 min. ${down?'Spadek może oznaczać zmęczenie albo chorobę. ':''}Jeśli coś tu kuleje, popraw to, a plan zostaw bez zmian.</p>
    <p><b>2. Jeśli to nie to,</b> odejmij ok. ${RSTT(name)} i odbuduj wynik w kolejnych treningach.</p>
    <div class="row"><button class="ghost" data-rst="${N}|go">Odejmij ${RSTT(name)}</button></div>
    <button class="link" data-rst="${N}|skip">Już to zrobiłem, pokaż wariant</button> ${later}</div>`;
  if(w.n!==st.n||!w.pt)
    return `<div class="stall">${head}<p>${L.q}</p><div class="row">${Object.entries(L.pts).map(([k,p])=>`<button class="ghost" data-stick="${N}|${k}">${p.l}</button>`).join('')}<button class="ghost" data-stick="${N}|nie">Nie wiem</button></div>${later}</div>`;
  const added=extrasList().find(x=>x.for===name);
  if(added)return `<div class="stall"><p>Dodatkowe ćwiczenie na tę słabość: <b>${esc(added.name)}</b>, na końcu treningu.</p></div>`;
  const P=w.pt==='nie'?null:L.pts[w.pt];
  const reset=`<button class="link" data-stick="${N}|reset">Zmień odpowiedź</button>`;
  // główny bój z planu: wariant w jego miejsce, te same serie i powtórzenia
  if(pi!=null){
    const vs=variantsFor(P?[...P.v,L.gen]:[L.gen],name,idx), base=orig||name;
    if(vs.length)return `<div class="stall">${head}<p>${P?`Najtrudniej: ${P.l.toLowerCase()}. Do wzmocnienia: <b>${P.m}</b>.`:'Nie wiesz, gdzie jest najtrudniej, więc proponuję wariant z pauzą: wzmacnia cały ruch i pokazuje, gdzie sztanga zwalnia.'}</p>
      <p>Zamień <b>${esc(name)}</b> na wariant na ${VWEEKS} tygodnie. Serie i powtórzenia zostają te same, trening się nie wydłuża. Potem wracasz do: ${esc(base)}.</p>
      <div class="row">${vs.map(v=>`<button class="ghost" data-vswap="${pi}|${esc(v)}|${esc(base)}">${esc(v)}</button>`).join('')}</div>
      ${P?reset:`<button class="link" data-stick="${N}|reset">Wskaż miejsce</button>`} ${later}</div>`;
  }
  if(!P)return `<div class="stall">${head}<p>Nagraj dziś jedną serię z boku i sprawdź, w którym miejscu sztanga zwalnia. Potem wskaż to miejsce.</p><button class="ghost" data-stick="${N}|reset">Wskaż miejsce</button> ${later}</div>`;
  const cand=P.ex.filter(e=>e!==name&&fitsWeek(e)&&!clashesWith(e)).slice(0,2);
  if(!cand.length)return `<div class="stall">${head}<p>Najtrudniej: ${P.l.toLowerCase()}. Do wzmocnienia: <b>${P.m}</b>. Wszystkie warianty i ćwiczenia pomocnicze dublują plan tego tygodnia albo pracują na partię ćwiczoną już tego dnia. Zrób lżejszy tydzień (ok. 80% ciężarów) i sprawdź ponownie.</p>${reset} ${later}</div>`;
  return `<div class="stall">${head}<p>Najtrudniej: ${P.l.toLowerCase()}. Do wzmocnienia: <b>${P.m}</b>. Żaden wariant nie pasuje do tego dnia. Możesz dodać jedno ćwiczenie 3×8–10 na koniec, jeśli trening mieści się w 2 h:</p>
    <div class="row">${cand.map(e=>`<button class="ghost" data-addx="${esc(e)}" data-for="${N}">+ ${esc(e)}</button>`).join('')}</div>
    ${reset} ${later}</div>`;
}
function vStart(v,base){const l=lastFor(base);if(!l||lastFor(v))return '';const ws=l.sets.map(x=>x.w).filter(Boolean);if(!ws.length)return '';
  const f=VSTART[v]||.9, r=x=>Math.max(2.5,Math.round(x*f/2.5)*2.5);
  return ` Pierwszy raz: zacznij od ok. <b>${fmt(r(ws[0]))}</b> kg i dochodź do ok. <b>${fmt(r(Math.max(...ws)))}</b> kg (ok. ${Math.round(f*100)}% ciężarów z: ${esc(base)}).`}

