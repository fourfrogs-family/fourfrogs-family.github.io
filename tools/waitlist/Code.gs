/**
 * Four Frogs Family waitlist (founder go, 6 Dec 2026, 1:56 pm).
 * Bound to the private sheet "Four Frogs waitlist (private)" owned by halley@fourfrogs.family:
 * https://docs.google.com/spreadsheets/d/1RDAznBJxcieJpHputN9734O6p2HOiF-9jhLjb59Kp1U/edit
 *
 * The page posts JSON as text/plain (no preflight). One row per email: joining again adds 1 to
 * "Times joined", fills only empty extras, and never makes a second row. A hidden field catches bots.
 * Nothing is emailed to the person. Deploy: Deploy > New deployment > Web app,
 * Execute as: Me, Who has access: Anyone. Then send the /exec address to the site chat.
 */
// No daily cap (founder approval, 8 Dec 2026, 10:16 am PT: the 400-a-day limit is removed so real signups are never
// turned away). Abuse prevention that stays: the hidden bot field, email checks and length caps, one row per email
// (a repeat adds no row), the script lock, and Google's own quotas (Workspace: 30 simultaneous runs per user,
// 6 min per run). When the lock is busy the page is told 'busy' and retries; nothing is ever dropped silently.
var MAX = { email: 254, name: 80, who: 40, relative: 40, heard: 80, note: 500, page: 120 };
var WHO = ['Me', 'A relative', 'A museum or group', ''];

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return reply_({ ok: true });            // bot trap filled: say ok, store nothing
    var email = clean_(d.email, MAX.email).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply_({ ok: false, why: 'email' });
    // Email only since 7 Dec 2026 (Secret Counsel, founder brief): extra fields sent to the endpoint are ignored, not stored.
    var row = { name: '', who: '', relative: '', heard: '', note: '', page: clean_(d.page, MAX.page) };
    if (WHO.indexOf(row.who) < 0) row.who = '';

    var lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) return reply_({ ok: false, why: 'busy' });   // the page retries; nothing was saved
    try {
      var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
      var now = new Date();
      var last = sh.getLastRow();
      if (last > 1) {
        var emails = sh.getRange(2, 2, last - 1, 1).getValues();
        for (var i = 0; i < emails.length; i++) {
          if (String(emails[i][0]).toLowerCase() === email) {
            var r = i + 2, cur = sh.getRange(r, 1, 1, 10).getValues()[0];
            var fill = [row.name, row.who, row.relative, row.heard, row.note];
            for (var k = 0; k < fill.length; k++) if (!cur[2 + k] && fill[k]) cur[2 + k] = fill[k];
            cur[7] = Number(cur[7] || 1) + 1;
            cur[8] = now;
            sh.getRange(r, 1, 1, 10).setValues([cur]);
            return reply_({ ok: true });   // same answer as a new signup: never reveal who is on the list
          }
        }
      }
      sh.appendRow([now, email, row.name, row.who, row.relative, row.heard, row.note, 1, now, row.page]);
      return reply_({ ok: true });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return reply_({ ok: false, why: 'error' });
  }
}

function doGet() { return reply_({ ok: true, service: 'Four Frogs waitlist' }); }

/** Plain text only, trimmed and capped; a leading = + - @ is escaped so the sheet never runs it as a formula. */
function clean_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
