// ---------- animacje ruchu (model 3D: ustawienie krok po kroku, potem ruch; dwa widoki) ----------
// Świat: X do przodu (osoba patrzy w +X), Y w górę (podłoga Y=0), Z w bok (+Z = lewa strona, bliższa w widoku z boku).
// Kąt w płaszczyźnie strzałkowej: 0 = w górę, 90 = do przodu, 180 = w dół. Odwiedzenie (…b) w stopniach na zewnątrz.
const SEGL={t:25,h:8,ua:17,fa:14,th:23,sh:23,ft:9,sw:9};
const d2r=Math.PI/180;
const dir3=(a,b,s)=>[Math.sin(a*d2r)*Math.cos(b*d2r),Math.cos(a*d2r)*Math.cos(b*d2r),s*Math.sin(b*d2r)];
const v3=(p,q,k=1)=>[p[0]+q[0]*k,p[1]+q[1]*k,p[2]+(q[2]||0)*k];
const sub3=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const dot3=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const len3=p=>Math.sqrt(dot3(p,p));
const mid3=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];
// dwa odcinki do punktu docelowego; pole = w którą stronę idzie łokieć/kolano
function ik(S,T,a,b,pole){
  const d=sub3(T,S); let L=len3(d)||1e-6; const u=[d[0]/L,d[1]/L,d[2]/L];
  L=Math.min(Math.max(L,Math.abs(a-b)+.01),a+b-.01);
  const x=(a*a-b*b+L*L)/(2*L), h=Math.sqrt(Math.max(0,a*a-x*x));
  let p=v3(pole,u,-dot3(pole,u)); const pl=len3(p); p=pl<1e-6?[0,-1,0]:[p[0]/pl,p[1]/pl,p[2]/pl];
  const E=v3(v3(S,u,x),p,h); return [E,v3(S,u,L)];
}
const STAND={t:0,ua:180,fa:180,th:180,sh:180,ft:90,uab:8,fab:0,thb:4,shb:1,ftb:15};
const AN=o=>Object.assign({},STAND,o);
const SIDES=[['L',1,''],['R',-1,'2']];
function pose3(P,a){
  // kręgosłup w odcinkach: miednica (5), lędźwie (7), piersiowy (13), szyja z głową (8)
  // pt = pochylenie miednicy (+ do przodu), lf / tf = zgięcie lędźwi / odcinka piersiowego (+ do przodu, - łuk), nf = zgięcie szyi
  const ap=P.t+(P.pt||0), al=ap+(P.lf||0), atd=al+(P.tf||0), an_=atd+(P.nf||0);
  const J={hp:[0,0,0],hpL:[0,0,5],hpR:[0,0,-5]};
  J.s1=v3(J.hp,dir3(ap,0,1),5); J.s2=v3(J.s1,dir3(al,0,1),7); J.sh=v3(J.s2,dir3(atd,0,1),13);
  // łopatki ściągnięte i opuszczone (scR 0–1): stawy ramienne cofają się, opadają i zbliżają do kręgosłupa
  const scR=P.scR||0, fdir=dir3(atd+90,0,1).map(v=>v*(a.sup?-1:1)), udir=dir3(atd,0,1);
  J.shL=v3(v3(v3(J.sh,[0,0,SEGL.sw-.9*scR]),fdir,-1.1*scR),udir,-.6*scR); J.shR=v3(v3(v3(J.sh,[0,0,-SEGL.sw+.9*scR]),fdir,-1.1*scR),udir,-.6*scR); J.hd=v3(J.sh,dir3(an_,0,1),SEGL.h);
  const g=(n,k)=>P[n+k]??P[n];
  SIDES.forEach(([X,s,k])=>{
    J['el'+X]=v3(J['sh'+X],dir3(g('ua',k),g('uab',k),s),SEGL.ua); J['wr'+X]=v3(J['el'+X],dir3(g('fa',k),g('fab',k),s),SEGL.fa);
    J['kn'+X]=v3(J['hp'+X],dir3(g('th',k),g('thb',k),s),SEGL.th); J['an'+X]=v3(J['kn'+X],dir3(g('sh',k),g('shb',k),s),SEGL.sh);
    J['to'+X]=v3(J['an'+X],dir3(g('ft',k),g('ftb',k),s),SEGL.ft);
  });
  const mids=()=>{['el','wr','kn','an','to'].forEach(k=>J[k]=mid3(J[k+'L'],J[k+'R']));J.tm=mid3(J.hp,J.sh)};
  mids();
  // skręt tułowia (yaw, stopnie; + = lewy bark do przodu): obręcz barkowa, ręce i głowa obracają się wokół kręgosłupa
  if(P.yaw){const ax=nrm3(sub3(J.sh,J.s1)),r=-P.yaw*d2r;['sh','shL','shR','elL','elR','wrL','wrR','hd'].forEach(k=>{J[k]=v3(J.s1,rotAx(sub3(J[k],J.s1),ax,r))});mids()}
  if(P.roll){const r=P.roll*d2r,c=Math.cos(r),sn=Math.sin(r);Object.keys(J).forEach(k=>{const [x,y,z]=J[k];J[k]=[x,y*c-z*sn,y*sn+z*c]})}
  const at0=P.at||a.an[1], lf=a._lift||[0,0], at=[at0[0]+lf[0],at0[1]+lf[1],at0[2]||0], o=sub3(at,J[a.an[0]]); Object.keys(J).forEach(k=>J[k]=v3(J[k],o));
  [].concat(P.hold||[]).forEach(h=>{
    const base=h.abs?[h.abs[0],h.abs[1],0]:v3(J[h.j],h.o||[0,0,0]);
    SIDES.filter(x=>!h.side||h.side===x[0]).forEach(([X,s])=>{
      const so=h['o'+X]||[0,0], z=h.abs3?h.abs3[2]:s>0?(h.zL??h.w):(h.zR??-h.w);
      const T=[base[0]+so[0],base[1]+so[1],h.j&&h.rz?base[2]+z:z];
      const pole=h['pole'+X]||[h.pole[0],h.pole[1],h.pole[2]*s];
      const [E,W]=ik(J['sh'+X],T,SEGL.ua,SEGL.fa,pole); J['el'+X]=E; J['wr'+X]=W;
    });
  });
  const f=P.feet;
  if(f)SIDES.filter(x=>!f.side||f.side===x[0]).forEach(([X,s,k])=>{
    const T=f[X]||[f.abs[0],f.abs[1],s*f.w], pole=f['pole'+X]||[f.pole[0],f.pole[1],f.pole[2]*s];
    const [K,A]=ik(J['hp'+X],T,SEGL.th,SEGL.sh,pole); J['kn'+X]=K; J['an'+X]=A;
    J['to'+X]=v3(A,dir3(g('ft',k),g('ftb',k),s),SEGL.ft);
  });
  if(!P.ftAbs)autoFeet(J,P,a);
  mids();
  J.tm=mid3(J.hp,J.sh);
  J.td=nrm3(sub3(J.sh,J.hp));
  J.scR=scR; J.grip=P.grip??(a.an[0]==='wr'||(a.pr||[]).some(x=>/^wr/.test(x[1]||''))||[].concat(P.hold||[]).length?1:.3);
  return J;
}
// stopa z anatomii: palce w stronę, w którą idzie kolano (lekko na zewnątrz); na podłodze płasko, na palcach, wyprostowana albo swobodna
const rotAx=(v,k,ang)=>{const c=Math.cos(ang),s=Math.sin(ang),kv=cross3(k,v),d=dot3(k,v);return [0,1,2].map(i=>v[i]*c+kv[i]*s+k[i]*d*(1-c))};
function autoFeet(J,P,a){
  const zt=nrm3(sub3(J.hpL,J.hpR)); let fp=nrm3(cross3(nrm3(sub3(J.s1||J.sh,J.hp)),zt)); if(a.sup)fp=fp.map(v=>-v);
  const f=P.feet, anch=a.an[0];
  SIDES.forEach(([X,s,k])=>{
    const an=J['an'+X], kn=J['kn'+X], hp=J['hp'+X], us=nrm3(sub3(kn,an)), ax=nrm3(sub3(an,hp));
    const kr=perp3(sub3(kn,hp),ax), w=Math.min(1,len3(kr)/3);
    let fl=v3(fp.map(v=>v*(1-w)),len3(kr)>1e-6?nrm3(kr):fp,w); fl=perp3(fl,us); fl=len3(fl)>1e-6?nrm3(fl):fp;
    fl=rotAx(fl,us,-(P['ftb'+k]??P.ftb??12)*s*d2r);
    const floorY=f?((f[X]||f.abs||[0,0])[1]):(/^an/.test(anch)?(P.at||a.an[1])[1]:0);
    const mode=P['toe'+k]||P.toe, h=an[1]-floorY;
    let d;
    if(mode==='ball'||(!mode&&h<2.5&&h>-1)){const hz=nrm3([fl[0],0,fl[2]]), hl=Math.sqrt(Math.max(0,81-h*h));d=[hz[0]*hl/9,-h/9,hz[2]*hl/9]}
    else{const pf=(mode==='point'?70:(P['pf'+k]??P.pf??15))*d2r;d=v3(fl.map(v=>v*Math.cos(pf)),us,-Math.sin(pf))}
    J['to'+X]=v3(an,nrm3(d),SEGL.ft);
  });
}
// widoki: [x ekranu, y ekranu, głębokość (większa = bliżej oglądającego)]
const VIEWS={
  side:{l:'Z boku',p:q=>[q[0],93-q[1],q[2]]},
  front:{l:'Z przodu',p:q=>[60+q[2],93-q[1],q[0]]},
  top:{l:'Z góry',p:q=>[q[0],50-q[2],q[1]]},
  eye:{l:'Oczami ćwiczącego',p:q=>q}
};
const PARTM={torso:['pecs','lats','traps','abs','obl','erect'],delt:['dF','dS','dR'],ua:['biceps','triceps'],fa:['fore'],hip:['glutes','add'],th:['quads','hams','add'],shin:['calves'],ft:[]};
const SEG3=[];['L','R'].forEach(X=>SEG3.push(['hp'+X,'kn'+X,'th',X],['kn'+X,'an'+X,'shin',X],['an'+X,'to'+X,'ft',X],['sh'+X,'el'+X,'ua',X],['el'+X,'wr'+X,'fa',X]));
const animCache={};
function animPoses(key){
  if(animCache[key])return animCache[key];
  const a=ANIM[key]; if(!a)return null;
  if(a.lift&&!a._lp)liftPath(a);
  const sc=(a.su||[]).some(x=>/łopatk/i.test(x[0]))?1:0, mk=P=>pose3(Object.assign({scR:sc},P),a);
  if(!a._lift){a._lift=[0,0];a._lift=settleLift(a,[mk(a.A),mk(a.B),...(a.K||[]).map(x=>mk(x[1]))])}
  a._K=(a.K||[]).map(([f,P])=>[f,mk(P),P]);
  return animCache[key]=[mk(a.A),mk(a.B)];
}
const PLATE=12, BARW=46, PLZ=[35,38.5]; // talerz 45 cm średnicy, gryf 2,2 m, talerze od 66 cm od środka
// ---------- ruch pośredni w 3D: kości sztywne, obroty w stawach ----------
const SKEL=[['hp','hpL'],['hp','hpR'],['hpL','knL'],['hpR','knR'],['knL','anL'],['knR','anR'],['anL','toL'],['anR','toR'],
  ['hp','s1'],['s1','s2'],['s2','sh'],['sh','shL'],['sh','shR'],['sh','hd'],['shL','elL'],['shR','elR'],['elL','wrL'],['elR','wrR']];
