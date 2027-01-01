// Testy aplikacji w jsdom: przepływ treningu, podpowiedzi, zastój, lżejszy tydzień, plany, kopia na GitHubie, import, migracja.
// Dane są sztuczne: w repozytorium nie ma prawdziwych treningów ani planów.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const HTML=require('../tools/zloz.js')();
const TAIL='\ninstallAll();\nmigrate();\nrender();\n</script>';
if(HTML.split(TAIL).length!==2)throw new Error('Nie znaleziono końca skryptu aplikacji');
const EXPOSE='noteRead,exHist,clean,volumeDone,rtOf,loadPlan,validatePlan,importAny,importData,ghSync,ghPlans,ghSet,ghCfg,dayEx,volume,suggest,hintFor,lastFor,stallInfo,planEst,planSeq,clashes,targetFor,moveAnim,animKeyOf,G,MX,mdExport,render,save,genPlan,evalPlan,tModel,dayEst,calendar,patOf,musOf,regOf,isFD,macroRows,macroPos,macroCheck,macroGoals';
const SRC=HTML.replace(TAIL,`\nwindow.__t={${EXPOSE},get S(){return S},set S(v){S=v},PLANS:()=>PLANS};`+TAIL);
const day=864e5, now=Date.now(), iso=t=>new Date(t).toISOString();
const PLAN={type:'dziennik-plan',v:1,id:'tst',name:'Plan testowy',sub:'',dayPrefix:'',weeks:4,light:{weeks:[4]},days:[
  {name:'A',ex:[['Przysiad',4,8,'',2],['Wyciskanie touch and go',4,8,'',2],['Wznosy bokiem',3,12,'',1],['Dead bug (zdechły robak)',3,'max','',1]],add:[]},
  {name:'B',ex:[['Martwy ciąg klasyczny',4,6,'rampa',2],['Podciąganie nachwytem',3,5,'',2]],add:[]}],extra:{sport:[[],[]],wolverine:[[],[]],sila:[[],[]]}};
const sesA=(t,week,sq,be)=>({date:iso(t),plan:'tst',week,day:0,label:'A',ex:[
  {name:'Przysiad',sec:1200,sets:sq.map(([w,r])=>({w,r}))},{name:'Wyciskanie touch and go',sec:1100,sets:be.map(x=>x.length>2?{w:x[0],r:x[1],parts:[{w:x[0],r:x[2]}]}:{w:x[0],r:x[1]})},
  {name:'Wznosy bokiem',sets:[{w:10,r:12},{w:10,r:12},{w:10,r:12}]},{name:'Dead bug (zdechły robak)',sets:[{r:10},{r:10},{r:10}]}]});
const sesB=(t,week)=>({date:iso(t),plan:'tst',week,day:1,label:'B',ex:[{name:'Martwy ciąg klasyczny',sets:[{w:120,r:6},{w:130,r:6},{w:140,r:6},{w:150,r:6}]},{name:'Podciąganie nachwytem',sets:[{r:5},{r:5},{r:5}]}]});
const base=(over={})=>Object.assign({plan:'tst',week:2,day:0,tab:'trening',goal:'sport',migs:['m1026'],userPlans:{tst:PLAN},
  sessions:[sesA(now-7*day,1,[[100,8],[100,8],[100,8],[100,8]],[[80,8],[80,7,1],[80,8],[80,8]]),sesB(now-6*day,1)]},over);

function app(state,opt={}){
  const errs=[];
  const dom=new JSDOM(SRC,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    if(state)w.localStorage.setItem('dziennik-silowy-2-v1',JSON.stringify(state));
    if(opt.gh)w.localStorage.setItem('dziennik-gh-2',JSON.stringify(opt.gh));
    w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});if(opt.fetch)w.fetch=opt.fetch;
    w.addEventListener('error',e=>errs.push(e.message))}});
  const w=dom.window,d=w.document;
  return {w,d,T:w.__t,errs,S:()=>JSON.parse(w.localStorage.getItem('dziennik-silowy-2-v1')),
    card:n=>[...d.querySelectorAll('.ex')].find(e=>e.querySelector('h2').textContent.includes(n)),
    ph(n){return [...this.card(n).querySelectorAll('[data-k=w]')].map(i=>i.placeholder+(i.classList.contains('upw')?'↑':'')).join(' ')},
    toast:()=>(d.querySelector('#toast')||{}).textContent||'',
    inp(el,v){el.value=v;el.dispatchEvent(new w.Event('input',{bubbles:true}))}};
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const fails=[];
function eq(a,b,m){if(JSON.stringify(a)===JSON.stringify(b))return;throw new Error(`${m||'eq'}: jest ${JSON.stringify(a)}, miało być ${JSON.stringify(b)}`)}
function ok(v,m){if(!v)throw new Error(m||'warunek niespełniony')}
const tests=[];const test=(n,f)=>tests.push([n,f]);
const b64=s=>Buffer.from(s,'utf8').toString('base64'), unb64=s=>Buffer.from(s,'base64').toString('utf8');

test('podpowiedzi: podwójna progresja, przerwana seria, rampa',async()=>{
  const A=app(base());await wait(50);
  eq(A.ph('Przysiad'),'102,5↑ 102,5↑ 102,5↑ 102,5↑');
  ok(/przerwy w środku/.test(A.card('Wyciskanie touch').querySelector('.hint').textContent),'wyciskanie: przerwana seria');
  eq(A.ph('Wyciskanie touch'),'80 80 80 80');
  eq(A.ph('Wznosy'),'10 10 10','hantle: +2 kg to 20%, więc najpierw powtórzenia');ok(/Skok na 12 kg to \+20%/.test(A.card('Wznosy').querySelector('.hint').textContent));eq([...A.card('Wznosy').querySelectorAll('[data-k=r]')].map(i=>i.placeholder),['13','13','13']);
  A.d.querySelector('[data-day="1"]').click();
  eq(A.ph('Martwy'),'137,5↑ 142,5↑ 147,5↑ 152,5↑','rampa rośnie, a za duże kroki (10 kg) są wyrównane w polach');
  ok(/Kroki między seriami były za duże.*137,5 \/ 142,5 \/ 147,5 \/ 152,5/.test(A.card('Martwy').querySelector('.hint').textContent),'informacja o wyrównaniu rampy');
  eq(A.T.suggest(['Przysiad',4,8,'rampa'],{sets:[{w:80,r:8},{w:85,r:8},{w:90,r:8},{w:95,r:8}],reps:8}).map(q=>q.w),[82.5,87.5,92.5,97.5],'równa rampa rośnie w całości bez zmian kroków');
  eq(A.T.suggest(['Przysiad',4,8,'rampa'],{sets:[{w:80,r:8},{w:90,r:8},{w:100,r:7},{w:110,r:5}],reps:8}).map(q=>q.w),[80,90,100,110],'niezaliczona rampa zostaje bez zmian');
  ok(!/Kroki między/.test(A.T.hintFor(['Przysiad',4,8,'rampa'],{sets:[{w:80,r:8},{w:85,r:8},{w:90,r:8},{w:95,r:8}],reps:8}).t),'kroki 5 kg są w porządku');
  ok(/1 powtórzenie więcej/.test(A.card('Podciąganie').querySelector('.hint').textContent),'masa ciała: powtórzenia zamiast ciężaru');
  eq(A.errs,[]);
});
test('trening: zapis serii, rekord, historia, eksport',async()=>{
  const A=app(base());await wait(50);
  A.card('Przysiad').querySelector('[data-cueopen]').click();A.inp(A.d.querySelector('textarea[data-cue="Przysiad"]'),'Kolana na zewnątrz');A.d.querySelector('[data-cueclose]').click();
  eq(A.S().cues,{Przysiad:'Kolana na zewnątrz'});
  A.card('Przysiad').querySelector('.set [data-ok]').click();
  const db=A.card('Dead bug').querySelector('.set');A.inp(db.querySelector('[data-k=r]'),'12');db.querySelector('[data-ok]').click();
  A.d.querySelector('#finish').click();A.d.querySelector('#finish').click();
  ok(/Rekord/.test(A.toast()),'toast z rekordem: '+A.toast());
  const s=A.S(),last=s.sessions.at(-1);eq(s.sessions.length,3);eq(last.ex[0].sets[0].w,102.5);ok(last.prs&&last.prs.length===2,'dwa rekordy');
  A.d.querySelector('[data-tab=postepy]').click();ok([...A.d.querySelectorAll('.card')].some(c=>c.textContent.startsWith('Rekordy')),'karta rekordów');
  A.d.querySelector('[data-tab=historia]').click();ok(A.d.querySelectorAll('details.card').length>=3,'historia');
  const md=A.T.mdExport();ok(/Rekordy:/.test(md)&&/Kolana na zewnątrz/.test(md)&&/Bilans tygodnia/.test(md),'eksport');
  eq(A.errs,[]);
});
test('wszystkie zakładki i opisy z animacją renderują się bez błędów',async()=>{
  const A=app(base());await wait(50);
  A.d.querySelectorAll('[data-tab]').forEach(b=>b.click());
  A.d.querySelector('[data-tab=trening]').click();
  A.card('Przysiad').querySelector('.infomini').click();ok(A.card('Przysiad').querySelector('svg.moveanim'),'animacja w opisie');
  eq(A.errs,[]);
});
test('animacje: każde ćwiczenie z bazy buduje się w obu trybach, bez NaN',async()=>{
  const A=app(base());await wait(50);let n=0;
  for(const mode of ['sch','anat']){A.T.S.animMode=mode;const seen=new Set();
    for(const name of Object.keys(A.T.G)){const k=A.T.animKeyOf(name);if(!k||seen.has(k))continue;seen.add(k);const h=A.T.moveAnim(name);ok(h.includes('<svg'),name);ok(!/NaN|undefined/.test(h),mode+' '+name+': NaN/undefined w rysunku');n++}}
  ok(n>=120,'za mało animacji: '+n);
});
test('wskazówki w animacji: zatrzymania, podpisy i częste błędy (przysiad, martwy ciąg, wyciskanie)',async()=>{
  const A=app(base());await wait(50);
  for(const name of ['Przysiad','Martwy ciąg klasyczny','Wyciskanie touch and go']){const h=A.T.moveAnim(name);
    ok((h.match(/class="cue"/g)||[]).length>=3,name+': podpisy wskazówek');ok(/Częste błędy/.test(h)&&(h.match(/<figure/g)||[]).length===2,name+': dwa błędy');
    ok(/Na co zwrócić uwagę/.test(h),name+': lista');ok(!/NaN|undefined/.test(h),name+': NaN')}
  for(const name of ['Podciąganie nachwytem','Wznosy bokiem','OHP','Wejścia na skrzynię','Wyciskanie leżąc wąsko','Hollow body','Wood chopper']){const h=A.T.moveAnim(name);
    ok((h.match(/class="cue"/g)||[]).length>=2,name+': podpisy wskazówek');ok(!/NaN|undefined/.test(h),name+': NaN')}
  ok(/Ciężar|ciężar/.test(A.T.moveAnim('Wyciskanie hantli'))&&!/sztang/i.test((A.T.moveAnim('Wyciskanie hantli').match(/class="cue"[^<]*<b[^<]*<\/b>[^<]*/g)||[]).join(' ')),'hantle: wskazówki bez słowa sztanga');
  ok(!/Częste błędy/.test(A.T.moveAnim('JM press'))&&!/class="cue"/.test(A.T.moveAnim('JM press')),'JM press bez odziedziczonych wskazówek');
});
test('zastój i wariant ćwiczenia',async()=>{
  const st=base({week:4});st.sessions=[1,2,3,4,5,6].map(i=>sesA(now-(43-7*i)*day,(i-1)%3+1,[[100,8],[100,8],[100,8],[100+i*2.5,8]],[[80,8],[80,8],[80,8],[80,8]]));
  const A=app(st);await wait(50);
  ok(A.T.stallInfo('Wyciskanie touch and go'),'zastój wykryty');ok(!A.T.stallInfo('Przysiad'),'przysiad rośnie');
  A.T.S.week=2;A.T.render();
  const box=A.card('Wyciskanie').querySelector('.stall');ok(box&&/Brak progresu od 5 tygodni/.test(box.textContent),'ramka zastoju: '+(box&&box.textContent));
  ok(/Sprawdź regenerację/.test(box.textContent)&&!A.d.querySelector('[data-stick]'),'najpierw regeneracja i odjęcie ciężaru, bez wariantu');
  A.d.querySelector('[data-rst="Wyciskanie touch and go|skip"]').click();
  A.d.querySelector('[data-stick="Wyciskanie touch and go|nie"]').click();
  A.d.querySelector('[data-vswap]').click();
  const sw=A.S().swaps['tst-0'];ok(sw&&sw['1']&&sw['1'].name,'zamiana zapisana');
  ok(!A.card('Wyciskanie touch'),'karta pokazuje wariant');
  eq(A.errs,[]);
});
test('zastój nie porównuje różnych zakresów powtórzeń',async()=>{
  const st=base();const P2=JSON.parse(JSON.stringify(PLAN));P2.id='old';P2.days[0].ex[1][2]=6;st.userPlans.old=P2;
  const s1=sesA(now-21*day,1,[[100,8]],[[90,6],[90,6],[90,6],[90,6]]);s1.plan='old';
  st.sessions=[s1,sesA(now-14*day,1,[[100,8]],[[80,8],[80,8],[80,8],[80,8]]),sesA(now-7*day,2,[[100,8]],[[80,8],[80,8],[80,8],[80,8]])];
  const A=app(st);await wait(50);eq(A.T.stallInfo('Wyciskanie touch and go'),null);
});
test('zmiana zakresu powtórzeń: ciężar przeliczony',async()=>{
  const A=app(base());await wait(50);
  const L={sets:[{w:82.5,r:8},{w:87.5,r:8},{w:92.5,r:8},{w:97.5,r:8}],reps:8};
  eq(A.T.suggest(['Przysiad',4,6,'rampa'],L).map(x=>x.w),[85,90,97.5,102.5]);
  ok(/Nowy zakres/.test(A.T.hintFor(['Przysiad',4,6,'rampa'],L).t));
  eq(A.T.suggest(['Przysiad',4,12,''],L).map(x=>x.w),[72.5,77.5,82.5,87.5],'więcej powtórzeń: lżej');
  eq(A.T.suggest(['Wiosłowanie na wyciągu siedząc',3,12,''],{sets:[{w:32,r:10},{w:39,r:10},{w:45,r:10},{w:52,r:10}],reps:10}).map(x=>x.w),[40,42.5,45],'seria mniej: odpowiednikami są najcięższe serie, a za lekkie pierwsze są wyrównane');
});
test('lżejszy tydzień: seria mniej, ok. 10% lżej, wynik pominięty w podpowiedziach',async()=>{
  const A=app(base({week:4}));await wait(50);
  eq(A.ph('Przysiad'),'90 90 90');ok(/Lżejszy tydzień/.test(A.card('Przysiad').querySelector('.hint').textContent));
  ok(/lżejszy/.test(A.d.querySelector('[data-week="4"]').textContent),'oznaczenie tygodnia');
  A.T.S.sessions.push(sesA(now,4,[[90,8],[90,8],[90,8]],[[72,8],[72,8],[72,8]]));
  eq(A.T.lastFor('Przysiad').sets[0].w,100,'ostatni pełny trening');
  ok(/^3×8/.test(A.T.targetFor(A.T.S.sessions.at(-1),'Przysiad')),'cel w eksporcie');
  A.d.querySelector('[data-week="1"]').click();eq(A.ph('Przysiad'),'102,5↑ 102,5↑ 102,5↑ 102,5↑');eq(A.errs,[]);
});
test('plan: walidacja, konflikty partii, kolejność dni, szacowany czas',async()=>{
  const A=app(base());await wait(50);
  ok(A.T.validatePlan({type:'x'}).err);ok(A.T.validatePlan(Object.assign({},PLAN,{id:'zły id!'})).err);
  ok(A.T.validatePlan(Object.assign({},PLAN,{days:[{name:'A',ex:[['Przysiad',0,8]]}]})).err,'0 serii');
  const C=JSON.parse(JSON.stringify(PLAN));C.id='c1';C.days[0].ex.push(['Hack squat',3,10,'',1]);C.days[0].ex.push(['Rumuński martwy ciąg',3,8,'',1]);
  const v=A.T.validatePlan(C);eq(v.conf.length,1,'przysiad + hack squat');eq(v.seq.length,1,'RDL w A, martwy ciąg w B');
  eq(A.T.validatePlan(PLAN).seq.length,0);eq(A.T.clashes(['Przysiad','Wyciskanie touch and go']).length,0);
  const e=A.T.planEst('tst');eq(e.length,2);ok(e[0].t>=1800&&e[0].t<=7200,'czas dnia A: '+e[0].t);
  const v2=A.T.volume('tst');eq(v2.czw,6,'czworogłowe: przysiad 4 + martwy ciąg 4×0,5');eq(v2.bb,3);eq(v2.pion,3);eq(v2.klatka,4,'klatka: '+A.T.dayEx('tst',0).map(x=>x.ex[0]).join(', '));
});
test('wczytanie planu: nowy plan przełącza, aktualizacja zostawia pozycję',async()=>{
  const A=app(base());await wait(50);
  const N=JSON.parse(JSON.stringify(PLAN));N.id='n2';N.name='Nowy';
  A.T.loadPlan(JSON.stringify({type:'dziennik-pakiet',v:1,plans:[N]}),true);
  eq([A.T.S.plan,A.T.S.week,A.T.S.day],['n2',1,0]);ok(/Nowy plan z GitHuba: Nowy/.test(A.toast()));
  A.T.S.week=3;A.T.S.day=1;N.days[0].ex[0][1]=5;
  A.T.loadPlan(JSON.stringify({type:'dziennik-pakiet',v:1,plans:[N]}),true);
  eq([A.T.S.plan,A.T.S.week,A.T.S.day],['n2',3,1]);eq(A.T.PLANS().n2.days[0].ex[0][1],5);
  A.T.loadPlan('{zły json');ok(/poprawny plik planu/.test(A.toast()));eq(A.errs,[]);
});
test('import kopii: scalanie bez duplikatów; nieznany plik odrzucony',async()=>{
  const A=app(base());await wait(50);const before=A.T.S.sessions.length;
  const bk={app:'dziennik-silowy',v:2,sessions:[...base().sessions.map(x=>Object.assign({},x,{date:A.T.S.sessions[0].date})).slice(0,1),sesB(now-2*day,2)]};
  A.T.importAny(JSON.stringify(bk));eq(A.T.S.sessions.length,before+1);ok(/Dodano treningów: 1/.test(A.toast()));
  A.T.importAny(JSON.stringify(bk));eq(A.T.S.sessions.length,before+1);
  A.T.importAny('{"a":1}');ok(/Nie rozpoznano/.test(A.toast()));
  const d=A.T.S.sessions.map(x=>Date.parse(x.date));ok(d.every((v,i)=>!i||v>=d[i-1]),'kolejność dat');
});
const ghMock=(files,log)=>async(url,o={})=>{
  const m=String(url).match(/\/contents\/([^?]+)/), f=m&&m[1], raw=/raw/.test(((o.headers||{}).Accept)||'');
  if(!f)return {ok:true,status:200,json:async()=>({private:true}),text:async()=>''};
  if((o.method||'GET')==='PUT'){const b=JSON.parse(o.body);files[f]=unb64(b.content);log.push(f);return {ok:true,status:200,json:async()=>({})}}
  if(!(f in files))return {ok:false,status:404,json:async()=>({}),text:async()=>''};
  return {ok:true,status:200,text:async()=>raw?files[f]:'',json:async()=>({sha:'s'+files[f].length,content:b64(files[f])})};
};
const GH={repo:'a/b',token:'x'.repeat(30)};
test('kopia na GitHubie: wysyłka danych i eksportu',async()=>{
  const files={},log=[];const A=app(base(),{gh:GH,fetch:ghMock(files,log)});await wait(50);
  await A.T.ghSync(true);
  eq(log,['v2/dziennik.json','v2/eksport-dla-claude.md']);eq(JSON.parse(files['v2/dziennik.json']).sessions.length,2);
  ok(/Eksport dla Claude|eksport dla Claude/i.test(files['v2/eksport-dla-claude.md']));ok(!A.T.ghCfg().dirty,'brak zaległej kopii');
});
test('kopia na GitHubie: nowsze treningi na GitHubie są scalane, nie nadpisywane',async()=>{
  const st=base(),rem={app:'dziennik-silowy',v:2,sessions:[...st.sessions,sesB(now-1*day,2)]};
  const files={'v2/dziennik.json':JSON.stringify(rem)},log=[];const A=app(st,{gh:GH,fetch:ghMock(files,log)});await wait(50);
  await A.T.ghSync(true);
  eq(log,[],'bez nadpisania');eq(A.T.S.sessions.length,3,'trening z GitHuba dodany');
  await A.T.ghSync(true);eq(log,['v2/dziennik.json','v2/eksport-dla-claude.md']);eq(JSON.parse(files['v2/dziennik.json']).sessions.length,3);
});
test('plany z GitHuba: pobranie przy zmianie pliku, brak pliku bez błędu',async()=>{
  const N=JSON.parse(JSON.stringify(PLAN));N.id='gh1';N.name='Z GitHuba';
  const files={'v2/plany.json':JSON.stringify({type:'dziennik-pakiet',v:1,plans:[N]})};const A=app(base(),{gh:GH,fetch:ghMock(files,[])});await wait(50);
  await A.T.ghPlans();eq(A.T.S.plan,'gh1');ok(A.T.ghCfg().planSha);
  A.T.S.week=2;await A.T.ghPlans();eq(A.T.S.week,2);
  const B=app(base(),{gh:GH,fetch:ghMock({},[])});await wait(50);await B.T.ghPlans();eq(B.T.S.plan,'tst');eq(B.errs,[]);
});
test('migracja: pusty start i stary zapis bez nowych pól',async()=>{
  const A=app(null);await wait(50);eq(A.errs,[]);ok(A.d.querySelectorAll('.ex').length>0,'plan startowy');
  A.d.querySelectorAll('[data-tab]').forEach(b=>b.click());eq(A.errs,[]);
  const B=app({sessions:[{date:iso(now-30*day),plan:'start',week:1,day:0,label:'x',ex:[{name:'Przysiad',sets:[{w:60,r:8}]}]}]});await wait(50);
  B.d.querySelectorAll('[data-tab]').forEach(b=>b.click());eq(B.errs,[]);eq(B.S().sessions.length,1);
  const C=app({sessions:'zepsute'});await wait(50);eq(C.errs,[]);
});

