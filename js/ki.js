/* =====================================================================
   Reiter „Konfidenzintervall“ in drei Schritten, immer mit denselben Stichproben:
   ① Population mit einer Stichprobe → ② standardisiert, liefert die Grenze z bzw. t → ③ Mittelwerte mit dem Band μ ± z·σ/√n
   → ④ Intervalle: dasselbe Band, nur um x̄ statt um μ (Knopf „Band auf x̄ verschieben“). ③ und ④ haben dieselbe x-Achse.
   Population und Mittelwerte bewusst nie im selben Plot (Nutzerwunsch). σ bekannt (z, alle gleich breit) oder s geschätzt (t, verschieden breit)
   ===================================================================== */
(function(){
  const S = { dist:'normal', p:{}, n:10, lvl:0.95, meth:'sigma', ax:null, zoom:false, hide:false, sort:false, list:[], sel:null, hov:null, akt:null, rech:false, timer:null };   // sel: angeklickte Stichprobe, null = die neueste
  const P1=new Plot($('kP1'),140), P2=new Plot($('kP2'),140), P3=new Plot($('kP3'),300), PM=new Plot($('kPM'),200), TEAL='#45697a', R=84;   // R: rechter Rand, Platz für die Breiten in ③; in ③ und ④ gleich, damit sie übereinander passen
  // x-Achse je Population bewusst fest: kein Regler und keine Stichprobe verschiebt sie, so sieht man die Wirkung von n, μ und σ.
  // Nur von Hand änderbar (S.ax): Felder von/bis, Knöpfe enger/weiter, Standard; andere Verteilung → wieder Standard
  const AX = { normal:[7,23], fuell:[980,1020], exp:[-5,25], unif:[-5,35], bimod:[30,110], logn:[-4000,14000], batt:[1600,3100] };
  const D = () => DISTS[S.dist];
  const mu = () => D().mean(S.p), sd = () => D().sd(S.p), se = () => sd()/Math.sqrt(S.n);
  const q = () => 1-(1-S.lvl)/2;
  let fKey='', fWert=0;   // gemerkt, weil er für jedes Intervall gebraucht wird (bei Tausenden sonst spürbar langsam)
  const factor = () => { const k=S.meth+S.lvl+'/'+S.n; if(k!==fKey){ fKey=k; fWert=S.meth==='st' ? tInv(q(), S.n-1) : normInv(q()); } return fWert; };
  const half = d => factor()*(S.meth==='sigma' ? sd() : d.s)/Math.sqrt(S.n);
  const qTxt = () => texNum(q(), Math.max(2,String(+q().toFixed(4)).length-2));   // 0,95 · 0,975 · 0,9995
  const lvTxt = () => proz(S.lvl)+' %';
  const zTex = () => `z_{${qTxt()}}`, tTex = () => `t_{${S.n-1};\\,${qTxt()}}`;
  // Einheitlich gerundet: Messwerte K() Stellen je Verteilung (ml und min 2, € und mAh 0), kritische Werte z und t KV = 4.
  // Grenzen und Breiten entstehen aus den gerundeten Zahlen, damit Plot, Spalte und Rechnung genau übereinstimmen.
  const KV=4, K=()=>D().nk??2, rund=v=>+v.toFixed(K()), rh=d=>rund(half(d)), krit=v=>de(v,KV).replace('-','−');
  const FTXT = { sigma:tex('\\bar{x}\\pm z_{1-\\alpha/2}\\cdot\\frac{\\sigma}{\\sqrt{n}}',1), st:tex('\\bar{x}\\pm t_{n-1;\\,1-\\alpha/2}\\cdot\\frac{s}{\\sqrt{n}}',1) };

  const head=(k,html,meta)=>{ $('kH'+k).innerHTML=`<div class="ph-t"><span class="no">${{M:3,3:4}[k]||k}</span><span>${html}</span><span class="ph-m">${meta}</span></div>`; };
  const score = d => (d.m-mu())/((S.meth==='sigma' ? sd() : d.s)/Math.sqrt(S.n));
  const trifft = d => Math.abs(d.m-mu())<=half(d);
  /* Ab so vielen Stichproben zeigt ② ein Histogramm aller Stichproben statt einzelner Punkte: im Bereich blaugrau, außerhalb rot */
  const HIST_AB=100, DRIN=C.ok, AUS='#c9614a';
  let hist2=null;   // Histogramm in ② samt gezeigten Stichproben, für den Klick auf einen Balken
  let dots=[], rows=[];   // Klickflächen in ② und ④

  /* Plothöhen aus der Fensterhöhe, damit die drei Schritte auf eine Bildschirmseite passen; true = Höhen haben sich geändert */
  function fit(){
    const alt=[P1.h,P2.h,PM.h,P3.h], H=id=>$(id).offsetHeight; let h=[150,170,190,330];
    if(innerWidth>900){
      const rest=[P2,PM,P3].reduce((s,p)=>{ const k=p.cv.parentElement, r=p===P2?H('kH2')+13:k.offsetHeight-p.cv.offsetHeight; return s+r+parseFloat(getComputedStyle(k).marginBottom); },0);
      const frei=innerHeight-56-14-document.querySelector('#ki .param-panel').offsetHeight-12-rest;
      h=(S.zoom ? [0, Math.max(140,frei*.42), Math.max(90,frei*.24), Math.max(100,frei*.34)]   // Ränder herangezoomt: ② bekommt mehr Platz
        : [0, Math.min(230,Math.max(125,frei*.31)), Math.min(250,Math.max(115,frei*.31)), Math.min(440,Math.max(130,frei*.38))]).map(Math.round);
      h[0]=h[1]+H('kH2')-H('kH1');   // ① und ② stehen nebeneinander und sind gleich hoch
    }
    [P1.h,P2.h,PM.h,P3.h]=h; return h.some((v,i)=>Math.abs(v-alt[i])>1);
  }
  function draw(){ paint(); if(fit()) paint(); tabelle(); rechnung(); }

  function paint(){
    const d=D(), m=mu(), e=se(), f=factor(), N=S.list.length, t=S.meth==='st', lv=lvTxt();
    $('kNv').textContent=S.n; $('kLv').textContent=lv;
    const vis = S.sort ? S.list.slice(-100).sort((a,b)=>a.s-b.s) : S.list.slice(-100).reverse();
    if(S.sel && !vis.includes(S.sel)) S.sel=null; if(S.hov && !vis.includes(S.hov)) S.hov=null;
    const sel=S.akt=S.hov||S.sel||S.list[N-1], farbe=x=>S.hide||trifft(x)?C.h0:C.err, hits=S.list.filter(trifft).length;
    const xl=S.ax||AX[S.dist], hist=N>=HIST_AB&&!S.hide; axisUI(xl);

    /* --- ① Population mit einer Stichprobe --- */
    head(1, S.hide?'<b>Eine Stichprobe</b>':'<b>Population</b>', sel?`Stichprobe ${tex('n='+S.n)}`:'');
    let pmax=0; lin(...d.xr(S.p),400).forEach(x=>pmax=Math.max(pmax,d.pdf(x,S.p)));
    P1.begin(xl,[0,pmax*1.3],{l:20,t:4,b:22,r:50}).frame({yticks:false}).text(d.unit,P1.x1+16,P1.y0+15,{col:C.muted});
    if(!S.hide){ P1.clip().fill(x=>d.pdf(x,S.p),xl[0],xl[1],'rgba(148,163,184,.25)').curve(x=>d.pdf(x,S.p),'#64748b',2,null,1500);
      P1.unclip();
      if(m>xl[0]&&m<xl[1]) P1.vline(m,TEAL,2,null).label('\\m{μ}',P1.X(m),P1.y1+14,{col:TEAL}); }
    if(sel){ const c=P1.c, col=farbe(sel), out=sel.m<xl[0]?-1:sel.m>xl[1]?1:0, X=P1.X(sel.m); P1.clip();
      sel.v.forEach(v=>{ c.beginPath(); c.arc(P1.X(v),P1.y0-7,5,0,2*Math.PI); c.globalAlpha=.6; c.fillStyle=col; c.fill(); c.globalAlpha=1; c.strokeStyle='#fff'; c.lineWidth=1; c.stroke(); });
      P1.vline(sel.m,col,3,null,P1.y1+26,P1.y0).unclip();
      const txt=`\\mbar{x} = ${de(sel.m,K())} ${d.unit}`, w=rich(c,txt,0,0,12.5,600,null,'left',true)+14;
      if(out) P1.label(out>0?txt+'  →':'←  '+txt, out>0?P1.x1-8:P1.x0+8, P1.y1+36, {col,size:12.5,align:out>0?'right':'left'});
      else { const re=(sel.m>m||X-w<P1.x0)&&X+w<P1.x1; P1.label(txt, X+(re?9:-9), P1.y1+36, {col,size:12.5,align:re?'left':'right'}); } }

    /* --- ② Standardisierte Mittelwerte: Bereich mit 95 % --- */
    const w=Math.max(5,f*1.4), pdf=t?x=>tPdf(x,S.n-1):x=>normPdf(x), zt=t?'t':'z';   // Achse hängt nur von n und Niveau ab, nicht von den Stichproben
    head(2, `<b>${t?'Mit s standardisiert':'Standardisiert'}</b> ${tex(t?'t=\\frac{\\bar{x}-\\mu}{s/\\sqrt{n}}':'z=\\frac{\\bar{x}-\\mu}{\\sigma/\\sqrt{n}}',1)}`,
      S.hide||!sel?'':`<b style="color:${farbe(sel)}">${tex(zt+'='+texNum(score(sel),2))}<br>${trifft(sel)?'drinnen':'draußen'}</b>`);
    const lu=$('kLupe'); lu.hidden=S.hide; lu.textContent=S.zoom?'ganze Kurve':'⤢ Ränder'; lu.title=S.zoom?'':'Ränder heranzoomen'; lu.style.top=P2.cv.offsetTop+8+'px';
    // Zoom: nur die Höhe wird gestreckt, die Mitte der Kurve ragt oben hinaus. Rot = Fläche von t jenseits der z-Grenzen, grau = Normalverteilung
    const zk=normInv(q()), ym=S.zoom?Math.min(.44,1.3*pdf(zk)):.44;
    const hz=hist&&!S.zoom;   // im Zoom Punkte statt Histogramm: Dort steht Rot schon für die Fläche jenseits der z-Grenzen
    const zs=hz?S.list.map(score):[], h2=hz?histo(zs,-w,w,2*Math.round(w/.3)):null, y2=hz?1.3*Math.max(normPdf(0),Math.max(...h2.counts)/(N*h2.bw)):ym; hist2=hz&&{h:h2,vis};
    P2.begin([-w,w],[0,y2],{l:20,t:4,b:40,r:26}).frame({yticks:false,xticks:S.hide?[]:S.zoom&&t?[-zk,0,zk]:undefined,xfmt:S.zoom&&t?x=>x?krit(x):'0':undefined}); dots=[];   // im Zoom an der Achse zum Vergleich die z-Grenzen
    if(S.hide) P2.text('Ohne μ kann man nicht standardisieren.',(P2.x0+P2.x1)/2,(P2.y0+P2.y1)/2+5,{align:'center',size:15,col:C.muted});
    else {
      P2.clip().fill(pdf,-f,f,'rgba(125,156,171,.28)');
      if(S.zoom&&t) [[-w,-zk],[zk,w]].forEach(([a,b])=>P2.fill(pdf,a,b,'#fff').fill(pdf,a,b,'rgba(201,97,74,.5)').fill(x=>Math.min(pdf(x),normPdf(x)),a,b,'#fff').fill(x=>Math.min(pdf(x),normPdf(x)),a,b,'rgba(100,116,139,.4)'));
      if(hz) P2.teile(-f,f,DRIN,AUS,col=>P2.bars(h2.edges,[{counts:h2.counts,col}],N,.85));
      if(t) P2.curve(x=>normPdf(x),C.muted,1.5,[4,4],3000); P2.curve(pdf,TEAL,2,null,3000).unclip();
      grenzen(P2,f,t); P2.text(`\\m{${zt}}`,P2.x1+8,P2.y0+4,{col:C.muted,size:14});
      if(t){ const c=P2.c, y=P2.y1+15; c.strokeStyle=TEAL; c.lineWidth=2; c.beginPath(); c.moveTo(P2.x0+10,y); c.lineTo(P2.x0+30,y); c.stroke();
        c.strokeStyle=C.muted; c.lineWidth=1.5; c.setLineDash([4,4]); c.beginPath(); c.moveTo(P2.x0+10,y+17); c.lineTo(P2.x0+30,y+17); c.stroke(); c.setLineDash([]);
        const auss=P2.x1-P2.x0<420?'':`außerhalb ±${krit(zk)}`;   // im Zoom mit den Flächen in den Rändern
        P2.label('t-Verteilung'+(S.zoom?`: ${pct(2*(1-tCdf(zk,S.n-1)))} ${auss}`:''),P2.x0+36,y+4,{col:S.zoom?'#b34a33':TEAL,align:'left',w:S.zoom?600:400})
          .label('Normalverteilung'+(S.zoom?`: ${proz(1-S.lvl)} % ${auss}`:''),P2.x0+36,y+21,{col:S.zoom?'#64748b':C.muted,align:'left',w:S.zoom?600:400}); }
      if(S.zoom&&P2.x1-P2.x0>=420) P2.text(`Höhe ${de(.44/ym,0)}-fach`,P2.x1-8,P2.y1+(t?54:34),{align:'right',col:C.muted});
      const bw=9, st={}, b=x=>Math.round((P2.X(x)-P2.X(0))/bw), reihe=sel?(hz?[sel]:[sel,...vis.filter(x=>x!==sel)]):[];   // Punkte stapeln, die gewählte Stichprobe zuunterst
      reihe.forEach(x=>{ const z=score(x), rand=Math.abs(z)>w?Math.sign(z):0, k=rand?'r'+rand:b(z); st[k]=(st[k]||0)+1; dots.push({d:x,rand,i:st[k]-1,X:rand?(rand>0?P2.x1-8:P2.x0+8):x===sel?P2.X(z):P2.X(0)+b(z)*bw}); });
      const step=Math.min(9,(P2.y0-P2.y1-44)/Math.max(1,...Object.values(st))), c=P2.c;
      [...dots].reverse().forEach(p=>{ const s=p.d===sel; p.Y=P2.y0-7-(p.i?p.i*step+2:0); c.fillStyle=farbe(p.d); c.globalAlpha=s?1:.55; c.beginPath();
        if(p.rand){ c.moveTo(p.X+p.rand*6,p.Y); c.lineTo(p.X-p.rand*4,p.Y-5); c.lineTo(p.X-p.rand*4,p.Y+5); c.closePath(); } else c.arc(p.X,p.Y,s?7:4,0,2*Math.PI);
        c.fill(); if(s&&!p.rand){ c.strokeStyle='#fff'; c.lineWidth=1.5; c.stroke(); } c.globalAlpha=1; });
      if(hz){ const k=zs.filter(z=>!(Math.abs(z)<w)).length; if(k&&P2.x1-P2.x0>=420) P2.text(`${de(k,0)} außerhalb der Achse`,P2.x1-8,P2.y1+36,{align:'right',size:11.5,col:C.crit}); }
    }

    /* --- ③ Verteilung der Mittelwerte mit dem Band μ ± z·σ/√n (bei s das Band der gewählten Stichprobe, μ ± t·s/√n) --- */
    const hb=t?(sel?half(sel):null):f*e, peak=normPdf(0)/e;
    head('M', `<b>Mittelwerte</b> <span class="kband">${tex(t?'\\mu\\pm t_{n-1;\\,1-\\alpha/2}\\cdot\\frac{s}{\\sqrt{n}}':'\\mu\\pm z_{1-\\alpha/2}\\cdot\\frac{\\sigma}{\\sqrt{n}}',1)}</span>${S.hide?'':`<button type="button" class="btn lupe" id="kBand">▶ Band auf ${tex('\\bar{x}')} verschieben</button>`}`,
      N&&!S.hide?`${de(N,0)} Stichprobe${N>1?'n':''}`:'');
    const nb=Math.max(6,Math.round(12*e/Math.max(.3*e,4*(xl[1]-xl[0])/Math.max(100,(PM.cv.clientWidth||600)-52-R)))), hm=histo(S.list.map(x=>x.m),m-6*e,m+6*e,nb), Ne=Math.max(N,Math.min(100,10/(peak*hm.bw)));   // wenige Stichproben: jede ein Stein, wie im ersten Reiter
    PM.begin(xl,[0,1.45*Math.max(peak,Math.max(...hm.counts)/(Ne*hm.bw))],{t:4,b:22,r:R}).frame({yticks:false}).text(d.unit,PM.x1+24,PM.y0+15,{col:C.muted});
    if(S.hide) PM.text('Ohne μ weiß man nicht, wo die Mittelwerte liegen.',(PM.x0+PM.x1)/2,(PM.y0+PM.y1)/2+5,{align:'center',size:15,col:C.muted});
    else {
      const ms=S.list.map(x=>x.m); PM.clip(); if(hb!==null) PM.zone(m-hb,m+hb);
      if(N&&!t) PM.teile(m-hb,m+hb,DRIN,AUS,col=>PM.bricks(hm,Ne,ms,col,col));
      if(N&&t){ const raus=histo(S.list.filter(x=>!trifft(x)).map(x=>x.m),m-6*e,m+6*e,nb).counts;   // s geschätzt: keine gemeinsame Grenze für x̄, jede Stichprobe nach ihrem eigenen t
        PM.bricks(hm,Ne,ms,DRIN,DRIN,{col:AUS,alle:raus,neu:raus}); }
      PM.curve(x=>normPdf(x,m,e),C.h0,1.8,null,3000);
      if(hb!==null) [-1,1].forEach(v=>PM.vline(m+v*hb,C.crit,1.8,[6,4]));
      PM.vline(m,TEAL,2,null); if(sel) PM.vline(sel.m,farbe(sel),3,null,PM.y1+34); PM.unclip();
      if(m>xl[0]&&m<xl[1]) PM.label('\\m{μ}',PM.X(m),PM.y1+14,{col:TEAL});
      if(hb!==null){ const c=PM.c, a=Math.max(PM.x0,PM.X(m-hb)), b=Math.min(PM.x1,PM.X(m+hb)), y=PM.y1+25; c.strokeStyle=C.crit; c.lineWidth=1.8; c.beginPath(); c.moveTo(a,y); c.lineTo(b,y); [a,b].forEach((x,i)=>{ const v=i?-5:5; c.moveTo(x+v,y-4); c.lineTo(x,y); c.lineTo(x+v,y+4); }); c.stroke();
        PM.label(`± ${de(rund(hb),K())} ${d.unit}`,Math.min(b+10,PM.x1-90),y+4,{col:C.crit,align:'left',size:12.5}); }
      if(sel&&sel.m>xl[0]&&sel.m<xl[1]){ const re=sel.m>m; PM.label('\\mbar{x}',PM.X(sel.m)+(re?8:-8),PM.y1+48,{col:farbe(sel),size:13,align:re?'left':'right'}); }
    }

    /* --- ④ Dieselben Stichproben als Intervalle --- */
    head(3, `<b>Konfidenzintervall</b> ${FTXT[S.meth]} <span class="kmit">mit ${tex((t?tTex():zTex())+'='+texNum(f,KV))}</span>`,
      N?(S.hide?`${de(N,0)} Intervalle, μ ist versteckt`:`<b>${de(hits,0)} von ${de(N,0)} treffen μ: ${pct(hits/N)}</b>`):'');
    P3.begin(xl,[0,1],{t:16,b:22,r:R}).frame({yticks:false}).text(d.unit,P3.x1+24,P3.y0+15,{col:C.muted}); rows=[];
    const c=P3.c, rowH=Math.min(16,(P3.y0-P3.y1-8)/Math.max(vis.length,1));
    if(!S.hide && m>xl[0]&&m<xl[1]) P3.vline(m,TEAL,2.5,null);
    if(N) P3.text('Breite',P3.x1+10,P3.y1-4,{size:12,w:600,col:C.muted});
    if(N>vis.length) P3.text(`im Bild: die letzten ${vis.length}`,P3.x0,P3.y1-4,{size:12,col:C.muted});
    if(!N) P3.text('oben Stichproben ziehen',(P3.x0+P3.x1)/2,(P3.y0+P3.y1)/2+5,{align:'center',size:15,col:C.muted});
    vis.forEach((x,i)=>{ const y=P3.y1+4+(i+.5)*rowH, h=half(x), s=x===sel, col=farbe(x); rows.push({d:x,y}); if(s&&S.flug) return;   // landet erst noch
      P3.clip(); c.strokeStyle=col; c.lineWidth=s?Math.max(3,Math.min(4.5,rowH*.6)):Math.max(1,Math.min(2.4,rowH*.5)); c.globalAlpha=s?1:.7;
      c.beginPath(); c.moveTo(P3.X(x.m-h),y); c.lineTo(P3.X(x.m+h),y); c.stroke();
      if(rowH>4||s){ c.beginPath(); c.arc(P3.X(x.m),y,s?5:Math.min(3.5,rowH*.35),0,2*Math.PI); c.fillStyle=col; c.fill(); } c.globalAlpha=1; P3.unclip();
      if(rowH>=8.5&&!s) P3.text(de(2*rh(x),K())+' '+d.unit, P3.x1+10, y+4, {size:Math.min(12,rowH+.6),col:C.muted}); });
    if(sel&&!S.flug){ const y=rows.find(x=>x.d===sel).y, h=half(sel), col=farbe(sel), txt=`[${de(rund(sel.m)-rh(sel),K())} ; ${de(rund(sel.m)+rh(sel),K())}]`, tw=rich(c,txt,0,0,12.5,600,null,'left',true)+14, ty=Math.max(y+4,P3.y1+14);
      P3.text(de(2*rh(sel),K())+' '+d.unit, P3.x1+10, y+4, {size:rowH>=8.5?Math.min(12.5,rowH+1):12.5,w:700,col});
      if(P3.X(sel.m-h)-tw>P3.x0) P3.label(txt,P3.X(sel.m-h)-8,ty,{col,size:12.5,align:'right'}); else if(P3.X(sel.m+h)+tw<P3.x1) P3.label(txt,P3.X(sel.m+h)+8,ty,{col,size:12.5,align:'left'}); }

    /* --- Kennzahlen --- */
    const widths=S.list.map(x=>2*rh(x)), kv=rows=>`<div class="kv">${rows.map(([k,v])=>`<span>${k}</span><b>${v}</b>`).join('')}</div>`, u=' '+d.unit;
    let lo=Infinity, hi=-Infinity; widths.forEach(x=>{ lo=Math.min(lo,x); hi=Math.max(hi,x); });
    $('kInfo').innerHTML=`
      <div class="info-card"><div class="info-card-title">Trefferquote</div>${kv([['simuliert',N&&!S.hide?`${de(hits,0)} / ${de(N,0)} = ${pct(hits/N)}`:'–'],['Theorie'+(!d.nv?' (Daten normalverteilt)':''),lv]])}</div>
      <div class="info-card"><div class="info-card-title">Faktor</div>${kv([[tex(zTex()),krit(normInv(q()))],[tex(tTex()),krit(tInv(q(),S.n-1))]])}</div>
      <div class="info-card"><div class="info-card-title">Breite der Intervalle</div>${kv([['schmalstes',N?de(lo,K())+u:'–'],['breitestes',N?de(hi,K())+u:'–']])}</div>`;
    $('kIdea').innerHTML=`<span class="tag">DIE IDEE</span> <b>Das Intervall ist das Band aus ③, nur um x̄ statt um μ.</b> Liegt x̄ höchstens so weit von μ weg, dann liegt auch μ höchstens so weit von x̄ weg: Das Intervall trifft μ. Das gelingt in ${lv} aller Stichproben.
      ${t?'Jedes Intervall ist anders breit, weil s aus jeder Stichprobe neu berechnet wird.':'Alle Intervalle sind gleich breit, weil σ fest ist.'}`;
  }

  /* Tabellenausschnitt zu den Grenzen in ②: erscheint beim Überfahren, ein Klick hält ihn fest (er rechnet dann mit, wenn man Regler schiebt).
     z: im Inneren der Tabelle Φ(z) die Wahrscheinlichkeit suchen, außen ablesen. t: Zeile n−1, Spalte 1−α/2. */
  const T = { seite:0, fest:false };   // seite: −1 linke Grenze, 1 rechte, 0 zu
  function tabelle(){
    const el=$('kTab'); if(S.hide||!T.seite){ el.hidden=true; T.seite=0; T.fest=false; return; }
    const t=S.meth==='st'?tTabelle(q(),'1-\\alpha/2',S.n-1):zTabelle(q(),'1-\\alpha/2');
    el.innerHTML=`<div class="tab-kopf"><b>${t.titel}</b><span>${t.weg}</span><button type="button" aria-label="Tabelle schließen">×</button></div><table>${t.html}</table>`
      +(T.seite<0?`<div class="tab-fuss">Linke Grenze: derselbe Wert mit Minus, weil die Kurve symmetrisch ist.</div>`:'');
    el.classList.toggle('fest',T.fest); el.hidden=false;
    el.querySelector('button').onclick=()=>{ T.seite=0; T.fest=false; tabelle(); };
    const breit=el.parentElement.clientWidth, x=P2.cv.offsetLeft+P2.X(T.seite*factor());   // unter der Grenze, aber innerhalb der Karte
    el.style.left=Math.max(6-el.parentElement.offsetLeft+$('kH1').parentElement.offsetLeft,Math.min(breit-el.offsetWidth-6,x-el.offsetWidth/2))+'px'; el.style.top=P2.cv.offsetTop+P2.h+2+'px';
  }
  const grenze = (x,y) => S.hide ? 0 : grenzeBei(P2,x,y,14);
  const schwebe = s => { if(!T.fest && s!==T.seite){ T.seite=s; tabelle(); } };

  /* Rechnung zur Breite in ④: erscheint beim Überfahren eines Intervalls oder seiner Breite, ein Klick hält sie fest.
     Gerechnet wird mit den gerundeten Zahlen, die auch dastehen, damit man es nachrechnen kann. */
  function rechnung(){
    const el=$('kRech'), x=S.akt; if(!x||!(S.hov||S.rech)){ el.hidden=true; return; }
    const u='\\text{ '+D().unit+'}', t=S.meth==='st', h=rh(x), m=rund(x.m);
    const z=v=>texNum(v,K());
    const str=t?x.s:sd(), zeichen=t?'s':'\\sigma', fak=t?tTex():zTex();
    el.innerHTML=`<div class="tab-kopf"><b>Breite dieses Intervalls</b><button type="button" aria-label="Rechnung schließen">×</button></div>
      <div class="bk-bild"><span>${tex(z(h))}</span><span>${tex(z(h))}</span></div>
      <div class="bk-x"><span>${tex(z(m-h))}</span><span>${tex('\\bar{x}='+z(m))}</span><span>${tex(z(m+h))}</span></div>
      <div class="bk-r">${tex(`\\pm\\,${fak}\\cdot\\frac{${zeichen}}{\\sqrt{n}}=${texNum(factor(),KV)}\\cdot\\frac{${z(str)}}{\\sqrt{${S.n}}}=${z(h)}${u}`,1)}</div>
      <div class="bk-r"><b>Breite</b> ${tex(`=2\\cdot ${z(h)}=${z(2*h)}${u}`)}</div>
      <div class="tab-fuss">${t?`${tex('s='+z(x.s)+u)} gilt nur für diese Stichprobe, deshalb ist jede Breite anders.`:`${tex('\\sigma')} und ${tex('n')} sind fest, deshalb ist jede Breite gleich.`}</div>`;
    el.classList.toggle('fest',S.rech); el.hidden=false;
    el.querySelector('button').onclick=()=>{ S.rech=false; S.hov=null; draw(); };
    const b=el.offsetWidth, re=P3.X(x.m+half(x))+18, li=P3.X(x.m-half(x))-18-b, y=(rows.find(r=>r.d===x)||{y:P3.y1}).y;   // neben das Intervall, sonst an den rechten Rand
    el.style.left=P3.cv.offsetLeft+(re+b<=P3.x1 ? re : li>=0 ? li : Math.max(0,P3.x1-b-6))+'px';
    const frei=P3.y0-el.offsetHeight-4, drauf=re+b>P3.x1&&li<0;   // passt nichts daneben, dann unter die Zeile bzw. darüber
    el.style.top=P3.cv.offsetTop+(drauf ? (y+12+el.offsetHeight<P3.h+40 ? y+12 : y-12-el.offsetHeight) : Math.max(-20,Math.min(frei,y-30)))+'px';
  }
  /* Das Band aus ③ wandert von μ nach x̄ und sinkt dann als Intervall nach ④: gleiche Breite, nur eine andere Mitte */
  const ov=document.createElement('canvas'); ov.className='flyer'; $('kFlug').append(ov); let raf=0;
  function landen(){ if(!raf) return; cancelAnimationFrame(raf); raf=0; S.flug=false; ov.width=ov.width; }
  function schiebe(){
    if(raf){ landen(); draw(); } stop(); S.rech=false; S.hov=null; if(!S.list.length) add(1); S.flug=true; draw();
    const x=S.akt, h=half(x), m=mu(), col=trifft(x)?C.h0:C.err, dpr=window.devicePixelRatio||1, g=$('kFlug').getBoundingClientRect(), c=ov.getContext('2d');
    const oben=cv=>cv.getBoundingClientRect().top-g.top, li=PM.cv.getBoundingClientRect().left-g.left, o=oben(PM.cv), y1=o+PM.y1+34, y0=o+PM.y0-6, ziel=oben(P3.cv)+rows.find(r=>r.d===x).y;
    ov.width=g.width*dpr; ov.height=g.height*dpr;
    const ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t), mix=(a,b,t)=>a+(b-a)*t;
    const band=(mitte,oy,uy,a)=>{ const l=li+PM.X(mitte-h), r=li+PM.X(mitte+h); c.fillStyle=`rgba(201,154,116,${.38*a})`; c.fillRect(l,oy,r-l,uy-oy);
      c.strokeStyle=col; c.lineWidth=4; c.beginPath(); c.moveTo(l,uy); c.lineTo(r,uy); c.stroke(); c.lineWidth=2; c.beginPath(); [l,r].forEach(v=>{ c.moveTo(v,uy-6); c.lineTo(v,uy+6); }); c.stroke();
      c.beginPath(); c.arc(li+PM.X(mitte),uy,5,0,2*Math.PI); c.fillStyle=col; c.fill(); };
    const schritte=[[700,()=>band(m,y1,y0,1)],[1300,t=>band(mix(m,x.m,ease(t)),y1,y0,1)],[600,()=>band(x.m,y1,y0,1)],[1000,t=>{ const u=mix(y0,ziel,ease(t)); band(x.m,mix(y1,ziel,ease(t)),u,1-t); }]];
    let k=0, t0=null;
    const bild=now=>{ if(S.akt!==x||!S.flug){ landen(); draw(); return; } if(t0===null) t0=now; let t=(now-t0)/schritte[k][0]; if(t>=1){ k++; t0=now; t=0; if(k===schritte.length){ landen(); draw(); return; } }
      c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,g.width,g.height); c.save(); c.beginPath(); c.rect(li+PM.x0,0,PM.x1-PM.x0,g.height); c.clip(); schritte[k][1](t); c.restore(); raf=requestAnimationFrame(bild); };
    raf=requestAnimationFrame(bild);
  }
  const zeile = (x,y) => { let best=null, bd=Math.max(5,rows.length>1?Math.abs(rows[1].y-rows[0].y)/2+.5:8);
    rows.forEach(r=>{ const a=Math.abs(r.y-y); if(a<bd){ bd=a; best=r.d; } });
    return best && (x>P3.x1 || (x>=P3.X(best.m-half(best))-10 && x<=P3.X(best.m+half(best))+10)) ? best : null; };

  function axisUI(xl){
    const st=niceStep(xl[1]-xl[0],20);
    [['kAxA',xl[0]],['kAxB',xl[1]]].forEach(([id,v])=>{ const el=$(id); el.step=st; if(document.activeElement!==el){ el.value=+v.toPrecision(7); el.classList.remove('bad'); } });
    $('kAxStd').disabled=!S.ax; }
  function readAxis(){ const a=parseFloat($('kAxA').value), b=parseFloat($('kAxB').value), ok=b>a;   // ungültig: alte Achse bleibt
    ['kAxA','kAxB'].forEach(id=>$(id).classList.toggle('bad',!ok)); if(ok){ S.ax=[a,b]; draw(); } }
  function zoomAxis(f){ const [a,b]=S.ax||AX[S.dist], w=AX[S.dist][1]-AX[S.dist][0], neu=(b-a)*f, m=mu();   // μ bleibt (fast) an seiner Stelle
    if(neu<w/40||neu>w*5) return; const z=m>a&&m<b ? m : (a+b)/2, st=niceStep(neu,50), r=v=>+(Math.round(v/st)*st).toPrecision(10);   // auf glatte Grenzen gerundet
    S.ax=[r(z-(z-a)*f), r(z+(b-z)*f)]; draw(); }

  function add(k){ landen(); const d=D(); for(let i=0;i<k;i++){ const v=Array.from({length:S.n},()=>d.sample(S.p)), m=mean(v); S.list.push({m, s:sdev(v), v}); } S.sel=null; if(S.list.length>50000) S.list=S.list.slice(-50000); draw(); }
  function stop(){ clearInterval(S.timer); S.timer=null; $('kPlay').textContent='▶ Abspielen'; }
  function play(){ if(S.timer) return stop(); $('kPlay').textContent='■ Stopp'; S.timer=setInterval(()=>add(1),300); }
  const reset=()=>{ landen(); stop(); S.list=[]; S.sel=null; draw(); };

  let axDist=S.dist;
  distControls('k', S, ()=>{ if(S.dist!==axDist){ axDist=S.dist; S.ax=null; } reset(); });
  ['kAxA','kAxB'].forEach(id=>{ $(id).oninput=readAxis; $(id).onblur=()=>draw(); });
  $('kAxIn').onclick=()=>zoomAxis(1/2); $('kAxOut').onclick=()=>zoomAxis(2); $('kAxStd').onclick=()=>{ S.ax=null; draw(); };
  $('kN').oninput=e=>{ S.n=+e.target.value; reset(); };

  /* Niveau-Regler, rastet bei 68,27 % (Ein-Sigma-Bereich), 90, 95, 99 und 99,9 % ein */
  rastRegler('kLvl','kRast',NIVEAU,
    [SIGMA1,900,950,990,999],950,v=>{ landen(); S.lvl=v/1000; draw(); });
  $$('#kMeth button').forEach(b=>b.onclick=()=>{ $$('#kMeth button').forEach(x=>x.classList.toggle('sel',x===b)); S.meth=b.dataset.v; landen(); draw(); });
  sw('kHide',v=>{ landen(); S.hide=v; draw(); }); sw('kSort',v=>{ S.sort=v; draw(); });
  $('k1').onclick=()=>add(1); $('k20').onclick=()=>add(20); $('k100').onclick=()=>add(100); $('k500').onclick=()=>add(500); $('k1000').onclick=()=>add(1000);
  $('kPlay').onclick=play; $('kReset').onclick=reset;
  const pos=(cv,ev)=>{ const b=cv.getBoundingClientRect(); return [ev.clientX-b.left, ev.clientY-b.top]; };
  const naechste=(liste,abst,max)=>{ let best=null, bd=max; liste.forEach(p=>{ const a=abst(p); if(a<bd){ bd=a; best=p; } }); if(best){ S.sel=best.d; draw(); } };
  $('kP2').onmousemove=ev=>{ const s=grenze(...pos(P2.cv,ev)); P2.cv.style.cursor=s?'help':''; schwebe(s); };
  $('kP2').onmouseleave=()=>schwebe(0);
  $('kLupe').onclick=()=>{ landen(); S.zoom=!S.zoom; draw(); };
  $('kHM').onclick=ev=>{ if(ev.target.closest('#kBand')) schiebe(); };
  $('kP2').onclick=ev=>{ const [x,y]=pos(P2.cv,ev), s=grenze(x,y);
    if(s && !dots.some(p=>Math.hypot(p.X-x,p.Y-y)<9)){ const zu=T.fest&&T.seite===s; T.fest=!zu; T.seite=zu?0:s; tabelle(); }   // Klick auf die Grenze: Tabelle festhalten oder schließen
    else if(hist2){ if(x<P2.x0||x>P2.x1||y<P2.y1||y>P2.y0) return;   // Balken: zufällige Stichprobe daraus, unter den letzten 100 (nur die stehen in ④), sonst die nächstgelegene
      const {h,vis}=hist2, v=P2.xlim[0]+(x-P2.x0)/(P2.x1-P2.x0)*(P2.xlim[1]-P2.xlim[0]), nr=z=>Math.floor((z-h.edges[0])/h.bw), drin=vis.filter(d=>d!==S.akt&&nr(score(d))===nr(v));
      if(drin.length){ S.sel=drin[Math.floor(Math.random()*drin.length)]; draw(); } else naechste(vis.map(d=>({d})),p=>Math.abs(score(p.d)-v),Infinity); }
    else naechste(dots,p=>Math.hypot(p.X-x,p.Y-y),16); };
  addEventListener('keydown',ev=>{ if(ev.key==='Escape'){ T.seite=0; T.fest=false; S.rech=false; S.hov=null; draw(); } });
  $('kP3').onmousemove=ev=>{ if(S.rech||raf) return; const d=zeile(...pos(P3.cv,ev)); P3.cv.style.cursor=d?'help':'default'; if(d!==S.hov){ S.hov=d; draw(); } };
  $('kP3').onmouseleave=()=>{ if(S.hov){ S.hov=null; draw(); } };
  $('kP3').onclick=ev=>{ const d=zeile(...pos(P3.cv,ev)), zu=!d||(S.rech&&S.akt===d); S.rech=!zu; S.hov=null; if(d) S.sel=d; draw(); };   // festhalten, zweiter Klick schließt
  redraws.ki=draw;
})();
