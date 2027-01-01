// ---------- zastój i słabe ogniwa ----------
const LIFTS={
  squat:{names:['Przysiad','Front squat'],q:'W którym momencie przysiad robi się najtrudniejszy?',pts:{
    dol:{l:'Wyjście z dołu',m:'mięśnie czworogłowe uda',ex:['Przysiad z pauzą','Front squat','Hack squat'],v:['Przysiad z pauzą','Front squat']},
    pochyl:{l:'Pochylam się do przodu',m:'górne plecy i prostowniki grzbietu',ex:['Good morning','Front squat','Wiosłowanie sztangą w opadzie'],v:['Front squat','Przysiad z pauzą']},
    kolana:{l:'Kolana uciekają do środka',m:'przywodziciele i pośladki',ex:['Przysiad bułgarski','Przywodzenie na maszynie','Hip thrust'],v:['Przysiad z pauzą']}},gen:'Przysiad z pauzą'},
  bench:{names:['Wyciskanie touch and go','Wyciskanie leżąc (WLZ)','Wyciskanie leżąc wąsko','Larsen press','Floor press'],q:'W którym momencie wyciskanie robi się najtrudniejsze?',pts:{
    klatka:{l:'Tuż nad klatką',m:'klatka piersiowa',ex:['Wyciskanie z pauzą 2 s','Larsen press','Wyciskanie hantli'],v:['Wyciskanie z pauzą 2 s','Larsen press']},
    polowa:{l:'W połowie ruchu',m:'przednie aktony barków',ex:['Spoto press','Wyciskanie na skosie dodatnim','OHP'],v:['Spoto press','Wyciskanie z pauzą 2 s']},
    wyprost:{l:'Przy wyproście',m:'triceps',ex:['Wyciskanie leżąc wąsko','Floor press','JM press'],v:['Wyciskanie leżąc wąsko','Floor press']}},gen:'Wyciskanie z pauzą 2 s'},
  dead:{names:['Martwy ciąg klasyczny'],q:'W którym momencie martwy ciąg robi się najtrudniejszy?',pts:{
    ziemia:{l:'Oderwanie od ziemi',m:'czworogłowe uda i pozycja startowa',ex:['Martwy ciąg z deficytu','Front squat','Martwy ciąg z pauzą pod kolanem'],v:['Martwy ciąg z deficytu','Martwy ciąg z pauzą pod kolanem']},
    kolano:{l:'Na wysokości kolan',m:'prostowniki grzbietu i dwugłowe uda',ex:['Martwy ciąg z pauzą pod kolanem','Rumuński martwy ciąg','Good morning'],v:['Martwy ciąg z pauzą pod kolanem']},
    zamkniecie:{l:'Przy zamknięciu',m:'pośladki i górne plecy',ex:['Martwy ciąg z bloków','Hip thrust','Wiosłowanie sztangą w opadzie'],v:['Martwy ciąg z bloków']}},gen:'Martwy ciąg z pauzą pod kolanem'}
};
// wariant zamiast głównego boju na 4 tygodnie; start = część ciężaru z głównego boju
const VWEEKS=4;
const VSTART={'Przysiad z pauzą':.88,'Front squat':.8,'Wyciskanie z pauzą 2 s':.9,'Larsen press':.88,'Spoto press':.88,'Wyciskanie leżąc wąsko':.9,'Floor press':.95,
  'Martwy ciąg z deficytu':.9,'Martwy ciąg z pauzą pod kolanem':.85,'Martwy ciąg z bloków':1.05};
