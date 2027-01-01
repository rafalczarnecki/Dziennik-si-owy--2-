// [nazwa, serie, powtórzenia, uwaga, RIR (liczba lub tablica na 4 tygodnie), top set (powt.)]
const MOVES={
  krazenia:['Krążenia ramion i bioder','Po kilka powolnych krążeń w obie strony.'],
  koci:['Koci grzbiet','Na czworakach na zmianę zaokrąglaj i wyginaj plecy, w rytmie oddechu.'],
  goblet:['Przysiad goblet z pauzą','Lekki hantel przy klatce, zejdź nisko i zatrzymaj się 2–3 s na dole.'],
  openbook:['Otwieranie klatki na boku','Leżąc na boku z ugiętymi kolanami, otwieraj górną rękę na drugą stronę. Połowa czasu na stronę.'],
  mostek:['Mostek biodrowy','Leżąc na plecach unoś biodra i ściśnij pośladki na górze na 1–2 s.'],
  aparty:['Rozciąganie gumy przed sobą','Guma na wysokości barków, rozciągaj ją do klatki, ściągając łopatki.'],
  wykrok:['Wykrok z rotacją','Głęboki wykrok, łokieć w dół przy stopie, potem ręka w górę z obrotem tułowia. Zmieniaj strony.'],
  hinge:['Skłon biodrowy z kijem','Kij wzdłuż pleców, cofaj biodra przy prostych plecach i lekko ugiętych kolanach.'],
  zwis:['Zwis na drążku','Dwa razy po około 20 s, z aktywnymi barkami.'],
  frontrack:['Mobilizacja pozycji front rack','Kij lub gryf na przednich barkach, unoś łokcie wysoko i przytrzymaj.'],
  zginacze:['Rozciąganie zginaczy bioder','Klęk jednonóż, podwiń miednicę i przesuń biodra do przodu. Połowa czasu na stronę.'],
  slizgi:['Ślizgi ramion po ścianie','Plecami do ściany przesuwaj ręce w górę i w dół, nie odrywając ich od ściany.'],
  rotacje:['Rotacje zewnętrzne z gumą','Łokieć przy tułowiu, obracaj przedramię na zewnątrz. Połowa czasu na rękę.'],
  pompki:['Pompki na podwyższeniu','Ręce na ławce, spokojne tempo, pełny zakres ruchu.'],
  pos:['Rozciąganie pośladka','Leżąc, kostka na przeciwległym kolanie, przyciągnij nogę do siebie. Połowa czasu na stronę.'],
  klatka:['Rozciąganie klatki przy ścianie','Przedramię na ścianie, obróć tułów w przeciwną stronę. Połowa czasu na stronę.'],
  najszerszy:['Rozciąganie najszerszego grzbietu','W klęku łokcie na ławce, cofaj biodra w stronę pięt.'],
  dziecko:['Pozycja dziecka','Siedząc na piętach wyciągnij ręce daleko przed siebie i rozluźnij plecy.'],
  dwuglowe:['Rozciąganie tyłu uda','Leżąc na plecach przyciągaj prostą nogę taśmą lub rękami. Połowa czasu na stronę.'],
  czworoglowe:['Rozciąganie przodu uda','Leżąc na boku przyciągnij piętę do pośladka. Połowa czasu na stronę.'],
  biceps:['Rozciąganie bicepsa','Prosta ręka na ścianie za tobą, kciuk w dół, odwróć się od ściany. Połowa czasu na rękę.'],
  oddech:['Spokojny oddech','Leżąc na plecach: wdech około 4 s, wydech około 6 s. Nosem, jeśli jest wygodnie, a jeśli nie, ustami. Pomaga zejść z napięcia.']
};
// Pełniejsze opisy ruchów rozgrzewki i rozciągania: kroki, co czuć, częsty błąd (animacje: ANIM['w_'+id])
const MOVEX={
  krazenia:{how:['Stań w lekkim rozkroku, kolana lekko ugięte, brzuch lekko napięty.','Proste ręce zataczają duże, powolne koła: 5 w przód i 5 w tył.','Ręce na biodra i zrób po 5 kół biodrami w każdą stronę.'],feel:'Barki i biodra robią się cieplejsze i luźniejsze.',err:'Szybkie, małe ruchy. Koła mają być duże i spokojne.'},
  koci:{how:['Klęk podparty: dłonie pod barkami, kolana pod biodrami.','Z wdechem opuść brzuch, wypchnij klatkę do przodu i lekko unieś głowę.','Z wydechem zaokrąglij plecy w górę, broda do klatki, wypchnij podłogę dłońmi.','Ruch płynny, kręg po kręgu, w rytmie oddechu.'],feel:'Ruch w całym kręgosłupie, od krzyża po szyję.',err:'Ruch tylko w odcinku lędźwiowym albo przesuwanie bioder w przód i w tył.'},
  goblet:{how:['Lekki hantel lub kettlebell przy klatce, łokcie w dół.','Stopy trochę szerzej niż biodra, palce lekko na zewnątrz.','Zejdź jak najniżej z prostymi plecami i zatrzymaj się na 2–3 s.','Na dole łokciami delikatnie rozpychaj kolana na boki, potem wstań.'],feel:'Rozciąganie w pachwinach i biodrach, ciepło w udach.',err:'Pięty odrywają się od podłogi albo plecy zaokrąglają się na dole.'},
  openbook:{how:['Połóż się na boku, biodra i kolana zgięte pod kątem prostym, głowa na podłodze lub poduszce.','Obie ręce proste przed sobą, dłonie razem.','Górną ręką zatocz łuk nad sobą na drugą stronę, wzrok idzie za dłonią.','Kolana zostają razem na podłodze. Wróć powoli. Połowa czasu na stronę.'],feel:'Rozciąganie w klatce i obrót w odcinku piersiowym.',err:'Kolana rozjeżdżają się albo biodra obracają się razem z tułowiem.'},
  mostek:{how:['Połóż się na plecach, stopy na podłodze blisko pośladków, ręce wzdłuż tułowia.','Napnij brzuch i wypchnij biodra w górę, aż tułów i uda będą w linii.','Na górze mocno ściśnij pośladki na 1–2 s.','Opuść powoli i powtórz.'],feel:'Pośladki pracują, tył uda lekko.',err:'Wyginanie odcinka lędźwiowego na górze zamiast pracy pośladków.'},
  aparty:{how:['Stań prosto, guma w obu dłoniach, proste ręce przed sobą na wysokości barków.','Rozciągnij gumę na boki aż do klatki, ściągając łopatki.','Wróć powoli, guma cały czas lekko napięta.'],feel:'Tył barków i mięśnie między łopatkami.',err:'Unoszenie barków do uszu albo wyginanie się do tyłu.'},
  wykrok:{how:['Zrób długi krok do przodu, tylne kolano nisko nad podłogą.','Łokieć po stronie przedniej nogi opuść w dół, przy wewnętrznej stronie stopy.','Tą samą ręką sięgnij w górę, obracając tułów; wzrok za dłonią.','Wróć i zmień nogę.'],feel:'Rozciąganie przodu biodra tylnej nogi i obrót w klatce.',err:'Przednie kolano ucieka do środka albo pięta odrywa się od podłogi.'},
  hinge:{how:['Stań prosto, stopy na szerokość bioder, kij wzdłuż pleców.','Kij dotyka głowy, łopatek i krzyża przez cały ruch.','Cofaj biodra do tyłu, kolana lekko ugięte, tułów pochyla się do przodu.','Gdy poczujesz napięcie z tyłu ud, wróć, wypychając biodra do przodu.'],feel:'Napięcie z tyłu ud i w pośladkach.',err:'Kij odrywa się od głowy lub krzyża: plecy się zaokrąglają.'},
  zwis:{how:['Chwyć drążek nachwytem, trochę szerzej niż barki, i zawiśnij na prostych rękach.','Ściągnij łopatki w dół, jakbyś chciał odsunąć barki od uszu, łokcie proste.','Rozluźnij i powtórz kilka razy. Dwa razy po około 20 s.'],feel:'Rozciąganie pod pachami i w przedramionach.',err:'Bujanie się albo zwis z barkami całkowicie przy uszach przez cały czas.'},
  frontrack:{how:['Kij lub pusty gryf na przednich barkach, palce pod gryfem, chwyt trochę szerzej niż barki.','Unoś łokcie wysoko do przodu, klatka w górze.','Przytrzymaj kilka sekund i opuść łokcie. Powtórz kilka razy.'],feel:'Rozciąganie w tricepsach, pod pachami i w nadgarstkach.',err:'Pochylanie tułowia, żeby łatwiej unieść łokcie.'},
  zginacze:{how:['Klęk jednonóż: tylne kolano na macie, przednie kolano nad kostką.','Podwiń miednicę (pośladek tylnej nogi napięty).','Przesuń biodra lekko do przodu, tułów prosto.','Oddychaj spokojnie. Połowa czasu na stronę.'],feel:'Rozciąganie z przodu biodra tylnej nogi.',err:'Wyginanie się w krzyżu zamiast podwinięcia miednicy.'},
  slizgi:{how:['Stań plecami do ściany, stopy trochę od niej, pośladki, plecy i głowa przy ścianie.','Łokcie i dłonie na ścianie w kształcie litery W.','Przesuwaj ręce w górę do litery Y, nie odrywając ich od ściany.','Wróć do W, ściągając łopatki w dół.'],feel:'Praca dolnej części mięśnia czworobocznego, rozciąganie klatki.',err:'Odrywanie dłoni lub łokci od ściany albo wyginanie się w krzyżu.'},
  rotacje:{how:['Stań bokiem do gumy przymocowanej na wysokości łokcia.','Łokieć przy tułowiu, zgięty pod kątem prostym (pomaga zwinięty ręcznik pod pachą).','Obracaj przedramię na zewnątrz, łokieć zostaje przy boku.','Wróć powoli. Połowa czasu na rękę.'],feel:'Tył barku pracuje.',err:'Łokieć odjeżdża od tułowia albo obracasz cały tułów.'},
  pompki:{how:['Dłonie na ławce trochę szerzej niż barki.','Ciało w jednej linii od głowy do pięt, brzuch i pośladki napięte.','Opuść klatkę do ławki, łokcie około 45° od tułowia.','Wypchnij się spokojnie do prostych rąk.'],feel:'Klatka, przód barków i tricepsy robią się ciepłe.',err:'Biodra opadają albo łokcie rozjeżdżają się na boki.'},
  pos:{how:['Połóż się na plecach, nogi ugięte, stopy na podłodze.','Połóż kostkę jednej nogi na kolanie drugiej.','Chwyć udo dolnej nogi i przyciągaj obie nogi do klatki.','Głowa i barki luźno na podłodze. Połowa czasu na stronę.'],feel:'Rozciąganie w pośladku nogi założonej na kolano.',err:'Unoszenie głowy i spinanie karku.'},
  klatka:{how:['Stań bokiem do ściany lub framugi.','Przedramię na ścianie, łokieć na wysokości barku.','Obracaj tułów powoli od ściany, aż poczujesz rozciąganie.','Oddychaj spokojnie. Połowa czasu na stronę.'],feel:'Rozciąganie w klatce i przodzie barku.',err:'Ból z przodu barku: obniż łokieć lub zmniejsz obrót.'},
  najszerszy:{how:['Klęknij przed ławką, łokcie na ławce, dłonie razem.','Cofaj biodra w stronę pięt, klatka opada między ramiona.','Przytrzymaj i oddychaj spokojnie.'],feel:'Rozciąganie pod pachami i wzdłuż boków tułowia, także w tricepsach.',err:'Mocne wyginanie się w krzyżu. Brzuch lekko napięty.'},
  dziecko:{how:['Klęknij, kolana trochę szerzej niż biodra, duże palce stóp razem.','Usiądź na piętach.','Wyciągnij ręce daleko przed siebie i opuść czoło do podłogi.','Rozluźnij plecy i oddychaj spokojnie.'],feel:'Rozluźnienie pleców, lekkie rozciąganie pod pachami i w biodrach.',err:'Spinanie barków; jeśli kolana bolą, połóż koc pod kolana.'},
  dwuglowe:{how:['Połóż się na plecach, jedna noga prosto na podłodze.','Drugą prostą nogę unoś w górę; pomóż sobie taśmą, ręcznikiem albo rękami pod kolanem.','Zatrzymaj się, gdy poczujesz rozciąganie, kolano proste.','Połowa czasu na stronę.'],feel:'Rozciąganie z tyłu uda, czasem w łydce.',err:'Zginanie kolana albo odrywanie bioder od podłogi.'},
  czworoglowe:{how:['Połóż się na boku, dolna ręka pod głową.','Górną ręką chwyć kostkę górnej nogi.','Przyciągnij piętę do pośladka, kolana obok siebie.','Lekko wypchnij biodro do przodu. Połowa czasu na stronę.'],feel:'Rozciąganie z przodu uda.',err:'Kolano odjeżdża do przodu lub do góry.'},
  biceps:{how:['Stań bokiem do ściany, prosta ręka za tobą na wysokości barku.','Dłoń płasko na ścianie, kciuk w dół.','Powoli obracaj tułów od ściany.','Połowa czasu na rękę.'],feel:'Rozciąganie w bicepsie i z przodu barku.',err:'Mrowienie w ręce: zmniejsz obrót.'},
  oddech:{how:['Połóż się na plecach, nogi ugięte, ręce luźno.','Wdech nosem przez około 4 s; najpierw unosi się brzuch.','Wydech przez około 6 s; rozluźnij barki i szczękę.','Powtarzaj przez całą minutę.'],feel:'Spokój, wolniejsze tętno.',err:'Oddech tylko górną częścią klatki z uniesionymi barkami.'}
};
// Plan startowy wbudowany w aplikację; plany od trenera lub od Claude wczytuje się z pliku (Ustawienia → Plany treningowe)
const DEF_ROUT={w:[["krazenia", 45], ["goblet", 60], ["koci", 45], ["openbook", 60], ["mostek", 45], ["aparty", 45], ["wykrok", 60]],s:[["zginacze", 60], ["pos", 60], ["klatka", 60], ["najszerszy", 45], ["dziecko", 45], ["oddech", 60]]};
const BUILTIN=[{type:'dziennik-plan',v:1,id:'start',name:'Plan startowy',sub:'Całe ciało, 3 dni',dayPrefix:'Dzień ',weeks:4,
  days:[
    {name:'A',ex:[['Przysiad',3,8,'',2],['Wyciskanie hantli',3,10,'',2],['Wiosłowanie hantlem jednorącz',3,10,'',2],['Rumuński martwy ciąg',3,10,'',2],['Dead bug (zdechły robak)',3,'max']]},
    {name:'B',ex:[['Martwy ciąg klasyczny',3,6,'',2],['OHP',3,8,'',2],['Podciąganie nachwytem',3,8,'',2],['Przysiad bułgarski',3,10,'',2],['Ab wheel',3,'max']]},
    {name:'C',ex:[['Wyciskanie z pauzą 2 s',3,6,'',2],['Wypychanie nóg na suwnicy',3,10,'',2],['Ściąganie drążka szerokim chwytem',3,10,'',2],['Hip thrust',3,10,'',2],['Unoszenie nóg w zwisie',3,'max']]}
  ],
  extra:{sport:[[['Wznosy bokiem',3,12,10]],[['Face pull',3,12,10]],[['Wznosy bokiem',3,12,10],['Lina na rolce',3,'max',null,null,60,'30–40 s']]],
         wolverine:[[['Wznosy bokiem',3,12,10,'A'],['Uginanie ramion z hantlami',2,12,10,'A']],[['Face pull',3,12,10,'A'],['Prostowanie ramion na wyciągu',2,12,10,'A']],[['Wznosy bokiem',3,12,10]]],
         sila:[[],[],[]]}}];
