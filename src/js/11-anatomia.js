// ---------- model anatomiczny: kości i mięśnie na szkielecie ruchu ----------
// Jednostki jak w modelu ruchu (wzrost ok. 88). Kości: łańcuchy kapsuł w układach segmentów.
// Mięśnie: pasma od przyczepu początkowego przez punkty prowadzące do końcowego; długość w 3D decyduje o rodzaju skurczu.
const nrm3=p=>{const l=len3(p)||1e-9;return [p[0]/l,p[1]/l,p[2]/l]};
const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const perp3=(v,a)=>v3(v,a,-dot3(v,a));
const SPINEF=[[5.5,-3.0],[9,-2.2],[13,-2.8],[18,-3.9],[24,-3.2],[28,-1.9],[31,-1.4]];
const spineF=u=>{for(let i=1;i<SPINEF.length;i++)if(u<=SPINEF[i][0]){const [u0,f0]=SPINEF[i-1],[u1,f1]=SPINEF[i];return f0+(f1-f0)*(u-u0)/(u1-u0)}return SPINEF[SPINEF.length-1][1]};
// układy odniesienia jednej pozycji; pro = obrót przedramienia w stopniach (+90 podchwyt, 0 młotkowy, -90 nachwyt)
function anatFrames(J,sup,pro=0,hang=0){
  const zt=nrm3(sub3(J.shL,J.shR)), fl=d=>{const f=nrm3(cross3(d,zt));return sup?f.map(x=>-x):f};
  // tułów w odcinkach: miednica (u 0–5), lędźwie (5–12), piersiowy (12–25), szyja i głowa (>25)
  const S1=J.s1||v3(J.hp,nrm3(sub3(J.sh,J.hp)),5), S2=J.s2||v3(J.hp,nrm3(sub3(J.sh,J.hp)),12);
  const segs=[[0,J.hp,nrm3(sub3(S1,J.hp))],[5,S1,nrm3(sub3(S2,S1))],[12,S2,nrm3(sub3(J.sh,S2))],[25,J.sh,nrm3(sub3(J.hd,J.sh))]].map(([u0,P,d])=>({u0,P,d,f:fl(d)}));
  const segAt=u=>u<6.5?segs[0]:u<12?segs[1]:u<=25.5?segs[2]:segs[3];
  const u=segs[2].d, f=segs[2].f;
  const F={J,u,f,zt,side:{},segs};
  const T=(uo,fo,zo,s=1)=>{const g=segAt(uo);return v3(v3(v3(g.P,g.d,uo-g.u0),g.f,fo),zt,zo*s)};
  F.T=T;
  F.H=(du,df,dz,s=1)=>v3(v3(v3(J.hd,segs[3].d,du),segs[3].f,df),zt,dz*s);
  const phi=(90-pro)*d2r;
  [['L',1],['R',-1]].forEach(([X,s])=>{
    const sd=zt.map(v=>v*s);
    // przód segmentu: strona zgięcia sąsiedniego stawu, płynnie przechodząca w kierunek odniesienia przy prostym stawie
    const seg=(P,Q,front,fb,arm)=>{const d=sub3(Q,P),L=len3(d),a=d.map(v=>v/L);const pf=front?perp3(front,a):[0,0,0],pl=len3(pf),pb=nrm3(perp3(fb,a));
      const w=front?Math.min(1,Math.max(0,(pl/L-.12)/.3)):0;let fr=nrm3(v3(pb.map(v=>v*(1-w)),pl>1e-6?pf.map(v=>v/pl):pb,w));
      // bok segmentu: zwykle w stronę barku/biodra; przy ręce odwiedzonej w bok — ku górze tułowia
      let lat=v3(perp3(sd,a),perp3(u,a),arm?Math.abs(dot3(a,sd))*2:0);lat=len3(lat)>.1?nrm3(lat):nrm3(cross3(a,fr)).map(v=>v*s);
      return {P,a,L,fr,lat,at:(t,fo=0,lo=0)=>v3(v3(v3(P,a,L*t),fr,fo),lat,lo)}};
    const sh=J['sh'+X],el=J['el'+X],wr=J['wr'+X],hp=J['hp'+X],kn=J['kn'+X],an=J['an'+X],to=J['to'+X];
    const hum=seg(sh,el,sub3(wr,el),f,1), fa=seg(el,wr,sub3(sh,el),hum.fr,1);
    const fem=seg(hp,kn,sub3(kn,an).map(v=>v),f); // przód uda = strona przeciwna do zgięcia goleni
    const tib=seg(kn,an,sub3(kn,hp).map(v=>v),fem.fr);
    const fd=nrm3(sub3(to,an)), up=nrm3(sub3(kn,an));
    const heel=v3(v3(an,fd,-2.8),up,-1.5);
    // łopatka: rotacja w górę przy unoszeniu ramienia (rytm łopatkowo-ramienny), ściąganie i wysuwanie
    const h=nrm3(sub3(el,sh)), hu=dot3(h,u), hf=dot3(h,f), el_=Math.acos(Math.max(-1,Math.min(1,-hu)))*180/Math.PI;
    const r=Math.min(40,Math.max(0,(el_-30)/3.2))*Math.min(1,Math.max(0,1+hf*2.5))*d2r, ret=Math.max(J.scR||0,Math.min(1,Math.max(0,-hf*1.6))), pro_=hang?0:Math.min(1,Math.max(0,(hf-.45)*2));
    const RC=[23.5,6.5], sc=(du,df,dz)=>{const ru=du-RC[0], rz=dz-RC[1];const nu=RC[0]+ru*Math.cos(r)+rz*Math.sin(r);let nz=RC[1]+rz*Math.cos(r)-ru*Math.sin(r);
      const wrap=Math.max(0,nz-6.5);nz=Math.min(nz,6.5+wrap*.55);
      const mz=nz>6?0:1;return T(nu,df+wrap*.75-ret*.7*mz+pro_*.8,nz-ret*1.7*mz+pro_*1.2*mz,s)};
    const scap={AC:T(26.7,.2,9.7,s),SA:sc(24,-2.9,3.9),IA:sc(14.5,-3.7,4.9),SR:sc(22.5,-3.4,3.7),SP:sc(24.6,-2.6,7.4),MB:sc(19,-3.6,3.6),GL:T(24,-.6,8.2,s)};
    const clav=t=>{const A=T(24.3,2.6,1.3,s),B=T(25,1.7,5,s),C=scap.AC;return t<.5?v3(A,sub3(B,A),t*2):v3(B,sub3(C,B),(t-.5)*2)};
    // przedramię: kość promieniowa obraca się wokół łokciowej (nawracanie/odwracanie)
    const ulD=fa.at(1,0,-.9), radP=fa.at(.04,.2,.9), radD=v3(ulD,v3(fa.lat.map(v=>v*Math.cos(phi)),fa.fr,Math.sin(phi)),2.1);
    const rad=t=>v3(radP,sub3(radD,radP),t);
    const palm=nrm3(v3(fa.fr.map(v=>v*Math.cos(phi)),fa.lat,-Math.sin(phi)));
    const tubC=rad(.12), tub=v3(tubC,palm,.8), tubA=v3(tubC,fa.fr,.9);
    const gp=J.grip??1, W=mid3(ulD,radD), K=v3(W,fa.a,3.4), Ft=v3(v3(K,palm,1.6*gp),fa.a,2.3*(1-gp)-.6*gp);
    const ball=v3(v3(an,fd,6.6),up,-1);
    F.side[X]={s,sd,hum,fa,fem,tib,fd,up,heel,an,to,wr,scap,clav,rad,tub,tubA,hand:[W,K,Ft],ball};
  });
  return F;
}
// punkt z opisu: ['T',u,f,z] tułów; ['H',u,f,z] głowa; ['hum'|'fa'|'fem'|'tib',t,przód,bok]; ['S',nazwa,du,df,dz] łopatka;
// ['clav',t]; ['heel']; ['rad',t] kość promieniowa; ['tub'] / ['tubA'] guzowatość promieniowa; ['hand',i]; ['ft',wzdłuż,w górę]
function anatPt(F,X,spec){
  const S=F.side[X], s=S.s, k=spec[0];
  if(k==='T')return F.T(spec[1],spec[2],spec[3],s);
  if(k==='H')return F.H(spec[1],spec[2],spec[3],s);
  if(k==='S'){const p=S.scap[spec[1]];return v3(v3(v3(p,F.u,spec[2]||0),F.f,spec[3]||0),F.zt,(spec[4]||0)*s)}
  if(k==='clav')return S.clav(spec[1]);
  if(k==='heel')return S.heel;
  if(k==='rad')return S.rad(spec[1]);
  if(k==='tub')return S.tub;
  if(k==='tubA')return S.tubA;
  if(k==='hand')return S.hand[spec[1]];
  if(k==='ball')return S.ball;
  if(k==='ft')return v3(v3(v3(S.an,S.fd,spec[1]),S.up,spec[2]||0),S.sd,spec[3]||0);
  // owinięcie wokół stawu: punkt na dwusiecznej przodu (r>0) albo tyłu (r<0) dwóch segmentów
  if(k==='KW'||k==='EW'||k==='HW'){const r=spec[1],w=spec[2];
    const [c,A,B]=k==='KW'?[S.fem.at(1),S.fem.fr,S.tib.fr]:k==='EW'?[S.hum.at(1),S.hum.fr,S.fa.fr]:[S.fem.P,F.segs[0].f,S.fem.fr];
    let d=v3(A.map(v=>v*w),B,1-w);if(len3(d)<.05)d=A;return v3(c,nrm3(d),r)}
  return S[k].at(spec[1],spec[2]||0,spec[3]||0);
}
// kości: [rodzaj ('L' łańcuch, 'C' koło), punkty, szerokość, po stronie?]
const BONES=[
  ['L',[['T',4.5,1.5,5.5],['T',5.6,-.5,6.4],['T',5,-2.6,4.5],['T',3.5,-3.4,2]],1.8,1],
  ['L',[['T',4.5,1.5,5.5],['T',1.6,.8,5.2],['T',0,0,5]],2.6,1],
  ['L',[['T',5,-2.6,4.5],['T',1.2,-1.3,4.7],['T',0,0,5]],2.4,1],
  ['L',[['T',0,0,5],['T',-1.2,2.2,1.3]],1.6,1],
  ['L',[['T',0,0,5],['T',-2.6,-1.3,3.6]],1.8,1],
  ['L',[['T',4,-3.6,0],['T',.5,-3.6,0],['T',-1.5,-2.6,0]],3,0],
  ['L',[['T',24,3,0],['T',16,3.9,0]],2.2,0],
  ['L',[['clav',0],['clav',.5],['clav',1]],1.6,1],
  ['L',[['S','SA'],['S','AC'],['S','IA'],['S','MB'],['S','SA']],1.4,1,'scap'],
  ['L',[['S','SR'],['S','SP'],['S','AC']],1.5,1],
  ['L',[['hum',0],['hum',.14],['hum',.86]],[3.6,2.3,2.2],1],
  ['L',[['hum',.97,0,-1.5],['hum',.97,0,1.5]],2,1],
  ['L',[['fa',-.06,-.9,-.6],['fa',1,0,-.9]],1.5,1],
  ['L',[['rad',0],['rad',.5],['rad',1]],1.5,1],
  ['L',[['hand',0],['hand',1],['hand',2]],1.7,1],
  ['L',[['fem',0],['fem',.04,0,2.5]],2.6,1],
  ['L',[['fem',.07,0,1.7],['fem',.5,.4,.5],['fem',.93,0,0]],2.5,1],
  ['L',[['fem',.98,-.3,-1.7],['fem',.98,-.3,1.7]],2.7,1],
  ['L',[['tib',.02,0,-1.7],['tib',.02,0,1.5]],2.3,1],
  ['L',[['tib',.03,.4,0],['tib',.5,.3,-.2],['tib',.97,0,-.3]],[2.4,1.6,1.9],1],
  ['L',[['tib',.06,-.6,1.9],['tib',1,-.4,1.6]],1.1,1],
  ['L',[['heel'],['fa',1]],0,1,'foot'],
  ['C',[['KW',2.7,.62]],1.4,1],
  ['L',[['KW',2.7,.62],['tib',.12,1.6,0]],.9,1,'tend']
];
// mięśnie: [id, grupa (klucz opisu ćwiczenia), punkty, szerokość brzuśca, głęboki (tylko w tabeli)]
const MUSC=[
  ['rectfem','quads',[['T',-.5,2.3,4.2],['fem',.5,2.8,0],['KW',2.5,.75],['KW',2.5,.25],['tib',.12,1.7,0]],4.2],
  ['vlat','quads',[['fem',.08,.6,2.3],['fem',.55,1.8,2.3],['KW',2.4,.75],['KW',2.4,.25],['tib',.12,1.5,.6]],4.4],
  ['vmed','quads',[['fem',.35,1.4,-1.6],['fem',.84,2.1,-2.1],['KW',2.3,.6],['tib',.1,1.4,-.6]],3.8],
  ['vint','quads',[['fem',.15,1.2,0],['fem',.85,1.7,0],['KW',2.2,.5],['tib',.1,1.4,0]],3,1],
  ['bflong','hams',[['T',-2.6,-1.6,3.6],['fem',.5,-2.6,1],['fem',.95,-2.2,1.4],['tib',.06,-.9,1.9]],3.4],
  ['bfshort','hams',[['fem',.45,-1.6,1.5],['fem',.92,-2,1.7],['tib',.06,-.9,1.9]],2.4],
  ['semit','hams',[['T',-2.6,-1.4,3.1],['fem',.55,-2.5,-.4],['fem',.95,-2,-1.3],['tib',.14,.2,-1.7]],2.8],
  ['semim','hams',[['T',-2.4,-1.2,3.4],['fem',.6,-2.2,-1],['tib',.07,-.8,-1.6]],3.2],
  ['glmed','glutes',[['T',5.4,-.3,6.2],['T',3.5,-.5,6.6],['fem',.03,0,2.7]],4.2],
  ['glmin','glutes',[['T',4,.6,5.9],['fem',.02,.5,2.5]],3,1],
  ['tfl',null,[['T',4.6,1.6,5.6],['fem',.12,.8,2.4],['fem',.95,.3,2.1],['tib',.02,.6,1.8]],2.2],
  ['sartor',null,[['T',4.5,1.7,5.3],['fem',.45,2.3,-.4],['fem',.95,-.4,-2.1],['tib',.14,.6,-1.6]],1.8],
  ['iliops',null,[['T',10,-1.4,2],['T',3,1,3.6],['T',-.3,2,3.5],['fem',.06,.6,-1.2]],3.2,1],
  ['addlong','add',[['T',-1.2,2,1.3],['fem',.5,.9,-1.6]],3],
  ['addmag','add',[['T',-2.4,0,2.6],['fem',.5,-.6,-1.8],['fem',.92,-.6,-1.8]],4],
  ['gracil','add',[['T',-1.4,1.6,.9],['fem',.9,-.5,-2.3],['tib',.14,.3,-1.7]],1.6],
  ['gastlat','calves',[['fem',.93,-2.1,1.1],['tib',.25,-3.3,.8],['tib',.62,-2.3,.3],['heel']],3.6],
  ['gastmed','calves',[['fem',.93,-2.1,-1.1],['tib',.25,-3.3,-.9],['tib',.6,-2.3,-.3],['heel']],3.6],
  ['soleus','calves',[['tib',.15,-1.8,0],['tib',.5,-2.7,0],['tib',.82,-1.9,0],['heel']],3.4],
  ['tibant',null,[['tib',.1,.4,1.5],['tib',.65,.3,1.2],['ft',2.6,1.2,-.8]],2.2],
  ['rectab','abs',[['T',-.8,2.5,.9],['T',6,3.5,1.4],['T',13,4,1.5],['T',16.5,3.9,1.4]],3.7],
  ['extobl','obl',[['T',16,1.6,6.3],['T',10,2,6.4],['T',4.6,1.3,6]],3.3],
  ['intobl','obl',[['T',4.6,.6,5.8],['T',9,1.4,5.8],['T',14,2.6,4]],2.8,1],
  ['trans','abs',[['T',4.4,.2,5.6],['T',7,2.8,4],['T',8,3.4,1]],3,1],
  ['ilioc','erect',[['T',1,-3.5,3.2],['T',10,-3.9,3.6],['T',21,-4,4.4]],2.6],
  ['longis','erect',[['T',1,-3.7,1.7],['T',9,-3.6,1.9],['T',18,-4.5,1.9],['T',27,-2.8,1.1]],3],
  ['mult','erect',[['T',0,-3.7,.7],['T',6,-3.2,.7],['T',12,-3,.6]],1.6,1],
  ['qlum','erect',[['T',4.5,-1.5,4.6],['T',8,-1.6,3.5],['T',12,-1.8,2.5]],2.4,1],
  ['tmaj','lats',[['S','IA',0,-.3],['hum',.12,.4,-.9]],2.8],
  ['rhomb','traps',[['T',21.5,-4.2,.6],['S','MB',0,-.3]],3],
  ['levsc','traps',[['T',29.5,-1.2,1.4],['S','SA',0,-.3]],1.8,1],
  ['serr',null,[['S','IA',0,1,.6],['T',16,1,7.4],['T',14.5,2.6,6.4]],3.2],
  ['pecmin','pecs',[['T',18,3.5,4],['S','AC',-.6,2.2,-1.8]],2.6,1],
  ['dF','dF',[['clav',.85],['hum',.04,2,.6],['hum',.42,1,.9]],3.8],
  ['dS','dS',[['S','AC',.3,0,.5],['hum',.04,0,2.3],['hum',.42,.2,1.4]],3.8],
  ['dR','dR',[['S','SP',-.4],['hum',.04,-2,.8],['hum',.42,-.9,.9]],3.6],
  ['supra',null,[['S','SA',.3,.3,.5],['S','AC',.6,-.3,-.8],['hum',.01,.3,1.4]],2.2,1],
  ['infra',null,[['S','IA',1.5,.2,0],['S','MB',.5,.3,1.2],['hum',.04,-1.2,1.4]],3.4],
  ['tmin',null,[['S','IA',3,.2,.6],['hum',.06,-1.3,1]],1.8,1],
  ['subsc',null,[['S','MB',0,1.2,.6],['hum',.05,1,-.8]],2.6,1],
  ['biclong','biceps',[['S','AC',-1.6,1.6,-1.3],['hum',.15,1.6,0],['hum',.6,2.1,.3],['hum',.95,1.8,0],['tubA'],['tub']],3.2],
  ['bicshort','biceps',[['S','AC',-.8,2.2,-1.8],['hum',.15,1.6,-.7],['hum',.6,2.1,-.3],['hum',.95,1.8,0],['tubA'],['tub']],3],
  ['brach','biceps',[['hum',.5,1.3,0],['hum',.92,1.5,0],['fa',.1,.6,-.4]],3.2],
  ['brrad','fore',[['hum',.75,.8,1.6],['fa',.4,.6,1.3],['rad',.97]],2.6],
  ['trilat','triceps',[['hum',.2,-1.5,1.2],['hum',.7,-2.1,.3],['EW',-2.2,.7],['EW',-2.2,.3],['fa',-.04,-1.1,0]],3.6],
  ['trilong','triceps',[['S','GL',-2.5,-1.3,-.8],['hum',.3,-1.8,-.4],['hum',.75,-2.1,-.5],['EW',-2.1,.6],['fa',-.04,-1.1,0]],3.4],
  ['trimed','triceps',[['hum',.45,-1.2,-.6],['hum',.85,-1.6,-.4],['EW',-1.9,.5],['fa',-.04,-1,0]],2.6,1],
  ['flex','fore',[['hum',.97,0,-1.7],['fa',.35,.7,-.6],['fa',.82,.3,-.4]],2.8],
  ['ext','fore',[['hum',.97,0,1.7],['fa',.35,-.5,.9],['fa',.82,-.3,.6]],2.6],
  ['pronter',null,[['hum',.95,.3,-1.6],['rad',.45]],1.8,1],
  ['scm',null,[['H',-1,-1.2,2.8],['T',24.5,2.6,1.2]],2]
];
// ścięgna: [część długości przy przyczepie początkowym, przy końcowym]
const TEND={rectfem:[.08,.14],vlat:[0,.12],vmed:[0,.1],bflong:[.08,.12],bfshort:[0,.12],semit:[.08,.32],semim:[.08,.15],gastlat:[.05,.32],gastmed:[.05,.32],soleus:[0,.32],
  tibant:[0,.32],biclong:[.18,.12],bicshort:[.1,.12],brach:[0,.08],trilat:[0,.12],trilong:[.1,.12],flex:[.06,.35],ext:[.06,.35],brrad:[0,.28],gracil:[0,.25],sartor:[0,.1],tfl:[0,.45]};