const liftOf=n=>Object.values(LIFTS).find(L=>L.names.includes(n));
const TAGS=[['zle','Źle się czuję'],['koniec','Kończę trening na tym ćwiczeniu'],['powt','Za mało powtórzeń'],['ciezar','Zmieniony ciężar'],['przerwy','Dłuższe przerwy'],['bol','Ból lub dyskomfort']];
const tagName=id=>(TAGS.find(t=>t[0]===id)||[,id])[1];
// treningi oznaczone „źle się czuję” albo z bólem (znacznik lub słowa w uwadze) nie liczą się do zastoju i trendów
const badDay=e=>!!e.note&&((e.note.tags||[]).includes('zle')||isPain(e));
function notes(){return S.notes[dkey()]||(S.notes[dkey()]={})}
let noteOpen=null;
function noteBox(key){
  const n=(S.notes[dkey()]||{})[key];
  if(noteOpen!==key&&!n)return `<p><button class="link" data-noteopen="${esc(key)}">Dodaj komentarz</button></p>`;
  const tags=(n&&n.tags)||[];
  return `<div class="note-box"><div class="row tags">${TAGS.map(([id,l])=>`<button class="chip" data-tag="${esc(key)}|${id}" aria-pressed="${tags.includes(id)}">${l}</button>`).join('')}</div>
    <textarea data-note="${esc(key)}" placeholder="Np. zmiana ciężaru na 90 kg w 3. serii, bo…" aria-label="Komentarz do ćwiczenia">${esc((n&&n.txt)||'')}</textarea>
    ${n&&n.pain==null&&!tags.includes('bol')&&painText(n.txt)?`<div class="row"><span>Czy chodzi o ból w trakcie ćwiczenia?</span><button class="chip sm" data-notepain="${esc(key)}|1">Tak</button><button class="chip sm" data-notepain="${esc(key)}|0">Nie</button></div>`:''}
    ${tags.includes('koniec')?'<button class="primary" data-finishnow="1">Zapisz trening teraz</button>':''}
    <button class="link" data-noteclear="${esc(key)}">${n?'Usuń komentarz':'Zamknij'}</button></div>`;
}
function metricHistR(name){
  return S.sessions.map(s=>{const e=s.ex.find(x=>x.name===name);if(!e||badDay(e)||wasLight(s,e))return null;let b=0,br=0,vr=0;
    e.sets.forEach(x=>{if(x.w&&x.r&&x.r<=repLim(name)){const v=e1rm(x.w,x.r);vr=Math.max(vr,e1rir(x));if(v>b){b=v;br=x.r}}});
    const la=e.sets.filter(x=>!x.top&&x.rir!=null).pop();
    return b?{t:Date.parse(s.date),v:b,vr,k:!!la,rir:la?la.rir:null,r:repsThen(s,e)||br}:null}).filter(v=>v!=null);
}
const metricHist=name=>metricHistR(name).map(x=>x.v);
// Trend boju z ok. 4–12 tygodni, a nie z 3 treningów: pojedyncze treningi wahają się o 1–2%, a doświadczony rośnie wolniej niż 1% na tydzień.
// Porównujemy 3 ostatnie treningi z wcześniejszymi (3–5, do 12 tygodni wstecz), bez lżejszych tygodni, testu i gorszych dni, najwyżej jeden na dzień.
// Z wpisanym zapasem porównywalne są też bliskie zakresy (do 3 powtórzeń różnicy), bo wynik liczy się razem z zapasem. Zapas „3+” nie mówi, ile naprawdę zostało,
// więc taki trening pomijamy. Bez zapasu porównujemy tylko ten sam zakres powtórzeń.
// flat: średnia i najlepszy wynik wyżej o najwyżej 0,3%. down: średnia niżej o 2,5% albo dwa ostatnie treningi po 4,5% poniżej poprzednich. null: za mało danych.
const TRD={gap:20,rec:35,back:84,flat:.003,down:-.025,drop:.955};
function liftTrend(name){
  const byDay={},q0=x=>x.k?x.vr:x.v;metricHistR(name).slice((S.weak[name]||{}).from||0).forEach(x=>{const d=ymd(x.t);if(!byDay[d]||q0(x)>=q0(byDay[d]))byDay[d]=x});
  const all=Object.values(byDay).sort((a,b)=>a.t-b.t), L=all[all.length-1]; if(!L||L.rir>=3)return null;
  const val=q0, avg=a=>a.reduce((x,y)=>x+y,0)/a.length, ago=x=>(L.t-x.t)/864e5;
  const h=all.filter(x=>x.k===L.k&&ago(x)<=TRD.back&&(L.k?x.rir<3&&Math.abs(x.r-L.r)<=3:x.r===L.r)), rec=h.slice(-3), old=h.slice(-8,-3), two=h.slice(-2), pr=h.slice(-5,-2);
  if(rec.length<3||ago(rec[0])>TRD.rec)return null;
  const out=(k,a)=>{const ref=Math.max(...a.map(val));return {k,ref,last:val(L),weeks:Math.max(1,Math.round(ago(a.find(x=>val(x)===ref))/7)),spare:L.k?avg(rec.map(x=>x.rir)):null}};
  if(pr.length>=2&&ago(pr[0])<=49&&two.every(x=>val(x)<=TRD.drop*avg(pr.map(val))))return out('down',pr);
  if(old.length<3||avg(rec.map(x=>x.t))-avg(old.map(x=>x.t))<TRD.gap*864e5)return null;
  const ch=avg(rec.map(val))/avg(old.map(val))-1, top=Math.max(...rec.map(val))/Math.max(...old.map(val))-1;
  return out(ch<=TRD.down?'down':ch<=TRD.flat&&top<=TRD.flat?'flat':'up',old);
}
// zastój albo spadek w boju
function stallInfo(name){
  if(!liftOf(name))return null;const t=liftTrend(name);
  return t&&t.k!=='up'?{n:metricHistR(name).length,...t}:null;
}
// w lżejszym tygodniu i w bloku z testem nie proponujemy zmian w bojach
const testBlock=()=>!!((PLANS[S.plan]||{}).test||[]).length;
const stallOn=name=>!isLight(S.plan,S.week)&&!testBlock()&&!rstWait(name)&&!!stallInfo(name);
const pkey=()=>S.plan+'-'+S.day;
const extrasList=()=>S.extras[pkey()]||[];
// przerwy: 3 min na trzech pierwszych, 2 min (lub 90 s) na pozostałych z planu, 90 s na sylwetce i dodatkowych
// wk: tydzień, dla którego liczyć (domyślnie bieżący); bilans serii w lżejszym tygodniu liczymy dla zwykłego
function dayEx(plan=S.plan,day=S.day,wk=S.week){
  const pk=plan+'-'+day, off=S.sylOff[pk]||[], xs=S.extras[pk]||[];
  const sw=S.swaps[pk]||{};
  const a=PLANS[plan].days[day].ex.map((ex,i)=>{
    const w0=sw[i], w=w0&&(!w0.once||w0.dk===plan+'-'+wk+'-'+day)?w0:null, cur=plan===S.plan, tt=cur&&isTest(plan,wk); const e0=w?[w.name,...ex.slice(1)]:ex;
    const tl=tt&&isTestLift(e0), lt=cur&&(isLight(plan,wk)||tt)&&!tl, e=tl?testEx(e0):lt?lightEx(e0):e0;
    return {key:String(i)+(w?':'+w.name:''),ex:e,light:lt,test:tl,orig:w?ex[0]:null,since:w?w.since:null,once:!!(w&&w.once),idx:i,rest:i<3||['squat','dead','hinge'].includes(patOf(e[0]))?180:(S.shortRest[pk]?90:120),g:ex[6]||null};
  });
  const LX=plan===S.plan&&(isLight(plan,wk)||isTest(plan,wk)), lx=x=>LX?lightEx(x):x;
  (ADD[plan][day]||[]).forEach(x=>a.push({key:'a:'+x[0],ex:lx([x[0],x[1],x[2]]),light:LX,add:{lo:x[3]},rest:120}));
  let syl=S.syl!==false?(SYL[plan][day]||[]).filter(x=>!off.includes(x[0])):[];
  let replaced=null;
  if(xs.length&&syl.length>1){replaced=syl[syl.length-1][0];syl=syl.slice(0,-1)}
  syl.forEach(x=>a.push({key:'s:'+x[0],ex:lx([x[0],x[1],x[2]]),light:LX,syl:{lo:x[3],lab:x[6]},rest:x[5]||90,g:x[4]||null}));
  // superserie: dwa ćwiczenia z tą samą literą grupy (w planie 7. pole ćwiczenia, w dodatkach celu 5. pole), także ćwiczenie planu z dodatkiem celu
  const cnt={};a.forEach(it=>{if(it.g)cnt[it.g]=(cnt[it.g]||0)+1});
  const seen={};
  a.forEach(it=>{const g=it.g&&cnt[it.g]===2?it.g:null;delete it.g;
    it.ss=g;it.partner=g?a.find(y=>y!==it&&(y.g===g||y.ss===g)).ex[0]:null;it.first=g?!seen[g]:false;if(g)seen[g]=1});
  xs.forEach(x=>a.push({key:'x:'+x.name,ex:[x.name,3,10],extra:x,rest:90}));
  a.replaced=replaced;
  return a;
}
// Partie mięśniowe: 1 = seria bezpośrednia, 0,5 = pośrednia
const MG={klatka:'Klatka',pion:'Plecy – szerokość',poziom:'Plecy – grubość',bp:'Barki przednie',bb:'Barki boczne',bt:'Barki tylne',triceps:'Triceps',biceps:'Biceps',czw:'Czworogłowe uda',dwu:'Tył uda',pos:'Pośladki',prost:'Prostowniki grzbietu',przyw:'Przywodziciele',brzuch:'Brzuch',skosne:'Mięśnie skośne brzucha'};
const MP={
  squat:{czw:1,pos:.5,prost:.5}, squatM:{czw:1,pos:.5}, uni:{czw:1,pos:1}, dead:{pos:1,dwu:.5,prost:1,czw:.5}, hinge:{dwu:1,pos:1,prost:.5},
  bench:{klatka:1,triceps:.5,bp:.5}, close:{triceps:1,klatka:.5}, ohp:{bp:1,triceps:.5}, lat:{bb:1}, rear:{bt:1},
  vpull:{pion:1,biceps:.5}, hpull:{poziom:1,biceps:.5,bt:.5}, curl:{biceps:1}, ext:{triceps:1}, ham:{dwu:1}, glute:{pos:1}, addu:{przyw:1}, core:{brzuch:1}, rot:{skosne:1,brzuch:.5}, cond:{}
};
const MX={
  squat:['Przysiad','Front squat','Przysiad z pauzą'], squatM:['Hack squat','Wypychanie nóg na suwnicy','Przysiad goblet'],
  uni:['Split squat','Przysiad bułgarski','Wykroki chodzone','Wejścia na skrzynię'],
  dead:['Martwy ciąg klasyczny','Martwy ciąg sumo','Martwy ciąg z trap bar','Martwy ciąg z deficytu','Martwy ciąg z bloków','Martwy ciąg z pauzą pod kolanem'],
  hinge:['Rumuński martwy ciąg','Good morning'], glute:['Hip thrust'], addu:['Przywodzenie na maszynie'],
  bench:['Wyciskanie touch and go','Wyciskanie leżąc (WLZ)','Wyciskanie z pauzą 2 s','Larsen press','Spoto press','Wyciskanie hantli','Wyciskanie hantli na skosie dodatnim','Wyciskanie na skosie dodatnim','Pompki z obciążeniem','Wyciskanie hantli chwytem młotkowym','Wyciskanie hantli chwytem neutralnym'],
  close:['Wyciskanie leżąc wąsko','Floor press','JM press','Pompki na poręczach'],
  ohp:['OHP','Wyciskanie hantli nad głowę siedząc','Landmine press'],
  lat:['Wznosy bokiem'], rear:['Odwrotne rozpiętki na maszynie','Face pull','Powell raises','Trap Y raise','Y raise i rozpiętki z hantlami'],
  vpull:['Podciąganie nachwytem','Podciąganie podchwytem','Podciąganie chwytem neutralnym','Ściąganie drążka nachwytem','Ściąganie drążka szerokim chwytem','Ściąganie drążka podchwytem','Ściąganie drążka chwytem neutralnym','Hammer na plecy szeroko'],
  hpull:['Pendlay row','Wiosłowanie podchwytem','Wiosłowanie hantlem jednorącz','Wiosłowanie na wyciągu siedząc','Kas row w oparciu o ławkę','Ściąganie drążka poziomo','Wiosłowanie na maszynie','Wiosłowanie sztangą w opadzie'],
  curl:['Biceps z supinacją','Uginanie ramion z hantlami','Uginanie ramion młotkowe','Bayesian curl'],
  ext:['Francuz z przenoszeniem','Prostowanie ramion na wyciągu'],
  ham:['Uginanie podudzi leżąc','Uginanie podudzi siedząc','Uginanie podudzi','Nordic curl'],
  cond:['Lina na rolce'],
  core:['Dead bug (zdechły robak)','Hollow body','Ab wheel','Unoszenie nóg w zwisie'],
  rot:['Brzuszki skośne','Wood chopper','Narciarz']
};
const patOf=n=>Object.keys(MX).find(k=>MX[k].includes(n));
// Główny cel ćwiczenia (praca bezpośrednia). Praca pośrednia, np. triceps przy wyciskaniu, nie łamie zasady.
const PRIM={squat:['czw'],squatM:['czw'],uni:['czw'],dead:['prost','pos'],hinge:['dwu','pos'],glute:['pos'],addu:['przyw'],
  bench:['klatka'],close:['triceps'],ohp:['bp'],lat:['bb'],rear:['bt'],vpull:['pion'],hpull:['poziom'],curl:['biceps'],ext:['triceps'],
  ham:['dwu'],core:['brzuch'],rot:['skosne'],cond:[]};
