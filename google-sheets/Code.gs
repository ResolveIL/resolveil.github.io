// Resolveil Club — receives the sign-up form, gives each person their own discount code
// and saves everything as a row. Paste this into: Google Sheet > Extensions > Apps Script.
const SHEET_NAME = 'Signups';
const HEADERS = ['Date', 'Name', 'Email', 'WhatsApp / phone', 'Interested in', 'Language', 'Page', 'Consent', 'Code used?', 'Code'];
const COL = { email: 3, phone: 4, code: 10 };   // column numbers (A = 1)

function doPost(e) {
  const p = (e && e.parameter) || {};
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
