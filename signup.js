/* Phone field with country code (used by the club form and by pay.js).
   Saves the number in international format, e.g. +972501234567, ready for WhatsApp. */
(function(){
const CC=[['IL',972],['US',1],['CA',1],['MX',52],['ES',34],['AR',54],['CO',57],['CL',56],['PE',51],['VE',58],['UY',598],['PY',595],['BO',591],['EC',593],
['BR',55],['GT',502],['SV',503],['HN',504],['NI',505],['CR',506],['PA',507],['CU',53],['DO',1],['PR',1],['GB',44],['IE',353],['FR',33],['DE',49],['IT',39],
['PT',351],['NL',31],['BE',32],['CH',41],['AT',43],['SE',46],['NO',47],['DK',45],['FI',358],['PL',48],['CZ',420],['HU',36],['RO',40],['BG',359],['GR',30],
['CY',357],['TR',90],['RU',7],['UA',380],['BY',375],['MD',373],['GE',995],['AM',374],['AZ',994],['KZ',7],['UZ',998],['JO',962],['EG',20],['AE',971],['MA',212],
['ET',251],['ZA',27],['IN',91],['PH',63],['TH',66],['CN',86],['JP',81],['KR',82],['AU',61],['NZ',64]];
const DIAL=Object.fromEntries(CC);
const MAIN={1:'US',7:'RU'};
const LBL={en:'Country code',es:'Código de país',he:'קידומת מדינה',ru:'Код страны'};
const flag=c=>String.fromCodePoint(...[...c].map(x=>0x1F1E6+x.charCodeAt(0)-65));
const st=document.createElement('style');st.textContent=`
.rvph-f{display:grid;gap:6px;font-size:15px;font-weight:600}
.rvs-row:has(.rvph-f),.rvp-row:has(.rvph-f){grid-template-columns:minmax(0,1fr)}
.rvph{display:flex;gap:6px}
.rvph-cc{position:relative;flex:none;display:flex;align-items:center;gap:6px;min-height:48px;padding:0 10px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink);font-weight:400;white-space:nowrap;box-sizing:border-box}
.rvph-cc::after{content:"▾";font-size:12px;color:var(--soft)}
.rvph-cc select{position:absolute;inset:0;width:100%!important;height:100%!important;min-height:0!important;padding:0!important;margin:0;opacity:0;cursor:pointer;font:inherit}
.rvph-cc:focus-within{outline:3px solid var(--acc);outline-offset:2px}
.rvph input{flex:1;min-width:0}`;
document.head.appendChild(st);
function guess(){
  try{if(Intl.DateTimeFormat().resolvedOptions().timeZone==='Asia/Jerusalem')return 'IL';}catch(_){}
  for(const l of (navigator.languages||[navigator.language])){const m=/-([A-Za-z]{2})$/.exec(l||'');if(m&&DIAL[m[1].toUpperCase()])return m[1].toUpperCase();}
  return 'IL';
}
const shown=c=>flag(c)+' +'+DIAL[c];
window.RVPhone={
  // label: visible text; id: unique id for the number box; v: {cc, phone} to keep what was typed
  html(lang,label,id,v){
    v=v||{};const cc=DIAL[v.cc]?v.cc:guess();
    let dn=null;try{dn=new Intl.DisplayNames([lang],{type:'region'})}catch(_){}
    const name=c=>{try{return dn?dn.of(c):c}catch(_){return c}};
    const rest=CC.filter(x=>x[0]!=='IL').sort((a,b)=>name(a[0]).localeCompare(name(b[0]),lang));
    const opts=[CC[0],...rest].map(([c,d])=>`<option value="${c}"${c===cc?' selected':''}>${flag(c)} ${name(c)} +${d}</option>`).join('');
    const q=String(v.phone||'').replace(/"/g,'&quot;');
    return `<div class="rvph-f"><label for="${id}">${label}</label><span class="rvph" dir="ltr"><span class="rvph-cc"><span class="rvph-v">${shown(cc)}</span><select name="cc" aria-label="${LBL[lang]||LBL.en}">${opts}</select></span><input id="${id}" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" dir="ltr" value="${q}"></span></div>`;
  },
  bind(root){
    const sel=root.querySelector('select[name=cc]'),inp=root.querySelector('input[name=phone]');if(!sel||!inp)return;
    const show=()=>{root.querySelector('.rvph-v').textContent=shown(sel.value)};
    sel.addEventListener('change',()=>{show();inp.focus()});
    // Typing +34… or 0034… picks the country by itself
    inp.addEventListener('input',()=>{
      let d=inp.value.replace(/[^\d+]/g,'');
      if(d.startsWith('00'))d='+'+d.slice(2);
      if(!d.startsWith('+'))return;d=d.slice(1);
      for(let n=3;n>0;n--){const code=+d.slice(0,n);if(d.length<n)continue;
        if(DIAL[sel.value]===code)return;
        const c=MAIN[code]||(CC.find(x=>x[1]===code)||[])[0];if(c){sel.value=c;show();return;}}
    });
  },
  full(root){
    const sel=root.querySelector('select[name=cc]'),inp=root.querySelector('input[name=phone]');
    const raw=(inp&&inp.value||'').trim();if(!raw)return '';
    let d=raw.replace(/[^\d+]/g,'');
    if(d.startsWith('+'))return '+'+d.replace(/\+/g,'');
    if(d.startsWith('00'))return '+'+d.slice(2);
    const cc=sel&&DIAL[sel.value]?sel.value:'IL',dial=String(DIAL[cc]);
    d=d.replace(/\D/g,'');
    if(cc!=='IT')d=d.replace(/^0+/,'');
    if(!(d.startsWith(dial)&&d.length>=dial.length+8))d=dial+d;   // someone typed 972… without the +
    return '+'+d;
  },
  valid(n){const d=String(n||'').replace(/\D/g,'');return d.length>=8&&d.length<=15;}
};
})();

/* Links between the pages (highlights, services, questions, club), from wherever the page is.
   Used by the menus and by the "see services" button after someone gets their code. */
(function(){
const ROOT=new URL('./',document.currentScript.src);   // the folder where signup.js lives = the site root
const PATH={hl:'',sv:'resolveil/#services',ask:'resolveil/#contact',club:'club/'};
const T={
 en:{hl:'Highlights',sv:'Services & prices',ask:'Questions',club:'10% Club',go:'See services and use my 10%',goAsk:'Meanwhile, see services & prices'},
 es:{hl:'Destacados',sv:'Servicios y precios',ask:'Preguntas',club:'Club 10%',go:'Ver servicios y usar mi 10%',goAsk:'Mientras, mira servicios y precios'},
 he:{hl:'הייליטס',sv:'שירותים ומחירים',ask:'שאלות',club:'מועדון 10%',go:'לשירותים ולמימוש 10% ההנחה',goAsk:'בינתיים, לשירותים ולמחירים'},
 ru:{hl:'Избранное',sv:'Услуги и цены',ask:'Вопросы',club:'Клуб 10%',go:'Смотреть услуги и использовать 10%',goAsk:'А пока посмотрите услуги и цены'}};
window.RVLinks={
  text(l,k){return (T[l]||T.en)[k];},
  // The link to a page in a language. On the same page it is only the #part, so nothing reloads.
  href(k,l){
    const [path,hash]=PATH[k].split('#'),u=new URL(path,ROOT);
    const same=x=>x.replace(/index\.html$/,'');
    if(same(u.pathname)===same(location.pathname)&&hash)return '#'+hash;
    return u.pathname+'?lang='+l+(hash?'#'+hash:'');
  },
  // Fills <nav data-rvnav="hl sv ask club"> with those links. "ask=#ask" = that link goes to #ask on this same page.
  nav(l){document.querySelectorAll('[data-rvnav]').forEach(n=>{
    n.innerHTML=n.dataset.rvnav.split(' ').map(x=>{const [k,h]=x.split('=');return `<a href="${h||RVLinks.href(k,l)}">${RVLinks.text(l,k)}</a>`;}).join('');});}
};
})();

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
 wa:'Save to my WhatsApp',waMsg:'My Resolveil code for 10% off my first booking: {c}',keep:'Save your code now. If you lose it, sign up again with the same number or email and we\'ll show it again.',mailed:'We also sent it to your email. If you don\'t see it, check spam.',
 errNeed:'Add your email or WhatsApp number.',errPhone:'Check the phone number and its country code.',errSend:'Something went wrong. Please try again, or message us on Instagram @resolveil.',
 privacy:'We only use your details to send you Resolveil offers. We never share or sell them.',
 opts:['Photo session','Personal image analysis','Green screen set rental','Full production','Reel prep & video editing','AI photo enhancement','Event production','Something else']},