const ROOTOF={an:'anL',kn:'knL',to:'toL',wr:'wrL',el:'elL'};
function slerpDir(a,b,f){
  const d=Math.max(-1,Math.min(1,dot3(a,b))), th=Math.acos(d);
  if(th<1e-4)return a;
  // przeciwne kierunki (np. przedramię z dołu do góry): obrót przez przód ciała, nie przez bok ani przez tułów
  if(Math.PI-th<1e-3){const pf=Math.abs(a[0])>.9?[0,1,0]:[1,0,0],ax=nrm3(cross3(a,pf));const r=f*th;return v3(a.map(v=>v*Math.cos(r)),cross3(ax,a),Math.sin(r))}
  const s=Math.sin(th);return v3(a.map(v=>v*Math.sin((1-f)*th)/s),b,Math.sin(f*th)/s);
}
const lerp3=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
const ipCache={};
// ---------- ustawianie się krok po kroku: pozycja wyjściowa -> kolejne części ciała ustawiają się wg kroków -> pozycja startowa ----------
const PARTSEG=[['hpL','knL','legs'],['hpR','knR','legs'],['knL','anL','legs'],['knR','anR','legs'],['anL','toL','legs'],['anR','toR','legs'],
  ['shL','elL','arms'],['shR','elR','arms'],['elL','wrL','arms'],['elR','wrR','arms'],['sh','shL','scap'],['sh','shR','scap'],
  ['hp','hpL','trunk'],['hp','hpR','trunk'],['hp','s1','trunk'],['s1','s2','trunk'],['s2','sh','trunk'],['sh','hd','trunk']];
function stepParts(t){t=t.toLowerCase();const p=new Set();
  if(/stop[ayę]|stań|rozkrok|rozstaw/.test(t))p.add('legs');
  if(/chwy|uchwyt|dłoni|\bręce\b|\bręka\b|hantl|drążek|linka|lin[ęa]\b|kółko|łokcie|na barkach|na plecach|na górze pleców|przy klatce|wałek|końc[a-z]* sztangi|koniec sztangi|sztanga na biodrach/.test(t))p.add('arms');
  if(/łopatk/.test(t))p.add('scap');
  if(/pochyl|usiądź|siedz|leżysz|leżąc|połóż|klęcz|zwis|podpór|oparte|oparta|uda pod|kolano i ręka|tułów|tyłem do|bokiem do|bokiem na|oczy pod|plecy oparte/.test(t))p.add('pos');
  return p}
// ---------- przejścia w ustawianiu bez przenikania: ręce omijają tułów i nogi, stopa przenoszona nad sprzętem ----------
function viaPen(a,J,X){
  const sd=nrm3(sub3(J.shL,J.shR)), C=[];
  ['L','R'].forEach(Y=>{C.push([J['hp'+Y],J['sh'+Y],7.2,'t'],[J['hp'+Y],J['kn'+Y],6.2,'l'+Y],[J['kn'+Y],J['an'+Y],4.4,'l'+Y])});
  C.push([J.hpL,J.hpR,8,'t'],[J.hd,J.hd,6,'t']);
  const el=J['el'+X], wr=J['wr'+X], hd=v3(wr,nrm3(sub3(wr,el)),6.5), pts=[[mid3(el,wr),3.3],[wr,3.3],[hd,2.8]];
  let best=[0,null];
  pts.forEach(([p,r])=>C.forEach(([A,B,R])=>{const d=sub3(B,A),L2=dot3(d,d),t=L2<1e-9?0:Math.max(0,Math.min(1,dot3(sub3(p,A),d)/L2)),c=v3(A,d,t),v=sub3(p,c),dl=len3(v),pen=R+r-dl;
    if(pen>best[0]){let dir=dl>1e-6?v.map(x=>x/dl):sd.map(x=>x*(X==='L'?1:-1));best=[pen,dir]}}));
  return best}
function footPen(a,J,X){let m=0;const bx=(a.st||[]).filter(e=>e[0]==='box');if(!bx.length)return 0;
  [[J['an'+X],2.5],[J['to'+X],1.8],[mid3(J['kn'+X],J['an'+X]),4.2],[J['kn'+X],4.5]].forEach(([p,r])=>bx.forEach(e=>{const [x0,x1,y0,y1,z0,z1]=e.slice(1);
    if(p[0]<x0-r||p[0]>x1+r||p[2]<z0-r||p[2]>z1+r||p[1]>y1+r||p[1]<y0-r)return;
    const pen=Math.min(y1+r-p[1],p[0]-x0+r,x1+r-p[0],p[2]-z0+r,z1+r-p[2]);m=Math.max(m,Math.min(pen,y1+r-p[1]))}));return m}
// ręczna wskazówka: [{t, w:[przód,góra,na zewnątrz] przesunięcie dłoni, f:[...] stopy, k:[...] kolana}] w układzie ciała
function viaHint(a,P,Q,H,mid){const L=[{t:0,P},...(mid?[{t:.5,P:mid}]:[]),{t:1,P:Q}];
  H.forEach(h=>{const M0=viaPath(a,L,h.t),N=Object.assign({},M0),td=nrm3(sub3(M0.sh,M0.hp)),sd=nrm3(sub3(M0.shL,M0.shR));let fw=nrm3(cross3(sd,td));if(a.sup||a.fl?fw[1]<0:dot3(fw,sub3(M0.toL,M0.anL))<0)fw=fw.map(v=>-v);
    const off=(o,X)=>v3(v3(fw.map(v=>v*o[0]),td,o[1]),sd,o[2]*(X==='L'?1:-1)); // [przód (strona klatki), w stronę głowy, na zewnątrz]
    ['L','R'].forEach(X=>{
      if(h.uw){const m=v=>nrm3([v[0],v[1],v[2]*(X==='L'?1:-1)]),u=m(h.uw),f=m(h.fw||h.uw);N['el'+X]=v3(M0['sh'+X],u,SEGL.ua);N['wr'+X]=v3(N['el'+X],f,SEGL.fa)}
      if(h.ua){const u=nrm3(off(h.ua,X)),f=nrm3(off(h.fa||h.ua,X));N['el'+X]=v3(M0['sh'+X],u,SEGL.ua);N['wr'+X]=v3(N['el'+X],f,SEGL.fa)}
      if(h.w){const T=v3(M0['wr'+X],off(h.w,X)),sh=M0['sh'+X],pole=v3(sub3(M0['el'+X],mid3(sh,M0['wr'+X])),off(h.e||[0,0,1],X),1);const [E,W]=ik(sh,T,SEGL.ua,SEGL.fa,len3(pole)>.01?pole:[0,-1,0]);N['el'+X]=E;N['wr'+X]=W}
      if(h.f&&(!h.side||h.side===X)){const fd=sub3(M0['to'+X],M0['an'+X]),T=v3(M0['an'+X],off(h.f,X)),pole=v3(sub3(M0['kn'+X],mid3(M0['hp'+X],M0['an'+X])),off(h.k||[1,0,0],X),1);
        const [K,Q2]=ik(M0['hp'+X],T,SEGL.th,SEGL.sh,len3(pole)>.01?pole:[1,0,0]);N['kn'+X]=K;N['an'+X]=Q2;N['to'+X]=v3(Q2,fd)}});
    ['el','wr','kn','an','to'].forEach(k=>N[k]=mid3(N[k+'L'],N[k+'R']));
    L.splice(L.length-1,0,{t:h.t,P:N});L.sort((x,y)=>x.t-y.t)});
  return L.slice(1,-1)}
