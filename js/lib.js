/* =====================================================================
   lib.js – Mathematik, Verteilungen, Zeichenhelfer, Reiter-Navigation
   ===================================================================== */

const C = { h0:'#26233f', ha:'#7c4f0e', crit:'#8f3324', alpha:'#c04f39', beta:'#1a5276', power:'#1d6a39',
  ok:'#7d9cab', err:'#b8391c', accent:'#7d9cab', muted:'#94a3b8', text:'#26233f', grid:'#e8eef4',
  exp:['#3a3760','#a06a38','#b34a33','#3f7f78','#8a5a86'] };
const FONT = '-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif';
const $ = id => document.getElementById(id);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const de = (x,d=2) => (Number.isFinite(x) ? x.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d}) : '–');
const pct = (x,d=1) => Number.isFinite(x) ? de(100*x,d)+' %' : '–';
const range = (a,b,s) => { const r=[]; for(let x=a;x<=b+1e-9;x+=s) r.push(x); return r; };
const lin = (a,b,n=400) => { const r=[]; for(let i=0;i<=n;i++) r.push(a+(b-a)*i/n); return r; };

/* ---------- Zufall & Verteilungen ---------- */
function randn(){ let u=0,v=0; while(!u)u=Math.random(); while(!v)v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
function rgamma(k){ const d=k-1/3, c=1/Math.sqrt(9*d);
  for(;;){ let x,v; do{ x=randn(); v=1+c*x; }while(v<=0); v=v*v*v; const u=Math.random();
    if(Math.log(u) < .5*x*x + d - d*v + d*Math.log(v)) return d*v; } }
function lgamma(z){ const p=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  if(z<0.5) return Math.log(Math.PI/Math.sin(Math.PI*z)) - lgamma(1-z);
  z-=1; let x=p[0]; for(let i=1;i<9;i++) x+=p[i]/(z+i); const t=z+7.5;
  return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x); }
const normPdf = (x,m=0,s=1) => Math.exp(-.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
function erf(x){ const s=Math.sign(x); x=Math.abs(x); const t=1/(1+0.3275911*x);
  return s*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x)); }
const normCdf = (x,m=0,s=1) => 0.5*(1+erf((x-m)/(s*Math.SQRT2)));
function normInv(p){
  const a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00],
        b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01],
        c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00],
        d=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00], pl=0.02425; let q,r;
  if(p<pl){ q=Math.sqrt(-2*Math.log(p)); return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  if(p>1-pl){ q=Math.sqrt(-2*Math.log(1-p)); return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1); }
  q=p-0.5; r=q*q; return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}
const tPdf = (t,v) => Math.exp(lgamma((v+1)/2)-lgamma(v/2))/Math.sqrt(v*Math.PI)*Math.pow(1+t*t/v,-(v+1)/2);
const chiPdf = (x,k) => x<=0?0:Math.exp((k/2-1)*Math.log(x)-x/2-k/2*Math.LN2-lgamma(k/2));
const chiSpitze = (k,bw) => k===1?(2*normCdf(Math.sqrt(bw))-1)/bw:chiPdf(Math.max(k-2,1e-9),k);   // k = 1: Die Dichte wächst bei 0 über alle Grenzen, also Höhe des ersten Balkens der Breite bw
function betacf(a,b,x){ let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap; if(Math.abs(d)<1e-30)d=1e-30; d=1/d; let h=d;
  for(let m=1;m<=200;m++){ const m2=2*m; let aa=m*(b-m)*x/((qam+m2)*(a+m2)); d=1+aa*d; if(Math.abs(d)<1e-30)d=1e-30; c=1+aa/c; if(Math.abs(c)<1e-30)c=1e-30; d=1/d; h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2)); d=1+aa*d; if(Math.abs(d)<1e-30)d=1e-30; c=1+aa/c; if(Math.abs(c)<1e-30)c=1e-30; d=1/d; const del=d*c; h*=del; if(Math.abs(del-1)<3e-12) break; } return h; }
function ibeta(x,a,b){ if(x<=0) return 0; if(x>=1) return 1; const bt=Math.exp(lgamma(a+b)-lgamma(a)-lgamma(b)+a*Math.log(x)+b*Math.log(1-x));
  return x<(a+1)/(a+b+2) ? bt*betacf(a,b,x)/a : 1-bt*betacf(b,a,1-x)/b; }
