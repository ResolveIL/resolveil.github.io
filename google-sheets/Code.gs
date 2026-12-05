// Resolveil Club — receives the sign-up form and saves each one as a row.
// Paste this into: your Google Sheet > Extensions > Apps Script (see LEEME.md).
const SHEET_NAME = 'Signups';
const HEADERS = ['Date', 'Name', 'Email', 'WhatsApp / phone', 'Interested in', 'Language', 'Page', 'Consent', 'Code used?'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return reply({ ok: true });                 // spam bot filled the hidden field
  if (!p.name || (!p.email && !p.phone)) return reply({ ok: false });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); }
    sh.appendRow([new Date(), clean(p.name), clean(p.email), clean(p.phone), clean(p.interest),
                  clean(p.lang), clean(p.page), p.consent === 'yes' ? 'yes' : 'no', '']);
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Keep text short and stop it from being read as a spreadsheet formula.
function clean(s) {
  s = String(s || '').trim().slice(0, 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
