// Resolveil Club — receives the sign-up form, gives each person their own discount code
// and saves everything as a row. Paste this into: Google Sheet > Extensions > Apps Script.
const SHEET_NAME = 'Signups';
const HEADERS = ['Date', 'Name', 'Email', 'WhatsApp / phone', 'Interested in', 'Language', 'Page', 'Consent', 'Code used?', 'Code'];
const COL = { email: 3, phone: 4, code: 10 };   // column numbers (A = 1)

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'contact') {         // questions & quotes form (see the CONTACT part below)
    try { return reply(contact(p)); }
    catch (err) { console.error(err); return reply({ ok: false, error: 'server' }); }
  }
  if (p.action) {                       // PayPal checkout (see the PAYPAL part below)
    try { return reply(payAction(p)); }
    catch (err) { console.error(err); return reply({ ok: false, error: 'server' }); }
  }
  if (p.website) return reply({ ok: true, code: makeCode() }); // spam bot: fake code, nothing saved
  if (!p.name || (!p.email && !p.phone)) return reply({ ok: false });

  const out = signUp(p);
  out.mailed = codeMail(p.email, out.code, p.lang);   // after saving, so a mail problem never loses a sign-up
  return reply(out);
}

// Saves the person (or finds them) and returns their code.
function signUp(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = getSheet();
    const email = String(p.email || '').trim().toLowerCase();
    const phone = digits(p.phone);

    // Already signed up with this email or phone? Give back the same code.
    const n = sh.getLastRow() - 1;
    if (n > 0) {
      const rows = sh.getRange(2, 1, n, COL.code).getValues();
      for (const r of rows) {
        const sameEmail = email && String(r[COL.email - 1]).trim().toLowerCase() === email;
        const samePhone = phone.length >= 8 && digits(r[COL.phone - 1]).slice(-9) === phone.slice(-9); // same number with or without country code
        if ((sameEmail || samePhone) && r[COL.code - 1]) return { ok: true, code: r[COL.code - 1], existing: true };
      }
    }

    const used = n > 0 ? sh.getRange(2, COL.code, n, 1).getValues().map(r => r[0]) : [];
    let code;
    do { code = makeCode(); } while (used.indexOf(code) !== -1);

    sh.appendRow([new Date(), clean(p.name), clean(p.email), clean(p.phone), clean(p.interest),
                  clean(p.lang), clean(p.page), p.consent === 'yes' ? 'yes' : 'no', '', code]);
    return { ok: true, code: code };
  } finally {
    lock.releaseLock();
  }
}

// The email with the personal code, in the language of the page.
const CODE_MAIL = {
  en: { subj: 'Your Resolveil code: 10% off',
        body: 'Hi!\n\nWelcome to Resolveil Club. Your personal code for 10% off your first booking:\n\n{c}\n\nUse it when you pay online, or send it to us when you book by message. It is only for you and works once.\n\nServices and prices: {u}\n\nQuestions, or want to leave the list? Just reply to this email.\n\nResolveil' },
  es: { subj: 'Tu código de Resolveil: 10% de descuento',
        body: '¡Hola!\n\nTe damos la bienvenida al Club Resolveil. Tu código personal para 10% de descuento en tu primera reserva:\n\n{c}\n\nÚsalo al pagar en línea o mándanoslo cuando reserves por mensaje. Es solo tuyo y sirve una vez.\n\nServicios y precios: {u}\n\n¿Tienes preguntas o quieres darte de baja? Responde a este correo.\n\nResolveil' },
  he: { subj: 'הקוד שלכם ב־Resolveil: 10% הנחה',
        body: 'היי!\n\nברוכים הבאים למועדון Resolveil. הקוד האישי שלכם ל־10% הנחה על ההזמנה הראשונה:\n\n{c}\n\nהשתמשו בו בתשלום באתר, או שלחו לנו אותו כשאתם מזמינים בהודעה. הקוד שלכם בלבד ולשימוש חד־פעמי.\n\nשירותים ומחירים: {u}\n\nיש שאלות, או רוצים לצאת מהרשימה? פשוט השיבו למייל הזה.\n\nResolveil' },
  ru: { subj: 'Ваш код Resolveil: скидка 10%',
        body: 'Здравствуйте!\n\nДобро пожаловать в клуб Resolveil. Ваш личный код на скидку 10% на первый заказ:\n\n{c}\n\nВведите его при оплате на сайте или пришлите нам, когда будете бронировать в сообщениях. Код только для вас и действует один раз.\n\nУслуги и цены: {u}\n\nЕсть вопросы или хотите отписаться? Просто ответьте на это письмо.\n\nResolveil' }
};
const MAIL_RESERVE = 20;   // Gmail has a daily limit: always keep this many for payment emails

// Returns true if the email was sent (now or in the last hours).
function codeMail(email, code, lang) {
  try {
    const to = String(email || '').trim().toLowerCase();
    if (!/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(to)) return false;
    const cache = CacheService.getScriptCache(), key = 'codemail:' + to.slice(0, 200);
    if (cache.get(key)) return true;                         // not again for 6 hours
    if (MailApp.getRemainingDailyQuota() <= MAIL_RESERVE) return false;
    const l = CODE_MAIL[lang] ? lang : 'en', m = CODE_MAIL[l];
    const url = 'https://resolveil.github.io/resolveil/?lang=' + l;
    MailApp.sendEmail({ to: to, subject: m.subj, body: m.body.replace('{c}', code).replace('{u}', url), name: 'Resolveil', replyTo: contactEmail() });
    cache.put(key, '1', 21600);
    return true;
  } catch (err) { console.error(err); return false; }
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  else if (sh.getRange(1, COL.code).getValue() !== 'Code') sh.getRange(1, COL.code).setValue('Code');
  return sh;
}

// RV-XXXXXX, without letters that are easy to confuse (0/O, 1/I/L).
function makeCode() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = 'RV-';
  for (let i = 0; i < 6; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
  return s;
}

function digits(s) { return String(s || '').replace(/\D/g, ''); }

