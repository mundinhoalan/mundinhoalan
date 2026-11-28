/* acessibilidade · o botão flutuante do mundinhoalan (v110; desenho novo e OpenDyslexic na v111)
   Tamanho do texto (só a raiz muda; o texto do site está em rem), alto contraste (fundo preto, texto amarelo, 19,6:1)
   e fonte pra dislexia (OpenDyslexic, de recursos/fontes/opendyslexic/). CSS, marcação e comportamento ficam todos aqui.
   Entra SÍNCRONO no <head>: aplica o estado salvo na raiz antes do primeiro quadro (sem piscar o padrão) e monta
   o botão no DOMContentLoaded. No padrão, o único acréscimo visual é o botão; o resto do site fica intocado.
   Estado: localStorage 'mundinhoalan:acessibilidade' = {tamanho, contraste, dislexia, parado}; vale em toda a origem.
   parado (v116): pausa o que anima sozinho no retrato do sobre (rabiscos, respiro, colagem) pela classe a11y-parado.
   Shadow DOM: CSS do documento não entra no shadow root dos cases. O núcleo chama window.__a11y.raiz(d)
   (d = o document proxy do case, como no injetarNav) e cada raiz recebe o seu <style data-a11y>.
   API: window.__a11y = { raiz(d), estado(), define(parcial) }.
   Desenho (v111): o menu tela cheia em miniatura. Painel em tinta, cantos retos, "acessibilidade" em Archivo condensada
   black, o tamanho do texto como número grande, linha fina entre os grupos (rótulo pequeno e apagado em cima, como na
   ficha técnica), a ácida só como evento (hover, foco, ligado) e pílula só no que é ação: o botão flutuante (da família
   do "bora desobviar?", mas em tinta, pra não disputar com ele) e o restaurar. Os ícones se desenham em trim path.
   Entrada: o painel sobe como papel, o título sai da máscara e os grupos entram em sequência (movimento reduzido: nada).
   Contraste (WCAG 2.2 AA, _ferramentas-exportacao/contraste-wcag.py): papel/tinta 15,52:1; apagado #A8A098/tinta 6,85:1;
   ácida/tinta e tinta/ácida 4,35:1 só em texto grande (nome da opção 26px black, restaurar 19px bold) e em componente
   (chave ligada, borda, foco); papel/ácida 3,57:1 só no ícone do botão (componente). */
