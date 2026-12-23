// ---------- odczyt uwag ----------
// Proste reguły na słowach, działają bez internetu. Wynik zawsze jest pokazany przy ćwiczeniu razem z cytatem, więc widać, skąd decyzja.
const plain=t=>String(t||'').toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function noteRead(note){
  if(!note)return null;const tg=note.tags||[],raw=(note.txt||'').trim(),t=plain(raw);
  const neg=/\b(bez|nie|zaden|zadnego|brak)\s+(\w+\s+)?(bol\w*)/.test(t), pain=tg.includes('bol')||!neg&&/\b(bol|boli|bola|bolu|bolem|bolal\w*|klu(je|lo)|strzyk\w*|kontuzj\w*|uraz\w*)\b/.test(t);
  const hold=/\b(zosta(c|n|w|je|ne|jemy)|trzymac|trzymaj)\b(\s+\w+){0,3}\s+(ciezar\w*|obciazeni\w*|kg)\b/.test(t)||/\bnie\s+(dokladac|dokladaj|dodawac|zwieksz\w*|podnosic|podnos)\b/.test(t)||/\b(za|zbyt)\s+(ciezk\w*|duzy\s+ciezar|duze\s+obciazenie)\b/.test(t);
  const tech=/\b(oderwal\w*|odrywal\w*|kolysal\w*|bujal\w*|niepeln\w*)\b|nie\s+dociag\w*|nie\s+do\s+konca|(zla|slaba|gorsza)\s+technik\w*|technika\s+(sie\s+)?(sypa\w*|psu\w*|siad\w*)|mala\s+dynamik\w*/.test(t);
  const k=pain?'bol':hold?'hold':tech?'tech':tg.includes('powt')?'powt':null;
  return {k,txt:raw}}
const NOTEWHY={bol:'była mowa o bólu. Zostań przy tym ciężarze albo zejdź niżej, a gdy ból wróci, zamień ćwiczenie',hold:'chciałeś zostać przy tym ciężarze',tech:'technika w ostatniej serii się pogorszyła, więc najpierw czyste powtórzenia, potem ciężar',powt:'oznaczyłeś za mało powtórzeń'};
// skok ciężaru zależny od sprzętu
function incFor(n){
  if(/hantl|Wznosy bokiem|Powell|Trap Y|Biceps z supinacją|Uginanie ramion|Wejścia na skrzynię|Przysiad bułgarski|Split squat|Wykroki/i.test(n))return 2;
  if(/Podciąganie|Pompki|Nordic/i.test(n))return 1.25;
  return 2.5;
}
// zapas (RIR) planowany na ten tydzień; dodatki celu i uzupełnienie nie mają go w planie, więc 1,5
const rtOf=it=>it.syl||it.add?1.5:it.extra?null:rirFor(it.ex,S.week);
const loFor=(ex,lo)=>Number.isInteger(lo)?lo:ex[2]>=9?ex[2]-3:Math.max(1,ex[2]-2);
// Najmniejszy skok ciężaru większy niż 10% (np. hantle 12 → 14 kg to +17%): najpierw rosną powtórzenia, a ciężar dopiero,
// gdy z cięższym da się zrobić dolną granicę zakresu. Zwraca ciężar i powtórzenia na następny trening.
const topW=last=>Math.max(0,...last.sets.filter(x=>!x.top).map(x=>x.w||0));
const bigStep=(ex,last)=>{if(!last||!Number.isInteger(ex[2])||ex[3]==='rampa')return false;const w=topW(last);return w>0&&incFor(ex[0])/w>.1+1e-9};
function microStep(ex,last,lo,easy){
  const w=topW(last),inc=incFor(ex[0]),L=loFor(ex,lo),r0=Math.min(...last.sets.filter(x=>!x.top).map(x=>x.r||0)),ra=Math.min(3,last.rirA??1),up=r=>w*(1+(r+ra)/30)>=.97*(w+inc)*(1+(L+ra)/30);
  let at=r0;while(!up(at)&&at<r0+15)at++;
  if(easy||up(r0)||r0>=ex[2]+5)return {w:w+inc,r:Math.max(L,Math.min(ex[2],Math.floor(30*(w*(1+(r0+ra)/30)/(w+inc)-1)-ra+1e-6))),up:true,from:w,inc};
  return {w,r:r0+1,up:false,from:w,inc,at};
}
// Nowy blok (albo nowy cykl tego samego planu) lub inny zakres powtórzeń: mnożnik ciężaru z ostatniego treningu.
// Liczy powtórzenia razem z zapasem. Bez zapasu 1. tydzień bloku wychodził za ciężki (plan RIR 2–3, w praktyce 0–1).
// Zapas rośnie najwyżej o 1 powtórzenie względem ostatniego treningu, żeby początek bloku nie był stratą czasu.
const repShift=(ex,last)=>!!(last&&Number.isInteger(ex[2])&&last.reps&&Math.abs(last.reps-ex[2])>=2&&ex[2]<=20&&last.reps<=20);
function convF(ex,last,rt){
  if(!last||!Number.isInteger(ex[2])||!last.reps||last.reps>20||ex[2]>20)return null;
  const rs=repShift(ex,last);if(!rs&&!last.nb)return null;
  const a0=last.rirA??last.rirT,both=a0!=null&&rt!=null,ra=both?Math.min(3,a0):0,rq=both?Math.min(rt,ra+1):0;
  const f=r=>(1+(Math.min(r,last.reps)+(r>=last.reps?ra:0))/30)/(1+(ex[2]+rq)/30);
  return rs||f(last.reps)<.995?f:null;
}
// Bez rampy w planie, a pierwsze serie lżejsze niż 80% najcięższej: to dodatkowa rozgrzewka, nie praca. Wyrównanie do kroków ok. 5%.
function evenSets(ex,ws){
  if(ex[3]==='rampa'||!Number.isInteger(ex[2])||ws.length<3||ws.some(x=>!x))return null;const m=Math.max(...ws),inc=incFor(ex[0]);
  if(ws[0]>=m*.8-1e-9||ws.some((x,i)=>i&&x<ws[i-1]-1e-9))return null;
  const top=Math.max(inc,m-inc);return ws.map((_,i)=>Math.max(inc,Math.round(top*(1-.05*(ws.length-1-i))/inc)*inc))}
