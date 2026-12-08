/* Resolveil Club — 10% sign-up form (shared by all pages).
   SETUP: paste your Google Apps Script web-app URL below (see LEEME.md). */
(function(){
const ENDPOINT='https://script.google.com/macros/s/AKfycbzEK0y1EFlX_XgB48Dw_2VFzN9RVjBIgmha7GuupmrRycJwppSmMBNitPTx4crzj3iY/exec';
const CODE='RESOLVEIL10';     // fallback only: each person normally gets their own code from the sheet

const T={
en:{k:'Resolveil Club',t:'10% off your first booking',lead:'Join the list and get 10% off your first session or service, plus first access to open dates and new services.',
 name:'Name',email:'Email',phone:'WhatsApp / phone',either:'Email or WhatsApp: at least one.',interest:'What are you interested in? (optional)',choose:'Choose…',
 consent:'I agree that Resolveil may contact me with offers and news. I can unsubscribe anytime.',btn:'Get my 10%',sending:'Sending…',
 okT:'You\'re in!',okT2:'You\'re already on the list!',okP:'Your personal code for 10% off your first booking:',okN:'This code is just for you. Send it to us when you book by message, or show it when you pay. One use only.',copy:'Copy code',copied:'Copied',
 errNeed:'Add your email or WhatsApp number.',errSend:'Something went wrong. Please try again, or message us on Instagram @resolveil.',
 privacy:'We only use your details to send you Resolveil offers. We never share or sell them.',
 opts:['Photo session','Personal image analysis','Green screen set rental','Full production','Reel prep & video editing','AI photo enhancement','Event production','Something else']},
es:{k:'Club Resolveil',t:'10% de descuento en tu primera reserva',lead:'Únete a la lista y obtén 10% de descuento en tu primera sesión o servicio, además de acceso antes que nadie a fechas libres y servicios nuevos.',
 name:'Nombre',email:'Correo',phone:'WhatsApp / teléfono',either:'Correo o WhatsApp: al menos uno.',interest:'¿Qué te interesa? (opcional)',choose:'Elige…',
 consent:'Acepto que Resolveil me contacte con ofertas y novedades. Puedo darme de baja cuando quiera.',btn:'Quiero mi 10%',sending:'Enviando…',
 okT:'¡Ya estás dentro!',okT2:'¡Ya estabas en la lista!',okP:'Tu código personal para 10% de descuento en tu primera reserva:',okN:'Este código es solo tuyo. Mándanoslo cuando reserves por mensaje, o muéstralo al pagar. Un solo uso.',copy:'Copiar código',copied:'Copiado',
 errNeed:'Agrega tu correo o tu número de WhatsApp.',errSend:'Algo salió mal. Intenta de nuevo o escríbenos por Instagram @resolveil.',
 privacy:'Solo usamos tus datos para mandarte ofertas de Resolveil. Nunca los compartimos ni los vendemos.',
 opts:['Sesión de fotos','Análisis de imagen personal','Renta de set green screen','Producción completa','Preparación de reels y edición','Mejora de fotos con IA','Producción de eventos','Otra cosa']},
he:{k:'מועדון Resolveil',t:'10% הנחה על ההזמנה הראשונה',lead:'הצטרפו לרשימה וקבלו 10% הנחה על הסשן או השירות הראשון שלכם, וגם גישה ראשונה לתאריכים פנויים ולשירותים חדשים.',
 name:'שם',email:'אימייל',phone:'וואטסאפ / טלפון',either:'אימייל או וואטסאפ, לפחות אחד מהם.',interest:'במה אתם מתעניינים? (לא חובה)',choose:'בחרו…',
 consent:'אני מסכים/ה ש־Resolveil תיצור איתי קשר עם הטבות ועדכונים. אפשר להסיר את עצמי בכל עת.',btn:'לקבלת 10% הנחה',sending:'שולחים…',
 okT:'נרשמתם!',okT2:'אתם כבר ברשימה!',okP:'הקוד האישי שלכם ל־10% הנחה על ההזמנה הראשונה:',okN:'הקוד הזה שלכם בלבד. שלחו לנו אותו כשאתם מזמינים בהודעה, או הציגו אותו בתשלום. לשימוש חד־פעמי.',copy:'העתקת הקוד',copied:'הועתק',
 errNeed:'הוסיפו אימייל או מספר וואטסאפ.',errSend:'משהו השתבש. נסו שוב, או שלחו לנו הודעה באינסטגרם ‎@resolveil.',
 privacy:'נשתמש בפרטים רק כדי לשלוח לכם הטבות של Resolveil. לעולם לא נשתף או נמכור אותם.',
 opts:['סשן צילום','ניתוח תדמית אישית','השכרת סט גרין סקרין','הפקת צילום מלאה','הכנת רילס ועריכת וידאו','שיפור תמונות עם AI','הפקת אירועים','משהו אחר']}
};
const OPT_KEYS=T.en.opts; // the sheet always gets the English name

const css=`
.rvs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(20px,4vw,56px);align-items:start}
.rvs-k{font-weight:700;font-size:13px;letter-spacing:.6px;text-transform:uppercase;color:var(--acc)}
.rvs h2{font-size:clamp(34px,5vw,60px);margin:8px 0 14px}
.rvs h2 b{color:var(--acc)}
.rvs-lead{margin:0 0 12px;font-size:clamp(17px,1.8vw,20px)}
.rvs-pv{margin:0;font-size:14px;color:var(--soft)}
.rvs form,.rvs-ok{background:var(--card,var(--bg2));border:1px solid var(--line);padding:clamp(18px,3vw,30px);display:grid;gap:14px}
.rvs-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
.rvs label{display:grid;gap:6px;font-size:15px;font-weight:600}
.rvs input:not([type=checkbox]),.rvs select{width:100%;min-height:48px;padding:0 12px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink);font:inherit;font-weight:400}
.rvs input:focus-visible,.rvs select:focus-visible,.rvs button:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.rvs-hint{margin:-6px 0 0;font-size:13px;color:var(--soft)}
.rvs .rvs-c{display:flex;gap:10px;align-items:flex-start;font-weight:400;font-size:14px;color:var(--soft)}
.rvs-c input{width:20px;height:20px;margin:2px 0 0;flex:none;accent-color:var(--accbg,var(--g))}
.rvs-b{min-height:52px;border:0;border-radius:999px;background:var(--accbg,var(--g));color:#F3ECDD;font-family:inherit;font-weight:700;font-size:17px;cursor:pointer;padding:0 24px}
.rvs-b:disabled{opacity:.6;cursor:wait}
.rvs-err{margin:0;color:var(--acc);font-weight:600;font-size:15px}
.rvs-err:empty{display:none}
.rvs-hp{position:absolute;top:0;left:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none}
.rvs-ok h3{font-size:clamp(28px,3.4vw,40px)}
.rvs-ok p{margin:0}
.rvs-code{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.rvs-code code{font:800 clamp(24px,3vw,32px)/1 ui-monospace,monospace;letter-spacing:2px;padding:12px 16px;border:2px dashed var(--acc);color:var(--acc)}
.rvs-code button{min-height:44px;padding:0 16px;border:1.5px solid var(--acc);border-radius:999px;background:none;color:var(--acc);font:inherit;font-weight:700;cursor:pointer}
@media(max-width:760px){.rvs{grid-template-columns:minmax(0,1fr)}}
@media(max-width:480px){.rvs-row{grid-template-columns:minmax(0,1fr)}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const boxes=[];let L='en';
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function draw(el){
  const t=T[L],id=el.dataset.rvsId,done=el.dataset.done==='1',code=el.dataset.code||CODE;
  const side=`<div><span class="rvs-k">${t.k}</span><h2>${esc(t.t).replace('10%','<b dir="ltr">10%</b>')}</h2><p class="rvs-lead">${t.lead}</p><p class="rvs-pv">${t.privacy}</p></div>`;
  if(done){
    el.innerHTML=`<div class="rvs">${side}<div class="rvs-ok" role="status"><h3>${el.dataset.existing?t.okT2:t.okT}</h3><p>${t.okP}</p><div class="rvs-code"><code dir="ltr">${esc(code)}</code><button type="button" class="rvs-cp">${t.copy}</button></div><p class="rvs-pv">${t.okN}</p></div></div>`;
    el.querySelector('.rvs-cp').onclick=e=>{try{navigator.clipboard.writeText(code);e.target.textContent=t.copied}catch(_){}};
    return;
  }
  const keep={};el.querySelectorAll('[name]').forEach(f=>keep[f.name]=f.type==='checkbox'?f.checked:f.value);
  el.innerHTML=`<div class="rvs">${side}<form novalidate>
<label>${t.name}<input name="name" autocomplete="name" maxlength="80" required></label>
<div class="rvs-row"><label>${t.email}<input name="email" type="email" autocomplete="email" maxlength="120" dir="ltr"></label>
<label>${t.phone}<input name="phone" type="tel" autocomplete="tel" maxlength="30" dir="ltr"></label></div>
<p class="rvs-hint">${t.either}</p>
<label>${t.interest}<select name="interest"><option value="">${t.choose}</option>${t.opts.map((o,i)=>`<option value="${esc(OPT_KEYS[i])}">${o}</option>`).join('')}</select></label>
<label class="rvs-c"><input type="checkbox" name="consent" required><span>${t.consent}</span></label>
<div class="rvs-hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
<p class="rvs-err" id="${id}-err" aria-live="polite"></p>
<button class="rvs-b" type="submit">${t.btn}</button></form></div>`;
  el.querySelectorAll('[name]').forEach(f=>{if(f.name in keep){f.type==='checkbox'?f.checked=keep[f.name]:f.value=keep[f.name]}});
  el.querySelector('form').addEventListener('submit',e=>send(e,el));
}

async function send(e,el){
  e.preventDefault();
  const t=T[L],f=e.target,err=f.querySelector('.rvs-err'),b=f.querySelector('.rvs-b');
  const v=n=>f.elements[n].value.trim();
  err.textContent='';
  if(!v('name')){f.elements.name.focus();return;}
  if(!v('email')&&!v('phone')){err.textContent=t.errNeed;f.elements.email.focus();return;}
  if(v('email')&&!f.elements.email.checkValidity()){f.elements.email.focus();f.elements.email.reportValidity();return;}
  if(!f.elements.consent.checked){f.elements.consent.focus();f.elements.consent.reportValidity();return;}
  if(!ENDPOINT){err.textContent=t.errSend;return;}
  b.disabled=true;b.textContent=t.sending;
  const body=new URLSearchParams({name:v('name'),email:v('email'),phone:v('phone'),interest:v('interest'),consent:'yes',website:v('website'),lang:L,page:el.dataset.page||location.pathname});
  try{
    const r=await fetch(ENDPOINT,{method:'POST',body});
    const j=await r.json();
    if(!j.ok)throw 0;
    el.dataset.code=String(j.code||CODE);if(j.existing)el.dataset.existing='1';el.dataset.done='1';draw(el);
    try{localStorage.setItem('rv-club','1')}catch(_){}
  }catch(_){err.textContent=t.errSend;b.disabled=false;b.textContent=t.btn;}
}

window.RVSignup={
  endpoint:ENDPOINT,
  mount(el,page){el.dataset.rvsId='rvs'+boxes.length;el.dataset.page=page||'';boxes.push(el);draw(el);},
  setLang(l){if(!T[l])return;L=l;boxes.forEach(draw);}
};
})();
