/* acessibilidade · o botão flutuante do mundinhoalan (v110)
   Tamanho do texto (só a raiz muda; o texto do site está em rem), alto contraste (fundo preto, texto amarelo, 19,6:1)
   e fonte pra dislexia. CSS, marcação e comportamento ficam todos aqui.
   Entra SÍNCRONO no <head>: aplica o estado salvo na raiz antes do primeiro quadro (sem piscar o padrão) e monta
   o botão no DOMContentLoaded. No padrão, o único acréscimo visual é o botão; o resto do site fica intocado.
   Estado: localStorage 'mundinhoalan:acessibilidade' = {tamanho, contraste, dislexia}; vale em toda a origem.
   Shadow DOM: CSS do documento não entra no shadow root dos cases. O núcleo chama window.__a11y.raiz(d)
   (d = o document proxy do case, como no injetarNav) e cada raiz recebe o seu <style data-a11y>.
   API: window.__a11y = { raiz(d), estado(), define(parcial) }. */
(function(){
  if(window.__a11y) return;
  const CHAVE='mundinhoalan:acessibilidade';
  const DEGRAUS=[0.875, 1, 1.125, 1.25, 1.375, 1.5];   // 1rem = 16px·k

  /* ---------- estado ---------- */
  const PADRAO={tamanho:1, contraste:false, dislexia:false};
  // só passa degrau permitido e booleano de verdade; o que não passa fica como estava (ou no padrão)
  const valida=(o,base=PADRAO)=>{ o=o&&typeof o==='object'?o:{};
    return { tamanho:DEGRAUS.includes(+o.tamanho)?+o.tamanho:base.tamanho,
             contraste:typeof o.contraste==='boolean'?o.contraste:base.contraste,
             dislexia:typeof o.dislexia==='boolean'?o.dislexia:base.dislexia }; };
  function le(){ try{ return valida(JSON.parse(localStorage.getItem(CHAVE))); }catch(e){ return valida(); } }
  function grava(){ try{ localStorage.setItem(CHAVE, JSON.stringify(estado)); }catch(e){} }
  let estado=le();
  // a interface (montada no DOMContentLoaded); declarada aqui em cima porque o aplica() do <head> já pergunta por ela
  let el=null;   // {raiz, botao, painel, pct, menos, mais, ops, vivo}

  /* ---------- o CSS de cada raiz (vazio no padrão; sem prefixo html.classe, porque no shadow não dá pra casar o html) ---------- */
  // alto contraste: imagem, vídeo, canvas, svg e background-image ficam como estão; só a cor de fundo vira preta, e só
  // em quem tinha fundo (o que era transparente ganha data-a11y-vazio e continua transparente; ver atualiza()).
  // Pseudo-elementos ganham cor e borda, não fundo (muita régua e sublinhado é desenhado com fundo).
  // Tudo dentro de @layer a11y: o !important numa camada ganha do !important sem camada do site (no G&D e no Forró Caju
  // há regras com especificidade maior que deixavam frase em tinta sobre o preto).
  const CSS_CONTRASTE=`@layer a11y{
*:not([data-a11y-vazio]):not(img):not(video):not(canvas):not(svg):not(svg *){background-color:#000!important}
*{color:#FF0!important;border-color:#FF0!important;text-shadow:0 0 2px #000,0 0 1px #000!important}
*::before,*::after{color:#FF0!important;border-color:#FF0!important}
[data-a11y-marca]::before,[data-a11y-marca]::after{background-color:#000!important}
[data-a11y-texto]{background-image:none!important}
a{text-decoration:underline!important}
::placeholder{color:#FF0!important;opacity:1!important}
:focus-visible{outline:3px solid #fff!important;outline-offset:2px!important}
}`;
  // fonte pra dislexia: OpenDyslexic só se estiver instalada na máquina (nada é baixado); svg fica de fora
  const CSS_DISLEXIA=`@layer a11y{
*:not(svg):not(svg *){font-family:"OpenDyslexic","Atkinson Hyperlegible",Arial,Verdana,sans-serif!important;font-variation-settings:normal!important;font-stretch:normal!important;letter-spacing:.02em!important;word-spacing:.08em!important}
}`;
  const cssAtual=()=>(estado.contraste?CSS_CONTRASTE:'')+(estado.dislexia?CSS_DISLEXIA:'');

  /* ---------- raízes: o documento e cada shadow root registrado ---------- */
  const estilos=new Set();
  // d: document, o document proxy de um case (tem d.head) ou o próprio ShadowRoot
  function raiz(d){
    try{
      const alvo=d===document?document.head:(d&&(d.head||(d.nodeType===11?d:null)));
      if(!alvo||!alvo.getRootNode) return;
      const r=alvo.getRootNode();
      let s=r.querySelector('style[data-a11y]');
      if(!s){ s=document.createElement('style'); s.setAttribute('data-a11y',''); alvo.appendChild(s); }
      estilos.add(s); atualiza(s,cssAtual());
    }catch(e){ console.warn('acessibilidade: raiz',e); }
  }
  // Camada transparente por cima da foto (letreiro, degradê, setas laterais) não pode virar uma placa preta: com o
  // contraste ligado, mede o fundo de cada elemento da raiz com o CSS dela desligado, na mesma tarefa (não pisca), e
  // marca o que era transparente (alfa < .5). O que nasce depois da medida entra preto até a próxima (load, raiz(), clique).
  // Quem tem texto próprio ganha o preto mesmo sendo transparente: texto direto sobre foto ou sobre a grelha da home
  // só fica legível com o fundo por trás. Na medida, as transições ficam desligadas (senão o fundo é lido no meio dela).
  const temTexto=e=>{ for(const n of e.childNodes) if(n.nodeType===3&&n.nodeValue.trim()) return true; return false; };
  function atualiza(s,css){
    const r=s.getRootNode();
    if(estado.contraste){ s.textContent='*,*::before,*::after{transition:none!important}';
      // marca-texto desenhado em ::before/::after por trás de texto (a frase do G&D) vira preto; sem texto (quadradinhos
      // do progresso, a chave do painel) fica com a cor dele
      const opaco=v=>{ if(!v||v==='transparent') return false; const m=v.match(/^rgba\(.*,\s*([\d.]+)\)$/); return !m||+m[1]>=.5; };
      r.querySelectorAll('*').forEach(e=>{ const v=getComputedStyle(e).backgroundColor;
        const tx=temTexto(e); e.toggleAttribute('data-a11y-texto', tx);   // marca-texto em degradê por trás da palavra (G&D) sai; foto em container sem texto fica
        e.toggleAttribute('data-a11y-vazio', !opaco(v) && !tx);
        e.toggleAttribute('data-a11y-marca', (opaco(getComputedStyle(e,'::before').backgroundColor)||opaco(getComputedStyle(e,'::after').backgroundColor)) && e.textContent.trim()!==''); }); }
    else r.querySelectorAll('[data-a11y-vazio],[data-a11y-marca],[data-a11y-texto]').forEach(e=>{ e.removeAttribute('data-a11y-vazio'); e.removeAttribute('data-a11y-marca'); e.removeAttribute('data-a11y-texto'); });
    if(s.textContent!==css) s.textContent=css;
  }
  function aplica(){
    const h=document.documentElement;
    if(h){
      if(estado.tamanho!==1) h.style.fontSize=(estado.tamanho*100)+'%';
      else if(h.style.fontSize) h.style.removeProperty('font-size');   // no degrau 1 o padrão fica intocado
      h.classList.toggle('a11y-contraste',estado.contraste);
      h.classList.toggle('a11y-dislexia',estado.dislexia);
    }
    ui();   // antes da medida: a opção recém-ligada já é medida com o estado novo
    const css=cssAtual();
    estilos.forEach(s=>{ if(s.isConnected) atualiza(s,css); });
  }
  function define(p){ estado=valida(p,estado); grava(); aplica(); return {...estado}; }

  // já, antes do primeiro quadro; se o <head> ainda não existe (script injetado antes do parser), espera ele nascer
  function cedo(){ raiz(document); aplica(); }
  if(document.head) cedo();
  else{ const mo=new MutationObserver(()=>{ if(document.head){ mo.disconnect(); cedo(); } }); mo.observe(document,{childList:true,subtree:true}); }

  /* ---------- a interface (CSS em px: a posição não muda com o tamanho do texto) ---------- */
  const CSS=`
.a11y-raiz{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:89;
  font-family:"General Sans","Helvetica Neue",Arial,sans-serif;font-size:14px;line-height:1.3;font-weight:500;letter-spacing:normal;text-transform:none;color:#1F1712;-webkit-font-smoothing:antialiased}
.a11y-raiz *,.a11y-raiz *::before,.a11y-raiz *::after{box-sizing:border-box}
:where(.a11y-raiz) button{font:inherit;letter-spacing:inherit;color:inherit;margin:0;appearance:none;-webkit-appearance:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.a11y-raiz button:focus-visible{outline:2px solid #1F1712;outline-offset:2px}
.a11y-botao{display:grid;place-items:center;width:48px;height:48px;padding:0;border-radius:50%;background:#1F1712;color:#F3F0EA;border:2px solid #F3F0EA}
.a11y-raiz .a11y-botao:focus-visible{outline:3px solid #E6318A;outline-offset:3px}
.a11y-botao svg{display:block;width:26px;height:26px;overflow:visible}
.a11y-botao svg *{stroke-dasharray:1;stroke-dashoffset:0}
.a11y-botao:hover svg *{animation:a11y-traco .6s cubic-bezier(.6,0,.2,1) both}
.a11y-botao:hover svg :nth-child(2){animation-delay:.06s}
.a11y-botao:hover svg :nth-child(3){animation-delay:.12s}
.a11y-botao:hover svg :nth-child(4),.a11y-botao:hover svg :nth-child(5){animation-delay:.18s}
@keyframes a11y-traco{0%{stroke-dashoffset:0}45%{stroke-dashoffset:-1}45.01%{stroke-dashoffset:1}100%{stroke-dashoffset:0}}
.a11y-painel{position:absolute;right:0;bottom:calc(100% + 12px);width:min(300px,calc(100vw - 32px));max-height:calc(100vh - 96px);overflow:auto;overscroll-behavior:contain;
  display:grid;gap:10px;padding:16px;background:#F3F0EA;color:#1F1712;border:1.5px solid #1F1712;border-radius:0;animation:a11y-entra .18s cubic-bezier(.22,1,.36,1)}
.a11y-painel[hidden]{display:none}
@keyframes a11y-entra{from{opacity:0;transform:translateY(6px)}}
.a11y-titulo{margin:0 0 2px;font-family:"Archivo","Arial Narrow","Helvetica Neue",Arial,sans-serif;font-weight:900;font-stretch:75%;font-variation-settings:"wdth" 75;
  font-size:15px;line-height:1;letter-spacing:.02em;text-transform:uppercase}
.a11y-tamanho{display:flex;align-items:center;justify-content:space-between;gap:8px}
.a11y-passos{display:flex;align-items:center}
.a11y-passo{width:44px;height:44px;padding:0;background:transparent;border:1.5px solid #1F1712;border-radius:0;font-weight:600}
.a11y-passo[aria-disabled="true"]{opacity:.35;cursor:default}
.a11y-pct{min-width:52px;text-align:center;font-weight:600;font-variant-numeric:tabular-nums}
.a11y-op,.a11y-restaura{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:44px;padding:0 12px;text-align:left;
  background:transparent;border:1.5px solid #1F1712;border-radius:0}
.a11y-op[aria-pressed="true"]{background:#1F1712;color:#F3F0EA}
.a11y-chave{position:relative;flex:none;width:30px;height:18px;border:1.5px solid currentColor}
.a11y-chave::after{content:"";position:absolute;top:2px;left:2px;width:11px;height:11px;background:currentColor}
.a11y-op[aria-pressed="true"] .a11y-chave::after{left:14px}
.a11y-restaura{justify-content:center;border-style:dashed}
@media(hover:hover){.a11y-passo:not([aria-disabled="true"]):hover,.a11y-op[aria-pressed="false"]:hover,.a11y-restaura:hover{background:rgba(31,23,18,.08)}}
html.a11y-contraste .a11y-op[aria-pressed="true"]{box-shadow:inset 0 0 0 3px #FF0}
.a11y-vivo{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
@media(prefers-reduced-motion:reduce){.a11y-painel,.a11y-botao:hover svg *{animation:none}}
@media print{.a11y-raiz{display:none!important}}
`;
  // acessibilidade universal em traço: cabeça, braços, tronco e pernas (cada traço se redesenha no hover)
  const ICONE=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
<circle cx="12" cy="4.6" r="1.9" pathLength="1"/><path d="M4.5 8.3c2.6.8 5 1.1 7.5 1.1s4.9-.3 7.5-1.1" pathLength="1"/><path d="M12 9.5v4.9" pathLength="1"/><path d="M12 14.4l-3.4 6.2" pathLength="1"/><path d="M12 14.4l3.4 6.2" pathLength="1"/></svg>`;

  const AVISO={ contraste:['Alto contraste ligado','Alto contraste desligado'], dislexia:['Fonte pra dislexia ligada','Fonte pra dislexia desligada'] };
  const pctTexto=()=>(estado.tamanho*100).toLocaleString('pt-BR')+'%';
  function ui(){
    if(!el) return;
    el.pct.textContent=pctTexto();
    const i=DEGRAUS.indexOf(estado.tamanho);
    el.menos.setAttribute('aria-disabled',String(i<=0));
    el.mais.setAttribute('aria-disabled',String(i>=DEGRAUS.length-1));
    el.ops.forEach(b=>b.setAttribute('aria-pressed',String(estado[b.dataset.a11yOp])));
  }
  function anuncia(t){ if(el) el.vivo.textContent=t; }
  const aberto=()=>el&&!el.painel.hidden;
  function abre(){ el.painel.hidden=false; el.botao.setAttribute('aria-expanded','true'); }
  function fecha(devolveFoco){ el.painel.hidden=true; el.botao.setAttribute('aria-expanded','false'); if(devolveFoco) el.botao.focus(); }

  function monta(){
    if(el||!document.body) return;
    if(!document.getElementById('a11y-css')){ const s=document.createElement('style'); s.id='a11y-css'; s.textContent=CSS; document.head.appendChild(s); }
    const r=document.createElement('div'); r.className='a11y-raiz';
    r.innerHTML=`<button type="button" class="a11y-botao" aria-label="Acessibilidade" aria-expanded="false" aria-controls="a11y-painel">${ICONE}</button>
<div class="a11y-painel" id="a11y-painel" role="group" aria-labelledby="a11y-titulo" hidden>
  <p class="a11y-titulo" id="a11y-titulo">acessibilidade</p>
  <div class="a11y-tamanho" role="group" aria-labelledby="a11y-r-tamanho">
    <span id="a11y-r-tamanho">Tamanho do texto</span>
    <span class="a11y-passos"><button type="button" class="a11y-passo" data-a11y-passo="-1" aria-label="Diminuir texto">A−</button><span class="a11y-pct"></span><button type="button" class="a11y-passo" data-a11y-passo="1" aria-label="Aumentar texto">A+</button></span>
  </div>
  <button type="button" class="a11y-op" data-a11y-op="contraste" aria-pressed="false"><span>Alto contraste</span><span class="a11y-chave" aria-hidden="true"></span></button>
  <button type="button" class="a11y-op" data-a11y-op="dislexia" aria-pressed="false"><span>Fonte pra dislexia</span><span class="a11y-chave" aria-hidden="true"></span></button>
  <button type="button" class="a11y-restaura">Restaurar padrão</button>
</div>
<p class="a11y-vivo" role="status" aria-live="polite"></p>`;
    const q=s=>r.querySelector(s);
    el={ raiz:r, botao:q('.a11y-botao'), painel:q('.a11y-painel'), pct:q('.a11y-pct'), vivo:q('.a11y-vivo'),
         menos:q('[data-a11y-passo="-1"]'), mais:q('[data-a11y-passo="1"]'), ops:[...r.querySelectorAll('[data-a11y-op]')] };
    // nada do que acontece aqui dentro vaza pro site (a home arrasta a grelha com o ponteiro; o Esc do site volta pra home)
    ['wheel','touchstart','touchmove','touchend','pointerdown','mousedown'].forEach(t=>r.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
    // teclado: com o painel aberto nada vaza (o Esc do site volta pra home); fechado, o Esc e as setas do site seguem valendo
    r.addEventListener('keydown',e=>{ if(!aberto()) return; e.stopPropagation(); if(e.key==='Escape'){ e.preventDefault(); fecha(true); } });
    r.addEventListener('click',e=>{
      const b=e.target.closest&&e.target.closest('button'); if(!b) return;
      if(b===el.botao) return aberto()?fecha(false):abre();
      if(b.dataset.a11yPasso){ if(b.getAttribute('aria-disabled')==='true') return;
        define({tamanho:DEGRAUS[DEGRAUS.indexOf(estado.tamanho)+(+b.dataset.a11yPasso)]}); anuncia('Texto em '+pctTexto()); return; }
      if(b.dataset.a11yOp){ const k=b.dataset.a11yOp, liga=!estado[k]; define({[k]:liga}); anuncia(AVISO[k][liga?0:1]); return; }
      if(b.classList.contains('a11y-restaura')){ define(PADRAO); anuncia('Padrão restaurado'); }
    });
    // clique fora fecha (na captura: pega até o que o site para no caminho)
    addEventListener('pointerdown',e=>{ if(aberto()&&!e.composedPath().includes(r)) fecha(false); },true);
    document.body.prepend(r);   // primeiro na ordem do Tab: quem precisa do ajuste chega nele antes de tudo
    aplica();   // mede o documento já montado (contraste) e acerta a interface
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',monta); else monta();
  addEventListener('load',()=>{ if(estado.contraste) aplica(); });

  window.__a11y={ raiz, estado:()=>({...estado}), define };
})();