// ciężary, od których wychodzi podpowiedź (z uzupełnieniem serii bez wpisanego ciężaru)
const baseW=last=>{const a=last.sets.filter(x=>!x.top);return a.map((x,i)=>x.w||(a.slice(0,i).reverse().find(y=>y.w)||a.find(y=>y.w)||{}).w||0)};
// sugerowany ciężar (i powtórzenia, gdy inne niż w planie) na każdą serię: podwójna progresja
function suggest(ex,last,light,rt=rirFor(ex,S.week),lo){
  if(!last||ex[2]==='max')return null;
  const inc0=incFor(ex[0]), sets=setsFor(ex), work=last.sets.filter(x=>!x.top), bw=baseW(last), nt=sets[0].top?1:0;
  if(light)return sets.map((st,i)=>{const w=st.top?(last.sets.find(x=>x.top)||{}).w:bw[i-nt]??bw[bw.length-1];return w?{w:Math.max(inc0,Math.floor(w*.9/inc0+1e-6)*inc0),up:false,inc:inc0}:null});
  const reps=ex[2], rx=rirAdj(last), full=work.length>=ex[1]-1&&work.length>0&&work.every(x=>(x.r||0)>=reps&&!(x.parts&&x.parts.length)); // o jedną serię mniej też się liczy: plan mógł dostać dodatkową serię
  const ok=full&&!last.bad&&rx>=0&&!(last.nr&&last.nr.k);
  // masa ciała bez obciążenia: powtórzenia zamiast ciężaru
  if(!bw.some(Boolean)){const m=Math.min(...work.map(x=>x.r||0));if(!work.length||!m)return null;
    if(ok&&m>=reps+2&&/^(Podciąganie|Pompki na poręczach)/.test(ex[0]))return sets.map(()=>({w:2.5,r:reps,up:true,inc:inc0}));
    const r=ok?m+1:!full&&!last.bad&&last.rirA===0?Math.max(1,Math.min(reps,m)):null;return r?sets.map(()=>({w:null,r,up:false,inc:inc0})):null}
  const inc=inc0*(rx>0?2:1);
  // mniej serii niż ostatnio: odpowiednikami są ostatnie (najcięższe) serie, a nie pierwsze
  const off=Math.max(0,work.length-(sets.length-nt));
  const f=convF(ex,last,rt);
  if(f){
    if(bigStep(ex,last)){const m=microStep(ex,last,lo);return sets.map(st=>st.top?null:{w:m.w,r:m.up?m.r:Math.max(m.r-1,1),up:m.up,inc:inc0,conv:true})}
    const w=sets.map((st,i)=>{if(st.top)return null;const k=Math.min(i-nt+off,work.length-1),p=work[k];return p&&bw[k]&&p.r?Math.max(inc0,Math.floor(bw[k]*f(p.r)/inc0+1e-6)*inc0):null});
    const ev=nt?null:evenSets(ex,w);
    return w.map((x,i)=>x?{w:ev?ev[i]:x,up:false,inc:inc0,conv:true,even:!!ev}:null)}
  if(bigStep(ex,last)&&ok){const m=microStep(ex,last,lo,rx>0);return sets.map(st=>st.top?null:{w:m.w,r:m.r,up:m.up,inc:inc0})}
  const cur=sets.slice(nt).map((_,j)=>bw[j+off]||bw[bw.length-1]||null), ev2=nt?null:evenSets(ex,cur);
  if(ev2)return ev2.map(w=>({w,up:false,inc:inc0,even:true}));
  return sets.map((st,i)=>{const j=i-nt, p=st.top?(last.sets.find(x=>x.top)||last.sets[0]):null, w=st.top?p&&p.w:cur[j];if(!w)return null;
    const up=st.top?(!last.bad&&!(last.nr&&last.nr.k)&&(p.r||0)>=st.t&&!(p.parts&&p.parts.length)):ok; // rampa rośnie w całości: gdyby rosła tylko ostatnia seria, pierwsze stawałyby się rozgrzewką
    const ev=!st.top&&ok?rampEven(ex,last,inc):null; // za duże kroki rampy: pola dostają wyrównane ciężary
    if(ev&&ev[j+off]!=null)return {w:ev[j+off],up:ev[j+off]>w,inc:inc0};
    return {w:Math.round((w+(up?inc:0))*100)/100,up,inc:inc0}});
}
// ---------- serie rozgrzewkowe i talerze ----------
// Sztanga: pierwszy bój dnia (albo pierwsze ćwiczenie dnia) pełna drabinka: pusty gryf ×10, potem ok. 40/60/75/85% ciężaru 1. serii (×5/3/2/1);
// bój na partię, która jeszcze nie pracowała: 50/70/85%; bój na rozgrzaną partię: 50% ×5 i 75% ×3. Martwy ciąg od ok. 60 kg.
// Hantle, wyciągi, maszyny, masa ciała: pierwsze ćwiczenie dnia 2 serie (ok. 40% ×10 i 65% ×5), pierwsze ćwiczenie złożone na nierozgrzaną partię 1 lekka seria (ok. 50% ×8).
// Izolacja i brzuch bez serii rozgrzewkowych: robisz je po ćwiczeniach złożonych, a pierwsza seria z zapasem sama rozgrzewa.
const barW=()=>num(S.bar)||20;
const plateList=()=>{const a=String(S.plates||'25 20 15 10 5 2,5 1,25').split(/[;\s]+/).map(x=>num(x)).filter(x=>x>0).sort((a,b)=>b-a);return a.length?a:[25,20,15,10,5,2.5,1.25]};
const isBar=n=>patOf(n)&&eqOf(n)==='s'&&!isBW(n)&&!['core','rot','cond','lat','rear','curl','ext','ham','addu'].includes(patOf(n));
function platesTxt(w){const b=barW();if(!(w>b+1e-9))return Math.abs(w-b)<1e-9?'pusty gryf':'lżej niż gryf';let r=(w-b)/2;const out=[];
  plateList().forEach(p=>{while(r>=p-1e-9){out.push(p);r-=p}});return out.map(fmt).join(' + ')+(r>0.01?` (brakuje ${fmt(Math.round(r*2*100)/100)} kg)`:'')}
