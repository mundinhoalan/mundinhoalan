/* retrato holográfico (v114) · o fundo da foto do sobre vira vinil holográfico com glitter de triângulos
   Como a referência (bubbbly.com/sticker-pack, shader three.js) faz e o que mudou aqui:
   - lá: faixas de arco-íris (spectrum = cosseno defasado por canal) cuja fase anda com a inclinação e a posição,
     multiplicando a impressão (a cor de baixo continua); glitter = grade de células, cada uma um espelhinho
     inclinado ao acaso que acende quando reflete a luz, em arco-íris misturado ao branco; tudo num loop contínuo.
   - aqui: os flocos são TRIÂNGULOS irregulares (rede triangular com os vértices deslocados ao acaso, cada
     triângulo com a sua inclinação), a luz é o ponteiro, e o efeito só existe no fundo (máscara = negativo do
     recorte site-15). Um canvas WebGL só, opaco, desenha a foto já com o efeito: sem camada de blend no CSS pra
     recompor a cada rolagem. Desenha uma vez quando aparece e de novo só quando o ponteiro mexe; com o mouse em
     cima, um brilho leve a 30 quadros. Fora da tela, nada roda. Sem WebGL, fica o efeito em CSS (.holo). */
(function(){
  const fig=document.querySelector('#reader .retrato'); if(!fig) return;
  const img=fig.querySelector('img'), camada=fig.querySelector('.holo');
  const reduz=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ajuste fino: flocos = quantos triângulos cabem na altura da foto (mais = menores); cor = força do arco-íris
  // (0,15 discreto · 0,24 marcado sem trocar a cor do fundo · 0,32 forte, o fundo puxa pro vermelho e pro roxo)
  const AJUSTE={flocos:150, cor:.24};

  // reserva em CSS: o brilho do .holo segue o ponteiro pelas variáveis da figura (vale até o WebGL subir)
  let alvo=null; const css=e=>{ const r=fig.getBoundingClientRect(); return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]; };

  const VS='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS=`precision highp float;
varying vec2 v;
uniform sampler2D uFoto,uMasc;
uniform vec4 uCapa;      // retângulo da foto dentro do canvas (object-fit:cover), em frações: xy início, zw tamanho
uniform vec2 uLuz;       // ponteiro, -1..1
uniform float uAsp,uFlocos,uT,uBrilho,uCor;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 arco(float x){return .5+.5*cos(6.2831853*(x+vec3(0.,.33,.67)));}
const float F=.3660254,G=.2113249;
vec2 vert(vec2 c){return c-(c.x+c.y)*G+(h22(c)-.5)*.42;}          // vértice da rede, desentortado e deslocado ao acaso
float ar(vec2 a,vec2 b,vec2 p){return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);}
void main(){
  vec2 iu=(v-uCapa.xy)/uCapa.zw;
  vec3 base=texture2D(uFoto,iu).rgb;
  float m=texture2D(uMasc,iu).a;
  if(m<.004){gl_FragColor=vec4(base,1.);return;}
  // em que triângulo cai este pixel: testa os 2 triângulos das 9 células em volta (os vértices andaram)
  vec2 p=vec2(v.x*uAsp,v.y)*uFlocos, s=floor(p+(p.x+p.y)*F), id=s*2., A,B,C; float borda=1.;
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
  float tw=reduz_t(uT,r3,r.y);
  float esp=pow(max(dot(n,H),0.),22.)*tw;                       // o floco que encara a luz acende
  // faixas largas de arco-íris atravessando o fundo (deslizam com o ponteiro); cada floco puxa um pouco o próprio tom
  float fase=dot(v,vec2(1.1,-.75))*1.7+dot(uLuz,vec2(1.1,.8))*.9+dot(incl,vec2(.6,.4))*.5;
  // o arco-íris entra como COR (croma), com a luminosidade de cada pixel preservada: a textura fica marcada e a
  // média do fundo continua a mesma; facetas um pouco mais claras ou mais escuras (média zero); o brilho forte só
  // nos flocos virados pra luz do ponteiro (poucos de cada vez)
  vec3 fc=arco(fase+(r.x-.5)*.12);
  float k=m*uBrilho, de=dot(n,H), cara=smoothstep(.6,1.,de);
  vec3 croma=fc-dot(fc,vec3(.299,.587,.114));
  vec3 col=base+croma*(uCor+.12*cara)*k;                          // uCor: força do arco-íris (o botão de ajuste)
  col*=1.+(r3-.5)*.22*k;
  vec3 add=mix(vec3(1.),fc,.55)*.9*esp*k;
  col=1.-(1.-clamp(col,0.,1.))*(1.-add);                         // brilho do floco em tela (nunca estoura)
  col*=1.-.07*k*(1.-smoothstep(.0,.06,borda));                     // fresta leve entre os triângulos
  gl_FragColor=vec4(col,1.);
}`.replace('reduz_t(uT,r3,r.y)', reduz ? '1.' : '(.85+.15*sin(uT*(1.3+r3*2.)+r.y*6.283))');

  let gl=null, cv=null, pg=null, U={}, tex=[], visivel=false, dentro=false, luz=[.25,-.2], pedido=false, laco=0, t0=performance.now(), ult=0;

  function sobe(mascUrl){
    cv=document.createElement('canvas'); cv.className='holo-gl'; cv.setAttribute('aria-hidden','true');
    gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,powerPreference:'low-power'});
    if(!gl) return false;
    const sh=(t,src)=>{ const s=gl.createShader(t); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    pg=gl.createProgram(); gl.attachShader(pg,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pg);
    if(!gl.getProgramParameter(pg,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pg));
    gl.useProgram(pg);
    const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(pg,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    ['uFoto','uMasc','uCapa','uLuz','uAsp','uFlocos','uT','uBrilho','uCor'].forEach(n=>U[n]=gl.getUniformLocation(pg,n));
    const textura=(fonte,unid)=>{ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unid); gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fonte); return t; };
    tex=[textura(img,0)];
    gl.uniform1i(U.uFoto,0); gl.uniform1i(U.uMasc,1); gl.uniform1f(U.uFlocos,AJUSTE.flocos); gl.uniform1f(U.uBrilho,1); gl.uniform1f(U.uCor,AJUSTE.cor);
    const m=new Image(); m.onload=()=>{ tex[1]=textura(m,1); fig.insertBefore(cv,camada); fig.classList.add('holo-ok'); medir(); desenha(); };
    m.src=mascUrl;
    cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); fig.classList.remove('holo-ok'); gl=null; });
    return true;
  }
  // o canvas ocupa a mesma caixa da <img> (top -9%, 118%); a foto entra como no object-fit:cover 50% 40%
  function medir(){
    if(!gl) return;
    const w=fig.clientWidth, h=fig.clientHeight*1.18, d=Math.min(devicePixelRatio||1,2), lim=Math.sqrt(1.3e6/(w*h*d*d));
    const k=d*Math.min(1,lim); cv.width=Math.round(w*k); cv.height=Math.round(h*k); gl.viewport(0,0,cv.width,cv.height);
    const iw=img.naturalWidth||3, ih=img.naturalHeight||4, e=Math.max(w/iw,h/ih), dw=iw*e, dh=ih*e;
    gl.uniform4f(U.uCapa,(w-dw)*.5/w,(h-dh)*.4/h,dw/w,dh/h); gl.uniform1f(U.uAsp,w/h);
  }
  function desenha(){
    pedido=false; if(!gl||!tex[1]) return;
    gl.uniform2f(U.uLuz,luz[0],luz[1]); gl.uniform1f(U.uT,(performance.now()-t0)/1000);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  const pede=()=>{ if(!pedido&&visivel){ pedido=true; requestAnimationFrame(desenha); } };
  // com o mouse em cima, um cintilar leve a ~30 quadros; fora disso, só redesenha quando algo muda
  function cintila(t){ if(!dentro||!visivel||reduz){ laco=0; return; } if(t-ult>32){ ult=t; desenha(); } laco=requestAnimationFrame(cintila); }

  fig.addEventListener('pointermove',e=>{ const [x,y]=css(e);
    if(!gl){ if(!alvo) alvo=requestAnimationFrame(()=>{ alvo=null; fig.style.setProperty('--hx',(20+x*60).toFixed(1)+'%'); fig.style.setProperty('--hy',(20+y*60).toFixed(1)+'%'); }); return; }
    luz=[x*2-1,y*2-1]; if(!laco) pede(); },{passive:true});
  fig.addEventListener('pointerenter',()=>{ dentro=true; if(gl&&!laco&&!reduz) laco=requestAnimationFrame(cintila); });
  fig.addEventListener('pointerleave',()=>{ dentro=false; fig.style.removeProperty('--hx'); fig.style.removeProperty('--hy'); luz=[.25,-.2]; pede(); });

  let iniciado=false;
  function inicia(){
    if(iniciado) return; iniciado=true;
    const u=camada&&getComputedStyle(camada).getPropertyValue('mask-image')||getComputedStyle(camada).getPropertyValue('-webkit-mask-image');
    const url=(u.match(/url\("?([^")]+)"?\)/)||[])[1]; if(!url) return;
    try{ if(!sobe(url)) return; }catch(err){ console.warn('retrato holográfico: fica o CSS',err); gl=null; if(cv) cv.remove(); }
  }
  new IntersectionObserver(es=>es.forEach(e=>{ visivel=e.isIntersecting;
    if(visivel){ if(img.complete) inicia(); else img.addEventListener('load',inicia,{once:true}); pede(); } }),{rootMargin:'200px'}).observe(fig);
  new ResizeObserver(()=>{ if(gl){ medir(); pede(); } }).observe(fig);
})();
