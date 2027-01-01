// ---------- render ----------
function render(){
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===S.tab));
  $('#count').textContent=S.sessions.length?pl(S.sessions.length,TR):'';
  const v={trening:viewTrening,historia:viewHistoria,postepy:viewPostepy,kopia:viewKopia}[S.tab]||viewTrening;
  $('#view').innerHTML=GENV?viewGen():v();
  clockTick();
}

let tt;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2200)}

// ---------- timer ----------
let tEnd=0,tInt=null;
function startTimer(sec){tEnd=Date.now()+sec*1000;$('#timer').classList.add('on');$('#timer').classList.remove('end');clearInterval(tInt);tInt=setInterval(tick,250);tick()}
function tick(){
  const left=Math.round((tEnd-Date.now())/1000), el=$('#tval'), a=Math.abs(left);
  el.innerHTML=(left<0?'+':'')+Math.floor(a/60)+':'+String(a%60).padStart(2,'0')+'<small>'+(left<0?'czas na serię':'przerwa')+'</small>';
  if(left<=0&&!$('#timer').classList.contains('end')){$('#timer').classList.add('end');try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}}
}
function stopTimer(){clearInterval(tInt);$('#timer').classList.remove('on','end')}
$('#tminus').onclick=()=>{tEnd-=30000;$('#timer').classList.remove('end');tick()};
$('#tplus').onclick=()=>{tEnd+=30000;$('#timer').classList.remove('end');tick()};
setInterval(()=>{const el=document.getElementById('elapsed'),st=S.starts[dkey()];if(el&&st)el.textContent=fdur((Date.now()-st)/1000)},15000);
$('#tstop').onclick=stopTimer;

// ---------- zdarzenia ----------
let armed=null;
function twoTap(id,btn,label){ if(armed===id)return true; armed=id; const old=btn.textContent; btn.textContent=label; btn.classList.add('warn'); setTimeout(()=>{if(armed===id){armed=null;btn.textContent=old;btn.classList.remove('warn')}},3000); return false }

document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;GENV=null;S.tab=b.dataset.tab;save();render();window.scrollTo(0,0)});

$('#view').addEventListener('input',e=>{
  if(e.target.id==='profile'){S.profile=e.target.value;save();ghMark(20000);return}
  const cta=e.target.closest('textarea[data-cue]');
  if(cta){S.cues=S.cues||{};const n=cta.dataset.cue,v=cta.value;if(v.trim())S.cues[n]=v;else if(PLANCUES[n])S.cues[n]='';else delete S.cues[n];save();return}
  if(e.target.id==='cmin'||e.target.id==='cnote'){S.cdraft=S.cdraft||{};S.cdraft[e.target.id==='cmin'?'min':'note']=e.target.value;save();return}
  const ta=e.target.closest('textarea[data-note]');
  if(ta){const n=notes(),k=ta.dataset.note;n[k]=Object.assign(n[k]||{tags:[]},{txt:ta.value});delete n[k].pain;save();return}
  const pin=e.target.closest('.part input');
  if(pin){const row=pin.closest('.part'),d=draft(),ei=row.dataset.ex,si=+row.dataset.set,pi=+row.dataset.part;
    const r=((d[ei]=d[ei]||[])[si]=d[ei][si]||{});(r.parts=r.parts||[])[pi]=Object.assign(r.parts[pi]||{},{[pin.dataset.k]:pin.value});save();return}
  const inp=e.target.closest('.set input'); if(!inp)return;
  const row=inp.closest('.set'), ei=row.dataset.ex, si=+row.dataset.set, d=draft();
  (d[ei]=d[ei]||[])[si]=Object.assign(d[ei][si]||{},{[inp.dataset.k]:inp.value}); save();
});
$('#view').addEventListener('change',e=>{if(e.target.id==='prog'){S.prog=e.target.value;save();render()}
  if(e.target.id==='plansel'&&PLANS[e.target.value])switchPlan(e.target.value)});
// zmiana bloku: nowy plan od tygodnia 1, a do robionego wcześniej wracasz za ostatnim zapisanym treningiem
function planLastUse(){const o={};S.sessions.forEach(s=>{const t=Date.parse(s.date);if(t>(o[s.plan]||0))o[s.plan]=t});return o}
function switchPlan(k){const P=PLANS[k],last=[...S.sessions].reverse().find(s=>s.plan===k);
  if(k!==S.plan&&!BUILTIN_IDS.includes(S.plan))S.prevPlan=S.plan;S.plan=k;
  if(last){let w=last.week||1,d=(last.day||0)+1;if(d>=P.days.length){d=0;w++;if(w>(P.weeks||4)){w=1;S.cycles[k]=(last.cycle||S.cycles[k]||1)+1}}S.week=w;S.day=d}
  else{S.week=1;S.day=0}
  save();render();toast('Blok: '+P.name+', tydzień '+S.week+', trening '+(P.dayPrefix||'')+P.days[S.day].name)}

