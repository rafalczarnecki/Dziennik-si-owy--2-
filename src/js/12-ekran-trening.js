// ---------- widok: trening ----------
function viewTrening(){
  const P=PLANS[S.plan], D=P.days[S.day], dr=draft();
  // blok z listy rozwijanej: bieżący, potem nowe (jeszcze nierobione), potem wg ostatniego treningu, plan startowy na końcu
  const lu=planLastUse(), ord=k=>k===S.plan?0:BUILTIN_IDS.includes(k)?3:lu[k]?2:1;
  const ids=Object.keys(PLANS).sort((a,b)=>ord(a)-ord(b)||(lu[b]||0)-(lu[a]||0));
  let h=`<div class="pick"><label class="lbl" for="plansel">Blok</label><select id="plansel" class="plansel">${ids.map(k=>{const p=PLANS[k];
    return `<option value="${esc(k)}"${k===S.plan?' selected':''}>${esc(p.name)}${p.sub?' · '+esc(p.sub):''}${k===S.plan?'':lu[k]?' · ostatnio '+fdate(lu[k]):BUILTIN_IDS.includes(k)?'':' · nowy'}</option>`}).join('')}</select></div>`;
  h+=`<div class="pick"><p class="lbl">Tydzień, cykl ${S.cycles[S.plan]||1} (po ${P.weeks||4}. tygodniu plan zaczyna się od nowa)</p><div class="row">`+Array.from({length:P.weeks||4},(_,i)=>i+1).map(w=>`<button class="chip" data-week="${w}" aria-pressed="${w===S.week}">${w}${(P.test||[]).includes(w)?" test":(P.light||[]).includes(w)?" lżejszy":""}</button>`).join('')+'</div></div>';
  h+='<div class="pick"><p class="lbl">Trening</p><div class="row">'+P.days.map((d,i)=>`<button class="chip" data-day="${i}" aria-pressed="${i===S.day}">${esc((P.dayPrefix||'')+d.name)}</button>`).join('')+'</div></div>';

  if(!S.sessions.length)h=oldCard()+h;
  h+=genBanner();
  if(S.post&&!S.post.running&&Date.now()-Date.parse(S.post.sid||0)>3*3600e3){S.post=null;save()}
  h=(S.post?routineCard('s',S.post.plan,S.post.day,true):'')+h;
  const st=S.starts[dkey()];
  h+=`<p class="est">Szacowany czas: <b>${fdur(estimate())}</b> z rozgrzewką i rozciąganiem.</p>${st?'':'<button class="ghost" data-startnow="1">Rozpocznij trening (włącz zegar)</button>'}`;
  h+=longAlert();
  {const c=dayClashes();if(c.length)h+=`<div class="stall"><p><b>Ten dzień ma dwa ćwiczenia na tę samą partię:</b> ${esc(clashText(c))}.</p><p class="meta">Zasada: najwyżej jedno ćwiczenie bezpośrednie na partię w ciągu dnia. Zamień jedno z nich („Zamień ćwiczenie”) albo usuń dodatek.</p></div>`}
  h+=routineCard('w',S.plan,S.day);
  let kind='m';
  const DX=dayEx(), WP=warmPlan(DX);
  DX.forEach(({key,ex,extra,syl,add,ss,partner,orig,since,light,test,idx:pi},idx)=>{
    const sets=setsFor(ex), rir=extra||test?null:rirFor(ex,S.week), last=lastFor(ex[0]), rt=rtOf({ex,syl,add,extra}), lo=syl?syl.lo:add?add.lo:null, rs=!test&&!light&&!!last&&ex[2]!=='max'&&rstWait(ex[0]), hint=test?testHint(ex):rs?rstHint(ex[0]):hintFor(ex,last,light,rt,lo), sug=test?testSug(ex):rs?rstSug(ex,last,rt,lo):suggest(ex,last,light,rt,lo), stl=light||test||!last?'':accStall(ex[0]);
    const rows=dr[key]||[], ei=key;
    const tgt=test?`<b>test: 1×3</b> z 1–2 powtórzeniami w zapasie, potem <b>2×5</b> ok. 10% lżej`:add?`<b>${ex[1]}×${add.lo}–${ex[2]}</b>, przerwa 2 min, ostatnie powtórzenie czyste`:extra?`<b>3×8–10</b>, na słabość w: ${esc(extra.for)}`:syl?`<b>${ex[1]}×${ex[2]==='max'?(syl.lab||'max'):syl.lo+'–'+ex[2]}</b>${ex[2]==='max'?', spokojne tempo, przerwa 60 s':light?', RIR 3':', RIR 1–2'}${ss?`, superseria z: ${esc(partner)}`:''}`:[ex[5]?`top set <b>1×${ex[5]}</b>, potem`:'', `<b>${ex[1]}×${ex[2]}</b>`, ex[3]?ex[3]:'', rir!=null?`RIR ${fmt(rir)}`:'', ss?`superseria z: ${esc(partner)}`:''].filter(Boolean).join(', ');
    const k=extra?'x':syl?'s':add?'a':'m'; let vNew=false;
    if(k!==kind){kind=k;
      if(k==='a')h+='<h2 class="sec">Uzupełnienie planu<small>Tył uda, pośladki i prostowniki grzbietu, których w tym bloku brakuje. Możesz je zrobić zaraz po przysiadzie bułgarskim.</small></h2>';
      if(k==='s')h+=`<h2 class="sec">${esc(GOAL().sec)}<small>Przerwa 90 s. W superserii robisz serię jednego ćwiczenia, od razu serię drugiego, i dopiero wtedy przerwa.${DX.replaced?` ${esc(DX.replaced)} zastąpione ćwiczeniem na słabe ogniwo.`:''}</small></h2>`;
      if(k==='x')h+='<h2 class="sec">Ćwiczenia dodatkowe<small>Dodane na słabe ogniwo. Zostają w tym treningu, dopóki ich nie usuniesz.</small></h2>';}
    h+=`<section class="ex"><h2><span class="n">${idx+1}</span>${esc(ex[0])}</h2><p class="target">${tgt}</p>`;
    h+=`<div class="infowrap">${infoBox(ex[0],key)}</div>`+cueBox(ex[0]);
    if(pi!=null){
      const base=orig||ex[0];
      if(orig){
        const days=Math.floor((Date.now()-since)/864e5);
        h+=`<p class="target">${DX[idx].once?'Tylko dziś zamiast':'Zamiast'}: <b>${esc(orig)}</b>. <button class="link" data-unswap="${pi}">Wróć do: ${esc(orig)}</button></p>`;
        const swi=(S.swaps[pkey()]||{})[pi]||{};
        if(swi.v){const wk=Math.min(VWEEKS,Math.floor(days/7)+1);
          h+=days>=VWEEKS*7?`<p class="hint up"><b>Minęły ${VWEEKS} tygodnie wariantu.</b> Wróć do: ${esc(orig)} i sprawdź, czy ciężar ruszył. <button class="link" data-unswap="${pi}">Wróć teraz</button></p>`
            :(vNew=!!vStart(ex[0],orig),`<p class="hint">Wariant na słabe ogniwo, tydzień ${wk} z ${VWEEKS}.${vStart(ex[0],orig)}</p>`)}
        else if(days>=14)h+=`<p class="hint">Zamienione ${days} dni temu. Jeśli zmęczenie minęło, wróć do ćwiczenia z planu.</p>`;
      } else if(ALT[base]){
        const lastSw=(S.sessions.slice().reverse().find(z=>z.plan===S.plan&&z.day===S.day&&z.ex.some(e=>e.from===base))||{ex:[]}).ex.find(e=>e.from===base);
        if(lastSw&&swapOpen!==pi)h+=`<p class="target">Ostatnio zamiast tego: <b>${esc(lastSw.name)}</b>. <button class="link" data-swap="${pi}|${esc(lastSw.name)}|once">Zamień dziś</button> <button class="link" data-swap="${pi}|${esc(lastSw.name)}">Zamień na stałe</button></p>`;
        if(swapOpen===pi){
          const busy=new Set([...weekItems().map(i=>i.ex[0]),...doneThisWeek()]);
          const free=ALT[base].filter(n=>!busy.has(n)), hidden=ALT[base].length-free.length, sameDay=free.filter(n=>clashesWith(n,S.plan,S.day,idx)), opts=free.filter(n=>!sameDay.includes(n));
          h+=`<div class="stall"><p>Na co zamienić <b>${esc(base)}</b>? Serie, powtórzenia i RIR zostają te same.</p>
            ${opts.length?`<p class="meta"><b>Na stałe</b>, do odwołania (zostaje na kolejne treningi):</p>
            <div class="row">${opts.map(n=>`<button class="ghost" data-swap="${pi}|${esc(n)}">${esc(n)}</button>`).join('')}</div>
            <p class="meta"><b>Tylko dziś</b> (np. zajęty sprzęt), znika po zapisaniu treningu:</p>
            <div class="row">${opts.map(n=>`<button class="ghost" data-swap="${pi}|${esc(n)}|once">${esc(n)}</button>`).join('')}</div>`:'<p>Wszystkie zamienniki są już w planie na ten tydzień albo zostały zrobione w tym tygodniu.</p>'}
            ${hidden?`<p class="meta">Pominięte, bo są w planie tygodnia lub już zrobione w tym tygodniu: ${hidden}.</p>`:''}${sameDay.length?`<p class="meta">Pominięte, bo ta partia jest już ćwiczona tego dnia: ${esc(sameDay.join(', '))}.</p>`:''}
            <button class="link" data-swapx="1">Anuluj</button></div>`;
        } else h+=`<p class="target"><button class="link" data-swapopen="${pi}">Zamień ćwiczenie</button></p>`;
      }
    }
    h+=stallBox(ex[0],pi,orig,idx);
    if(last) h+=`<p class="last"><span class="meta">Ostatnio ${fdate(last.date)}:</span> ${last.sets.map(fmtSet).join(', ')}${last.nr&&last.nr.txt?`<br><span class="meta">Twoja uwaga:</span> <i>${esc(last.nr.txt)}</i>`:''}</p>`;
    if(!vNew)h+=`<p class="hint${hint.up?' up':''}">${hint.t}</p>`;
    if(stl)h+=`<p class="hint">${stl}</p>`;
    {const wp=WP[key]||{};
     if(wp.k==='ready')h+=`<p class="warmok">Ćwiczenie nie wymaga rozgrzewki, partia gotowa do ćwiczeń (rozgrzana przy: ${esc(wp.by)}).</p>`;
     else if(wp.k==='easy')h+=`<p class="warmok">Ćwiczenie nie wymaga osobnej rozgrzewki: pierwszą serię zacznij spokojniej.</p>`;
     else if(wp.k){const s0=sug&&sug.find(x=>x&&x.w),l0=last&&last.sets.find(x=>x.w);h+=warmBox(ex[0],s0?s0.w:l0?l0.w:null,wp.k,!!test,(sug||[]).map(x=>x&&x.w))}}
    let wi=0;
    sets.forEach((s,si)=>{
      const r=rows[si]||{}, prev=last&&last.sets[si];
      const lbl=s.top?'Top':(++wi);
      if(s.t==='max'){
        h+=`<div class="set bw${r.done?' done':''}" data-ex="${ei}" data-set="${si}">
        <button class="no nob" data-addpart="${esc(ei)}|${si}" aria-label="Dodaj dokończenie serii ${lbl} po przerwie">${lbl}<small>+</small></button>
        <label class="field"><input inputmode="numeric" data-k="r" value="${r.r??''}" placeholder="${prev&&prev.r?prev.r:'0'}" aria-label="${UNIT[ex[0]]==='s'?'Sekundy':'Powtórzenia'}, seria ${lbl}"><span>${UNIT[ex[0]]==='s'?'s':'pow'}</span></label>
        <span class="maxcel${syl&&syl.lab?' long':''}">cel: <b>${esc(syl&&syl.lab||'max')}</b></span>
        <button class="ok" data-ok aria-label="Seria zrobiona">✓</button></div>`+partRows(ei,si,r,true);
        return;
      }
      h+=`<div class="set${r.done?' done':''}" data-ex="${ei}" data-set="${si}">
        <button class="no nob${s.top?' top':''}" data-addpart="${esc(ei)}|${si}" aria-label="Dodaj dokończenie serii ${lbl} po przerwie lub zmianę ciężaru">${lbl}<small>+</small></button>
        <label class="field"><input inputmode="decimal" data-k="w" value="${r.w??''}" placeholder="${sug&&sug[si]&&sug[si].w?fmt(sug[si].w):prev&&prev.w?fmt(prev.w):'0'}" class="${sug&&sug[si]&&sug[si].up?'upw':''}" aria-label="Ciężar, seria ${lbl}"><span>kg</span></label>
        <span class="x">×</span>
        <label class="field"><input inputmode="numeric" data-k="r" value="${r.r??''}" placeholder="${sug&&sug[si]&&sug[si].r||s.t}" aria-label="Powtórzenia, seria ${lbl}"><span>pow</span></label>
        <button class="ok" data-ok aria-label="Seria zrobiona">✓</button></div>`+partRows(ei,si,r,false);
      // zapas w ostatniej serii (RIR): jedno dotknięcie po ✓, poprawia podpowiedź ciężaru na następny raz
      if(test?s.top:si===sets.length-1)h+=`<div class="rirq"${r.done?'':' hidden'} data-rirq="${esc(ei)}"><span>Ile powtórzeń zostało w zapasie?</span>${[0,1,2,3].map(v=>`<button class="chip sm" data-rir="${esc(ei)}|${si}|${v}" aria-pressed="${r.rir===v}">${v===3?'3+':v}</button>`).join('')}</div>`;
    });
    h+=`<p class="meta partinfo">Przerwa albo zmiana ciężaru w trakcie serii? Dotknij numeru serii (+).</p>`;
    h+=noteBox(key);
    if(extra) h+=`<p><button class="link" data-rmx="${esc(ex[0])}">Usuń z treningu</button></p>`;
    h+='</section>';
  });
  h+=routineCard('s',S.plan,S.day);
  h+=`<button class="primary" id="finish">Zapisz trening</button>`;
  h+=cardioCard();
  return h;
}