// Keep text short and stop it from being read as a spreadsheet formula.
function clean(s) {
  s = String(s || '').trim().slice(0, 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


// ───────────────────────── CONTACT (questions & quotes) ─────────────────────────
// Each message is a row in the "Messages" tab. You get an email you can answer with "Reply"
// (it goes straight to the client), and the client gets their 10% club code right away.
// In the Status column you can write ANSWERED when you reply, to keep track.
const MSG_SHEET = 'Messages';
const MSG_HEADERS = ['Date', 'Status', 'Name', 'Email', 'WhatsApp / phone', 'Topic', 'Project size', 'Message', 'Language', 'Club code', 'Offers OK?', 'Page'];
const MSG_LIMIT = 5;          // most messages from the same email/phone per hour (stops floods)

function contact(p) {
  if (p.website) return { ok: true, code: makeCode() };                 // spam bot: nothing saved
  const msg = String(p.msg || '').trim();
  if (!p.name || (!p.email && !p.phone) || msg.length < 3) return { ok: false, error: 'contact' };

  const who = String(p.email || '').trim().toLowerCase() || digits(p.phone);
  const cache = CacheService.getScriptCache(), ckey = 'msgs:' + who.slice(0, 200);
  const sent = Number(cache.get(ckey) || 0);
  if (sent >= MSG_LIMIT) return { ok: false, error: 'many' };
  cache.put(ckey, String(sent + 1), 3600);

  // Same club code as the sign-up form: new people are added to Signups, people already there keep theirs.
  const club = signUp({ name: p.name, email: p.email, phone: p.phone, interest: p.topic, lang: p.lang,
                        page: 'contact form', consent: p.consent });

  withLock(() => msgSheet().appendRow([new Date(), 'NEW', clean(p.name), clean(p.email), clean(p.phone), clean(p.topic),
    clean(p.details), cleanLong(msg), clean(p.lang), club.code, p.consent === 'yes' ? 'yes' : 'no', clean(p.page)]));

  ownerContactMail(p, msg, club.code);
  const mailed = contactMail(p, msg, club.code);
  return { ok: true, code: club.code, existing: !!club.existing, mailed: mailed };
}

function msgSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(MSG_SHEET) || ss.insertSheet(MSG_SHEET);
  if (sh.getLastRow() === 0) { sh.appendRow(MSG_HEADERS); sh.setFrozenRows(1); }
  return sh;
}

// Longer text (the message itself), also protected from being read as a formula.
function cleanLong(s) {
  s = String(s || '').trim().slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function validEmail(s) { return /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(String(s || '').trim()); }

// To you: everything about the message. "Reply" answers the client directly.
function ownerContactMail(p, msg, code) {
  try {
    const to = Session.getEffectiveUser().getEmail();
    if (!to || MailApp.getRemainingDailyQuota() < 1) return;
    const wa = digits(p.phone);
    const lines = [
      'Nuevo mensaje desde la página de Resolveil.', '',
      'Nombre: ' + p.name,
      'Correo: ' + (p.email || '—'),
      'WhatsApp / teléfono: ' + (p.phone || '—') + (wa.length >= 8 ? '  →  https://wa.me/' + wa : ''),
      'Tema: ' + (p.topic || '—'),
      'Tamaño del proyecto: ' + (p.details || '—'),
      'Idioma: ' + (p.lang || '—'),
      'Código del club que recibió: ' + code,
      'Acepta ofertas: ' + (p.consent === 'yes' ? 'sí' : 'no'), '',
      'Mensaje:', msg, '',
      validEmail(p.email) ? 'Para contestar, solo dale "Responder" a este correo: le llega directo a esta persona.'
                          : 'No dejó correo: contéstale por WhatsApp con el enlace de arriba.',
      'Todos los mensajes están en la pestaña "Messages" de la hoja.'
    ];
    const opt = { name: 'Resolveil (página)' };
    if (validEmail(p.email)) opt.replyTo = String(p.email).trim();
    MailApp.sendEmail(to, 'Resolveil: nueva pregunta' + (p.topic ? ' · ' + String(p.topic).slice(0, 60) : '') + ' · ' + String(p.name).slice(0, 60),
                      lines.join('\n'), opt);
  } catch (err) { console.error(err); }
}

// To the client: we got your message + a copy of it + their 10% code.
const CONTACT_MAIL = {
  en: { subj: 'Resolveil: we got your message',
        body: 'Hi {n}!\n\nThanks for writing to us. We got your message and will reply soon, by email or WhatsApp.\n\nYour message:\n{m}\n\nYour personal code for 10% off your first booking:\n\n{c}\n\nUse it after we reply, when you book or pay. On deposits, the 10% comes off the final payment. It is only for you and works once.\n\nServices and prices: {u}\n\nWant to add something? Just reply to this email.\n\nResolveil' },
  es: { subj: 'Resolveil: recibimos tu mensaje',
        body: '¡Hola, {n}!\n\nGracias por escribirnos. Recibimos tu mensaje y te respondemos pronto, por correo o WhatsApp.\n\nTu mensaje:\n{m}\n\nTu código personal para 10% de descuento en tu primera reserva:\n\n{c}\n\nÚsalo cuando te respondamos, al reservar o pagar. En los depósitos, el 10% se descuenta del pago final. Es solo tuyo y sirve una vez.\n\nServicios y precios: {u}\n\n¿Quieres agregar algo? Responde a este correo.\n\nResolveil' },
  he: { subj: 'Resolveil: ההודעה שלכם התקבלה',
        body: 'היי {n}!\n\nתודה שכתבתם לנו. קיבלנו את ההודעה ונענה לכם בקרוב, במייל או בוואטסאפ.\n\nההודעה שלכם:\n{m}\n\nהקוד האישי שלכם ל־10% הנחה על ההזמנה הראשונה:\n\n{c}\n\nהשתמשו בו אחרי שנענה לכם, בהזמנה או בתשלום. במקדמות, ה־10% יורדים מהתשלום הסופי. הקוד שלכם בלבד ולשימוש חד־פעמי.\n\nשירותים ומחירים: {u}\n\nרוצים להוסיף משהו? פשוט השיבו למייל הזה.\n\nResolveil' },
  ru: { subj: 'Resolveil: мы получили ваше сообщение',
        body: 'Здравствуйте, {n}!\n\nСпасибо, что написали нам. Мы получили ваше сообщение и скоро ответим, по эл. почте или в WhatsApp.\n\nВаше сообщение:\n{m}\n\nВаш личный код на скидку 10% на первый заказ:\n\n{c}\n\nИспользуйте его после нашего ответа, при бронировании или оплате. При предоплате 10% вычитаются из итогового платежа. Код только для вас и действует один раз.\n\nУслуги и цены: {u}\n\nХотите что-то добавить? Просто ответьте на это письмо.\n\nResolveil' }
};

function contactMail(p, msg, code) {
  try {
    const to = String(p.email || '').trim().toLowerCase();
    if (!validEmail(to)) return false;
    if (MailApp.getRemainingDailyQuota() <= MAIL_RESERVE) return false;
    const l = CONTACT_MAIL[p.lang] ? p.lang : 'en', m = CONTACT_MAIL[l];
    const url = 'https://resolveil.github.io/resolveil/?lang=' + l;
    const fill = { n: String(p.name).trim().slice(0, 80), m: msg, c: code, u: url };
    const body = m.body.replace(/\{([nmcu])\}/g, (_, k) => fill[k]);   // a function, so "$" in their text stays as written
    MailApp.sendEmail({ to: to, subject: m.subj, body: body, name: 'Resolveil', replyTo: contactEmail() });
    CacheService.getScriptCache().put('codemail:' + to.slice(0, 200), '1', 21600);   // no separate code email on top of this one
    return true;
  } catch (err) { console.error(err); return false; }
}


// ───────────────────────── PAYPAL ─────────────────────────
// The PayPal keys live ONLY in: Apps Script > Project Settings (gear) > Script Properties.
//   PAYPAL_CLIENT_ID / PAYPAL_SECRET                  = Live keys (real payments)
//   PAYPAL_SANDBOX_CLIENT_ID / PAYPAL_SANDBOX_SECRET  = Sandbox keys (tests). Optional.
//   PAYPAL_ENV        = live  or  sandbox
//   RESOLVEIL_EMAIL   = (optional) the email clients send their photos to. Default: this Google account.
// The site never decides the price: it only says WHICH service, and the price comes from here.
const PAY_SHEET = 'Payments';
const PAY_HEADERS = ['Date', 'Status', 'Order ID', 'Item', 'Amount (ILS)', 'Club code', 'Name', 'Email',
                     'WhatsApp / phone', 'PayPal payer', 'Capture ID', 'Language', 'Mode', 'Details'];
const PCOL = { status: 2, order: 3, item: 4, amount: 5, code: 6, name: 7, email: 8, phone: 9, payer: 10, capture: 11, lang: 12, mode: 13, details: 14 };
const USED_COL = 9;           // 'Code used?' column in Signups
const CURRENCY = 'ILS';
const CLUB_OFF = 0.10;        // 10% club discount

// club: true = the 10% club code can be used. Deposits (1 hour to start the plan) are not discounted:
// the 10% goes on the final payment. parts: paid in that many monthly payments of `price` (PayPal subscription).
const ITEMS = {
  session:     { price: 75,  club: true,  kind: 'session',
                 name: { en: 'Photo session (1 hour)', es: 'Sesión de fotos (1 hora)', he: 'סשן צילום (שעה)', ru: 'Фотосессия (1 час)' } },
  analysis:    { price: 600, club: true,  kind: 'analysis',
                 name: { en: 'Personal image analysis', es: 'Análisis de imagen personal', he: 'ניתוח תדמית אישית', ru: 'Персональный анализ имиджа' } },
  analysis3:   { price: 200, club: true,  kind: 'analysis', parts: 3,
                 name: { en: 'Personal image analysis (3 monthly payments)', es: 'Análisis de imagen personal (3 pagos mensuales)', he: 'ניתוח תדמית אישית (3 תשלומים חודשיים)', ru: 'Персональный анализ имиджа (3 ежемесячных платежа)' } },
  greenscreen: { price: 75,  club: false, kind: 'deposit',
                 name: { en: 'Green screen set rental: 1 hour deposit', es: 'Renta de set green screen: depósito de 1 hora', he: 'השכרת סט גרין סקרין: מקדמה של שעה', ru: 'Аренда студии с хромакеем: предоплата 1 часа' } },
  production:  { price: 75,  club: false, kind: 'deposit',
                 name: { en: 'Full production: 1 hour deposit', es: 'Producción completa: depósito de 1 hora', he: 'הפקת צילום מלאה: מקדמה של שעה', ru: 'Полный продакшн: предоплата 1 часа' } },
  reels:       { price: 75,  club: false, kind: 'deposit',
                 name: { en: 'Reel prep & video editing: 1 hour deposit', es: 'Preparación de reels y edición: depósito de 1 hora', he: 'הכנת רילס ועריכת וידאו: מקדמה של שעה', ru: 'Подготовка рилсов и монтаж видео: предоплата 1 часа' } },
  ai1:         { price: 30,  club: true,  kind: 'ai',
                 name: { en: 'AI photo enhancement: 1 photo', es: 'Mejora de fotos con IA: 1 foto', he: 'שיפור תמונות עם AI: תמונה אחת', ru: 'Улучшение фото с ИИ: 1 фото' } },
  ai5:         { price: 120, club: true,  kind: 'ai',
                 name: { en: 'AI photo enhancement: 5 photos, same style', es: 'Mejora de fotos con IA: 5 fotos, mismo estilo', he: 'שיפור תמונות עם AI: 5 תמונות, אותו סגנון', ru: 'Улучшение фото с ИИ: 5 фото в одном стиле' } }
};

// AI styles the client picks when paying. The cut-off names are on purpose (they don't give away the full prompt).
// Same keys as STYLES in pay.js.
const STYLES = {
  natural:      { en: 'Natural touch-up', es: 'Retoque natural', he: 'ליטוש טבעי', ru: 'Естественная ретушь' },
  illustration: { en: 'Illustration', es: 'Ilustración', he: 'איור', ru: 'Иллюстрация' },
  popart:       { en: 'Pop art', es: 'Pop art', he: 'פופ ארט', ru: 'Поп-арт' },
  fantasy:      { en: 'Fantasy', es: 'Fantasía', he: 'פנטזיה', ru: 'Фэнтези' },
  digital:      'Digital art, digital drawing, lines of differ…',
  vintage:      'Vintage golden age co…',
  cyberpunk:    'Cyberpunk aesthetic inspired by Ak…',
  concept:      'Concept art style inspired by Al…',
  rembrandt:    'Inspired by Rembrandt and Cara…'
};
function styleName(k, lang) { const v = STYLES[k]; return !v ? '' : typeof v === 'string' ? v : v[lang] || v.en; }
function styleKey(label) { return Object.keys(STYLES).find(k => styleName(k, 'en') === String(label).replace(/^Style: /, '')) || ''; }

function payAction(p) {
  switch (p.action) {
    case 'config':     return payConfig();
    case 'quote':      return payQuote(p);
    case 'create':     return payCreate(p);
    case 'capture':    return payCapture(p);
    case 'subscribe':  return paySubscribe(p);
    case 'subconfirm': return paySubConfirm(p);
  }
  return { ok: false, error: 'action' };
}

// Only the public Client ID goes to the website (PayPal needs it to draw its buttons).
function payConfig() {
  const c = ppConf();
  if (!c.id || !c.secret) return { ok: false, error: 'setup' };
  return { ok: true, clientId: c.id, env: c.env, currency: CURRENCY };
}

function payQuote(p) {
  const it = ITEMS[p.item];
  if (!it) return { ok: false, error: 'item' };
  const code = normCode(p.code);
  if (!code || !it.club) return { ok: true, amount: money(it.price), code: 'none' };
  const f = findCode(code);
  return { ok: true, code: f.status, amount: money(f.status === 'ok' ? it.price * (1 - CLUB_OFF) : it.price) };
}

// Checks the item, contact and club code. Returns { it, code, value } or { error }.
function payPrepare(p, wantParts) {
  if (p.website) return { error: { ok: false, error: 'server' } };           // spam bot
  const it = ITEMS[p.item];
  if (!it || !!it.parts !== wantParts) return { error: { ok: false, error: 'item' } };
  if (!p.name || (!p.email && !p.phone)) return { error: { ok: false, error: 'contact' } };
  let details = '';
  if (it.kind === 'ai') {
    if (!STYLES[p.style]) return { error: { ok: false, error: 'style' } };
    details = 'Style: ' + styleName(p.style, 'en');
  }
  const code = it.club ? normCode(p.code) : '';
  let amount = it.price;
  if (code) {
    const f = findCode(code);
    if (f.status !== 'ok') return { error: { ok: false, error: 'code', code: f.status } };
    amount = it.price * (1 - CLUB_OFF);
  }
  return { it: it, code: code, value: money(amount), details: details };
}

function payCreate(p) {
  const q = payPrepare(p, false);
  if (q.error) return q.error;
  const r = ppFetch('post', '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{
      reference_id: p.item,
      description: (q.it.name.en + (q.details ? ' · ' + q.details : '') + (q.code ? ' (10% club)' : '')).slice(0, 127),
      custom_id: q.code || undefined,
      amount: { currency_code: CURRENCY, value: q.value }
    }],
    application_context: { brand_name: 'Resolveil', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' }
  }, { 'PayPal-Request-Id': Utilities.getUuid() });
  if (r.code >= 300 || !r.json.id) throw new Error('PayPal create ' + r.code + ': ' + r.text.slice(0, 300));
  addPayRow(p, r.json.id, q.value, q.code, q.details);
  return { ok: true, id: r.json.id, amount: q.value };
}

