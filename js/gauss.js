/* =====================================================================
   Reiter „Gaußtest“ in vier Schritten (Abspiel-Knopf): Test → Fehler 1. Art → Fehler 2. Art → Power (optional)
   Je Welt links die Grundgesamtheit mit der letzten Stichprobe (kWh), rechts die Teststatistik z bzw. t mit den
   kritischen Bereichen (so in der Vorlesung; umschaltbar auf x̄ in kWh). σ bekannt → Gaußtest, s geschätzt → t-Test.
   Beispiel: Stromverbrauch eines E-Autos, Herstellerangabe μ₀ = 15 kWh je 100 km (fest, es kommt nur auf den Abstand μ_A − μ₀ an).
   ===================================================================== */
(function(){
  const M0=15, WEIT=4, NAH=.2, RAND=60;   // μ ist von M0 ± NAH bis M0 ± WEIT einstellbar; bis RAND Versuche einzelne Punkte, darüber Histogramm
  // A, B: je Versuch [e, r, x, m] mit e = (x̄ − μ)/(σ/√n) und r = s/σ; so wandern die Punkte mit, wenn man μ_A verschiebt.
  // x: die Stichprobe selbst, m: ihr Mittel (Abweichungen von μ in Einheiten von σ). sel: bis zu zwei ausgewählte Versuche {sc, nr}
  const S = { step:1, hA:false, type:'right', t:false, sig:1.5, n:10, alpha:0.05, muA:16.6, ax:'z', zf:1, A:[], B:[], sel:[], last:null, hi:null, tab:0, fest:false };
  const PA=new Plot($('gPA'),220), PB=new Plot($('gPB'),220), PC=new Plot($('gPC'),150), QA=new Plot($('gQA'),220), QB=new Plot($('gQB'),220);
  const COL = { alpha:'#c04f39', beta:'#a06a38', ok:'#4f7a8e', power:'#4f7a8e' };   // Fehler warm, richtig blaugrau
  const memo={}, merke=(name,key,f)=>{ if(!memo[name]||memo[name].key!==key) memo[name]={key,v:f()}; return memo[name].v; };
  const se = (n=S.n) => S.sig/Math.sqrt(n), delta = (n=S.n) => (S.muA-M0)/se(n), G = () => S.t?'t':'z';
  const p = () => S.type==='two' ? 1-S.alpha/2 : 1-S.alpha, sym = () => S.type==='two' ? '1-\\alpha/2' : '1-\\alpha';
  const kw = n => S.t ? tInv(p(),n-1) : normInv(p()), zk = () => merke('zk',[S.t,p(),S.n].join(),()=>kw(S.n));
  const crits = () => ({ lo:S.type==='right'?null:-zk(), hi:S.type==='left'?null:zk() });
  const rej = z => { const c=crits(); return (c.lo!==null&&z<c.lo)||(c.hi!==null&&z>c.hi); };
  const powerN = n => { const k=kw(n), d=delta(n), g=S.t?nctGitter(n-1):null, F=x=>S.t?nctCdf(x,g,d):normCdf(x-d); return (S.type!=='right'?F(-k):0)+(S.type!=='left'?1-F(k):0); };
  const alleP = () => merke('pw',[S.t,S.type,S.alpha,S.sig,S.muA].join(),()=>range(2,100,1).map(powerN)), power = (n=S.n) => alleP()[n-2];
  const zOf = (sc,[e,r]) => (sc==='A'?e:e+delta())/(S.t?r:1);
  const art = (sc,z) => sc==='A' ? (rej(z)?'alpha':'ok') : (rej(z)?'power':'beta');
  const krit = v => de(v,4).replace('-','−'), zahl = v => de(v,2).replace('-','−');
  const U = z => S.ax==='z' ? z : M0+z*se();   // z-Wert → Einheit der Achse
  const nm = sc => sc==='B'?'wahr':`\\m{${S.ax==='z'?'H':'μ'}}_{0}`;   // Name der Kurve. Bewusst nicht H_A: Der Test bestätigt keine Alternative, er lehnt nur H_0 ab
  const kSym = z => `${z<0?'−':''}\\m{${G()}}_{${S.t?'n−1; ':''}${S.type==='two'?'1−α/2':'1−α'}}`;   // z. B. −z_{1−α}
  const SEL = [['a','#3a3760'],['b','#8c5a2e']];   // Name und Farbe der beiden ausgewählten Stichproben
  const auswahl = sc => S.sel.map((q,i)=>({...q,i})).filter(q=>(q.sc==='A'||S.step>2)&&(!sc||q.sc===sc));
  const probe = (sc,nr=S[sc].length-1) => { const v=S[sc][nr]; return v?{s:v[1],x:v[2],m:v[3]}:null; };
  let flaeche = {}, orte = {A:[],B:[]}, klassen = {}, unterMaus = null;   // orte: Lage der Punkte zum Anklicken
    // kritische Linien je Plot (für die Tabelle beim Überfahren)

  function fit(){
    const alt=[PA.h,PC.h]; let a=230, c=170;
    if(innerWidth>900){
      const sicht=S.step>2?[PA,PB]:[PA], rest=$('gWelten').offsetHeight-sicht.reduce((s,P)=>s+P.cv.offsetHeight,0)+$('gBar').offsetHeight+10;
      a=Math.round(Math.min(S.step>2?330:440,Math.max(140,(innerHeight-56-30-rest)/sicht.length)));
      const links=a*sicht.length+rest-$('gBar').offsetHeight-10, rechts=[...$('gRechts').children].filter(k=>!k.hidden).reduce((s,k)=>s+k.offsetHeight+parseFloat(getComputedStyle(k).marginBottom),0)-PC.cv.offsetHeight;
      if(S.step>3) c=Math.round(Math.min(230,Math.max(90,links-rechts-34)));
    }
    if(auswahl().length){   // Tabelle füllt den Rest der rechten Spalte und scrollt darin
      const sc=$('gProben').querySelector('.g-scroll'), andere=[...$('gRechts').children].filter(k=>!k.hidden&&k.id!=='gProben').reduce((s,k)=>s+k.offsetHeight+12,0);
      if(S.step>3) c=90;
      sc.style.maxHeight=innerWidth>900?Math.max(120,innerHeight-56-38-$('gBar').offsetHeight-10-andere-14+(S.step>3?PC.cv.offsetHeight-c:0))+'px':'340px';
    }
    PA.h=PB.h=QA.h=QB.h=a; PC.h=c; return Math.abs(a-alt[0])>1||Math.abs(c-alt[1])>1;
  }
  function draw(){ paint(); if(fit()){ paint(); fit(); } tabelle(); }

  /* Achsen: Mit H_A liegt die Mitte zwischen beiden Kurven (dort schneiden sie sich) in der Mitte jedes Plots.
     Sie hängen nur von den Einstellungen ab, nie von den gezogenen Stichproben. */
  function achse(){
    const d=S.step>2?delta():0, c=Math.max(...Object.values(crits()).filter(v=>v!==null).map(v=>Math.abs(v-d/2)));
    if(S.ax==='z'){ const h=Math.max(Math.abs(d)/2+(S.t?4.6:4),Math.min(c+1.2,25+Math.abs(d)/2),S.step>2?0:5)*S.zf; return [d/2-h,d/2+h]; }
    const m=M0+d*se()/2, h=Math.max(4.5,Math.abs(d)*se()/2+3.5*se())*S.zf; return [m-h,m+h];
  }
  function achseG(){ const D=S.step>2?S.muA-M0:0, h=Math.max(7.5,Math.abs(D)/2+2.5*S.sig); return [M0+D/2-h,M0+D/2+h]; }

  /* ---------- Grundgesamtheit mit der letzten Stichprobe ---------- */
  function gesamt(P, sc){
    const m=sc==='A'?M0:S.muA, pk=normPdf(0,0,S.sig), innen=P.h-44, gw=auswahl(sc), c=P.c;
    const zeigen=gw.length?gw.map(q=>({...probe(sc,q.nr),i:q.i,col:SEL[q.i][1],xcol:SEL[q.i][1],name:`\\mbar{x}_{${SEL[q.i][0]}}`})):S[sc].length?[{...probe(sc),i:0,col:C.h0,xcol:'#8c5a2e',name:'\\mbar{x}'}]:[];
    const xl=achseG(); P.begin(xl,[0,pk*innen/Math.max(40,innen-60)],{l:10,r:10,t:4,b:40}).frame({yticks:false,xticks:P.cv.clientWidth*3/(xl[1]-xl[0])<40?[M0]:[M0-3,M0,M0+3],xlabel:'\\m{x} in kWh'});
    const eng=P.cv.clientWidth<120; P.text('Grundgesamtheit',P.x0+(eng?1:7),P.y1+17,{col:C.muted,size:eng?9.5:13});
    const f=x=>normPdf(x,m,S.sig); P.clip(); P.fill(f,xl[0],xl[1],'rgba(100,116,139,.16)'); P.curve(f,C.h0,2,null,600);
    zeigen.forEach(pr=>{ c.fillStyle=pr.col; c.globalAlpha=gw.length?.75:.6; pr.x.forEach(v=>{ c.beginPath(); c.arc(P.X(m+S.sig*v),P.y0-6-11*pr.i,4,0,2*Math.PI); c.fill(); }); c.globalAlpha=1; });
    P.unclip(); P.vline(m,C.h0,1.5,null,P.Y(pk),P.y0); P.label(sc==='A'?'\\m{μ}_{0}':`\\m{μ} = ${de(S.muA,S.muA%1?1:0)}`,P.X(m),P.Y(pk)-5,{col:C.h0,size:13});
    zeigen.forEach(pr=>{ const x=P.X(m+S.sig*pr.m), h=32+26*pr.i; c.strokeStyle=gw.length?pr.col:'#c79a74'; c.lineWidth=3; c.beginPath(); c.moveTo(x,P.y0); c.lineTo(x,P.y0-h); c.stroke(); P.label(pr.name,x,P.y0-h-5,{col:pr.xcol,size:13}); });
  }

  /* Dichte von t unter H_A: nichtzentrale t-Verteilung, auf einem Raster berechnet und dazwischen linear */
  function nct(xl,d){ const [a,b]=xl, N=500, y=merke('nct',[a,b,d,S.n].join(),()=>{ const g=nctGitter(S.n-1); return lin(a,b,N).map(x=>nctPdf(x,g,d)); });
    return x=>{ const i=Math.min(N-1e-6,Math.max(0,(x-a)/(b-a)*N)), j=Math.floor(i); return y[j]+(i-j)*(y[j+1]-y[j]); }; }

  /* ---------- Teststatistik in einer Welt ---------- */
  function welt(P, sc){
    const c=crits(), d=sc==='A'?0:delta(), s=S.ax==='z'?1:se(), m=U(d), mitte=U(0), xl=achse();
    const f0=S.t?x=>tPdf(x,S.n-1):x=>normPdf(x,mitte,s), pdf=sc==='A'?f0:S.t?nct(xl,d):x=>normPdf(x,m,s), peak=normPdf(0,0,s), innen=P.h-44;
    P.begin(xl,[0,peak*innen/Math.max(40,innen-60)],{l:22,r:22,t:4,b:40}).frame({yticks:false, xlabel:S.ax==='z'?'':'\\mbar{x} in kWh'});
    if(S.ax==='z') P.text(`\\m{${G()}}`,P.x1+8,P.y0+4,{col:C.muted,size:14});   // Name der Achse an ihrem Ende, darunter ist Platz für die kritischen Werte
    const lo=c.lo===null?null:U(c.lo), hi=c.hi===null?null:U(c.hi), ctx=P.c;
    const seg=[]; if(lo!==null) seg.push([xl[0],lo,true,'l']); seg.push([lo??xl[0],hi??xl[1],false,'m']); if(hi!==null) seg.push([hi,xl[1],true,'r']);
    const hid=sc==='B'&&!S.hA;   // H_A-Kurve noch verdeckt: erst simulieren, dann auflösen
    const key=r=>sc==='A'?(r?'alpha':'ok'):(r?'power':'beta'), matt=k=>S.hi&&S.hi!==k;
    P.clip();
    seg.forEach(([a,b,r])=>{ if(r&&b>a){ ctx.fillStyle='rgba(100,116,139,.10)'; ctx.fillRect(P.X(a),P.y1,P.X(b)-P.X(a),P.y0-P.y1); } });   // Ablehnungsbereich durchgehend grau
    let umriss=()=>{};
    const daten=S[sc].map(v=>zOf(sc,v)), N=daten.length, dicht=N>RAND;
    if(!hid) seg.forEach(([a,b,r])=>{ if(b<=a) return; const k=key(r); ctx.globalAlpha=matt(k)?.07:S.hi===k?.6:dicht?.16:.3; P.fill(pdf,a,b,COL[k]); ctx.globalAlpha=1; });
    klassen[sc]=null;
    if(dicht){   // Histogramm; die Klassen beginnen an den kritischen Werten, damit kein Balken auf der Grenze liegt
      const a0=c.lo??c.hi, bw=c.lo!==null&&c.hi!==null?(c.hi-c.lo)/Math.max(1,Math.round((c.hi-c.lo)*2.5)):1/2.5, R=S.t?30:14, von=a0-Math.ceil((a0+R-Math.min(0,delta()))/bw)*bw, nb=Math.ceil((2*R+Math.abs(delta())+Math.abs(a0))/bw);
      const h=histo(daten,von,von+nb*bw,nb), kl=h.edges.slice(0,-1).map(x=>rej(x+bw/2)), ed=h.edges.map(U);
      [true,false].forEach(r=>P.bars(ed,[{counts:h.counts.map((v,i)=>kl[i]===r?v:0),col:COL[key(r)]}],N,matt(key(r))?.12:.6));
      klassen[sc]={ von, bw, nr:z=>Math.floor((z-von)/bw) };
      umriss=()=>[...(unterMaus&&unterMaus.sc===sc?[[unterMaus.b,C.h0,'']]:[]),...auswahl(sc).map(q=>[klassen[sc].nr(daten[q.nr]),SEL[q.i][1],SEL[q.i][0]])].forEach(([b,col,txt],i,alle)=>{
        if(!h.counts[b]) return; const xa=P.X(ed[b]), xb=P.X(ed[b+1]), y=Math.max(P.y1+2,P.Y(h.counts[b]/N/(ed[b+1]-ed[b])));
        ctx.strokeStyle=col; ctx.lineWidth=2.5; ctx.strokeRect(xa,y,xb-xa,P.y0-y); const gleich=txt&&alle.filter(q=>q[0]===b&&q[2]).length>1;
        if(txt) P.label(txt,(xa+xb)/2+(gleich?(txt==='a'?-8:8):0),P.y0-9,{col,size:14}); });
    }
    if(hid) P.curve(f0,C.h0,2,null,1500); else if(sc==='B') P.curve(f0,C.muted,1.3,null,1500);   // zum Vergleich dünn: die Kurve unter H₀
    if(S.t) P.curve(x=>normPdf(x,hid?0:m,1),'#64748b',1.6,[5,4],1500);   // gestrichelt ist immer die Normalverteilung (so wäre es mit bekanntem σ)
    if(!hid) P.curve(pdf,C.h0,2,null,1500);
    if(!dicht||!auswahl(sc).length) punkte(P,sc,daten,matt,dicht); else orte[sc]=null;
    umriss();
    P.unclip();
    if(hid){ const y=P.Y(f0(mitte)); P.vline(mitte,C.h0,1.5,null,y,P.y0); P.label(nm('A'),P.X(mitte),y-5,{col:C.h0,size:13}); }
    else if(m>xl[0]&&m<xl[1]){ const y=P.Y(pdf(m)); P.vline(m,C.h0,1.5,null,y,P.y0); P.label(nm(sc),P.X(m),y-5,{col:C.h0,size:13}); }
    else P.label(`${m<mitte?'←  ':''}${nm('B')}${m>mitte?'  →':''}`,m<mitte?P.x0+10:P.x1-10,P.y0-12,{col:C.h0,size:13,align:m<mitte?'left':'right'});
    if(sc==='B'&&!hid&&Math.abs(P.X(mitte)-P.X(m))>26) P.text(nm('A'),P.X(mitte),P.Y(f0(mitte))-5,{col:C.muted,size:13,align:'center'});

    if(S.t&&sc==='A'){   // Legende
      const kz=(lo!==null?P.X(lo)-P.x0:P.x1-P.X(hi))<150, y=P.y1+58, li=S.type!=='right'&&P.X(lo)-P.x0>72, x=li?P.x0+8:P.x1-(kz?66:146);
      [[C.h0,2,[],kz?'t':'t-Verteilung'],['#64748b',1.6,[5,4],kz?'Gauß':'Normalverteilung']].forEach(([col,lw,da,n],i)=>{ const yy=y+18*i;
        ctx.strokeStyle=col; ctx.lineWidth=lw; ctx.setLineDash(da); ctx.beginPath(); ctx.moveTo(x,yy-4); ctx.lineTo(x+22,yy-4); ctx.stroke(); ctx.setLineDash([]); P.text(n,x+28,yy,{col:C.muted,size:12.5}); });
    }

    /* Grenzen und Beschriftung der Bereiche */
    flaeche[sc]=[];
    const name=z=>S.ax==='z'?`${kSym(z)} = ${krit(z)}`:`${zahl(U(z))} kWh`, br=t=>rich(ctx,t,0,0,gr,600,null,'left',true);
    const beide=lo!==null&&hi!==null&&lo>=xl[0]&&hi<=xl[1], gr=beide&&P.W<360?11:13.5;
    [[lo,c.lo],[hi,c.hi]].forEach(([x,z])=>{ if(x===null) return; const txt=name(z), w=br(txt);
      if(x<xl[0]||x>xl[1]){ const li=x<xl[0]; P.text(li?'←  '+txt:txt+'  →',li?4:P.W-(S.ax==='z'?4:94),P.y0+34,{col:C.crit,size:gr,w:600,align:li?'left':'right'}); return; }   // Grenze liegt außerhalb der Achse
      P.vline(x,C.crit,1.8,[6,4]); const ort=[P.X(x),z<0?-1:1]; flaeche[sc].push(ort);
      let X=P.X(x); if(beide){ const mi=(P.X(lo)+P.X(hi))/2; X=z<0?Math.min(X,mi-w/2-6):Math.max(X,mi+w/2+6); }   // zweiseitig: nach außen rücken, damit sich die Beschriftungen nicht überlappen
      ort[2]=Math.max(w/2+2,Math.min(P.W-w/2-(S.ax==='z'?2:98),X)); ort[3]=w;   // Lage der Beschriftung, auch dort erscheint die Tabelle
      P.text(txt,ort[2],P.y0+34,{col:C.crit,size:gr,w:600,align:'center'}); });
    const pw=S.step>2?power():0, A=S.type==='two'?`\\m{α}/2 = ${pct(S.alpha/2,S.alpha<.01?2:1)}`:`\\m{α} = ${pct(S.alpha,1)}`, B=`\\m{β} = ${pct(1-pw,1)}`, OK=pct(1-S.alpha,1);
    const kurz=hid?{ power:'richtig', beta:'Fehler 2. Art' }:{ alpha:A, ok:OK, power:pct(pw,1), beta:B };
    const text=hid?kurz:{ alpha:S.step>1&&S.type!=='two'?'Fehler 1. Art: '+A:A, ok:S.step>1?'richtig: '+OK:'1 − \\m{α} = '+OK, power:`richtig${S.step>3?' (Power)':''}: ${pct(pw,1)}`, beta:'Fehler 2. Art: '+B };
    seg.forEach(([a,b,r,wo])=>{ const k=key(r); let z1=r?'\\m{H}_{0} ablehnen':'\\m{H}_{0} nicht ablehnen', z2=sc==='B'&&r&&S.type==='two'&&(wo==='l')!==(S.muA<M0)?'':text[k];
      if(b<=xl[0]||a>=xl[1]) return; a=Math.max(a,xl[0]); b=Math.min(b,xl[1]);
      const platz=P.X(b)-P.X(a), br=(t,g,f)=>rich(ctx,t,0,0,g,f,null,'left',true)+(wo==='m'&&S.type==='two'?4:12);
      if(br(z1,13,400)>platz) z1=''; if(z2&&br(z2,13.5,600)>platz) z2=kurz[k]; if(br(z2,13.5,600)>platz) return;   // wenig Platz: kurze Beschriftung
      let x, al; if(wo==='l'){ x=P.X(b)-9; al='right'; } else if(wo==='r'){ x=P.X(a)+9; al='left'; } else if(S.type==='two'){ x=(P.X(a)+P.X(b))/2; al='center'; } else if(lo!==null){ x=P.X(a)+9; al='left'; } else { x=P.X(b)-9; al='right'; }
      P.text(z1,x,P.y1+17,{col:C.muted,size:13,align:al}).text(z2,x,P.y1+36,{col:COL[k],size:13.5,w:600,align:al}); });
  }

  function punkte(P,sc,daten,matt,dicht){
    const c=P.c, st={}, cr=crits(), XL=cr.lo===null?null:P.X(U(cr.lo)), XH=cr.hi===null?null:P.X(U(cr.hi));
    // Stapel beginnen an den kritischen Werten, damit jeder Punkt auf der richtigen Seite der Grenze liegt
    const spalte=(z,X)=>{ if(XL!==null&&XH!==null&&!rej(z)){ const b=(XH-XL)/Math.max(1,Math.round((XH-XL)/10)); return XL+(Math.floor((X-XL)/b)+.5)*b; } const r=XL!==null&&(XH===null||z<0)?XL:XH; return r+(Math.floor((X-r)/10)+.5)*10; };
    const gw=auswahl(sc), alle=daten.map((z,nr)=>({z,nr,w:gw.find(q=>q.nr===nr)})).filter(q=>!dicht||(gw.length?q.w:q.nr===daten.length-1));   // im Histogramm nur die ausgewählten, sonst die letzte
    const pkt=alle.map(({z,nr,w})=>{ const x=U(z), r=x<P.xlim[0]?-1:x>P.xlim[1]?1:0, X=r?(r>0?P.x1-9:P.x0+9):spalte(z,P.X(x)), b=X.toFixed(1); st[b]=(st[b]||0)+1;
      return { z, nr, w, i:st[b]-1, X, neu:gw.length?!!w:nr===daten.length-1 }; });
    const step=Math.min(10,(P.y0-P.y1-60)/Math.max(1,...Object.values(st)));
    orte[sc]=dicht?null:pkt.map(q=>({nr:q.nr,X:q.X,Y:P.y0-7-q.i*step}));
    pkt.sort((a,b)=>a.neu-b.neu).forEach(q=>{ const k=art(sc,q.z); c.globalAlpha=matt(k)?.15:q.neu?1:.75; c.fillStyle=COL[k]; c.beginPath(); c.arc(q.X,P.y0-7-q.i*step,q.neu?7:4.5,0,2*Math.PI); c.fill();
      if(q.neu){ c.strokeStyle=q.w?SEL[q.w.i][1]:'#fff'; c.lineWidth=q.w?3:1.5; c.stroke(); if(q.w) P.label(SEL[q.w.i][0],q.X,P.y0-20-q.i*step,{col:SEL[q.w.i][1],size:14}); } c.globalAlpha=1; });
  }

  /* ---------- alles zeichnen ---------- */
  const NAMEN=['','Test','Fehler 1. Art','Fehler 2. Art','Power'];
  function paint(){
    $('gNv').textContent=S.n; $('gAv').textContent=pct(S.alpha,1); $('gSigv').textContent=de(S.sig,1); $('gMuAv').textContent=de(S.muA,1);
    $('gWB').hidden=$('gSideA').hidden=S.step<3; $('gShowA').checked=S.hA; $('gTafel').hidden=S.step<2; $('gKP').hidden=S.step<4;
    $$('#gSteps button').forEach(x=>x.classList.toggle('sel',+x.dataset.v===S.step));
    $('gPlay').textContent = lauf ? '❚❚ Anhalten' : !gespielt ? '▶ Abspielen' : S.step===3&&!S.hA ? '▶ Weiter: Auflösung' : S.step<4 ? `▶ Weiter: ${NAMEN[S.step+1]}` : '▶ Von vorn';
    $$('#gAx button').forEach(x=>x.classList.toggle('sel',x.dataset.v===S.ax)); $('gAxStd').disabled=S.zf===1;
    $('gAxX').disabled=S.t; $('gAxX').title=S.t?'Beim t-Test hängt die Grenze in kWh von s ab und ist in jeder Stichprobe anders':'';
    $('gH1').innerHTML=`<b>${tex('H_0')} stimmt:</b> ${tex(`\\mu=\\mu_0=${texNum(M0,0)}\\text{ kWh}`)} <span class="leise">je 100 km, Herstellerangabe stimmt</span>`;
    gesamt(QA,'A'); welt(PA,'A');
    if(S.step>2){
      $('gH2').innerHTML=`<b>${tex('H_0')} stimmt nicht:</b> ${tex(`\\mu${S.type==='left'?'<':S.type==='right'?'>':'\\ne'}\\mu_0`)} <span class="leise">Auto verbraucht ${S.muA<M0?'weniger':'mehr'} als angegeben</span>`;
      gesamt(QB,'B'); welt(PB,'B');
    }
    if(S.step>1) tafel();
    const gw=auswahl().length>0; $('gProben').hidden=!gw; $('gRegel').hidden=gw&&S.step>2;
    regel(); if(gw) proben();
    if(S.step>3) kurve();
  }

  /* Entscheidungstafel; die Spalte H_A bleibt bis Schritt 3 offen */
  function tafel(){
    const b=S.step>2?1-power():0, anz=(sc,r)=>S[sc].filter(v=>rej(zOf(sc,v))===r).length, sim=(sc,r)=>{ const N=S[sc].length, k=anz(sc,r); return N?`${N<100?`${k} von ${N}`:'simuliert'}: ${pct(k/N)}`:'&nbsp;'; };
    const zelle=(k,name,wort,f,w,sc,r)=>sc==='B'&&S.step<3?'<td class="offen">?</td>':`<td class="z-${k}${S.hi===k?' an':''}" data-k="${k}"><b>${name}</b><span class="wort">${wort}</span><span class="wert">${tex(f)}${sc==='B'&&!S.hA?'':` = ${pct(w,1)}`}</span><span class="sim">${sim(sc,r)}</span></td>`;
    $('gTafel').innerHTML=`<table class="tafel"><tr><th></th><th>${tex('H_0')} stimmt</th><th>${tex('H_0')} stimmt nicht</th></tr>
      <tr><th>${tex('H_0')}<br>ablehnen</th>${zelle('alpha','Fehler 1. Art','falscher Alarm','\\alpha',S.alpha,'A',true)}${zelle('power','richtig',(S.step>3?'Power: ':'')+'Abweichung erkannt','1-\\beta',1-b,'B',true)}</tr>
      <tr><th>${tex('H_0')} nicht<br>ablehnen</th>${zelle('ok','richtig','kein Alarm','1-\\alpha',1-S.alpha,'A',false)}${zelle('beta','Fehler 2. Art','Abweichung übersehen','\\beta',b,'B',false)}</tr></table>`;
  }

  /* Entscheidungsregel und letzter Test */
  function regel(){
    const g0=G(), q=S.t?`t_{n-1;\\,${sym()}}`:`z_{${sym()}}`, kr=texNum(zk(),4), g=v=>texNum(M0+v*se(),2), zei=S.type==='left'?'<':'>';
    const bed=S.type==='two'?`|${g0}|>${q}=${kr}`:S.type==='left'?`${g0}<-${q}=-${kr}`:`${g0}>${q}=${kr}`;
    const ml=S.type==='two'?`${tex('\\bar{x}<'+g(-zk()))} oder ${tex('\\bar{x}>'+g(zk())+'\\text{ kWh}')}`:tex(`\\bar{x}${zei}${g(S.type==='left'?-zk():zk())}\\text{ kWh}`);
    const sc=S.last; let letzter='<span class="leise">Noch kein Test. Mit 1× eine Stichprobe ziehen.</span>';
    if(sc&&(sc==='A'||S.step>2)){ const pr=probe(sc), z=zOf(sc,S[sc][S[sc].length-1]), k=art(sc,z), urteil={alpha:'Fehler 1. Art',beta:'Fehler 2. Art',ok:'richtig',power:'richtig'}[k];
      letzter=`${tex(`\\bar{x}=${texNum((sc==='A'?M0:S.muA)+pr.m*S.sig,2)}${S.t?'':'\\text{ kWh}'}`)}, ${S.t?tex(`s=${texNum(pr.s*S.sig,2)}`)+', ':''}${tex(`${g0}=${texNum(z,2)}`)}<br>${tex('H_0')} ${rej(z)?'ablehnen':'nicht ablehnen'}${S.step>1?`: <b style="color:${COL[k]}">${urteil}</b>`:''}`; }
    $('gRegel').innerHTML=`<div class="g-titel">Teststatistik ${tex(`${g0}=\\frac{\\bar{x}-\\mu_0}{${S.t?'s':'\\sigma'}/\\sqrt{n}}`,1)}</div>
      <div class="g-bed" title="Tabelle anzeigen">${tex('H_0')} ablehnen, wenn ${tex(bed)}</div><div class="g-ml">${S.t?`${tex('s')} kommt aus der Stichprobe`:`das heißt ${ml}`}</div>
      ${auswahl().length?'':`<div class="g-letzter"><span class="g-klein">Letzter Test</span>${letzter}</div>`}`;
  }

  /* Die ausgewählten Stichproben als Tabelle: oben Kennzahlen und Entscheidung, darunter die einzelnen Fahrten */
  function proben(){
    const sp=[0,1].map(i=>{ const q=auswahl().find(q=>q.i===i); if(!q) return null; const v=S[q.sc][q.nr], mu=q.sc==='A'?M0:S.muA, z=zOf(q.sc,v); return { q, x:[...v[2]].map(e=>mu+S.sig*e), m:mu+S.sig*v[3], s:S.sig*v[1], z, k:art(q.sc,z) }; });
    const reihe=(kopf,f,kl='')=>`<tr class="${kl}"><th>${kopf}</th>${sp.map(p=>`<td>${p?f(p):''}</td>`).join('')}</tr>`;
    const urteil={alpha:'Fehler 1. Art',beta:'Fehler 2. Art',ok:'richtig',power:'richtig'}, oben=$('gProben').querySelector('.g-scroll')?.scrollTop||0;
    $('gProben').innerHTML=`<div class="g-scroll"><table class="proben"><thead><tr><th>in kWh</th>${sp.map((p,i)=>`<th style="color:${SEL[i][1]}">${p?`Stichprobe ${SEL[i][0]} <button type="button" data-i="${i}" aria-label="Stichprobe ${SEL[i][0]} entfernen">×</button>`:'<span class="leise">zweite anklicken</span>'}</th>`).join('')}</tr></thead><tbody>
      ${reihe(tex('\\bar{x}'),p=>`<b>${zahl(p.m)}</b>`)}${S.t?reihe(tex('s'),p=>zahl(p.s)):''}${reihe(tex(G()),p=>`<b>${zahl(p.z)}</b>`)}
      ${reihe(tex('H_0'),p=>`${rej(p.z)?'ablehnen':'nicht ablehnen'}${S.step>1?`<br><b style="color:${COL[p.k]}">${urteil[p.k]}</b>`:''}`,'urteil')}
      ${range(1,S.n,1).map(j=>reihe('Fahrt '+j,p=>zahl(p.x[j-1]))).join('')}</tbody></table></div>`;
    $('gProben').querySelector('.g-scroll').scrollTop=oben;
    $('gProben').querySelectorAll('button').forEach(b=>b.onclick=()=>{ S.sel.splice(+b.dataset.i,1); draw(); });
  }

  /* Power in Abhängigkeit von n */
  function kurve(){
    const w=power(), P=alleP();
    $('gHP').innerHTML=`<b>Power</b> bei ${tex('n='+S.n)}: <b style="color:${COL.power}">${pct(w,1)}</b>`;
    PC.begin([0,100],[0,1.06],{l:40,r:12,t:6,b:34}).frame({yticks:[],xticks:[0,20,40,60,80,100],xlabel:'\\m{n}'});
    [0,.5,1].forEach(y=>PC.text(pct(y,0),PC.x0-5,PC.Y(y)+4,{size:11.5,col:C.muted,align:'right'}));
    const c=PC.c; PC.clip(); c.beginPath(); P.forEach((y,i)=>i?c.lineTo(PC.X(i+2),PC.Y(y)):c.moveTo(PC.X(2),PC.Y(y))); c.strokeStyle=COL.power; c.lineWidth=2.2; c.stroke(); PC.unclip();
    c.setLineDash([3,3]); c.strokeStyle=C.muted; c.lineWidth=1; c.beginPath(); c.moveTo(PC.X(S.n),PC.y0); c.lineTo(PC.X(S.n),PC.Y(w)); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(PC.X(S.n),PC.Y(w),6,0,2*Math.PI); c.fillStyle=COL.power; c.fill(); c.strokeStyle='#fff'; c.lineWidth=1.5; c.stroke();
  }

  /* ---------- z- bzw. t-Tabelle an den Grenzen (wie im Reiter Konfidenzintervall) ---------- */
  function tabelle(){
    const el=$('gTab'); if(!S.tab){ el.hidden=true; S.fest=false; return; }
    const t=S.t?tTabelle(p(),sym(),S.n-1):zTabelle(p(),sym());
    el.innerHTML=`<div class="tab-kopf"><b>${t.titel}</b><span>${t.weg}</span><button type="button" aria-label="Tabelle schließen">×</button></div><table>${t.html}</table>`
      +(S.tab<0?'<div class="tab-fuss">Linke Grenze: derselbe Wert mit Minus, weil die Kurve symmetrisch ist.</div>':'');
    el.classList.toggle('fest',S.fest); el.hidden=false;
    el.querySelector('button').onclick=()=>{ S.tab=0; tabelle(); };
    const r=PA.cv.getBoundingClientRect(), o=el.offsetParent.getBoundingClientRect(), x=r.left-o.left+PA.X(U(S.tab*zk()));
    el.style.left=Math.max(0,Math.min(el.offsetParent.offsetWidth-el.offsetWidth,x-el.offsetWidth/2))+'px'; el.style.top=r.top-o.top+PA.h+2+'px';
  }
  const schwebe=s=>{ if(!S.fest&&s!==S.tab){ S.tab=s; tabelle(); } };
  [[PA,'A'],[PB,'B']].forEach(([P,sc])=>{
    const nah=ev=>{ const r=P.cv.getBoundingClientRect(), x=ev.clientX-r.left, unten=ev.clientY-r.top>P.y0+16; return ((flaeche[sc]||[]).find(g=>unten?Math.abs(g[2]-x)<g[3]/2+6:Math.abs(g[0]-x)<12)||[0,0])[1]; };
    // Stichprobe unter der Maus: ein Punkt, im Histogramm eine zufällige aus dem Balken
    const treffer=ev=>{ const r=P.cv.getBoundingClientRect(), x=ev.clientX-r.left, y=ev.clientY-r.top; let best=null, d=1e9;
      if(orte[sc]){ orte[sc].forEach(q=>{ const e=Math.hypot(q.X-x,q.Y-y); if(e<d){ d=e; best=q.nr; } }); return d<10?best:null; }
      if(y<P.y1+45||y>P.y0||nah(ev)) return null;
      const u=P.xlim[0]+(x-P.x0)/(P.x1-P.x0)*(P.xlim[1]-P.xlim[0]), b=klassen[sc].nr(S.ax==='z'?u:(u-M0)/se());
      const drin=[]; S[sc].forEach((v,i)=>{ if(klassen[sc].nr(zOf(sc,v))===b) drin.push(i); }); bin=b;
      return drin.length?drin[Math.floor(Math.random()*drin.length)]:null; };
    let bin=null; const maus=b=>{ if((unterMaus?.sc===sc?unterMaus.b:null)!==b){ unterMaus=b===null?null:{sc,b}; draw(); } };
    P.cv.onmousemove=ev=>{ const i=treffer(ev), s=i===null?nah(ev):0; P.cv.style.cursor=i!==null?'pointer':s?'help':''; schwebe(s); maus(i!==null&&!orte[sc]?bin:null); };
    P.cv.onmouseleave=()=>{ schwebe(0); maus(null); };
    P.cv.onclick=ev=>{ const i=treffer(ev); if(i!==null){ if(lauf) halt(); const da=S.sel.findIndex(q=>q.sc===sc&&q.nr===i);
      if(da>=0) S.sel.splice(da,1); else { S.sel=auswahl().map(({sc,nr})=>({sc,nr})); S.sel[Math.min(1,S.sel.length)]={sc,nr:i}; }   // dritter Klick ersetzt b, nochmal anklicken entfernt
      S.tab=0; draw(); return; }
      const s=nah(ev), zu=!s||(S.fest&&S.tab===s); S.fest=!zu; S.tab=zu?0:s; tabelle(); };
  });
  $('gRegel').onmouseover=ev=>schwebe(ev.target.closest('.g-bed')?(S.type==='left'?-1:1):0); $('gRegel').onmouseleave=()=>schwebe(0);
  addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&S.tab){ S.tab=0; tabelle(); } });

  /* Maus über ein Feld der Tafel hebt die Fläche in den Plots hervor */
  $('gTafel').onmouseover=ev=>{ const k=ev.target.closest('td')?.dataset.k||null; if(k!==S.hi){ S.hi=k; draw(); } };
  $('gTafel').onmouseleave=()=>{ if(S.hi){ S.hi=null; draw(); } };

  /* ---------- Ziehen und Abspielen ---------- */
  function ziehe(sc,k){ for(let i=0;i<k;i++){ const x=Array.from({length:S.n},randn), m=x.reduce((a,b)=>a+b)/S.n, s=Math.sqrt(x.reduce((a,b)=>a+(b-m)**2,0)/(S.n-1)); S[sc].push([m*Math.sqrt(S.n),s,Float32Array.from(x),m]); }
    if(S[sc].length>10000) S[sc]=S[sc].slice(-10000); S.sel=[]; S.last=sc; draw(); }
  const leer=()=>{ S.A=[]; S.B=[]; S.sel=[]; S.last=null; draw(); };
  /* Der Abspiel-Knopf spielt genau einen Schritt und wartet dann, damit der Dozent dazu sprechen kann. [Welt, Anzahl, Pause in ms] */
  const nmal=(k,x)=>Array(k).fill(x);
  const FILM={ 1:nmal(8,['A',1,600]), 2:[...nmal(5,['A',10,300]),['A',500,500]], 3:[...nmal(8,['B',1,600]),...nmal(5,['B',10,300]),['B',500,500]], 4:[] };
  let lauf=null, gespielt=false;
  function halt(){ clearTimeout(lauf); lauf=null; }
  function spiele(){
    const f=FILM[S.step].slice(); gespielt=true;
    const weiter=()=>{ const b=f.shift(); if(!b){ halt(); draw(); return; } lauf=setTimeout(weiter,b[2]); ziehe(b[0],b[1]); };
    if(f.length) lauf=setTimeout(weiter,500); draw();
  }
  $('gPlay').onclick=()=>{ if(lauf){ halt(); draw(); return; }
    if(gespielt&&S.step===3&&!S.hA){ S.hA=true; draw(); return; }   // Auflösung: H_A-Kurve einblenden
    if(gespielt&&S.step===4){ S.step=1; S.hA=false; leer(); } else if(gespielt) S.step++;
    spiele(); };
  $$('#gSteps button').forEach(b=>b.onclick=()=>{ halt(); S.step=+b.dataset.v; if(S.step===4) S.hA=true; if(S.step<3) S.hA=false; S.hi=null; gespielt=S.step>1||S.A.length>0; draw(); });
  ['A','B'].forEach(sc=>[1,10,500].forEach(k=>$('g'+sc+k).onclick=()=>{ if(lauf) halt(); gespielt=true; ziehe(sc,k); }));
  $('gReset').onclick=()=>{ halt(); S.step=1; S.hA=false; gespielt=false; S.hi=null; leer(); };

  /* ---------- Bedienung ---------- */
  sw('gShowA',an=>{ S.hA=an; if(!an&&S.step===4) S.step=3; draw(); });   // Kurve unter H_A ein- und ausblenden
  function bereichA(){ const el=$('gMuA'); el.min=S.type==='right'?M0+NAH:M0-WEIT; el.max=S.type==='left'?M0-NAH:M0+WEIT; el.value=S.muA; }
  $$('#gType button').forEach(b=>b.onclick=()=>{ $$('#gType button').forEach(x=>x.classList.toggle('sel',x===b)); S.type=b.dataset.v;
    const d=Math.round(Math.abs(S.muA-M0)*10)/10; if(S.type==='left') S.muA=M0-d; if(S.type==='right') S.muA=M0+d; bereichA(); draw(); });
  $$('#gVar button').forEach(b=>b.onclick=()=>{ $$('#gVar button').forEach(x=>x.classList.toggle('sel',x===b)); S.t=b.dataset.v==='t'; if(S.t) S.ax='z'; draw(); });
  $('gMuA').oninput=e=>{ let v=+e.target.value; if(v===M0) v+=S.muA<M0?NAH:-NAH; S.muA=v; draw(); };   // μ_A = μ₀ überspringen: dann gäbe es keine Alternative
  $('gMuA').onchange=e=>{ e.target.value=S.muA; };
  $('gN').oninput=e=>{ S.n=+e.target.value; leer(); };
  $('gSig').oninput=e=>{ S.sig=+e.target.value; leer(); };
  rastRegler('gAlpha','gRast',[[1,7],...range(2,9,1).map(v=>[v,1]),[10,7],[20,2],[30,2],[40,2],[50,7],[60,2],[70,2],[80,2],[90,2],[100,7],[150,3],[200,3]],[1,10,50,100],50,v=>{ S.alpha=v/1000; draw(); });
  $$('#gAx button').forEach(b=>b.onclick=()=>{ S.ax=b.dataset.v; draw(); });
  $('gAxIn').onclick=()=>{ S.zf=Math.max(.25,S.zf/2); draw(); }; $('gAxOut').onclick=()=>{ S.zf=Math.min(4,S.zf*2); draw(); }; $('gAxStd').onclick=()=>{ S.zf=1; draw(); };
  bereichA();
  redraws.gauss=draw;
})();
