/* =====================================================================
   Reiter „Konfidenzintervall“ in drei Schritten, immer mit denselben Stichproben:
   ① Grundverteilung mit einer Stichprobe → ② standardisierte Mittelwerte mit 95-%-Bereich → ③ Intervalle.
   Punkt in ② drinnen ⇔ Intervall in ③ trifft μ. σ bekannt (z, alle gleich breit) oder s geschätzt (t, verschieden breit)
   ===================================================================== */
(function(){
  const S = { dist:'normal', p:{}, n:10, lvl:0.95, meth:'sigma', ax:null, zoom:false, hide:false, sort:false, list:[], sel:null, hov:null, akt:null, rech:false, timer:null };   // sel: angeklickte Stichprobe, null = die neueste
  const P1=new Plot($('kP1'),140), P2=new Plot($('kP2'),140), P3=new Plot($('kP3'),300), TEAL='#45697a', R=84;   // R: rechter Rand, Platz für die Breiten in ③; überall gleich, damit ① und ③ übereinander passen
  // x-Achse je Grundverteilung bewusst fest: kein Regler und keine Stichprobe verschiebt sie, so sieht man die Wirkung von n, μ und σ.
  // Nur von Hand änderbar (S.ax): Felder von/bis, Knöpfe enger/weiter, Standard; andere Verteilung → wieder Standard
  const AX = { normal:[7,23], fuell:[980,1020], exp:[-5,25], unif:[-5,35], bimod:[30,110], logn:[-4000,14000], batt:[1600,3100] };
  const D = () => DISTS[S.dist];
  const mu = () => D().mean(S.p), sd = () => D().sd(S.p), se = () => sd()/Math.sqrt(S.n);
  const q = () => 1-(1-S.lvl)/2;
  let fKey='', fWert=0;   // gemerkt, weil er für jedes Intervall gebraucht wird (bei Tausenden sonst spürbar langsam)
  const factor = () => { const k=S.meth+S.lvl+'/'+S.n; if(k!==fKey){ fKey=k; fWert=S.meth==='st' ? tInv(q(), S.n-1) : normInv(q()); } return fWert; };
  const half = d => factor()*(S.meth==='sigma' ? sd() : d.s)/Math.sqrt(S.n);
  const qTxt = () => texNum(q(), Math.max(2,String(+q().toFixed(4)).length-2));   // 0,95 · 0,975 · 0,9995
  const lvTxt = () => pct(S.lvl, Math.round(S.lvl*1000)%10 ? 1 : 0);
  const zTex = () => `z_{${qTxt()}}`, tTex = () => `t_{${S.n-1};\\,${qTxt()}}`;
  // Einheitlich gerundet: Messwerte K() Stellen je Verteilung (ml und min 2, € und mAh 0), kritische Werte z und t KV = 4.
  // Grenzen und Breiten entstehen aus den gerundeten Zahlen, damit Plot, Spalte und Rechnung genau übereinstimmen.
  const KV=4, K=()=>D().nk??2, rund=v=>+v.toFixed(K()), rh=d=>rund(half(d)), krit=v=>de(v,KV).replace('-','−');
  const FTXT = { sigma:tex('\\bar{x}\\pm z_{1-\\alpha/2}\\cdot\\frac{\\sigma}{\\sqrt{n}}',1), st:tex('\\bar{x}\\pm t_{n-1;\\,1-\\alpha/2}\\cdot\\frac{s}{\\sqrt{n}}',1) };

  const head=(k,html,meta)=>{ $('kH'+k).innerHTML=`<div class="ph-t"><span class="no">${k}</span><span>${html}</span><span class="ph-m">${meta}</span></div>`; };
  const score = d => (d.m-mu())/((S.meth==='sigma' ? sd() : d.s)/Math.sqrt(S.n));
  const trifft = d => Math.abs(d.m-mu())<=half(d);
  let dots=[], rows=[];   // Klickflächen in ② und ③

  /* Plothöhen aus der Fensterhöhe, damit die drei Schritte auf eine Bildschirmseite passen; true = Höhen haben sich geändert */
  function fit(){
    const alt=[P1.h,P2.h,P3.h]; let h=[150,150,330];
    if(innerWidth>900){
      const rest=[P1,P2,P3].reduce((s,p)=>{ const k=p.cv.parentElement; return s+k.offsetHeight-p.cv.offsetHeight+parseFloat(getComputedStyle(k).marginBottom); },0);
      const frei=innerHeight-56-14-$('kP1').parentElement.parentElement.querySelector('.param-panel').offsetHeight-12-rest;
      h=(S.zoom ? [Math.max(96,frei*.2), Math.max(170,frei*.42), Math.max(150,frei*.38)]   // Ränder herangezoomt: ② bekommt mehr Platz
        : [Math.min(200,Math.max(104,frei*.24)), Math.min(210,Math.max(110,frei*.25)), Math.min(440,Math.max(205,frei*.51))]).map(Math.round);
    }
    [P1.h,P2.h,P3.h]=h; return h.some((v,i)=>Math.abs(v-alt[i])>1);
  }
  function draw(){ paint(); if(fit()) paint(); tabelle(); rechnung(); }

  function paint(){
    const d=D(), m=mu(), e=se(), f=factor(), N=S.list.length, t=S.meth==='st', lv=lvTxt();
    $('kNv').textContent=S.n; $('kLv').textContent=lv;
    const vis = S.sort ? S.list.slice(-100).sort((a,b)=>a.s-b.s) : S.list.slice(-100).reverse();
    if(S.sel && !vis.includes(S.sel)) S.sel=null; if(S.hov && !vis.includes(S.hov)) S.hov=null;
    const sel=S.akt=S.hov||S.sel||S.list[N-1], farbe=x=>S.hide||trifft(x)?C.h0:C.err, hits=S.list.filter(trifft).length;
    const xl=S.ax||AX[S.dist]; axisUI(xl);

    /* --- ① Grundverteilung mit einer Stichprobe --- */
    head(1, S.hide?'<b>Eine Stichprobe</b>':'<b>Grundverteilung</b>', sel?`eine Stichprobe mit ${tex('n='+S.n)}`:'');
    let pmax=0; lin(...d.xr(S.p),400).forEach(x=>pmax=Math.max(pmax,d.pdf(x,S.p)));
    P1.begin(xl,[0,pmax*1.3],{t:4,b:22,r:R}).frame({yticks:false}).text(d.unit,P1.x1+24,P1.y0+15,{col:C.muted});
    if(!S.hide){ P1.clip().fill(x=>d.pdf(x,S.p),xl[0],xl[1],'rgba(148,163,184,.25)').curve(x=>d.pdf(x,S.p),'#64748b',2,null,1500).unclip();
      if(m>xl[0]&&m<xl[1]) P1.vline(m,TEAL,2,null).label('\\m{μ}',P1.X(m),P1.y1+14,{col:TEAL}); }
    if(sel){ const c=P1.c, col=farbe(sel), out=sel.m<xl[0]?-1:sel.m>xl[1]?1:0, X=P1.X(sel.m); P1.clip();
      sel.v.forEach(v=>{ c.beginPath(); c.arc(P1.X(v),P1.y0-7,5,0,2*Math.PI); c.globalAlpha=.6; c.fillStyle=col; c.fill(); c.globalAlpha=1; c.strokeStyle='#fff'; c.lineWidth=1; c.stroke(); });
      P1.vline(sel.m,col,3,null,P1.y1+26,P1.y0).unclip();
      const txt=`\\mbar{x} = ${de(sel.m,K())} ${d.unit}`, w=rich(c,txt,0,0,12.5,600,null,'left',true)+14;
      if(out) P1.label(out>0?txt+'  →':'←  '+txt, out>0?P1.x1-8:P1.x0+8, P1.y1+36, {col,size:12.5,align:out>0?'right':'left'});
      else { const re=(sel.m>m||X-w<P1.x0)&&X+w<P1.x1; P1.label(txt, X+(re?9:-9), P1.y1+36, {col,size:12.5,align:re?'left':'right'}); } }

    /* --- ② Standardisierte Mittelwerte: Bereich mit 95 % --- */
    const w=Math.max(5,f*1.4), pdf=t?x=>tPdf(x,S.n-1):x=>normPdf(x), zt=t?'t':'z';   // Achse hängt nur von n und Niveau ab, nicht von den Stichproben
    head(2, `<b>${t?'Mit s standardisiert':'Standardisiert'}</b> ${tex(t?'t=\\frac{\\bar{x}-\\mu}{s/\\sqrt{n}}':'z=\\frac{\\bar{x}-\\mu}{\\sigma/\\sqrt{n}}',1)}${S.hide?'':`<button type="button" class="btn lupe">${S.zoom?'ganze Kurve':'Ränder heranzoomen'}</button>`}`,
      S.hide?'':`${lv} liegen zwischen ${tex('-'+texNum(f,KV))} und ${tex(texNum(f,KV))}`);
    // Zoom: nur die Höhe wird gestreckt, die Mitte der Kurve ragt oben hinaus. Rot = Fläche von t jenseits der z-Grenzen, grau = Normalverteilung
    const zk=normInv(q()), ym=S.zoom?Math.min(.44,1.3*pdf(zk)):.44, beide=S.zoom&&t&&(f-zk)/(2*w)*(P2.cv.clientWidth-136)>54;   // beide Grenzen nur beschriften, wenn Platz ist
    P2.begin([-w,w],[0,ym],{t:4,b:22,r:R}).frame({yticks:false,xticks:S.hide?[]:beide?[-f,-zk,0,zk,f]:[-f,0,f],xfmt:x=>x?krit(x):'0'}); dots=[];
    if(S.hide) P2.text('Ohne μ kann man nicht standardisieren.',(P2.x0+P2.x1)/2,(P2.y0+P2.y1)/2+5,{align:'center',size:15,col:C.muted});
    else {
      P2.clip().fill(pdf,-f,f,'rgba(125,156,171,.28)');
      if(S.zoom&&t) [[-w,-zk],[zk,w]].forEach(([a,b])=>P2.fill(pdf,a,b,'#fff').fill(pdf,a,b,'rgba(201,97,74,.5)').fill(x=>Math.min(pdf(x),normPdf(x)),a,b,'#fff').fill(x=>Math.min(pdf(x),normPdf(x)),a,b,'rgba(100,116,139,.4)'));
      if(t) P2.curve(x=>normPdf(x),C.muted,1.5,[4,4],3000); P2.curve(pdf,TEAL,2,null,3000).unclip();
      [-f,f].forEach(x=>P2.vline(x,TEAL,1.6,[5,4]));
      if(t){ const c=P2.c, y=P2.y1+15; c.strokeStyle=TEAL; c.lineWidth=2; c.beginPath(); c.moveTo(P2.x0+10,y); c.lineTo(P2.x0+30,y); c.stroke();
        c.strokeStyle=C.muted; c.lineWidth=1.5; c.setLineDash([4,4]); c.beginPath(); c.moveTo(P2.x0+10,y+17); c.lineTo(P2.x0+30,y+17); c.stroke(); c.setLineDash([]);
        const auss=`außerhalb ±${krit(zk)}`;   // im Zoom mit den Flächen in den Rändern
        P2.label('t-Verteilung'+(S.zoom?`: ${pct(2*(1-tCdf(zk,S.n-1)))} ${auss}`:''),P2.x0+36,y+4,{col:S.zoom?'#b34a33':TEAL,align:'left',w:S.zoom?600:400})
          .label('Normalverteilung'+(S.zoom?`: ${pct(1-S.lvl)} ${auss}`:''),P2.x0+36,y+21,{col:S.zoom?'#64748b':C.muted,align:'left',w:S.zoom?600:400}); }
      if(S.zoom) P2.text(`Höhe ${de(.44/ym,0)}-fach`,P2.x1-8,P2.y1+16,{align:'right',col:C.muted});
      const bw=9, st={}, b=x=>Math.round((P2.X(x)-P2.X(0))/bw), reihe=sel?[sel,...vis.filter(x=>x!==sel)]:[];   // Punkte stapeln, die gewählte Stichprobe zuunterst
      reihe.forEach(x=>{ const z=score(x), rand=Math.abs(z)>w?Math.sign(z):0, k=rand?'r'+rand:b(z); st[k]=(st[k]||0)+1; dots.push({d:x,rand,i:st[k]-1,X:rand?(rand>0?P2.x1-8:P2.x0+8):x===sel?P2.X(z):P2.X(0)+b(z)*bw}); });
      const step=Math.min(9,(P2.y0-P2.y1-44)/Math.max(1,...Object.values(st))), c=P2.c;
      [...dots].reverse().forEach(p=>{ const s=p.d===sel; p.Y=P2.y0-7-(p.i?p.i*step+2:0); c.fillStyle=farbe(p.d); c.globalAlpha=s?1:.55; c.beginPath();
        if(p.rand){ c.moveTo(p.X+p.rand*6,p.Y); c.lineTo(p.X-p.rand*4,p.Y-5); c.lineTo(p.X-p.rand*4,p.Y+5); c.closePath(); } else c.arc(p.X,p.Y,s?7:4,0,2*Math.PI);
        c.fill(); if(s&&!p.rand){ c.strokeStyle='#fff'; c.lineWidth=1.5; c.stroke(); } c.globalAlpha=1; });
      if(sel){ const p=dots[0], txt=`\\m{${zt}} = ${de(score(sel),2).replace('-','−')}, ${trifft(sel)?'drinnen':'draußen'}`, h=rich(c,txt,0,0,12.5,600,null,'left',true)/2+8;
        P2.label(txt, Math.max(P2.x0+h,Math.min(P2.x1-h,p.X)), P2.y1+16, {col:farbe(sel),size:12.5}); }
    }

    /* --- ③ Dieselben Stichproben als Intervalle --- */
    head(3, `<b>Konfidenzintervall</b> ${FTXT[S.meth]} <span class="kmit">mit ${tex((t?tTex():zTex())+'='+texNum(f,KV))}</span>`,
      N?(S.hide?`${de(N,0)} Intervalle, μ ist versteckt`:`<b>${de(hits,0)} von ${de(N,0)} treffen μ: ${pct(hits/N)}</b>`):'');
    P3.begin(xl,[0,1],{t:16,b:22,r:R}).frame({yticks:false}).text(d.unit,P3.x1+24,P3.y0+15,{col:C.muted}); rows=[];
    const c=P3.c, rowH=Math.min(16,(P3.y0-P3.y1-8)/Math.max(vis.length,1));
    if(!S.hide && m>xl[0]&&m<xl[1]) P3.vline(m,TEAL,2.5,null);
    if(N) P3.text('Breite',P3.x1+10,P3.y1-4,{size:12,w:600,col:C.muted});
    if(N>vis.length) P3.text(`im Bild: die letzten ${vis.length}`,P3.x0,P3.y1-4,{size:12,col:C.muted});
    if(!N) P3.text('oben Stichproben ziehen',(P3.x0+P3.x1)/2,(P3.y0+P3.y1)/2+5,{align:'center',size:15,col:C.muted});
    vis.forEach((x,i)=>{ const y=P3.y1+4+(i+.5)*rowH, h=half(x), s=x===sel, col=farbe(x); rows.push({d:x,y});
      P3.clip(); c.strokeStyle=col; c.lineWidth=s?Math.max(3,Math.min(4.5,rowH*.6)):Math.max(1,Math.min(2.4,rowH*.5)); c.globalAlpha=s?1:.7;
      c.beginPath(); c.moveTo(P3.X(x.m-h),y); c.lineTo(P3.X(x.m+h),y); c.stroke();
      if(rowH>4||s){ c.beginPath(); c.arc(P3.X(x.m),y,s?5:Math.min(3.5,rowH*.35),0,2*Math.PI); c.fillStyle=col; c.fill(); } c.globalAlpha=1; P3.unclip();
      if(rowH>=8.5&&!s) P3.text(de(2*rh(x),K())+' '+d.unit, P3.x1+10, y+4, {size:Math.min(12,rowH+.6),col:C.muted}); });
    if(sel){ const y=rows.find(x=>x.d===sel).y, h=half(sel), col=farbe(sel), txt=`[${de(rund(sel.m)-rh(sel),K())} ; ${de(rund(sel.m)+rh(sel),K())}]`, tw=rich(c,txt,0,0,12.5,600,null,'left',true)+14, ty=Math.max(y+4,P3.y1+14);
      P3.text(de(2*rh(sel),K())+' '+d.unit, P3.x1+10, y+4, {size:rowH>=8.5?Math.min(12.5,rowH+1):12.5,w:700,col});
      if(P3.X(sel.m-h)-tw>P3.x0) P3.label(txt,P3.X(sel.m-h)-8,ty,{col,size:12.5,align:'right'}); else if(P3.X(sel.m+h)+tw<P3.x1) P3.label(txt,P3.X(sel.m+h)+8,ty,{col,size:12.5,align:'left'}); }

    /* --- Kennzahlen --- */
    const widths=S.list.map(x=>2*rh(x)), kv=rows=>`<div class="kv">${rows.map(([k,v])=>`<span>${k}</span><b>${v}</b>`).join('')}</div>`, u=' '+d.unit;
    let lo=Infinity, hi=-Infinity; widths.forEach(x=>{ lo=Math.min(lo,x); hi=Math.max(hi,x); });
    $('kInfo').innerHTML=`
      <div class="info-card"><div class="info-card-title">Trefferquote</div>${kv([['simuliert',N&&!S.hide?`${de(hits,0)} / ${de(N,0)} = ${pct(hits/N)}`:'–'],['Theorie'+(!d.nv?' (Daten normalverteilt)':''),lv]])}</div>
      <div class="info-card"><div class="info-card-title">Faktor</div>${kv([[tex(zTex()),krit(normInv(q()))],[tex(tTex()),krit(tInv(q(),S.n-1))]])}</div>
      <div class="info-card"><div class="info-card-title">Breite der Intervalle</div>${kv([['schmalstes',N?de(lo,K())+u:'–'],['breitestes',N?de(hi,K())+u:'–']])}</div>`;
    $('kIdea').innerHTML=`<span class="tag">DIE IDEE</span> <b>Punkt drinnen heißt: Intervall trifft μ.</b> Das gelingt in ${lv} aller Stichproben.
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
    el.style.left=Math.max(6,Math.min(breit-el.offsetWidth-6,x-el.offsetWidth/2))+'px'; el.style.top=P2.cv.offsetTop+P2.h+2+'px';
  }
  const grenze = x => S.hide||!P2.xlim ? 0 : [-1,1].find(s=>Math.abs(P2.X(s*factor())-x)<14)||0;
  const schwebe = s => { if(!T.fest && s!==T.seite){ T.seite=s; tabelle(); } };

  /* Rechnung zur Breite in ③: erscheint beim Überfahren eines Intervalls oder seiner Breite, ein Klick hält sie fest.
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

  function add(k){ const d=D(); for(let i=0;i<k;i++){ const v=Array.from({length:S.n},()=>d.sample(S.p)), m=mean(v); S.list.push({m, s:sdev(v), v}); } S.sel=null; if(S.list.length>50000) S.list=S.list.slice(-50000); draw(); }
  function stop(){ clearInterval(S.timer); S.timer=null; $('kPlay').textContent='▶ Abspielen'; }
  function play(){ if(S.timer) return stop(); $('kPlay').textContent='■ Stopp'; S.timer=setInterval(()=>add(1),300); }
  const reset=()=>{ stop(); S.list=[]; S.sel=null; draw(); };

  let axDist=S.dist;
  distControls('k', S, ()=>{ if(S.dist!==axDist){ axDist=S.dist; S.ax=null; } reset(); });
  ['kAxA','kAxB'].forEach(id=>{ $(id).oninput=readAxis; $(id).onblur=()=>draw(); });
  $('kAxIn').onclick=()=>zoomAxis(1/2); $('kAxOut').onclick=()=>zoomAxis(2); $('kAxStd').onclick=()=>{ S.ax=null; draw(); };
  $('kN').oninput=e=>{ S.n=+e.target.value; reset(); };

  /* Niveau-Regler, rastet bei 90, 95, 99 und 99,9 % ein */
  rastRegler('kLvl','kRast',[...range(500,880,20).map(v=>[v,1]),[900,7],[910,2],[920,2],[930,2],[940,2],[950,7],[960,2],[970,2],[980,2],[990,7],...range(991,998,1).map(v=>[v,1]),[999,7]],
    [900,950,990,999],950,v=>{ S.lvl=v/1000; draw(); });
  $$('#kMeth button').forEach(b=>b.onclick=()=>{ $$('#kMeth button').forEach(x=>x.classList.toggle('sel',x===b)); S.meth=b.dataset.v; draw(); });
  sw('kHide',v=>{ S.hide=v; draw(); }); sw('kSort',v=>{ S.sort=v; draw(); });
  $('k1').onclick=()=>add(1); $('k20').onclick=()=>add(20); $('k100').onclick=()=>add(100); $('k500').onclick=()=>add(500); $('k1000').onclick=()=>add(1000);
  $('kPlay').onclick=play; $('kReset').onclick=reset;
  const pos=(cv,ev)=>{ const b=cv.getBoundingClientRect(); return [ev.clientX-b.left, ev.clientY-b.top]; };
  const naechste=(liste,abst,max)=>{ let best=null, bd=max; liste.forEach(p=>{ const a=abst(p); if(a<bd){ bd=a; best=p; } }); if(best){ S.sel=best.d; draw(); } };
  $('kP2').onmousemove=ev=>{ const s=grenze(pos(P2.cv,ev)[0]); P2.cv.style.cursor=s?'help':''; schwebe(s); };
  $('kP2').onmouseleave=()=>schwebe(0);
  $('kH2').onclick=ev=>{ if(ev.target.closest('.lupe')){ S.zoom=!S.zoom; draw(); } };
  $('kH2').onmouseover=ev=>schwebe(ev.target.closest('.ph-m')?1:0); $('kH2').onmouseleave=()=>schwebe(0);   // auch über „95 % liegen zwischen …“
  $('kP2').onclick=ev=>{ const [x,y]=pos(P2.cv,ev), s=grenze(x);
    if(s && !dots.some(p=>Math.hypot(p.X-x,p.Y-y)<9)){ const zu=T.fest&&T.seite===s; T.fest=!zu; T.seite=zu?0:s; tabelle(); }   // Klick auf die Grenze: Tabelle festhalten oder schließen
    else naechste(dots,p=>Math.hypot(p.X-x,p.Y-y),16); };
  addEventListener('keydown',ev=>{ if(ev.key==='Escape'){ T.seite=0; T.fest=false; S.rech=false; S.hov=null; draw(); } });
  $('kP3').onmousemove=ev=>{ if(S.rech) return; const d=zeile(...pos(P3.cv,ev)); P3.cv.style.cursor=d?'help':'default'; if(d!==S.hov){ S.hov=d; draw(); } };
  $('kP3').onmouseleave=()=>{ if(S.hov){ S.hov=null; draw(); } };
  $('kP3').onclick=ev=>{ const d=zeile(...pos(P3.cv,ev)), zu=!d||(S.rech&&S.akt===d); S.rech=!zu; S.hov=null; if(d) S.sel=d; draw(); };   // festhalten, zweiter Klick schließt
  redraws.ki=draw;
})();