// ---------- generator następnego bloku (dane sztuczne) ----------
// Plan z błędami z przeglądu: dwa uginania nóg, OHP + skos w jednym dniu, wznosy + face pull w superserii, ćwiczenie bez postępu.
const GP={type:'dziennik-plan',v:1,id:'blk',name:'Blok 3.1 Siła',sub:'',dayPrefix:'',weeks:4,light:{weeks:[4]},days:[
  {name:'A',ex:[['Przysiad',4,6,'rampa',[3,2,1,3]],['Wyciskanie touch and go',4,6,'rampa',[3,2,1,3]],['Uginanie podudzi leżąc',4,10,'',[2,2,1,2]],['Powell raises',3,12,'',1],['Ab wheel',3,'max','',1]],warmup:[['krazenia',45]],stretch:[['oddech',60]]},
  {name:'B',ex:[['Martwy ciąg klasyczny',4,5,'rampa',[3,2,1,3]],['OHP',4,8,'',[2,2,1,2]],['Wyciskanie hantli na skosie dodatnim',3,10,'',[2,2,1,2]],['Wiosłowanie na wyciągu siedząc',4,10,'',[2,2,1,2]],['Hollow body',3,'max','',1]],warmup:[['krazenia',45]],stretch:[['oddech',60]]},
  {name:'C',ex:[['Wyciskanie leżąc wąsko',3,8,'',[2,2,1,2]],['Ściąganie drążka podchwytem',4,8,'',[2,2,1,2]],['Split squat',3,10,'',[2,2,1,2]],['Wiosłowanie hantlem jednorącz',4,10,'',[2,2,1,2]],['Uginanie podudzi siedząc',3,10,'',[2,2,1,2]],['Wood chopper',3,12,'',1]],warmup:[['krazenia',45]],stretch:[['oddech',60]]}],
  extra:{sport:[[['Wznosy bokiem',3,12,10]],[['Wznosy bokiem',3,12,10,'A'],['Face pull',3,15,12,'A']],[['Wznosy bokiem',3,12,10],['Lina na rolce',3,'max',null,null,60,'30–40 s']]],wolverine:[[],[],[]],sila:[[],[],[]]}};
// treningi: A w środy, B w soboty, C w poniedziałki; czasy serii z odstępami, żeby działał model czasu
const MON=Date.parse('2026-10-05T17:00:00Z');
function gses(day,t0,week,list){let t=t0+900e3,last=t;const ex=list.map(([name,sets,iv],k)=>{if(k)t+=230e3;const st=sets.map(([w,r],j)=>{if(j)t+=iv*1000;last=t;return {w,r,t}});return {name,sets:st}});
  return {date:iso(t0),plan:'blk',week,day,label:'x',ex,start:t0,dur:Math.round((last-t0)/1000)+400}}
function gstate(){const ses=[];
  for(let w=0;w<3;w++){const m=MON+w*7*day, k=w*2.5, d=ses.length;
    ses.push(gses(0,m+2*day,w+1,[['Przysiad',[[90+k,6],[95+k,6],[100+k,6],[105+k,6]],270],['Wyciskanie touch and go',[[65+k,6],[67.5+k,6],[70+k,6],[72.5+k,6]],240],['Uginanie podudzi leżąc',[[50,10],[60,10],[70,10],[70+k,10]],160],['Powell raises',[[14,12],[14,11],[14,10]],150],['Ab wheel',[[null,12+w],[null,12],[null,12]],130],['Wznosy bokiem',[[12,12],[12,12],[12,12]],120]]));
    ses.push(gses(1,m+5*day,w+1,[['Martwy ciąg klasyczny',[[120+k,5],[125+k,5],[130+k,5],[135+k,5]],300],['OHP',[[40+k,8],[40+k,8],[40+k,8],[40+k,8]],220],['Wyciskanie hantli na skosie dodatnim',[[18,10],[20,10],[22,10]],180],['Wiosłowanie na wyciągu siedząc',[[39,10],[45,10],[52,10],[52+k,10]],210],['Hollow body',[[null,40+w],[null,40],[null,35]],130]]));
    ses.push(gses(2,m+7*day,w+1,[['Wyciskanie leżąc wąsko',[[60+k,8],[62.5+k,8],[65+k,8]],320],['Ściąganie drążka podchwytem',[[66,8],[73,8],[73+k,8],[73+k,8]],230],['Wejścia na skrzynię',[[20+w*2,10],[20+w*2,10],[20+w*2,10]],360],['Wiosłowanie hantlem jednorącz',[[16,10],[18,10],[20,10],[20+w*2,10]],190],['Uginanie podudzi siedząc',[[40,10],[45,10],[50,10]],160],['Wood chopper',[[22.5+w,12],[22.5+w,12],[22.5+w,12]],150]]));
    ses[d+2].ex[2].from='Split squat';}
  return {plan:'blk',week:4,day:0,tab:'trening',goal:'sport',migs:['m1026'],userPlans:{blk:GP},sessions:ses,
    swaps:{'blk-2':{'2':{name:'Wejścia na skrzynię',since:MON}}},profile:'Wzrost 180 cm. Zdrowie: ból kolana przy front squacie.'}}
