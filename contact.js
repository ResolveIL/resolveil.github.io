/* Resolveil — questions & quotes form, plus the big banner that leads to it.
   Load it AFTER signup.js (uses RVPhone and the same Apps Script URL).
   Each message is saved in the "Messages" tab of the sheet, you get an email you can answer directly,
   and the person gets their personal 10% club code right away. */
(function(){
const endpoint=()=>(window.RVSignup&&RVSignup.endpoint)||'';

// Topics (same order as the service cards). The sheet always gets the English name.
const TOPICS=['session','analysis','greenscreen','production','reels','ai','event','other'];
const TOPIC_EN=['Photo session','Personal image analysis','Green screen set rental','Full production','Reel prep & video editing','AI photo enhancement','Event production','General question'];
// Extra questions shown for each topic, to know the size of the project.
const FIELDS={session:['people','date'],analysis:[],greenscreen:['hours','people','equip','date'],production:['hours','people','equip','date'],
  reels:['footage','date'],ai:['photos'],event:['guests','date'],other:[]};
const HOURS_EN=['1 hour','2 hours','3 hours','4 hours','5-8 hours','Full day','Not sure yet'];
const FOOT_EN=['Up to 60 min','60-120 min','More than 120 min','Not sure yet'];
const EQUIP_EN=['Extra lighting','Camera','Audio / microphone','Camera operator','Background editing afterwards','I bring my own equipment'];

const T={
en:{k:'Questions & quotes',bt:'Have a question or want a quote?',bp:'Tell us about your project: how many hours of green screen, what equipment, which dates, whatever you need. When you send it, you get your personal 10% code right away, to use once we reply.',bb:'Ask us and get your 10%',
 t:'Ask us or get a quote',lead:'Tell us what you need and how big the project is. We answer every message personally, by email or WhatsApp.',
 steps:['Send your question with your details.','You get your 10% code right away.','Wait for our reply, then use the code when you book.'],
 name:'Name',email:'Email',phone:'WhatsApp / phone',either:'Email or WhatsApp: at least one, so we can answer you.',
 topic:'What is it about?',choose:'Choose…',topics:['Photo session','Personal image analysis','Green screen set rental','Full production','Reel prep & video editing','AI photo enhancement','Event production','Just a question'],
 hours:'How many hours do you need?',hoursO:['1 hour','2 hours','3 hours','4 hours','5 to 8 hours','Full day','Not sure yet'],
 people:'How many people on camera?',guests:'About how many guests?',photos:'How many photos?',
 footage:'How much raw footage do you have?',footO:['Up to 60 minutes','60 to 120 minutes','More than 120 minutes','Not sure yet'],
 equip:'What equipment do you need?',equipO:['Extra lighting','Camera','Audio / microphone','Someone to operate the camera','Background editing afterwards','I bring my own equipment'],
 date:'Approximate date (optional)',msg:'Your question or project',msgPh:'Tell us your idea, what you want to achieve and any question you have.',
 consent:'I also want to get Resolveil offers and news (optional).',btn:'Send and get my 10%',sending:'Sending…',
 okT:'Message sent!',okP:'We got your message and will reply soon, by email or WhatsApp. Meanwhile, here is your personal code for 10% off your first booking:',
 okN:'Use it after we reply, when you book or pay. On deposits, the 10% comes off the final payment. One use only.',
 mailed:'We also sent you a copy by email. If you don\'t see it, check spam.',copy:'Copy code',copied:'Copied',wa:'Save to my WhatsApp',waMsg:'My Resolveil code for 10% off my first booking: {c}',
 keep:'Save your code now. If you lose it, sign up again with the same number or email and we\'ll show it again.',again:'Send another message',
 errNeed:'Add your email or WhatsApp number.',errPhone:'Check the phone number and its country code.',errMsg:'Write your question or tell us about your project.',
 errMany:'You sent several messages in a short time. Please wait a little, or message us on Instagram @resolveil.',errSend:'Something went wrong. Please try again, or message us on Instagram @resolveil.',
 privacy:'We only use your details to answer you, and to send you offers if you ask for them. We never share or sell them.'},
es:{k:'Preguntas y cotizaciones',bt:'¿Tienes una pregunta o quieres cotizar?',bp:'Cuéntanos tu proyecto: cuántas horas de green screen, qué equipo, qué fechas, lo que necesites. Al enviarlo recibes al instante tu código personal de 10%, para usarlo cuando te respondamos.',bb:'Pregúntanos y obtén tu 10%',
 t:'Pregúntanos o pide una cotización',lead:'Cuéntanos qué necesitas y de qué tamaño es el proyecto. Respondemos cada mensaje personalmente, por correo o WhatsApp.',
 steps:['Envía tu pregunta con tus datos.','Recibes tu código de 10% al instante.','Espera nuestra respuesta y usa el código al reservar.'],
 name:'Nombre',email:'Correo',phone:'WhatsApp / teléfono',either:'Correo o WhatsApp: al menos uno, para poder responderte.',
 topic:'¿Sobre qué es?',choose:'Elige…',topics:['Sesión de fotos','Análisis de imagen personal','Renta de set green screen','Producción completa','Preparación de reels y edición','Mejora de fotos con IA','Producción de eventos','Solo una pregunta'],
 hours:'¿Cuántas horas necesitas?',hoursO:['1 hora','2 horas','3 horas','4 horas','De 5 a 8 horas','Día completo','Todavía no sé'],
 people:'¿Cuántas personas salen a cuadro?',guests:'¿Cuántos invitados, más o menos?',photos:'¿Cuántas fotos?',
 footage:'¿Cuánto material tienes?',footO:['Hasta 60 minutos','De 60 a 120 minutos','Más de 120 minutos','Todavía no sé'],
 equip:'¿Qué equipo necesitas?',equipO:['Iluminación extra','Cámara','Audio / micrófono','Alguien que opere la cámara','Edición del fondo después','Llevo mi propio equipo'],
 date:'Fecha aproximada (opcional)',msg:'Tu pregunta o proyecto',msgPh:'Cuéntanos tu idea, qué quieres lograr y cualquier duda que tengas.',
 consent:'También quiero recibir ofertas y novedades de Resolveil (opcional).',btn:'Enviar y obtener mi 10%',sending:'Enviando…',
 okT:'¡Mensaje enviado!',okP:'Recibimos tu mensaje y te respondemos pronto, por correo o WhatsApp. Mientras, este es tu código personal para 10% de descuento en tu primera reserva:',
 okN:'Úsalo cuando te respondamos, al reservar o pagar. En los depósitos, el 10% se descuenta del pago final. Un solo uso.',
 mailed:'También te mandamos una copia por correo. Si no la ves, revisa spam.',copy:'Copiar código',copied:'Copiado',wa:'Guardar en mi WhatsApp',waMsg:'Mi código de Resolveil para 10% de descuento en mi primera reserva: {c}',
 keep:'Guarda tu código ahora. Si lo pierdes, regístrate otra vez con el mismo número o correo y te lo volvemos a mostrar.',again:'Enviar otro mensaje',
 errNeed:'Agrega tu correo o tu número de WhatsApp.',errPhone:'Revisa el número y su código de país.',errMsg:'Escribe tu pregunta o cuéntanos tu proyecto.',
 errMany:'Enviaste varios mensajes en poco tiempo. Espera un poco o escríbenos por Instagram @resolveil.',errSend:'Algo salió mal. Intenta de nuevo o escríbenos por Instagram @resolveil.',
 privacy:'Solo usamos tus datos para responderte, y para mandarte ofertas si así lo pides. Nunca los compartimos ni los vendemos.'},
he:{k:'שאלות והצעות מחיר',bt:'יש לכם שאלה או רוצים הצעת מחיר?',bp:'ספרו לנו על הפרויקט: כמה שעות גרין סקרין, איזה ציוד, באילו תאריכים, כל מה שאתם צריכים. כששולחים, מקבלים מיד קוד אישי ל־10% הנחה, לשימוש אחרי שנענה לכם.',bb:'שאלו אותנו וקבלו 10%',
 t:'שאלו אותנו או בקשו הצעת מחיר',lead:'ספרו לנו מה אתם צריכים ומה היקף הפרויקט. אנחנו עונים לכל הודעה באופן אישי, במייל או בוואטסאפ.',
 steps:['שולחים את השאלה עם הפרטים שלכם.','מקבלים מיד את קוד ה־10%.','מחכים לתשובה שלנו ומשתמשים בקוד בהזמנה.'],
 name:'שם',email:'אימייל',phone:'וואטסאפ / טלפון',either:'אימייל או וואטסאפ, לפחות אחד מהם, כדי שנוכל לענות לכם.',
 topic:'במה מדובר?',choose:'בחרו…',topics:['סשן צילום','ניתוח תדמית אישית','השכרת סט גרין סקרין','הפקת צילום מלאה','הכנת רילס ועריכת וידאו','שיפור תמונות עם AI','הפקת אירועים','סתם שאלה'],
 hours:'כמה שעות אתם צריכים?',hoursO:['שעה','שעתיים','3 שעות','4 שעות','5 עד 8 שעות','יום שלם','עוד לא יודעים'],
 people:'כמה אנשים מצטלמים?',guests:'בערך כמה אורחים?',photos:'כמה תמונות?',
 footage:'כמה חומר גלם יש לכם?',footO:['עד 60 דקות','60 עד 120 דקות','יותר מ־120 דקות','עוד לא יודעים'],
 equip:'איזה ציוד אתם צריכים?',equipO:['תאורה נוספת','מצלמה','סאונד / מיקרופון','מישהו שיפעיל את המצלמה','עריכת הרקע אחר כך','אביא ציוד משלי'],
 date:'תאריך משוער (לא חובה)',msg:'השאלה או הפרויקט שלכם',msgPh:'ספרו לנו על הרעיון, מה תרצו להשיג וכל שאלה שיש לכם.',
 consent:'אני רוצה לקבל גם הטבות ועדכונים מ־Resolveil (לא חובה).',btn:'לשליחה ולקבלת 10%',sending:'שולחים…',
 okT:'ההודעה נשלחה!',okP:'קיבלנו את ההודעה ונענה לכם בקרוב, במייל או בוואטסאפ. בינתיים, זה הקוד האישי שלכם ל־10% הנחה על ההזמנה הראשונה:',
 okN:'השתמשו בו אחרי שנענה לכם, בהזמנה או בתשלום. במקדמות, ה־10% יורדים מהתשלום הסופי. לשימוש חד־פעמי.',
 mailed:'שלחנו לכם גם עותק במייל. אם הוא לא הגיע, בדקו בספאם.',copy:'העתקת הקוד',copied:'הועתק',wa:'שמירה בוואטסאפ שלי',waMsg:'הקוד שלי ב־Resolveil ל־10% הנחה על ההזמנה הראשונה: {c}',
 keep:'שמרו את הקוד עכשיו. אם הוא יאבד, הירשמו שוב עם אותו מספר או אימייל ונציג אותו שוב.',again:'לשליחת הודעה נוספת',
 errNeed:'הוסיפו אימייל או מספר וואטסאפ.',errPhone:'בדקו את מספר הטלפון ואת קידומת המדינה.',errMsg:'כתבו את השאלה שלכם או ספרו לנו על הפרויקט.',
 errMany:'שלחתם כמה הודעות בזמן קצר. חכו קצת, או שלחו לנו הודעה באינסטגרם ‎@resolveil.',errSend:'משהו השתבש. נסו שוב, או שלחו לנו הודעה באינסטגרם ‎@resolveil.',
 privacy:'נשתמש בפרטים רק כדי לענות לכם, ולשלוח הטבות אם ביקשתם. לעולם לא נשתף או נמכור אותם.'},
ru:{k:'Вопросы и расчёт стоимости',bt:'Есть вопрос или нужен расчёт стоимости?',bp:'Расскажите о проекте: сколько часов хромакея, какое оборудование, какие даты, всё, что нужно. После отправки вы сразу получите личный код на скидку 10%, чтобы использовать его после нашего ответа.',bb:'Спросить и получить 10%',
 t:'Задайте вопрос или запросите расчёт',lead:'Расскажите, что вам нужно и какого масштаба проект. Мы лично отвечаем на каждое сообщение, по эл. почте или в WhatsApp.',
 steps:['Отправьте вопрос со своими контактами.','Сразу получите код на скидку 10%.','Дождитесь нашего ответа и используйте код при бронировании.'],
 name:'Имя',email:'Эл. почта',phone:'WhatsApp / телефон',either:'Эл. почта или WhatsApp: хотя бы одно, чтобы мы могли ответить.',
 topic:'О чём ваш вопрос?',choose:'Выберите…',topics:['Фотосессия','Персональный анализ имиджа','Аренда студии с хромакеем','Полный продакшн','Подготовка рилсов и монтаж видео','Улучшение фото с ИИ','Организация мероприятий','Просто вопрос'],
 hours:'Сколько часов вам нужно?',hoursO:['1 час','2 часа','3 часа','4 часа','От 5 до 8 часов','Целый день','Пока не знаю'],
 people:'Сколько человек в кадре?',guests:'Примерно сколько гостей?',photos:'Сколько фото?',
 footage:'Сколько у вас исходного материала?',footO:['До 60 минут','От 60 до 120 минут','Больше 120 минут','Пока не знаю'],
 equip:'Какое оборудование вам нужно?',equipO:['Дополнительный свет','Камера','Звук / микрофон','Оператор камеры','Обработка фона после съёмки','Принесу своё оборудование'],
 date:'Примерная дата (необязательно)',msg:'Ваш вопрос или проект',msgPh:'Расскажите об идее, чего хотите добиться, и задайте любые вопросы.',
 consent:'Я также хочу получать предложения и новости Resolveil (необязательно).',btn:'Отправить и получить 10%',sending:'Отправляем…',
 okT:'Сообщение отправлено!',okP:'Мы получили ваше сообщение и скоро ответим, по эл. почте или в WhatsApp. А пока вот ваш личный код на скидку 10% на первый заказ:',
 okN:'Используйте его после нашего ответа, при бронировании или оплате. При предоплате 10% вычитаются из итогового платежа. Действует один раз.',
 mailed:'Мы также отправили вам копию на эл. почту. Если письма нет, проверьте спам.',copy:'Скопировать код',copied:'Скопировано',wa:'Сохранить в моём WhatsApp',waMsg:'Мой код Resolveil на скидку 10% на первый заказ: {c}',
 keep:'Сохраните код сейчас. Если потеряете его, зарегистрируйтесь ещё раз с тем же номером или эл. почтой, и мы снова его покажем.',again:'Отправить ещё одно сообщение',
 errNeed:'Укажите эл. почту или номер WhatsApp.',errPhone:'Проверьте номер телефона и код страны.',errMsg:'Напишите ваш вопрос или расскажите о проекте.',
 errMany:'Вы отправили несколько сообщений за короткое время. Подождите немного или напишите нам в Instagram @resolveil.',errSend:'Что-то пошло не так. Попробуйте ещё раз или напишите нам в Instagram @resolveil.',
 privacy:'Мы используем ваши данные только для ответа и, если вы попросите, для отправки предложений. Мы никогда не передаём и не продаём их.'}
};

const css=`
.rvc-ban{background:var(--accbg,#812D40);color:#F3ECDD}
.rvc-ban .wrap{display:flex;align-items:center;justify-content:space-between;gap:18px 40px;flex-wrap:wrap}
.rvc-ban h2{font-size:clamp(30px,4.4vw,52px);color:#F3ECDD;margin:0 0 10px}
.rvc-ban h2 b{color:#E8DDC7;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:6px}
.rvc-ban p{margin:0;max-width:40em;font-size:clamp(16px,1.6vw,19px);color:#F3ECDD}
.rvc-ban a.rvc-go{display:inline-flex;align-items:center;justify-content:center;min-height:56px;padding:0 28px;border-radius:999px;background:#F3ECDD;color:#812D40;font-weight:800;font-size:18px;text-decoration:none;text-align:center}
.rvc-ban a.rvc-go:focus-visible{outline:3px solid #F3ECDD;outline-offset:3px}
.rvc-steps{margin:16px 0 14px;padding:0;list-style:none;display:grid;gap:10px;counter-reset:s}
.rvc-steps li{display:flex;gap:12px;align-items:flex-start;font-weight:600;counter-increment:s}
.rvc-steps li::before{content:counter(s);flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--accbg,#812D40);color:#F3ECDD;font-size:15px}
.rvs textarea{width:100%;min-height:140px;padding:10px 12px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink);font:inherit;font-weight:400;resize:vertical}
.rvs textarea:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.rvc-x{display:grid;gap:14px}.rvc-x:empty{display:none}
.rvc-eq{border:0;margin:0;padding:0;display:grid;gap:8px}
.rvc-eq legend{font-size:15px;font-weight:600;padding:0;margin-bottom:6px}
.rvc-eq div{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,210px),1fr));gap:8px}
.rvs .rvc-eq label{display:flex;gap:10px;align-items:center;font-weight:400;font-size:15px;min-height:40px;padding:0 10px;border:1px solid var(--line);border-radius:4px;background:var(--bg);cursor:pointer}
.rvc-eq input{width:20px;height:20px;margin:0;flex:none;accent-color:var(--accbg,#812D40)}
.rvc-again{min-height:44px;padding:0 16px;border:1.5px solid var(--acc);border-radius:999px;background:none;color:var(--acc);font:inherit;font-weight:700;cursor:pointer;justify-self:start}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

const boxes=[],bans=[];let L='en',preset='';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const opt=(vals,labels,cur)=>vals.map((v,i)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(labels[i])}</option>`).join('');

function extras(t,topic,k,id){
  return (FIELDS[topic]||[]).map(f=>{
    if(f==='hours')return `<label>${t.hours}<select name="hours"><option value="">${t.choose}</option>${opt(HOURS_EN,t.hoursO,k.hours)}</select></label>`;
    if(f==='footage')return `<label>${t.footage}<select name="footage"><option value="">${t.choose}</option>${opt(FOOT_EN,t.footO,k.footage)}</select></label>`;
    if(f==='people'||f==='guests'||f==='photos')return `<label>${t[f]}<input name="${f}" type="number" min="1" max="9999" inputmode="numeric" dir="ltr" value="${esc(k[f]||'')}"></label>`;
    if(f==='date')return `<label>${t.date}<input name="date" type="date" dir="ltr" value="${esc(k.date||'')}"></label>`;
    if(f==='equip')return `<fieldset class="rvc-eq"><legend>${t.equip}</legend><div>${EQUIP_EN.map((v,i)=>`<label><input type="checkbox" name="equip" value="${esc(v)}"${(k.equip||[]).includes(v)?' checked':''}><span>${esc(t.equipO[i])}</span></label>`).join('')}</div></fieldset>`;
    return '';
  }).join('');
}

// Remembers what was typed, so changing language or topic never erases it.
function grab(el){
  const k={equip:[]};
  el.querySelectorAll('form [name]').forEach(f=>{
    if(f.name==='equip'){if(f.checked)k.equip.push(f.value);}
    else k[f.name]=f.type==='checkbox'?f.checked:f.value;
  });
  return k;
}

function draw(el,k){
  const t=T[L],id=el.dataset.rvcId;
  const side=`<div><span class="rvs-k">${t.k}</span><h2>${esc(t.t)}</h2><p class="rvs-lead">${t.lead}</p><ol class="rvc-steps">${t.steps.map(s=>`<li>${esc(s).replace('10%','<b dir="ltr">10%</b>')}</li>`).join('')}</ol><p class="rvs-pv">${t.privacy}</p></div>`;
  if(el.dataset.done==='1'){
    const code=el.dataset.code;
    const wa='https://wa.me/'+(el.dataset.phone||'')+'?text='+encodeURIComponent(t.waMsg.replace('{c}',code));
    el.innerHTML=`<div class="rvs">${side}<div class="rvs-ok" role="status" tabindex="-1"><h3>${t.okT}</h3><p>${t.okP}</p><div class="rvs-code"><code dir="ltr">${esc(code)}</code><button type="button" class="rvs-cp">${t.copy}</button></div><a class="rvs-b rvs-wa" href="${esc(wa)}" target="_blank" rel="noopener">${t.wa}</a>${el.dataset.mailed?`<p>${t.mailed}</p>`:''}<p class="rvs-keep">${t.keep}</p><a class="rvs-go" href="${esc(RVLinks.href('sv',L))}">${RVLinks.text(L,'goAsk')}</a><p class="rvs-pv">${t.okN}</p><button type="button" class="rvc-again">${t.again}</button></div></div>`;
    el.querySelector('.rvs-cp').onclick=e=>{try{navigator.clipboard.writeText(code);e.target.textContent=t.copied}catch(_){}};
    el.querySelector('.rvc-again').onclick=()=>{el.dataset.done='';draw(el,{name:el.dataset.name,email:el.dataset.email,phone:el.dataset.phoneRaw,cc:el.dataset.cc});};
    return;
  }
  k=k||grab(el);
  if(preset){k.topic=preset;preset='';}
  el.innerHTML=`<div class="rvs">${side}<form novalidate>
<label>${t.name}<input name="name" autocomplete="name" maxlength="80" required value="${esc(k.name||'')}"></label>
<div class="rvs-row"><label>${t.email}<input name="email" type="email" autocomplete="email" maxlength="120" dir="ltr" value="${esc(k.email||'')}"></label>
${RVPhone.html(L,t.phone,id+'-ph',k)}</div>
<p class="rvs-hint">${t.either}</p>
<label>${t.topic}<select name="topic"><option value="">${t.choose}</option>${opt(TOPICS,t.topics,k.topic)}</select></label>
<div class="rvc-x">${extras(t,k.topic,k,id)}</div>
<label>${t.msg}<textarea name="msg" maxlength="2000" required placeholder="${esc(t.msgPh)}">${esc(k.msg||'')}</textarea></label>
<label class="rvs-c"><input type="checkbox" name="consent"${k.consent?' checked':''}><span>${t.consent}</span></label>
<div class="rvs-hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
<p class="rvs-err" aria-live="polite"></p>
<button class="rvs-b" type="submit">${t.btn}</button></form></div>`;
  RVPhone.bind(el);
  const f=el.querySelector('form');
  f.elements.topic.addEventListener('change',()=>{const kk=grab(el);el.querySelector('.rvc-x').innerHTML=extras(T[L],kk.topic,kk,id);});
  f.addEventListener('submit',e=>send(e,el));
}

// The project size in one line, in English, for the sheet and your email.
function details(f,topic){
  const g=n=>f.elements[n]&&f.elements[n].value!==undefined?String(f.elements[n].value).trim():'';
  const out=[];
  (FIELDS[topic]||[]).forEach(x=>{
    if(x==='equip'){const v=[...f.querySelectorAll('input[name=equip]:checked')].map(i=>i.value);if(v.length)out.push('Equipment: '+v.join(', '));return;}
    const v=g(x);if(!v)return;
    out.push({hours:'Hours',people:'People on camera',guests:'Guests',photos:'Photos',footage:'Raw footage',date:'Date'}[x]+': '+v);
  });
  return out.join(' · ');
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
  if(v('msg').length<3){err.textContent=t.errMsg;f.elements.msg.focus();return;}
  if(!endpoint()){err.textContent=t.errSend;return;}
  const topic=v('topic'),ti=TOPICS.indexOf(topic);
  b.disabled=true;b.textContent=t.sending;
  const body=new URLSearchParams({action:'contact',name:v('name'),email:v('email'),phone:ph,topic:ti>=0?TOPIC_EN[ti]:'',
    details:details(f,topic),msg:v('msg'),consent:f.elements.consent.checked?'yes':'no',website:v('website'),lang:L,page:el.dataset.page||location.pathname});
  try{
    const r=await fetch(endpoint(),{method:'POST',body});
    const j=await r.json();
    if(!j.ok){err.textContent=j.error==='many'?t.errMany:t.errSend;b.disabled=false;b.textContent=t.btn;return;}
    Object.assign(el.dataset,{done:'1',code:String(j.code),mailed:j.mailed?'1':'',phone:ph.replace(/\D/g,''),
      name:v('name'),email:v('email'),phoneRaw:v('phone'),cc:f.elements.cc?f.elements.cc.value:''});
    draw(el);
    const ok=el.querySelector('.rvs-ok');if(ok){ok.focus({preventScroll:true});ok.scrollIntoView({block:'nearest'});}
    try{localStorage.setItem('rv-club','1')}catch(_){}
  }catch(_){err.textContent=t.errSend;b.disabled=false;b.textContent=t.btn;}
}

function drawBan(x){
  const t=T[L];
  x.el.innerHTML=`<div class="wrap"><div><h2>${esc(t.bt)}</h2><p>${esc(t.bp).replace('10%','<b dir="ltr">10%</b>')}</p></div><a class="rvc-go" href="${esc(x.href())}">${esc(t.bb)}</a></div>`;
}

window.RVContact={
  topics:TOPICS,
  // el: empty element for the form; page: name saved in the sheet
  mount(el,page){el.dataset.rvcId='rvc'+boxes.length;el.dataset.page=page||'';boxes.push(el);draw(el,{});},
  // el: empty <section class="band rvc-ban">; href: link of the button (string or function returning one)
  banner(el,href){const x={el,href:typeof href==='function'?href:()=>href};bans.push(x);drawBan(x);},
  // Opens the form already on a topic (e.g. from a service card)
  preset(topic){if(!TOPICS.includes(topic))return;preset=topic;boxes.forEach(el=>{if(el.dataset.done!=='1'){const k=grab(el);draw(el,k);}});},
  setLang(l){if(!T[l])return;L=l;boxes.forEach(el=>draw(el));bans.forEach(drawBan);}
};
})();
