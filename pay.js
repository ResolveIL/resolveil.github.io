/* Resolveil — online payment with PayPal (window that opens from the service cards).
   Uses the same Apps Script URL as signup.js. The real price is decided in google-sheets/Code.gs:
   the prices here are only for showing the total before paying. */
(function(){
const ITEMS={
 session:{p:75,club:1},
 analysis:{p:600,club:1},
 analysis3:{p:200,club:1,parts:3},   // 3 monthly payments (PayPal subscription)
 greenscreen:{p:75,dep:1},
 production:{p:75,dep:1},
 reels:{p:75,dep:1},
 ai1:{p:30,club:1,ai:1},
 ai5:{p:120,club:1,ai:1}
};
// Cards with options to choose from inside the window
const GROUPS={analysis:['analysis','analysis3'],ai:['ai1','ai5']};
// AI styles (same keys as STYLES in Code.gs). The cut-off names are on purpose.
const STYLES=['natural','illustration','popart','fantasy','digital','vintage','cyberpunk','concept','rembrandt'];
const STYLE_FIXED={digital:'Digital art, digital drawing, lines of differ…',vintage:'Vintage golden age co…',cyberpunk:'Cyberpunk aesthetic inspired by Ak…',concept:'Concept art style inspired by Al…',rembrandt:'Inspired by Rembrandt and Cara…'};
const OFF=0.10;
const LOC={en:'en_US',es:'es_ES',he:'he_IL',ru:'ru_RU'};

const T={
en:{k:'Pay online',dep:'Deposit: 1 hour',name:'Name',email:'Email',phone:'WhatsApp / phone',either:'Email or WhatsApp: at least one, so we can set the date with you.',
 code:'Club code (optional)',apply:'Apply',codeOk:'10% club discount applied.',codeBad:'We can\'t find this code. Check it and try again.',codeUsed:'This code was already used.',codeErr:'We couldn\'t check the code right now. Try again.',
 codeDep:'Your 10% club code applies to the final payment, not to this deposit.',total:'Total',payWith:'Pay safely with PayPal or a card:',loading:'Loading PayPal…',
 errNeed:'Add your email or WhatsApp number.',errPhone:'Check the phone number and its country code.',errLoad:'Online payment is not available right now. Message us on Instagram @resolveil to book.',
 errPay:'The payment did not go through and nothing was charged. Try again or use another card.',declined:'Your card was declined. Try another payment method.',
 errConfirm:'We could not confirm the payment. If PayPal charged you, message us on Instagram @resolveil with this reference:',
 opts:{analysis:'Full payment',analysis3:'3 monthly payments',ai1:'1 photo',ai5:'5 photos, same style'},choose:'Choose an option',anNote:'Full payment: your complete 1-year plan at once. 3 payments: each one gives you 2 months of your plan.',style:'Style',chooseStyle:'Choose a style…',errStyle:'Choose a style for your photos.',
 styles:{natural:'Natural touch-up',illustration:'Illustration',popart:'Pop art',fantasy:'Fantasy'},
 aiNote:'In the 5-photo package all photos get the same style. Ideas with many changes or details are quoted by message.',
 today:'Today',partsNote:'You pay {a} today and PayPal charges the same amount each month, {m} more times. No interest.',
 okT:'Payment received!',okP:'Thanks, {n}. We got your payment of {a}.',okNext:'We will contact you soon to set the date.',
 okAI:'Next step: send us your photo(s) in full quality by WeTransfer, by email or with a Google Drive link to:',
 okParts:'This is payment 1 of {p}. PayPal will charge the next ones automatically, one each month.',okMail:'We also sent you an email with these details.',pending:'PayPal is still reviewing this payment. We will let you know when it clears.',
 ref:'Payment reference:',close:'Close',test:'Test mode: no real money is charged.'},
es:{k:'Pagar en línea',dep:'Depósito: 1 hora',name:'Nombre',email:'Correo',phone:'WhatsApp / teléfono',either:'Correo o WhatsApp: al menos uno, para acordar la fecha contigo.',
 code:'Código del club (opcional)',apply:'Aplicar',codeOk:'Descuento del club de 10% aplicado.',codeBad:'No encontramos este código. Revísalo e intenta de nuevo.',codeUsed:'Este código ya se usó.',codeErr:'No pudimos revisar el código ahora. Intenta de nuevo.',
 codeDep:'Tu código de 10% del club se aplica al pago final, no a este depósito.',total:'Total',payWith:'Paga seguro con PayPal o con tarjeta:',loading:'Cargando PayPal…',
 errNeed:'Agrega tu correo o tu número de WhatsApp.',errPhone:'Revisa el número y su código de país.',errLoad:'El pago en línea no está disponible ahora. Escríbenos por Instagram @resolveil para reservar.',
 errPay:'El pago no se completó y no se cobró nada. Intenta de nuevo o usa otra tarjeta.',declined:'Tu tarjeta fue rechazada. Prueba con otro método de pago.',
 errConfirm:'No pudimos confirmar el pago. Si PayPal te cobró, escríbenos por Instagram @resolveil con esta referencia:',
 opts:{analysis:'Pago completo',analysis3:'3 pagos mensuales',ai1:'1 foto',ai5:'5 fotos, mismo estilo'},choose:'Elige una opción',anNote:'Pago completo: tu plan completo de un año de una vez. 3 pagos: cada uno te da 2 meses de tu plan.',style:'Estilo',chooseStyle:'Elige un estilo…',errStyle:'Elige un estilo para tus fotos.',
 styles:{natural:'Retoque natural',illustration:'Ilustración',popart:'Pop art',fantasy:'Fantasía'},
 aiNote:'En el paquete de 5 fotos, todas llevan el mismo estilo. Las ideas con muchos cambios o detalles se cotizan por mensaje.',
 today:'Hoy',partsNote:'Pagas {a} hoy y PayPal cobra lo mismo cada mes, {m} veces más. Sin intereses.',
 okT:'¡Pago recibido!',okP:'Gracias, {n}. Recibimos tu pago de {a}.',okNext:'Te contactamos pronto para acordar la fecha.',
 okAI:'Siguiente paso: mándanos tu(s) foto(s) en calidad completa por WeTransfer, por correo o con un enlace de Google Drive a:',
 okParts:'Este es el pago 1 de {p}. PayPal cobrará los siguientes automáticamente, uno cada mes.',okMail:'También te mandamos un correo con estos datos.',pending:'PayPal todavía está revisando este pago. Te avisamos cuando se confirme.',
 ref:'Referencia del pago:',close:'Cerrar',test:'Modo de prueba: no se cobra dinero real.'},
he:{k:'תשלום אונליין',dep:'מקדמה: שעה אחת',name:'שם',email:'אימייל',phone:'וואטסאפ / טלפון',either:'אימייל או וואטסאפ, לפחות אחד מהם, כדי שנוכל לקבוע איתכם תאריך.',
 code:'קוד מועדון (לא חובה)',apply:'החלה',codeOk:'הנחת המועדון של 10% הוחלה.',codeBad:'לא מצאנו את הקוד הזה. בדקו אותו ונסו שוב.',codeUsed:'הקוד הזה כבר נוצל.',codeErr:'לא הצלחנו לבדוק את הקוד כרגע. נסו שוב.',
 codeDep:'קוד ה־10% של המועדון יחול על התשלום הסופי, לא על המקדמה.',total:'סה״כ לתשלום',payWith:'שלמו בבטחה עם PayPal או בכרטיס:',loading:'טוענים את PayPal…',
 errNeed:'הוסיפו אימייל או מספר וואטסאפ.',errPhone:'בדקו את מספר הטלפון ואת קידומת המדינה.',errLoad:'התשלום האונליין לא זמין כרגע. שלחו לנו הודעה באינסטגרם ‎@resolveil כדי להזמין.',
 errPay:'התשלום לא עבר ולא חויבתם. נסו שוב או השתמשו בכרטיס אחר.',declined:'הכרטיס נדחה. נסו אמצעי תשלום אחר.',
 errConfirm:'לא הצלחנו לאשר את התשלום. אם PayPal חייבה אתכם, שלחו לנו הודעה באינסטגרם ‎@resolveil עם האסמכתה הזו:',
 opts:{analysis:'תשלום מלא',analysis3:'3 תשלומים חודשיים',ai1:'תמונה אחת',ai5:'5 תמונות, אותו סגנון'},choose:'בחרו אפשרות',anNote:'תשלום מלא: כל תוכנית השנה בבת אחת. 3 תשלומים: כל תשלום נותן לכם חודשיים מהתוכנית.',style:'סגנון',chooseStyle:'בחרו סגנון…',errStyle:'בחרו סגנון לתמונות שלכם.',
 styles:{natural:'ליטוש טבעי',illustration:'איור',popart:'פופ ארט',fantasy:'פנטזיה'},
 aiNote:'בחבילת 5 התמונות כל התמונות מקבלות את אותו סגנון. רעיונות עם הרבה שינויים ופרטים מתומחרים בהודעה.',
 today:'היום',partsNote:'משלמים {a} היום, ו־PayPal מחייבת את אותו סכום כל חודש, עוד {m} פעמים. בלי ריבית.',
 okT:'התשלום התקבל!',okP:'תודה, {n}. קיבלנו את התשלום שלכם בסך {a}.',okNext:'ניצור איתכם קשר בקרוב כדי לקבוע תאריך.',
 okAI:'השלב הבא: שלחו לנו את התמונות באיכות מלאה ב־WeTransfer, במייל או בקישור ל־Google Drive אל:',
 okParts:'זה תשלום 1 מתוך {p}. PayPal תחייב את הבאים אוטומטית, אחד בכל חודש.',okMail:'שלחנו לכם גם מייל עם הפרטים האלה.',pending:'PayPal עדיין בודקת את התשלום. נעדכן אתכם כשיאושר.',
 ref:'מספר אסמכתה:',close:'סגירה',test:'מצב בדיקה: לא יחויב כסף אמיתי.'},
ru:{k:'Оплата онлайн',dep:'Предоплата: 1 час',name:'Имя',email:'Эл. почта',phone:'WhatsApp / телефон',either:'Эл. почта или WhatsApp: хотя бы одно, чтобы мы могли согласовать с вами дату.',
 code:'Код клуба (необязательно)',apply:'Применить',codeOk:'Клубная скидка 10% применена.',codeBad:'Мы не нашли этот код. Проверьте его и попробуйте ещё раз.',codeUsed:'Этот код уже использован.',codeErr:'Сейчас не удалось проверить код. Попробуйте ещё раз.',
 codeDep:'Ваш клубный код на 10% действует на итоговый платёж, а не на эту предоплату.',total:'Итого',payWith:'Безопасная оплата через PayPal или картой:',loading:'Загружаем PayPal…',
 errNeed:'Укажите эл. почту или номер WhatsApp.',errPhone:'Проверьте номер телефона и код страны.',errLoad:'Онлайн-оплата сейчас недоступна. Напишите нам в Instagram @resolveil, чтобы забронировать.',
 errPay:'Платёж не прошёл, деньги не списаны. Попробуйте ещё раз или используйте другую карту.',declined:'Ваша карта отклонена. Попробуйте другой способ оплаты.',
 errConfirm:'Нам не удалось подтвердить платёж. Если PayPal списал деньги, напишите нам в Instagram @resolveil и укажите этот номер:',
 opts:{analysis:'Полная оплата',analysis3:'3 ежемесячных платежа',ai1:'1 фото',ai5:'5 фото в одном стиле'},choose:'Выберите вариант',anNote:'Полная оплата: весь план на год сразу. 3 платежа: каждый даёт вам 2 месяца плана.',style:'Стиль',chooseStyle:'Выберите стиль…',errStyle:'Выберите стиль для ваших фото.',
 styles:{natural:'Естественная ретушь',illustration:'Иллюстрация',popart:'Поп-арт',fantasy:'Фэнтези'},
 aiNote:'В пакете из 5 фото все снимки делаются в одном стиле. Идеи с большим количеством изменений или деталей оцениваются отдельно, в сообщениях.',
 today:'Сегодня',partsNote:'Вы платите {a} сегодня, а PayPal списывает ту же сумму каждый месяц, ещё {m} раза. Без процентов.',
 okT:'Оплата получена!',okP:'Спасибо, {n}. Мы получили ваш платёж на сумму {a}.',okNext:'Мы скоро свяжемся с вами, чтобы согласовать дату.',
 okAI:'Следующий шаг: пришлите нам фото в полном качестве через WeTransfer, по эл. почте или ссылкой на Google Drive на адрес:',
 okParts:'Это платёж 1 из {p}. Следующие PayPal спишет автоматически, по одному в месяц.',okMail:'Мы также отправили вам письмо с этими данными.',pending:'PayPal ещё проверяет этот платёж. Мы сообщим вам, когда он пройдёт.',
 ref:'Номер платежа:',close:'Закрыть',test:'Тестовый режим: реальные деньги не списываются.'}
};

const css=`
.rvp{width:min(520px,calc(100% - 24px));max-height:calc(100dvh - 24px);border:1px solid var(--line);border-radius:6px;background:var(--card,var(--bg));color:var(--ink);padding:clamp(20px,4vw,32px);box-sizing:border-box}
.rvp::backdrop{background:rgba(22,23,27,.78)}
.rvp-x{position:absolute;top:10px;inset-inline-end:10px;min-width:44px;min-height:44px;border:0;border-radius:4px;background:none;color:var(--ink);font:700 20px system-ui,sans-serif;cursor:pointer}
.rvp-k{font-weight:700;font-size:13px;letter-spacing:.6px;text-transform:uppercase;color:var(--acc);margin:0}
.rvp h2{font-size:clamp(28px,4vw,36px);margin:6px 48px 4px 0}:root[dir=rtl] .rvp h2{margin:6px 0 4px 48px}
.rvp-tag{display:inline-block;font-size:13px;font-weight:700;color:var(--acc);border:1px solid var(--acc);padding:2px 10px;border-radius:999px;margin:0}
.rvp form{display:grid;gap:14px;margin-top:16px}
.rvp-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
.rvp label{display:grid;gap:6px;font-size:15px;font-weight:600}
.rvp input{width:100%;min-height:48px;padding:0 12px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink);font:inherit;font-weight:400;box-sizing:border-box}
.rvp input:focus-visible,.rvp button:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.rvp-cd{display:flex;gap:8px}.rvp-cd input{flex:1;min-width:0;text-transform:uppercase;letter-spacing:1px}
.rvp-ap{min-height:48px;padding:0 18px;border:1.5px solid var(--acc);border-radius:999px;background:none;color:var(--acc);font:inherit;font-weight:700;cursor:pointer}
.rvp-ap:disabled{opacity:.6;cursor:wait}
.rvp-note,.rvp-hint{margin:0;font-size:14px;color:var(--soft)}.rvp-hint{margin-top:-6px}
.rvp-msg{margin:-6px 0 0;font-size:14px;font-weight:600}.rvp-msg:empty{display:none}.rvp-msg.ok{color:var(--ink)}.rvp-msg.bad{color:var(--acc)}
.rvp-note.dep{border-inline-start:3px solid var(--acc);padding-inline-start:10px}
.rvp-tot{display:flex;justify-content:space-between;align-items:baseline;gap:10px;border-top:1px solid var(--line);padding-top:12px}
.rvp-tot b{font:700 26px "Frank Ruhl Libre",Georgia,serif;white-space:nowrap}.rvp-tot s{color:var(--soft);font-size:16px;margin-inline-end:8px}
.rvp-err{margin:0;color:var(--acc);font-weight:600;font-size:15px}.rvp-err:empty{display:none}
.rvp-pp{min-height:50px}.rvp-pp p{margin:0;color:var(--soft);font-size:14px}
.rvp-test{margin:0;font-size:13px;font-weight:700;color:var(--acc)}
.rvp-hp{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none}
.rvp-ok{display:grid;gap:12px;margin-top:10px}.rvp-ok p{margin:0}.rvp-ok code{font:700 15px ui-monospace,monospace;color:var(--acc)}
.rvp-done{min-height:48px;border:0;border-radius:999px;background:var(--accbg,var(--acc));color:#F3ECDD;font:inherit;font-weight:700;cursor:pointer;padding:0 24px;justify-self:start}
.rvp-opts{border:0;padding:0;margin:0;display:grid;gap:8px;min-width:0}.rvp-opts legend{font-size:15px;font-weight:600;padding:0;margin-bottom:6px}
.rvp .rvp-o{display:flex;align-items:center;gap:10px;min-height:52px;padding:0 14px;border:1px solid var(--line);border-radius:4px;cursor:pointer}
.rvp .rvp-o input{width:20px;height:20px;min-height:0;margin:0;flex:none;accent-color:var(--accbg,var(--acc))}
.rvp-o b{margin-inline-start:auto;white-space:nowrap}.rvp-o:has(input:checked){border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.rvp select{width:100%;min-height:48px;padding:0 12px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--ink);font:inherit;font-weight:400}
.rvp select:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.rvp-ok a{color:var(--acc);font-weight:700;word-break:break-all}
@media(max-width:480px){.rvp-row{grid-template-columns:minmax(0,1fr)}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

let L=document.documentElement.lang in T?document.documentElement.lang:'en';
let dlg=null,opener=null;
let S=null; // current checkout: {item,title,vals,code,codeState,amount,done,err}
let cfg=null,cfgP=null;const sdk={};

const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>{const v=Number(n),s=v%1?v.toFixed(2):String(v);return L==='he'||L==='ru'?s+' ₪':'₪'+s;};
const normCode=s=>{s=String(s||'').toUpperCase().replace(/\s+/g,'');return /^RV[A-Z0-9]{6}$/.test(s)?'RV-'+s.slice(2):s;};
const endpoint=()=>(window.RVSignup&&RVSignup.endpoint)||'';
const post=o=>fetch(endpoint(),{method:'POST',body:new URLSearchParams(o)}).then(r=>r.json());

function loadConfig(){
  if(!cfgP){cfgP=post({action:'config'}).then(c=>{if(!c.ok||!c.clientId)throw new Error('setup');cfg=c;return c;});cfgP.catch(()=>{cfgP=null});}
  return cfgP;
}
// sub=true loads PayPal for monthly payments (it needs its own copy of the PayPal script)
function loadSDK(sub){
  const k=sub?'sub':'one';
  if(sdk[k])return sdk[k];
  sdk[k]=loadConfig().then(c=>new Promise((res,rej)=>{
    const s=document.createElement('script');
    if(sub)s.setAttribute('data-namespace','paypal_sub');
    s.src='https://www.paypal.com/sdk/js?client-id='+encodeURIComponent(c.clientId)+(sub?'&vault=true&intent=subscription':'&currency='+(c.currency||'ILS')+'&intent=capture')+'&components=buttons&locale='+LOC[L];
    s.onload=()=>{const pp=sub?window.paypal_sub:window.paypal;pp?res(pp):rej(new Error('sdk'));};s.onerror=rej;document.head.appendChild(s);
  }));
  sdk[k].catch(()=>{delete sdk[k]});
  return sdk[k];
}

function ensureDialog(){
  if(dlg)return;
  dlg=document.createElement('dialog');dlg.className='rvp';dlg.setAttribute('aria-labelledby','rvp-t');
  document.body.appendChild(dlg);
  dlg.addEventListener('close',()=>{if(S&&S.done)S=null;if(opener)opener.focus();});
  dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.rvp-x,.rvp-done'))dlg.close();});
}

function keep(){
  if(!S||S.done||!dlg)return;
  dlg.querySelectorAll('form [name]').forEach(f=>{if(f.type!=='radio')S.vals[f.name]=f.value});
}

function draw(){
  if(!S)return;
  const t=T[L],it=ITEMS[S.item];
  let h=`<button type="button" class="rvp-x" aria-label="${t.close}">✕</button><p class="rvp-k">${t.k}</p><h2 id="rvp-t">${esc(typeof S.title==='function'?S.title():S.title)}</h2>`;
  if(S.done){
    const d=S.done,msg=t.okP.replace('{n}',esc(S.vals.name)).replace('{a}',`<b dir="ltr">${fmt(d.amount)}</b>`);
    h+=`<div class="rvp-ok" role="status"><h3>${t.okT}</h3><p>${msg}</p>`;
    if(it.parts)h+=`<p>${t.okParts.replace('{p}',it.parts)}</p>`;
    if(d.status==='PENDING')h+=`<p>${t.pending}</p>`;
    if(it.ai&&d.send)h+=`<p>${t.okAI}<br><a href="mailto:${esc(d.send)}" dir="ltr">${esc(d.send)}</a></p>`;
    else if(!it.ai)h+=`<p>${t.okNext}</p>`;
    if(S.vals.email)h+=`<p class="rvp-note">${t.okMail}</p>`;
    h+=`<p class="rvp-note">${t.ref} <code dir="ltr">${esc(d.order)}</code></p><button type="button" class="rvp-done">${t.close}</button></div>`;
    dlg.innerHTML=h;return;
  }
  const v=S.vals;
  if(it.dep)h+=`<p class="rvp-tag">${t.dep}</p>`;
  h+=`<form novalidate>`;
  if(S.group.length>1){
    h+=`<fieldset class="rvp-opts"><legend>${t.choose}</legend>${S.group.map(k=>{const o=ITEMS[k];
      return `<label class="rvp-o"><input type="radio" name="opt" value="${k}"${k===S.item?' checked':''}><span>${t.opts[k]}</span><b dir="ltr">${o.parts?o.parts+' × ':''}${fmt(o.p)}</b></label>`;}).join('')}</fieldset>`;
    h+=`<p class="rvp-note">${it.ai?t.aiNote:t.anNote}</p>`;
  }
  if(it.ai)h+=`<label>${t.style}<select name="style" required><option value="">${t.chooseStyle}</option>${STYLES.map(k=>`<option value="${k}"${v.style===k?' selected':''}>${esc(t.styles[k]||STYLE_FIXED[k])}</option>`).join('')}</select></label>`;
  h+=`<label>${t.name}<input name="name" autocomplete="name" maxlength="80" required value="${esc(v.name)}"></label>
<div class="rvp-row"><label>${t.email}<input name="email" type="email" autocomplete="email" maxlength="120" dir="ltr" value="${esc(v.email)}"></label>
${RVPhone.html(L,t.phone,'rvp-ph',v)}</div>
<p class="rvp-hint">${t.either}</p>`;
  if(it.club){
    const m=codeMsg();
    h+=`<label>${t.code}<span class="rvp-cd"><input name="code" dir="ltr" autocomplete="off" maxlength="12" placeholder="RV-XXXXXX" value="${esc(v.code)}"><button type="button" class="rvp-ap">${t.apply}</button></span></label>
<p class="rvp-msg ${m[0]}" aria-live="polite">${m[1]}</p>`;
  }else if(it.dep)h+=`<p class="rvp-note dep">${t.codeDep}</p>`;
  h+=`<div class="rvp-hp" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
<div class="rvp-tot"><span>${it.parts?t.today:t.total}</span><b dir="ltr">${totHTML()}</b></div>
${it.parts?`<p class="rvp-note rvp-parts">${partsNote()}</p>`:''}
<p class="rvp-err" aria-live="assertive">${S.err?esc(S.err):''}</p>
<p class="rvp-note">${t.payWith}</p>
<div class="rvp-pp"><p>${t.loading}</p></div>
<p class="rvp-test" hidden>${t.test}</p></form>`;
  dlg.innerHTML=h;
  const f=dlg.querySelector('form');
  f.addEventListener('submit',e=>e.preventDefault());
  RVPhone.bind(f);
  f.addEventListener('change',e=>{
    if(e.target.name==='style'&&e.target.value){setErr('');return;}
    if(e.target.name!=='opt')return;
    keep();S.item=e.target.value;S.err='';const p=ITEMS[S.item].p;
    S.amount=S.codeState==='ok'?Math.round(p*(1-OFF)*100)/100:p;
    draw();const r=dlg.querySelector('input[name=opt]:checked');if(r)r.focus();
  });
  const ap=f.querySelector('.rvp-ap');
  if(ap){
    ap.onclick=()=>applyCode();
    f.elements.code.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();applyCode();}});
  }
  mountButtons();
}

function codeMsg(){
  const t=T[L],c=S.codeState;
  return c==='ok'?['ok',t.codeOk]:c==='used'?['bad',t.codeUsed]:c==='invalid'?['bad',t.codeBad]:c==='error'?['bad',t.codeErr]:['',''];
}
const totHTML=()=>(S.codeState==='ok'?`<s>${fmt(ITEMS[S.item].p)}</s>`:'')+fmt(S.amount);
// Update only the code message and the total (never redraw while the PayPal buttons are working).
function showCode(){
  const m=codeMsg(),e=dlg.querySelector('.rvp-msg'),b=dlg.querySelector('.rvp-tot b'),i=dlg.querySelector('input[name=code]');
  if(e){e.className='rvp-msg '+m[0];e.textContent=m[1];}
  if(b)b.innerHTML=totHTML();
  const pn=dlg.querySelector('.rvp-parts');if(pn)pn.textContent=partsNote();
  if(i&&S.code)i.value=S.code;
}

const partsNote=()=>T[L].partsNote.replace('{a}',fmt(S.amount)).replace('{m}',ITEMS[S.item].parts-1);

function setErr(msg){S.err=msg||'';const e=dlg.querySelector('.rvp-err');if(e)e.textContent=S.err;}

function check(){
  const f=dlg.querySelector('form'),t=T[L],v=n=>f.elements[n].value.trim();
  setErr('');
  if(ITEMS[S.item].ai&&!f.elements.style.value){setErr(t.errStyle);f.elements.style.focus();return false;}
  if(!v('name')){f.elements.name.focus();f.elements.name.reportValidity();return false;}
  if(!v('email')&&!v('phone')){setErr(t.errNeed);f.elements.email.focus();return false;}
  if(v('email')&&!f.elements.email.checkValidity()){f.elements.email.focus();f.elements.email.reportValidity();return false;}
  if(v('phone')&&!RVPhone.valid(RVPhone.full(f))){setErr(t.errPhone);f.elements.phone.focus();return false;}
  return true;
}

// Checks the club code with the server. Returns true if paying can go on.
async function applyCode(){
  const it=ITEMS[S.item];if(!it.club)return true;
  keep();
  const code=normCode(S.vals.code);
  if(!code){S.code='';S.codeState='';S.amount=it.p;showCode();return true;}
  if(code===S.code&&S.codeState==='ok')return true;
  const b=dlg.querySelector('.rvp-ap');if(b)b.disabled=true;
  try{
    const j=await post({action:'quote',item:S.item,code});
    if(!j.ok)throw 0;
    S.code=code;S.vals.code=code;S.codeState=j.code;S.amount=Number(j.amount);
  }catch(_){S.code='';S.codeState='error';S.amount=it.p;}
  if(b)b.disabled=false;
  showCode();
  return S.codeState==='ok';
}

function mountButtons(){
  const box=dlg.querySelector('.rvp-pp'),t=T[L],sub=!!ITEMS[S.item].parts;
  loadSDK(sub).then(pp=>{
    if(!box.isConnected)return;
    box.innerHTML='';
    if(cfg.env!=='live')dlg.querySelector('.rvp-test').hidden=false;
    let failMsg='';
    const start=async action=>{
      keep();failMsg='';
      const v=S.vals;
      const j=await post({action,item:S.item,name:v.name,email:v.email,phone:RVPhone.full(dlg.querySelector('form')),code:ITEMS[S.item].club?S.code:'',style:ITEMS[S.item].ai?v.style:'',website:v.website||'',lang:L});
      if(!j.ok){
        failMsg=j.error==='code'?(j.code==='used'?t.codeUsed:t.codeBad):j.error==='contact'?t.errNeed:j.error==='style'?t.errStyle:T[L].errPay;
        throw new Error(j.error);
      }
      return j.id;
    };
    const finish=(j,id)=>{
      S.done={amount:j.amount,status:j.status,order:j.order||id,send:j.send||''};
      try{localStorage.setItem('rv-paid',S.item)}catch(_){}
      draw();
    };
    const opts={
      style:{layout:'vertical',shape:'pill',label:sub?'subscribe':'pay',tagline:false},
      onClick:async(_,actions)=>{
        if(!check())return actions.reject();
        const it=ITEMS[S.item];
        if(it.club&&normCode(dlg.querySelector('form').elements.code.value)!==S.code){
          if(!(await applyCode()))return actions.reject();
        }else keep();
        return actions.resolve();
      },
      onError:()=>{setErr(failMsg||T[L].errPay);failMsg='';}
    };
    if(sub){
      opts.createSubscription=()=>start('subscribe');
      opts.onApprove=async d=>{
        let j;
        try{j=await post({action:'subconfirm',id:d.subscriptionID});}catch(_){j={ok:false,error:'network'};}
        if(!j.ok){setErr(T[L].errConfirm+' '+d.subscriptionID);return;}
        finish(j,d.subscriptionID);
      };
    }else{
      opts.createOrder=()=>start('create');
      opts.onApprove=async(d,actions)=>{
        let j;
        try{j=await post({action:'capture',id:d.orderID});}catch(_){j={ok:false,error:'network'};}
        if(!j.ok&&j.error==='declined'){setErr(T[L].declined);return actions.restart();}
        if(!j.ok){setErr(T[L].errConfirm+' '+d.orderID);return;}
        finish(j,d.orderID);
      };
    }
    pp.Buttons(opts).render(box).catch(()=>{});
  }).catch(()=>{if(box.isConnected)box.innerHTML=`<p class="rvp-err">${esc(t.errLoad)}</p>`;});
}

window.RVPay={
  // title: text, or a function that returns it in the current language
  // key: one item (session) or a card with options (analysis, ai)
  open(key,title,from){
    const group=GROUPS[key]||(ITEMS[key]?[key]:null);
    if(!group)return;
    ensureDialog();opener=from||null;
    if(!S||S.key!==key||S.done)S={key,group,item:group[0],title,vals:{name:'',email:'',phone:'',cc:'',code:'',website:''},code:'',codeState:'',amount:ITEMS[group[0]].p,done:null,err:''};
    S.title=title;S.err='';
    draw();
    if(!dlg.open)dlg.showModal();
    const n=dlg.querySelector('input[name=name]');if(n)n.focus();
  },
  setLang(l){if(!T[l])return;keep();L=l;if(dlg&&dlg.open)draw();}
};
})();