test('generator: następny blok bez błędów z przeglądu planów',async()=>{
  const A=app(gstate());await wait(50);const T=A.T;
  eq(T.calendar('blk',3),{wd:[2,5,0],known:true},'kalendarz: śr., sob., pon.');
  const r=T.genPlan();ok(r&&r.plan,'plan ułożony');const p=r.plan,g=p.extra.sport,names=i=>[...p.days[i].ex.map(x=>x[0]),...g[i].map(x=>x[0])],all=[0,1,2].flatMap(names);
  ok(!T.validatePlan(p).err,'poprawny plik planu');eq(T.validatePlan(p).conf,[],'jedna partia na dzień');
  eq([p.name,p.sub,p.id,p.gen.phase],['Blok 3.2','Akumulacja, z aplikacji','g32','acc'],'po bloku siłowym akumulacja');
  eq(p.light,{weeks:[4]});
  const ex=n=>p.days.flatMap(d=>d.ex).find(x=>x[0]===n);
  eq([ex('Przysiad').slice(1,4),ex('Wyciskanie touch and go').slice(1,4),ex('Martwy ciąg klasyczny').slice(1,4)],[[4,8,'rampa'],[4,8,'rampa'],[4,6,'rampa']],'boje: 8/8/6 powtórzeń, rampa');
  ok(!all.includes('Split squat')&&all.includes('Wejścia na skrzynię'),'zamieniony split squat nie wraca, zamiennik zostaje');
  ok(!all.includes('Front squat'),'ból z profilu');
  ok(all.includes('Powell raises')&&p.gen.why.some(w=>/Powell raises: zostaje\. Brak poprawy od 2 tygodni/.test(w.t)),'2 tygodnie bez poprawy to za mało na wymianę');
  const hams=all.filter(n=>T.patOf(n)==='ham'),hinge=[0,1,2].filter(i=>names(i).some(n=>T.patOf(n)==='hinge'));
  eq(hams.length,1,'jedno uginanie nóg');eq(hinge,[0],'skłon w środę, najdalej od martwego ciągu w sobotę');
  [0,1,2].forEach(i=>ok(names(i).filter(T.isFD).length<=1,'najwyżej jedno ciężkie wyciskanie na przednie barki: '+names(i).join(', ')));
  [0,1,2].forEach(i=>{const by={};[...p.days[i].ex.map(x=>[x[0],x[6]]),...g[i].map(x=>[x[0],x[4]])].forEach(([n,s])=>{if(s)(by[s]=by[s]||[]).push(n)});
    Object.values(by).filter(q=>q.length===2).forEach(([a,b])=>ok(!T.regOf(a).some(x=>T.regOf(b).includes(x)),'superseria bez wspólnej okolicy: '+a+' + '+b))});
  const v=r.ev.vol;['bb','pion','bt'].forEach(m=>ok(v[m]>=8,'priorytet '+m+': '+v[m]));ok(v.dwu>=6,'tył uda: '+v.dwu);
  r.ev.est.forEach((t,i)=>ok(t<=7200,'dzień '+i+' do 2 h: '+t));
  eq(r.ev.issues.filter(x=>x.lv==='err'),[],'bez błędów w ocenie');
  ok(p.gen.why.some(w=>/Face pull/.test(w.t)&&/osobno/.test(w.t)),'powód: wznosy i face pull osobno');
  eq(A.errs,[]);
});
// ten sam blok 4 tygodnie wcześniej, z tymi samymi wynikami
const twoBlocks=()=>{const s=gstate(),old=JSON.parse(JSON.stringify(s.sessions)).map(x=>({...x,plan:'blk0',date:iso(Date.parse(x.date)-28*day)}));s.sessions=[...old,...s.sessions];s.userPlans={...s.userPlans,blk0:{...GP,id:'blk0'}};return s};
test('ocena planu: wykrywa błędy z przeglądu',async()=>{
  const A=app(twoBlocks());await wait(50);
  const bad=JSON.parse(JSON.stringify(GP));bad.id='bad';delete bad.light;
  bad.days[2].ex.push(['Rumuński martwy ciąg',3,10,'',2]);bad.days[2].ex.push(['Nieznane ćwiczenie',3,10,'',2]);
  const e=A.T.evalPlan(bad,{cur:'blk'}),txt=e.issues.map(x=>x.lv+' '+x.t).join('\n');
  [/err .*Split squat: wraca/,/err .*Nieznane ćwiczenie/,/warn B \(sob\.\): dwa ciężkie wyciskania na przednie barki/,/err B \(sob\.\): superseria Wznosy bokiem \+ Face pull/,
   /warn B \(sob\.\) i C \(pon\.\): .*co 2 dni/,/err C \(pon\.\): dwa ćwiczenia na tył uda/,/warn Brak lżejszego tygodnia/,/Powell raises: bez postępu/].forEach(re=>ok(re.test(txt),'brak: '+re+'\n'+txt));
  ok(e.score<50,'niska ocena: '+e.score);
});
test('czas treningu: model z zapisów, superseria krótsza',async()=>{
  const A=app(gstate());await wait(50);const m=A.T.tModel();
  ok(Math.abs(m.iv('Przysiad')-270)<1&&Math.abs(m.iv('Wejścia na skrzynię')-360)<1,'odstęp między seriami z zapisów');
  ok(m.pre>800&&m.pre<1000&&Math.abs(m.cal)<120,'rozgrzewka i poprawka: '+m.pre+' '+m.cal);
  const P=JSON.parse(JSON.stringify(GP));P.id='ss';P.days[0].ex[3].push(null,'Z');P.days[0].ex[4].push(null,'Z');A.T.loadPlan(JSON.stringify(P),true);
  const sep=A.T.dayEst('blk',0);ok(A.T.dayEst('ss',0)<sep,'superseria skraca dzień: '+A.T.dayEst('ss',0)+' < '+sep);
  const DX=A.T.dayEx('ss',0),pw=DX.find(x=>x.ex[0]==='Powell raises');ok(pw.ss==='Z'&&pw.partner==='Ab wheel'&&pw.first,'superseria w ćwiczeniach planu');
});
test('ułożenie bloku w aplikacji: baner, podgląd, zapis, eksport',async()=>{
  const A=app(gstate());await wait(50);
  const b=A.d.querySelector('[data-gen]');ok(b&&/Ostatni tydzień bloku/.test(b.closest('.card').textContent),'baner w ostatnim tygodniu');b.click();
  ok(/Następny blok/.test(A.d.querySelector('#view').textContent)&&A.d.querySelectorAll('.genl').length===3,'podgląd z trzema dniami');
  ok(/Co się zmienia i dlaczego/.test(A.d.querySelector('#view').textContent),'powody zmian');
  A.d.querySelector('[data-genok]').click();
  const s=A.S();eq([s.plan,s.week,s.day],['g32',1,0]);ok(s.userPlans.g32.gen&&s.userPlans.g32.gen.why.length,'plan z powodami w kopii');
  ok(A.d.querySelectorAll('.ex').length>=6,'trening z nowego planu');
  ok(/Bloki ułożone w aplikacji[\s\S]*Blok 3\.2 Akumulacja, z aplikacji \(g32\)[\s\S]*Zmiana/.test(A.T.mdExport()),'eksport dla Claude');
  A.d.querySelector('[data-tab=kopia]').click();ok(/ułożony w aplikacji/.test(A.d.querySelector('#view').textContent));
  A.d.querySelector('[data-gen]').click();A.d.querySelector('[data-gendrop]').click();ok(!/Następny blok<small/.test(A.d.querySelector('#view').innerHTML));
  const B=app(null);await wait(50);B.d.querySelector('[data-tab=kopia]').click();B.d.querySelector('[data-gen]').click();ok(/Następny blok/.test(B.d.querySelector('#view').textContent),'bez historii też działa');
  eq(A.errs,[]);eq(B.errs,[]);
});

test('blok z listy rozwijanej: kolejność, nowy plan od tygodnia 1, powrót za ostatnim treningiem',async()=>{
  const st=base({week:2,day:1});['n1','n2','n3'].forEach((id,i)=>{const P=JSON.parse(JSON.stringify(PLAN));P.id=id;P.name='Blok '+(i+2);st.userPlans[id]=P});
  st.sessions.push(Object.assign(sesB(now-30*day,3),{plan:'n1'}));
  const A=app(st);await wait(50);const sel=()=>A.d.querySelector('#plansel');
  ok(sel()&&!A.d.querySelector('.plans'),'lista rozwijana zamiast przycisków');
  eq([...sel().options].map(o=>o.value),['tst','n2','n3','n1','start'],'bieżący, nowe, wg ostatniego treningu, startowy na końcu');
  ok(/nowy/.test(sel().options[1].textContent)&&/ostatnio/.test(sel().options[3].textContent));
  sel().value='n2';sel().dispatchEvent(new A.w.Event('change',{bubbles:true}));
  eq([A.S().plan,A.S().week,A.S().day],['n2',1,0],'nowy plan od początku');
  sel().value='n1';sel().dispatchEvent(new A.w.Event('change',{bubbles:true}));
  eq([A.S().plan,A.S().week,A.S().day],['n1',4,0],'powrót: za ostatnim treningiem (tydz. 3, B → tydz. 4, A)');
  sel().value='tst';sel().dispatchEvent(new A.w.Event('change',{bubbles:true}));
  eq([A.S().plan,A.S().week,A.S().day],['tst',2,0],'bieżący blok: tydz. 1 B → tydz. 2 A');eq(A.errs,[]);
});

test('cykl: 3 bloki (akumulacja, siła, szczyt z testem), cel, tydzień testu, podsumowanie, nowy cykl',async()=>{
  const A=app(gstate());await wait(50);const T=A.T,v=()=>A.d.querySelector('#view').textContent;
  const go=()=>{A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('[data-gen]').click()};
  go();ok(/Cykl 1, blok 1 z 3/.test(v())&&/Cel cyklu/.test(v()),'karta cyklu w podglądzie');
  const g0=JSON.parse(JSON.stringify(A.d.querySelector('[data-goalpm]')?1:0));ok(g0,'cel do zmiany');
  A.d.querySelector('[data-goalpm="Przysiad|+"]').click();A.d.querySelector('[data-genok]').click();
  let st=A.S();eq(st.macros.length,1);eq(st.macros[0].plans,['g32']);const G=st.macros[0].goals.Przysiad;
  ok(G.base>100&&G.goal>=G.base*1.03+2.5-0.01,'cel przysiadu: start '+G.base+', cel '+G.goal+' (+2,5 kg ręcznie)');
  go();ok(/Cykl 1, blok 2 z 3/.test(v()),'drugi blok tego samego cyklu');A.d.querySelector('[data-genok]').click();
  st=A.S();eq(st.macros[0].plans,['g32','g33']);eq(st.userPlans.g33.gen.phase,'int');
  go();ok(/blok 3 z 3/.test(v())&&/tydzień testu|W 4\. tygodniu tego bloku test/.test(v()),'trzeci blok z testem');A.d.querySelector('[data-genok]').click();
  st=A.S();const P3=st.userPlans.g34;eq([P3.gen.phase,P3.test],['real',{weeks:[4]}]);
  eq(P3.days.flatMap(d=>d.ex).find(x=>x[0]==='Przysiad').slice(1,3),[3,5],'szczyt: przysiad po 5, seria mniej');
  // tydzień testu: ciężka trójka i 2×5 lżej w bojach, reszta lżej
  A.d.querySelector('[data-tab=trening]').click();A.d.querySelector('[data-week="4"]').click();
  ok(/test/.test(A.d.querySelector('[data-week="4"]').textContent),'tydzień 4 oznaczony jako test');
  const sq=A.card('Przysiad');ok(/test: 1×3/.test(sq.querySelector('.target').textContent)&&/Tydzień testu/.test(sq.querySelector('.hint').textContent),'opis testu');
  const ph=A.ph('Przysiad').split(' ');eq(ph.length,3);ok(+ph[0].replace(',','.')>+ph[1].replace(',','.'),'trójka cięższa niż serie po 5: '+ph.join(' '));
  const e1=Math.max(...T.S.sessions.flatMap(x=>x.ex.filter(e=>e.name==='Przysiad').flatMap(e=>e.sets.map(z=>z.w*(1+z.r/30)))));
  ok(Math.abs(+ph[0].replace(',','.')-e1/(1+5/30))<=2.5,'ciężar trójki z szacowanego 1RM ('+e1.toFixed(1)+')');
  // zapis testu i podsumowanie cyklu
  T.S.sessions.push({date:new Date(Date.now()-2*864e5).toISOString(),plan:'g34',week:4,day:0,label:'test',ex:[{name:'Przysiad',sets:[{w:115,r:3,top:true},{w:100,r:5},{w:100,r:5}]}]},
    {date:new Date().toISOString(),plan:'g34',week:4,day:2,label:'C',ex:[{name:'Wyciskanie leżąc wąsko',sets:[{w:60,r:6},{w:60,r:6}]}]});
  Object.assign(T.S,{plan:'g34',week:1,day:0});T.render();
  ok(/Cykl 1 zakończony/.test(v())&&/w teście/.test(v()),'baner z wynikiem cyklu');
  const r=T.macroRows(T.S.macros[0]).find(x=>x.n==='Przysiad');eq(r.test,130.5,'test: 115×3 bez wpisanego zapasu liczy się z zapasem 1 → 130,5 kg');
  ok(T.lastFor('Przysiad').sets[0].w!==115,'tydzień testu nie zmienia podpowiedzi');
  A.d.querySelector('[data-tab=postepy]').click();ok(/Cykle \(kilka miesięcy\)/.test(v())&&/Cykl 1/.test(v()),'karta cykli w Analizie');
  ok(/## Cykle \(kilka miesięcy\)[\s\S]*Przysiad: start/.test(T.mdExport()),'cykle w eksporcie');
  eq(T.macroPos().idx,0,'po bloku z testem nowy cykl');go();ok(/Cykl 2, blok 1 z 3/.test(v()));A.d.querySelector('[data-gensave]').click();eq(A.S().macros.length,2);
  eq(A.errs,[]);
});

test('zapas w ostatniej serii (RIR): pytanie po ✓, zapis, wpływ na podpowiedź ciężaru',async()=>{
  const st=base();const a=st.sessions[0];a.ex[0].sets[3].rir=0;a.ex[2].sets[2].rir=3; // przysiad: plan RIR 2, zapas 0; wznosy: plan RIR 1, zapas 3+
  const A=app(st);await wait(50);
  eq(A.ph('Przysiad'),'100 100 100 100','bez zapasu: ciężar zostaje');ok(/zapasem 0, a plan zakładał 2/.test(A.card('Przysiad').querySelector('.hint').textContent));
  eq(A.ph('Wznosy'),'12↑ 12↑ 12↑','duży zapas: od razu cięższe hantle');ok(/Pora na 12 kg/.test(A.card('Wznosy').querySelector('.hint').textContent));
  ok(/100×8 \(RIR 0\)/.test(A.card('Przysiad').querySelector('.last').textContent),'zapas w „Ostatnio”');
  const c=A.card('Przysiad'),q=c.querySelector('[data-rirq]');ok(q&&q.hidden,'pytanie ukryte przed ostatnią serią');
  c.querySelectorAll('.set [data-ok]').forEach(b=>b.click());ok(!q.hidden,'pytanie po ✓ ostatniej serii');
  q.querySelector('[data-rir$="|2"]').click();eq(q.querySelector('[data-rir$="|2"]').getAttribute('aria-pressed'),'true');
  A.d.querySelector('#finish').click();A.d.querySelector('#finish').click();
  const sq=A.S().sessions.at(-1).ex.find(e=>e.name==='Przysiad');eq(sq.sets.map(x=>x.rir??null),[null,null,null,2],'zapas zapisany przy ostatniej serii');
  ok(/RIR 2\)/.test(A.T.mdExport()),'zapas w eksporcie');eq(A.errs,[]);
});
test('serie rozgrzewkowe i talerze przy ćwiczeniach ze sztangą',async()=>{
  const A=app(base());await wait(50);
  const w=A.card('Przysiad').querySelector('details.warm');ok(w&&w.open,'rozgrzewka przy pierwszym ćwiczeniu ze sztangą, rozwinięta');
  const rows=[...w.querySelectorAll('.wrow')].map(r=>r.textContent.replace(/\s+/g,' ').trim());
  eq(rows.slice(0,5),['20 kg × 10pusty gryf','40 kg × 510','62,5 kg × 320 + 1,25','77,5 kg × 225 + 2,5 + 1,25','87,5 kg × 125 + 5 + 2,5 + 1,25'],'drabinka 40/60/75/85% ciężaru 1. serii (102,5 kg) z talerzami na stronę');
  ok(rows.some(r=>/^102,5 kg ?25 \+ 15 \+ 1,25$/.test(r)),'talerze na serie z planu: '+rows.join(' | '));
  const b=A.card('Wyciskanie touch').querySelector('details.warm');ok(b&&!b.open&&b.querySelectorAll('.wrow').length>=2,'drugie ćwiczenie: krótsza rozgrzewka');
  ok(!A.card('Wznosy').querySelector('details.warm'),'bez rozgrzewki przy hantlach');
  A.d.querySelector('[data-day="1"]').click();const dl=[...A.card('Martwy').querySelectorAll('details.warm .wrow')].map(r=>r.textContent);ok(/^60 kg × 5/.test(dl[0]),'martwy ciąg od 60 kg: '+dl[0]);
  A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('#barin').value='15';A.d.querySelector('#platesin').value='20 10 5 2,5 1,25';A.d.querySelector('#barsave').click();
  A.d.querySelector('[data-tab=trening]').click();A.d.querySelector('[data-day="0"]').click();
  ok(/^15 kg × 10/.test(A.card('Przysiad').querySelector('.wrow').textContent),'gryf 15 kg');eq(A.S().plates,'20 10 5 2,5 1,25');eq(A.errs,[]);
});