function tCdf(t,v){ const x=v/(v+t*t), p=0.5*ibeta(x,v/2,0.5); return t>0 ? 1-p : p; }
function tInv(p,v){ let lo=-1e5, hi=1e5; for(let i=0;i<100;i++){ const m=(lo+hi)/2; tCdf(m,v)<p ? lo=m : hi=m; } return (lo+hi)/2; }

/* Populationen für die Reiter „Standardnormalverteilung“ und „Konfidenzintervall“ */
const DISTS = {   // nk: Nachkommastellen aller Werte mit Einheit (ohne Angabe 2), unit: Einheit an Achsen und Reglern, xl: Achsentitel der Population, ul: ausführliche Einheit (nur wenn anders als unit), nv: normalverteilt, bsp: feste Beispiel-Stichprobe (Knopf im ersten Reiter)
  normal:{ name:'Verbrauch (normal)', nv:true, unit:'kWh', ul:'kWh je 100 km', xl:'Verbrauch x in kWh je 100 km', bsp:[14,17,13,15,16],
    params:[{k:'mu',l:'μ',min:10,max:20,step:0.5,v:15,u:'kWh'},{k:'sd',l:'σ',min:0.5,max:3,step:0.1,v:1.5,u:'kWh'}],
    mean:p=>p.mu, sd:p=>p.sd, skew:()=>0, sample:p=>p.mu+p.sd*randn(), pdf:(x,p)=>normPdf(x,p.mu,p.sd),
    xr:p=>[p.mu-4*p.sd, p.mu+4*p.sd], note:'Stromverbrauch eines E-Autos auf 100 km: mal etwas mehr, mal etwas weniger.' },
  fuell:{ name:'Füllmenge (normal)', nv:true, unit:'ml', xl:'Füllmenge x in ml',
    params:[{k:'mu',l:'μ',min:990,max:1010,step:1,v:1000,dec:0,u:'ml'},{k:'sd',l:'σ',min:1,max:10,step:0.5,v:4,u:'ml'}],
    mean:p=>p.mu, sd:p=>p.sd, skew:()=>0, sample:p=>p.mu+p.sd*randn(), pdf:(x,p)=>normPdf(x,p.mu,p.sd),
    xr:p=>[p.mu-4*p.sd, p.mu+4*p.sd], note:'Eine Maschine füllt 1-Liter-Flaschen ab, mal etwas mehr, mal etwas weniger.' },
  exp:{ name:'Hotline (exponential)', unit:'min', xl:'Wartezeit x in min',
    params:[{k:'m',l:'mittlere Wartezeit 1/λ',min:1,max:10,step:0.5,v:4,u:'min'}],
    mean:p=>p.m, sd:p=>p.m, skew:()=>2, sample:p=>-Math.log(1-Math.random())*p.m, pdf:(x,p)=>x<0?0:Math.exp(-x/p.m)/p.m,
    xr:p=>[-0.3*p.m, 6*p.m], note:'Zeit bis zum nächsten Anruf in einer Hotline: meist kurz, selten sehr lang. Hier ist σ = μ.' },
  unif:{ name:'Bahn (gleichverteilt)', unit:'min', xl:'Wartezeit x in min',
    params:[{k:'b',l:'Takt der Bahn',min:5,max:30,step:1,v:10,dec:0,u:'min'}],
    mean:p=>p.b/2, sd:p=>p.b/Math.sqrt(12), skew:()=>0, sample:p=>p.b*Math.random(), pdf:(x,p)=>(x>=0&&x<=p.b)?1/p.b:0,
    xr:p=>[-0.15*p.b, 1.15*p.b], note:'Man kommt zufällig zur Haltestelle: Jede Wartezeit von 0 bis zum vollen Takt ist gleich wahrscheinlich.' },
  bimod:{ name:'Geysir (zweigipflig)', unit:'min', xl:'Wartezeit x in min',   // Mitte 67, je Gipfel σ = 6
    params:[{k:'d',l:'Abstand der Gipfel',min:10,max:40,step:1,v:25,dec:0,u:'min'},{k:'w',l:'Anteil kurzer Wartezeiten',min:0.1,max:0.9,step:0.05,v:0.35,dec:2}],
    mean:p=>67+(1-2*p.w)*p.d/2, sd:p=>Math.sqrt(36+p.w*(1-p.w)*p.d*p.d),
    skew:p=>p.w*(1-p.w)*(2*p.w-1)*p.d**3/(36+p.w*(1-p.w)*p.d*p.d)**1.5,
    sample:p=>67+(Math.random()<p.w?-p.d/2:p.d/2)+6*randn(), pdf:(x,p)=>p.w*normPdf(x,67-p.d/2,6)+(1-p.w)*normPdf(x,67+p.d/2,6),
    xr:p=>[67-p.d/2-24, 67+p.d/2+24], note:'Minuten bis zum nächsten Ausbruch des Geysirs Old Faithful: entweder kurz (um 55) oder lang (um 80).' },
  logn:{ name:'Einkommen (lognormal)', unit:'€', nk:0, xl:'Einkommen x in €', params:[{k:'s',l:'Ungleichheit',min:0.3,max:1.2,step:0.1,v:0.8}],
    mean:p=>2500*Math.exp(p.s**2/2), sd:p=>2500*Math.exp(p.s**2/2)*Math.sqrt(Math.exp(p.s**2)-1), skew:p=>(Math.exp(p.s**2)+2)*Math.sqrt(Math.exp(p.s**2)-1),
    sample:p=>2500*Math.exp(p.s*randn()), pdf:(x,p)=>x<=0?0:normPdf(Math.log(x/2500),0,p.s)/x,
    xr:p=>{ const b=2500*Math.exp(2.6*p.s); return [-0.04*b, b]; }, note:'Monatseinkommen (ausgedachte Zahlen): viele mittlere, wenige sehr hohe. Die Hälfte verdient unter 2.500 €.' },
  batt:{ name:'Batterien (linksschief)', unit:'mAh', nk:0, xl:'Kapazität x in mAh', params:[],
    mean:()=>2350, sd:()=>Math.sqrt(1.5)*200, skew:()=>-2/Math.sqrt(1.5), sample:()=>2650-200*rgamma(1.5),
    pdf:x=>{ const y=(2650-x)/200; return y<=0?0:Math.exp(0.5*Math.log(y)-y-lgamma(1.5))/200; }, xr:()=>[1300,2750],
    note:'Kapazität einer AA-Batterie in mAh, μ = 2350, σ ≈ 245, deutlich linksschief.' },
};
function distControls(prefix, state, onChange){
  const sel=$(prefix+'Dist'), box=$(prefix+'Params');
  sel.innerHTML = Object.entries(DISTS).map(([k,d])=>`<option value="${k}">${d.name}</option>`).join('');
  sel.value=state.dist;
  function render(){
    const d=DISTS[state.dist];
    box.innerHTML = d.params.map(p=>`<label class="slab">${{'μ':tex('\\mu'),'σ':tex('\\sigma')}[p.l]||p.l} = <b id="${prefix}v_${p.k}">${de(state.p[p.k],p.dec??1)}</b>${p.u?' '+p.u:''}
      <input type="range" id="${prefix}r_${p.k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${state.p[p.k]}" autocomplete="off"></label>`).join('')
      + (d.note?`<div class="hint">${d.note}</div>`:'');
    d.params.forEach(p=>{ $(prefix+'r_'+p.k).oninput=e=>{ state.p[p.k]=+e.target.value;
      $(prefix+'v_'+p.k).textContent=de(state.p[p.k],p.dec??1); onChange(); }; });
  }
  sel.onchange=()=>{ state.dist=sel.value; state.p={}; DISTS[state.dist].params.forEach(p=>state.p[p.k]=p.v); render(); onChange(); };
  DISTS[state.dist].params.forEach(p=>{ if(state.p[p.k]===undefined) state.p[p.k]=p.v; });
  render();
}

