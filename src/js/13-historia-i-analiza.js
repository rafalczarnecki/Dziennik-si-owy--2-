// ---------- kardio ----------
const CTYPES=['Marsz pod górę','Rower','Bieg','Orbitrek','Wioślarz','Inne'];
const CFEEL=[['lekko','Lekko'],['srednio','Średnio'],['ciezko','Ciężko']];
const feelName=id=>(CFEEL.find(f=>f[0]===id)||[,''])[1];
const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function cardioIn(from,to){const a=(S.cardio||[]).filter(c=>{const t=Date.parse(c.d);return t>=from&&t<to});return{min:a.reduce((x,c)=>x+c.min,0),n:a.length}}
function cardioTarget(){const c=GOAL().cardio;return c.min?`${c.min}–${c.max} min w ${c.n} sesjach`:'opcjonalne, do ok. 60 min'}
function cardioCard(){
  const c=S.cdraft||(S.cdraft={type:CTYPES[0],feel:'',nose:true,min:'',note:''}), wk=cardioIn(weekStart(),Infinity);
  return `<div class="card cardio"><h3>Kardio</h3>
    <p class="meta">W tym tygodniu: <b>${wk.min} min</b>, ${pl(wk.n,['sesja','sesje','sesji'])}. Cel: ${cardioTarget()}.</p>
    <p class="note">Najlepiej w dni bez siłowni. Tempo, w którym oddychasz nosem i możesz mówić pełnymi zdaniami.</p>
    <div class="row">${CTYPES.map(t=>`<button class="chip sm" data-ctype="${t}" aria-pressed="${c.type===t}">${t}</button>`).join('')}</div>
    <div class="row" style="margin-top:8px"><label class="field" style="flex:1"><input id="cmin" inputmode="numeric" value="${esc(c.min||'')}" placeholder="30" aria-label="Czas kardio w minutach"><span>min</span></label></div>
    <div class="row" style="margin-top:8px">${CFEEL.map(([id,l])=>`<button class="chip sm" data-cfeel="${id}" aria-pressed="${c.feel===id}">${l}</button>`).join('')}</div>
    <button class="chk" data-cnose="1" aria-pressed="${!!c.nose}"><span class="box">${c.nose?'✓':''}</span>Oddychałem głównie nosem</button>
    <input class="txtin" id="cnote" value="${esc(c.note||'')}" placeholder="Komentarz (opcjonalnie)" aria-label="Komentarz do kardio">
    <button class="ghost" id="csave" style="margin-top:8px">Zapisz kardio</button></div>`;
}
function cardioWeeksCard(){
  const ws=weekStart(), rows=[0,1,2,3].map(i=>{const f=ws-i*7*864e5,c=cardioIn(f,f+7*864e5);return {f,c}});
  if(!(S.cardio||[]).length)return `<div class="card"><h3>Kardio</h3><p class="note">Pojawi się po zapisaniu pierwszej sesji (zakładka Trening, na dole). Cel: ${cardioTarget()}.</p></div>`;
  const g=GOAL().cardio;
  return `<div class="card"><h3>Kardio</h3><p class="meta">Cel: ${cardioTarget()}.</p>${rows.map(({f,c})=>`<div class="vrow"><span>${i18w(f)}</span><span class="vbar"><i style="width:${Math.min(100,c.min/Math.max(g.max,60)*100)}%"></i></span><b>${c.min}</b><b class="dn">${c.n}×</b></div>`).join('')}<p class="meta">Minuty i liczba sesji w kolejnych tygodniach (od poniedziałku).</p></div>`;
}
const i18w=t=>i18wNames(t);
function i18wNames(t){const d=new Date(t);return 'od '+d.toLocaleDateString('pl-PL',{day:'2-digit',month:'2-digit'})}
// sylwetka: masa i pas
function bodyCard(){
  const last=a=>a.length?a[a.length-1]:null, ago=(a,k)=>{const lim=Date.now()-28*864e5;const old=a.filter(x=>Date.parse(x.d)<=lim);return old.length?old[old.length-1]:a[0]};
  const b=last(S.bw), w=last(S.waist||[]); if(!b&&!w)return '';
  const ch=(a,k,u)=>{const l=last(a),o=ago(a,k);if(!l||!o||o===l)return '';const d=l[k]-o[k];return ` <span class="meta">(${d>0?'+':''}${fmt(Math.round(d*10)/10)} ${u} od ${fdate(o.d)})</span>`};
  return `<div class="card"><h3>Masa i pas</h3>${b?`<p>Masa ciała: <b>${fmt(b.kg)} kg</b>${ch(S.bw,'kg','kg')}</p>`:''}${w?`<p>Obwód w pasie: <b>${fmt(w.cm)} cm</b>${ch(S.waist,'cm','cm')}</p>`:''}
    <p class="meta">Przy celu „${esc(GOAL().name)}” masa ${S.goal==='wolverine'?'może rosnąć o ok. 0,5 kg miesięcznie':'powinna stać w miejscu'}, a pas nie powinien rosnąć.</p></div>`;
}

