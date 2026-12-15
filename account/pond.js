// Frog Pond: what the family sent, for the archive's keepers (First Family Contributions, 15 Dec 2026; brief §3,
// API contract v1 §2–4). Lives inside Account & Archives: "New from family" and "Family who can add" under each archive
// the person keeps. Every read is the keeper's own RLS read (owner/editor at 2-step); every change is one pond_* RPC,
// which the database logs. Nothing here publishes anything, deletes anything or overwrites what the family sent:
// the contributor's words stay as sent, and the keeper's wording is kept beside them.
window.FFPond = (() => {
  let X = null; // { sb, esc, fmt, view, aal2, rerender }
  const C = {}; // archive id -> loaded data
  const urls = new Map(); // file id -> { url, at }
  const KIND = { photograph: ['📷', 'Photograph'], document: ['📄', 'Document'], recipe: ['📝', 'Recipe'], treasure: ['🏺', 'Family treasure'], memory: ['💬', 'Memory'], collection: ['🧺', 'Collection'], other: ['✳️', 'Something else'] };
  const ROLE = { front: 'Front', back: 'Back', angle: 'Another side', page: 'Page', related: 'Goes with it', whole_collection: 'Everything together', other: 'Other' };
  const STATUS = { awaiting_review: ['att', 'New'], accepted: ['ok', 'Accepted'], needs_clarification: ['hi', 'Question asked'], deferred: ['unk', 'Later'], declined: ['off', 'Declined (kept)'] };
  const REL = { same_file: 'The same file', separate_copy: 'A separate copy of the same thing', version_of: 'Another version of it', annotated_copy: 'A copy with changes written on it', supports_same_story: 'Goes with the same story', pictures_person: 'Shows this person', unidentified_person: 'Someone in it isn’t known', conflicting_information: 'Disagrees with what we have (Family Mystery)', question: 'An open question' };
  const ACT = { start: 'Started sending', submit: 'Sent', submitted: 'Sent', accept: 'Accepted', needs_clarification: 'Question asked', defer: 'Saved for later', decline: 'Declined (kept)', reopen: 'Undone', edit: 'Keeper wording changed', set_file: 'Picture moved', new_item: 'Piece pointed out', link: 'Connected', decide_link: 'Match decided', mark_seen: 'Opened by keeper', view: 'Original viewed' };
  const SK = { mystery_answer: 'An answer to a Family Mystery', add_date: 'A date to add', add_relative: 'A relative to add', photo_tag: 'Someone tagged in a photo', memory: 'A memory',
    date: 'A date to add', relative: 'A relative to add', tag: 'Someone tagged in a photo', correction: 'A correction' };
  // what a suggestion says, in plain words (the sender's own words; never shown to anyone else)
  const SL = { question: 'Question', note: 'What they wrote', what: 'What looks wrong', how: 'How they know', who: 'They are', name: 'Name they gave', contact: 'How to reach them',
    date: 'Date', place: 'Place', person: 'Person', relation: 'Relation' };
  const SKIP = { mystery_id: 1, title: 1, form: 1, page: 1, text: 1, v: 1, people: 1, anchor: 1, changes: 1 };
  // add_relative v1 (keeper slices 0035): the proposed chain, in the sender's words, kept together
  const AGE = { adult: 'adult', minor: 'under 18', unknown: 'age not known' }, LIV = { living: 'living', deceased: 'has died', unknown: 'not sure if living' };
  // add_relative v2 (Wheel Edit mode 0036): also parents, siblings, partners, other relatives and changes to the person
  const RELW = { parent: 'parent', sibling: 'brother or sister', partner: 'partner', other: 'relative' };
  const OTHER = { cousin: 'cousin', aunt_or_uncle: 'aunt or uncle', niece_or_nephew: 'niece or nephew', in_law: 'in-law', grandparent: 'grandparent', other: 'relative' };
  const FACT = { name: 'Name', other_name: 'Also known as', birth: 'Born', death: 'Died', residence: 'Lived in', occupation: 'Work', detail: 'Something to add', source: 'Where it is from' };
  function relChain(x) {
    const g = x.suggestion || {}, ps = Array.isArray(g.people) ? g.people : [], cs = Array.isArray(g.changes) ? g.changes : [];
    if (!ps.length && !cs.length) return '';
    const an = (g.anchor && g.anchor.label) || 'the person they started from';
    const par = q => q.parent === 'anchor' ? an : q.parent ? ((ps.find(y => y.ref === q.parent) || {}).name || 'one of ' + an + '’s children') : null;
    const how = q => { const r = q.relation || 'child';
      if (r === 'child' || r === 'grandchild') return par(q) ? 'child of ' + e(par(q)) : 'grandchild of ' + e(an) + ', parent not known';
      if (r === 'other') return e(OTHER[q.label] || 'relative') + ' of ' + e(an);
      if (r === 'sibling') return 'brother or sister of ' + e(an) + (q.via === 'all' ? ', same parents' : ', parents not known');
      return e(RELW[r] || r) + ' of ' + e(an); };
    return `${cs.length ? `<p class="mut">Changes for ${e(an)}:</p><ul class="chain">${cs.map(c => `<li><b>${e(FACT[c.kind] || c.kind)}</b>: ${e([c.value, c.date, c.place].filter(Boolean).join(', '))}${c.note ? ` <span class="mut">(${e(c.note)})</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${ps.length ? `<ol class="chain">${ps.map(q => `<li><b>${e(q.name || 'No name')}</b> <span class="mut">${how(q)} · ${e(AGE[q.age] || '')}, ${e(LIV[q.living] || '')} · ${q.audience === 'family' ? 'family can see' : 'keepers only'}</span>${q.note ? ` <span class="mut">(${e(q.note)})</span>` : ''}</li>`).join('')}</ol>` : ''}
      ${g.source ? `<p class="mut">How they know: “${e(g.source)}”</p>` : ''}
      ${x.status === 'accepted' ? `<div class="row"><button type="button" data-wheelopen="${e(x.id)}">Add to Wheel…</button></div><div class="wheelbox" id="wb-${e(x.id)}" hidden></div>`
        : `<p class="mut">Accept it first. Then “Add to Wheel” lets you choose, piece by piece, what is added.</p>`}`;
  }
  function sugRows(g) {
    const out = [], add = (k, v) => { if (v != null && v !== '' && !(Array.isArray(v) && !v.length)) out.push(`<dt>${e(k)}</dt><dd>${e(Array.isArray(v) ? v.join(', ') : v)}</dd>`); };
    add('Question', g.question); if (g.about && g.about.t) add('About', g.about.t); add('What they wrote', g.note || g.text);
    Object.entries(g).forEach(([k, v]) => {
      if (SKIP[k] || k === 'about' || k === 'tags' || k === 'fields' || k === 'question' || k === 'note') return;
      if (v && typeof v === 'object' && !Array.isArray(v)) return;
      add(SL[k] || k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()), v);
    });
    Object.entries(g.fields || {}).forEach(([k, v]) => add(k, v));
    if (Array.isArray(g.tags) && g.tags.length) add('Names for people in the photo', g.tags.map(t => (t.name || '') + (t.unsure ? ' (not sure)' : '')));
    return out.slice(0, 16).join('');
  }
  const YN = { yes: 'Yes', no: 'No', not_sure: 'Not sure' };
  const e = s => X.esc(s);
  const pl = (n, a, b) => `${n} ${n === 1 ? a : (b || a + 's')}`;
  const ed = (art, k) => (art.editorial && art.editorial[k] != null && art.editorial[k] !== '') ? art.editorial[k] : art[k];
  let WHO = {};
  const nameOf = b => b.contributor_name || b.contributor?.name || (b.submitted_by && WHO[b.submitted_by]) || b._said || 'A relative';
  const behalf = b => b.on_behalf_name || null;
  const priv = (b, k) => b['privacy_' + k] || 'not_sure';
  const sent = b => b.submitted_at || b.created_at;

  async function load(a, force) {
    if (!force && C[a.id] && Date.now() - C[a.id].at < 20000) return C[a.id];
    const sb = X.sb;
    const { data: batches, error } = await sb.from('contribution_batch').select('*').eq('archive_id', a.id).neq('status', 'draft').order('created_at', { ascending: false }).limit(200);
    const ids = (batches || []).map(b => b.id);
    const q = (t, sel) => ids.length ? sb.from(t).select(sel || '*').in('batch_id', ids) : Promise.resolve({ data: [] });
    const [arts, files, events, links, who] = await Promise.all([q('contribution_artifact'), q('contribution_file'), q('contribution_event'),
      sb.from('contribution_link').select('*').eq('archive_id', a.id), sb.from('archive_contributor').select('user_id, display_name').eq('archive_id', a.id)]);
    (who.data || []).forEach(c => { if (c.user_id && c.display_name) WHO[c.user_id] = c.display_name; });
    (batches || []).forEach(b => { const g = (arts.data || []).find(x => x.batch_id === b.id && x.suggestion && x.suggestion.name); if (g) b._said = String(g.suggestion.name).slice(0, 80); });
    C[a.id] = { at: Date.now(), error, batches: batches || [], arts: arts.data || [], files: files.data || [], events: events.data || [], links: links.data || [] };
    return C[a.id];
  }
  async function newCount(a) {
    if (!X.aal2()) return 0;
    const { count } = await X.sb.from('contribution_batch').select('id', { count: 'exact', head: true }).eq('archive_id', a.id).eq('status', 'submitted').is('keeper_seen_at', null);
    return count || 0;
  }
  async function viewUrl(fid, download) {
    const c = urls.get(fid); if (!download && c && Date.now() - c.at < 240000) return c.url;
    const r = await FFF.fn('contribute', { op: 'view', file_id: fid, download: !!download });
    if (!r.ok || !/^https:\/\//.test(r.data.url || '')) return '';
    if (!download) urls.set(fid, { url: r.data.url, at: Date.now() }); return r.data.url;
  }
  const ROLE_ORDER = { whole_collection: 0, front: 1, back: 2, angle: 3, page: 4, related: 5 };
  // front, back, other sides, pages in page order, then the rest; ties by the order they were added
  const filesOf = (d, art) => d.files.filter(f => f.artifact_id === art.id).sort((x, y) => ((ROLE_ORDER[x.part_role] ?? 9) - (ROLE_ORDER[y.part_role] ?? 9))
    || ((x.page_no || 0) - (y.page_no || 0)) || String(x.created_at || x.stored_at || '').localeCompare(String(y.created_at || y.stored_at || '')) || String(x.client_file_id || '').localeCompare(String(y.client_file_id || '')));
  const roleTxt = f => f.part_role === 'page' && f.page_no ? 'Page ' + f.page_no : (ROLE[f.part_role] || 'Picture');
  const showable = f => /^image\/(jpeg|png|webp|gif)$/.test(f.mime || '');
  const chip = s => { const v = STATUS[s] || ['unk', s || 'New']; return `<span class="s ${v[0]}">${e(v[1])}</span>`; };
  const need2 = () => `<section class="box"><p>To see what the family sent, sign in with 2-step. <a href="#profile">Turn on 2-step sign-in</a>, then sign out and in again.</p></section>`;
  const failed = d => d.error ? `<p class="err" role="alert">Couldn’t load what the family sent. Reload the page to try again.</p>` : '';

  // ---------- list: one line per batch (one update per batch, never one per file) ----------
  async function list(a) {
    if (!X.aal2()) { X.view('New from family', need2()); return; }
    X.view('New from family', '<p class="mut" role="status">Loading…</p>');
    const d = await load(a, true);
    const row = b => {
      const as = d.arts.filter(x => x.batch_id === b.id), fs = d.files.filter(f => f.batch_id === b.id && f.status === 'stored');
      const open = as.filter(x => x.status === 'awaiting_review' || x.status === 'needs_clarification').length;
      const sug = d.links.filter(l => l.state === 'suggested' && as.some(x => x.id === l.from_artifact_id || x.id === l.to_artifact_id)).length;
      const isNew = !b.keeper_seen_at;
      return `<li><a class="it" href="#a/${e(a.code)}/pond/${e(b.id)}"><b>${isNew ? '<span class="dot" aria-hidden="true"></span>' : ''}${e(nameOf(b))}${behalf(b) ? ` <span class="mut">for ${e(behalf(b))}</span>` : ''}</b>
        <span class="mut">${e(X.fmt(sent(b)))} · ${pl(as.length, 'thing')}, ${pl(fs.length, 'picture')}${sug ? ` · ${pl(sug, 'possible match', 'possible matches')}` : ''}${priv(b, 'living') !== 'no' || priv(b, 'children') !== 'no' ? ' · private' : ''}</span>
        ${isNew ? '<span class="s att">New</span>' : open ? `<span class="s hi">${open} to look at</span>` : '<span class="s ok">Looked at</span>'}</a></li>`;
    };
    X.view('New from family', `${failed(d)}<section class="box">${d.batches.length ? `<ul class="lst pondl">${d.batches.map(row).join('')}</ul>` : '<p class="mut">Nothing yet. When someone in the family adds something, it appears here.</p>'}</section>
      <p class="mut">Nothing here is shown to anyone until you add it to the archive.</p>
      <p class="back"><a href="#a/${e(a.code)}/family">Family who can add →</a></p>`);
  }

  // ---------- one batch ----------
  async function batch(a, id) {
    if (!X.aal2()) { X.view('New from family', need2()); return; }
    const d = await load(a); const b = d.batches.find(x => x.id === id);
    if (!b) { X.view('Not found', '<section class="box"><p>That isn’t here. It may belong to another archive.</p></section>', [`a/${a.code}/pond`, 'New from family']); return; }
    if (!b.keeper_seen_at) { X.sb.rpc('pond_mark_seen', { p_batch: b.id }).then(() => { b.keeper_seen_at = new Date().toISOString(); X.rerender && X.rerender(true); }); }
    const arts = d.arts.filter(x => x.batch_id === b.id && !x.parent_artifact_id), kids = p => d.arts.filter(x => x.parent_artifact_id === p.id);
    const evs = d.events.filter(x => x.batch_id === b.id).sort((x, y) => String(x.at).localeCompare(String(y.at)));
    const loose = d.files.filter(f => f.batch_id === b.id && !f.artifact_id && f.status === 'stored');
    X.view(`From ${nameOf(b)}`, `<p class="mut">${e(X.fmt(sent(b)))}${b.receipt_code ? ' · receipt ' + e(b.receipt_code) : ''}${behalf(b) ? ` · added for <b>${e(behalf(b))}</b>${b.on_behalf_how ? ' (' + e(b.on_behalf_how.replace('_', ' ')) + ')' : ''}` : ''}</p>
      <p class="privl"><span class="s ${priv(b, 'living') === 'no' ? 'ok' : 'unk'}">Living people: ${e(YN[priv(b, 'living')] || 'Not sure')}</span> <span class="s ${priv(b, 'children') === 'no' ? 'ok' : 'unk'}">Children: ${e(YN[priv(b, 'children')] || 'Not sure')}</span></p>
      <div id="psay" role="status" class="mut"></div>
      ${arts.map((x, i) => artCard(a, d, b, x, i, arts) + kids(x).map((k, j) => artCard(a, d, b, k, j, arts, x)).join('')).join('')}
      ${loose.length ? `<section class="box"><h2>Pictures not in a thing yet</h2>${frames(d, loose, arts)}</section>` : ''}
      <details class="box hist"><summary>History (${evs.length})</summary><ul class="lst">${evs.map(v => `<li class="ev"><b>${e(ACT[v.action] || v.action)}</b> <span class="mut">${e(X.fmt(v.at))}${v.actor_kind === 'contributor' ? ' · ' + e(nameOf(b)) : v.actor_kind ? ' · keeper' : ''}${v.detail?.message ? ' · “' + e(v.detail.message) + '”' : ''}</span></li>`).join('')}</ul><p class="mut">What the family sent is kept exactly as sent. Changes you make are listed here and kept beside it.</p></details>`, [`a/${a.code}/pond`, 'New from family']);
    paint();
  }
  function frames(d, fs, arts, art) {
    return `<ul class="pfr">${fs.map(f => `<li>
      <span class="frame" data-view="${e(f.id)}">${showable(f) ? '' : `<span class="doc" aria-hidden="true">${f.mime === 'application/pdf' ? 'PDF' : '🖼️'}</span>`}<span class="fn">${showable(f) ? '' : e((f.original_name || '').slice(0, 28))}</span></span>
      <span class="cap">${e(roleTxt(f))}${f.repeat_of ? ' · <span class="s unk">sent twice</span>' : ''}</span>
      <button type="button" class="q sm" data-dl="${e(f.id)}">Open original</button>
      <label class="sr" for="mv-${e(f.id)}">Where this picture belongs</label>
      <select id="mv-${e(f.id)}" data-mv="${e(f.id)}"><option value="">Move or mark…</option>
        ${Object.entries(ROLE).map(([k, l]) => `<option value="role:${k}">Mark as ${e(l)}</option>`).join('')}
        ${arts.filter(x => !art || x.id !== art.id).map((x, i) => `<option value="art:${e(x.id)}">Move to ${e(ed(x, 'title') || (KIND[x.kind] || KIND.other)[1] + ' ' + (i + 1))}</option>`).join('')}
        <option value="own">Make it its own thing</option></select></li>`).join('')}</ul>`;
  }
  function artCard(a, d, b, x, i, arts, parent) {
    const k = KIND[ed(x, 'kind')] || KIND.other, fs = filesOf(d, x);
    const mine = l => l.from_artifact_id === x.id || l.to_artifact_id === x.id;
    const sugg = d.links.filter(l => mine(l) && l.state === 'suggested'), conf = d.links.filter(l => mine(l) && l.state === 'confirmed');
    const other = l => { const oa = d.arts.find(y => y.id === otherArt(l)), ob = oa && d.batches.find(y => y.id === oa.batch_id);
      return oa ? `“${e(ed(oa, 'title') || (KIND[oa.kind] || KIND.other)[1])}” from ${e(ob ? nameOf(ob) : 'the family')}` : l.to_person_id ? 'a person in the archive' : 'something already in the archive'; };
    const otherArt = l => l.from_artifact_id === x.id ? l.to_artifact_id : l.from_artifact_id;
    const otherFile = l => d.files.find(f => f.artifact_id === otherArt(l) && f.status === 'stored');
    const groups = ls => { const m = new Map(); ls.forEach(l => { const k = otherArt(l) || l.id; m.set(k, (m.get(k) || []).concat(l)); }); return [...m.values()]; };
    const T = [['title', 'Called'], ['date_text', 'When'], ['place_text', 'Where'], ['people_text', 'Who'], ['memory_text', 'Memory'], ['difference_note', 'How it’s different']];
    const decided = x.status && x.status !== 'awaiting_review';
    return `<section class="box part${parent ? ' kid' : ''}" id="art-${e(x.id)}" aria-labelledby="ah-${e(x.id)}">
      <h2 id="ah-${e(x.id)}"><span aria-hidden="true">${k[0]}</span> ${parent ? 'Piece: ' : ''}${e(ed(x, 'title') || k[1])} <span class="sp"></span>${chip(x.status)}</h2>
      ${fs.length ? frames(d, fs, arts, x) : ''}
      <dl class="kvl said">${T.filter(([f]) => x[f] || (x.editorial && x.editorial[f])).map(([f, l]) => `<dt>${l}</dt><dd>${x.editorial && x.editorial[f] != null && x.editorial[f] !== x[f] ? `${e(x.editorial[f])} <span class="mut">(your wording; sent as “${e(x[f] || '')}”)</span>` : e(x[f])}</dd>`).join('') || '<dt>Words</dt><dd class="mut">None sent. That’s fine.</dd>'}</dl>
      ${x.suggestion_kind === 'add_relative' && x.suggestion && (Array.isArray(x.suggestion.people) || Array.isArray(x.suggestion.changes)) ? `<div class="sugg"><p><b>${e(SK.add_relative)}</b></p>${relChain(x)}</div>`
        : x.suggestion_kind ? `<div class="sugg"><p><b>${e(SK[x.suggestion_kind] || 'A suggestion')}</b></p><dl class="kvl">${sugRows(x.suggestion || {})}</dl><p class="mut">Accepting it doesn’t change the archive by itself. Add it the usual way when you’re happy with it.</p></div>` : ''}
      <button type="button" class="pen" data-edit="${e(x.id)}" aria-label="Edit your wording for this thing">✎ <span>Edit</span></button>
      <div class="edbox" id="ed-${e(x.id)}" hidden>${T.map(([f, l]) => `<label for="e-${f}-${e(x.id)}">${l}</label>${f === 'memory_text' ? `<textarea id="e-${f}-${e(x.id)}" data-f="${f}">${e(ed(x, f) || '')}</textarea>` : `<input type="text" id="e-${f}-${e(x.id)}" data-f="${f}" value="${e(ed(x, f) || '')}">`}`).join('')}
        <div class="row"><button type="button" data-save="${e(x.id)}">Save wording</button><button type="button" class="q" data-cancel="${e(x.id)}">Cancel</button></div></div>
      ${groups(sugg).map(g => { const l = g[0], ids = g.map(y => y.id).join(','), of = otherFile(l); return `<div class="sug" id="lk-${e(l.id)}"><div class="sugrow">${of ? `<span class="frame sm" data-view="${e(of.id)}"></span>` : ''}<p><b>Possible match:</b> ${other(l)}. <span class="mut">${e(REL[l.relation] || l.relation)}?</span>${l.note ? ` <span class="mut">“${e(l.note)}”</span>` : ''}</p></div>
        <div class="row"><label class="sr" for="rel-${e(l.id)}">What is it?</label><select id="rel-${e(l.id)}">${['same_file', 'separate_copy', 'version_of', 'annotated_copy', 'supports_same_story'].map(r => `<option value="${r}"${r === l.relation ? ' selected' : ''}>${e(REL[r])}</option>`).join('')}</select>
        <label class="sr" for="ln-${e(l.id)}">Note about the difference</label><input type="text" id="ln-${e(l.id)}" placeholder="How they differ (optional)" maxlength="500">
        <button type="button" data-lk="${e(ids)}" data-first="${e(l.id)}" data-st="confirmed">Keep both, connected</button><button type="button" class="q" data-lk="${e(ids)}" data-first="${e(l.id)}" data-st="rejected">Not related</button></div>
        <p class="mut">Both are kept either way, each with who sent it.</p></div>`; }).join('')}
      ${conf.length ? `<p class="mut">Connected: ${conf.map(l => `${e(REL[l.relation] || l.relation)}, ${other(l)}${l.note ? ` (“${e(l.note)}”)` : ''}`).join('; ')}</p>` : ''}
      <div class="acts row" role="group" aria-label="Decide">
        <button type="button" data-act="accept" data-art="${e(x.id)}"${x.status === 'accepted' ? ' aria-pressed="true"' : ''}>Accept</button>
        <button type="button" class="q" data-ask="${e(x.id)}">Ask a question</button>
        <button type="button" class="q" data-act="defer" data-art="${e(x.id)}">Later</button>
        <button type="button" class="q" data-act="decline" data-art="${e(x.id)}">Decline</button>
        <button type="button" class="q" data-con="${e(x.id)}">Connect…</button>
        ${ed(x, 'kind') === 'collection' && !parent ? `<button type="button" class="q" data-piece="${e(x.id)}">Point out a piece</button>` : ''}
        ${decided ? `<button type="button" class="t" data-act="reopen" data-art="${e(x.id)}">Undo</button>` : ''}
      </div>
      <div class="askbox" id="ask-${e(x.id)}" hidden><label for="aq-${e(x.id)}">Your question for ${e(nameOf(b))}</label><textarea id="aq-${e(x.id)}" maxlength="2000"></textarea><div class="row"><button type="button" data-asksend="${e(x.id)}">Save question</button></div><p class="mut">Saved with this thing. Pass it on to them yourself for now; messages to the family come later.</p></div>
      <div class="conbox" id="con-${e(x.id)}" hidden><label for="cr-${e(x.id)}">How is it connected?</label><select id="cr-${e(x.id)}">${Object.entries(REL).filter(([r]) => r !== 'same_file').map(([r, l]) => `<option value="${r}">${e(l)}</option>`).join('')}</select>
        <label for="ct-${e(x.id)}">To</label><select id="ct-${e(x.id)}"><option value="">Nothing else (a note or question about this one)</option>${d.arts.filter(y => y.id !== x.id).slice(0, 300).map(y => { const yb = d.batches.find(z => z.id === y.batch_id); return `<option value="${e(y.id)}">${e(ed(y, 'title') || (KIND[y.kind] || KIND.other)[1])}, from ${e(yb ? nameOf(yb) : '')}</option>`; }).join('')}</select>
        <label for="cn-${e(x.id)}">Note</label><input type="text" id="cn-${e(x.id)}" maxlength="1000" placeholder="Grandma always doubled the cinnamon">
        <div class="row"><button type="button" data-consend="${e(x.id)}">Save connection</button></div></div>
    </section>`;
  }
  async function paint() {
    for (const el of document.querySelectorAll('[data-view]')) {
      const f = Object.values(C).flatMap(c => c.files).find(x => x.id === el.dataset.view); if (!f || !showable(f)) continue;
      const u = await viewUrl(f.id); if (!u || !el.isConnected) continue;
      const img = new Image(); img.alt = roleTxt(f) + (f.original_name ? ', ' + f.original_name : ''); img.src = u;
      img.onerror = () => { el.innerHTML = `<span class="doc" aria-hidden="true">🖼️</span><span class="fn">${e((f.original_name || '').slice(0, 28))}</span>`; };
      el.innerHTML = ''; el.appendChild(img);
    }
  }
  const sayP = t => { const s = document.getElementById('psay'); if (s) s.textContent = t; };
  async function rpc(name, args, ok) {
    const { error } = await X.sb.rpc(name, args);
    if (error) { sayP('That didn’t save. Please try again.'); return false; }
    if (ok) sayP(ok); return true;
  }
  const curArc = () => X.arc();
  async function again(focusSel) { const a = curArc(); const id = location.hash.split('/').pop(); await load(a, true); await batch(a, id); if (focusSel) { const el = document.querySelector(focusSel); el && el.focus(); } }

  document.addEventListener('click', async ev => {
    const t = ev.target.closest('button'); if (!t || !X || !document.querySelector('.part, .famp, .pondl')) return;
    const d = t.dataset;
    if (d.dl) { t.disabled = true; const u = await viewUrl(d.dl, true); t.disabled = false; if (u) { const l = document.createElement('a'); l.href = u; l.rel = 'noopener noreferrer'; l.target = '_blank'; l.click(); } else sayP('Couldn’t open the original. Please try again.'); }
    else if (d.act) { const A = { accept: 'Accepted. Nothing is shown to anyone yet.', defer: 'Saved for later.', decline: 'Declined. The pictures are kept, not deleted.', reopen: 'Undone.' };
      if (await rpc('pond_review', { p_artifact: d.art, p_action: d.act }, A[d.act])) await again(`#art-${CSS.escape(d.art)} [data-act="${d.act === 'reopen' ? 'accept' : d.act}"]`), sayP(A[d.act]); }
    else if (d.ask) { const bx = document.getElementById('ask-' + d.ask); bx.hidden = !bx.hidden; if (!bx.hidden) bx.querySelector('textarea').focus(); }
    else if (d.asksend) { const m = (document.getElementById('aq-' + d.asksend).value || '').trim(); if (!m) { sayP('Type your question first.'); return; }
      if (await rpc('pond_review', { p_artifact: d.asksend, p_action: 'needs_clarification', p_message: m })) { await again(`#art-${CSS.escape(d.asksend)} [data-ask]`); sayP('Question saved.'); } }
    else if (d.con) { const bx = document.getElementById('con-' + d.con); bx.hidden = !bx.hidden; if (!bx.hidden) bx.querySelector('select').focus(); }
    else if (d.consend) { const id = d.consend, rel = document.getElementById('cr-' + id).value, to = document.getElementById('ct-' + id).value || null, note = document.getElementById('cn-' + id).value.trim() || null;
      if (await rpc('pond_link', { p_from: id, p_relation: rel, p_to_artifact: to, p_note: note })) { await again(`#art-${CSS.escape(id)} [data-con]`); sayP('Connection saved.'); } }
    else if (d.lk) { const rel = document.getElementById('rel-' + d.first)?.value, note = document.getElementById('ln-' + d.first)?.value.trim() || null; let ok = true;
      for (const id of d.lk.split(',')) ok = (await rpc('pond_decide_link', { p_link: id, p_state: d.st, p_relation: rel, p_note: note })) && ok;
      if (ok) { await again(); sayP(d.st === 'confirmed' ? 'Kept both, connected.' : 'Marked not related. Both are kept.'); } }
    else if (d.edit) { const bx = document.getElementById('ed-' + d.edit); bx.hidden = !bx.hidden; if (!bx.hidden) bx.querySelector('input,textarea').focus(); }
    else if (d.cancel) { document.getElementById('ed-' + d.cancel).hidden = true; document.querySelector(`[data-edit="${CSS.escape(d.cancel)}"]`).focus(); }
    else if (d.save) { const bx = document.getElementById('ed-' + d.save), ed = {}; bx.querySelectorAll('[data-f]').forEach(i => { ed[i.dataset.f] = i.value.trim(); });
      if (await rpc('pond_edit', { p_artifact: d.save, p_editorial: ed })) { await again(`[data-edit="${CSS.escape(d.save)}"]`); sayP('Your wording is saved. What they sent is kept too.'); } }
    else if (d.piece) { const id = d.piece, bx = document.getElementById('art-' + id); let f = bx.querySelector('.piecebox');
      if (!f) { bx.querySelector('.acts').insertAdjacentHTML('afterend', `<div class="piecebox"><label for="pc-${e(id)}">What is the piece?</label><input type="text" id="pc-${e(id)}" maxlength="200" placeholder="Spoon from Niagara"><div class="row"><button type="button" data-piecesend="${e(id)}">Add the piece</button></div><p class="mut">The photo of everything stays as it is.</p></div>`); }
      document.getElementById('pc-' + id).focus(); }
    else if (d.wheelopen) { await wheelBox(d.wheelopen); }
    else if (d.wheelapply) { await wheelApply(d.wheelapply, t); }
    else if (d.piecesend) { const id = d.piecesend, v = document.getElementById('pc-' + id).value.trim(); if (!v) { sayP('Type what the piece is.'); return; }
      if (await rpc('pond_new_item', { p_parent: id, p_kind: 'treasure', p_title: v })) { await again(`#art-${CSS.escape(id)} [data-piece]`); sayP(`Piece added: ${v}.`); } }
  });
  document.addEventListener('change', async ev => {
    const s = ev.target.closest('select[data-mv]'); if (!s || !s.value) return;
    const v = s.value, fid = s.dataset.mv; let args = { p_file: fid };
    if (v.startsWith('role:')) args.p_part_role = v.slice(5); else if (v.startsWith('art:')) args.p_artifact = v.slice(4); else args.p_artifact = null;
    if (v.startsWith('role:')) { const f = Object.values(C).flatMap(c => c.files).find(x => x.id === fid); args.p_artifact = f ? f.artifact_id : null; }
    if (await rpc('pond_set_file', args)) { await again(`#mv-${CSS.escape(fid)}`); sayP('Picture moved.'); }
  });

  // ---------- "Add to Wheel": an explicit keeper step after review (keeper slices 0035) ----------
  // Per person: add as new, or it is someone already here (matches the keeper may see), or don't add. A person whose
  // proposed parent is not added is kept as a grandchild waiting for a parent, never attached elsewhere.
  const artOf = id => Object.values(C).flatMap(c => c.arts || []).find(y => y.id === id);
  async function wheelBox(id) {
    const x = artOf(id), bx = document.getElementById('wb-' + id); if (!x || !bx) return;
    bx.hidden = !bx.hidden; if (bx.hidden) return;
    const done = await X.sb.from('family_change').select('id, result, created_at').eq('archive_id', x.archive_id).eq('action', 'apply_suggestion').filter('request->>artifact', 'eq', id).limit(1);
    if (done.data && done.data.length) { bx.innerHTML = `<p class="saved" role="status" tabindex="-1">Already added to the Wheel on ${e(new Date(done.data[0].created_at).toLocaleDateString())}.</p>`; bx.firstChild.focus(); return; }
    const ps = x.suggestion.people || [], cs = x.suggestion.changes || [];
    const finds = await Promise.all(ps.map(q => X.sb.rpc('family_find', { p_archive: x.archive_id, p_name: q.name || '' })));
    bx.innerHTML = `<fieldset class="wb"><legend>What should be added?</legend>${ps.map((q, i) => { const m = (finds[i].data || []);
      return `<div class="f"><label for="wb-${e(id)}-${e(q.ref)}">${e(q.name || 'No name')}</label><select id="wb-${e(id)}-${e(q.ref)}" data-ref="${e(q.ref)}">
        <option value="create">Add as a new person</option>${m.map(p => `<option value="link:${e(p.id)}">Same person as ${e(p.name)}${p.parents && p.parents.length ? ', child of ' + e(p.parents.join(' and ')) : ''}</option>`).join('')}
        <option value="skip">Don’t add</option></select></div>`; }).join('')}
      ${cs.length ? `<label class="f chk"><input type="checkbox" id="wbc-${e(id)}"> Apply the ${cs.length === 1 ? 'change' : cs.length + ' changes'} to ${e((x.suggestion.anchor || {}).label || 'this person')} (earlier versions are kept)</label>` : ''}
      <p class="mut">Nothing is joined together unless you pick it. If you don’t add someone’s parent, their child waits as a grandchild with the parent not named.</p>
      <div class="row"><button type="button" data-wheelapply="${e(id)}">Add to Wheel</button></div><p role="status" id="wbs-${e(id)}"></p></fieldset>`;
    (bx.querySelector('select, input') || bx).focus();
  }
  async function wheelApply(id, btn) {
    const x = artOf(id), bx = document.getElementById('wb-' + id), st = document.getElementById('wbs-' + id); if (!x || !bx) return;
    const plan = {}; bx.querySelectorAll('select[data-ref]').forEach(s => { const v = s.value; plan[s.dataset.ref] = v.startsWith('link:') ? { action: 'link', person_id: v.slice(5) } : { action: v }; });
    const cb = document.getElementById('wbc-' + id); if (cb) plan.changes = cb.checked ? 'apply' : 'skip';
    const op = bx.dataset.op || (bx.dataset.op = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)));
    btn.disabled = true; st.textContent = 'Adding…';
    const { data, error } = await X.sb.rpc('family_apply_suggestion', { p_artifact: id, p_op_id: op, p_plan: plan });
    btn.disabled = false;
    if (error) { st.textContent = /already_applied/.test(error.message) ? 'This was already added to the Wheel.' : /not_accepted/.test(error.message) ? 'Accept it first.' : 'That didn’t save. Press Add to Wheel again; nothing is added twice.'; return; }
    const ppl = (data.people || []), n = ppl.filter(p => p.action !== 'skipped').length, w = ppl.filter(p => p.claim_id).length;
    bx.innerHTML = `<p class="saved" role="status" tabindex="-1">${n ? `${n} added to the Wheel${w ? `, ${w} waiting for a parent or link` : ''}. Only keepers can see them until you choose otherwise.` : 'Nobody new added.'}${data.changes ? ` ${data.changes} change${data.changes === 1 ? '' : 's'} recorded.` : ''}</p>`; bx.firstChild.focus();
  }

  // ---------- family who can add: invites, sign-in help ----------
  async function family(a, flash) {
    if (!X.aal2()) { X.view('Family who can add', need2()); return; }
    const sb = X.sb;
    const [inv, con] = await Promise.all([
      sb.from('archive_invitation').select('id, note, email_lock, expires_at, uses, max_uses, revoked_at, created_at, purpose').eq('archive_id', a.id).eq('purpose', 'contribute').order('created_at', { ascending: false }),
      sb.from('archive_contributor').select('*').eq('archive_id', a.id).order('created_at', { ascending: false })]);
    const live = i => !i.revoked_at && new Date(i.expires_at) > new Date() && (i.uses || 0) < (i.max_uses || 1);
    const state = i => i.revoked_at ? 'Stopped' : (i.uses || 0) >= (i.max_uses || 1) ? 'Used' : new Date(i.expires_at) <= new Date() ? 'Ran out' : `Waiting, until ${new Date(i.expires_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
    const people = con.data || [];
    X.view('Family who can add', `<div class="famp">${flash || ''}
      <section class="box"><h2>Invite a relative</h2>
        <form id="invF" novalidate><label for="invN">Who is it for?</label><input id="invN" type="text" maxlength="120" placeholder="Auntie Fern">
        <label for="invE">Their email</label><input id="invE" type="email" maxlength="254" autocomplete="off">
        <div class="row"><button type="submit">Make their invite link</button></div></form>
        <p class="mut">You send the link yourself, by text or email. It works once, only with that email, for 30 days. They choose a password and can then add things; they can’t see the archive.</p><p class="err" id="invErr" role="alert" hidden></p></section>
      <section class="box"><h2>People who can add (${people.length})</h2>${people.length ? `<ul class="lst">${people.map(p => `<li class="it2"><span><b>${e(p.display_name || p.name || p.email || 'A relative')}</b> <span class="mut">${e(p.email && (p.display_name || p.name) ? p.email + ' · ' : '')}${p.revoked_at ? 'stopped' : 'since ' + e(new Date(p.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' }))}</span></span>
        ${p.revoked_at ? '' : `<span class="row"><button type="button" class="q sm" data-rec="${e(p.id)}">Make a new sign-in link</button><button type="button" class="t sm" data-stop="${e(p.id)}" data-who="${e(p.display_name || p.name || 'this person')}">Stop adding</button></span>`}</li>`).join('')}</ul>` : '<p class="mut">No one yet.</p>'}
        <p class="mut">Forgot their password? “Make a new sign-in link” gives a one-time link to pass on to them privately.</p></section>
      <section class="box"><h2>Invites (${(inv.data || []).length})</h2>${(inv.data || []).length ? `<ul class="lst">${inv.data.map(i => `<li class="it2"><span><b>${e(i.note || i.email_lock || 'Invite')}</b> <span class="mut">${e(i.email_lock || '')} · ${e(state(i))}</span></span>${live(i) ? `<button type="button" class="t sm" data-revoke="${e(i.id)}">Stop this invite</button>` : ''}</li>`).join('')}</ul>` : '<p class="mut">None yet.</p>'}</section></div>`);
    document.getElementById('invF').addEventListener('submit', async ev => {
      ev.preventDefault(); const n = document.getElementById('invN').value.trim(), m = document.getElementById('invE').value.trim().toLowerCase(), er = document.getElementById('invErr');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { er.textContent = 'Please type their email address.'; er.hidden = false; document.getElementById('invE').focus(); return; }
      const { data: code, error } = await sb.rpc('create_invitation', { p_archive: a.id, p_purpose: 'contribute', p_email: m, p_days: 30, p_note: n || null });
      if (error || !code) { er.textContent = 'That didn’t work. Please try again.'; er.hidden = false; return; }
      const link = `https://fourfrogs.family/join/#${code}`, msg = `Hi${n ? ' ' + n.split(' ').pop() : ''}! Here’s your link to add photos, recipes and memories to our family archive: ${link}\nIt works once, with this email: ${m}. You’ll choose a password, then tap Add something.`;
      family(a, `<section class="box made" id="made" tabindex="-1"><h2>Invite link for ${e(n || m)}</h2><p class="mut">Copy it now: for safety it is shown only once.</p>
        <label for="mkL">Link</label><input id="mkL" type="text" readonly value="${e(link)}"><div class="row"><button type="button" data-copy="mkL">Copy link</button></div>
        <label for="mkM">A message you can send</label><textarea id="mkM" readonly rows="4">${e(msg)}</textarea><div class="row"><button type="button" class="q" data-copy="mkM">Copy message</button></div>
        <p class="mut">Setting it up for them (“just do it for me”)? Open the link on their phone with them and type their email and a password they choose.</p><p id="cpS" class="mut" role="status"></p></section>`).then(() => document.getElementById('made').focus());
    });
  }
  document.addEventListener('click', async ev => {
    const t = ev.target.closest('button'); if (!t || !X || !document.querySelector('.famp')) return;
    const a = curArc(), d = t.dataset;
    if (d.copy) { const el = document.getElementById(d.copy); el.select(); let ok = false; try { await navigator.clipboard.writeText(el.value); ok = true; } catch { try { ok = document.execCommand('copy'); } catch {} } const s = document.getElementById('cpS') || document.getElementById('rcS'); if (s) s.textContent = ok ? 'Copied.' : 'Select the text and copy it.'; }
    if (d.revoke) { const { error } = await X.sb.rpc('revoke_invitation', { p_invitation: d.revoke }); family(a, error ? '<p class="err" role="alert">That didn’t work. Please try again.</p>' : '<p class="saved" role="status">Invite stopped. The link no longer works.</p>'); }
    if (d.stop) { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = `Yes, stop ${d.who} adding`; return; }
      const ok = (await X.sb.rpc('pond_revoke_contributor', { p_contributor: d.stop })).error == null; family(a, ok ? `<p class="saved" role="status">${e(d.who)} can no longer add things. What they already sent is kept.</p>` : '<p class="err" role="alert">That didn’t work. Please try again.</p>'); }
    if (d.rec) { t.disabled = true; const r = await FFF.fn('contribute', { op: 'recovery_link', contributor_id: d.rec }); t.disabled = false;
      if (!r.ok || !/^https:\/\//.test(r.data.url || '')) { family(a, '<p class="err" role="alert">Couldn’t make a sign-in link. Please try again.</p>'); return; }
      family(a, `<section class="box made" id="made" tabindex="-1"><h2>New sign-in link</h2><p class="mut">Works once. Pass it on privately (text or email to them only). They open it and choose a new password.</p><label for="rcL">Link</label><input id="rcL" type="text" readonly value="${e(r.data.url)}"><div class="row"><button type="button" data-copy="rcL">Copy link</button></div><p id="rcS" class="mut" role="status"></p></section>`).then(() => document.getElementById('made').focus()); }
  });

  return { init(x) { X = x; }, list, batch, family, newCount };
})();