es:{k:'Club Resolveil',t:'10% de descuento en tu primera reserva',lead:'Únete a la lista y obtén 10% de descuento en tu primera sesión o servicio, además de acceso antes que nadie a fechas libres y servicios nuevos.',
 name:'Nombre',email:'Correo',phone:'WhatsApp / teléfono',either:'Correo o WhatsApp: al menos uno.',interest:'¿Qué te interesa? (opcional)',choose:'Elige…',
 consent:'Acepto que Resolveil me contacte con ofertas y novedades. Puedo darme de baja cuando quiera.',btn:'Quiero mi 10%',sending:'Enviando…',
 okT:'¡Ya estás dentro!',okT2:'¡Ya estabas en la lista!',okP:'Tu código personal para 10% de descuento en tu primera reserva:',okN:'Este código es solo tuyo. Mándanoslo cuando reserves por mensaje, o muéstralo al pagar. Un solo uso.',copy:'Copiar código',copied:'Copiado',
 wa:'Guardar en mi WhatsApp',waMsg:'Mi código de Resolveil para 10% de descuento en mi primera reserva: {c}',keep:'Guarda tu código ahora. Si lo pierdes, regístrate otra vez con el mismo número o correo y te lo volvemos a mostrar.',mailed:'También te lo mandamos por correo. Si no lo ves, revisa spam.',
 errNeed:'Agrega tu correo o tu número de WhatsApp.',errPhone:'Revisa el número y su código de país.',errSend:'Algo salió mal. Intenta de nuevo o escríbenos por Instagram @resolveil.',
 privacy:'Solo usamos tus datos para mandarte ofertas de Resolveil. Nunca los compartimos ni los vendemos.',
 opts:['Sesión de fotos','Análisis de imagen personal','Renta de set green screen','Producción completa','Preparación de reels y edición','Mejora de fotos con IA','Producción de eventos','Otra cosa']},