// ---------- widok: historia ----------
function viewHistoria(){
  if(!S.sessions.length&&!(S.cardio||[]).length) return '<p class="empty">Tu pojawią się zapisane treningi. Zrób pierwszy w zakładce Trening.</p>';
  const items=[...S.sessions.map((s,i)=>({t:Date.parse(s.date),s,i})),...(S.cardio||[]).map((c,j)=>({t:Date.parse(c.d),c,j}))].sort((a,b)=>b.t-a.t);
  return items.map(it=>it.c?cardioHist(it.c,it.j):sessHist(it.s,it.i)).join('');
}
function cardioHist(c,j){
  return `<details class="card"><summary><h3>Kardio: ${esc(c.type)}</h3><span class="meta">${fdate(c.d)}, ${c.min} min${c.feel?', '+feelName(c.feel).toLowerCase():''}${c.nose?', oddech nosem':''}</span></summary>${c.note?`<p><i>${esc(c.note)}</i></p>`:''}<p><button class="ghost danger" data-cdel="${j}">Usuń</button></p></details>`;
}
function sessHist(s,i){
  return `<details class="card"><summary><h3>${esc(s.label)}</h3><span class="meta">${fdate(s.date)}, ${pl(s.ex.length,['ćwiczenie','ćwiczenia','ćwiczeń'])}${s.dur!=null?', '+fdur(s.dur):''}</span></summary>${(s.prs||[]).length?`<p class="tagline">Rekord: ${esc(s.prs.map(prText).join('; '))}</p>`:''}${s.order&&s.order.length>1?`<p class="meta">Kolejność${orderChanged(s)?' (inna niż w planie)':''}: ${esc(orderText(s.order))}</p>`:''}
    ${s.ex.map(e=>`<p class="hist-ex"><b>${esc(e.name)}</b>${e.sec?` <span class="meta">(${fdur(e.sec)})</span>`:''}<br>${e.sets.length?e.sets.map(fmtSet).join(', '):'<span class="meta">nie wykonano</span>'}${e.note?`<br><span class="tagline">${esc((e.note.tags||[]).map(tagName).join(', '))}</span>${e.note.txt?`<br><i>${esc(e.note.txt)}</i>`:''}`:''}</p>`).join('')}
    <p><button class="ghost danger" data-del="${i}">Usuń trening</button></p></details>`;
}

// ---------- rekordy ----------
// wynik ćwiczenia: szacowane 1RM (z ciężarem) albo najlepsza seria (powtórzenia lub sekundy)
function exBest(e){let b=0,kg=false;e.sets.forEach(x=>{if(x.w){kg=true;if(x.r&&x.r<=repLim(e.name))b=Math.max(b,x.w*(1+x.r/30))}});
  if(!kg)e.sets.forEach(x=>b=Math.max(b,x.r||0));return {v:b,kg}}