test('cel cyklu osiągnięty wcześniej: cel rośnie, nowy cykl bierze tempo z poprzedniego',async()=>{
  const A=app(gstate());await wait(50);const T=A.T;
  A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('[data-gen]').click();A.d.querySelector('[data-genok]').click();
  const g=T.S.macros[0].goals.Przysiad,g0=g.goal;ok(g0>g.base,'cel na starcie');
  // jeden trening tuż przy celu: cel bez zmian; drugi na poziomie celu: cel rośnie
  const w=Math.ceil(g0/(1+8/30)/2.5)*2.5,ses=r=>({date:new Date(Date.now()+r*864e5).toISOString(),plan:'g32',week:1,day:0,label:'A',ex:[{name:'Przysiad',sets:[{w:w-10,r:8},{w:w-5,r:8},{w,r:8,rir:0}]}]});
  T.S.sessions.push(ses(0));eq(T.macroCheck(),[],'jeden wynik na poziomie celu to jeszcze nie podniesienie');eq(T.S.macros[0].goals.Przysiad.goal,g0);
  T.S.sessions.push(ses(1));const msg=T.macroCheck();ok(msg.length===1&&/Przysiad: cel .* osiągnięty .* nowy cel/.test(msg[0]),'komunikat: '+msg);
  const g1=T.S.macros[0].goals.Przysiad;ok(g1.goal>=g0+2.5,'cel w górę: '+g0+' → '+g1.goal);eq(g1.prev[0].goal,g0,'poprzedni cel zapamiętany');
  eq(T.macroCheck(),[],'bez ponownego podnoszenia bez nowych wyników');
  ok(/cel podniesiony z/.test((A.d.querySelector('[data-tab=postepy]').click(),A.d.querySelector('#view').textContent)),'informacja w Analizie');
  ok(/osiągnięty .* i podniesiony/.test(T.mdExport()),'zmiana celu w eksporcie');
  // nowy cykl po bloku 3: cel liczony z tempa poprzedniego cyklu
  T.S.macros[0].plans=['g32','x2','x3'];Object.assign(T.S,{plan:'x3'});const G=T.macroGoals(T.S.userPlans.g32).Przysiad;
  ok(G.pct>3&&/w cyklu 1 przyrost/.test(G.why),'szybsze tempo w poprzednim cyklu → wyższy cel: +'+G.pct+'%');eq(A.errs,[]);
});

test('rozgrzewka: pierwsze ćwiczenie dnia i pierwsze złożone na nierozgrzaną partię, bez izolacji',async()=>{
  const A=app(base());await wait(50);
  const P={type:'dziennik-plan',v:1,id:'wu',name:'Rozgrzewka test',dayPrefix:'',weeks:4,days:[
    {name:'A',ex:[['Podciąganie nachwytem',4,8,'',2],['Przysiad',4,8,'rampa',2],['Wyciskanie hantli na skosie dodatnim',3,10,'',2],['Wznosy bokiem',3,12,'',1]]},
    {name:'B',ex:[['Wyciskanie leżąc wąsko',3,8,'',2],['Ściąganie drążka podchwytem',4,10,'',2],['Wejścia na skrzynię',3,12,'',2],['Wiosłowanie hantlem jednorącz',3,12,'',2],['Uginanie podudzi leżąc',3,12,'',2]]}],
    extra:{sport:[[],[]],wolverine:[[],[]],sila:[[],[]]}};
  A.T.loadPlan(JSON.stringify(P),true);
  const W=n=>{const c=A.card(n),d=c&&c.querySelector('details.warm');return d?{open:d.open,sum:d.querySelector('summary').textContent,rows:[...d.querySelectorAll('.wrow')].map(r=>r.textContent.trim())}:null};
  let w=W('Podciąganie');ok(w&&w.open&&w.sum==='Rozgrzewka: 2 serie'&&w.rows.every(r=>r==='spokojnie × 3'),'podciąganie jako 1. ćwiczenie dnia: '+JSON.stringify(w));
  w=W('Przysiad');ok(w&&w.open&&/^20 kg × 10/.test(w.rows[0]),'przysiad: pełna drabinka od gryfu (100 kg ostatnio)');
  w=W('Wyciskanie hantli');ok(w&&!w.open&&w.sum==='Rozgrzewka: lekko × 8','skos z hantlami: klatka jeszcze nie pracowała → 1 lekka seria: '+JSON.stringify(w));
  ok(!W('Wznosy'),'izolacja bez serii rozgrzewkowych');
  const txt=n=>(A.card(n).querySelector('.warmok')||{}).textContent||'';
  eq(txt('Wznosy'),'Ćwiczenie nie wymaga rozgrzewki, partia gotowa do ćwiczeń (rozgrzana przy: Wyciskanie hantli na skosie dodatnim).','barki rozgrzane wyciskaniem');
  A.d.querySelector('[data-day="1"]').click();
  w=W('Wyciskanie leżąc wąsko');ok(w&&w.open&&w.rows[0].startsWith('pusty gryf × 10'),'pierwszy bój bez historii: ogólna drabinka');
  ok(W('Ściąganie drążka podchwytem').sum==='Rozgrzewka: lekko × 8','plecy jeszcze nie pracowały');
  ok(W('Wejścia na skrzynię').sum==='Rozgrzewka: bez obciążenia × 8 na nogę','nogi jeszcze nie pracowały');
  ok(!W('Wiosłowanie hantlem'),'plecy rozgrzane ściąganiem drążka');ok(!W('Uginanie podudzi'),'izolacja');
  ok(/partia gotowa do ćwiczeń \(rozgrzana przy: Ściąganie drążka podchwytem\)/.test(txt('Wiosłowanie hantlem')),'wiosłowanie: informacja o rozgrzanej partii');
  ok(/partia gotowa do ćwiczeń \(rozgrzana przy: Wejścia na skrzynię\)/.test(txt('Uginanie podudzi')),'uginanie: nogi rozgrzane skrzynią');
  ok(!txt('Wejścia na skrzynię')&&!txt('Ściąganie drążka podchwytem'),'ćwiczenia z serią rozgrzewkową bez tej informacji');
  const B=app(base({day:1}));await wait(50);const pb=B.card('Podciąganie').querySelector('details.warm');
  ok(pb&&pb.querySelector('summary').textContent==='Rozgrzewka: spokojnie × 3','podciąganie po martwym ciągu: martwy nie rozgrzewa najszerszych');
  eq(A.errs,[]);eq(B.errs,[]);
});

test('Y raise i rozpiętki z hantlami: w bazie, tylne barki, animacja, zamiennik rozpiętek',async()=>{
  const A=app(base());await wait(50);const n='Y raise i rozpiętki z hantlami';
  ok(A.T.G[n]&&A.T.patOf(n)==='rear'&&A.T.musOf(n).bt===1,'wzorzec i partia');ok(A.T.moveAnim(n),'animacja');
  const P={type:'dziennik-plan',v:1,id:'yr',name:'YR',dayPrefix:'',weeks:4,days:[{name:'A',ex:[['Odwrotne rozpiętki na maszynie',3,15,'',1]]}],extra:{sport:[[]],wolverine:[[]],sila:[[]]}};
  A.T.loadPlan(JSON.stringify(P),true);A.d.querySelector('[data-swapopen]').click();ok(A.d.querySelector('[data-swap="0|Y raise i rozpiętki z hantlami"]'),'na liście zamienników');eq(A.errs,[]);
});

test('Rozgrzewka i rozciąganie: każdy ruch ma animację i opis krok po kroku, widoczne w liście i w trakcie',async()=>{
  const A=app(base());await wait(50);const E=x=>A.w.eval(x);
  const MOVES=E('MOVES'),MOVEX=E('MOVEX'),MVNAME=E('MVNAME'),ANIM=E('ANIM');
  Object.keys(MOVES).forEach(m=>{ok(ANIM['w_'+m],'animacja: '+m);eq(MVNAME['w_'+m],MOVES[m][0],'nazwa: '+m);
    ok(MOVEX[m]&&MOVEX[m].how.length>=2&&MOVEX[m].feel&&MOVEX[m].err,'opis: '+m);ok(A.T.moveAnim(MOVES[m][0]),'rysunek: '+m)});
  const r=A.d.querySelector('details.routine');ok(r,'karta rozgrzewki');ok(!r.querySelector('.manim'),'animacje dopiero po rozwinięciu');
  const b=r.querySelectorAll('.mvbtn');eq(b.length,r.querySelectorAll('ol > li').length,'przycisk przy każdym ruchu');
  b[1].click();await wait(10);const r2=A.d.querySelector('details.routine');ok(r2.open,'karta zostaje otwarta');
  eq(r2.querySelectorAll('.manim').length,1,'jedna animacja');ok(r2.querySelector('.mvhow li'),'kroki');ok(/Co czujesz/.test(r2.textContent),'co czuć');
  r2.querySelector('[data-rt=start]').click();await wait(10);const run=A.d.querySelector('section.routine.run');
  ok(run&&run.querySelector('.manim')&&run.querySelector('.mvhow'),'w trakcie: animacja i opis');
  run.querySelector('[data-rt=stop]').click();await wait(10);
  const P=Object.assign({},PLAN,{id:'own',days:PLAN.days.map(d=>Object.assign({},d,{warmup:[['mojruch',30]],stretch:[['oddech',30]]})),moves:{mojruch:['Mój ruch','Opis od trenera.']}});
  A.T.loadPlan(JSON.stringify(P),true);await wait(10);const r3=A.d.querySelector('details.routine');
  ok(/Mój ruch/.test(r3.textContent)&&!r3.querySelector('.mvbtn'),'własny ruch z planu: sam tekst');
  eq(A.errs,[]);
});

test('Widok 3D: przycisk przy animacji, dane ruchu i pliki postaci dla każdego ćwiczenia',async()=>{
  const A=app(base());await wait(50);const E=x=>A.w.eval(x);
  const names=E(`(()=>{const s=new Set();Object.keys(NAMEANIM).forEach(n=>{if(GX(n)&&ANIM[NAMEANIM[n]])s.add(n)});Object.keys(ANIMALT).forEach(n=>{if(GX(n))s.add(n)});return [...s]})()`);
  ok(names.length>70,'ćwiczeń z animacją: '+names.length);
  names.forEach(n=>{const D=A.w.v3dData(n);ok(D&&D.SPL.length>2,'łańcuch: '+n);ok(D.caps.length>0,'opisy: '+n);
    for(let i=1;i<D.cn.length;i++)ok(D.cn[i][0]>=D.cn[i-1][0],'czas rośnie: '+n);
    [0,.3,.5,.8].forEach(x=>{const st=A.w.v3dPose(D,D.T*x);['hp','sh','hd','wrL','wrR','anL','anR','toL','toR'].forEach(k=>ok(st.J[k].every(Number.isFinite),'staw '+k+': '+n));ok(Number.isFinite(st.f),'faza: '+n)})});
  ok(/data-v3dopen="Martwy ciąg klasyczny"/.test(A.w.moveAnim('Martwy ciąg klasyczny')),'przycisk Widok 3D');
  const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
  ['three.min.js','GLTFLoader.js','OrbitControls.js','xbot.glb'].forEach(f=>ok(fs.existsSync(path.join(R,'3d',f)),'plik 3d/'+f));
  ok(/dziennik2-3d-1/.test(fs.readFileSync(path.join(R,'sw.js'),'utf8')),'osobna pamięć 3D w service workerze');
  eq(A.errs,[]);
});

test('Tempo z nagrań: kierunek faz i przebieg prędkości',async()=>{
  const A=app(base());await wait(50);const E=x=>A.w.eval(x);
  const dir=k=>E(`(()=>{const a=ANIM['${k}'];delete a._dir;const n=Object.keys(NAMEANIM).find(n=>NAMEANIM[n]==='${k}')||'${k}';const d=animDir(a,n);return d?d.join(''):'-'})()`);
  eq(dir('squat'),'du','przysiad: najpierw opuszczanie');eq(dir('dead'),'ud','martwy ciąg: najpierw podnoszenie');eq(dir('bench'),'du','wyciskanie: najpierw opuszczanie');
  eq(dir('pulldown'),'ud','ściąganie drążka: najpierw praca');eq(dir('legcurlS'),'ud','uginanie siedząc: najpierw praca');
  const d=E("profE('d',.5)"),u=E("profE('u',.5)");ok(d<.5&&u>.5,'opuszczanie wolniej w 1. połowie, podnoszenie szybciej: '+d.toFixed(2)+' '+u.toFixed(2));
  ok(Math.abs(E("profE('d',0)"))<1e-9&&Math.abs(E("profE('u',1)")-1)<1e-9,'końce');
  for(let x=0;x<1;x+=.05)ok(E(`profE('u',${x+.05})`)>=E(`profE('u',${x})`)-1e-9,'monotoniczny');
  const TL=E("JSON.stringify(animTimeline(ANIM.squat,'Przysiad z pauzą').nodes.filter(n=>n[2]))");ok(JSON.parse(TL).length>=2,'węzły faz oznaczone');
  eq(A.errs,[]);
});

test('Widok 3D: mięśnie — rodzaj pracy grup jak w trybie Anatomia',async()=>{
  const A=app(base());await wait(50);const P=n=>A.w.v3dMusPlan(A.w.v3dData(n));
  const dl=P('Martwy ciąg klasyczny'),sq=P('Przysiad z pauzą'),bp=P('Wyciskanie z pauzą 2 s'),pu=P('Podciąganie nachwytem');
  eq([dl.glutes.wk,dl.glutes.st1],[1,'con'],'martwy ciąg: pośladki główne, skracają się przy podnoszeniu');eq(dl.hams.st1,'con','dwugłowe uda');
  eq([sq.quads.wk,sq.quads.st1],[1,'ecc'],'przysiad: czworogłowe wydłużają się przy schodzeniu');eq(sq.glutes.st1,'ecc','pośladki przy schodzeniu');
  eq([bp.pecs.wk,bp.pecs.st1],[1,'ecc'],'wyciskanie: klatka wydłuża się przy opuszczaniu');eq([pu.lats.wk,pu.lats.st1],[1,'con'],'podciąganie: najszersze');
  const D=A.w.v3dData('Przysiad z pauzą');D.mus=sq;const T=D.TL,at=(m,t)=>A.w.v3dMusAt(D,m,t),mid=w=>(w[0]+w[1])/2;
  eq(at('quads',.1),'rest','przed ustawieniem');eq(at('quads',mid(T.p1[T.p1.length-1])),'ecc','faza 1');eq(at('quads',mid(T.p2[T.p2.length-1])),'con','faza 2');
  eq(at('pecs',mid(T.p1[0])),'rest','mięsień spoza ćwiczenia');
  eq(A.errs,[]);
});

