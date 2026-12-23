// ---------- porównanie z nagraniem ----------
// Sylwetka w filmie: MediaPipe Pose (Google, Apache 2.0) działa w przeglądarce, film nie wychodzi z telefonu.
// Wzorzec: ta sama animacja co w 2D i 3D. Kąty liczone z boku (płaszczyzna strzałkowa), x do przodu, y w górę.
const CMP={on:false,show:{ref:true,path:true,ang:true}};
const CMPI={nose:0,ear:[7,8],sh:[11,12],el:[13,14],wr:[15,16],hp:[23,24],kn:[25,26],an:[27,28],he:[29,30],to:[31,32]};
const CMPLAB={knee:'kolano',hip:'biodro',trunk:'tułów od pionu',elbow:'łokieć',head:'głowa'};
const CMPED=[['an','kn'],['kn','hp'],['hp','sh'],['sh','hd'],['sh','el'],['el','wr'],['an','to']];
const cmpAng=(a,b,c)=>{const u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],d=Math.hypot(u[0],u[1])*Math.hypot(v[0],v[1])||1;return Math.acos(Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1])/d)))*180/Math.PI};
// kąty z punktów 2D: tułów od pionu (+ do przodu), głowa względem linii tułowia (+ w tył, − broda w dół)
function cmpAngles(P){const t=[P.sh[0]-P.hp[0],P.sh[1]-P.hp[1]],h=[P.hd[0]-P.sh[0],P.hd[1]-P.sh[1]];
  return {knee:cmpAng(P.hp,P.kn,P.an),hip:cmpAng(P.sh,P.hp,P.kn),elbow:cmpAng(P.sh,P.el,P.wr),trunk:Math.atan2(t[0],t[1])*180/Math.PI,
    head:Math.atan2(t[0]*h[1]-t[1]*h[0],t[0]*h[0]+t[1]*h[1])*180/Math.PI}}
// wzorzec: 21 pozycji fazy 1 (od pozycji startowej do końcowej)
function cmpRef(name){const D=v3dData(name);if(!D)return null;
  const P2=J=>({an:J.anL,kn:J.knL,hp:J.hpL,sh:J.shL,el:J.elL,wr:J.wrL,hd:J.hd,to:J.toL});
  const S=[];for(let i=0;i<=20;i++)S.push(P2(v3dAtF(D,i/20)));
  const dy=k=>S[20][k][1]-S[0][k][1],body=Math.abs(dy('sh'))>=Math.abs(dy('hp'))?'sh':'hp',trk=Math.abs(dy(body))>=.5*Math.abs(dy('wr'))?body:'wr'; // punkt ciała, a dłonie tylko gdy ciało stoi w miejscu
  const mv=k=>Math.max(...S.map(p=>Math.hypot(p[k][0]-S[0][k][0],p[k][1]-S[0][k][1]))),anc=['an','hp','sh'].reduce((b,k)=>mv(k)<mv(b)-1?k:b,'an');
  const ang=S.map(cmpAngles),ch=k=>Math.abs(ang[20][k]-ang[0][k]);
  const keys=['knee','hip','elbow'].filter(k=>ch(k)>15).sort((a,b)=>ch(b)-ch(a)).slice(0,2);
  if(keys.includes('hip')||ch('trunk')>12)keys.push('trunk');keys.push('head');
  const prog=S.map(p=>(p[trk][1]-S[0][trk][1])/(dy(trk)||1));
  const bp=D.pr.find(x=>x[0]==='bar'||x[0]==='hex'),barJ=bp&&bp[1]==='sh'?'sh':'wr',barX=S.map(p=>p[barJ][0]),bar=!!bp&&anc==='an';
  return {name,D,S,trk,dn:dy(trk)<0,anc,ang,keys,prog,bar,barJ,barSpan:(Math.max(...barX)-Math.min(...barX))*1.93}}
// wzorzec w postępie p (0 start, 1 koniec fazy 1): indeks ułamkowy po monotonicznym postępie
function cmpRefAt(R,p){const pr=R.prog;let i=0;while(i<19&&pr[i+1]<p)i++;const w=Math.max(0,Math.min(1,(p-pr[i])/((pr[i+1]-pr[i])||1)));
  const P={};Object.keys(R.S[0]).forEach(k=>P[k]=[0,1].map(j=>R.S[i][k][j]+(R.S[i+1][k][j]-R.S[i][k][j])*w));return P}
const cmpMed=a=>{const s=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return s.length?s[s.length>>1]:null};
const cmpMean=a=>{const s=a.filter(x=>x!=null&&isFinite(x));return s.length?s.reduce((x,y)=>x+y,0)/s.length:null};
// analiza: frames = [{t, lm:[[x,y,widoczność]×33] w pikselach, w:[[x,y,z]×33] w metrach lub null}]
function cmpAnalyze(frames,R,opt={}){
  const F=frames.filter(f=>f.lm);if(F.length<8)return {err:'Nie widać sylwetki w filmie. Nagraj całą postać z boku, w dobrym świetle.'};
  const vis=s=>cmpMean(F.map(f=>['sh','el','wr','hp','kn','an'].reduce((a,k)=>a+f.lm[CMPI[k][s]][2],0)));
  const side=vis(0)>=vis(1)?0:1,raw=f=>{const o={};Object.keys(CMPI).forEach(k=>{if(k==='nose')return;const l=f.lm[CMPI[k][side]];o[k==='ear'?'hd':k]=[l[0],l[1],l[2]]});return o};
  const R0=F.map(raw),fc=Math.sign(cmpMed(R0.map(p=>p.to[0]-p.he[0])))||Math.sign(cmpMed(F.map(f=>f.lm[0][0]-f.lm[CMPI.ear[side]][0])))||1;
  // wygładzanie: średnia ruchoma z 5 klatek
  const K=Object.keys(R0[0]),sm=R0.map((_,i)=>{const o={};K.forEach(k=>{o[k]=[0,1].map(j=>{let s=0,n=0;for(let d=-2;d<=2;d++){const q=R0[i+d];if(q&&Math.abs(F[i+d].t-F[i].t)<.4){s+=q[k][j];n++}}return s/n})});return o});
  const A=sm.map(p=>{const o={};K.forEach(k=>o[k]=[fc*p[k][0],-p[k][1]]);return o}); // x do przodu, y w górę
  const ang=A.map(cmpAngles);
  // skala: cm na piksel z goleni (współrzędne 3D w metrach), inaczej z wzrostu w profilu
  const shinPx=cmpMed(A.map(p=>Math.hypot(p.kn[0]-p.an[0],p.kn[1]-p.an[1])));
  let cm=cmpMed(F.map((f,i)=>{if(!f.w)return null;const a=f.w[CMPI.kn[side]],b=f.w[CMPI.an[side]];return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])*100/Math.hypot(A[i].kn[0]-A[i].an[0],A[i].kn[1]-A[i].an[1])}));
  if(!cm){const h=+((String(opt.profile||'').match(/(1[4-9]\d|2[0-2]\d)\s*cm/)||[])[1])||178;cm=h*.25/(shinPx||1)}
  // postęp ruchu: 0 = pozycja startowa wzorca, 1 = końcowa
  const y=A.map(p=>p[R.trk][1]),ys=y.slice().sort((a,b)=>a-b),q=f=>ys[Math.min(ys.length-1,Math.floor(f*ys.length))];
  const y0=R.dn?q(.95):q(.05),y1=R.dn?q(.05):q(.95),rng=Math.abs(y1-y0),p=y.map(v=>(v-y0)/((y1-y0)||1));
  const trunkPx=cmpMed(A.map(a=>Math.hypot(a.sh[0]-a.hp[0],a.sh[1]-a.hp[1])))||1;
  const out={side,fc,cm,frames:F,raw:R0,A,ang,p,R,reps:[],notes:[],T:F[F.length-1].t};
  const shW=cmpMed(F.map(f=>Math.hypot(f.lm[11][0]-f.lm[12][0],f.lm[11][1]-f.lm[12][1])));
  if(shW/trunkPx>.45)out.notes.push({w:1,t:'Kamera nie stoi z boku (widać oba barki). Kąty mogą być niedokładne: ustaw telefon prostopadle do ciała, na wysokości bioder.'});
  if(rng<.25*trunkPx){out.notes.unshift({w:1,t:'Nie znalazłem powtórzeń: ruch w filmie jest za mały albo postać jest za daleko.'});return out}
  // powtórzenia: start (p<0,25) → koniec fazy 1 (p>0,75) → z powrotem
  let st=0,s=0,b=0;for(let i=0;i<p.length;i++){
    if(st===0){if(p[i]<.25)s=i;else if(p[i]>.75){st=1;b=i}}
    else if(st===1){if(p[i]>p[b])b=i;if(p[i]<.25){let e=i;while(e+1<p.length&&p[e+1]<p[e]&&p[e+1]<.25)e++;
      let s0=s;while(s0>0&&p[s0-1]<p[s0])s0--;if(p[s0]<.25&&b>s0)out.reps.push({s:s0,b,e});st=0;s=e}}}
  const at=(i,k)=>ang[i][k],tt=i=>F[i].t;
  out.reps.forEach(r=>{const seg=[];for(let i=r.s;i<=r.e;i++)seg.push(i);
    const amin=(a,b)=>{let k=a;for(let i=a;i<=b;i++)if(p[i]<p[k])k=i;return k};r.s=amin(r.s,r.b);r.e=amin(r.b,r.e);
    const lo=Math.max(p[r.s],p[r.e]),hi=p[r.b],th=f=>lo+(hi-lo)*f,ss=seg.filter(i=>i>=r.s&&i<=r.e);
    const first=f=>ss.find(i=>p[i]>th(f)),last=f=>{let x=null;ss.forEach(i=>{if(p[i]>th(f))x=i});return x};
    const d0=first(.08),d1=first(.92),u0=last(.92),u1=ss.find(i=>i>u0&&p[i]<th(.08))??r.e;
    r.tDown=d0!=null&&d1!=null?tt(d1)-tt(d0):null;r.tHold=d1!=null&&u0!=null?tt(u0)-tt(d1):null;r.tUp=u0!=null?tt(u1)-tt(u0):null;
    r.B={};r.A={};['knee','hip','elbow','trunk','head'].forEach(k=>{r.B[k]=at(r.b,k);r.A[k]=cmpMean([r.s,r.e].map(i=>at(i,k)))});
    const bx=ss.map(i=>A[i][R.barJ][0]);r.span=(Math.max(...bx)-Math.min(...bx))*cm;r.tConc=R.dn?r.tUp:r.tDown;r.tEcc=R.dn?r.tDown:r.tUp;r.v=r.tConc?Math.abs(y[r.b]-y[r.s])*cm/r.tConc:null});
  if(!out.reps.length){out.notes.unshift({w:1,t:'Nie znalazłem pełnego powtórzenia. Nagraj całą serię od pozycji startowej.'});return out}
  cmpNotes(out);return out}
// uwagi: średnia z powtórzeń w porównaniu ze wzorcem
function cmpNotes(o){const R=o.R,rA=R.ang[0],rB=R.ang[20],rp=o.reps,N=o.notes,m=(f)=>cmpMean(rp.map(f)),r0=x=>Math.round(x);
  const lab=k=>CMPLAB[k];
  R.keys.filter(k=>k!=='trunk'&&k!=='head').forEach(k=>{const sg=Math.sign(rB[k]-rA[k]),uB=m(r=>r.B[k]),uA=m(r=>r.A[k]);
    const sB=sg*(rB[k]-uB),sA=sg*(uA-rA[k]);
    if(sB>12)N.push({w:1,t:`Niepełny zakres: ${lab(k)} w końcowej pozycji ${r0(uB)}°, we wzorcu ${r0(rB[k])}°.`});
    else if(sB<-15)N.push({w:0,t:`Zakres większy niż we wzorcu: ${lab(k)} ${r0(uB)}° (wzorzec ${r0(rB[k])}°). Dobrze, jeśli plecy zostają proste.`});
    else N.push({ok:1,t:`${lab(k)[0].toUpperCase()+lab(k).slice(1)} w końcowej pozycji ${r0(uB)}° (wzorzec ${r0(rB[k])}°).`});
    if(sA>12)N.push({w:1,t:`Niepełny powrót: ${lab(k)} w pozycji startowej ${r0(uA)}°, we wzorcu ${r0(rA[k])}°.`})});
  if(R.keys.includes('trunk')){const X=Math.abs(rA.trunk)>Math.abs(rB.trunk)?'A':'B',rt=X==='A'?rA.trunk:rB.trunk,ut=m(r=>r[X].trunk),d=ut-rt,wh=X==='A'?'w pozycji startowej':'w końcowej pozycji';
    if(d>10)N.push({w:1,t:`Tułów bardziej pochylony niż we wzorcu o ${r0(d)}° ${wh} (${r0(ut)}° od pionu, wzorzec ${r0(rt)}°).`});
    else if(d<-10)N.push({w:0,t:`Tułów bardziej wyprostowany niż we wzorcu o ${r0(-d)}° ${wh}.`});
    else N.push({ok:1,t:`Pochylenie tułowia ${wh} ${r0(ut)}° od pionu, zgodne ze wzorcem.`})}
  {const d=cmpMean([m(r=>r.B.head)-rB.head,m(r=>r.A.head)-rA.head]);
    if(d>12)N.push({w:1,t:`Głowa odchylona do tyłu o ok. ${r0(d)}° względem wzorca. Patrz przed siebie, szyja w linii pleców.`});
    else if(d<-12)N.push({w:1,t:`Broda opuszczona mocniej niż we wzorcu (ok. ${r0(-d)}°). Szyja w linii pleców.`});
    else N.push({ok:1,t:'Głowa w linii tułowia.'})}
  if(R.bar&&R.barSpan<10){const s=m(r=>r.span);if(s>R.barSpan+6)N.push({w:1,t:`Sztanga odjeżdża w poziomie o ok. ${r0(s)} cm (we wzorcu ${r0(R.barSpan)} cm). Prowadź ją pionowo nad środkiem stopy.`});else N.push({ok:1,t:`Tor sztangi prawie pionowy (${r0(s)} cm w poziomie).`})}
  const dn=m(r=>r.tEcc);if(dn!=null&&dn<.8)N.push({w:1,t:`Opuszczanie bardzo szybkie (${dn.toFixed(1)} s). Kontroluj fazę w dół.`});
  const v=rp.map(r=>r.v).filter(Boolean);if(v.length>=3){const loss=1-v[v.length-1]/Math.max(...v);if(loss>.1)N.push({w:0,t:`Prędkość w górę spadła o ${r0(loss*100)}% od najszybszego do ostatniego powtórzenia (zmęczenie pod koniec serii).`})}
  N.sort((a,b)=>(b.w||0)-(a.w||0)||(a.ok||0)-(b.ok||0))}
