/* Place-name check (engine place-names.js, v1.3.0+). Opens each archive's pages and every Wheel card in a browser and
   lists place text on screen that breaks the shared rule: "A / B" alternatives, Twp., Co., two-letter state codes,
   N.D./Minn./Wis./Ill., RFD. Source lines, postal addresses and business names are expected leftovers (the rule keeps
   a record's own wording there): read each hit before calling it a failure.
   Usage: serve a folder holding assets/ (this repo's) and the three archive folders, then
     node tools/engine/place_names_check.js http://localhost:8801 [report.json]
   06 runs it on any PR that touches place-names.js, a Wheel, StoryMap, Discoveries or a journey map. */
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8801', out = process.argv[3];
const ARCHIVES = ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'];
const PAGES = ['index.html', 'storymap.html', 'discoveries.html', 'discoveries.html?view=migrations', 'discoveries.html?view=stories',
  'across.html', 'graveyards.html', 'calendar.html', 'places.html', 'family.html', 'scandinavia.html', 'new-england.html', 'volga.html',
  'kansas-palouse.html', 'stensons.html', 'wagon-road.html', 'highway.html', 'mysteries.html', 'share.html'];
const RX = [[/\b[A-Z][\wäöåøæéü.]+ \/ [A-Z][\wäöåøæéü.]+/g, 'slash'], [/\bTwps?\b\.?/g, 'Twp'], [/\bCo\.(?=[\s,)])/g, 'Co.'],
  [/, (?:AL|AK|AZ|AR|CA|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|QC|ON)\b(?![a-z])/g, 'state code'],
  [/\bN\. ?D\.|\bMinn\.|\bWis\.|\bIll\./g, 'old form'], [/\bRFD\b/g, 'RFD']];
function scan(txt) {
  const hits = {};
  for (const [rx, n] of RX) for (const m of txt.matchAll(rx)) (hits[n] = hits[n] || new Set()).add(txt.slice(Math.max(0, m.index - 45), m.index + 35).replace(/\s+/g, ' '));
  const o = {}; for (const k in hits) o[k] = [...hits[k]]; return o;
}
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), res = {};
  for (const a of ARCHIVES) {
    for (const p of PAGES) {
      const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
      const r = await pg.goto(`${base}/${a}/${p}`, { waitUntil: 'load', timeout: 30000 }).catch(() => null);
      if (!r || r.status() !== 200) { await pg.close(); continue; }
      await pg.waitForTimeout(1200);
      await pg.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); document.querySelectorAll('.xrow').forEach(x => x.click()); }).catch(() => {});
      let txt = await pg.evaluate(() => document.body.innerText);
      if (p === 'storymap.html') txt += '\n' + await pg.evaluate(() => { try { return [].concat(ALL_ERAS.map(e => e.loc), ALL_MIGRATIONS.map(m => m.from + ' | ' + m.to)).join('\n'); } catch (e) { return ''; } });
      res[`${a}/${p}`] = { errs, hits: scan(txt) }; await pg.close();
    }
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(`${base}/${a}/wheel.html`, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
    const wt = await pg.evaluate(async () => { const o = []; for (const k of Object.keys(ANCESTORS)) { try { selectAncestor(+k); } catch (e) { continue; } await new Promise(r => setTimeout(r, 15)); o.push(document.body.innerText); } return o.join('\n'); });
    res[`${a}/wheel.html (every card)`] = { errs, hits: scan(wt) }; await pg.close();
  }
  await b.close();
  for (const [u, v] of Object.entries(res)) {
    const n = Object.values(v.hits).reduce((s, x) => s + x.length, 0);
    console.log(`${n ? 'CHECK' : 'ok   '} ${u}${n ? ' (' + n + ')' : ''}${v.errs.length ? '  page errors: ' + v.errs.length : ''}`);
    for (const [k, x] of Object.entries(v.hits)) x.forEach(h => console.log(`        ${k}: …${h}…`));
  }
  if (out) require('fs').writeFileSync(out, JSON.stringify(res, null, 1));
})();
