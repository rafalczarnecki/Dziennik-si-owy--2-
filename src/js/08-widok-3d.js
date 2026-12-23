// ---------- widok 3D: postać z kośćmi (X Bot z Mixamo) poruszana tymi samymi pozycjami stawów co animacja 2D.
// Biblioteka three.js i model pobierają się przy pierwszym otwarciu (potem zostają w telefonie, działa bez internetu).
const V3D={lib:null,model:null,on:false,paused:false,speed:1,t:0,view:'34',raf:0};
function v3dKey(name){const alts=ANIMALT[name],pick0=alts&&((S.animv||{})[name]);return alts?(alts.some(x=>x[0]===pick0)?pick0:alts[0][0]):animKeyOf(name)}
// łańcuch pozycji i oś czasu jak w animacji 2D (te same kroki ustawienia, fazy ruchu i wskazówki)
function v3dData(name){
  const key=v3dKey(name),a=key&&ANIM[key];if(!a)return null;
  const TL=animTimeline(a,name),K=a.ns||6,{SPL,cn}=animNodes(key,TL,K);
  let pr=(a.pr||[]).filter(x=>x[0]!=='slab'&&x[0]!=='plat');
  if(/hantl/i.test(name))pr=pr.map(x=>x[0]==='bar'?['db',x[1],x[2]]:x);
  if(/wyciąg|maszyn|Hammer|Hack|Wypychanie/i.test(name))pr=pr.filter(x=>x[0]!=='bar');
  if(key==='chop')pr=pr.filter(x=>x[0]!=='db1');
  // uchwyt wyciągu: trójkąt (D), V, lina, krótki drążek
  const hk=/poziomo/.test(name)?'bar':{crow:'v',facepull:'rope',ext:'bar',bayes:'d',chop:'d'}[key]||null;
  const caps=[];(a.su||[]).forEach(([t],i)=>caps.push({s:TL.steps[i][0],e:i===a.su.length-1?TL.setEnd:TL.steps[i][1],p:1,h:'Ustawienie '+(i+1)+'/'+a.su.length,t}));
  (a.mv||[]).forEach(([lab,t],i)=>(i?TL.p2:TL.p1).forEach(([s,e])=>caps.push({s,e,p:2,h:lab.replace(/:$/,''),t})));
  TL.cues.forEach(w=>caps.push({s:w.s,e:w.e,p:3,h:'Sprawdź',t:cueTxt(a.cue[w.i].t,name)}));
  return {name,key,a,TL,SPL,cn,cps:SPL.map(x=>x.cp),T:TL.T,pr,st:a.st||[],gr:gripOf(name),caps,hk};
}
// pozycja w chwili t: węzeł łańcucha jak w 2D, między węzłami gładko (Catmull-Rom)
function v3dPose(D,t){
  const c=animF({nodes:D.cn,T:D.T},t),P=D.cps;let k=0;while(k<P.length-2&&P[k+1]<=c)k++;
  const w=Math.max(0,Math.min(1,(c-P[k])/((P[k+1]-P[k])||1))),L=D.SPL,i0=Math.max(0,k-1),i3=Math.min(L.length-1,k+2),A=L[k].P,B=L[k+1].P,A0=L[i0].P,B1=L[i3].P,J={};
  const w2=w*w,w3=w2*w;
  Object.keys(A).forEach(n=>{const p1=A[n],p2=B[n];
    if(Array.isArray(p1)&&p1.length===3&&Array.isArray(p2)){const p0=A0[n]||p1,p3=B1[n]||p2;J[n]=[0,1,2].map(i=>.5*(2*p1[i]+(-p0[i]+p2[i])*w+(2*p0[i]-5*p1[i]+4*p2[i]-p3[i])*w2+(-p0[i]+3*p1[i]-3*p2[i]+p3[i])*w3))}
    else J[n]=typeof p1==='number'&&typeof p2==='number'?p1+(p2-p1)*w:(w<.5?p1:p2)});
  return {J,f:L[k].f+(L[k+1].f-L[k].f)*w,A:L.find(x=>x.f>0)?L[L.findIndex(x=>x.f>0)-1].P:L[0].P};
}
function v3dScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('brak pliku '+src));document.head.appendChild(s)})}
async function v3dLoad(prog){
  if(V3D.model)return;
  if(!window.THREE)await v3dScript('3d/three.min.js');
  if(!THREE.GLTFLoader)await v3dScript('3d/GLTFLoader.js');
  if(!THREE.OrbitControls)await v3dScript('3d/OrbitControls.js');
  const res=await fetch('3d/xbot.glb');if(!res.ok)throw new Error('model '+res.status);
  const tot=+res.headers.get('content-length')||2930032,rd=res.body.getReader(),parts=[];let got=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;prog(Math.min(99,Math.round(got/tot*100)))}
  const buf=new Uint8Array(got);let o=0;parts.forEach(p=>{buf.set(p,o);o+=p.length});
  const g=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf.buffer,'',ok,no));
  V3D.model=v3dRig(g.scene);
}
// przygotowanie postaci: długości kości jak w aplikacji, kierunki spoczynkowe, osie zginania palców
function v3dRig(root){
  const T=THREE,V=T.Vector3,B={},wp=b=>b.getWorldPosition(new V()),wq=b=>b.getWorldQuaternion(new T.Quaternion());
  root.traverse(o=>{if(o.isBone)B[o.name.replace('mixamorig:','').replace('mixamorig','')]=o;
    if(o.isMesh){o.castShadow=true;o.frustumCulled=false;o.material=o.material.clone();o.material.color.set(/Joints/.test(o.name)?'#3b414d':'#d5d9e0');if(/Surface/.test(o.name))o.material.color.set('#ffffff');o.material.roughness=.55;o.material.metalness=.05}});
  root.updateMatrixWorld(true);
  const up=new V(0,1,0),left=wp(B.LeftArm).sub(wp(B.RightArm)).setY(0).normalize(),fwd=new V().crossVectors(left,up).normalize();
  const mus=v3dMusRig(root,fwd,left);
  const legM=wp(B.LeftUpLeg).distanceTo(wp(B.LeftLeg))+wp(B.LeftLeg).distanceTo(wp(B.LeftFoot)),R0=pose3(AN({}),{an:['hp',[50,46]]});
  const sc=legM/(len3(sub3(R0.knL,R0.hpL))+len3(sub3(R0.anL,R0.knL)));
  // długości segmentów jak w aplikacji (wtedy dłonie, stopy i sprzęt są dokładnie tam, gdzie w animacji 2D)
  const fit=(child,a,b)=>{const c=B[child];if(!c)return;root.updateMatrixWorld(true);const cur=wp(c).distanceTo(wp(c.parent));if(cur>1e-6)c.position.multiplyScalar(len3(sub3(R0[b],R0[a]))*sc/cur)};
  const tor=()=>{root.updateMatrixWorld(true);const h=wp(B.LeftUpLeg).add(wp(B.RightUpLeg)).multiplyScalar(.5),s=wp(B.LeftArm).add(wp(B.RightArm)).multiplyScalar(.5);return h.distanceTo(s)};
  const kT=len3(sub3(R0.sh,R0.hp))*sc/tor();['Spine','Spine1','Spine2','Neck','LeftShoulder','RightShoulder'].forEach(n=>B[n].position.multiplyScalar(kT));
  // szerokość barków i bioder: przesunięcie stawów w bok (w układzie świata), tak jak w aplikacji
  const moveTo=(b,w)=>{root.updateMatrixWorld(true);b.position.copy(b.parent.worldToLocal(w.clone()))};
  const widen=(L,R,a,b)=>{root.updateMatrixWorld(true);const d=(len3(sub3(R0[a],R0[b]))*sc-wp(B[L]).distanceTo(wp(B[R])))/2,pL=wp(B[L]).add(left.clone().multiplyScalar(d)),pR=wp(B[R]).add(left.clone().multiplyScalar(-d));moveTo(B[L],pL);moveTo(B[R],pR)};
  widen('LeftArm','RightArm','shL','shR');widen('LeftUpLeg','RightUpLeg','hpL','hpR');
  [['L','Left'],['R','Right']].forEach(([s,X])=>{fit(X+'Leg','hp'+s,'kn'+s);fit(X+'Foot','kn'+s,'an'+s);fit(X+'ForeArm','sh'+s,'el'+s);fit(X+'Hand','el'+s,'wr'+s)});
  root.updateMatrixWorld(true);
  const CH=[['Hips','Spine'],['Spine','Spine1'],['Spine1','Spine2'],['Spine2','Neck'],['Neck','Head'],['Head','HeadTop_End']];
  ['Left','Right'].forEach(X=>CH.push([X+'Shoulder',X+'Arm'],[X+'Arm',X+'ForeArm'],[X+'ForeArm',X+'Hand'],[X+'Hand',X+'HandMiddle1'],[X+'UpLeg',X+'Leg'],[X+'Leg',X+'Foot'],[X+'Foot',X+'ToeBase']));
  const down=new V(0,-1,0),rest={};
  CH.forEach(([b,c])=>{if(!B[b]||!B[c])return;const dir=wp(B[c]).sub(wp(B[b])).normalize();
    const ref=/(Arm|Leg|UpLeg)$/.test(b)&&!/ForeArm/.test(b)?fwd:/ForeArm|Hand$/.test(b)?down:/Foot|Shoulder/.test(b)?up:left;
    rest[b]={wq:wq(B[b]),Br:v3dBasis(dir,ref.clone())}});
  const fp=wp(B.LeftToeBase).sub(wp(B.LeftFoot)).normalize(),footPitch=Math.asin(Math.max(-1,Math.min(1,-fp.y)));
  // palce: oś, która zgina każdy człon w stronę dłoni (w T-pozie dłoń patrzy w dół)
  const fing=[],AX=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a=>new V(...a));
  ['Left','Right'].forEach(X=>['Index','Middle','Ring','Pinky','Thumb'].forEach(f=>[1,2,3].forEach(i=>{const b=B[X+'Hand'+f+i],c=B[X+'Hand'+f+(i+1)];if(!b||!c)return;
    const q0=b.quaternion.clone();let best=AX[0],bs=-9;AX.forEach(ax=>{b.quaternion.copy(q0);b.rotateOnAxis(ax,.6);b.updateMatrixWorld(true);const s=wp(c).sub(wp(b)).normalize().dot(down);if(s>bs){bs=s;best=ax}});
    b.quaternion.copy(q0);b.updateMatrixWorld(true);fing.push({b,q0,ax:best,ang:f==='Thumb'?[0,.45,.55][i-1]:[.95,1.15,.9][i-1]})})));
  const hipOff=wp(B.Hips).sub(wp(B.LeftUpLeg).add(wp(B.RightUpLeg)).multiplyScalar(.5));
  return {root,B,rest,CH,fwd,up,left,sc,footPitch,fing,mus,ankY:(wp(B.LeftFoot).y+wp(B.RightFoot).y)/2,hipOff};
}
// mięśnie na postaci: każdy wierzchołek powierzchni przypisany do grupy mięśni (te same grupy co w trybie Anatomia),
// po kości, która go porusza, i po położeniu względem tej kości (przód/tył/bok) w pozycji spoczynkowej
const V3DBASE='#d5d9e0'; // kolor postaci, na nim kolory pracujących mięśni
function v3dMusRig(root,fwd,left){
  const T=THREE,V=T.Vector3;let surf=null;root.traverse(o=>{if(o.isSkinnedMesh&&/Surface/.test(o.name))surf=o});if(!surf)return null;
  const geo=surf.geometry,pos=geo.attributes.position,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,bones=surf.skeleton.bones,n=pos.count;
  const nm=b=>b.name.replace('mixamorig:','').replace('mixamorig',''),bp={};
  bones.forEach((b,i)=>{bp[nm(b)]=new V().setFromMatrixPosition(surf.skeleton.boneInverses[i].clone().invert())});
  const grp={},add=(g,i)=>(grp[g]=grp[g]||[]).push(i),v=new V(),cmp=(at,i,k)=>k===0?at.getX(i):k===1?at.getY(i):k===2?at.getZ(i):at.getW(i);
  for(let i=0;i<n;i++){
    let bi=0,bw=-1;for(let k=0;k<4;k++){const w=cmp(sw,i,k);if(w>bw){bw=w;bi=cmp(si,i,k)}}
    const bn=nm(bones[bi]);v.fromBufferAttribute(pos,i).applyMatrix4(surf.bindMatrix);
    const side=/^Left/.test(bn)?1:/^Right/.test(bn)?-1:0,base=bn.replace(/^(Left|Right)/,'');
    const ax=(A,Bn)=>{const a=bp[A],b=bp[Bn],d=b.clone().sub(a),L2=d.lengthSq(),t=v.clone().sub(a).dot(d)/L2,r=v.clone().sub(a).sub(d.clone().multiplyScalar(t)),l=r.length()||1;
      return {t,f:r.dot(fwd)/l,u:r.y/l,o:r.dot(left)*(side||1)/l}};
    const X=side>0?'Left':'Right';
    if(base==='UpLeg'){const r=ax(X+'UpLeg',X+'Leg');add(r.f>.35?'quads':r.f<-.35?'hams':r.o<0?'add':'quads',i)}
    else if(base==='Leg'){const r=ax(X+'Leg',X+'Foot');if(r.f<-.2)add('calves',i)}
    else if(base==='Arm'){const r=ax(X+'Arm',X+'ForeArm');add(r.t<.32?(r.f>.4?'dF':r.f<-.4?'dR':'dS'):(r.f>0?'biceps':'triceps'),i)}
    else if(base==='ForeArm')add('fore',i);
    else if(/^(Hips|Spine|Spine1|Spine2|Neck|Shoulder)$/.test(base)){
      // tułów po wysokości: miednica, talia, dolna i górna część klatki; przód/bok/tył względem osi kręgosłupa
      const c=bp.Spine1,f=v.clone().sub(c).dot(fwd),z=v.clone().sub(c).dot(left),l=Math.hypot(f,z)||1,fr=f/l,sd=Math.abs(z)/l,y=v.y;
      const yH=bp.Hips.y+.03,y1=bp.Spine1.y,y2=bp.Spine2.y,yM=(y1+y2)/2;
      if(base==='Neck'||base==='Shoulder'){add(fr<.1?'traps':'pecs',i);continue}
      if(y<yH){add(fr>.1?'abs':fr<-.1?'glutes':'obl',i);continue}
      if(y<y1){add(fr>.45?'abs':fr<-.45?(sd<.5?'erect':'lats'):(fr<0?'lats':'obl'),i);continue}
      if(y<y2+.04){add(fr>.35?(y>yM?'pecs':'abs'):fr<-.35?(sd<.45?'traps':'lats'):'lats',i);continue}
      add(fr>.15?'pecs':'traps',i)}
  }
  const G={};Object.entries(grp).forEach(([g,l])=>G[g]=Uint32Array.from(l));
  const bc=new T.Color(V3DBASE),col=new Float32Array(n*3);for(let i=0;i<n;i++){col[i*3]=bc.r;col[i*3+1]=bc.g;col[i*3+2]=bc.b}geo.setAttribute('color',new T.BufferAttribute(col,3));
  surf.material.vertexColors=true;surf.material.needsUpdate=true;
  return {surf,grp:G,col,attr:geo.attributes.color,cur:{}};
}
// rodzaj pracy grup mięśni w ćwiczeniu: jak w trybie Anatomia (długość włókien od pozycji startowej do końcowej, waga: główne, pomocnicze, stabilizujące)
function v3dMusPlan(D){
  const name=D.name,a=D.a,g=GX(name);if(!g)return null;const p=g[0]||[],s=g[1]||[],syn=new Set(MSYN[patOf(name)]||[]);
  const [PA0,PB0]=animPoses(D.key),gr=D.gr,hang=/^(dead|hinge|squat|glute)$/.test(patOf(name)||'');
  const FA=anatFrames(PA0,a.sup,gr[0],hang),FB=anatFrames(PB0,a.sup,gr[1],hang),len=q=>q.slice(1).reduce((t,x,i)=>t+len3(sub3(x,q[i])),0);
  const stOf=dl=>Math.abs(dl)<.03?'iso':dl<0?'con':'ecc',votes={},synG=new Set();
  MUSC.forEach(([id,m,pts,w,deep])=>{if(!m)return;if(syn.has(id))synG.add(m);if(deep)return;const LA=len(pts.map(sp=>anatPt(FA,'L',sp))),LB=len(pts.map(sp=>anatPt(FB,'L',sp)));(votes[m]=votes[m]||[]).push(stOf((LB-LA)/LA))});
  FANS.forEach(fan=>{const A=fanMesh(FA,'L',fan),B=fanMesh(FB,'L',fan);(votes[fan[0]]=votes[fan[0]]||[]).push(...A.lens.map((L,i)=>stOf((B.lens[i]-L)/L)))});
  const tag={};(a.su||[]).forEach(([t],i)=>stepMuscles(t).forEach(m=>{if(tag[m]==null)tag[m]=i}));
  const plan={};Object.keys(votes).forEach(m=>{const c={};votes[m].forEach(x=>c[x]=(c[x]||0)+1);const st1=Object.entries(c).sort((x,y)=>y[1]-x[1])[0][0];
    plan[m]={wk:p.includes(m)?1:s.includes(m)?2:synG.has(m)?3:0,st1,tag:tag[m]}});
  // pośladkowy wielki prostuje biodro: skraca się, gdy kąt między tułowiem a udem rośnie (wachlarz włókien bywa tu niejednoznaczny)
  const hip=J=>{const u=nrm3(sub3(J.sh,J.hp)),t=nrm3(sub3(J.knL,J.hpL));return Math.acos(Math.max(-1,Math.min(1,dot3(u,t))))*180/Math.PI},dh=hip(PB0)-hip(PA0);
  if(plan.glutes&&Math.abs(dh)>8)plan.glutes.st1=dh>0?'con':'ecc';
  return plan;
}
function v3dMusAt(D,m,t){const P=D.mus&&D.mus[m];if(!P)return 'rest';const TL=D.TL,inv=x=>x==='iso'?'iso':x==='con'?'ecc':'con';
  let st='rest';if(P.tag!=null&&t>=TL.steps[P.tag][0])st='iso';
  if(!P.wk){if(P.tag!=null&&t>=TL.setEnd)st='rest';return st}
  if(t>=TL.setEnd)st='iso';
  TL.p1.forEach(([s1,e1])=>{if(t>=s1&&t<e1)st=P.st1});TL.p2.forEach(([s2,e2])=>{if(t>=s2&&t<e2)st=inv(P.st1)});
  if(t>=TL.retStart)st='rest';return st}
