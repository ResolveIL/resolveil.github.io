// ANIMACIONES compartidas por las 3 páginas (inicio, Resolveil y Club).
// - Entrada del título y la foto de arriba (.hero).
// - Las secciones, tarjetas y fotos aparecen suavemente al bajar (lista REVEAL).
// - Efectos al pasar el mouse, cambio de pestaña, visor de fotos, cabecera que se encoge
//   y el brillo del botón del 10%.
// Si la persona pidió "reducir movimiento" en su teléfono o computadora, casi todo se apaga.
(function(){
const MOTION=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
// Lo que aparece al bajar. Para animar algo nuevo, agrega aquí su selector.
const REVEAL='.sec-h,.recent>*,.chips,.more,.sub,.sh,.card,.vid,.v,.gal button,.gcat>h3,.gcat>.note,.posts>*,.rvc-ban .wrap,.rvs,#contact>*,#ask>*,.perks li,.svl li,.strip img,.pickT,.pick,.ctas';
const EASE='cubic-bezier(.2,.7,.2,1)';
const css=`
/* Siempre (también con movimiento reducido): cambios de color suaves */
.btn,.lang button,nav a,.rvnav a,.pick button,.svl a,.rvs-b,.rvc-go{transition:background-color .25s,color .25s,border-color .25s,transform .25s ${EASE},box-shadow .25s}
@media (prefers-reduced-motion:no-preference){
html{scroll-behavior:smooth}
/* Entrada de arriba */
.mo-up{animation:mo-rise .9s ${EASE} var(--d,0s) backwards}
h1>.mo-up,h1.mo-up{animation-name:mo-ink;animation-duration:1s}
.mo-photo img{animation:mo-photo 1.2s ${EASE} .35s backwards}
.mo-photo figcaption{animation:mo-rise .8s ${EASE} 1s backwards}
@keyframes mo-rise{from{opacity:0;transform:translateY(22px)}}
@keyframes mo-ink{from{opacity:0;transform:translateY(.35em);clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}}
@keyframes mo-photo{from{opacity:0;transform:translate(0,40px) rotate(-2deg);box-shadow:0 0 0 #812D40}60%{opacity:1;box-shadow:0 0 0 #812D40}}
/* Aparecer al bajar */
.mo.mo.mo{opacity:0;transform:translateY(28px);transition:opacity .7s ${EASE} var(--d,0s),transform .8s ${EASE} var(--d,0s)}
.mo.mo.mo.in{opacity:1;transform:none}
/* Cambio de pestaña y visor de fotos */
.view.on{animation:mo-rise .55s ${EASE}}
.lb.on{animation:mo-fade .3s ease}
.lb.on img{animation:mo-zoom .5s ${EASE}}
@keyframes mo-fade{from{opacity:0}}
@keyframes mo-zoom{from{opacity:0;transform:scale(.92)}}
/* Botones */
.btn:hover,.rvs-b:hover,.rvc-go:hover{transform:translateY(-2px);box-shadow:0 10px 22px -12px rgba(0,0,0,.55)}
.btn:active,.rvs-b:active,.rvc-go:active{transform:translateY(0) scale(.98)}
/* Menú: subrayado que crece */
nav a,.rvnav a{position:relative}
nav a:not([aria-current])::after,.rvnav a::after{content:"";position:absolute;left:12px;right:12px;bottom:6px;height:2px;background:currentColor;transform:scaleX(0);transition:transform .3s ${EASE}}
nav a:not([aria-current]):hover::after,.rvnav a:hover::after{transform:scaleX(1)}
/* Galería y tarjetas */
.gal button{overflow:hidden}
.gal img{transition:transform .7s ${EASE},filter .4s}
.gal button:hover img{transform:scale(1.05);filter:brightness(1.06)}
.ex button img{transition:transform .7s ${EASE}}.ex button:hover img{transform:scale(1.06)}
.card:not(.empty),.svl a,.perks li,.pick button{transition:transform .35s ${EASE},box-shadow .35s,border-color .25s,background-color .25s,color .25s}
.card:not(.empty):hover,.svl a:hover,.perks li:hover,.pick button:hover{transform:translateY(-4px);box-shadow:0 16px 32px -20px rgba(0,0,0,.55)}
/* Videos: el botón de play crece y el primero late */
.pl{transition:transform .35s ${EASE}}
.vid:hover .pl,.v:hover .pl{transform:scale(1.12)}
.vid:first-child .pl::before,.v:first-child .pl::before{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #E8DDC7;animation:mo-ring 2.4s ease-out infinite}
@keyframes mo-ring{from{transform:scale(1);opacity:.9}to{transform:scale(1.7);opacity:0}}
/* Botón del 10%: pulso y destello */
.rvc-go{position:relative;overflow:hidden;animation:mo-pulse 2.8s ease-out infinite}
.rvc-go::after,.rvs-b:not(:disabled)::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.45) 50%,transparent 65%);transform:translateX(-120%);animation:mo-shine 4s ease-in-out 1.2s infinite;pointer-events:none}
.rvs-b{position:relative;overflow:hidden}
@keyframes mo-pulse{0%{box-shadow:0 0 0 0 rgba(243,236,221,.55)}70%,100%{box-shadow:0 0 0 16px rgba(243,236,221,0)}}
@keyframes mo-shine{0%,55%{transform:translateX(-120%)}100%{transform:translateX(120%)}}
/* Cabecera que se encoge al bajar (página de Resolveil) */
.mast{transition:padding .3s ${EASE}}
.logo{transition:font-size .3s ${EASE}}
header{transition:box-shadow .3s}
.mo-sc header{box-shadow:0 8px 24px -16px rgba(0,0,0,.45)}
.mo-sc .mast{padding-top:6px;padding-bottom:6px}
.mo-sc .logo{font-size:23px}
}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
if(!MOTION)return;

// Entrada de arriba: título línea por línea, luego el texto, los botones y la foto.
const hero=document.querySelector('.hero');
if(hero){
  const items=[];
  hero.querySelectorAll('h1').forEach(h=>{const k=[...h.children];items.push(...(k.length?k:[h]));});
  hero.querySelectorAll(':scope>div>*:not(h1)').forEach(e=>items.push(e));
  items.forEach((e,i)=>{e.classList.add('mo-up');e.style.setProperty('--d',(i*.11).toFixed(2)+'s');});
  hero.querySelectorAll(':scope>figure').forEach(f=>f.classList.add('mo-photo'));
}

// Aparecer al bajar, en cascada.
if(!('IntersectionObserver' in window))return;
const io=new IntersectionObserver(es=>{
  let n=0;
  es.forEach(e=>{
    if(!e.isIntersecting)return;
    const el=e.target;io.unobserve(el);
    el.style.setProperty('--d',Math.min(n++,6)*.08+'s');el.classList.add('in');
    // Al terminar quita las clases para que los efectos del mouse funcionen normal.
    const done=()=>{el.classList.remove('mo','in');el.style.removeProperty('--d');};
    el.addEventListener('transitionend',ev=>{if(ev.target===el&&ev.propertyName==='transform')done();});
    setTimeout(done,1800);
  });
},{rootMargin:'0px 0px -40px 0px',threshold:.01});
function scan(root){
  const list=root.matches&&root.matches(REVEAL)?[root]:[];
  if(root.querySelectorAll)list.push(...root.querySelectorAll(REVEAL));
  list.forEach(el=>{
    if(el.dataset.mo||el.closest('.mo-up,.mo-photo,.lb'))return;
    el.dataset.mo=1;el.classList.add('mo');io.observe(el);
  });
}
scan(document.body);
// Lo que las páginas dibujan después (cambio de idioma, formularios, Instagram) también se anima.
let q=[],raf=0;
new MutationObserver(ms=>{
  ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)q.push(n);}));
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;const a=q;q=[];a.forEach(n=>n.isConnected&&scan(n));});
}).observe(document.body,{childList:true,subtree:true});

// Cabecera: se encoge un poco al bajar.
let sc=false;
const onScroll=()=>{const s=scrollY>40;if(s!==sc){sc=s;document.documentElement.classList.toggle('mo-sc',s);}};
addEventListener('scroll',onScroll,{passive:true});onScroll();
})();
