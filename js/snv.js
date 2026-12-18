/* =====================================================================
   Reiter „Standardnormalverteilung“: Stichprobenmittel aus beliebiger
   Grundverteilung → Normalverteilung → standardisiert 𝒩(0, 1)
   ===================================================================== */
(function(){
  const S = { dist:'normal', p:{}, n:5, xb:[], last:null, exps:[], sb:[], est:false, anim:true, fresh:0, phase:0, raf:0,   // fresh: so viele Stichproben kamen beim letzten Klick dazu (orange)
       // phase (nur im Flug): 1 = neueste fehlt noch in Plot 2 und 3, 2 = nur noch in Plot 3
     ax:'base', own:null, bins:40, timer:null };
  const P1=new Plot($('sP1'),222), P2=new Plot($('sP2'),290), P3=new Plot($('sP3'),290), TOP={t:10}, TCOL='#1f8a8a', NEU='#e8743b';   // Überschriften stehen als HTML über den Plots (head)
  const D = () => DISTS[S.dist];
  const mu = () => D().mean(S.p), sd = () => D().sd(S.p), se = n => sd()/Math.sqrt(n);
  const xdec = () => (D().nk??2)-1;   // info() rechnet dec+1

  /* Skalierung der Histogramme: Solange wenige Stichproben da sind, hat jeder Stein 1/10 der Kurvenhöhe und der Stapel wächst
     unter die Kurve; ab dann ist es ein gewöhnliches Dichte-Histogramm (Fläche 1). Der Übergang ist stufenlos.
     Die theoretische Kurve erscheint erst ab dem Dichte-Histogramm: Vorher passt ihr Maßstab nicht, und sie verriete das Ergebnis. */
  const nEff=(N,peak,bw)=>Math.max(N, 10/(peak*bw));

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
      a=Math.round(row-card1); b=Math.round(Math.min(380,Math.max(free-row,150)));
    }
    P1.h=a; P2.h=P3.h=b; return Math.abs(a-old[0])>1||Math.abs(b-old[1])>1;
  }
  function draw(){ paint(); if(fit()) paint(); }

  function paint(){
    const d=D(), m=mu(), s=sd(), e=se(S.n), xr=d.xr(S.p), dec=xdec();
    const th=(v,n)=>normPdf(v,m,se(n));   // theoretische Dichte von X̄
    $('sNv').textContent=S.n;

    /* --- Plot 1: Grundverteilung mit letzter Stichprobe --- */
    let pmax=0; lin(...xr,400).forEach(x=>pmax=Math.max(pmax,d.pdf(x,S.p)));
    P1.begin(xr,[0,pmax*1.22],TOP).frame({xlabel:d.xl, ylabel:'Dichte', yticks:false});
    head(1,'Grundverteilung','','');
    P1.clip().fill(x=>d.pdf(x,S.p),xr[0],xr[1],'rgba(148,163,184,.25)').curve(x=>d.pdf(x,S.p),'#64748b',2).unclip();
    P1.vline(m,C.h0,1.3,[5,4]).label('\\m{μ}',P1.X(m),P1.y1+14,{col:C.h0});
    if(S.last){
      const c=P1.c; P1.clip();
      S.last.vals.forEach(v=>{ c.beginPath(); c.arc(P1.X(v),P1.y0-9,5,0,2*Math.PI); c.fillStyle='rgba(232,116,59,.9)'; c.fill(); c.strokeStyle='#fff'; c.lineWidth=1; c.stroke(); });
      P1.vline(S.last.m,'#e8743b',2.5,null,P1.y1+22,P1.y0).unclip();
      const lm=S.last.m, out=lm<xr[0]?-1:lm>xr[1]?1:0, txt=`\\mbar{x} = ${de(lm,dec+1)} ${d.unit}`;   // x̄ außerhalb der Achse: Hinweis am Rand
      if(out) P1.label(out>0?txt+'  →':'←  '+txt, out>0?P1.x1-8:P1.x0+8, P1.y1+36, {col:'#c2410c', align:out>0?'right':'left'});
      else { const X=P1.X(lm), w=rich(P1.c,txt,0,0,12,600,null,'left',true)+14, fr=X+w<=P1.x1, fl=X-w>=P1.x0, right=fr&&(lm>m||!fl);   // Seite wählen, auf der der Text passt
        if(fr||fl) P1.label(txt, X+(right?8:-8), P1.y1+36, {col:'#c2410c', align:right?'left':'right'}); else P1.label(txt, (P1.x0+P1.x1)/2, P1.y1+36, {col:'#c2410c'}); }
    }

    /* --- Plot 2: Verteilung der X̄ --- */
    const xl = S.ax==='own' ? S.own : S.ax==='zoom' ? [m-4.5*e, m+4.5*e] : xr;
    axisUI(xl);
    const xb2=S.phase===1?S.xb.slice(0,-1):S.xb, hs = histo(xb2, xl[0], xl[1], S.bins), N=xb2.length;
    const N2=nEff(N,th(m,S.n),hs.bw); let ymax = N ? Math.max(...hs.counts)/(N2*hs.bw) : 0;
    const bell2=N2<=N, leer=P=>P.text('noch keine Stichprobe gezogen',(P.x0+P.x1)/2,(P.y0+P.y1)/2,{align:'center',size:13,col:C.muted});
    ymax=Math.max(ymax, th(m,S.n));
    const eh = S.exps.map(x=>({x, h:histo(x.xb, xl[0], xl[1], S.bins), ne:nEff(x.xb.length,th(m,x.n),hs.bw)}));
    eh.forEach(({x,h,ne})=>{ ymax=Math.max(ymax, Math.max(...h.counts)/(ne*h.bw)); ymax=Math.max(ymax,th(m,x.n)); });
    if(!ymax) ymax=th(m,S.n);
    P2.begin(xl,[0,ymax*1.12],TOP).frame({xlabel:'\\mbar{x} in '+d.unit, ylabel:N2>N?'Anzahl':'Dichte', yticks:false});
    head(2,`Mittelwerte</b> ${tex('\\overline{X}=\\frac{1}{n}\\sum_{i=1}^{n}X_i',1)}<b>`,`${de(N,0)} Stichpr.`,'');
    P2.clip();
    if(N) P2.bricks(hs,N2,S.phase===1?[]:xb2.slice(N-S.fresh),'#2563eb',NEU);
    eh.forEach(({x,h,ne})=>{ P2.steps(h.edges,h.counts,ne,x.col,2); if(ne<=x.xb.length) P2.curve(v=>th(v,x.n),x.col,1.4,[5,4]); });
    if(bell2) P2.curve(v=>th(v,S.n),C.h0,2);
    P2.vline(m,C.h0,1.2,[5,4]).unclip();
    if(!N&&!eh.length) leer(P2);
    if(bell2) P2.text('— 𝒩(\\m{μ}, \\m{σ}^{2}/\\m{n})', P2.x0+7, P2.y1+19, {size:15,col:C.h0});

    if(N) P2.label(S.fresh>1?`■ neueste ${S.fresh}`:'■ neueste', P2.x1-6, P2.y1+14, {size:11.5,col:'#c2410c',align:'right'});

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
    P3.begin(zl,[0,zmax*1.12],TOP).frame({xlabel:est?'\\m{t}':'\\m{z}', ylabel:N3>M?'Anzahl':'Dichte', ...(N3>M?{yticks:false}:{}), xticks:range(-4,4,1)});
    P3.clip();
    if(M) P3.bricks(hz,N3,S.phase?[]:zs.slice(M-S.fresh),'#2563eb',NEU);
    ez.forEach(({x,z,h})=>P3.steps(h.edges,h.counts,ne(z.length),x.col,2));
    const bell3=N3<=M;
    if(bell3){ P3.curve(normPdf,C.h0,est?1.6:2,est?[5,4]:null); if(est) P3.curve(tc,TCOL,2.4); }
    P3.unclip(); if(!M&&!ez.length) leer(P3);
    if(bell3) P3.text(est?'- - 𝒩(0, 1)':'— 𝒩(0, 1)', P3.x0+7, P3.y1+19, {size:15,col:C.h0});
    if(est){ if(bell3) P3.text(`— \\m{t}_{${S.n-1}}`, P3.x0+7, P3.y1+40, {size:15,w:600,col:TCOL});
      const k=zs.filter(z=>!(Math.abs(z)<=zl[1])).length; if(k) P3.text(`${k} Werte außerhalb`, P3.x1-6, P3.y1+14, {size:11.5,col:C.crit,align:'right'}); }

    info(m,s,e,zs,dec);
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
    const N=S.xb.length, mx=N?mean(S.xb):NaN, sx=sdev(S.xb), inside=zs.length?zs.filter(z=>Math.abs(z)<=1.96).length/zs.length:NaN;
    const est=S.est, v=S.n-1, fin=zs.filter(Number.isFinite), th95=est&&v>0?2*tCdf(1.96,v)-1:NaN;
    /* Tabelle: erste Spalte Name, danach je Spaltenkopf ein Wert */
    const tab=(heads,rows)=>`<table class="kt">${heads?`<tr><th></th>${heads.map(h=>`<th>${h}</th>`).join('')}</tr>`:''}${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
    const u=D().unit, sq=x=>x*x, xq='\\bar{x}', XQ=tex(xq), s2=k=>tex(`s_{${k}}^2`), s1=k=>tex(`s_{${k}}`), ab=k=>tex(`|${k}|\\le 1{,}96`);
    const w=(x,d)=>Number.isFinite(x)?`${de(x,d)} ${u}`:'–', w2=x=>Number.isFinite(x)?`${x>=1e6?de(x/1e6,2)+' Mio.':de(x,x>=1000?0:x>=100?1:2)} ${u}²`:'–';   // Varianz: Einheit zum Quadrat
    const NV='Varianz', NS='Standardabw<span class="lg">eichung</span><span class="sm">.</span>', tv=v>2?v/(v-2):v===2?Infinity:NaN, inf=x=>x===Infinity?'∞':de(x,2);
    $('sInfo').innerHTML=`
      <div class="info-card"><div class="info-card-title"><span class="no">1</span>Grundverteilung</div>${tab(null,[['Erwartungswert '+tex('\\mu'),w(m,dec+1)],[NV+' '+tex('\\sigma^2'),w2(sq(s))],[NS+' '+tex('\\sigma'),w(s,dec+1)]])}</div>
      <div class="info-card"><div class="info-card-title"><span class="no">2</span>Mittelwerte ${tex('\\overline{X}')} (${tex('n='+S.n)})</div>${tab(['simuliert','Theorie'],[
          ['Mittelwert der '+XQ,w(mx,dec+1),w(m,dec+1)],[`${NV} ${s2(xq)}`,w2(sq(sx)),w2(sq(e))],[`${NS} ${s1(xq)}`,w(sx,dec+1),w(e,dec+1)]])}</div>
      ${est ? `<div class="info-card"><div class="info-card-title"><span class="no">3</span>Mit ${tex('s')} standardisiert: ${tex('t')}</div>${tab(['simuliert',tex(`t_{${Math.max(v,0)}}`),tex('\\mathcal{N}(0,1)')],[
          ['Mittelwert der '+tex('t'),de(mean(fin),2),v>1?'0':'–','0'],[`${NV} ${s2('t')}`,de(sq(sdev(fin)),2),inf(tv),'1'],[`${NS} ${s1('t')}`,de(sdev(fin),2),inf(Math.sqrt(tv)),'1'],['Anteil '+ab('t'),pct(inside),pct(th95),'95 %']])}</div>`
        : `<div class="info-card"><div class="info-card-title"><span class="no">3</span>Standardisiert: ${tex('z')}</div>${tab(['simuliert','Theorie'],[
          ['Mittelwert der '+tex('z'),de(mean(zs),2),'0'],[`${NV} ${s2('z')}`,de(sq(sdev(zs)),2),'1'],[`${NS} ${s1('z')}`,de(sdev(zs),2),'1'],['Anteil '+ab('z'),pct(inside),'95 %']])}</div>`}`;
    $('sExpList').innerHTML = S.exps.map((x,i)=>`<div class="exp"><span class="sw" style="background:${x.col}"></span>n = ${x.n} · ${x.xb.length} Stichpr.<button class="x" data-i="${i}" title="entfernen">×</button></div>`).join('');
    $$('#sExpList .x').forEach(b=>b.onclick=()=>{ S.exps.splice(+b.dataset.i,1); draw(); });
  }

  /* Flug der neuesten Stichprobe: Punkte → x̄ (Plot 1) → Plot 2 → Plot 3, gezeichnet auf einer Ebene über den Plots */
  const grid=$('sP1').closest('.plotgrid'), ov=document.createElement('canvas'); ov.className='flyer'; grid.append(ov);
  function cancelFly(){ if(!S.raf&&!S.phase) return; cancelAnimationFrame(S.raf); S.raf=0; S.phase=0; ov.width=ov.width; }
  function fly(){
    cancelFly(); pull(1); draw(); const t2=P2.tgt, t3=P3.tgt;          // einmal fertig zeichnen: liefert die Landepunkte
    S.phase=1; draw();
    const dpr=window.devicePixelRatio||1, g=grid.getBoundingClientRect(), c=ov.getContext('2d'); ov.width=g.width*dpr; ov.height=g.height*dpr;
    const at=(P,p)=>{ const r=P.cv.getBoundingClientRect(), q=grid.getBoundingClientRect(); return p&&[r.left-q.left+p[0], r.top-q.top+p[1]]; };
    const dots=S.last.vals.map(v=>at(P1,[P1.X(v),P1.y0-9])), A=at(P1,[P1.X(S.last.m),P1.y0-34]), B2=at(P2,t2), C3=at(P3,t3);
    const ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t), mix=(a,b,t)=>a+(b-a)*t, ball=(x,y,r)=>{ c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fillStyle=NEU; c.fill(); c.strokeStyle='#fff'; c.lineWidth=1.5; c.stroke(); };
    const steps=[ [250,()=>dots.forEach(p=>ball(p[0],p[1],5))],
      [550,t=>dots.forEach(p=>ball(mix(p[0],A[0],ease(t)),mix(p[1],A[1],ease(t)),5+2*t))],
      [600,t=>B2&&ball(mix(A[0],B2[0],t*t),mix(A[1],B2[1],t*t),8)],
      [700,t=>B2&&C3&&ball(mix(B2[0],C3[0],ease(t)),mix(B2[1],C3[1],ease(t))-60*Math.sin(Math.PI*t),8)] ];
    let k=0, t0=null;
    const frame=now=>{ if(t0===null) t0=now; let t=(now-t0)/steps[k][0];
      if(t>=1){ k++; t0=now; t=0; if(k===3){ S.phase=2; draw(); } if(k===4){ cancelFly(); draw(); return; } }
      c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,g.width,g.height); steps[k][1](t); S.raf=requestAnimationFrame(frame); };
    S.raf=requestAnimationFrame(frame);
  }
  const still=matchMedia('(prefers-reduced-motion: reduce)'), animOn=()=>S.anim&&!still.matches;

  function pull(k){ S.fresh=k; const d=D(); for(let i=0;i<k;i++){ const vals=Array.from({length:S.n},()=>d.sample(S.p)), m=mean(vals); S.xb.push(m); S.sb.push(sdev(vals)); S.last={vals,m}; } }
  function add(k){ cancelFly(); pull(k); draw(); }
  function stop(){ clearInterval(S.timer); S.timer=null; $('sPlay').textContent='▶ Abspielen'; }
  function play(){ if(S.timer) return stop(); $('sPlay').textContent='■ Stopp';
    S.timer=setInterval(()=>{ if(S.raf) return; if(animOn()&&S.xb.length<5) return fly();   // die ersten fünf in Ruhe, dann schnell
      add(S.xb.length<30?1:S.xb.length<200?5:20); if(S.xb.length>=3000) stop(); },110); }
  const reset=(all)=>{ stop(); cancelFly(); S.xb=[]; S.sb=[]; S.last=null; if(all) S.exps=[]; draw(); };

  let axDist=S.dist;   // neue Grundverteilung = andere Größenordnung, eigene Grenzen passen dann nicht mehr
  distControls('s', S, ()=>{ if(S.dist!==axDist){ axDist=S.dist; if(S.ax==='own') S.ax='base'; } reset(true); });
  $$('#sAx button').forEach(b=>b.onclick=()=>{ if(b.dataset.v==='own') readAxis(); else { S.ax=b.dataset.v; draw(); } });
  ['sAxA','sAxB'].forEach(id=>{ $(id).oninput=readAxis; $(id).onblur=()=>draw(); });
  $('sN').oninput=e=>{ S.n=+e.target.value; reset(false); };
  $('sBins').oninput=e=>{ S.bins=Math.max(5,Math.min(200,+e.target.value||40)); draw(); };
  $('s1').onclick=()=>animOn()?fly():add(1); sw('sAnim',v=>{ S.anim=v; }); $('s10').onclick=()=>add(10); $('s500').onclick=()=>add(500);
  $('sPlay').onclick=play; $('sReset').onclick=()=>reset(false);
  $('sSave').onclick=()=>{ if(!S.xb.length) return; if(S.exps.length>=5) S.exps.shift();
    const used=S.exps.map(x=>x.col), col=C.exp.find(c=>!used.includes(c))||C.exp[0];
    S.exps.push({n:S.n, xb:S.xb.slice(), sb:S.sb.slice(), col}); draw(); };
  seg('sEst',v=>{ S.est=v==='s'; draw(); });
  redraws.snv=draw;
})();
