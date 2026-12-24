// ---------- plany jako dane ----------
function installPlan(p){
  PLANS[p.id]={name:p.name,sub:p.sub||'',dayPrefix:p.dayPrefix||'',weeks:p.weeks||4,light:(p.light&&p.light.weeks)||[],test:(p.test&&p.test.weeks)||[],days:p.days.map(d=>({name:d.name,ex:d.ex}))};
  ADD[p.id]=p.days.map(d=>d.add||[]);
  ROUT[p.id]=p.days.map(d=>({w:d.warmup||DEF_ROUT.w,s:d.stretch||DEF_ROUT.s}));
  PLANSRC[p.id]=p;
  Object.assign(ALT,p.alt||{});Object.assign(G,p.guide||{});Object.assign(MOVES,p.moves||{});Object.assign(PLANCUES,p.cues||{});
  Object.entries(p.patterns||{}).forEach(([k,arr])=>{if(MP[k])MX[k]=[...new Set([...(MX[k]||[]),...arr])]});
}
function rebuildSyl(){
  Object.keys(SYL).forEach(k=>delete SYL[k]);
  Object.entries(PLANSRC).forEach(([id,p])=>{const ex=p.extra||{},arr=ex[S.goal]||ex.sport||[];SYL[id]=p.days.map((_,i)=>arr[i]||[])});
}
function installAll(){
  [PLANS,ADD,ROUT,PLANSRC].forEach(o=>Object.keys(o).forEach(k=>delete o[k]));
  BUILTIN.forEach(installPlan);
  Object.values(S.userPlans||{}).forEach(p=>{try{if(!validatePlan(p).err)installPlan(p)}catch(e){}});
  rebuildSyl();
  try{macroFix()}catch(e){}
  if(!PLANS[S.plan]){S.plan=PLANS[S.prevPlan]?S.prevPlan:Object.keys(PLANS).pop();S.day=0}
  if(!PLANS[S.plan].days[S.day])S.day=0;
}
function validatePlan(o){
  const bad=m=>({err:m});
  if(!o||o.type!=='dziennik-plan')return bad('To nie jest plik planu (brak "type": "dziennik-plan").');
  if(!/^[a-z0-9_-]{1,24}$/i.test(o.id||''))return bad('Plan nie ma poprawnego identyfikatora (id).');
  if(!o.name)return bad('Plan nie ma nazwy.');
  if(!Array.isArray(o.days)||!o.days.length||o.days.length>7)return bad('Plan musi mieć od 1 do 7 dni treningowych.');
  const wk=o.weeks==null?4:o.weeks;if(!Number.isInteger(wk)||wk<1||wk>16)return bad('Liczba tygodni musi być od 1 do 16.');
  for(const [k,l] of [['light','lżejszy tydzień'],['test','tydzień testu']])if(o[k]!=null&&(typeof o[k]!=='object'||!Array.isArray(o[k].weeks)||!o[k].weeks.every(Number.isInteger)))return bad(`Błędny zapis: ${l} („${k}.weeks” musi być listą, np. [4]).`);
  const moves=Object.assign({},MOVES,o.moves||{}), names=new Set();
  const okEx=x=>Array.isArray(x)&&typeof x[0]==='string'&&Number.isInteger(x[1])&&x[1]>=1&&x[1]<=10&&(x[2]==='max'||(Number.isInteger(x[2])&&x[2]>=1&&x[2]<=50));
  for(const [i,d] of o.days.entries()){
    if(!d||!d.name||!Array.isArray(d.ex)||!d.ex.length)return bad(`Dzień ${i+1}: brak nazwy albo ćwiczeń.`);
    for(const x of [...d.ex,...(d.add||[])]){if(!okEx(x))return bad(`Dzień ${d.name}: błędny zapis ćwiczenia ${JSON.stringify(x).slice(0,60)}.`);names.add(x[0])}
    for(const r of [...(d.warmup||[]),...(d.stretch||[])])if(!Array.isArray(r)||!moves[r[0]]||!(r[1]>0))return bad(`Dzień ${d.name}: nieznany ruch rozgrzewki/rozciągania „${r&&r[0]}”.`);
  }
  for(const g of Object.values(o.extra||{})){if(!Array.isArray(g))return bad('Błędny zapis dodatków celu (extra).');for(const day of g){if(day!=null&&!Array.isArray(day))return bad('Błędny zapis dodatków celu (extra).');for(const x of day||[]){if(!okEx(x))return bad(`Dodatki celu: błędny zapis ${JSON.stringify(x).slice(0,60)}.`);names.add(x[0])}}}
  const guide=Object.assign({},G,o.guide||{});
  const ex=(o.extra||{})[S.goal]||(o.extra||{}).sport||[];
  const conf=o.days.map((d,i)=>({d:d.name,c:clashes([...d.ex,...(d.add||[]),...(ex[i]||[])].map(x=>x[0]))})).filter(x=>x.c.length);
  const seq=seqWarn(o.days.map(d=>({n:d.name,list:[...d.ex,...(d.add||[])].map(x=>x[0])})));
  return {warn:[...names].filter(n=>!guide[n]),conf,seq};
}
function loadPlan(txt,auto){
  let o;try{o=clean(JSON.parse(String(txt).trim()))}catch(e){return toast('To nie jest poprawny plik planu')}
  // pakiet: kilka planów naraz i opcjonalnie profil
  const list=o&&o.type==='dziennik-pakiet'?(o.plans||[]):[o];
  if(!list.length)return toast('Plik nie zawiera planów');
  const warn=[];
  let conf=0,seqN=0;
  for(const p of list){const v=validatePlan(p);if(v.err)return toast((p&&p.name?p.name+': ':'')+v.err);warn.push(...v.warn);conf+=v.conf.length;seqN+=v.seq.length}
  S.userPlans=S.userPlans||{};
  const isNew=list.some(p=>!S.userPlans[p.id]);
  list.forEach(p=>{S.userPlans[p.id]=p;markBack('p:'+p.id)});
  // activate: jednorazowy znacznik; ten sam znacznik nie przestawia planu drugi raz (np. po poprawce pliku w trakcie bloku)
  if(o.pos&&o.activate&&!(S.acts||[]).includes(o.activate)){S.wantPos=o.pos;S.acts=[...(S.acts||[]),o.activate]}
  if(o.type==='dziennik-pakiet'&&o.profile&&!S.profile)S.profile=o.profile;
  if(o.type==='dziennik-pakiet'&&o.pos&&(BUILTIN_IDS.includes(S.plan)||!PLANS[S.plan]))S.wantPos=o.pos;
  const first=list[list.length-1];
  if(S.plan!==first.id&&!BUILTIN_IDS.includes(S.plan))S.prevPlan=S.plan;
  installAll();
  // plan z chmury w trakcie treningu: jest na liście bloków, ale nie przełącza ekranu
  if(auto&&isNew&&(Object.values(S.drafts[dkey()]||{}).some(a=>Array.isArray(a)&&a.some(x=>x&&x.done)))){save();render();ghMark();return toast('Nowy plan z GitHuba: '+list.map(p=>p.name).join(', ')+'. Dokończ trening, a potem wybierz go z listy bloków.')}
  if(S.wantPos&&PLANS[S.wantPos.plan]){Object.assign(S,{plan:S.wantPos.plan,week:S.wantPos.week||1,day:S.wantPos.day||0});delete S.wantPos}
  else if(isNew||(!auto&&!S.sessions.some(x=>x.plan===S.plan))||BUILTIN_IDS.includes(S.plan)){S.plan=first.id;S.day=0;S.week=1}
  if(!auto||isNew)S.tab='trening'; save(); render(); if(!auto||isNew)window.scrollTo(0,0); ghMark();
  if(auto&&!isNew)return;
  toast((auto?'Nowy plan z GitHuba: ':'Wczytano: ')+list.map(p=>p.name).join(', ')+(conf?`. Dni z dwoma ćwiczeniami na tę samą partię: ${conf} (szczegóły w Analizie)`:'')+(seqN?'. Martwy ciąg lub skłony w dwóch treningach z rzędu (szczegóły w Analizie)':'')+(()=>{try{const L=list.filter(p=>PLANS[p.id]).flatMap(p=>planEst(p.id).filter(x=>x.t>7200).map(x=>`${p.name} ${x.n} ok. ${fdur(x.t)}`));return L.length?'. Ponad 2 h: '+L.join(', '):''}catch(e){return ''}})()+(warn.length?'. Brak opisu dla: '+[...new Set(warn)].join(', '):''));
}
function migrate(){
  S.migs=S.migs||[];
  if(!S.sessions.length||S.migs.includes('m1026'))return;
  // jednorazowa migracja danych z wersji 2026-10-26
  const sw=(S.swaps['p12-0']=S.swaps['p12-0']||{}); if(!sw['0'])sw['0']={name:'Przysiad',since:Date.now()};
  if(S.extras['p12-2'])S.extras['p12-2']=S.extras['p12-2'].filter(x=>x.name!=='Wyciskanie na skosie dodatnim');
  S.migs.push('m1026'); save();
}
function reloadState(){S=load();installAll();render()}