// --- okno porównania ---
function cmpUI(){let el=document.getElementById('cmp');if(el)return el;
  el=document.createElement('div');el.id='cmp';el.className='v3d cmp';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Porównanie z nagraniem');
  el.innerHTML=`<div class="v3d-top"><b id="cmp-t"></b><button class="ghost" data-cmp="close">Zamknij</button></div><div class="cmp-body" id="cmp-body"></div>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-cmp]');if(!b)return;const k=b.dataset.cmp,v=document.getElementById('cmp-v');
    if(k==='close')return cmpClose();
    if(k==='pick')return document.getElementById('cmp-f').click();
    if(k==='cancel'){CMP.cancel=true;return}
    if(k==='play'){if(v.paused){if(v.ended)v.currentTime=0;v.play()}else v.pause();return}
    if(k==='slow'){v.playbackRate=v.playbackRate===1?.5:1;b.setAttribute('aria-pressed',v.playbackRate!==1);return}
    if(k==='rep'){const r=CMP.res.reps[+b.dataset.i];v.pause();v.currentTime=CMP.res.frames[r.s].t;return}
    if(k in CMP.show){CMP.show[k]=!CMP.show[k];b.setAttribute('aria-pressed',CMP.show[k]);cmpDraw();return}
  });
  el.addEventListener('change',e=>{if(e.target.id==='cmp-f'&&e.target.files[0])cmpRun(e.target.files[0])});
  el.addEventListener('input',e=>{if(e.target.id==='cmp-s'){const v=document.getElementById('cmp-v');v.pause();v.currentTime=+e.target.value}});
  return el}
function cmpIntro(msg){const B=document.getElementById('cmp-body'),R=CMP.R;
  B.innerHTML=`${msg?`<p class="warn">${esc(msg)}</p>`:''}<div class="card"><h3>Jak nagrać</h3><ul class="cmp-tips">
    <li>Telefon z boku, prostopadle do ciała, na wysokości bioder, oparty albo na statywie.</li>
    <li>Cała sylwetka w kadrze przez całą serię, razem ze stopami i sztangą.</li>
    <li>Dobre światło, bez innych osób w kadrze. Wystarczy 1 seria, do 2 minut.</li></ul>
    <p class="muted">Film zostaje w telefonie: rozpoznawanie sylwetki działa w aplikacji, nic nie jest wysyłane. Za pierwszym razem pobiera się model (ok. 16 MB).</p>
    <button class="primary" data-cmp="pick">Nagraj albo wybierz film</button><input type="file" id="cmp-f" accept="video/*" hidden></div>
    <p class="muted">Wzorzec: ${esc(R.name)}. Porównuję ${R.keys.map(k=>CMPLAB[k]).join(', ')}${R.bar&&R.barSpan<10?', tor sztangi':''} i tempo.</p>`}
function cmpOpen(name){const R=cmpRef(name);if(!R)return toast('Brak wzorca dla tego ćwiczenia');
  const el=cmpUI();CMP.R=R;CMP.on=true;CMP.res=null;document.getElementById('cmp-t').textContent='Porównanie: '+name;el.hidden=false;document.body.classList.add('v3d-open');cmpIntro()}
function cmpClose(){CMP.on=false;CMP.cancel=true;const el=document.getElementById('cmp');if(el){const v=document.getElementById('cmp-v');if(v){v.pause();if(v.src)URL.revokeObjectURL(v.src)}el.hidden=true}document.body.classList.remove('v3d-open')}
async function cmpLoad(){if(CMP.pose)return CMP.pose;if(!window.Pose)await v3dScript('pose/pose.js');
  const p=new Pose({locateFile:f=>'pose/'+f});p.setOptions({modelComplexity:1,smoothLandmarks:true,enableSegmentation:false,minDetectionConfidence:.5,minTrackingConfidence:.5});
  p.onResults(r=>{CMP.last=r});await p.initialize();CMP.pose=p;return p}
const cmpSeek=(v,t)=>new Promise(ok=>{let d=0;const f=()=>{if(d)return;d=1;v.removeEventListener('seeked',f);ok()};v.addEventListener('seeked',f);v.currentTime=t;setTimeout(f,2500)});
async function cmpRun(file){const B=document.getElementById('cmp-body');CMP.cancel=false;
  B.innerHTML=`<div class="cmp-st"><video id="cmp-v" playsinline muted preload="auto"></video><canvas id="cmp-c"></canvas></div><p class="cmp-prog" id="cmp-p" aria-live="polite">Wczytywanie filmu…</p><div class="row"><button class="ghost" data-cmp="cancel">Przerwij</button></div>`;
  const v=document.getElementById('cmp-v'),pg=document.getElementById('cmp-p');v.src=URL.createObjectURL(file);
  try{await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(new Error('nie da się odtworzyć tego filmu'))})}catch(e){return cmpIntro('Nie udało się wczytać filmu: '+e.message+'.')}
  pg.textContent='Pobieranie modelu rozpoznawania sylwetki (tylko za pierwszym razem)…';
  let P;try{P=await cmpLoad()}catch(e){return cmpIntro('Nie udało się wczytać modelu. Sprawdź internet i spróbuj ponownie. ('+e.message+')')}
  const W=v.videoWidth,H=v.videoHeight,dur=Math.min(v.duration||0,120),fps=15,frames=[];
  if(!W||!dur)return cmpIntro('Ten film ma nieznaną długość albo rozmiar. Spróbuj nagrać go aparatem jeszcze raz.');
  for(let i=0;i/fps<=dur;i++){if(CMP.cancel||!CMP.on)break;const t=i/fps;await cmpSeek(v,t);CMP.last=null;
    try{await P.send({image:v})}catch(e){}const r=CMP.last;
    frames.push(r&&r.poseLandmarks?{t,lm:r.poseLandmarks.map(l=>[l.x*W,l.y*H,l.visibility||0]),w:r.poseWorldLandmarks?r.poseWorldLandmarks.map(l=>[l.x,l.y,l.z]):null}:{t,lm:null});
    pg.textContent=`Rozpoznawanie sylwetki: ${Math.round(t/dur*100)}%`}
  if(!CMP.on)return;
  const res=cmpAnalyze(frames,CMP.R,{profile:S.profile});if(res.err)return cmpIntro(res.err);
  res.W=W;res.H=H;CMP.res=res;cmpShow()}
function cmpShow(){const o=CMP.res,R=o.R,B=document.getElementById('cmp-body'),mv=R.D.a.mv||[],l1=(mv[0]&&mv[0][0]||'Faza 1').replace(/:$/,''),l2=(mv[1]&&mv[1][0]||'Faza 2').replace(/:$/,'');
  const r0=x=>x==null?'–':Math.round(x),s1=x=>x==null?'–':x.toFixed(1).replace('.',','),k0=R.keys[0];
  const tab=o.reps.length?`<table class="cmp-tab"><thead><tr><th>#</th><th>${esc(CMPLAB[k0])}</th>${R.keys.includes('trunk')&&k0!=='trunk'?'<th>tułów</th>':''}<th>${esc(l1)}</th><th>${esc(l2)}</th>${R.bar&&R.barSpan<10?'<th>tor</th>':''}</tr></thead><tbody>
    ${o.reps.map((r,i)=>`<tr><td><button class="link" data-cmp="rep" data-i="${i}">${i+1}</button></td><td>${r0(r.B[k0])}°</td>${R.keys.includes('trunk')&&k0!=='trunk'?`<td>${r0(r.B.trunk)}°</td>`:''}<td>${s1(r.tDown)} s</td><td>${s1(r.tUp)} s</td>${R.bar&&R.barSpan<10?`<td>${r0(r.span)} cm</td>`:''}</tr>`).join('')}
    <tr class="muted"><td>wz.</td><td>${r0(R.ang[20][k0])}°</td>${R.keys.includes('trunk')&&k0!=='trunk'?`<td>${r0(R.ang[20].trunk)}°</td>`:''}<td></td><td></td>${R.bar&&R.barSpan<10?`<td>${r0(R.barSpan)} cm</td>`:''}</tr></tbody></table>`:'';
  const tg=(k,t)=>`<button class="ghost" data-cmp="${k}" aria-pressed="${CMP.show[k]}">${t}</button>`;
  B.innerHTML=`<div class="cmp-st"><video id="cmp-v" playsinline muted preload="auto" src="${B.querySelector('#cmp-v').src}"></video><canvas id="cmp-c"></canvas></div>
    <input type="range" id="cmp-s" min="0" max="${o.T.toFixed(2)}" step="0.02" value="0" aria-label="Chwila filmu">
    <div class="v3d-ctl"><button class="ghost" data-cmp="play">Odtwórz</button><button class="ghost" data-cmp="slow" aria-pressed="false">Wolno 0,5×</button>${tg('ref','Wzorzec')}${tg('path','Tor')}${tg('ang','Kąty')}</div>
    <p class="mleg"><i style="background:#fff;outline:1px solid var(--ink)"></i>ty <i style="background:#4ADE80"></i>wzorzec w tej samej chwili ruchu <i style="background:#FFB627"></i>tor</p>
    <div class="card"><h3>Powtórzenia: ${o.reps.length}</h3><ul class="cmp-notes">${o.notes.map(n=>`<li class="${n.w?'bad':n.ok?'good':''}">${esc(n.t)}</li>`).join('')}</ul></div>
    ${o.reps.length?`<div class="card"><h3>${esc(CMPLAB[k0][0].toUpperCase()+CMPLAB[k0].slice(1))} w czasie</h3>${cmpChart(o,k0)}<p class="muted">Linia ciągła: ty, przerywana: wzorzec. Szare pola to powtórzenia.</p>${tab}</div>`:''}
    <p class="muted">Kąty z boku, z dokładnością kilku stopni. Wzorzec to animacja ćwiczenia z aplikacji. Film nie jest nigdzie zapisywany.</p>
    <div class="row"><button class="ghost" data-cmp="pick">Inny film</button><input type="file" id="cmp-f" accept="video/*" hidden></div>`;
  const v=document.getElementById('cmp-v'),sl=document.getElementById('cmp-s'),pl=B.querySelector('[data-cmp=play]');
  v.addEventListener('loadeddata',()=>cmpDraw());v.addEventListener('seeked',()=>{sl.value=v.currentTime;cmpDraw()});
  v.addEventListener('play',()=>{pl.textContent='Pauza';const tick=()=>{if(v.paused||!CMP.on)return;sl.value=v.currentTime;cmpDraw();requestAnimationFrame(tick)};tick()});
  v.addEventListener('pause',()=>{pl.textContent='Odtwórz';cmpDraw()});
  new ResizeObserver(()=>cmpDraw()).observe(v)}
// wykres: kąt w czasie (ty) i wzorzec w tej samej chwili ruchu (przerywany)
function cmpChart(o,k){const W=320,H=110,T=o.T||1,vals=o.ang.map(a=>a[k]),rv=o.p.map(p=>cmpAngles(cmpRefAt(o.R,Math.max(0,Math.min(1,p))))[k]);
  const all=vals.concat(rv),lo=Math.min(...all)-5,hi=Math.max(...all)+5,X=t=>(t/T*(W-30)+28).toFixed(1),Y=v=>(H-14-(v-lo)/(hi-lo||1)*(H-24)).toFixed(1);
  const path=a=>a.map((v,i)=>(i?'L':'M')+X(o.frames[i].t)+' '+Y(v)).join('');
  return `<svg class="cmp-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kąt w czasie: ty i wzorzec">
    ${o.reps.map(r=>`<rect x="${X(o.frames[r.s].t)}" y="4" width="${(X(o.frames[r.e].t)-X(o.frames[r.s].t)).toFixed(1)}" height="${H-18}" fill="var(--line)" opacity=".5"/>`).join('')}
    <path d="${path(rv)}" fill="none" stroke="var(--done)" stroke-width="2" stroke-dasharray="4 3"/><path d="${path(vals)}" fill="none" stroke="var(--ink)" stroke-width="2"/>
    <text x="2" y="${Y(hi-5)}" font-size="10" fill="var(--muted)">${Math.round(hi-5)}°</text><text x="2" y="${Y(lo+5)}" font-size="10" fill="var(--muted)">${Math.round(lo+5)}°</text>
    <text x="${W-2}" y="${H-2}" font-size="10" fill="var(--muted)" text-anchor="end">${T.toFixed(0)} s</text></svg>`}
// nakładka na film: twój szkielet, wzorzec zakotwiczony w stawie, który najmniej się rusza, tor i kąty
function cmpDraw(){const o=CMP.res,v=document.getElementById('cmp-v'),c=document.getElementById('cmp-c');if(!o||!v||!c)return;
  const r=v.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);c.width=r.width*dpr;c.height=r.height*dpr;const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,r.width,r.height);
  const s=Math.min(r.width/o.W,r.height/o.H),ox=(r.width-o.W*s)/2,oy=(r.height-o.H*s)/2,X=p=>[ox+p[0]*s,oy+p[1]*s];
  const t=v.currentTime;let i=0;while(i<o.frames.length-1&&o.frames[i+1].t<=t)i++;const P=o.raw[i],cs=getComputedStyle(document.body),col=n=>cs.getPropertyValue(n).trim();
  const line=(a,b,w,cl,d)=>{x.strokeStyle=cl;x.lineWidth=w;x.setLineDash(d||[]);x.beginPath();x.moveTo(...X(a));x.lineTo(...X(b));x.stroke()};
  const rep=o.reps.find(q=>i>=q.s&&i<=q.e);
  if(CMP.show.path&&rep){x.strokeStyle='#FFB627';x.lineWidth=2.5;x.setLineDash([5,4]);x.beginPath();for(let k=rep.s;k<=i;k++){const q=X(o.raw[k][o.R.barJ]);k===rep.s?x.moveTo(...q):x.lineTo(...q)}x.stroke()}
  if(CMP.show.ref){const R=o.R,G=cmpRefAt(R,Math.max(0,Math.min(1,o.p[i]))),len={};CMPED.forEach(([a,b])=>len[a+b]=cmpMed(o.A.map(q=>Math.hypot(q[a][0]-q[b][0],q[a][1]-q[b][1]))));
    const g={[R.anc]:P[R.anc].slice(0,2)},seen=new Set([R.anc]);let ch=true;while(ch){ch=false;CMPED.forEach(([a,b])=>{[[a,b],[b,a]].forEach(([u,w])=>{if(seen.has(u)&&!seen.has(w)){
      const d=[G[w][0]-G[u][0],G[w][1]-G[u][1]],n=Math.hypot(d[0],d[1])||1,L=len[a+b]||0;g[w]=[g[u][0]+o.fc*d[0]/n*L,g[u][1]-d[1]/n*L];seen.add(w);ch=true}})})}
    x.globalAlpha=.9;CMPED.forEach(([a,b])=>{if(g[a]&&g[b])line(g[a],g[b],4,'#4ADE80',[7,5])});x.globalAlpha=1}
  CMPED.forEach(([a,b])=>line(P[a],P[b],3.5,'rgba(255,255,255,.95)'));x.setLineDash([]);
  Object.keys(P).forEach(k=>{if(k==='he')return;const q=X(P[k]);x.fillStyle='#fff';x.beginPath();x.arc(q[0],q[1],3.5,0,7);x.fill()});
  if(CMP.show.ang){const J={knee:'kn',hip:'hp',elbow:'el',trunk:'hp',head:'hd'},G=cmpAngles(cmpRefAt(o.R,Math.max(0,Math.min(1,o.p[i])))),fs=Math.max(12,Math.min(15,r.width/26));
    x.font=`700 ${fs}px system-ui,sans-serif`;const L=o.R.keys.map(k=>{const q=X(P[J[k]]),txt=`${CMPLAB[k]} ${Math.round(o.ang[i][k])}° · wz. ${Math.round(G[k])}°`,w=x.measureText(txt).width+12;
      return {txt,w,px:Math.max(2,Math.min(r.width-w-2,q[0]+(o.fc>0?-w-10:10))),py:Math.max(fs+4,Math.min(r.height-4,q[1]+(k==='trunk'?-fs*1.6:0)))}}).sort((a,b)=>a.py-b.py);
    // napisy jeden pod drugim, bez nachodzenia
    L.forEach((l,n)=>{for(let m=0;m<n;m++){const o2=L[m];if(l.px<o2.px+o2.w&&o2.px<l.px+l.w&&Math.abs(l.py-o2.py)<fs+10)l.py=o2.py+fs+10}
      x.fillStyle='rgba(20,24,30,.8)';x.fillRect(l.px,l.py-fs-2,l.w,fs+8);x.fillStyle='#fff';x.fillText(l.txt,l.px+6,l.py+1)})}}
// przebieg ruchu w fazie (postęp 0..1 co 0,1 czasu), średnia z 20 faz nagrań CMU (przysiady, wykroki, podnoszenie z podłogi):
// opuszczanie rusza wolno i najszybsze jest za połową, podnoszenie rusza szybciej i dłużej wyhamowuje; poza tym gładkie przejście
const PROF={d:[0,.028,.087,.175,.297,.441,.591,.74,.868,.958,1],u:[0,.054,.156,.285,.422,.564,.698,.813,.905,.97,1]};
const PROFM={};Object.entries(PROF).forEach(([k,y])=>{const n=y.length-1,h=1/n,s=y.slice(1).map((v,i)=>(v-y[i])/h),m=y.map((_,i)=>i===0?s[0]*.5:i===n?s[n-1]*.5:(s[i-1]*s[i]<=0?0:2/(1/s[i-1]+1/s[i])));PROFM[k]={y,m,h,n}});
function profE(k,x){const P=PROFM[k];if(!P)return x*x*(3-2*x);const u=Math.max(0,Math.min(1,x))/P.h,i=Math.min(P.n-1,Math.floor(u)),w=u-i,w2=w*w,w3=w2*w;
  return (2*w3-3*w2+1)*P.y[i]+(w3-2*w2+w)*P.h*P.m[i]+(-2*w3+3*w2)*P.y[i+1]+(w3-w2)*P.h*P.m[i+1]}
// kierunek faz: faza 1 opuszcza ciężar lub ciało ('d') czy je podnosi ('u'); faza 2 odwrotnie
function animDir(a,name){
  if(a._dir!==undefined)return a._dir;
  let r=null;try{const key=Object.keys(ANIM).find(k=>ANIM[k]===a),[A,B]=animPoses(key),m=(J,x,y)=>mid3(J[x],J[y]);
    const pr=(a.pr||[]).find(x=>x[1]&&!/slab|plat/.test(x[0]));
    const pts=pr?[J=>/^wr/.test(pr[1])?m(J,'wrL','wrR'):J[pr[1]]||J.hp]:[J=>J.hp,J=>J.sh,J=>m(J,'wrL','wrR'),J=>m(J,'anL','anR')];
    let best=null,bd=0;pts.forEach(f=>{const d=sub3(f(B),f(A)),l=len3(d);if(l>bd){bd=l;best=d}});
    const lab=((a.mv||[])[0]||[''])[0];
    // wyciągi i maszyny: ciężar idzie w drugą stronę niż dłonie, faza 1 to zawsze praca (ciągnięcie, pchanie, uginanie)
    if((a.pr||[]).some(x=>x[0]==='cable'||x[0]==='lever')||/wyciąg|maszyn|Ściąganie|Face pull/i.test(name||''))r=['u','d'];
    else if(/przodu/i.test(lab))r=['d','u'];
    else if(best&&bd>3&&Math.abs(best[1])>=.35*bd)r=best[1]<0?['d','u']:['u','d'];
    else if(/górę|siebie|ciągn|przyciąg|wypchn|wyciśn|unie|boki|zewnątrz/i.test(lab))r=['u','d'];
    else if(/dół|opuszcz|opad/i.test(lab))r=['d','u'];
  }catch(e){r=null}
  return a._dir=r;
}
function animF(d,t){const n=d.nodes;t=t%d.T;for(let i=1;i<n.length;i++)if(t<=n[i][0]){const [t0,f0]=n[i-1],[t1,f1,k]=n[i];const x=t1>t0?(t-t0)/(t1-t0):1,e=k?profE(k,x):x*x*(3-2*x);return f0+(f1-f0)*e}return n[n.length-1][1]}
function animMount(box){
  const d=ANIMDATA[box.id]; if(!d)return null; delete ANIMDATA[box.id];
  const svg=box.querySelector('svg.moveanim'), gs=box.querySelectorAll('g.mvg'); d.tracks=d.build(); d.build=null;
  d.list=[];d.tracks.forEach((tr,vi)=>{const els=gs[vi]?gs[vi].querySelectorAll('*'):[];tr.forEach(t=>{const el=els[t.ei];if(el)d.list.push({el,at:t.at,parts:t.parts,nums:t.nums})})});
  d.svg=svg;d.last=-1;return d;
}
function animTick(){
  if(typeof V3D!=='undefined'&&V3D.on){requestAnimationFrame(animTick);return}
  document.querySelectorAll('.manim[data-a3]').forEach(box=>{
    const d=box._a3||(box._a3=animMount(box)); if(!d||!d.svg.getCurrentTime)return;
    const c=animF(d,d.svg.getCurrentTime()), P=d.cps; let k=0; while(k<d.K-1&&P[k+1]<=c)k++; const w=Math.max(0,Math.min(1,(c-P[k])/((P[k+1]-P[k])||1))), kf=k+w;
    if(Math.abs(kf-d.last)<.004)return; d.last=kf;
    d.list.forEach(t=>{const a=t.nums[k],b=t.nums[k+1];let s=t.parts[0];for(let i=0;i<a.length;i++)s+=(Math.round((a[i]+(b[i]-a[i])*w)*10)/10)+t.parts[i+1];t.el.setAttribute(t.at,s)});
  });
  requestAnimationFrame(animTick);
}
if(typeof requestAnimationFrame==='function')requestAnimationFrame(animTick);
// --- wskazówki ze strzałkami (wielokrotnego użytku) ---
const C_LOP=[['shL',[-3.5,-3,0],[0,-4,0],'bm'],['shL',[0,0,-5],[0,-3,6],'bm']];
const C_STOPY=[['anL',[0,-5,0],[2,7,0],'m']];
const C_BRZ=[['hp',[0,-4,0],[7,10,0],'b'],['hp',[0,0,-4],[7,0,14],'bm']];
const C_KOL=[['knL',[0,0,5],[0,0,3],'m']];
const C_BIOT=[['hp',[-7,0,0],[-5,0,0]]];
const C_KLAT=[['sh',[4,0,0],[-5,6,0],'b']];
const C_PIETY=[['anL',[0,-5,0],[-1,6,0],'m']];
const BENCH=[['box',30,80,18,22,-8,8],['box',36,40,0,18,-6,6],['box',70,74,0,18,-6,6]];
const SEAT=[['box',38,60,17,21,-12,12],['box',46,52,0,17,-4,4]];
const BFEET={abs:[20,0],w:16,pole:[0,1,.6]};
const SQ_SU=[['Stopy na szerokość barków, palce lekko na zewnątrz. Wbij całe stopy w podłogę',C_STOPY],
  ['Ściągnij łopatki i oprzyj sztangę na górze pleców, łokcie w dół',C_LOP],
  ['Wdech w brzuch i napnij go dookoła jak pas',C_BRZ]];
const BENCH_SU=[['Oczy pod sztangą. Ściągnij i opuść łopatki, wciśnij je w ławkę',C_LOP],
  ['Stopy płasko i szeroko, wbij je w podłogę (napęd z nóg), pośladki na ławce',C_STOPY],
  ['Chwyt nieco szerzej niż barki, nadgarstki proste nad łokciami. Wdech i napnij brzuch',[['wrL',[0,0,5],[0,4,0],'m']]]];
const DL_SU=[['Stopy na szerokość bioder, sztanga nad środkiem stopy (linia przerywana)',C_STOPY],
  ['Chwyć sztangę tuż na zewnątrz kolan, ręce proste',[['wrL',[0,0,-4],[0,3,8],'m']]],
  ['Ściągnij łopatki i "schowaj" pachy: plecy proste i napięte',C_LOP],
  ['Wdech w brzuch, napnij go i wypchnij podłogę nogami',C_BRZ]];
const ANIM={
  squat:{A:AN({t:3,th:183,sh:183,thb:8,shb:9,ftb:25,hold:{j:'sh',o:[-3,2],w:20,pole:[-1,-1,1]}}),B:AN({t:42,th:95,thb:28,sh:207,shb:-10,ftb:25,hold:{j:'sh',o:[-3,2],w:20,pole:[-1,-1,1]}}),
    an:['an',[50,0]],pr:[['bar','sh',[-3,2]]],gd:'mf',su:SQ_SU,
    cue:[{f:.55,t:'Kolana idą na zewnątrz, w linii palców stóp. Nie do środka.',j:'knL',d:[0,0,7],v:'front'},
         {f:1,t:'Na dole: pięty na podłodze, sztanga nad środkiem stopy.',j:'anL',o:[-2,-3,0],v:'side',m:0},
         {ph:2,f:.6,t:'Biodra i barki wstają razem. Klatka wysoko, plecy proste.',hl:[['hp','s1'],['s1','s2'],['s2','sh']],v:'side'}],
    err:[{t:'Kolana uciekają do środka',how:'Przy wstawaniu kolana schodzą się do siebie.',fix:'rozpychaj podłogę stopami na boki i prowadź kolana nad palce stóp.',v:'front',P:{thb:7,shb:12},j:'knL'},
         {t:'Biodra wstają pierwsze',how:'Tułów opada do przodu, a sztanga ucieka przed środek stopy.',fix:'napnij brzuch przed zejściem i od samego dołu pchaj barkami w sztangę.',v:'side',P:{t:66,th:122,sh:198},j:'hp'}],
    mv:[['W dół:','biodra w tył i w dół, kolana idą na zewnątrz w linii palców, sztanga nad środkiem stopy',[...C_KOL,...C_BIOT],'sh'],
        ['W górę:','wypychaj podłogę całą stopą, klatka wysoko, biodra i barki wstają razem',C_STOPY,'sh']]},
  fsquat:{A:AN({thb:8,shb:9,ftb:25,hold:{j:'sh',o:[5,1],w:12,pole:[1,.25,.35]}}),B:AN({t:22,th:95,thb:26,sh:212,shb:-9,ftb:25,hold:{j:'sh',o:[5,1],w:12,pole:[1,.25,.35]}}),
    an:['an',[50,0]],pr:[['bar','sh',[5,1]]],gd:'mf',
    su:[['Stopy na szerokość barków, palce lekko na zewnątrz, wbij je w podłogę',C_STOPY],
        ['Sztanga na przednich barkach przy szyi, łokcie wysoko do przodu',[['elL',[3,3,0],[2,0,0],'m']]],
        ['Wdech w brzuch i napnij go',C_BRZ]],
    mv:[['W dół:','schodź pionowo, łokcie cały czas wysoko, kolana na zewnątrz',[...C_KOL,['elL',[0,4,0],[0,2,0],'m']],'sh'],
        ['W górę:','pchaj podłogę, prowadź łokciami w górę',C_STOPY,'sh']]},
  goblet:{A:AN({thb:8,shb:9,ftb:25,hold:{j:'sh',o:[8.2,-7],w:3.8,pole:[.3,-1,.6]}}),B:AN({t:28,th:95,thb:30,sh:207,shb:-11,ftb:25,hold:{j:'sh',o:[8.2,-7],w:3.8,pole:[.3,-1,.6]}}),
    an:['an',[50,0]],carry0:1,pr:[['db1','wr',[0,0]]],gd:'mf',
    su:[['Stopy na szerokość barków lub szerzej, wbij je w podłogę',C_STOPY],['Hantel pionowo przy klatce, łokcie w dół',[['elL',[0,-4,0],[0,2,0],'m']]],['Wdech i napnij brzuch',C_BRZ]],
    mv:[['W dół:','biodra między pięty, łokcie między kolana, plecy proste',C_KOL,'hp'],['W górę:','wypchnij podłogę, klatka wysoko',C_STOPY,'hp']]},
  hack:{A:AN({t:-40,at:[40,39],ft:90,ftb:15,feet:{abs:[64,6.7],w:8,pole:[1,1,.4]},hold:{j:'sh',o:[4,2],w:13,pole:[0,-1,1]}}),
    B:AN({t:-40,at:[53,23.5],ft:90,ftb:15,feet:{abs:[64,6.7],w:8,pole:[1,1,.4]},hold:{j:'sh',o:[4,2],w:13,pole:[0,-1,1]}}),
    an:['hp',[40,39]],pr:[['slab']],st:[['box',52,78,0,4,-14,14]],
    su:[['Całe plecy i biodra przyklejone do oparcia, barki pod poduszkami',[['tm',[0,-4,0],[0,7,0],'b']]],['Stopy na środku platformy, na szerokość bioder',C_STOPY],['Napnij brzuch',C_BRZ]],
    mv:[['W dół:','zginaj kolana, aż uda będą co najmniej równolegle, kolana w linii palców',C_KOL,'hp'],['W górę:','pchaj platformę całą stopą, plecy nie odrywają się',C_STOPY,'hp']]},
  legpress:{v:['side','front'],A:AN({ftAbs:1,t:-60,ft:-45,ftb:15,feet:{abs:[70,52],w:9,pole:[-.3,1,.5]},hold:{j:'hp',o:[2,0],w:16,pole:[0,-1,1]}}),
    B:AN({ftAbs:1,t:-60,ft:-45,ftb:15,feet:{abs:[56,38],w:9,pole:[-.3,1,.5]},hold:{j:'hp',o:[2,0],w:16,pole:[0,-1,1]}}),
    an:['hp',[40,22]],pr:[['plat']],st:[['box',30,48,16,20,-12,12],['quad',[[34,18,-10],[34,18,10],[10,32,10],[10,32,-10]]]],
    su:[['Plecy i biodra dociśnięte do oparcia',[['tm',[0,-4,0],[0,7,0],'b']]],['Stopy na środku platformy, na szerokość bioder, całe stopy przyklejone',[['toL',[3,-3,0],[-2,2,0],'m']]],['Napnij brzuch',C_BRZ]],
    mv:[['W dół:','opuszczaj platformę, aż kolana zbliżą się do klatki, biodra nie odrywają się',C_KOL,'an'],['W górę:','pchaj całą stopą, nie prostuj kolan do blokady',[],'an']]},
  split:{A:AN({t:4,at:[54,41],uab:12,fab:2,ftb:10,toe2:'ball',ftb2:0,feet:{L:[70,0,6],R:[36,4,-6],poleL:[1,0,0],poleR:[0,-1,0]}}),
    B:AN({t:4,at:[54,24.3],uab:12,fab:2,ftb:10,toe2:'ball',ftb2:0,feet:{L:[70,0,6],R:[36,4,-6],poleL:[1,.2,0],poleR:[0,-1,0]}}),
    an:['hp',[54,41]],pr:[['db','wr',[0,0]]],
    su:[['Rozkrok przód–tył, stopy na szerokość bioder (jak na torach), tylna stopa na palcach',C_STOPY],['Tułów prosto, napnij brzuch',C_BRZ]],
    mv:[['W dół:','tylne kolano schodzi pionowo prawie do podłogi, przednie kolano nad stopą',[['knR',[0,-5,0],[0,2,0]]],'hp'],['W górę:','pchaj przednią stopą, głównie piętą',[['anL',[0,-5,0],[0,7,0]]],'hp']]},
  bulg:{A:AN({t:6,at:[56,42],uab:12,fab:2,ftb:10,toe2:'point',ftb2:0,feet:{L:[74,0,6],R:[30,20,-6],poleL:[1,0,0],poleR:[0,-1,0]}}),
    B:AN({t:12,at:[57,23],uab:12,fab:2,ftb:10,toe2:'point',ftb2:0,feet:{L:[74,0,6],R:[30,20,-6],poleL:[1,.2,0],poleR:[0,-1,0]}}),
    an:['hp',[56,42]],pr:[['db','wr',[0,0]]],st:[['box',12,32,13,17,-12,12],['box',16,20,0,13,-6,6]],
    su:[['Tylna stopa grzbietem na ławce, przednia ok. dużego kroku przed ławką',C_STOPY],['Tułów lekko pochylony, napnij brzuch',C_BRZ]],
    mv:[['W dół:','opuszczaj się pionowo, przednie kolano nad stopą, nie do środka',[['knL',[0,0,4],[0,0,3]]],'hp'],['W górę:','pchaj przednią piętą, tylna noga tylko pomaga',[['anL',[0,-5,0],[0,7,0]]],'hp']]},
  // ruch z nagrania CMU 144_17 (wykroki; CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu): stopy, biodra i pochylenie tułowia; strony lustrzane, postawa wyjściowa wyrównana do neutralnej
  walk:{A:AN({t:0,tf:0,nf:0,ft:90,ftb:11,ft2:88,ftb2:11,feet:{L:[49.5,0,5.4],poleL:[1,-0.2,0],R:[48.4,0,-5.3],poleR:[1,-0.2,0]},ftAbs:1,at:[50.1,46],uab:14,fab:4,uab2:14,fab2:4}),
    B:AN({t:10,tf:4,nf:1,ft:94,ftb:0,ft2:242,ftb2:-6,feet:{L:[102.3,0.6,11.7],poleL:[0.9,0.5,0],R:[62,4.2,-7.7],poleR:[0.8,-0.7,0]},ftAbs:1,at:[83,25.7],uab:14,fab:4,uab2:14,fab2:4}),
    K:[[0.17,AN({t:-1,tf:2,nf:0,ft:99,ftb:12,ft2:89,ftb2:11,feet:{L:[50.4,1.7,5.5],poleL:[1,-0.2,0],R:[48.7,0,-5.4],poleR:[1,-0.2,0]},ftAbs:1,at:[51.7,45.6],uab:14,fab:4,uab2:14,fab2:4})],
      [0.33,AN({t:0,tf:2,nf:1,ft:108,ftb:8,ft2:92,ftb2:12,feet:{L:[62.5,4.2,6.7],poleL:[1,0,0],R:[49,0.3,-5.4],poleR:[1,-0.2,0]},ftAbs:1,at:[54.3,45.3],uab:14,fab:4,uab2:14,fab2:4})],
      [0.50,AN({t:0,tf:4,nf:-1,ft:58,ftb:0,ft2:110,ftb2:14,feet:{L:[94,0.5,10.6],poleL:[0.9,0.3,0],R:[51.1,3.1,-5.7],poleR:[0.9,-0.3,0]},ftAbs:1,at:[61.3,42.5],uab:14,fab:4,uab2:14,fab2:4})],
      [0.67,AN({t:1,tf:2,nf:-2,ft:90,ftb:-2,ft2:126,ftb2:10,feet:{L:[102,0,11.4],poleL:[0.9,0.5,0],R:[57.5,5.2,-7.1],poleR:[0.8,-0.5,0]},ftAbs:1,at:[73.1,32.3],uab:14,fab:4,uab2:14,fab2:4})],
      [0.83,AN({t:7,tf:1,nf:-2,ft:92,ftb:-1,ft2:238,ftb2:18,feet:{L:[102.4,0.3,11.5],poleL:[0.9,0.5,0],R:[61,4.5,-7.4],poleR:[0.8,-0.7,0]},ftAbs:1,at:[80.1,25.5],uab:14,fab:4,uab2:14,fab2:4})]],
    an:['hp',[50,45.4]],pr:[['db','wr',[0,0]]],tm:{d:1.3,u:1.2},
    su:[['Stań prosto, stopy na szerokość bioder',C_STOPY],['Napnij brzuch, barki w dół',[...C_BRZ]]],
    mv:[['Krok i w dół:','krok w przód, tylne kolano prawie do podłogi, przednie nad stopą',[['knR',[0,-5,0],[0,2,0]]],'hp'],['W górę:','wypchnij się przednią nogą i od razu kolejny krok',[['anL',[0,-5,0],[0,7,0]]],'hp']]},
  stepup:{A:AN({t:15,at:[50,42],uab:12,fab:2,ftb:10,feet:{L:[66,22.6,5],R:[38,0,-5],poleL:[1,0,0],poleR:[1,0,0]}}),
    B:AN({t:3,at:[62,64],uab:12,fab:2,ftb:10,feet:{L:[66,22.6,5],R:[63,22.6,-5],poleL:[1,0,0],poleR:[1,0,0]}}),
    an:['hp',[50,42]],noSettle:1,carry0:1,pre:{x:44},pr:[['db','wr',[0,0]]],st:[['box',56,82,0,20,-14,14]],
    setMid:{0:AN({t:6,at:[46,44],uab:12,fab:2,ftb:10,feet:{L:[55,27,5],R:[38,0,-5],poleL:[1,.3,0],poleR:[1,0,0]}})},
    K:[[.25,AN({t:10,at:[55,52],uab:12,fab:2,ftb:10,pf2:30,feet:{L:[66,22.6,5],R:[39,9,-5],poleL:[1,0,0],poleR:[1,0,0]}})],[.5,AN({t:7,at:[59,58],uab:12,fab:2,ftb:10,feet:{L:[66,22.6,5],R:[52,31,-5],poleL:[1,0,0],poleR:[1,.3,0]}})]],
    su:[['Cała stopa na skrzyni, kolano zgięte ok. 90°',[['anL',[0,-5,0],[0,7,0]]]],['Tułów lekko pochylony, napnij brzuch',C_BRZ]],
    mv:[['W górę:','pchaj piętą nogi na skrzyni, nie odbijaj się dolną nogą',[['anL',[0,-5,0],[0,7,0]]],'hp'],['W dół:','zejdź powoli, kontrolując kolano nad stopą',[],'hp']]},
  dead:{A:AN({t:65,th:105,thb:11,sh:200,shb:-6,ftb:10,hold:{abs:[54,9],w:11,pole:[0,0,1]}}),B:AN({thb:3,shb:2,ftb:10,uab:4}),
    an:['an',[50,0]],pr:[['bar','wr',[0,0]]],gd:'mf',su:DL_SU,
    cue:[{f:0,t:'Przed startem: plecy proste, barki tuż przed sztangą, sztanga przy goleniach.',hl:[['hp','s1'],['s1','s2'],['s2','sh']],v:'side'},
         {f:.45,t:'Przy kolanach: sztanga sunie po nogach, kolana są już cofnięte.',j:'knL',v:'side',m:0},
         {f:1,t:'Na górze: biodra dopchnięte, stoisz prosto. Nie odchylaj się w tył.',j:'hp',v:'side'},
         {ph:2,f:.55,t:'W dół: najpierw biodra w tył. Kolana zginasz, gdy sztanga je minie.',j:'hp',d:[-8,0,0],v:'side'}],
    err:[{t:'Zaokrąglone plecy',how:'Lędźwie i góra pleców wyginają się w łuk już przy oderwaniu sztangi.',fix:'przed startem wypchnij klatkę, napnij brzuch i wybierz luz ze sztangi. Jeśli plecy i tak się wyginają, zmniejsz ciężar.',f:0,P:{lf:22,tf:30},j:'s2'},
         {t:'Odchylanie się w tył na górze',how:'Na końcu ruchu barki wędrują za biodra, a lędźwie się przeprostowują.',fix:'zakończ ruch napięciem pośladków, w pozycji prostej, bez dociągania w tył.',f:1,P:{t:-14,lf:-8},j:'s1'}],
    lift:{bx:54.5,y0:9,w:13.5,base:{thb:6,shb:-3,ftb:10},s0:15,lead:[[0,2.5],[.4,2],[.7,.5],[1,-1.5]],tB:-3,legB:1.5},
    mv:[['W górę:','pchaj podłogę, sztanga sunie po nogach, biodra i barki wstają razem',[...C_STOPY,['wrL',[-3,0,0],[3,0,9],'m']],'wr'],
        ['W dół:','biodra w tył, sztanga po udach, za kolanami ugnij nogi',C_BIOT,'wr']]},
  sumo:{A:AN({t:60,at:[40,24],ft:90,ftb:40,feet:{abs:[50,0],w:19,pole:[.3,0,1]},hold:{abs:[52,9],w:6,pole:[0,0,1]}}),
    B:AN({at:[50,43],ft:90,ftb:40,uab:-6,feet:{abs:[50,0],w:19,pole:[.3,0,1]}}),
    an:['hp',[40,24]],pr:[['bar','wr',[0,0]]],gd:'mf',via:{1:[{t:.07,uw:[.5,-1,.52]},{t:.15,uw:[.35,-1,.1]},{t:.4,uw:[.3,-1,-.05]},{t:.7,uw:[.2,-1,-.12]}]},
    lift:{bx:54,y0:9,w:10.5,base:{ft:90,ftb:40,feet:{abs:[50,0],w:19,pole:[0,0,1]}},ts:[[0,52],[.5,30],[1,-4]],lead:[[0,1.5],[.6,0],[1,-2]],top:{at:[46,43]}},
    su:[['Szeroki rozstaw, palce mocno na zewnątrz, sztanga nad środkiem stopy',C_STOPY],['Chwyt wąski między nogami, ręce proste',[['wrL',[0,0,-3],[0,3,6],'m']]],['Kolana wypchnij na boki w linii palców',C_KOL],['Ściągnij łopatki, napnij brzuch',[...C_LOP,...C_BRZ]]],
    mv:[['W górę:','rozpychaj podłogę na boki, biodra do sztangi',[...C_KOL,...C_STOPY],'wr'],['W dół:','biodra w tył, kolana dalej na zewnątrz',C_BIOT,'wr']]},
  trap:{A:AN({t:42,at:[42,22],ftb:10,feet:{abs:[50,0],w:8,pole:[1,0,.3]},hold:{abs:[53,12],w:18.3,pole:[0,0,1]}}),
    B:AN({at:[50,45.4],ftb:10,uab:15,feet:{abs:[50,0],w:8,pole:[1,0,.3]}}),
    an:['hp',[42,22]],pr:[['hex','wr',[0,0]]],
    lift:{bx:51,y0:12,w:18.3,base:{ftb:10,feet:{abs:[50,0],w:8,pole:[1,0,.3]}},ts:[[0,40],[.5,25],[1,0]],lead:[[0,1],[1,-.5]],top:{at:[50,45.4],uab:15}},
    su:[['Stań w środku sztangi, stopy na szerokość bioder',C_STOPY],['Uchwyty po bokach, ręce proste',[['wrL',[0,-4,0],[0,6,3],'m']]],['Ściągnij łopatki, napnij brzuch',[...C_LOP,...C_BRZ]]],
    mv:[['W górę:','pchaj podłogę jak do skoku, biodra i kolana prostują się razem',C_STOPY,'wr'],['W dół:','biodra w tył i w dół, plecy proste',C_BIOT,'wr']]},
  hinge:{A:AN({uab:4,ftb:10}),B:AN({t:75,ua:188,fa:188,th:166,sh:184,uab:4,ftb:10}),
    an:['an',[46,0]],carry0:1,pre:{x:44.5},lift:{bx:50.5,y0:14,w:13.5,base:{thb:4,shb:-2,ftb:10},sh:.5,lead:[[0,4],[.6,2],[1,-1.5]],tB:-3,legB:1.5,rev:1},pr:[['bar','wr',[0,0]]],gd:'mf',
    su:[['Stopy na szerokość bioder, kolana lekko ugięte',C_STOPY],['Ściągnij łopatki, sztanga przy udach',C_LOP],['Napnij brzuch',C_BRZ]],
    mv:[['W dół:','biodra do tyłu, sztanga zsuwa się po udach, kolana prawie nieruchome',C_BIOT,'wr'],['W górę:','biodra do przodu, ściśnij pośladki',[['hp',[6,0,0],[-6,0,0]]],'wr']]},
  gm:{A:AN({ftb:10,hold:{j:'sh',o:[-3,2],w:20,pole:[-1,-1,1]}}),B:AN({t:75,th:166,sh:184,ftb:10,hold:{j:'sh',o:[-3,2],w:20,pole:[-1,-1,1]}}),
    an:['an',[46,0]],pr:[['bar','sh',[-3,2]]],gd:'mf',
    su:[['Sztanga na górze pleców jak do przysiadu, stopy na szerokość bioder',C_STOPY],['Ściągnij łopatki, łokcie w dół',C_LOP],['Napnij brzuch, kolana lekko ugięte',C_BRZ]],
    mv:[['W dół:','cofaj biodra, tułów pochyla się z prostymi plecami',C_BIOT,'sh'],['W górę:','biodra do przodu, pośladki prowadzą',[['hp',[6,0,0],[-6,0,0]]],'sh']]},
  thrust:{A:AN({t:-60,ft:90,ftb:10,feet:{abs:[68,0],w:9,pole:[1,1,.3]},hold:{j:'hp',o:[0,5],w:16,pole:[0,1,1]}}),B:AN({t:-90,pt:-6,lf:6,ft:90,ftb:10,feet:{abs:[68,0],w:9,pole:[1,1,.3]},hold:{j:'hp',o:[0,5],w:16,pole:[0,1,1]}}),
    an:['sh',[22,21]],pr:[['bar','hp',[0,5]]],st:[['box',6,24,14,19,-22,22],['box',8,11,0,14,18,22],['box',8,11,0,14,-22,-18],['box',19,22,0,14,18,22],['box',19,22,0,14,-22,-18]],
    su:[['Łopatki na krawędzi ławki, sztanga na biodrach',[['shL',[0,-4,0],[0,4,0],'m']]],['Stopy na szerokość bioder, tak by na górze goleń była pionowo',C_STOPY],['Broda przy klatce, napnij brzuch',C_BRZ]],
    mv:[['W górę:','pchaj piętami, dopychasz pośladkami, bez wyginania lędźwi',[['hp',[0,6,0],[0,-3,0]],...C_PIETY],'hp'],['W dół:','opuszczaj biodra powoli',[],'hp']]},
  addu:{A:AN({th:90,sh:180,thb:38,shb:-30,uab:22}),B:AN({th:90,sh:180,thb:6,shb:-4,uab:22}),
    an:['hp',[50,22]],pr:[],st:[...SEAT,['box',36,40,21,56,-12,12]],
    su:[['Usiądź prosto, plecy oparte',[['tm',[0,-4,0],[0,7,0],'b']]],['Poduszki po wewnętrznej stronie kolan',[['knL',[0,0,-4],[0,0,8],'m']]]],
    mv:[['Do środka:','ściskaj nogi, zatrzymaj na chwilę',[['knL',[0,0,-5],[0,0,7],'m']],'knL'],['Powrót:','wolno, aż poczujesz rozciąganie',[],'knL']]},
  bench:{sup:1,v:['side','top'],A:AN({t:90,pt:-12,lf:12,tf:12,ft:90,ftb:30,feet:BFEET,hold:{j:'sh',o:[-2,29],w:19,pole:[0,0,1]}}),B:AN({t:90,pt:-12,lf:12,tf:12,ft:90,ftb:30,feet:BFEET,hold:{j:'sh',o:[-7,5],w:19,pole:[-.7,-1,1.1]}}),
    an:['hp',[40,24]],pr:[['bar','wr',[0,0]]],st:BENCH,su:BENCH_SU,
    cue:[{f:0,t:'Łopatki ściągnięte, pośladki na ławce, stopy wbite w podłogę.',j:'hp',v:'side'},
         {f:1,t:'Na dole: sztanga na dolnej części klatki, przedramiona pionowo.',hl:[['elL','wrL']],v:'side'},
         {f:1,t:'Łokcie ok. 45–70° od tułowia, nie w linii barków.',j:'elL',v:'top'},
         {ph:2,f:.5,t:'W górę i lekko w stronę głowy. Pośladki zostają na ławce.',j:'wrL',d:[3,8,0],v:'side',m:0}],
    err:[{t:'Pośladki odrywają się od ławki',how:'Przy ciężkiej serii biodra idą w górę, żeby skrócić drogę sztangi.',fix:'cofnij stopy bliżej bioder i pchaj nimi w podłogę w stronę głowy, nie w górę. Zmniejsz ciężar o 2,5–5 kg.',f:1,v:'side',keep:'sh',P:{t:78,pt:-6},j:'hp'},
         {t:'Łokcie rozłożone na boki',how:'Ramiona są pod kątem 90° do tułowia, sztanga ląduje wysoko, przy obojczykach.',fix:'opuszczaj sztangę na dolną część klatki i trzymaj łokcie ok. 45–70° od tułowia.',f:1,v:'top',P:{hold:{j:'sh',o:[-1,6],w:19,pole:[0,-1,.15]}},j:'elL'}],
    mv:[['W dół:','sztanga na dolną część klatki, łokcie ok. 45–70° od tułowia',[['elL',[-3,0,-2],[0,0,0],'m']],'wr'],
        ['W górę:','wypchnij w górę i lekko w stronę głowy, stopy dalej wbite',[...C_STOPY],'wr']]},
  larsen:{sup:1,v:['side','top'],A:AN({t:90,th:262,sh:270,thb:10,shb:-4,ft:180,ftb:20,hold:{j:'sh',o:[-2,29],w:19,pole:[0,0,1]}}),B:AN({t:90,th:262,sh:270,thb:10,shb:-4,ft:180,ftb:20,hold:{j:'sh',o:[-7,5],w:19,pole:[-.7,-1,1.1]}}),
    an:['hp',[40,24]],pr:[['bar','wr',[0,0]]],st:BENCH,
    su:[['Oczy pod sztangą. Ściągnij i opuść łopatki',C_LOP],['Nogi proste nad podłogą, bez podparcia stóp',[['anL',[0,4,0],[0,2,0],'m']]],['Wdech i mocno napnij brzuch, żeby się nie kołysać',C_BRZ]],
    mv:[['W dół:','sztanga na dolną część klatki, łokcie ok. 45–70°',[],'wr'],['W górę:','wypchnij, tułów nieruchomo',[],'wr']]},
  floor:{sup:1,v:['side','top'],A:AN({t:90,ft:90,ftb:15,feet:{abs:[12,0],w:10,pole:[0,1,.4]},hold:{j:'sh',o:[-2,28],w:17,pole:[0,0,1]}}),B:AN({t:90,ft:90,ftb:15,feet:{abs:[12,0],w:10,pole:[0,1,.4]},hold:{j:'sh',o:[-7,10],w:17,pole:[-.6,-1,1]}}),
    an:['hp',[34,3.5]],fl:1,pr:[['bar','wr',[0,0]]],
    su:[['Leżysz pod sztangą, ściągnij łopatki',C_LOP],['Nogi ugięte, stopy płasko',C_STOPY],['Chwyt na szerokość barków lub nieco szerzej',[['wrL',[0,0,4],[0,4,0],'m']]]],
    mv:[['W dół:','aż ramiona oprą się o podłogę, bez odbijania',[['elL',[0,-4,0],[0,5,0],'m']],'wr'],['W górę:','wyciśnij do prostych rąk',[],'wr']]},
  incline:{A:AN({t:-55,ft:90,ftb:25,feet:{abs:[74,0],w:14,pole:[1,1,.4]},hold:{j:'sh',o:[1,29],w:18,pole:[0,0,1]}}),B:AN({t:-55,ft:90,ftb:25,feet:{abs:[74,0],w:14,pole:[1,1,.4]},hold:{j:'sh',o:[5,3],w:18,pole:[-.6,-.8,1]}}),
    an:['hp',[46,24]],pr:[['bar','wr',[0,0]]],st:[['box',36,56,18,22,-9,9],['quad',[[44,21.5,-9],[44,21.5,9],[18,39.7,9],[18,39.7,-9]]],['box',40,44,0,18,-6,6]],
    su:[['Plecy oparte, ściągnij i opuść łopatki',C_LOP],['Stopy płasko na podłodze, wbij je',C_STOPY],['Chwyt nieco szerzej niż barki, napnij brzuch',[['wrL',[0,0,4],[0,4,0],'m']]]],
    mv:[['W dół:','ciężar do górnej części klatki, łokcie pod nadgarstkami',[],'wr'],['W górę:','wypchnij prosto w górę',[],'wr']]},
  pushup:{v:['side','top'],A:AN({t:70,th:250,sh:250,toe:'ball',ftb:0,thb:2,shb:0,hold:{abs:[83,1.2],w:12,pole:[-1,0,1]}}),B:AN({t:82,th:262,sh:262,toe:'ball',ftb:0,thb:2,shb:0,hold:{abs:[83,1.2],w:12,pole:[-1,.3,.8]}}),
    an:['to',[18,0]],fl:1,carry0:1,pr:[],
    su:[['Dłonie pod barkami, nieco szerzej niż barki, wbij je w podłogę',[['wrL',[0,-4,0],[0,6,0],'m']]],['Ciało proste jak deska: napnij brzuch i pośladki',[...C_BRZ,['hp',[0,4,0],[0,-6,0]]]]],
    mv:[['W dół:','klatka tuż nad podłogę, łokcie ok. 45° od tułowia',[['elL',[-3,0,2],[0,0,0],'m']],'sh'],['W górę:','odepchnij podłogę, ciało nadal proste',[],'sh']]},
  dip:{A:AN({ua:180,fa:180,uab:9,sh:225}),B:AN({ua:215,fa:170,uab:9,sh:225}),
    an:['wr',[60,52]],pr:[],st:[['line',[44,52,13.5],[78,52,13.5],4],['line',[44,52,-13.5],[78,52,-13.5],4]],nf:1,
    su:[['Podpór na prostych rękach, barki w dół, z dala od uszu',[['shL',[0,-4,0],[0,5,0],'m']]],['Nogi ugięte, napnij brzuch',C_BRZ]],
    mv:[['W dół:','łokcie do tyłu, tułów lekko do przodu, barki do wysokości łokci',[['elL',[-4,0,0],[-2,0,0],'m']],'sh'],['W górę:','wypchnij poręcze w dół do prostych rąk',[['wrL',[0,-4,0],[0,6,0],'m']],'sh']]},
  ohp:{A:AN({ftb:10,hold:{j:'sh',o:[5,1],w:13,pole:[.6,-1,.4]}}),B:AN({ftb:10,hold:{j:'sh',o:[0,29],w:13,pole:[0,0,1]}}),
    K:[[.2,AN({ftb:10,t:-3,nf:-24,hold:{j:'sh',o:[7.5,8],w:13,pole:[.6,-1,.4]}})],[.4,AN({ftb:10,t:-3,nf:-20,hold:{j:'sh',o:[6.5,15],w:13,pole:[.3,-1,.6]}})],[.6,AN({ftb:10,t:-1,nf:-6,hold:{j:'sh',o:[3,21],w:13,pole:[0,-1,1]}})]],
    an:['an',[50,0]],pr:[['bar','wr',[0,0]]],gd:'mf',
    su:[['Stopy na szerokość bioder, wbij je w podłogę',C_STOPY],['Sztanga na przednich barkach, przedramiona pionowo',[['elL',[0,-4,0],[2,0,0],'m']]],['Napnij pośladki i brzuch',C_BRZ]],
    mv:[['W górę:','głowa w tył, sztanga prosto w górę, na górze głowa "przez okno"',[['hd',[-4,0,0],[-4,0,0]]],'wr'],['W dół:','sztanga wraca na barki, łokcie lekko przed sztangą',[],'wr']]},
  ohpS:{A:AN({th:90,sh:180,thb:15,shb:-6,hold:{j:'sh',o:[0,7],w:20,pole:[0,-1,.6]}}),B:AN({th:90,sh:180,thb:15,shb:-6,hold:{j:'sh',o:[0,29],w:11,pole:[0,0,1]}}),
    an:['hp',[50,22]],pr:[['bar','wr',[0,0]]],st:[['box',40,60,17,21,-12,12],['box',41.5,44.5,21,62,-9,9],['box',46,52,0,17,-4,4]],
    su:[['Plecy oparte, stopy płasko na podłodze',C_STOPY],['Hantle na wysokości uszu, łokcie pod nadgarstkami',[['elL',[0,-4,0],[0,0,0],'m']]],['Napnij brzuch, nie odrywaj lędźwi',C_BRZ]],
    mv:[['W górę:','wyciśnij w górę, hantle lekko zbliżają się nad głową',[],'wr'],['W dół:','powoli do uszu',[],'wr']]},
  landmine:{A:AN({ftb:10,thb:5,th:170,th2:190,sh2:185,ua2:180,uab2:6,hold:{j:'sh',o:[6,-3],w:5,side:'L',pole:[0,-1,1]}}),B:AN({t:8,ftb:10,thb:5,th:170,th2:190,sh2:185,ua2:180,uab2:6,hold:{j:'sh',o:[22,19],w:4,side:'L',pole:[0,-1,1]}}),
    an:['an',[50,0]],pr:[['lm','wrL',[115,1,0]]],setMid:{1:AN({ftb:10,thb:5,th:170,th2:190,sh2:185,ua2:180,uab2:6,ua:172,uab:10,fa:95,fab:-10})},
    su:[['Rozkrok przód–tył, wbij stopy w podłogę',C_STOPY],['Koniec sztangi przy barku, łokieć w dół',[['elL',[0,-4,0],[0,0,0]]]],['Napnij brzuch i pośladki',C_BRZ]],
    mv:[['W górę:','wyciśnij po skosie w górę i do przodu, tułów lekko za ręką',[],'wrL'],['W dół:','wróć do barku powoli',[],'wrL']]},
  lat:{A:AN({ua:170,uab:16,fa:170,fab:18}),B:AN({ua:168,uab:80,fa:168,fab:84}),
    an:['an',[50,0]],pr:[['db','wr',[0,0]]],
    su:[['Stopy na szerokość bioder, tułów nieruchomo',C_STOPY],['Barki w dół, z dala od uszu',[['shL',[0,-4,0],[0,5,0],'m']]],['Łokcie lekko ugięte, ręce lekko przed tułowiem',[]]],
    mv:[['W górę:','unoś bokiem łokciami, do linii barków, nie wyżej',[['elL',[0,4,0],[0,2,2],'m']],'wrL'],['W dół:','opuszczaj wolno, bez bujania',[],'wrL']]},
  revfly:{A:AN({t:60,th:148,sh:192,ua:180,uab:6,fa:180,fab:8}),B:AN({t:60,th:148,sh:192,ua:180,uab:80,fa:180,fab:84}),
    an:['an',[46,0]],pr:[['db','wr',[0,0]]],
    su:[['Pochyl tułów z prostymi plecami, kolana lekko ugięte',C_BIOT],['Napnij brzuch, ręce zwisają pod barkami',C_BRZ]],
    mv:[['W górę:','ręce na boki do linii barków, na końcu ściągnij łopatki',[...C_LOP],'wrL'],['W dół:','opuszczaj wolno',[],'wrL']]},
  revflyM:{A:AN({ua:90,uab:6,fa:90,fab:6,th:90,sh:180}),B:AN({ua:90,uab:85,fa:92,fab:88,th:90,sh:180}),
    an:['hp',[50,22]],pr:[],st:[...SEAT,['box',55,59,32,52,-7,7]],
    su:[['Klatka oparta o poduszkę, plecy proste',[['tm',[4,0,0],[0,-6,0],'b']]],['Uchwyty na wysokości barków, barki w dół',[['shL',[0,-4,0],[0,5,0],'m']]]],
    mv:[['Na boki:','ręce prawie proste do tyłu do linii barków, ściągnij łopatki',C_LOP,'wrL'],['Powrót:','powoli do przodu',[],'wrL']]},
  powell:{v:['side','front'],A:AN({roll:-90,t:90,th:255,sh:285,ua:180,uab:-35,fa:180,fab:-28,hold:{side:'R',abs:[83,22],zR:5,pole:[1,.4,1],poleR:[1,.4,1]}}),B:AN({roll:-90,t:90,th:255,sh:285,ua:180,uab:88,fa:180,fab:84,hold:{side:'R',abs:[83,22],zR:5,pole:[1,.4,1],poleR:[1,.4,1]}}),
    an:['hp',[44,26]],carry0:1,pr:[['db1','wrL',[0,0]]],st:[['box',22,80,9,13,-9,9],['box',30,34,0,9,-6,6],['box',70,74,0,9,-6,6]],
    su:[['Leżysz bokiem na ławce, dolna ręka podpiera głowę',[]],['Górna ręka z hantlem zwisa przed tułowiem, łokieć lekko ugięty',[['elL',[0,-4,0],[0,2,0]]]]],
    mv:[['W górę:','unoś ramię do pionu, prowadź łokciem',[['elL',[0,4,0],[0,2,0]]],'wrL'],['W dół:','opuszczaj wolno',[],'wrL']]},
  yraise:{A:AN({t:48,ua:180,uab:8,fa:180,fab:8,ft:90,feet:{abs:[22,0],w:8,pole:[1,0,0]}}),B:AN({t:48,ua:40,uab:30,fa:40,fab:32,ft:90,feet:{abs:[22,0],w:8,pole:[1,0,0]}}),
    an:['hp',[40,30]],pr:[['db','wr',[0,0]]],st:[['quad',[[42,27.5,-8],[42,27.5,8],[65,46.5,8],[65,46.5,-8]]],['box',50,54,0,34,-5,5]],
    su:[['Klatka oparta o ławkę skośną, stopy na podłodze',[['tm',[0,-4,0],[0,-7,0],'b']]],['Barki w dół, z dala od uszu',[['shL',[-4,0,0],[0,0,0],'bm']]]],
    mv:[['W górę:','proste ręce przed siebie i na skos, w kształt litery Y',[['wrL',[2,0,3],[0,0,0],'bm']],'wrL'],['W dół:','opuszczaj powoli',[],'wrL']]},
  facepull:{A:AN({ua:85,fa:88,uab:8,fab:5,ftb:10}),B:AN({ftb:10,hold:{j:'hd',o:[0,-1],w:14,pole:[-.4,-.1,1]}}),
    an:['an',[46,0]],pr:[['cable','wr',[112,74]]],st:[['dot',[112,74,0]]],
    su:[['Linka na wysokości twarzy, stopy na szerokość bioder',C_STOPY],['Tułów prosto, napnij brzuch',C_BRZ]],
    mv:[['Do twarzy:','łokcie wysoko i na boki, końce liny obok uszu, ściągnij łopatki',[['elL',[0,0,5],[0,0,2],'m'],...C_LOP],'wrL'],['Powrót:','ręce wolno do przodu',[],'wrL']]},
  pullup:{A:AN({th:175,sh:250,thb:2,shb:0,hold:{abs:[62,77.8],w:18.5,pole:[0,-1,1]}}),B:AN({at:[56,76.5],t:-14,tf:-6,nf:-18,th:165,sh:250,thb:2,shb:0,hold:{abs:[62,77.8],w:18.5,pole:[.5,-1,1]}}),
    an:['sh',[61.5,49]],carry0:1,nf:1,pr:[],st:[['line',[62,80,-32],[62,80,32],5]],
    su:[['Chwyt nachwytem nieco szerzej niż barki, pełny zwis',[['wrL',[0,0,4],[0,-4,0],'m']]],['Ściągnij łopatki w dół, zanim zegniesz łokcie',[['shL',[0,-4,0],[0,3,0],'m']]],['Nogi razem, napnij brzuch',C_BRZ]],
    mv:[['W górę:','łokcie w dół do żeber, klatka do drążka, broda nad drążek',[['elL',[0,-5,0],[0,0,3],'m']],'sh'],['W dół:','powoli do pełnego zwisu',[],'sh']]},
  pullupN:{A:AN({th:175,sh:250,thb:2,shb:0,hold:{abs:[62,77.8],w:9.5,pole:[0,-1,1]}}),B:AN({at:[55.5,76],t:-14,tf:-6,nf:-18,th:165,sh:250,thb:2,shb:0,hold:{abs:[62,77.8],w:9.5,pole:[1,-1,.3]}}),
    an:['sh',[61.5,48]],carry0:1,nf:1,pr:[],st:[['line',[62,80,-32],[62,80,32],5]],
    su:[['Chwyt na szerokość barków, pełny zwis',[]],['Ściągnij łopatki w dół',[['shL',[0,-4,0],[0,3,0],'m']]],['Nogi razem, napnij brzuch',C_BRZ]],
    mv:[['W górę:','łokcie w dół i do tyłu, blisko tułowia, broda nad drążek',[['elL',[0,-5,0],[0,0,0],'m']],'sh'],['W dół:','powoli do pełnego zwisu',[],'sh']]},
  pulldown:{A:AN({t:-8,th:90,sh:180,thb:6,ua:5,uab:25,fa:5,fab:25}),B:AN({t:-14,th:90,sh:180,thb:6,hold:{j:'sh',o:[7,1.5],w:19,pole:[-.3,-1,1]}}),
    K:[[.45,AN({t:-12,nf:-8,th:90,sh:180,thb:6,hold:{j:'sh',o:[8,13],w:20,pole:[-.2,-1,1]}})]],
    an:['hp',[50,22]],pr:[['hbar','wr',[0,0]],['cable','wr',[52,104]]],st:[...SEAT,['box',66,74,28,31,-10,10]],
    su:[['Uda pod wałkami, stopy na podłodze',[['knL',[0,4,0],[0,6,0],'m']]],['Chwyt szerzej niż barki, ręce proste',[['wrL',[0,0,4],[0,-4,0],'m']]],['Ściągnij łopatki w dół, tułów lekko odchylony',[['shL',[0,-4,0],[0,3,0],'m']]]],
    mv:[['W dół:','drążek do górnej części klatki, łokcie w dół do boków',[['elL',[0,-5,0],[0,0,3],'m']],'wr'],['W górę:','powoli do prostych rąk',[],'wr']]},
  pulldownN:{A:AN({t:-8,th:90,sh:180,thb:6,ua:5,uab:7,fa:5,fab:7}),B:AN({t:-14,th:90,sh:180,thb:6,hold:{j:'sh',o:[7,1.5],w:11,pole:[-1,-.6,.3]}}),
    K:[[.45,AN({t:-12,nf:-8,th:90,sh:180,thb:6,hold:{j:'sh',o:[8,13],w:11,pole:[-.6,-1,.3]}})]],
    an:['hp',[50,22]],pr:[['hbar','wr',[0,0]],['cable','wr',[52,104]]],st:[...SEAT,['box',66,74,28,31,-10,10]],
    su:[['Uda pod wałkami, stopy na podłodze',[['knL',[0,4,0],[0,6,0],'m']]],['Chwyt na szerokość barków',[]],['Ściągnij łopatki w dół',[['shL',[0,-4,0],[0,3,0],'m']]]],
    mv:[['W dół:','do górnej części klatki, łokcie blisko tułowia, w dół i do tyłu',[['elL',[-3,-3,0],[0,0,0],'m']],'wr'],['W górę:','powoli do prostych rąk',[],'wr']]},
  row:{A:AN({t:50,ua:180,fa:180,th:145,sh:192,uab:4}),B:AN({t:50,th:145,sh:192,hold:{j:'hp',o:[10,2],w:11,pole:[-1,1,.3]}}),
    an:['an',[46,0]],pr:[['bar','wr',[0,0]]],gd:'mf',
    su:[['Stopy na szerokość bioder, kolana lekko ugięte',C_STOPY],['Pochyl tułów ok. 45° lub niżej, plecy proste',C_BIOT],['Chwyt na szerokość barków, napnij brzuch',C_BRZ]],
    mv:[['W górę:','łokcie do tyłu blisko tułowia, sztanga do brzucha, ściągnij łopatki',[['elL',[-4,2,0],[0,0,0],'m'],...C_LOP],'wr'],['W dół:','opuść do prostych rąk, tułów nieruchomo',[],'wr']]},
  rowO:{A:AN({t:65,ua:180,fa:180,th:152,sh:184,uab:6}),B:AN({t:65,th:152,sh:184,hold:{j:'hp',o:[16,-1],w:14,pole:[-.5,1,.9]}}),
    an:['an',[46,0]],pr:[['bar','wr',[0,0]]],gd:'mf',
    su:[['Stopy na szerokość bioder, kolana lekko ugięte',C_STOPY],['Tułów mocno pochylony, plecy proste',C_BIOT],['Chwyt nachwytem, napnij brzuch',C_BRZ]],
    mv:[['W górę:','sztanga do dołu klatki, łokcie do tyłu i lekko na boki',[['elL',[-3,3,2],[0,0,0],'m'],...C_LOP],'wr'],['W dół:','opuść do prostych rąk',[],'wr']]},
  pendlay:{A:AN({t:85,th:130,sh:182,ftb:10,hold:{abs:[56,11.2],w:12,pole:[0,0,1]}}),B:AN({t:85,th:130,sh:182,ftb:10,hold:{j:'sh',o:[-6,-9],w:12,pole:[-1,.3,.3]}}),
    K:[[.5,AN({t:85,th:130,sh:182,ftb:10,hold:{abs:[57.5,21],w:12,pole:[-.3,0,1]}})]],
    an:['an',[50,0]],pr:[['bar','wr',[0,0]]],gd:'mf',
    su:[['Tułów równolegle do podłogi, sztanga na podłodze pod barkami',[['tm',[0,-4,0],[0,7,0],'b']]],['Ściągnij łopatki, plecy proste',C_LOP],['Napnij brzuch',C_BRZ]],
    mv:[['W górę:','dynamicznie do dołu klatki, tułów się nie podnosi',[['elL',[-3,3,0],[0,0,0],'m']],'wr'],['W dół:','odłóż sztangę na podłogę, każde powtórzenie od zera',[],'wr']]},
  csrow:{A:AN({t:48,ua:180,uab:8,fa:180,fab:6,ft:90,feet:{abs:[22,0],w:8,pole:[1,0,0]}}),B:AN({t:48,ft:90,feet:{abs:[22,0],w:8,pole:[1,0,0]},hold:{j:'tm',o:[2,-8],w:12,pole:[-1,.5,.4]}}),
    an:['hp',[40,30]],pr:[['db','wr',[0,0]]],st:[['quad',[[42,27.5,-8],[42,27.5,8],[65,46.5,8],[65,46.5,-8]]],['box',50,54,0,34,-5,5]],
    su:[['Klatka oparta o ławkę skośną, stopy na podłodze',[['tm',[0,-4,0],[0,-7,0],'b']]],['Ręce zwisają, barki w dół',[['shL',[-4,0,0],[0,0,0],'bm']]]],
    mv:[['W górę:','łokcie do tyłu, ciężar do dołu klatki, ściągnij łopatki',[...C_LOP],'wr'],['W dół:','opuść do prostych rąk',[],'wr']]},
  dbrow:{A:AN({t:88,th:180,thb:6,sh2:270,th2:180,thb2:0,toe2:'point',ftb:20,ua:180,uab:4,fa:180,feet:{side:'L',L:[43,0,8],poleL:[1,0,.4]},hold:{abs:[65,23.5],abs3:[0,0,-9],side:'R',pole:[-1,0,0]}}),
    B:AN({t:88,th:180,thb:6,sh2:270,th2:180,thb2:0,toe2:'point',ftb:20,feet:{side:'L',L:[43,0,8],poleL:[1,0,.4]},hold:[{abs:[65,24.5],abs3:[0,0,-9],side:'R',pole:[-1,0,0]},{j:'hp',o:[6,4],w:13,side:'L',pole:[-1,1,.3]}]}),
    an:['hp',[42,43.5]],pre:{x:40,z:15},setMid:{0:AN({t:40,at:[41,48],uab:10,ftb:15,feet:{L:[43,0,8],R:[36,26,-4],poleL:[1,0,.4],poleR:[1,0,0]}})},pr:[['db1','wrL',[0,0]]],st:[['box',22,74,15,19,-16,2],['box',26,30,0,15,-10,-4],['box',66,70,0,15,-10,-4]],
    su:[['Kolano i ręka na ławce, plecy równolegle do podłogi',[['tm',[0,-4,0],[0,7,0],'b']]],['Druga stopa na podłodze, wbij ją',[['anL',[0,-5,0],[0,7,0]]]],['Napnij brzuch, barki równo',C_BRZ]],
    mv:[['W górę:','hantel do biodra, łokieć blisko tułowia, ściągnij łopatkę',[['elL',[-3,3,0],[0,0,0]]],'wrL'],['W dół:','opuść do prostej ręki',[],'wrL']]},
  crow:{A:AN({ftAbs:1,t:12,ft:20,feet:{abs:[76,6],w:8,pole:[0,1,0]},ua:90,uab:6,fa:90,fab:6}),B:AN({ftAbs:1,t:-4,ft:20,feet:{abs:[76,6],w:8,pole:[0,1,0]},hold:{j:'sh',o:[8,-12],w:8,pole:[-1,0,.3]}}),
    an:['hp',[36,14]],pr:[['cable','wr',[90,26]]],st:[['box',16,54,9,12,-9,9],['box',80,83,0,20,-12,12]],
    su:[['Stopy na podpórkach, kolana lekko ugięte',[['anL',[4,0,0],[-6,0,0],'m']]],['Tułów prosto, plecy proste, napnij brzuch',C_BRZ]],
    mv:[['Do siebie:','uchwyt do brzucha, łokcie do tyłu blisko tułowia, ściągnij łopatki',[['elL',[-4,0,0],[0,0,0],'m'],...C_LOP],'wr'],['Powrót:','ręce do przodu, tułów prawie nieruchomo',[],'wr']]},
  mrow:{A:AN({th:90,sh:180,ua:90,uab:6,fa:90,fab:6}),B:AN({th:90,sh:180,hold:{j:'sh',o:[7,-8],w:11.5,pole:[-1,0,.4]}}),
    an:['hp',[40,22]],pr:[],st:[['box',28,50,17,21,-12,12],['box',36,42,0,17,-4,4],['box',47,51,30,50,-7,7]],
    su:[['Klatka oparta o poduszkę, stopy na podłodze',[['tm',[4,0,0],[0,-6,0],'b']]],['Ręce proste, barki w dół',[['shL',[0,-4,0],[0,5,0],'m']]]],
    mv:[['Do siebie:','łokcie do tyłu, zatrzymaj z ściągniętymi łopatkami',[...C_LOP],'wr'],['Powrót:','powoli do prostych rąk',[],'wr']]},
  curl:{A:AN({uab:16,fab:4}),B:AN({ua:175,uab:13,fa:25,fab:2}),
    an:['an',[50,0]],pr:[['db','wr',[0,0]]],
    su:[['Stopy na szerokość bioder, napnij brzuch',C_BRZ],['Łokcie przy bokach i niech tam zostaną',[['elL',[0,0,-4],[0,0,6],'m']]]],
    mv:[['W górę:','uginaj łokcie, ramiona nieruchomo',[['elL',[-3,0,0],[2,0,0],'m']],'wrL'],['W dół:','opuszczaj wolno do prostych rąk',[],'wrL']]},
  bayes:{A:AN({ua:200,uab:6,fa:200,ua2:180,uab2:5,fa2:180,ftb:10}),B:AN({ua:198,uab:6,fa:40,ua2:180,uab2:5,fa2:180,ftb:10}),
    an:['an',[52,0]],pr:[['cable','wrL',[12,5,9]]],st:[['dot',[12,5,9]]],
    su:[['Stań tyłem do wyciągu dolnego, krok do przodu',C_STOPY],['Ręka za linią tułowia, ramię rozciągnięte',[['elL',[-4,0,0],[0,0,0]]]]],
    mv:[['W górę:','uginaj łokieć, ramię zostaje z tyłu',[['elL',[-3,0,0],[2,0,0]]],'wrL'],['W dół:','powoli do pełnego wyprostu',[],'wrL']]},
  ext:{A:AN({t:5,ua:175,uab:4,fa:30}),B:AN({t:5,ua:175,uab:4,fa:175}),
    an:['an',[46,0]],pr:[['cable','wr',[62,100]]],st:[['dot',[62,100,0]]],
    su:[['Stań przy wyciągu, tułów lekko pochylony, napnij brzuch',C_BRZ],['Łokcie przy tułowiu, nieruchomo',[['elL',[0,0,-4],[0,0,6],'m']]]],
    mv:[['W dół:','prostuj ręce do pełnego wyprostu, zatrzymaj',[['wrL',[0,-4,0],[3,0,0],'m']],'wr'],['W górę:','powoli do kąta prostego, łokcie dalej w miejscu',[],'wr']]},
  french:{sup:1,v:['side','top'],A:AN({t:90,ft:90,ftb:30,feet:BFEET,ua:0,uab:6,fa:0,fab:6}),B:AN({t:90,ft:90,ftb:30,feet:BFEET,ua:38,uab:6,fa:155,fab:6}),
    an:['hp',[40,24]],pr:[['bar','wr',[0,0]]],st:BENCH,
    su:[['Leżysz na ławce, stopy na podłodze',C_STOPY],['Ciężar nad klatką, łokcie na szerokość barków',[['elL',[0,0,-3],[0,0,5],'m']]]],
    mv:[['W dół:','uginaj łokcie, przenieś ciężar za głowę',[['elL',[4,0,0],[0,0,0],'m']],'wr'],['W górę:','wyprostuj i wróć nad klatkę',[],'wr']]},
  legcurl:{sup:1,v:['side','top'],tm:{d:1.4,b:1,u:3},A:AN({t:-90,th:90,sh:90,ft:180,thb:3,shb:0,hold:{abs:[22,10],w:12,pole:[0,0,1]}}),B:AN({t:-90,th:90,sh:12,ft:102,thb:3,shb:0,hold:{abs:[22,10],w:12,pole:[0,0,1]}}),
    an:['hp',[52,26]],pr:[['lever',1]],st:[['box',10,73,20,24,-8,8],['box',16,20,0,20,-6,6],['box',64,68,0,20,-6,6],['box',72,78,0,24,13,17]],
    su:[['Kolana tuż za krawędzią ławki, na wysokości osi maszyny (kropka z boku)',[['knL',[0,-5,0],[0,9,0]]]],
        ['Wałek na dole łydek, tuż nad piętami',[['anL',[-3,-4,0],[0,9,0]]]],
        ['Biodra i brzuch wciśnięte w ławkę, ręce mocno trzymają uchwyty',[['hp',[0,-5,0],[0,9,0]],['wrL',[0,-4,0],[0,6,0],'m']]],
        ['Stopy przyciągnięte, palce w stronę goleni',[['toL',[-3,0,0],[3,0,0],'m']]]],
    mv:[['W górę (1–2 s):','pięty do pośladków, biodra zostają na ławce, na górze zatrzymaj 1 s',[['hp',[0,-5,0],[0,9,0]]],'an'],
        ['W dół (3 s):','powoli do prawie prostych nóg, ciężar nie opada na stos',[],'an']]},
  legcurlS:{tm:{d:1.4,b:1,u:3},A:AN({t:-6,th:90,sh:95,ft:5,thb:4,shb:0,hold:{abs:[56,26],w:14,pole:[0,-1,1]}}),B:AN({t:-6,th:90,sh:208,ft:100,thb:4,shb:0,hold:{abs:[56,26],w:14,pole:[0,-1,1]}}),
    an:['hp',[50,24]],pr:[['lever',-1]],st:[['box',36,62,19,23,-12,12],['box',33,37,23,58,-10,10],['box',60,68,31,34,-10,10],['box',44,50,0,19,-4,4],['box',70,76,0,26,13,17]],
    su:[['Oparcie ustaw tak, by kolana były na wysokości osi maszyny (kropka z boku)',[['knL',[0,-5,0],[0,9,0]]]],
        ['Wałek uda dociśnięty tuż nad kolanami',[['knL',[-3,-4,0],[-3,9,0],'m']]],
        ['Wałek pod łydkami, tuż nad piętami',[['anL',[0,4,0],[-2,-8,0]]]],
        ['Plecy oparte, ręce trzymają uchwyty',[['tm',[0,-4,0],[0,7,0],'b']]]],
    mv:[['W dół (1–2 s):','pięty pod siedzisko, zatrzymaj 1 s, uda nie unoszą się',[['knL',[0,-4,0],[0,8,0]]],'an'],
        ['Powrót (3 s):','powoli do prawie prostych nóg, ciężar nie opada na stos',[],'an']]},
  nordic:{A:AN({ua:150,fa:150,uab:15,th:180,sh:270,toe:'point',thb:3,shb:0}),B:AN({t:60,ua:120,fa:120,uab:15,th:240,sh:270,toe:'point',thb:3,shb:0}),
    an:['kn',[40,3]],pr:[],st:[['box',22,46,0,3,-12,12],['box',14,19,7.5,10.5,-12,12]],
    su:[['Klęcz na miękkim, pięty zablokowane',[['anL',[0,-4,0],[0,6,0],'m']]],['Napnij pośladki i brzuch: kolano–biodro–bark w jednej linii',[...C_BRZ,['hp',[4,0,0],[-6,0,0]]]]],
    mv:[['W dół:','opadaj powoli, ciało proste, biodra się nie zginają',[],'sh'],['W górę:','złap się rękami i odepchnij do góry',[],'sh']]},
  abwheel:{A:AN({t:58,lf:8,tf:6,ua:172,fa:176,uab:1,fab:1,th:172,sh:270,toe:'ball',thb:3,shb:0}),B:AN({t:84,lf:3,ua:108,fa:106,uab:1,fab:1,th:228,sh:270,toe:'ball',thb:3,shb:0}),
    an:['kn',[28,4]],pr:[['wheel','wr',[0,-4]]],
    su:[['Klęcząc, kółko pod barkami',[]],['Napnij brzuch i pośladki, plecy lekko zaokrąglone',[...C_BRZ]]],
    mv:[['Do przodu:','tocz kółko powoli, lędźwie się nie zapadają',[],'wr'],['Powrót:','przyciągnij brzuchem, biodra idą za tułowiem',[],'wr']]},
  legraise:{A:AN({ua:0,uab:15,fa:0,fab:15,th:175,sh:185,thb:2,shb:0}),B:AN({pt:-20,lf:20,ua:0,uab:15,fa:0,fab:15,th:85,sh:175,thb:2,shb:0}),
    an:['wr',[60,90]],nf:1,pr:[],st:[['line',[60,90,-32],[60,90,32],5]],
    su:[['Zwis na drążku, chwyt na szerokość barków',[]],['Barki aktywne, w dół; nogi razem',[['shL',[0,-4,0],[0,3,0],'m']]]],
    mv:[['W górę:','unoś nogi, na górze podwiń miednicę',[['hp',[3,3,0],[-4,0,0]]],'kn'],['W dół:','opuszczaj wolno, bez bujania',[],'kn']]},
  deadbug:{v:['side','top'],A:AN({t:-90,pt:-5,lf:5,ua:0,fa:0,uab:5,th:0,sh:90,thb:4,shb:0,ft:0}),B:AN({t:-90,pt:-5,lf:5,ua:0,fa:0,uab:5,ua2:-75,fa2:-75,th:74,sh:86,thb:4,shb:0,th2:0,sh2:90,ft:80,ft2:0}),
    an:['hp',[62,4]],fl:1,pr:[],
    su:[['Leżysz na plecach, ręce w górze, kolana nad biodrami',[]],['Dociśnij lędźwie do podłogi',[['tm',[0,-4,0],[0,7,0],'b']]]],
    mv:[['Wyprost:','przeciwna ręka i noga powoli w dół, wydech',[],'anL'],['Powrót:','wróć i zmień stronę',[],'anL']]},
  hollow:{v:['side','top'],A:AN({pf:40,t:-90,ua:-90,fa:-90,uab:4,th:90,sh:90,thb:2,shb:0,ft:30}),B:AN({pf:40,t:-92,pt:-6,lf:8,tf:14,nf:18,ua:-78,fa:-78,uab:4,th:80,sh:80,thb:2,shb:0,ft:20}),
    an:['hp',[60,4]],fl:1,pr:[],
    su:[['Leżysz na plecach, ręce za głową, nogi proste',[]],['Dociśnij lędźwie do podłogi',[['tm',[0,-4,0],[0,7,0],'b']]]],
    mv:[['Unieś:','barki i proste nogi kilka centymetrów nad podłogę, trzymaj',[['hd',[0,4,0],[0,2,0]],['anL',[0,4,0],[0,2,0],'m']],'anL'],['Odpocznij:','opuść kontrolowanie',[],'anL']]},
  oblq:{v:['side','top'],A:AN({t:-90,ft:90,feet:{abs:[78,0],w:7,pole:[0,1,0]},hold:{j:'hd',o:[0,0],w:6,pole:[.2,.4,1]}}),B:AN({t:-90,lf:18,tf:30,nf:15,ft:90,feet:{abs:[78,0],w:7,pole:[0,1,0]},hold:{j:'hd',o:[0,0],w:6,pole:[.2,.4,1],poleL:[1,.6,-.6]}}),
    an:['hp',[55,4]],fl:1,pr:[],via:{1:[{t:.35,ua:[.3,0,1]},{t:.7,ua:[.35,.15,1],fa:[.35,1,.1]}]},
    su:[['Leżysz, kolana ugięte, stopy płasko',C_STOPY],['Dłonie przy głowie, łokcie na boki',[['elL',[0,0,4],[0,0,2],'m']]]],
    mv:[['W górę:','unieś tułów, łokieć do przeciwnego kolana',[['elL',[4,0,-4],[0,0,0]]],'sh'],['W dół:','wracaj powoli, zmieniaj strony',[],'sh']]},
  chop:{A:AN({thb:12,shb:-4,ftb:20,hold:{j:'sh',o:[9,12],zL:16,zR:10.5,pole:[1,0,0],poleL:[.3,-1,1],poleR:[.6,-1,-.2]}}),B:AN({yaw:-35,th:165,sh:195,thb:12,shb:-4,ftb:20,hold:{j:'hp',o:[21,-9],zL:-12.5,zR:-18,pole:[1,0,0],poleL:[.6,-1,.2],poleR:[.3,-1,-1]}}),
    an:['an',[50,0]],pr:[['db1','wr',[0,0]],['cable','wr',[50,98,40]]],via:{1:[{t:.35,uw:[1,-.3,0],fw:[1,.1,0]},{t:.65,uw:[1,.25,0],fw:[.6,.8,0]}]},
    su:[['Stopy szerzej niż barki, bokiem do wyciągu',C_STOPY],['Ręce prawie proste, napnij brzuch',C_BRZ]],
    mv:[['Po skosie:','przeciągnij uchwyt łukiem w dół, obracają się biodra i tułów',[['hp',[0,0,-5],[4,0,0]]],'wr'],['Powrót:','wolno tą samą drogą',[],'wr']]},
  rope:{A:AN({ftb:15,thb:8,shb:4,hold:{j:'sh',o:[12,0],oL:[0,16],oR:[0,-6],zL:5,zR:-5,pole:[0,-1,1]}}),B:AN({ftb:15,thb:8,shb:4,hold:{j:'sh',o:[12,0],oL:[0,-6],oR:[0,16],zL:5,zR:-5,pole:[0,-1,1]}}),
    an:['an',[50,0]],pr:[],st:[['line',[62,0,0],[62,100,0],1.5]],
    su:[['Stopy na szerokość barków, kolana lekko ugięte',C_STOPY],['Plecy proste, napnij brzuch, oddychaj nosem',C_BRZ]],
    mv:[['Ciągnij:','jedna ręka ciągnie w dół, druga łapie wysoko',[['wrL',[0,-5,0],[3,0,0]]],'wrL'],['Zmiana:','ręce na zmianę, spokojne tempo',[['wrR',[0,-5,0],[3,0,0]]],'wrR']]}
};
// warianty
const VAR=(base,o)=>Object.assign({},ANIM[base],o);
ANIM.cbench=VAR('bench',{A:AN(Object.assign({},ANIM.bench.A,{hold:{j:'sh',o:[-2,29],w:10,pole:[0,0,1]}})),B:AN(Object.assign({},ANIM.bench.B,{hold:{j:'sh',o:[-8,7.3],w:10,pole:[-1,-1,.45]}})),
  su:[BENCH_SU[0],BENCH_SU[1],['Chwyt na szerokość barków, łokcie blisko tułowia. Wdech i napnij brzuch',[['elL',[0,0,-4],[0,0,6],'m']]]],
  mv:[['W dół:','sztanga na dolną część mostka, łokcie ok. 30–45° od tułowia',[],'wr'],['W górę:','wypchnij, łokcie dalej blisko',C_STOPY,'wr']]});
ANIM.spoto=VAR('bench',{B:AN(Object.assign({},ANIM.bench.B,{hold:{j:'sh',o:[-7,9],w:19,pole:[-.7,-1,1.1]}})),tm:{b:1.5},
  mv:[['W dół:','zatrzymaj sztangę 2–3 cm nad klatką na 1–2 s, napięcie zostaje',[],'wr'],['W górę:','wyciśnij z zatrzymania',C_STOPY,'wr']]});
ANIM.jm=VAR('cbench',{B:AN(Object.assign({},ANIM.bench.B,{hold:{j:'sh',o:[3,10],w:10,pole:[-1,.5,.2]}})),
  mv:[['W dół:','sztanga w stronę brody, łokcie zginają się do przodu',[['elL',[-4,0,0],[0,0,0],'m']],'wr'],['W górę:','wyprostuj łokcie',[],'wr']]});
ANIM.deficit=VAR('dead',{an:['an',[50,2.7]],lift:Object.assign({},ANIM.dead.lift,{s0:17}),
  st:[['box',30,74,0,.1,-14,14]],su:[['Stań na podwyższeniu 2–5 cm, sztanga nad środkiem stopy',C_STOPY],...DL_SU.slice(1)]});
ANIM.blocks=VAR('dead',{pre:{x:48},lift:Object.assign({},ANIM.dead.lift,{y0:19,lead:[[0,2],[.5,.5],[1,-1.5]]}),
  st:[['box',48,61,0,7,33,41],['box',48,61,0,7,-41,-33]],su:[['Sztanga na blokach na wysokości kolan lub tuż pod nimi',[['wrL',[0,-4,0],[0,8,9],'m']]],...DL_SU.slice(2)],
  mv:[['W górę:','biodra do przodu, ściśnij pośladki, barki do tyłu',[['hp',[6,0,0],[-6,0,0]]],'wr'],['W dół:','odłóż na bloki z prostymi plecami',[],'wr']]});
ANIM.squatP=VAR('squat',{tm:{b:2}});
ANIM.benchP=VAR('bench',{tm:{b:2},mv:[['W dół:','sztanga na klatkę i zatrzymaj 2 s bez rozluźniania',[],'wr'],['W górę:','wyciśnij z zatrzymania',C_STOPY,'wr']]});
ANIM.deadP=VAR('dead',{tm:{mid:[.3,2]},mv:[['W górę:','zatrzymaj sztangę 2 s tuż pod kolanami, plecy proste, potem dokończ',C_STOPY,'wr'],['W dół:','biodra w tył, sztanga po nogach',C_BIOT,'wr']]});