// okolice ciała do rozgrzewki: dolne plecy osobno od reszty pleców (martwy ciąg nie rozgrzewa najszerszych)
const WREG={bp:'b',bb:'b',bt:'b',klatka:'k',triceps:'r',biceps:'r',pion:'p',poziom:'p',prost:'l',czw:'n',dwu:'n',pos:'n',przyw:'n',brzuch:'c',skosne:'c'};
// rodzaj rozgrzewki dla ćwiczeń dnia: full / medium / short (sztanga), first / light (inne ćwiczenia złożone),
// ready (partia rozgrzana wcześniejszym ćwiczeniem; by = to ćwiczenie), easy (izolacja lub brzuch na partię, która jeszcze nie pracowała)
function warmPlan(DX){const warm={},out={};let bar=false;
  DX.forEach((it,k)=>{const n=it.ex[0],role=gRole({n,sch:it.ex[3]}),mus=Object.entries(musOf(n)),regs=[...new Set(mus.filter(([,w])=>w===1).map(([m])=>WREG[m]))],hot=regs.find(r=>warm[r]);
    if(it.ex[2]!=='max'&&!['iso','core','cond'].includes(role)&&(isBar(n)||k===0||!hot)){
      if(isBar(n)){out[it.key]={k:!bar||k===0?'full':hot?'short':'medium'};bar=true}
      else out[it.key]={k:k===0?'first':'light'}}
    else out[it.key]=hot?{k:'ready',by:warm[hot]}:{k:'easy'};
    mus.forEach(([m,w])=>{if(w>=.5&&!warm[WREG[m]])warm[WREG[m]]=n})});
  return out}