function v3dMusPaint(M,D,t,dt){
  const R=M.mus;if(!R)return;const T=THREE,on=V3D.mus!==false,base=new T.Color(V3DBASE);let dirty=false;
  const cs=getComputedStyle(document.body),cc=(v,d)=>new T.Color(cs.getPropertyValue(v).trim()||d).convertSRGBToLinear(),C={con:cc('--m-con','#D7192F'),ecc:cc('--m-ecc','#F5A300'),iso:cc('--m-iso','#7B3FBF')};
  Object.entries(R.grp).forEach(([m,idx])=>{
    const st=on?v3dMusAt(D,m,t):'rest',P=D.mus&&D.mus[m],k=st==='rest'||!P?0:P.wk===1?1:P.wk===2?.8:P.wk===3?.6:.85;
    const tg=st==='rest'?base.clone():base.clone().lerp(C[st],k),cur=R.cur[m]||(R.cur[m]=base.clone());
    if(cur.equals(tg))return;cur.lerp(tg,Math.min(1,dt*12+.02));if(Math.abs(cur.r-tg.r)+Math.abs(cur.g-tg.g)+Math.abs(cur.b-tg.b)<.01)cur.copy(tg);
    for(let j=0;j<idx.length;j++){const o=idx[j]*3;R.col[o]=cur.r;R.col[o+1]=cur.g;R.col[o+2]=cur.b}dirty=true});
  if(dirty)R.attr.needsUpdate=true;
}
function v3dBasis(d,r){const T=THREE;d=d.clone().normalize();r=r.clone().sub(d.clone().multiplyScalar(r.dot(d)));if(r.lengthSq()<1e-8)r=Math.abs(d.y)<.9?new T.Vector3(0,1,0):new T.Vector3(1,0,0);r.normalize();return new T.Matrix4().makeBasis(d,r,new T.Vector3().crossVectors(d,r))}
// punkt aplikacji (x do przodu, y w górę, z w lewo; 1 j. ≈ 2 cm) -> świat 3D; podłoga aplikacji (-3) leży na y=0
function v3dW(M,p,cx){const T=THREE;return M.fwd.clone().multiplyScalar((p[0]-cx)*M.sc).add(new T.Vector3(0,p[1]*M.sc+M.ankY,0)).add(M.left.clone().multiplyScalar((p[2]||0)*M.sc))}
function v3dApply(M,D,st){
  const T=THREE,V=T.Vector3;let J=st.J;
  const W=p=>v3dW(M,p,D.cx),wp=b=>b.getWorldPosition(new V());
  // chwyt gryfu: gryf leży w dłoni u nasady palców (ok. 7 cm od nadgarstka, 2,5 cm w stronę wnętrza), palce go obejmują;
  // nachwytem kciuki po wewnętrznej stronie (do środka gryfu), podchwytem po zewnętrznej
  const g0=D.gr[0]+(D.gr[1]-D.gr[0])*st.f,GP=3.6,PO=1.3;V3D.barOff=null;
  const pb=D.pr.find(p=>p[0]==='bar'||p[0]==='hbar'),line=D.st.find(e=>e[0]==='line'),hold=(D.a.A&&D.a.A.hold)||(D.a.B&&D.a.B.hold);
  const barG=!!(pb||hold)&&!D.pr.some(p=>/^db|hex/.test(p[0]))&&Math.abs(g0)>40;
  const palmW=(s,Jx)=>{const f=W(Jx['wr'+s]).sub(W(Jx['el'+s])).normalize(),t=M.left.clone().multiplyScalar((s==='L'?-1:1)*(g0<0?1:-1));t.sub(f.clone().multiplyScalar(t.dot(f)));
    if(t.lengthSq()<1e-4)return null;t.normalize();return s==='L'?new V().crossVectors(f,t):new V().crossVectors(t,f)};
  const toApp=p=>[p.dot(M.fwd),p.y,p.dot(M.left)];
  if(barG&&!J._free){
    const grip=(s,Jx)=>{const p=palmW(s,Jx);return p?v3(nrm3(sub3(Jx['wr'+s],Jx['el'+s])).map(x=>x*GP),toApp(p),PO):null};
    if(pb&&/^wr/.test(pb[1]||'')){ // gryf w dłoniach: przesuwamy gryf (tylko w 3D), talerze nie schodzą pod podłogę
      const gL=grip('L',J),gR=grip('R',J);if(gL&&gR){const fL=nrm3(sub3(J.wrL,J.elL)),fR=nrm3(sub3(J.wrR,J.elR));
        let o=sub3(mid3(gL,gR),mid3(fL,fR).map(x=>x*GRIPD));const c=barAt(J,pb[1],pb[2]);if(pb[0]==='bar'&&c[1]+o[1]<PLATE-3+.3)o[1]=PLATE-3+.3-c[1];V3D.barOff=o}}
    else{ // gryf na barkach/biodrach lub drążek: dłonie do gryfu
      const c=pb?barAt(J,pb[1],pb[2]):line?line[1]:null;
      if(c){J=Object.assign({},J);const dl=[];
        ['L','R'].forEach(s=>{const wr=J['wr'+s],el=J['el'+s],sh=J['sh'+s],bp=[c[0],c[1],wr[2]];if(len3(sub3(wr,bp))>16)return;
          const u=nrm3(sub3(bp,el)),pa=palmW(s,J),tg=pa?v3(v3(bp,u,-GP),toApp(pa),-PO):v3(bp,u,-GP);
          if(!pb){dl.push(sub3(tg,wr));return}
          // dwa odcinki (ramię, przedramię) do nadgarstka; łokieć po tej samej stronie co w animacji
          const L1=len3(sub3(el,sh)),L2=len3(sub3(wr,el)),dv=sub3(tg,sh),d=Math.min(len3(dv),L1+L2-.01),uu=nrm3(dv),aa=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-aa*aa));
          const pp=perp3(sub3(el,sh),uu),pl=len3(pp),pn=pl>1e-6?pp.map(x=>x/pl):[0,-1,0],e2=v3(v3(sh,uu,aa),pn,h);J['el'+s]=e2;J['wr'+s]=v3(e2,nrm3(sub3(tg,e2)),L2)});
        // zwis na drążku: całe ciało przesunięte tak, żeby dłonie objęły drążek
        if(!pb&&dl.length){const o=dl.reduce((s,x)=>v3(s,x,1/dl.length),[0,0,0]);Object.keys(J).forEach(k=>{if(Array.isArray(J[k])&&J[k].length===3)J[k]=v3(J[k],o)})}}}
  }
  const g=g0,F=anatFrames(J,D.a.sup,g,0),phi=(90-g)*d2r,v=(a,b)=>W(J[b]).sub(W(J[a])),vec=x=>M.fwd.clone().multiplyScalar(x[0]).add(new V(0,x[1],0)).add(M.left.clone().multiplyScalar(x[2]));
  const zt=vec(F.zt),hipL=v('hpR','hpL'),tg={Hips:[v('hp','s1'),hipL],Spine:[vec(F.segs[1].d),hipL.clone().add(zt)],Spine1:[vec(F.segs[2].d),zt],Spine2:[vec(F.segs[2].d),zt],Neck:[vec(F.segs[3].d),zt],Head:[vec(F.segs[3].d),zt]};
  V3D.palm={};
  [['L','Left'],['R','Right']].forEach(([s,X])=>{const S=F.side[s];let palm=vec(nrm3(v3(S.fa.fr.map(x=>x*Math.cos(phi)),S.fa.lat,-Math.sin(phi))));
    if(barG){const p=palmW(s,J);if(p)palm=p}
    V3D.palm[s]=palm;
    const fd=v('an'+s,'to'+s).normalize(),upp=new V(0,1,0).sub(fd.clone().multiplyScalar(fd.y)).normalize();
    tg[X+'Shoulder']=[v('sh','sh'+s),vec(F.segs[2].d)];tg[X+'Arm']=[v('sh'+s,'el'+s),vec(S.hum.fr)];tg[X+'ForeArm']=[v('el'+s,'wr'+s),palm];
    tg[X+'Hand']=[barG?v('el'+s,'wr'+s):vec(sub3(S.hand[1],S.hand[0])),palm];tg[X+'UpLeg']=[v('hp'+s,'kn'+s),vec(S.fem.fr)];tg[X+'Leg']=[v('kn'+s,'an'+s),vec(S.tib.fr)];
    tg[X+'Foot']=[fd.clone().multiplyScalar(Math.cos(M.footPitch)).sub(upp.clone().multiplyScalar(Math.sin(M.footPitch))),v('an'+s,'kn'+s)]});
  // od korzenia w dół: obrót = baza docelowa · (baza spoczynkowa)ᵀ · obrót spoczynkowy
  const cur={},key=b=>b.name.replace('mixamorig:','').replace('mixamorig','');
  M.CH.forEach(([b])=>{const r=M.rest[b],bb=M.B[b],t=tg[b];if(!r||!t)return;
    const Rd=new T.Matrix4().multiplyMatrices(v3dBasis(t[0],t[1]),r.Br.clone().transpose()),q=new T.Quaternion().setFromRotationMatrix(Rd).multiply(r.wq);
    const pq=cur[key(bb.parent)]||bb.parent.getWorldQuaternion(new T.Quaternion());bb.quaternion.copy(pq.clone().invert().multiply(q));cur[b]=q});
  const gp=J.grip??(D.pr.some(p=>/^wr/.test(p[1]||''))||D.a.A&&D.a.A.hold||D.a.B&&D.a.B.hold?1:.25);M.fing.forEach(f=>{f.b.quaternion.copy(f.q0);f.b.rotateOnAxis(f.ax,f.ang*gp)});
  // biodra: środek stawów biodrowych w punkcie bioder z animacji
  const par=M.B.Hips.parent;M.root.updateMatrixWorld(true);
  const hp=wp(M.B.LeftUpLeg).add(wp(M.B.RightUpLeg)).multiplyScalar(.5),d=W(J.hp).sub(hp);M.B.Hips.position.copy(par.worldToLocal(wp(M.B.Hips).add(d)));M.root.updateMatrixWorld(true);
  V3D.J=J;V3D.F=F;
}
// sprzęt: stałe elementy (ławki, drążki, bloczki) i ciężary w dłoniach
const V3DCOL={steel:'#c9ced6',plate:'#20232a',frame:'#4a505c',pad:'#2b2f38',cable:'#9aa3b2'};
function v3dScene(M,D){
  const T=THREE,V=T.Vector3,g=new T.Group(),W=p=>v3dW(M,p,D.cx),mat=c=>new T.MeshStandardMaterial({color:c,roughness:.6,metalness:c===V3DCOL.steel?.8:.1});
  const cyl=(p,q,r,c)=>{const a=W(p),b=W(q),m=new T.Mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),16),mat(c));m.position.copy(a.clone().add(b).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize());m.castShadow=true;return m};
  D.st.forEach(e=>{
    if(e[0]==='box'){const [x0,x1,y0,y1,z0,z1]=e.slice(1),y00=y0<=0?-3:y0,a=W([x0,y00,z0]),b=W([x1,y1,z1]);if(y0<=0)a.y=0;const s=b.clone().sub(a);
      const m=new T.Mesh(new T.BoxGeometry(Math.abs(s.dot(M.fwd)),Math.abs(s.y),Math.abs(s.dot(M.left))),mat(y1-y0<6?V3DCOL.pad:V3DCOL.frame));m.position.copy(a.clone().add(b).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new V(1,0,0),M.fwd);m.castShadow=m.receiveShadow=true;g.add(m)}
    if(e[0]==='quad'&&D.key!=='legpress'){const q=e[1],c=q.reduce((s,p)=>v3(s,p,.25),[0,0,0]),u=sub3(q[1],q[0]),w=sub3(q[3],q[0]),n=nrm3(cross3(u,w));
      if(n[1]<0)n.forEach((x,i)=>n[i]=-x);
      const m=new T.Mesh(new T.BoxGeometry(len3(w)*M.sc,2.2*M.sc,len3(u)*M.sc),mat(V3DCOL.pad));const bx=W(v3(c,w,.5)).sub(W(c)).normalize(),bz=W(v3(c,u,.5)).sub(W(c)).normalize(),by=new V().crossVectors(bz,bx).normalize();
      m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(bx,by,bz));m.position.copy(W(v3(c,n,-1.1)));m.castShadow=m.receiveShadow=true;g.add(m)}
    if(e[0]==='line')g.add(cyl(e[1],e[2],.016,V3DCOL.steel));
    if(e[0]==='dot'){const m=new T.Mesh(new T.SphereGeometry(.035,16,12),mat(V3DCOL.frame));m.position.copy(W(e[1]));g.add(m)}
  });
  return g;
}
// ciężary: bryły tworzone raz, ustawiane w każdej klatce
function v3dProps(M,D,st,G){
  const T=THREE,V=T.Vector3,W=p=>v3dW(M,p,D.cx),J=st.J,JA=J._free?st.A:J,sc=M.sc;
  if(!G.userData.made){G.userData.made=1;G.userData.items=[]}
  const it=G.userData.items;let n=0;
  const get=(kind,mk)=>{let o=it[n];if(!o||o.userData.kind!==kind){o=mk();o.userData.kind=kind;if(it[n])G.remove(it[n]);it[n]=o;G.add(o)}n++;return o};
  const MT=V3D.mt||(V3D.mt={steel:new T.MeshStandardMaterial({color:V3DCOL.steel,metalness:.8,roughness:.3}),cable:new T.MeshStandardMaterial({color:V3DCOL.cable}),ball:new T.MeshStandardMaterial({color:'#2a2e36',roughness:.5}),rope:new T.MeshStandardMaterial({color:'#2b2d31',roughness:.9})});
  const steel=MT.steel,pl=G.userData.pm||(G.userData.pm=new T.MeshStandardMaterial({color:V3DCOL.plate,roughness:.6,transparent:true}));
  const rod=(p,q,r,m)=>{const o=get('rod'+r,()=>new T.Mesh(new T.CylinderGeometry(1,1,1,14),m||steel));const a=W(p),b=W(q);o.scale.set(r,a.distanceTo(b),r);o.position.copy(a.add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new V(0,1,0),W(q).sub(W(p)).normalize());o.castShadow=true};
  const disk=(c,r,h,m)=>{const o=get('disk',()=>new T.Mesh(new T.CylinderGeometry(1,1,1,36),m||pl));o.scale.set(r,h,r);o.position.copy(W(c));o.quaternion.setFromUnitVectors(new V(0,1,0),M.left);o.castShadow=true};
  D.pr.forEach(([k,j,o])=>{const JJ=/^wr/.test(j||'')?JA:J;
    if(k==='bar'||k==='hbar'){let c=barAt(JJ,j,o);const w=k==='bar'?BARW:22;
      if(/^wr/.test(j||'')&&V3D.barOff&&!J._free)c=v3(c,[V3D.barOff[0],V3D.barOff[1],0]);
      rod(v3(c,[0,0,-w]),v3(c,[0,0,w]),k==='bar'?.014:.012);
      if(k==='bar')[-1,1].forEach(s=>PLZ.forEach(z=>disk(v3(c,[0,0,s*z]),PLATE*sc,2.2*sc)));return}
    if(k==='db'||k==='db1'||k==='hex'){propGeom(k,JJ,D.a,D.name,st.f,D.key,j).forEach(q=>{if(q.pl){disk(q.pl,PLATE*sc,2.2*sc);return}
      if(q.r){const s=get('ball',()=>new T.Mesh(new T.SphereGeometry(1,20,14),MT.ball));s.scale.setScalar(q.r*sc);s.position.copy(W(q.p));s.castShadow=true;return}
      rod(q.p,q.q,Math.max(.012,q.w*sc*.5))});return}
    if(k==='cable'){const c=[o[0],o[1],o[2]||0];let h=JJ[j]||mid3(JJ.wrL,JJ.wrR);const hk=D.hk;
      if(hk){const gp=X=>propGeom('db1',JJ,D.a,D.name,st.f,D.key,'wr'+X)[0],tw=p=>nrm3(sub3(c,p)),ball=(p,r,m)=>{const s=get('ball',()=>new T.Mesh(new T.SphereGeometry(1,16,12),m));s.scale.setScalar(r);s.position.copy(W(p));s.castShadow=true};
        if(hk==='d'){const G=gp(j==='wrR'?'R':'L'),m=mid3(G.p,G.q);h=v3(m,tw(m),6.5);rod(G.p,G.q,.012);rod(G.p,h,.006);rod(G.q,h,.006)}
        if(hk==='v'){const A=gp('L'),B=gp('R'),m=mid3(mid3(A.p,A.q),mid3(B.p,B.q)),u=tw(m),eL=v3(mid3(A.p,A.q),u,4.5),eR=v3(mid3(B.p,B.q),u,4.5);h=v3(mid3(eL,eR),u,1.5);
          rod(eL,eR,.011);[[A,eL],[B,eR]].forEach(([G,e])=>{rod(G.p,G.q,.012);rod(G.p,e,.007);rod(G.q,e,.007)})}
        if(hk==='rope'){const A=gp('L'),B=gp('R'),m=mid3(mid3(A.p,A.q),mid3(B.p,B.q));h=v3(m,tw(m),9);
          [A,B].forEach(G=>{const n=len3(sub3(G.p,h))<len3(sub3(G.q,h))?G.p:G.q,f=n===G.p?G.q:G.p,e=v3(f,sub3(f,n),.3);rod(h,n,.011,MT.rope);rod(n,e,.011,MT.rope);ball(e,.017,MT.ball)})}
        if(hk==='bar'){h=barAt(JJ,'wr',[0,0]);rod(v3(h,[0,0,-14]),v3(h,[0,0,14]),.012);[-1,1].forEach(s=>ball(v3(h,[0,0,s*14]),.014,MT.ball))}}
      rod(c,h,.004,MT.cable);return}
    if(k==='lm'){const c=[o[0],o[1],o[2]||0],e=v3(JJ[j],sub3(JJ[j],c),.18);rod(c,e,.022);return}
    if(k==='wheel'){disk(barAt(JJ,'wr',[0,0]),5*sc,3*sc);rod(v3(barAt(JJ,'wr',[0,0]),[0,0,-7]),v3(barAt(JJ,'wr',[0,0]),[0,0,7]),.012);return}
  });
  for(let i=n;i<it.length;i++)it[i].visible=false;for(let i=0;i<n;i++)it[i].visible=true;
}
// maszyny w 3D: rama, podpory siedzisk, wyciągi z bloczkiem i stosem ciężarów, dźwignie, sanki i platformy ruszające się z ciałem
const V3DMK=['hack','legpress','addu','revflyM','mrow','legcurl','legcurlS','pulldown','pulldownN','crow','facepull','ext','bayes','chop','pullup','pullupN','legraise','dip','rope','landmine','pushup'];
function v3dMach(M,D){
  const T=THREE,V=T.Vector3,g=new T.Group(),dyn=[],sc=M.sc,W=p=>v3dW(M,p,D.cx),O=W([0,0,0]),Wd=v=>W(v).sub(O),key=D.key;
  g.userData.dyn=dyn;if(!V3DMK.includes(key)&&!D.pr.some(x=>x[0]==='cable'))return g;
  const MM=V3D.mm||(V3D.mm={fr:new T.MeshStandardMaterial({color:'#3a404b',metalness:.55,roughness:.45}),pad:new T.MeshStandardMaterial({color:V3DCOL.pad,roughness:.75}),
    st:new T.MeshStandardMaterial({color:V3DCOL.steel,metalness:.8,roughness:.3}),wt:new T.MeshStandardMaterial({color:'#17191e',metalness:.35,roughness:.5}),
    pin:new T.MeshStandardMaterial({color:'#D7192F',roughness:.5}),wtP:new T.MeshStandardMaterial({color:'#17191e',metalness:.35,roughness:.5,transparent:true})});
  const BX=new T.BoxGeometry(1,1,1),CY=new T.CylinderGeometry(1,1,1,20);
  const mk=(geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=true;g.add(o);return o};
  // prostopadłościan o środku c i osiach a, b (jednostki aplikacji)
  const setBox=(o,c,a,b,la,lb,lc)=>{const X=Wd(a).normalize(),Y0=Wd(b),Y=Y0.sub(X.clone().multiplyScalar(Y0.dot(X))).normalize(),Z=new V().crossVectors(X,Y);
    o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));o.scale.set(la*sc,lb*sc,lc*sc);o.position.copy(W(c))};
  const box=(x0,x1,y0,y1,z0,z1,m=MM.fr)=>{const o=mk(BX,m);setBox(o,[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],[1,0,0],[0,1,0],Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0));return o};
  const setTube=(o,p,q,r)=>{const a=W(p),b=W(q);o.scale.set(r*sc,Math.max(1e-4,a.distanceTo(b)),r*sc);o.position.copy(a.clone().add(b).multiplyScalar(.5));const d=b.sub(a);if(d.lengthSq()>1e-12)o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())};
  const tube=(p,q,r=1.6,m=MM.fr)=>{const o=mk(CY,m);setTube(o,p,q,r);return o};
  const post=(x,z,y1,y0=0,w=4)=>box(x-w/2,x+w/2,y0,y1,z-w/2,z+w/2);
  const dtube=(pf,qf,r=1.6,m=MM.fr)=>{const A=D.SPL[0].P,o=tube(pf(A),qf(A),r,m);dyn.push(J=>setTube(o,pf(J),qf(J),r));return o};
  const dbox=(f,m=MM.fr)=>{const o=mk(BX,m);const s=J=>{const b=f(J);setBox(o,b.c,b.a,b.b,b.la,b.lb,b.lc)};s(D.SPL[0].P);dyn.push(s);return o};
  const disk=(c,r,h,m=MM.wt)=>tube(v3(c,[0,0,-h/2]),v3(c,[0,0,h/2]),r,m);
  const ddisk=(cf,r,h,m=MM.wtP)=>dtube(J=>v3(cf(J),[0,0,-h/2]),J=>v3(cf(J),[0,0,h/2]),r,m);
  const P0=D.SPL[0].P,nodes=D.SPL.map(s=>s.P),far=f=>nodes.reduce((b,P)=>len3(sub3(f(P),f(P0)))>len3(sub3(f(b),f(P0)))?P:b,P0);
  const mid=(J,a,b)=>mid3(J[a],J[b]),zs=(p,z)=>[p[0],p[1],z];
  // stos ciężarów z prowadnicami; płytki nad bolcem podnoszą się o lift(J)
  const stack=(x,z,ax,lift)=>{const hw=10,hd=5.5,H=104,[wx,wz]=ax==='z'?[hd,hw]:[hw,hd];
    box(x-wx-3,x+wx+3,0,3,z-wz-3,z+wz+3);box(x-wx-3,x+wx+3,H,H+4,z-wz-3,z+wz+3);
    [-1,1].forEach(s=>post(ax==='z'?x:x+s*(wx+1.5),ax==='z'?z+s*(wz+1.5):z,H,3,3));
    [-1,1].forEach(s=>tube(ax==='z'?[x,3,z+s*5]:[x+s*5,3,z],ax==='z'?[x,H,z+s*5]:[x+s*5,H,z],.45,MM.st));
    const N=12,NL=5,pl=[];for(let i=0;i<N;i++)pl.push(mk(BX,MM.wt));const cap=mk(BX,MM.st),rod=mk(CY,MM.st),pin=mk(CY,MM.pin);
    const set=y=>{pl.forEach((o,i)=>{const yy=3+i*2.9+1.3+(i>=N-NL?y:0);setBox(o,[x,yy,z],[1,0,0],[0,1,0],wx*1.84,2.5,wz*1.84)});
      const top=3+N*2.9+y;setBox(cap,[x,top+1,z],[1,0,0],[0,1,0],wx*1.2,2,wz*1.2);setTube(rod,[x,3+(N-NL)*2.9+y-3,z],[x,top+10,z],.5);
      const py=3+(N-NL)*2.9+1.3+y,pd=ax==='z'?[1,0,0]:[0,0,1],pe=ax==='z'?wx:wz;setTube(pin,v3([x,py,z],pd,pe*.6),v3([x,py,z],pd,pe+3),.55)};
    set(0);dyn.push(J=>set(Math.max(0,Math.min(40,lift(J)))))};
  // podpory: siedzisko bez nóżki dostaje słupek, pionowa poduszka belkę do przodu
  const ST=(D.st||[]).filter(e=>e[0]==='box'),HP=P0.hp;
  ST.forEach(e=>{const [x0,x1,y0,y1,z0,z1]=e.slice(1);if(y0<=2)return;
    if(ST.some(f=>f!==e&&f[1]<x1&&f[2]>x0&&f[4]>=y0-1.5&&f[4]<=y0+1.5))return;
    const cx=(x0+x1)/2,cz=(z0+z1)/2,tall=y1-y0>10;
    if(key==='pulldown'||key==='pulldownN'){box(x1,x1+12,y0+.5,y1-.5,-3,3);post(x1+12,0,y1,0,5);return}
    if(key==='legcurlS'&&!tall){box(cx-3,cx+3,y0+.5,y1-.5,z0,-20);post(cx,-20,y1,0,5);return}
    if(tall){const s=cx>HP[0]?1:-1,xe=s>0?Math.max(x1+30,cx+30):Math.min(x0-14,cx-14),ym=(y0+y1)/2;box(Math.min(cx,xe),Math.max(cx,xe),ym-2.5,ym+2.5,cz-2.5,cz+2.5);post(xe,cz,ym+2.5,0,5);return}
    const n=x1-x0>30?[x0+3,x1-3]:[cx];n.forEach(x=>post(x,cz,y0,0,4));box(x0+2,x1-2,0,2.5,cz-8,cz+8)});
  // wyciąg: bloczek w punkcie zaczepu, kolumna za nim, stos ciężarów przy kolumnie
  D.pr.filter(x=>x[0]==='cable').forEach(([,j,o])=>{const c=[o[0],o[1],o[2]||0],hand=J=>J[j]||mid(J,'wrL','wrR');
    let dx=c[0]-HP[0],dz=c[2]-HP[2],L=Math.hypot(dx,dz);const over=L<20;if(over){dx=1;dz=0;L=1}dx/=L;dz/=L;
    const off=over?32:8,px=c[0]+dx*off,pz=c[2]+dz*off,H=Math.max(112,c[1]+8),ax=Math.abs(dx)>=Math.abs(dz)?'z':'x';
    post(px,pz,H,0,6);box(px-9,px+9,0,2.5,pz-9,pz+9);
    tube([px,c[1],pz],c,1.4);const pa=[-dz,0,dx];tube(v3(c,pa,-1),v3(c,pa,1),3.2,MM.st);tube(v3(c,pa,-1.4),v3(c,pa,1.4),1,MM.fr);
    const Ls=nodes.map(P=>len3(sub3(hand(P),c))),Lmin=Math.min(...Ls);
    stack(px+dx*14,pz+dz*14,ax,J=>(len3(sub3(hand(J),c))-Lmin)*.5);box(Math.min(px,px+dx*14)-2,Math.max(px,px+dx*14)+2,H-4,H,Math.min(pz,pz+dz*14)-2,Math.max(pz,pz+dz*14)+2)});
  // dźwignia uginania nóg: oś przy kolanie, wałek za kostkami
  if(key==='legcurl'||key==='legcurlS'){const sg=key==='legcurl'?1:-1,kn=J=>mid(J,'knL','knR'),an=J=>mid(J,'anL','anR');
    const pad=J=>{const sd=sub3(an(J),kn(J)),l=len3(sd)||1,u=[sd[0]/l,sd[1]/l,0],n=[-u[1]*sg,u[0]*sg,0];return v3(v3(an(J),n,4.2),u,-2)};
    const pv=kn(P0);[-1,1].forEach(s=>{tube([pv[0],pv[1],s*13],[pv[0],pv[1],s*17],3,MM.st);dtube(J=>[pv[0],pv[1],s*15],J=>{const p=pad(J);return[p[0],p[1],s*15]},1.5)});
    dtube(J=>v3(pad(J),[0,0,-15]),J=>v3(pad(J),[0,0,15]),1,MM.st);[-1,1].forEach(s=>dtube(J=>v3(pad(J),[0,0,s*1.5]),J=>v3(pad(J),[0,0,s*12]),3.2,MM.pad));
    tube([pv[0],pv[1],-17],[pv[0],0,-17],2);box(pv[0]-6,pv[0]+6,0,2.5,-20,-14);
    const pA=pad(P0);stack(key==='legcurl'?116:112,0,'z',J=>len3(sub3(pad(J),pA))*.45);box(pv[0],key==='legcurl'?116:112,0,2.5,-2,2)}
  // przywodziciele: poduszki po wewnętrznej stronie kolan na ramionach z osią pod siedziskiem
  if(key==='addu'){[['L',1],['R',-1]].forEach(([s,sg])=>{const pd=J=>{const k=J['kn'+s],hp=J['hp'+s],t=nrm3([k[0]-hp[0],0,k[2]-hp[2]]),inn=[t[2]*sg,0,-t[0]*sg];const r=v3(v3(k,t,-2.5),inn,6.5);if(r[2]*sg<3.2)r[2]=3.2*sg;return r};
      dtube(J=>[56,13,sg*3],J=>{const p=pd(J);return[p[0],13,p[2]]},1.4);dtube(J=>{const p=pd(J);return[p[0],13,p[2]]},J=>{const p=pd(J);return[p[0],p[1]-6,p[2]]},1.2);
      dtube(J=>v3(pd(J),[0,-6,0]),J=>v3(pd(J),[0,6,0]),3,MM.pad)});
    tube([56,13,-4],[56,13,4],2.5,MM.st);const kA=P0.knL;stack(14,0,'z',J=>len3(sub3(J.knL,kA))*.7);box(14,36,0,2.5,-2,2)}
  // tylne barki: ramiona w kształcie L z osią nad barkami, uchwyty w dłoniach
  if(key==='revflyM'){const y=64,piv=s=>[P0.sh[0]+1,y,s*9];
    [['L',1],['R',-1]].forEach(([s,sg])=>{const w=J=>J['wr'+s];dtube(J=>piv(sg),J=>[w(J)[0],y,w(J)[2]],1.3);dtube(J=>[w(J)[0],y,w(J)[2]],J=>v3(w(J),[0,-5,0]),1.1);
      dtube(J=>v3(w(J),[0,-5,0]),J=>v3(w(J),[0,5,0]),1.2,MM.pad);tube(v3(piv(sg),[0,-2,0]),v3(piv(sg),[0,4,0]),2.6,MM.st)});
    box(P0.sh[0]-2,96,y+4,y+8,-12,12);post(96,0,y+8,0,6);const wA=P0.wrL;stack(96,-34,'x',J=>len3(sub3(J.wrL,wA))*.35);box(94,98,0,2.5,-34,0)}
  // wiosłowanie na maszynie: dźwignie zawieszone z góry, obciążenie na trzpieniach
  if(key==='mrow'){const B=far(J=>J.wrL),hA=P0.wrL,hB=B.wrL,m=mid3(hA,hB),d=sub3(hB,hA),pp=nrm3([-d[1],d[0],0]),pu=pp[1]<0?pp.map(x=>-x):pp,t=(82-m[1])/(pu[1]||1),pv=[m[0]+pu[0]*t,82,0];
    tube([pv[0],pv[1],-24],[pv[0],pv[1],24],1.8,MM.st);[-1,1].forEach(s=>{post(pv[0],s*24,pv[1]+3,0,5);box(pv[0]-10,pv[0]+10,0,2.5,s*24-4,s*24+4)});box(pv[0]-3,pv[0]+3,pv[1]+1,pv[1]+5,-26,26);
    [['L',1],['R',-1]].forEach(([s,sg])=>{const w=J=>J['wr'+s];dtube(J=>[pv[0],pv[1],sg*14],J=>[w(J)[0],w(J)[1]+5,sg*14],1.5);dtube(J=>[w(J)[0],w(J)[1]+5,sg*14],J=>v3(w(J),[0,5,0]),1.2);
      dtube(J=>v3(w(J),[0,-5,0]),J=>v3(w(J),[0,5,0]),1.2,MM.pad);
      const hm=J=>{const q=[w(J)[0],w(J)[1]+5,sg*14];return v3([pv[0],pv[1],sg*14],sub3(q,[pv[0],pv[1],sg*14]),.8)};dtube(J=>hm(J),J=>v3(hm(J),[0,0,sg*11]),.9,MM.st);ddisk(J=>v3(hm(J),[0,0,sg*8]),8,2)})}
  // hack: szyny pod kątem tułowia, oparcie i wałki na barki jadą z ciałem
  if(key==='hack'){const B=far(J=>J.hp),u=nrm3([P0.sh[0]-P0.hp[0],P0.sh[1]-P0.hp[1],0]),n=[-u[1],u[0],0];
    const lo=v3(v3(B.hp,n,10),u,-16),hi=v3(v3(P0.sh,n,10),u,22);
    [-1,1].forEach(s=>{tube(v3(lo,[0,0,s*16]),v3(hi,[0,0,s*16]),1.8,MM.st);post(hi[0],s*16,hi[1]+2,0,5);post(lo[0],s*16,lo[1]+2,0,5);box(Math.min(lo[0],hi[0]),78,0,2.5,s*16-3,s*16+3)});
    const pc=J=>{const a=v3(J.hp,u,-6),b=v3(J.sh,u,7);return{c:v3(mid3(a,b),n,7.5),l:len3(sub3(b,a))}};
    dbox(J=>{const p=pc(J);return{c:p.c,a:u,b:n,la:p.l,lb:3.4,lc:20}},MM.pad);
    dbox(J=>{const p=pc(J);return{c:v3(p.c,n,2.8),a:u,b:n,la:p.l*.8,lb:2.2,lc:36}});
    [-1,1].forEach(s=>{dtube(J=>zs(v3(v3(J.sh,n,5),u,4.5),s*8),J=>zs(v3(v3(J.sh,n,-4),u,4.5),s*8),2.6,MM.pad);
      const hc=J=>{const p=pc(J);return v3(v3(p.c,u,-p.l*.5),n,3)};dtube(J=>v3(hc(J),[0,0,s*14]),J=>v3(hc(J),[0,0,s*27]),.9,MM.st);ddisk(J=>v3(hc(J),[0,0,s*22]),8,2)})}
  // suwnica 45°: platforma na saniach jedzie po szynach razem ze stopami
  if(key==='legpress'){const B=far(J=>J.anL),c=J=>v3(mid3(mid(J,'anL','anR'),mid(J,'toL','toR')),[1.5,1.5,0]),q=[-.71,.71,0],nP=[.71,.71,0];
    const cA=c(P0),cB=c(B),lo=v3(v3(cB,nP,-6),q,-14),hi=v3(v3(cA,nP,44),q,-14);
    [-1,1].forEach(s=>{tube(zs(lo,s*12),zs(hi,s*12),1.8,MM.st);post(hi[0],s*12,hi[1]+2,0,5);post(lo[0],s*12,lo[1],0,4)});
    box(8,hi[0]+3,0,2.5,-14,14);const ub=nrm3(sub3(P0.sh,P0.hp)),nb=[-ub[1],ub[0],0].map(x=>ub[0]<0?x:-x),bc=v3(mid3(v3(P0.hp,ub,-3),v3(P0.hd,ub,4)),nb,6.5),bl=len3(sub3(v3(P0.hd,ub,4),v3(P0.hp,ub,-3)));
    const bp=mk(BX,MM.pad);setBox(bp,bc,ub,nb,bl,3,22);const lw=v3(bc,ub,-bl/2);post(bc[0],0,bc[1]-3,0,4);post(lw[0]+2,0,lw[1],0,4);
    dbox(J=>({c:v3(c(J),nP,1.2),a:q,b:nP,la:24,lb:2.4,lc:36}),MM.fr);
    dbox(J=>({c:v3(c(J),nP,6),a:q,b:nP,la:28,lb:7,lc:28}));
    const hz=J=>v3(v3(c(J),nP,6),q,-9);[-1,1].forEach(s=>{dtube(J=>v3(hz(J),[0,0,s*14]),J=>v3(hz(J),[0,0,s*27]),.9,MM.st);ddisk(J=>v3(hz(J),[0,0,s*20]),9,2);ddisk(J=>v3(hz(J),[0,0,s*22.5]),9,2)})}
  // drążek do podciągania i poręcze: słupki do podłogi
  if(['pullup','pullupN','legraise','dip'].includes(key))(D.st||[]).filter(e=>e[0]==='line').forEach(([,p,q])=>[p,q].forEach(e=>{const o=key==='dip'?[0,0,0]:[0,0,Math.sign(e[2])*2];
    const b=v3(e,o);post(b[0],b[2],b[1]+(key==='dip'?-1:3),0,key==='dip'?3.5:5);box(b[0]-8,b[0]+8,0,2.5,b[2]-4,b[2]+4)}));
  if(key==='pullup'||key==='pullupN'||key==='legraise'){const e=(D.st||[]).find(x=>x[0]==='line');if(e)box(e[1][0]-2.5,e[1][0]+2.5,e[1][1]+3,e[1][1]+6,-36,36)}
  // lina na rolce: rolka u góry, dwie nitki liny, rama
  if(key==='rope'){const e=(D.st||[]).find(x=>x[0]==='line'),x=e?e[1][0]:62,top=e?e[2][1]:100;
    tube([x,0,0],[x,top,0],1.3,MM.rope);tube([x+7,8,0],[x+7,top,0],1.3,MM.rope);tube([x+3.5,top,-3],[x+3.5,top,3],5,MM.st);
    box(x-3,x+12,top+4,top+10,-8,8);post(x+14,0,top+10,0,5);box(x-4,x+20,0,2.5,-12,12);tube([x+3.5,8,-3],[x+3.5,8,3],4,MM.fr)}
  // landmine: tuleja z obciążeniem przy dłoniach i podstawa z osią na podłodze
  if(key==='landmine'){const lm=D.pr.find(x=>x[0]==='lm');if(lm){const c=[lm[2][0],lm[2][1],lm[2][2]||0],hj=lm[1];box(c[0]-7,c[0]+7,0,2,c[2]-7,c[2]+7);tube(v3(c,[0,-1,0]),v3(c,[0,4,0]),2.4,MM.st);
    const pc=J=>{const hnd=J[hj],u=nrm3(sub3(c,hnd));return v3(hnd,u,10)};dtube(J=>{const u=nrm3(sub3(c,J[hj]));return v3(pc(J),u,-1)},J=>{const u=nrm3(sub3(c,J[hj]));return v3(pc(J),u,1)},9,MM.wtP)}}
  // pompki z obciążeniem: talerz na plecach
  if(key==='pushup'&&/obciąż/i.test(D.name)){const pc=J=>{const t=sub3(J.hp,J.sh),l=[0,0,1],nn=nrm3(cross3(t,l)),n=nn[1]<0?nn.map(x=>-x):nn;return{c:v3(v3(J.sh,t,.35),n,5.5),n}};
    dtube(J=>{const p=pc(J);return v3(p.c,p.n,-1)},J=>{const p=pc(J);return v3(p.c,p.n,1)},9,MM.wt)}
  return g}