function payCapture(p) {
  const id = String(p.id || '').replace(/[^A-Za-z0-9]/g, '');
  if (!id) return { ok: false, error: 'order' };

  return withLock(() => {
    const sh = paySheet();
    const row = findRow(sh, PCOL.order, id);
    if (!row) return { ok: false, error: 'order' };
    const rec = sh.getRange(row, 1, 1, PAY_HEADERS.length).getValues()[0];
    const expected = money(rec[PCOL.amount - 1]);
    if (rec[PCOL.status - 1] === 'PAID') return { ok: true, status: 'PAID', amount: expected, order: id };

    let r = ppFetch('post', '/v2/checkout/orders/' + id + '/capture', {}, { 'PayPal-Request-Id': 'cap-' + id });
    if (r.code >= 300) {
      const issue = (((r.json.details || [])[0]) || {}).issue;
      if (issue === 'INSTRUMENT_DECLINED') return { ok: false, error: 'declined' };   // buyer can pick another card
      if (issue !== 'ORDER_ALREADY_CAPTURED') throw new Error('PayPal capture ' + r.code + ': ' + r.text.slice(0, 300));
      r = ppFetch('get', '/v2/checkout/orders/' + id);
    }

    const o = r.json;
    const cap = ((((o.purchase_units || [])[0] || {}).payments || {}).captures || [])[0] || {};
    const amt = cap.amount || {};
    const amountOk = amt.currency_code === CURRENCY && money(amt.value) === expected;
    let status;
    if (!amountOk) status = 'CHECK AMOUNT';
    else if (cap.status === 'COMPLETED') status = 'PAID';
    else if (cap.status === 'PENDING') status = 'PENDING';
    else status = 'FAILED: ' + (cap.status || o.status || '?');

    const payer = (o.payer || {}).email_address || '';
    sh.getRange(row, PCOL.status).setValue(status);
    sh.getRange(row, PCOL.payer).setValue(clean(payer));
    sh.getRange(row, PCOL.capture).setValue(cap.id || '');

    if (status !== 'PAID' && status !== 'PENDING') return { ok: false, error: 'capture' };
    afterPayment(rec, status, expected, payer, id);
    return { ok: true, status: status, amount: expected, order: id, send: photoEmail(rec) };
  });
}

