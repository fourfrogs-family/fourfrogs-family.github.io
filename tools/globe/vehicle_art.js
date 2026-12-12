// Turns Gem Design's transport silhouettes (64 x 64, one colour) into the globe's vehicle symbols.
// Usage: node vehicle_art.js <folder of Gem SVGs> [more folders, e.g. tools/globe/redrawn] > symbols.html   (needs playwright, for the drawings' bounding boxes)
// Source: Gem Design M2 package of 10 Dec 2026 (engineering-handbook inbox/to-chatgpt/2026-12-10-from-gem-design-...-all-svgs.zip).
// Which drawing a journey may use follows Research Desk's 46-route verification (handbook 0840bf3) and package review (080671d).
// Each drawing is fitted to the vehicle box (24 wide, standing on y = 15.5, facing right), recoloured to the globe palette
// (cream body, dark purple detail) and given a dark outline so it reads on both sea and land. Shapes are not redrawn.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const dirs = process.argv.slice(2);
// tools/globe/redrawn holds R00 and W00: Gem Design supplied them as pictures only, so the globe builder redrew them
// from those pictures on the founder's direction of 11 Dec 2026 (Gem's guardrails kept: no funnel, pantograph, sails or masts).
// symbol id -> Gem asset. The first block replaces the general vehicles; the second is used only by the journey named.
const MAP = {
  sail: 'W16', steam: 'W19', ship: 'W00', train: 'R02', wagon: 'L05', car: 'L10', plane: 'A02',
  w15: 'W15',   // freetown
  w22: 'W22',   // gold-mountain
  w23: 'W23',   // mimosa (sea leg)
  w13: 'W13',   // hadhrami, and the parsis sea leg (Research Desk, handbook f8bbcf7)
  w24: 'W24',   // kasato-maru
  w25: 'W25',   // doukhobors (Lake Huron voyage)
  w26: 'W26',   // windrush
  r00: 'R00'    // turkey-germany (generic non-steam train)
};
const INK = '#351f38', BODY = '#f1e7cf';
(async () => {
  const files = [].concat.apply([], dirs.map(d => fs.readdirSync(d).map(f => path.join(d, f))));
  const b = await chromium.launch(), p = await b.newPage();
  const out = [];
  for (const id of Object.keys(MAP)) {
    const full = files.find(x => path.basename(x).startsWith(MAP[id] + '-')), f = path.basename(full);
    const src = fs.readFileSync(full, 'utf8');
    let inner = src.replace(/^[\s\S]*?<\/desc>/, '').replace(/<\/svg>\s*$/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s*\n\s*/g, '').trim();
    await p.setContent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="640" height="640"><g id="a">' + inner + '</g></svg>');
    const bb = await p.evaluate(() => { const r = document.getElementById('a').getBBox(); return [r.x, r.y, r.width, r.height]; });
    const s = Math.min(24 / bb[2], 18 / bb[3]), tx = 12 - (bb[0] + bb[2] / 2) * s, ty = 15.5 - (bb[1] + bb[3]) * s;
    const halo = inner.replace(/#1E352F|#FFFFFF/gi, INK).replace(/stroke-width="([\d.]+)"/g, (m, w) => 'stroke-width="' + (+w + 2.6) + '"');
    const top = inner.replace(/#FFFFFF/gi, '\u0001').replace(/#1E352F/gi, BODY).replace(/\u0001/g, INK);
    out.push('<g id="v-' + id + '"><g transform="translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + s.toFixed(3) + ')">'
      + '<g stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' + halo + '</g>' + top + '</g></g>   <!-- Gem Design ' + f.replace('.svg', '') + ' -->');
  }
  await b.close();
  console.log(out.join('\n'));
})();