const BUILTIN_IDS=BUILTIN.map(p=>p.id);
const PLANS={},ADD={},SYL={},ROUT={},PLANSRC={},PLANCUES={};
const UNIT={'Lina na rolce':'s','Hollow body':'s'};
// Cele: zakres serii dla partii priorytetowych, kardio tygodniowo, białko g/kg
const GOALS={
  sport:{name:'Sportowa sylwetka',sec:'Sylwetka sportowa',desc:'Szczupła, umięśniona sylwetka sportowca: barki, plecy i ćwiczenia z masą ciała, mniej izolacji na ramiona, regularne spokojne kardio.',
    vol:[8,16],prio:['bb','pion','bt'],cardio:{min:60,max:90,n:2},protein:[1.8,2.2],kcal:'na utrzymanie wagi: budowa mięśni bez odkładania tłuszczu'},
  wolverine:{name:'Wolverine',sec:'Sylwetka',desc:'Duże barki, szerokie plecy i mocne ramiona przy niskim poziomie tłuszczu. Więcej serii na górę ciała.',
    vol:[10,20],prio:['bb','pion','bt','biceps','triceps'],cardio:{min:0,max:60,n:1},protein:[1.6,2.2],kcal:'lekka nadwyżka, ok. 200–300 kcal ponad utrzymanie'},
  sila:{name:'Siła (trójbój)',sec:'Dodatki',desc:'Tylko plan i uzupełnienie, bez dodatkowych ćwiczeń sylwetkowych. Priorytet: wyniki w przysiadzie, wyciskaniu i martwym ciągu.',
    vol:[6,16],prio:[],cardio:{min:0,max:60,n:1},protein:[1.6,2.0],kcal:'utrzymanie albo lekka nadwyżka'}
};
const GOAL=()=>GOALS[S.goal]||GOALS.sport;