// ── 3 monthly payments (PayPal subscription): first payment today, then 2 more, one each month ──
function paySubscribe(p) {
  const q = payPrepare(p, true);
  if (q.error) return q.error;
  const start = new Date(); start.setDate(start.getDate() + 30);
  const r = ppFetch('post', '/v1/billing/subscriptions', {
    plan_id: ppPlan(p.item, q.value),
    custom_id: (p.item + (q.code ? ':' + q.code : '')).slice(0, 127),
    start_time: start.toISOString().replace(/\.\d+Z$/, 'Z'),
    application_context: { brand_name: 'Resolveil', shipping_preference: 'NO_SHIPPING', user_action: 'SUBSCRIBE_NOW' }
  }, { 'PayPal-Request-Id': Utilities.getUuid() });
  if (r.code >= 300 || !r.json.id) throw new Error('PayPal subscription ' + r.code + ': ' + r.text.slice(0, 300));
  addPayRow(p, r.json.id, q.value, q.code, q.details);
  return { ok: true, id: r.json.id, amount: q.value };
}

function paySubConfirm(p) {
  const id = String(p.id || '').replace(/[^A-Za-z0-9-]/g, '');
  if (!id) return { ok: false, error: 'order' };
  return withLock(() => {
    const sh = paySheet();
    const row = findRow(sh, PCOL.order, id);
    if (!row) return { ok: false, error: 'order' };
    const rec = sh.getRange(row, 1, 1, PAY_HEADERS.length).getValues()[0];
    const it = ITEMS[rec[PCOL.item - 1]];
    const each = money(rec[PCOL.amount - 1]);
    if (String(rec[PCOL.status - 1]).indexOf('ACTIVE') === 0) return { ok: true, status: 'PAID', amount: each, order: id, parts: it.parts };

    let s = ppFetch('get', '/v1/billing/subscriptions/' + id).json;
    for (let i = 0; i < 4 && (s.status === 'APPROVED' || s.status === 'APPROVAL_PENDING'); i++) {   // first payment still going through
      Utilities.sleep(2500);
      s = ppFetch('get', '/v1/billing/subscriptions/' + id).json;
    }
    // ACTIVE only happens after the first payment (setup fee) went through
    if (s.status !== 'ACTIVE') {
      sh.getRange(row, PCOL.status).setValue('NOT ACTIVE: ' + (s.status || '?'));
      return { ok: false, error: 'capture' };
    }
    const payer = ((s.subscriber || {}).email_address) || '';
    sh.getRange(row, PCOL.status).setValue('ACTIVE 1/' + it.parts);
    sh.getRange(row, PCOL.payer).setValue(clean(payer));
    afterPayment(rec, 'ACTIVE 1/' + it.parts, each, payer, id);
    return { ok: true, status: 'PAID', amount: each, order: id, parts: it.parts };
  });
}