/* ---------- Formelsatz im Canvas ----------
   \m{…} Variable in Formelschrift (kursiv), \mbar{…} dasselbe mit Querstrich; _{…} tiefgestellt, ^{…} hochgestellt, \bar{…} mit Querstrich (z. B. \bar{X}_{krit}) */
function rich(c, s, x, y, size, weight, col, align='left', measureOnly=false){
  const parts=[]; String(s).split(/(_\{[^}]*\}|\^\{[^}]*\}|\\m?bar\{[^}]*\}|\\m\{[^}]*\})/).forEach(p=>{ if(!p) return;
    if(p.startsWith('_{')) parts.push({t:p.slice(2,-1),k:'sub'}); else if(p.startsWith('^{')) parts.push({t:p.slice(2,-1),k:'sup'});
    else if(p.startsWith('\\bar{')) parts.push({t:p.slice(5,-1),k:'bar'}); else if(p.startsWith('\\mbar{')) parts.push({t:p.slice(6,-1),k:'bar',m:1}); else if(p.startsWith('\\m{')) parts.push({t:p.slice(3,-1),k:'',m:1}); else parts.push({t:p,k:''}); });
  const fs=k=>(k==='sub'||k==='sup')?size*0.72:size, font=(k,m)=>m?`italic ${weight} ${size*1.16}px KaTeX_Math,"STIX Two Text","Cambria Math","Times New Roman",serif`:`${weight} ${fs(k)}px ${FONT}`;
  let W=0; parts.forEach(p=>{ c.font=font(p.k,p.m); p.w=c.measureText(p.t).width; W+=p.w; });
  if(measureOnly) return W;
  let cx = align==='center'?x-W/2:align==='right'?x-W:x; c.textAlign='left'; c.fillStyle=col;
  parts.forEach(p=>{ c.font=font(p.k,p.m); c.fillText(p.t, cx, y+(p.k==='sub'?size*0.3:p.k==='sup'?-size*0.42:0));
    if(p.k==='bar'){ const yy=y-size*(/^[a-zμσ]/.test(p.t)?0.66:0.86); c.strokeStyle=col; c.lineWidth=Math.max(1,size/13); c.setLineDash([]);
      c.beginPath(); c.moveTo(cx+size*0.06,yy); c.lineTo(cx+p.w-size*0.02,yy); c.stroke(); }
    cx+=p.w; });
  return W;
}