const MNAME={rectfem:'Prosty uda (czworogłowy)',vlat:'Obszerny boczny (czworogłowy)',vmed:'Obszerny przyśrodkowy (czworogłowy)',vint:'Obszerny pośredni (czworogłowy)',
  bflong:'Dwugłowy uda, głowa długa',bfshort:'Dwugłowy uda, głowa krótka',semit:'Półścięgnisty',semim:'Półbłoniasty',glmed:'Pośladkowy średni',glmin:'Pośladkowy mały',
  tfl:'Napinacz powięzi szerokiej',sartor:'Krawiecki',iliops:'Biodrowo-lędźwiowy',addlong:'Przywodziciel długi',addmag:'Przywodziciel wielki',gracil:'Smukły',
  gastlat:'Brzuchaty łydki, głowa boczna',gastmed:'Brzuchaty łydki, głowa przyśrodkowa',soleus:'Płaszczkowaty',tibant:'Piszczelowy przedni',
  rectab:'Prosty brzucha',extobl:'Skośny zewnętrzny brzucha',intobl:'Skośny wewnętrzny brzucha',trans:'Poprzeczny brzucha',
  ilioc:'Prostownik grzbietu, część biodrowo-żebrowa',longis:'Prostownik grzbietu, część najdłuższa',mult:'Wielodzielny',qlum:'Czworoboczny lędźwi',
  tmaj:'Obły większy',rhomb:'Równoległoboczne',levsc:'Dźwigacz łopatki',serr:'Zębaty przedni',pecmin:'Piersiowy mniejszy',
  dF:'Naramienny, akton przedni',dS:'Naramienny, akton boczny',dR:'Naramienny, akton tylny',supra:'Nadgrzebieniowy',infra:'Podgrzebieniowy',tmin:'Obły mniejszy',subsc:'Podłopatkowy',
  biclong:'Dwugłowy ramienia, głowa długa',bicshort:'Dwugłowy ramienia, głowa krótka',brach:'Ramienny',brrad:'Ramienno-promieniowy',
  trilat:'Trójgłowy ramienia, głowa boczna',trilong:'Trójgłowy ramienia, głowa długa',trimed:'Trójgłowy ramienia, głowa przyśrodkowa',
  flex:'Zginacze nadgarstka i palców',ext:'Prostowniki nadgarstka',pronter:'Nawrotny obły',scm:'Mostkowo-obojczykowo-sutkowy'};
