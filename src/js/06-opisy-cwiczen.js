// ---------- opisy ćwiczeń i mapa mięśni ----------
// [mocno, delikatnie, jak wykonać, na co uważać]
const ML={pecs:'klatka piersiowa',dF:'przednie barki',dS:'boczne barki',dR:'tylne barki',traps:'środek i góra pleców (czworoboczny)',lats:'najszerszy grzbietu',biceps:'biceps',triceps:'triceps',fore:'przedramiona',abs:'mięsień prosty brzucha',obl:'mięśnie skośne brzucha',erect:'prostowniki grzbietu',glutes:'pośladki',quads:'przód uda (czworogłowe)',hams:'tył uda (dwugłowe)',add:'przywodziciele (wewnętrzna strona uda)',calves:'łydki'};
const G={
 'Przysiad':[['quads','glutes'],['add','erect','abs'],'Sztanga na górze pleców, stopy na szerokość barków lub trochę szerzej, palce lekko na zewnątrz. Weź wdech w brzuch, napnij go i schodź, cofając biodra i uginając kolana, aż biodra zejdą co najmniej do wysokości kolan. Wstań, pchając podłogę całą stopą.','Kolana idą w stronę palców, nie do środka. Pięty cały czas na podłodze.'],
 'Front squat':[['quads'],['glutes','abs','erect','traps'],'Sztanga leży na przednich barkach, blisko szyi, łokcie wysoko przed sobą. Schodź pionowo w dół z prostymi plecami, aż uda zejdą poniżej równoległej. Wstając, pchaj łokciami w górę.','Gdy sztanga się zsuwa, zwykle opadły łokcie. Palce tylko podtrzymują gryf, nie muszą go ściskać.'],
 'Przysiad z pauzą':[['quads','glutes'],['add','erect','abs'],'Jak zwykły przysiad, ale na dole zatrzymaj się na 2 sekundy bez rozluźniania brzucha i dopiero wtedy wstań.','Użyj ok. 10–15% mniejszego ciężaru niż w zwykłym przysiadzie.'],
 'Hack squat':[['quads'],['glutes','add'],'Plecy przyklejone do oparcia maszyny, stopy na środku platformy na szerokość bioder. Zwolnij blokady, zejdź powoli jak najniżej bez odrywania pięt i miednicy, wypchnij całą stopą.','Nie zatrzaskuj kolan na górze. Stopy wyżej na platformie to więcej pośladków.'],
 'Wypychanie nóg na suwnicy':[['quads','glutes'],['add','hams'],'Usiądź plecami do oparcia, stopy na platformie na szerokość bioder. Opuszczaj platformę, aż kolana zbliżą się do klatki, bez odrywania miednicy, potem wypchnij.','Nie prostuj kolan do zablokowania.'],
 'Przysiad goblet':[['quads','glutes'],['abs','add'],'Trzymaj hantel pionowo przy klatce. Zejdź głęboko, łokcie między kolanami, plecy proste, i wstań.','Dobry do nauki głębokiej, stabilnej pozycji.'],
 'Split squat':[['quads','glutes'],['add'],'Stań w rozkroku przód–tył, tylna stopa na palcach. Opuszczaj tylne kolano pionowo prawie do podłogi, przednia pięta zostaje na ziemi, wróć w górę. Wszystkie powtórzenia na jedną nogę, potem na drugą.','Tułów lekko pochylony to więcej pośladka, wyprostowany to więcej przodu uda.'],
 'Przysiad bułgarski':[['quads','glutes'],['add','hams'],'Tylna stopa grzbietem na ławce, przednia około dużego kroku przed nią. Opuszczaj się pionowo, aż przednie udo będzie mniej więcej równolegle do podłogi, wypchnij się przez przednią piętę.','Na drugą nogę przechodź bez przerwy, bo ona w tym czasie odpoczywała.'],
 'Wykroki chodzone':[['quads','glutes'],['add','hams'],'Zrób krok w przód, opuść tylne kolano blisko podłogi, wypchnij się przednią nogą i od razu zrób krok drugą nogą.','Krótkie kroki to więcej przodu uda, dłuższe to więcej pośladków.'],
 'Wejścia na skrzynię':[['quads','glutes'],['hams'],'Postaw całą stopę na skrzyni tak, by kolano było zgięte ok. 90°. Wejdź, pchając przez piętę przedniej nogi, bez odbijania się tylną. Schodź powoli.','Im wyższa skrzynia, tym więcej pracy pośladków.'],
 'Martwy ciąg klasyczny':[['glutes','hams','erect'],['quads','traps','fore','lats'],'Stopy na szerokość bioder, gryf nad środkiem stopy. Chwyć sztangę tuż przy nogach, opuść biodra, wyprostuj plecy i napnij najszersze, jakbyś chował łopatki do kieszeni. Pchnij podłogę nogami i prowadź gryf blisko ciała aż do pełnego wyprostu bioder.','Plecy nie mogą się zaokrąglać. Na górze nie odchylaj się do tyłu.'],
 'Martwy ciąg sumo':[['glutes','quads','add'],['hams','erect','traps'],'Szeroki rozstaw stóp, palce na zewnątrz, chwyt wąski między nogami. Wypychaj kolana na boki, tułów bardziej pionowy niż w klasycznym, pchnij podłogę nogami na boki i w dół.','Biodra nie mogą wystrzelić w górę przed sztangą.'],
 'Martwy ciąg z trap bar':[['quads','glutes'],['hams','erect','traps','fore'],'Stań w środku sześciokątnej sztangi, uchwyty po bokach ciała. Pozycja jak do skoku w górę: biodra nisko, plecy proste. Wstań, pchając podłogę.','Łatwiejszy dla pleców niż klasyczny martwy ciąg.'],
 'Martwy ciąg z deficytu':[['glutes','hams','erect','quads'],['traps','fore'],'Jak klasyczny martwy ciąg, ale stoisz na podwyższeniu 2–5 cm. Dłuższa droga wzmacnia oderwanie sztangi od ziemi.','Zacznij od ok. 10% mniejszego ciężaru.'],
 'Martwy ciąg z pauzą pod kolanem':[['erect','hams','glutes'],['quads','traps','fore'],'Jak klasyczny martwy ciąg, ale zatrzymaj sztangę na 2 sekundy tuż pod kolanami, utrzymując proste plecy, i dopiero wtedy dokończ ruch.','Wyraźnie mniejszy ciężar niż w zwykłym martwym.'],
 'Martwy ciąg z bloków':[['glutes','erect','traps'],['hams','fore'],'Sztanga leży na blokach na wysokości kolan lub tuż pod nimi. Ćwiczysz górną część ruchu i zamknięcie bioder.','Nie odchylaj się do tyłu na górze.'],
 'Rumuński martwy ciąg':[['hams','glutes'],['erect','fore'],'Zacznij z góry, sztanga w rękach. Lekko ugnij kolana i cofaj biodra, zsuwając gryf po udach, aż poczujesz mocne rozciągnięcie tyłu ud, zwykle do połowy piszczeli. Wróć, wypychając biodra do przodu.','Plecy proste, kolana prawie się nie ruszają.'],
 'Good morning':[['hams','erect'],['glutes'],'Sztanga na plecach jak do przysiadu, kolana lekko ugięte. Pochylaj tułów, cofając biodra, aż plecy będą prawie równolegle do podłogi albo poczujesz rozciąganie z tyłu ud, i wróć.','Zacznij bardzo lekko, to ćwiczenie łatwo przeciążyć.'],
 'Hip thrust':[['glutes'],['hams','quads'],'Łopatki oparte o ławkę, sztanga na biodrach (z podkładką). Stopy tak, by na górze piszczele były pionowe. Unieś biodra do linii ciała, ściśnij pośladki na 1 sekundę, opuść.','Broda lekko przy klatce, nie wyginaj lędźwi na górze.'],
 'Nordic curl':[['hams'],['glutes','calves'],'Klęknij z zablokowanymi piętami. Trzymając linię kolana–biodra–barki, powoli opadaj do przodu tak długo, jak dasz radę, złap się rękami i odepchnij w górę.','Najważniejsza jest powolna faza opadania.'],
 'Uginanie podudzi':[['hams'],['calves'],'Leżąc przodem na maszynie, kolana tuż za ławką na wysokości osi, wałek nad piętami. Uginaj kolana do końca w 1–2 s, zatrzymaj 1 s na górze i opuszczaj 3 s.','Biodra przez cały czas wciśnięte w ławkę. Gdy maszyna jest zajęta, zamień tylko na dziś na wersję siedzącą (inna maszyna = inne ciężary).'],
 'Uginanie podudzi siedząc':[['hams'],['calves'],'Siedząc, kolana na wysokości osi maszyny, wałek uda tuż nad kolanami, wałek pod łydkami nad piętami. Uginaj do końca w 1–2 s, zatrzymaj 1 s i wracaj 3 s.','Plecy oparte, uda nie unoszą się spod wałka.'],
 'Uginanie podudzi leżąc':[['hams'],['calves'],'Leżąc przodem na maszynie, wałek nad piętami. Ugnij kolana do końca, zatrzymaj na chwilę i opuszczaj powoli.','Nie odrywaj bioder od ławki.'],
 'Przywodzenie na maszynie':[['add'],[],'Usiądź, poduszki po wewnętrznej stronie kolan. Ściskaj nogi do środka, zatrzymaj na chwilę, wracaj powoli.','Pełny, kontrolowany zakres, bez szarpania.'],
 'Wyciskanie touch and go':[['pecs'],['triceps','dF'],'Połóż się tak, by oczy były pod gryfem. Ściągnij i opuść łopatki, stopy mocno na podłodze. Opuść sztangę kontrolowanie na dolną część klatki i bez pauzy, płynnie wyciśnij w górę.','Dotknij klatki, ale nie odbijaj od niej sztangi.'],
 'Wyciskanie leżąc (WLZ)':[['pecs'],['triceps','dF'],'Wyciskanie leżąc: łopatki ściągnięte i opuszczone, stopy na podłodze. Opuść sztangę na dolną część klatki i wyciśnij w górę, zgodnie ze wskazówkami trenera.','Nadgarstki proste, gryf nad łokciami.'],
 'Wyciskanie z pauzą 2 s':[['pecs'],['triceps','dF'],'Jak wyciskanie leżąc, ale zatrzymaj sztangę na klatce na 2 sekundy bez rozluźniania i dopiero wtedy wyciśnij.','Ciężar ok. 10% mniejszy niż bez pauzy.'],
 'Larsen press':[['pecs'],['triceps','dF'],'Wyciskanie leżąc z nogami uniesionymi nad podłogę lub wyprostowanymi na ławce. Bez podparcia nóg nie możesz się odbić, więc pracuje sama góra ciała.','Ciężar zwykle 5–10% mniejszy niż w klasycznym wyciskaniu.'],
 'Spoto press':[['pecs'],['triceps','dF'],'Opuszczaj sztangę i zatrzymaj ją 2–3 cm nad klatką na 1–2 sekundy, potem wyciśnij.','Pomaga przy słabości tuż nad klatką.'],
 'Wyciskanie leżąc wąsko':[['triceps','pecs'],['dF'],'Chwyt na szerokość barków, łokcie bliżej tułowia. Opuszczaj sztangę na dolną część mostka i wyciśnij.','Zbyt wąski chwyt obciąża nadgarstki.'],
 'Floor press':[['triceps','pecs'],['dF'],'Leżąc na podłodze pod sztangą w stojakach, opuszczaj ją, aż ramiona oprą się o podłogę. Zatrzymaj się na chwilę bez rozluźniania i wyciśnij.','Nie odbijaj łokci od podłogi.'],
 'JM press':[['triceps'],['pecs'],'Wąski chwyt jak przy wyciskaniu wąsko. Opuszczaj sztangę w stronę brody, zginając łokcie do przodu, i wyprostuj ręce. To połączenie wyciskania i francuza.','Lekko, łokcie są tu wrażliwe.'],
 'Wyciskanie hantli':[['pecs'],['triceps','dF'],'Leżąc na ławce, hantle przy klatce, łokcie ok. 45° od tułowia. Wyciśnij w górę, lekko zbliżając hantle, i opuszczaj powoli.','Nie uderzaj hantlami o siebie na górze.'],
 'Wyciskanie hantli chwytem młotkowym':[['pecs','triceps'],['dF'],'Jak wyciskanie hantli, ale dłonie zwrócone do siebie (kciuki w stronę głowy), łokcie blisko tułowia.','Oszczędza barki i mocniej angażuje triceps.'],
 'Wyciskanie hantli chwytem neutralnym':[['pecs','triceps'],['dF'],'Jak wyciskanie hantli, ale dłonie zwrócone do siebie, łokcie blisko tułowia.','Oszczędza barki i mocniej angażuje triceps.'],
 'Wyciskanie hantli na skosie dodatnim':[['pecs','dF'],['triceps'],'Ławka ustawiona na 30–45°. Hantle przy górnej części klatki, wyciśnij w górę i opuść powoli.','Zbyt stromy kąt przerzuca pracę na barki.'],
 'Wyciskanie na skosie dodatnim':[['pecs','dF'],['triceps'],'Ławka na 30–45°. Opuść sztangę na górną część klatki i wyciśnij w górę.','Zbyt stromy kąt przerzuca pracę na barki.'],
 'Pompki na poręczach':[['triceps','pecs'],['dF'],'Podpór na poręczach, ręce proste. Opuszczaj się, zginając łokcie do ok. 90°, tułów lekko pochylony, i wypchnij się w górę.','Nie schodź zbyt nisko, jeśli czujesz barki.'],
 'Pompki z obciążeniem':[['pecs'],['triceps','dF','abs'],'Pompki z talerzem na plecach lub w kamizelce. Ciało w jednej linii, klatka blisko podłogi, wypchnij się.','Biodra nie opadają.'],
 'OHP':[['dF'],['dS','triceps','traps','abs'],'Stojąc, sztanga na przednich barkach, chwyt trochę szerszy niż barki. Napnij brzuch i pośladki, wyciśnij sztangę pionowo nad głowę. Głowa lekko cofa się, żeby przepuścić gryf, a na górze wraca pod sztangę.','Nie wyginaj się w lędźwiach, ściśnij pośladki.'],
 'Wyciskanie hantli nad głowę siedząc':[['dF'],['dS','triceps'],'Siedząc z oparciem, hantle na wysokości uszu. Wyciśnij w górę i opuszczaj powoli.','Plecy przy oparciu, bez wyginania.'],
 'Landmine press':[['dF','pecs'],['triceps','abs'],'Koniec sztangi zaczepiony w rogu lub uchwycie. Drugi koniec trzymasz przy barku i wyciskasz ukośnie w górę i do przodu.','Ćwiczenie przyjazne dla barków.'],
 'Wznosy bokiem':[['dS'],['traps'],'Stojąc, hantle przy biodrach, łokcie lekko ugięte. Unoś ręce bokiem do wysokości barków, prowadząc łokciami, i opuszczaj powoli.','Bez bujania tułowiem. Lepiej lżej i pełny ruch.'],
 'Powell raises':[['dR','dS'],[],'Połóż się bokiem na ławce skośnej. Górną ręką z hantlem unoś ramię z dołu do pionu, łokieć lekko ugięty, i opuszczaj powoli.','Bardzo lekki hantel, liczy się kontrola.'],
 'Trap Y raise':[['traps','dR'],['dS'],'Leżąc przodem na ławce skośnej, z lekkimi hantlami. Unoś proste ręce przed siebie i na skos, w kształt litery Y, kciuki w górę, łopatki ściągając w dół.','Bardzo lekkie ciężary.'],
 'Face pull':[['dR','traps'],['biceps'],'Linka wyciągu na wysokości twarzy, chwyt za linę. Ciągnij do twarzy, rozchylając końce liny na boki i obracając ręce na zewnątrz, aż pięści będą obok uszu. Zatrzymaj, wróć.','Dłuższa lina lub dwie liny dają pełniejszy ruch.'],
 'Y raise i rozpiętki z hantlami':[['dR','traps'],['dS'],'Leżąc przodem na ławce skośnej (30–45°), klatka oparta, lekkie hantle w zwisie. 10 powtórzeń: unoś proste ręce przed siebie i lekko na boki, w kształt litery Y, kciuki w górę. Bez przerwy 10 rozpiętek: rozchylaj ręce na boki do linii barków. Potem znów 10 Y i 10 rozpiętek, razem 40 powtórzeń tym samym ciężarem.','Bardzo lekkie hantle, ok. 2–5 kg. Klatka cały czas na ławce, łopatki w dół, łokcie lekko ugięte, bez bujania. Ukłucie z przodu barku przy Y: skróć zakres. Zapisuj jako 2 serie: Y i rozpiętki; ciężar dokładaj, gdy wszystkie 40 powtórzeń wychodzi czysto.'],
 'Odwrotne rozpiętki na maszynie':[['dR'],['traps'],'Usiądź przodem do oparcia maszyny do rozpiętek. Rozchylaj proste ręce do tyłu do linii barków, zatrzymaj, wracaj powoli.','Nie ściągaj mocno łopatek, niech pracują barki.'],
 'Podciąganie nachwytem':[['lats'],['biceps','traps','fore','dR'],'Chwyt nachwytem trochę szerszy niż barki. Z pełnego zwisu ściągnij łopatki w dół i podciągnij się, aż broda minie drążek. Opuszczaj się powoli do pełnego wyprostu rąk.','Bez bujania. Dodatkowy ciężar na pasie.'],
 'Podciąganie podchwytem':[['lats','biceps'],['traps','fore'],'Chwyt podchwytem na szerokość barków. Z pełnego zwisu podciągnij się, aż broda minie drążek, i opuszczaj powoli.','Pełny zwis na dole w każdym powtórzeniu.'],
 'Podciąganie chwytem neutralnym':[['lats','biceps'],['traps','fore'],'Uchwyty równoległe, dłonie zwrócone do siebie. Z pełnego zwisu podciągnij się i opuszczaj powoli.','Przyjazne dla łokci i barków.'],
 'Ściąganie drążka nachwytem':[['lats'],['biceps','traps','dR'],'Usiądź z udami pod wałkami, chwyt nachwytem szerzej niż barki. Ściągnij drążek do górnej części klatki, prowadząc łokcie w dół i do tyłu, wróć do pełnego wyprostu.','Nie odchylaj się mocno do tyłu.'],
 'Ściąganie drążka szerokim chwytem':[['lats'],['biceps','traps','dR'],'Jak ściąganie nachwytem, z szerokim chwytem. Ściągnij drążek do górnej części klatki, łokcie w dół, wróć do pełnego wyprostu.','Ruch z łokci, nie z dłoni.'],
 'Ściąganie drążka podchwytem':[['lats','biceps'],['traps'],'Chwyt podchwytem na szerokość barków. Ściągnij drążek do górnej części klatki, łokcie blisko tułowia, wróć do pełnego wyprostu.','Kontrolowany powrót.'],
 'Ściąganie drążka chwytem neutralnym':[['lats'],['biceps','traps'],'Uchwyt z równoległymi rączkami. Ściągnij do górnej części klatki, łokcie w dół, wróć do pełnego wyprostu.','Kontrolowany powrót.'],
 'Hammer na plecy szeroko':[['lats'],['traps','biceps','dR'],'Maszyna do ściągania z szerokimi uchwytami. Ściągaj uchwyty w dół do linii barków, prowadząc łokcie w dół, i wracaj do pełnego wyprostu.','Klatka blisko oparcia, bez szarpania.'],
 'Ściąganie drążka poziomo':[['traps','lats'],['biceps','dR','erect'],'Usiądź przy wyciągu dolnym, stopy na podpórkach, kolana lekko ugięte. Przyciągnij uchwyt do brzucha, ściągając łopatki, tułów nieruchomy, i wróć, pozwalając łopatkom się rozsunąć.','Nie bujaj tułowiem.'],
 'Wiosłowanie na wyciągu siedząc':[['traps','lats'],['biceps','dR','erect'],'Siedząc przy wyciągu dolnym, przyciągnij uchwyt do brzucha, ściągając łopatki, i wróć powoli.','Tułów nieruchomy.'],
 'Wiosłowanie na maszynie':[['traps','lats'],['biceps','dR'],'Klatka oparta o poduszkę maszyny. Przyciągaj uchwyty, ściągając łopatki, zatrzymaj i wracaj powoli.','Klatka nie odrywa się od poduszki.'],
 'Wiosłowanie podchwytem':[['lats','traps'],['biceps','erect','dR'],'Chwyć sztangę podchwytem na szerokość barków, pochyl tułów ok. 45° z prostymi plecami. Przyciągaj sztangę do dołu brzucha, łokcie blisko tułowia, i opuszczaj kontrolowanie.','Plecy nie ruszają się w górę i w dół.'],
 'Wiosłowanie sztangą w opadzie':[['traps','lats'],['biceps','erect','dR'],'Chwyt nachwytem, tułów mocno pochylony, plecy proste. Przyciągaj sztangę do dołu klatki i opuszczaj kontrolowanie.','Plecy nie ruszają się w górę i w dół.'],
 'Pendlay row':[['traps','lats'],['erect','biceps','dR','hams'],'Tułów równolegle do podłogi, sztanga na podłodze pod barkami. Każde powtórzenie zaczyna się od ziemi: dynamicznie przyciągnij sztangę do dolnej części klatki i odłóż ją na podłogę.','Plecy nie podnoszą się, gdy ciągniesz.'],
 'Kas row w oparciu o ławkę':[['traps','lats'],['biceps','dR'],'Wiosłowanie z klatką opartą o ławkę skośną. Przyciągaj ciężar do dołu klatki, ściągając łopatki, bez odrywania klatki od ławki, i opuszczaj powoli.','Oparcie odciąża dolną część pleców.'],
 'Wiosłowanie hantlem jednorącz':[['lats','traps'],['biceps','dR'],'Kolano i ręka na ławce, plecy równolegle do podłogi. Przyciągaj hantel do biodra, łokieć blisko ciała, i opuszczaj do pełnego rozciągnięcia.','Bez skręcania tułowia.'],
 'Biceps z supinacją':[['biceps'],['fore'],'Stojąc z hantlami, kciuki do przodu. Uginając łokieć, obracaj dłoń do góry, a na górze mały palec wyżej niż kciuk. Opuszczaj powoli.','Łokcie przy tułowiu.'],
 'Uginanie ramion z hantlami':[['biceps'],['fore'],'Stojąc, hantle przy biodrach, dłonie do przodu. Uginaj łokcie, nie ruszając ramion, i opuszczaj powoli.','Bez bujania tułowiem.'],
 'Uginanie ramion młotkowe':[['biceps','fore'],[],'Hantle trzymane jak młotek, kciuki w górę. Uginaj łokcie, ramiona przy tułowiu, opuszczaj powoli.','Wzmacnia też przedramiona.'],
 'Bayesian curl':[['biceps'],['fore'],'Stań tyłem do wyciągu dolnego, uchwyt w dłoni. Ręka zaczyna za linią tułowia, rozciągając biceps. Uginaj łokieć, nie przesuwając go do przodu, i wracaj powoli.','Małe skoki ciężaru, najlepiej najpierw dobić powtórzenia.'],
 'Francuz z przenoszeniem':[['triceps'],['lats'],'Leżąc na ławce, ciężar nad klatką. Uginaj łokcie, opuszczając ciężar za głowę, przenieś go trochę dalej za głowę, jak przy pullover, wróć i wyprostuj ręce.','Łokcie skierowane do sufitu, nie na boki.'],
 'Prostowanie ramion na wyciągu':[['triceps'],[],'Stań przy wyciągu górnym, łokcie przy tułowiu. Prostuj ręce w dół do pełnego wyprostu, zatrzymaj, wracaj powoli.','Łokcie się nie ruszają.'],
 'Dead bug (zdechły robak)':[['abs'],['obl'],'Leżąc na plecach, ręce w górze, nogi ugięte w powietrzu. Dociśnij lędźwie do podłogi i powoli prostuj przeciwną rękę i nogę, nie odrywając lędźwi, wróć i zmień stronę.','Powoli, z wydechem przy prostowaniu.'],
 'Hollow body':[['abs'],['obl'],'Leżąc na plecach, dociśnij lędźwie do podłogi, unieś barki i proste nogi kilka centymetrów nad podłogę. Utrzymaj pozycję „łódeczki”. Jako powtórzenia wpisuj liczbę sekund.','Gdy lędźwie się odrywają, ugnij kolana.'],
 'Brzuszki skośne':[['obl'],['abs'],'Leżąc z ugiętymi nogami, unoś tułów, kierując łokieć do przeciwnego kolana, i wracaj powoli. Na zmianę strony.','Nie ciągnij głowy rękami.'],
 'Ab wheel':[['abs'],['lats','obl','dF'],'Klęcząc, trzymaj kółko pod barkami. Napnij brzuch i pośladki, powoli tocz kółko do przodu tak daleko, jak utrzymasz proste plecy, i wróć tą samą drogą.','Lędźwie nie mogą się zapadać.'],
 'Unoszenie nóg w zwisie':[['abs'],['obl','fore'],'Zwis na drążku. Unoś nogi, ugięte lub proste, podwijając miednicę, bez bujania, i opuszczaj powoli.','Na końcu ruchu podwiń miednicę, wtedy pracuje brzuch, a nie tylko biodra.'],
 'Lina na rolce':[['fore','lats'],['biceps','abs','dR'],'Stań przed rolką, chwyć linę wysoko jedną ręką i ciągnij w dół, przekładając ręce na zmianę, jak przy wspinaniu po linie. Tempo stałe, oddech spokojny, najlepiej nosem. Jako wynik wpisz liczbę sekund.','Ciągnij całym ramieniem, nie samymi dłońmi. Przerwij serię, gdy chwyt zaczyna puszczać.'],
 'Wood chopper':[['obl'],['abs','dF'],'Stań bokiem do wyciągu ustawionego wysoko lub nisko. Prostymi rękami przeciągnij uchwyt ukośnie przez tułów, obracając się z tułowia i bioder, i wróć powoli. Obie strony.','Ruch z tułowia, nie z rąk.']
};
function bodyMap(p,s){
  const col=m=>p.includes(m)?'var(--accent)':s.includes(m)?'color-mix(in srgb,var(--accent) 38%,var(--surface))':'var(--field)';
  const st=m=>`style="fill:${col(m)};stroke:var(--line);stroke-width:.6"`;
  const base=dx=>`<g style="fill:var(--field);stroke:var(--line);stroke-width:.6" transform="translate(${dx} 0)">
    <circle cx="55" cy="16" r="10"/><rect x="51" y="25" width="8" height="7"/>
    <path d="M36 36 Q55 30 74 36 L72 60 Q70 82 68 96 L42 96 Q40 82 38 60 Z"/>
    <rect x="22" y="40" width="10" height="40" rx="5"/><rect x="78" y="40" width="10" height="40" rx="5"/>
    <rect x="20" y="76" width="9" height="26" rx="4.5"/><rect x="81" y="76" width="9" height="26" rx="4.5"/>
    <circle cx="24" cy="106" r="4"/><circle cx="86" cy="106" r="4"/>
    <path d="M42 94 L68 94 L70 104 L40 104 Z"/>
    <rect x="39" y="100" width="15" height="50" rx="7"/><rect x="56" y="100" width="15" height="50" rx="7"/>
    <rect x="41" y="150" width="11" height="40" rx="5"/><rect x="58" y="150" width="11" height="40" rx="5"/>
    <ellipse cx="46" cy="194" rx="7" ry="3"/><ellipse cx="64" cy="194" rx="7" ry="3"/></g>`;
  const e=(m,cx,cy,rx,ry)=>`<ellipse ${st(m)} cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
  const front=`${base(0)}
    <polygon ${st('traps')} points="48,31 40,37 50,36"/><polygon ${st('traps')} points="62,31 70,37 60,36"/>
    ${e('dS',31,45,4,7)}${e('dS',79,45,4,7)}${e('dF',38,43,5,6)}${e('dF',72,43,5,6)}
    <path ${st('pecs')} d="M42 40 Q54 38 54 42 L54 55 Q46 58 40 52 Z"/><path ${st('pecs')} d="M68 40 Q56 38 56 42 L56 55 Q64 58 70 52 Z"/>
    ${e('biceps',27,60,4,10)}${e('biceps',83,60,4,10)}${e('fore',24.5,88,4,11)}${e('fore',85.5,88,4,11)}
    <rect ${st('abs')} x="49" y="58" width="12" height="32" rx="4"/>${e('obl',43.5,74,4,12)}${e('obl',66.5,74,4,12)}
    ${e('quads',46,124,7,21)}${e('quads',64,124,7,21)}${e('add',52.5,112,2.5,10)}${e('add',57.5,112,2.5,10)}
    ${e('calves',46,168,4.5,13)}${e('calves',64,168,4.5,13)}`;
  const back=`${base(110)}
    <polygon ${st('traps')} points="165,27 152,38 158,40 165,64 172,40 178,38"/>
    ${e('dS',141,45,4,7)}${e('dS',189,45,4,7)}${e('dR',149,44,5,6)}${e('dR',181,44,5,6)}
    <path ${st('lats')} d="M153 46 L148 58 L152 80 L162 84 L162 62 Z"/><path ${st('lats')} d="M177 46 L182 58 L178 80 L168 84 L168 62 Z"/>
    ${e('triceps',137,60,4,10)}${e('triceps',193,60,4,10)}${e('fore',134.5,88,4,11)}${e('fore',195.5,88,4,11)}
    ${e('erect',162,80,2.8,15)}${e('erect',168,80,2.8,15)}
    ${e('glutes',157,103,8.5,8)}${e('glutes',173,103,8.5,8)}${e('hams',156,128,7,19)}${e('hams',174,128,7,19)}
    ${e('calves',156,166,5,13)}${e('calves',174,166,5,13)}`;
  return `<svg viewBox="0 0 220 212" role="img" aria-label="Mapa pracujących mięśni" class="bodymap">${front}${back}
    <text x="55" y="208" text-anchor="middle" font-size="9" fill="var(--muted)">przód</text><text x="165" y="208" text-anchor="middle" font-size="9" fill="var(--muted)">tył</text></svg>`;
}
let infoOpen=new Set();
function infoBox(name,key){
  const g=GX(name); if(!g)return '';
  const [p,s,d,u]=g;
  if(!infoOpen.has(key))return `<button class="infomini" data-info="${esc(key)}" aria-label="Pokaż opis ćwiczenia ${esc(name)}">
    <span class="mini">${bodyMap(p,s)}</span><span><b>Mocno:</b> ${p.map(m=>ML[m]).join(', ')}<br><u>Jak wykonać? Dotknij, aby rozwinąć</u></span></button>`;
  return `<div class="info"><button class="link" data-info="${esc(key)}">Zwiń opis</button>
    ${moveAnim(name)}<div class="animwrap">${bodyMap(p,s)}</div>
    <p class="legend"><i class="lg p"></i>mocno <i class="lg s"></i>delikatnie${animKey(name)?' · ruch pokazany schematycznie':''}</p>
    <p><b>Mocno pracują:</b> ${p.map(m=>ML[m]).join(', ')}.${s.length?`<br><b>Delikatnie pracują:</b> ${s.map(m=>ML[m]).join(', ')}.`:''}</p>
    <p><b>Jak wykonać:</b> ${d}</p><p class="meta"><b>Uwaga:</b> ${u}</p></div>`;
}

