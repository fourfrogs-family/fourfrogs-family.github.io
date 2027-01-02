#!/usr/bin/env node
/* Runs the check scripts we already had, on every pull request, so nobody has to remember them (Halley, 30 Dec 2026).
     node tools/rules/existing_checks.js --site gh --base DIR --head DIR --brand DIR --part quick|pages
          [--siblings hl=CLONE,mv=CLONE --ref BRANCH]  [--body FILE]
   Each script runs on the change. If it complains, it runs on what is live too, and only the new complaints fail.
   A script that crashes on the change but not on what is live fails loudly.
   quick  text, links, privacy and version checks (REQUIRED below), then every other tools/ script that has --check: one that
          passes on the live site and fails on the change means an earlier fix was undone (listed for the author, not failed,
          because some old scripts are retired by newer work)
          SAME   a file or a named <style>/<script> block that two archives share stays shared: the other archive's main, or
                 its branch with the same name, must carry the same change (Halley, 11 Dec: no design differences)
          SAYS   the pull request says what moves or looks different, and which standing rule it touches
          ELSEWHERE  a change to how names, dates, places or sharing work says what a family elsewhere could lose (Teach Us)
   pages  the navigation, page-load and heading checks, and HEADS (no frame cuts off a head), in a browser
   The logs are public: this prints script names, file names and counts, never page text. Run the script itself to see the words. */
