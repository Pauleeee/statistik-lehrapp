/* =====================================================================
   Reiter „Chi-Quadrat“: k Werte aus 𝒩(0, 1) ziehen → quadrieren und
   aneinanderlegen → die Summe ist ein Wert der χ²-Verteilung mit k Freiheitsgraden
   ===================================================================== */
(function(){
  const S={ k:3, v:[], x:[], sel:null, fresh:0, auf:null, raf:0, timer:0, langsam:true, andere:false, ax:'k', bins:40 };   // v: gezogene z-Werte je Ziehung, x: ihre Quadratsummen, auf: so viele Quadrate liegen schon (nur während der Animation)
  const P1=new Plot($('cP1'),190), P2=new Plot($('cP2'),84), P3=new Plot($('cP3'),280), TOP={t:10};
  const ROT='#c9614a', VIO='#3a3760', NMAX=10, KMAX=30, ANDERE=[1,2,3,5,10,20], FARBE=[...C.exp,'#45697a'];
  const chiPdf=(x,k)=>x<=0?0:Math.exp((k/2-1)*Math.log(x)-x/2-k/2*Math.LN2-lgamma(k/2));
  const quad=v=>v.reduce((s,z)=>s+z*z,0);
  const zeigt=()=>S.sel!==null?S.sel:S.x.length?S.x.length-1:null;   // Nummer der gezeigten Ziehung
  let B=null, maus=null;   // B: Histogramm, wie es gerade gezeichnet ist; maus: Balken unter dem Zeiger

  function fit(){
    const alt=P1.h+P3.h; let a=190, c=280;
    if(innerWidth>900){
      const k=$('cPlay').closest('.ctrl').children, ctrl=k[k.length-1].getBoundingClientRect().bottom-k[0].getBoundingClientRect().top+26;
      const kopf=$('cH1').offsetHeight+20, row=Math.max(ctrl,kopf+140), rest=$('cP2').parentElement.offsetHeight+$('cP3').parentElement.offsetHeight-P3.h;
      a=Math.round(row-kopf); c=Math.round(Math.min(420,Math.max(150,innerHeight-56-28-28-row-rest)));
    }
    P1.h=a; P3.h=c; return Math.abs(a+c-alt)>1;
  }
  function draw(){ paint(); if(fit()) paint(); }

  function paint(){
    const k=S.k, nr=zeigt(), v=nr===null?null:S.v[nr], aus=S.sel!==null, col=aus?VIO:ROT, tcol=aus?VIO:'#b34a33', auf=S.auf===null?k:S.auf;
    $('cKv').textContent=k;

    /* ① Standardnormalverteilung mit den k gezogenen Werten */
    P1.begin([-4.5,4.5],[0,.47],TOP).frame({xlabel:'\\m{z}',ylabel:'Dichte',yticks:false,xticks:range(-4,4,1)});
    $('cH1').innerHTML=`<div class="ph-t"><span class="no">1</span><span><b>Standardnormalverteilung</b> ${tex('Z_i\\sim\\mathcal{N}(0,1)')}</span></div>`;
    P1.clip().fill(normPdf,-4.5,4.5,'rgba(148,163,184,.25)').curve(normPdf,'#64748b',2);
    if(v){ const c=P1.c; v.forEach((z,i)=>{ const dran=S.auf!==null&&i===auf-1; c.globalAlpha=S.auf!==null&&i>=auf?.3:.9; c.beginPath(); c.arc(P1.X(z),P1.y0-9,dran?8:5,0,2*Math.PI); c.fillStyle=col; c.fill(); c.strokeStyle='#fff'; c.lineWidth=1; c.stroke(); c.globalAlpha=1; }); }
    P1.unclip();
    werte(v,aus,auf);

    /* ② die Quadrate aneinandergelegt, auf derselben Achse wie ③ */
    const xl=[0, S.ax==='fest'?60:Math.ceil(k+4.2*Math.sqrt(2*k)+3)], rand={t:26,b:8,l:52,r:18};
    $('cH2').innerHTML=`<div class="ph-t"><span class="no">2</span><span><b>Quadrieren und addieren</b> ${tex(k===1?'\\chi^2=Z_1^2':k===2?'\\chi^2=Z_1^2+Z_2^2':k===3?'\\chi^2=Z_1^2+Z_2^2+Z_3^2':`\\chi^2=Z_1^2+Z_2^2+\\dots+Z_{${k}}^2`)}</span></div>`;
    P2.begin(xl,[0,1],rand); const c=P2.c; c.fillStyle='#f3f6f7'; c.fillRect(P2.x0,P2.y1,P2.x1-P2.x0,P2.y0-P2.y1);
    if(v){
      let s=0; c.save(); c.beginPath(); c.rect(P2.x0,0,P2.x1-P2.x0,P2.h); c.clip();
      v.slice(0,auf).forEach((z,i)=>{ const a=P2.X(s), b=P2.X(s+=z*z); c.globalAlpha=i%2?.55:.9; c.fillStyle=col; c.fillRect(a,P2.y1+4,Math.max(b-a,.5),P2.y0-P2.y1-8); c.globalAlpha=1;
        if(b-a>2){ c.fillStyle='#fff'; c.fillRect(b-1,P2.y1+4,1,P2.y0-P2.y1-8); }
        if(b-a>34) P2.text(de(z*z,2),(a+b)/2,(P2.y0+P2.y1)/2+4.5,{size:12.5,w:600,align:'center',col:'#fff'}); });
      c.restore();
      const voll=auf>=k, txt=`${voll?'χ²':'Summe'} = ${de(s,2)}`, X=Math.min(P2.X(s),P2.x1), li=X>P2.x1-80;
      if(auf>0) P2.text(s>xl[1]?txt+'  →':txt, li?P2.x1:Math.max(X,P2.x0+30), P2.y1-9,{size:13.5,w:600,col:tcol,align:li?'right':'center'});
      if(voll&&s<=xl[1]){ c.strokeStyle=tcol; c.lineWidth=2; c.beginPath(); c.moveTo(X,P2.y1-3); c.lineTo(X,P2.h); c.stroke(); }
    } else P2.text('noch nichts gezogen',(P2.x0+P2.x1)/2,(P2.y0+P2.y1)/2+4,{align:'center',size:13,col:C.muted});

    /* ③ Histogramm der Summen und Dichte der χ²-Verteilung */
    const x=S.auf===null?S.x:S.x.slice(0,-1), N=x.length, h=histo(x,...xl,S.bins), bw=h.bw, pdf=t=>chiPdf(Math.max(t,1e-9),k);
    const spitze=q=>q===1?(2*normCdf(Math.sqrt(bw))-1)/bw:chiPdf(Math.max(q-2,1e-9),q);   // k = 1: Die Dichte wächst bei 0 über alle Grenzen, also Höhe des ersten Balkens
    const Nh=Math.max(N,10/(spitze(k)*bw)), glocke=N>=Nh, mit=S.andere?ANDERE.filter(q=>q!==k):[];
    const ymax=Math.max(spitze(k)*1.15,Math.max(...h.counts)/(Nh*bw)*1.05,...(S.andere?[.5]:[]));
    $('cH3').innerHTML=`<div class="ph-t"><span class="no">3</span><span><b>Chi-Quadrat-Verteilung</b> mit ${tex('k='+k)} Freiheitsgrad${k>1?'en':''}</span><span class="ph-m">${de(N,0)} Ziehung${N===1?'':'en'}</span></div>`;
    P3.begin(xl,[0,ymax],TOP).frame({xlabel:'\\m{χ}^{2}',ylabel:glocke||!N&&S.andere?'Dichte':'Anzahl',yticks:false}); P3.clip();
    if(N) P3.bricks(h,Nh,S.auf===null?x.slice(N-S.fresh):[],'#7d9cab',ROT);
    B={h,N:Nh,x}; umriss();
    mit.forEach(q=>P3.curve(t=>chiPdf(Math.max(t,1e-9),q),FARBE[ANDERE.indexOf(q)],1.6,ANDERE.indexOf(q)>4?[2,3]:[6,3],900));
    if(glocke||S.andere) P3.curve(pdf,C.h0,2.2,null,900);
    if(nr!==null&&S.auf===null&&S.x[nr]<=xl[1]) P3.vline(S.x[nr],tcol,2,null);
    P3.unclip();
    if(!N&&!S.andere) P3.text('noch nichts gezogen',(P3.x0+P3.x1)/2,(P3.y0+P3.y1)/2,{align:'center',size:13,col:C.muted});
    const leg=[...(glocke||S.andere?[[k,C.h0]]:[]),...mit.map(q=>[q,FARBE[ANDERE.indexOf(q)]])].sort((a,b)=>a[0]-b[0]);
    leg.forEach(([q,f],i)=>P3.label(`— \\m{χ}^{2}_{${q}}`,P3.x1-10,P3.y1+22+i*21,{size:14.5,col:f,w:q===k?700:400,align:'right'}));
    info(N?x:[]);
  }

  function umriss(){ const {h,N,x}=B, c=P3.c, z=(i,voll)=>{ if(!h.counts[i]) return; const a=P3.X(h.edges[i]), b=P3.X(h.edges[i+1])-a, y=Math.min(P3.Y(h.counts[i]/(N*h.bw)),P3.y0-5);
      if(voll){ c.fillStyle='rgba(58,55,96,.45)'; c.fillRect(a,y,b,P3.y0-y); } c.strokeStyle=C.h0; c.lineWidth=voll?2:1.3; c.strokeRect(a,y,b,P3.y0-y); };
    if(maus!==null) z(maus); if(S.sel!==null) z(Math.floor(x[S.sel]/h.bw),true); }

  /* Tabelle der gezeigten Ziehung: oben z, darunter z² */
  function werte(v,aus,auf){
    const el=$('cWerte'), k=S.k, max=Math.min(NMAX,Math.floor((el.clientWidth-30)/44)), viel=k>max, voll=auf>=k;
    const zeile=(n,f)=>`<span class="kx">${tex(n)}</span>${range(0,k-1,1).map(i=>`<span>${v&&(i<auf||n==='z_i')?de(f(v[i]),2):'–'}</span>`).join('')}`;
    el.innerHTML=`<div class="werte-k"><span>${aus?'Ausgewählte':'Letzte'} Ziehung${aus?' <button type="button" title="zurück zur neuesten Ziehung" aria-label="Auswahl aufheben">×</button>':''}</span>${v&&voll?`<b${aus?' class="aus"':''}>${tex('\\chi^2')} = ${de(quad(v),2)}</b>`:''}</div>
      <div class="werte-t" style="grid-template-columns:30px repeat(${viel?1:k},${viel?'1fr':'minmax(0,64px)'});height:43px">${viel?`<span class="werte-h">Einzelwerte erscheinen bis k = ${max}</span>`:zeile('z_i',z=>z)+zeile('z_i^2',z=>z*z)}</div>`;
    const b=el.querySelector('button'); if(b) b.onclick=()=>{ S.sel=null; draw(); };
  }

  function info(x){
    const k=S.k, s=sdev(x), r=(n,a,f,b)=>`<tr><td>${n} ${tex(f)}</td><td>${a}</td><td>${b}</td></tr>`;
    $('cInfo').innerHTML=`<div class="sb-label">Kennzahlen von <span class="kx">${tex('\\chi^2')}</span></div><table class="kt"><tr><th></th><th>simuliert</th><th>Theorie</th></tr>${
      r('Mittelwert',de(mean(x),2),'k',de(k,0))}${r('Varianz',de(s*s,2),'2k',de(2*k,0))}${r('Standardabw.',de(s,2),'\\sqrt{2k}',de(Math.sqrt(2*k),2))}</table>`;
  }

  function zieh(m){ S.sel=null; S.fresh=m; for(let i=0;i<m;i++){ const v=Array.from({length:S.k},randn); S.v.push(v); S.x.push(quad(v)); } }
  function fertig(){ cancelAnimationFrame(S.raf); S.raf=0; S.auf=null; }
  function add(m){ fertig(); zieh(m); draw(); }
  const ruhig=matchMedia('(prefers-reduced-motion: reduce)');
  function langsam(){   // ein Quadrat nach dem anderen dazulegen, am Ende fällt die Summe ins Histogramm
    fertig(); zieh(1); S.auf=0; draw(); const takt=Math.min(480,2400/S.k); let t0=null;
    const bild=t=>{ if(t0===null) t0=t; const n=Math.floor((t-t0)/takt); if(n>S.k){ fertig(); draw(); return; }
      if(Math.min(n,S.k)!==S.auf){ S.auf=Math.min(n,S.k); draw(); } S.raf=requestAnimationFrame(bild); };
    S.raf=requestAnimationFrame(bild);
  }
  const anim=()=>S.langsam&&!ruhig.matches;
  function halt(){ clearInterval(S.timer); S.timer=0; $('cPlay').textContent='▶ Abspielen'; }
  function play(){ if(S.timer) return halt(); $('cPlay').textContent='■ Stopp';
    S.timer=setInterval(()=>{ if(S.raf) return; if(!$('chi').classList.contains('active')) return halt(); const n=S.x.length; if(anim()&&n<3) return langsam(); add(n<30?1:n<200?5:20); if(S.x.length>=3000) halt(); },110); }
  function leer(){ halt(); fertig(); S.v=[]; S.x=[]; S.sel=null; maus=null; draw(); }

  $('cK').max=KMAX; $('cK').oninput=e=>{ S.k=+e.target.value; leer(); };
  $('c1').onclick=()=>{ halt(); anim()?langsam():add(1); }; $('c10').onclick=()=>add(10); $('c500').onclick=()=>add(500);
  $('cPlay').onclick=play; $('cReset').onclick=leer;
  sw('cLangsam',v=>{ S.langsam=v; }); sw('cAndere',v=>{ S.andere=v; draw(); });
  seg('cAx',v=>{ S.ax=v; maus=null; draw(); });
  $('cBins').oninput=e=>{ S.bins=Math.max(5,Math.min(200,+e.target.value||40)); maus=null; draw(); };

  /* Klick auf einen Balken zeigt eine zufällige Ziehung daraus */
  const cv=P3.cv, treffer=ev=>{ if(!B||!B.x.length) return null; const r=cv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top; if(x<P3.x0||x>P3.x1||y<P3.y1||y>P3.y0) return null;
    let best=null, dm=5; B.h.counts.forEach((n,i)=>{ if(!n) return; const a=P3.X(B.h.edges[i]), b=P3.X(B.h.edges[i+1]), d=x<a?a-x:x>b?x-b:0; if(d<dm){ dm=d; best=i; } }); return best; };
  const setze=i=>{ if(i!==maus){ maus=i; draw(); } };
  cv.onmousemove=ev=>{ if(S.raf||S.timer) return; const i=treffer(ev); cv.style.cursor=i===null?'':'pointer'; cv.title=i===null?'':'Klick: eine Ziehung aus diesem Balken zeigen'; setze(i); };
  cv.onmouseleave=()=>{ cv.style.cursor=''; setze(null); };
  cv.onclick=ev=>{ halt(); if(S.raf){ fertig(); draw(); } const i=treffer(ev); if(i===null) return; const drin=[]; B.x.forEach((v,j)=>{ if(Math.floor(v/B.h.bw)===i&&j!==S.sel) drin.push(j); });
    if(drin.length){ S.sel=drin[Math.floor(Math.random()*drin.length)]; draw(); } };
  redraws.chi=draw;
})();