he:{k:'מועדון Resolveil',t:'10% הנחה על ההזמנה הראשונה',lead:'הצטרפו לרשימה וקבלו 10% הנחה על הסשן או השירות הראשון שלכם, וגם גישה ראשונה לתאריכים פנויים ולשירותים חדשים.',
 name:'שם',email:'אימייל',phone:'וואטסאפ / טלפון',either:'אימייל או וואטסאפ, לפחות אחד מהם.',interest:'במה אתם מתעניינים? (לא חובה)',choose:'בחרו…',
 consent:'אני מסכים/ה ש־Resolveil תיצור איתי קשר עם הטבות ועדכונים. אפשר להסיר את עצמי בכל עת.',btn:'לקבלת 10% הנחה',sending:'שולחים…',
 okT:'נרשמתם!',okT2:'אתם כבר ברשימה!',okP:'הקוד האישי שלכם ל־10% הנחה על ההזמנה הראשונה:',okN:'הקוד הזה שלכם בלבד. שלחו לנו אותו כשאתם מזמינים בהודעה, או הציגו אותו בתשלום. לשימוש חד־פעמי.',copy:'העתקת הקוד',copied:'הועתק',
 wa:'שמירה בוואטסאפ שלי',waMsg:'הקוד שלי ב־Resolveil ל־10% הנחה על ההזמנה הראשונה: {c}',keep:'שמרו את הקוד עכשיו. אם הוא יאבד, הירשמו שוב עם אותו מספר או אימייל ונציג אותו שוב.',mailed:'שלחנו אותו גם לאימייל שלכם. אם הוא לא הגיע, בדקו בספאם.',
 errNeed:'הוסיפו אימייל או מספר וואטסאפ.',errPhone:'בדקו את מספר הטלפון ואת קידומת המדינה.',errSend:'משהו השתבש. נסו שוב, או שלחו לנו הודעה באינסטגרם ‎@resolveil.',
 privacy:'נשתמש בפרטים רק כדי לשלוח לכם הטבות של Resolveil. לעולם לא נשתף או נמכור אותם.',
 opts:['סשן צילום','ניתוח תדמית אישית','השכרת סט גרין סקרין','הפקת צילום מלאה','הכנת רילס ועריכת וידאו','שיפור תמונות עם AI','הפקת אירועים','משהו אחר']},