(function(){
  if(window.__a11y) return;
  const CHAVE='mundinhoalan:acessibilidade';
  const DEGRAUS=[0.875, 1, 1.125, 1.25, 1.375, 1.5];   // 1rem = 16px·k

  /* ---------- estado ---------- */
  const PADRAO={tamanho:1, contraste:false, dislexia:false, parado:false};
  // só passa degrau permitido e booleano de verdade; o que não passa fica como estava (ou no padrão)
  const valida=(o,base=PADRAO)=>{ o=o&&typeof o==='object'?o:{};
    return { tamanho:DEGRAUS.includes(+o.tamanho)?+o.tamanho:base.tamanho,
             contraste:typeof o.contraste==='boolean'?o.contraste:base.contraste,
             dislexia:typeof o.dislexia==='boolean'?o.dislexia:base.dislexia,
             parado:typeof o.parado==='boolean'?o.parado:base.parado }; };
  function le(){ try{ return valida(JSON.parse(localStorage.getItem(CHAVE))); }catch(e){ return valida(); } }
  function grava(){ try{ localStorage.setItem(CHAVE, JSON.stringify(estado)); }catch(e){} }
  let estado=le();
  // a interface (montada no DOMContentLoaded); declarada aqui em cima porque o aplica() do <head> já pergunta por ela
  let el=null;   // {raiz, botao, painel, pct, menos, mais, ops, vivo, degraus}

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
  // fonte pra dislexia: a OpenDyslexic do site (o @font-face está em FONTES, no CSS do documento); svg fica de fora
  const CSS_DISLEXIA=`@layer a11y{
*:not(svg):not(svg *){font-family:"OpenDyslexic","Atkinson Hyperlegible",Arial,Verdana,sans-serif!important;font-variation-settings:normal!important;font-stretch:normal!important;letter-spacing:.02em!important;word-spacing:.08em!important;line-height:1.25!important}   /* a OpenDyslexic é alta: com o .86 dos títulos condensados as linhas encavalavam */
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
      h.classList.toggle('a11y-parado',estado.parado);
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

  /* ---------- OpenDyslexic ---------- */
  // OpenDyslexic, de Abbie Gonzalez (https://opendyslexic.org · https://abbiecod.es), Copyright (c) 2012-2019 Abbie Gonzalez,
  // com o nome reservado "OpenDyslexic". Licença SIL Open Font License 1.1: recursos/fontes/opendyslexic/OFL.txt.
  // Os .woff2 vão sem alteração. O @font-face fica no CSS do DOCUMENTO (o #a11y-css): declarado no documento, vale dentro
  // do shadow root dos cases (declarado dentro do shadow, não vale). A url é relativa ao index.html, porque <style> do
  // documento resolve pela página. Nada é baixado no padrão: o navegador só busca a fonte quando a dislexia liga.
  const FONTES=[['Regular',400,'normal'],['Bold',700,'normal'],['Italic',400,'italic']].map(([a,w,s])=>
    `@font-face{font-family:"OpenDyslexic";src:url("recursos/fontes/opendyslexic/OpenDyslexic-${a}.woff2") format("woff2");font-weight:${w};font-style:${s};font-display:swap}`).join('\n');

  /* ---------- a interface (CSS em px: a posição e o painel não mudam com o tamanho do texto) ---------- */
  const DISPLAY='font-family:"Archivo","Arial Narrow","Helvetica Neue",Arial,sans-serif;font-weight:900;font-stretch:75%;font-variation-settings:"wdth" 75;text-transform:uppercase';
  const CSS=FONTES+`
.a11y-raiz{--a-papel:#F3F0EA;--a-tinta:#1F1712;--a-acida:#E6318A;--a-apagado:#A8A098;--a-linha:rgba(243,240,234,.24);--a-out:cubic-bezier(.16,1,.3,1);--a-cortina:cubic-bezier(.7,0,.2,1);
  position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));z-index:89;
  font-family:"General Sans","Helvetica Neue",Arial,sans-serif;font-size:14px;line-height:1.3;font-weight:500;letter-spacing:normal;text-transform:none;color:var(--a-papel);-webkit-font-smoothing:antialiased}