function v3dUI(){
  let el=document.getElementById('v3d');if(el)return el;
  el=document.createElement('div');el.id='v3d';el.className='v3d';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Widok 3D');
  el.innerHTML=`<div class="v3d-top"><b id="v3d-t"></b><button class="ghost" data-v3d="close">Zamknij</button></div>
  <div class="v3d-st" id="v3d-st"><p class="v3d-load" id="v3d-load"></p></div><p class="v3d-cap" id="v3d-cap" aria-live="off"></p>
  <div class="v3d-ctl"><button class="chip" data-v3d="side">Z boku</button><button class="chip" data-v3d="front">Z przodu</button><button class="chip" data-v3d="34">Pod kątem</button><button class="chip" data-v3d="back">Z tyłu</button></div>
  <div class="v3d-ctl"><button class="ghost" data-v3d="pause">Pauza</button><button class="ghost" data-v3d="slow" aria-pressed="false">Wolno 0,5×</button><button class="ghost" data-v3d="restart">Od początku</button><button class="ghost" data-v3d="mus" aria-pressed="true">Mięśnie</button><button class="ghost" data-v3d="arr" aria-pressed="true">Strzałki</button><button class="ghost" data-v3d="ang" aria-pressed="true">Kąty</button></div>
  <p class="mleg v3d-leg" id="v3d-leg"><i style="background:var(--m-con)"></i>skraca się pod obciążeniem <i style="background:var(--m-ecc)"></i>wydłuża się pod obciążeniem <i style="background:var(--m-iso)"></i>napięty, stała długość</p>
  <p class="v3d-note">Przeciągnij, żeby obrócić, rozsuń dwoma palcami, żeby przybliżyć. Postać: X Bot (Mixamo).</p>`;
  document.body.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-v3d]');if(!b)return;const k=b.dataset.v3d;
    if(k==='close')return v3dClose();
    if(k==='pause'){V3D.paused=!V3D.paused;b.textContent=V3D.paused?'Wznów':'Pauza';return}
    if(k==='slow'){V3D.speed=V3D.speed===1?.5:1;b.setAttribute('aria-pressed',V3D.speed!==1);return}
    if(k==='restart'){V3D.t=0;return}
    if(k==='arr'||k==='ang'){V3D[k]=V3D[k]===false;b.setAttribute('aria-pressed',V3D[k]);try{S[k==='arr'?'v3dArr':'v3dAng']=V3D[k];save()}catch(e){}return}
    if(k==='mus'){V3D.mus=V3D.mus===false;b.setAttribute('aria-pressed',V3D.mus);document.getElementById('v3d-leg').hidden=!V3D.mus;try{S.v3dMus=V3D.mus;save()}catch(e){}return}
    v3dView(k)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&V3D.on)v3dClose()});
  return el;
}
async function v3dOpen(name){
  const D=v3dData(name);if(!D)return toast('Brak animacji dla tego ćwiczenia');
  const el=v3dUI(),ld=document.getElementById('v3d-load'),cap=document.getElementById('v3d-cap');
  document.getElementById('v3d-t').textContent=name;el.hidden=false;V3D.mus=S.v3dMus!==false;el.querySelector('[data-v3d=mus]').setAttribute('aria-pressed',V3D.mus);V3D.arr=S.v3dArr!==false;V3D.ang=S.v3dAng!==false;el.querySelector('[data-v3d=arr]').setAttribute('aria-pressed',V3D.arr);el.querySelector('[data-v3d=ang]').setAttribute('aria-pressed',V3D.ang);document.getElementById('v3d-leg').hidden=!V3D.mus;document.body.classList.add('v3d-open');V3D.on=true;V3D.t=0;V3D.paused=false;
  el.querySelector('[data-v3d=pause]').textContent='Pauza';cap.textContent='';ld.hidden=false;ld.textContent='Ładowanie widoku 3D…';
  try{await v3dLoad(p=>{ld.textContent='Ładowanie postaci 3D… '+p+'% (tylko za pierwszym razem)'})}
  catch(e){ld.textContent='Nie udało się wczytać widoku 3D. Sprawdź internet i spróbuj ponownie. ('+e.message+')';return}
  if(!V3D.on)return;ld.hidden=true;v3dStart(D);
}
function v3dStart(D){
  const T=THREE,M=V3D.model,st=document.getElementById('v3d-st');
  if(!V3D.r){const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(1.5,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.outputEncoding=T.sRGBEncoding;
    const S3=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.05,60),ctl=new T.OrbitControls(cam,R.domElement);ctl.enableDamping=true;ctl.maxPolarAngle=Math.PI*.495;
    S3.add(new T.HemisphereLight('#e6ebf2','#3a3d44',.8));const sun=new T.DirectionalLight('#ffffff',1.1);sun.position.set(2.2,4.5,2.6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-2.5,right:2.5,top:2.5,bottom:-1.5,near:.5,far:14});S3.add(sun);const rim=new T.DirectionalLight('#9fb4ff',.3);rim.position.set(-3,2,-3);S3.add(rim);
    const fl=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({color:'#2a2d33',roughness:1}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;S3.add(fl);
    const mat=new T.Mesh(new T.BoxGeometry(2.4,.012,2.4),new T.MeshStandardMaterial({color:'#3a332c',roughness:.95}));mat.position.y=.006;mat.receiveShadow=true;S3.add(mat);
    S3.add(M.root);const props=new T.Group();S3.add(props);
    V3D.r={R,S3,cam,ctl,props,sun,bg:null};st.prepend(R.domElement);
    V3D.fit=()=>{const w=st.clientWidth,h=st.clientHeight;if(!w||!h)return false;const ch=Math.abs(cam.aspect-w/h)>.05;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();return ch};
    new ResizeObserver(()=>{if(V3D.fit()&&V3D.D)v3dView(V3D.view)}).observe(st);
  }
  const X=V3D.r,col=getComputedStyle(document.body).getPropertyValue('--field').trim()||'#2C3540';X.S3.background=new T.Color(col);X.S3.fog=new T.Fog(col,7,16);
  if(X.bg)X.S3.remove(X.bg);
  // środek: kostki w pozycji startowej
  const P0=D.SPL[0].P;D.cx=(P0.anL[0]+P0.anR[0])/2;X.bg=v3dScene(M,D);X.S3.add(X.bg);X.props.clear();X.props.userData={};
  // kadr: wszystkie stawy w całym ruchu
  const bb=new T.Box3();D.SPL.forEach(s=>['hd','hp','wrL','wrR','anL','anR','toL','toR','knL','knR','shL','shR'].forEach(k=>bb.expandByPoint(v3dW(M,s.P[k],D.cx))));X.bg.traverse(o=>{if(o.isMesh)bb.expandByObject(o)});D.pr.forEach(x=>{if(x[0]==='cable')bb.expandByPoint(v3dW(M,[x[2][0],x[2][1],x[2][2]||0],D.cx))});
  D.box=bb;D.size=bb.getSize(new T.Vector3());try{const mg=v3dMach(M,D);X.bg.add(mg);D.mdyn=mg.userData.dyn}catch(e){D.mdyn=[]}D.ctr=bb.getCenter(new T.Vector3());
  try{D.mus=v3dMusPlan(D)}catch(e){D.mus=null}if(M.mus)M.mus.cur={};
  try{D.hint=v3dHintPlan(D);const H=v3dHintRig(X);v3dHintColors(H);v3dHintLines(M,D,H)}catch(e){D.hint=null}
  V3D.D=D;V3D.fit();v3dView(V3D.view,1);
  try{X.R.compile(X.S3,X.cam)}catch(e){}
  if(!V3D.raf){let last=performance.now(),n=0,acc=0;const loop=now=>{if(!V3D.on){V3D.raf=0;return}V3D.raf=requestAnimationFrame(loop);
    if(now-last<15)return; // ekrany 90/120 Hz: rysujemy co drugą klatkę
    const dt=Math.min(.1,(now-last)/1000);last=now;v3dFrame(dt);
    // jakość: gdy średnio poniżej ~45 klatek/s, najpierw mniejsza rozdzielczość, potem bez cieni
    if(++n>30){acc+=dt;if(n%60===0){const avg=acc/60;acc=0;const R=V3D.r.R;if(avg>.022){if(R.getPixelRatio()>1){R.setPixelRatio(1);V3D.fit()}else if(R.shadowMap.enabled){R.shadowMap.enabled=false;V3D.r.S3.traverse(o=>{if(o.material)o.material.needsUpdate=true})}}}}};
    V3D.raf=requestAnimationFrame(loop)}
}
function v3dView(v,inst){
  V3D.view=v;const el=document.getElementById('v3d');if(el)el.querySelectorAll('.v3d-ctl .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v3d===v));
  const X=V3D.r,D=V3D.D,M=V3D.model;if(!X||!D)return;const T=THREE,f=M.fwd,l=M.left;
  const dir=v==='side'?l.clone().negate():v==='front'?f.clone():v==='back'?f.clone().negate():f.clone().multiplyScalar(.7).add(l.clone().multiplyScalar(-.95)).normalize();
  const s=D.size,r=Math.max(.55,s.length()/2),h=16*Math.PI/180,hh=Math.atan(Math.tan(h)*X.cam.aspect),dist=r/Math.sin(Math.min(h,hh))*.98;
  const tgt=D.ctr.clone();X.ctl.target.copy(tgt);X.ctl.minDistance=dist*.35;X.ctl.maxDistance=dist*2.2;
  const p=tgt.clone().add(dir.multiplyScalar(dist)).add(new T.Vector3(0,dist*.1,0));if(inst)X.cam.position.copy(p);else V3D.goal=p;
}
// ---------- wskazówki w 3D: strzałki (ustawienie, ruch, wskazówki „Sprawdź”), tor ruchu, kąty w stawach
// strzałki z tekstu kroku, gdy animacja ich nie ma: łopatki, biodra w tył, broda, głowa
function v3dKw(t){const o=[];t=(t||'').toLowerCase();
  if(/łopatk/.test(t))o.push({k:'scap'});
  if(/biodra (w tył|do tyłu)|cofa\w* biodr|cofnij biodr|biodra cofnij|biodra do pięt/.test(t))o.push({k:'hipback'});
  if(/brod\w* (nad|ponad) drąż/.test(t))o.push({k:'chinup'});
  else if(/nie zadzier|nie odchyl\w* głow|brod\w*.{0,20}(opuść|schowaj|do szyi|do klatki|w dół|podwiń)|(opuść|schowaj|podwiń)\w* brod/.test(t))o.push({k:'chin'});
  else if(/(głow\w*|wzrok\w*) (w tył|do tyłu)|odchyl\w* głow|zadzier/.test(t))o.push({k:'headback'});
  return o}
// punkt w ruchu (postęp f 0..1, bez ustawiania): pozycje z łańcucha animacji
function v3dAtF(D,f){const L=D.SPL,i0=L.findIndex(x=>x.f>0)-1,M=L.slice(Math.max(0,i0));let k=0;while(k<M.length-2&&M[k+1].f<=f)k++;
  const A=M[k].P,B=M[k+1].P,w=Math.max(0,Math.min(1,(f-M[k].f)/((M[k+1].f-M[k].f)||1))),J={};Object.keys(A).forEach(n=>{const p=A[n],q=B[n];J[n]=Array.isArray(p)&&p.length===3&&Array.isArray(q)?p.map((x,i)=>x+(q[i]-x)*w):p});return J}
function v3dHintPlan(D){
  const a=D.a,TL=D.TL,H=[];
  (a.su||[]).forEach(([t,list],i)=>{const w=[[TL.steps[i][0],TL.setEnd]];arrowsOf(list).forEach(ar=>H.push({k:'ar',ar,w}));v3dKw(t).forEach(x=>H.push(Object.assign({w},x)))});
  (a.mv||[]).forEach(([lab,t,list,pj],pi)=>{const w=pi?TL.p2:TL.p1;arrowsOf(list).forEach(ar=>H.push({k:'ar',ar,w}));v3dKw(lab+' '+t).forEach(x=>H.push(Object.assign({w},x)));
    if(pj){const [j,o]=Array.isArray(pj)?pj:[pj,[0,0,0]];H.push({k:'path',j,o,ph:pi,w})}});
  TL.cues.forEach(w=>{const c=a.cue[w.i];H.push({k:'cue',c,w:[[w.s,w.e]]});v3dKw(c.t).forEach(x=>H.push(Object.assign({w:[[w.s,w.e]]},x)))});
  const bar=D.pr.find(x=>x[0]==='bar'||x[0]==='hbar');if(bar)H.push({k:'barpath',bar,w:[[TL.setEnd,TL.retStart]]});
  // kąty: stawy, których kąt w ruchu zmienia się najbardziej (najwyżej 3), tułów przy ruchu w biodrze, głowa gdy jest o niej mowa
  const [A,B]=animPoses(D.key),ang=(J,a,v,b)=>{const p=nrm3(sub3(J[a],J[v])),q=nrm3(sub3(J[b],J[v]));return Math.acos(Math.max(-1,Math.min(1,dot3(p,q))))*180/Math.PI};
  const cand=[['knee','hpL','knL','anL'],['hip','shL','hpL','knL'],['elbow','shL','elL','wrL']].map(([n,x,v,y])=>({n,d:Math.abs(ang(B,x,v,y)-ang(A,x,v,y))})).filter(x=>x.d>15).sort((x,y)=>y.d-x.d).slice(0,3).map(x=>x.n);
  const lean=J=>Math.acos(Math.max(-1,Math.min(1,nrm3(sub3(J.sh,J.hp))[1])))*180/Math.PI;
  if(cand.includes('hip')&&(Math.max(lean(A),lean(B))>15))cand.unshift('trunk');
  if(H.some(h=>/chin|head/.test(h.k)))cand.push('head');
  return {H,ang:cand};
}
const V3DLAB={trunk:'tułów od pionu',hip:'biodro',knee:'kolano',elbow:'łokieć',head:'głowa'};
function v3dHintRig(X){
  if(X.hint)return X.hint;const T=THREE,g=new T.Group();g.renderOrder=5;X.S3.add(g);
  const mk=c=>new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95});
  const H={g,arrows:[],rings:[],segs:[],labels:[],arcs:[],lines:new T.Group(),mat:{done:mk('#1F4FB8'),cue:mk('#E07800'),seg:new T.MeshBasicMaterial({color:'#E07800',transparent:true,opacity:.35,depthTest:false})}};
  g.add(H.lines);X.hint=H;return H;
}
function v3dHintColors(H){const cs=getComputedStyle(document.body);H.mat.done.color.set(cs.getPropertyValue('--done').trim()||'#1F4FB8');H.mat.cue.color.set(cs.getPropertyValue('--cue').trim()||'#B85C00');H.mat.seg.color.set(cs.getPropertyValue('--cue').trim()||'#B85C00')}
// strzałka: trzon i grot, zawsze widoczna (rysowana na wierzchu)
function v3dArrow(H,i,from,to,mat,r=.011){const T=THREE;let o=H.arrows[i];
  if(!o){o=new T.Group();const s=new T.Mesh(new T.CylinderGeometry(1,1,1,10),mat),c=new T.Mesh(new T.ConeGeometry(1,1,14),mat);s.renderOrder=c.renderOrder=6;o.add(s,c);o.userData={s,c};H.arrows[i]=o;H.g.add(o)}
  const d=to.clone().sub(from),L=d.length();if(L<1e-4){o.visible=false;return}o.visible=true;const u=d.clone().divideScalar(L),hl=Math.min(L*.45,.055),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u);
  o.userData.s.material=o.userData.c.material=mat;
  o.userData.s.scale.set(r,L-hl,r);o.userData.s.position.copy(from.clone().add(u.clone().multiplyScalar((L-hl)/2)));o.userData.s.quaternion.copy(q);
  o.userData.c.scale.set(r*2.8,hl,r*2.8);o.userData.c.position.copy(from.clone().add(u.clone().multiplyScalar(L-hl/2)));o.userData.c.quaternion.copy(q)}
