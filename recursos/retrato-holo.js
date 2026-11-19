/* retrato holográfico 3D (v116) · a foto do sobre vira uma figurinha holográfica de vinil, com profundidade
   O retrato já é feito em planos (retratoVivo, no index): fundo da foto → rabiscos de trás → o Alan recortado →
   rabiscos da frente → brincadeiras nos olhos, num cartão que inclina com o mouse e respira sozinho. Aqui entram dois
   canvas WebGL nesses mesmos lugares, e os dois leem a mesma inclinação que move o cartão e os rabiscos:
   - FUNDO (no lugar do .holo, embaixo dos rabiscos de trás): o vinil da v114, glitter de triângulos irregulares com
     arco-íris só como cor, sobre uma placa do fundo já sem o Alan (o que aparece atrás dele quando ele se desloca).
   - EU (no lugar do img.recorte): o recorte do Alan com profundidade de verdade. O mapa (Depth Anything v2, gerado em
     _ferramentas-exportacao/retrato-holo/gera.py → recursos/retrato-holo-dados.js) desloca cada ponto conforme a
     distância (o alto da cabeça mais que os pés) e dá o relevo: foil holográfico limpo, sem glitter, que aparece mais
     nas partes claras (como foil sob tinta branca de figurinha), brilho de laminado e um fio de arco-íris na borda.
   - nos dois: casca de laranja do laminado (textura tátil que só aparece no brilho) e uma faixa de reflexo.
   No celular o giroscópio entra na mesma inclinação (no iPhone, o primeiro toque na foto pede a permissão).
   Desenha só quando a inclinação muda (a ~30 quadros quando ela anda devagar); fora da tela, nada. Com "reduzir
   movimento": sem paralaxe e sem giroscópio. Sem WebGL ou sem os dados, fica tudo como na v115 (CSS + recorte).
   Quem mais anda junto com o Alan (as brincadeiras nos olhos, a colagem) lê window.__retrato3d.desl(d). */