// One product + one plan per price (e.g. 200 and 180 with the club code), made once and remembered.
function ppPlan(item, value) {
  const it = ITEMS[item], c = ppConf(), props = PropertiesService.getScriptProperties();
  const key = 'PP_PLAN_' + c.env + '_' + item + '_' + value.replace('.', '_');
  let id = props.getProperty(key);
  if (id) return id;
  const pkey = 'PP_PRODUCT_' + c.env + '_' + it.kind;
  let prod = props.getProperty(pkey);
  if (!prod) {
    const r = ppFetch('post', '/v1/catalogs/products', { name: it.name.en.slice(0, 127), type: 'SERVICE' });
    if (r.code >= 300) throw new Error('PayPal product ' + r.code + ': ' + r.text.slice(0, 300));
    prod = r.json.id; props.setProperty(pkey, prod);
  }
  const price = { value: value, currency_code: CURRENCY };
  const r = ppFetch('post', '/v1/billing/plans', {
    product_id: prod,
    name: (it.name.en + ' ' + CURRENCY + ' ' + value).slice(0, 127),
    status: 'ACTIVE',
    billing_cycles: [{ frequency: { interval_unit: 'MONTH', interval_count: 1 }, tenure_type: 'REGULAR', sequence: 1,
                       total_cycles: it.parts - 1, pricing_scheme: { fixed_price: price } }],
    payment_preferences: { setup_fee: price, setup_fee_failure_action: 'CANCEL', auto_bill_outstanding: true, payment_failure_threshold: 2 }
  });
  if (r.code >= 300 || !r.json.id) throw new Error('PayPal plan ' + r.code + ': ' + r.text.slice(0, 300));
  props.setProperty(key, r.json.id);
  return r.json.id;
}

// Run every day (see setupDailyCheck): updates the 3-payment plans and emails you if something goes wrong.
function checkSubscriptions() {
  const sh = paySheet();
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const rows = sh.getRange(2, 1, n, PAY_HEADERS.length).getValues();
  const env = ppConf().env;
  rows.forEach((rec, i) => {
    const it = ITEMS[rec[PCOL.item - 1]], old = String(rec[PCOL.status - 1]);
    if (!it || !it.parts || rec[PCOL.mode - 1] !== env) return;
    if (old === 'CREATED') return fixCreated(sh, i + 2, rec, it);
    if (!/^(ACTIVE|PAYMENT FAILED|SUSPENDED)/.test(old)) return;
    const s = ppFetch('get', '/v1/billing/subscriptions/' + rec[PCOL.order - 1]).json;
    if (!s.status) return;
    const ex = (((s.billing_info || {}).cycle_executions) || []).filter(x => x.tenure_type === 'REGULAR')[0] || {};
    const paid = 1 + (ex.cycles_completed || 0);
    const failed = (s.billing_info || {}).failed_payments_count || 0;
    let now;
    if (s.status === 'EXPIRED' || paid >= it.parts) now = 'PAID ' + it.parts + '/' + it.parts;
    else if (s.status === 'ACTIVE') now = failed ? 'PAYMENT FAILED ' + paid + '/' + it.parts : 'ACTIVE ' + paid + '/' + it.parts;
    else now = s.status + ' ' + paid + '/' + it.parts;          // SUSPENDED or CANCELLED
    if (now === old) return;
    sh.getRange(i + 2, PCOL.status).setValue(now);
    if (!/^(ACTIVE|PAID)/.test(now)) ownerMail('Resolveil: 3-payment plan needs attention (' + now + ')', rec, now);
  });
}

// Safety net: the client paid the first payment but closed the page before we heard back.
function fixCreated(sh, row, rec, it) {
  const age = Date.now() - new Date(rec[0]).getTime();
  if (age < 15 * 60 * 1000) return;                                   // may still be paying right now
  const id = rec[PCOL.order - 1];
  const s = ppFetch('get', '/v1/billing/subscriptions/' + id).json;
  if (s.status === 'ACTIVE') {
    withLock(() => {
      if (sh.getRange(row, PCOL.status).getValue() !== 'CREATED') return;   // confirmed meanwhile
      const payer = ((s.subscriber || {}).email_address) || '';
      sh.getRange(row, PCOL.status).setValue('ACTIVE 1/' + it.parts);
      sh.getRange(row, PCOL.payer).setValue(clean(payer));
      afterPayment(rec, 'ACTIVE 1/' + it.parts, money(rec[PCOL.amount - 1]), payer, id);
    });
  } else if (age > 2 * 86400000) {
    sh.getRange(row, PCOL.status).setValue('NOT COMPLETED');          // opened PayPal but never paid
  }
}