function findPRs(ex,upto){
  return ex.filter(e=>e.sets.length&&!badDay(e)).map(e=>{const cur=exBest(e);if(!cur.v)return null;
    let prev=0;S.sessions.slice(0,upto).forEach(s=>s.ex.forEach(x=>{if(x.name===e.name&&!badDay(x)){const b=exBest(x);if(b.kg===cur.kg)prev=Math.max(prev,b.v)}}));
    return prev&&cur.v>prev*1.001?{n:e.name,v:Math.round(cur.v*10)/10,prev:Math.round(prev*10)/10,kg:cur.kg}:null}).filter(Boolean);
}
const prText=r=>`${r.n}: ${r.kg?'1RM ≈ '+fmt(r.v)+' kg':fmt(r.v)+(UNIT[r.n]==='s'?' s':' powt.')} (było ${fmt(r.prev)})`;
function prCard(){
  const list=[];S.sessions.slice().reverse().forEach(s=>(s.prs||[]).forEach(r=>{if(list.length<10)list.push({d:s.date,r})}));
  return `<div class="card"><h3>Rekordy</h3>${list.length?list.map(x=>`<p><span class="meta">${fdate(x.d)}</span> ${esc(prText(x.r))}</p>`).join(''):'<p class="note">Pojawią się, gdy pobijesz najlepszy wynik w ćwiczeniu. Dla ćwiczeń z ciężarem liczy się szacowane 1RM, dla pozostałych najlepsza seria.</p>'}</div>`;
}
// ---------- widok: postępy ----------
const e1rm=(w,r)=>w*(1+r/30);
// czas ćwiczenia = od końca poprzedniego ćwiczenia (lub rozgrzewki) do ostatniej serii; superserie dzielą czas po równo
function exTimes(ex,start){
  const items=ex.map(e=>{const ts=e.sets.map(x=>x.t).filter(Boolean);return ts.length?{e,f:Math.min(...ts),l:Math.max(...ts)}:null}).filter(Boolean).sort((a,b)=>a.f-b.f);
  if(!items.length)return;
  const groups=[];items.forEach(it=>{const g=groups[groups.length-1];if(g&&it.f<g.l){g.m.push(it);g.l=Math.max(g.l,it.l)}else groups.push({m:[it],f:it.f,l:it.l})});
  let prev=start&&start<=groups[0].f?start:null;
  groups.forEach((g,i)=>{
    const from=i===0?(prev??g.f-45000):groups[i-1].l;
    const sec=Math.round((g.l-from)/1000)+45;
    if(sec>0&&sec<3600)g.m.forEach(it=>it.e.sec=Math.round(sec/g.m.length));
  });
  return groups.map(g=>g.m.map(it=>it.e.name));
}
// kolejność wykonania: grupy ćwiczeń robionych na zmianę łączone znakiem +
const orderText=o=>o.map((g,i)=>`${i+1}. ${g.join(' + ')}${g.length>1?' (na zmianę)':''}`).join(' → ');
function orderChanged(s){if(!s.order)return false;const plan=s.planOrder||[];const done=s.order.flat();const p=plan.filter(n=>done.includes(n));return p.join('|')!==done.join('|')}
function bwNow(){return S.bw.length?S.bw[S.bw.length-1].kg:null}
function exSeries(name,days){
  const from=days?Date.now()-days*864e5:0, out=[];
  S.sessions.forEach(s=>{if(Date.parse(s.date)<from)return;const e=s.ex.find(x=>x.name===name);if(!e||badDay(e))return;
    let b=0,reps=0,wt=false;e.sets.forEach(x=>{if(x.w){wt=true;if(x.r&&x.r<=repLim(name))b=Math.max(b,e1rm(x.w,x.r))}reps+=x.r||0});
    out.push({d:s.date,v:wt?b:reps,kg:wt,sec:e.sec||null})});
  return out.filter(p=>p.v>0);
}
function bestRecent(names){let b=0;names.forEach(n=>exSeries(n,60).forEach(p=>{if(p.kg)b=Math.max(b,p.v)}));return b}
function summary(){
  const names=[...new Set(S.sessions.flatMap(s=>s.ex.map(e=>e.name)))];
  let h='<h2 class="sec">Podsumowanie</h2>';
  // siła w bojach
  const sq=bestRecent(['Przysiad']), be=bestRecent(['Wyciskanie touch and go','Wyciskanie leżąc (WLZ)']), dl=bestRecent(['Martwy ciąg klasyczny']), bw=bwNow();
  if(sq||be||dl){
    const cell=(l,v)=>`<div class="stat"><div class="v">${v?fmt(v):'–'}</div><div class="k">${l}${v&&bw?`, ${fmt(v/bw)}× masy ciała`:''}</div></div>`;
    h+=`<div class="stats">${cell('przysiad',sq)}${cell('wyciskanie',be)}${cell('martwy',dl)}</div><p class="note">Szacowane 1RM w kg z ostatnich 60 dni.${bw?'':' Wpisz masę ciała w Ustawieniach, żeby zobaczyć siłę względną.'}</p>`;
    const flags=[];
    if(sq&&be){const r=be/sq;if(r<0.6)flags.push('Wyciskanie jest słabe względem przysiadu (zwykle 60–80% przysiadu).');else if(r>0.85)flags.push('Przysiad jest słaby względem wyciskania.')}
    if(sq&&dl){const r=dl/sq;if(r<1)flags.push('Martwy ciąg jest słaby względem przysiadu (zwykle 100–130% przysiadu).');else if(r>1.35)flags.push('Przysiad jest słaby względem martwego ciągu.')}
    if(flags.length)h+=`<div class="card">${flags.map(f=>`<p>${f}</p>`).join('')}<p class="meta">Proporcje są orientacyjne i zależą też od budowy ciała.</p></div>`;
  }
  // mocne i słabe strony
  const trend=names.map(n=>{const pts=exSeries(n,42);if(pts.length<2)return null;const a=pts[0].v,b=Math.max(...pts.slice(-2).map(p=>p.v));return{n,ch:(b-a)/a,cnt:pts.length,kg:pts[0].kg}}).filter(Boolean);
  const strong=trend.filter(t=>t.ch>=0.02).sort((a,b)=>b.ch-a.ch).slice(0,5);
  const weak=trend.filter(t=>t.ch<=0&&t.cnt>=3).sort((a,b)=>a.ch-b.ch).slice(0,5);
  const pct=t=>(t.ch>0?'+':'')+fmt(t.ch*100)+'%'+(t.kg?'':' powt.');
  h+=`<div class="card"><h3>Mocne strony</h3>${strong.length?strong.map(t=>`<p>${esc(t.n)}: <b>${pct(t)}</b> w 6 tygodni</p>`).join(''):'<p class="note">Pojawią się, gdy ćwiczenie urośnie o co najmniej 2% w ciągu 6 tygodni.</p>'}</div>`;
  const sticks=Object.entries(S.weak).filter(([n,w])=>w.pt&&w.pt!=='nie'&&liftOf(n)).map(([n,w])=>{const P=liftOf(n).pts[w.pt];return `<p>${esc(n)}: najtrudniej ${P.l.toLowerCase()}, do wzmocnienia ${P.m}</p>`});
  h+=`<div class="card"><h3>Słabe strony</h3>${weak.map(t=>`<p>${esc(t.n)}: <b>${pct(t)}</b>, bez progresu w ostatnich treningach</p>`).join('')}${sticks.join('')}${!weak.length&&!sticks.length?'<p class="note">Pojawią się, gdy ćwiczenie nie urośnie przez co najmniej 3 treningi.</p>':''}</div>`;
  // czas
  const byDay={};S.sessions.filter(s=>s.dur).forEach(s=>{const k=s.plan+'-'+s.day;(byDay[k]=byDay[k]||[]).push(s.dur)});
  const exT=names.map(n=>{const t=S.sessions.flatMap(s=>s.ex.filter(e=>e.name===n&&e.sec).map(e=>e.sec));return t.length?{n,avg:t.reduce((a,b)=>a+b,0)/t.length}:null}).filter(Boolean).sort((a,b)=>b.avg-a.avg).slice(0,5);
  h+=`<div class="card"><h3>Czas</h3>${Object.keys(byDay).length?Object.entries(byDay).map(([k,v])=>`<p>${esc(dayLabel(k))}: średnio <b>${fdur(v.reduce((a,b)=>a+b,0)/v.length)}</b>, najdłużej ${fdur(Math.max(...v))}</p>`).join(''):'<p class="note">Pojawi się po treningach z włączonym pomiarem czasu.</p>'}
    <p class="meta">Szacunek dla planu ${esc(PLANS[S.plan].name)} (z rozgrzewką i rozciąganiem):</p>${planEst(S.plan).map(x=>`<p>${esc(x.n)}: ok. <b>${fdur(x.t)}</b>${x.t>7200?' <em class="hi">ponad 2 h</em>':''}</p>`).join('')}
    ${exT.length?'<p class="meta">Najdłuższe ćwiczenia (średnio, z przerwami):</p>'+exT.map(x=>`<p>${esc(x.n)}: ${fdur(x.avg)}</p>`).join(''):''}</div>`;
  const cm=[];S.sessions.slice().reverse().forEach(s=>s.ex.forEach(e=>{if(e.note&&cm.length<10)cm.push({d:s.date,n:e.name,no:e.note})}));
  if(cm.length)h+=`<div class="card"><h3>Ostatnie komentarze</h3>${cm.map(c=>`<p><span class="meta">${fdate(c.d)}</span> <b>${esc(c.n)}</b>${c.no.tags&&c.no.tags.length?`<br><span class="tagline">${esc(c.no.tags.map(tagName).join(', '))}</span>`:''}${c.no.txt?`<br>${esc(c.no.txt)}`:''}</p>`).join('')}
    <p class="meta">Treningi oznaczone jako „źle się czuję” lub „ból” nie liczą się do zastojów i trendów.</p></div>`;
  h+='<h2 class="sec">Ćwiczenie</h2>';
  return h;
}
function viewPostepy(){
  if(!S.sessions.length) return volumeCard()+rulesCard()+cardioWeeksCard()+bodyCard()+'<p class="empty">Reszta analizy pojawi się po zapisaniu pierwszych treningów.</p>';
  return macroCard()+volumeCard()+rulesCard()+prCard()+cardioWeeksCard()+bodyCard()+summary()+viewExercise();
}
function viewExercise(){
  const names=[...new Set(S.sessions.flatMap(s=>s.ex.filter(e=>e.sets.some(x=>x.w)).map(e=>e.name)))];
  if(!names.length) return '<p class="note">Wykresy pojawią się po zapisaniu treningów z ciężarem.</p>';
  if(!names.includes(S.prog)) S.prog=names[0];
  const pts=[];
  S.sessions.forEach(s=>{const e=s.ex.find(x=>x.name===S.prog);if(!e)return;
    let best=0,top=0;e.sets.forEach(x=>{if(x.w&&x.r&&x.r<=repLim(S.prog)){best=Math.max(best,e1rm(x.w,x.r))}if(x.w)top=Math.max(top,x.w)});
    if(best||top)pts.push({d:s.date,v:best,top})});
  const max1=Math.max(...pts.map(p=>p.v)), maxW=Math.max(...pts.map(p=>p.top));
  let h=`<select id="prog">${names.map(n=>`<option ${n===S.prog?'selected':''}>${esc(n)}</option>`).join('')}</select>
  <div class="stats"><div class="stat"><div class="v">${fmt(maxW)} kg</div><div class="k">najcięższa seria</div></div>
  <div class="stat"><div class="v">${max1?fmt(max1)+' kg':'–'}</div><div class="k">szacowane 1RM (wzór Epleya)</div></div></div>`;
  if(pts.length>1&&max1){
    const W=320,H=160,p=24,vs=pts.map(x=>x.v),mn=Math.min(...vs)*0.97,mx=Math.max(...vs)*1.03;
    const X=i=>p+i*(W-2*p)/(pts.length-1), Y=v=>H-p-(v-mn)/(mx-mn||1)*(H-2*p);
    const line=pts.map((q,i)=>X(i)+','+Y(q.v)).join(' ');
    h+=`<div class="card chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Szacowane 1RM w kolejnych treningach">
      <polyline fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" points="${line}"/>
      ${pts.map((q,i)=>`<circle cx="${X(i)}" cy="${Y(q.v)}" r="4" fill="var(--accent)"/>`).join('')}
      <text x="${p}" y="14" font-size="11" fill="var(--muted)">${fmt(mx)} kg</text>
      <text x="${p}" y="${H-6}" font-size="11" fill="var(--muted)">${fdate(pts[0].d)}</text>
      <text x="${W-p}" y="${H-6}" font-size="11" fill="var(--muted)" text-anchor="end">${fdate(pts[pts.length-1].d)}</text></svg></div>`;
  } else h+='<p class="note">Wykres pojawi się po dwóch treningach z tym ćwiczeniem.</p>';
  const ts=exSeries(S.prog).map(p=>p.sec).filter(Boolean);
  if(ts.length)h+=`<p class="note">Średni czas tego ćwiczenia z przerwami: <b>${fdur(ts.reduce((a,b)=>a+b,0)/ts.length)}</b>.</p>`;
  h+=pts.slice().reverse().map(q=>`<div class="card"><span class="meta">${fdate(q.d)}</span> najcięższa seria <b>${fmt(q.top)} kg</b>${q.v?`, 1RM ≈ <b>${fmt(q.v)} kg</b>`:''}</div>`).join('');
  return h;
}

