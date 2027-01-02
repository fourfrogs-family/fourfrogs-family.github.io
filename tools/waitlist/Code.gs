/**
 * Four Frogs Family waitlist (founder go, 6 Dec 2026, 1:56 pm).
 * Bound to the private sheet "Four Frogs waitlist (private)" owned by halley@fourfrogs.family:
 * https://docs.google.com/spreadsheets/d/1RDAznBJxcieJpHputN9734O6p2HOiF-9jhLjb59Kp1U/edit
 *
 * The page posts JSON as text/plain (no preflight). One row per email: joining again adds 1 to
 * "Times joined", fills only empty extras, and never makes a second row. A hidden field catches bots.
 *
 * Confirmation email (founder directive, 7 Dec 2026, 2:26 pm PT: transactional confirmations for successful NEW
 * signups only; no promotions, no bulk or retrospective sends). Sent once, after the row is saved, with MailApp from
 * the owner's account (halley@fourfrogs.family), display name "Four Frogs Family", replies to ribbit@. Branded HTML
 * plus an equivalent plain-text part. A send failure never removes the signup; column K records the outcome.
 * The page gets mail: 'sent' for a new signup whose email was accepted AND for a repeat (so it never reveals who is
 * already on the list); mail: 'failed' only when a new signup's email couldn't be sent.
 * Deploy: Deploy > New deployment > Web app,
 * Execute as: Me, Who has access: Anyone. Then send the /exec address to the site chat.
 */
// No daily signup cap (founder approval, 8 Dec 2026, 10:16 am PT; ship separately from analytics, 11:47 am PT): every
// valid signup is saved. Abuse prevention that stays: the hidden bot field, email checks and length caps, one row per
// email (a repeat adds no row and sends no email), the script lock, and Google's quotas (this account's MailApp quota
// measured 10 Dec 2026: 100 a day; 30 simultaneous runs per user; 6 min per run). A busy lock answers 'busy' and the page retries.
// Confirmation emails have their own daily cap (06 + C7 release condition): above it the signup is still saved,
// no email goes out, column K says "skipped: daily cap" and the page is told mail: 'failed'.
var MAIL_CAP = 90;                         // confirmation emails per Los Angeles day, under the 100/day quota; signups never capped
var MAX = { email: 254, name: 80, who: 40, relative: 40, heard: 80, note: 500, page: 120 };
var WHO = ['Me', 'A relative', 'A museum or group', ''];

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return reply_({ ok: true, mail: 'sent' });   // bot trap filled: same answer, store and send nothing
    var email = clean_(d.email, MAX.email).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply_({ ok: false, why: 'email' });
    // Email only since 7 Dec 2026 (Secret Counsel, founder brief): extra fields sent to the endpoint are ignored, not stored.
    var row = { name: '', who: '', relative: '', heard: '', note: '', page: clean_(d.page, MAX.page) };
    // Family and friends only (Counsel, 1 Jan 2027): the separate, unticked box "Email me once if a family and friends place opens."
    var friends = friends_(row.page), asked = friends && typeof d.open === 'boolean', openYes = asked && d.open;
    if (WHO.indexOf(row.who) < 0) row.who = '';

    var newRow = 0;
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) return reply_({ ok: false, why: 'busy' });   // nothing saved; the page retries
    var mailOk = false, skip = 'skipped: daily cap';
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
            cur[9] = pages_(cur[9], row.page);   // joined the other waitlist too: keep both pages
            sh.getRange(r, 1, 1, 10).setValues([cur]);
            if (asked) open_(sh, r, openYes, now);
            // Same answer as a new signup would get right now, so the reply never reveals who is on the list: 'sent'
            // while today's confirmation cap has room, 'failed' once it is used up. No second email either way.
            return reply_({ ok: true, mail: capFull_() ? 'failed' : 'sent' });
          }
        }
      }
      sh.appendRow([now, email, row.name, row.who, row.relative, row.heard, row.note, 1, now, row.page, 'sending']);
      newRow = sh.getLastRow();
      if (asked) open_(sh, newRow, openYes, now);
      // Count this confirmation against today's cap (inside the lock, so two signups can't both take the last slot).
      var props = PropertiesService.getScriptProperties();
      var today = Utilities.formatDate(now, 'America/Los_Angeles', 'yyyy-MM-dd');
      var sent = props.getProperty('mailDay') === today ? Number(props.getProperty('mailCount') || 0) : 0;
      if (quotaLeft_() < 5) skip = 'skipped: Google email quota';
      else if (sent < MAIL_CAP) { props.setProperties({ mailDay: today, mailCount: String(sent + 1) }); mailOk = true; }
    } finally {
      lock.releaseLock();
    }
    // The signup is saved. Now the confirmation, outside the lock; its outcome never undoes the signup.
    if (!mailOk) { note_(sh, newRow, email, skip); return reply_({ ok: true, mail: 'failed' }); }
    var mail = 'sent';
    try {
      if (MailApp.getRemainingDailyQuota() < 5) throw new Error('quota');
      var m = confirmation_(friends);
      MailApp.sendEmail({ to: email, subject: m.subject, body: m.text, htmlBody: m.html,
        name: 'Four Frogs Family', replyTo: 'ribbit@fourfrogs.family' });
      note_(sh, newRow, email, 'sent ' + Utilities.formatDate(new Date(), 'America/Los_Angeles', 'yyyy-MM-dd HH:mm'));
    } catch (mErr) {
      mail = 'failed';
      note_(sh, newRow, email, 'failed: ' + String(mErr && mErr.message || mErr).slice(0, 80));
    }
    return reply_({ ok: true, mail: mail });
  } catch (err) {
    return reply_({ ok: false, why: 'error' });
  }
}

