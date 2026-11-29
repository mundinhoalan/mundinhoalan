/* colagem viva do retrato (v43) · de tempos em tempos a foto do sobre ganha um "momento" de colagem em stop motion
   Todos os rabiscos e pinceladas (`energia` e `pincel`) usam as texturas reais de pincel/giz do site (`RABISCOS` e
   `RAB_EXTRA`, originadas dos PNGs em `1-originais/site/rabiscos/`), tingidas num único buffer enxuto reutilizável
   (zero arquivos extras na rede, zero traços vetoriais crus). */
(function(){
  const fig=document.querySelector('#reader .retrato'), D=window.__retratoHolo&&window.__retratoHolo.colagem;
  if(!fig||!D||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const AJUSTE={pausa:[7000,13000], quadros:[34,46], primeiro:2600};
  const QPS=12, PAPEL='#F3F0EA', TINTA='#1F1712', ACIDA='#E6318A';
  const VIVAS=['#FFD21A','#3CF06A','#5CE1FF','#2F5BFF','#FF6B1A','#7A3CFF','#FF2E4D'];
  const PALETAS=[['#FFD21A','meiotom','marmore','fantasma'],['#3CF06A',TINTA,'meiotom-acida',PAPEL],
    [PAPEL,'meiotom','#2F5BFF','fantasma'],['#5CE1FF','meiotom','#FF6B1A','papel'],[ACIDA,PAPEL,'meiotom','#FFD21A']];
  const PALAVRAS=['DESOBVIAR','OI','ALAN GOES','MUNDINHO','DESOBVIA'];
  const A=D.ancoras, N=x=>x/1e4, pares=a=>{ const o=[]; for(let i=0;i<a.length;i+=2) o.push([N(a[i]),N(a[i+1])]); return o; };
  const PUP=pares(A.pupilas||[]), BOCA=pares(A.boca||[]), MARCOS=pares((A.contorno||[]).concat(A.boca||[],A.nariz||[],A.olho_esq||[],A.olho_dir||[]));
  const ROSTO=(A.rosto||[]).map(N), PESSOA=(A.pessoa||[]).map(N), PEITO=(A.peito||[]).map(N);
  const sorteio=(a,b)=>a+Math.random()*(b-a), pega=a=>a[Math.floor(Math.random()*a.length)];
  const conf=a=>a&&a[4]!=null?' '+(a[4]/100).toFixed(2):'';

  let recorte=null, cvA=null, cvF=null, gA=null, gF=null, aux=null, gX=null, tint=null, gT=null, k=1, cx={ox:0,oy:0,dw:1,dh:1,w:1,h:1};
  const R3=()=>window.__retrato3d;
  const off=d=>{ const r=R3(); return r?r.desl(d):[0,0]; };
  const prof=(u,v)=>{ const r=R3(); return r&&r.prof?r.prof(u,v):.5; };
  const P=(u,v,d)=>{ const o=off(d==null?prof(u,v):d); return [cx.ox+u*cx.dw+o[0], cx.oy+v*cx.dh+o[1]]; };
  function medir(){
    const w=fig.clientWidth, h=fig.clientHeight*1.18, iw=recorte.naturalWidth||1200, ih=recorte.naturalHeight||1600, e=Math.max(w/iw,h/ih);
    cx={ox:(w-iw*e)*.5, oy:(h-ih*e)*.4, dw:iw*e, dh:ih*e, w, h};
    const k0=k; k=Math.min(devicePixelRatio||1,2,Math.sqrt(1e6/(w*h)));
    const W=Math.round(w*k), H=Math.round(h*k);
    [cvA,cvF,aux].forEach(c=>{ if(c.width!==W||c.height!==H){ c.width=W; c.height=H; } });
    if(k!==k0){ const f=texturas.fantasma; texturas={}; if(f) texturas.fantasma=f; }
  }

  // carrega e estampa a textura real dos rabiscos do site (PNG/AVIF já em cache do documento, 0 bytes extras)
  function imgRabisco(r){
    if(!r||!r.u) return null;
    if(!r.__im){ const im=new Image(); im.decoding='async'; im.src=r.u; r.__im=im; }
    return r.__im.complete&&r.__im.naturalWidth?r.__im:null;
  }
  function estampaRabisco(g, r, cor, larg, prog, espMin){
    const im=imgRabisco(r); if(!im) return;
    const w=Math.max(12,larg), h=Math.max(espMin||6, w*(r.a||.2));
    const tw=Math.min(260,Math.max(24,Math.ceil(w*k))), th=Math.min(220,Math.max(8,Math.ceil(h*k)));
    if(!tint){ tint=document.createElement('canvas'); gT=tint.getContext('2d'); }
    if(tint.width<tw||tint.height<th){ tint.width=Math.max(tint.width,tw); tint.height=Math.max(tint.height,th); }
    gT.globalCompositeOperation='source-over';
    gT.clearRect(0,0,tw+2,th+2);
    const pw=Math.max(2,Math.ceil(tw*Math.max(0,Math.min(1,prog))));
    gT.save();
    if(prog<1){ gT.beginPath(); gT.rect(0,0,pw,th); gT.clip(); }
    gT.drawImage(im,0,0,tw,th);
    gT.globalCompositeOperation='source-in';
    gT.fillStyle=cor;
    gT.fillRect(0,0,pw,th);
    gT.restore();
    g.drawImage(tint,0,0,tw,th,0,-h*.5,w,h);
  }

  let texturas={};
  function textura(nome){
    if(texturas[nome]) return texturas[nome];
    const c=document.createElement('canvas'), g=c.getContext('2d'); let t;
    if(nome.startsWith('meiotom')){
      const s=Math.round(8*k); c.width=c.height=s; g.fillStyle=PAPEL; g.fillRect(0,0,s,s);
      g.fillStyle=nome==='meiotom-acida'?ACIDA:TINTA; g.beginPath(); g.arc(s/2,s/2,s*.33,0,7); g.fill();
      t=gA.createPattern(c,'repeat'); t.setTransform(new DOMMatrix().rotate(18).scale(1/k));
    } else if(nome==='marmore'||nome==='papel'){
      const s=Math.round(150*k); c.width=c.height=s; const im=g.createImageData(s,s), p=im.data;
      const ru=(x,y)=>{ const i=Math.floor(x), j=Math.floor(y), fx=x-i, fy=y-j, h=(a,b)=>{ const q=Math.sin(a*127.1+b*311.7)*43758.5453; return q-Math.floor(q); };
        const ux=fx*fx*(3-2*fx), uy=fy*fy*(3-2*fy); return h(i,j)*(1-ux)*(1-uy)+h(i+1,j)*ux*(1-uy)+h(i,j+1)*(1-ux)*uy+h(i+1,j+1)*ux*uy; };
      for(let y=0;y<s;y++) for(let x=0;x<s;x++){ const o=(y*s+x)*4, u=x/s*6, v=y/s*6;
        if(nome==='marmore'){
          const n=ru(u,v)*2+ru(u*2.1,v*2.1); const veio=Math.abs(Math.sin(u*1.4+v*.6+n*2.6)); const b=veio<.22?1:veio<.3?.5:0;
          p[o]=255; p[o+1]=107+(240-107)*b; p[o+2]=26+(234-26)*b; }
        else { const g2=236+ru(u*9,v*9)*12-(Math.random()<.04?18:0); p[o]=g2+7; p[o+1]=g2+4; p[o+2]=g2-2; }
        p[o+3]=255; }
      g.putImageData(im,0,0); t=gA.createPattern(c,'repeat'); t.setTransform(new DOMMatrix().scale(1/k));
    } else if(nome==='fantasma'){
      const w=360, h=Math.round(360*(recorte.naturalHeight||1600)/(recorte.naturalWidth||1200)); c.width=w; c.height=h; g.drawImage(recorte,0,0,w,h);
      const im=g.getImageData(0,0,w,h), p=im.data, c0=[31,23,18], c1=[214,206,92];
      for(let i=0;i<p.length;i+=4){ const l=(p[i]*.3+p[i+1]*.59+p[i+2]*.11)/255, q=Math.min(1,l*1.5); for(let j=0;j<3;j++) p[i+j]=c0[j]+(c1[j]-c0[j])*q; }
      g.putImageData(im,0,0); t=c;
    }
    return texturas[nome]=t;
  }

  const caches={};
  function poli(g, faixa, var_){
    const v=D.faixas[faixa].v[var_], ch=caches[faixa+'.'+var_]||(caches[faixa+'.'+var_]=(()=>{ const ds=[]; for(let i=0;i<v.length;i+=2) ds.push(prof(N(v[i]),N(v[i+1]))); return ds; })());
    g.beginPath(); for(let i=0,j=0;i<v.length;i+=2,j++){ const q=P(N(v[i]),N(v[i+1]),ch[j]); if(!i) g.moveTo(q[0],q[1]); else g.lineTo(q[0],q[1]); } g.closePath();
  }
  function rasgo(w,h,dente){
    const pts=[], lado=(x0,y0,x1,y1)=>{ const n=Math.max(2,Math.round(Math.hypot(x1-x0,y1-y0)/dente)); for(let i=0;i<n;i++){ const t=i/n; pts.push([x0+(x1-x0)*t+(Math.random()-.5)*dente*.6, y0+(y1-y0)*t+(Math.random()-.5)*dente*.6]); } };
    lado(-w/2,-h/2,w/2,-h/2); lado(w/2,-h/2,w/2,h/2); lado(w/2,h/2,-w/2,h/2); lado(-w/2,h/2,-w/2,-h/2); return pts; }
  const caminho=(g,pts,esc)=>{ g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x*esc,y*esc):g.moveTo(x*esc,y*esc)); g.closePath(); };
  const ferve=(f,a)=>(((f>>1)*7919)%13/13-.5)*a;
  function fita(g,x,y,w,ang){ g.save(); g.translate(x,y); g.rotate(ang); g.fillStyle='rgba(243,240,234,.82)'; g.fillRect(-w/2,-w*.16,w,w*.32); g.restore(); }
  function etiqueta(g,txt,x,y){ g.font='600 10px "General Sans", Arial, sans-serif'; const w=g.measureText(txt).width+8;
    g.fillStyle=ACIDA; g.fillRect(x,y-12,w,13); g.fillStyle=TINTA; g.fillText(txt,x+4,y-2.5); }
  const fonteDisplay=(g,px)=>{ g.font=`900 ${px}px "ArchivoCond", Archivo, "Arial Narrow", Arial, sans-serif`; try{ g.fontStretch='condensed'; }catch(e){} };

  function fazMomento(forca){
    const n=Math.round(sorteio(...AJUSTE.quadros)), pal=pega(PALETAS), nf=Math.random()<.35?3:4, pecas=[];
    for(let i=nf-1;i>=0;i--){ const est=pal[i];
      pecas.push({cam:'A', ini:i, fim:n-1-i, d:(g,f)=>{
        poli(g,i,(f>>1)%3);
        if(est==='fantasma'){ g.save(); g.clip(); const t=textura('fantasma'), cxr=ROSTO.length?ROSTO[0]+ROSTO[2]/2:.5, cyr=ROSTO.length?ROSTO[1]+ROSTO[3]/2:.45, s=1.16;
          const o=off(.5), W=cx.dw*s, H=cx.dh*s; g.drawImage(t, cx.ox+cxr*cx.dw-cxr*W+o[0]+cx.dw*.025, cx.oy+cyr*cx.dh-cyr*H+o[1]-cx.dh*.01, W, H); g.restore(); return; }
        g.fillStyle=est.startsWith('#')?est:textura(est); g.fill(); } });
    }
    const todos=['maquina','maquina','olho','boca','cartaz','energia','letras','pincel'], escolhidos=new Set();
    if(R3()&&R3().pedeGiro&&R3().pedeGiro()) escolhidos.add('maquina');
    if(forca) forca.forEach(m=>escolhidos.add(m)); else { const quantos=Math.random()<.5?2:3; while(escolhidos.size<quantos) escolhidos.add(pega(todos)); }
    escolhidos.forEach(m=>MOD[m]&&MOD[m](pecas,n));
    return {n, pecas};
  }

  const MOD={
    olho(pecas,n){ if(!PUP.length) return; const [pu,pv]=pega(PUP), z=sorteio(1.45,1.8), rot=sorteio(-.12,.12), cor=pega(VIVAS.concat([PAPEL])),
      w=.15, h=.085, dx=sorteio(-.012,.012), dy=sorteio(-.01,.01), bloco=rasgo(w*1.14,h*1.22,.012), ini=Math.round(sorteio(3,8));
      pecas.push({cam:'F', ini, fim:n-3, d:(g,f)=>{ const d=prof(pu,pv), [X,Y]=P(pu+dx,pv+dy,d), e=cx.dw, pop=f===ini?.9:1;
        g.save(); g.translate(X+ferve(f,1.5),Y); g.rotate(rot+ferve(f,.02)); g.scale(pop,pop);
        g.fillStyle=cor; g.save(); g.translate(e*.006,e*.008); caminho(g,bloco,e); g.fill(); g.restore();
        const sw=w*(recorte.naturalWidth||1200)/z, sh=h*(recorte.naturalWidth||1200)/z;
        g.drawImage(recorte, pu*(recorte.naturalWidth||1200)-sw/2, pv*(recorte.naturalHeight||1600)-sh/2, sw, sh, -w*e/2, -h*e/2, w*e, h*e);
        fita(g,-w*e*.46,-h*e*.5,w*e*.28,-.5); g.restore(); } }); },
    boca(pecas,n){ if(!BOCA.length) return; const xs=BOCA.map(p=>p[0]), ys=BOCA.map(p=>p[1]), cu=(Math.min(...xs)+Math.max(...xs))/2, cv=(Math.min(...ys)+Math.max(...ys))/2;
      const z=sorteio(1.3,1.6), w=(Math.max(...xs)-Math.min(...xs))*1.9, h=(Math.max(...ys)-Math.min(...ys))*cx.dh/cx.dw*3.2, rot=sorteio(-.1,.1), cor=pega(VIVAS), bloco=rasgo(w*1.12,h*1.2,.012), ini=Math.round(sorteio(4,9));
      pecas.push({cam:'F', ini, fim:n-4, d:(g,f)=>{ const [X,Y]=P(cu,cv), e=cx.dw, iw=recorte.naturalWidth||1200, ih=recorte.naturalHeight||1600;
        g.save(); g.translate(X,Y+ferve(f,1.5)); g.rotate(rot+ferve(f,.02));
        g.fillStyle=cor; g.save(); g.translate(-e*.006,e*.007); caminho(g,bloco,e); g.fill(); g.restore();
        const sw=w*iw/z, sh=h*iw/z; g.drawImage(recorte, cu*iw-sw/2, cv*ih-sh/2, sw, sh, -w*e/2, -h*e/2, w*e, h*e);
        fita(g,w*e*.42,h*e*.45,w*e*.22,.6); g.restore(); } }); },
    cartaz(pecas,n){ if(PEITO.length<4) return; const pal=pega(PALAVRAS).replace(' ',''), qtd=Math.round(sorteio(2,4)), it=[];
      for(let i=0;i<qtd;i++){ const w=sorteio(.16,.3), h=sorteio(.07,.14), bg=pega([PAPEL,'#FF2E4D','#FFD21A',TINTA,'#2F5BFF']);
        it.push({u:sorteio(PEITO[0]+.04,PEITO[2]-.04), v:sorteio(PEITO[1]+.02,PEITO[3]-.03), w, h, rot:sorteio(-.35,.35), bg, fg:bg===TINTA||bg==='#2F5BFF'?PAPEL:TINTA,
          txt:pal.slice(Math.floor(sorteio(0,Math.max(1,pal.length-2)))).slice(0,Math.round(sorteio(2,4))), pts:rasgo(w,h,.014), ini:Math.round(sorteio(3,9))+i}); }
      pecas.push({cam:'F', ini:Math.min(...it.map(x=>x.ini)), fim:n-5, d:(g,f)=>{
        const e=cx.dw; gX.setTransform(1,0,0,1,0,0); gX.clearRect(0,0,aux.width,aux.height); gX.setTransform(k,0,0,k,0,0);
        it.forEach(q=>{ if(f<q.ini) return; const [X,Y]=P(q.u,q.v,prof(q.u,q.v)); gX.save(); gX.translate(X,Y); gX.rotate(q.rot+ferve(f+q.ini,.03));
          gX.fillStyle=q.bg; caminho(gX,q.pts,e); gX.fill(); gX.clip(); fonteDisplay(gX,q.h*e*1.5); gX.fillStyle=q.fg; gX.textBaseline='middle'; gX.fillText(q.txt,-q.w*e*.55,q.h*e*.08); gX.restore(); });
        const o=off(prof((PEITO[0]+PEITO[2])/2,(PEITO[1]+PEITO[3])/2)); gX.globalCompositeOperation='destination-in';
        gX.drawImage(recorte,cx.ox+o[0],cx.oy+o[1],cx.dw,cx.dh); gX.globalCompositeOperation='source-over';
        g.save(); g.setTransform(1,0,0,1,0,0); g.drawImage(aux,0,0); g.restore(); } }); },
    // raios de energia saindo da cabeça: agora estampam os traços reais em PNG/AVIF de RABISCOS.sub (zero linhas vetoriais)
    energia(pecas,n){
      const pl=fig.closest('.ret-palco'), subs=((pl&&pl.__rabiscos&&pl.__rabiscos.sub)||((pl&&pl.__tracos)||[]).filter(r=>r&&r.u&&r.a<.28));
      const riscos=subs.filter(r=>r&&r.u&&r.a<.22); const fonte=riscos.length?riscos:subs;
      if(!fonte.length) return;
      const v=D.faixas[D.faixas.length-1].v[0], c=ROSTO.length?[ROSTO[0]+ROSTO[2]/2,ROSTO[1]+ROSTO[3]/2]:[.5,.4], cand=[];
      for(let i=0;i<v.length;i+=2){ const u=N(v[i]), w=N(v[i+1]); if(w>.12&&w<.6&&Math.abs(u-.5)>.2&&u>.08&&u<.92) cand.push([u,w]); }
      if(!cand.length) return; const lado=pega(cand)[0]<.5?-1:1, pts=cand.filter(p=>(p[0]-.5)*lado>0), qtd=Math.round(sorteio(5,8)), ls=[];
      for(let i=0;i<qtd;i++){ const [u,w]=pega(pts), r=pega(fonte), a=Math.atan2((w-c[1])*.65,u-c[0])+sorteio(-.26,.26), comp=sorteio(.065,.115);
        imgRabisco(r); ls.push({u,w,r,a,comp,cor:i%3?PAPEL:pega(VIVAS),ini:i%3}); }
      const ini=Math.round(sorteio(2,6));
      pecas.push({cam:'F', ini, fim:n-2, d:(g,f)=>{
        ls.forEach(q=>{ const dt=f-ini-q.ini; if(dt<0) return; const [X,Y]=P(q.u,q.w,prof(q.u,q.w)), prog=Math.min(1,(dt+1)/3);
          g.save(); g.translate(X+ferve(f+q.ini,1.2),Y+ferve(f,1.2)); g.rotate(q.a+ferve(f+q.ini,.025));
          estampaRabisco(g,q.r,q.cor,q.comp*cx.dw,prog,7); g.restore(); }); } }); },
    maquina(pecas,n){ if(ROSTO.length<4) return; const ini=Math.round(sorteio(1,5)), dR=prof(ROSTO[0]+ROSTO[2]/2,ROSTO[1]+ROSTO[3]/2);
      pecas.push({cam:'F', ini, fim:n-2, d:(g,f)=>{ const t=f-ini, o=off(dR), x=cx.ox+ROSTO[0]*cx.dw+o[0], y=cx.oy+ROSTO[1]*cx.dh+o[1], w=ROSTO[2]*cx.dw, h=ROSTO[3]*cx.dh, l=Math.min(w,h)*.16;
        g.strokeStyle=PAPEL; g.lineWidth=1.25;
        [[x,y,1,1],[x+w,y,-1,1],[x+w,y+h,-1,-1],[x,y+h,1,-1]].slice(0,Math.min(4,t+1)).forEach(([a,b,sx,sy])=>{ g.beginPath(); g.moveTo(a,b+l*sy); g.lineTo(a,b); g.lineTo(a+l*sx,b); g.stroke(); });
        if(t>=2) etiqueta(g,'ROSTO'+conf(A.rosto),x,y-3);
        g.fillStyle=PAPEL; MARCOS.slice(0,Math.max(0,Math.min(MARCOS.length,(t-1)*9))).forEach(([u,v])=>{ const q=P(u,v,dR); g.fillRect(q[0]-1,q[1]-1,2,2); });
        if(t>=1&&t<12){ const yy=y+h*((t%6)/6); g.fillStyle='rgba(230,49,138,.85)'; g.fillRect(x,yy,w,1.2); }
        if(t>=3) PUP.forEach(([u,v],i)=>{ const q=P(u,v,dR), r=cx.dw*.018; g.beginPath(); g.arc(q[0],q[1],r,0,7); g.moveTo(q[0]-r*1.6,q[1]); g.lineTo(q[0]+r*1.6,q[1]); g.moveTo(q[0],q[1]-r*1.6); g.lineTo(q[0],q[1]+r*1.6); g.stroke();
          if(i===0&&t>=4) etiqueta(g,'OLHO',q[0]-r*4.2,q[1]-r*1.6); });
        if(t>=5&&PESSOA.length>=4){ const op=off(.5), px=cx.ox+PESSOA[0]*cx.dw+op[0], py=cx.oy+PESSOA[1]*cx.dh+op[1]; g.setLineDash([4,4]); g.strokeRect(px,py,PESSOA[2]*cx.dw,PESSOA[3]*cx.dh); g.setLineDash([]);
          etiqueta(g,'PESSOA'+conf(A.pessoa),px,py+PESSOA[3]*cx.dh+13); }
        if(t>=7) etiqueta(g,'DESOBVIANDO'+((f>>1)%2?'_':' '),x+w+6,y+h*.5);
        if(t>=9&&R3()&&R3().pedeGiro&&R3().pedeGiro()) etiqueta(g,'TOQUE E INCLINE',x,y+h+16); } }); },
    letras(pecas,n){ if(!D.livres||!D.livres.length) return; const z=pega(D.livres).map(N), cu=z[0]+z[2]/2, cvv=z[1]+z[3]/2, R=Math.max(.085,Math.min(z[2],z[3]*cx.dh/cx.dw)*.72);
      const palavra=pega(PALAVRAS.filter(p=>p.length<=9)), pontas=Math.round(sorteio(11,16)), ang=sorteio(0,6.28), cor1=pega(VIVAS), cor2=pega(VIVAS.filter(c=>c!==cor1));
      const est=[]; for(let i=0;i<pontas*2;i++){ const r=i%2?R*sorteio(.45,.6):R*sorteio(.85,1.2), a=ang+i/(pontas*2)*6.283; est.push([Math.cos(a)*r,Math.sin(a)*r]); }
      const bolha=rasgo(R*1.5,R*1.05,.02), letras=[...palavra].map(ch=>({ch, bg:pega(VIVAS.concat([PAPEL])), rot:sorteio(-.18,.18), dy:sorteio(-.008,.008), pts:rasgo(1,1,.12)}));
      const ini=Math.round(sorteio(2,6));
      const vis=()=>{ const x0=Math.max(0,-cx.ox/cx.dw), y0=(cx.h*.0763-cx.oy)/cx.dh; return [x0+.02, y0+.02, 1-x0-.02, 1-y0-.02]; };
      const desenhaLetras=(g,f)=>{ const t=f-ini, V=vis(), rr=R*.85, uu=Math.min(Math.max(cu,V[0]+rr),V[2]-rr), vv=Math.min(Math.max(cvv,V[1]+rr*cx.dw/cx.dh),V[3]-rr*cx.dw/cx.dh), [X,Y]=P(uu,vv,0), e=cx.dw;
        if(g===gA){ g.save(); g.translate(X,Y); g.fillStyle=cor2; g.save(); g.rotate(.2); caminho(g,bolha,e); g.fill(); g.restore();
          g.fillStyle=cor1; g.rotate(ferve(f,.04)); caminho(g,est,e); g.fill(); g.restore(); return; }
        g.save(); g.translate(X,Y);
        let tam=R*e*.62; fonteDisplay(g,tam); g.textBaseline='middle'; g.textAlign='center';
        let larg=letras.reduce((s,l)=>s+g.measureText(l.ch).width*.92,0); const cabe=Math.min(1,(R*e*2.2)/larg,((V[2]-V[0])*e*.9)/larg);
        if(cabe<1){ tam*=cabe; fonteDisplay(g,tam); larg*=cabe; } let x=-larg/2;
        x=Math.max(x,(V[0]-uu)*e+4); if(x+larg>(V[2]-uu)*e-4) x=(V[2]-uu)*e-4-larg;
        letras.slice(0,Math.max(0,t)).forEach(l=>{ const lw=g.measureText(l.ch).width; if(l.ch===' '){ x+=lw; return; }
          g.save(); g.translate(x+lw/2,l.dy*e); g.rotate(l.rot+ferve(f+x,.03)); g.fillStyle=l.bg; g.save(); g.scale(lw*1.05,tam*.95); caminho(g,l.pts,1); g.restore(); g.fill();
          g.fillStyle=l.bg===TINTA?PAPEL:TINTA; g.fillText(l.ch,0,tam*.04);
          g.strokeStyle='#fff'; g.lineWidth=1.1; g.strokeText(l.ch,ferve(f+1,2),tam*.04+ferve(f+2,2)); g.strokeText(l.ch,ferve(f+3,2.4),tam*.04-ferve(f,2)); g.restore(); x+=lw*.92; });
        g.restore(); };
      pecas.push({cam:'A', ini, fim:n-3, d:desenhaLetras}, {cam:'F', ini:ini+1, fim:n-3, d:desenhaLetras}); },
    // pinceladas saindo do corpo: estampam a textura real r.u do site em vez de traçar Path2D vetorial
    pincel(pecas,n){ const pl=fig.closest('.ret-palco'), pool=((pl&&pl.__tracos)||[]).filter(r=>r&&r.u&&r.a<.75);
      if(!pool.length) return; const v=D.faixas[0].v[0], qtd=Math.round(sorteio(3,5)), it=[];
      for(let i=0;i<qtd;i++){ const j=Math.floor(sorteio(0,v.length/2))*2, u=N(v[j]), w=N(v[j+1]), r=pega(pool), c=ROSTO.length?[ROSTO[0]+ROSTO[2]/2,ROSTO[1]+ROSTO[3]/2]:[.5,.45];
        imgRabisco(r);
        it.push({u,w,r,cor:pega(VIVAS.concat([PAPEL])),larg:sorteio(.24,.42),ang:Math.atan2(w-c[1],u-c[0])+sorteio(-.35,.35),ini:Math.round(sorteio(1,6))+i}); }
      pecas.push({cam:'A', ini:Math.min(...it.map(x=>x.ini)), fim:n-2, d:(g,f)=>{ it.forEach(q=>{ if(f<q.ini) return; const [X,Y]=P(q.u,q.w,prof(q.u,q.w));
        const prog=Math.min(1,(f-q.ini+1)/4);
        g.save(); g.translate(X,Y); g.rotate(q.ang+ferve(f+q.ini,.02));
        estampaRabisco(g,q.r,q.cor,q.larg*cx.dw,prog,12); g.restore(); }); } }); },
  };

  let ativo=null, f=0, laco=0, ultQ=0, timer=0, visivel=false, primeiro=true, ouvindo=false, ultO=[0,0];
  const parado=()=>document.documentElement.classList.contains('a11y-parado');
  function desenha(){
    if(!ativo) return; ultO=off(1);
    [[gA,cvA,'A'],[gF,cvF,'F']].forEach(([g,cv,cam])=>{ g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,cv.width,cv.height); g.setTransform(k,0,0,k,0,0);
      ativo.pecas.forEach(p=>{ if(p.cam===cam&&f>=p.ini&&f<=p.fim){ g.save(); p.d(g,f); g.restore(); } }); });
  }
  function tique(t){ laco=0; if(!ativo) return; if(parado()){ termina(); return; }
    if(t-ultQ>=1000/QPS-2){ ultQ=t; if(++f>ativo.n){ termina(); return; } desenha(); }
    laco=requestAnimationFrame(tique); }
  function prepara(){
    if(cvA) return true;
    recorte=fig.querySelector('img.recorte'); if(!recorte||!recorte.complete||!recorte.naturalWidth) return false;
    const novo=(cls,z)=>{ const c=document.createElement('canvas'); c.className='holo-gl colagem '+cls; c.setAttribute('aria-hidden','true'); c.style.zIndex=z; c.style.display='none'; return c; };
    cvA=novo('atras','2'); cvF=novo('frente','3'); aux=document.createElement('canvas');
    gA=cvA.getContext('2d'); gF=cvF.getContext('2d'); gX=aux.getContext('2d');
    fig.insertBefore(cvA, fig.querySelector('canvas.eu')||recorte);
    fig.insertBefore(cvF, fig.querySelector('.rb.dentro')||null);
    return true;
  }
  function comeca(forca){
    timer=0; if(!visivel||document.hidden) return;
    if(parado()) return agenda();
    if(!prepara()) return agenda(1500);
    if(!ouvindo&&R3()&&R3().ouvir){ R3().ouvir(()=>{ if(!ativo) return; const o=off(1);
      if(Math.abs(o[0]-ultO[0])+Math.abs(o[1]-ultO[1])>.5) desenha(); }); ouvindo=true; }
    medir(); ativo=fazMomento(forca); f=0; cvA.style.display=cvF.style.display='block'; desenha(); ultQ=performance.now(); laco=requestAnimationFrame(tique);
  }
  function termina(){ ativo=null; if(laco) cancelAnimationFrame(laco); laco=0;
    [cvA,cvF,aux].forEach(c=>{ if(c) c.width=c.height=0; }); if(tint) tint.width=tint.height=0;
    if(cvA) cvA.style.display=cvF.style.display='none'; agenda(); }
  function agenda(ms){ clearTimeout(timer); if(!visivel) return; timer=setTimeout(comeca, ms!=null?ms:primeiro?AJUSTE.primeiro:sorteio(...AJUSTE.pausa)); primeiro=false; }

  const fontes=document.fonts?Promise.all(['900 80px Archivo','600 12px "General Sans"'].map(s=>document.fonts.load(s).catch(()=>{}))):Promise.resolve();
  new IntersectionObserver(es=>es.forEach(e=>{ visivel=e.isIntersecting;
    if(visivel){ if(!timer&&!ativo) fontes.then(()=>agenda()); } else { clearTimeout(timer); timer=0; if(ativo) termina(), clearTimeout(timer), timer=0; } }),{threshold:.15}).observe(fig);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(ativo) termina(); } else if(visivel&&!ativo&&!timer) agenda(); });
  new ResizeObserver(()=>{ if(ativo){ medir(); desenha(); } }).observe(fig);
  window.__colagem={ agora:forca=>{ clearTimeout(timer); if(ativo) termina(); clearTimeout(timer); comeca(forca); } };
})();