test('Widok 3D: strzałki i kąty — łopatki, biodra, broda, tory ruchu',async()=>{
  const A=app(base());await wait(50);const P=n=>A.w.v3dHintPlan(A.w.v3dData(n)),ks=p=>p.H.map(h=>h.k);
  eq([A.w.v3dKw('Ściągnij łopatki'),A.w.v3dKw('cofaj biodra'),A.w.v3dKw('broda nad drążek'),A.w.v3dKw('nie zadzieraj głowy')].map(k=>k.map(x=>x.k).join()),['scap','hipback','chinup','chin'],'słowa kluczowe');
  const dl=P('Martwy ciąg klasyczny'),pu=P('Podciąganie nachwytem'),sq=P('Przysiad z pauzą');
  ok(ks(dl).includes('scap')&&ks(dl).includes('hipback')&&ks(dl).includes('barpath'),'martwy ciąg: łopatki, biodra, tor sztangi '+ks(dl));
  ok(dl.ang.includes('hip')&&dl.ang.includes('trunk'),'martwy ciąg: kąt biodra i tułowia '+dl.ang);
  ok(ks(pu).includes('chinup')&&pu.ang.includes('elbow'),'podciąganie: broda, łokieć '+ks(pu)+' '+pu.ang);
  ok(sq.ang.includes('knee')&&ks(sq).includes('path'),'przysiad: kolano, tor ruchu');
  dl.H.forEach(h=>ok(Array.isArray(h.w)&&h.w.length,'okno czasu '+h.k));
  eq(A.errs,[]);
});

test('Widok 3D: maszyny — każda maszyna i wyciąg ma swój model',async()=>{
  const A=app(base());await wait(50);const MK=A.w.eval('V3DMK');
  ['Hack squat','Wypychanie nóg na suwnicy','Przywodzenie na maszynie','Odwrotne rozpiętki na maszynie','Wiosłowanie na maszynie','Uginanie podudzi leżąc','Uginanie podudzi siedząc','Ściąganie drążka nachwytem','Wiosłowanie na wyciągu siedząc','Face pull','Prostowanie ramion na wyciągu','Bayesian curl','Wood chopper']
    .forEach(n=>{const D=A.w.v3dData(n);ok(D,'dane '+n);ok(MK.includes(D.key),'model maszyny dla '+n+' ('+D.key+')')});
  ['Wiosłowanie na wyciągu siedząc','Face pull','Ściąganie drążka nachwytem'].forEach(n=>ok(A.w.v3dData(n).pr.some(x=>x[0]==='cable'),'zaczep linki '+n));
  eq(['Wiosłowanie na wyciągu siedząc','Face pull','Prostowanie ramion na wyciągu','Bayesian curl','Wood chopper','Ściąganie drążka poziomo'].map(n=>A.w.v3dData(n).hk),['v','rope','bar','d','d','bar'],'uchwyty wyciągów');
  ['Podciąganie nachwytem','Pompki na poręczach','Lina na rolce','Landmine press','Pompki z obciążeniem'].forEach(n=>ok(MK.includes(A.w.v3dData(n).key),'sprzęt dla '+n));
  eq(A.errs,[]);
});

// sztuczne nagranie z animacji wzorca: punkty sylwetki w pikselach, jak z MediaPipe
function synth(w,R,{reps=3,depth=1,fc=1,head=0,lean=0,fps=15}={}){const fr=[];let t=0;
  const img=p=>[400+fc*p[0]*5,900-p[1]*5,1];
  const pose=f=>{const J=w.v3dAtF(R.D,f),rot=(p,c,a)=>{const s=Math.sin(a*Math.PI/180),k=Math.cos(a*Math.PI/180),d=[p[0]-c[0],p[1]-c[1]];return [c[0]+d[0]*k-d[1]*s,c[1]+d[0]*s+d[1]*k,0]};
    const sh=rot(J.shL,J.hpL,-lean*f),hd=rot(v3(J.hd,sub3(sh,J.shL)),sh,head),el=v3(J.elL,sub3(sh,J.shL)),wr=v3(J.wrL,sub3(sh,J.shL));
    const L=new Array(33).fill(null).map(()=>img(hd));const set=(ix,p)=>ix.forEach(i=>L[i]=img(p));
    set([0],v3(hd,[4,0,0]));set([7,8],hd);set([11,12],sh);set([13,14],el);set([15,16],wr);set([23,24],J.hpL);set([25,26],J.knL);set([27,28],J.anL);set([29,30],v3(J.anL,[-3,-1,0]));set([31,32],J.toL);return L};
  const v3=(p,q)=>[p[0]+q[0],p[1]+q[1],0],sub3=(p,q)=>[p[0]-q[0],p[1]-q[1],0];
  for(let i=0;i<fps;i++){fr.push({t,lm:pose(0),w:null});t+=1/fps}
  for(let r=0;r<reps;r++)for(let i=0;i<45;i++){const f=depth*(1-Math.cos(i/45*2*Math.PI))/2;fr.push({t,lm:pose(f),w:null});t+=1/fps}
  for(let i=0;i<fps;i++){fr.push({t,lm:pose(0),w:null});t+=1/fps}
  return fr}
test('Porównanie z nagraniem: powtórzenia, zakres, tułów, głowa, kierunek kamery',async()=>{
  const A=app(base({profile:'Wzrost 189 cm'}));await wait(50);const w=A.w;
  const run=(n,o)=>{const R=w.cmpRef(n);return w.cmpAnalyze(synth(w,R,o),R,{profile:'Wzrost 189 cm'})},bad=r=>r.notes.filter(x=>x.w).map(x=>x.t).join(' | ');
  const sq=run('Przysiad');eq(sq.reps.length,3,'przysiad: 3 powtórzenia');ok(!/Niepełny|pochylony|Głowa|Broda/.test(bad(sq)),'wzorzec bez uwag: '+bad(sq));
  ok(sq.R.keys.includes('knee')&&sq.R.keys.includes('trunk'),'przysiad: kolano i tułów '+sq.R.keys);
  const left=run('Przysiad',{fc:-1});eq([left.reps.length,left.fc],[3,-1],'nagranie z drugiej strony');ok(!/Niepełny|Głowa/.test(bad(left)),bad(left));
  ok(/Niepełny zakres: kolano/.test(bad(run('Przysiad',{depth:.55}))),'płytki przysiad');
  ok(/Głowa odchylona/.test(bad(run('Przysiad',{head:25}))),'głowa w tył');ok(/Broda opuszczona/.test(bad(run('Przysiad',{head:-25}))),'broda w dół');
  ok(/Tułów bardziej pochylony/.test(bad(run('Przysiad',{lean:20}))),'pochylenie tułowia');
  const dl=run('Martwy ciąg klasyczny');eq(dl.reps.length,3,'martwy ciąg: 3 powtórzenia');ok(!/Niepełny|Głowa|Broda|Sztanga/.test(bad(dl)),'martwy ciąg wzorzec: '+bad(dl));
  const bp=run('Wyciskanie touch and go');eq(bp.reps.length,3,'wyciskanie: 3 powtórzenia');ok(bp.R.keys.includes('elbow'),'wyciskanie: łokieć');
  const pu=run('Podciąganie nachwytem');eq(pu.reps.length,3,'podciąganie: 3 powtórzenia');
  ok(/Nie widać sylwetki/.test(w.cmpAnalyze([{t:0,lm:null}],w.cmpRef('Przysiad')).err),'brak sylwetki');
  ['pose.js','pose_solution_simd_wasm_bin.wasm','pose_solution_wasm_bin.wasm','pose_solution_packed_assets.data','pose_web.binarypb','pose_landmark_full.tflite','LICENSE-mediapipe.txt'].forEach(f=>ok(fs.existsSync(path.join(__dirname,'..','pose',f)),'plik pose/'+f));
  ok(/data-cmpopen="Przysiad"/.test(w.moveAnim('Przysiad')),'przycisk Porównaj z nagraniem');
  eq(A.errs,[]);
});