(function(){
  const fig=document.querySelector('#reader .retrato'); if(!fig) return;
  const camada=fig.querySelector('.holo'), dados=window.__retratoHolo;
  const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches, toque=matchMedia('(pointer: coarse)').matches;
  // ajuste fino
  //  flocos: triângulos na altura da foto (mais = menores) · cor: arco-íris do fundo (0,15 discreto · 0,24 marcado)
  //  corAlan: foil no Alan · par: paralaxe (fração da largura da foto) · foco: profundidade que fica parada
  //  (0 = fundo, 1 = alto da cabeça) · relevo: quanto o mapa vira normal · brilho: laminado · tatil: casca de laranja
  const AJUSTE={flocos:150, cor:.24, corAlan:.3, par:.04, foco:.36, relevo:5., brilho:.5, tatil:.35};
  const OLHOS=[[310/800,431/1066],[423/800,398/1066]];          // os mesmos pontos das brincadeiras nos olhos

  // reserva em CSS: o brilho do .holo segue o ponteiro pelas variáveis da figura (vale até o WebGL subir)
  let alvoCss=null; const css=e=>{ const r=fig.getBoundingClientRect(); return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]; };

  const VS='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const COMUM=`precision highp float;
varying vec2 v;
uniform sampler2D uProf;
uniform vec4 uCapa;      // retângulo da foto dentro do canvas (object-fit:cover), em frações: xy início, zw tamanho
uniform vec2 uLuz,uIncl; // luz e inclinação, -1..1
uniform float uAsp,uT,uPar,uFoco,uTatil;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
vec3 arco(float x){return .5+.5*cos(6.2831853*(x+vec3(0.,.33,.67)));}
vec3 croma(vec3 c){return c-dot(c,vec3(.299,.587,.114));}
float prof(vec2 u){return texture2D(uProf,u).r;}
vec2 desl(float d){return uIncl*(uFoco-d)*uPar*vec2(1.,.75);}      // quem está perto anda contra a inclinação
vec2 noAlan(vec2 iu){vec2 s=iu;for(int i=0;i<3;i++)s=iu-desl(prof(s));return s;}   // ponto da foto que cai aqui
vec2 casca(){vec2 pc=vec2(v.x*uAsp,v.y)*230.;return (vec2(ru(pc),ru(pc+19.7))-.5)*uTatil;}   // laminado tátil
vec3 reflexo(vec3 c,vec2 k){float fx=dot(v,vec2(.62,.78))-.55+uIncl.x*.55+uIncl.y*.4+(k.x+k.y)*.06;
  float f=exp(-fx*fx*22.)*(.01+.05*min(1.,length(uIncl)));return 1.-(1.-clamp(c,0.,1.))*(1.-vec3(f));}
`;
  const FS_FUNDO=COMUM+`
uniform sampler2D uPlaca,uMasc;
uniform float uFlocos,uCor;
const float F=.3660254,G=.2113249;
vec2 vert(vec2 c){return c-(c.x+c.y)*G+(h22(c)-.5)*.42;}          // vértice da rede, desentortado e deslocado ao acaso
float ar(vec2 a,vec2 b,vec2 p){return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);}
void main(){
  vec2 iu=(v-uCapa.xy)/uCapa.zw, sF=iu-desl(0.);
  vec3 base=texture2D(uPlaca,sF).rgb;
  // atrás do Alan (o canvas dele cobre): não gasta o glitter
  if(texture2D(uMasc,noAlan(iu)).a<.003){gl_FragColor=vec4(base,1.);return;}
  vec2 vf=v+(sF-iu)*uCapa.zw;                                      // o glitter anda junto com o plano do fundo
  vec2 p=vec2(vf.x*uAsp,vf.y)*uFlocos, s=floor(p+(p.x+p.y)*F), id=s*2.; float borda=1.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 c=s+vec2(i,j), a=vert(c), b=vert(c+1.);
    for(int k=0;k<2;k++){
      vec2 d=vert(c+(k==0?vec2(1,0):vec2(0,1)));
      vec2 t1=k==0?d:b, t2=k==0?b:d;
      float e0=ar(a,t1,p),e1=ar(t1,t2,p),e2=ar(t2,a,p);
      if((e0>=0.&&e1>=0.&&e2>=0.)||(e0<=0.&&e1<=0.&&e2<=0.)){
        id=c*2.+float(k);
        borda=min(min(abs(e0)/length(t1-a),abs(e1)/length(t2-t1)),abs(e2)/length(a-t2));
      }
    }
  }
  vec2 r=h22(id); float r3=h12(id+7.31);
  vec2 incl=(r-.5)*1.25;
  vec3 n=normalize(vec3(incl,1.)), L=normalize(vec3(uLuz*.9+vec2(-.25,.3),1.)), H=normalize(L+vec3(0,0,1));
  float tw=TWINKLE;
  float esp=pow(max(dot(n,H),0.),22.)*tw;                           // o floco que encara a luz acende
  float fase=dot(vf,vec2(1.1,-.75))*1.7+dot(uLuz,vec2(1.1,.8))*.9+dot(incl,vec2(.6,.4))*.5;
  vec3 fc=arco(fase+(r.x-.5)*.12);
  float cara=smoothstep(.6,1.,dot(n,H));
  vec3 col=base+croma(fc)*(uCor+.12*cara);                          // arco-íris só como cor: a luz do fundo fica
  col*=1.+(r3-.5)*.22;
  col=1.-(1.-clamp(col,0.,1.))*(1.-mix(vec3(1.),fc,.55)*.9*esp);   // brilho do floco em tela (nunca estoura)
  col*=1.-.07*(1.-smoothstep(.0,.06,borda));                        // fresta leve entre os triângulos
  gl_FragColor=vec4(reflexo(col,casca()),1.);
}`;
  const FS_EU=COMUM+`