/* ---------- Formelsatz in HTML: KaTeX (liegt lokal in katex/), LaTeX-Schreibweise ----------
   tex('\\bar{x}') liefert HTML; gross = abgesetzte Formel mit großen Brüchen. Feste Formeln stehen in index.html als data-tex="…". */
const texCache = new Map();
function tex(s, gross){
  const k=(gross?'G':'k')+s; let h=texCache.get(k);
  if(!h){ h=katex.renderToString((gross?'\\displaystyle ':'')+s,{throwOnError:false,strict:'ignore',output:'html'}); if(gross) h=`<span class="gross">${h}</span>`;
    if(texCache.size>2000) texCache.clear(); texCache.set(k,h); }
  return h;
}
const texNum = (x,d) => de(x,d).replace(/,/g,'{,}').replace(/\./g,'{.}').replace(/−/g,'-');   // deutsche Zahl in LaTeX, ohne Lücke nach dem Komma

/* ---------- Plot-Helfer (Canvas passt sich der Breite an) ---------- */
function niceStep(span, n=6){ const raw=span/n, p=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/p; return (f<1.5?1:f<3?2:f<7?5:10)*p; }
function ticks(a,b,n=6){ const s=niceStep(b-a,n), r=[]; for(let x=Math.ceil(a/s-1e-9)*s; x<=b+1e-9; x+=s) r.push(Math.abs(x)<s*1e-9?0:x); return r; }
const decs = s => Math.max(0, -Math.floor(Math.log10(s)+1e-9));

