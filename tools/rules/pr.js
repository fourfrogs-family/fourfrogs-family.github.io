/* What the pull request's own words say, for the two checks beside this file.
   A deliberate exception is one line in the pull request:   Rule exception: STAGE. Halley, 31 Dec: "her words"
   It must name the rule and Halley, it is printed on every run, and 06 confirms it before the publish card. */
'use strict';
const fs = require('fs');
module.exports = file => {
  const t = file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const said = w => { const m = t.match(new RegExp(w + '[*_]*:[*_ \\t]*(.*)', 'i')); return m ? m[1].trim() : ''; };
  const ok = new Set(); for (const m of t.matchAll(/^[\s*_>-]*Rule exception[*_]*:[*_\s]*([A-Z]+)\b(.*)$/gmi)) if (/Halley/.test(m[2])) ok.add(m[1].toUpperCase());
  return { given: !!file, moves: said('What moves or looks different'), rule: said('Standing rule it touches'), elsewhere: said('What a family elsewhere could lose'), ok, says: /^\W*(nothing|none|no|n\/a)\b/i.test(said('What moves or looks different')) ? 'nothing' : '' };
};
