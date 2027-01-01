#!/usr/bin/env node
/* The search keeps words whole in every script (31 Dec 2026). Needs only node.
     node tools/search_scripts_check.js                       made-up names in Tamil, Japanese and Khoekhoe, and accents as before
     node tools/search_scripts_check.js --same <old ff-search.js> <archive folder>...
                                                              every word in an archive's index is read exactly as the old file read it
   It runs the search file's own code (norm, words, run, find, mark), not a copy. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const FILE = path.join(__dirname, '../assets/engine/search/v1.0.2/ff-search.js');
function engine(file, data) {
  const src = fs.readFileSync(file, 'utf8'), a = src.indexOf('  function esc(t)'), b = src.indexOf('  /* ---- the box ---- */'), c = src.indexOf('  function phone()'), d = src.indexOf('  function spot(');
  if ([a, b, c, d].some((i) => i < 0)) throw new Error('ff-search.js changed shape: update this check');
  const w = { FF_SEARCH: data }; w.window = w; vm.createContext(w);
  vm.runInContext(src.slice(a, b) + src.slice(c, d) + '\n;window.T = { norm, words, find, mark, ready };', w);
  if (data) w.T.ready(); return w.T;
}
let bad = 0; const ok = (what, got, want) => { const g = JSON.stringify(got), x = JSON.stringify(want); if (g !== x) { bad++; console.log('FAIL ' + what + ': got ' + g + ', expected ' + x); } };

if (process.argv[2] === '--same') {
  const old = engine(process.argv[3]), now = engine(FILE);
  process.argv.slice(4).forEach((dir) => {
    const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(dir, 'site-search-data.js'), 'utf8'), w);
    let n = 0, diff = 0; const seen = (t) => { if (typeof t === 'string') { n++; if (old.norm(t) !== now.norm(t)) { diff++; } } else if (t && typeof t === 'object') Object.values(t).forEach(seen); };
    seen(w.FF_SEARCH); console.log(path.basename(dir) + ': ' + n + ' texts, ' + diff + ' read differently'); if (diff || !n) bad++;
  });
} else {
  const names = ['கமலா சுப்பிரமணியம்', 'கமலி ராமன்', 'がくじ はなこ', 'かくし はなこ', '山田花子', 'Petrus ǃNaruseb', 'José Nuñez', 'Jørgen Dvořák', 'O’Brien'];
  const T = engine(FILE, { who: names.map((n) => ({ n, u: '#' })) }), hits = (q) => { const r = T.find(q); return r.loose ? ['loose'] : (r.out.who || []).map((x) => x.r.x.n); };
  ok('Tamil words stay whole', T.words(names[0]).length, 2);
  ok('Tamil full name', hits(names[0]), [names[0]]); ok('Tamil first name', hits('கமலா'), [names[0]]); ok('Tamil other name', hits('கமலி'), [names[1]]);
  ok('Tamil second name', hits('ராமன்'), [names[1]]);
  ok('Japanese が is not か', hits('がくじ'), [names[2]]); ok('Japanese か', hits('かくし'), [names[3]]); ok('が typed as two characters', hits('がくじ'.normalize('NFD')), [names[2]]);
  ok('kanji', hits('山田'), [names[4]]); ok('a given name inside an unspaced name', hits('花子'), [names[4]]); ok('click letter left out', hits('Naruseb'), [names[5]]);
  ok('click letter', hits('ǃNaruseb'), [names[5]]);
  ok('accents', hits('jose nunez'), [names[6]]); ok('accents 2', hits('jorgen dvorak'), [names[7]]); ok('apostrophe', hits("o'brien"), [names[8]]);
  ok('an emoji is not a word', T.words('❤️ Mary'), ['mary']);
  ok('highlight whole Tamil name', T.mark('கமலா', 'கமலா'), '<mark>கமலா</mark>'); ok('highlight never parts a letter from its mark', T.mark('கமலா', 'கமல'), '<mark>கமலா</mark>');
  ok('highlight as before', T.mark('Margaret Berg', 'marg'), '<mark>Marg</mark>aret Berg');
}
console.log(bad ? bad + ' failed' : 'search scripts: all good'); process.exit(bad ? 1 : 0);