.a11y-raiz *,.a11y-raiz *::before,.a11y-raiz *::after{box-sizing:border-box}
:where(.a11y-raiz) button{font:inherit;letter-spacing:inherit;color:inherit;margin:0;appearance:none;-webkit-appearance:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.a11y-raiz button:focus-visible{outline:3px solid var(--a-acida);outline-offset:3px}
.a11y-raiz svg{display:block;overflow:visible;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
/* traço com pathLength=1: período 3 (traço 1, vão 2); escondido fica em ±1.2, longe da emenda (no arco, a medida do traço e a do pathLength não batem até a última casa), senão a ponta redonda vira um pingo */
.a11y-raiz svg [pathLength]{stroke-dasharray:1 2;stroke-dashoffset:0}
@keyframes a11y-traco{0%{stroke-dashoffset:0}45%{stroke-dashoffset:-1.2}45.01%{stroke-dashoffset:1.2}100%{stroke-dashoffset:0}}

/* o botão: pílula de um ícone só, da família do "bora desobviar?" (raio, hover rosa subindo 1px, mesmos tempos), em tinta
   com anel de papel (lê sobre a grelha escura e sobre o papel); aberto, a figura se apaga e o × se desenha */
.a11y-botao{display:grid;place-items:center;width:48px;height:48px;padding:0;border-radius:999px;background:var(--a-tinta);color:var(--a-papel);border:1.5px solid var(--a-papel);
  transition:background .35s ease,transform .2s}
.a11y-botao svg{grid-area:1/1;width:26px;height:26px}
.a11y-botao .fig [pathLength]{transition:stroke-dashoffset .3s cubic-bezier(.6,0,.2,1)}
.a11y-botao .x [pathLength]{stroke-dashoffset:1.2;transition:stroke-dashoffset .3s cubic-bezier(.6,0,.2,1)}
.a11y-botao[aria-expanded="true"] .fig [pathLength]{stroke-dashoffset:-1.2}
.a11y-botao[aria-expanded="true"] .x [pathLength]{stroke-dashoffset:0;transition-delay:.16s}
.a11y-botao[aria-expanded="true"] .x :nth-child(2){transition-delay:.26s}
.a11y-botao:active{transform:scale(.94)}

/* o painel: tinta, canto reto, linha fina; sobe como papel a partir do botão */
.a11y-painel{container-type:inline-size;position:absolute;right:0;bottom:calc(100% + 12px);width:min(352px,calc(100vw - 32px));max-height:calc(100vh - 96px);max-height:calc(100dvh - 96px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;
  padding:22px 22px 20px;background:var(--a-tinta);color:var(--a-papel);border:1px solid var(--a-linha);border-radius:0;
  animation:a11y-sobe .5s var(--a-cortina) backwards}
.a11y-painel[hidden]{display:none}
@keyframes a11y-sobe{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0 0 0 0)}}
@keyframes a11y-mascara{from{transform:translate3d(0,108%,0)}}
@keyframes a11y-entra{from{opacity:0;transform:translate3d(0,12px,0)}}
@keyframes a11y-risca{from{transform:scaleX(0)}}
.a11y-titulo{margin:0;max-width:none;overflow:hidden;padding-top:.08em;${DISPLAY};font-size:min(42px,13.6cqi);line-height:.86;letter-spacing:-.02em}   /* fluido: cabe até em 320px (1.4.10) */
.a11y-titulo span{display:block;animation:a11y-mascara .7s var(--a-out) .1s backwards}
.a11y-sub{margin:10px 0 0;max-width:none;font-size:13px;line-height:1.4;color:var(--a-apagado);animation:a11y-entra .5s var(--a-out) .18s backwards}
/* os grupos: linha fina que se risca da esquerda, e o conteúdo entra logo atrás, um grupo depois do outro */
.a11y-grupo{position:relative;display:block;margin-top:18px;padding-top:14px}
.a11y-grupo::before{content:"";position:absolute;left:0;right:0;top:0;border-top:1px solid var(--a-linha);transform-origin:0 50%;animation:a11y-risca .5s var(--a-cortina) calc(.12s + var(--i,0) * 50ms) backwards}
.a11y-grupo>*{animation:a11y-entra .45s var(--a-out) calc(.2s + var(--i,0) * 50ms) backwards}
.a11y-rotulo{display:block;font-size:12px;font-weight:600;line-height:1.3;letter-spacing:.02em;color:var(--a-apagado)}

/* tamanho do texto: o valor grande à esquerda (como na ficha), − e + colados à direita */
.a11y-passos{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:6px}
.a11y-num{display:block;overflow:hidden;padding-top:.1em}
.a11y-pct{display:block;${DISPLAY};font-size:min(64px,calc((100cqi - 152px) / 3.1));line-height:.86;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}
.a11y-setas{display:flex;flex:none}
.a11y-passo{position:relative;display:grid;place-items:center;width:48px;height:48px;padding:0;background:transparent;border:1.5px solid var(--a-papel);border-radius:0;color:var(--a-papel);
  transition:background .25s ease,border-color .25s ease,color .25s ease,transform .15s}
.a11y-passo+.a11y-passo{margin-left:-1.5px}
.a11y-passo:focus-visible{z-index:1}
.a11y-passo svg{width:18px;height:18px;stroke-width:2.2}
.a11y-passo[aria-disabled="true"]{opacity:.32;cursor:default}
.a11y-passo:not([aria-disabled="true"]):active{transform:scale(.92)}
.a11y-degraus{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;margin-top:14px}
.a11y-degraus i{display:block;height:3px;box-shadow:inset 0 0 0 3px var(--a-linha);transition:box-shadow .35s ease}
.a11y-degraus i.on{box-shadow:inset 0 0 0 3px var(--a-papel)}
.a11y-degraus i.atual{box-shadow:inset 0 0 0 3px var(--a-acida)}

/* as opções: o nome em condensada grande, a descrição pequena e apagada, a chave quadrada à direita */
.a11y-op{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;margin-top:16px;padding:14px 0 0;text-align:left;background:transparent;border:0;border-radius:0;color:var(--a-papel)}
.a11y-txt{flex:1;min-width:0;display:block;transition:transform .45s var(--a-out)}
.a11y-nome{display:block;${DISPLAY};font-size:26px;line-height:.9;letter-spacing:-.01em;transition:color .3s ease}
.a11y-desc{display:block;margin-top:6px;font-size:12px;font-weight:500;line-height:1.35;color:var(--a-apagado)}
.a11y-seta{position:absolute;left:0;top:20px;width:12px;height:12px;color:var(--a-acida);stroke-width:2.4}
.a11y-raiz .a11y-seta path{stroke-dashoffset:1.2;transition:stroke-dashoffset .35s cubic-bezier(.6,0,.2,1)}
.a11y-raiz .a11y-seta :nth-child(2){transition-delay:.08s}
.a11y-chave{position:relative;flex:none;width:46px;height:26px;border:1.5px solid currentColor;overflow:hidden;transition:border-color .3s ease}
.a11y-chave::before{content:"";position:absolute;inset:0;background:var(--a-acida);transform:scaleX(0);transform-origin:0 50%;transition:transform .35s var(--a-cortina)}
.a11y-chave::after{content:"";position:absolute;top:3px;left:3px;width:17px;height:17px;background:currentColor;transition:transform .45s cubic-bezier(.34,1.56,.64,1),background .25s ease}
.a11y-op[aria-pressed="true"] .a11y-chave{border-color:var(--a-acida)}
.a11y-op[aria-pressed="true"] .a11y-chave::before{transform:none}
.a11y-op[aria-pressed="true"] .a11y-chave::after{transform:translateX(20px);background:var(--a-tinta)}

/* restaurar: ação, então pílula (19px bold: com a tinta sobre a ácida, conta como texto grande) */
.a11y-pe{margin-top:20px;padding-top:16px}
.a11y-restaura{display:inline-flex;align-items:center;gap:9px;min-height:48px;padding:0 22px 0 17px;border-radius:999px;background:transparent;border:1.5px solid var(--a-papel);color:var(--a-papel);
  font-size:19px;font-weight:700;line-height:1;white-space:nowrap;transition:background .35s ease,border-color .35s ease,color .35s ease,transform .2s}
.a11y-restaura svg{width:18px;height:18px;stroke-width:2.2}
.a11y-restaura:active{transform:scale(.97)}

/* o site é vivo: hover (e foco pelo teclado) acende a ácida e redesenha o traço */
@media(hover:hover){
  .a11y-botao:hover{background:var(--a-acida);transform:translateY(-1px)}
  .a11y-botao[aria-expanded="false"]:hover .fig [pathLength]{animation:a11y-traco .6s cubic-bezier(.6,0,.2,1) both}
  .a11y-botao[aria-expanded="false"]:hover .fig :nth-child(2){animation-delay:.06s}
  .a11y-botao[aria-expanded="false"]:hover .fig :nth-child(3){animation-delay:.12s}
  .a11y-botao[aria-expanded="false"]:hover .fig :nth-child(n+4){animation-delay:.18s}
  .a11y-botao[aria-expanded="true"]:hover .x [pathLength]{animation:a11y-traco .6s cubic-bezier(.6,0,.2,1) both}
  .a11y-botao[aria-expanded="true"]:hover .x :nth-child(2){animation-delay:.1s}
  .a11y-passo:not([aria-disabled="true"]):hover{z-index:1;background:var(--a-acida);border-color:var(--a-acida);color:var(--a-tinta)}
  .a11y-passo:not([aria-disabled="true"]):hover [pathLength]{animation:a11y-traco .5s cubic-bezier(.6,0,.2,1) both}
  .a11y-passo:not([aria-disabled="true"]):hover :nth-child(2){animation-delay:.08s}
  .a11y-op:hover .a11y-txt{transform:translate3d(16px,0,0)}
  .a11y-op:hover .a11y-nome{color:var(--a-acida)}
  .a11y-raiz .a11y-op:hover .a11y-seta path{stroke-dashoffset:0}
  .a11y-restaura:hover{background:var(--a-acida);border-color:var(--a-acida);color:var(--a-tinta);transform:translateY(-1px)}
  .a11y-restaura:hover [pathLength]{animation:a11y-traco .6s cubic-bezier(.6,0,.2,1) both}
  .a11y-restaura:hover :nth-child(2){animation-delay:.12s}
}
.a11y-op:focus-visible .a11y-txt{transform:translate3d(16px,0,0)}
.a11y-op:focus-visible .a11y-nome{color:var(--a-acida)}
.a11y-raiz .a11y-op:focus-visible .a11y-seta path{stroke-dashoffset:0}

/* alto contraste: o preto e o amarelo vêm da camada a11y; aqui só o que ela não cobre (a chave e o hover) */
html.a11y-contraste .a11y-raiz button:hover{background:#000;box-shadow:inset 0 0 0 3px #FF0}
html.a11y-contraste .a11y-chave::before{background:#FF0}
html.a11y-contraste .a11y-op[aria-pressed="true"] .a11y-chave::after{background:#000}
html.a11y-contraste .a11y-degraus i{box-shadow:inset 0 0 0 1px #FF0}
html.a11y-contraste .a11y-degraus i.on{box-shadow:inset 0 0 0 3px #FF0}
/* dislexia: a OpenDyslexic é bem mais larga que a condensada; o display encolhe pra caber sem quebrar palavra */
html.a11y-dislexia .a11y-titulo{font-size:min(22px,7cqi);line-height:1.15}
html.a11y-dislexia .a11y-pct{font-size:min(38px,calc((100cqi - 152px) / 4.2));line-height:1.05}
html.a11y-dislexia .a11y-nome{font-size:19px;line-height:1.2}
html.a11y-dislexia .a11y-seta{top:17px}
html.a11y-dislexia .a11y-txt{padding-right:16px}   /* o nome quebra em duas linhas: a folga é o deslize do hover, pra não encostar na chave */
/* o restaurar não cabe em 19px numa linha só: desce pra 16px e, como aí deixa de ser texto grande, o hover vira papel com
   tinta (15,52:1) e a ácida fica só no ícone (3,57:1 sobre o papel) */
html.a11y-dislexia .a11y-restaura{font-size:16px}
@media(hover:hover){html.a11y-dislexia .a11y-restaura:hover{background:var(--a-papel);border-color:var(--a-papel);color:var(--a-tinta)}
  html.a11y-dislexia .a11y-restaura:hover svg{color:var(--a-acida)}}

.a11y-vivo{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
@media(prefers-reduced-motion:reduce){.a11y-raiz *,.a11y-raiz *::before,.a11y-raiz *::after{animation:none!important;transition-duration:.01ms!important;transition-delay:0s!important}}
@media print{.a11y-raiz{display:none!important}}
`;
  const svg=(cls,vb,traços)=>`<svg class="${cls}" viewBox="${vb}" aria-hidden="true" focusable="false">${traços}</svg>`;
  const p=d=>`<path d="${d}" pathLength="1"/>`;
  // acessibilidade universal em traço (cabeça, braços, tronco e pernas) e o × de fechar, no mesmo desenho
  const ICONE=svg('','0 0 24 24',`<g class="fig" stroke-width="1.75">${p('M12 2.7a1.9 1.9 0 1 1 0 3.8a1.9 1.9 0 1 1 0-3.8')}${p('M4.5 8.3c2.6.8 5 1.1 7.5 1.1s4.9-.3 7.5-1.1')}${p('M12 9.5v4.9')}${p('M12 14.4l-3.4 6.2')}${p('M12 14.4l3.4 6.2')}</g>
<g class="x" stroke-width="2">${p('M6.5 6.5l11 11')}${p('M17.5 6.5l-11 11')}</g>`);
  const SETA=svg('a11y-seta','0 0 14 14',p('M1 7h11.5')+p('M8.5 2.8L12.7 7l-4.2 4.2'));
  const RESTAURA=svg('','0 0 24 24',p('M4 12a8 8 0 1 0 2.6-5.9L4 8.5')+p('M4 4v4.5h4.5'));
  const op=(k,nome,desc,i)=>`<button type="button" class="a11y-op a11y-grupo" data-a11y-op="${k}" aria-pressed="false" aria-labelledby="a11y-n-${k}" aria-describedby="a11y-d-${k}" style="--i:${i}">${SETA}<span class="a11y-txt"><span class="a11y-nome" id="a11y-n-${k}">${nome}</span><span class="a11y-desc" id="a11y-d-${k}">${desc}</span></span><span class="a11y-chave" aria-hidden="true"></span></button>`;

  const AVISO={ contraste:['Alto contraste ligado','Alto contraste desligado'], dislexia:['Fonte pra dislexia ligada','Fonte pra dislexia desligada'], parado:['Animações pausadas','Animações ligadas'] };
  const pctTexto=()=>(estado.tamanho*100).toLocaleString('pt-BR')+'%';
  const reduz=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return true; } };
  function ui(){
    if(!el) return;
    el.pct.textContent=pctTexto();
    const i=DEGRAUS.indexOf(estado.tamanho);
    el.menos.setAttribute('aria-disabled',String(i<=0));
    el.mais.setAttribute('aria-disabled',String(i>=DEGRAUS.length-1));
    [...el.degraus.children].forEach((t,k)=>{ t.classList.toggle('on',k<=i); t.classList.toggle('atual',k===i); });
    el.ops.forEach(b=>b.setAttribute('aria-pressed',String(estado[b.dataset.a11yOp])));
  }
  // o número troca como um contador: o novo entra por baixo quando aumenta, por cima quando diminui
  function rola(dir){ if(!dir||reduz()||!el.pct.animate) return;
    el.pct.animate([{transform:`translate3d(0,${dir>0?70:-70}%,0)`,opacity:0},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'}); }
  function anuncia(t){ if(el) el.vivo.textContent=t; }
  // aberto = o que o botão diz (o painel ainda fica visível uns 160ms, saindo)
  const aberto=()=>!!el&&el.botao.getAttribute('aria-expanded')==='true';
  let saida=null;
  function abre(){ if(saida){ saida.cancel(); saida=null; } el.painel.inert=false; el.painel.hidden=false; el.botao.setAttribute('aria-expanded','true'); }
  function fecha(devolveFoco){
    el.botao.setAttribute('aria-expanded','false'); if(devolveFoco) el.botao.focus();
    const pn=el.painel; if(pn.hidden||saida) return;
    if(reduz()||!pn.animate){ pn.hidden=true; return; }
    pn.inert=true;
    saida=pn.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translate3d(0,8px,0)'}],{duration:160,easing:'cubic-bezier(.4,0,1,1)'});
    saida.finished.then(()=>{ saida=null; pn.inert=false; if(!aberto()) pn.hidden=true; }).catch(()=>{});
  }

  function monta(){
    if(el||!document.body) return;
    if(!document.getElementById('a11y-css')){ const s=document.createElement('style'); s.id='a11y-css'; s.textContent=CSS; document.head.appendChild(s); }
    const r=document.createElement('div'); r.className='a11y-raiz';
    r.innerHTML=`<button type="button" class="a11y-botao" aria-label="Acessibilidade" aria-expanded="false" aria-controls="a11y-painel">${ICONE}</button>
<div class="a11y-painel" id="a11y-painel" role="group" aria-labelledby="a11y-titulo" hidden>
  <p class="a11y-titulo" id="a11y-titulo"><span>acessibilidade</span></p>
  <p class="a11y-sub">Do jeito que você lê melhor. Fica salvo neste navegador.</p>
  <div class="a11y-grupo a11y-tamanho" role="group" aria-labelledby="a11y-r-tamanho" style="--i:0">
    <span class="a11y-rotulo" id="a11y-r-tamanho">tamanho do texto</span>
    <div class="a11y-passos">
      <span class="a11y-num"><span class="a11y-pct"></span></span>
      <span class="a11y-setas"><button type="button" class="a11y-passo" data-a11y-passo="-1" aria-label="Diminuir texto">${svg('','0 0 24 24',p('M5 12h14'))}</button><button type="button" class="a11y-passo" data-a11y-passo="1" aria-label="Aumentar texto">${svg('','0 0 24 24',p('M5 12h14')+p('M12 5v14'))}</button></span>
    </div>
    <span class="a11y-degraus" aria-hidden="true">${'<i></i>'.repeat(DEGRAUS.length)}</span>
  </div>
  ${op('contraste','alto contraste','fundo preto, letra amarela',1)}
  ${op('dislexia','fonte pra dislexia','OpenDyslexic, a letra com peso na base',2)}
  ${op('parado','pausar animações','os rabiscos e a colagem do retrato param',3)}
  <div class="a11y-grupo a11y-pe" style="--i:4"><button type="button" class="a11y-restaura">${RESTAURA}restaurar padrão</button></div>
</div>
<p class="a11y-vivo" role="status" aria-live="polite"></p>`;
    const q=s=>r.querySelector(s);
    el={ raiz:r, botao:q('.a11y-botao'), painel:q('.a11y-painel'), pct:q('.a11y-pct'), vivo:q('.a11y-vivo'), degraus:q('.a11y-degraus'),
         menos:q('[data-a11y-passo="-1"]'), mais:q('[data-a11y-passo="1"]'), ops:[...r.querySelectorAll('[data-a11y-op]')] };
    // nada do que acontece aqui dentro vaza pro site (a home arrasta a grelha com o ponteiro; o Esc do site volta pra home)
    ['wheel','touchstart','touchmove','touchend','pointerdown','mousedown','pointermove','mousemove']   /* o hover do painel não acende card da grelha atrás */.forEach(t=>r.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
    // teclado: com o painel aberto nada vaza (o Esc do site volta pra home); fechado, o Esc e as setas do site seguem valendo
    r.addEventListener('keydown',e=>{ if(!aberto()) return; e.stopPropagation(); if(e.key==='Escape'){ e.preventDefault(); fecha(true); } });
    r.addEventListener('click',e=>{
      const b=e.target.closest&&e.target.closest('button'); if(!b) return;
      if(b===el.botao) return aberto()?fecha(false):abre();
      if(b.dataset.a11yPasso){ if(b.getAttribute('aria-disabled')==='true') return;
        define({tamanho:DEGRAUS[DEGRAUS.indexOf(estado.tamanho)+(+b.dataset.a11yPasso)]}); rola(+b.dataset.a11yPasso); anuncia('Texto em '+pctTexto()); return; }
      if(b.dataset.a11yOp){ const k=b.dataset.a11yOp, liga=!estado[k]; define({[k]:liga}); anuncia(AVISO[k][liga?0:1]); return; }
      if(b.classList.contains('a11y-restaura')){ const dir=Math.sign(PADRAO.tamanho-estado.tamanho); define(PADRAO); rola(dir); anuncia('Padrão restaurado'); }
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
