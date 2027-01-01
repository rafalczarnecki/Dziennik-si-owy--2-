// ---------- widok: kopia ----------
const KEEP=['deleted','restored','acts','sessions','bw','weak','extras','swaps','sylOff','shortRest','cycles','syl','cardio','waist','goal','userPlans','migs','profile','plan','week','day','cues','macros','bar','plates'];
async function saveFile(name,data,mime){
  const box=$('#exptxt'); if(box){box.hidden=false;box.value=data}
  let dl=null; try{dl=window.claude&&await window.claude.use('downloads')}catch(e){}
  if(dl){try{await dl.save({filename:name,data});return toast('Plik zapisany')}catch(err){if(err&&err.code==='declined')return;}}
  try{const url=URL.createObjectURL(new Blob([data],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('Pobieranie pliku. Jeśli się nie pobrał, skopiuj tekst poniżej.')}
  catch(e){toast('Skopiuj tekst poniżej')}
}
function targetFor(s,name){
  const D=PLANS[s.plan]&&PLANS[s.plan].days[s.day]; if(!D)return '';
  const ex0=D.ex.find(x=>x[0]===name), ex=ex0&&isTest(s.plan,s.week)&&isTestLift(ex0)?testEx(ex0):ex0&&(isLight(s.plan,s.week)||isTest(s.plan,s.week))?lightEx(ex0):ex0;
  if(ex){const r=rirFor(ex,s.week);return (ex[5]?`top 1×${ex[5]} + `:'')+`${ex[1]}×${ex[2]}`+(ex[3]?`, ${ex[3]}`:'')+(r!=null?`, RIR ${fmt(r)}`:'')}
  const ad=((ADD[s.plan]||[])[s.day]||[]).find(x=>x[0]===name); if(ad)return `${ad[1]}×${ad[3]}–${ad[2]} (uzupełnienie)`;
  const sy=((SYL[s.plan]||[])[s.day]||[]).find(x=>x[0]===name); if(sy)return `${sy[1]}×${sy[2]==='max'?(sy[6]||'max'):sy[3]+'–'+sy[2]} (${GOAL().sec.toLowerCase()})`;
  return '';
}
function mdExport(){
  const ses=S.sessions, today=new Date().toISOString().slice(0,10), L=[];
  const d10=iso=>iso.slice(0,10);
  L.push('# Dziennik siłowy – eksport dla Claude','',`Data eksportu: ${today}. Treningów: ${ses.length}${ses.length?`, od ${d10(ses[0].date)} do ${d10(ses[ses.length-1].date)}`:''}.`,'');
  const g=GOAL(), bwN=bwNow();
  L.push('## Profil',...String(S.profile||'(nie wypełniono, uzupełnij w Ustawieniach → Profil)').split('\n').filter(x=>x.trim()).map(x=>'- '+x.trim().replace(/^- /,'')),`- Cel: ${g.name}. ${g.desc}`,'- Zasady planu: najwyżej jedno ćwiczenie bezpośrednie na partię w ciągu dnia; kontrola obciążenia tygodniowego (bilans serii na partię).',`- Białko: ${g.protein.map(x=>String(x).replace('.',',')).join('–')} g/kg${bwN?` (ok. ${Math.round(g.protein[0]*bwN)}–${Math.round(g.protein[1]*bwN)} g dziennie)`:''}. Kalorie: ${g.kcal}. Kardio: ${cardioTarget()}.`,'');
  if(S.bw.length){L.push('## Masa ciała');S.bw.forEach(b=>L.push(`- ${d10(b.d)}: ${fmt(b.kg)} kg`));L.push('')}
  if((S.waist||[]).length){L.push('## Obwód w pasie');S.waist.forEach(b=>L.push(`- ${d10(b.d)}: ${fmt(b.cm)} cm`));L.push('')}
  if((S.cardio||[]).length){L.push('## Kardio');
    const ws=weekStart();[0,1,2,3].forEach(i=>{const f=ws-i*7*864e5,c=cardioIn(f,f+7*864e5);L.push(`- Tydzień od ${ymd(f)}: ${c.min} min, ${pl(c.n,['sesja','sesje','sesji'])}`)});
    S.cardio.forEach(c=>L.push(`- ${d10(c.d)}: ${c.type}, ${c.min} min${c.feel?', '+feelName(c.feel).toLowerCase():''}${c.nose?', oddech nosem':', oddech ustami'}${c.note?' | '+c.note:''}`));L.push('')}
  L.push('## Plany w aplikacji',...Object.entries(PLANS).map(([id,P])=>`- ${P.name} (${id}, ${S.userPlans&&S.userPlans[id]?(S.userPlans[id].gen?'ułożony w aplikacji':'wczytany'):'wbudowany'}): ${P.days.length} dni, ${P.weeks||4} tyg.`),'');
  {const gp=Object.values(S.userPlans||{}).filter(p=>p.gen);
   if(gp.length){L.push('## Bloki ułożone w aplikacji','Plan, powody zmian i wynik kontroli z chwili ułożenia (do przeglądu).','');
     gp.forEach(p=>{const gx=(p.extra||{})[S.goal]||(p.extra||{}).sport||[], P0=PLANS[p.gen.from];
       L.push(`### ${p.name} ${p.sub||''} (${p.id})`,`Ułożony ${String(p.gen.at).slice(0,10)} z: ${P0?P0.name:p.gen.from}. Faza: ${PHASE[p.gen.phase]||p.gen.phase}. Ocena: ${p.gen.score}/100.${S.plan===p.id?' Bieżący plan.':''}`);
       p.days.forEach((d,i)=>L.push(`- ${(p.dayPrefix||'')+d.name}${p.gen.est?` (ok. ${fdur(p.gen.est[i])})`:''}: `+[...d.ex.map(x=>`${x[0]} ${x[1]}×${x[2]}${x[3]?' '+x[3]:''}${rirTxt(x[4])?' '+rirTxt(x[4]):''}${x[6]?' [superseria '+x[6]+']':''}`),...(gx[i]||[]).map(x=>`${x[0]} ${x[1]}×${x[3]!=null?x[3]+'–':''}${x[2]} (dodatek celu${x[4]?', superseria '+x[4]:''})`)].join('; ')));
       (p.gen.why||[]).forEach(w=>L.push(`- Zmiana (${(p.dayPrefix||'')+((p.days[w.d]||{}).name||'')}): ${w.t}`));
       (p.gen.issues||[]).forEach(x=>L.push(`- Kontrola (${x.lv}): ${x.t}`));
       L.push('')})}}
  const cfg=[];
  cfg.push(`- Ćwiczenia dodatkowe celu (${g.sec}): ${S.syl!==false?'włączone':'wyłączone'}`);
  Object.entries(S.swaps||{}).forEach(([k,m])=>Object.entries(m).forEach(([i,w])=>cfg.push(`- Zamiennik (${dayLabel(k)}): ${((PLANS[k.split('-')[0]]||{days:[]}).days[+k.split('-')[1]]||{ex:[]}).ex[+i]?.[0]||'?'} → ${w.name} od ${d10(new Date(w.since).toISOString())}`)));
  Object.entries(S.extras||{}).forEach(([k,a])=>a.forEach(x=>cfg.push(`- Dodatkowe ćwiczenie (${dayLabel(k)}): ${x.name}, na słabość w: ${x.for}`)));
  Object.entries(S.sylOff||{}).forEach(([k,a])=>a.forEach(n=>cfg.push(`- Usunięte z sylwetki (${dayLabel(k)}): ${n}`)));
  Object.keys(S.shortRest||{}).forEach(k=>cfg.push(`- Przerwy 90 s na pomocniczych: ${dayLabel(k)}`));
  Object.entries(S.weak||{}).forEach(([n,w])=>{if(w.rst&&!w.rst.skip)cfg.push(`- ${w.rst.ret?'Powrót po bólu':'Odbudowa po zastoju'}: ${n}, od ${d10(new Date(w.rst.t).toISOString())} ciężar niższy o ok. ${RSTT(n)}`);if(w.pt&&w.pt!=='nie'&&liftOf(n)){const P=liftOf(n).pts[w.pt];cfg.push(`- Zgłoszone słabe ogniwo: ${n}, najtrudniej ${P.l.toLowerCase()} (${P.m})`)}});
  if((S.macros||[]).length){L.push('## Cykle (kilka miesięcy)','Cykl: 3 bloki (akumulacja, siła, szczyt z tygodniem testu). Szacowane 1RM w kg: start, cel, najlepsze w cyklu, test (ciężka trójka).','');
    S.macros.forEach(m=>{L.push(`- Cykl ${m.n} od ${ymd(macroStart(m))}: ${m.plans.map((id,i)=>(PLANS[id]?PLANS[id].name:id)+' '+PHASE[MPH[i]].toLowerCase()).join(' → ')}${macroOf(S.plan)===m?` (teraz blok ${m.plans.indexOf(S.plan)+1}, tydz. ${S.week})`:''}`);
      macroRows(m).forEach(r=>{const g=m.goals[r.n];L.push(`  - ${r.n}: start ${fmt(r.base)}, cel ${fmt(r.goal)}, najlepsze w cyklu ${r.now?fmt(r.now):'–'}, test ${r.test?fmt(r.test):'–'}${(g.prev||[]).map(x=>x.down?`; cel ${fmt(x.goal)} obniżony ${String(x.date).slice(0,10)}, bo wynik spadł do ${fmt(x.best)}`:`; cel ${fmt(x.goal)} osiągnięty ${String(x.date).slice(0,10)} (${fmt(x.best)}) i podniesiony`).join('')}`)});
      m.plans.forEach(id=>{const P=S.userPlans&&S.userPlans[id];if(P&&P.gen&&P.gen.prio)L.push(`  - ${P.name}: serie na priorytety ${Object.entries(P.gen.prio).map(([k,v])=>MG[k].toLowerCase()+' '+fmt(v)).join(', ')}`)})});L.push('')}
  L.push('## Ustawienia i zmiany w planie',...cfg,'');
  const names=[...new Set(ses.flatMap(s=>s.ex.map(e=>e.name)))];
  if(names.length){
    L.push('## Podsumowanie ćwiczeń','Metryka: szacowane 1RM (wzór Epleya, boje do 12 powt., pozostałe do 20) albo suma powtórzeń dla ćwiczeń bez ciężaru. Treningi oznaczone „źle się czuję”/„ból” pominięte w trendzie.','');
    names.forEach(n=>{
      const pts=exSeries(n); const all=ses.filter(s=>s.ex.some(e=>e.name===n)).length;
      const t=ses.flatMap(s=>s.ex.filter(e=>e.name===n&&e.sec).map(e=>e.sec));
      if(!pts.length){L.push(`- ${n}: ${pl(all,TR)}, brak danych do trendu`);return}
      const u=pts[0].kg?' kg':' powt.', f=pts[0].v, l=pts[pts.length-1].v, b=Math.max(...pts.map(p=>p.v));
      L.push(`- ${n}: ${pl(all,TR)}; pierwszy ${fmt(f)}${u}, ostatni ${fmt(l)}${u}, najlepszy ${fmt(b)}${u} (${l>=f?'+':''}${fmt((l-f)/f*100)}%)${stallInfo(n)?'; ZASTÓJ':''}${t.length?`; śr. czas ${fdur(t.reduce((a,c)=>a+c,0)/t.length)}`:''}`);
    });
    L.push('');
  }
  const byDay={};ses.filter(s=>s.dur).forEach(s=>{const k=s.plan+'-'+s.day;(byDay[k]=byDay[k]||[]).push(s.dur)});
  if(Object.keys(byDay).length){L.push('## Czas treningów');Object.entries(byDay).forEach(([k,v])=>L.push(`- ${dayLabel(k)}: średnio ${fdur(v.reduce((a,c)=>a+c,0)/v.length)}, max ${fdur(Math.max(...v))}, ponad 2 h: ${v.filter(x=>x>7200).length} z ${v.length}`));L.push('')}
  {const cs=[...new Set([...Object.keys(PLANCUES),...Object.keys(S.cues||{})])].filter(n=>cueOf(n));
   if(cs.length){L.push('## Wskazówki do ćwiczeń');cs.forEach(n=>L.push(`- ${n}: ${cueOf(n).replace(/\n/g,' ')}`));L.push('')}}
  L.push('## Kontrola: jedna partia, jedno ćwiczenie dziennie');
  Object.keys(PLANS).forEach(p=>{const P=PLANS[p],b=P.days.map((d,i)=>({d,c:dayClashes(p,i)})).filter(r=>r.c.length);L.push(`- ${P.name}: ${b.length?b.map(r=>(P.dayPrefix||'')+r.d.name+': '+clashText(r.c)).join('; '):'OK'}`)});
  L.push('');
  L.push('## Bilans tygodnia (serie na partię, pośrednie liczone jako pół)');
  Object.keys(PLANS).forEach(p=>{const v=volume(p);L.push(`- ${PLANS[p].name}: `+Object.keys(MG).filter(m=>v[m]).map(m=>`${MG[m]} ${fmt(Math.round(v[m]*2)/2)}`).join(', '))});
  L.push('');
  L.push('## Treningi (chronologicznie)','Format serii: ciężar×powtórzenia; „T” = top set; „+” = dokończenie tej samej serii po krótkiej przerwie (np. 72,5×6 + 70×2).','');
  ses.forEach(s=>{
    L.push(`### ${d10(s.date)} – ${s.label}${s.dur?` (${fdur(s.dur)})`:''}${s.early?` – skrócony, koniec na: ${s.early}`:''}`);
    if((s.prs||[]).length)L.push('Rekordy: '+s.prs.map(prText).join('; '));
    if(s.order&&s.order.length)L.push(`Kolejność wykonania${orderChanged(s)?' (inna niż w planie)':''}: ${orderText(s.order)}`);
    s.ex.forEach(e=>{
      const tg=targetFor(s,e.name);
      const sets=e.sets.length?e.sets.map(fmtSet).join(', '):'nie wykonano';
      let line=`- ${e.name}${e.from?` (zamiast: ${e.from})`:''}${tg?` [plan: ${tg}]`:''}: ${sets}${e.sec?` (${fdur(e.sec)})`:''}`;
      if(e.note){const tags=(e.note.tags||[]).map(tagName);line+=` | Komentarz: ${tags.length?'['+tags.join(', ')+'] ':''}${e.note.txt||''}`}
      L.push(line);
    });
    L.push('');
  });
  return L.join('\n');
}
function restoreCard(){
  const items=[];
  Object.entries(S.sylOff).forEach(([k,arr])=>arr.forEach(n=>items.push([k,n,`${n} (${dayLabel(k)})`])));
  Object.keys(S.shortRest).forEach(k=>items.push([k,'__short',`Przerwy 90 s na pomocniczych (${dayLabel(k)})`]));
  if(!items.length)return '';
  return `<div class="card"><h3>Zmiany skracające trening</h3>${items.map(([k,v,l])=>`<p>${esc(l)} <button class="link" data-restore="${esc(k+'|'+v)}">Przywróć</button></p>`).join('')}</div>`;
}
function dayLabel(k){const [p,d]=k.split('-');const P=PLANS[p];return P&&P.days[+d]?P.name+', trening '+P.days[+d].name:'plan '+p+', dzień '+(+d+1)}
function goalCard(){
  const g=GOAL(), bw=bwNow();
  return `<div class="card"><h3>Cel</h3>
    <div class="row">${Object.entries(GOALS).map(([k,x])=>`<button class="chip sm" data-goal="${k}" aria-pressed="${S.goal===k||(!GOALS[S.goal]&&k==='sport')}">${x.name}</button>`).join('')}</div>
    <p class="note" style="margin-top:8px">${g.desc}</p>
    <p><b>Białko:</b> ${String(g.protein[0]).replace('.',',')}–${String(g.protein[1]).replace('.',',')} g na kg masy ciała${bw?`, czyli <b>${Math.round(g.protein[0]*bw)}–${Math.round(g.protein[1]*bw)} g dziennie</b>`:' (wpisz masę ciała, żeby zobaczyć gramy)'}.<br>
    <b>Kalorie:</b> ${g.kcal}.<br><b>Kardio:</b> ${cardioTarget()}.<br><b>Ćwiczenia dodatkowe celu:</b> ${S.syl!==false?'włączone':'wyłączone'} <button class="link" data-syl="1">${S.syl!==false?'Wyłącz':'Włącz'}</button></p></div>`;
}
function plansCard(){
  const cur=PLANS[S.plan];
  return `<div class="card"><h3>Następny blok z historii</h3>
    <p class="note">Aplikacja układa kolejny 4-tygodniowy blok z bieżącego planu i twoich wyników: zmienia ćwiczenia bez postępu, pilnuje jednej partii dziennie, odpoczynku dolnych pleców, bilansu serii celu i czasu do ok. 1 h 50 min. Najlepiej po ostatnim treningu bloku. Przed zapisaniem zobaczysz plan i powody zmian.</p>
    <button class="ghost" data-gen="1">Ułóż następny blok</button></div>
    <div class="card"><h3>Plany treningowe</h3>
    <p class="note">Nowy plan dostaniesz ode mnie jako plik .json. Wczytaj go tutaj: aplikacja i historia zostają bez zmian.</p>
    ${Object.entries(PLANS).map(([id,P])=>`<p><b>${esc(P.name)}</b> ${esc(P.sub)} <span class="meta">(${S.userPlans&&S.userPlans[id]?(BUILTIN_IDS.includes(id)?'wczytany, zastępuje wbudowany':S.userPlans[id].gen?'ułożony w aplikacji':'wczytany'):'wbudowany'})</span>${S.userPlans&&S.userPlans[id]?` <button class="link" data-plandel="${esc(id)}">Usuń</button>`:''}</p>`).join('')}
    <label class="ghost filepick">Wczytaj plan z pliku<input type="file" id="planfile" hidden></label>
    <textarea id="planimp" placeholder='Albo wklej tekst planu: {"type":"dziennik-plan", ...}'></textarea>
    <p><button class="ghost" id="planbtn">Wczytaj plan z tekstu</button> <button class="ghost" id="planexp">Pobierz plan ${esc(cur.name)} (.json)</button></p></div>`;
}
// stara aplikacja w tej samej przeglądarce: tylko odczyt
function oldData(){try{const o=JSON.parse(localStorage.getItem(OLDKEY));return o&&Array.isArray(o.sessions)&&o.sessions.length?o:null}catch(e){return null}}
function oldCard(){const o=oldData();if(!o)return '';const have=new Set(S.sessions.map(x=>x.date)),n=o.sessions.filter(x=>!have.has(x.date)&&!isDel(x.date)).length;
  return `<div class="card"><h3>Dane ze starej aplikacji</h3><p class="note">${n?`W starej aplikacji są ${pl(n,TR)}, których tu nie ma.`:'Wszystkie treningi ze starej aplikacji już tu są.'} Kopiowanie tylko czyta: w starej aplikacji nic się nie zmienia.</p>${n?'<button class="ghost" data-oldcopy="1">Skopiuj dane ze starej aplikacji</button>':''}</div>`}
function viewKopia(){
  const bw=S.bw.slice(-5).reverse(), ws=(S.waist||[]).slice(-5).reverse();
  return oldCard()+goalCard()+`<div class="card"><h3>Masa ciała i pas</h3>
    <p class="note">Waż się rano, kilka razy w tygodniu. Obwód w pasie mierz raz na 1–2 tygodnie, rano, na wysokości pępka, na wydechu.</p>
    <div class="row"><label class="field" style="flex:1"><input id="bwin" inputmode="decimal" placeholder="${bwNow()?fmt(bwNow()):'90'}" aria-label="Masa ciała"><span>kg</span></label><button class="ghost" id="bwsave">Zapisz</button></div>
    ${bw.map(x=>`<p class="meta">${fdate(x.d)}: ${fmt(x.kg)} kg</p>`).join('')}
    <div class="row" style="margin-top:10px"><label class="field" style="flex:1"><input id="waistin" inputmode="decimal" placeholder="${ws[0]?fmt(ws[0].cm):'85'}" aria-label="Obwód w pasie"><span>cm</span></label><button class="ghost" id="waistsave">Zapisz pas</button></div>
    ${ws.map(x=>`<p class="meta">${fdate(x.d)}: ${fmt(x.cm)} cm w pasie</p>`).join('')}</div>
    ${plansCard()}
    ${ghCard()}
    <div class="card"><h3>Profil</h3>
    <p class="note">Informacje o tobie dla Claude: wzrost, staż, preferencje, zdrowie. Trafiają tylko do eksportu, zapisują się w telefonie.</p>
    <textarea id="profile" placeholder="Np. wzrost, staż treningowy, preferencje, kontuzje" aria-label="Profil">${esc(S.profile||'')}</textarea></div>
    <p class="meta">Wersja aplikacji: ${VER} <button class="link" id="swupd">Sprawdź aktualizację</button></p>
    <div class="card"><h3>Sztanga i talerze</h3>
    <p class="note">Do serii rozgrzewkowych i podpowiedzi talerzy przy ćwiczeniach ze sztangą. Talerze wpisz po spacji, np. 25 20 15 10 5 2,5 1,25.</p>
    <div class="row"><label class="field" style="flex:1"><input id="barin" inputmode="decimal" value="${fmt(barW())}" aria-label="Waga gryfu"><span>kg gryf</span></label>
    <label class="field" style="flex:2"><input id="platesin" value="${esc(plateList().map(fmt).join(' '))}" aria-label="Dostępne talerze"><span>kg</span></label></div>
    <p><button class="ghost" id="barsave">Zapisz</button></p></div>
    <div class="card"><h3>Dźwięk i ekran</h3>
    <p class="note">Piknięcia używają głośności multimediów (tej od muzyki i filmów), a nie dzwonka. Jeśli nic nie słychać, podgłośnij multimedia.</p>
    <button class="ghost" id="beeptest">Test dźwięku</button>
    <p class="meta">Blokada wygaszania: ${'wakeLock' in navigator?'dostępna w tej przeglądarce':'niedostępna w tej wersji (plik otwarty z pamięci telefonu)'}; bezpieczne połączenie: ${window.isSecureContext?'tak':'nie'}.</p></div>
    <div class="card"><h3>Eksport dla Claude</h3>
    <p class="note">Cała historia w czytelnym pliku: ciężary, plan vs wykonanie, czasy, komentarze, masa ciała, zastoje i zmiany w planie. Wyślij go w rozmowie przy przeglądzie planu.</p>
    <button class="primary" id="expclaude" style="margin-top:6px">Eksportuj historię dla Claude</button></div>
    <div class="card"><h3>Przeniesienie danych do nowej wersji</h3>
    <p class="note">1. W starej wersji: Ustawienia, „Pobierz kopię (.json)” albo „Pokaż jako tekst” i skopiuj cały tekst.<br>2. W nowej wersji: tutaj „Wczytaj kopię z pliku” albo wklej tekst i „Wczytaj kopię”.<br>Treningi zostaną dołączone bez duplikatów, więc możesz wczytać kopię nawet kilka razy.</p></div>
    <div class="card"><h3>Kopia zapasowa</h3>
    <p class="note">Dane są zapisane tylko w tym telefonie, w tej przeglądarce. Co jakiś czas zrób kopię, żeby nie stracić historii przy czyszczeniu danych przeglądarki.</p>
    <div class="row"><button class="ghost" id="exp">Pobierz kopię (.json)</button><button class="ghost" id="showexp">Kopiuj jako tekst</button></div>
    <textarea id="exptxt" readonly hidden></textarea></div>
    <div class="card"><h3>Wczytaj kopię</h3>
    <p class="note">Z pliku .json pobranego z aplikacji:</p>
    <label class="ghost filepick">Wczytaj kopię z pliku<input type="file" id="impfile" hidden></label>
    <p class="note">Albo wklej tekst kopii:</p>
    <textarea id="imp" placeholder='{"sessions":[...]}'></textarea>
    <p><button class="ghost" id="impbtn">Wczytaj kopię</button></p></div>
    <div class="card"><h3>Przerwy między seriami</h3>
    <p class="note">Ustawiają się same: 3 min na trzech pierwszych ćwiczeniach dnia, 2 min na pozostałych z planu (3 min także na rumuńskim martwym ciągu), 90 s na sylwetce i ćwiczeniach dodatkowych. W superserii przerwa jest dopiero po drugim ćwiczeniu. Przyciski −30 i +30 na pasku zmieniają tylko bieżącą przerwę.</p></div>
    ${restoreCard()}`;
}

