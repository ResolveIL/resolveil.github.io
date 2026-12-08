// Resolveil Club — receives the sign-up form, gives each person their own discount code
// and saves everything as a row. Paste this into: Google Sheet > Extensions > Apps Script.
const SHEET_NAME = 'Signups';
const HEADERS = ['Date', 'Name', 'Email', 'WhatsApp / phone', 'Interested in', 'Language', 'Page', 'Consent', 'Code used?', 'Code'];
const COL = { email: 3, phone: 4, code: 10 };   // column numbers (A = 1)

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.action) {                       // PayPal checkout (see the PAYPAL part below)
    try { return reply(payAction(p)); }
    catch (err) { console.error(err); return reply({ ok: false, error: 'server' }); }
  }
  if (p.website) return reply({ ok: true, code: makeCode() }); // spam bot: fake code, nothing saved
  if (!p.name || (!p.email && !p.phone)) return reply({ ok: false });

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
        const samePhone = phone.length >= 7 && digits(r[COL.phone - 1]) === phone;
        if ((sameEmail || samePhone) && r[COL.code - 1]) return reply({ ok: true, code: r[COL.code - 1], existing: true });
      }
    }

    const used = n > 0 ? sh.getRange(2, COL.code, n, 1).getValues().map(r => r[0]) : [];
    let code;
    do { code = makeCode(); } while (used.indexOf(code) !== -1);

    sh.appendRow([new Date(), clean(p.name), clean(p.email), clean(p.phone), clean(p.interest),
                  clean(p.lang), clean(p.page), p.consent === 'yes' ? 'yes' : 'no', '', code]);
    return reply({ ok: true, code: code });
  } finally {
    lock.releaseLock();
  }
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


// ───────────────────────── PAYPAL ─────────────────────────
// The PayPal keys live ONLY in: Apps Script > Project Settings (gear) > Script Properties.
//   PAYPAL_CLIENT_ID  = the app's Client ID
//   PAYPAL_SECRET     = the app's Secret          (never put it in this code or on the website)
//   PAYPAL_ENV        = sandbox  (tests, fake money)  or  live  (real payments)
// The site never decides the price: it only says WHICH service, and the price comes from here.
const PAY_SHEET = 'Payments';
const PAY_HEADERS = ['Date', 'Status', 'Order ID', 'Item', 'Amount (ILS)', 'Club code', 'Name', 'Email',
                     'WhatsApp / phone', 'PayPal payer', 'Capture ID', 'Language', 'Mode'];
const PCOL = { status: 2, order: 3, item: 4, amount: 5, code: 6, name: 7, payer: 10, capture: 11, mode: 13 };
const USED_COL = 9;           // 'Code used?' column in Signups
const CURRENCY = 'ILS';
const CLUB_OFF = 0.10;        // 10% club discount

// club: true = the 10% club code can be used. Deposits (1 hour to start the plan) are not discounted:
// the 10% goes on the final payment.
const ITEMS = {
  session:     { price: 75,  club: true,  name: 'Photo session (1 hour)' },
  analysis:    { price: 600, club: true,  name: 'Personal image analysis (yearly plan)' },
  greenscreen: { price: 75,  club: false, name: 'Green screen set rental: 1 hour deposit' },
  production:  { price: 75,  club: false, name: 'Full production: 1 hour deposit' },
  reels:       { price: 75,  club: false, name: 'Reel prep & video editing: 1 hour deposit' }
};

function payAction(p) {
  switch (p.action) {
    case 'config':  return payConfig();
    case 'quote':   return payQuote(p);
    case 'create':  return payCreate(p);
    case 'capture': return payCapture(p);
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

function payCreate(p) {
  if (p.website) return { ok: false, error: 'server' };               // spam bot
  const it = ITEMS[p.item];
  if (!it) return { ok: false, error: 'item' };
  if (!p.name || (!p.email && !p.phone)) return { ok: false, error: 'contact' };

  const code = it.club ? normCode(p.code) : '';
  let amount = it.price;
  if (code) {
    const f = findCode(code);
    if (f.status !== 'ok') return { ok: false, error: 'code', code: f.status };
    amount = it.price * (1 - CLUB_OFF);
  }
  const value = money(amount);

  const r = ppFetch('post', '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{
      reference_id: p.item,
      description: (it.name + (code ? ' (10% club)' : '')).slice(0, 127),
      custom_id: code || undefined,
      amount: { currency_code: CURRENCY, value: value }
    }],
    application_context: { brand_name: 'Resolveil', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' }
  }, { 'PayPal-Request-Id': Utilities.getUuid() });
  if (r.code >= 300 || !r.json.id) throw new Error('PayPal create ' + r.code + ': ' + r.text.slice(0, 300));

  withLock(() => paySheet().appendRow([new Date(), 'CREATED', r.json.id, p.item, Number(value), code,
    clean(p.name), clean(p.email), clean(p.phone), '', '', clean(p.lang), ppConf().env]));
  return { ok: true, id: r.json.id, amount: value };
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

    sh.getRange(row, PCOL.status).setValue(status);
    sh.getRange(row, PCOL.payer).setValue(clean((o.payer || {}).email_address));
    sh.getRange(row, PCOL.capture).setValue(cap.id || '');

    const code = rec[PCOL.code - 1];
    if (code && (status === 'PAID' || status === 'PENDING')) markCodeUsed(code, id);
    if (status === 'PAID' || status === 'PENDING') notifyOwner(rec, status, expected);

    if (status === 'PAID' || status === 'PENDING') return { ok: true, status: status, amount: expected, order: id };
    return { ok: false, error: 'capture' };
  });
}

// ── helpers ──
function ppConf() {
  const all = PropertiesService.getScriptProperties().getProperties();
  const pick = (exact, re) => {
    if (all[exact]) return String(all[exact]).trim();
    const k = Object.keys(all).find(x => re.test(x));
    return k ? String(all[k]).trim() : '';
  };
  const live = /^live$/i.test(pick('PAYPAL_ENV', /env|mode/i));
  return {
    id: pick('PAYPAL_CLIENT_ID', /^(?!.*secret).*client/i),
    secret: pick('PAYPAL_SECRET', /secret/i),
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

function notifyOwner(rec, status, amount) {
  try {
    const to = Session.getEffectiveUser().getEmail();
    if (!to) return;
    const lines = PAY_HEADERS.map((h, i) => h + ': ' + (i === PCOL.status - 1 ? status : rec[i])).join('\n');
    MailApp.sendEmail(to, 'Resolveil: new payment ₪' + amount + (rec[PCOL.mode - 1] === 'sandbox' ? ' (TEST)' : ''), lines);
  } catch (err) { console.error(err); }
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