// ---------- zmiany w Dzienniku 2 ----------
test('osobna aplikacja: dane starej są tylko czytane',async()=>{
  const old=JSON.stringify(base());const dom=app(null);const w=dom.w;await wait(50);
  w.localStorage.setItem('dziennik-silowy-v1',old);w.localStorage.setItem('dziennik-gh','{"token":"stary"}');dom.T.render();
  dom.d.querySelector('[data-oldcopy]').click();eq(dom.T.S.sessions.length,2,'skopiowane treningi');eq(dom.T.S.plan,'tst','plan i pozycja');
  dom.T.S.sessions.pop();dom.T.save();dom.d.querySelector('[data-tab=kopia]').click();
  eq(w.localStorage.getItem('dziennik-silowy-v1'),old,'stara pamięć bez zmian');eq(w.localStorage.getItem('dziennik-gh'),'{"token":"stary"}');
  const sw=fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');ok(/startsWith\('dziennik2-'\)/.test(sw),'service worker kasuje tylko własną pamięć');
  ok(!/contents\/dziennik\.json|ghPut\('(dziennik|eksport)/.test(HTML),'żadnych zapisów do plików starej aplikacji');eq(dom.errs,[]);
});
test('usunięty trening nie wraca po synchronizacji, ale wraca z ręcznie wczytanej kopii',async()=>{
  const st=base({tab:'historia'}),full=JSON.stringify({sessions:st.sessions}),files={'v2/dziennik.json':full},log=[];
  const A=app(st,{gh:GH,fetch:ghMock(files,log)});await wait(50);
  A.d.querySelector('[data-del="1"]').click();A.d.querySelector('[data-del="1"]').click();eq(A.T.S.sessions.length,1);
  await A.T.ghSync(true);await A.T.ghSync(true);eq(A.T.S.sessions.length,1,'nie wrócił');eq(JSON.parse(files['v2/dziennik.json']).sessions.length,1,'kopia też bez niego');
  A.T.importAny(full);eq(A.T.S.sessions.length,2,'ręczne wczytanie przywraca');eq(A.errs,[]);
});
test('link z planem: pytanie o zgodę i brak obcego HTML',async()=>{
  const P=JSON.parse(JSON.stringify(PLAN));P.id='zly';P.name='X <img id="probe" src=x>';P.guide={'Obce "ćw" <b id=probe2>':[['quads'],[],'a<script>b','c']};
  const open=async yes=>{const A=app(base());await wait(30);A.w.confirm=()=>yes;A.w.location.hash='#plan='+b64(JSON.stringify(P));A.w.hashImport();return A};
  const N=await open(false);eq(N.T.S.plan,'tst','odmowa: nic się nie zmienia');ok(!N.S()?.userPlans?.zly);
  const Y=await open(true);eq(Y.T.S.plan,'zly');Y.d.querySelectorAll('[data-tab]').forEach(b=>{b.click();ok(!Y.d.querySelector('#probe,#probe2'),'brak wstrzykniętego elementu')});
  eq(Y.T.clean({note:{txt:'a < b'},n:'<i>'}),{note:{txt:'a < b'},n:'‹i›'},'komentarze bez zmian');eq(Y.errs,[]);
});
test('odczyt uwag: rozpoznane rodzaje i wpływ na podpowiedź',async()=>{
  const A=app(base());await wait(50);const k=(txt,tags=[])=>A.T.noteRead({txt,tags}).k;
  eq(k('Zostać przy tym ciężarze za tydzień, mała dynamika'),'hold');eq(k('Bolało kolano przy zejściu'),'bol');eq(k('Bez bólu, lekko'),null);eq(k('Nie boli już'),null);
  eq(k('Oderwałem biodra od ławki'),'tech');eq(k('nie dokładaj'),'hold');eq(k('za ciężko'),'hold');eq(k('Końcówka była ciężka'),null);eq(k('',['powt']),'powt');eq(k('Krótki sen'),null);
  const st=base();st.sessions[0].ex[0].note={tags:[],txt:'Zostań przy tym ciężarze'};const B=app(st);await wait(50);
  eq(B.ph('Przysiad'),'100 100 100 100','uwaga zatrzymuje dokładanie');const c=B.card('Przysiad');ok(/Z twojej ostatniej uwagi/.test(c.querySelector('.hint').textContent)&&/Zostań przy tym ciężarze/.test(c.querySelector('.last').textContent),'powód i cytat');eq(B.errs,[]);
});
test('nowy blok: ciężar uwzględnia zapas',async()=>{
  const A=app(base());await wait(50);const L=(o={})=>Object.assign({sets:[90,95,100].map(w=>({w,r:8})),reps:8,rirA:1,rirT:1,nb:true},o);
  eq(A.T.suggest(['Przysiad',3,6,'rampa'],L(),false,3).map(x=>x.w),[90,97.5,102.5],'8 powt. z zapasem 1 → 6 powt. z zapasem 2');
  eq(A.T.suggest(['Przysiad',3,8,'rampa'],L(),false,3).map(x=>x.w),[87.5,92.5,97.5],'ten sam zakres: lżejszy start');
  eq(A.T.suggest(['Przysiad',3,8,'rampa'],L({nb:false}),false,1).map(x=>x.w),[92.5,97.5,102.5],'w trakcie bloku zwykły krok');
  eq(A.T.suggest(['Przysiad',3,8,'rampa'],L({nb:false,rirA:0}),false,1).map(x=>x.w),[90,95,100],'zapas 0 przy planie 1: bez dokładania');
  eq(A.T.suggest(['Wood chopper',3,15,''],{sets:[25,25,25].map(w=>({w,r:12})),reps:12,rirA:1,rirT:1},false,1)[0].w,22.5,'12 → 15 powtórzeń: lżej');
});
test('małe hantle: powtórzenia przed ciężarem',async()=>{
  const A=app(base());await wait(50);const g=(r,o={})=>A.T.suggest(['Wznosy bokiem',3,15],Object.assign({sets:[1,2,3].map(()=>({w:12,r})),reps:15,rirA:1,rirT:1.5},o),false,1.5,12)[0];
  eq([g(15).w,g(15).r],[12,16]);eq([g(20).w,g(20).up],[14,true]);ok(g(20).r>=12&&g(20).r<=15,'po skoku w zakresie');eq(g(14).w,12,'niepełne serie: ten sam ciężar');
});
test('lżejszy tydzień obejmuje dodatki celu, a bilans pokazuje zwykły tydzień',async()=>{
  const st=gstate();const A=app(st);await wait(50);const it=A.T.dayEx('blk',0).find(x=>x.ex[0]==='Wznosy bokiem');eq([it.ex[1],it.light],[2,true]);
  const v=A.T.volume('blk');A.T.S.week=1;eq(v,A.T.volume('blk'),'bilans jak w zwykłym tygodniu');
});
test('postęp w ćwiczeniach na max i ćwiczenia bez próby dołożenia nie są zastojem',async()=>{
  const A=app(gstate());await wait(50);const h=A.T.exHist('Ab wheel','blk');ok(h.prog>0&&!h.stalled,'ab wheel rośnie: '+h.prog);
  const w=A.T.exHist('Wznosy bokiem','blk');ok(w.stalled&&w.idle,'wznosy: stały komplet');ok(A.T.exHist('Powell raises','blk').stalled&&!A.T.exHist('Powell raises','blk').idle,'powell: prawdziwy zastój');
});
test('generator nie usuwa jedynego skłonu, a ocena zgłasza jego brak',async()=>{
  const st=gstate();st.sessions.forEach(s=>s.dur+=1500);const A=app(st);await wait(50);
  const r=A.T.genPlan(),pats=r.plan.days.flatMap(d=>d.ex.map(x=>A.T.patOf(x[0])));['squat','dead','hinge','ham','bench','ohp','vpull','hpull'].forEach(p=>ok(pats.includes(p),'wzorzec zostaje mimo braku czasu: '+p));
  const S=A.T.S;S.userPlans[r.plan.id]=r.plan;A.w.eval('installAll()');const bad=JSON.parse(JSON.stringify(r.plan));bad.id='bez';bad.days.forEach(d=>d.ex=d.ex.filter(x=>A.T.patOf(x[0])!=='hinge'));
  const a=A.T.evalPlan(r.plan,{cur:r.plan.id}),b=A.T.evalPlan(bad,{cur:r.plan.id});ok(b.issues.some(x=>x.lv==='err'&&/skłon/.test(x.t)),'błąd: brak skłonu');ok(b.score<a.score,'plan bez skłonu ma niższą ocenę');
});
test('kolejność: w bloku siły boje przed podciąganiem',async()=>{
  const st=gstate();st.userPlans=JSON.parse(JSON.stringify(st.userPlans));st.userPlans.blk.days[0].ex.unshift(['Podciąganie nachwytem',4,8,'',[2,2,1,3]]);st.swaps={};
  const A=app(st);await wait(50);const at=idx=>A.T.genPlan({macro:{m:idx?{id:'c',goals:{}}:null,idx}}).plan.days[0].ex.map(x=>x[0]);
  eq(at(1)[0],'Przysiad');eq(at(0)[0],'Podciąganie nachwytem','akumulacja: priorytet może być pierwszy');
});

// ---------- poprawki po niezależnym przeglądzie ----------
// trening przez ekran: ✓ na wszystkich seriach (podpowiedzi z pól), zapas w ostatniej serii, zapis; potem data cofnięta, żeby kolejne treningi miały kolejne dni
const E2E={type:'dziennik-plan',v:1,id:'e2e',name:'E2E',sub:'',dayPrefix:'',weeks:4,light:{weeks:[4]},days:[{name:'A',ex:[['Przysiad',3,8,'rampa',[3,2,1,3]],['Face pull',3,12,'',[1,1,1,3]],['Podciąganie nachwytem',4,8,'',[2,2,1,3]]]}],
  extra:{sport:[[['Wznosy bokiem',3,12,9,null]]],wolverine:[[]],sila:[[]]}};
const train=(A,n,rir,fix)=>{const c=A.card(n);if(fix)fix(c);[...c.querySelectorAll('.set [data-ok]')].forEach(b=>b.click());
  if(rir!=null)[...A.card(n).querySelectorAll('[data-rir]')].find(b=>b.dataset.rir.endsWith('|'+rir)).click();};
const finish=(A,ago)=>{A.d.querySelector('#finish').click();A.d.querySelector('#finish').click();const L=A.T.S.sessions.at(-1);L.date=iso(now-ago*day);A.T.S.post=null;A.T.save();A.T.render();return L};
const fields=(A,n)=>[...A.card(n).querySelectorAll('.set')].map(r=>[r.querySelector('[data-k=w]'),r.querySelector('[data-k=r]')].map(i=>i?i.placeholder:'').join('x'));
const e2eS=(ex,over={})=>({plan:'e2e',week:1,day:0,tab:'trening',goal:'sport',migs:['m1026'],userPlans:{e2e:E2E},sessions:[{date:iso(now-60*day),plan:'e2e',week:3,day:0,cycle:1,label:'A',ex}],cycles:{e2e:1},...over});

test('ścieżka: wznosy bokiem (dodatek celu) idą w górę przez kolejne treningi',async()=>{
  const A=app(e2eS([{name:'Wznosy bokiem',sets:[1,2,3].map(()=>({w:14,r:9,rir:1}))}]));await wait(50);const seen=[];
  for(let k=0;k<9;k++){A.T.S.week=1+k%3;A.T.render();seen.push(fields(A,'Wznosy')[0]);train(A,'Wznosy',1);finish(A,50-k*3)}
  eq(seen,['14x10','14x11','14x12','14x13','14x14','16x9','16x10','16x11','16x12'],'powtórzenia, potem ciężar');
  // bez zapasu: powtórzenia stoją
  A.T.S.week=1;A.T.render();train(A,'Wznosy',0);finish(A,20);A.T.S.week=2;A.T.render();ok(fields(A,'Wznosy')[0].startsWith('16x'),'bez zapasu ciężar zostaje: '+fields(A,'Wznosy')[0]);eq(A.errs,[]);
});
test('ścieżka: zakres 12–15 rusza też od 12 i 13 powtórzeń',async()=>{
  for(const r of [12,13]){const st=e2eS([{name:'Wznosy bokiem',sets:[1,2,3].map(()=>({w:12,r,rir:1}))}]);st.userPlans=JSON.parse(JSON.stringify(st.userPlans));st.userPlans.e2e.extra.sport[0]=[['Wznosy bokiem',3,15,12,null]];
    const A=app(st);await wait(30);eq(fields(A,'Wznosy')[0],'12x'+(r+1));ok(!/Nowy zakres/.test(A.card('Wznosy').querySelector('.hint').textContent),'to nie jest nowy zakres')}
});
test('ścieżka: gorszy dzień nie zalicza się do progresji',async()=>{
  const A=app(e2eS([{name:'Przysiad',sets:[90,95,100].map((w,i)=>({w,r:8,rir:i===2?2:undefined}))}]));await wait(50);A.T.S.week=2;A.T.render();
  train(A,'Przysiad',2);const w1=A.ph('Przysiad');A.T.S.notes['e2e-2-0']={0:{tags:['zle'],txt:''}};finish(A,10);A.T.S.week=2;A.T.render();
  eq(A.ph('Przysiad'),w1.replace(/↑/g,''),'te same ciężary, bez dokładania');ok(/gorszy dzień/.test(A.card('Przysiad').querySelector('.hint').textContent));
});
test('podwójny krok najwyżej 7,5% ciężaru',async()=>{
  const A=app(base());await wait(30);const g=(n,w,r)=>A.T.suggest([n,3,r,'',1],{sets:[1,2,3].map(()=>({w,r})),reps:r,rirA:3,rirT:1},false,1)[0].w;
  eq([g('Wood chopper',25,15),g('Face pull',27.5,15),g('Wejścia na skrzynię',26,10),g('OHP',40,8)],[27.5,30,28,42.5],'małe ciężary: zwykły krok');
  eq([g('Przysiad',100,8),g('OHP',70,8)],[105,75],'duże ciężary: podwójny, nie potrójny');
});
test('podciąganie: lżejszy tydzień lżejszy, a po treningu bez zapasu bez zjazdu',async()=>{
  const set=a=>[{name:'Podciąganie nachwytem',sets:a.map((r,i)=>({w:null,r,rir:i===3?0:undefined}))}];
  const A=app(e2eS(set([8,8,8,7]),{week:4}));await wait(30);const L=fields(A,'Podciąganie').map(x=>+x.split('x')[1]);eq(L,[5,5,5],'lżejszy tydzień');
  const B=app(e2eS(set([8,8,8,5]),{week:2}));await wait(30);const Z=fields(B,'Podciąganie').map(x=>+x.split('x')[1]);eq(Z,[7,7,7,5],'osobny cel na serię');ok(!/kg/.test(B.card('Podciąganie').querySelector('.hint').textContent),'bez rady o kilogramach');
});
test('test: trójka z zapasem potwierdza wynik, a nowy cykl nie startuje ze spadkiem',async()=>{
  const p=JSON.parse(JSON.stringify(E2E));p.id='tt';p.test={weeks:[4]};p.light={weeks:[]};
  const hard={date:iso(now-9*day),plan:'tt',week:3,day:0,cycle:1,label:'A',ex:[{name:'Przysiad',sets:[90,95,100].map((w,i)=>({w,r:8,rir:i===2?1:undefined}))}]};
  const A=app({plan:'tt',week:4,day:0,tab:'trening',goal:'sport',migs:['m1026'],userPlans:{tt:p},sessions:[hard],macros:[{id:'c1',n:1,created:iso(now-80*day),plans:['x1','x2','tt'],goals:{Przysiad:{base:125,goal:130}}}]});await wait(50);
  const c=A.card('Przysiad');eq(c.querySelectorAll('[data-rirq]').length,1,'jedno pytanie o zapas');ok(c.querySelector('[data-rirq]').previousElementSibling.dataset.set==='0'||/\|0\|/.test(c.querySelector('[data-rir]').dataset.rir),'przy trójce');
  train(A,'Przysiad',2);finish(A,1);const m=A.T.S.macros[0],r=A.T.macroRows(m)[0];ok(r.test>=r.now-2.5,`test ${r.test} najwyżej jeden krok pod ${r.now}`);
  A.T.S.sessions.at(-1).ex[0].sets.forEach(x=>delete x.rir);A.T.S.sessions.at(-1).ex[0].sets[0].w=95;const g=A.T.macroGoals(p).Przysiad;ok(!/-|−/.test(g.why),'słabszy test nie daje ujemnego przyrostu: '+g.why);
});
test('ból: jedno źródło, termin ważności, boje tylko za zgodą',async()=>{
  const mk=(n,ago,note)=>{const st=gstate();const s=st.sessions.filter(x=>x.ex.some(e=>e.name===n));const q=JSON.parse(JSON.stringify(s[0]));q.date=iso(now-ago*7*day);q.ex=q.ex.filter(e=>e.name===n);q.ex[0].note=note;st.sessions.push(q);st.sessions.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));return st};
  const names=p=>p.days.flatMap(d=>d.ex.map(x=>x[0])),tag={tags:['bol'],txt:''},txt={tags:[],txt:'Bolało mnie kolano'};
  for(const n of [tag,txt]){const A=app(mk('Przysiad',2,n));await wait(40);const r=A.T.genPlan();ok(names(r.plan).includes('Przysiad'),'bój nie znika po cichu');ok(r.ev.issues.some(x=>/Przysiad.*ból/.test(x.t)),'ostrzeżenie');
    ok(!names(A.T.genPlan({pain:{Przysiad:'swap'}}).plan).includes('Przysiad'),'zamiana na życzenie');
    A.w.eval('genOpen()');const b=[...A.d.querySelectorAll('[data-genpain]')];eq(b.length,2,'pytanie w podglądzie');b[1].click();ok(/Przysiad →/.test(A.d.querySelector('#view').textContent));eq(A.errs,[])}
  const D=app(mk('Martwy ciąg klasyczny',2,tag));await wait(40);ok(!names(D.T.genPlan({pain:{'Martwy ciąg klasyczny':'swap'}}).plan).some(x=>/deficyt/.test(x)),'nie na trudniejszy wariant');
  const has=async(ago,note)=>{const A=app(mk('Wood chopper',ago,note));await wait(30);return names(A.T.genPlan().plan).includes('Wood chopper')};
  eq([await has(2,tag),await has(2,txt),await has(12,tag)],[false,false,true],'pomocnicze: 8 tygodni przerwy, potem może wrócić');
});
test('uwagi: przeczenia, kilka członów, liczby',async()=>{
  const A=app(base());await wait(30);const k=(txt,o={})=>A.T.noteRead({txt,tags:[],...o}).k;
  const T={bol:['Zabolało mnie kolano','Pobolewa łokieć','Dyskomfort w barku','Kłucie w łokciu','bloi mnie kolano','Nie bolało kolano, ale bolał bark','Bez bólu w kolanie, za to ból w barku','Kolano bolało, bark nie bolał','Naciągnąłem przywodziciel'],
    hold:['Zostać na 72,5','Zostaję przy 72,5 kg','zostawić ciężar','nie dokładam jeszcze','ten sam ciężar','za ciężko','Zostań przy tym ciężarze'],
    tech:['plecy się zaokrągliły','Oderwałem biodra od ławki','nie dociągałem w ostatniej serii'],
    null:['nie za ciężko','Nie było za ciężko, dołożyć','Nie ma sensu trzymać ciężaru, dokładam','nie oderwałem bioder tym razem','nie bujałem się wcale','bez bólu i kłucia','nic nie boli','przestało boleć','zostały 2 powtórzenia w zapasie','zostaje 2 w zapasie','nie do końca się wyspałem','dwie serie tym samym ciężarem','ciągnie w pachwinie']};
  Object.entries(T).forEach(([w,a])=>a.forEach(t=>eq(String(k(t)),w,t)));
  eq([k('Bolało kolano',{pain:false}),k('ciągnie w pachwinie',{pain:true})],[null,'bol'],'odpowiedź użytkownika jest ważniejsza niż słowa');
  A.T.S.notes['tst-2-0']={0:{tags:[],txt:'ciągnie w pachwinie'}};A.T.render();const q=A.card('Przysiad').querySelectorAll('[data-notepain]');eq(q.length,2,'przy wątpliwości pytanie');q[0].click();eq(A.T.S.notes['tst-2-0'][0].tags,['bol']);
});
test('import: obce znaczniki i uszkodzone treningi',async()=>{
  const A=app(base());await wait(30);const x=sesA(now-day,2,[[100,8]],[[80,8]]),y=sesB(now-2*day,2),z=JSON.parse(JSON.stringify(x));z.date=iso(now-3*day);
  x.ex[0].note={tags:['<img id=probe src=x>','bol'],txt:'a < b'};delete y.ex[0].sets;z.ex[0].sets=['x'];
  A.T.importAny(JSON.stringify({sessions:[x,y,z]}));eq(A.T.S.sessions.length,3,'tylko poprawny trening');ok(/Pominięto uszkodzone: 2/.test(A.toast()),A.toast());eq(A.T.S.sessions.at(-1).ex[0].note,{tags:['bol'],txt:'a < b'});
  A.T.S.sessions.at(-1).ex[0].note.tags.push('<img id=probe src=x>');['historia','postepy','trening'].forEach(t=>{A.d.querySelector(`[data-tab=${t}]`).click();ok(!A.d.querySelector('#probe'),'bez wstrzykniętego HTML: '+t)});eq(A.errs,[]);
  const bad=base();delete bad.sessions[1].ex[0].sets;const B=app(bad);await wait(30);ok(B.d.querySelectorAll('.ex').length>3,'uszkodzona pamięć nie blokuje ekranu');eq(B.errs,[]);
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),js=/<script>([\s\S]*?)<\/script>/.exec(html)[1],sp=/script-src ([^;]*)/.exec(html)[1];
  ok(!/unsafe-inline|'unsafe-eval'/.test(sp)&&sp.includes(require('crypto').createHash('sha256').update(js,'utf8').digest('base64')),'zasady strony pozwalają tylko na skrypt aplikacji');
});
test('synchronizacja: usunięcie na dwóch telefonach, kardio i zapis w trakcie wysyłania',async()=>{
  const st=base({cardio:[{d:iso(now-3*day),type:'Rower',min:30}]}),files={'v2/dziennik.json':JSON.stringify({sessions:st.sessions,cardio:st.cardio})},f=ghMock(files,[]),cp=()=>JSON.parse(files['v2/dziennik.json']);
  const A=app(JSON.parse(JSON.stringify(st)),{gh:GH,fetch:f}),B=app(JSON.parse(JSON.stringify(st)),{gh:GH,fetch:f});await wait(40);A.d.querySelector('[data-tab=historia]').click();
  for(const q of ['[data-del="1"]','[data-cdel="0"]']){A.d.querySelector(q).click();A.d.querySelector(q).click()}
  await A.T.ghSync(true);eq([A.T.S.sessions.length,A.T.S.cardio.length],[1,0],'na telefonie A nie wraca');await B.T.ghSync(true);await wait(20);
  eq([B.T.S.sessions.length,B.T.S.cardio.length,cp().sessions.length,cp().cardio.length],[1,0,1,0],'usunięcie przeszło na telefon B i nie wróciło do chmury');
  const C=app(null,{gh:GH,fetch:f});await wait(30);C.T.importAny(files['v2/dziennik.json']);eq([C.T.S.sessions.length,C.T.S.cardio.length],[1,0],'nowy telefon');
  // ręczne przywrócenie wygrywa z usunięciem, także po synchronizacji drugiego telefonu
  A.T.importAny(JSON.stringify({sessions:st.sessions}));await A.T.ghSync(true);await B.T.ghSync(true);await wait(700);eq([A.T.S.sessions.length,B.T.S.sessions.length],[2,2],'przywrócony wszędzie');
  // wyścig
  const slow=async(u,o={})=>{if(o.method==='PUT')await wait(120);return f(u,o)};const E=app(JSON.parse(JSON.stringify(st)),{gh:GH,fetch:slow});await wait(30);const p=E.T.ghSync(true);await wait(60);
  E.d.querySelectorAll('.set [data-ok]')[0].click();E.d.querySelector('#finish').click();E.d.querySelector('#finish').click();const n=E.T.S.sessions.length;await p;eq(E.T.ghCfg().dirty,1,'kopia jeszcze nieaktualna');await wait(1600);
  eq([cp().sessions.length,E.T.ghCfg().dirty],[n,0],'trening zapisany w trakcie trafił do chmury');
});
test('zastój: ten sam wynik z większym zapasem to postęp',async()=>{
  const st=gstate();const s=st.sessions.filter(x=>x.ex.some(e=>e.name==='Powell raises'));[0,1,1].forEach((r,i)=>{const e=s[i].ex.find(e=>e.name==='Powell raises');e.sets=[14,14,14].map((w,k)=>({w,r:k===2&&i===2?11:12,rir:k===2?r:undefined}))});
  const A=app(st);await wait(30);eq(A.T.exHist('Powell raises','blk').stalled,false);s[1].ex.find(e=>e.name==='Powell raises').sets[2].rir=0;const B=app(st);await wait(30);eq(B.T.exHist('Powell raises','blk').stalled,true,'bez wzrostu zapasu: zastój');
});
test('generator: dzień ponad 2 h jest skracany, ale podstawowe wzorce zostają',async()=>{
  const st=gstate();st.sessions.forEach(s=>s.dur+=3000);const A=app(st);await wait(40);const r=A.T.genPlan(),e=r.ev.est.map(x=>Math.round(x/60)),X=r.plan.extra.sport;
  ok(e[1]<=120&&e[2]<=120,'dni B i C do 2 h: '+e);ok(r.plan.gen.why.some(w=>/przekraczał 2 h/.test(w.t)),'powód usunięcia');
  // dzień A: najpierw serie pomocniczych do 2, jedyny skłon zostaje, nawet gdy dzień jest trochę ponad 2 h
  const rdl=r.plan.days[0].ex.find(x=>x[0]==='Rumuński martwy ciąg');ok(rdl&&rdl[1]===2,'jedyny skłon zostaje z 2 seriami');
  const c=r.plan.days.flatMap(d=>d.ex.map(x=>x[0]));ok(c.includes('Ab wheel')&&!c.includes('Hollow body'),'rosnące ćwiczenie na brzuch zastępuje to, które stoi: '+c);
});
test('ponowne kopiowanie ze starej: nowszy trening przesuwa też tydzień i dzień',async()=>{
  const A=app(base({week:2,day:0}));await wait(30);const o=base({week:2,day:1});o.sessions.push(sesA(now-day,2,[[100,8]],[[80,8]]));A.w.localStorage.setItem('dziennik-silowy-v1',JSON.stringify(o));
  A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('[data-oldcopy]').click();eq([A.T.S.sessions.length,A.T.S.week,A.T.S.day],[3,2,1]);
});