function viaPath(a,L,t){let i=0;while(i<L.length-2&&t>L[i+1].t)i++;const A=L[i],B=L[i+1],g=(t-A.t)/((B.t-A.t)||1);return g<=1e-6?A.P:g>=1-1e-6?B.P:interpJ(A.P,B.P,g,a,0)}
function setupVia(a,P,Q,idx,mid){
  if(a.via&&a.via[idx])return viaHint(a,P,Q,a.via[idx],mid);
  const root=ROOTOF[a.an[0]]||a.an[0], ts=Array.from({length:15},(_,i)=>(i+1)/16), L=[{t:0,P},...(mid?[{t:.5,P:mid}]:[]),{t:1,P:Q}];
  const fwOf=M=>{const td=nrm3(sub3(M.sh,M.hp)), sd=nrm3(sub3(M.shL,M.shR)); let fw=nrm3(cross3(sd,td)); if(dot3(fw,sub3(M.toL,M.anL))<0)fw=fw.map(v=>-v);return [fw,sd]};
  const bA=X=>Math.max(viaPen(a,P,X)[0],viaPen(a,Q,X)[0]), bF=X=>Math.max(footPen(a,P,X),footPen(a,Q,X));
  const worst=(L,X)=>{let w=[0,null,0],f=[0,0];ts.forEach(t=>{const J=viaPath(a,L,t),r=viaPen(a,J,X);if(r[0]>w[0])w=[r[0],r[1],t];if(!(root==='an'+X||root==='anL'&&X==='L')){const fp=footPen(a,J,X);if(fp>f[0])f=[fp,t]}});return {w,f}};
  for(let it=0;it<4;it++){let any=0;
    ['L','R'].forEach(X=>{
      const {w,f}=worst(L,X), base=bA(X);
      if(w[0]>base+.4){
        const t=w[2], M0=viaPath(a,L,t), [fw,sd]=fwOf(M0), out=sd.map(v=>v*(X==='L'?1:-1)), cands=[w[1],fw,nrm3(v3(fw,[0,1,0],.6)),out,nrm3(v3(fw,out,1))];
        const mk=d=>{const N=Object.assign({},M0),T=v3(M0['wr'+X],d,w[0]-base+3), sh=M0['sh'+X], pole=v3(sub3(M0['el'+X],mid3(sh,M0['wr'+X])),d,2);
          const [E,W]=ik(sh,T,SEGL.ua,SEGL.fa,len3(pole)>.01?pole:[0,-1,0]);N['el'+X]=E;N['wr'+X]=W;N.el=mid3(N.elL,N.elR);N.wr=mid3(N.wrL,N.wrR);return N};
        let bst=null;cands.forEach(d=>{const N=mk(d),L2=L.filter(x=>Math.abs(x.t-t)>.02).concat([{t,P:N}]).sort((x,y)=>x.t-y.t),m=worst(L2,X).w[0];if(!bst||m<bst[0])bst=[m,L2]});
        if(bst[0]<w[0]-.2){L.splice(0,L.length,...bst[1]);any=1}}
      if(f[0]>bF(X)+.4){const t=f[1],M0=viaPath(a,L,t),N=Object.assign({},M0),fd=sub3(M0['to'+X],M0['an'+X]),T=v3(M0['an'+X],[0,1,0],f[0]-bF(X)+3),pole=v3(sub3(M0['kn'+X],mid3(M0['hp'+X],M0['an'+X])),[1,0,0],.5);
        const [K,Q2]=ik(M0['hp'+X],T,SEGL.th,SEGL.sh,len3(pole)>.01?pole:[1,0,0]);N['kn'+X]=K;N['an'+X]=Q2;N['to'+X]=v3(Q2,fd);['kn','an','to'].forEach(k=>N[k]=mid3(N[k+'L'],N[k+'R']));
        const L2=L.filter(x=>Math.abs(x.t-t)>.02).concat([{t,P:N}]).sort((x,y)=>x.t-y.t);if(worst(L2,X).f[0]<f[0]-.2){L.splice(0,L.length,...L2);any=1}}
    });
    if(!any)break}
  return L.length>(mid?3:2)?L.slice(1,-1):null;
}
const setupCache={};
function setupStates(key){
  if(setupCache[key])return setupCache[key];
  const a=ANIM[key], [A]=animPoses(key), su=a.su||[];
  const standing=/^an/.test(a.an[0])||(['anL','anR'].some(k=>A[k][1]<3)&&Math.max(A.hp[1],animPoses(key)[1].hp[1])>38&&a.an[0]!=='wr');
  const along=J=>{const B=Object.assign({},J);['L','R'].forEach((X,i)=>{const s=i?-1:1, d=nrm3(v3(J.td.map(v=>-v),nrm3(sub3(J.shL,J.shR)),.5*s));
    B['el'+X]=v3(J['sh'+X],d,SEGL.ua);B['wr'+X]=v3(B['el'+X],d,SEGL.fa)});return B};
  let pre, stance;
  if(a.an[0]==='wr'){pre=stance=A}
  else if(standing){
    const am=mid3(A.anL,A.anR), fy=Math.min(A.anL[1],A.anR[1]); if(a.pre&&a.pre.x!=null)am[0]=a.pre.x; if(a.pre&&a.pre.z!=null)am[2]=a.pre.z;
    const mk=(zL,zR)=>{const dz=Math.abs(zL-zR)/2-5, hy=fy+Math.sqrt(Math.max(1,46*46-dz*dz))-.6;
      return pose3(AN({t:0,uab:14,fab:4,ftb:10,at:[am[0],hy],feet:{L:[am[0],fy,am[2]+zL],R:[am[0],fy,am[2]+zR],pole:[1,0,0]}}),{an:['hp',[am[0],hy]],sup:0})};
    pre=mk(5,-5); stance=mk(A.anL[2]-am[2],A.anR[2]-am[2]);
    if(len3(sub3(A.anL,A.anR))>16&&Math.abs(A.anL[0]-A.anR[0])>8)stance=pre; // rozkrok przód–tył ustawia się razem z całą pozycją
  } else {pre=along(A);stance=A}
  pre.grip=.3;pre._free=1;pre.scR=0;
  const src={pre,st:stance,A};
  // carry0: ciężar w rękach od początku (np. hantle przy bokach, sztanga przy udach po zdjęciu ze stojaka)
  const st={legs:'pre',arms:a.carry0?'A':'pre',trunk:'pre',scap:'pre'}, states=[];
  const tw=(x,y)=>{const d=dot3(x.td,y.td);return d<.94};
  states.push(Object.assign({},st));
  su.forEach(([t])=>{const p=stepParts(t);
    if(p.has('legs')){if(standing&&st.trunk!=='A'&&stance!==pre)st.legs='st';else{st.legs='A';if(standing)st.trunk='A'}}
    if(p.has('pos')){st.trunk='A';st.legs='A'}
    if(p.has('arms')){st.arms='A';if(tw(pre,A)){st.trunk='A';st.legs='A'}}
    if(p.has('scap'))st.scap='A';
    states.push(Object.assign({},st))});
  // na końcu wszystko w pozycji startowej
  states[states.length-1]={legs:'A',arms:'A',trunk:'A',scap:'A'};
  const comp=c=>composeState(a,src,c,standing);
  const poses=states.map((c,i)=>i===states.length-1?A:comp(c));
  const SM=a._setMid||a.setMid;
  const mids=poses.map((_,i)=>SM&&SM[i]?Object.assign(pose3(Object.assign({scR:0},SM[i]),a),SM[i].hold&&a.carry0?{}:{grip:.5,_free:1,scR:0}):null);
  const vias=poses.map((_,i)=>i<poses.length-1?setupVia(a,poses[i],poses[i+1],i,mids[i]):null);
  return setupCache[key]={poses,standing,mids,vias};
}
function composeState(a,src,c,standing){
  const root=standing?'anL':(ROOTOF[a.an[0]]||a.an[0]);
  const adj={};SKEL.forEach(([x,y])=>{(adj[x]=adj[x]||[]).push(y);(adj[y]=adj[y]||[]).push(x)});
  const part=(x,y)=>{const e=PARTSEG.find(([p,q])=>(p===x&&q===y)||(p===y&&q===x));return e?e[2]:'trunk'};
  const rootSrc=src[standing?c.legs:c.trunk];
  const J={};J[root]=rootSrc[root].slice();
  const seen=new Set([root]),q=[root];
  while(q.length){const p=q.shift();(adj[p]||[]).forEach(ch=>{if(seen.has(ch))return;seen.add(ch);q.push(ch);
    const S=src[c[part(p,ch)]];J[ch]=v3(J[p],sub3(S[ch],S[p]))})}
  // dłonie chwytają ciężar w jego miejscu; stopy stają tam, gdzie każe źródło nóg
  const LS=src[c.legs];
  ['L','R'].forEach(X=>{
    if(c.arms==='A'&&!a.carry0&&(a.pr||[]).some(x=>/^wr/.test(x[1]||''))){const pole=sub3(J['el'+X],mid3(J['sh'+X],J['wr'+X]));const [E,W]=ik(J['sh'+X],src.A['wr'+X],SEGL.ua,SEGL.fa,len3(pole)>.01?pole:[0,-1,0]);J['el'+X]=E;J['wr'+X]=W}
    if(standing){const pole=sub3(J['kn'+X],mid3(J['hp'+X],J['an'+X]));const fd=sub3(J['to'+X],J['an'+X]);const [K,Q]=ik(J['hp'+X],LS['an'+X],SEGL.th,SEGL.sh,len3(pole)>.01?pole:[1,0,0]);J['kn'+X]=K;J['an'+X]=Q;J['to'+X]=v3(Q,fd)}
  });
  ['el','wr','kn','an','to'].forEach(k=>J[k]=mid3(J[k+'L'],J[k+'R']));
  J.tm=mid3(J.hp,J.sh);J.td=nrm3(sub3(J.sh,J.hp));
  J.scR=c.scap==='A'?src.A.scR:0; J.grip=c.arms==='A'?src.A.grip:.3; J._free=c.arms!=='A';
  return J;
}
// ruch przez klatki kluczowe (a.K = [[f, pozycja], ...]); między nimi obroty w stawach
function interpPose(key,f){
  const [A,B]=animPoses(key), a=ANIM[key];
  if(f<=0)return A; if(f>=1)return B;
  const ck=key+'|'+f; if(ipCache[ck])return ipCache[ck];
  const ks=[[0,A,a.A],...(a._K||[]),[1,B,a.B]];
  let i=0; while(i<ks.length-2&&f>ks[i+1][0])i++;
  const [f0,P0,O0]=ks[i],[f1,P1,O1]=ks[i+1], g=(f-f0)/(f1-f0);
  if(g<=1e-6)return P0; if(g>=1-1e-6)return P1;
  return ipCache[ck]=interpJ(P0,P1,g,Object.assign({},a,{A:O0,B:O1}),1);
}
// ---------- tor sztangi w martwym ciągu i jego odmianach: sztanga pionowo nad stopą, golenie i kolana schodzą jej z drogi ----------
// a.lift = {bx: x sztangi, y0: wysokość startu, w: rozstaw chwytu, base: stałe parametry, s0: pochylenie goleni na starcie,
//   lead: [[f, bark przed sztangą]], tB: odchylenie tułowia na górze, legB: nogi na górze, kf: klatki kluczowe, rev: ruch od góry (RDL), sh: stałe pochylenie goleni}
function liftPath(a){
  const L=a.lift, w=L.w, bx=L.bx, base=Object.assign({ftb:10},L.base||{}), sc=(a.su||[]).some(x=>/łopatk/i.test(x[0]))?1:0;
  const AR=SEGL.ua+SEGL.fa-.35+GRIPD;
  const P3=o=>pose3(Object.assign({scR:sc},base,o),a);
  const hold=(y,J)=>{const B=[bx,y,w],u=nrm3(sub3(J.shL,B)),W=v3(B,u,GRIPD);return {abs:[W[0],W[1]],w:W[2],pole:[0,0,1]}};
  const leadAt=f=>{const l=L.lead||[[0,2],[1,-1]];for(let i=1;i<l.length;i++)if(f<=l[i][0]){const [f0,d0]=l[i-1],[f1,d1]=l[i];return d0+(d1-d0)*(f-f0)/(f1-f0)}return l[l.length-1][1]};
  const res=(J,y,d)=>{const S=J.shL,W=[bx,y,w];return [S[0]-(bx+d),len3(sub3(S,W))-AR]};
  // góra: nogi lekko w tył, tułów prosto lub lekko odchylony, ręce proste do sztangi
  const hipM=a.an[0]==='hp', legB=L.legB??1.5, top=hipM?Object.assign({t:L.tB??-2},L.top||{}):{t:L.tB??-2,th:180-legB,sh:180-legB,uab:4};
  const JT=P3(top), yB=(()=>{const S=JT.shL,dx=bx-S[0],dz=w-S[2];return S[1]-Math.sqrt(Math.max(0,AR*AR-dx*dx-dz*dz))})();
  const clear=J=>{const {G}=bodyCaps(J,a.sup,0);let m=1e9;const p=[bx,J.__y,-w+2.5],q=[bx,J.__y,w-2.5];
    G.forEach(g=>{if(!g.L.some(l=>/^(tib|knee|fem|foot|pel|lum|hip)/.test(l)))return;const [d,t]=segDist(p,q,g.p,g.q);m=Math.min(m,d-(g.r0+(g.r1-g.r0)*t)-1.3)});return m};
  const tsAt=f=>{const l=L.ts||[[0,60],[1,0]];for(let i=1;i<l.length;i++)if(f<=l[i][0]){const [f0,d0]=l[i-1],[f1,d1]=l[i];return d0+(d1-d0)*(f-f0)/(f1-f0)}return l[l.length-1][1]};
  // niewiadome: kąt tułowia i uda (stopy przy sztandze) albo położenie bioder (stopy stoją, nogi z kinematyki odwrotnej)
  const O=(v,s,f)=>hipM?{t:tsAt(f),at:[v[0],v[1]]}:{t:v[0],th:v[1],sh:180+s};
  let guess=hipM?(a.an[1].slice()):[L.t0??60,L.th0??110];
  const solve=(y,s,d,f)=>{let v=guess.slice();
    for(let it=0;it<14;it++){const J=P3(O(v,s,f)),r=res(J,y,d);if(Math.abs(r[0])+Math.abs(r[1])<.02)break;
      const e=.05,r1=res(P3(O([v[0]+e,v[1]],s,f)),y,d),r2=res(P3(O([v[0],v[1]+e],s,f)),y,d);
      const a11=(r1[0]-r[0])/e,a21=(r1[1]-r[1])/e,a12=(r2[0]-r[0])/e,a22=(r2[1]-r[1])/e,det=a11*a22-a12*a21;if(Math.abs(det)<1e-9)break;
      let d1=(-r[0]*a22+r[1]*a12)/det,d2=(-a11*r[1]+a21*r[0])/det;const m=Math.max(Math.abs(d1),Math.abs(d2));if(m>8){d1*=8/m;d2*=8/m}v=[v[0]+d1,v[1]+d2]}
    guess=v;return O(v,s,f)};
  const at=y=>{const f=(y-L.y0)/(yB-L.y0);const d=leadAt(f);
    if(hipM){let o;for(let dd=0;dd<8;dd+=.5){const g0=guess.slice();o=solve(y,0,d-dd,f);const J=P3(o);J.__y=y;if(clear(J)>=0)break;guess=g0}return o}
    if(L.sh!=null){let o;for(let s=L.sh;s>=L.sh-6;s-=.5){const g0=guess.slice();o=solve(y,s,d,f);const J=P3(o);J.__y=y;if(clear(J)>=0)break;guess=g0}return o}
    let best=null;for(let s=L.s0??8;s>=-3;s-=1){const g0=guess.slice(),o=solve(y,s,d,f),J=P3(o);J.__y=y;if(clear(J)>=0){best=o;break}guess=g0;best=o}
    return best};
  const kf=L.kf||Array.from({length:19},(_,i)=>(i+1)/20), ys=f=>L.y0+(yB-L.y0)*f;
  const mkP=(o,y)=>AN(Object.assign({},base,o,{hold:hold(y,P3(o))}));
  const PA=mkP(at(ys(0)),ys(0)), K=kf.map(f=>[f,mkP(at(ys(f)),ys(f))]), PB=mkP(top,yB);
  // ustawienie: najpierw zawias w biodrach z pionowymi goleniami do sztangi, dopiero potem golenie do sztangi
  if(hipM){const h=PA.hold;a._setMid={1:AN(Object.assign({},PA,{hold:Object.assign({},h,{w:h.w+3,abs:[h.abs[0],h.abs[1]+4]})}))}}
  if(!L.rev&&!hipM&&L.y0<15){guess=[PA.t+15,PA.th+30];const o=solve(L.y0,0,leadAt(0)+1,0);a._setMid={1:mkP(o,L.y0)}}
  if(L.rev){a.A=PB;a.B=PA;a.K=K.map(([f,P])=>[1-f,P]).reverse()}else{a.A=PA;a.B=PB;a.K=K}
  a._lp=1;
}
function segDist(p1,q1,p2,q2){const d1=sub3(q1,p1),d2=sub3(q2,p2),r=sub3(p1,p2),A=dot3(d1,d1),E=dot3(d2,d2),F=dot3(d2,r);let s,t;
  if(E<1e-9){t=0;s=A<1e-9?0:Math.min(1,Math.max(0,-dot3(d1,r)/A))}
  else if(A<1e-9){s=0;t=Math.min(1,Math.max(0,F/E))}
  else{const c=dot3(d1,r),b=dot3(d1,d2),den=A*E-b*b;s=den>1e-9?Math.min(1,Math.max(0,(b*F-c*E)/den)):0;t=(b*s+F)/E;
    if(t<0){t=0;s=Math.min(1,Math.max(0,-c/A))}else if(t>1){t=1;s=Math.min(1,Math.max(0,(b-c)/A))}}
  return [len3(sub3(v3(p1,d1,s),v3(p2,d2,t))),t,s]}
