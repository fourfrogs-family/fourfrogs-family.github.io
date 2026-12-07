/**
 * Silly Gilly audience answers (Halley's go, 6 Dec 2026, 4:41 pm). Trial first.
 * Bound to a private sheet owned by halley@fourfrogs.family, e.g. "Silly Gilly answers (private)".
 * Row 1 headers: Time | Card | Question | Answer | Approved
 * Column E holds checkboxes. Ticking a box puts that answer on the page; unticking takes it off.
 *
 * Anonymous: no name, email or address is collected or stored. A hidden field catches bots.
 * Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 * Send the /exec address to the Studio.
 */
var DAILY_CAP = 300;
var MAX_ANSWER = 200;
var CARD_RE = /^[a-z]{2,12}:[a-z]{2,12}$/;   // e.g. sister:llc

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return reply_({ ok: true });                 // bot trap: say ok, store nothing
    var card = String(d.card || '');
    if (!CARD_RE.test(card)) return reply_({ ok: false, why: 'card' });
    var answer = clean_(d.answer, MAX_ANSWER);
    if (!answer) return reply_({ ok: false, why: 'empty' });
    var question = clean_(d.question, 120);

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var props = PropertiesService.getScriptProperties();
      var today = Utilities.formatDate(new Date(), 'America/Los_Angeles', 'yyyy-MM-dd');
      var n = props.getProperty('day') === today ? Number(props.getProperty('count') || 0) : 0;
      if (n >= DAILY_CAP) return reply_({ ok: false, why: 'busy' });
      props.setProperties({ day: today, count: String(n + 1) });
      var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
      sh.appendRow([new Date(), card, question, answer, false]);
      sh.getRange(sh.getLastRow(), 5).insertCheckboxes();
      CacheService.getScriptCache().remove('approved');
      return reply_({ ok: true });
    } finally { lock.releaseLock(); }
  } catch (err) {
    return reply_({ ok: false, why: 'error' });
  }
}

/** ?list=1 returns approved answers only: card, answer and time. Nothing else leaves the sheet. */
function doGet(e) {
  if (!(e && e.parameter && e.parameter.list)) return reply_({ ok: true, service: 'Silly Gilly answers' });
  var cache = CacheService.getScriptCache(), hit = cache.get('approved');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0], last = sh.getLastRow(), out = [];
  if (last > 1) {
    var rows = sh.getRange(2, 1, last - 1, 5).getValues();
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i][4] === true && CARD_RE.test(String(rows[i][1]))) {
        out.push({ c: String(rows[i][1]), a: String(rows[i][3]).replace(/^'/, ''), t: new Date(rows[i][0]).getTime() });
      }
    }
  }
  var body = JSON.stringify({ ok: true, answers: out });
  cache.put('approved', body, 60);    // ticks show on the page within a minute
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
