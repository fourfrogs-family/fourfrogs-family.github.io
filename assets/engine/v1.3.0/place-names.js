/* Place names: one way to show a place, in every archive (Halley, 13 Dec 2026: "names of places … should be
   sitewide rules"). The rule is the one the Calendar and Places pages already follow (tools/build_calendar.py
   place(), approved design rule "abbreviations spelled out" and "place with state (U.S.) or country (elsewhere)"):
     1. One name. "Doyon / Bartlett Twp." shows as "Doyon"; the other names stay in the record and its sources.
     2. Spelled out. Township, County and full state or province names; no ND, N.D., Minn. or RFD.
        "St." (Saint) stays, as the approved exception does.
     3. Short form (cards, map lines, lists): the town, then its state (U.S.) or its country or region (elsewhere).
        Long form (a fact on a person's card): the same, keeping the bracketed area or today's name beside it.
   Display only: the data, the sources and the record's own spelling are never changed. Quoted source titles
   and citations are not place labels and are not passed through this.
   FFPlace.short(label[, hint]) / FFPlace.full(label). hint = a country to use when the label has none.
   FFPlace.prose(text) for place words inside a person's notes. */
(function () {
  'use strict';
  var US = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
    DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana',
    IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan',
    MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
    NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma',
    OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
    UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
  var CA = { AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick', NL: 'Newfoundland and Labrador',
    NS: 'Nova Scotia', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec', SK: 'Saskatchewan' };
  // older written forms, as they appear in records and newspapers
  var OLD = [[/\bN\.\s?D\.|\bNo\.\s?Dak\./g, 'North Dakota'], [/\bS\.\s?D\.|\bSo\.\s?Dak\./g, 'South Dakota'],
    [/\bD\.\s?T\./g, 'Dakota Territory'], [/\bN\.\s?Y\./g, 'New York'], [/\bN\.\s?J\./g, 'New Jersey'], [/\bN\.\s?C\./g, 'North Carolina'],
    [/\bMinn\./g, 'Minnesota'], [/\bWis\.|\bWisc\./g, 'Wisconsin'], [/\bIll\./g, 'Illinois'], [/\bMich\./g, 'Michigan'],
    [/\bNebr?\./g, 'Nebraska'], [/\bIa\./g, 'Iowa'], [/\bPenn\.|\bPa\./g, 'Pennsylvania'], [/\bMass\./g, 'Massachusetts'],
    [/\bConn\./g, 'Connecticut'], [/\bCalif?\./g, 'California'], [/\bOre\./g, 'Oregon'], [/\bWash\./g, 'Washington'],
    [/\bKy\./g, 'Kentucky'], [/\bTenn\./g, 'Tennessee'], [/\bVa\./g, 'Virginia'], [/\bOnt\./g, 'Ontario'], [/\bQue\./g, 'Quebec'],
    [/\bSask\./g, 'Saskatchewan'], [/\bAlta\./g, 'Alberta'], [/\bMan\.(?=,|$|\))/g, 'Manitoba']];
  var STATES = []; Object.keys(US).forEach(function (k) { STATES.push(US[k]); }); STATES.push('Dakota Territory');
  STATES.sort(function (a, b) { return b.length - a.length; });      // "West Virginia" before "Virginia"
  var COUNTRIES = ['United States', 'Canada', 'Mexico', 'England', 'Scotland', 'Wales', 'Ireland', 'Northern Ireland',
    'Norway', 'Sweden', 'Denmark', 'Finland', 'Iceland', 'Germany', 'Prussia', 'Austria', 'Switzerland', 'France', 'Belgium',
    'Netherlands', 'Luxembourg', 'Czech Republic', 'Czechia', 'Bohemia', 'Moravia', 'Poland', 'Russia', 'Ukraine', 'Italy',
    'Spain', 'Portugal', 'Philippines', 'India', 'Australia', 'New Zealand'];

  // regions whose country has not changed since the records were made, so the short form can end in the country
  // as the Calendar does. Areas whose borders moved (Alsace, Prussia, Bohemia, Schleswig …) are left as written.
  var REGION = { 'Värmland': 'Sweden', 'Dalarna': 'Sweden', 'Småland': 'Sweden', 'Skåne': 'Sweden', 'Halland': 'Sweden',
    'Dalsland': 'Sweden', 'Bohuslän': 'Sweden', 'Västergötland': 'Sweden', 'Östergötland': 'Sweden', 'Gotland': 'Sweden',
    'Sogn': 'Norway', 'Vestland': 'Norway', 'Hallingdal': 'Norway', 'Luster': 'Norway', 'Valdres': 'Norway', 'Telemark': 'Norway',
    'Buskerud': 'Norway', 'Viken': 'Norway', 'Sogn og Fjordane': 'Norway', 'Trøndelag': 'Norway', 'Nordland': 'Norway',
    'Falster': 'Denmark', 'Lolland': 'Denmark', 'Zealand': 'Denmark', 'Jutland': 'Denmark', 'Funen': 'Denmark', 'Bornholm': 'Denmark',
    'West Flanders': 'Belgium', 'East Flanders': 'Belgium', 'Antwerp': 'Belgium',
    'Cornwall': 'England', 'Essex': 'England', 'Suffolk': 'England', 'Norfolk': 'England', 'Kent': 'England', 'Surrey': 'England',
    'Somerset': 'England', 'Devon': 'England', 'Gloucestershire': 'England', 'Hertfordshire': 'England', 'Oxfordshire': 'England',
    'Bedfordshire': 'England', 'Northumberland': 'England', 'Yorkshire': 'England', 'Lancashire': 'England', 'Nottinghamshire': 'England' };

  function spell(s) {
    s = String(s == null ? '' : s);
    OLD.forEach(function (r) { s = s.replace(r[0], r[1]); });
    return s
      .replace(/\bTwps?\b\.?/g, 'Township').replace(/\bTp\b\.?/g, 'Township')
      .replace(/\bCo\.(?=[\s,)]|$)/g, 'County').replace(/\bCnty\b\.?/g, 'County')
      .replace(/\bRFD\s*/g, '').replace(/\(\s*\)/g, '')
      // a two-letter state or province code that ends a part ("Chicago, IL", "Doyon, ND")
      .replace(/(,\s*)([A-Z]{2})(?=\s*(?:[,()]|$))/g, function (m, c, k) { return US[k] || CA[k] ? c + (US[k] || CA[k]) : m; })
      .replace(/\s+\)/g, ')').replace(/\(\s+/g, '(').replace(/\s{2,}/g, ' ').trim()
      .replace(/^([A-Z]{2})$/, function (m, k) { return US[k] || CA[k] || m; });   // a family-tree place that is only "OH"
  }
  // one name: in each comma part, keep what comes before " / "
  function one(s) {
    return s.split(/\s*,\s*/).map(function (p) {
      var alt = p.split(/\s+\/\s+/), keep = alt[0], held = alt.slice(1).join(' ').match(/\u0000/g);
      return held ? keep + ' ' + held.join(' ') : keep;              // a bracket after the last name stays with the first
    }).join(', ');
  }
  function oneIn(s) { return s.replace(/\(([^()]*)\)/g, function (m, x) { return '(' + one(x) + ')'; }); }

  // a family-tree export's "A, OH, USA/B Co., OH": the first name only; a U.S. place ends at its state, not ", USA"
  function plain(s) {
    var b = s.indexOf('(') < 0 ? s : s.slice(0, s.indexOf('('));
    if (/[^\s\d\/]\/[^\s\d\/]/.test(b)) s = s.split('/')[0];
    return s.replace(/,\s*(?:USA|U\.S\.A\.|United States(?: of America)?)\s*$/, function (m) {
      return STATES.some(function (st) { return new RegExp('\\b' + st + '\\b').test(s); }) ? '' : m;
    });
  }

  function full(label) {
    if (!label) return label || '';
    var s = plain(spell(label));
    var outer = s.replace(/\([^()]*\)/g, '\u0000');                  // slashes outside brackets, then inside
    var parts = s.match(/\([^()]*\)/g) || [];
    s = one(outer).replace(/\u0000/g, function () { return parts.shift() || ''; });
    s = oneIn(s);
    // a bracket that names the U.S. area ("(Ramsey County, North Dakota)") reads as the rest of the place, after commas;
    // any other bracket (today's name, a nearby town) stays beside it
    var m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(s);
    if (m) {
      var area = m[2].split(/\s*,\s*/), last = area[area.length - 1];
      if (STATES.indexOf(last) >= 0) {
        var have = m[1].split(/\s*,\s*/);
        s = have.concat(area.filter(function (a) {              // skip a part the place already names ("Buena Vista")
          if (a === last) return have.indexOf(a) < 0;            // the state is always shown ("New York City, New York")
          return !have.some(function (h) { return h.toLowerCase().indexOf(a.toLowerCase()) >= 0; });
        })).join(', ');
      }
    }
    return s.replace(/\s{2,}/g, ' ').replace(/\s+,/g, ',').trim();
  }

  function short(label, hint) {
    if (!label) return label || '';
    var s = plain(spell(label));
    var inside = (s.match(/\(([^()]*)\)/g) || []).map(function (x) { return x.slice(1, -1); });
    var bare = s.replace(/\s*\([^()]*\)/g, '').replace(/\s{2,}/g, ' ').trim().replace(/^,|,$/g, '').trim();
    var segs = one(bare).split(/\s*,\s*/).filter(Boolean);
    if (!segs.length) return full(label);
    // the state is the last comma part that is a state ("Delaware County, Iowa" is Iowa, "Wyoming, Hamilton, Ohio" is Ohio),
    // else the last part of the last bracket ("Doyon (Ramsey County, North Dakota)")
    var state = '', isSt = function (p) { return STATES.indexOf(p) >= 0; };
    for (var i = segs.length - 1; i > 0 && !state; i--) if (isSt(segs[i])) state = segs[i];
    if (!state && inside.length) { var lp = one(inside[inside.length - 1]).split(/\s*,\s*/).pop(); if (isSt(lp)) state = lp; }
    if (state && !/\b(?:Germany|England|Ireland|Norway|Sweden|Prussia|Russia)\b/.test(bare)) {
      // U.S.: the place, then its state; a county or township part in between is left out (as the Calendar does)
      var keep = segs.filter(function (p, k) { return k === 0 || (!/\b(?:County|Township|Parish)$/.test(p) && STATES.indexOf(p) < 0); });
      if (!keep.length) keep = [segs[0]];
      return keep.concat(keep[0] === state ? [] : [state]).join(', ');
    }
    // elsewhere: the place and its region or country as written; a lone name borrows the area from its brackets
    if (segs.length === 1) {
      var last = inside.length ? one(inside[inside.length - 1]).split(/\s*,\s*/) : [];
      var area = last.length > 1 ? last.pop() : '';                  // "(Selje, Vestland)" gives Vestland; "(Waconia)" gives nothing
      var ctry = hint && segs[0].indexOf(hint) < 0 ? hint : '';
      if (area && area !== segs[0] && !/^\d/.test(area)) segs.push(area);
      else if (ctry) segs.push(ctry);
    } else if (hint && COUNTRIES.indexOf(segs[segs.length - 1]) < 0 && segs.join(' ').indexOf(hint) < 0) {
      segs.push(hint);
    }
    var end = segs[segs.length - 1];
    if (REGION[end] && segs.join(' ').indexOf(REGION[end]) < 0) segs.push(REGION[end]);
    return segs.join(', ');
  }
  // The archive's shared Discoveries data (discoveries-data.js), tidied once where a page loads it: crossings,
  // moves and story places all read the same way on Discoveries, Across the ocean, the journey maps and Graveyards.
  function tidy(list, keys, form) {
    (list || []).forEach(function (o) { keys.forEach(function (k) { if (o && typeof o[k] === 'string') o[k] = (form || short)(o[k]); }); });
  }
  function tidyData() {
    tidy(window.DISCOVERY_CROSSINGS, ['from', 'to']);
    tidy(window.DISCOVERY_MOVES, [3, 4]);
    tidy(window.DISCOVERY_STORIES, ['pl']);
  }
  // Place words inside a sentence (a person's notes): only the forms that cannot mean anything else are spelled out:
  // "Bartlett Twp." → Bartlett Township, "Ramsey Co." → Ramsey County, ", ND" and "N.D." → North Dakota. A business
  // ("American Gear & Mfg. Co."), an address ("RFD 2 Manawa") and source lines are left alone.
  var FIRM = /^(?:Mfg\.?|Bros\.?|Manufacturing|Lumber|Mining|Railroad|Railway|Insurance|Publishing|Trust|Oil|Gas|Telephone|Electric|Motor|Steel|Coal|Land|Mercantile|Milling|Hardware|The|A|An|This|That|Same|Said|&)$/;
  var PROSE_OLD = OLD.filter(function (r) { return !/Pa|Va|Wash|Man|Ore|Ia/.test(r[0].source); });
  function prose(t) {
    if (!t) return t || '';
    t = String(t);
    PROSE_OLD.forEach(function (r) { t = t.replace(r[0], r[1]); });
    return t
      .replace(/\b([A-Z][\w'’-]+) Twps?\b\.?/g, '$1 Township')
      .replace(/(\S+) Co\.(?=[\s,;:)]|$)/g, function (m, w) { return FIRM.test(w) || !/^[A-Z]/.test(w) ? m : w + ' County'; })
      .replace(/(,\s*)([A-Z]{2})(?=[\s,;:.()]|$)/g, function (m, c, k) { return US[k] || CA[k] ? c + (US[k] || CA[k]) : m; });
  }
  window.FFPlace = { short: short, full: full, spell: spell, prose: prose, tidy: tidy, tidyData: tidyData };
})();
