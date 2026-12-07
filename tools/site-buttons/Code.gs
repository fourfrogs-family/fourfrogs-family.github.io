/**
 * Four Frogs site buttons (Halley's go, 6 Dec 2026, about 6:05 pm).
 * Bound to the private sheet "Site buttons (Four Frogs)" owned by halley@fourfrogs.family:
 * https://docs.google.com/spreadsheets/d/1lsKkPibjVvsMmorHdBespOLavyXGfIU6p377CyG_2hA/edit
 * First tab: Key | Page | Button text | Link | Show. The admin dashboard edits it and logs to "History".
 *
 * GET returns only each button's text, link and show flag. Links pass only if they start with
 * https://, a site path (/...), or mailto:ribbit@fourfrogs.family. Cached 5 minutes.
 * Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 * Send the /exec address to the Studio.
 */
function okLink_(u) {
  u = String(u || '').trim();
  return /^https:\/\/[^\s<>"]+$/.test(u) || /^\/(?!\/)[^\s<>"]*$/.test(u) || /^mailto:ribbit@fourfrogs\.family(\?[^\s<>"]*)?$/.test(u);
}
function doGet() {
  var cache = CacheService.getScriptCache(), hit = cache.get('buttons');
  if (hit) return out_(hit);
  var ss = SpreadsheetApp.openById('1lsKkPibjVvsMmorHdBespOLavyXGfIU6p377CyG_2hA');
  if (!ss.getSheetByName('History')) {
    ss.insertSheet('History').appendRow(['When', 'Key', 'Old text', 'Old link', 'Old show', 'New text', 'New link', 'New show']);
  }
  var rows = ss.getSheets()[0].getDataRange().getValues(), b = {};
  for (var i = 1; i < rows.length; i++) {
    var k = String(rows[i][0] || '').trim();
    if (!/^[a-z0-9-]{2,40}$/.test(k)) continue;
    var t = String(rows[i][2] || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 80);
    var u = String(rows[i][3] || '').trim();
    b[k] = { t: t, u: okLink_(u) ? u : '', on: String(rows[i][4]).toLowerCase() !== 'no' };
  }
  var body = JSON.stringify({ ok: true, buttons: b });
  cache.put('buttons', body, 300);
  return out_(body);
}
function out_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON); }