'use strict';
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const SITE = arg('site'), HEAD = path.resolve(arg('head')), BASE = path.resolve(arg('base')), BRAND = path.resolve(arg('brand', path.join(__dirname, '../..'))), PART = arg('part', 'quick');
const REPO = { gh: 'georgeson-hiam', hl: 'harris-ledford-archive', mv: 'mustermann-vandersample' };
const fails = [], notes = [], broken = [];
const run = (cmd, cwd, ms = 280000) => new Promise(ok => { const p = spawn(cmd[0], cmd.slice(1), { cwd, env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); const t = setTimeout(() => p.kill('SIGKILL'), ms); p.on('error', e => { o += 'Traceback ' + e.message; }); p.on('close', c => { clearTimeout(t); ok({ c: c === null ? 99 : c, o }); }); });
const crash = r => r.c === 99 || /Traceback \(|\n\s+at .+:\d+:\d+\)?|Cannot find module|Traceback /.test(r.o);
const lines = r => r.o.split('\n').map(l => l.trim()).filter(l => l && !/^(pass|ok|note|allowed|owed)\b|^\d+ (FAIL|failure|finding)|^FAIL:|^PASS/i.test(l));
// a complaint is the page and the rule; what the page showed after them (JSON, often its whole footer) is not part of it, or one
// changed word would make every old complaint a new one
const said = l => l.replace(/\s+(\{.*\}|\[.*\]|".*"|undefined|null|true|false|-?[\d.]+)$/, ''), norm = l => said(l).replace(/-?\d+(\.\d+)?/g, '#');
// how bad it is, where the script says so: px too wide, or how many buttons are too small. Worse than on the live version is new too
const amount = l => { const m = l.match(/\s(\{.*\}|\[.*\])$/); if (!m) return 0; try { const g = JSON.parse(m[1]); return Array.isArray(g) ? g.length * 10 : / fits$/.test(said(l)) ? Math.max(g.over || 0, g.right || 0, 0) : 0; } catch (e) { return 0; } };
const fresh = (h, b) => { const had = new Map(); lines(b).forEach(l => { const k = norm(l), x = had.get(k) || { n: 0, a: 0 }; had.set(k, { n: x.n + 1, a: Math.max(x.a, amount(l)) }); }); return lines(h).filter(l => { const x = had.get(norm(l)); if (!x || !x.n || amount(l) > x.a + 4) return true; x.n--; return false; }); };
// the main site's own script writes "FAIL /page/ 390 Bigger rule": its page address and rule are safe in a public log, nothing else is
const RULES = /^(one header, one footer, a main|fits|targets 44 px|header height|company line|Bigger text kept|menu or links|menu opens|Escape closes, focus on Menu|Preferences opens|Bigger text switches|first Tab is Skip to content|skip lands in main|no page errors)$/;
const which = (name, ls) => { const w = name !== 'site_header_check.js' ? [] : ls.map(l => { const m = said(l).match(/^FAIL (\/[\w./-]* \d+(?: Bigger(?= (?!text)))?) (.*)$/); return m && m[1] + ' ' + (RULES.test(m[2]) ? m[2] : 'error'); }).filter(Boolean); return w.length ? ': ' + w.slice(0, 5).join('; ') + (w.length > 5 ? `; and ${w.length - 5} more` : '') : ''; };

async function pair(name, rule, mk, ms) {   // mk(dir) -> [command, folder]
  const h = await run(...mk(HEAD), ms); if (!h.c) return;
  const b = await run(...mk(BASE), ms); if (crash(h)) { (crash(b) ? notes : broken).push(`${name}: could not run${crash(b) ? ' (nor on the live version)' : ''}`); return; }
  let n = fresh(h, b); const old = () => notes.push(`${name}: complains about the live version too, nothing new${which(name, lines(b))}`);
  if (b.c && !n.length) return old();
  // about to turn red: it has to complain a second time, on the same page and rule
  const h2 = await run(...mk(HEAD), ms), again = new Set(fresh(h2, b).map(norm)); if (crash(h2)) { broken.push(`${name}: could not run the second time`); return; }
  if (h2.c && !n.length) { fails.push(`${rule}  ${name}: passes on the live version, fails on this change`); return; }   // it names nothing new, so there is nothing to compare
  if (!h2.c && !n.length) notes.push(`${name}: failed once without saying why, and passed the second time, so not held against this change`);
  const once = n.filter(l => !again.has(norm(l))); n = n.filter(l => again.has(norm(l)));
  if (once.length) notes.push(`${name}: ${once.length} complaint(s) seen once, not the second time, so not held against this change${which(name, once)}`);
  if (n.length) fails.push(`${rule}  ${name}: ${b.c ? `${n.length} new complaint(s)` : 'passes on the live version, fails on this change'}${which(name, n)}`); else if (b.c) old();
}
const py = (f, ...a) => d => [['python3', path.join(d, f), ...a], d], js = (f, ...a) => d => [['node', path.join(d, f), ...a], d];
// scripts that live in each archive: [file, rule, arguments]
const REQUIRED = [
  ['tools/no_questions_25dec.py', 'ASK', '--check'], ['tools/visitor_text.py', 'ID', '--check'], ['tools/text_floor_26dec.py', 'TEXT', '--check'],
  ['tools/copy_check.js', 'WORDS'], ['tools/linker_check.js', 'LINKS'], ['tools/version_tags.py', 'VERSIONS', '--check'],
  ['tools/storymap/check_moves.py', 'PLACES'], ['tools/check_photo_location.py', 'PRIVATE'], ['tools/wheel_patterns_19dec.py', 'STAGE', '--check'],
  ['tools/names_lead_test.js', 'NAMES'], ['tools/design_mistakes_27dec.py', 'DESIGN', '--check'], ['tools/no_hidden_counts_14dec.py', 'PRIVATE', '--check'],
  ['tools/picture_heads_2jan.py', 'HEADS', '--check'],
];

function same() {   // shared between archives today, so shared after the change
  const g = (d, ...a) => execFileSync('git', ['-C', d, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }), tree = (d, r) => new Map(g(d, 'ls-tree', '-r', r).trim().split('\n').map(l => { const m = l.match(/^\S+ blob (\S+)\t(.*)$/); return m ? [m[2], m[1]] : ['', '']; }));
  const blocks = t => { const m = new Map(); for (const x of t.matchAll(/<(style|script)([^>]*\bid="([^"]+)"[^>]*)>([\s\S]*?)<\/\1>/g)) if (x[4].trim()) m.set(x[1] + ' ' + x[3], x[4]); return m; };
  const b = tree(BASE, 'HEAD'), h = tree(HEAD, 'HEAD'), changed = [...h].filter(([f, s]) => b.get(f) && b.get(f) !== s).map(([f]) => f).filter(f => /\.(js|css|html|py)$/.test(f));
  for (const [k, d] of arg('siblings', '').split(',').filter(Boolean).map(s => s.split('='))) {
    const m = tree(d, 'origin/main'); let o = null; const ref = arg('ref', ''); try { if (ref && !/^main$/.test(ref)) { g(d, 'rev-parse', '-q', '--verify', 'refs/remotes/origin/' + ref); o = tree(d, 'origin/' + ref); } } catch (e) { o = null; }
    const where = o ? `its branch of the same name does not carry the same change` : `it has no branch of the same name carrying this change`;
    for (const f of changed) {
      if (m.get(f) === b.get(f)) { if (!(o && o.get(f) === h.get(f))) fails.push(`SAME  ${f} is shared with ${REPO[k]}; ${where}`); continue; }
      if (!f.endsWith('.html') || !m.has(f)) continue;
      const B = blocks(g(BASE, 'show', 'HEAD:' + f)), H = blocks(g(HEAD, 'show', 'HEAD:' + f)), M = blocks(g(d, 'show', 'origin/main:' + f)), O = o && o.has(f) ? blocks(g(d, 'show', `origin/${ref}:${f}`)) : new Map();
      for (const [id, t] of H) if (B.get(id) && B.get(id) !== t && M.get(id) === B.get(id) && O.get(id) !== t) fails.push(`SAME  ${f}, block <${id}>, is shared with ${REPO[k]}; ${where}`);
    }
  }
}
const PR = require('./pr.js')(arg('body', ''));
function says() {
  if (!PR.given) return;
  const need = [['What moves or looks different', PR.moves], ['Standing rule it touches', PR.rule]].filter(([, v]) => v.replace(/[^\p{L}]/gu, '').length < 4).map(([w]) => w); if (!need.length) return;
  fails.push(`SAYS  add ${need.length > 1 ? 'these two lines' : 'this line'} to the pull request's own text (edit its description, no new commit needed; the check runs again by itself):\n\n${need.map(w => `      ${w}: ...`).join('\n')}\n
      Say it in plain words, for example "the picker moves to its own row; the Wheel is 10 px shorter" and "the Wheel never changes size".
      If nothing on screen changes, write "nothing" on each. What this change really moves is listed at the end of The Wheel, Map and stories, and Every page.`);
}
// Teach Us (Halley, 1 Jan 2027: "Show it when a change is affected"). A change to how names, dates, places or sharing work says, in the
// pull request, what a family elsewhere could lose. Code only: not comments, sentences, data files,
// tools, version stamps or very long lines.
const ELSEWHERE = [
  ['names', /\.given\b|\bgiven\s*[=:]|[.'"]surname\b|\bsurname\s*[=:]|\b(goesBy|otherNames|full_name|fullName|ffNameChoices|ffFirst\w*|nameScore|nmNorm)\b|\.normalize\(/],
  ['dates', /\b(birthDate|deathDate|dateText|date_text|toLocaleDateString)\b|\bIntl\./],
  ['places', /\b(placeName|place_name|placeLabel|countryDisplay)\b/],
  ['sharing', /\b(shareLink|shareBranch\w*|visibleTo|isLiving|isPrivate)\b|[.'"]consent\b|\bconsent\s*=/]];
function elsewhere() {
  if (!PR.given || PR.elsewhere.replace(/[^\p{L}]/gu, '').length >= 4) return;
  const g = (d, ...a) => execFileSync('git', ['-C', d, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }), was = new Set(), now = new Set();
  for (const l of g(HEAD, 'diff', '-U0', g(BASE, 'rev-parse', 'HEAD').trim(), 'HEAD', '--', '*.html', '*.js', ':!tools', ':!*data*.js').split('\n')) {
    if (/^(\+\+\+|---)/.test(l) || !/^[+-]/.test(l) || l.length > 1500) continue;
    (l[0] === '+' ? now : was).add(l.slice(1).replace(/\?v=[\w.-]+/g, '').replace(/<!--.*?(-->|$)|\/\*.*?(\*\/|$)|(^|\s)\/\/.*$/g, '').trim());
  }
  const lines = [...now].filter(l => !was.has(l)).concat([...was].filter(l => !now.has(l))), hit = ELSEWHERE.filter(([, re]) => lines.some(l => re.test(l))).map(([w]) => w);
  if (hit.length) fails.push(`ELSEWHERE  this changes how ${hit.join(' and ')} work. Add this line to the pull request's own text (edit its description, no new commit needed):

      What a family elsewhere could lose: ...

      Say it for a real case, such as a Tamil initial, a family name written first, two surnames, a month with no day, a renamed town or a
      picture a family does not want shown. If nothing could be lost, say why in a few words. If it can be tested, add the made-up case to
      tools/names_lead_test.js (archives) or tools/search_scripts_check.js (main site).`);
}
async function older() {   // every other script with --check
  const known = new Set(REQUIRED.map(r => path.basename(r[0]))), list = fs.readdirSync(path.join(HEAD, 'tools')).filter(f => /\.(py|js)$/.test(f) && !known.has(f) && fs.existsSync(path.join(BASE, 'tools', f)) && /'--check'|"--check"/.test(fs.readFileSync(path.join(HEAD, 'tools', f), 'utf8'))), undone = [];
  await Promise.all([0, 1, 2, 3].map(async () => { while (list.length) { const f = list.shift(), c = [f.endsWith('.js') ? 'node' : 'python3', 'tools/' + f, '--check']; const h = await run(c, HEAD, 60000); if (!h.c) continue; const b = await run(c, BASE, 60000); if (!b.c) undone.push(f); } }));
  if (undone.length) notes.push(`LOOK AT THESE: ${undone.sort().join(', ')} ${undone.length > 1 ? 'pass' : 'passes'} on the live version and not on this change. An earlier fix may have been undone. If newer work replaces it on purpose, say so in the pull request`);
}

(async () => {
  const t0 = Date.now(), one = SITE !== 'brand', work = [];
  if (PART === 'quick') {
    if (one) { for (const [f, r, ...a] of REQUIRED) { if (fs.existsSync(path.join(HEAD, f))) work.push([path.basename(f), r, (f.endsWith('.js') ? js : py)(f, ...a)]); else if (fs.existsSync(path.join(BASE, f))) fails.push(`CHECKS  ${f} was removed; it guards a standing rule`); } }
    else { for (const [f, r, ...a] of [['tools/font_host_check.py', 'FONTS'], ['tools/self_explaining_check.py', 'WORDS'], ['tools/search_scripts_check.js', 'NAMES']]) work.push([path.basename(f), r, (f.endsWith('.js') ? js : py)(f, ...a)]); }
    try { if (one) same(); } catch (e) { broken.push('SAME: ' + String(e.message).split('\n')[0]); }
    says(); try { elsewhere(); } catch (e) { broken.push('ELSEWHERE: ' + String(e.message).split('\n')[0]); }
  } else if (one) { for (const [f, r, ...a] of [['nav_position_check.js', 'BUTTONS', '--widths', '1280,390'], ['load_jump_check.js', 'STAGE'], ['nav_controls_check.js', 'BUTTONS']]) work.push([f, r, d => [['node', path.join(BRAND, 'tools', f), '--archives', d, ...a], BRAND]]);
    work.push(['heads_check.js', 'HEADS', d => [['node', path.join(__dirname, 'heads_check.js'), '--site', SITE, '--head', d, '--brand', BRAND], BRAND]]); }
  else for (const [f, r, ...a] of [['compact_header_check.js', 'HEAD'], ['site_header_check.js', 'BUTTONS']]) work.push([f, r, js('tools/' + f, ...a)]);
  await Promise.all([0, 1, 2].map(async () => { while (work.length) { const [n, r, mk] = work.shift(); await pair(n, r, mk); } }));
  if (PART === 'quick' && one) await older();
  for (const x of fails.filter(x => PR.ok.has(x.split(' ')[0]))) { fails.splice(fails.indexOf(x), 1); notes.push('EXCEPTION WRITTEN IN THE PULL REQUEST, for 06 to confirm: ' + x); }
  if (broken.length) { console.log(`COULD NOT CHECK (${broken.length})`); broken.forEach(x => console.log('  ' + x)); }
  console.log(`NEW BREAKS (${fails.length})`); fails.forEach(x => console.log('  ' + x)); notes.forEach(x => console.log('  note: ' + x)); console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(broken.length ? 2 : fails.length ? 1 : 0);
})().catch(e => { console.error('COULD NOT RUN: ' + e.message); process.exit(2); });
