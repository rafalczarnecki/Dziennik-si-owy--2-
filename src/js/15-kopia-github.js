// ---------- kopia na GitHubie (prywatne repozytorium użytkownika) ----------
// Token i nazwa repozytorium są zapisane osobno (klucz dziennik-gh), więc nie trafiają do kopii ani eksportu.
const GHK='dziennik-gh-2';
// osobny katalog w repozytorium danych: stara aplikacja używa plików w katalogu głównym i ich nie ruszamy
const GHF={data:'v2/dziennik.json',md:'v2/eksport-dla-claude.md',plans:'v2/plany.json'};
function ghCfg(){try{return JSON.parse(localStorage.getItem(GHK))||{}}catch(e){return {}}}
function ghSet(o){try{localStorage.setItem(GHK,JSON.stringify(Object.assign(ghCfg(),o)))}catch(e){}}
const b64e=str=>{const b=new TextEncoder().encode(str);let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)};
function ghApi(url,opt={}){const c=ghCfg();
  return fetch('https://api.github.com/repos/'+c.repo+url,Object.assign({cache:'no-store'},opt,{headers:Object.assign({'Authorization':'Bearer '+c.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},opt.headers||{})}))}
const ghErr=st=>st===401?'Token jest nieprawidłowy albo wygasł.':st===403?'Token nie ma uprawnienia do zapisu (Contents: Read and write).':st===404?'Nie znaleziono repozytorium albo token nie ma do niego dostępu.':st===409?'Repozytorium jest w trakcie zmian, spróbuj za chwilę.':'Błąd GitHuba ('+st+').';
async function ghPut(path,text,msg){
  let sha;const g=await ghApi('/contents/'+path);
  if(g.ok)sha=(await g.json()).sha;else if(g.status!==404)throw new Error(ghErr(g.status));
  const r=await ghApi('/contents/'+path,{method:'PUT',body:JSON.stringify({message:msg,content:b64e(text),sha})});
  if(!r.ok)throw new Error(ghErr(r.status));
}
let ghT=null,ghBusy=false,ghRev=0,ghAgain=false;
// zaznacza zmianę i wysyła kopię po chwili (kilka szybkich zmian = jedna kopia)
function ghMark(delay=4000){const c=ghCfg();if(!c.token||!c.repo)return;ghRev++;ghSet({dirty:1});clearTimeout(ghT);ghT=setTimeout(()=>ghSync(),delay)}
async function ghSync(manual){
  const c=ghCfg(); if(!c.token||!c.repo){if(manual)toast('Najpierw połącz repozytorium');return}
  if(!navigator.onLine){ghSet({dirty:1});if(manual)toast('Brak internetu. Kopia wyśle się, gdy wróci połączenie.');return}
  if(ghBusy){ghAgain=true;return} ghBusy=true;const rev=ghRev;
  try{
    // najpierw sprawdzenie, czy na GitHubie nie ma treningów, których brakuje w tym telefonie (np. z innego urządzenia): wtedy scalamy, nie nadpisujemy
    const g=await ghApi('/contents/'+GHF.data,{headers:{Accept:'application/vnd.github.raw+json'}});
    if(g.ok){let rem=null;try{rem=JSON.parse(await g.text())}catch(e){}
      if(rem&&Array.isArray(rem.sessions)){if(mergeDel(rem)){save();render()}
        const have=new Set(S.sessions.map(x=>x.date)),news=(k,p)=>Array.isArray(rem[k])&&rem[k].some(x=>x&&x.d&&!(S[k]||[]).some(y=>y.d===x.d)&&!(p&&isDel(p+x.d)));
        if(rem.sessions.some(x=>x&&!have.has(x.date)&&!isDel(x.date)&&fixSession(x))||news('cardio','c:')||news('bw')||news('waist')||Object.keys(rem.userPlans||{}).some(id=>!(S.userPlans||{})[id]&&!isDel('p:'+id))||(rem.macros||[]).some(m=>{const q=(S.macros||[]).find(x=>x.id===m.id);return !q||(m.plans||[]).length>q.plans.length})){ghBusy=false;importData(rem,true);return}}}
    else if(g.status!==404)throw new Error(ghErr(g.status));
    const o={app:'dziennik-silowy-2',v:3};KEEP.forEach(k=>o[k]=S[k]);
    const stamp=new Date().toLocaleString('pl-PL');
    await ghPut(GHF.data,JSON.stringify(o,null,1),'Kopia z telefonu '+stamp);
    await ghPut(GHF.md,mdExport(),'Eksport dla Claude '+stamp);
    ghSet({dirty:ghRev===rev?0:1,last:Date.now(),err:''}); // zmiana w trakcie wysyłania: kopia nie jest jeszcze aktualna
    if(manual)toast('Kopia wysłana na GitHuba');
  }catch(e){const m=e&&e.message&&!/fetch|network/i.test(e.message)?e.message:'Brak połączenia z GitHubem. Spróbuję ponownie później.';ghSet({dirty:1,err:m});if(manual)toast(m)}
  finally{ghBusy=false;if((ghAgain||ghRev!==rev)&&!ghCfg().err){ghAgain=false;clearTimeout(ghT);ghT=setTimeout(()=>ghSync(),500)}if(S.tab==='kopia')render()}
}
// plany od Claude: plik plany.json w tym samym prywatnym repozytorium; wczytywany sam, gdy się zmieni
async function ghPlans(manual){
  const c=ghCfg(); if(!c.token||!c.repo||!navigator.onLine)return;
  try{const r=await ghApi('/contents/'+GHF.plans);
    if(r.status===404){if(manual)toast('Na GitHubie nie ma jeszcze pliku z planami');return}
    if(!r.ok)throw new Error(ghErr(r.status));
    const j=await r.json(); if(j.sha===c.planSha&&!manual)return;
    const txt=new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\s/g,'')),ch=>ch.charCodeAt(0)));
    ghSet({planSha:j.sha}); loadPlan(txt,!manual);
  }catch(e){if(manual)toast(e&&e.message&&!/fetch|network/i.test(e.message)?e.message:'Nie udało się pobrać planów. Sprawdź internet.')}
}
async function ghRestore(){
  const c=ghCfg(); if(!c.token||!c.repo)return toast('Najpierw połącz repozytorium');
  try{const r=await ghApi('/contents/'+GHF.data,{headers:{Accept:'application/vnd.github.raw+json'}});
    if(!r.ok)throw new Error(r.status===404?'Na GitHubie nie ma jeszcze kopii.':ghErr(r.status));
    importAny(await r.text())}catch(e){toast(e&&e.message&&!/fetch|network/i.test(e.message)?e.message:'Nie udało się pobrać kopii. Sprawdź internet.')}
}
async function ghConnect(repo,token){
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo))return toast('Wpisz repozytorium w formie konto/nazwa, np. jan/dziennik-dane');
  if(token.length<20)return toast('Wklej cały token (zaczyna się od github_pat_)');
  ghSet({repo,token,err:''});
  try{const r=await ghApi('');if(!r.ok){ghSet({err:ghErr(r.status)});render();return toast(ghErr(r.status))}
    const j=await r.json(); if(!j.private)toast('Uwaga: to repozytorium jest publiczne. Twoje dane będą widoczne dla wszystkich.');
  }catch(e){ghSet({err:'Brak połączenia z GitHubem.'});render();return toast('Brak połączenia z GitHubem. Sprawdź internet.')}
  render(); ghSync(true);
}
window.addEventListener('online',()=>{if(ghCfg().dirty)ghSync()});
function ghCard(){
  const c=ghCfg(), on=!!(c.token&&c.repo);
  return `<div class="card"><h3>Kopia na GitHubie</h3>
    <p class="note">Automatyczna kopia w twoim prywatnym repozytorium po każdym treningu, kardio, pomiarze i zmianie planu. Pliki tej aplikacji są w katalogu v2, więc kopia starej aplikacji zostaje nietknięta. Nowe plany z pliku v2/plany.json w tym repozytorium wczytują się same przy otwarciu aplikacji. Token jest zapisany tylko w tym telefonie i nie trafia do kopii ani eksportu.</p>
    ${on?`<p>Repozytorium: <b>${esc(c.repo)}</b><br><span class="meta">${c.last?'Ostatnia kopia: '+new Date(c.last).toLocaleString('pl-PL'):'Jeszcze nie wysłano kopii.'}${c.dirty?' Zmiany czekają na wysłanie.':''}</span>${c.err?`<br><b class="errtxt">${esc(c.err)}</b>`:''}</p>
      <div class="row"><button class="ghost" id="ghsync">Wyślij kopię teraz</button><button class="ghost" id="ghrest">Przywróć z GitHuba</button><button class="ghost" id="ghplans">Pobierz plany</button></div>
      <p><button class="link" id="ghoff">Odłącz (usuń token z telefonu)</button></p>`
    :`<span class="flbl">Repozytorium</span><input class="txtin" id="ghrepo" placeholder="konto/dziennik-dane" autocapitalize="off" autocomplete="off" spellcheck="false">
      <span class="flbl">Token</span><input class="txtin" id="ghtok" type="password" placeholder="github_pat_…" autocapitalize="off" autocomplete="off" spellcheck="false">
      <p><button class="ghost" id="ghsave" style="margin-top:8px">Połącz i wyślij pierwszą kopię</button></p>`}</div>`;
}