/** The family and friends page promises one email to confirm and no updates, so it has its own confirmation. */
function friends_(page) { return /^\/family-and-friends(\/|$)/.test(String(page || '')); }

/** Column J for someone who joins again: adds the new page only when it is the other waitlist ("a + b"), once. */
function pages_(cur, page) {
  var had = String(cur || '(no page)').split(' + ');   // a blank cell is an older general signup: say so, never lose it
  for (var i = 0; i < had.length; i++) if (friends_(had[i]) === friends_(page)) return cur;
  return had.concat(page).join(' + ');
}

/**
 * Column L, "Email once when a place opens": yes or no, with the date chosen. Blank = never asked, which means no.
 * Joining again without the tick never undoes an earlier yes; leaving the list is by reply, handled by a person.
 */
function open_(sh, r, yes, now) {
  if (sh.getRange(1, 12).getValue() === '') sh.getRange(1, 12).setValue('Email once when a place opens');
  var cell = sh.getRange(r, 12), had = String(cell.getValue() || '');
  if (/^yes/.test(had) || (had && !yes)) return;
  cell.setValue((yes ? 'yes, ' : 'no, ') + Utilities.formatDate(now, 'America/Los_Angeles', 'yyyy-MM-dd HH:mm'));
}

/** True once today's confirmation-email cap is used up (Los Angeles day). */
function capFull_() {
  var props = PropertiesService.getScriptProperties();
  var today = Utilities.formatDate(new Date(), 'America/Los_Angeles', 'yyyy-MM-dd');
  return (props.getProperty('mailDay') === today && Number(props.getProperty('mailCount') || 0) >= MAIL_CAP) || quotaLeft_() < 5;
}

/** Google's remaining email quota today (0 if it can't be read, so we fail closed and stay consistent). */
function quotaLeft_() { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return 0; } }