// napis: liczba lub krótki tekst na tle (sprite)
function v3dLabel(H,i,pos,txt,cam){const T=THREE;let o=H.labels[i];
  if(!o){const cv=document.createElement('canvas');cv.width=512;cv.height=80;const tx=new T.CanvasTexture(cv);o=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));o.renderOrder=7;o.userData={cv,tx,t:''};H.labels[i]=o;H.g.add(o)}
  o.visible=true;o.position.copy(pos);
  if(o.userData.t!==txt){const c=o.userData.cv,x=c.getContext('2d');x.clearRect(0,0,512,80);x.font='700 40px system-ui,sans-serif';const w=Math.min(508,x.measureText(txt).width+32);
    x.fillStyle='rgba(20,24,30,.85)';x.beginPath();x.roundRect?x.roundRect((512-w)/2,6,w,68,20):x.rect((512-w)/2,6,w,68);x.fill();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,41);o.userData.tx.needsUpdate=true;o.userData.t=txt;o.userData.w=w/512}
  const d=cam.position.distanceTo(pos),k=V3D.r&&V3D.r.cam.aspect<1?1.35:1;o.scale.set(.16*d*k,.025*d*k,1)}
// łuk kąta: linia w płaszczyźnie dwóch odcinków
function v3dArc(H,i,c,u1,u2,r,mat){const T=THREE,N=24;let o=H.arcs[i];
  if(!o){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array((N+1)*3),3));o=new T.Line(g,new T.LineBasicMaterial({color:'#ffffff',depthTest:false,transparent:true}));o.renderOrder=7;H.arcs[i]=o;H.g.add(o)}
  o.visible=true;o.material.color.copy(mat.color);const p=o.geometry.attributes.position,q=new T.Quaternion().setFromUnitVectors(u1,u2),w=new T.Quaternion();
  for(let k=0;k<=N;k++){w.identity().slerp(q,k/N);const v=u1.clone().applyQuaternion(w).multiplyScalar(r).add(c);p.setXYZ(k,v.x,v.y,v.z)}p.needsUpdate=true}