function warmSets(n,w1,kind,test){
  if(!kind)return [];
  if(isBar(n)){if(!w1)return [{t:'pusty gryf',r:10},{t:'ok. 50% ciężaru 1. serii',r:5},{t:'ok. 75%',r:3}];const b=barW(),dl=patOf(n)==='dead',st=[],L=kind==='full'?[[.4,5],[.6,3],[.75,2],[.85,1]]:kind==='medium'?[[.5,5],[.7,3],[.85,1]]:[[.5,5],[.75,3]];if(test)L.push([.92,1]);
    if(kind==='full'&&!dl)st.push({w:b,r:10});
    L.forEach(([p,r])=>{let w=Math.round(w1*p/2.5)*2.5;if(dl)w=Math.max(w,Math.min(60,Math.round(w1*.6/2.5)*2.5));w=Math.max(b,w);
      if(w<w1-2.4&&(!st.length||w>st[st.length-1].w))st.push({w,r})});
    return st}
  const inc=incFor(n),rnd=x=>Math.max(inc,Math.round(x/inc)*inc),first=kind==='first';
  if(patOf(n)==='uni')return [{t:'bez obciążenia',r:'8 na nogę'},...(first&&w1?[{w:rnd(w1*.5),r:'6 na nogę'}]:[])];
  if(isBW(n))return first?[{t:'spokojnie',r:3},{t:'spokojnie',r:3}]:[{t:'spokojnie',r:3}];
  if(!w1)return first?[{t:'lekko',r:10},{t:'średnio',r:5}]:[{t:'lekko',r:8}];
  return first?[{w:rnd(w1*.4),r:10},{w:rnd(w1*.65),r:5}]:[{w:rnd(w1*.5),r:8}];
}
function warmBox(n,w1,kind,test,work){
  const st=warmSets(n,w1,kind,test);if(!st.length)return '';
  const bar=isBar(n),lbl=x=>(x.w!=null?fmt(x.w)+' kg':x.t)+' × '+x.r;
  const sum=bar?'Rozgrzewka i talerze':'Rozgrzewka: '+(st.length===1?lbl(st[0]):pl(st.length,['seria','serie','serii']));
  const intro=bar?`Serie rozgrzewkowe przed 1. serią${w1?` (${fmt(w1)} kg)`:''}, przerwa ok. 1–2 min. Talerze na jedną stronę gryfu ${fmt(barW())} kg.`
    :kind==='first'?`Pierwsze ćwiczenie dnia: dojdź do ciężaru spokojnie, bez zmęczenia${isBW(n)?' (możesz z gumą albo zamiast tego ściąganie drążka ok. 50%)':''}.`
    :'Ta partia jeszcze nie pracowała w tym treningu: jedna lekka seria przed pierwszą serią z planu.';
  const ws=bar?[...new Set((work||[]).filter(Boolean))]:[];
  return `<details class="warm"${kind==='full'||kind==='first'?' open':''}><summary>${esc(sum)}</summary><p class="meta">${intro}</p>
    ${st.map(x=>`<p class="wrow"><b>${esc(lbl(x))}</b>${bar&&x.w!=null?`<span>${esc(platesTxt(x.w))}</span>`:''}</p>`).join('')}
    ${ws.length?`<p class="meta">Serie z planu:</p>`+ws.map(w=>`<p class="wrow"><b>${fmt(w)} kg</b><span>${esc(platesTxt(w))}</span></p>`).join(''):''}</details>`;
}
const dkey=()=>S.plan+'-'+S.week+'-'+S.day;
function draft(){return S.drafts[dkey()]||(S.drafts[dkey()]={})}