/** Writes the email outcome to column K of the new row (checks the email still matches, in case rows moved). */
function note_(sh, r, email, text) {
  try {
    if (sh.getRange(1, 11).getValue() === '') sh.getRange(1, 11).setValue('Confirmation email');
    if (String(sh.getRange(r, 2).getValue()).toLowerCase() === email) sh.getRange(r, 11).setValue(text);
  } catch (e) {}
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

/**
 * The confirmation email (Marketing Frog's copy, 7 Dec 2026; Design Bible palette). One-column table layout with
 * inline styles, so it reads the same in Gmail, Apple Mail and Outlook; no images, no tracking pixel, no external
 * fonts; works with images off and in dark mode (colours are set on every cell). The plain-text part says the same.
 */
function confirmation_(friends) {
  var subject = "You're on the Four Frogs Family waitlist";
  var paras = [
    "You're on the list. Thanks for being interested in what we're building.",
    "There's a lot to consider when building something for several generations of a family. They don't necessarily find the same things interesting, use technology the same way or want to know the same things. That's part of what makes this so interesting to build.",
    "We'll be in touch from time to time with updates, opportunities to give feedback and news about when we're opening to customers.",
    "In the meantime, if there's something you'd love to see us build, we'd be interested to hear about it. Just reply to this email."
  ];
  if (friends) {
    subject = "You're on the family and friends waitlist";
    paras = [
      "Thanks for joining the family and friends waitlist at Four Frogs Family.",
      "This email confirms it. Joining is free, and it doesn't reserve or buy an archive. There's nothing else you need to do.",
      "If you have a question, just reply to this email."
    ];
  }
  var why = "You're getting this email because this address was used to join the Four Frogs Family waitlist at fourfrogs.family. If that wasn't you, you can ignore it, or reply and we'll remove the address.";
  var stop = "To stop hearing from us or to have your email deleted, reply to this email or write to ribbit@fourfrogs.family.";
  var privacy = 'Privacy notice: https://fourfrogs.family/privacy/';
  if (friends) {   // Counsel's small print, 1 Jan 2027, with our one name for the list
    why = "This address was used to join the family and friends waitlist at Four Frogs Family, fourfrogs.family.";
    stop = "If that wasn't you, or if you want to leave the list or ask us to delete your email address, reply here or write to ribbit@fourfrogs.family.";
    privacy = 'See our Privacy Notice at https://fourfrogs.family/privacy/.';
  }
  var text = paras.join('\n\n') + '\n\nHalley\nFour Frogs Family\n\nVisit Four Frogs Family: https://fourfrogs.family/\n\n' +
    '--\n' + why + '\n' + stop + '\n' + privacy + '\n\nMade with every generation in mind.';
  var P = '#351f38', CREAM = '#f8f5ee', INK = '#2a1a2c', MUTED = '#4a4250', LIME = '#cad942', LINE = '#e4dccf';
  var font = "font-family:Georgia,'Times New Roman',serif;";
  var sans = "font-family:Arial,Helvetica,sans-serif;";
  var p = function (t) { return '<p style="margin:0 0 16px;' + font + 'font-size:18px;line-height:1.6;color:' + INK + ';">' + t + '</p>'; };
  var html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>' + subject + '</title></head>' +
    '<body style="margin:0;padding:0;background:' + CREAM + ';">' +
    '<div style="display:none;max-height:0;overflow:hidden;">Thanks for joining. ' + (friends ? 'There is nothing else you need to do.' : 'Here is what happens next.') + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + CREAM + ';"><tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid ' + LINE + ';border-radius:12px;">' +
    '<tr><td style="background:' + P + ';border-radius:12px 12px 0 0;padding:20px 28px;">' +
      '<p style="margin:0;' + sans + 'font-size:22px;font-weight:bold;letter-spacing:1px;color:#f1e7cf;">Four Frogs Family</p></td></tr>' +
    '<tr><td style="padding:28px 28px 8px;">' +
      '<h1 style="margin:0 0 16px;' + font + 'font-size:26px;line-height:1.25;color:' + P + ';">You&rsquo;re on the list</h1>' +
      p(friends ? paras[0] : 'Thanks for being interested in what we&rsquo;re building.') +
      paras.slice(1).map(function (t) { return p(t.replace(/'/g, '&rsquo;')); }).join('') +
      '<p style="margin:8px 0 24px;' + font + 'font-size:18px;line-height:1.5;color:' + INK + ';">Halley<br>Four Frogs Family</p>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:' + LIME + ';border:2px solid ' + P + ';border-radius:999px;">' +
      '<a href="https://fourfrogs.family/" style="display:inline-block;padding:12px 28px;' + sans + 'font-size:17px;font-weight:bold;color:' + P + ';text-decoration:none;">Visit Four Frogs Family</a></td></tr></table>' +
    '</td></tr>' +
    '<tr><td style="padding:24px 28px 28px;border-top:1px solid ' + LINE + ';">' +
      '<p style="margin:0 0 10px;' + sans + 'font-size:15px;line-height:1.5;color:' + MUTED + ';">' + why.replace(/'/g, '&rsquo;') + '</p>' +
      '<p style="margin:0 0 10px;' + sans + 'font-size:15px;line-height:1.5;color:' + MUTED + ';">' + stop.replace(/'/g, '&rsquo;').replace('ribbit@fourfrogs.family', '<a href="mailto:ribbit@fourfrogs.family" style="color:' + P + ';">ribbit@fourfrogs.family</a>') + '</p>' +
      '<p style="margin:0 0 10px;' + sans + 'font-size:15px;line-height:1.5;color:' + MUTED + ';">' + (friends ? 'See our ' : '') + '<a href="https://fourfrogs.family/privacy/" style="color:' + P + ';">' + (friends ? 'Privacy Notice' : 'Privacy notice') + '</a>' + (friends ? ' at fourfrogs.family/privacy/.' : '') + '</p>' +
      '<p style="margin:0;' + sans + 'font-size:15px;line-height:1.5;color:' + MUTED + ';">Made with every generation in mind.</p>' +
    '</td></tr></table></td></tr></table></body></html>';
  return { subject: subject, text: text, html: html };
}

/** Run once from the editor (Run > authorizeMail_test) to grant the send-email permission and send ONE test
 *  confirmation to the owner's own +test address. Not reachable from the web. */
function authorizeMail_test() {
  var me = Session.getEffectiveUser().getEmail();
  var to = me.replace('@', '+wlconfirm@');
  var m = confirmation_();
  MailApp.sendEmail({ to: to, subject: '[Test] ' + m.subject, body: m.text, htmlBody: m.html, name: 'Four Frogs Family', replyTo: 'ribbit@fourfrogs.family' });
  Logger.log('Sent a test to ' + to + '; quota left today: ' + MailApp.getRemainingDailyQuota());
}