// ---------- ciało leży / siedzi NA sprzęcie, nie w nim: podniesienie całej postaci o głębokość wnikania ----------
function settleLift(a,poses){
  if(/^(an|wr|to)$/.test(a.an[0])||a.noSettle)return [0,0];
  const sup=[];
  const topY=poses[0][a.an[0]][1]+1;
  (a.st||[]).forEach(e=>{if(e[0]==='box'&&e[4]<=topY)sup.push({box:e.slice(1)});if(e[0]==='quad'){const q=e[1],n0=nrm3(cross3(sub3(q[1],q[0]),sub3(q[3],q[0])));sup.push({quad:q,n:n0})}});
  if(a.fl)sup.push({floor:1});
  if(!sup.length)return [0,0];
  const ref=poses[0].tm;
  sup.forEach(S=>{if(S.quad&&dot3(sub3(ref,S.quad[0]),S.n)<0)S.n=S.n.map(v=>-v)});
  let lift=[0,0];
  for(let it=0;it<5;it++){let bm=0,best=[0,1];
    poses.forEach(P0=>{const J={};Object.keys(P0).forEach(k=>J[k]=Array.isArray(P0[k])&&P0[k].length===3?[P0[k][0]+lift[0],P0[k][1]+lift[1],P0[k][2]]:P0[k]);
      const {G}=bodyCaps(J,a.sup,0);
      G.forEach(g=>{if(g.L.some(l=>/^(foot|hand|fa|hum|elb)/.test(l)))return;
        for(let i=0;i<=4;i++){const t=i/4,p=lerp3(g.p,g.q,t),r=g.r0+(g.r1-g.r0)*t;
          sup.forEach(S=>{let pen=0,dir=[0,1];
            if(S.box){const [x0,x1,y0,y1,z0,z1]=S.box;if(p[0]<x0||p[0]>x1||p[2]<z0||p[2]>z1||p[1]<y1-r*.6)return;pen=y1+r-p[1]}
            else if(S.floor){if(p[1]<-3-r*.6)return;pen=-3+r-p[1]}
            else{const q=S.quad,u=sub3(q[1],q[0]),v=sub3(q[3],q[0]),o=sub3(p,q[0]),uu=dot3(o,u)/dot3(u,u),vv=dot3(o,v)/dot3(v,v);
              if(uu<0||uu>1||vv<0||vv>1)return;const d=dot3(o,S.n);if(d<-r*.6)return;pen=r-d;dir=[S.n[0],S.n[1]]}
            if(pen>bm){bm=pen;best=dir}})}})});
    if(bm<=.7)break;
    lift=[lift[0]+best[0]*(bm-.5),lift[1]+best[1]*(bm-.5)];
  }
  // leżenie na podłodze: plecy dotykają podłogi (nie wiszą nad nią)
  if(a.fl&&lift[1]<=0){let lo=1e9;const {G}=bodyCaps(poses[0],a.sup,0);G.forEach(g=>{if(g.L.some(l=>/^(foot|hand|fa)/.test(l)))return;lo=Math.min(lo,g.p[1]-g.r0,g.q[1]-g.r1)});
    if(lo>-2.4)lift[1]-=lo+2.5}
  return lift.map(v=>Math.round(v*10)/10);
}
function interpJ(A,B,f,a,mv){
  const root=ROOTOF[a.an[0]]||a.an[0], adj={};
  SKEL.forEach(([x,y])=>{(adj[x]=adj[x]||[]).push(y);(adj[y]=adj[y]||[]).push(x)});
  const J={}; J[root]=lerp3(A[root],B[root],f);
  const seen=new Set([root]), q=[root];
  while(q.length){const p=q.shift();(adj[p]||[]).forEach(c=>{if(seen.has(c))return;seen.add(c);q.push(c);
    const dA=sub3(A[c],A[p]), dB=sub3(B[c],B[p]), lA=len3(dA), lB=len3(dB);
    J[c]=v3(J[p],slerpDir(nrm3(dA),nrm3(dB),f),lA+(lB-lA)*f)})}
  // ograniczenia: dłonie na torze ciężaru (lub na drążku), stopy na podłodze; łokieć i kolano z kinematyki odwrotnej
  const holds=P=>[].concat(P.hold||[]);
  const carries=mv&&(holds(a.A).length||holds(a.B).length); // ciężar po torze tylko tam, gdzie tor jest zadany; swobodne ręce zataczają łuk
  ['L','R'].forEach(X=>{
    const sh='sh'+X,el='el'+X,wr='wr'+X;
    const hj=(holds(a.A).find(h=>h.j&&(!h.side||h.side===X))||{}).j, hjB=(holds(a.B).find(h=>h.j&&(!h.side||h.side===X))||{}).j;
    let T=null;
    if(mv&&hj&&hj===hjB&&J[hj])T=v3(J[hj],lerp3(sub3(A[wr],A[hj]),sub3(B[wr],B[hj]),f));
    else if((carries&&[a.A,a.B].some(P=>holds(P).some(h=>!h.side||h.side===X)))||len3(sub3(A[wr],B[wr]))<1.5)T=lerp3(A[wr],B[wr],f);
    if(T){const pole=sub3(J[el],mid3(J[sh],J[wr]));const [E,W]=ik(J[sh],T,SEGL.ua,SEGL.fa,len3(pole)>.01?pole:[0,-1,0]);J[el]=E;J[wr]=W}
    const hp='hp'+X,kn='kn'+X,an='an'+X,to='to'+X;
    if(len3(sub3(A[an],B[an]))<1.5||(a.A.feet&&a.B.feet)){const T2=lerp3(A[an],B[an],f), fd=sub3(J[to],J[an]);
      const pole=sub3(J[kn],mid3(J[hp],J[an]));const [K,Q]=ik(J[hp],T2,SEGL.th,SEGL.sh,len3(pole)>.01?pole:[1,0,0]);J[kn]=K;J[an]=Q;J[to]=v3(Q,fd)}
  });
  ['el','wr','kn','an','to'].forEach(k=>J[k]=mid3(J[k+'L'],J[k+'R']));
  J.tm=mid3(J.hp,J.sh); J.td=nrm3(sub3(J.sh,J.hp));
  J.scR=(A.scR||0)+((B.scR||0)-(A.scR||0))*f; J.grip=(A.grip??1)+((B.grip??1)-(A.grip??1))*f; J._free=mv?(f<.5?A._free:B._free):(A._free||B._free); // ciężar czeka w miejscu, aż dłonie go chwycą
  return J;
}
// oś czasu: ustawienie (kroki po kolei, postać w pozycji startowej), potem 2 powtórzenia
// węzły [czas, f], f = 0 pozycja startowa, 1 pozycja końcowa
function animTimeline(a,name){
  const ps=Object.assign({},a.tm||{},ANIMNAME[name]&&ANIMNAME[name].tm||{});
  const su=a.su||[], step=1.7, t0=.5;
  const steps=su.map((_,i)=>[t0+i*step,t0+(i+1)*step]);
  const setEnd=t0+su.length*step+.3;
  const nodes=[[0,0],[setEnd,0]], p1=[], p2=[], dir=animDir(a,name);
  let t=setEnd;
  // wskazówki (cue): w pierwszym powtórzeniu ruch zatrzymuje się w kluczowych momentach, drugie powtórzenie jest płynne
  const CU=(a.cue||[]).map((c,i)=>Object.assign({i},c)), cues=[], HOLD=2.4;
  const leg=(from,to,dur,list,wins)=>{let f0=from,ws=t;
    list.forEach(c=>{const dt=Math.abs(c.f-f0)*dur;if(dt>0){t+=dt;nodes.push([t,c.f])}if(t>ws)wins.push([ws,t]);cues.push({i:c.i,s:t,e:t+HOLD});t+=HOLD;nodes.push([t,c.f]);f0=c.f;ws=t});
    const dt=Math.abs(to-f0)*dur;if(dt>0){t+=dt;nodes.push([t,to])}if(t>ws)wins.push([ws,t])};
  for(let r=0;r<2;r++){
    const s1=t;
    if(!r&&CU.length&&!ps.mid){
      leg(0,1,ps.d||1.5,CU.filter(c=>c.ph!==2).sort((x,y)=>x.f-y.f),p1);
      t+=ps.b??.35; nodes.push([t,1]);
      leg(1,0,ps.u||1.3,CU.filter(c=>c.ph===2).sort((x,y)=>y.f-x.f),p2);
      t+=.6; nodes.push([t,0]);continue}
    if(ps.mid){const [m,hold]=ps.mid;t+=(ps.d||1.5)*m;nodes.push([t,m]);t+=hold;nodes.push([t,m]);t+=(ps.d||1.5)*(1-m);nodes.push([t,1])}
    else{t+=ps.d||1.5;nodes.push([t,1,dir&&dir[0]])}
    p1.push([s1,t]);
    t+=ps.b??.35; nodes.push([t,1]);
    const s2=t; t+=ps.u||1.3; nodes.push([t,0,dir&&dir[1]]); p2.push([s2,t]);
    t+=.6; nodes.push([t,0]);
  }
  const retStart=t; t+=1.2; // powrót do pozycji wyjściowej
  return {T:t,nodes,steps,setEnd,p1,p2,retStart,cues};
}
let animUid=0;
const r1=v=>Math.round(v*10)/10;
// strzałka: [staw, kierunek, przesunięcie, flagi] — flagi: b = w układzie tułowia (wzdłuż kręgosłupa, do przodu klatki, w bok), m = też lustrzanie po drugiej stronie
function arrowsOf(list){
  const out=[];
  (list||[]).forEach(([j,d,o,fl=''])=>{
    out.push({j,d,o:o||[0,0,0],b:fl.includes('b')});
    if(fl.includes('m'))out.push({j:j.replace(/L$/,'R'),d:[d[0],d[1],-d[2]],o:o?[o[0],o[1],-o[2]]:[0,0,0],b:fl.includes('b')});
  });
  return out;
}
function bodyVec(J,v,fl){const u=J.td, k=fl?-1:1, f=[u[1]*k,-u[0]*k,0];return [u[0]*v[0]+f[0]*v[1],u[1]*v[0]+f[1]*v[1],v[2]]}
// środek gryfu: w dłoniach, ok. 4 cm za nadgarstkiem w kierunku przedramienia
const GRIPD=2.2;
function barAt(J,j,o){if(!/^wr/.test(j||''))return v3(J[j],o||[0,0,0]);
  const g=X=>v3(J['wr'+X],nrm3(sub3(J['wr'+X],J['el'+X])),GRIPD);
  const c=j==='wr'?mid3(g('L'),g('R')):g(j.slice(2));return v3(c,o||[0,0,0])}
