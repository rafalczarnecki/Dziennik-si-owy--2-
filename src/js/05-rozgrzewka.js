// ---------- rozgrzewka i rozciąganie ----------
let rt=null, rtInt=null;
const mmss=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
// opis krok po kroku i animacja ruchu (tylko dla ruchów z listy aplikacji; własne ruchy z planu mają sam tekst)
let mvOpen=new Set();
function moveHas(m){const k='w_'+m;return !!(MOVES[m]&&MVNAME[k]&&MOVES[m][0]===MVNAME[k])}
function moveHelp(m){
  if(!moveHas(m))return '';
  const k='w_'+m, x=MOVEX[m], an=ANIM[k]?moveAnim(MVNAME[k]):'';
  return `<div class="mvhelp">${an}${x?`<ol class="mvhow">${x.how.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>
    <p class="meta"><b>Co czujesz:</b> ${esc(x.feel)}<br><b>Uważaj:</b> ${esc(x.err)}</p>`:''}</div>`;
}
function routineCard(kind,plan,day,post){
  const steps=ROUT[plan][day][kind], total=steps.reduce((a,x)=>a+x[1],0);
  const dayName=PLANS[plan].name+', trening '+PLANS[plan].days[day].name;
  const title=kind==='w'?'Rozgrzewka':'Rozciąganie po treningu';
  const id=kind+'|'+plan+'|'+day;
  if(rt&&rt.id===id){
    if(rt.done) return `<section class="routine run"><h3 class="step">${kind==='w'?'Rozgrzewka zakończona':'Rozciąganie zakończone'}</h3>
      <p class="note">${kind==='w'?'Przed pierwszym ćwiczeniem zrób serie rozgrzewkowe: pusty gryf, potem 2–4 serie z rosnącym ciężarem i malejącą liczbą powtórzeń.':'Dobra robota. Zapisz trening, jeśli jeszcze tego nie zrobiłeś.'}</p>
      <button class="go" data-rt="close">Zamknij</button></section>`;
    const [m,sec]=steps[rt.i], left=rt.paused?Math.ceil(rt.left/1000):Math.max(0,Math.ceil((rt.end-Date.now())/1000));
    return `<section class="routine run" aria-live="polite"><p class="meta">${title}, krok ${rt.i+1} z ${steps.length}</p>
      <h3 class="step">${MOVES[m][0]}</h3><p>${MOVES[m][1]}</p>
      <div class="clock" id="rt-left">${mmss(left)}</div>
      <div class="bar"><i id="rt-bar" style="width:${100-left/sec*100}%"></i></div>
      <div class="row"><button class="go" data-rt="pause">${rt.paused?'Wznów':'Pauza'}</button><button class="ghost" data-rt="next">Dalej</button><button class="link" data-rt="stop">Zakończ</button></div>
      ${steps[rt.i+1]?`<p class="meta">Następnie: ${MOVES[steps[rt.i+1][0]][0]}</p>`:''}
      <div aria-live="off">${moveHelp(m)}</div></section>`;
  }
  return `<details class="routine"${post||[...mvOpen].some(k=>k[0]===kind)?' open':''}><summary><div><h3>${post?'Rozciąganie po treningu':title}, ${Math.round(total/60)} min</h3>${post?`<span class="meta">${esc(dayName)}</span>`:''}</div><button class="go" data-rt="start" data-id="${id}">Start</button></summary>
    <ol>${steps.map(([m,t])=>{const o=mvOpen.has(kind+m);return `<li>${MOVES[m][0]}, ${t} s<span>${MOVES[m][1]}</span>${moveHas(m)?`<button class="link mvbtn" data-mv="${kind+m}" aria-expanded="${o}">${o?'Zwiń':'Jak to zrobić? Opis i animacja'}</button>${o?moveHelp(m):''}`:''}</li>`}).join('')}</ol>
    ${post?'<button class="link" data-rt="skip">Pomiń</button>':''}</details>`;
}
let wl=null, wlWarned=false, ac=null;
// Blokada wygaszania: Wake Lock API + zapasowo malutkie, wyciszone wideo w pętli (działa też tam, gdzie API jest zablokowane)
let nsv=null;
function noSleepVideo(on){
  try{
    if(!nsv){nsv=document.createElement('video');nsv.muted=true;nsv.loop=true;nsv.playsInline=true;
      nsv.setAttribute('playsinline','');nsv.setAttribute('webkit-playsinline','');nsv.setAttribute('muted','');
      nsv.style.cssText='position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';
      nsv.innerHTML='<source src="data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAAAg5EU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggGETbuMU6uEHFO7a1Osgggj7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAwV0GNTGF2ZjYwLjE2LjEwMESJiECfYAAAAAAAFlSua0CmrgEAAAAAAAA414EBc8WIBfyL1mLwEmmcgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4ImwgRC6gRCagQKuAQAAAAAAAFzXgQJzxYhGsz2S0Yo6hZyBACK1nIN1bmSIgQCGhkFfT1BVU1aqg2MuoFa7hATEtACDgQLhkZ+BAbWIQL9AAAAAAABiZIEQY6KTT3B1c0hlYWQBATgBQB8AAAAAABJUw2dA1nNzoGPAgGfImkWjh0VOQ09ERVJEh41MYXZmNjAuMTYuMTAwc3PWY8CLY8WIBfyL1mLwEmlnyKFFo4dFTkNPREVSRIeUTGF2YzYwLjMxLjEwMiBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAyLjAwMDAwMDAwMABzc9djwItjxYhGsz2S0Yo6hWfIokWjh0VOQ09ERVJEh5VMYXZjNjAuMzEuMTAyIGxpYm9wdXNnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAyLjAwODAwMDAwMAAfQ7Z1Rb3ngQCji4IAAIAIC+Y7I6tgo6OBAACAEAIAnQEqEAAQAABHCIWFiIWEiAICAAwNYAD+/6tQgKOKggAVgAgIrLMOxqOKggApgAgIrLMOxqOKggA9gAgIrLMOxqOKggBRgAgIrLMOxqOKggBlgAgIrLMOxqOKggB5gAgIrLMOxqOKggCNgAgIrLMOxqOKggChgAgIrLMOxqOKggC1gAgIrLMOxqOKggDJgAgIrLMOxqOVgQDIALEBAAEQEAAYABhYL/QACAAAo4qCAN2ACAissw7Go4qCAPGACAissw7Go4qCAQWACAissw7Go4qCARmACAissw7Go4qCAS2ACAissw7Go4qCAUGACAissw7Go4qCAVWACAissw7Go4qCAWmACAissw7Go4qCAX2ACAissw7Go4qCAZGACAissw7Go5WBAZAAsQEAARAQABgAGFgv9AAIAACjioIBpYAICKyzDsajioIBuYAICKyzDsajioIBzYAICKyzDsajioIB4YAICKyzDsajioIB9YAICKyzDsajioICCYAICKyzDsajioICHYAICKyzDsajioICMYAICKyzDsajioICRYAICKyzDsajioICWYAICKyzDsajlYECWACxAQABEBAAGAAYWC/0AAgAAKOKggJtgAgIrLMOxqOKggKBgAgIrLMOxqOKggKVgAgIrLMOxqOKggKpgAgIrLMOxqOKggK9gAgIrLMOxqOKggLRgAgIrLMOxqOKggLlgAgIrLMOxqOKggL5gAgIrLMOxqOKggMNgAgIrLMOxqOKggMhgAgIrLMOxqOVgQMgALEBAAEQEAAYABhYL/QACAAAo4qCAzWACAissw7Go4qCA0mACAissw7Go4qCA12ACAissw7Go4qCA3GACAissw7Go4qCA4WACAissw7Go4qCA5mACAissw7Go4qCA62ACAissw7Go4qCA8GACAissw7Go4qCA9WACAissw7Go4qCA+mACAissw7Go5WBA+gAsQEAARAQABgAGFgv9AAIAACjioID/YAICKyzDsajioIEEYAICKyzDsajioIEJYAICKyzDsajioIEOYAICKyzDsajioIETYAICKyzDsajioIEYYAICKyzDsajioIEdYAICKyzDsajioIEiYAICKyzDsajioIEnYAICKyzDsajioIEsYAICKyzDsajlYEEsACxAQABEBAAGAAYWC/0AAgAAKOKggTFgAgIrLMOxqOKggTZgAgIrLMOxqOKggTtgAgIrLMOxqOKggUBgAgIrLMOxqOKggUVgAgIrLMOxqOKggUpgAgIrLMOxqOKggU9gAgIrLMOxqOKggVRgAgIrLMOxqOKggVlgAgIrLMOxqOKggV5gAgIrLMOxqOVgQV4ALEBAAEQEBRgAGFgv9AAIAAAo4qCBY2ACAissw7Go4qCBaGACAissw7Go4qCBbWACAissw7Go4qCBcmACAissw7Go4qCBd2ACAissw7Go4qCBfGACAissw7Go4qCBgWACAissw7Go4qCBhmACAissw7Go4qCBi2ACAissw7Go4qCBkGACAissw7Go5WBBkAAsQEAARAQABgAGFgv9AAIAACjioIGVYAICKyzDsajioIGaYAICKyzDsajioIGfYAICKyzDsajioIGkYAICKyzDsajioIGpYAICKyzDsajioIGuYAICKyzDsajioIGzYAICKyzDsajioIG4YAICKyzDsajioIG9YAICKyzDsajioIHCYAICKyzDsajlYEHCACxAQABEBAAGAAYWC/0AAgAAKOKggcdgAgIrLMOxqOKggcxgAgIrLMOxqOKggdFgAgIrLMOxqOKggdZgAgIrLMOxqOKggdtgAgIrLMOxqOKggeBgAgIrLMOxqOKggeVgAgIrLMOxqOKggepgAgIrLMOxqOKgge9gAgIrLMOxqCToYqCB9EACAissw7GdaKEAM3+YBxTu2uRu4+zgQC3iveBAfGCAmDwgRA=" type="video/webm"><source src="data:video/mp4;base64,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" type="video/mp4">';
      document.body.appendChild(nsv)}
    if(on){const p=nsv.play();if(p&&p.catch)p.catch(()=>{})}else nsv.pause();
  }catch(e){}
}
function keepAwake(on){
  noSleepVideo(on); // synchronicznie, w obrębie dotknięcia
  (async()=>{try{
    if(on){if(!wl&&'wakeLock' in navigator){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>{wl=null})}}
    else if(wl){await wl.release();wl=null}
  }catch(e){}})();
}
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'){reloadState();if(rt&&!rt.done){keepAwake(true);audioInit()}}
  else save();
});
window.addEventListener('pagehide',()=>save());
window.addEventListener('pageshow',e=>{if(e.persisted){reloadState()}});
window.addEventListener('storage',e=>{if(e.key===KEY){reloadState()}});
function audioInit(){try{
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();
    const b=ac.createBuffer(1,1,22050),src=ac.createBufferSource();src.buffer=b;src.connect(ac.destination);src.start(0)} // odblokowanie na iOS
  if(ac.state!=='running')ac.resume();
}catch(e){}}
function beep(n=1){
  try{audioInit();if(!ac)return;const t0=ac.currentTime+0.05;
    for(let i=0;i<n;i++){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=n>1?1320:990;
      const t=t0+i*0.28;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.5,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+0.2);
      o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+0.22)}
  }catch(e){}
}
function endPost(){if(S.post&&rt&&rt.id==='s|'+S.post.plan+'|'+S.post.day){extendPost();S.post=null}}
function extendPost(){
  if(!S.post||!S.post.sid||rt.id!=='s|'+S.post.plan+'|'+S.post.day)return;
  const se=S.sessions.find(x=>x.date===S.post.sid);
  if(se&&se.start&&Date.now()-Date.parse(se.date)<3600e3){se.dur=Math.round((Date.now()-se.start)/1000)}
}
function rtSteps(){const [k,p,d]=rt.id.split('|');return ROUT[p][+d][k]}
function rtGo(i){rt.i=i;rt.paused=false;const st=rtSteps();
  if(i>=st.length){rt.done=true;if(rt.id==='w|'+S.plan+'|'+S.day)S.wEnds[dkey()]=Date.now();clearInterval(rtInt);beep(3);keepAwake(false);try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(e){}
    if(rt.id[0]==='s'){endPost();save()}return render()}
  rt.end=Date.now()+st[i][1]*1000; if(i>0){beep(1);try{navigator.vibrate&&navigator.vibrate(150)}catch(e){}} render()}
function rtTick(){if(!rt||rt.paused||rt.done)return;const st=rtSteps(),sec=st[rt.i][1],left=Math.ceil((rt.end-Date.now())/1000);
  if(left<=0)return rtGo(rt.i+1);
  const a=document.getElementById('rt-left'),b=document.getElementById('rt-bar');
  if(a)a.textContent=mmss(left); if(b)b.style.width=(100-left/sec*100)+'%';}