const primOf=n=>PRIM[patOf(n)]||[];
// lista konfliktów: [{m, names}] dla nazw ćwiczeń jednego dnia
function clashes(names){const by={};names.forEach(n=>primOf(n).forEach(m=>{(by[m]=by[m]||[]).includes(n)||by[m].push(n)}));
  return Object.entries(by).filter(([,a])=>a.length>1).map(([m,a])=>({m,names:a}))}
const clashText=c=>c.map(x=>`${x.names.join(' + ')} (${MG[x.m].toLowerCase()})`).join('; ');
function dayClashes(plan=S.plan,day=S.day){return clashes(dayEx(plan,day).map(i=>i.ex[0]))}
function clashesWith(name,plan=S.plan,day=S.day,skip){const others=dayEx(plan,day).filter((x,j)=>j!==skip&&x.ex[0]!==name).flatMap(x=>primOf(x.ex[0]));return primOf(name).some(m=>others.includes(m))}
const musOf=n=>{const p=patOf(n);return p?MP[p]:{}};
function weekItems(plan=S.plan,wk=S.week){return PLANS[plan].days.flatMap((_,d)=>dayEx(plan,d,wk))}
// bilans zawsze dla zwykłego tygodnia: w lżejszym liczby byłyby zaniżone i wyglądałyby na błąd planu
const normWeek=plan=>{if(!isLight(plan,S.week)&&!isTest(plan,S.week))return S.week;for(let w=1;w<=(PLANS[plan].weeks||4);w++)if(!isLight(plan,w)&&!isTest(plan,w))return w;return S.week};
function volume(plan=S.plan){const v={};weekItems(plan,normWeek(plan)).forEach(it=>{const n=setsFor(it.ex).length;Object.entries(musOf(it.ex[0])).forEach(([m,w])=>v[m]=(v[m]||0)+n*w)});return v}