// kształt hantli i trap bara w 3D (z ułożenia dłoni): odcinki [p,q,w] i kule [p,r]
function propGeom(k,J,a,name,f,key,j=''){
  const out=[];
  if(k==='hex'){const c=mid3(J.wrL,J.wrR),hw=Math.abs(J.wrL[2]-J.wrR[2])/2+2.5,y=c[1];
    const P=[[-17,9],[-8,hw],[8,hw],[17,9],[17,-9],[8,-hw],[-8,-hw],[-17,-9]].map(([x,z])=>[c[0]+x,y,z]);
    P.forEach((p,i)=>out.push({p,q:P[(i+1)%8],w:1.6}));
    ['L','R'].forEach((X,i)=>{const s=i?-1:1;out.push({p:[c[0]-3.5,y,J['wr'+X][2]],q:[c[0]+3.5,y,J['wr'+X][2]],w:1.4,X},{p:[c[0],y,s*hw],q:[c[0],y,s*BARW],w:1.8,X});
      PLZ.forEach(z=>out.push({p:[c[0],y-PLATE,s*z],q:[c[0],y+PLATE,s*z],w:3.2,X,pl:[c[0],y,s*z]}))});
    return out}
  const gr=gripOf(name), F=anatFrames(J,a.sup,gr[0]+(gr[1]-gr[0])*f,0), phi=(90-(gr[0]+(gr[1]-gr[0])*f))*d2r;
  (k==='db'?['L','R']:[/R$/.test(j)?'R':'L']).forEach(X0=>{const X=k==='db1'&&j==='wr'?undefined:X0;const S=F.side[X0],W=S.hand[0],hd=nrm3(sub3(S.hand[1],W));
    const palm=nrm3(v3(S.fa.fr.map(v=>v*Math.cos(phi)),S.fa.lat,-Math.sin(phi)));
    const gob=key==='goblet', ax=gob?[0,1,0]:nrm3(cross3(hd,palm)), c=gob?v3(mid3(J.wrL,J.wrR),[0,-3.4,0]):v3(W,sub3(S.hand[1],W),.6);
    out.push({p:v3(c,ax,-3.6),q:v3(c,ax,3.6),w:1.3,X},{p:v3(c,ax,-3.6),r:2.6,X},{p:v3(c,ax,3.6),r:2.6,X})});
  return out}