class Plot {
  constructor(canvas, h){ this.cv=canvas; this.h=h; }
  begin(xlim, ylim, m={}){
    const dpr=window.devicePixelRatio||1, w=this.cv.clientWidth||600;
    if(this.cv.width!==Math.round(w*dpr) || this.cv.height!==Math.round(this.h*dpr)){ this.cv.width=Math.round(w*dpr); this.cv.height=Math.round(this.h*dpr); }
    this.cv.style.height=this.h+'px';
    const c=this.c=this.cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,this.h);
    this.W=w; this.m=Object.assign({l:52,r:18,t:30,b:42},m);
    this.x0=this.m.l; this.x1=w-this.m.r; this.y0=this.h-this.m.b; this.y1=this.m.t;
    this.xlim=xlim; this.ylim=ylim; this.tgt=null; return this;
  }
  X(v){ return this.x0+(v-this.xlim[0])/(this.xlim[1]-this.xlim[0])*(this.x1-this.x0); }
  Y(v){ return this.y0-(v-this.ylim[0])/(this.ylim[1]-this.ylim[0])*(this.y0-this.y1); }
  frame(o={}){
    const c=this.c; c.fillStyle='#fff'; c.fillRect(this.x0,this.y1,this.x1-this.x0,this.y0-this.y1);
    const xt=o.xticks||ticks(...this.xlim, o.nx||Math.max(3,Math.min(8,Math.round((this.x1-this.x0)/60)))), yt=o.yticks===false?[]:(o.yticks||ticks(...this.ylim,4)), xd=o.xdec!==undefined?o.xdec:decs(xt.length>1?xt[1]-xt[0]:1);
    c.strokeStyle='rgba(148,163,184,.25)'; c.lineWidth=1; c.setLineDash([2,3]);
    xt.forEach(t=>{ c.beginPath(); c.moveTo(this.X(t),this.y1); c.lineTo(this.X(t),this.y0); c.stroke(); });
    yt.forEach(t=>{ c.beginPath(); c.moveTo(this.x0,this.Y(t)); c.lineTo(this.x1,this.Y(t)); c.stroke(); });
    c.setLineDash([]); c.strokeStyle=C.grid; c.strokeRect(this.x0,this.y1,this.x1-this.x0,this.y0-this.y1);
    c.font='11.5px '+FONT; c.fillStyle=C.muted; c.textAlign='center';
    xt.forEach(t=>c.fillText(o.xfmt?o.xfmt(t):de(t,xd), this.X(t), this.y0+15));
    c.textAlign='right'; const yd=decs(yt.length>1?yt[1]-yt[0]:1); yt.forEach(t=>c.fillText(de(t,yd), this.x0-6, this.Y(t)+4));
    if(o.xlabel) rich(c, o.xlabel, this.x1, this.y0+34, 13.5, 400, '#475569', 'right');
    if(o.ylabel){ c.save(); c.font='11px '+FONT; c.fillStyle=C.muted; c.translate(13,(this.y0+this.y1)/2); c.rotate(-Math.PI/2); c.textAlign='center'; c.fillText(o.ylabel,0,0); c.restore(); }
    if(o.title) rich(c, o.title, (this.x0+this.x1)/2, this.y1-11, 14, 600, C.text, 'center');
    return this;
  }
  clip(){ this.c.save(); this.c.beginPath(); this.c.rect(this.x0,this.y1,this.x1-this.x0,this.y0-this.y1); this.c.clip(); return this; }
  unclip(){ this.c.restore(); return this; }
  curve(f, col, lw=1.9, dash=null, n=500){ const c=this.c, xs=lin(...this.xlim,n); c.beginPath(); xs.forEach((x,i)=>{ const y=this.Y(f(x)); i?c.lineTo(this.X(x),y):c.moveTo(this.X(x),y); });
    c.strokeStyle=col; c.lineWidth=lw; c.setLineDash(dash||[]); c.stroke(); c.setLineDash([]); return this; }
  fill(f, a, b, col){ a=Math.max(a,this.xlim[0]); b=Math.min(b,this.xlim[1]); if(b<=a) return this; const c=this.c, xs=lin(a,b,200);
    c.beginPath(); c.moveTo(this.X(a),this.Y(0)); xs.forEach(x=>c.lineTo(this.X(x),this.Y(f(x)))); c.lineTo(this.X(b),this.Y(0)); c.closePath(); c.fillStyle=col; c.fill(); return this; }
  vline(x, col, lw=1.4, dash=[5,4], y0, y1){ const c=this.c; c.strokeStyle=col; c.lineWidth=lw; c.setLineDash(dash||[]); c.beginPath(); c.moveTo(this.X(x),y0??this.y1); c.lineTo(this.X(x),y1??this.y0); c.stroke(); c.setLineDash([]); return this; }
  text(s, x, y, o={}){ rich(this.c, s, x, y, o.size||12, o.w||400, o.col||C.text, o.align||'left'); return this; }
  label(s, x, y, o={}){ const c=this.c, sz=o.size||12, al=o.align||'center', w=rich(c,s,0,0,sz,o.w||600,null,'left',true), x0=al==='right'?x-w:al==='center'?x-w/2:x;
    c.fillStyle='rgba(255,255,255,.9)'; c.fillRect(x0-4,y-sz-2,w+8,sz+9); rich(c,s,x,y,sz,o.w||600,o.col||C.text,al); return this; }
  // Histogramm als Dichte; parts: Liste von {counts, col} (gestapelt)
  bars(edges, parts, N, alpha=0.75){ const c=this.c, bw=edges[1]-edges[0]; c.globalAlpha=alpha;
    for(let i=0;i<edges.length-1;i++){ let acc=0; parts.forEach(p=>{ const v=p.counts[i]; if(!v) return; const y0=this.Y(acc/(N*bw)), y1=this.Y((acc+v)/(N*bw));
      c.fillStyle=p.col; c.fillRect(this.X(edges[i])+0.5,y1,Math.max(1,this.X(edges[i+1])-this.X(edges[i])-1),y0-y1); acc+=v; }); }
    c.globalAlpha=1; return this; }
  // Histogramm aus Bausteinen (1 Stein = 1 Stichprobe); die Steine der neuen Werte liegen farbig obenauf
  // aus (optional): {col, alle, neu} = Farbe und Anzahlen je Klasse, die im Balken anders gefärbt obenauf liegen
  bricks(h, N, neu, col, colNeu, aus){ const c=this.c, step=this.Y(0)-this.Y(1/(N*h.bw)), nb=h.counts.map(()=>0), x=i=>this.X(h.edges[i]);
    neu.forEach(v=>{ const i=Math.floor((v-h.edges[0])/h.bw); if(i>=0&&i<nb.length) nb[i]++; });
    const alt=h.counts.map((v,i)=>aus?aus.alle[i]-aus.neu[i]:0);
    this.bars(h.edges,[{counts:h.counts.map((v,i)=>v-nb[i]-alt[i]),col},{counts:alt,col:aus?.col}],N,0.5);
    nb.forEach((k,i)=>{ if(!k) return; const y=this.Y(0)-(h.counts[i]-k)*step, hh=Math.max(k*step,5);   // mindestens 5 px, damit man einen einzelnen Stein immer sieht
      this.tgt=[(x(i)+x(i+1))/2, y-hh/2];   // Landepunkt für die Flug-Animation
      c.fillStyle=colNeu; c.fillRect(x(i)+0.5,y-hh,Math.max(1,x(i+1)-x(i)-1),hh);
      if(aus?.neu[i]){ c.fillStyle=aus.col; c.fillRect(x(i)+0.5,y-hh,Math.max(1,x(i+1)-x(i)-1),hh*aus.neu[i]/k); } });
    if(step>=4){ c.fillStyle='#fff'; h.counts.forEach((v,i)=>{ for(let k=1;k<v;k++) c.fillRect(x(i),this.Y(0)-k*step-0.5,x(i+1)-x(i),1); }); }
    return this; }
  // Bereich von a bis b hell hinterlegen
  zone(a, b){ a=Math.max(this.x0,this.X(a)); b=Math.min(this.x1,this.X(b)); if(b>a){ this.c.fillStyle='rgba(125,156,171,.17)'; this.c.fillRect(a,this.y1,b-a,this.y0-this.y1); } return this; }
  // Histogramm genau an den Grenzen a und b teilen: male(Farbe) wird links, dazwischen und rechts je einmal aufgerufen
  teile(a, b, drin, aus, male){ const c=this.c, k=x=>Math.max(this.x0,Math.min(this.x1,this.X(x)));
    [[this.x0,k(a),aus],[k(a),k(b),drin],[k(b),this.x1,aus]].forEach(([l,r,col])=>{ if(r<=l) return; c.save(); c.beginPath(); c.rect(l,this.y1,r-l,this.y0-this.y1); c.clip(); male(col); c.restore(); }); return this; }
  steps(edges, counts, N, col, lw=2){ const c=this.c, bw=edges[1]-edges[0]; c.beginPath(); c.moveTo(this.X(edges[0]),this.Y(0));
    counts.forEach((v,i)=>{ const y=this.Y(v/(N*bw)); c.lineTo(this.X(edges[i]),y); c.lineTo(this.X(edges[i+1]),y); }); c.lineTo(this.X(edges[edges.length-1]),this.Y(0));
    c.strokeStyle=col; c.lineWidth=lw; c.stroke(); return this; }
}
function histo(vals, a, b, nb){ const bw=(b-a)/nb, edges=range(0,nb,1).map(i=>a+i*bw), counts=new Array(nb).fill(0);
  vals.forEach(v=>{ const i=Math.floor((v-a)/bw); if(i>=0&&i<nb) counts[i]++; }); return {edges, counts, bw}; }