// mięśnie pomocnicze i stabilizujące według wzorca ruchu
const MSYN={squat:['glmed','soleus','tibant','mult','trans','qlum','addmag','intobl','vint'],squatM:['glmed','soleus','vint'],
  uni:['glmed','tfl','soleus','tibant','trans','vint'],dead:['mult','trans','qlum','addmag','rhomb','tmaj','flex','soleus','intobl','levsc'],
  hinge:['mult','trans','addmag','flex','rhomb'],glute:['trans','glmed','addmag'],addu:['gracil'],
  bench:['serr','infra','subsc','supra','pecmin','trimed','bicshort'],close:['serr','infra','subsc','trimed'],
  ohp:['serr','supra','infra','trans','mult','trimed','levsc'],lat:['supra','serr','levsc'],rear:['infra','tmin','rhomb'],
  vpull:['tmaj','rhomb','brach','brrad','infra','pecmin','flex'],hpull:['tmaj','rhomb','brach','brrad','infra','tmin','mult','trans','flex'],
  curl:['brach','brrad','flex','pronter'],ext:['trimed'],ham:['gracil','sartor','gastlat','gastmed'],core:['iliops','trans','intobl','rectfem','tfl','sartor'],
  rot:['intobl','trans','extobl'],cond:['brach','brrad','flex','tmaj','trans']};