function animView(name,key,vw,TL,frame,mode,smp){
  if(vw==='eye')return {h:eyeView(name,key,TL,smp||{P:animPoses(key)[0],f:0,cache:{}}),bx:[-64,-48,64,48]};
  const a=ANIM[key], [PA0,PB0]=animPoses(key), still=!!frame&&!smp; let PA=PA0,PB=PB0; if(smp){PA=PB=smp.P;frame='S'}
  const _u=0, g=GX(name), [p,s]=g, V=VIEWS[vw].p, bx=[1e9,1e9,-1e9,-1e9];
  const grow=(q,r=0)=>{bx[0]=Math.min(bx[0],q[0]-r);bx[1]=Math.min(bx[1],q[1]-r);bx[2]=Math.max(bx[2],q[0]+r);bx[3]=Math.max(bx[3],q[1]+r)};
  const col=part=>{const m=PARTM[part]||[];return m.some(x=>p.includes(x))?'var(--accent)':m.some(x=>s.includes(x))?'var(--musc2)':'var(--body2)'};
  const KS=TL.nodes.slice(1).map(()=>'.45 0 .55 1').join(';'), KT=TL.nodes.map(n=>r1(n[0]/TL.T*1000)/1000).join(';');
  const lerp=(A,B,f)=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f];
  const an=(attr,A,B,i)=>frame?'':`<animate attributeName="${attr}" values="${TL.nodes.map(n=>r1(lerp(A,B,n[1])[i])).join(';')}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${r1(TL.T)}s" repeatCount="indefinite"/>`;
  const pj=(J,k)=>V(J[k]);
  const pick=(x,y)=>frame==='B'?y:x;
  const L2=(A1,A2,B1,B2,stroke,w,extra='')=>{const S1=pick(A1,B1),S2=pick(A2,B2);[A1,A2,B1,B2].forEach(q=>grow(q,w/2));
    return `<line x1="${r1(S1[0])}" y1="${r1(S1[1])}" x2="${r1(S2[0])}" y2="${r1(S2[1])}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${extra}>${an('x1',A1,B1,0)}${an('y1',A1,B1,1)}${an('x2',A2,B2,0)}${an('y2',A2,B2,1)}</line>`};
  const C2=(A1,B1,r,fill,extra='')=>{const S1=pick(A1,B1);grow(A1,r+1);grow(B1,r+1);return `<circle cx="${r1(S1[0])}" cy="${r1(S1[1])}" r="${r}" fill="${fill}"${extra}>${an('cx',A1,B1,0)}${an('cy',A1,B1,1)}</circle>`};
  const PG=(pa,pb,fill,extra='')=>{const str=q=>q.map(x=>r1(x[0])+','+r1(x[1])).join(' ');[...pa,...pb].forEach(q=>grow(q,2));
    return `<polygon points="${str(pick(pa,pb))}" fill="${fill}"${extra}>${frame?'':`<animate attributeName="points" values="${TL.nodes.map(n=>str(pa.map((q,i)=>lerp(q,pb[i],n[1])))).join(';')}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${r1(TL.T)}s" repeatCount="indefinite"/>`}</polygon>`};
  let h='',post='';
  (a.st||[]).forEach(e=>{
    if(e[0]==='box'){const q=[V([e[1],e[3],e[5]]),V([e[2],e[4],e[6]])];q.forEach(z=>grow(z));const x=Math.min(q[0][0],q[1][0]),y=Math.min(q[0][1],q[1][1]);
      h+=`<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.abs(q[1][0]-q[0][0]))}" height="${r1(Math.abs(q[1][1]-q[0][1]))}" rx="1.5" fill="var(--line)"/>`}
    if(e[0]==='quad'){const q=e[1].map(V);q.forEach(z=>grow(z,1.5));h+=`<polygon points="${q.map(z=>r1(z[0])+','+r1(z[1])).join(' ')}" fill="var(--line)" stroke="var(--line)" stroke-width="3" stroke-linejoin="round"/>`}
    if(e[0]==='line'){const q1=V(e[1]),q2=V(e[2]);if(e[1][1]<95){grow(q1,2);grow(q2,2)}post+=`<line x1="${r1(q1[0])}" y1="${r1(q1[1])}" x2="${r1(q2[0])}" y2="${r1(q2[1])}" stroke="var(--muted)" stroke-width="${e[3]||2.5}" stroke-linecap="round"/>`}
    if(e[0]==='dot'){const q=V(e[1]);grow(q,3);h+=`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="3" fill="var(--muted)"/>`}
  });
  if(a.gd==='mf'&&vw==='side'){const m=V(a.lift?[a.lift.bx,0,0]:v3(mid3(PA0.an,PA0.to),[-1.5,0,0]));h+=`<line x1="${r1(m[0])}" y1="-60" x2="${r1(m[0])}" y2="96" stroke="var(--done)" stroke-width="1" stroke-dasharray="3 2.5" opacity=".7"/>`}
  // ruchome części sprzętu (oparcie sanek, platforma suwnicy)
  (a.pr||[]).filter(x=>x[0]==='slab'||x[0]==='plat').forEach(([k])=>{
    const corners=J=>{
      if(k==='slab'){const n=[-J.td[1],J.td[0],0];return [v3(J.hp,n,3.5),v3(J.sh,n,3.5)].flatMap(c=>[v3(c,[0,0,9]),v3(c,[0,0,-9])]).filter((_,i)=>true)}
      const c=v3(mid3(J.an,J.to),[1.5,1.5,0]), q=[-.71,.71,0];return [v3(v3(c,q,9),[0,0,15]),v3(v3(c,q,9),[0,0,-15]),v3(v3(c,q,-9),[0,0,-15]),v3(v3(c,q,-9),[0,0,15])]};
    const ord=k==='slab'?[0,1,3,2]:[0,1,2,3], ca=corners(PA), cb=corners(PB);
    h+=PG(ord.map(i=>V(ca[i])),ord.map(i=>V(cb[i])),'var(--line)',' stroke="var(--line)" stroke-width="3" stroke-linejoin="round"');
  });
  const items=SEG3.map(([j1,j2,part,X])=>({d:(V(PA0[j1])[2]+V(PA0[j2])[2])/2,X,html:()=>L2(pj(PA,j1),pj(PA,j2),pj(PB,j1),pj(PB,j2),col(part),5,vw==='side'&&X==='R'?' opacity=".45"':'')}));
  const tq=['shL','shR','hpR','hpL'];
  items.push({d:tq.reduce((t,k)=>t+V(PA0[k])[2],0)/4-.5,html:()=>PG(tq.map(k=>pj(PA,k)),tq.map(k=>pj(PB,k)),col('torso'),` stroke="${col('torso')}" stroke-width="6" stroke-linejoin="round"`)});
  items.push({d:V(PA0.hd)[2],html:()=>C2(pj(PA,'hd'),pj(PB,'hd'),5.5,'var(--body2)')});
  ['shL','shR','hpL','hpR'].forEach(k=>items.push({d:V(PA0[k])[2]+.1,X:k.slice(-1),html:()=>C2(pj(PA,k),pj(PB,k),3.4,col(k[0]==='s'?'delt':'hip'),vw==='side'&&k.endsWith('R')?' opacity=".45"':'')}));
  if(vw==='side')items.sort((x,y)=>(x.X==='R'?0:1)-(y.X==='R'?0:1)||x.d-y.d); else items.sort((x,y)=>x.d-y.d); // głębokość z pozycji startowej: ta sama kolejność w każdej klatce
  h+=(mode==='anat'?anatBody({V,PA,PB,PA0,PB0,smp,still,TL,frame,vw,p,s,grow,a,KT,KS,lerp,pick,name}):items.map(i=>i.html()).join(''))+post;
  // rekwizyty
  const PAx=PA, PBx=PB;
  let pr=(a.pr||[]).filter(x=>x[0]!=='slab'&&x[0]!=='plat');
  if(/hantl/i.test(name))pr=pr.map(x=>x[0]==='bar'?['db',x[1],x[2]]:x);
  if(/wyciąg|maszyn|Hammer|Hack|Wypychanie/i.test(name))pr=pr.filter(x=>x[0]!=='bar');
  pr.forEach(([k,j,o])=>{
    // ciężar leży w swoim miejscu, dopóki dłonie go nie chwycą
    const PA=(smp&&smp.P._free&&/^wr/.test(j||''))?PA0:PAx, PB=(smp&&smp.P._free&&/^wr/.test(j||''))?PA0:PBx;
    if(k==='cable'){const c=V([o[0],o[1],o[2]||0]);h+=L2(c,pj(PA,j),c,pj(PB,j),'var(--muted)',1.2);return}
    if(k==='lever'){const sg=j, P=J=>{const sd=sub3(J.an,J.kn), L=len3(sd), u=[sd[0]/L,sd[1]/L,0], n=[-u[1]*sg,u[0]*sg,0];return v3(v3(J.an,n,3.8),u,-2)};
      const pv=v3(PA0.kn,[0,0,15]), pA=P(PA), pB=P(PB);
      h+=L2(V(pv),V(v3(pA,[0,0,15])),V(pv),V(v3(pB,[0,0,15])),'var(--muted)',2.5)+`<circle cx="${r1(V(pv)[0])}" cy="${r1(V(pv)[1])}" r="2.6" fill="var(--done)"/>`;
      h+=vw==='side'?C2(V(pA),V(pB),3.6,'none',' stroke="var(--muted)" stroke-width="2.5"'):L2(V(v3(pA,[0,0,-12])),V(v3(pA,[0,0,15])),V(v3(pB,[0,0,-12])),V(v3(pB,[0,0,15])),'var(--muted)',5);
      return}
    if(k==='lm'){const c=[o[0],o[1],o[2]||0], e=J=>v3(J[j],sub3(J[j],c),.18);
      h+=L2(V(c),V(e(PA)),V(c),V(e(PB)),'var(--muted)',2.5)+(vw==='side'?C2(V(e(PA)),V(e(PB)),7,'none',' stroke="var(--muted)" stroke-width="2.5"'):'');return}
    if(k==='db'||(k==='db1'&&key!=='chop')||k==='hex'){const gA=propGeom(k,PA,a,name,smp?smp.f:0,key,j),gB=propGeom(k,PB,a,name,frame==='B'?1:smp?smp.f:0,key,j);
      gA.forEach((g,i)=>{const b=gB[i],far=vw==='side'&&g.X==='R'?' opacity=".45"':'';
        if(g.pl){if(vw==='side'){if(g.p[2]>0)h+=C2(V(g.pl),V(b.pl),PLATE,'none',' stroke="var(--muted)" stroke-width="2.5"');return}
          if(vw==='top'){const e=[PLATE,0,0];h+=L2(V(v3(g.pl,e,-1)),V(v3(g.pl,e)),V(v3(b.pl,e,-1)),V(v3(b.pl,e)),'var(--muted)',3.2);return}}
        h+=g.r?C2(V(g.p),V(b.p),g.r,'var(--muted)',far):L2(V(g.p),V(g.q),V(b.p),V(b.q),'var(--muted)',g.w,far)});return}
    const cA=barAt(PA,j,o), cB=barAt(PB,j,o);
    if(k==='bar'||k==='hbar'){
      const w=k==='bar'?28:22;
      if(vw==='side'){h+=k==='bar'?C2(V(cA),V(cB),PLATE,'none',' stroke="var(--muted)" stroke-width="2.5"')+C2(V(cA),V(cB),1.6,'var(--muted)'):C2(V(cA),V(cB),1.8,'var(--muted)');return}
      const ww=k==='bar'?BARW:w;
      h+=L2(V(v3(cA,[0,0,-ww])),V(v3(cA,[0,0,ww])),V(v3(cB,[0,0,-ww])),V(v3(cB,[0,0,ww])),'var(--muted)',2);
      if(k==='bar')[-1,1].forEach(sg=>PLZ.forEach(zz=>{const z=sg*zz,ex=vw==='front'?[0,PLATE,0]:[PLATE,0,0];
        h+=L2(V(v3(v3(cA,[0,0,z]),ex,-1)),V(v3(v3(cA,[0,0,z]),ex)),V(v3(v3(cB,[0,0,z]),ex,-1)),V(v3(v3(cB,[0,0,z]),ex)),'var(--muted)',3.2)}));
      return}
    const r=k==='wheel'?5:k==='pad'?3.5:3.2, f=k==='db1'?'var(--muted)':'none';
    h+=C2(V(cA),V(cB),r,f,` stroke="var(--muted)" stroke-width="${k==='db1'?0:2.5}"`);
  });
  // strzałki: ustawienie (po kolei, z numerem) i ruch (w trakcie fazy)
  const vis=wins=>{if(still)return '';const ks=[0],vs=[0];wins.forEach(([s,e])=>{ks.push(s/TL.T,e/TL.T);vs.push(1,0)});
    return `<animate attributeName="opacity" values="${vs.join(';')}" keyTimes="${ks.map(x=>r1(x*1000)/1000).join(';')}" calcMode="discrete" dur="${r1(TL.T)}s" repeatCount="indefinite"/>`};
  const ride=(A,B)=>frame?'':`<animateTransform attributeName="transform" type="translate" values="${TL.nodes.map(n=>{const q=lerp(A,B,n[1]);return r1(q[0]-A[0])+' '+r1(q[1]-A[1])}).join(';')}" keyTimes="${KT}" calcMode="spline" keySplines="${KS}" dur="${r1(TL.T)}s" repeatCount="indefinite"/>`;
  const arrow=(ar,wins,num,show)=>{
    {const q0=v3(PA0[ar.j],ar.b?bodyVec(PA0,ar.o,a.sup):ar.o),q1=V(v3(q0,ar.b?bodyVec(PA0,ar.d,a.sup):ar.d)),qq=V(q0);if(Math.hypot(q1[0]-qq[0],q1[1]-qq[1])<2.5)return ''}
    const ptA=v3(PA[ar.j],ar.b?bodyVec(PA,ar.o,a.sup):ar.o), ptB=v3(PB[ar.j],ar.b?bodyVec(PB,ar.o,a.sup):ar.o);
    const dv=ar.b?bodyVec(PA,ar.d,a.sup):ar.d, A0=V(ptA), A1=V(v3(ptA,dv)), vx=A1[0]-A0[0], vy=A1[1]-A0[1], L=Math.max(.01,Math.hypot(vx,vy));
    const ux=vx/L,uy=vy/L, hx=A1[0]-ux*4, hy=A1[1]-uy*4;
    grow(A0,3);grow(A1,3);
    let g=`<line x1="${r1(A0[0])}" y1="${r1(A0[1])}" x2="${r1(hx)}" y2="${r1(hy)}" stroke="var(--done)" stroke-width="2.2" stroke-linecap="round"/><polygon points="${r1(A1[0])},${r1(A1[1])} ${r1(hx-uy*3)},${r1(hy+ux*3)} ${r1(hx+uy*3)},${r1(hy-ux*3)}" fill="var(--done)"/>`;
    if(num){const bxp=A0[0]-ux*5.5,byp=A0[1]-uy*5.5;grow([bxp,byp],5);g+=`<circle cx="${r1(bxp)}" cy="${r1(byp)}" r="4.4" fill="var(--done)"/><text x="${r1(bxp)}" y="${r1(byp+1.9)}" font-size="5.6" font-weight="700" text-anchor="middle" fill="var(--bg)">${num}</text>`}
    return `<g${still&&!show?' opacity="0"':''}>${vis(wins)}<g>${ride(V(ptA),V(ptB))}${g}</g></g>`;
  };
  let ah='';
  (a.su||[]).forEach(([,list],i)=>{const shown=arrowsOf(list);let first=true;shown.forEach(ar=>{const x=arrow(ar,[[TL.steps[i][0],TL.setEnd]],first?i+1:0,frame==='A');if(x)first=false;ah+=x})});
  (a.mv||[]).forEach(([,,list,pj2],pi)=>{
    const wins=pi?TL.p2:TL.p1;
    arrowsOf(list).forEach(ar=>ah+=arrow(ar,wins,0,false));
    if(pj2){const [jn,off]=Array.isArray(pj2)?pj2:[pj2,[0,0,0]];
      const P0=V(v3((pi?PB0:PA0)[jn],off)), P1=V(v3((pi?PA0:PB0)[jn],off)), vx=P1[0]-P0[0], vy=P1[1]-P0[1], L=Math.hypot(vx,vy);
      if(L>6){const ux=vx/L,uy=vy/L, sx=-uy*7, sy=ux*7*(vw==='top'?1:1), a0=[P0[0]+sx+ux*2,P0[1]+sy+uy*2], a1=[P1[0]+sx-ux*2,P1[1]+sy-uy*2], hx=a1[0]-ux*3.2, hy=a1[1]-uy*3.2;
        grow(a0,2);grow(a1,3);
        ah+=`<g${still?' opacity="0"':''}>${vis(wins)}<line x1="${r1(a0[0])}" y1="${r1(a0[1])}" x2="${r1(hx)}" y2="${r1(hy)}" stroke="var(--done)" stroke-width="1.4" stroke-dasharray="2.5 2" stroke-linecap="round"/><polygon points="${r1(a1[0])},${r1(a1[1])} ${r1(hx-uy*2.4)},${r1(hy+ux*2.4)} ${r1(hx+uy*2.4)},${r1(hy-ux*2.4)}" fill="var(--done)"/></g>`}}
  });
  // tor sztangi (widok z boku) i wskazówki: pierścień na stawie, podświetlony odcinek ciała, strzałka
  if(smp&&smp.plain)return {h,bx};
  if(!still&&a.cue){
    const bar=(a.pr||[]).find(x=>x[0]==='bar');
    if(bar&&vw==='side'){const pts=[];for(let i=0;i<=12;i++)pts.push(V(barAt(interpPose(key,i/12),bar[1],bar[2])));
      const len=pts.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-pts[i][0],q[1]-pts[i][1]),0);
      if(len>6)ah+=`<g opacity="0">${vis([[TL.setEnd,TL.retStart]])}<polyline points="${pts.map(q=>r1(q[0])+','+r1(q[1])).join(' ')}" fill="none" stroke="var(--cue)" stroke-width="1.5" stroke-dasharray="1.5 2.4" stroke-linecap="round"/></g>`}
    TL.cues.forEach(w=>{const c=a.cue[w.i]; if(c.v&&c.v!==vw)return;
      const J=interpPose(key,c.f), sides=k=>/L$/.test(k)&&c.m!==0?[k,k.replace(/L$/,'R')]:[k]; let g='';
      (c.hl||[]).forEach(([p1,p2])=>sides(p1).forEach((k,si)=>{const q1=V(J[k]),q2=V(J[si?p2.replace(/L$/,'R'):p2]);grow(q1,5);grow(q2,5);
        g+=`<line x1="${r1(q1[0])}" y1="${r1(q1[1])}" x2="${r1(q2[0])}" y2="${r1(q2[1])}" stroke="var(--cue)" stroke-width="9" stroke-linecap="round" opacity=".5"/>`}));
      (c.j?sides(c.j):[]).forEach((k,si)=>{const q=V(v3(J[k],c.o||[0,0,0]));grow(q,7);
        g+=`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="5.5" fill="none" stroke="var(--field)" stroke-width="3.6"/><circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="5.5" fill="none" stroke="var(--cue)" stroke-width="2"/>`;
        if(c.d){const dv=si?[c.d[0],c.d[1],-c.d[2]]:c.d, q1=V(v3(v3(J[k],c.o||[0,0,0]),dv)), vx=q1[0]-q[0], vy=q1[1]-q[1], L=Math.hypot(vx,vy);
          if(L>4){const ux=vx/L,uy=vy/L,s0=[q[0]+ux*6.5,q[1]+uy*6.5],e=[q[0]+ux*(L+6.5),q[1]+uy*(L+6.5)],hx=e[0]-ux*4,hy=e[1]-uy*4;grow(e,3);
            g+=`<line x1="${r1(s0[0])}" y1="${r1(s0[1])}" x2="${r1(hx)}" y2="${r1(hy)}" stroke="var(--cue)" stroke-width="2.4" stroke-linecap="round"/><polygon points="${r1(e[0])},${r1(e[1])} ${r1(hx-uy*3)},${r1(hy+ux*3)} ${r1(hx+uy*3)},${r1(hy-ux*3)}" fill="var(--cue)"/>`}}});
      if(g)ah+=`<g opacity="0">${vis([[w.s,w.e]])}${g}</g>`});
  }
  return {h:h+ah,bx};
}
const ANIMNAME={};
const animKeyOf=n=>(ANIMNAME[n]&&ANIMNAME[n].k)||NAMEANIM[n]||PATANIM[patOf(n)]||null;
const animKey=animKeyOf;
// frame: 'A' / 'B' = jedna pozycja bez animacji (podgląd, ograniczony ruch)
const ANIMSUB={};
function animChain(key,K=6){
  const a=ANIM[key], {poses:ss,mids:sm,vias}=setupStates(key), n=ss.length-1, ch=[];
  ss.forEach((P,i)=>{ch.push({P,f:0,cp:2*i});if(i>=n)return;
    const V=vias[i]||(sm[i]?[{t:.5,P:sm[i]}]:[]), L=[{t:0,P},...V,{t:1,P:ss[i+1]}];V.forEach(v=>ch.push({P:v.P,f:0,cp:2*i+2*v.t}));
    if(!V.some(v=>Math.abs(v.t-.5)<1e-6))ch.push({P:viaPath(a,L,.5),f:0,cp:2*i+1})});
  for(let k=1;k<=K;k++)ch.push({P:interpPose(key,k/K),f:k/K,cp:2*n+k});
  ch.sort((x,y)=>x.cp-y.cp);const base=ch.slice();
  (ANIMSUB[key]||[]).forEach(c=>{if(c<=0||c>=2*n+K||ch.some(x=>Math.abs(x.cp-c)<1e-6))return;
    if(c>=2*n){const f=(c-2*n)/K;ch.push({P:interpPose(key,f),f,cp:c});return}
    const B=base.find(x=>x.cp>c), A=base.filter(x=>x.cp<c).pop();ch.push({P:interpJ(A.P,B.P,(c-A.cp)/(B.cp-A.cp),a,0),f:0,cp:c})});
  return ch.sort((x,y)=>x.cp-y.cp);
}
function animNodes(key,TL,K){
  const SPL=animChain(key,K), n=setupStates(key).poses.length-1;
  const cn=[[0,0]];TL.steps.forEach((w,i)=>{cn.push([w[0],2*i],[Math.min(w[1],w[0]+.9),2*i+2])});
  TL.nodes.slice(1).forEach(([t,f,e])=>cn.push(e?[t,2*n+f*K,e]:[t,2*n+f*K]));cn.push([TL.T,0]);
  if(!TL.steps.length)cn[0]=[0,0];
  return {SPL,cn};
}
function moveAnim(name,frame){
  const alts=ANIMALT[name], pick0=alts&&((S.animv||{})[name]), key=alts?(alts.some(x=>x[0]===pick0)?pick0:alts[0][0]):animKeyOf(name), g=GX(name); if(!key||!g||!ANIM[key])return '';
  const a=ANIM[key], red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(red&&!frame)frame='A';
  const TL=animTimeline(a,name), id='an'+(++animUid), mode=(S.animMode==='anat'||(S.animMode==='eye'&&typeof eyeView==='function'))?S.animMode:'sch';
  const K=a.ns||6, anim3d=!frame;
  // klatki 3D: ustawianie się (stany po każdym kroku + połówki przejść), potem ruch od pozycji startowej do końcowej;
  // węzły osi czasu w jednostkach łańcucha (cp), klatki dodatkowe (ANIMSUB) tam, gdzie prosta interpolacja dałaby kolizję
  let SPL=[], cn=[];
  if(anim3d){
    ({SPL,cn}=animNodes(key,TL,K));
  }
  const views=(mode==='eye'?['eye']:(a.v||['side','front'])).map(vw=>{
    if(!anim3d)return Object.assign({vw},animView(name,key,vw,TL,frame,mode));
    // pozycja wyjściowa, start, środek i koniec od razu (granice rysunku); pozostałe klatki dopiero po pokazaniu opisu
    const cache={}, sm=[], M=SPL.length-1, n2=SPL.findIndex(x=>x.cp===SPL[M].cp-K), mk=k=>sm[k]||(sm[k]=animView(name,key,vw,TL,null,mode,{P:SPL[k].P,f:SPL[k].f,k,cache}));
    const first=[n2,0,SPL.findIndex(x=>x.cp>=SPL[n2].cp+(K>>1)),M];first.forEach(mk);
    const bx=first.map(k=>sm[k]).reduce((b,r)=>[Math.min(b[0],r.bx[0]),Math.min(b[1],r.bx[1]),Math.max(b[2],r.bx[2]),Math.max(b[3],r.bx[3])],[1e9,1e9,-1e9,-1e9]);
    return {vw,h:sm[0].h,bx,build:()=>{for(let k=0;k<=M;k++)mk(k);return animTracks(sm.map(r=>r.h))}};
  });
  const ground=vw=>vw!=='top'&&vw!=='eye';
  views.forEach(v=>{const b=v.bx; if(ground(v.vw))b[3]=Math.max(b[3],97); v.w=b[2]-b[0]+10; v.hh=b[3]-b[1]+14});
  // obok siebie; gdy oba widoki są szerokie (postać leży) — jeden pod drugim, większe
  const stack=views.length>1&&views.every(v=>v.w>v.hh*1.25);
  let lay;
  if(stack){const W=Math.max(...views.map(v=>v.w+6));let yo=0;lay=views.map(v=>{const H=Math.max(v.hh,W*.32),o={W,H,xs:0,ys:yo};yo+=H+W*.025;return o});lay.TW=W;lay.TH=yo-W*.025}
  else{const H=Math.max(96,...views.map(v=>v.hh)), gap=H*.035;let xo=0;lay=views.map(v=>{const W=Math.max(v.w+6,H*.62),o={W,H,xs:xo,ys:0};xo+=W+gap;return o});lay.TW=xo-gap;lay.TH=H}
  const fs=r1(Math.min(...lay.map(l=>Math.min(l.H,l.W)))*.075);
  const inner=views.map((v,i)=>{
    const {W,H,xs,ys}=lay[i], b=v.bx, x0=(b[0]+b[2])/2-W/2,
    y0=ground(v.vw)?Math.max(b[3],97)+3-H:(b[1]+b[3])/2-H/2+4;
    const floor=ground(v.vw)&&!a.nf?`<line x1="${r1(x0)}" y1="96" x2="${r1(x0+W)}" y2="96" stroke="var(--line)" stroke-width="1.5"/>`:'';
    const mat=v.vw==='top'&&a.fl?`<rect x="${r1(x0+3)}" y="${r1(y0+fs*1.6)}" width="${r1(W-6)}" height="${r1(H-fs*2)}" rx="4" fill="var(--line)" opacity=".35"/>`:'';
    return `<svg x="${r1(xs)}" y="${r1(ys)}" width="${r1(W)}" height="${r1(H)}" viewBox="${r1(x0)} ${r1(y0)} ${r1(W)} ${r1(H)}"><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(W)}" height="${r1(H)}" rx="${r1(Math.min(W,H)*.06)}" fill="var(--field)"/>${mat}${floor}<text x="${r1(x0+4)}" y="${r1(y0+fs*1.25)}" font-size="${fs}" fill="var(--muted)">${VIEWS[v.vw].l}</text><g class="mvg">${v.h}</g></svg>`}).join('');
  if(anim3d)ANIMDATA[id]={T:TL.T,nodes:cn,K:SPL.length-1,cps:SPL.map(x=>x.cp),build:()=>views.map(v=>v.build())};
  const TW=lay.TW, H=lay.TH;
  // opis kroków: podświetlenie bieżącego kroku zsynchronizowane z animacją
  const T=TL.T, pc=x=>r1(x/T*1000)/10;
  let css='', n=0;
  const kf=wins=>{const nm=id+'k'+(n++);let k=`@keyframes ${nm}{0%{background:transparent;opacity:.6}`;
    wins.forEach(([s,e])=>{k+=`${Math.max(0,pc(s)-.1)}%{background:transparent;opacity:.6}${pc(s)}%{background:var(--done-soft);opacity:1}${pc(e)}%{background:var(--done-soft);opacity:1}${Math.min(100,pc(e)+.1)}%{background:transparent;opacity:.6}`});
    css+=k+`100%{background:transparent;opacity:.6}}`;return frame?'':` style="animation:${nm} ${r1(T)}s linear infinite"`};
  const su=a.su||[], mv=a.mv||[];
  const vk=wins=>{const nm=id+'v'+(n++);let k=`@keyframes ${nm}{0%{opacity:0}`;
    wins.forEach(([s,e])=>{k+=`${Math.max(0,pc(s)-.05)}%{opacity:0}${pc(s)}%{opacity:1}${pc(e)}%{opacity:1}${Math.min(100,pc(e)+.05)}%{opacity:0}`});
    css+=k+`100%{opacity:0}}`;return ` style="animation:${nm} ${r1(T)}s linear infinite"`};
  const cap=frame?'':`<div class="mvcap">${su.map(([t],i)=>`<p${vk([[TL.steps[i][0],i===su.length-1?TL.setEnd:TL.steps[i][1]]])}><b>${i+1}</b>${esc(t)}</p>`).join('')}${mv.map(([lab,t],i)=>`<p${vk(i?TL.p2:TL.p1)}><b class="ph">${esc(lab.replace(/:$/,''))}</b>${esc(t)}</p>`).join('')}${TL.cues.map(w=>`<p class="cue"${vk([[w.s,w.e]])}><b class="ph">Sprawdź</b>${esc(cueTxt(a.cue[w.i].t,name))}</p>`).join('')}</div>`;
  const list=`<ol class="mvsteps">${su.map(([t],i)=>`<li${kf([TL.steps[i]])}><b>${i+1}</b>${esc(t)}</li>`).join('')}</ol>`
    +(mv.length?`<p class="mvh">Ruch</p><ul class="mvphase">${mv.map(([lab,t],i)=>`<li${kf(i?TL.p2:TL.p1)}><b>${esc(lab)}</b> ${esc(t)}</li>`).join('')}</ul>`:'')
    +(TL.cues.length?`<p class="mvh">Na co zwrócić uwagę</p><ul class="mvphase">${TL.cues.map(w=>`<li${kf([[w.s,w.e]])}>${esc(cueTxt(a.cue[w.i].t,name))}</li>`).join('')}</ul>`:'');
  const ctr=frame?'':`<div class="row mvctl"><button class="link" data-animfull="${id}">Pełny ekran</button><button class="link" data-animpause="${id}">Pauza</button><button class="link" data-animrestart="${id}">Od początku</button><button class="link" data-v3dopen="${esc(name)}">Widok 3D</button><button class="link" data-cmpopen="${esc(name)}">Porównaj z nagraniem</button></div>`;
  const tabs=alts&&!frame?`<div class="row mvalt">${alts.map(([k,l])=>`<button class="chip" aria-pressed="${k===key}" data-animvar="${esc(name)}|${k}">${l}</button>`).join('')}</div>`:'';
  const modes=frame?'':`<div class="row mvalt"><button class="chip" aria-pressed="${mode==='sch'}" data-animmode="sch">Schemat</button><button class="chip" aria-pressed="${mode==='anat'}" data-animmode="anat">Anatomia</button></div>`;
  const leg=mode==='anat'?`<p class="mleg"><i style="background:var(--m-con)"></i>skraca się pod obciążeniem (koncentrycznie) <i style="background:var(--m-ecc)"></i>wydłuża się pod obciążeniem (ekscentrycznie) <i style="background:var(--m-iso)"></i>napięty, stała długość (izometrycznie) <i style="background:var(--m-rest)"></i>nie pracuje</p>`:'';
  return `<div class="manim" id="${id}"${anim3d?' data-a3="1"':''}>${modes}${tabs}${css?`<style>${css}</style>`:''}${cap}<svg class="moveanim" viewBox="0 0 ${r1(TW)} ${r1(H)}" role="img" aria-label="Schemat ustawienia i ruchu: ${esc(name)}">${inner}</svg>${ctr}${leg}<p class="mvh">Ustawienie, po kolei</p>${list}${frame?'':errFigs(name,key,TL)}${mode==='anat'&&!frame?anatTable(name,key):''}</div>`;
}
// częste błędy: mała nieruchoma postać w błędnej pozycji, z zaznaczonym miejscem błędu
function errFigs(name,key,TL){
  const a=ANIM[key]; if(!a.err)return '';
  animPoses(key);
  const sc=(a.su||[]).some(x=>/łopatk/i.test(x[0]))?1:0;
  return `<p class="mvh">Częste błędy</p><div class="mverr">`+a.err.map(e=>{
    const f=e.f??1, base=animPoses(key)[f?1:0], a2=e.keep?Object.assign({},a,{an:[e.keep,[base[e.keep][0],base[e.keep][1]]]}):a, P=pose3(Object.assign({scR:sc},f?a.B:a.A,e.P||{}),a2);
    if(!P.td)P.td=nrm3(sub3(P.sh,P.hp));
    const vw=e.v||'side', r=animView(name,key,vw,TL,null,'sch',{P,f,k:0,cache:{},plain:1}), V=VIEWS[vw].p, b=r.bx.slice();
    let mark='';
    (e.j?[e.j,...(/L$/.test(e.j)&&e.m!==0?[e.j.replace(/L$/,'R')]:[])]:[]).forEach(k=>{const q=V(v3(P[k],e.o||[0,0,0]));
      b[0]=Math.min(b[0],q[0]-9);b[1]=Math.min(b[1],q[1]-9);b[2]=Math.max(b[2],q[0]+9);b[3]=Math.max(b[3],q[1]+9);
      mark+=`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="7" fill="none" stroke="var(--field)" stroke-width="4"/><circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="7" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-dasharray="3 2"/>`});
    if(vw!=='top')b[3]=Math.max(b[3],97);
    const w=b[2]-b[0]+10, hh=b[3]-b[1]+10, x0=b[0]-5, y0=b[1]-5;
    return `<figure${w/hh>1.2?' class="wide"':''}><svg viewBox="${r1(x0)} ${r1(y0)} ${r1(w)} ${r1(hh)}" role="img" aria-label="Błąd: ${esc(e.t)}">${vw!=='top'&&!a.nf?`<line x1="${r1(x0)}" y1="96" x2="${r1(x0+w)}" y2="96" stroke="var(--line)" stroke-width="1.5"/>`:''}${r.h}${mark}</svg><figcaption><b>✕ ${esc(e.t)}</b>${esc(cueTxt(e.how,name))} <i>Poprawka:</i> ${esc(cueTxt(e.fix,name))}</figcaption></figure>`}).join('')+'</div>';
}
function animCtl(t){
  const id=t.dataset.animpause||t.dataset.animrestart||t.dataset.animfull, box=document.getElementById(id); if(!box)return;
  if(t.dataset.animfull){
    if(document.fullscreenElement){document.exitFullscreen();return}
    if(box.requestFullscreen)box.requestFullscreen().catch(()=>box.classList.toggle('mvfull'));else box.classList.toggle('mvfull');
    return}
  const svg=box.querySelector('svg.moveanim'), lis=box.querySelectorAll('li');
  if(t.dataset.animrestart){
    const d=box._a3||(box._a3=animMount(box)), nsvg=svg.cloneNode(true);svg.replaceWith(nsvg);
    if(d&&d.tracks){const gs=nsvg.querySelectorAll('g.mvg');d.list=[];d.tracks.forEach((tr,vi)=>{const els=gs[vi]?gs[vi].querySelectorAll('*'):[];tr.forEach(q=>{const el=els[q.ei];if(el)d.list.push({el,at:q.at,parts:q.parts,nums:q.nums})})});d.svg=nsvg;d.last=-1}
    [...lis,...box.querySelectorAll('.mvcap p')].forEach(li=>{const a=li.style.animation;li.style.animation='none';void li.offsetWidth;li.style.animation=a;li.style.animationPlayState=''});
    const pb=box.querySelector('[data-animpause]');if(pb)pb.textContent='Pauza';return}
  const paused=svg.animationsPaused&&svg.animationsPaused();
  const all=[...lis,...box.querySelectorAll('.mvcap p')];
  if(paused){svg.unpauseAnimations();all.forEach(li=>li.style.animationPlayState='');t.textContent='Pauza'}
  else{svg.pauseAnimations&&svg.pauseAnimations();all.forEach(li=>li.style.animationPlayState='paused');t.textContent='Wznów'}
}