const mean = a => a.reduce((s,x)=>s+x,0)/a.length;
const sdev = a => { if(a.length<2) return NaN; const m=mean(a); return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1)); };

/* ---------- Bedienelemente ---------- */
function seg(id, onChange){ const btns=$$('#'+id+' button');
  btns.forEach(b=>b.addEventListener('click',()=>{ btns.forEach(x=>x.classList.toggle('sel',x===b)); onChange(b.dataset.v); }));
  const s=btns.find(b=>b.classList.contains('sel')); return s?s.dataset.v:null; }
function sw(id, onChange){ const el=$(id); el.addEventListener('change',()=>onChange(el.checked)); return el.checked; }

/* Regler, der bei typischen Werten einrastet. stufen: [[Wert in Promille, Anzahl Stellungen], …], rast: Werte mit Marke unter dem Regler */
const SIGMA1 = 682.689492137;   // Ein-Sigma-Bereich: P(−1 ≤ Z ≤ 1) = 68,27 %, also z_{1−α/2} = 1
/* Prozentzahl mit so vielen Nachkommastellen wie nötig (95 %, 99,9 %, 68,27 %) */
const proz = x => { const p=100*x, d=[0,1].find(d=>Math.abs(+p.toFixed(d)-p)<1e-6)??2; return de(p,d); };
const NIVEAU = [...range(500,660,20).map(v=>[v,1]),[SIGMA1,6],...range(700,880,20).map(v=>[v,1]),[900,7],[910,2],[920,2],[930,2],[940,2],[950,7],[960,2],[970,2],[980,2],[990,7],...range(991,998,1).map(v=>[v,1]),[999,7]];   // Stellungen für das Konfidenzniveau: 50 bis 99,9 %
function rastRegler(id, box, stufen, rast, start, onWert){
  const el=$(id), stell=stufen.flatMap(([v,k])=>Array(k).fill(v)), alle=stufen.map(x=>x[0]); let wert=start;
  const mitte=v=>Math.floor((stell.indexOf(v)+stell.lastIndexOf(v))/2), setze=v=>{ wert=v; el.value=mitte(v); onWert(v); };
  el.max=stell.length-1; el.value=mitte(start);
  el.oninput=()=>{ wert=stell[+el.value]; onWert(wert); };
  el.onchange=()=>setze(stell[+el.value]);   // beim Loslassen genau auf die Marke
  el.onkeydown=ev=>{ const r={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[ev.key]; if(!r) return; ev.preventDefault(); const v=alle[alle.indexOf(wert)+r]; if(v) setze(v); };   // Pfeiltasten: nächster Wert
  $(box).innerHTML=rast.map(v=>`<button type="button" data-v="${v}" style="left:calc(8px + (100% - 16px)*${(mitte(v)/(stell.length-1)).toFixed(4)})">${proz(v/1000)}</button>`).join('');
  $$('#'+box+' button').forEach(b=>b.onclick=()=>setze(+b.dataset.v));
}

/* Grenzen ±g in Plot P, wie im Gaußtest: rote Linien, unter der Achse −z_{1−α/2} = … und z_{1−α/2} = … (t mit n−1). Der Plot braucht unten 40 px. */
function grenzen(P, g, t){
  P.orte=[]; const gr=P.W<400?11:13.5, mi=P.X(0), rand=P.xlim[1], drin=g<=rand, txt=v=>`${v<0?'−':''}\\m{${t?'t':'z'}}_{${t?'n−1; ':''}1−α/2} = ${v<0?'−':''}${de(g,4)}`;
  [-1,1].forEach(v=>{ const s=drin?txt(v):v<0?'←  '+txt(v):txt(v)+'  →', w=rich(P.c,s,0,0,gr,600,null,'left',true);
    if(drin) P.vline(v*g,C.crit,1.8,[6,4]);
    const x=mi+v*Math.max(P.X(Math.min(g,rand))-mi,w/2+5);   // nach außen rücken, damit sich die beiden nicht überlappen
    const m=Math.max(w/2+2,Math.min(P.W-w/2-2,x)); P.orte.push({v,X:drin?P.X(v*g):null,a:m-w/2,b:m+w/2});
    P.text(s,m,P.y0+34,{col:C.crit,size:gr,w:600,align:'center'}); });
}
/* Welche Grenze liegt unter der Maus? −1 links, 1 rechts, 0 keine. Zählt an der Linie und auf der roten Beschriftung. */
const grenzeBei=(P,x,y,nah=12)=>((P.orte||[]).find(o=>y>P.y0+16?x>=o.a-6&&x<=o.b+6:o.X!==null&&Math.abs(o.X-x)<nah)||{v:0}).v;

/* Ausschnitt der z-Tabelle: im Inneren die Wahrscheinlichkeit p suchen, am Rand z ablesen. sym: LaTeX-Name von p, z. B. 1-\alpha/2 */
const tabZelle=(v,an,quer,kopf)=>`<${kopf?'th':'td'} class="${an&&quer?'treffer':an||quer?'band':''}">${v}</${kopf?'th':'td'}>`;
function zTabelle(p, sym){
  const x=normInv(p), z=Math.round(x*100), zeile=Math.floor(z/10), sp=z%10, von=Math.max(0,zeile-2), pT=texNum(p,Math.max(2,String(+p.toFixed(4)).length-2));
  const kopf=range(0,9,1).map(j=>tabZelle(de(j/100,2),j===sp,false,true)).join('');
  const body=range(von,von+4,1).map(i=>`<tr>${tabZelle(de(i/10,1),i===zeile,false,true)}${range(0,9,1).map(j=>tabZelle(de(normCdf((i*10+j)/100),4),i===zeile,j===sp)).join('')}</tr>`).join('');
  return { titel:'z-Tabelle', weg:`Innen ${tex(sym+'='+pT)} suchen, am Rand ablesen: ${tex(`${texNum(zeile/10,1)}+${texNum(sp/100,2)}=${texNum(z/100,2)}`)}${Math.abs(z/100-x)>=.00005?` (genauer ${tex(texNum(x,4))})`:''}`,
    html:`<tr><th>z</th>${kopf}</tr>${body}` };
}

/* Ausschnitt der t-Tabelle: Zeile = Freiheitsgrade fg, Spalte = Wahrscheinlichkeit p */
function tTabelle(p0, sym, fg){
  const krit=v=>de(v,4).replace('-','−'), p=+p0.toFixed(5), von=Math.max(1,fg-3), ps=[...new Set([.9,.95,.975,.99,.995,.9995,p])].sort((a,b)=>a-b);
  const st=x=>Math.max(2,String(x).length-2), reihe=(name,an,wert)=>`<tr>${tabZelle(name,an,false,true)}${ps.map(x=>tabZelle(krit(wert(x)),an,x===p)).join('')}</tr>`;
  return { titel:'t-Tabelle', weg:`Zeile ${tex('n-1='+fg)}, Spalte ${tex(sym+'='+texNum(p,st(p)))}: ${tex(texNum(tInv(p,fg),4))}`,
    html:`<tr><th>${tex('n-1')}</th>${ps.map(x=>tabZelle(de(x,st(x)),x===p,false,true)).join('')}</tr>`
      +range(von,von+5,1).map(i=>reihe(i,i===fg,x=>tInv(x,i))).join('')
      +`<tr class="punkte"><th>⋮</th>${ps.map(x=>`<td class="${x===p?'band':''}">⋮</td>`).join('')}</tr>`+reihe('∞',false,x=>normInv(x)) };
}

/* Nichtzentrale t-Verteilung von (Z+d)/r mit r = s/σ: so streut t, wenn H_A stimmt. Numerisch über r gemittelt. */
function nctGitter(v){ const b=6/Math.sqrt(2*v), lo=Math.max(0,1-b), hi=1+b, N=600, g=[]; let sum=0;
  for(let i=0;i<N;i++){ const u=(i+.5)/N, r=lo+(hi-lo)*u*u, w=Math.exp((v-1)*Math.log(r)-v*(r*r-1)/2)*u; g.push([r,w]); sum+=w; }
  g.forEach(q=>{ q[1]/=sum; }); return g; }
const nctCdf=(t,g,d)=>g.reduce((s,[r,w])=>s+w*normCdf(t*r-d),0);
const nctPdf=(t,g,d)=>g.reduce((s,[r,w])=>s+w*r*normPdf(t*r-d),0);

/* ---------- Reiter ---------- */
const redraws = {};
$$('[data-tex]').forEach(e=>e.innerHTML=tex(e.dataset.tex, e.hasAttribute('data-gross')));
function initTabs(){
  const tabs=$$('.tab'), panes=$$('.pane');
  function show(){ const id=location.hash.slice(1)||panes[0].id; const p=panes.find(x=>x.id===id)||panes[0];
    panes.forEach(x=>x.classList.toggle('active',x===p)); tabs.forEach(t=>t.classList.toggle('active',t.getAttribute('href')==='#'+p.id));
    if(redraws[p.id]) redraws[p.id](); }
  addEventListener('hashchange',show); show();
  let t; const neu=()=>{ clearTimeout(t); t=setTimeout(()=>{ const p=panes.find(x=>x.classList.contains('active')); if(p&&redraws[p.id]) redraws[p.id](); },80); };
  addEventListener('resize',neu);
  // zusätzlich auf die tatsächliche Breite achten, sonst bleiben Plots nach einer Größenänderung manchmal verzerrt stehen
  if(window.ResizeObserver){ const b=new Map(), ro=new ResizeObserver(es=>es.forEach(e=>{ const w=Math.round(e.contentRect.width); if(w&&b.get(e.target)!==w){ b.set(e.target,w); neu(); } })); panes.forEach(x=>ro.observe(x.querySelector('.main'))); }
}
document.addEventListener('DOMContentLoaded', initTabs);