// chwyt z nazwy ćwiczenia: [pozycja startowa, końcowa] obrotu przedramienia
function gripOf(n){
  if(/supinac/i.test(n))return [0,85];
  if(/podchwyt|Uginanie ramion z hantlami|Bayesian/i.test(n))return [85,85];
  if(/młotkow|neutraln|Landmine|Face pull|Lina|Kas row|jednorącz|goblet|bułgarsk|Split|Wykroki|skrzyn|Odwrotne|Powell|Trap Y|poziomo|na wyciągu siedząc|na maszynie|Hack|suwnic|Przywodz|podudzi|Nordic|Dead bug|Hollow|Brzuszki|Ab wheel|Wood/i.test(n))return [0,0];
  return [-85,-85];
}
// mięśnie napinane w krokach ustawienia (po treści kroku)
function stepMuscles(t){
  const m=[];t=t.toLowerCase();
  if(/łopatk/.test(t))m.push('traps');
  if(/brzuch/.test(t))m.push('abs','obl','erect');
  if(/pośladk/.test(t))m.push('glutes');
  if(/barki w dół|barki nisko|barki aktywne/.test(t))m.push('traps','lats');
  if(/wbij|napęd z nóg|pchaj|wypych/.test(t))m.push('quads','glutes');
  if(/kolana (wypchnij|na zewnątrz)|rozpychają/.test(t))m.push('glutes');
  if(/plecy proste|plecy i/.test(t))m.push('erect');
  return m;
}
const catmull=(pts,n)=>{const out=[];for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;out.push([0,1].map(c=>.5*((2*p1[c])+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t3)))}}
  out.push(pts[pts.length-1]);return out};
function bandPoly(p2,w){
  const n=p2.length, out=[], back=[];
  for(let i=0;i<n;i++){const a=p2[Math.max(0,i-1)],b=p2[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1, x=i/(n-1), ww=w*1.2*(.3+.7*Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,x))),.55))/2;
    out.push([p2[i][0]-dy/L*ww,p2[i][1]+dx/L*ww]);back.push([p2[i][0]+dy/L*ww,p2[i][1]-dx/L*ww])}
  return out.concat(back.reverse());
}

// triangulacja Delaunaya (Bowyer–Watson) dla punktów 2D; zwraca trójki indeksów
function delaunay(P){
  const n=P.length; if(n<3)return [];
  let mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;P.forEach(([x,y])=>{mnx=Math.min(mnx,x);mny=Math.min(mny,y);mxx=Math.max(mxx,x);mxy=Math.max(mxy,y)});
  const d=Math.max(mxx-mnx,mxy-mny)*20+10, cx=(mnx+mxx)/2, cy=(mny+mxy)/2;
  const pts=P.map(p=>[p[0]+(Math.random()-.5)*1e-6,p[1]+(Math.random()-.5)*1e-6]).concat([[cx-d,cy-d],[cx+d,cy-d],[cx,cy+d]]);
  const circ=(a,b,c)=>{const [ax,ay]=pts[a],[bx,by]=pts[b],[qx,qy]=pts[c],D=2*(ax*(by-qy)+bx*(qy-ay)+qx*(ay-by));
    const ux=((ax*ax+ay*ay)*(by-qy)+(bx*bx+by*by)*(qy-ay)+(qx*qx+qy*qy)*(ay-by))/D, uy=((ax*ax+ay*ay)*(qx-bx)+(bx*bx+by*by)*(ax-qx)+(qx*qx+qy*qy)*(bx-ax))/D;
    return [ux,uy,(ax-ux)**2+(ay-uy)**2]};
  let tris=[[n,n+1,n+2,circ(n,n+1,n+2)]];
  for(let i=0;i<n;i++){const [x,y]=pts[i],bad=[],keep=[];
    tris.forEach(t=>{const c=t[3];((x-c[0])**2+(y-c[1])**2<c[2])?bad.push(t):keep.push(t)});
    const edges={};bad.forEach(t=>[[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]].forEach(([a,b])=>{const k=a<b?a+','+b:b+','+a;edges[k]=(edges[k]||0)+1}));
    Object.entries(edges).forEach(([k,c])=>{if(c===1){const [a,b]=k.split(',').map(Number);keep.push([a,b,i,circ(a,b,i)])}});
    tris=keep}
  return tris.filter(t=>t[0]<n&&t[1]<n&&t[2]<n).map(t=>[t[0],t[1],t[2]]);
}
// mięśnie wachlarzowate: linia przyczepu początkowego -> linia przyczepu końcowego, włókna wygięte wokół tułowia
// [grupa, przyczep początkowy, przyczep końcowy, odwrócenie (skręt włókien), wygięcie w układzie tułowia [u,f,z]]
const FANS=[
  ['pecs',[['clav',.12],['clav',.5],['T',24,3.2,1.2],['T',21,3.8,1.1],['T',18,4.1,1.1],['T',15.5,3.9,1.8]],[['hum',.12,1.1,.4],['hum',.25,1.1,.2]],1,[0,1.4,.8]],
  ['lats',[['T',5,-1.6,6],['T',4.5,-3.5,2],['T',8,-3.9,1.2],['T',12,-4.2,1],['T',16,-4.4,1],['T',18.5,-4.3,1.2]],[['hum',.1,.9,-.6],['hum',.19,.9,-.6]],0,[0,-1.6,2.6]],
  ['traps',[['T',32,-1.2,.3],['T',29,-1.9,.4],['T',25.5,-3.4,.4],['T',21,-4.4,.4],['T',17,-4.4,.4],['T',12,-4.3,.4]],[['clav',.78],['S','AC',0,-.2],['S','SP',0,-.3],['S','SR',0,-.4]],0,[0,-.8,.3]],
  ['glutes',[['T',5.6,-3.2,4.6],['T',4,-3.8,2],['T',1,-3.9,1],['T',-2,-3.1,.8]],[['fem',.1,-1,2.4],['fem',.26,-1.5,1.4]],0,[0,-2.6,1.4]]
];
const polyAt=(pts,t)=>{const seg=[];let L=0;for(let i=1;i<pts.length;i++){const l=len3(sub3(pts[i],pts[i-1]));seg.push(l);L+=l}
  let x=t*L;for(let i=0;i<seg.length;i++){if(x<=seg[i]||i===seg.length-1)return v3(pts[i],sub3(pts[i+1],pts[i]),seg[i]?Math.min(1,x/seg[i]):0);x-=seg[i]}return pts[pts.length-1]};