// Zamienniki: ten sam wzorzec ruchu, inny bodziec
const ALT={
  'Przysiad':['Front squat','Przysiad z pauzą','Hack squat','Przysiad goblet'],
  'Front squat':['Przysiad','Przysiad z pauzą','Hack squat','Przysiad goblet'],
  'Hack squat':['Wypychanie nóg na suwnicy','Przysiad goblet','Front squat','Przysiad z pauzą'],
  'Split squat':['Przysiad bułgarski','Wykroki chodzone','Wejścia na skrzynię'],
  'Przysiad bułgarski':['Split squat','Wykroki chodzone','Wejścia na skrzynię'],
  'Martwy ciąg klasyczny':['Martwy ciąg sumo','Martwy ciąg z trap bar','Rumuński martwy ciąg'],
  'Wyciskanie touch and go':['Wyciskanie z pauzą 2 s','Wyciskanie hantli','Larsen press'],
  'Wyciskanie leżąc (WLZ)':['Wyciskanie hantli','Larsen press','Floor press'],
  'Wyciskanie leżąc wąsko':['Floor press','Wyciskanie hantli chwytem neutralnym','Pompki na poręczach'],
  'Larsen press':['Wyciskanie z pauzą 2 s','Wyciskanie hantli','Spoto press','Wyciskanie hantli na skosie dodatnim'],
  'Floor press':['Wyciskanie leżąc wąsko','Wyciskanie z pauzą 2 s','Wyciskanie hantli','JM press'],
  'OHP':['Wyciskanie hantli nad głowę siedząc','Landmine press'],
  'Landmine press':['Wyciskanie hantli nad głowę siedząc','OHP'],
  'Wyciskanie hantli chwytem młotkowym':['Wyciskanie hantli na skosie dodatnim','Pompki z obciążeniem','Pompki na poręczach'],
  'Wiosłowanie podchwytem':['Wiosłowanie hantlem jednorącz','Wiosłowanie na wyciągu siedząc','Kas row w oparciu o ławkę'],
  'Kas row w oparciu o ławkę':['Wiosłowanie hantlem jednorącz','Wiosłowanie podchwytem','Wiosłowanie na maszynie'],
  'Pendlay row':['Wiosłowanie sztangą w opadzie','Wiosłowanie hantlem jednorącz','Wiosłowanie na maszynie'],
  'Face pull':['Odwrotne rozpiętki na maszynie','Trap Y raise'],
  'Odwrotne rozpiętki na maszynie':['Y raise i rozpiętki z hantlami','Face pull','Trap Y raise'],'Trap Y raise':['Y raise i rozpiętki z hantlami','Odwrotne rozpiętki na maszynie'],
  'Bayesian curl':['Uginanie ramion z hantlami','Biceps z supinacją'],
  'Ściąganie drążka nachwytem':['Podciąganie nachwytem','Ściąganie drążka chwytem neutralnym'],
  'Ściąganie drążka poziomo':['Wiosłowanie hantlem jednorącz','Wiosłowanie na maszynie'],
  'Podciąganie podchwytem':['Ściąganie drążka podchwytem','Podciąganie chwytem neutralnym','Ściąganie drążka chwytem neutralnym'],
  'Hammer na plecy szeroko':['Ściąganie drążka szerokim chwytem','Podciąganie nachwytem','Ściąganie drążka chwytem neutralnym'],
  'Uginanie podudzi':['Uginanie podudzi siedząc','Rumuński martwy ciąg','Nordic curl'],
  'Uginanie podudzi siedząc':['Uginanie podudzi','Rumuński martwy ciąg','Nordic curl'],
  'Nordic curl':['Uginanie podudzi leżąc','Rumuński martwy ciąg']
};