// ---- drugi przegląd ----
const st4=(w,r,k,rir)=>Array.from({length:k},(_,i)=>({w,r,...(i===k-1&&rir!=null?{rir}:{})}));
const P2=(id,ex,over={})=>Object.assign({type:'dziennik-plan',v:1,id,name:id,sub:'',dayPrefix:'',weeks:4,light:{weeks:[4]},days:[{name:'A',ex}],extra:{sport:[[]],wolverine:[[]],sila:[[]]}},over);
const S2=(plan,week,ago,ex,note)=>({date:iso(now-ago*day),plan,week,day:0,cycle:1,label:'A',ex:Object.entries(ex).map(([name,sets])=>({name,sets,...(note?{note}:{})}))});
const st2=(plan,week,plans,sessions,over={})=>Object.assign({plan,week,day:0,tab:'trening',goal:'sport',migs:['m1026'],userPlans:Object.fromEntries(plans.map(p=>[p.id,p])),sessions},over);
test('R1 nowy blok chce więcej zapasu: 6 → 5 powtórzeń bez dokładania',async()=>{
  const n='Martwy ciąg klasyczny',A=app(st2('b2',1,[P2('b1',[[n,4,6,'rampa',[2,2,1,3]]]),P2('b2',[[n,4,5,'rampa',[3,2,1,3]]])],[S2('b1',3,5,{[n]:[100,105,110,115].map((w,i)=>({w,r:6,...(i===3?{rir:1}:{})}))})]));await wait(40);
  eq(A.ph(n),'100 105 110 115');eq(A.errs,[]);
});
test('R3 ból w pomocniczym: w nowym bloku nie ma trudniejszego ruchu dla tego samego miejsca',async()=>{
  for(const [old,n,bad] of [['Uginanie podudzi leżąc','Rumuński martwy ciąg',['Good morning','Martwy ciąg z deficytu','Nordic curl']],[null,'Wyciskanie leżąc wąsko',['JM press']]]){
    const s=old?JSON.parse(JSON.stringify(gstate()).split(old).join(n)):gstate();const L=s.sessions.filter(x=>x.ex.some(e=>e.name===n)).pop();L.date=iso(now-3*day);L.ex.find(e=>e.name===n).note={tags:['bol'],txt:''};
    const A=app(s);await wait(40);const g=A.T.genPlan().plan,all=g.days.flatMap(d=>d.ex.map(x=>x[0]));ok(!all.includes(n),n+' wypada');eq(all.filter(x=>bad.includes(x)),[],n)}
});
test('R4 stałe wyniki to zerowy przyrost cyklu',async()=>{
  const n='Przysiad',a=P2('c1a',[[n,4,8,'',2]]),z=P2('c1z',[[n,4,8,'',2]]),t=P2('c1t',[[n,4,8,'',2]],{light:{weeks:[]},test:{weeks:[4]}});
  const ses=[S2('z0',2,75,{[n]:st4(100,8,4)}),S2('c1a',1,60,{[n]:st4(100,8,4)}),S2('c1z',1,35,{[n]:st4(100,8,4,1)}),{...S2('c1t',4,2,{[n]:[{w:115,r:3,rir:1,top:true}]})}];
  const A=app(st2('c1t',4,[P2('z0',[[n,4,8,'',2]]),a,z,t],ses,{macros:[{id:'c1',n:1,created:iso(now-60*day),plans:['c1a','c1z','c1t'],goals:{[n]:{base:126.5,goal:130}}}]}));await wait(40);
  const r=A.T.macroRows(A.T.S.macros[0])[0],gain=(Math.max(r.test,r.now)-r.base)/r.base;ok(gain<.01,'przyrost '+(gain*100).toFixed(1)+'%');
});
test('R4b nowy cykl nie jest przeliczany drugi raz, a stary raz',async()=>{
  const A=app(gstate());await wait(40);A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('[data-gen]').click();A.d.querySelector('[data-genok]').click();A.T.save();const g=A.S().macros[0];eq(g.mr,1);
  const B=app(A.S());await wait(40);eq(B.T.S.macros[0].goals,g.goals);
  const o=A.S();delete o.macros[0].mr;Object.values(o.macros[0].goals).forEach(x=>{x.base-=5;x.goal-=5});const C=app(o);await wait(40);C.T.save();const D=app(C.S());await wait(40);eq(D.T.S.macros[0].goals,C.T.S.macros[0].goals,'drugie otwarcie bez zmian');eq(C.T.S.macros[0].mr,1);
});
test('R5 zastój: inny cel powtórzeń albo rosnący zapas to nie zastój, a prawdziwy zastój zostaje',async()=>{
  const n='Przysiad',p6=P2('p6',[[n,4,6,'',2]]),p5=P2('p5',[[n,4,5,'',2]]),f=async s=>{const A=app(st2('p5',2,[p6,p5],s));await wait(30);return !!A.T.stallInfo(n)};
  eq(await f([S2('p6',3,21,{[n]:st4(140,6,4,1)}),S2('p5',1,14,{[n]:st4(142.5,5,4,1)}),S2('p5',2,7,{[n]:st4(142.5,5,4,1)})]),false,'6 i 5 powtórzeń');
  const s=(...r)=>r.map((q,i)=>S2('p5',i+1,21-7*i,{[n]:st4(100,5,4,q)}));
  const l=(...r)=>r.map((q,i)=>S2('p5',i%3+1,42-7*i,{[n]:st4(100,5,4,q)}));
  eq(await f(s(0,1,2)),false,'zapas rośnie');eq(await f(s(1,1,1)),false,'3 treningi to za mało');eq(await f(l(0,0,0,1,1,2)),false,'zapas rośnie przez 5 tygodni');
  eq(await f(l(1,1,1,1,1,1)),true,'prawdziwy zastój');eq(await f(l(null,null,null,null,null,null)),true,'prawdziwy zastój bez zapasu');
});
test('R6 trzeci blok: rosnący zapas nie wymienia ćwiczenia, a prawdziwy brak postępu tak',async()=>{
  const n='Wejścia na skrzynię',f=async rir=>{const s=gstate(),old=[1,2].flatMap(b=>JSON.parse(JSON.stringify(s.sessions)).map(x=>({...x,plan:'st'+b,date:iso(Date.parse(x.date)-(3-b)*28*day)})));
    s.userPlans={...s.userPlans,st1:{...GP,id:'st1'},st2:{...GP,id:'st2'}};s.sessions=[...old,...s.sessions];const c={};
    s.sessions.forEach(x=>x.ex.filter(e=>e.name===n).forEach(e=>{const k=c[x.plan]=(c[x.plan]||0)+1;e.sets=st4(24,10,3,rir(x.plan,k-1))}));
    const A=app(s);await wait(40);return A.T.genPlan().plan.gen.why.map(x=>x.t).filter(t=>t.startsWith(n+' →'))};
  eq(await f((p,k)=>p==='blk'?k:0),[],'zapas 0 → 1 → 2');ok((await f(()=>0)).length,'trzy bloki bez zmiany i bez zapasu: zamiana');
});
test('R7 wyrównanie serii: z zapasem najcięższa zostaje, bez zapasu schodzi',async()=>{
  const A=app(base());await wait(30);const ex=['Wiosłowanie na wyciągu siedząc',4,12,'',2],l=r=>({sets:[30,40,45,50].map((w,i)=>({w,r:12,...(i===3?{rir:r}:{})})),reps:12,rirA:r,rirT:1}),top=r=>Math.max(...A.T.suggest(ex,l(r),false,1).map(x=>x.w));
  ok(top(1)>=50,'zapas 1: '+top(1));ok(top(0)<50,'zapas 0: '+top(0));
});
test('R8 uwagi: ból, brak bólu, inne miejsce, zejście z ciężaru, technika',async()=>{
  const A=app(base());await wait(30);const k=t=>A.T.noteRead({tags:[],txt:t}).k||null,all=(a,v)=>eq(a.filter(t=>k(t)!==v),[],String(v));
  all(['ukłuło mnie w barku','naderwałem dwugłowy','przeciążony bark','bark dokucza','bez rozgrzewki bolało kolano','nie obyło się bez bólu','bolało kolano','ból nie minął','boli głowa i bark'],'bol');
  all(['boli mnie głowa','bolały mnie mięśnie po poprzednim treningu','ból minął','ból przeszedł','dokuczał upał','zejść niżej z ciężarem','nie chcę zmniejszać ciężaru','bólu brak','bez bólu','nic nie bolało'],null);
  all(['utrzymać ciężar','bez dokładania','nie dorzucaj'],'hold');all(['szarpałem','kolana schodziły do środka','odbijałem od klatki'],'tech');all(['zmniejszyć ciężar','odjąć 5 kg','następnym razem lżej','zejść do 60 kg'],'less');
  const ex=['Przysiad',4,8,'',2],nr=A.T.noteRead({tags:[],txt:'odjąć 5 kg'});eq(A.T.suggest(ex,{sets:st4(100,8,4,1),reps:8,rirA:1,rirT:2,nr},false,2).map(x=>x.w),[95,95,95,95]);
  eq(A.T.suggest(ex,{sets:st4(100,8,4,1),reps:8,rirA:1,rirT:2,nr:A.T.noteRead({tags:[],txt:'zejść do 60 kg'})},false,2).map(x=>x.w),[60,60,60,60]);
});
test('R10 plan zapisany na drugim telefonie nie ginie przy wysyłaniu kopii',async()=>{
  const rem=base();rem.userPlans={...rem.userPlans,drugi:P2('drugi',[['Przysiad',4,8,'',2]])};const files={'v2/dziennik.json':JSON.stringify(rem)};const A=app(base(),{gh:GH,fetch:ghMock(files,[])});await wait(50);
  await A.T.ghSync(true);await wait(80);ok(JSON.parse(files['v2/dziennik.json']).userPlans.drugi,'w kopii');ok(A.T.S.userPlans.drugi,'na telefonie');
});
test('R11 plan z chmury nie przełącza ekranu w trakcie treningu',async()=>{
  const N=P2('nowy',[['Przysiad',4,8,'',2]]);const A=app(base(),{gh:GH,fetch:ghMock({'v2/plany.json':JSON.stringify(N)},[])});await wait(50);
  A.T.S.plan='tst';A.card('Przysiad').querySelector('.set [data-ok]').click();await A.T.ghPlans();eq(A.T.S.plan,'tst');ok(A.T.S.userPlans.nowy,'plan jest na liście');
});
test('R12 błędny plan jest odrzucany, a aplikacja działa po otwarciu',async()=>{
  for(const [f,v] of [['light',{weeks:4}],['test',{weeks:4}],['extra',{sport:[[['Wznosy bokiem','x',null]],5,'a']}],['weeks','dużo']]){const A=app(base());await wait(20);let r;try{r=A.T.validatePlan(P2('zly',[['Przysiad',4,8,'',2]],{[f]:v}))}catch(e){r={wyjatek:e.message}}ok(r&&r.err,f+': '+JSON.stringify(r).slice(0,90))}
});
test('R13 ręczna kopia potwierdza wysłanie',async()=>{const A=app(base(),{gh:GH,fetch:ghMock({},[])});await wait(50);await A.T.ghSync(true);ok(/Kopia wysłana/.test(A.toast()),'komunikat: „'+A.toast()+'”')});
test('R14 uszkodzony zapis nie jest kasowany',async()=>{
  const raw=JSON.stringify(base()).slice(0,-40);const dom=new JSDOM(SRC,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.localStorage.setItem('dziennik-silowy-2-v1',raw);w.scrollTo=()=>{};w.matchMedia=()=>({matches:false})}});
  await wait(40);const w=dom.window;w.__t.save();ok(Object.keys(w.localStorage).some(k=>w.localStorage.getItem(k)===raw),'surowy zapis zachowany');
});
test('R15 długi dzień: nie proponuje usunięcia ćwiczenia na priorytet celu',async()=>{
  const p=P2('dl',[['Przysiad',4,8,'',2]],{extra:{sport:[[['Wznosy bokiem',3,12,10]]],wolverine:[[]],sila:[[]]}});const ses=[1,2].map(i=>({...S2('dl',i,21-7*i,{Przysiad:st4(100,8,4,1),'Wznosy bokiem':st4(10,12,3,1)}),dur:8200}));
  const A=app(st2('dl',3,[p],ses));await wait(40);const h=A.w.eval('longAlert()').replace(/<[^>]+>/g,' ');ok(/ponad 2 h/.test(h),'karta: '+h.slice(0,60));ok(!/Wznosy bokiem/.test(h),h.slice(0,220));
});
test('W1 gorszy dzień nie obniża punktu wyjścia',async()=>{
  const n='Przysiad',p=P2('gd',[[n,4,8,'',2]]);const A=app(st2('gd',3,[p],[S2('gd',1,14,{[n]:st4(100,8,4,1)}),S2('gd',2,7,{[n]:st4(80,8,4,1)},{tags:['zle'],txt:''})]));await wait(40);eq(A.ph(n),'100 100 100 100');
});