uniform sampler2D uEu;   // o recorte do Alan (cor + alfa)
uniform vec2 uTexel;
uniform float uCorAlan,uRelevo,uBrilho;
void main(){
  vec2 iu=(v-uCapa.xy)/uCapa.zw, sA=noAlan(iu);
  vec4 eu=texture2D(uEu,sA);
  if(eu.a<.004){gl_FragColor=vec4(0.);return;}
  // relevo tirado da profundidade: o fino (base de 1,25 texel, sem degrau de 8 bits) dá o brilho; o largo (6 texels)
  // dá a forma do corpo, que é o que guia o foil (assim o arco-íris corre em faixas limpas, sem manchar o rosto)
  vec2 t=uTexel*1.25, T=uTexel*6., k=casca();
  float gx=prof(sA+vec2(t.x,0.))-prof(sA-vec2(t.x,0.)), gy=prof(sA+vec2(0.,t.y))-prof(sA-vec2(0.,t.y));
  float Gx=prof(sA+vec2(T.x,0.))-prof(sA-vec2(T.x,0.)), Gy=prof(sA+vec2(0.,T.y))-prof(sA-vec2(0.,T.y));
  vec3 N=normalize(vec3(-gx*uRelevo,-gy*uRelevo,1.)+vec3(k*.35,0.));
  vec3 Nl=normalize(vec3(-Gx*uRelevo*.22,-Gy*uRelevo*.22,1.));
  // luz de lado (de cima à esquerda, andando com a inclinação): o que é chapado não brilha, só o que encara a luz
  vec2 az=vec2(-.55,-.5)+uLuz*.9; vec3 L=normalize(vec3(normalize(az+vec2(1e-4))*.85,.55)), H=normalize(L+vec3(0,0,1));   // ~33° de altura, gira com o ponteiro
  float lum=dot(eu.rgb,vec3(.299,.587,.114));
  // foil sob a impressão: mais nas partes claras (regata, pele com luz), em faixas que correm com a inclinação
  float fase=dot(sA,vec2(1.5,-.95))*1.3+dot(Nl.xy,vec2(1.2,.8))*1.1+dot(uIncl,vec2(1.2,.9))*1.25;
  vec3 fc=arco(fase);
  float foil=smoothstep(.2,.8,lum), lobo=pow(max(dot(Nl,H),0.),10.);
  vec3 c=eu.rgb+croma(fc)*uCorAlan*foil*(.25+.95*lobo);
  c*=1.+(dot(N,L)-dot(vec3(0,0,1),L))*.08;                          // o volume, de leve
  float esp=pow(max(dot(N,H),0.),40.)*uBrilho;
  c=1.-(1.-clamp(c,0.,1.))*(1.-mix(vec3(1.),fc,.4)*(esp*(.35+.65*foil)+lobo*.12*foil*min(1.,length(uIncl)*1.5)));
  // borda: um fio de arco-íris que só acende com a figurinha inclinada
  float fio=eu.a*(1.-eu.a)*4.*min(1.,length(uIncl)*1.4);
  c=mix(c,c+croma(arco(fase+.25))*.5,fio*.6);
  c=reflexo(c,k);
  gl_FragColor=vec4(c*eu.a,eu.a);
}`;

  const TW=reduz?'1.':'(.85+.15*sin(uT*(1.3+r3*2.)+r.y*6.283))';
  let fundo=null, eu=null, visivel=false, dentro=false, laco=0, t0=performance.now(), ult=0, escala=1, pronto=false;
  const REPOUSO=[.25,-.2];
  let incl=[9,9], atual=[0,0];
  let olhos=null, recorte=null, dOlhos=.9, olhoDx='', caixa=[1,1];
  const ouvintes=[];                                                // quem redesenha junto (a colagem viva)

  // um contexto por canvas, com o mesmo jeito de subir programa e textura
  function contexto(cls, opaco, fonte, nomes){
    const cv=document.createElement('canvas'); cv.className='holo-gl '+cls; cv.setAttribute('aria-hidden','true');
    const gl=cv.getContext('webgl',{alpha:!opaco,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl) throw new Error('sem WebGL');
    const sh=(t,src)=>{ const s=gl.createShader(t); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pg=gl.createProgram(); gl.attachShader(pg,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,fonte)); gl.linkProgram(pg);
    if(!gl.getProgramParameter(pg,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pg));
    gl.useProgram(pg);
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(pg,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    const U={}; ['uProf','uCapa','uLuz','uIncl','uAsp','uT','uPar','uFoco','uTatil'].concat(nomes).forEach(n=>U[n]=gl.getUniformLocation(pg,n));
    gl.uniform1f(U.uPar,reduz?0:AJUSTE.par); gl.uniform1f(U.uFoco,AJUSTE.foco); gl.uniform1f(U.uTatil,AJUSTE.tatil);
    let unid=0;
    const tex=(img,nome)=>{ const t=gl.createTexture(), u=unid++; gl.activeTexture(gl.TEXTURE0+u); gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img); gl.uniform1i(U[nome],u); };
    cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); desliga(); iniciado=false; });
    cv.addEventListener('webglcontextrestored',()=>{ if(visivel) inicia(); });
    return {cv,gl,U,tex};
  }
  function desliga(){ pronto=false; fig.classList.remove('holo-ok'); if(recorte) recorte.style.visibility=''; if(olhos) olhos.style.transform='';
    [fundo,eu].forEach(c=>{ if(c) c.cv.remove(); }); fundo=eu=null; window.__retrato3d=null; }

  const carrega=url=>new Promise((ok,erro)=>{ const im=new Image(); im.onload=()=>ok(im); im.onerror=erro; im.src=url; });
  async function sobe(mascUrl){
    recorte=fig.querySelector('img.recorte'); olhos=fig.querySelector('.olhos');
    if(!recorte) return;                                             // o retrato vivo ainda não montou os planos
    const [masc,prof,placa]=await Promise.all([carrega(mascUrl),carrega(dados.prof),carrega(dados.placa)]);
    if(!recorte.complete) await new Promise(r=>recorte.addEventListener('load',r,{once:true}));
    // profundidade nos olhos: as brincadeiras andam junto com eles
    let lerProf=()=>.6;
    try{ const c=document.createElement('canvas'); c.width=prof.naturalWidth; c.height=prof.naturalHeight; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(prof,0,0);
      const px=g.getImageData(0,0,c.width,c.height).data, PW=c.width, PH=c.height;
      lerProf=(x,y)=>px[(Math.min(PH-1,Math.max(0,Math.round(y*PH)))*PW+Math.min(PW-1,Math.max(0,Math.round(x*PW))))*4]/255;
      dOlhos=OLHOS.reduce((s,[x,y])=>s+lerProf(x,y),0)/OLHOS.length; }catch(e){}
    fundo=contexto('fundo',true,FS_FUNDO.replace('TWINKLE',TW),['uPlaca','uMasc','uFlocos','uCor']);
    fundo.tex(placa,'uPlaca'); fundo.tex(masc,'uMasc'); fundo.tex(prof,'uProf');
    fundo.gl.uniform1f(fundo.U.uFlocos,AJUSTE.flocos); fundo.gl.uniform1f(fundo.U.uCor,AJUSTE.cor);
    eu=contexto('eu',false,FS_EU,['uEu','uTexel','uCorAlan','uRelevo','uBrilho']);
    eu.tex(recorte,'uEu'); eu.tex(prof,'uProf');
    eu.gl.uniform2f(eu.U.uTexel,1/prof.naturalWidth,1/prof.naturalHeight); eu.gl.uniform1f(eu.U.uCorAlan,AJUSTE.corAlan);
    eu.gl.uniform1f(eu.U.uRelevo,AJUSTE.relevo); eu.gl.uniform1f(eu.U.uBrilho,AJUSTE.brilho);
    eu.cv.style.zIndex='2';                                          // o lugar do recorte, entre os rabiscos
    fig.insertBefore(fundo.cv,camada); fig.insertBefore(eu.cv,recorte);
    recorte.style.visibility='hidden'; fig.classList.add('holo-ok'); pronto=true;
    // pra quem anda junto com o Alan: deslocamento em px (na caixa da foto) de um ponto com profundidade d
    window.__retrato3d={ prof:lerProf, desl:d=>reduz?[0,0]:[atual[0]*(AJUSTE.foco-d)*AJUSTE.par*caixa[0], atual[1]*(AJUSTE.foco-d)*AJUSTE.par*.75*caixa[1]],
      ouvir:f=>ouvintes.push(f), pedeGiro:()=>pedePermissao&&toque&&!reduz&&performance.now()-giroUlt>2000 };
    tPronto=performance.now(); medir(); pede();
  }
  // os canvas ocupam a mesma caixa da <img> (top -9%, 118%); a foto entra como no object-fit:cover 50% 40%
  function medir(){
    if(!pronto) return;
    const w=fig.clientWidth, h=fig.clientHeight*1.18, d=Math.min(devicePixelRatio||1,2), lim=Math.sqrt((toque?.9e6:1.3e6)/(w*h*d*d));
    const k=d*Math.min(1,lim)*escala, iw=recorte.naturalWidth||3, ih=recorte.naturalHeight||4, e=Math.max(w/iw,h/ih), dw=iw*e, dh=ih*e;
    caixa=[dw,dh];
    [fundo,eu].forEach(({cv,gl,U})=>{ cv.width=Math.round(w*k); cv.height=Math.round(h*k); gl.viewport(0,0,cv.width,cv.height);
      gl.uniform4f(U.uCapa,(w-dw)*.5/w,(h-dh)*.4/h,dw/w,dh/h); gl.uniform1f(U.uAsp,w/h); });
    incl=[9,9];                                                       // força redesenhar
    if(w) desenha(entrada());                                         // mudar o tamanho limpou os buffers: pinta já, sem quadro preto
  }
  // a inclinação é a do cartão (retratoVivo): mesma mola, mesmo respiro; sem ele, o ponteiro sobre a foto
  const palco=()=>fig.closest('.ret-palco');
  let proprio=[0,0];
  const parado=()=>reduz||document.documentElement.classList.contains('a11y-parado');
  function entrada(){ if(parado()) return [0,0]; const p=palco(); return p&&p.__m ? p.__m : proprio; }
  function desenha(m){
    atual=[m[0],m[1]];
    const L=[Math.max(-1,Math.min(1,REPOUSO[0]+m[0]*1.1)),Math.max(-1,Math.min(1,REPOUSO[1]+m[1]*1.1))], tt=(performance.now()-t0)/1000;
    [fundo,eu].forEach(({gl,U})=>{ gl.uniform2f(U.uLuz,L[0],L[1]); gl.uniform2f(U.uIncl,m[0],m[1]); gl.uniform1f(U.uT,tt); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); });
    ouvintes.forEach(f=>f(m));
    // as brincadeiras nos olhos acompanham o rosto (o .olhos já leva o --ipy da rolagem)
    if(olhos&&!reduz){ const [dx,dy]=window.__retrato3d.desl(dOlhos);
      const tr=`translate3d(${dx.toFixed(1)}px,calc(${dy.toFixed(1)}px + var(--ipy,0%)),0)`; if(tr!==olhoDx){ olhoDx=tr; olhos.style.transform=tr; } }
  }
  // um laço só: redesenha quando a inclinação muda (a cada quadro se anda rápido, ~30 q/s se anda devagar);
  // com o mouse em cima, o glitter cintila a ~30 q/s
  // no respiro do cartão (ninguém mexendo), 12 q/s: o passo de inclinação entre dois desenhos não chega a 0,2 px
  let lentos=0, nq=0, tq=0, tPronto=0, per=1e9;
  function quadro(t){
    laco=0; if(!visivel||!pronto) return;
    const dt=tq?t-tq:0; tq=t; if(dt&&dt<100) per=Math.min(per,dt);   // período real da tela (33 ms no modo economia)
    const m=entrada(), d=Math.abs(m[0]-incl[0])+Math.abs(m[1]-incl[1]), rapido=d>.006, cint=dentro&&!parado();
    const p=palco(), resp=!cint&&!!(p&&p.__respira);
    if((rapido&&!resp)||((d>.0008||cint)&&t-ult>(resp?83:32))){
      incl=[m[0],m[1]]; ult=t;
      // celular fraco: se a tela perde quadros de forma seguida enquanto mexe, desenha com menos pixels (uma vez)
      if(rapido&&!resp&&escala===1&&t-tPronto>3000){ if(dt>per*1.6&&dt<200) lentos++; if(++nq>60){ if(lentos>40){ escala=.75; medir(); } nq=lentos=0; } }
      desenha(m);
    }
    laco=requestAnimationFrame(quadro);
  }
  const pede=()=>{ if(!laco&&visivel&&pronto) laco=requestAnimationFrame(quadro); };

  // sem o retrato vivo: o ponteiro sobre a foto inclina; reserva em CSS enquanto o WebGL não sobe
  fig.addEventListener('pointermove',e=>{ if(e.pointerType==='touch') return; const [x,y]=css(e);
    if(!pronto){ if(!alvoCss) alvoCss=requestAnimationFrame(()=>{ alvoCss=null; fig.style.setProperty('--hx',(20+x*60).toFixed(1)+'%'); fig.style.setProperty('--hy',(20+y*60).toFixed(1)+'%'); }); return; }
    proprio=[x*2-1,y*2-1]; },{passive:true});
  fig.addEventListener('pointerenter',e=>{ if(e.pointerType!=='touch') dentro=true; });
  fig.addEventListener('pointerleave',e=>{ if(e.pointerType==='touch') return; dentro=false; proprio=[0,0]; fig.style.removeProperty('--hx'); fig.style.removeProperty('--hy'); });

  // celular: o giroscópio vira a inclinação do cartão. O "reto" acompanha devagar o jeito de segurar
  let giroLigado=false, b0=null, g0=null, ang0=0, giroUlt=-1e9;
  const vira=d=>((d+540)%360)-180;                                   // diferença de ângulo sem o salto de ±180
  function orienta(e){
    if(e.beta==null||e.gamma==null||parado()) return;
    giroUlt=performance.now();
    // o "pra cima" do aparelho, reconstruído de beta/gamma: contínuo onde os ângulos pulam (deitado, de ponta-cabeça)
    const R=Math.PI/180, cb=Math.cos(e.beta*R), c=x=>Math.max(-1,Math.min(1,x));
    let ux=-cb*Math.sin(e.gamma*R), uy=Math.sin(e.beta*R); const uz=cb*Math.cos(e.gamma*R);
    const ang=(((screen.orientation&&screen.orientation.angle)||+window.orientation||0)+360)%360;
    if(ang===90){ const t=ux; ux=-uy; uy=t; } else if(ang===270){ const t=ux; ux=uy; uy=-t; } else if(ang===180){ ux=-ux; uy=-uy; }
    const b=Math.atan2(uy,uz)/R, g=-Math.asin(c(ux))/R;
    if(b0===null||ang!==ang0){ b0=b; g0=g; ang0=ang; }
    b0+=vira(b-b0)*.015; g0+=(g-g0)*.015;
    const x=c((g-g0)/12), y=c(vira(b-b0)/16), p=palco();
    if(p&&p.__entrada) p.__entrada(x,y); else proprio=[x,y];
  }
  const giro=on=>{ if(!toque||reduz||on===giroLigado) return; giroLigado=on;   // a pausa do painel é checada a cada evento
    if(on) addEventListener('deviceorientation',orienta,{passive:true}); else { removeEventListener('deviceorientation',orienta); b0=g0=null; } };
  // a escuta fica ligada sempre que o retrato aparece (no Android os eventos já chegam); onde o navegador exige
  // permissão (iPhone), o primeiro toque na foto pede, e a partir daí os eventos começam a chegar
  const pedePermissao=typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function';
  let pediu=false;
  if(pedePermissao&&toque&&!reduz) fig.addEventListener('click',()=>{ if(pediu) return; pediu=true;
    DeviceOrientationEvent.requestPermission().catch(()=>{}); });

  let iniciado=false;
  function inicia(){
    if(iniciado||!dados) return; iniciado=true;
    const u=camada&&getComputedStyle(camada).getPropertyValue('mask-image')||getComputedStyle(camada).getPropertyValue('-webkit-mask-image');
    const url=(u.match(/url\("?([^")]+)"?\)/)||[])[1]; if(!url) return;
    sobe(url).catch(err=>{ console.warn('retrato holográfico: fica o CSS',err); desliga(); });
  }
  new IntersectionObserver(es=>es.forEach(e=>{ visivel=e.isIntersecting; giro(visivel);
    if(visivel){ inicia(); pede(); } }),{rootMargin:'200px'}).observe(fig);
  new ResizeObserver(()=>{ if(pronto){ medir(); pede(); } }).observe(fig);
})();
