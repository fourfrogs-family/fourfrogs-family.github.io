/* Four Frogs Family: language and region preferences (homepage).
   Founder directive, 8 Dec 2026: independent language and country choices, native names,
   no flag-only or colour-only meaning, remembered but easy to change, honest about
   what is translated and where we operate.
   - Nothing is guessed: no geolocation, no reading the browser language. Defaults are
     English (the only language the site has) and "not chosen".
   - Choices are kept in this browser's local storage only; nothing is sent anywhere.
   - The page's own language never changes: no translations exist yet. */
(function () {
  var host = document.getElementById('ff-locale');
  if (!host) return;
  var KEY = 'ff.prefs';

  // Autonym first, English name second. Sorted by English name.
  // Native names follow CLDR autonyms; Research Desk verifies before release.
  var LANGS = [
    ['am', 'አማርኛ', 'Amharic'], ['ar', 'العربية', 'Arabic', 'rtl'], ['bn', 'বাংলা', 'Bengali'],
    ['yue', '粵語', 'Cantonese'], ['chr', 'ᏣᎳᎩ', 'Cherokee'], ['zh-Hans', '简体中文', 'Chinese, Simplified'], ['zh-Hant', '繁體中文', 'Chinese, Traditional'],
    ['cs', 'Čeština', 'Czech'], ['da', 'Dansk', 'Danish'], ['nl', 'Nederlands', 'Dutch'],
    ['en', 'English', 'English'], ['fil', 'Filipino', 'Filipino'], ['fi', 'Suomi', 'Finnish'],
    ['fr', 'Français', 'French'], ['de', 'Deutsch', 'German'], ['el', 'Ελληνικά', 'Greek'],
    ['gu', 'ગુજરાતી', 'Gujarati'], ['ht', 'Kreyòl ayisyen', 'Haitian Creole'], ['haw', 'ʻŌlelo Hawaiʻi', 'Hawaiian'], ['he', 'עברית', 'Hebrew', 'rtl'], ['hi', 'हिन्दी', 'Hindi'], ['hmn', 'Hmoob', 'Hmong'],
    ['id', 'Bahasa Indonesia', 'Indonesian'], ['ga', 'Gaeilge', 'Irish'], ['it', 'Italiano', 'Italian'],
    ['ja', '日本語', 'Japanese'], ['ko', '한국어', 'Korean'], ['mi', 'Te reo Māori', 'Māori'], ['nv', 'Diné bizaad', 'Navajo'], ['nb', 'Norsk bokmål', 'Norwegian Bokmål'],
    ['fa', 'فارسی', 'Persian', 'rtl'], ['pl', 'Polski', 'Polish'], ['pt', 'Português', 'Portuguese'],
    ['pa', 'ਪੰਜਾਬੀ', 'Punjabi (Gurmukhi)'], ['pa-Arab', 'پنجابی', 'Punjabi (Shahmukhi)', 'rtl'], ['ru', 'Русский', 'Russian'], ['gd', 'Gàidhlig', 'Scottish Gaelic'], ['so', 'Soomaali', 'Somali'], ['es', 'Español', 'Spanish'],
    ['sw', 'Kiswahili', 'Swahili'], ['sv', 'Svenska', 'Swedish'], ['ta', 'தமிழ்', 'Tamil'],
    ['tr', 'Türkçe', 'Turkish'], ['uk', 'Українська', 'Ukrainian'], ['ur', 'اردو', 'Urdu', 'rtl'],
    ['vi', 'Tiếng Việt', 'Vietnamese'], ['cy', 'Cymraeg', 'Welsh'], ['yi', 'ייִדיש', 'Yiddish', 'rtl'], ['yo', 'Èdè Yorùbá', 'Yoruba'],
    ['hy', 'Հայերեն', 'Armenian'], ['hr', 'Hrvatski', 'Croatian'], ['hu', 'Magyar', 'Hungarian'], ['km', 'ខ្មែរ', 'Khmer'], ['lo', 'ລາວ', 'Lao'],
    ['lt', 'Lietuvių', 'Lithuanian'], ['ro', 'Română', 'Romanian'], ['sr', 'Српски', 'Serbian'], ['sk', 'Slovenčina', 'Slovak'], ['th', 'ไทย', 'Thai']
  ].sort(function (a, b) { return a[2].localeCompare(b[2], 'en'); });
  var AVAILABLE = ['en'];   // languages the site's pages actually exist in

  // ISO 3166-1 codes (plus XK). English names below; the browser adds the name in the chosen language.
  var NAMES = {"AD":"Andorra","AE":"United Arab Emirates","AF":"Afghanistan","AG":"Antigua and Barbuda","AI":"Anguilla","AL":"Albania","AM":"Armenia","AO":"Angola","AQ":"Antarctica","AR":"Argentina","AS":"American Samoa","AT":"Austria","AU":"Australia","AW":"Aruba","AX":"Åland Islands","AZ":"Azerbaijan","BA":"Bosnia and Herzegovina","BB":"Barbados","BD":"Bangladesh","BE":"Belgium","BF":"Burkina Faso","BG":"Bulgaria","BH":"Bahrain","BI":"Burundi","BJ":"Benin","BL":"St. Barthélemy","BM":"Bermuda","BN":"Brunei","BO":"Bolivia","BQ":"Caribbean Netherlands","BR":"Brazil","BS":"Bahamas","BT":"Bhutan","BV":"Bouvet Island","BW":"Botswana","BY":"Belarus","BZ":"Belize","CA":"Canada","CC":"Cocos (Keeling) Islands","CD":"Congo (DRC)","CF":"Central African Republic","CG":"Congo (Republic)","CH":"Switzerland","CI":"Côte d’Ivoire","CK":"Cook Islands","CL":"Chile","CM":"Cameroon","CN":"China","CO":"Colombia","CR":"Costa Rica","CU":"Cuba","CV":"Cape Verde","CW":"Curaçao","CX":"Christmas Island","CY":"Cyprus","CZ":"Czechia","DE":"Germany","DJ":"Djibouti","DK":"Denmark","DM":"Dominica","DO":"Dominican Republic","DZ":"Algeria","EC":"Ecuador","EE":"Estonia","EG":"Egypt","EH":"Western Sahara","ER":"Eritrea","ES":"Spain","ET":"Ethiopia","FI":"Finland","FJ":"Fiji","FK":"Falkland Islands","FM":"Micronesia","FO":"Faroe Islands","FR":"France","GA":"Gabon","GB":"United Kingdom","GD":"Grenada","GE":"Georgia","GF":"French Guiana","GG":"Guernsey","GH":"Ghana","GI":"Gibraltar","GL":"Greenland","GM":"Gambia","GN":"Guinea","GP":"Guadeloupe","GQ":"Equatorial Guinea","GR":"Greece","GS":"South Georgia and South Sandwich Islands","GT":"Guatemala","GU":"Guam","GW":"Guinea-Bissau","GY":"Guyana","HK":"Hong Kong","HM":"Heard and McDonald Islands","HN":"Honduras","HR":"Croatia","HT":"Haiti","HU":"Hungary","ID":"Indonesia","IE":"Ireland","IL":"Israel","IM":"Isle of Man","IN":"India","IO":"British Indian Ocean Territory","IQ":"Iraq","IR":"Iran","IS":"Iceland","IT":"Italy","JE":"Jersey","JM":"Jamaica","JO":"Jordan","JP":"Japan","KE":"Kenya","KG":"Kyrgyzstan","KH":"Cambodia","KI":"Kiribati","KM":"Comoros","KN":"St. Kitts and Nevis","KP":"North Korea","KR":"South Korea","KW":"Kuwait","KY":"Cayman Islands","KZ":"Kazakhstan","LA":"Laos","LB":"Lebanon","LC":"St. Lucia","LI":"Liechtenstein","LK":"Sri Lanka","LR":"Liberia","LS":"Lesotho","LT":"Lithuania","LU":"Luxembourg","LV":"Latvia","LY":"Libya","MA":"Morocco","MC":"Monaco","MD":"Moldova","ME":"Montenegro","MF":"St. Martin","MG":"Madagascar","MH":"Marshall Islands","MK":"North Macedonia","ML":"Mali","MM":"Myanmar (Burma)","MN":"Mongolia","MO":"Macao","MP":"Northern Mariana Islands","MQ":"Martinique","MR":"Mauritania","MS":"Montserrat","MT":"Malta","MU":"Mauritius","MV":"Maldives","MW":"Malawi","MX":"Mexico","MY":"Malaysia","MZ":"Mozambique","NA":"Namibia","NC":"New Caledonia","NE":"Niger","NF":"Norfolk Island","NG":"Nigeria","NI":"Nicaragua","NL":"Netherlands","NO":"Norway","NP":"Nepal","NR":"Nauru","NU":"Niue","NZ":"New Zealand","OM":"Oman","PA":"Panama","PE":"Peru","PF":"French Polynesia","PG":"Papua New Guinea","PH":"Philippines","PK":"Pakistan","PL":"Poland","PM":"St. Pierre and Miquelon","PN":"Pitcairn Islands","PR":"Puerto Rico","PS":"Palestine","PT":"Portugal","PW":"Palau","PY":"Paraguay","QA":"Qatar","RE":"Réunion","RO":"Romania","RS":"Serbia","RU":"Russia","RW":"Rwanda","SA":"Saudi Arabia","SB":"Solomon Islands","SC":"Seychelles","SD":"Sudan","SE":"Sweden","SG":"Singapore","SH":"St. Helena","SI":"Slovenia","SJ":"Svalbard and Jan Mayen","SK":"Slovakia","SL":"Sierra Leone","SM":"San Marino","SN":"Senegal","SO":"Somalia","SR":"Suriname","SS":"South Sudan","ST":"São Tomé and Príncipe","SV":"El Salvador","SX":"Sint Maarten","SY":"Syria","SZ":"Eswatini","TC":"Turks and Caicos Islands","TD":"Chad","TF":"French Southern Territories","TG":"Togo","TH":"Thailand","TJ":"Tajikistan","TK":"Tokelau","TL":"Timor-Leste","TM":"Turkmenistan","TN":"Tunisia","TO":"Tonga","TR":"Türkiye","TT":"Trinidad and Tobago","TV":"Tuvalu","TW":"Taiwan","TZ":"Tanzania","UA":"Ukraine","UG":"Uganda","UM":"U.S. Outlying Islands","US":"United States","UY":"Uruguay","UZ":"Uzbekistan","VA":"Vatican City","VC":"St. Vincent and Grenadines","VE":"Venezuela","VG":"British Virgin Islands","VI":"U.S. Virgin Islands","VN":"Vietnam","VU":"Vanuatu","WF":"Wallis and Futuna","WS":"Samoa","XK":"Kosovo","YE":"Yemen","YT":"Mayotte","ZA":"South Africa","ZM":"Zambia","ZW":"Zimbabwe"};

  var FSI = '⁨', PDI = '⁩';   // keep right-to-left names from reordering the line
  function lang(code) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === code) return LANGS[i]; return LANGS.filter(function (x) { return x[0] === 'en'; })[0]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function load() { try { var p = JSON.parse(localStorage.getItem(KEY) || '{}'); return { lang: lang(p.lang)[0], region: NAMES[p.region] ? p.region : '' }; } catch (e) { return { lang: 'en', region: '' }; } }
  function save(p) { try { if (p.lang === 'en' && !p.region) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} }
  function localName(code, inLang) {   // the country's name in the chosen language, if the browser knows it
    if (inLang === 'en' || !window.Intl || !Intl.DisplayNames) return '';
    try { var n = new Intl.DisplayNames([inLang], { type: 'region', style: 'short', fallback: 'none' }).of(code); return n && n !== NAMES[code] && n !== code ? n : ''; } catch (e) { return ''; }
  }
  function regionLabel(code, inLang) { var l = localName(code, inLang); return l ? FSI + l + PDI + ' (' + NAMES[code] + ')' : NAMES[code]; }

  var prefs = load();
  var GLOBE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

  var CSS =
    '.ffl{position:relative;font:400 16px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;color:#f1e7cf}' +
    '.ffl *{box-sizing:border-box}' +
    '.ffl-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:min(100%,320px);padding:0 14px;border:1px solid #f1e7cf;border-radius:999px;background:#351f38;color:#f1e7cf;font:600 15px/1.2 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ffl-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '.ffl-btn .ffl-sum{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.ffl-btn:hover{background:#4a2f4e}' +
    '.ffl-btn:focus-visible,.ffl-panel :focus-visible{outline:3px solid #cad942;outline-offset:2px}' +
    '.ffl-panel{position:absolute;right:0;top:calc(100% + 8px);z-index:20;width:min(380px,calc(100vw - 24px));padding:16px;border:1px solid #6b4f6f;border-radius:14px;background:#2a1a2c;box-shadow:0 12px 32px rgba(0,0,0,.45)}' +
    '.ffl-panel[hidden]{display:none}' +
    '.ffl-panel h2{margin:0 0 10px;font:700 18px/1.3 Inter,system-ui,sans-serif;color:#f1e7cf}' +
    '.ffl-f{margin:0 0 12px}' +
    '.ffl-f label{display:block;margin:0 0 4px;font-weight:600;font-size:15px}' +
    '.ffl-f select{width:100%;min-height:44px;padding:0 10px;border:1px solid #f1e7cf;border-radius:8px;background:#351f38;color:#f1e7cf;font:400 16px/1.3 Inter,system-ui,sans-serif}' +
    '.ffl-note{margin:6px 0 0;font-size:14px;line-height:1.45;color:#e6dac0}' +
    '.ffl-note b{color:#f1e7cf}' +
    '.ffl-k{display:inline-block;margin-right:6px;padding:1px 7px;border-radius:6px;background:#4a2f4e;font:700 12px/1.6 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#f1e7cf}' +
    '.ffl-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;padding-top:12px;border-top:1px solid #4a2f4e}' +
    '.ffl-foot p{margin:0;flex:1 1 180px;font-size:13px;color:#e6dac0}' +
    '.ffl-act{display:flex;gap:8px}' +
    '.ffl-act button{min-height:44px;padding:0 14px;border-radius:999px;font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ffl-clear{border:1px solid #f1e7cf;background:transparent;color:#f1e7cf}' +
    '.ffl-done{border:2px solid #cad942;background:#cad942;color:#2a1a2c}' +
    '[dir=rtl] .ffl-panel{right:auto;left:0}';

  host.className = 'ffl';
  host.innerHTML =
    '<button type="button" class="ffl-btn" aria-expanded="false" aria-controls="ffl-panel">' + GLOBE + '<span class="ffl-sr">Language and region: </span><span class="ffl-sum"></span></button>' +
    '<div class="ffl-panel" id="ffl-panel" role="group" aria-labelledby="ffl-h" hidden>' +
      '<h2 id="ffl-h">Language and region</h2>' +
      '<div class="ffl-f"><label for="ffl-lang">Language you prefer</label><select id="ffl-lang"></select>' +
        '<p class="ffl-note" id="ffl-lang-note" aria-live="polite"></p></div>' +
      '<div class="ffl-f"><label for="ffl-region">Country or region where you live</label><select id="ffl-region"></select>' +
        '<p class="ffl-note" id="ffl-region-note" aria-live="polite"></p></div>' +
      '<div class="ffl-foot"><p>Saved only in this browser on this device. Nothing is sent to us.</p>' +
        '<div class="ffl-act"><button type="button" class="ffl-clear">Forget</button><button type="button" class="ffl-done">Done</button></div></div>' +
    '</div>';
  var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);

  var btn = host.querySelector('.ffl-btn'), panel = host.querySelector('.ffl-panel');
  var selL = host.querySelector('#ffl-lang'), selR = host.querySelector('#ffl-region');
  var noteL = host.querySelector('#ffl-lang-note'), noteR = host.querySelector('#ffl-region-note');

  selL.innerHTML = LANGS.map(function (l) {
    var text = l[1] === l[2] ? l[1] : (l[3] ? FSI + l[1] + PDI : l[1]) + ' — ' + l[2];
    return '<option value="' + l[0] + '" lang="' + l[0] + '">' + esc(text) + '</option>';
  }).join('');

  function fillRegions() {
    var codes = Object.keys(NAMES).sort(function (a, b) { return NAMES[a].localeCompare(NAMES[b], 'en'); });
    selR.innerHTML = '<option value="">Not chosen</option>' + codes.map(function (c) {
      return '<option value="' + c + '"' + (localName(c, prefs.lang) ? ' lang="' + prefs.lang + '"' : '') + '>' + esc(regionLabel(c, prefs.lang)) + '</option>';
    }).join('');
    selR.value = prefs.region;
  }

  function render() {
    var l = lang(prefs.lang);
    selL.value = l[0];
    var avail = AVAILABLE.indexOf(l[0]) >= 0;
    noteL.innerHTML = '<span class="ffl-k">Pages</span>' + (avail
      ? 'Our pages are in English. No translations are ready yet.'
      : 'No pages are in <b lang="' + l[0] + '">' + esc(l[3] ? FSI + l[1] + PDI : l[1]) + '</b> yet, so they stay in English. We’ll keep your choice.');
    noteR.innerHTML = '<span class="ffl-k">Service</span>' + (prefs.region
      ? 'We haven’t opened in any country yet. That includes your choice, ' + esc(NAMES[prefs.region]) + '. You can join the waitlist from anywhere.'
      : 'We haven’t opened in any country yet. You can join the waitlist from anywhere.');
    var sum = l[3] ? FSI + l[1] + PDI : l[1];
    host.querySelector('.ffl-sum').innerHTML = '<span lang="' + l[0] + '">' + esc(sum) + '</span>' + (prefs.region ? ' · <span lang="en">' + esc(NAMES[prefs.region]) + '</span>' : '');
  }

  function open() { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); selL.focus(); document.addEventListener('keydown', onKey, true); document.addEventListener('pointerdown', onOut, true); }
  function close(back) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onOut, true); if (back) btn.focus(); }
  function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); close(true); } }
  function onOut(e) { if (!host.contains(e.target)) close(false); }

  btn.addEventListener('click', function () { panel.hidden ? open() : close(true); });
  host.querySelector('.ffl-done').addEventListener('click', function () { close(true); });
  host.querySelector('.ffl-clear').addEventListener('click', function () { prefs = { lang: 'en', region: '' }; save(prefs); fillRegions(); render(); selL.focus(); });
  selL.addEventListener('change', function () { prefs.lang = selL.value; save(prefs); fillRegions(); render(); });
  selR.addEventListener('change', function () { prefs.region = selR.value; save(prefs); render(); });

  fillRegions(); render();
})();