const VER='2027-01-01b';
// Osobna aplikacja: własny klucz pamięci. Strony z tego samego adresu (np. github.io) dzielą pamięć przeglądarki,
// więc klucz starej aplikacji (OLDKEY) jest tu wyłącznie czytany, nigdy zapisywany.
const KEY='dziennik-silowy-2-v1', OLDKEY='dziennik-silowy-v1';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isNaN(n)?null:n};
const pl=(n,f)=>n+' '+(n===1?f[0]:(n%10>=2&&n%10<=4&&(n%100<12||n%100>14))?f[1]:f[2]);
const TR=['trening','treningi','treningów'];
const fmt=n=>String(Math.round(n*100)/100).replace('.',',');
const fdate=iso=>new Date(iso).toLocaleDateString('pl-PL',{day:'2-digit',month:'2-digit',year:'2-digit'});

function fresh(){return {plan:'start',week:1,day:0,drafts:{},sessions:[],rest:120,tab:'trening',weak:{},extras:{},syl:true,post:null,starts:{},sylOff:{},shortRest:{},longOk:{},swaps:{},cycles:{},wEnds:{},bw:[],notes:{},cardio:[],waist:[],goal:'sport',userPlans:{},migs:[],cdraft:null,profile:'',cues:{},deleted:{},restored:{}}}
const BWX=['Ab wheel','Dead bug (zdechły robak)','Hollow body','Unoszenie nóg w zwisie','Lina na rolce'];
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&Array.isArray(s.sessions)){
  // naprawa uszkodzonych wpisów, żeby jeden wadliwy trening nie blokował całej aplikacji
  s.sessions=s.sessions.filter(x=>x&&typeof x==='object'&&!isNaN(Date.parse(x.date)));
  s.sessions.forEach(x=>{x.ex=(Array.isArray(x.ex)?x.ex:[]).filter(e=>e&&typeof e.name==='string');x.ex.forEach(e=>{e.sets=(Array.isArray(e.sets)?e.sets:[]).filter(z=>z&&typeof z==='object');if(e.note&&!Array.isArray(e.note.tags))e.note.tags=[]})});
  s.sessions.forEach(x=>(x.ex||[]).forEach(e=>{if(BWX.includes(e.name))e.sets.forEach(z=>{z.w=null;(z.parts||[]).forEach(q=>q.w=null)})}));
  return Object.assign(fresh(),s)}}catch(e){try{const raw=localStorage.getItem(KEY);if(raw)localStorage.setItem(KEY+'-uszkodzone',raw)}catch(q){}}return fresh()}