ru:{k:'Клуб Resolveil',t:'Скидка 10% на первый заказ',lead:'Присоединяйтесь к списку и получите скидку 10% на первую съёмку или услугу, а также первыми узнавайте о свободных датах и новых услугах.',
 name:'Имя',email:'Эл. почта',phone:'WhatsApp / телефон',either:'Эл. почта или WhatsApp: хотя бы одно из двух.',interest:'Что вас интересует? (необязательно)',choose:'Выберите…',
 consent:'Я соглашаюсь получать от Resolveil предложения и новости. Отписаться можно в любой момент.',btn:'Получить мои 10%',sending:'Отправляем…',
 okT:'Вы в клубе!',okT2:'Вы уже в списке!',okP:'Ваш личный код на скидку 10% на первый заказ:',okN:'Этот код только для вас. Пришлите его нам, когда будете бронировать в сообщениях, или покажите при оплате. Действует один раз.',copy:'Скопировать код',copied:'Скопировано',
 wa:'Сохранить в моём WhatsApp',waMsg:'Мой код Resolveil на скидку 10% на первый заказ: {c}',keep:'Сохраните код сейчас. Если потеряете его, зарегистрируйтесь ещё раз с тем же номером или эл. почтой, и мы снова его покажем.',mailed:'Мы также отправили его вам на эл. почту. Если письма нет, проверьте спам.',
 errNeed:'Укажите эл. почту или номер WhatsApp.',errPhone:'Проверьте номер телефона и код страны.',errSend:'Что-то пошло не так. Попробуйте ещё раз или напишите нам в Instagram @resolveil.',
 privacy:'Мы используем ваши данные только для того, чтобы присылать предложения Resolveil. Мы никогда не передаём и не продаём их.',
 opts:['Фотосессия','Персональный анализ имиджа','Аренда студии с хромакеем','Полный продакшн','Подготовка рилсов и монтаж видео','Улучшение фото с ИИ','Организация мероприятий','Другое']}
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
.rvs a.rvs-wa{display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;box-sizing:border-box}
.rvs a.rvs-wa:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.rvs-keep{font-weight:600}
.rvs a.rvs-go{display:flex;align-items:center;justify-content:center;min-height:52px;padding:0 24px;border:2px solid var(--acc);border-radius:999px;color:var(--acc);font-weight:700;font-size:17px;text-decoration:none;text-align:center}
.rvs a.rvs-go:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
@media(max-width:760px){.rvs{grid-template-columns:minmax(0,1fr)}}
@media(max-width:480px){.rvs-row{grid-template-columns:minmax(0,1fr)}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const boxes=[];let L='en';
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function draw(el){
  const t=T[L],id=el.dataset.rvsId,done=el.dataset.done==='1',code=el.dataset.code||CODE;
  const side=`<div><span class="rvs-k">${t.k}</span><h2>${esc(t.t).replace('10%','<b dir="ltr">10%</b>')}</h2><p class="rvs-lead">${t.lead}</p><p class="rvs-pv">${t.privacy}</p></div>`;
  if(done){
    // Opens a chat with their own number (or lets them pick one) with the code already written
    const wa='https://wa.me/'+(el.dataset.phone||'')+'?text='+encodeURIComponent(t.waMsg.replace('{c}',code));
    el.innerHTML=`<div class="rvs">${side}<div class="rvs-ok" role="status"><h3>${el.dataset.existing?t.okT2:t.okT}</h3><p>${t.okP}</p><div class="rvs-code"><code dir="ltr">${esc(code)}</code><button type="button" class="rvs-cp">${t.copy}</button></div><a class="rvs-b rvs-wa" href="${esc(wa)}" target="_blank" rel="noopener">${t.wa}</a>${el.dataset.mailed?`<p>${t.mailed}</p>`:''}<p class="rvs-keep">${t.keep}</p><a class="rvs-go" href="${esc(RVLinks.href('sv',L))}">${RVLinks.text(L,'go')}</a><p class="rvs-pv">${t.okN}</p></div></div>`;
    el.querySelector('.rvs-cp').onclick=e=>{try{navigator.clipboard.writeText(code);e.target.textContent=t.copied}catch(_){}};
    return;
  }
  const keep={};el.querySelectorAll('[name]').forEach(f=>keep[f.name]=f.type==='checkbox'?f.checked:f.value);
  el.innerHTML=`<div class="rvs">${side}<form novalidate>
<label>${t.name}<input name="name" autocomplete="name" maxlength="80" required></label>
<div class="rvs-row"><label>${t.email}<input name="email" type="email" autocomplete="email" maxlength="120" dir="ltr"></label>
${RVPhone.html(L,t.phone,id+'-ph',keep)}</div>
<p class="rvs-hint">${t.either}</p>
<label>${t.interest}<select name="interest"><option value="">${t.choose}</option>${t.opts.map((o,i)=>`<option value="${esc(OPT_KEYS[i])}">${o}</option>`).join('')}</select></label>
<label class="rvs-c"><input type="checkbox" name="consent" required><span>${t.consent}</span></label>
<div class="rvs-hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
<p class="rvs-err" id="${id}-err" aria-live="polite"></p>
<button class="rvs-b" type="submit">${t.btn}</button></form></div>`;
  el.querySelectorAll('[name]').forEach(f=>{if(f.name in keep){f.type==='checkbox'?f.checked=keep[f.name]:f.value=keep[f.name]}});
  RVPhone.bind(el);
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
  const ph=RVPhone.full(f);
  if(v('phone')&&!RVPhone.valid(ph)){err.textContent=t.errPhone;f.elements.phone.focus();return;}
  if(!f.elements.consent.checked){f.elements.consent.focus();f.elements.consent.reportValidity();return;}
  if(!ENDPOINT){err.textContent=t.errSend;return;}
  b.disabled=true;b.textContent=t.sending;
  const body=new URLSearchParams({name:v('name'),email:v('email'),phone:ph,interest:v('interest'),consent:'yes',website:v('website'),lang:L,page:el.dataset.page||location.pathname});
  try{
    const r=await fetch(ENDPOINT,{method:'POST',body});
    const j=await r.json();
    if(!j.ok)throw 0;
    el.dataset.code=String(j.code||CODE);if(j.existing)el.dataset.existing='1';if(j.mailed)el.dataset.mailed='1';el.dataset.phone=ph.replace(/\D/g,'');el.dataset.done='1';draw(el);
    try{localStorage.setItem('rv-club','1')}catch(_){}
  }catch(_){err.textContent=t.errSend;b.disabled=false;b.textContent=t.btn;}
}

window.RVSignup={
  endpoint:ENDPOINT,
  mount(el,page){el.dataset.rvsId='rvs'+boxes.length;el.dataset.page=page||'';boxes.push(el);draw(el);},
  setLang(l){if(!T[l])return;L=l;boxes.forEach(draw);}
};
})();