// Run this ONCE from the editor so checkSubscriptions runs by itself every morning.
function setupDailyCheck() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'checkSubscriptions').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkSubscriptions').timeBased().everyDays(1).atHour(9).create();
  console.log('Daily check ready');
}

// ── after a payment: mark the club code, tell you, tell the client ──
function afterPayment(rec, status, amount, payer, id) {
  const code = rec[PCOL.code - 1];
  if (code) markCodeUsed(code, id);
  ownerMail('Resolveil: new payment ₪' + amount + (rec[PCOL.mode - 1] === 'sandbox' ? ' (TEST)' : ''), rec, status);
  clientMail(rec, amount, payer, id);
}

const MAIL = {
  en: { subj: 'Resolveil: we got your payment', hi: 'Hi {n},', got: 'We received your payment of {a} for: {s}.',
        ai: 'Next step: send us your photo(s) in full quality, so nothing is lost:\n• WeTransfer (wetransfer.com) to {e}\n• Email to {e} (attached as files, not pasted in the text)\n• Or a Google Drive link shared with {e}\n\nThe style you chose: “{st}”. In the 5-photo package all photos get this style. If you want to change it, just tell us.\nIf your idea needs many changes or details, message us first and we will send you a quote.',
        session: 'We will contact you soon to set the date and time of your session.',
        deposit: 'This is the 1-hour deposit (₪75) to start planning your project. If we do not reach an agreement, we refund it; if we do the work, it comes off the total. We will contact you soon.',
        analysis: 'We will contact you soon to set the first meeting.',
        parts: 'This is payment 1 of {p} ({a} each). PayPal will charge the next ones automatically, one each month. You can see them in your PayPal account.',
        when: {
          session: 'You will get your photos within 3 business days after the session.',
          analysis: 'With the full payment you receive your complete 1-year plan all at once.',
          analysis3: 'Each of your 3 payments gives you 2 months of your personal plan, so you can dress and present yourself well during that time. We deliver it in the first 10 days of the month of each payment.',
          greenscreen: 'If no editing is needed, you get your material the same day. If the background needs editing, the price depends on the amount of footage and what goes in the background (a plain color costs less than VFX), and we will send you a quote.',
          production: 'Timing and price depend on the hours your production needs. We will look at it together and help you solve each part of it.',
          reels: 'Delivery depends on the amount of material: up to 60 minutes, 3 business days; 60 to 120 minutes, 7 business days; more than 120 minutes, 15 business days. The work is ₪75 per hour.',
          ai1: 'Delivery: 1 business day after we receive your photo.',
          ai5: 'Delivery: 3 business days after we receive your 5 photos.' },
        ref: 'Payment reference: {r}',
        bye: 'Questions? Just reply to this email, or message us on Instagram @resolveil.\n\nResolveil' },
  es: { subj: 'Resolveil: recibimos tu pago', hi: 'Hola, {n}:', got: 'Recibimos tu pago de {a} por: {s}.',
        ai: 'Siguiente paso: mándanos tu(s) foto(s) en calidad completa, para que no se pierda nada:\n• Por WeTransfer (wetransfer.com) a {e}\n• Por correo a {e} (como archivos adjuntos, no pegadas en el texto)\n• O con un enlace de Google Drive compartido con {e}\n\nEl estilo que elegiste: “{st}”. En el paquete de 5 fotos, todas llevan este estilo. Si lo quieres cambiar, solo dinos.\nSi tu idea necesita muchos cambios o detalles, escríbenos antes y te mandamos una cotización.',
        session: 'Te contactamos pronto para acordar el día y la hora de tu sesión.',
        deposit: 'Este es el depósito de 1 hora (₪75) para empezar a planear tu proyecto. Si no llegamos a un acuerdo, te lo devolvemos; si hacemos el trabajo, se descuenta del total. Te contactamos pronto.',
        analysis: 'Te contactamos pronto para acordar la primera reunión.',
        parts: 'Este es el pago 1 de {p}, de {a} cada uno. PayPal cobrará los siguientes automáticamente, uno cada mes. Los puedes ver en tu cuenta de PayPal.',
        when: {
          session: 'Recibes tus fotos en un máximo de 3 días hábiles después de la sesión.',
          analysis: 'Con el pago completo recibes tu plan completo de un año de una sola vez.',
          analysis3: 'Cada uno de tus 3 pagos te da 2 meses de tu plan personal, para que te vistas y te presentes bien durante ese tiempo. Te lo entregamos en los primeros 10 días del mes de cada pago.',
          greenscreen: 'Si no hace falta edición, te entregamos el material el mismo día. Si hay que editar el fondo, el precio depende de cuánto material sea y de lo que lleve el fondo (un color liso cuesta menos que VFX), y te mandamos una cotización.',
          production: 'Los tiempos y el precio dependen de las horas que necesite tu producción. Lo vemos juntos y te ayudamos a resolver cada parte.',
          reels: 'La entrega depende de cuánto material sea: hasta 60 minutos, 3 días hábiles; de 60 a 120 minutos, 7 días hábiles; más de 120 minutos, 15 días hábiles. El trabajo cuesta ₪75 por hora.',
          ai1: 'Entrega: 1 día hábil después de recibir tu foto.',
          ai5: 'Entrega: 3 días hábiles después de recibir tus 5 fotos.' },
        ref: 'Referencia del pago: {r}',
        bye: '¿Dudas? Responde a este correo o escríbenos por Instagram @resolveil.\n\nResolveil' },
  he: { subj: 'Resolveil: התשלום שלכם התקבל', hi: 'היי {n},', got: 'קיבלנו את התשלום שלכם בסך {a} עבור: {s}.',
        ai: 'השלב הבא: שלחו לנו את התמונות באיכות מלאה, כדי ששום דבר לא יאבד:\n• ב־WeTransfer ‏(wetransfer.com) אל {e}\n• במייל אל {e} (כקבצים מצורפים, לא בתוך הטקסט)\n• או בקישור ל־Google Drive ששותף עם {e}\n\nהסגנון שבחרתם: ״{st}״. בחבילת 5 התמונות כל התמונות מקבלות את הסגנון הזה. אם תרצו לשנות, פשוט כתבו לנו.\nאם הרעיון שלכם דורש הרבה שינויים ופרטים, כתבו לנו קודם ונשלח לכם הצעת מחיר.',
        session: 'ניצור איתכם קשר בקרוב כדי לקבוע תאריך ושעה לסשן.',
        deposit: 'זו המקדמה של שעה אחת (75 ₪) כדי להתחיל לתכנן את הפרויקט. אם לא נגיע להסכמה נחזיר אותה, ואם נעשה את העבודה היא תקוזז מהסכום הכולל. ניצור איתכם קשר בקרוב.',
        analysis: 'ניצור איתכם קשר בקרוב כדי לקבוע את הפגישה הראשונה.',
        parts: 'זה תשלום 1 מתוך {p}, של {a} כל אחד. PayPal תחייב את הבאים אוטומטית, אחד בכל חודש. אפשר לראות אותם בחשבון ה־PayPal שלכם.',
        when: {
          session: 'התמונות יגיעו אליכם תוך 3 ימי עסקים מהסשן.',
          analysis: 'בתשלום מלא מקבלים את כל תוכנית השנה בבת אחת.',
          analysis3: 'כל אחד משלושת התשלומים נותן לכם חודשיים מהתוכנית האישית, כדי שתתלבשו ותציגו את עצמכם בצורה הכי טובה לאורך התקופה הזו. אנחנו שולחים אותה ב־10 הימים הראשונים של החודש של כל תשלום.',
          greenscreen: 'אם לא צריך עריכה, מקבלים את החומר באותו יום. אם צריך לערוך את הרקע, המחיר תלוי בכמות החומר ובמה שנכנס לרקע (צבע אחיד זול יותר מ־VFX), ונשלח לכם הצעת מחיר.',
          production: 'הזמנים והמחיר תלויים בשעות שההפקה שלכם צריכה. נבחן את זה יחד ונעזור לכם לפתור כל חלק.',
          reels: 'זמן האספקה תלוי בכמות החומר: עד 60 דקות, 3 ימי עסקים; 60 עד 120 דקות, 7 ימי עסקים; יותר מ־120 דקות, 15 ימי עסקים. העבודה עולה 75 ₪ לשעה.',
          ai1: 'אספקה: יום עסקים אחד אחרי שנקבל את התמונה.',
          ai5: 'אספקה: 3 ימי עסקים אחרי שנקבל את 5 התמונות.' },
        ref: 'מספר אסמכתה: {r}',
        bye: 'שאלות? פשוט השיבו למייל הזה, או שלחו לנו הודעה באינסטגרם ‎@resolveil.\n\nResolveil' },
  ru: { subj: 'Resolveil: мы получили ваш платёж', hi: 'Здравствуйте, {n}!', got: 'Мы получили ваш платёж на сумму {a} за: {s}.',
        ai: 'Следующий шаг: пришлите нам фото в полном качестве, чтобы ничего не потерялось:\n• Через WeTransfer (wetransfer.com) на {e}\n• По эл. почте на {e} (вложенными файлами, а не вставленными в текст)\n• Или ссылкой на Google Drive с доступом для {e}\n\nВыбранный вами стиль: «{st}». В пакете из 5 фото все снимки делаются в этом стиле. Если хотите его поменять, просто напишите нам.\nЕсли ваша идея требует много изменений или деталей, сначала напишите нам, и мы пришлём вам расчёт стоимости.',
        session: 'Мы скоро свяжемся с вами, чтобы согласовать дату и время съёмки.',
        deposit: 'Это предоплата за 1 час (75 ₪), чтобы начать планировать ваш проект. Если мы не договоримся, мы её вернём; если сделаем работу, она вычитается из итоговой суммы. Мы скоро с вами свяжемся.',
        analysis: 'Мы скоро свяжемся с вами, чтобы назначить первую встречу.',
        parts: 'Это платёж 1 из {p}, по {a} каждый. Следующие PayPal спишет автоматически, по одному в месяц. Их можно увидеть в вашем аккаунте PayPal.',
        when: {
          session: 'Вы получите фото в течение 3 рабочих дней после съёмки.',
          analysis: 'При полной оплате вы сразу получаете весь план на год.',
          analysis3: 'Каждый из 3 платежей даёт вам 2 месяца персонального плана, чтобы в это время вы одевались и выглядели на высоте. Мы присылаем его в первые 10 дней месяца каждого платежа.',
          greenscreen: 'Если монтаж не нужен, вы получите материал в тот же день. Если нужно обработать фон, цена зависит от объёма материала и того, что будет на фоне (однотонный цвет дешевле, чем VFX), и мы пришлём вам расчёт.',
          production: 'Сроки и цена зависят от количества часов, которые нужны вашему продакшну. Мы разберём всё вместе и поможем решить каждую часть.',
          reels: 'Срок зависит от объёма материала: до 60 минут, 3 рабочих дня; от 60 до 120 минут, 7 рабочих дней; больше 120 минут, 15 рабочих дней. Работа стоит 75 ₪ в час.',
          ai1: 'Срок: 1 рабочий день после получения вашего фото.',
          ai5: 'Срок: 3 рабочих дня после получения ваших 5 фото.' },
        ref: 'Номер платежа: {r}',
        bye: 'Есть вопросы? Просто ответьте на это письмо или напишите нам в Instagram @resolveil.\n\nResolveil' }
};