let S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Nie udało się zapisać danych w telefonie')}}

// lżejszy tydzień (deload): w ćwiczeniach planu o jedną serię mniej i ok. 10% lżej; wyniki z takiego tygodnia nie liczą się do podpowiedzi ani do zastoju
const isLight=(plan,week)=>!!(PLANS[plan]&&(PLANS[plan].light||[]).includes(week));
const lightEx=ex=>ex[1]>=3?[ex[0],ex[1]-1,...ex.slice(2)]:ex;
const wasLight=(s,e)=>{if(!isLight(s.plan,s.week)&&!isTest(s.plan,s.week))return false;const D=PLANS[s.plan].days[s.day];return !!(D&&(D.ex.some(q=>q[0]===e.name||q[0]===e.from)||((SYL[s.plan]||[])[s.day]||[]).some(q=>q[0]===e.name)||((ADD[s.plan]||[])[s.day]||[]).some(q=>q[0]===e.name)))};
// tydzień testu (ostatni blok cyklu): w bojach rozgrzewka, jedna ciężka trójka z 1–2 powtórzeniami w zapasie i 2 serie po 5 ok. 10% lżej; pozostałe ćwiczenia jak w lżejszym tygodniu.
// Wyniki tego tygodnia nie wpływają na podpowiedzi i zastój, a trójka trafia do podsumowania cyklu.
const isTest=(plan,week)=>!!(PLANS[plan]&&(PLANS[plan].test||[]).includes(week));
const isTestLift=ex=>ex[3]==='rampa'||MAIN_N.includes(ex[0]);
const testEx=ex=>[ex[0],2,5,'test',2,3];
// zapas dopisany do serii (najwyżej 3); bez wpisu 0
const e1rir=(x,def=0)=>e1rm(x.w,x.r+Math.min(3,x.rir??def));
function testE1now(name){const h=metricHistR(name).slice(-4);return h.length?Math.max(...h.map(x=>x.vr||x.v)):0}
function testSug(ex){const e1=testE1now(ex[0]);if(!e1)return null;const inc=incFor(ex[0]),top=Math.max(inc,Math.floor(e1/(1+5/30)/inc+1e-6)*inc),back=Math.max(inc,Math.floor(top*.9/inc+1e-6)*inc);
  return setsFor(ex).map(st=>({w:st.top?top:back,up:false,inc}))}