// tory ruchu (linie przerywane) dla ćwiczenia: raz przy otwarciu
function v3dHintLines(M,D,H){
  const T=THREE;H.lines.clear();H.paths=[];const W=p=>v3dW(M,p,D.cx);
  D.hint.H.forEach(h=>{if(h.k!=='path'&&h.k!=='barpath')return;const pts=[];
    for(let i=0;i<=24;i++){const J=v3dAtF(D,i/24),p=h.k==='path'?v3(J[h.j]||J.hp,h.o):barAt(J,h.bar[1],h.bar[2]);pts.push(W(p))}
    const len=pts.slice(1).reduce((s,p,i)=>s+p.distanceTo(pts[i]),0);if(len<.06)return;
    if(h.k==='path'&&h.ph)pts.reverse();
    const g=new T.BufferGeometry().setFromPoints(pts),l=new T.Line(g,new T.LineDashedMaterial({color:h.k==='path'?H.mat.done.color:H.mat.cue.color,dashSize:.03,gapSize:.02,depthTest:false,transparent:true}));
    l.computeLineDistances();l.renderOrder=6;l.visible=false;H.lines.add(l);H.paths.push({h,l,end:pts[pts.length-1],dir:pts[pts.length-1].clone().sub(pts[pts.length-3]).normalize()})});
}
function v3dHintFrame(M,D,t){
  const X=V3D.r,H=v3dHintRig(X),J=V3D.J,F=V3D.F,T=THREE,V=T.Vector3;if(!J||!F||!D.hint)return;
  const on=V3D.arr!==false,ango=V3D.ang!==false,W=p=>v3dW(M,p,D.cx),vec=x=>M.fwd.clone().multiplyScalar(x[0]).add(new V(0,x[1],0)).add(M.left.clone().multiplyScalar(x[2]));
  const inW=w=>w.some(([s,e])=>t>=s&&t<=e);let na=0,nl=0,nr=0,ns=0,nc=0;
  H.arrows.forEach(o=>o.visible=false);H.labels.forEach(o=>o.visible=false);H.arcs.forEach(o=>o.visible=false);H.rings.forEach(o=>o.visible=false);H.segs.forEach(o=>o.visible=false);
  (H.paths||[]).forEach(p=>{p.l.visible=on&&inW(p.h.w)});
  if(on)(H.paths||[]).forEach(p=>{if(p.l.visible)v3dArrow(H,na++,p.end.clone().sub(p.dir.clone().multiplyScalar(.05)),p.end.clone(),p.h.k==='path'?H.mat.done:H.mat.cue,.005)});
  const sideOf=k=>/L$/.test(k)?[k,k.replace(/L$/,'R')]:[k];
  if(on)D.hint.H.forEach(h=>{if(!inW(h.w))return;
    if(h.k==='ar'){const ar=h.ar,P=J[ar.j];if(!P)return;const p=v3(P,ar.b?bodyVec(J,ar.o,D.a.sup):ar.o),d=ar.b?bodyVec(J,ar.d,D.a.sup):ar.d;if(len3(d)<1.5)return;v3dArrow(H,na++,W(p),W(v3(p,d)),H.mat.done);return}
    if(h.k==='cue'){const c=h.c,ks=c.j?(c.m===0?[c.j]:sideOf(c.j)):[];
      ks.forEach(k=>{if(!J[k])return;let o=H.rings[nr];if(!o){o=new T.Mesh(new T.TorusGeometry(1,.12,8,28),H.mat.cue);o.renderOrder=6;H.rings[nr]=o;H.g.add(o)}nr++;
        o.visible=true;o.position.copy(W(v3(J[k],c.o||[0,0,0])));o.scale.setScalar(.055);o.quaternion.copy(X.cam.quaternion);
        if(c.d)v3dArrow(H,na++,W(J[k]),W(v3(J[k],c.d)),H.mat.cue)});
      (c.hl||[]).forEach(([a,b])=>sideOf(a).forEach((k,si)=>{const k2=si?b.replace(/L$/,'R'):b;if(!J[k]||!J[k2])return;let o=H.segs[ns];
        if(!o){o=new T.Mesh(new T.CylinderGeometry(1,1,1,12),H.mat.seg);o.renderOrder=5;H.segs[ns]=o;H.g.add(o)}ns++;const p=W(J[k]),q=W(J[k2]),d=q.clone().sub(p);
        o.visible=true;o.scale.set(.035,d.length(),.035);o.position.copy(p.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())}));
      return}
    const u=vec(F.u).normalize(),f=vec(F.f).normalize(),zt=vec(F.zt).normalize();
    if(h.k==='scap'){[['L',1],['R',-1]].forEach(([s,sg])=>{const S=F.side[s].scap,c=W(mid3(S.SP,S.IA)).add(f.clone().multiplyScalar(-.035)),d=zt.clone().multiplyScalar(-sg*.75).add(u.clone().multiplyScalar(-.65)).normalize().multiplyScalar(.11);v3dArrow(H,na++,c,c.clone().add(d),H.mat.done)});
      v3dLabel(H,nl++,W(F.T(23,-6,0)).add(u.clone().multiplyScalar(.05)),'łopatki: do środka i w dół',X.cam);return}
    if(h.k==='hipback'){const hp=W(J.hp),hf=new V().crossVectors(W(J.hpL).sub(W(J.hpR)),new V(0,1,0));if(hf.lengthSq()<1e-6)return;hf.normalize();const s=hp.clone().sub(hf.clone().multiplyScalar(.13));v3dArrow(H,na++,s,s.clone().sub(hf.clone().multiplyScalar(.14)),H.mat.done);
      v3dLabel(H,nl++,s.clone().sub(hf.clone().multiplyScalar(.1)).add(new V(0,.09,0)),'biodra w tył',X.cam);return}
    const hu=vec(F.segs[3].d).normalize(),hfw=vec(F.segs[3].f).normalize(),hd=W(J.hd);
    if(h.k==='chin'){const c=hd.clone().add(hfw.clone().multiplyScalar(.09)).sub(hu.clone().multiplyScalar(.06));v3dArrow(H,na++,c,c.clone().add(hfw.clone().multiplyScalar(-.08)).add(hu.clone().multiplyScalar(-.04)),H.mat.done);v3dLabel(H,nl++,c.clone().add(hfw.clone().multiplyScalar(.07)),'broda lekko w dół',X.cam);return}
    if(h.k==='chinup'){const c=hd.clone().add(hfw.clone().multiplyScalar(.09)).sub(hu.clone().multiplyScalar(.05));v3dArrow(H,na++,c,c.clone().add(new V(0,.12,0)),H.mat.done);v3dLabel(H,nl++,c.clone().add(hfw.clone().multiplyScalar(.08)),'broda nad drążek',X.cam);return}
    if(h.k==='headback'){const c=hd.clone().add(hu.clone().multiplyScalar(.1)).add(hfw.clone().multiplyScalar(.06));v3dArrow(H,na++,c,c.clone().add(hfw.clone().multiplyScalar(-.1)).add(hu.clone().multiplyScalar(.02)),H.mat.done);v3dLabel(H,nl++,c.clone().add(hu.clone().multiplyScalar(.07)),'głowa w tył',X.cam);return}
  });
  // kąty po stronie bliższej oglądającemu
  if(ango&&t>=D.TL.setEnd-.4){const cp=X.cam.position,s=W(J.shL).distanceTo(cp)<W(J.shR).distanceTo(cp)?'L':'R',j=k=>J[k.replace(/L$/,s)];
    const deg=(a,b)=>Math.round(a.angleTo(b)*180/Math.PI),R=.075;
    D.hint.ang.forEach(n=>{let c,u1,u2,val,txt;
      if(n==='knee'){c=W(j('knL'));u1=W(j('hpL')).sub(c).normalize();u2=W(j('anL')).sub(c).normalize()}
      if(n==='hip'){c=W(j('hpL'));u1=W(J.sh).sub(W(J.hp)).normalize();u2=W(j('knL')).sub(c).normalize()}
      if(n==='elbow'){c=W(j('elL'));u1=W(j('shL')).sub(c).normalize();u2=W(j('wrL')).sub(c).normalize()}
      if(n==='trunk'){c=W(J.hp);u1=new V(0,1,0);u2=W(J.sh).sub(c).normalize()}
      if(n==='head'){c=W(J.sh);u1=vec(F.segs[2].d).normalize();u2=vec(F.segs[3].d).normalize();const a=deg(u1,u2),back=u2.dot(vec(F.segs[2].f))<u1.dot(vec(F.segs[2].f));
        txt=a<5?'głowa: neutralnie':back?`głowa w tył ${a}°`:`broda w dół ${a}°`}
      if(!c)return;val=deg(u1,u2);v3dArc(H,nc++,c,u1,u2,R,n==='trunk'||n==='head'?H.mat.cue:H.mat.done);
      const bis=u1.clone().add(u2);if(bis.lengthSq()<1e-6)bis.copy(u1);bis.normalize();v3dLabel(H,nl++,c.clone().add(bis.multiplyScalar(R+.09)),txt||`${V3DLAB[n]} ${val}°`,X.cam)})}
  v3dDeclutter(H.labels.filter(o=>o.visible),X.cam);
}
// napisy nie mogą na siebie nachodzić: rozsuwamy je w pionie ekranu
function v3dDeclutter(L,cam){if(L.length<2)return;const T=THREE,cu=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);
  const R=L.map(o=>{const c=o.position.clone().project(cam),hwW=o.scale.x*(o.userData.w||1)/2,hhW=o.scale.y*.44,
    up=o.position.clone().add(cu.clone().multiplyScalar(hhW)).project(cam),hh=Math.abs(up.y-c.y)||1e-3,hw=hh*hwW/hhW*cam.aspect**0;
    const rt=o.position.clone().add(new T.Vector3(1,0,0).applyQuaternion(cam.quaternion).multiplyScalar(hwW)).project(cam);
    return{o,x:c.x,y:c.y,y0:c.y,hw:Math.abs(rt.x-c.x),hh,k:hhW/hh}}).sort((p,q)=>q.y-p.y);
  for(let it=0;it<4;it++){let mv=false;for(let i=1;i<R.length;i++)for(let j=0;j<i;j++){const a=R[j],b=R[i];
    if(Math.abs(a.x-b.x)<a.hw+b.hw&&Math.abs(a.y-b.y)<a.hh+b.hh){b.y=a.y-(a.hh+b.hh)*1.06;mv=true}}if(!mv)break;R.sort((p,q)=>q.y-p.y)}
  R.forEach(r=>{if(r.y!==r.y0)r.o.position.add(cu.clone().multiplyScalar((r.y-r.y0)*r.k))})}