function contactEmail() {
  return PropertiesService.getScriptProperties().getProperty('RESOLVEIL_EMAIL') || Session.getEffectiveUser().getEmail();
}

// For AI photos the page shows where to send them.
function photoEmail(rec) {
  const it = ITEMS[rec[PCOL.item - 1]];
  return it && it.kind === 'ai' ? contactEmail() : '';
}

function clientMail(rec, amount, payer, id) {
  try {
    const to = String(rec[PCOL.email - 1] || payer || '').replace(/^'/, '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return;
    const key = rec[PCOL.item - 1], it = ITEMS[key];
    const lang = MAIL[rec[PCOL.lang - 1]] ? rec[PCOL.lang - 1] : 'en', m = MAIL[lang];
    const n = String(amount).replace(/\.00$/, ''), a = lang === 'he' || lang === 'ru' ? n + ' ₪' : '₪' + n;
    const fill = s => s.replace(/\{n\}/g, String(rec[PCOL.name - 1]).replace(/^'/, '')).replace(/\{a\}/g, a)
      .replace(/\{s\}/g, it.name[lang] || it.name.en).replace(/\{e\}/g, contactEmail()).replace(/\{p\}/g, it.parts || '')
      .replace(/\{st\}/g, styleName(styleKey(rec[PCOL.details - 1]), lang)).replace(/\{r\}/g, id);
    const parts = [m.hi, m.got];
    if (it.parts) parts.push(m.parts);
    parts.push(m[it.kind]);
    if (m.when[key]) parts.push(m.when[key]);
    parts.push(m.ref, m.bye);
    MailApp.sendEmail({ to: to, subject: m.subj, body: parts.map(fill).join('\n\n'), name: 'Resolveil', replyTo: contactEmail() });
  } catch (err) { console.error(err); }
}

function ownerMail(subject, rec, status) {
  try {
    const to = Session.getEffectiveUser().getEmail();
    if (!to) return;
    let lines = PAY_HEADERS.map((h, i) => h + ': ' + (i === PCOL.status - 1 ? status : rec[i])).join('\n');
    const wa = digits(rec[PCOL.phone - 1]);
    if (wa.length >= 8) lines += '\n\nWhatsApp: https://wa.me/' + wa;
    MailApp.sendEmail(to, subject, lines);
  } catch (err) { console.error(err); }
}

// ── helpers ──
function addPayRow(p, id, value, code, details) {
  withLock(() => paySheet().appendRow([new Date(), 'CREATED', id, p.item, Number(value), code,
    clean(p.name), clean(p.email), clean(p.phone), '', '', clean(p.lang), ppConf().env, details || '']));
}

function ppConf() {
  const all = PropertiesService.getScriptProperties().getProperties();
  const live = /^live$/i.test(String(all.PAYPAL_ENV || '').trim());
  const find = re => { const k = Object.keys(all).find(x => re.test(x) && (live ? !/sandbox/i.test(x) : true)); return k ? all[k] : ''; };
  const id = live ? all.PAYPAL_CLIENT_ID || find(/^(?!.*secret).*client/i)
                  : all.PAYPAL_SANDBOX_CLIENT_ID || all.PAYPAL_CLIENT_ID || find(/^(?!.*secret).*client/i);
  const secret = live ? all.PAYPAL_SECRET || find(/secret/i)
                      : all.PAYPAL_SANDBOX_SECRET || all.PAYPAL_SECRET || find(/secret/i);
  return {
    id: String(id || '').trim(), secret: String(secret || '').trim(),
    env: live ? 'live' : 'sandbox',
    base: live ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com'
  };
}

function ppToken(c) {
  const cache = CacheService.getScriptCache();
  const key = 'pp_token_' + c.env + '_' + c.id.slice(-8);
  const hit = cache.get(key);
  if (hit) return hit;
  const r = UrlFetchApp.fetch(c.base + '/v1/oauth2/token', {
    method: 'post', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(c.id + ':' + c.secret) },
    payload: { grant_type: 'client_credentials' }
  });
  if (r.getResponseCode() !== 200) throw new Error('PayPal login failed (' + r.getResponseCode() + '). Check the Client ID, Secret and PAYPAL_ENV.');
  const j = JSON.parse(r.getContentText());
  cache.put(key, j.access_token, Math.max(60, Math.min(21600, (j.expires_in || 3600) - 300)));
  return j.access_token;
}

function ppFetch(method, path, body, headers) {
  const c = ppConf();
  const opt = {
    method: method, muteHttpExceptions: true, contentType: 'application/json',
    headers: Object.assign({ Authorization: 'Bearer ' + ppToken(c) }, headers || {})
  };
  if (body !== undefined) opt.payload = JSON.stringify(body);
  const res = UrlFetchApp.fetch(c.base + path, opt);
  const text = res.getContentText() || '';
  let json = {};
  try { json = JSON.parse(text || '{}'); } catch (_) {}
  return { code: res.getResponseCode(), json: json, text: text };
}

function paySheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(PAY_SHEET) || ss.insertSheet(PAY_SHEET);
  if (sh.getLastRow() === 0) { sh.appendRow(PAY_HEADERS); sh.setFrozenRows(1); }
  else if (sh.getRange(1, PCOL.details).getValue() !== 'Details') sh.getRange(1, PCOL.details).setValue('Details');
  return sh;
}

function normCode(s) {
  s = String(s || '').toUpperCase().replace(/\s+/g, '');
  if (!s) return '';
  if (/^RV[A-Z0-9]{6}$/.test(s)) s = 'RV-' + s.slice(2);
  return s;
}

// status: ok | used | invalid
function findCode(code) {
  if (!/^RV-[A-Z0-9]{6}$/.test(code)) return { status: 'invalid' };
  const sh = getSheet();
  const n = sh.getLastRow() - 1;
  if (n < 1) return { status: 'invalid' };
  const rows = sh.getRange(2, 1, n, COL.code).getValues();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][COL.code - 1]).trim().toUpperCase() === code) {
      return { status: isUsed(rows[i][USED_COL - 1]) ? 'used' : 'ok', row: i + 2 };
    }
  }
  return { status: 'invalid' };
}

// Empty, FALSE (unticked checkbox), "no" or "0" = not used yet. Anything else = used.
function isUsed(v) {
  if (v === '' || v === null || v === false) return false;
  if (typeof v === 'string') return !/^(false|no|0)?$/i.test(v.trim());
  if (typeof v === 'number') return v !== 0;
  return true;
}

function markCodeUsed(code, orderId) {
  const f = findCode(String(code));
  if (!f.row) return;
  const cell = getSheet().getRange(f.row, USED_COL);
  if (typeof cell.getValue() === 'boolean') { cell.setValue(true); cell.setNote('PayPal ' + orderId); }
  else cell.setValue('PayPal ' + orderId + ' · ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'));
}

function findRow(sh, col, value) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const vals = sh.getRange(2, col, n, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) if (String(vals[i][0]) === value) return i + 2;
  return 0;
}

function money(x) { return (Math.round(Number(x) * 100) / 100).toFixed(2); }

function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// Run this once from the editor (select it, then ▶ Run) to check the PayPal keys without paying.
function testPayPal() {
  const c = ppConf();
  console.log('Mode: ' + c.env + ' · Client ID found: ' + !!c.id + ' · Secret found: ' + !!c.secret);
  ppToken(c);
  console.log('PayPal login OK');
}