// ---------- odtwarzacz: klatki 3D policzone wcześniej, między nimi płynne przejście; zegar z SVG (pauza działa) ----------
const ANIMDATA={};
const GEOATTR=new Set(['x1','y1','x2','y2','cx','cy','points','d','x','y','width','height','transform']);
const NUMRE=/-?\d+(?:\.\d+)?(?:e-?\d+)?/g;
// z kodu SVG każdej klatki: numery elementów i atrybuty geometrii, które się zmieniają
function animTracks(hs){
  const parse=h=>{const out=[];let ei=-1;const tagRe=/<([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")*)\s*\/?>/g;let m;
    while((m=tagRe.exec(h))){ei++;const attrRe=/([\w:-]+)="([^"]*)"/g;let a;while((a=attrRe.exec(m[2]))){if(GEOATTR.has(a[1]))out.push([ei,a[1],a[2]])}}return out};
  const P=hs.map(parse), base=P[0], tr=[];
  base.forEach((b,i)=>{const nums=P.map(p=>p[i]&&p[i][1]===b[1]&&p[i][0]===b[0]?(p[i][2].match(NUMRE)||[]).map(Number):null);
    if(nums.some(n=>!n||n.length!==nums[0].length))return;
    if(nums.every(n=>n.every((v,j)=>v===nums[0][j])))return;
    tr.push({ei:b[0],at:b[1],parts:b[2].split(NUMRE),nums})});
  return tr;
}