function v3dFrame(dt){
  const X=V3D.r,D=V3D.D,M=V3D.model;if(!X||!D)return;
  if(!V3D.paused)V3D.t+=dt*V3D.speed;const t=V3D.t%D.T,st=v3dPose(D,t);
  v3dApply(M,D,st);v3dProps(M,D,st,X.props);(D.mdyn||[]).forEach(f=>f(st.J));v3dMusPaint(M,D,t,dt);v3dHintFrame(M,D,t);
  // z boku talerze zasłaniają ciało: półprzezroczyste
  {const vd=X.cam.position.clone().sub(X.ctl.target).setY(0).normalize(),sd=Math.abs(vd.dot(M.left)),op=sd>.8?.28:sd>.6?.28+(.8-sd)/.2*.72:1,pm=X.props.userData.pm;
    [pm,V3D.mm&&V3D.mm.wtP].forEach(m=>{if(m){m.opacity=op;m.depthWrite=op>.99}})}
  let c=null;D.caps.forEach(x=>{if(t>=x.s&&t<=x.e&&(!c||x.p>c.p))c=x});const cap=document.getElementById('v3d-cap'),txt=c?c.h+': '+c.t:'';
  if(cap&&cap._t!==txt){cap._t=txt;cap.textContent='';if(c){const b=document.createElement('b');b.textContent=c.h+': ';cap.append(b,c.t)}}
  if(V3D.goal){X.cam.position.lerp(V3D.goal,.12);if(X.cam.position.distanceTo(V3D.goal)<.01)V3D.goal=null}
  X.ctl.update();X.R.render(X.S3,X.cam);
}
function v3dClose(){V3D.on=false;const el=document.getElementById('v3d');if(el)el.hidden=true;document.body.classList.remove('v3d-open')}