// siatka włókien jednej pozycji: NF włókien × NT punktów
function fanMesh(F,X,fan,NF=7,NT=6){
  const [,org,ins,rev,bul]=fan, O=org.map(sp=>anatPt(F,X,sp)), I=ins.map(sp=>anatPt(F,X,sp));
  const s=F.side[X].s, bv=v3(v3(F.u.map(v=>v*bul[0]),F.f,bul[1]),F.zt,bul[2]*s);
  const grid=[], lens=[];
  for(let i=0;i<NF;i++){const q=i/(NF-1), a=polyAt(O,q), b=polyAt(I,rev?1-q:q), m=v3(mid3(a,b),bv), row=[];let L=0,prev=null;
    for(let j=0;j<NT;j++){const t=j/(NT-1), p=v3(v3(a.map(v=>v*(1-t)*(1-t)),m,2*t*(1-t)),b,t*t);row.push(p);if(prev)L+=len3(sub3(p,prev));prev=p}
    grid.push(row);lens.push(L)}
  return {grid,lens};
}
// ciało anatomiczne w jednym widoku
function anatBody(c){
  const {V,PA,PB,TL,frame,vw,p,s,grow,a,KT,KS,lerp,pick,name,smp}=c, PA0=c.PA0||PA, PB0=c.PB0||PB, stl=smp?false:!!frame, cache=smp?smp.cache:{};
  const gr=gripOf(name), hang=/^(dead|hinge|squat|glute)$/.test(patOf(name)||''), r1x=r1;
  // geometria z bieżącej klatki 3D; rodzaj pracy mięśni z pozycji startowej i końcowej
  const FA=smp?anatFrames(PA,a.sup,gr[0]+(gr[1]-gr[0])*smp.f,hang):anatFrames(PA,a.sup,gr[0],hang), FB=smp?FA:anatFrames(PB,a.sup,gr[1],hang);
  const FA0=cache.FA0||(cache.FA0=anatFrames(PA0,a.sup,gr[0],hang)), FB0=cache.FB0||(cache.FB0=anatFrames(PB0,a.sup,gr[1],hang));
  const syn=new Set(MSYN[patOf(name)]||[]);
  const str=q=>q.map(x=>r1x(x[0])+','+r1x(x[1])).join(' ');
  const anim=(attr,va,vb,isStr)=>frame?'':`<animate attributeName="${attr}" values="${TL.nodes.map(n=>isStr?str(va.map((q,i)=>lerp(q,vb[i],n[1]))):r1x(va+(vb-va)*n[1])).join(';')}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${r1x(TL.T)}s" repeatCount="indefinite"/>`;
  const items=[];
  const sides=['L','R'];
  // kości: łańcuchy łączone w ścieżki wg strony i grubości (mniej elementów do animacji)
  const boneCol='var(--bone)', BG={};
  const addB=(key,w,far,pa,pb)=>{const g=BG[key+'|'+w+'|'+far]=BG[key+'|'+w+'|'+far]||{w,far,a:[],b:[],d:0,n:0};g.a.push(pa);g.b.push(pb);pa.forEach(q=>{g.d+=q[2];g.n++;grow(q,w/2+.5)});pb.forEach(q=>grow(q,w/2+.5))};
  BONES.forEach(([k,pts,w,sided,tg])=>{
    (sided?sides:['L']).forEach(X=>{
      const far=vw==='side'&&X==='R'&&sided?1:0, key=(tg==='tend'?'t':'')+(sided?X:'ax');
      if(tg==='foot'){const S=[FA,FB].map(F=>{const q=F.side[X];return [q.heel,v3(v3(q.an,q.fd,1),q.up,-.5),q.ball,q.to].map(V)});addB(key,2.2,far,S[0],S[1]);return}
      const pa=pts.map(sp=>V(anatPt(FA,X,sp))), pb=pts.map(sp=>V(anatPt(FB,X,sp)));
      if(k==='C'){addB(key,w*2,far,[pa[0],pa[0]],[pb[0],pb[0]]);return}
      const ws=Array.isArray(w)?w:pts.map(()=>w);
      for(let i=0;i<pa.length-1;i++)addB(key,Math.round((ws[i]+ws[i+1])/2*5)/5,far,[pa[i],pa[i+1]],[pb[i],pb[i+1]]);
    });
  });
  [5.5,8,10.5,13,15,17,19,21,23,25,27,29,30.5].forEach(uu=>{const qa=V(FA.T(uu,spineF(uu),0)),qb=V(FB.T(uu,spineF(uu),0));addB('ax',uu>26?1.9:2.5,0,[qa,qa],[qb,qb])});
  [[23,2.8,5],[21,3.4,6],[19,3.7,6.6],[17,3.8,6.8],[15,3.7,6.6],[13,3.3,6]].forEach(([uu,df,dz])=>{
    const ring=F=>Array.from({length:13},(_,i)=>{const th=i/12*2*Math.PI;return V(F.T(uu-.9*(1+Math.cos(th)),-.6+df*Math.cos(th),dz*Math.sin(th)))});
    addB('rib',.9,0,ring(FA),ring(FB))});
  {const ja=[V(FA.T(30.5,1.6,0)),V(FA.T(29.8,3.4,0)),V(FA.T(31.5,4.3,0))],jb=[V(FB.T(30.5,1.6,0)),V(FB.T(29.8,3.4,0)),V(FB.T(31.5,4.3,0))];addB('ax',1.6,0,ja,jb);
    const qa=V(FA.J.hd),qb=V(FB.J.hd);addB('ax',9.6,0,[qa,qa],[qb,qb])}
  const polyD=q=>q.map(l=>'M'+l.map(p=>r1x(p[0])+' '+r1x(p[1])).join('L')).join('');
  Object.entries(BG).forEach(([gk,g])=>items.push({d:g.d/g.n-.3+(gk[0]==='t'?.6:0),html:`<path d="${polyD(pick(g.a,g.b))}" fill="none" stroke="${gk[0]==='t'?'var(--tendon)':boneCol}" stroke-width="${g.w}" stroke-linecap="round" stroke-linejoin="round"${g.far?' opacity=".4"':''}>${frame?'':`<animate attributeName="d" values="${TL.nodes.map(n=>polyD(g.a.map((l,i)=>l.map((p,k)=>lerp(p,g.b[i][k],n[1]))))).join(';')}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${r1x(TL.T)}s" repeatCount="indefinite"/>`}</path>`}));
  // mięśnie: kolor według rodzaju pracy w danej fazie
  const tag={};(a.su||[]).forEach(([t],i)=>stepMuscles(t).forEach(m=>{if(tag[m]==null)tag[m]=i}));
  const work=(m,id)=>p.includes(m)?1:s.includes(m)?2:syn.has(id)?3:0;
  const cv=k=>`mus m-${k}`;
  const stOf=dl=>Math.abs(dl)<.03?'iso':dl<0?'con':'ecc', inv=x=>x==='iso'?'iso':x==='con'?'ecc':'con';
  const colAnim=(m,st1,id)=>{const wk=work(m,id),st2=inv(st1),seq=[[0,'rest']];
    if(tag[m]!=null)seq.push([TL.steps[tag[m]][0],'iso']);
    if(wk){TL.p1.forEach(([s1,e1])=>seq.push([s1,st1],[e1,'iso']));TL.p2.forEach(([s2,e2])=>seq.push([s2,st2],[e2,'iso']))}
    else if(tag[m]!=null)seq.push([TL.setEnd,'rest']);
    const ks=[],vs=[];seq.sort((x,y)=>x[0]-y[0]).forEach(([t,k])=>{const kt=r1x(t/TL.T*1000)/1000;if(ks.length&&ks[ks.length-1]===kt){vs[vs.length-1]=cv(k)}else{ks.push(kt);vs.push(cv(k))}});
    return {cls:stl?cv(wk?st1:'rest'):cv('rest'),an:stl?'':`<animate attributeName="class" values="${vs.join(';')}" keyTimes="${ks.join(';')}" calcMode="discrete" dur="${r1x(TL.T)}s" repeatCount="indefinite"/>`,op:wk===1?.92:.75}};
  const skA=[],skB=[];
  // strona mięśnia odwrócona od oglądającego jest prawie przezroczysta (np. plecy w widoku z przodu)
  const VD={side:[0,0,1],front:[1,0,0],top:[0,1,0]}[vw], J=PA0;
  const axes=[[J.hp,J.sh],...['L','R'].flatMap(X=>[[J['hp'+X],J['kn'+X]],[J['kn'+X],J['an'+X]],[J['sh'+X],J['el'+X]],[J['el'+X],J['wr'+X]]])];
  const facing=pts=>{const c=pts.reduce((t,q)=>v3(t,q,1/pts.length),[0,0,0]);let best=1e9,out=[0,0,0];
    axes.forEach(([P,Q])=>{const d=sub3(Q,P),L2=dot3(d,d)||1,t=Math.max(0,Math.min(1,dot3(sub3(c,P),d)/L2)),cp=v3(P,d,t),o=sub3(c,cp),l=len3(o);if(l<best){best=l;out=o}});
    return dot3(nrm3(out),VD)};
  const ghost=f=>f<-.3?' opacity=".16"':'';
  MUSC.forEach(([id,m,pts,w,deep])=>sides.forEach(X=>{
    if(deep)return;
    const farS=vw==='side'&&X==='R';
    const A3=pts.map(sp=>anatPt(FA,X,sp)), B3=pts.map(sp=>anatPt(FB,X,sp)), A0=pts.map(sp=>anatPt(FA0,X,sp)), B0=pts.map(sp=>anatPt(FB0,X,sp));
    const len=q=>q.slice(1).reduce((t,x,i)=>t+len3(sub3(x,q[i])),0), L0=len(A0), LA=len(A3), LB=len(B3), LA0=L0, LB0=len(B0);
    const ca=catmull(A3.map(V),3), cb=catmull(B3.map(V),3);
    // ścięgno (nie rozciąga się) na końcach, brzusiec między nimi; stała objętość: krótszy brzusiec jest grubszy
    const td=TEND[id]||[0,0], nC=ca.length, i0=Math.round(td[0]*(nC-1)), i1=nC-1-Math.round(td[1]*(nC-1));
    const tendLine=(qa,qb)=>{const sa=qa.map(q=>r1x(q[0])+','+r1x(q[1])).join(' ');return `<polyline points="${str(pick(qa,qb))}" fill="none" stroke="var(--tendon)" stroke-width=".9" stroke-linecap="round"${farS?' opacity=".5"':''}>${anim('points',qa,qb,1)}</polyline>`};
    if(i0>0)items.push({d:ca.reduce((t,q)=>t+q[2],0)/ca.length+.45,html:tendLine(ca.slice(0,i0+1),cb.slice(0,i0+1))});
    if(i1<nC-1)items.push({d:ca.reduce((t,q)=>t+q[2],0)/ca.length+.45,html:tendLine(ca.slice(i1),cb.slice(i1))});
    const pa=bandPoly(ca.slice(i0,i1+1),w*Math.sqrt(L0/LA)), pb=bandPoly(cb.slice(i0,i1+1),w*Math.sqrt(L0/LB));
    pa.forEach(q=>grow(q,.5));pb.forEach(q=>grow(q,.5));skA.push(...pa);skB.push(...pb);
    const cIso=/^(supra|infra|tmin|subsc)$/.test(id)&&!/^(rear|lat)$/.test(patOf(name)||'');
    const C=colAnim(m,cIso?'iso':stOf((LB0-LA0)/LA0),id), gh=farS?' opacity=".5"':ghost(facing(A0));
    items.push({d:ca.reduce((t,q)=>t+q[2],0)/ca.length+.4,html:`<polygon${gh} class="${C.cls}" points="${str(pick(pa,pb))}" fill-opacity="${C.op}" stroke="var(--m-edge)" stroke-width=".35" stroke-linejoin="round">${anim('points',pa,pb,1)}${C.an}</polygon>`});
  }));
  // wachlarze: każde włókno ma własny rodzaj skurczu; czworokąty między włóknami łączone w ścieżki wg stanu
  const pathD=q=>q.map(t=>'M'+t.map(p=>r1x(p[0])+' '+r1x(p[1])).join('L')+'Z').join('');
  const animD=(qa,qb)=>frame?'':`<animate attributeName="d" values="${TL.nodes.map(n=>pathD(qa.map((t,i)=>t.map((p,k)=>lerp(p,qb[i][k],n[1]))))).join(';')}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${r1x(TL.T)}s" repeatCount="indefinite"/>`;
  FANS.forEach(fan=>sides.forEach(X=>{
    const farS=vw==='side'&&X==='R';
    const m=fan[0], MA=fanMesh(FA,X,fan), MB=fanMesh(FB,X,fan), NF=MA.grid.length, NT=MA.grid[0].length;
    const M0=fanMesh(FA0,X,fan), M1=fanMesh(FB0,X,fan), gA=MA.grid.map(r=>r.map(V)), gB=MB.grid.map(r=>r.map(V)), st=M0.lens.map((L,i)=>stOf((M1.lens[i]-L)/L));
    const groups={}; let dep=0;
    for(let i=0;i<NF-1;i++){const k=st[i]===st[i+1]?st[i]:(st[i]==='iso'?st[i+1]:st[i]);
      for(let j=0;j<NT-1;j++){const qa=[gA[i][j],gA[i][j+1],gA[i+1][j+1],gA[i+1][j]],qb=[gB[i][j],gB[i][j+1],gB[i+1][j+1],gB[i+1][j]];
        (groups[k]=groups[k]||{a:[],b:[]}).a.push(qa);groups[k].b.push(qb);qa.forEach(q=>{grow(q,.5);dep+=q[2]});qb.forEach(q=>grow(q,.5))}}
    dep=dep/((NF-1)*(NT-1)*4)+.5;
    const gh=farS?' opacity=".5"':ghost(facing(M0.grid.flat()));
    gA.forEach(r=>skA.push(...r));gB.forEach(r=>skB.push(...r));
    Object.entries(groups).forEach(([k,g])=>{const C=colAnim(m,k,m);
      items.push({d:dep,html:`<path${gh} class="${C.cls}" d="${pathD(pick(g.a,g.b))}" fill-opacity="${C.op}" stroke="${'var(--m-edge)'}" stroke-width=".12">${animD(g.a,g.b)}${C.an}</path>`})});
    // włókna
    const fa=gA.map(r=>r), fb=gB.map(r=>r), fd=q=>q.map(r=>'M'+r.map(p=>r1x(p[0])+' '+r1x(p[1])).join('L')).join('');
    items.push({d:dep+.01,html:`<path${gh} d="${fd(pick(fa,fb))}" fill="none" stroke="var(--m-edge)" stroke-width=".3">${frame?'':`<animate attributeName="d" values="${TL.nodes.map(n=>fd(fa.map((r,i)=>r.map((p,k)=>lerp(p,fb[i][k],n[1]))))).join(';')}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${r1x(TL.T)}s" repeatCount="indefinite"/>`}</path>`});
  }));
  // skóra: triangulacja Delaunaya punktów mięśni i kości, bez długich trójkątów (kształt alfa)
  items.forEach(()=>{});
  const BP=[];BONES.forEach(([k,pts,w,sided,tg])=>{if(tg==='foot')return;(sided?sides:['L']).forEach(X=>pts.forEach(sp=>BP.push([X,sp])))});
  BP.forEach(([X,sp])=>{skA.push(V(anatPt(FA,X,sp)));skB.push(V(anatPt(FB,X,sp)))});
  sides.forEach(X=>{[FA,FB].forEach((F,i)=>{const S=F.side[X];(i?skB:skA).push(V(S.heel),V(S.to),V(S.wr))})});
  for(let i=0;i<12;i++){const th=i/12*2*Math.PI;[FA,FB].forEach((F,k)=>{const c=V(F.J.hd);(k?skB:skA).push([c[0]+5.6*Math.cos(th),c[1]+5.6*Math.sin(th),c[2]])})}
  // rzadziej: co drugi punkt z gęstych obrysów
  const idx=skA.map((_,i)=>i).filter(i=>i%2===0);
  const PA2=idx.map(i=>skA[i]), PB2=idx.map(i=>skB[i]);
  let loops=cache.loops;
  if(!loops){
  const tri=delaunay(PA2.map(q=>[q[0],q[1]])), ALPHA=4.3;
  const ok=(P,t,lim)=>[[0,1],[1,2],[2,0]].every(([x,y])=>Math.hypot(P[t[x]][0]-P[t[y]][0],P[t[x]][1]-P[t[y]][1])<lim);
  const keep=tri.filter(t=>ok(PA2,t,ALPHA)&&ok(PB2,t,ALPHA*1.9));
  loops=[];
  if(keep.length){
    // brzeg kształtu alfa: krawędzie należące do jednego trójkąta, połączone w pętle
    const ec={};keep.forEach(t=>[[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]].forEach(([x,y])=>{const k=x<y?x+','+y:y+','+x;ec[k]=(ec[k]||0)+1}));
    const nb={};Object.entries(ec).forEach(([k,c])=>{if(c!==1)return;const [x,y]=k.split(',').map(Number);(nb[x]=nb[x]||[]).push(y);(nb[y]=nb[y]||[]).push(x)});
    const used=new Set();
    Object.keys(nb).map(Number).forEach(st=>{if(used.has(st))return;const loop=[st];used.add(st);let prev=-1,cur=st;
      for(let g=0;g<5000;g++){const nx=(nb[cur]||[]).find(v=>v!==prev&&!used.has(v));if(nx==null)break;loop.push(nx);used.add(nx);prev=cur;cur=nx}
      if(loop.length>2)loops.push(loop)});
  }
  cache.loops=loops;
  }
  if(loops.length){
    const la=loops.map(l=>l.map(i=>PA2[i])), lb=loops.map(l=>l.map(i=>PB2[i]));
    items.push({d:-1e9,html:`<path d="${pathD(pick(la,lb))}" fill="var(--skin)" fill-rule="evenodd" stroke="var(--skin)" stroke-width="1.6" stroke-linejoin="round" opacity=".6">${animD(la,lb)}</path>`})}
  // kolejność rysowania z pozycji startowej — taka sama w każdej klatce
  if(!cache.perm)cache.perm=items.map((it,i)=>[it.d,i]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
  return cache.perm.map(i=>items[i].html).join('');
}
// tabela pracy mięśni: zmiana długości w każdej fazie (lewa strona ciała)
const FANSUB={pecs:[['Piersiowy większy, część obojczykowa',0,1],['Piersiowy większy, część mostkowa',2,6]],lats:[['Najszerszy grzbietu, włókna dolne',0,3],['Najszerszy grzbietu, włókna górne',4,6]],
  traps:[['Czworoboczny, część górna',0,1],['Czworoboczny, część środkowa',2,3],['Czworoboczny, część dolna',4,6]],glutes:[['Pośladkowy wielki, włókna górne',0,2],['Pośladkowy wielki, włókna dolne',3,6]]};
function anatTable(name,key){
  const a=ANIM[key], g=GX(name); if(!a||!g)return '';
  const [p,s]=g, [PA,PB]=animPoses(key), gr=gripOf(name), hang=/^(dead|hinge|squat|glute)$/.test(patOf(name)||''), FA=anatFrames(PA,a.sup,gr[0],hang), FB=anatFrames(PB,a.sup,gr[1],hang);
  const syn=new Set(MSYN[patOf(name)]||[]), work=(m,id)=>p.includes(m)?1:s.includes(m)?2:syn.has(id)?3:0, cuffIso=id=>/^(supra|infra|tmin|subsc)$/.test(id)&&!/^(rear|lat)$/.test(patOf(name)||'');
  const len=q=>q.slice(1).reduce((t,x,i)=>t+len3(sub3(x,q[i])),0);
  const rows=[];
  MUSC.forEach(([id,m,pts,w,deep])=>{const wk=work(m,id);if(!wk)return;
    const LA=len(pts.map(sp=>anatPt(FA,'L',sp))), LB=len(pts.map(sp=>anatPt(FB,'L',sp)));rows.push({n:MNAME[id],wk,dl:cuffIso(id)?0:(LB-LA)/LA,deep})});
  FANS.forEach(fan=>{const m=fan[0],wk=work(m,m);if(!wk)return;const A=fanMesh(FA,'L',fan),B=fanMesh(FB,'L',fan);
    FANSUB[m].forEach(([n,i0,i1])=>{let la=0,lb=0;for(let i=i0;i<=i1;i++){la+=A.lens[i];lb+=B.lens[i]}rows.push({n,wk,dl:(lb-la)/la})})});
  if(!rows.length)return '';
  rows.sort((x,y)=>x.wk-y.wk||Math.abs(y.dl)-Math.abs(x.dl));
  const lab=i=>((a.mv&&a.mv[i]&&a.mv[i][0])||(i?'Powrót':'Ruch')).replace(/:$/,'');
  const ph=(dl)=>{const v=Math.round(Math.abs(dl)*100);return Math.abs(dl)<.03?['iso','stała długość']:dl<0?['con',`skraca się o ${v}%`]:['ecc',`wydłuża się o ${v}%`]};
  const role=r=>r.wk===1?'główny':r.wk===2?'pomocniczy':Math.abs(r.dl)<.03?'stabilizuje':'pomaga';
  const tr=r=>{const [k1,t1]=ph(r.dl),[k2,t2]=ph(-r.dl);return `<tr><td><b>${esc(r.n)}</b>${r.deep?' <span class="meta">(głęboki)</span>':''}<br><span class="meta">${role(r)}</span></td><td><i class="sw m-${k1}"></i>${t1}</td><td><i class="sw m-${k2}"></i>${t2}</td></tr>`};
  const head=`<tr><th>Mięsień</th><th>${esc(lab(0))}</th><th>${esc(lab(1))}</th></tr>`;
  const top=rows.slice(0,8), rest=rows.slice(8);
  return `<p class="mvh">Praca mięśni</p><table class="mtab">${head}${top.map(tr).join('')}</table>${rest.length?`<details class="mtabmore"><summary>Pozostałe mięśnie (${rest.length})</summary><table class="mtab">${head}${rest.map(tr).join('')}</table></details>`:''}<p class="meta">Stała długość przy obciążeniu oznacza pracę izometryczną (stabilizację). Mięśnie głębokie są liczone, ale nie rysowane.</p>`;
}

// ---------- bryły ciała do kolizji: te same mięśnie i kości, które są rysowane (kapsuły o zmiennym promieniu) ----------
function capLab(sp,X){const k=sp[0];
  if(k==='T'){const u=sp[1];return u<5?'pel':u<12?'lum':u<=25.5?'tho':'neck'}
  if(k==='H')return 'head';
  if(k==='S'||k==='clav')return 'gird'+X;
  if(k==='hum')return (sp[1]<.5?'humP':'humD')+X;
  if(k==='fa'||k==='rad'||k==='tub'||k==='tubA')return 'fa'+X;
  if(k==='hand')return 'hand'+X;
  if(k==='fem')return (sp[1]<.5?'femP':'femD')+X;
  if(k==='tib')return 'tib'+X;
  if(k==='heel'||k==='ball'||k==='ft')return 'foot'+X;
  if(k==='KW')return 'knee'+X; if(k==='EW')return 'elb'+X; if(k==='HW')return 'hip'+X;
  return '?'}
function bodyCaps(J,sup,pro=0){
  const F=anatFrames(J,sup,pro,0), G=[];
  const chain=(id,pts,rs,X,kind)=>{const P=pts.map(sp=>anatPt(F,X,sp)),L=pts.map(sp=>capLab(sp,X));
    for(let i=0;i<P.length-1;i++)G.push({id,kind,p:P[i],q:P[i+1],r0:rs[i],r1:rs[i+1],L:[L[i],L[i+1]],side:X})};
  MUSC.forEach(([id,m,pts,w,deep])=>{if(deep)return;['L','R'].forEach(X=>chain(id,pts,pts.map((_,i)=>i===0||i===pts.length-1?w/5:w/2),X,'m'))});
  BONES.forEach(([k,pts,w,sided,tg])=>{if(tg==='foot'||tg==='tend'||k==='C')return;(sided?['L','R']:['L']).forEach(X=>chain('kość',pts,pts.map((_,i)=>(Array.isArray(w)?w[i]:w)/2),X,'b'))});
  ['L','R'].forEach(X=>{const q=F.side[X],P=[q.heel,v3(v3(q.an,q.fd,1),q.up,-.5),q.ball,q.to];
    for(let i=0;i<3;i++)G.push({id:'stopa',kind:'b',p:P[i],q:P[i+1],r0:1.1,r1:1.1,L:['foot'+X,'foot'+X],side:X});
    const h=q.hand;G.push({id:'dłoń',kind:'b',p:h[0],q:h[1],r0:1.1,r1:1.1,L:['hand'+X,'hand'+X],side:X},{id:'dłoń',kind:'b',p:h[1],q:h[2],r0:.9,r1:.9,L:['hand'+X,'hand'+X],side:X})});
  for(let u=0;u<24;u+=4)G.push({id:'tułów',kind:'c',p:F.T(u,-.3,0),q:F.T(u+4,-.3,0),r0:u<12?4.3:4.8,r1:u<12?4.5:5,L:[capLab(['T',u]),capLab(['T',u+4])]});
  [-1,1].forEach(s=>G.push({id:'żebra',kind:'c',p:F.T(13,-.4,5*s),q:F.T(22,-.4,5*s),r0:2.6,r1:2.6,L:['tho','tho']}));
  G.push({id:'głowa',kind:'b',p:J.hd,q:J.hd,r0:4.8,r1:4.8,L:['head','head']});
  return {G,F}}

let swapOpen=null;
// wskazówki trenera: własne (S.cues) mają pierwszeństwo przed wskazówkami z pliku planu
let cueOpen=null;
const cueOf=n=>((S.cues||{})[n]??PLANCUES[n]??'').trim();
function cueBox(name){
  if(cueOpen===name)return `<div class="cuebox"><textarea data-cue="${esc(name)}" placeholder="Np. łokcie wysoko, sztanga blisko szyi, pełny wyprost na górze" aria-label="Wskazówki trenera">${esc(cueOf(name))}</textarea><button class="link" data-cueclose="1">Gotowe</button></div>`;
  const c=cueOf(name);
  return c?`<p class="cue"><b>Wskazówki:</b> ${esc(c).replace(/\n/g,'<br>')} <button class="link" data-cueopen="${esc(name)}">Edytuj</button></p>`
          :`<p class="cueadd"><button class="link" data-cueopen="${esc(name)}">Dodaj wskazówki trenera</button></p>`;
}
// dokończenie serii po przerwie lub zmiana ciężaru w serii
function partRows(ei,si,r,bw){
  return (r.parts||[]).map((p,pi)=>`<div class="part${bw?' bw':''}" data-ex="${esc(ei)}" data-set="${si}" data-part="${pi}">
    <span class="arrow">↳ po przerwie</span>
    ${bw?'':`<label class="field"><input inputmode="decimal" data-k="w" value="${p.w??''}" placeholder="${r.w||'kg'}" aria-label="Ciężar po przerwie"><span>kg</span></label><span class="x">×</span>`}
    <label class="field"><input inputmode="numeric" data-k="r" value="${p.r??''}" placeholder="0" aria-label="Powtórzenia po przerwie"><span>pow</span></label>
    <button class="ok rm" data-rmpart="${esc(ei)}|${si}|${pi}" aria-label="Usuń">✕</button></div>`).join('');
}
const fmtSet=x=>(x.top?'T ':'')+(x.w?fmt(x.w)+'×':'')+(x.r??'–')+(x.parts||[]).map(p=>' + '+(p.w?fmt(p.w)+'×':'')+p.r).join('')+(x.rir!=null?` (RIR ${x.rir>=3?'3+':x.rir})`:'');