function testHint(ex){const e1=testE1now(ex[0]);
  return {t:`Tydzień testu. Rozgrzej się jak zwykle, potem jedna ciężka seria 3 powtórzeń z 1–2 powtórzeniami w zapasie${e1?` (ciężar w polu kg wynika z szacowanego 1RM ${fmt(Math.round(e1*2)/2)} kg; jeśli rozgrzewka idzie wyraźnie lekko, dołóż 2,5 kg)`:''}. Potem 2 serie po 5 ok. 10% lżej. Bez podejścia na maksa. Po trójce zaznacz, ile powtórzeń zostało w zapasie: bez tego wynik testu będzie zaniżony. Trójka trafi do podsumowania cyklu w Analizie.`}}
function setsFor(ex){const a=[];if(ex[5])a.push({t:ex[5],top:true});for(let i=0;i<ex[1];i++)a.push({t:ex[2]});return a}
function rirFor(ex,w){const v=ex[4];if(v==null||v==='')return null;return Array.isArray(v)?v[w-1]:v}
// planowane powtórzenia ćwiczenia w zapisanym treningu; gdy nie da się ustalić z planu, a wszystkie serie mają tyle samo powtórzeń, to ta liczba
function repsThen(s,e){
  const D=PLANS[s.plan]&&PLANS[s.plan].days[s.day], x=D&&D.ex.find(q=>q[0]===e.name||q[0]===e.from);
  if(x&&Number.isInteger(x[2]))return x[2];
  // dodatki celu (SYL) i uzupełnienie (ADD): górna granica zakresu z planu. Bez tego seria 9 przy planie 9–12 wyglądała jak nowy zakres i zatrzymywała progresję
  const y=[SYL,ADD].map(T=>((T[s.plan]||[])[s.day]||[]).find(q=>q[0]===e.name)).find(Boolean);if(!x&&y&&Number.isInteger(y[2]))return y[2];
  const w=e.sets.filter(q=>!q.top&&q.r&&!(q.parts&&q.parts.length)).map(q=>q.r);
  return w.length>=2&&w.every(r=>r===w[0])?w[0]:null;
}
// po gorszym dniu (nie po bólu) punktem wyjścia jest ostatni normalny trening z 5 tygodni, jeśli był cięższy
function lastFor(name){let bd=null;for(let i=S.sessions.length-1;i>=0;i--){const s=S.sessions[i],e=s.ex.find(x=>x.name===name);if(e&&e.sets.length&&!wasLight(s,e)){
  const z=e.note&&(e.note.tags||[]).includes('zle')&&!isPain(e),pw=q=>q.sets.some(x=>x.w)?Math.max(...q.sets.map(x=>x.w||0)):q.sets.reduce((a,x)=>a+(x.r||0),0)/q.sets.length;
  if(!bd&&z){const p=S.sessions.slice(0,i).reverse().find(q=>{const f=q.ex.find(x=>x.name===name);return f&&f.sets.length&&!wasLight(q,f)&&!badDay(f)}),f=p&&p.ex.find(x=>x.name===name);if(f&&Date.parse(s.date)-Date.parse(p.date)<35*864e5&&pw(f)>pw(e)){bd=s;continue}}
  if(bd&&badDay(e))continue;
  const la=e.sets.filter(x=>!x.top&&x.rir!=null).pop(), D=PLANS[s.plan]&&PLANS[s.plan].days[s.day], px=D&&D.ex.find(q=>q[0]===name||q[0]===e.from), sy=!px&&((SYL[s.plan]||[])[s.day]||[]).some(q=>q[0]===name);
  return{date:s.date,sets:e.sets,reps:repsThen(s,e),bad:!!bd||!!badDay(e),back:!!bd,rirA:la?la.rir:null,rirT:px?rirFor(px,s.week):sy?1.5:null,
    nb:s.plan!==S.plan||(s.cycle||1)!==(S.cycles[S.plan]||1),nr:noteRead(e.note)}}}return null}
// zapas w ostatniej serii względem planu: −1 = za mały (zostań przy ciężarze), +1 = duży zapas (podwójny krok), 0 = zgodnie z planem albo brak wpisu
// zapas 0, gdy plan chciał zostawić co najmniej 1 powtórzenie, też zatrzymuje dokładanie
const rirAdj=last=>!last||last.rirA==null||last.rirT==null?0:last.rirA<last.rirT-1||last.rirA===0&&last.rirT>=1?-1:last.rirA>=last.rirT+2?1:0;
// szacowane 1RM: w bojach tylko z serii do 12 powtórzeń, w pozostałych do 20 (inaczej serie po 15 nie dawałyby żadnego trendu)
const repLim=n=>MAIN_N.includes(n)?12:20;