$('#view').addEventListener('click',async e=>{
  const t=e.target.closest('button'); if(!t)return;
  if(t.dataset.plan&&PLANS[t.dataset.plan])return switchPlan(t.dataset.plan);
  if(t.dataset.oldcopy){const o=oldData();if(!o)return toast('Nie znaleziono danych starej aplikacji');
    // ten sam blok w obu aplikacjach, a w starej jest nowszy trening: przejmij też tydzień i dzień
    const nw=x=>Math.max(0,...x.sessions.map(q=>Date.parse(q.date)||0)),move=S.sessions.length&&o.plan===S.plan&&nw(o)>nw(S);
    importData(o,true);if(move&&PLANS[S.plan].days[o.day]){S.week=o.week||1;S.day=o.day||0;S.cycles=Object.assign({},S.cycles,{[S.plan]:(o.cycles||{})[S.plan]||S.cycles[S.plan]||1});save();render()}return}
  if(t.dataset.genpain){const [n,v]=t.dataset.genpain.split('|');GPAIN[n]=v;const y=window.scrollY;genOpen(true);window.scrollTo(0,y);return}
  if(t.dataset.gen){return genOpen()}
  if(t.dataset.gendrop){GENV=null;render();return toast('Plan odrzucony')}
  if(t.dataset.goalpm&&GENV){const [n,sg]=t.dataset.goalpm.split('|'),gl=GENV.macro.goals[n];if(gl)gl.goal=Math.max(gl.base,gl.goal+(sg==='+'?2.5:-2.5));return render()}
  if((t.dataset.genok||t.dataset.gensave)&&GENV){const p=GENV.plan,go=!!t.dataset.genok,M=GENV.macro;S.userPlans=S.userPlans||{};S.userPlans[p.id]=p;
    if(M){S.macros=S.macros||[];
      if(M.idx===0){const last=S.macros[S.macros.length-1];if(last&&!last.plans.some(id=>S.sessions.some(x=>x.plan===id)))S.macros.pop();
        const n=(S.macros.length?S.macros[S.macros.length-1].n:0)+1;S.macros.push({id:'c'+n,n,mr:1,created:new Date().toISOString(),plans:[p.id],goals:M.goals});p.gen.macro.id='c'+n}
      else{const m=S.macros.find(x=>x.id===M.id);if(m){m.plans=m.plans.slice(0,M.idx);m.plans[M.idx]=p.id;m.goals=M.goals}}}
    if(go&&S.plan!==p.id&&!BUILTIN_IDS.includes(S.plan))S.prevPlan=S.plan;
    installAll();if(go){endVariants(S.plan);startReturns(p);Object.assign(S,{plan:p.id,week:1,day:0,tab:'trening'})}GENV=null;save();render();window.scrollTo(0,0);ghMark();
    return toast(go?'Zaczynasz: '+p.name:'Zapisano: '+p.name+'. Wybierzesz go w Treningu.')}
  if(t.dataset.genstart&&PLANS[t.dataset.genstart]){endVariants(S.plan);startReturns(S.userPlans[t.dataset.genstart]);if(!BUILTIN_IDS.includes(S.plan))S.prevPlan=S.plan;Object.assign(S,{plan:t.dataset.genstart,week:1,day:0});save();render();window.scrollTo(0,0);return toast('Zaczynasz: '+PLANS[S.plan].name)}
  if(t.dataset.week){S.week=+t.dataset.week;save();return render()}
  if(t.dataset.day){S.day=+t.dataset.day;save();return render()}
  if(t.hasAttribute('data-ok')){
    const row=t.closest('.set'), ei=row.dataset.ex, si=+row.dataset.set, d=draft();
    const it=dayEx().find(x=>x.key===ei); if(!it)return;
    const ex=it.ex, s=setsFor(ex)[si];
    const cur=Object.assign({},(d[ei]||[])[si]);
    const wIn=row.querySelector('[data-k="w"]')||{placeholder:'0',value:''}, rIn=row.querySelector('[data-k="r"]');
    if(!cur.done){
      // poprzednia seria zrobiona zgodnie z podpowiedzią: bierzemy podpowiedź tej serii, a nie kopię poprzedniego ciężaru
      const pi=row.parentElement.querySelector(`.set[data-set="${si-1}"] [data-k="w"]`), asHint=!!(pi&&pi.placeholder!=='0'&&num(pi.placeholder)===num(((d[ei]||[])[si-1]||{}).w));
      if(!cur.w){const pr=(d[ei]||[]).slice(0,si).reverse().find(x=>x&&x.w);if(pr&&(wIn.placeholder==='0'||si>0&&setsFor(ex)[si-1].top!==true&&ex[3]!=='rampa'&&!asHint))cur.w=pr.w;else if(wIn.placeholder!=='0')cur.w=wIn.placeholder;}
      if(!cur.r&&s.t!=='max')cur.r=/^\d+$/.test(rIn.placeholder)?rIn.placeholder:String(s.t);
      if(!cur.r){rIn.focus();return toast('Wpisz liczbę powtórzeń')}
      cur.done=true; cur.t=Date.now(); markStart();
      if(it.ss&&it.first){stopTimer();toast('Od razu: '+it.partner)} else startTimer(it.rest);
    } else {cur.done=false; delete cur.t;}
    (d[ei]=d[ei]||[])[si]=cur; save(); wIn.value=cur.w??''; rIn.value=cur.r??''; row.classList.toggle('done',!!cur.done);
    if(si===setsFor(ex).length-1||s.top){const q=[...document.querySelectorAll('[data-rirq]')].find(x=>x.dataset.rirq===ei);if(q)q.hidden=!cur.done}
    return;
  }
  if(t.dataset.rir){const a=t.dataset.rir.split('|'),v=+a.pop(),si=+a.pop(),ei=a.join('|'),d=draft(),rows=(d[ei]=d[ei]||[]),cur=rows[si]=Object.assign({},rows[si]);
    if(cur.rir===v)delete cur.rir;else cur.rir=v;save();
    t.parentElement.querySelectorAll('[data-rir]').forEach(b=>b.setAttribute('aria-pressed',String(cur.rir!=null&&b===t)));
    return;
  }
  if(t.id==='finish'||t.dataset.finishnow){
    const P=PLANS[S.plan], D=P.days[S.day], d=draft();
    const ex=dayEx().map(({key,ex:x,orig})=>{const tops=setsFor(x);return{name:x[0],from:orig||undefined,sets:(d[key]||[]).map((r,si)=>r&&r.done?{w:num(r.w),r:num(r.r),top:tops[si]&&tops[si].top||undefined,t:r.t||undefined,rir:r.rir!=null?r.rir:undefined,parts:(r.parts||[]).filter(p=>num(p.r)).map(p=>({w:num(p.w)??num(r.w),r:num(p.r)})).filter((p,_,a)=>a.length)||undefined}:null).filter(Boolean),note:(()=>{const n=notes()[key];return n&&((n.tags&&n.tags.length)||n.txt)?{tags:n.tags||[],txt:(n.txt||'').trim(),...(n.pain!=null?{pain:n.pain}:{})}:undefined})()}}).filter(x=>x.sets.length||x.note);
    if(!ex.length) return toast('Odhacz ✓ przynajmniej jedną serię albo dodaj komentarz');
    if(!twoTap('finish',t,'Dotknij ponownie, aby zapisać'))return;
    armed=null;
    const now=Date.now(), st=S.starts[dkey()], date=new Date(now).toISOString();
    const order=exTimes(ex, S.wEnds[dkey()]||st)||null, planOrder=dayEx().map(x=>x.ex[0]); delete S.wEnds[dkey()];
    const dur=st&&now-st<5*3600e3?Math.round((now-st)/1000):null;
    S.sessions.push({date,plan:S.plan,week:S.week,day:S.day,label:`${P.name}, cykl ${S.cycles[S.plan]||1}, tydz. ${S.week}, trening ${D.name}`,cycle:S.cycles[S.plan]||1,ex,order,planOrder,start:st||null,dur,early:(ex.find(e=>e.note&&e.note.tags.includes('koniec'))||{}).name});
    {const sw=S.swaps[pkey()];if(sw)Object.keys(sw).forEach(i=>{if(sw[i].once)delete sw[i]})}
    delete S.drafts[dkey()]; S.starts={}; delete S.notes[dkey()]; noteOpen=null;
    S.post={plan:S.plan,day:S.day,sid:date,start:st||null};
    const prs=findPRs(ex,S.sessions.length-1); if(prs.length)S.sessions[S.sessions.length-1].prs=prs;
    const goalUp=macroCheck();
    const stalls=ex.map(x=>x.name).filter(n=>stallOn(n));
    if(S.day<P.days.length-1)S.day++; else {S.day=0; if(S.week<(P.weeks||4))S.week++; else {S.week=1; S.cycles[S.plan]=(S.cycles[S.plan]||1)+1;}}
    stopTimer(); save(); render(); window.scrollTo(0,0); ghMark(1500);
    if(window.__upd)setTimeout(()=>location.reload(),3000);
    toast((goalUp.length?'Cel cyklu: '+goalUp.join('; ')+'. ':'')+(prs.length?'Rekord! '+prs.map(prText).join('; ')+'. ':'')+(stalls.length?'Brak progresu: '+stalls.join(', ')+'. Propozycja pojawi się przy tym ćwiczeniu.':prs.length?'':'Trening zapisany'));
    return;
  }
  if(t.dataset.rt){
    e.preventDefault();
    const a=t.dataset.rt;
    if(a==='start'){audioInit();keepAwake(true);
      if(t.dataset.id==='w|'+S.plan+'|'+S.day)markStart();
      if(S.post&&t.dataset.id==='s|'+S.post.plan+'|'+S.post.day){S.post.running=true;save()}
      rt={id:t.dataset.id};clearInterval(rtInt);rtInt=setInterval(rtTick,250);return rtGo(0)}
    if(a==='skip'){S.post=null;save();clockTick();return render()}
    if(!rt)return;
    if(a==='pause'){if(rt.paused){rt.end=Date.now()+rt.left;rt.paused=false}else{rt.left=rt.end-Date.now();rt.paused=true}return render()}
    if(a==='next')return rtGo(rt.i+1);
    if(a==='stop'||a==='close'){endPost();keepAwake(false);rt=null;clearInterval(rtInt);save();clockTick();return render()}
  }
  if(t.dataset.ctype){S.cdraft.type=t.dataset.ctype;save();return render()}
  if(t.dataset.cfeel){S.cdraft.feel=S.cdraft.feel===t.dataset.cfeel?'':t.dataset.cfeel;save();return render()}
  if(t.dataset.cnose){S.cdraft.nose=!S.cdraft.nose;save();return render()}
  if(t.id==='csave'){const c=S.cdraft||{},m=num(c.min);if(!m||m<1||m>600){$('#cmin').focus();return toast('Wpisz czas kardio w minutach')}
    (S.cardio=S.cardio||[]).push({d:new Date().toISOString(),type:c.type||CTYPES[0],min:Math.round(m),feel:c.feel||'',nose:!!c.nose,note:(c.note||'').trim()});
    S.cdraft={type:c.type,feel:'',nose:true,min:'',note:''};save();render();ghMark();return toast('Zapisano kardio')}
  if(t.dataset.cdel!=null){if(!twoTap('cdel'+t.dataset.cdel,t,'Na pewno? Dotknij ponownie'))return;armed=null;const [gone]=S.cardio.splice(+t.dataset.cdel,1);if(gone)markDel('c:'+gone.d);save();render();ghMark();return toast('Usunięto')}
  if(t.dataset.goal){S.goal=t.dataset.goal;rebuildSyl();save();render();ghMark();return toast('Cel: '+GOAL().name)}
  if(t.id==='waistsave'){const v=num($('#waistin').value);if(!v||v<50||v>200)return toast('Wpisz obwód w pasie w cm');(S.waist=S.waist||[]).push({d:new Date().toISOString(),cm:v});save();render();ghMark();return toast('Zapisano obwód w pasie')}
  if(t.id==='planbtn'){return loadPlan($('#planimp').value)}
  if(t.id==='planexp'){const p=PLANSRC[S.plan];return saveFile('plan-'+p.id+'.json',JSON.stringify(p,null,1),'application/json')}
  if(t.dataset.plandel){if(!twoTap('pdel'+t.dataset.plandel,t,'Usunąć plan? Dotknij ponownie'))return;armed=null;delete S.userPlans[t.dataset.plandel];markDel('p:'+t.dataset.plandel);installAll();save();render();ghMark();return toast('Plan usunięty. Historia zostaje.')}
  if(t.id==='bwsave'){const v=num($('#bwin').value);if(!v||v<30||v>250)return toast('Wpisz masę ciała w kg');S.bw.push({d:new Date().toISOString(),kg:v});save();render();ghMark();return toast('Zapisano masę ciała')}
  if(t.dataset.noteopen){noteOpen=t.dataset.noteopen;return render()}
  if(t.dataset.tag){const i=t.dataset.tag.lastIndexOf('|'),k=t.dataset.tag.slice(0,i),id=t.dataset.tag.slice(i+1),n=notes();
    n[k]=n[k]||{tags:[],txt:''};const tg=n[k].tags;n[k].tags=tg.includes(id)?tg.filter(x=>x!==id):[...tg,id];save();return render()}
  if(t.dataset.notepain){const i=t.dataset.notepain.lastIndexOf('|'),k=t.dataset.notepain.slice(0,i),y=t.dataset.notepain.slice(i+1)==='1',n=notes()[k];if(n){n.pain=y;if(y&&!n.tags.includes('bol'))n.tags=[...n.tags,'bol']}save();return render()}
  if(t.dataset.noteclear){delete notes()[t.dataset.noteclear];noteOpen=null;save();return render()}
  if(t.dataset.addpart){const i=t.dataset.addpart.lastIndexOf('|'),ei=t.dataset.addpart.slice(0,i),si=+t.dataset.addpart.slice(i+1),d=draft();
    const r=((d[ei]=d[ei]||[])[si]=d[ei][si]||{});(r.parts=r.parts||[]).push({});save();render();
    const el=document.querySelector(`.part[data-ex="${window.CSS&&CSS.escape?CSS.escape(ei):ei}"][data-set="${si}"][data-part="${r.parts.length-1}"] input`);if(el)el.focus();return}
  if(t.dataset.rmpart){const a=t.dataset.rmpart.split('|'),pi=+a.pop(),si=+a.pop(),ei=a.join('|'),r=(draft()[ei]||[])[si];if(r&&r.parts)r.parts.splice(pi,1);save();return render()}
  if(t.dataset.cueopen){cueOpen=t.dataset.cueopen;render();const el=document.querySelector(`textarea[data-cue="${window.CSS&&CSS.escape?CSS.escape(cueOpen):cueOpen}"]`);if(el)el.focus();return}
  if(t.dataset.cueclose){cueOpen=null;ghMark();return render()}
  if(t.id==='ghsave'){return ghConnect($('#ghrepo').value.trim(),$('#ghtok').value.trim())}
  if(t.id==='ghsync'){return ghSync(true)}
  if(t.id==='ghrest'){return ghRestore()}
  if(t.id==='ghplans'){return ghPlans(true)}
  if(t.id==='ghoff'){if(!twoTap('ghoff',t,'Odłączyć? Dotknij ponownie'))return;armed=null;try{localStorage.removeItem(GHK)}catch(e){}render();return toast('Odłączono. Kopie na GitHubie zostają.')}
  if(t.id==='swupd'){save();try{if(window.__swr)await window.__swr.update()}catch(e){}toast('Sprawdzam nową wersję…');setTimeout(()=>location.reload(),1500);return}
  if(t.id==='barsave'){const b=num($('#barin').value),pl=String($('#platesin').value).split(/[;\s]+/).map(x=>num(x)).filter(x=>x>0);
    if(!b||b<5||b>40)return toast('Wpisz wagę gryfu w kg');if(!pl.length)return toast('Wpisz talerze, np. 25 20 10 5 2,5');
    S.bar=b;S.plates=pl.map(fmt).join(' ');save();render();ghMark();return toast('Zapisano gryf i talerze')}
  if(t.id==='beeptest'){audioInit();beep(1);setTimeout(()=>beep(3),700);return toast('Powinny być 1 + 3 piknięcia')}
  if(t.dataset.animpause||t.dataset.animrestart||t.dataset.animfull)return animCtl(t);
  if(t.dataset.v3dopen)return v3dOpen(t.dataset.v3dopen);
  if(t.dataset.cmpopen)return cmpOpen(t.dataset.cmpopen);
  if(t.dataset.animmode){S.animMode=t.dataset.animmode;save();return render()}
  if(t.dataset.animvar){const [n,k]=t.dataset.animvar.split('|');S.animv=Object.assign(S.animv||{},{[n]:k});save();return render()}
  if(t.dataset.info){const k=t.dataset.info;infoOpen.has(k)?infoOpen.delete(k):infoOpen.add(k);return render()}
  if(t.dataset.mv){const k=t.dataset.mv;mvOpen.has(k)?mvOpen.delete(k):mvOpen.add(k);return render()}
  if(t.dataset.startnow){markStart();return toast('Zegar treningu włączony')}
  if(t.dataset.swapopen){swapOpen=+t.dataset.swapopen;return render()}
  if(t.dataset.swapx){swapOpen=null;return render()}
  if(t.dataset.swap){
    const [i,n,once]=t.dataset.swap.split('|'), pk=pkey();
    (S.swaps[pk]=S.swaps[pk]||{})[i]=once?{name:n,since:Date.now(),once:true,dk:dkey()}:{name:n,since:Date.now()};
    swapOpen=null; save(); render(); return toast(once?'Tylko na dziś: '+n:'Zamieniono na stałe: '+n);
  }
  if(t.dataset.vswap){
    const [i,n,base]=t.dataset.vswap.split('|'), pk=pkey();
    (S.swaps[pk]=S.swaps[pk]||{})[i]={name:n,since:Date.now(),v:base};
    save(); render(); ghMark(); return toast('Wariant na '+VWEEKS+' tygodnie: '+n);
  }
  if(t.dataset.unswap){
    const pk=pkey(), i=t.dataset.unswap, sw=S.swaps[pk]&&S.swaps[pk][i];
    // po powrocie z wariantu zastój liczony od nowa
    if(sw&&sw.v){const b=sw.v;S.weak[b]={from:metricHist(b).length}}
    if(S.swaps[pk])delete S.swaps[pk][i];
    save(); render(); return toast('Wrócono do ćwiczenia z planu');
  }
  if(t.dataset.sylrm){const pk=pkey();S.sylOff[pk]=[...(S.sylOff[pk]||[]),t.dataset.sylrm];S.longOk[pk]=t.dataset.ref;save();render();return toast('Usunięto z tego dnia. Przywrócisz w Ustawieniach.')}
  if(t.dataset.short){const pk=pkey();S.shortRest[pk]=true;S.longOk[pk]=t.dataset.ref;save();render();return toast('Przerwy na pomocniczych: 90 s')}
  if(t.dataset.longok){S.longOk[pkey()]=t.dataset.longok;save();return render()}
  if(t.dataset.restore){const [k,v]=t.dataset.restore.split('|');if(v==='__short')delete S.shortRest[k];else S.sylOff[k]=(S.sylOff[k]||[]).filter(x=>x!==v);save();render();return toast('Przywrócono')}
  if(t.dataset.syl){S.syl=!(S.syl!==false);save();render();return toast(S.syl?'Sekcja Sylwetka włączona':'Sekcja Sylwetka wyłączona')}
  if(t.dataset.stick){
    const [name,pt]=t.dataset.stick.split('|'), st=stallInfo(name); if(!st)return;
    const {from:fr,rst}=S.weak[name]||{}; S.weak[name]=Object.assign(pt==='reset'?{n:st.n}:{n:st.n,pt},fr?{from:fr}:{},rst?{rst}:{}); save(); return render();
  }
  // odbudowa po zastoju: go = odejmij ciężar (zastój liczony od nowa), skip = już było, pokaż wariant, undo = cofnij
  if(t.dataset.rst){const [n,a]=t.dataset.rst.split('|'),w=S.weak[n]||{};
    if(a==='undo')S.weak[n]=w.rst&&w.rst.pf?{from:w.rst.pf}:{};
    else if(a==='skip')S.weak[n]=Object.assign({},w,{rst:{t:Date.now(),skip:true}});
    else S.weak[n]={from:metricHist(n).length,rst:{t:Date.now(),pf:w.from||0}};
    save();render();ghMark();return toast(a==='go'?'Ciężary w polach kg są niższe o ok. '+RSTT(n):a==='undo'?'Cofnięto':'Wskaż miejsce, w którym jest najtrudniej')}
  if(t.dataset.dismiss){const st=stallInfo(t.dataset.dismiss);S.weak[t.dataset.dismiss]=Object.assign(S.weak[t.dataset.dismiss]||{},{dismissed:st?st.n:0});save();return render()}
  if(t.dataset.addx){
    const k=pkey(); S.extras[k]=(S.extras[k]||[]).filter(x=>x.for!==t.dataset.for);
    S.extras[k].push({name:t.dataset.addx,for:t.dataset.for}); save(); render(); return toast('Dodano na koniec treningu');
  }
  if(t.dataset.rmx){
    const k=pkey(); S.extras[k]=(S.extras[k]||[]).filter(x=>x.name!==t.dataset.rmx);
    delete draft()['x:'+t.dataset.rmx]; save(); render(); return toast('Usunięto z treningu');
  }
  if(t.dataset.del!=null){ if(!twoTap('del'+t.dataset.del,t,'Na pewno? Dotknij ponownie'))return; armed=null; const [gone]=S.sessions.splice(+t.dataset.del,1); if(gone)markDel(gone.date); save(); render(); ghMark(); return toast('Trening usunięty') }
  if(t.id==='showexp'){const a=$('#exptxt');a.hidden=false;a.value=JSON.stringify((()=>{const o={app:'dziennik-silowy-2',v:3};KEEP.forEach(k=>o[k]=S[k]);return o})());a.focus();a.select();
    let ok=false;try{ok=document.execCommand('copy')}catch(e){}
    if(!ok&&navigator.clipboard){try{await navigator.clipboard.writeText(a.value);ok=true}catch(e){}}
    return toast(ok?'Skopiowano. Wklej w nowej wersji w „Wczytaj kopię”.':'Zaznacz i skopiuj tekst poniżej')}
  if(t.id==='exp'){
    const o={app:'dziennik-silowy-2',v:3};KEEP.forEach(k=>o[k]=S[k]);
    return saveFile('dziennik-silowy-2-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(o),'application/json');
  }
  if(t.id==='expclaude'){
    return saveFile('dziennik-dla-claude-'+new Date().toISOString().slice(0,10)+'.md',mdExport(),'text/markdown');
  }
  if(t.id==='impbtn'){
    let o; try{o=JSON.parse($('#imp').value.trim())}catch(err){return toast('To nie jest poprawny tekst kopii')}
    if(o&&(o.type==='dziennik-plan'||o.type==='dziennik-pakiet'))return loadPlan($('#imp').value);
    if(!o||!Array.isArray(o.sessions))return toast('W tekście brakuje listy treningów');
    if(!twoTap('imp',t,'Połączyć z historią? Dotknij ponownie'))return; armed=null;
    return importData(o);
  }
});
// rozpoznaje rodzaj pliku: plan/pakiet → loadPlan, kopia → importData
function importAny(txt,confirmed){
  let o;try{o=JSON.parse(String(txt).trim())}catch(e){return toast('To nie jest plik z aplikacji (zły format)')}
  if(o&&(o.type==='dziennik-plan'||o.type==='dziennik-pakiet'))return loadPlan(txt);
  if(o&&Array.isArray(o.sessions))return importData(o);
  toast('Nie rozpoznano pliku. Wczytaj kopię zapasową albo plik planu z aplikacji.');
}
// teksty z pliku, linku i kopii trafiają do HTML: usuwamy znaki, z których można złożyć znacznik. Pola pisane przez użytkownika są zabezpieczane przy wyświetlaniu.
const RAWTXT=new Set(['txt','note','profile']);
function clean(v,k){
  if(typeof v==='string')return RAWTXT.has(k)?v:v.replace(/</g,'‹').replace(/>/g,'›').replace(/"/g,'”');
  if(Array.isArray(v))return v.map(x=>clean(x));
  // surowe zostają tylko same pola tekstowe (oraz wartości wskazówek), a nie wszystko, co leży pod nimi
  if(v&&typeof v==='object'){const o={};Object.keys(v).forEach(q=>{if(q!=='__proto__')o[clean(q)]=k==='cues'&&typeof v[q]==='string'?v[q]:clean(v[q],q)});return o}
  return v}
// trening z pliku, linku albo chmury: poprawiony zapis albo null, gdy brakuje podstaw
function fixSession(x){
  const isO=v=>v&&typeof v==='object'&&!Array.isArray(v), nn=v=>v==null||v===''?null:num(v);
  if(!isO(x)||typeof x.date!=='string'||isNaN(Date.parse(x.date))||!Array.isArray(x.ex)||typeof x.plan!=='string')return null;
  if(!x.ex.every(e=>isO(e)&&typeof e.name==='string'&&e.name&&Array.isArray(e.sets)&&e.sets.every(isO)))return null;
  const set=z=>{const o=Object.assign({},z,{w:nn(z.w),r:nn(z.r)});if(z.rir!=null)o.rir=nn(z.rir)??undefined;if(z.parts!=null)o.parts=Array.isArray(z.parts)?z.parts.filter(isO).map(p=>({w:nn(p.w),r:nn(p.r)})):undefined;return o};
  const ids=TAGS.map(t=>t[0]);
  return Object.assign({},x,{week:nn(x.week)||1,day:nn(x.day)||0,label:String(x.label||''),ex:x.ex.map(e=>{const o=Object.assign({},e,{sets:e.sets.map(set)});
    if(e.note!=null){if(isO(e.note)){o.note={tags:(Array.isArray(e.note.tags)?e.note.tags:[]).filter(t=>ids.includes(t)),txt:String(e.note.txt||'')};if(typeof e.note.pain==='boolean')o.note.pain=e.note.pain}else delete o.note}return o})});
}
// ---------- usunięcia ----------
// Znacznik usunięcia i znacznik przywrócenia mają datę; wygrywa późniejszy. Dzięki temu usunięcie przechodzi na drugi telefon, a ręczne przywrócenie nie znika.
// Klucze: data treningu, 'c:'+data kardio, 'p:'+id planu.
const isDel=k=>((S.deleted||{})[k]||0)>((S.restored||{})[k]||0);
const markDel=k=>{(S.deleted=S.deleted||{})[k]=Math.max(Date.now(),((S.restored||{})[k]||0)+1)};
const markBack=k=>{if((S.deleted||{})[k])(S.restored=S.restored||{})[k]=Math.max(Date.now(),S.deleted[k]+1)};
function mergeDel(o){let ch=false;
  ['deleted','restored'].forEach(f=>{const A=S[f]=S[f]||{};Object.entries(o&&o[f]&&typeof o[f]==='object'?o[f]:{}).forEach(([k,t])=>{if(Number.isFinite(t)&&t>(A[k]||0)){A[k]=t;ch=true}})});
  const n=S.sessions.length+(S.cardio||[]).length;S.sessions=S.sessions.filter(x=>!isDel(x.date));S.cardio=(S.cardio||[]).filter(x=>!isDel('c:'+x.d));
  Object.keys(S.userPlans||{}).forEach(id=>{if(isDel('p:'+id)&&id!==S.plan&&!S.sessions.some(s=>s.plan===id)){delete S.userPlans[id];ch=true}});
  return ch||n!==S.sessions.length+S.cardio.length}
// auto: scalanie w tle albo ze starej aplikacji; pomija to, co tu usunąłeś. Ręczne wczytanie kopii przywraca też usunięte.
function importData(o,auto){
    o=clean(o);
    if(auto)mergeDel(o);
    const wasEmpty=!S.sessions.length, gone=k=>auto&&isDel(k);let bad=0;
    const have=new Set(S.sessions.map(x=>x.date)); let added=0;
    o.sessions.forEach(x0=>{const x=fixSession(x0);if(!x){bad++;return}if(!have.has(x.date)&&!gone(x.date)){S.sessions.push(x);have.add(x.date);markBack(x.date);added++}});
    if(wasEmpty)['bar','plates','syl','acts'].forEach(k=>{if(o[k]!==undefined)S[k]=o[k]});
    S.sessions.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
    if(Array.isArray(o.bw)){const hb=new Set(S.bw.map(x=>x.d));o.bw.forEach(x=>{if(!hb.has(x.d))S.bw.push(x)});S.bw.sort((a,b)=>Date.parse(a.d)-Date.parse(b.d))}
    ['weak','extras','swaps','sylOff','shortRest','cycles','userPlans','cues'].forEach(k=>{if(o[k]&&typeof o[k]==='object'){S[k]=S[k]||{};Object.keys(o[k]).forEach(x=>{if(S[k][x]===undefined&&!(k==='userPlans'&&gone('p:'+x))){S[k][x]=o[k][x];if(k==='userPlans')markBack('p:'+x)}})}});
    ['cardio','waist'].forEach(k=>{if(Array.isArray(o[k])){S[k]=S[k]||[];const h=new Set(S[k].map(x=>x.d));o[k].forEach(x=>{if(x&&x.d&&!h.has(x.d)&&!(k==='cardio'&&gone('c:'+x.d))){S[k].push(x);if(k==='cardio')markBack('c:'+x.d)}});S[k].sort((a,b)=>Date.parse(a.d)-Date.parse(b.d))}});
    if(o.goal&&GOALS[o.goal])S.goal=o.goal;
    if(Array.isArray(o.macros)&&!(S.macros||[]).length)S.macros=o.macros;
    if(o.profile&&!S.profile)S.profile=o.profile;
    if(wasEmpty&&o.plan){if(PLANS[o.plan]||(o.userPlans&&o.userPlans[o.plan]))Object.assign(S,{plan:o.plan,week:o.week||1,day:o.day||0});else S.wantPos={plan:o.plan,week:o.week||1,day:o.day||0}}
    S.migs=[...new Set([...(S.migs||[]),...(o.migs||[])])];
    installAll(); migrate();
    macroFix();save(); render(); ghMark(); toast((added?'Dodano treningów: '+added:'Wszystkie treningi z kopii już są w historii')+(bad?`. Pominięto uszkodzone: ${bad}`:''));
}
$('#view').addEventListener('change',e=>{
  // po skończeniu pisania uwagi: jeśli może chodzić o ból, pokaż pytanie
  {const ta=e.target.closest&&e.target.closest('textarea[data-note]');if(ta){if(painText(ta.value))setTimeout(render,250);return}}
  if(e.target.id==='planfile'&&e.target.files[0]){const rd=new FileReader(),inp=e.target;rd.onload=()=>{importAny(rd.result);inp.value=''};rd.onerror=()=>toast('Nie udało się odczytać pliku');rd.readAsText(e.target.files[0]);return}
  if(e.target.id!=='impfile'||!e.target.files[0])return;
  const f=e.target.files[0], rd=new FileReader();
  rd.onload=()=>importAny(rd.result);
  rd.onerror=()=>toast('Nie udało się odczytać pliku');
  rd.readAsText(f);
});