// rampa: za duży krok między kolejnymi seriami (ponad 5 kg i ponad 6% ostatniej) sprawia, że wcześniejsze serie są za lekkie
// rampa z za dużymi krokami: zwraca wyrównane ciężary (ostatnia seria bez zmian, kroki ok. 4% w dół) albo null, gdy kroki są w porządku
function rampEven(ex,last,add){
  if(ex[3]!=='rampa'||!last)return null;
  const w=last.sets.filter(s=>!s.top&&s.w).map(s=>s.w+add), n=w.length; if(n<3)return null;
  const top=w[n-1], lim=Math.max(5,top*.06), inc=incFor(ex[0]);
  if(!w.slice(1).some((x,i)=>x-w[i]>lim+1e-9))return null;
  const st=Math.max(inc,Math.round(top*.04/inc)*inc);
  return w.map((_,i)=>Math.round((top-st*(n-1-i))*100)/100);
}
function rampGap(ex,last,add){
  const e=rampEven(ex,last,add);
  return e?` Kroki między seriami były za duże, więc pierwsze serie są teraz cięższe: ${e.map(fmt).join(' / ')} kg (już w polach kg).`:'';
}
function hintFor(ex,last,light,rt=rirFor(ex,S.week),lo){
  const reps=ex[2];
  if(light)return {t:reps==='max'||!(last&&last.sets.some(x=>x.w))?'Lżejszy tydzień: o jedną serię mniej. Skończ każdą serię z wyraźnym zapasem, bez bicia wyniku.':'Lżejszy tydzień: o jedną serię mniej i ciężar ok. 10% niższy niż ostatnio (jest już w polach kg). Nie dokładaj. Od następnego tygodnia wracasz do pełnych ciężarów.'};
  if(!last) return {t:reps==='max'?(UNIT[ex[0]]==='s'?'Pierwszy raz: utrzymaj stałe, spokojne tempo przez cały czas serii.':'Pierwszy raz: zrób tyle powtórzeń, ile dasz radę czysto.'):'Pierwszy raz: dobierz ciężar tak, żeby zostały ci 2–3 powtórzenia w zapasie.'};
  const nk=last.nr&&last.nr.k, why=nk?`Z twojej ostatniej uwagi: ${NOTEWHY[nk]}.`:'';
  if(reps==='max'){const tot=last.sets.reduce((a,s)=>a+(s.r||0),0);return {t:nk==='bol'?why:'Ostatnio łącznie '+tot+(UNIT[ex[0]]==='s'?' s.':' powt.')+' Spróbuj pobić ten wynik.'}}
  const work=last.sets.filter(s=>!s.top), kg=work.some(s=>s.w), inc0=incFor(ex[0]), g=suggest(ex,last,false,rt,lo), g1=g&&g.find(x=>x);
  const evenT='Pierwsze serie były dużo lżejsze od ostatniej i działały jak rozgrzewka. Ciężary w polach kg są wyrównane, a najcięższa seria trochę lżejsza, bo wcześniejsze będą trudniejsze.';
  if(kg&&g1&&g1.conv&&g1.up)return {up:true,t:`Nowy blok, pora na ${fmt(g1.w)} kg. Zacznij od ok. ${g1.r} powtórzeń i dobij do ${reps}.`};
  if(kg&&g1&&g1.conv)return {t:`${repShift(ex,last)?`Nowy zakres: ${reps} powtórzeń zamiast ${last.reps}.`:'Nowy blok zaczyna się z większym zapasem.'} Ciężary w polach kg są przeliczone z ostatniego treningu i z zapasu na ten tydzień.${g1.r&&g1.r!==reps?` Cel: ${g1.r} powtórzeń.`:''}${g1.even?' '+evenT:''} ${why||`Jeśli zostaje więcej zapasu, niż mówi plan, dołóż ${fmt(inc0)} kg.`}`};
  const all=work.length>=ex[1]-1&&work.length>0&&work.every(s=>(s.r||0)>=reps), parts=work.some(s=>s.parts&&s.parts.length);
  const rx=rirAdj(last), rg=x=>x>=3?'3+':fmt(x);
  if(last.bad||nk)return {t:nk&&!last.bad?why:nk==='bol'?why:'Ostatnio trening był oznaczony jako gorszy dzień. '+(kg?'Zostań przy tych samych ciężarach.':'Zostań przy tych samych powtórzeniach.')};
  if(kg&&g1&&g1.even)return {t:evenT};
  if(all&&!parts&&rx<0)return {t:`Ostatnia seria z zapasem ${rg(last.rirA)}, a plan zakładał ${rg(last.rirT)}. Zostań przy tym ${kg?'ciężarze':'wyniku'}, aż ostatnia seria zostawi zapas z planu.`};
  if(all&&!parts&&!kg)return {up:true,t:g1&&g1.w?`Masz już po ${Math.min(...work.map(s=>s.r))} powtórzeń w każdej serii. Dołóż ${fmt(g1.w)} kg i wróć do ${reps}.`:`Wszystkie serie zaliczone. Następnym razem zrób o 1 powtórzenie więcej w każdej serii. Ciężar dołóż dopiero po ${reps+2} powtórzeniach w każdej serii.`};
  if(!kg&&g1&&g1.r&&g1.r<reps)return {t:`Ostatnio serie kończyły się bez zapasu. Zrób każdą po ${g1.r}, równo i z zapasem z planu, a potem dokładaj po 1 powtórzeniu.`};
  if(parts)return {t:'Ostatnio część serii wymagała przerwy w środku. Zostań przy ciężarze lub zejdź o 2,5 kg, aż zrobisz każdą serię w całości.'};
  if(all&&bigStep(ex,last)){const m=microStep(ex,last,lo,rx>0);
    return m.up?{up:true,t:`Pora na ${fmt(m.w)} kg. Zacznij od ok. ${m.r} powtórzeń i dobij do ${reps}.`}:{up:true,t:`Skok na ${fmt(m.w+m.inc)} kg to +${Math.round(m.inc/m.w*100)}%, za dużo naraz. Zostań przy ${fmt(m.w)} kg i zrób po ${m.r} powtórzeń. Cięższe weź po ${m.at} powtórzeniach w każdej serii.`}}
  if(all){const k=inc0*(rx>0?2:1),inc=fmt(k),big=rx>0?`Ostatnio został duży zapas (${rg(last.rirA)} przy planie ${rg(last.rirT)}), więc podwójny krok. `:'';
    return {up:true,t:big+(ex[3]==='rampa'?`Wszystkie serie zaliczone. Dołóż ${inc} kg w każdej serii rampy (podpowiedź jest już w polach kg).`+rampGap(ex,last,k):`Wszystkie serie zaliczone. Dołóż ${inc} kg (podpowiedź jest już w polach kg).`)}}
  return {t:kg?'Zostań przy tym ciężarze i dobij do '+reps+' powtórzeń w każdej serii.':`Dobij do ${reps} powtórzeń w każdej serii, z zapasem z planu.`};
}
// zastój w ćwiczeniach pomocniczych: ta sama miara co w generatorze (co najmniej 2 tygodnie bez poprawy ciężaru i powtórzeń)
function accStall(name){if(liftOf(name)||UNIT[name]||gRole({n:name})==='cond')return '';const h=exHist(name,S.plan);if(!h.stalled)return '';
  return h.idle?`<b>Od ${h.weeks} tygodni ten sam wynik</b>, choć serie są zaliczone. Spróbuj podpowiedzi powyżej.`
    :`<b>Brak poprawy od ${h.weeks} tygodni.</b> Zejdź o ok. 10% i odbuduj wynik przez 2–3 treningi albo zamień ćwiczenie.`}

