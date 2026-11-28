/* bora desobviar? · a triagem do mundinhoalan (v109)
   O modal de duas trilhas em micro-passos (uma pergunta por tela), a rota restrita (#triagem, e a pasta desobviar/ com
   noindex que leva pra ela) e o bloco de newsletter. CSS, marcação e comportamento ficam todos aqui.
   O núcleo só chama window.__desobviar.abrir() (o "bora desobviar?" do topo e o de cada case) e
   window.__desobviar.newsletter(raiz, origem) (o fim de cada case).
   Envio: DESOBVIAR.envio. Vazio, abre um e-mail pronto no aplicativo de quem preencheu (nada sai sem a pessoa enviar).
   Contrato do envio e os e-mails automáticos: 1-originais/site/desobviar/LEIA-ME.md e emails.md.
   Movimento (skill motion-ui): só transform e opacity; tela que sai termina antes da que entra; mola em linear();
   opções entram escalonadas; movimento reduzido respeitado; aparelho fraco anda mais curto. */
(function(){
  if(window.__desobviar) return;
  const DESOBVIAR={
    email:'alangoesvn@gmail.com',
    whatsapp:'5579996534313',
    newsletter:false,   // a newsletter fica pra depois; true volta com o bloco (rodapé, cases, pra todes) e com a opção na triagem
    envio:{ triagem:'https://formspree.io/f/xvkayyow', newsletter:'https://formspree.io/f/xvkayyow' },   // cole aqui o endereço (POST com JSON) do serviço escolhido
    secoes:{ manifesto:'desobviar', trajetoria:'sobre' }   // as seções do site pros botões da confirmação
  };

  /* ---------- as trilhas (texto do brief, sem mudança) ---------- */
  const TRILHAS={
    comercial:{ nome:'Negócios & Marcas', rotulo:'TRILHA COMERCIAL', emoji:'💼',
      desc:'Branding, posicionamento, plataformas digitais e aceleração comercial para empresas.',
      passos:[
        {chave:'estagio', tipo:'cartoes', titulo:'Estágio', pergunta:'Em qual estágio o seu negócio se encontra hoje?',
          opcoes:['Ideia no papel / Estruturação','Operação ativa buscando reposicionamento','Marca consolidada buscando disrupção']},
        {chave:'personagem', tipo:'texto', titulo:'Tom de voz', pergunta:'Se a sua empresa fosse uma pessoa famosa ou personagem, quem ela seria?',
          dica:'Ex: Sueli de ‘Tapas & Beijos’ — autêntica, trabalhadora e sem paciência para enrolação.'},
        {chave:'investimento', tipo:'selos', titulo:'Orçamento', pergunta:'Qual é a faixa de investimento prevista para esta etapa?',
          opcoes:['R$ 3k - 7k','R$ 7k - 15k','R$ 15k - 30k','> R$ 30k','A definir']},
        {chave:'desafio', tipo:'final', titulo:'Gargalo', pergunta:'Qual é o problema nº 1 que precisamos resolver nas próximas semanas?',
          campos:['email','whatsapp'], cta:'Finalizar e Gerar Diagnóstico'}
      ]},
    social:{ nome:'Impacto & Comunidade', rotulo:'TRILHA SOCIAL', emoji:'🤝',
      desc:'Coletivos, lideranças LGBTQIA+, projetos de impacto e estruturação para editais.',
      passos:[
        {chave:'perfil', tipo:'cartoes', titulo:'Perfil', pergunta:'Como a sua iniciativa ou projeto se organiza no território?',
          opcoes:['Empreendimento independente (LGBTQIA+ / Periferia)','Coletivo, ONG ou Ação Comunitária local','Instituição / Fundação / Proponente de Edital']},
        {chave:'necessidades', tipo:'multi', titulo:'Necessidade', pergunta:'O que o projeto mais precisa para conquistar autonomia?',
          opcoes:['Branding & Identidade','Precificação & Modelo','Estruturação para Editais','Acesso ao Hub']},
        {chave:'vinculo', tipo:'area', titulo:'Vínculo Regional', pergunta:'Como a iniciativa fortalece a economia local ou o ecossistema Made in Sergipe?'},
        {chave:'contato', tipo:'final', titulo:'Contato', pergunta:'Contato',
          campos:['nome','whatsapp','email'], cta:'Enviar para a Rede'}
      ]}
  };
  const CAMPOS={ email:{rotulo:'E-mail', tipo:'email', auto:'email', modo:'email'},
                 whatsapp:{rotulo:'WhatsApp', tipo:'tel', auto:'tel', modo:'tel'},
                 nome:{rotulo:'Nome/Pronomes', tipo:'text', auto:'name', modo:'text'} };
  const OPTIN='Quero receber os ensaios do mundinhoalan sobre design, cultura e decolonialidade.';

  /* ---------- movimento ---------- */
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fraco=(navigator.deviceMemory&&navigator.deviceMemory<=2)||(!navigator.deviceMemory&&navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4);
  const T={rapido:fraco?130:180, normal:fraco?250:350, lento:fraco?420:600};
  const SUAVE='cubic-bezier(.22,1,.36,1)', FIRME='cubic-bezier(.4,0,.2,1)';
  // mola amortecida amostrada num easing linear() (quando o navegador não tem linear(), fica a curva suave)
  const MOLA=(()=>{ try{ if(!CSS.supports('transition-timing-function','linear(0, 1)')) return SUAVE; }catch(e){ return SUAVE; }
    const k=210, c=22, dt=1/60, p=[0]; let x=0, v=0;
    for(let i=0;i<90;i++){ const a=-k*(x-1)-c*v; v+=a*dt; x+=v*dt; p.push(+x.toFixed(4)); if(i>18&&Math.abs(x-1)<.0015&&Math.abs(v)<.02) break; }
    p[p.length-1]=1; return 'linear('+p.join(', ')+')'; })();
  // anima com Web Animations; em movimento reduzido, pula pro estado final
  function anima(el,quadros,op){ if(!el) return Promise.resolve();
    if(rm){ try{ const f=quadros[quadros.length-1]; Object.keys(f).forEach(k=>{ if(k!=='offset'&&k!=='transform') el.style[k]=f[k]; }); }catch(e){} return Promise.resolve(); }
    try{ const a=el.animate(quadros,{fill:'backwards',...op}); return a.finished.catch(()=>{}); }catch(e){ return Promise.resolve(); } }

  /* ---------- CSS ---------- */
  const CSS_NEWS=`
.dsb-news{--dsb-roxo:#7A3CFF;--dsb-sol:#FFD21A;display:block;margin:0;padding:clamp(56px,9vh,110px) var(--gutter,clamp(20px,4vw,56px)) clamp(40px,6vh,72px);color:inherit;font-family:"General Sans","Helvetica Neue",Arial,sans-serif}
/* no pra todes a seção já tem a margem lateral */
#tds-fecho .dsb-news{padding-left:0;padding-right:0}
.dsb-news .dsb-news-in{padding-top:clamp(28px,4vw,48px);border-top:1px solid currentColor;display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(18px,3vw,48px);align-items:end}
.dsb-news .dsb-news-t{margin:0;font-family:"Archivo","Arial Narrow",Arial,sans-serif;font-weight:900;font-stretch:75%;font-variation-settings:"wdth" 75;text-transform:uppercase;
  font-size:clamp(1.75rem,3.6vw,56px);line-height:.88;letter-spacing:-.01em;text-wrap:balance}
.dsb-news .dsb-news-s{margin:12px 0 0;font-size:clamp(.875rem,1vw,1rem);line-height:1.45;opacity:.85;max-width:46ch}
.dsb-news .dsb-news-f{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 12px;align-items:center}
.dsb-news .dsb-news-f input{width:100%;min-width:0;font:inherit;font-size:1rem;color:inherit;background:transparent;border:0;border-bottom:1.5px solid currentColor;border-radius:0;padding:12px 2px;outline:none}
.dsb-news .dsb-news-f input::placeholder{color:inherit;opacity:.85}
.dsb-news .dsb-news-f input:focus-visible{border-bottom-color:var(--dsb-roxo);box-shadow:0 2px 0 0 var(--dsb-roxo)}
.dsb-news .dsb-news-f input[aria-invalid="true"]{border-bottom-color:#70E59C}
.dsb-news .dsb-news-f button{font:700 .875rem/1 "General Sans","Helvetica Neue",Arial,sans-serif;padding:14px 20px;border-radius:999px;border:1.5px solid currentColor;background:transparent;color:inherit;cursor:pointer;
  white-space:nowrap;transition:background .18s,color .18s,transform .18s cubic-bezier(.22,1,.36,1)}
.dsb-news .dsb-news-f button:hover{background:var(--dsb-sol);color:#102C26;border-color:var(--dsb-sol);transform:translateY(-1px)}
.dsb-news .dsb-news-f button:active{transform:scale(.97)}
.dsb-news .dsb-news-f button:focus-visible{outline:3px solid var(--dsb-roxo);outline-offset:3px}
.dsb-news .dsb-news-m{grid-column:1/-1;margin:0;min-height:1.4em;font-size:.8125rem;line-height:1.4}
.dsb-news .dsb-vis,.dsb-vis{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
@media(max-width:820px){.dsb-news .dsb-news-in{grid-template-columns:1fr;align-items:start}}
@media(max-width:420px){.dsb-news .dsb-news-f{grid-template-columns:1fr}.dsb-news .dsb-news-f button{justify-self:start}}
`;
  const CSS=CSS_NEWS+`
html.dsb-trava{overflow:hidden!important}
.dsb-gatilho{margin-top:clamp(18px,2.4vw,30px);border:0;font-family:inherit;cursor:pointer;background:var(--tinta,#102C26);color:var(--papel,#F3F0EA)}
.dsb{--papel:#F3F0EA;--tinta:#102C26;--sol:#FFD21A;--roxo:#7A3CFF;--acida:#70E59C;position:fixed;inset:0;z-index:96;display:grid;place-items:center;
  font-family:"General Sans","Helvetica Neue",Arial,sans-serif;color:var(--tinta)}
.dsb[hidden]{display:none}
.dsb-fundo{position:absolute;inset:0;background:rgb(20 16 14 / .74)}
.dsb-caixa{position:relative;width:min(900px,92vw);max-height:min(90vh,900px);max-height:min(90svh,900px);overflow:auto;overscroll-behavior:contain;background:var(--papel);color:var(--tinta);
  padding:clamp(22px,3.4vw,52px);box-shadow:0 40px 120px -30px rgb(0 0 0 / .55);display:flex;flex-direction:column;outline:none}
.dsb-barra{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:16px;margin:0 0 clamp(22px,4vh,40px)}
.dsb-barra[hidden]{display:none}
.dsb-volta,.dsb-x{font:600 .875rem/1 "General Sans","Helvetica Neue",Arial,sans-serif;background:transparent;border:0;color:inherit;cursor:pointer;padding:10px 6px;display:inline-flex;align-items:center;gap:8px;
  transition:transform .18s cubic-bezier(.22,1,.36,1),opacity .18s}
.dsb-volta:hover{transform:translateX(-3px)}
.dsb-volta,.dsb-x{min-height:44px;min-width:44px}
.dsb-x{font-size:.9375rem;justify-self:end;justify-content:center}
.dsb-x b{font-size:1.625rem;font-weight:300;line-height:.6;display:inline-block;transition:transform .35s cubic-bezier(.22,1,.36,1)}
.dsb-x:hover b{transform:rotate(90deg)}
.dsb-x-solto{position:absolute;top:clamp(10px,1.6vw,18px);right:clamp(12px,2vw,22px);z-index:2}
.dsb-x-solto[hidden]{display:none}
.dsb-prog{justify-self:center;display:flex;align-items:center;gap:10px;font-size:.75rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase}
.dsb-prog .q{display:flex;gap:5px}
.dsb-prog .q i{position:relative;display:block;width:12px;height:12px;border:1.5px solid var(--tinta);overflow:hidden}
.dsb-prog .q i::after{content:"";position:absolute;inset:0;background:var(--roxo);transform:scaleX(var(--f,0));transform-origin:0 50%}
.dsb-palco{position:relative;flex:1}
.dsb .dsb-tela{display:block;padding:0;margin:0}
.dsb-tela:focus{outline:none}
.dsb-kicker{margin:0 0 14px;font-size:.75rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;opacity:.7}
.dsb-titulo{margin:0;font-family:"Archivo","Arial Narrow",Arial,sans-serif;font-weight:900;font-stretch:75%;font-variation-settings:"wdth" 75;text-transform:uppercase;
  font-size:clamp(46px,7.4vw,108px);line-height:.85;letter-spacing:-.015em;text-wrap:balance;outline:none}
.dsb-sub{margin:clamp(14px,2vh,22px) 0 0;font-size:clamp(1.125rem,1.7vw,1.5rem);line-height:1.25;font-weight:600;max-width:34ch}
.dsb-instr{margin:clamp(18px,3vh,30px) 0 0;font-size:clamp(.875rem,1.05vw,1rem);line-height:1.5;opacity:.75;max-width:58ch;font-style:italic}
.dsb-trilhas{display:grid;grid-template-columns:1fr 1fr;gap:clamp(12px,1.6vw,20px);margin-top:clamp(20px,3.4vh,34px)}
.dsb-trilha{position:relative;text-align:left;font:inherit;color:inherit;background:transparent;border:1.5px solid var(--tinta);border-radius:0;padding:clamp(18px,2vw,26px);cursor:pointer;
  display:grid;gap:10px;align-content:start;min-height:clamp(150px,22vh,210px);transition:background .18s,color .18s,transform .18s cubic-bezier(.22,1,.36,1),box-shadow .18s}
.dsb-trilha .emo{font-size:1.75rem;line-height:1}
.dsb-trilha b{font-family:"Archivo","Arial Narrow",Arial,sans-serif;font-weight:900;font-stretch:75%;font-variation-settings:"wdth" 75;text-transform:uppercase;font-size:clamp(1.375rem,2.2vw,1.875rem);line-height:.92;letter-spacing:-.005em}
.dsb-trilha small{display:block;font-size:.75rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;opacity:.7}
.dsb-trilha span.d{font-size:.875rem;line-height:1.45;opacity:.8}
.dsb-pergunta{margin:0;font-family:"Archivo","Arial Narrow",Arial,sans-serif;font-weight:800;font-stretch:87%;font-variation-settings:"wdth" 87;
  font-size:clamp(1.625rem,3.3vw,46px);line-height:1.02;letter-spacing:-.012em;text-wrap:balance;max-width:24ch;outline:none}
.dsb-opcoes{display:grid;gap:10px;margin-top:clamp(20px,3.4vh,34px)}
.dsb-op{position:relative;text-align:left;font:inherit;font-size:clamp(.9375rem,1.15vw,1.125rem);font-weight:600;line-height:1.3;color:inherit;background:transparent;border:1.5px solid var(--tinta);border-radius:0;
  padding:16px 52px 16px 18px;cursor:pointer;display:flex;gap:14px;align-items:baseline;transition:background .18s,color .18s,border-color .18s,transform .18s cubic-bezier(.22,1,.36,1)}
.dsb-op .n{font-family:"Archivo","Arial Narrow",Arial,sans-serif;font-weight:900;font-stretch:75%;font-variation-settings:"wdth" 75;font-size:1.15em;opacity:.7}
.dsb-op .ok{position:absolute;right:16px;top:50%;width:20px;height:20px;margin-top:-10px}
.dsb-op .ok path{fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:24;stroke-dashoffset:24;transition:stroke-dashoffset .35s cubic-bezier(.22,1,.36,1)}
.dsb-op[aria-pressed="true"] .ok path{stroke-dashoffset:0}
.dsb-selos{display:flex;flex-wrap:wrap;gap:10px;margin-top:clamp(20px,3.4vh,34px)}
.dsb-selos .dsb-op{padding:12px 20px;border-radius:999px;font-size:clamp(.9375rem,1.1vw,1.0625rem)}
.dsb-selos .dsb-op .ok{display:none}
.dsb-multi .dsb-op{padding-right:44px}
.dsb-multi .dsb-op .ok{right:14px}
@media (hover:hover){
  .dsb-trilha:hover,.dsb-op:hover{background:var(--sol);color:var(--tinta);border-color:var(--tinta);transform:translateY(-3px);box-shadow:0 10px 0 -4px var(--tinta)}
}
.dsb-trilha:active,.dsb-op:active{transform:scale(.98)}
.dsb-op[aria-pressed="true"],.dsb-op[aria-pressed="true"]:hover{background:var(--roxo);color:#fff;border-color:var(--roxo)}
.dsb-op[aria-pressed="true"] .n{opacity:.9}
.dsb .dsb-trilha:focus-visible,.dsb .dsb-op:focus-visible,.dsb .dsb-bt:focus-visible,.dsb .dsb-volta:focus-visible,.dsb .dsb-x:focus-visible,.dsb .dsb-sec:focus-visible{outline:3px solid var(--roxo);outline-offset:3px}
.dsb-campo{display:grid;gap:6px;margin-top:clamp(18px,3vh,28px)}
.dsb-campo label{font-size:.75rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;opacity:.7}
.dsb-campo input,.dsb-campo textarea{width:100%;font:inherit;font-size:clamp(1.0625rem,1.4vw,1.25rem);color:var(--tinta);background:transparent;border:0;border-bottom:1.5px solid var(--tinta);border-radius:0;padding:10px 2px;outline:none;
  transition:border-color .18s,box-shadow .18s}
.dsb-campo textarea{min-height:110px;resize:vertical;line-height:1.45}
.dsb-campo input::placeholder,.dsb-campo textarea::placeholder{color:var(--tinta);opacity:.7}
.dsb-dica{margin:8px 0 0;font-size:.875rem;line-height:1.45;opacity:.75;max-width:60ch}
.dsb-dupla+.dsb-dica,.dsb-dica.contato{margin-top:clamp(18px,3vh,28px)}
.dsb-campo input:focus,.dsb-campo textarea:focus{border-bottom-color:var(--roxo);box-shadow:0 2px 0 0 var(--roxo)}
.dsb-campo [aria-invalid="true"]{border-bottom-color:var(--acida);box-shadow:0 2px 0 0 var(--acida)}
.dsb-erro{margin:6px 0 0;font-size:.8125rem;font-weight:600;color:#3FBF78;min-height:0}
.dsb-erro:empty{display:none}
.dsb-dupla{display:grid;grid-template-columns:1fr 1fr;gap:0 clamp(16px,2.4vw,28px)}
.dsb-optin{display:flex;gap:12px;align-items:flex-start;margin-top:clamp(20px,3vh,30px);font-size:.875rem;line-height:1.45;cursor:pointer;max-width:60ch}
.dsb-optin input{appearance:none;-webkit-appearance:none;flex:none;width:20px;height:20px;margin:1px 0 0;border:1.5px solid var(--tinta);border-radius:0;background:transparent;cursor:pointer;display:grid;place-items:center;
  transition:background .18s,border-color .18s}
.dsb-optin input::after{content:"";width:10px;height:6px;border-left:2.4px solid #fff;border-bottom:2.4px solid #fff;transform:translateY(-1px) rotate(-45deg) scale(0);transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.dsb-optin input:checked{background:var(--roxo);border-color:var(--roxo)}
.dsb-optin input:checked::after{transform:translateY(-1px) rotate(-45deg) scale(1)}
.dsb-optin input:focus-visible{outline:3px solid var(--roxo);outline-offset:3px}
.dsb-acoes{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:clamp(24px,4vh,40px)}
.dsb-bt{font:700 .9375rem/1.1 "General Sans","Helvetica Neue",Arial,sans-serif;padding:16px 26px;border-radius:999px;border:1.5px solid var(--tinta);background:var(--tinta);color:var(--papel);cursor:pointer;
  display:inline-flex;gap:10px;align-items:center;transition:background .18s,border-color .18s,color .18s,transform .18s cubic-bezier(.22,1,.36,1)}
.dsb-bt:hover{background:var(--roxo);border-color:var(--roxo);color:#fff;transform:translateY(-2px)}
.dsb-bt:active{transform:scale(.97)}
.dsb-bt[aria-disabled="true"]{opacity:.45;cursor:not-allowed;transform:none;background:var(--tinta);border-color:var(--tinta);color:var(--papel)}
.dsb-bt .seta{display:inline-block;transition:transform .25s cubic-bezier(.22,1,.36,1)}
.dsb-bt:hover .seta{transform:translateX(4px)}
.dsb-bt.envia[data-estado="indo"]{pointer-events:none}
.dsb-bt.envia[data-estado="indo"] .seta{animation:dsbVai .9s cubic-bezier(.4,0,.2,1) infinite}
@keyframes dsbVai{0%{transform:translateX(0);opacity:1}60%{transform:translateX(14px);opacity:0}61%{transform:translateX(-10px);opacity:0}100%{transform:translateX(0);opacity:1}}
.dsb-sec{font:600 .9375rem/1.2 "General Sans","Helvetica Neue",Arial,sans-serif;padding:14px 20px;border-radius:999px;border:1.5px solid var(--tinta);background:transparent;color:var(--tinta);cursor:pointer;
  display:inline-flex;gap:10px;align-items:center;transition:background .18s,transform .18s cubic-bezier(.22,1,.36,1)}
.dsb-sec:hover{background:var(--sol);transform:translateY(-2px)}
.dsb-corpo{margin:clamp(18px,3vh,28px) 0 0;font-size:clamp(1rem,1.3vw,1.1875rem);line-height:1.5;max-width:52ch}
.dsb-nota{margin:14px 0 0;font-size:.875rem;line-height:1.45;opacity:.8;max-width:52ch}
.dsb-nota a{color:inherit}
.dsb .sq{white-space:nowrap}
.dsb-falha{margin:16px 0 0;font-size:.875rem;line-height:1.45;color:#3FBF78;font-weight:600}
.dsb-falha:empty{display:none}
.dsb-falha a{color:inherit}
.dsb-sucesso .dsb-titulo{font-size:clamp(40px,6.2vw,92px)}
.dsb-sucesso .ok-t{color:var(--roxo)}
.dsb-titulo .pl{display:inline-block;overflow:hidden;vertical-align:top;padding-top:.08em;margin-top:-.08em}
.dsb-titulo .pl>span{display:inline-block}
@media(max-width:700px){
  .dsb{place-items:stretch}
  .dsb-caixa{width:100%;max-height:none;height:100%;height:100dvh;padding:16px 18px calc(22px + env(safe-area-inset-bottom,0px))}
  .dsb-trilhas{grid-template-columns:1fr}
  .dsb-trilha{min-height:0}
  .dsb-dupla{grid-template-columns:1fr}
  .dsb-barra{gap:8px;margin-bottom:18px}
  .dsb-prog .t{display:none}
  .dsb-titulo{font-size:clamp(42px,13vw,64px)}
  .dsb-acoes .dsb-bt{width:100%;justify-content:center}
}
@media (prefers-reduced-motion:reduce){ .dsb *,.dsb *::before,.dsb *::after{transition:none!important;animation:none!important} }/* ---------- v120 · pele do site (27/11/2026): tela cheia escura, papel sobre tinta, fios finos, pílulas e a lista que engorda no hover ---------- */
.dsb{--fio:rgb(243 240 234 / .18);--rosa:#70E59C;--rosa-claro:#A8F0C4;color:var(--papel)}
.dsb-fundo{background:rgb(11 32 27 / .9);-webkit-backdrop-filter:blur(14px) saturate(.7);backdrop-filter:blur(14px) saturate(.7)}
.dsb-caixa{width:min(960px,100vw);max-height:100vh;max-height:100svh;background:transparent;color:var(--papel);box-shadow:none;padding:clamp(24px,4vw,56px) clamp(20px,4vw,56px)}
.dsb-barra{margin-bottom:clamp(28px,6vh,64px)}
.dsb-volta,.dsb-x{font-size:.8125rem;letter-spacing:.02em;opacity:.78}
.dsb-volta:hover,.dsb-x:hover{opacity:1}
.dsb-x b{font-weight:200}
.dsb-prog{gap:14px;font-size:.6875rem;letter-spacing:.12em}
.dsb-prog .t{opacity:.6}
.dsb-prog .q{gap:6px}
.dsb-prog .q i{width:28px;height:2px;border:0;border-radius:2px;background:rgb(243 240 234 / .22)}
.dsb-prog .q i::after{background:var(--papel)}
.dsb-kicker{font-size:.6875rem;letter-spacing:.12em;opacity:.6}
.dsb-titulo{color:var(--papel);letter-spacing:-.025em;line-height:.86}
.dsb-sub{font-weight:500;opacity:.92}
.dsb-instr{font-style:normal;opacity:.6}
.dsb-pergunta{font-family:"General Sans","Helvetica Neue",Arial,sans-serif;font-weight:600;font-stretch:100%;font-variation-settings:normal;font-size:clamp(1.75rem,3.5vw,3.25rem);line-height:1.06;letter-spacing:-.022em;max-width:22ch}
/* as duas trilhas: painéis de vidro escuro, fio fino, canto macio */
.dsb-trilha{border:1px solid var(--fio);border-radius:22px;background:rgb(243 240 234 / .04);padding:clamp(20px,2.4vw,30px);transition:background .25s,border-color .25s,transform .45s cubic-bezier(.22,1,.36,1)}
.dsb-trilha .emo{font-size:1.375rem;filter:grayscale(1);opacity:.85}
.dsb-trilha small{font-size:.6875rem;letter-spacing:.12em;opacity:.6}
.dsb-trilha span.d{opacity:.72}
/* opções em lista: fio entre as linhas; quem está sob o cursor acende e engorda, como a lista de cases da home */
.dsb-opcoes{gap:0;border-bottom:1px solid var(--fio)}
.dsb-opcoes .dsb-op{border:0;border-top:1px solid var(--fio);padding:20px 52px 20px 2px;gap:18px;font-weight:450;font-size:clamp(1.0625rem,1.5vw,1.375rem);opacity:.66;
  transition:opacity .3s ease,font-weight .45s cubic-bezier(.22,1,.36,1),transform .45s cubic-bezier(.22,1,.36,1)}
.dsb-op .n{font-family:inherit;font-weight:500;font-stretch:100%;font-variation-settings:normal;font-size:.6875rem;letter-spacing:.12em;opacity:.6;min-width:2.2ch;font-variant-numeric:tabular-nums}
.dsb-op .ok{right:6px}
.dsb-multi .dsb-op .ok{right:6px}
/* faixas de investimento: pílulas de contorno */
.dsb-selos .dsb-op{border:1px solid rgb(243 240 234 / .32);border-radius:999px;padding:12px 20px;font-weight:600;font-size:.9375rem;opacity:.9;transition:background .2s,border-color .2s,color .2s,transform .3s cubic-bezier(.22,1,.36,1)}
@media (hover:hover){
  .dsb-trilha:hover{background:rgb(243 240 234 / .09);color:var(--papel);border-color:rgb(243 240 234 / .42);transform:translateY(-2px);box-shadow:none}
  .dsb-op:hover{background:transparent;color:var(--papel);border-color:var(--fio);transform:translateX(8px);box-shadow:none}
  .dsb-opcoes .dsb-op:hover{opacity:1;font-weight:650}
  .dsb-selos .dsb-op:hover{background:rgb(243 240 234 / .1);border-color:var(--papel);transform:translateY(-1px);opacity:1}
}
.dsb-op[aria-pressed="true"],.dsb-op[aria-pressed="true"]:hover{background:transparent;color:var(--papel);border-color:var(--fio)}
.dsb-opcoes .dsb-op[aria-pressed="true"]{opacity:1;font-weight:650}
.dsb-op[aria-pressed="true"] .ok path{stroke:var(--rosa-claro)}
.dsb-selos .dsb-op[aria-pressed="true"],.dsb-selos .dsb-op[aria-pressed="true"]:hover{background:var(--papel);color:var(--tinta);border-color:var(--papel);opacity:1}
.dsb .dsb-trilha:focus-visible,.dsb .dsb-op:focus-visible,.dsb .dsb-bt:focus-visible,.dsb .dsb-volta:focus-visible,.dsb .dsb-x:focus-visible,.dsb .dsb-sec:focus-visible{outline:2px solid var(--papel);outline-offset:3px}
.dsb-opcoes .dsb-op:focus-visible{opacity:1}
/* campos: linha fina que acende no foco */
.dsb-campo label{font-size:.6875rem;letter-spacing:.12em;opacity:.6}
.dsb-campo input,.dsb-campo textarea{color:var(--papel);border-bottom:1px solid rgb(243 240 234 / .4);caret-color:var(--rosa-claro)}
.dsb-campo input::placeholder,.dsb-campo textarea::placeholder{color:var(--papel);opacity:.45}
.dsb-campo input:focus,.dsb-campo textarea:focus{border-bottom-color:var(--papel);box-shadow:0 1px 0 0 var(--papel)}
.dsb-campo [aria-invalid="true"]{border-bottom-color:var(--rosa-claro);box-shadow:0 1px 0 0 var(--rosa-claro)}
.dsb-campo input:-webkit-autofill{-webkit-text-fill-color:var(--papel);transition:background-color 99999s}
.dsb-dica{opacity:.6}
.dsb-erro,.dsb-falha{color:#A8F0C4}
.dsb-optin input{border:1px solid rgb(243 240 234 / .5);border-radius:5px}
.dsb-optin input::after{border-left-color:var(--tinta);border-bottom-color:var(--tinta)}
.dsb-optin input:checked{background:var(--papel);border-color:var(--papel)}
.dsb-optin input:focus-visible{outline:2px solid var(--papel);outline-offset:3px}
/* botões: a mesma pílula da navegação (papel, 700, rosa no hover) */
.dsb-bt{font-size:.875rem;padding:14px 22px;border:0;background:var(--papel);color:var(--tinta)}
.dsb-bt:hover{background:var(--rosa);color:#fff;transform:translateY(-1px)}
.dsb-bt[aria-disabled="true"]{background:var(--papel);color:var(--tinta);opacity:.35}
.dsb-sec{font-size:.875rem;border:1px solid rgb(243 240 234 / .35);color:var(--papel)}
.dsb-sec:hover{background:rgb(243 240 234 / .1);border-color:var(--papel);transform:translateY(-1px)}
.dsb-sucesso .ok-t{color:var(--rosa-claro)}
.dsb-news .dsb-news-f button:hover{background:#70E59C;color:#fff;border-color:#70E59C}
.dsb-news .dsb-news-f button:focus-visible{outline:2px solid currentColor}
.dsb-news .dsb-news-f input:focus-visible{border-bottom-color:currentColor;box-shadow:0 1px 0 0 currentColor}
/* navegação em posição fixa: a caixa ocupa a altura toda, a barra fica presa no topo e a pergunta começa sempre no mesmo ponto */
.dsb{place-items:stretch center}
.dsb-caixa{height:100vh;height:100svh;max-height:none;padding-top:0}
.dsb-barra{position:sticky;top:0;z-index:3;margin:0 0 clamp(18px,5vh,56px);padding:clamp(20px,3.2vw,44px) 0 14px}
.dsb-barra[hidden]~.dsb-palco{padding-top:clamp(24px,4vw,56px)}
.dsb-palco{flex:1 0 auto}
@media(max-width:700px){
  .dsb-caixa{width:100%;padding:0 20px calc(22px + env(safe-area-inset-bottom,0px))}
  .dsb-barra{margin:0 -20px 18px;padding:calc(10px + env(safe-area-inset-top,0px)) 20px 14px;background:linear-gradient(rgb(11 32 27 / .96) 72%,rgb(11 32 27 / 0))}
  .dsb-barra[hidden]~.dsb-palco{padding-top:16px}
  .dsb-pergunta{font-size:clamp(1.625rem,7.4vw,2.25rem)}
  .dsb-opcoes .dsb-op{padding:18px 44px 18px 2px}
  .dsb-trilha{border-radius:18px}
}
@media (prefers-reduced-transparency:reduce){ .dsb-fundo{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgb(11 32 27 / .97)} }
/* tema verde na trilha: fundo verde, destaque menta com texto escuro */
.dsb{--rosa:#70E59C;--rosa-claro:#A8F0C4}
.dsb .dsb-bt:hover,.dsb .dsb-trilha:hover .dsb-bt,.dsb-news .dsb-news-f button:hover{color:#102C26}
`;
  function poeCSS(alvoHead, id, texto){ if(!alvoHead||alvoHead.querySelector('#'+id)) return; const s=document.createElement('style'); s.id=id; s.textContent=texto; alvoHead.appendChild(s); }
  poeCSS(document.head,'dsb-css',CSS);

  /* ---------- utilidades ---------- */
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const emailOk=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const foneOk=v=>v.replace(/\D/g,'').length>=10;
  let uid=0; const novoId=p=>p+(++uid);
  const SETA='<span class="seta" aria-hidden="true">➔</span>';
  const OK='<svg class="ok" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>';
  // título que sobe linha por linha (palavra por palavra)
  const palavras=t=>t.split(' ').map(w=>`<span class="pl"><span>${esc(w)}</span></span>`).join(' ');

  /* ---------- o modal ---------- */
  const raiz=document.createElement('div'); raiz.className='dsb'; raiz.id='dsb'; raiz.hidden=true;
  raiz.innerHTML=`<div class="dsb-fundo" data-fecha></div>
    <div class="dsb-caixa" role="dialog" aria-modal="true" aria-labelledby="dsbTit" tabindex="-1" data-lenis-prevent>
      <button class="dsb-x dsb-x-solto" type="button" data-fecha aria-label="Fechar"><b aria-hidden="true">×</b></button>
      <div class="dsb-barra" hidden>
        <button class="dsb-volta" type="button" data-volta><span aria-hidden="true">←</span> Voltar</button>
        <div class="dsb-prog" role="progressbar" aria-label="Progresso" aria-valuemin="1" aria-valuemax="4" aria-valuenow="1" aria-valuetext="Passo 1 de 4">
          <span class="t">Progresso</span><span class="q" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
        <button class="dsb-x" type="button" data-fecha aria-label="Fechar"><b aria-hidden="true">×</b><span class="dsb-vis">Fechar</span></button>
      </div>
      <div class="dsb-palco"></div>
      <p class="dsb-vis" aria-live="polite" id="dsbAnuncio"></p>
    </div>`;
  const caixa=raiz.querySelector('.dsb-caixa'), fundo=raiz.querySelector('.dsb-fundo'), palco=raiz.querySelector('.dsb-palco'),
        barra=raiz.querySelector('.dsb-barra'), xSolto=raiz.querySelector('.dsb-x-solto'), prog=raiz.querySelector('.dsb-prog'),
        quads=[...raiz.querySelectorAll('.dsb-prog .q i')], anuncio=raiz.querySelector('#dsbAnuncio');
  const monta=()=>{ if(!raiz.isConnected) document.body.appendChild(raiz); };

  // o estado: fica guardado enquanto a página está aberta (reabrir continua de onde parou); nada vai pro navegador
  let S={trilha:null, passo:-1, r:{}, contato:{}, news:false, origem:'modal', enviado:false};
  let aberto=false, gatilho=null, ocupado=false, trocando=false, abertoEm=0, inertes=[];

  function anunciar(t){ anuncio.textContent=''; setTimeout(()=>{ anuncio.textContent=t; },40); }
  function progresso(i){ prog.setAttribute('aria-valuenow',i+1); prog.setAttribute('aria-valuetext',`Passo ${i+1} de 4`);
    quads.forEach((q,k)=>{ const on=k<=i, era=q.style.getPropertyValue('--f')==='1';
      q.style.setProperty('--f',on?1:0);
      if(on&&!era) anima(q,[{transform:'scale(.4)'},{transform:'scale(1)'}],{duration:T.normal,easing:MOLA}); }); }

  /* ---------- telas ---------- */
  function telaInicio(){
    return `<div class="dsb-tela dsb-inicio" data-tela="inicio">
      <h2 class="dsb-titulo" id="dsbTit" tabindex="-1" data-entra>${palavras('DESOBVIANDO O FUTURO.')}</h2>
      <p class="dsb-sub" data-entra>Sua inteligência precisa da arquitetura certa.</p>
      <p class="dsb-instr" data-entra>Você está em nosso espaço restrito de triagem. Escolha a sua trilha para iniciarmos o diagnóstico:</p>
      <div class="dsb-trilhas" role="group" aria-label="Escolha a sua trilha">
        ${Object.entries(TRILHAS).map(([k,t])=>`<button type="button" class="dsb-trilha" data-trilha="${k}" data-entra>
          <span class="emo" aria-hidden="true">${t.emoji}</span><small>${t.rotulo}</small><b>${esc(t.nome)}</b><span class="d">${esc(t.desc)}</span></button>`).join('')}
      </div></div>`;
  }
  function telaPasso(){
    const tr=TRILHAS[S.trilha], p=tr.passos[S.passo], v=S.r[p.chave], idQ=novoId('dsbQ');
    let corpo='';
    if(p.tipo==='cartoes'||p.tipo==='selos'||p.tipo==='multi'){
      const multi=p.tipo==='multi', sel=multi?(v||[]):[v];
      corpo=`<div class="${p.tipo==='selos'?'dsb-selos':'dsb-opcoes'}${multi?' dsb-multi':''}" role="group" aria-labelledby="${idQ}" aria-describedby="${idQ}e">
        ${p.opcoes.map((o,i)=>`<button type="button" class="dsb-op" data-op="${esc(o)}" aria-pressed="${sel.includes(o)}" data-entra>
          ${p.tipo==='cartoes'?`<span class="n" aria-hidden="true">${i+1}.</span>`:''}<span>${esc(o)}</span>${OK}</button>`).join('')}</div>
        <p class="dsb-erro" id="${idQ}e" role="alert"></p>
        ${multi?`<div class="dsb-acoes" data-entra><button type="submit" class="dsb-bt" aria-describedby="${idQ}e">Continuar ${SETA}</button></div>`:''}`;
    } else if(p.tipo==='texto'||p.tipo==='area'){
      const idC=novoId('dsbC');
      corpo=`<div class="dsb-campo" data-entra><label for="${idC}">Sua resposta</label>
        ${p.tipo==='texto'?`<input id="${idC}" name="${p.chave}" type="text" autocomplete="off" value="${esc(v||'')}" aria-required="true" aria-describedby="${idQ} ${p.dica?idC+'d ':''}${idC}e">`
          :`<textarea id="${idC}" name="${p.chave}" rows="4" aria-required="true" aria-describedby="${idQ} ${idC}e">${esc(v||'')}</textarea>`}
        ${p.dica?`<p class="dsb-dica" id="${idC}d">${esc(p.dica)}</p>`:''}
        <p class="dsb-erro" id="${idC}e" role="alert"></p></div>
        <div class="dsb-acoes" data-entra><button type="submit" class="dsb-bt">Continuar ${SETA}</button></div>`;
    } else if(p.tipo==='final'){
      const idR=novoId('dsbR');   // a regra dos contatos fica à vista antes do erro
      const cs=p.campos.map(nome=>{ const c=CAMPOS[nome], id=novoId('dsbF'), val=S.contato[nome]||'', meio=nome!=='nome';
        return `<div class="dsb-campo" data-entra><label for="${id}">${c.rotulo}</label>
          <input id="${id}" name="${nome}" type="${c.tipo}" inputmode="${c.modo}" autocomplete="${c.auto}" value="${esc(val)}"${meio?'':' aria-required="true"'} aria-describedby="${meio?idR+' ':''}${id}e">
          <p class="dsb-erro" id="${id}e" role="alert"></p></div>`; });
      const idA=novoId('dsbF'), problema=S.trilha==='comercial';
      corpo=(problema?`<div class="dsb-campo" data-entra><label for="${idA}">Sua resposta</label><textarea id="${idA}" name="desafio" rows="3" aria-required="true" aria-describedby="${idQ} ${idA}e">${esc(v||'')}</textarea>
          <p class="dsb-erro" id="${idA}e" role="alert"></p></div>`:'')+
        `<p class="dsb-dica contato" id="${idR}" data-entra>${problema?'Deixa pelo menos um: e-mail ou WhatsApp.':'Seu nome e pelo menos um contato: e-mail ou WhatsApp.'}</p>
        <div class="dsb-dupla">${cs.join('')}</div>
        ${DESOBVIAR.newsletter?`<label class="dsb-optin" data-entra><input type="checkbox" name="news"${S.news?' checked':''}><span>${esc(OPTIN)}</span></label>`:''}
        <p class="dsb-falha" role="alert"></p>
        <div class="dsb-acoes" data-entra><button type="submit" class="dsb-bt envia">${SETA}<span>${esc(p.cta)}</span></button></div>`;
    }
    const pergunta=p.tipo==='final'&&S.trilha==='social'?'Contato':p.pergunta;
    return `<form class="dsb-tela dsb-passo" data-tela="passo" novalidate>
      <p class="dsb-kicker" data-entra>Passo ${S.passo+1}/4 · ${esc(p.titulo)}</p>
      <h2 class="dsb-pergunta" id="dsbTit" tabindex="-1" data-entra><span id="${idQ}">${esc(pergunta)}</span></h2>
      ${corpo}</form>`;
  }
  function telaSucesso(manual){
    return `<div class="dsb-tela dsb-sucesso" data-tela="sucesso">
      <h2 class="dsb-titulo" id="dsbTit" tabindex="-1" data-entra><span class="ok-t">${palavras('RECEBIDO.')}</span><br>${palavras('A INTELIGÊNCIA JÁ ESTÁ EM MOVIMENTO.')}</h2>
      <p class="dsb-corpo" data-entra>Analisamos as suas respostas sob a ótica do nosso modelo de diagnóstico. Em até 24 horas úteis, você receberá um Diagnóstico Preliminar de Insights diretamente no seu <span class="sq">WhatsApp/E-mail</span>.</p>
      ${manual?`<p class="dsb-nota" data-entra>Se o seu aplicativo de e-mail abriu com as respostas, é só enviar. Se não abriu, fala direto comigo: <a href="mailto:${DESOBVIAR.email}">${DESOBVIAR.email}</a> · <a href="https://wa.me/${DESOBVIAR.whatsapp}" target="_blank" rel="noopener">WhatsApp</a>.</p>`:''}
      <div class="dsb-acoes" data-entra>
        <button type="button" class="dsb-sec" data-ir="${DESOBVIAR.secoes.manifesto}"><span aria-hidden="true">📖</span> Ler o Manifesto</button>
        <button type="button" class="dsb-sec" data-ir="${DESOBVIAR.secoes.trajetoria}"><span aria-hidden="true">👤</span> Conhecer a Trajetória de Alan Goes</button>
      </div></div>`;
  }

  // troca de tela: a que sai termina antes da que entra (dir: 1 avança, -1 volta)
  async function mostra(html, dir=1, foco=true){
    const velha=palco.firstElementChild;
    trocando=true;
    try{ if(velha){ velha.inert=true; await anima(velha,[{opacity:0,transform:`translateX(${-dir*18}px)`}],{duration:T.rapido,easing:FIRME,fill:'forwards'}); } }
    finally{ trocando=false; }
    palco.innerHTML=html;
    const tela=palco.firstElementChild, partes=[...tela.querySelectorAll('[data-entra]')];
    caixa.scrollTop=0;
    partes.forEach((el,i)=>{
      anima(el,[{opacity:0,transform:`translate(${dir*14}px,10px)`},{opacity:1,transform:'none'}],{duration:T.normal+120,easing:MOLA,delay:60+i*45}); });
    tela.querySelectorAll('.dsb-titulo .pl>span').forEach((s,i)=>anima(s,[{transform:'translateY(105%)'},{transform:'none'}],{duration:T.lento,easing:SUAVE,delay:80+i*55}));
    const emEtapa=tela.dataset.tela==='passo';
    barra.hidden=!emEtapa; xSolto.hidden=emEtapa;
    if(emEtapa) progresso(S.passo);
    liga(tela);
    if(foco){ const h=tela.querySelector('#dsbTit'); if(h) h.focus({preventScroll:true}); }
    return tela;
  }

  function vaiPasso(i,dir){ S.passo=i; const tr=TRILHAS[S.trilha], p=tr.passos[i];
    anunciar(`${tr.nome}. Passo ${i+1} de 4: ${p.titulo}.`); return mostra(telaPasso(),dir); }
  function inicio(dir=-1){ S.passo=-1; anunciar('Escolha a sua trilha.'); return mostra(telaInicio(),dir); }

  function erro(el,msg,alvo){ if(!el) return; el.textContent=msg; if(alvo){ alvo.setAttribute('aria-invalid','true'); alvo.focus(); }
    anima(alvo||el,[{transform:'translateX(0)'},{transform:'translateX(-8px)'},{transform:'translateX(7px)'},{transform:'translateX(-4px)'},{transform:'translateX(3px)'},{transform:'translateX(0)'}],{duration:360,easing:'ease-out'}); }
  function limpaErros(tela){ tela.querySelectorAll('.dsb-erro').forEach(e=>e.textContent=''); tela.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid')); }

  function liga(tela){
    if(tela.dataset.tela==='inicio'){
      tela.querySelectorAll('[data-trilha]').forEach(b=>b.addEventListener('click',()=>{
        if(ocupado||trocando) return; ocupado=true;
        if(S.trilha!==b.dataset.trilha){ S.trilha=b.dataset.trilha; S.r={}; }
        anima(b,[{transform:'scale(.97)'},{transform:'scale(1)'}],{duration:T.normal,easing:MOLA});
        setTimeout(()=>vaiPasso(0,1).finally(()=>{ ocupado=false; }),rm?0:140); }));
      return;
    }
    if(tela.dataset.tela==='sucesso'){
      tela.querySelectorAll('[data-ir]').forEach(b=>b.addEventListener('click',()=>{ if(!aberto) return; const id=b.dataset.ir; fecha().then(()=>{ try{ window.__site.irSecao(id); }catch(e){} }); }));
      return;
    }
    const tr=TRILHAS[S.trilha], p=tr.passos[S.passo];
    // escolha única: marca, anima e segue
    if(p.tipo==='cartoes'||p.tipo==='selos'){
      tela.querySelectorAll('.dsb-op').forEach(b=>b.addEventListener('click',()=>{
        if(ocupado||trocando) return; ocupado=true;
        S.r[p.chave]=b.dataset.op;
        tela.querySelectorAll('.dsb-op').forEach(o=>o.setAttribute('aria-pressed',String(o===b)));
        anima(b,[{transform:'scale(.97)'},{transform:'scale(1)'}],{duration:T.normal,easing:MOLA});
        setTimeout(()=>vaiPasso(S.passo+1,1).finally(()=>{ ocupado=false; }),rm?0:300); }));
    }
    if(p.tipo==='multi'){
      tela.querySelectorAll('.dsb-op').forEach(b=>b.addEventListener('click',()=>{
        const lista=new Set(S.r[p.chave]||[]); const on=!lista.has(b.dataset.op); on?lista.add(b.dataset.op):lista.delete(b.dataset.op);
        S.r[p.chave]=p.opcoes.filter(o=>lista.has(o)); b.setAttribute('aria-pressed',String(on));
        anima(b,[{transform:'scale(.96)'},{transform:'scale(1)'}],{duration:T.normal,easing:MOLA});
        limpaErros(tela); }));
    }
    // texto: guarda enquanto digita
    tela.querySelectorAll('input:not([type=checkbox]),textarea').forEach(c=>c.addEventListener('input',()=>{
      c.removeAttribute('aria-invalid'); const e=tela.querySelector('#'+c.id+'e'); if(e) e.textContent='';
      if(c.name in CAMPOS) S.contato[c.name]=c.value; else S.r[c.name]=c.value; }));
    tela.querySelectorAll('textarea').forEach(t=>t.addEventListener('keydown',e=>{ if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){ e.preventDefault(); tela.requestSubmit(); } }));
    const opt=tela.querySelector('input[name=news]'); if(opt) opt.addEventListener('change',()=>{ S.news=opt.checked; });
    tela.addEventListener('submit',e=>{ e.preventDefault(); if(ocupado||trocando) return; limpaErros(tela);
      if(p.tipo==='multi'){ if(!(S.r[p.chave]||[]).length){ erro(tela.querySelector('.dsb-erro'),'Escolhe pelo menos uma opção.'); tela.querySelector('.dsb-op').focus(); return; } return vaiPasso(S.passo+1,1); }
      if(p.tipo==='texto'||p.tipo==='area'){ const c=tela.querySelector('[name="'+p.chave+'"]'), v=(c.value||'').trim();
        if(v.length<2) return erro(tela.querySelector('#'+c.id+'e'),'Escreve aqui pra seguir.',c); S.r[p.chave]=v; return vaiPasso(S.passo+1,1); }
      if(p.tipo==='final') return finaliza(tela);
    });
  }

  /* ---------- envio ---------- */
  function resumo(){ const tr=TRILHAS[S.trilha], L=[`Trilha: ${tr.nome}`];
    tr.passos.forEach(p=>{ if(p.tipo==='final'){ if(S.trilha==='comercial') L.push(`Problema nº 1: ${S.r.desafio||''}`); return; }
      const v=S.r[p.chave]; L.push(`${p.titulo}: ${Array.isArray(v)?v.join(', '):(v||'')}`); });
    const c=S.contato; if(c.nome) L.push(`Nome/Pronomes: ${c.nome}`); if(c.email) L.push(`E-mail: ${c.email}`); if(c.whatsapp) L.push(`WhatsApp: ${c.whatsapp}`);
    if(DESOBVIAR.newsletter) L.push(`Quero receber os ensaios: ${S.news?'sim':'não'}`); return L.join('\n'); }
  function pacote(){ const tr=TRILHAS[S.trilha], respostas={};
    tr.passos.forEach(p=>{ if(p.tipo!=='final') respostas[p.chave]=S.r[p.chave]; }); if(S.trilha==='comercial') respostas.desafio=S.r.desafio||'';
    return {tipo:'triagem', trilha:S.trilha, trilha_nome:tr.nome, respostas, contato:{nome:S.contato.nome||'', email:S.contato.email||'', whatsapp:S.contato.whatsapp||''},
      newsletter:!!S.news, origem:S.origem, enviado_em:new Date().toISOString()}; }
  // abre um e-mail pronto (sem servidor): um link clicado, sem tirar a página do lugar
  function abreEmail(assunto,corpo){ const a=document.createElement('a');
    a.href='mailto:'+DESOBVIAR.email+'?subject='+encodeURIComponent(assunto)+'&body='+encodeURIComponent(corpo); a.rel='noopener'; a.style.display='none';
    document.body.appendChild(a); a.click(); a.remove(); }
  async function posta(url,dados){ const ac=new AbortController(), t=setTimeout(()=>ac.abort(),12000);
    try{ const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(dados),signal:ac.signal}); return r.ok; }
    catch(e){ return false; } finally{ clearTimeout(t); } }

  async function finaliza(tela){
    const tr=TRILHAS[S.trilha], get=n=>tela.querySelector('[name="'+n+'"]');
    const campos={desafio:get('desafio'), nome:get('nome'), email:get('email'), whatsapp:get('whatsapp')};
    Object.keys(campos).forEach(k=>{ const c=campos[k]; if(!c) return; const v=c.value.trim(); if(k==='desafio') S.r.desafio=v; else S.contato[k]=v; });
    S.news=!!(get('news')&&get('news').checked);
    const erroDe=c=>tela.querySelector('#'+c.id+'e');
    // validação: a primeira coisa errada recebe o foco
    if(campos.desafio&&S.r.desafio.length<2) return erro(erroDe(campos.desafio),'Me conta o problema pra eu começar.',campos.desafio);
    if(campos.nome&&S.contato.nome.length<2) return erro(erroDe(campos.nome),'Como eu te chamo?',campos.nome);
    const e=S.contato.email||'', w=S.contato.whatsapp||'';
    if(!e&&!w) return erro(erroDe(campos.email),'Deixa um e-mail ou um WhatsApp pra eu te responder.',campos.email);
    if(e&&!emailOk(e)) return erro(erroDe(campos.email),'Esse e-mail não parece completo.',campos.email);
    if(w&&!foneOk(w)) return erro(erroDe(campos.whatsapp),'Confere o número, com DDD.',campos.whatsapp);
    const bt=tela.querySelector('.envia'), falha=tela.querySelector('.dsb-falha'); falha.textContent='';
    ocupado=true; bt.dataset.estado='indo'; bt.setAttribute('aria-busy','true');
    let manual=false, ok=true;
    if(DESOBVIAR.envio.triagem) ok=await posta(DESOBVIAR.envio.triagem,pacote());
    else { manual=true; abreEmail(`bora desobviar? · ${tr.nome}`,resumo()); }
    ocupado=false; delete bt.dataset.estado; bt.removeAttribute('aria-busy');
    if(!ok){ falha.innerHTML=`Não consegui enviar agora. Tenta de novo ou fala direto: <a href="mailto:${DESOBVIAR.email}">${DESOBVIAR.email}</a> · <a href="https://wa.me/${DESOBVIAR.whatsapp}" target="_blank" rel="noopener">WhatsApp</a>.`; return; }
    S.enviado=!manual; anunciar('Recebido.'); progresso(3);
    await mostra(telaSucesso(manual),1);
  }

  /* ---------- abrir e fechar ---------- */
  function trava(on){ const h=document.documentElement;
    h.style.scrollbarGutter=(on&&innerWidth>h.clientWidth)?'stable':'';   // barra de rolagem fixa (Windows): o site atrás não pula
    h.classList.toggle('dsb-trava',on); try{ window.__site&&window.__site.trava&&window.__site.trava(on); }catch(e){} }
  function isola(on){
    if(on){ inertes=[...document.body.children].filter(el=>el!==raiz&&!el.inert&&el.tagName!=='SCRIPT'&&el.tagName!=='STYLE'); inertes.forEach(el=>{ el.inert=true; }); }
    else { inertes.forEach(el=>{ el.inert=false; }); inertes=[]; } }
  async function abre(o={}){
    if(aberto) return; monta(); aberto=true;
    gatilho=o.gatilho||document.activeElement; while(gatilho&&gatilho.shadowRoot&&gatilho.shadowRoot.activeElement) gatilho=gatilho.shadowRoot.activeElement;
    S.origem=o.origem||'modal';
    if(o.trilha&&TRILHAS[o.trilha]&&!(S.trilha===o.trilha&&S.passo>=0&&!S.enviado)){ S.trilha=o.trilha; S.r={}; S.passo=0; S.enviado=false; }
    if(S.enviado){ S={trilha:o.trilha&&TRILHAS[o.trilha]?o.trilha:null,passo:o.trilha&&TRILHAS[o.trilha]?0:-1,r:{},contato:S.contato,news:false,origem:S.origem,enviado:false}; }   // depois de enviado, recomeça (mantém o contato)
    raiz.hidden=false; abertoEm=performance.now(); trava(true); isola(true);
    const largo=matchMedia('(min-width:701px)').matches;
    anima(fundo,[{opacity:0},{opacity:1}],{duration:T.normal,easing:FIRME});
    anima(caixa,largo?[{opacity:0,transform:'translateY(26px) scale(.98)'},{opacity:1,transform:'none'}]:[{transform:'translateY(100%)'},{transform:'none'}],{duration:T.lento,easing:MOLA});
    palco.innerHTML='';   // a tela da vez anterior não reaparece saindo
    if(S.trilha&&S.passo>=0) await vaiPasso(S.passo,1); else await inicio(1);
  }
  async function fecha(){
    if(!aberto) return; aberto=false;
    const largo=matchMedia('(min-width:701px)').matches;
    // um quadro só: parte de onde a caixa está (fechar no meio da abertura não dá clarão)
    await Promise.all([anima(fundo,[{opacity:0}],{duration:T.normal,easing:FIRME,fill:'forwards'}),
      anima(caixa,largo?[{opacity:0,transform:'translateY(18px) scale(.985)'}]:[{transform:'translateY(100%)'}],{duration:T.normal,easing:FIRME,fill:'forwards'})]);
    raiz.hidden=true; caixa.getAnimations&&caixa.getAnimations().forEach(a=>a.cancel()); fundo.getAnimations&&fundo.getAnimations().forEach(a=>a.cancel());
    caixa.style.opacity=fundo.style.opacity='';   // o movimento reduzido grava o último quadro inline
    isola(false); trava(false);
    try{ if(gatilho&&gatilho.isConnected&&gatilho.focus) gatilho.focus({preventScroll:true}); }catch(e){}
  }

  // o modal não deixa os gestos e as teclas vazarem pro site (Esc do site volta pra home; setas trocam de case; o arraste puxa)
  ['keydown','wheel','touchstart','touchmove','touchend','pointerdown'].forEach(t=>raiz.addEventListener(t,e=>{ e.stopPropagation(); },{passive:true}));
  raiz.addEventListener('keydown',e=>{
    if(e.key==='Tab'){ // reserva do inert: o foco gira dentro da caixa
      const f=[...caixa.querySelectorAll('button:not([disabled]),[href],input,textarea,select,[tabindex]:not([tabindex="-1"])')].filter(el=>!el.closest('[hidden]')&&el.offsetParent!==null);
      if(!f.length) return; const a=f[0], z=f[f.length-1];
      if(e.shiftKey&&(document.activeElement===a||document.activeElement===caixa)){ e.preventDefault(); z.focus(); }
      else if(!e.shiftKey&&document.activeElement===z){ e.preventDefault(); a.focus(); } } });
  addEventListener('keydown',e=>{ if(!aberto) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); fecha(); return; }
    if(!raiz.contains(e.target)) e.stopImmediatePropagation(); },true);
  raiz.addEventListener('click',e=>{
    if(e.target===fundo&&performance.now()-abertoEm<400) return;   // o 2º clique de um duplo clique no gatilho cai no fundo
    if(e.target.closest('[data-fecha]')){ e.preventDefault(); fecha(); return; }
    if(e.target.closest('[data-volta]')){ e.preventDefault(); if(ocupado||trocando) return; if(S.passo>0) vaiPasso(S.passo-1,-1); else inicio(-1); } });

  /* ---------- os gatilhos ---------- */
  // qualquer [data-desobviar] da página (o núcleo chama abre() pelo "bora desobviar?" do topo e dos cases)
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-desobviar]'); if(!b) return; e.preventDefault(); abre({origem:b.dataset.desobviar||'modal', trilha:b.dataset.trilha, gatilho:b}); });

  /* ---------- newsletter ---------- */
  function blocoNews(origem){
    const id=novoId('dsbN'), sec=document.createElement('aside'); sec.className='dsb-news'; sec.setAttribute('aria-labelledby',id+'t');
    sec.innerHTML=`<div class="dsb-news-in"><div><h2 class="dsb-news-t" id="${id}t">SOBERANIA CRIATIVA NA SUA CAIXA DE ENTRADA</h2>
      <p class="dsb-news-s">Ensaios quinzenais sobre design periférico, decolonialidade e cultura. Sem spam.</p></div>
      <form class="dsb-news-f" novalidate>
        <label class="dsb-vis" for="${id}e">Seu e-mail</label>
        <input id="${id}e" name="email" type="email" inputmode="email" autocomplete="email" placeholder="Digite seu e-mail" aria-describedby="${id}m" required>
        <button type="submit">Assinar Newsletter <span aria-hidden="true">→</span></button>
        <p class="dsb-news-m" id="${id}m" role="status" aria-live="polite"></p>
      </form></div>`;
    const f=sec.querySelector('form'), inp=sec.querySelector('input'), msg=sec.querySelector('.dsb-news-m'), bt=sec.querySelector('button');
    inp.addEventListener('input',()=>{ inp.removeAttribute('aria-invalid'); msg.textContent=''; });
    // as setas e o Esc do site não podem sair daqui (dentro do case o alvo vira o host e o site trocaria de case)
    f.addEventListener('keydown',e=>e.stopPropagation());
    f.addEventListener('submit',async e=>{ e.preventDefault(); const v=inp.value.trim();
      if(!emailOk(v)){ inp.setAttribute('aria-invalid','true'); msg.textContent='Esse e-mail não parece completo.'; inp.focus();
        anima(inp,[{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}],{duration:300,easing:'ease-out'}); return; }
      bt.disabled=true;
      let ok=true, manual=false;
      if(DESOBVIAR.envio.newsletter) ok=await posta(DESOBVIAR.envio.newsletter,{tipo:'newsletter',email:v,origem,enviado_em:new Date().toISOString()});
      else { manual=true; abreEmail('Quero receber os ensaios do mundinhoalan',`E-mail: ${v}\nOrigem: ${origem}`); }
      bt.disabled=false;
      if(!ok){ msg.textContent='Não consegui assinar agora. Tenta de novo daqui a pouco.'; return; }
      msg.textContent=manual?'Se o seu aplicativo de e-mail abriu, é só enviar. Se não abriu, escreve pra '+DESOBVIAR.email+'.':'Pronto: você está na lista.';
      if(!manual) inp.value=''; anima(msg,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:T.normal,easing:MOLA}); });
    return sec;
  }
  // raiz: o document da página do case (proxy do shadow root) ou o document do site; antes: onde entra
  function newsletter(d,origem,antes){
    if(!DESOBVIAR.newsletter) return;
    try{ const fichas=d.querySelectorAll('.ficha'), alvo=antes||fichas[fichas.length-1];   // no case: a ficha técnica (sempre a última coisa)
      if(!alvo||!alvo.parentNode) return;
      if(alvo.parentNode.querySelector(':scope > .dsb-news')) return;
      if(d!==document) poeCSS(d.head,'dsb-news-css',CSS_NEWS);
      const b=blocoNews(origem); alvo.parentNode.insertBefore(b,alvo);
      if(d!==document){ const cs=getComputedStyle(alvo); if(cs.backgroundColor&&!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)){ b.style.background=cs.backgroundColor; b.style.color=cs.color; } }
      legivel(b);
    }catch(e){ console.warn('newsletter',e); } }
  // a faixa herda a cor do lugar onde entra; se o texto ou o foco não aparecem contra o fundo de verdade, troca pra tinta ou papel
  const rgb=s=>{ const m=String(s).match(/[\d.]+/g); return m&&m.length>=3?{r:+m[0],g:+m[1],b:+m[2],a:m.length>3?+m[3]:1}:null; };
  const lum=c=>{ const f=v=>{ v/=255; return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4); }; return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b); };
  const contraste=(a,b)=>{ const x=lum(a), y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  function fundoDe(el){ for(let e=el;e;e=e.parentElement||(e.getRootNode&&e.getRootNode().host)||null){ const c=rgb(getComputedStyle(e).backgroundColor); if(c&&c.a>.9) return c; } return null; }
  function legivel(b){ const bg=fundoDe(b), cor=rgb(getComputedStyle(b).color); if(!bg||!cor) return;
    const TINTA={r:31,g:23,b:18}, PAPEL={r:243,g:240,b:234}, ROXO={r:122,g:60,b:255};
    let usa=cor;
    if(contraste(cor,bg)<4.5){ usa=contraste(TINTA,bg)>=contraste(PAPEL,bg)?TINTA:PAPEL; b.style.color=`rgb(${usa.r},${usa.g},${usa.b})`; }
    if(contraste(ROXO,bg)<3) b.style.setProperty('--dsb-roxo',`rgb(${usa.r},${usa.g},${usa.b})`); }

  /* ---------- o site: rodapés e rota ---------- */
  function rodapes(){
    const fim=document.querySelector('#contato footer.fim'); if(fim) newsletter(document,'rodape',fim);
    const tds=document.querySelector('#tds-fecho .tds-rodape'); if(tds) newsletter(document,'pra-todes',tds);
  }
  // #triagem (e #bora-desobviar) abrem o modal; a pasta desobviar/ (noindex) leva pra cá. Espera a abertura do site sair.
  // #desobviar e #sobre (o link do manifesto nos e-mails) levam pra seção do site.
  function rota(){ const h=location.hash, triagem=/^#(triagem|bora-desobviar)$/.test(h), secao=/^#(desobviar|sobre)$/.test(h);
    if(!triagem&&!secao) return;
    const t0=Date.now(), vai=()=>{ if(!(document.body.classList.contains('pronto')||Date.now()-t0>9000)) return setTimeout(vai,200);
      if(triagem) abre({origem:'rota'}); else try{ window.__site.irSecao(h.slice(1)); }catch(e){} }; vai(); }
  addEventListener('hashchange',rota);
  const pronto=()=>{ rodapes(); rota(); };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',pronto); else pronto();

  window.__desobviar={ abrir:abre, fechar:fecha, newsletter, aberto:()=>aberto, config:DESOBVIAR };
})();