// ---------- zastój w bojach i blok zależny od wyniku ----------
const Z='Przysiad', zs=(ws,rirs,id='zz',over={})=>ws.map((w,i)=>({...S2(id,i%3+1,(ws.length-1-i)*7+2,{[Z]:st4(w,6,4,rirs[i%rirs.length])}),...over}));
const zp=(id='zz',o={})=>P2(id,[[Z,4,6,'',[3,2,1,3]],['Wyciskanie hantli',3,10,'',2],['Wiosłowanie na wyciągu siedząc',3,10,'',2]],{light:{weeks:[4]},...o});
test('Z1 zastój: spadek w 2 treningach, zakres 8 i 6 z zapasem, wolny postęp to nie zastój',async()=>{
  const k=async(s,pl=[zp()])=>{const A=app(st2('zz',2,pl,s));await wait(30);return (A.T.stallInfo(Z)||{}).k||null};
  eq(await k(zs([100,102.5,105,97.5,97.5],[1])),'down','dwa treningi wyraźnie niżej');eq(await k(zs([100,102.5,105,97.5],[1])),null,'jeden słabszy trening');
  eq(await k(zs([100,100,100,102.5,102.5,102.5],[1])),null,'2,5 kg w 5 tygodni to postęp');
  const a=zs([95,95,95],[1],'z8').map(x=>({...x,date:iso(Date.parse(x.date)-28*day),ex:x.ex.map(e=>({...e,sets:st4(95,8,4,1)}))})),p8=P2('z8',[[Z,4,8,'',2]]);
  eq(await k([...a,...zs([100,100,100],[1])],[zp(),p8]),'flat','8 i 6 powtórzeń porównane razem z zapasem');
  eq(await k([...a,...zs([105,105,105],[1])],[zp(),p8]),null,'po zmianie zakresu wynik wyższy');
  eq(await k(zs([100,100,100,100,100,100],[3])),null,'zapas 3+ nie mówi, ile zostało');
  const t=zs([100,102.5,105,97.5],[1]);eq(await k([...t,{...t[3],date:iso(Date.parse(t[3].date)+6e4)}]),null,'dwa zapisy z jednego dnia to jeden trening');
});
test('Z2 odbudowa: pola kg niższe o 7,5%, potem zwykłe dokładanie, cofnięcie',async()=>{
  const A=app(st2('zz',2,[zp()],zs([100,100,100,100,100,100],[1])));await wait(40);
  const w=A.ph(Z);A.d.querySelector(`[data-rst="${Z}|go"]`).click();eq(A.ph(Z),'92,5 92,5 92,5 92,5');ok(/Odbudowa po zastoju/.test(A.card(Z).querySelector('.hint').textContent));ok(!A.card(Z).querySelector('.stall'),'ramka znika');
  ok(/Odbudowa po zastoju: Przysiad/.test(A.T.mdExport()),'w eksporcie');
  A.d.querySelector(`[data-rst="${Z}|undo"]`).click();eq(A.ph(Z),w,'cofnięte');ok(A.card(Z).querySelector('.stall'),'zastój znowu widoczny');
  A.d.querySelector(`[data-rst="${Z}|go"]`).click();A.T.S.sessions.push({...S2('zz',2,0,{[Z]:st4(92.5,6,4,2)}),date:iso(Date.now()+1000)});A.T.render();eq(A.ph(Z),'95↑ 95↑ 95↑ 95↑','następny trening: zwykły krok');eq(A.errs,[]);
});
test('Z3 zastój: cisza w lżejszym tygodniu, w bloku z testem bez propozycji zmian',async()=>{
  const s=zs([100,100,100,100,100,100],[1]);const A=app(st2('zz',4,[zp()],s));await wait(30);ok(!A.card(Z).querySelector('.stall'),'lżejszy tydzień');
  const t=zp('zz',{light:{weeks:[]},test:{weeks:[4]}});
  const B=app(st2('zz',3,[t],s));await wait(30);const b=B.card(Z).querySelector('.stall');ok(/blok z testem/.test(b.textContent)&&!b.querySelector('[data-rst],[data-stick],[data-vswap]'),'tylko informacja');
  const C=app(st2('zz',4,[t],s));await wait(30);ok(!C.card(Z).querySelector('.stall'),'tydzień testu');
});
test('Z4 generator: wariant na 4 tygodnie nie zastępuje boju, a stały zamiennik zostaje',async()=>{
  const f=async v=>{const s=gstate();s.swaps['blk-0']={0:{name:'Przysiad z pauzą',since:now-5*day,...(v?{v:Z}:{})}};const A=app(s);await wait(40);return A};
  const A=await f(true),r=A.T.genPlan(),x=r.plan.days.flatMap(d=>d.ex.map(e=>e[0]));ok(x.includes(Z)&&!x.includes('Przysiad z pauzą'),x.join());ok(r.macro.goals[Z],'cel cyklu dla przysiadu');ok(r.plan.gen.why.some(w=>/Przysiad: wraca do planu/.test(w.t)));
  A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('[data-gen]').click();A.d.querySelector('[data-genok]').click();ok(A.S().weak[Z].from>0,'zastój liczony od nowa');eq(A.errs,[]);
  const B=await f(false),y=B.T.genPlan().plan.days.flatMap(d=>d.ex.map(e=>e[0]));ok(y.includes('Przysiad z pauzą')&&!y.includes(Z),'stały zamiennik');
});
test('Z5 generator: serie w bojach i cel zależą od wyniku',async()=>{
  const g=async(ws,rirs,o={})=>{const A=app(st2('zz',4,[zp()],zs(ws,rirs),o));await wait(40);const r=A.T.genPlan();return {n:r.plan.days[0].ex.find(x=>x[0]===Z)[1],why:r.plan.gen.why.map(w=>w.t).filter(t=>t.startsWith(Z+':')).join(' '),g:r.macro.goals[Z]}};
  const flat=[100,100,100,100,100,100],up=await g([100,100,102.5,105,105,107.5],[1]);eq(up.n,4);eq(up.why,'','postęp: bez zmian');
  const fl=await g(flat,[2]);eq(fl.n,5,'zastój z zapasem: '+fl.why);ok(/z zapasem ok\. 2/.test(fl.why));
  const f0=await g(flat,[1]);eq(f0.n,4,'zastój bez zapasu');ok(/nie dokładam kolejnej/.test(f0.why),f0.why);
  const fn=await g(flat,[null]);eq(fn.n,4);ok(/Bez wpisanego zapasu/.test(fn.why),fn.why);
  const dn=await g([105,105,105,105,97.5,97.5],[1]);eq(dn.n,3,'spadek: seria mniej');ok(dn.g.base<up.g.base&&/powrót/.test(dn.g.why),JSON.stringify(dn.g));
  // spadek w trakcie cyklu: cel w dół, zapisany razem z blokiem
  const A=app(st2('zz',4,[zp()],zs([105,105,105,105,97.5,97.5],[1]),{macros:[{id:'c1',n:1,mr:1,created:iso(now-40*day),plans:['zz'],goals:{[Z]:{base:120,goal:137.5}}}]}));await wait(40);
  A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('[data-gen]').click();ok(/cel obniżony z 137,5/.test(A.d.querySelector('#view').textContent),'w podglądzie');eq(A.T.S.macros[0].goals[Z].goal,137.5,'przed zapisem bez zmian');
  A.d.querySelector('[data-genok]').click();const G=A.S().macros[0].goals[Z];ok(G.goal<137.5&&G.goal>=120,'cel '+G.goal);ok(/obniżony .* bo wynik spadł/.test(A.T.mdExport()));eq(A.errs,[]);
});

test('Z6 pomocnicze: wymiana po 4 tygodniach albo drugim bloku bez poprawy, nie po 2 tygodniach',async()=>{
  const n='Powell raises',why=async s=>{const A=app(s);await wait(40);return A.T.genPlan().plan.gen.why.map(w=>w.t).filter(t=>t.startsWith(n)).join(' ')};
  ok(/zostaje/.test(await why(gstate())),'jeden blok');
  const w=await why(twoBlocks());ok(/^Powell raises → /.test(w),'dwa bloki: '+w);
  // drugi blok słaby, ale lepszy od pierwszego: zostaje
  const b=twoBlocks();b.sessions.filter(x=>x.plan==='blk0').forEach(x=>x.ex.filter(e=>e.name===n).forEach(e=>e.sets.forEach(q=>q.w=12)));ok(/zostaje/.test(await why(b)),'lepiej niż w poprzednim bloku');
  // po odjęciu ciężaru nadal bez poprawy
  const c=gstate();c.weak={[n]:{rst:{t:now-6*7*day}}};ok(/po odjęciu ciężaru nadal bez poprawy/.test(await why(c)),'odbudowa nie pomogła');
});
test('Z7 ból: bój zamieniony na jeden blok wraca lżejszy, a przy świeżym bólu czeka na decyzję',async()=>{
  const names=p=>p.days.flatMap(d=>d.ex.map(x=>x[0])),mk=ago=>{const s=gstate();const q=JSON.parse(JSON.stringify(s.sessions.find(x=>x.ex.some(e=>e.name===Z))));q.date=iso(now-ago*7*day);q.ex=q.ex.filter(e=>e.name===Z);q.ex[0].note={tags:['bol'],txt:''};s.sessions.push(q);s.sessions.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));return s};
  const A=app(mk(2));await wait(40);const v=()=>A.d.querySelector('#view').textContent,gen=()=>{A.d.querySelector('[data-tab=kopia]').click();A.d.querySelector('[data-gen]').click()};
  gen();A.d.querySelector(`[data-genpain="${Z}|swap"]`).click();A.d.querySelector('[data-genok]').click();
  const p1=A.S().userPlans[A.S().plan],alt=Object.keys(p1.gen.back)[0];eq(p1.gen.back[alt],{o:Z});ok(names(p1).includes(alt)&&!names(p1).includes(Z));
  // świeży ból: domyślnie zostaje wariant, a decyzja jest w podglądzie
  gen();ok(new RegExp(alt+': zostaje zamiast: '+Z).test(v())&&/Wróć do boju/.test(v()),'pytanie o powrót');
  eq(A.d.querySelector(`[data-genpain="${Z}|swap"]`).getAttribute('aria-pressed'),'true','domyślnie wariant');
  A.d.querySelector(`[data-genpain="${Z}|keep"]`).click();ok(/Przysiad: wraca do planu/.test(v()));
  const top=Math.max(...A.T.lastFor(Z).sets.map(x=>x.w));A.d.querySelector('[data-genok]').click();
  const st=A.S(),p2=st.userPlans[st.plan];ok(names(p2).includes(Z)&&!names(p2).includes(alt));eq(p2.gen.back,{},'bez dalszej zamiany');
  const day0=p2.days.findIndex(d=>d.ex.some(x=>x[0]===Z));A.d.querySelector(`[data-day="${day0}"]`).click();
  const ph=A.ph(Z).split(' ').map(x=>+x.replace(',','.').replace('↑',''));ok(Math.max(...ph)<=top*.9,'pierwszy trening lżej: '+ph+' wobec '+top);ok(/Powrót po przerwie z powodu bólu/.test(A.card(Z).querySelector('.hint').textContent));
  // stare zgłoszenie: bój wraca sam
  const s=mk(12);s.userPlans.blk=JSON.parse(JSON.stringify(s.userPlans.blk).split('"'+Z+'"').join('"Przysiad goblet"'));s.userPlans.blk.gen={phase:'acc',from:'x',back:{'Przysiad goblet':{o:Z}}};
  const B=app(s);await wait(40);const r=B.T.genPlan();ok(names(r.plan).includes(Z)&&!names(r.plan).includes('Przysiad goblet'),'powrót bez pytania');eq(r.plan.gen.ret,[Z]);eq([...A.errs,...B.errs],[]);
});

(async()=>{
  const only=process.argv[2];
  for(const [n,f] of tests){if(only&&!n.includes(only))continue;
    try{await f();pass++;console.log('ok   '+n)}catch(e){fail++;fails.push(n);console.log('BŁĄD '+n+'\n     '+String(e&&e.message||e).split('\n')[0])}}
  console.log(`\n${pass} zaliczonych, ${fail} niezaliczonych`);process.exit(fail?1:0)})();
