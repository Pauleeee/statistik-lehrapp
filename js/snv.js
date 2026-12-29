/* =====================================================================
   Reiter „Stichprobenverteilungen“ (#snv): Stichprobenmittel aus beliebiger
   Population → Normalverteilung → standardisiert 𝒩(0, 1);
   Plot 3 lässt sich umdrehen, hinten steht Σ(Xᵢ−X̄)²/σ² → χ² mit n−1
   ===================================================================== */
(function(){
  const S = { dist:'normal', p:{}, n:5, xb:[], v:[], sel:null, last:null, exps:[], sb:[], est:false, chi:false, ber:false, lvl:.95, anim:true, fresh:0, phase:0, raf:0,   // fresh: so viele Stichproben kamen beim letzten Klick dazu (rot)
       // phase (nur im Flug): 1 = neueste fehlt noch in Plot 2 und 3, 2 = nur noch in Plot 3
     ax:'base', own:null, bins:40, timer:null };
  const P1=new Plot($('sP1'),222), P2=new Plot($('sP2'),290), P3=new Plot($('sP3'),290), TOP={t:10}, TCOL='#3a3760', NEU='#c9614a';   // Überschriften stehen als HTML über den Plots (head)
  const D = () => DISTS[S.dist];
  const mu = () => D().mean(S.p), sd = () => D().sd(S.p), se = n => sd()/Math.sqrt(n);
  const xdec = () => (D().nk??2)-1;   // info() rechnet dec+1

  /* Bereich −z_{1−α/2} bis z_{1−α/2} in Plot 3 (zuschaltbar, Überleitung zum Konfidenzintervall); bei „s geschätzt“ das t-Quantil */
  const lvTxt=()=>proz(S.lvl)+' %';
  let gMerk=['',0]; const grenze=()=>{ const k=[S.est,S.lvl,S.n].join(); if(gMerk[0]!==k) gMerk=[k,S.est?tInv((1+S.lvl)/2,S.n-1):normInv((1+S.lvl)/2)]; return gMerk[1]; };
  /* Ist der Bereich eingeschaltet, färbt er die Histogramme in Plot 2 und 3: drinnen blaugrau, draußen rot (wie Treffer und Fehlschlag
     im Reiter Konfidenzintervall). Die neuesten Stichproben sind dann kräftig, ältere blass. */
  const DRIN='#7d9cab', AUS=NEU, bereichAn=()=>S.ber&&!S.chi&&!(S.est&&S.n<2);
  const geteilt=(P,h,N,neu,a,b)=>P.teile(a,b,DRIN,AUS,col=>P.bricks(h,N,neu,col,col));   // feste Grenzen a und b
  /* Skalierung der Histogramme: Solange wenige Stichproben da sind, hat jeder Stein 1/10 der Kurvenhöhe und der Stapel wächst
     unter die Kurve; ab dann ist es ein gewöhnliches Dichte-Histogramm (Fläche 1). Der Übergang ist stufenlos.
     Spätestens bei KURVE_AB ist der Übergang fertig, unabhängig von n, Achse und Balkenzahl. Genau dann erscheint die theoretische
     Kurve, in Plot 2 und 3 gleichzeitig: Vorher passt ihr Maßstab nicht, und sie verriete das Ergebnis. */
  const KURVE_AB=100, nEff=(N,peak,bw)=>Math.max(N, Math.min(KURVE_AB, 10/(peak*bw)));

  /* Überschrift eines Schritts: Nummer, Titel, Angaben rechts, darunter die Formelzeile */
  const head=(k,title,meta,line)=>{ $('sH'+k).innerHTML=`<div class="ph-t"><span class="no">${k}</span><span><b>${title}</b></span><span class="ph-m">${meta}</span></div>${line?`<div class="ph-f">${line}</div>`:''}`; };

  /* Plothöhen aus der Fensterhöhe, damit der ganze Reiter auf eine Bildschirmseite passt; true = Höhen haben sich geändert */
  function fit(){
    const H=id=>$(id).offsetHeight, old=[P1.h,P2.h]; let a=222, b=290;
    if(innerWidth>900){
      const k=$('sPlay').closest('.ctrl'), kids=k.children, ctrl=kids[kids.length-1].getBoundingClientRect().bottom-kids[0].getBoundingClientRect().top+26;
      const card1=H('sH1')+20, card2=$('sP2').parentElement.offsetHeight-$('sP2').offsetHeight;   // Kartenhöhe ohne Plot
      const free=innerHeight-56-28-14-12-H('sInfo')-card2;                         // Navigation, Ränder, Abstände, Kästen
      const row=Math.min(300,Math.max(free*.45,ctrl,card1+150));
      a=Math.round(row-card1); b=Math.round(Math.min(380,Math.max(free-row,128)));
    }
    P1.h=a; P2.h=P3.h=b; return Math.abs(a-old[0])>1||Math.abs(b-old[1])>1;
  }
  /* Die zuletzt gezogene Stichprobe als kleine Tabelle unter den Knöpfen; ab n > 20 nur noch ihr Mittelwert.
     Die Höhe ist immer für 20 Werte reserviert, damit beim Ziehen und beim Ändern von n nichts springt. */
  const NMAX=20;
  function werte(k){
    const el=$('sWerte'), L=zeigt(), sp=Math.max(3,Math.min(10,Math.floor(el.clientWidth/60))), viel=S.n>NMAX;
    el.innerHTML=`<div class="werte-k"><span>${L?.aus?'Ausgewählte':'Letzte'} Stichprobe${L?` in ${D().ul||D().unit}`:''}${L?.aus?' <button type="button" title="zurück zur neuesten Stichprobe" aria-label="Auswahl aufheben">×</button>':''}</span>${L?`<b${L.aus?' class="aus"':''}>${tex('\\bar{x}')} = ${de(L.m,k)}</b>`:''}</div>
      <div class="werte-t" style="grid-template-columns:repeat(${sp},1fr);height:${Math.ceil(NMAX/sp)*21+1}px">${viel?`<span class="werte-h">Einzelwerte erscheinen bis n = ${NMAX}</span>`:(L?L.vals:Array(S.n).fill(null)).map(v=>`<span>${v===null?'–':de(v,k)}</span>`).join('')}</div>`;
    const x=el.querySelector('button'); if(x) x.onclick=()=>{ S.sel=null; draw(); };
  }
  /* Angezeigte Stichprobe: die aus einem Balken ausgewählte (S.sel, violett), sonst die neueste (rot) */
  const zeigt=()=>S.sel===null?S.last:{vals:S.v[S.sel],m:S.xb[S.sel],aus:true};
  let balken={}, maus=null;   // balken[k] = Histogramm in Plot k samt seinen Werten, maus = Balken unter dem Mauszeiger
  const umriss=k=>{ const {P,h,N,werte:w}=balken[k], c=P.c, nr=v=>Math.floor((v-h.edges[0])/h.bw);
    const zeichne=(i,voll)=>{ if(!h.counts[i]) return; const x=P.X(h.edges[i]), b=P.X(h.edges[i+1])-x, y=Math.min(P.Y(h.counts[i]/(N*h.bw)),P.y0-5);
      if(voll){ c.fillStyle='rgba(58,55,96,.45)'; c.fillRect(x,y,b,P.y0-y); } c.strokeStyle=C.h0; c.lineWidth=voll?2:1.3; c.strokeRect(x,y,b,P.y0-y); };
    P.clip(); if(maus&&maus.k===k) zeichne(maus.i); if(S.sel!==null) zeichne(nr(w[S.sel]),true); P.unclip(); };
  function draw(){ paint(); if(fit()) paint(); tabelle(); }

  /* z- bzw. t-Tabelle zu den roten Grenzen in Plot 3 (wie in den Reitern Konfidenzintervall und Gaußtest). Sie liegt über Plot 3, damit er sichtbar bleibt. */
  const T={seite:0,fest:false}, zu=()=>{ T.seite=0; T.fest=false; };
  function tabelle(){
    const el=$('sTab'); if(!S.ber||S.chi||(S.est&&S.n<2)) zu(); if(!T.seite){ el.hidden=true; return; }
    const p=(1+S.lvl)/2, t=S.est?tTabelle(p,'1-\\alpha/2',S.n-1):zTabelle(p,'1-\\alpha/2');
    el.innerHTML=`<div class="tab-kopf"><b>${t.titel}</b><span>${t.weg}</span><button type="button" aria-label="Tabelle schließen">×</button></div><table>${t.html}</table>`
      +(T.seite<0?'<div class="tab-fuss">Linke Grenze: derselbe Wert mit Minus, weil die Kurve symmetrisch ist.</div>':'');
    el.classList.toggle('fest',T.fest); el.hidden=false; el.querySelector('button').onclick=()=>{ zu(); tabelle(); };
    const q=el.offsetParent.getBoundingClientRect(), r=P3.cv.getBoundingClientRect(), x=r.left-q.left+P3.X(Math.max(-4.5,Math.min(4.5,T.seite*grenze())));
    el.style.left=Math.max(0,Math.min(q.width-el.offsetWidth,x-el.offsetWidth/2))+'px'; el.style.top=Math.max(0,r.top-q.top-el.offsetHeight+4)+'px';
  }
  const schwebe=s=>{ if(!T.fest&&s!==T.seite){ T.seite=s; tabelle(); } };

  function paint(){
    const d=D(), m=mu(), s=sd(), e=se(S.n), xr=d.xr(S.p), dec=xdec();
    const th=(v,n)=>normPdf(v,m,se(n));   // theoretische Dichte von X̄
    $('sNv').textContent=S.n; $('sBsp').hidden=!d.bsp; if(d.bsp) $('sBsp').textContent='z. B. '+d.bsp.join(', '); werte(dec+1);

    /* --- Plot 1: Population mit letzter Stichprobe --- */
    let pmax=0; lin(...xr,400).forEach(x=>pmax=Math.max(pmax,d.pdf(x,S.p)));
    P1.begin(xr,[0,pmax*1.22],TOP).frame({xlabel:d.xl, ylabel:'Dichte', yticks:false});
    head(1,'Population','','');
    P1.clip().fill(x=>d.pdf(x,S.p),xr[0],xr[1],'rgba(148,163,184,.25)').curve(x=>d.pdf(x,S.p),'#64748b',2).unclip();
    P1.vline(m,C.h0,1.3,[5,4]).label('\\m{μ}',P1.X(m),P1.y1+14,{col:C.h0});
    const L=zeigt();
    if(L){ const PC=L.aus?'rgba(58,55,96,.85)':'rgba(201,97,74,.9)', LC=L.aus?'#3a3760':'#c9614a', TC=L.aus?'#3a3760':'#b34a33';
      const c=P1.c; P1.clip();
      L.vals.forEach(v=>{ c.beginPath(); c.arc(P1.X(v),P1.y0-9,5,0,2*Math.PI); c.fillStyle=PC; c.fill(); c.strokeStyle='#fff'; c.lineWidth=1; c.stroke(); });
      P1.vline(L.m,LC,2.5,null,P1.y1+22,P1.y0).unclip();
      const lm=L.m, out=lm<xr[0]?-1:lm>xr[1]?1:0, txt=`\\mbar{x} = ${de(lm,dec+1)} ${d.unit}`;   // x̄ außerhalb der Achse: Hinweis am Rand
      if(out) P1.label(out>0?txt+'  →':'←  '+txt, out>0?P1.x1-8:P1.x0+8, P1.y1+36, {col:TC, align:out>0?'right':'left'});
      else { const X=P1.X(lm), w=rich(P1.c,txt,0,0,12,600,null,'left',true)+14, fr=X+w<=P1.x1, fl=X-w>=P1.x0, right=fr&&(lm>m||!fl);   // Seite wählen, auf der der Text passt
        if(fr||fl) P1.label(txt, X+(right?8:-8), P1.y1+36, {col:TC, align:right?'left':'right'}); else P1.label(txt, (P1.x0+P1.x1)/2, P1.y1+36, {col:TC}); }
    }

    /* --- Plot 2: Verteilung der X̄ --- */
    const xl = S.ax==='own' ? S.own : S.ax==='zoom' ? [m-4.5*e, m+4.5*e] : xr;
    axisUI(xl);
    const xb2=S.phase===1?S.xb.slice(0,-1):S.xb, hs = histo(xb2, xl[0], xl[1], S.bins), N=xb2.length;
    const N2=nEff(N,th(m,S.n),hs.bw); let ymax = N ? Math.max(...hs.counts)/(N2*hs.bw) : 0;
    const bell=(S.phase?S.xb.length-1:S.xb.length)>=KURVE_AB, leer=P=>P.text('noch keine Stichprobe gezogen',(P.x0+P.x1)/2,(P.y0+P.y1)/2,{align:'center',size:13,col:C.muted});
    ymax=Math.max(ymax, th(m,S.n));
    const eh = S.exps.map(x=>({x, h:histo(x.xb, xl[0], xl[1], S.bins), ne:nEff(x.xb.length,th(m,x.n),hs.bw)}));
    eh.forEach(({x,h,ne})=>{ ymax=Math.max(ymax, Math.max(...h.counts)/(ne*h.bw)); ymax=Math.max(ymax,th(m,x.n)); });
    if(!ymax) ymax=th(m,S.n);
    P2.begin(xl,[0,ymax*1.12],TOP).frame({xlabel:'\\mbar{x} in '+(d.ul||d.unit), ylabel:bell?'Dichte':'Anzahl', yticks:false});
    head(2,`Mittelwerte</b> ${tex('\\overline{X}=\\frac{1}{n}\\sum_{i=1}^{n}X_i',1)}<b>`,`${de(N,0)} Stichpr.`,'');
    P2.clip();
    const neu2=S.phase===1?[]:xb2.slice(N-S.fresh), g2=bereichAn()?grenze():null;
    if(g2!==null&&!S.est){ P2.zone(m-g2*e,m+g2*e); if(N) geteilt(P2,hs,N2,neu2,m-g2*e,m+g2*e); [-1,1].forEach(v=>P2.vline(m+v*g2*e,C.crit,1.8,[6,4])); }
    else if(g2!==null&&N){   // s geschätzt: Die Grenze für x̄ hängt vom s der Stichprobe ab, also entscheidet bei jeder ihr eigenes t
      const raus=(v,i)=>Math.abs(v-m)>g2*S.sb[i]/Math.sqrt(S.n), z=f=>histo(xb2.filter(f),xl[0],xl[1],S.bins).counts;
      P2.bricks(hs,N2,neu2,DRIN,DRIN,{col:AUS,alle:z(raus),neu:z((v,i)=>i>=N-neu2.length&&raus(v,i))}); }
    else if(N) P2.bricks(hs,N2,neu2,DRIN,NEU);
    balken={2:{P:P2,h:hs,N:N2,werte:xb2}}; umriss(2);
    eh.forEach(({x,h,ne})=>{ P2.steps(h.edges,h.counts,ne,x.col,2); if(x.xb.length>=KURVE_AB) P2.curve(v=>th(v,x.n),x.col,1.4,[5,4]); });
    if(bell) P2.curve(v=>th(v,S.n),C.h0,2);
    P2.vline(m,C.h0,1.2,[5,4]).unclip();
    if(!N&&!eh.length) leer(P2);
    if(bell) P2.text('— 𝒩(\\m{μ}, \\m{σ}^{2}/\\m{n})', P2.x0+7, P2.y1+19, {size:15,col:C.h0});

    const ab=$('sAb'); ab.hidden=!N||!S.fresh; ab.style.color=g2===null?'':'#475569'; ab.textContent=`■ neueste${S.fresh>1?' '+S.fresh:''} ×`;   // Klick schließt ab: Die roten Steine werden Teil des Experiments
    ab.style.top=P2.cv.offsetTop+P2.y1+2+'px'; ab.style.right=ab.parentElement.clientWidth-P2.cv.offsetLeft-P2.x1+3+'px';

    if(S.chi) return paintChi(m,s,e,dec,bell,leer);
    /* --- Plot 3: standardisiert, mit σ (→ z) oder mit dem s der jeweiligen Stichprobe (→ t) --- */
    const zl=[-4.5,4.5], zb=Math.max(10,Math.round(S.bins*0.6)), est=S.est, mid=()=>(P3.x0+P3.x1)/2;
    head(3, (est?'Mit s standardisiert':'Standardisiert')+`</b> ${tex(est?'t=\\frac{\\overline{X}-\\mu}{s/\\sqrt{n}}':'z=\\frac{\\overline{X}-\\mu}{\\sigma/\\sqrt{n}}',1)}<b>`,'','');
    const std = (xb,sb,n) => est ? xb.map((v,i)=>(v-m)/(sb[i]/Math.sqrt(n))) : xb.map(v=>(v-m)/se(n));
    if(est && S.n<2){
      P3.begin(zl,[0,0.45],TOP).frame({xlabel:'\\m{t}', yticks:false, xticks:range(-4,4,1)});
      P3.text('Aus einer einzigen Beobachtung', mid(), P3.y1+90, {align:'center',size:14,w:600,col:C.crit}).text('lässt sich s nicht berechnen: n ≥ 2 wählen', mid(), P3.y1+110, {align:'center',size:14,w:600,col:C.crit});
      return info(m,s,e,[],dec);
    }
    const xb3=S.phase?S.xb.slice(0,-1):S.xb, M=xb3.length, zs=std(xb3,S.sb,S.n), hz=histo(zs,...zl,zb), tc=x=>tPdf(x,S.n-1);
    const ne=k=>nEff(k,normPdf(0),hz.bw), N3=ne(M);
    let zmax=normPdf(0); if(M) zmax=Math.max(zmax, Math.max(...hz.counts)/(N3*hz.bw));
    const ez = S.exps.filter(x=>!est||x.n>1).map(x=>{ const z=std(x.xb,x.sb,x.n), h=histo(z,...zl,zb); zmax=Math.max(zmax,Math.max(...h.counts)/(ne(z.length)*h.bw)); return {x,z,h}; });
    const bell3=bell||ez.some(q=>q.z.length>=KURVE_AB);   // gespeicherte Experimente haben in Plot 2 ihre Kurve, also auch hier
    const g=S.ber?grenze():null, wert=g!==null&&!S.phase&&M?zs[S.sel??M-1]:null;   // wert: z bzw. t der gezeigten Stichprobe
    P3.begin(zl,[0,zmax*(g===null?1.12:1.3)],TOP).frame({xlabel:g!==null?'':est?'\\m{t}':'\\m{z}', ylabel:bell3?'Dichte':'Anzahl', ...(bell3?{}:{yticks:false}), xticks:range(-4,4,1)});
    if(g!==null) P3.text(est?'\\m{t}':'\\m{z}',P3.x1+6,P3.y0+4,{col:C.muted,size:14});
    P3.clip();
    const neu3=S.phase?[]:zs.slice(M-S.fresh); if(g!==null) P3.zone(-g,g);
    if(M){ if(g!==null) geteilt(P3,hz,N3,neu3,-g,g); else P3.bricks(hz,N3,neu3,DRIN,NEU); }
    balken[3]={P:P3,h:hz,N:N3,werte:zs}; umriss(3);
    ez.forEach(({x,z,h})=>P3.steps(h.edges,h.counts,ne(z.length),x.col,2));
    if(bell3){ P3.curve(normPdf,C.h0,est?1.6:2,est?[5,4]:null); if(est) P3.curve(tc,TCOL,2.4); }
    if(wert!==null) P3.vline(wert,S.sel===null?NEU:TCOL,2.5,null,P3.y1+30);
    P3.unclip(); if(!M&&!ez.length) leer(P3);
    if(g!==null){ grenzen(P3,g,est); P3.label(`1 − \\m{α} = ${lvTxt()}`,P3.X(0),P3.y1+17,{col:'#3f6475',size:13}); }
    if(wert!==null) document.querySelector('#sH3 .ph-m').innerHTML=`<b style="color:${S.sel===null?'#b34a33':TCOL}">${tex(`${est?'t':'z'}=${texNum(wert,2)}`)}<br>${Math.abs(wert)<=g?'drinnen':'draußen'}</b>`;
    if(bell3) P3.label(est?'- - 𝒩(0, 1)':'— 𝒩(0, 1)', P3.x0+7, P3.y1+19, {size:15,w:400,align:'left',col:C.h0});
    if(est){ if(bell3) P3.label(`— \\m{t}_{${S.n-1}}`, P3.x0+7, P3.y1+40, {size:15,w:600,align:'left',col:TCOL});
      const k=zs.filter(z=>!(Math.abs(z)<=zl[1])).length; if(k) P3.text(`${k} außerhalb der Achse`, P3.x1-6, P3.y1+(g===null?14:38), {size:11.5,col:C.crit,align:'right'}); }

    info(m,s,e,zs,dec);
  }

  /* --- Plot 3, Rückseite: Σ(xᵢ−x̄)²/σ² je Stichprobe, bei normalverteilten Daten χ² mit n−1 Freiheitsgraden --- */
  function paintChi(m,s,e,dec,bell,leer){
    const k=S.n-1, ex=S.exps.filter(x=>x.n>1), kmax=Math.max(k,1,...ex.map(x=>x.n-1)), xl=[0,Math.ceil(kmax+4.2*Math.sqrt(2*kmax)+3)], nb=Math.max(10,Math.round(S.bins*0.6));   // Achse hängt nur von n ab
    head(3,`Chi-Quadrat</b> ${tex('\\chi^2=\\sum_{i=1}^{n}\\frac{(X_i-\\overline{X})^2}{\\sigma^2}',1)}<b>`,'','');
    if(k<1){ P3.begin(xl,[0,1],TOP).frame({xlabel:'\\m{χ}^{2}',yticks:false}); const x=(P3.x0+P3.x1)/2, o={align:'center',size:14,w:600,col:C.crit};
      P3.text('Eine einzige Beobachtung',x,P3.y1+60,o).text('streut nicht um ihr x̄: n ≥ 2 wählen',x,P3.y1+80,o); return info(m,s,e,[],dec); }
    const quad=(sb,n)=>sb.map(v=>(n-1)*v*v/(s*s)), qs=quad(S.phase?S.sb.slice(0,-1):S.sb,S.n), M=qs.length, h=histo(qs,...xl,nb), bw=h.bw;
    const ne=(N,q)=>nEff(N,chiSpitze(q,bw),bw), N3=ne(M,k), pdf=q=>x=>chiPdf(Math.max(x,1e-9),q);
    let ymax=Math.max(chiSpitze(k,bw)*1.1,Math.max(...h.counts)/(N3*bw));
    const eq=ex.map(x=>{ const g=histo(quad(x.sb,x.n),...xl,nb), N=ne(x.sb.length,x.n-1); ymax=Math.max(ymax,chiSpitze(x.n-1,bw),Math.max(...g.counts)/(N*bw)); return {x,g,N}; });
    P3.begin(xl,[0,ymax*1.12],TOP).frame({xlabel:'\\m{χ}^{2}',ylabel:bell?'Dichte':'Anzahl',yticks:false}); P3.clip();
    if(M) P3.bricks(h,N3,S.phase?[]:qs.slice(M-S.fresh),'#7d9cab',NEU);
    balken[3]={P:P3,h,N:N3,werte:qs}; umriss(3);
    eq.forEach(({x,g,N})=>{ P3.steps(g.edges,g.counts,N,x.col,2); if(x.sb.length>=KURVE_AB) P3.curve(pdf(x.n-1),x.col,1.4,[5,4],900); });
    if(bell) P3.curve(pdf(k),C.h0,2.2,null,900);
    P3.unclip(); if(!M&&!eq.length) leer(P3);
    if(bell) P3.label(`— \\m{χ}^{2}_{${k}}`,P3.x1-10,P3.y1+22,{size:15,col:C.h0,align:'right'});
    const aus=qs.filter(q=>q>=xl[1]).length; if(aus) P3.text(aus===1?'1 Wert außerhalb':`${aus} Werte außerhalb`,P3.x1-6,P3.y1+(bell?42:14),{size:11.5,col:C.crit,align:'right'});
    info(m,s,e,qs,dec);
  }

  /* x-Achse von Plot 2: „wie oben“, „herangezoomt“ oder eigene Grenzen (von/bis) */
  function axisUI(xl){
    $$('#sAx button').forEach(b=>b.classList.toggle('sel',b.dataset.v===S.ax));
    document.querySelector('#snv .axlim').hidden=S.ax!=='own';
    const st=niceStep(xl[1]-xl[0],10), d=decs(st)+1;
    [['sAxA',xl[0]],['sAxB',xl[1]]].forEach(([id,v])=>{ const el=$(id); el.step=st;
      if(document.activeElement!==el){ el.value=+v.toFixed(d); el.classList.remove('bad'); } });
  }
  function readAxis(){ const a=parseFloat($('sAxA').value), b=parseFloat($('sAxB').value), ok=b>a;   // ungültig: alte Achse bleibt
    ['sAxA','sAxB'].forEach(id=>$(id).classList.toggle('bad',!ok));
    if(ok){ S.ax='own'; S.own=[a,b]; draw(); } }

  function info(m,s,e,zs,dec){
    const N=S.xb.length, mx=N?mean(S.xb):NaN, sx=sdev(S.xb), g=S.ber&&!S.chi&&!(S.est&&S.n<2)?grenze():1.96, inside=zs.length?zs.filter(z=>Math.abs(z)<=g).length/zs.length:NaN;
    const L=zeigt(), ls=L&&S.n>1?sdev(L.vals):NaN;   // s der gezeigten Stichprobe
    const est=S.est, v=S.n-1, fin=zs.filter(Number.isFinite), th95=est&&v>0?2*tCdf(g,v)-1:NaN, zT=2*normCdf(g)-1, p1=x=>pct(x,Math.abs(1000*x-10*Math.round(100*x))<.5?0:1);
    /* Tabelle: erste Spalte Name, danach je Spaltenkopf ein Wert */
    const tab=(heads,rows)=>`<table class="kt">${heads?`<tr><th></th>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>`:''}${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    const u=D().unit, sq=x=>x*x, xq='\\bar{x}', XQ=tex(xq), s2=k=>tex(`s_{${k}}^2`), s1=k=>tex(`s_{${k}}`), ab=k=>tex(`|${k}|\\le ${texNum(g,2)}`);
    const w=(x,d)=>Number.isFinite(x)?`${de(x,d)} ${u}`:'–', w2=x=>Number.isFinite(x)?`${x>=1e6?de(x/1e6,2)+' Mio.':de(x,x>=1000?0:x>=100?1:2)} ${u}²`:'–';   // Varianz: Einheit zum Quadrat
    const X=n=>`<span class="wo">${n} </span>`, NV='Varianz', NS='Standardabw<span class="lg">eichung</span><span class="sm">.</span>', tv=v>2?v/(v-2):v===2?Infinity:NaN, inf=x=>x===Infinity?'∞':de(x,2);
    $('sInfo').innerHTML=`
      <div class="info-card"><div class="info-card-title"><span class="no">1</span>Population</div>${tab(['Stichprobe','wahr'],[[X('Mittelwert')+tex('\\bar{x}')+' / '+tex('\\mu'),w(L?L.m:NaN,dec+1),w(m,dec+1)],[X(NV)+tex('s^2')+' / '+tex('\\sigma^2'),w2(sq(ls)),w2(sq(s))],[X(NS)+tex('s')+' / '+tex('\\sigma'),w(ls,dec+1),w(s,dec+1)]])}</div>
      <div class="info-card"><div class="info-card-title"><span class="no">2</span>Mittelwerte ${tex('\\overline{X}')} (${tex('n='+S.n)})</div>${tab(['simuliert','Theorie'],[
          ['Mittelwert der '+XQ,w(mx,dec+1),w(m,dec+1)],[`${NV} der ${XQ}`,w2(sq(sx)),w2(sq(e))],[`${NS} der ${XQ}`,w(sx,dec+1),w(e,dec+1)]])}</div>
      ${S.chi ? `<div class="info-card"><div class="info-card-title"><span class="no">3</span>Chi-Quadrat: ${tex('\\chi^2')}</div>${tab(['simuliert',v>0?tex(`\\chi^2_{${v}}`):'Theorie'],[
          ['Freiheitsgrade '+tex('n-1'),'',v>0?v:'–'],['Mittelwert der '+tex('\\chi^2'),de(mean(zs),2),v>0?v:'–'],[NV,de(sq(sdev(zs)),2),v>0?2*v:'–'],[NS,de(sdev(zs),2),v>0?de(Math.sqrt(2*v),2):'–']])}</div>`
        : est ? `<div class="info-card"><div class="info-card-title"><span class="no">3</span>Mit ${tex('s')} standardisiert: ${tex('t')}</div>${tab(['simuliert',tex(`t_{${Math.max(v,0)}}`),tex('\\mathcal{N}(0,1)')],[
          ['Mittelwert der '+tex('t'),de(mean(fin),2),v>1?'0':'–','0'],[`${NV} ${s2('t')}`,de(sq(sdev(fin)),2),inf(tv),'1'],[`${NS} ${s1('t')}`,de(sdev(fin),2),inf(Math.sqrt(tv)),'1'],['Anteil '+ab('t'),pct(inside),pct(th95),p1(zT)]])}</div>`
        : `<div class="info-card"><div class="info-card-title"><span class="no">3</span>Standardisiert: ${tex('z')}</div>${tab(['simuliert','Theorie'],[
          ['Mittelwert der '+tex('z'),de(mean(zs),2),'0'],[`${NV} ${s2('z')}`,de(sq(sdev(zs)),2),'1'],[`${NS} ${s1('z')}`,de(sdev(zs),2),'1'],['Anteil '+ab('z'),pct(inside),p1(zT)]])}</div>`}`;
    $('sExpList').innerHTML = S.exps.map((x,i)=>`<div class="exp"><span class="sw" style="background:${x.col}"></span>n = ${x.n} · ${x.xb.length} Stichpr.<button class="x" data-i="${i}" title="entfernen">×</button></div>`).join('');
    $$('#sExpList .x').forEach(b=>b.onclick=()=>{ S.exps.splice(+b.dataset.i,1); draw(); });
  }

  /* Flug der neuesten Stichprobe: Punkte → x̄ (Plot 1) → Plot 2 → Plot 3, gezeichnet auf einer Ebene über den Plots */
  const grid=$('sP1').closest('.plotgrid'), ov=document.createElement('canvas'); ov.className='flyer'; grid.append(ov);
  function cancelFly(){ if(!S.raf&&!S.phase) return; cancelAnimationFrame(S.raf); S.raf=0; S.phase=0; ov.width=ov.width; }
  function fly(werte){   // werte: vorgegebene Stichprobe statt einer zufälligen
    cancelFly(); pull(1,werte); draw(); const t2=P2.tgt, t3=P3.tgt;          // einmal fertig zeichnen: liefert die Landepunkte
    S.phase=1; draw();
    const dpr=window.devicePixelRatio||1, g=grid.getBoundingClientRect(), c=ov.getContext('2d'); ov.width=g.width*dpr; ov.height=g.height*dpr;
    const at=(P,p)=>{ const r=P.cv.getBoundingClientRect(), q=grid.getBoundingClientRect(); return p&&[r.left-q.left+p[0], r.top-q.top+p[1]]; };
    const dots=S.last.vals.map(v=>at(P1,[P1.X(v),P1.y0-9])), A=at(P1,[P1.X(S.last.m),P1.y0-34]), B2=at(P2,t2), C3=at(P3,t3);
    const ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t), mix=(a,b,t)=>a+(b-a)*t, ball=(x,y,r)=>{ c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fillStyle=NEU; c.fill(); c.strokeStyle='#fff'; c.lineWidth=1.5; c.stroke(); };
    const steps=[ [250,()=>dots.forEach(p=>ball(p[0],p[1],5))],
      [550,t=>dots.forEach(p=>ball(mix(p[0],A[0],ease(t)),mix(p[1],A[1],ease(t)),5+2*t))],
      [600,t=>B2&&ball(mix(A[0],B2[0],t*t),mix(A[1],B2[1],t*t),8)],
      S.chi ? [800,t=>C3&&dots.forEach(p=>ball(mix(p[0],C3[0],ease(t)),mix(p[1],C3[1],ease(t)),6))]   // χ² entsteht aus den Einzelwerten, nicht aus X̄
      : [700,t=>B2&&C3&&ball(mix(B2[0],C3[0],ease(t)),mix(B2[1],C3[1],ease(t))-60*Math.sin(Math.PI*t),8)] ];
    let k=0, t0=null;
    const frame=now=>{ if(t0===null) t0=now; let t=(now-t0)/steps[k][0];
      if(t>=1){ k++; t0=now; t=0; if(k===3){ S.phase=2; draw(); } if(k===4){ cancelFly(); draw(); return; } }
      c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,g.width,g.height); steps[k][1](t); S.raf=requestAnimationFrame(frame); };
    S.raf=requestAnimationFrame(frame);
  }
  const still=matchMedia('(prefers-reduced-motion: reduce)'), animOn=()=>S.anim&&!still.matches;

  /* Plot 3 wie eine Karte umdrehen: bis zur Kante drehen, neu zeichnen, von der anderen Seite aufdrehen */
  const karte=P3.cv.parentElement; let dreh=null;
  function seite(){ S.chi=!S.chi; karte.classList.toggle('chi',S.chi); knopf(); draw(); }
  function knopf(){ $('sFlip').innerHTML='↻ zu '+tex(S.chi?(S.est?'t':'z'):'\\chi^2'); }
  function wende(){
    if(dreh) return; if(S.raf){ cancelFly(); draw(); } maus=null; if(still.matches) return seite();
    const r=S.chi?-1:1, g=a=>({transform:`perspective(1400px) rotateY(${a*r}deg)`}); karte.classList.add('dreht');
    const a=dreh=karte.animate([g(0),g(90)],{duration:380,easing:'ease-in',fill:'forwards'});
    a.onfinish=()=>{ seite(); dreh=karte.animate([g(-90),g(0)],{duration:620,easing:'cubic-bezier(.2,.9,.3,1.25)'}); a.cancel();   // schwingt am Ende leicht nach
      dreh.onfinish=()=>{ dreh=null; karte.classList.remove('dreht'); }; };
  }
  $('sFlip').onclick=wende; knopf();

  function pull(k,werte){ S.fresh=k; S.sel=null; const d=D(); for(let i=0;i<k;i++){ const vals=werte?werte.slice():Array.from({length:S.n},()=>d.sample(S.p)), m=mean(vals); S.xb.push(m); S.v.push(vals); S.sb.push(sdev(vals)); S.last={vals,m}; } }
  function add(k){ cancelFly(); pull(k); draw(); }
  function stop(){ clearInterval(S.timer); S.timer=null; $('sPlay').textContent='▶ Abspielen'; }
  function play(){ if(S.timer) return stop(); $('sPlay').textContent='■ Stopp';
    S.timer=setInterval(()=>{ if(S.raf||dreh) return; if(animOn()&&S.xb.length<5) return fly();   // die ersten fünf in Ruhe, dann schnell
      add(S.xb.length<30?1:S.xb.length<200?5:20); if(S.xb.length>=3000) stop(); },110); }
  const reset=(all)=>{ stop(); cancelFly(); S.xb=[]; S.sb=[]; S.v=[]; S.sel=null; maus=null; S.last=null; if(all) S.exps=[]; draw(); };

  /* Klick auf einen Balken in Plot 2 oder 3 zeigt oben eine zufällige Stichprobe daraus, noch ein Klick eine andere */
  [[2,P2],[3,P3]].forEach(([k,P])=>{ const cv=P.cv;
    const treffer=ev=>{ const q=balken[k]; if(!q||!S.xb.length) return null; const r=cv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top;
      if(x<P.x0||x>P.x1||y<P.y1||y>P.y0) return null;
      let best=null, dm=5; q.h.counts.forEach((v,i)=>{ if(!v) return; const a=P.X(q.h.edges[i]), b=P.X(q.h.edges[i+1]), d=x<a?a-x:x>b?x-b:0; if(d<dm){ dm=d; best=i; } }); return best; };   // bis 5 px daneben zählt noch
    const setze=i=>{ if((maus?.k===k?maus.i:null)===i) return; maus=i===null?null:{k,i}; draw(); };
    const rand=ev=>{ if(k!==3||!S.ber||S.chi) return 0; const r=cv.getBoundingClientRect(); return grenzeBei(P,ev.clientX-r.left,ev.clientY-r.top,8); };   // rote Grenze unter der Maus
    cv.onmousemove=ev=>{ if(S.raf||S.timer) return; const g=rand(ev), i=g?null:treffer(ev); schwebe(g); cv.style.cursor=g?'help':i===null?'':'pointer'; cv.title=i===null?'':'Klick: eine Stichprobe aus diesem Balken zeigen'; setze(i); };
    cv.onmouseleave=()=>{ schwebe(0); cv.style.cursor=''; setze(null); };
    cv.onclick=ev=>{ const g=rand(ev); if(g){ if(T.fest&&T.seite===g) zu(); else { T.fest=true; T.seite=g; } tabelle(); return; }   // Klick auf die Grenze hält die Tabelle fest
      stop(); if(S.raf){ cancelFly(); draw(); } const i=treffer(ev); if(i===null) return; const {h,werte:w}=balken[k];
      const drin=[]; w.forEach((v,j)=>{ if(Math.floor((v-h.edges[0])/h.bw)===i&&j!==S.sel) drin.push(j); });
      if(drin.length){ S.sel=drin[Math.floor(Math.random()*drin.length)]; draw(); } }; });

  let axDist=S.dist;   // neue Population = andere Größenordnung, eigene Grenzen passen dann nicht mehr
  distControls('s', S, ()=>{ if(S.dist!==axDist){ axDist=S.dist; if(S.ax==='own') S.ax='base'; } reset(true); });
  $$('#sAx button').forEach(b=>b.onclick=()=>{ if(b.dataset.v==='own') readAxis(); else { S.ax=b.dataset.v; draw(); } });
  ['sAxA','sAxB'].forEach(id=>{ $(id).oninput=readAxis; $(id).onblur=()=>draw(); });
  $('sN').oninput=e=>{ S.n=+e.target.value; reset(false); };
  $('sBins').oninput=e=>{ S.bins=Math.max(5,Math.min(200,+e.target.value||40)); draw(); };
  $('s1').onclick=()=>animOn()&&!dreh?fly():add(1); sw('sAnim',v=>{ S.anim=v; }); $('s10').onclick=()=>add(10); $('s500').onclick=()=>add(500);
  $('sBsp').onclick=()=>{ const w=D().bsp; S.n=w.length; $('sN').value=S.n; reset(false); if(animOn()&&!dreh) fly(w); else { pull(1,w); draw(); } };   // immer als erste Stichprobe, also vorher leeren
  $('sAb').onclick=()=>{ stop(); cancelFly(); S.fresh=0; draw(); };
  $('sPlay').onclick=play; $('sReset').onclick=()=>reset(false);
  $('sSave').onclick=()=>{ if(!S.xb.length) return; if(S.exps.length>=5) S.exps.shift();
    const used=S.exps.map(x=>x.col), col=C.exp.find(c=>!used.includes(c))||C.exp[0];
    S.exps.push({n:S.n, xb:S.xb.slice(), sb:S.sb.slice(), col}); draw(); };
  sw('sBer',v=>{ S.ber=v; $('sBerR').hidden=!v; if(v&&S.chi) wende(); draw(); });
  rastRegler('sLvl','sRast',NIVEAU,[SIGMA1,900,950,990,999],950,v=>{ S.lvl=v/1000; $('sLv').textContent=lvTxt(); draw(); }); $('sLv').textContent=lvTxt();
  seg('sEst',v=>{ S.est=v==='s'; $('sBerT').innerHTML=tex(S.est?'\\pm t_{n-1;\\,1-\\alpha/2}':'\\pm z_{1-\\alpha/2}'); draw(); });
  addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&T.seite){ zu(); tabelle(); } });
  redraws.snv=draw;
})();
