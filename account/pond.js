// Frog Pond: what the family sent, for the archive's keepers (First Family Contributions, 15 Dec 2026; brief §3,
// API contract v1 §2–4). Lives inside Account & Archives: "New from family" and "Family who can add" under each archive
// the person keeps. Every read is the keeper's own RLS read (owner/editor at 2-step); every change is one pond_* RPC,
// which the database logs. Nothing here publishes anything, deletes anything or overwrites what the family sent:
// the contributor's words stay as sent, and the keeper's wording is kept beside them.
window.FFPond = (() => {
  let X = null; // { sb, esc, fmt, view, aal2, rerender }
  let sequence = 0;
  function begin(a, route) {
    const token = ++sequence;
    const context = X;
    const expected = '#a/'+a.code+'/'+route;
    return () => {
      const current = X.arc();
      return token === sequence && X === context && current?.keeper && current.id === a.id &&
        X.aal2() && !document.hidden && decodeURIComponent(location.hash) === expected;
    };
  }
  let opened=null;
  function invalidate(){ sequence++; WHO={}; opened=null; STEP=null; }
  let STEP=null; // one item at a time: which sending, which item, what was decided last, words typed but not saved
  const detail=()=>opened?.valid()?opened.data:null;
  const KIND = { photograph: ['📷', 'Photograph'], document: ['📄', 'Document'], recipe: ['📝', 'Recipe'], treasure: ['🏺', 'Family treasure'], memory: ['💬', 'Memory'], collection: ['🧺', 'Collection'], other: ['✳️', 'Something else'] };
  const ROLE = { front: 'Front', back: 'Back', angle: 'Another side', page: 'Page', related: 'Goes with it', whole_collection: 'Everything together', other: 'Other' };
  const STATUS = { awaiting_review: ['att', 'New'], accepted: ['ok', 'Accepted'], needs_clarification: ['hi', 'Question asked'], deferred: ['unk', 'Later'], declined: ['off', 'Declined (kept)'] };
  const REL = { same_file: 'The same file', separate_copy: 'A separate copy of the same thing', version_of: 'Another version of it', annotated_copy: 'A copy with changes written on it', supports_same_story: 'Goes with the same story', pictures_person: 'Shows this person', unidentified_person: 'Someone in it isn’t known', conflicting_information: 'Disagrees with what we have (Family Mystery)', question: 'An open question' };
  const ACT = { start: 'Started sending', submit: 'Sent', submitted: 'Sent', accept: 'Accepted', needs_clarification: 'Question asked', defer: 'Saved for later', decline: 'Declined (kept)', reopen: 'Undone', edit: 'Keeper wording changed', set_file: 'Picture moved', new_item: 'Piece pointed out', link: 'Connected', decide_link: 'Match decided', mark_seen: 'Opened by keeper', view: 'Original viewed' };
  const SK = { mystery_answer: 'An answer to a Family Mystery', add_date: 'An event to add', add_relative: 'A relative to add', photo_tag: 'Someone tagged in a photo', memory: 'A memory',
    date: 'An event to add', relative: 'A relative to add', tag: 'Someone tagged in a photo', correction: 'A correction' };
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
  // The same note may travel both as evidence for the suggestion and as a proposed source.
  // Keep both fields intact for review and application. Collapse identical display text only.
  function changeLabel(cs, name) {
    const sources = cs.filter(c => c.kind === 'source').length;
    const facts = cs.length - sources;
    const notes = sources === 1 ? 'this source' : sources + ' sources';
    if (!facts) return 'Add ' + notes + ' to the record for ' + e(name);
    return 'Apply ' + (facts === 1 ? 'the change' : facts + ' changes') + ' to ' + e(name) +
      (sources ? ' and save ' + notes : '') + ' (earlier versions are kept)';
  }
  function relChain(x) {
    const g = x.suggestion || {}, ps = Array.isArray(g.people) ? g.people : [], cs = Array.isArray(g.changes) ? g.changes : [];
    if (!ps.length && !cs.length) return '';
    const an = (g.anchor && g.anchor.label) || 'the person they started from';
    const facts = cs.filter(c => c.kind !== 'source');
    const sources = cs.filter(c => c.kind === 'source');
    const sameSource = sources.some(c => typeof c.value === 'string' && c.value.trim() === String(g.source || '').trim());
    const par = q => q.parent === 'anchor' ? an : q.parent ? ((ps.find(y => y.ref === q.parent) || {}).name || 'one of ' + an + '’s children') : null;
    const how = q => { const r = q.relation || 'child';
      if (r === 'child' || r === 'grandchild') return par(q) ? 'child of ' + e(par(q)) : 'grandchild of ' + e(an) + ', parent not known';
      if (r === 'other') return e(OTHER[q.label] || 'relative') + ' of ' + e(an);
      if (r === 'sibling') return 'brother or sister of ' + e(an) + (q.via === 'all' ? ', same parents' : ', parents not known');
      return e(RELW[r] || r) + ' of ' + e(an); };
    return `${facts.length ? `<p class="mut">Changes for ${e(an)}:</p><ul class="chain">${facts.map(c => `<li><b>${e(FACT[c.kind] || c.kind)}</b>: ${e([c.value, c.date, c.place].filter(Boolean).join(', '))}${c.note ? ` <span class="mut">(${e(c.note)})</span>` : ''}</li>`).join('')}</ul>` : ''}
      ${ps.length ? `<ol class="chain">${ps.map(q => `<li><b>${e(q.name || 'No name')}</b> <span class="mut">${how(q)} · ${e(AGE[q.age] || '')}, ${e(LIV[q.living] || '')} · ${q.audience === 'family' ? 'family can see' : 'keepers only'}</span>${q.note ? ` <span class="mut">(${e(q.note)})</span>` : ''}</li>`).join('')}</ol>` : ''}
      ${sources.map(c => `<p class="mut"><b>Source</b> “${e([c.value, c.date, c.place].filter(Boolean).join(', '))}”${c.note ? ` (${e(c.note)})` : ''}</p>`).join('')}
      ${g.source && !sameSource ? `<p class="mut">How they know: “${e(g.source)}”</p>` : ''}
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
  // 0039: sent without an account. The name is what they typed (not checked), so say so wherever the sender shows.
  const guestTag = b => b.from_guest ? ' <span class="mut">(no account)</span>' : '';
  const behalf = b => b.on_behalf_name || null;
  // Someone else's story (platform 0060; words from Counsel, 1 Jan 2027). Three separate answers from the sender: none stands in for
  // another, and one that wasn't given says so.
  const NC = '<b>Not confirmed</b>';
  const agreed = b => !behalf(b) ? '' : `<p class="mut who1">How they told it: ${{ in_person: 'in person', phone: 'by phone', letter: 'in a letter' }[b.on_behalf_how] || NC} · Permission to send it for review: ${b.on_behalf_permission === true ? 'yes, the sender says' : NC} · They checked these words: ${b.on_behalf_read_back === true ? 'yes, the sender says' : NC} · Credit: ${{ name: 'use their name', family: 'say “a family member”', ask: 'ask them first' }[b.on_behalf_credit] || NC}</p>
    <p class="who1">The sender reported this person’s credit choice. Before showing their name or identifying story, check that they agreed to this version, this credit and the people who will be able to see it. If you can’t confirm that, keep it out of the archive. “A family member” may still identify someone through the details in the story.</p>`;
  const priv = (b, k) => b['privacy_' + k] || 'not_sure';
  const sent = b => b.submitted_at || b.created_at;

  // The database answers with a limited number of rows at a time and doesn't say when it stopped short. So read in
  // steps, by id, until everything it counted has arrived. Anything less is an error, never a shorter list.
  async function every(query, valid) {
    const rows = [];
    let total = null, last = null;
    for (;;) {
      let q = query(X.sb).order('id').limit(1000);
      if (last !== null) q = q.gt('id', last);
      const { data, error, count } = await q;
      if (!valid()) return { data: [], error: null };
      if (error || !Array.isArray(data)) return { data: [], error: error || Error('Incomplete') };
      if (total === null) { if (!Number.isInteger(count)) return { data: [], error: Error('Incomplete') }; total = count; }
      rows.push(...data);
      if (rows.length >= total) return { data: rows, error: null };
      if (!data.length) return { data: [], error: Error('Incomplete') };
      last = data[data.length - 1].id;
    }
  }
  async function everyIn(table, ids, valid) {
    const parts = [];
    for (let i = 0; i < ids.length; i += 100) parts.push(await every(sb => sb.from(table).select('*', { count: 'exact' }).in('batch_id', ids.slice(i, i + 100)), valid));
    return { data: parts.flatMap(p => p.data), error: (parts.find(p => p.error) || {}).error || null };
  }
  const byTime = (x, y) => String(x.created_at || '').localeCompare(String(y.created_at || '')) || String(x.id).localeCompare(String(y.id));

  async function load(a, valid, only) {
    if (!valid()) return null;
    const { data: batches, error } = await every(sb => sb.from('contribution_batch').select('*', { count: 'exact' }).eq('archive_id', a.id).neq('status', 'draft'), valid);
    if (!valid()) return null;
    batches.sort((x, y) => byTime(y, x));
    const ids = batches.map(b => b.id);
    const [arts, files, events, links, who] = await Promise.all([everyIn('contribution_artifact', ids, valid), everyIn('contribution_file', ids, valid),
      everyIn('contribution_event', ids.filter(id => id === only), valid),
      every(sb => sb.from('contribution_link').select('*', { count: 'exact' }).eq('archive_id', a.id), valid),
      every(sb => sb.from('archive_contributor').select('id, user_id, display_name', { count: 'exact' }).eq('archive_id', a.id), valid)]);
    if (!valid()) return null;
    arts.data.sort(byTime);   // the order they were sent in, whatever has been decided since
    WHO = {};
    (who.data || []).forEach(c => { if (c.user_id && c.display_name) WHO[c.user_id] = c.display_name; });
    (batches || []).forEach(b => { const g = (arts.data || []).find(x => x.batch_id === b.id && x.suggestion && x.suggestion.name); if (g) b._said = String(g.suggestion.name).slice(0, 80); });
    return { at: Date.now(), error: error || arts.error || files.error || events.error || links.error || who.error, batches: batches || [], arts: arts.data || [], files: files.data || [], events: events.data || [], links: links.data || [] };

  }
  // Follow only this batch's existing
  // relationships and repeat pointers, with the signed-in keeper's own read access.
  async function linkedRows(archive, table, column, values) {
    const ids = [...new Set(values.filter(Boolean))], rows = [];
    for (let i = 0; i < ids.length; i += 32) {
      for (let page = 0; ; page += 250) {
        const q = X.sb.from('contribution_' + table).select('*').eq('archive_id', archive)
          .in(column, ids.slice(i, i+32)).order('id').range(page,page+249);
        const {data,error} = await q;
        if (error || !Array.isArray(data)) throw Error('Comparison unavailable');
        rows.push(...data.filter(x => x.archive_id === archive));
        if (data.length < 250) break;
      }
    }
    return rows;
  }
  async function relatedBatch(a,d,id) {
    const read = (table,col,ids) => linkedRows(a.id,table,col,ids);
    const distinct = rows => [...new Map(rows.map(x => [x.id,x])).values()];
    const ids = d.arts.filter(x => x.batch_id === id).map(x => x.id);
    const own = d.files.filter(f => f.batch_id === id && f.status === 'stored');
    if (!ids.length || d.error) return d;
    try {
      const [from,to,previous,repeats] = await Promise.all([
        read('link','from_artifact_id',ids), read('link','to_artifact_id',ids),
        read('file','id',own.map(f=>f.repeat_of)), read('file','repeat_of',own.map(f=>f.id))
      ]);
      const active = new Set(ids);
      const links = distinct([...from,...to]);
      const targets = new Set([...previous,...repeats].map(f=>f.artifact_id));
      for (const l of links) if (l.state === 'suggested') {
        targets.add(l.from_artifact_id); targets.add(l.to_artifact_id);
      }
      for (const x of d.arts) targets.delete(x.id);
      const extra = await read('artifact','id',[...targets]);
      const batches = (await read('batch','id',extra.map(x=>x.batch_id))).filter(b=>b.status !== 'draft');
      const allowed = new Set(batches.map(b=>b.id));
      const arts = extra.filter(x=>allowed.has(x.batch_id));
      const files = await read('file','artifact_id',arts.map(x=>x.id));
      return {...d, matches:null, batches:distinct([...d.batches,...batches]),
        arts:[...d.arts,...arts], files:distinct([...d.files,...files]),
        links:[...d.links.filter(l=>!active.has(l.from_artifact_id) && !active.has(l.to_artifact_id)),...links]};
    } catch {
      // Keep regular review available; never offer decisions from an incomplete comparison.
      return {...d, comparisonError:true};
    }
  }
  async function newCount(a) {
    if (!X.aal2()) return 0;
    const { count, error } = await X.sb.from('contribution_batch').select('id', { count: 'exact', head: true }).eq('archive_id', a.id).eq('status', 'submitted').is('keeper_seen_at', null);
    if (error || !Number.isInteger(count) || count < 0) throw new Error('Could not check for new contributions');
    return count;
  }
  const available = epoch => !document.hidden && !document.body.hidden && !document.body.inert &&
    X.access?.active() && X.access.epoch()===epoch;
  async function viewUrl(fid, download) {
    const epoch=X.access?.epoch();
    if(!available(epoch))return '';
    const stamp=sequence, route=location.hash, archive=X.arc();
    if (!archive?.keeper || !X.aal2() || document.hidden) return '';
    const r = await FFF.fn('contribute', { op: 'view', file_id: fid, download: !!download });
    if (!r.ok || !/^https:\/\//.test(r.data.url || '')) return '';
    if (!available(epoch) || stamp!==sequence || route!==location.hash || X.arc()?.id!==archive.id || !X.arc()?.keeper || !X.aal2() || document.hidden) return '';
    return r.data.url;
  }
  const ROLE_ORDER = { whole_collection: 0, front: 1, back: 2, angle: 3, page: 4, related: 5 };
  // front, back, other sides, pages in page order, then the rest; ties by the order they were added
  const filesOf = (d, art) => d.files.filter(f => f.artifact_id === art.id).sort((x, y) => ((ROLE_ORDER[x.part_role] ?? 9) - (ROLE_ORDER[y.part_role] ?? 9))
    || ((x.page_no || 0) - (y.page_no || 0)) || String(x.created_at || x.stored_at || '').localeCompare(String(y.created_at || y.stored_at || '')) || String(x.client_file_id || '').localeCompare(String(y.client_file_id || '')));
  const roleTxt = f => f.part_role === 'page' && f.page_no ? 'Page ' + f.page_no : (ROLE[f.part_role] || 'Picture');
  // One comparison per pair of items. A shared side alone does not identify a whole item.
  function compareItems(d, archive) {
    const valid = row => !row.archive_id || row.archive_id === archive;
    const batches = new Set(d.batches.filter(valid).map(b => b.id));
    const arts = new Map(d.arts.filter(x => valid(x) && batches.has(x.batch_id)).map(x => [x.id,x]));
    const incomplete = new Set(), files = new Map(), byHash = new Map(), pairs = new Map(), decided = new Set();
    const key = (a,b) => JSON.stringify([a,b].sort());
    const fileKey = f => {
      const hash = String(f.sha256 || '').replace(/^\\x/, '').toLowerCase();
      return /^[0-9a-f]{64}$/.test(hash) && Number.isSafeInteger(+f.bytes) && +f.bytes > 0 ? hash + '/' + f.bytes : null;
    };
    const add = (a,b,link) => {
      if (!a || !b || a === b || !arts.has(a) || !arts.has(b)) return;
      const k = key(a,b);
      if (!pairs.has(k)) pairs.set(k,{a,b,links:[]});
      if (link) pairs.get(k).links.push(link);
    };
    for (const f of d.files) {
      const id = f.artifact_id;
      if (!valid(f) || !arts.has(id) || arts.get(id).batch_id !== f.batch_id) continue;
      if (f.status !== 'stored') { incomplete.add(id); continue; }
      if (!files.has(id)) files.set(id,[]);
      files.get(id).push(f);
      const h = fileKey(f);
      if (!h) continue;
      if (!byHash.has(h)) byHash.set(h,new Set());
      const ids = byHash.get(h);
      for (const prior of ids) add(id,prior);
      ids.add(id);
    }
    const fileOwner = new Map();
    for (const [owner,list] of files) for (const f of list) fileOwner.set(f.id,owner);
    for (const l of d.links.filter(valid)) {
      const a = l.from_artifact_id || fileOwner.get(l.from_file_id || l.from_file);
      const b = l.to_artifact_id || fileOwner.get(l.to_file_id || l.to_file);
      if (l.state === 'suggested') add(a,b,l);
      if (['confirmed','rejected'].includes(l.state)) decided.add(key(a,b));
    }
    const result = new Map();
    for (const [k,p] of pairs) {
      if (decided.has(k)) continue;
      for (const [id,other] of [[p.a,p.b],[p.b,p.a]]) {
        const own = files.get(id) || [], rest = [...(files.get(other) || [])], hits = [];
        for (const f of own) {
          const h = fileKey(f);
          const i = h ? rest.findIndex(g => fileKey(g) === h) : -1;
          if (i >= 0) hits.push([f,rest.splice(i,1)[0]]);
        }
        const full = !incomplete.has(id) && !incomplete.has(other) && hits.length > 0 && !rest.length && hits.length === own.length;
        const side = f => f.part_role + '/' + (f.page_no || 0);
        hits.sort((a,b) => (ROLE_ORDER[a[0].part_role] ?? 9) - (ROLE_ORDER[b[0].part_role] ?? 9));
        const target = hits.length ? hits[0][1] : rest.find(g => g.part_role === 'front' && own.some(f => f.part_role === 'front'))
          || rest.find(g => own.some(f => side(f) === side(g))) || rest[0];
        if (!result.has(id)) result.set(id,[]);
        result.get(id).push({key:k,other,hits,full,target,links:p.links});
      }
    }
    for (const rows of result.values()) rows.sort((a,b) => Number(b.full)-Number(a.full) || b.hits.length-a.hits.length);
    return result;
  }
  const comparisons = (a,d,id) => d.error || d.comparisonError ? [] : (d.matches ||= compareItems(d,a.id)).get(id) || [];
  function compareCard(x, row, label) {
    const { hits,full,target,links,other } = row;
    const sid = e(x.id + '-' + other);
    const repeat = hits.some(([f,g]) => (f.repeat_of && f.repeat_of === g.id) || (g.repeat_of && g.repeat_of === f.id));
    const heading = full && repeat ? 'Same contributor sent this again' : full ? (hits.length === 1 ? 'Identical file' : 'All files match')
      : hits.length ? 'One or more files match. Check the other sides.' : 'Could these be related?';
    const sides = hits.map(([f,g]) => e(roleTxt(f)) + ' matches ' + e(roleTxt(g))).join(' · ');
    const options = [...(full && hits.length === 1 && links.some(l => l.relation === 'same_file') ? ['same_file'] : []),'separate_copy','version_of','annotated_copy','supports_same_story'];
    return `<div class="sug"><div class="sugrow">${target ? `<span class="frame sm" data-view="${e(target.id)}"></span>` : ''}
      <div><p><b>${heading}</b> ${label}${sides ? '<br>' + sides : ''}</p>
      ${target ? `<button type="button" class="q sm" data-dl="${e(target.id)}">Compare original · ${e(roleTxt(target))}</button>` : ''}</div></div>
      <div class="row"><label for="rel-${sid}">How are they connected?</label>
      <select id="rel-${sid}"><option value="">Choose a connection…</option>${options.map(r => `<option value="${r}">${e(REL[r])}</option>`).join('')}</select>
      <label for="ln-${sid}">What’s different? (optional)</label><input id="ln-${sid}" maxlength="500" placeholder="Grandma doubled the cinnamon">
      ${links.length ? `<button type="button" data-lk="${e(links.map(l=>l.id).join(','))}" data-first="${sid}" data-st="confirmed">Keep both, connected</button>
        <button type="button" class="q" data-lk="${e(links.map(l=>l.id).join(','))}" data-first="${sid}" data-st="rejected">Not related</button>`
        : `<button type="button" data-pair="${sid}" data-from="${e(x.id)}" data-to="${e(other)}">Keep both, connected</button>`}
      </div><p class="mut">Both originals and both credits stay. You can decide later.</p></div>`;
  }
  const showable = f => /^image\/(jpeg|png|webp|gif)$/.test(f.mime || '');
  const chip = s => { const v = STATUS[s] || ['unk', s || 'New']; return `<span class="s ${v[0]}">${e(v[1])}</span>`; };
  const need2 = () => `<section class="box"><p>To see what the family sent, sign in with 2-step. <a href="#profile">Turn on 2-step sign-in</a>, then sign out and in again.</p></section>`;
  const failed = d => d.error ? `<p class="err" role="alert">Couldn’t load everything the family sent. It’s all still stored. Reload the page to try again.</p>` : '';

  // ---------- list: one line per batch (one update per batch, never one per file) ----------
  async function list(a) {
    if (!X.aal2()) { X.view('New from family', need2()); return; }
    X.view('New from family', '<p class="mut" role="status">Loading…</p>');
    const valid = begin(a,'pond');
    const d = await load(a,valid); if (!d || !valid()) return;
    const row = b => {
      const as = d.arts.filter(x => x.batch_id === b.id), fs = d.files.filter(f => f.batch_id === b.id && f.status === 'stored');
      const n = s => as.filter(x => x.status === s).length, open = n('awaiting_review'), later = n('deferred'), asked = n('needs_clarification');
      const rows = as.flatMap(x => comparisons(a,d,x.id));
      const sug = new Set(rows.filter(r => r.hits.length).map(r => r.key)).size;
      const isNew = !b.keeper_seen_at;
      return `<li><a class="it" href="#a/${e(a.code)}/pond/${e(b.id)}"><b>${isNew ? '<span class="dot" aria-hidden="true"></span>' : ''}${e(nameOf(b))}${guestTag(b)}${behalf(b) ? ` <span class="mut">for ${e(behalf(b))}</span>` : ''}</b>
        <span class="mut">${e(X.fmt(sent(b)))} · ${pl(as.length, 'thing')}, ${pl(fs.length, 'picture')}${sug ? ` · ${pl(sug, 'pair with matching files', 'pairs with matching files')}` : ''}${priv(b, 'living') !== 'no' || priv(b, 'children') !== 'no' ? ' · private' : ''}</span>
        ${isNew ? '<span class="s att">New</span>' : open ? `<span class="s hi">${open} left</span>` : later ? `<span class="s unk">${later} for later</span>` : asked ? `<span class="s att">${pl(asked, 'question')} open</span>` : '<span class="s ok">All decided</span>'}</a></li>`;
    };
    X.view('New from family', `${failed(d)}${d.error ? '' : `<section class="box">${d.batches.length ? `<ul class="lst pondl">${d.batches.map(row).join('')}</ul>` : '<p class="mut">Nothing yet. When someone in the family adds something, it appears here.</p>'}</section>`}
      <p class="mut">Nothing here is shown to anyone until you add it to the archive.</p>
      <p class="back"><a href="#a/${e(a.code)}/family">Family who can add →</a></p>`);
  }

  // ---------- one batch ----------
  // quiet: the page is already open and only needs what changed. It stays on screen until the new copy is ready, and
  // words typed but not saved are carried over. Answers false if the new copy couldn't be loaded.
  async function batch(a, id, quiet) {
    if (!X.aal2()) { X.view('New from family', need2()); return; }
    if(!a?.keeper||X.arc()?.id!==a.id||decodeURIComponent(location.hash)!=='#a/'+a.code+'/pond/'+id)return;
    const valid = begin(a,'pond/'+id);
    if(!valid())return;
    if (!quiet) X.view('New from family','<p role="status">Loading…</p>');
    const recent = await load(a,valid,id);
    if (quiet && recent?.error && valid()) { if (opened) opened = { data: opened.data, valid }; return false; }
    if (!recent || !valid()) return; const b = recent.batches.find(x => x.id === id);
    if (!b) { X.view('Not found', '<section class="box"><p>That isn’t here. It may belong to another archive.</p></section>', [`a/${a.code}/pond`, 'New from family']); return; }
    if (recent.error) { X.view('New from family', failed(recent)); return; }
    if (X.arc()?.id !== a.id || !X.aal2()) return;
    const d = await relatedBatch(a,recent,id); if (!valid()) return;
    if (X.arc()?.id !== a.id || !X.aal2() || decodeURIComponent(location.hash) !== `#a/${a.code}/pond/${id}`) return;
    opened={data:d,valid};
    if (!b.keeper_seen_at) { X.sb.rpc('pond_mark_seen', { p_batch: b.id }).then(() => { b.keeper_seen_at = new Date().toISOString(); X.rerender && X.rerender(true); }); }
    if (!quiet || STEP?.batch !== id) STEP = { batch: id, at: null, group: 'awaiting_review', last: null, held: { wheels: [], pieces: [], open: [], vals: [] }, from: 0 };
    await show(quiet?.saved);
    return true;
  }
  // The sending's things in the order they were sent, each piece straight after what it belongs to.
  const inOrder = (d, id) => d.arts.filter(x => x.batch_id === id && !x.parent_artifact_id).flatMap(x => [x, ...d.arts.filter(k => k.batch_id === id && k.parent_artifact_id === x.id)]);
  const nameIt = (d, x) => ed(x, 'title') || filesOf(d, x)[0]?.original_name || (KIND[ed(x, 'kind')] || KIND.other)[1];
  const stateOf = x => STATUS[x.status] ? x.status : 'awaiting_review';
  const SAID = { accepted: 'accepted. Nobody else can see it yet.', deferred: 'saved for later.', declined: 'declined. The files are kept.', needs_clarification: 'has your question saved. Nothing was sent.' };

  // ---------- one thing at a time ----------
  // It opens at the first thing nobody has decided on, so stopping after 12 means starting at 13. Deciding swaps in the
  // next one; the four buttons, the line above them and Undo keep their place.
  async function show(saved, focusSel) {
    const a = curArc(), d = detail(); if (!a || !d || !STEP) return;
    const b = d.batches.find(x => x.id === STEP.batch), items = inOrder(d, STEP.batch); if (!b) return;
    keepTyped(saved);
    if (!STEP.at) STEP.at = (items.find(x => stateOf(x) === 'awaiting_review') || {}).id || 'all';
    const x = items.find(y => y.id === STEP.at), i = items.indexOf(x), left = items.filter(y => stateOf(y) === 'awaiting_review').length;
    const from = `<p class="mut who1">${e(X.fmt(sent(b)))}${b.from_guest ? ' · no account, so the name is what they typed' : ''}${behalf(b) ? ` · added for <b>${e(behalf(b))}</b>` : ''} · Living people: ${e(YN[priv(b, 'living')] || 'Not sure')} · Children: ${e(YN[priv(b, 'children')] || 'Not sure')}</p>${agreed(b)}`;
    const back = [`a/${a.code}/pond`, 'New from family'];
    if (!x) { STEP.at = 'all'; X.view(`From ${nameOf(b)}`, from + everything(a, b, d, items, left), back); paint(document, d.files); if (focusSel) document.querySelector(focusSel)?.focus(); return; }
    const last = stateOf(x) !== 'awaiting_review' ? x : STEP.last && items.find(y => y.id === STEP.last), st = last && stateOf(last);
    const arts = items.filter(y => !y.parent_artifact_id), parent = items.find(y => y.id === x.parent_artifact_id);
    const D = [['accept', 'Accept', 'accepted'], ['ask', 'Ask a question', 'needs_clarification'], ['defer', 'Later', 'deferred'], ['decline', 'Decline', 'declined']];
    X.view(`From ${nameOf(b)}`, `<div class="step" id="step">
      <div class="stepbar"><button type="button" class="q" data-go="${e(items[i - 1]?.id || '')}"${i ? '' : ' disabled'} aria-label="Previous">‹</button><button type="button" class="q" data-go="${e(items[i + 1]?.id || '')}"${i < items.length - 1 ? '' : ' disabled'} aria-label="Next">›</button>
        <b>${left ? left + ' left' : 'None left'}</b><span class="sp"></span><button type="button" class="t" data-go="all">See all ${items.length}</button></div>
      ${d.comparisonError ? '<p role="alert">Couldn’t check for related copies. Reload before connecting items.</p>' : ''}
      ${artCard(a, d, b, x, i, arts, parent, from)}
      <div class="decide" role="group" aria-label="Decide">
        <div class="said1"><p id="psay" role="status">${st && SAID[st] ? `${last === x ? 'This is ' + e(STATUS[st][1].toLowerCase()) + '.' : e(nameIt(d, last)) + ' ' + SAID[st]}` : ''}</p>${st && SAID[st] ? `<button type="button" class="t" data-act="reopen" data-art="${e(last.id)}">Undo</button>` : ''}</div>
        <div class="four">${D.map(([k, l, s]) => k === 'ask' ? `<button type="button" class="q" data-ask="${e(x.id)}" aria-pressed="${stateOf(x) === s}">${l}</button>` : `<button type="button"${k === 'accept' ? '' : ' class="q"'} data-act="${k}" data-art="${e(x.id)}" aria-pressed="${stateOf(x) === s}">${l}</button>`).join('')}</div>
      </div></div>`, back);
    fitStep(); await putTyped(STEP.held);
    document.querySelectorAll('.compare-more').forEach(el => el.addEventListener('toggle', () => { if (el.open) paint(el, d.files); }));
    if (focusSel) document.querySelector(focusSel)?.focus({ preventScroll: true });
    paint(document, d.files);
  }
  const fitStep = () => { const s = document.getElementById('step'); if (s) s.style.minHeight = Math.max(0, innerHeight - s.getBoundingClientRect().top - scrollY) + 'px'; };
  addEventListener('resize', fitStep);
  function everything(a, b, d, items, left) {
    const G = [['awaiting_review', 'Not decided yet'], ['deferred', 'For later'], ['needs_clarification', 'Question asked'], ['accepted', 'Accepted'], ['declined', 'Declined']];
    const loose = d.files.filter(f => f.batch_id === b.id && !f.artifact_id && f.status === 'stored');
    const evs = d.events.filter(x => x.batch_id === b.id).sort((x, y) => String(x.at).localeCompare(String(y.at)));
    return `<div id="psay" role="status" class="mut">${left ? '' : 'Everything here has been decided or set aside.'}</div>
      ${G.map(([s, l]) => [l, items.filter(x => stateOf(x) === s), s]).filter(g => g[1].length).map(([l, xs, s]) => `<section class="box"><h2>${l} <span class="mut">${xs.length}</span><span class="sp"></span>${s === 'awaiting_review' || s === 'deferred' ? `<button type="button"${s === 'deferred' ? ' class="q"' : ''} data-go="${e(xs[0].id)}">${s === 'deferred' ? 'Go through these' : 'Carry on'}</button>` : ''}</h2>
        <ol class="names pondl">${xs.map(x => `<li value="${items.indexOf(x) + 1}"><button type="button" class="t" data-go="${e(x.id)}">${e(nameIt(d, x))}</button>${ed(x, 'date_text') ? ` <span class="mut">${e(ed(x, 'date_text'))}</span>` : ''}</li>`).join('')}</ol></section>`).join('')}
      ${loose.length ? `<section class="box"><h2>Pictures not in a thing yet</h2>${frames(d, loose, items)}</section>` : ''}
      <details class="box hist"><summary>History (${evs.length})</summary><ul class="lst">${evs.map(v => `<li class="ev"><b>${e(ACT[v.action] || v.action)}</b> <span class="mut">${e(X.fmt(v.at))}${v.actor_kind === 'contributor' ? ' · ' + e(nameOf(b)) : v.actor_kind ? ' · keeper' : ''}${v.detail?.message ? ' · “' + e(v.detail.message) + '”' : ''}</span></li>`).join('')}</ul><p class="mut">What the family sent is kept exactly as sent. Changes you make are listed here and kept beside it.</p></details>`;
  }
  // Words typed for a thing stay with it while you look at others, until they're saved.
  function keepTyped(saved) {
    const on = document.querySelector('.part')?.id.slice(4), t = takeTyped(saved), H = STEP.held; if (!on) return;
    const other = v => !(v.id || v).includes(on);
    for (const k of Object.keys(H)) H[k] = H[k].filter(other).concat(t[k]);
  }
  async function decide(id, action, message, pressed) {
    if (!STEP || STEP.busy) return;
    STEP.busy = true;
    try {
      const bx = document.getElementById('ed-' + id);
      if (action !== 'reopen' && bx && [...bx.querySelectorAll('[data-f]')].some(i => i.value.trim() !== i.dataset.base.trim()) && !await saveWords(id)) return;
      if (!await review(id, action, message, artOf(id) || pressed)) return;
      const now = await fresh(id), x = artOf(id);
      if (!now || !x) { await again(); return; }
      Object.assign(x, now);
      const items = inOrder(detail(), STEP.batch), i = items.indexOf(x), saved = message ? 'ask-' + id : null;
      if (action === 'reopen') { STEP.at = id; STEP.last = null; STEP.group = 'awaiting_review'; }
      else if (action === 'accept' && x.suggestion_kind === 'add_relative') STEP.last = null;   // stays: “Add to Wheel” is the next step here
      else { const next = g => [...items.slice(i + 1), ...items.slice(0, i)].find(y => stateOf(y) === g); STEP.last = id; STEP.at = (next(STEP.group) || next('awaiting_review') || {}).id || 'all'; }
      const said = action === 'reopen' ? 'Undone.' : '';
      STEP.from = Date.now() + 500;
      await show(saved, STEP.at === 'all' ? '[data-go]' : action === 'reopen' ? '.decide [data-act=accept]' : message ? '.decide [data-ask]' : `.decide [data-act="${action}"]`);
      if (said) sayP(said);
      scrollTo(0, 0);
      X.rerender && X.rerender(true);
    } finally { if (STEP) STEP.busy = false; }
  }
  // Words typed in any open box, and which boxes were open. `saved` is the box whose words were just stored.
  const BOXES = '.edbox,.askbox,.conbox,.piecebox,.wheelbox';
  function takeTyped(saved) {
    const wheels = [...document.querySelectorAll('.wheelbox:not([hidden])')].filter(b => b.querySelector('fieldset')).map(b => b.id);
    const pieces = [...document.querySelectorAll('.piecebox input')].filter(i => i.value && i.id !== saved).map(i => i.id);
    const open = [...document.querySelectorAll(BOXES)].filter(b => b.id && b.id !== saved && !b.hidden && !b.matches('.wheelbox')).map(b => b.id);
    const vals = [...document.querySelectorAll('.part input[id],.part textarea[id],.part select[id]')]
      .filter(i => !i.dataset.mv && !(saved && (i.id === saved || i.closest('#' + CSS.escape(saved)))))
      .filter(i => i.type === 'checkbox' ? i.checked !== i.defaultChecked : i.tagName === 'SELECT' ? i.selectedIndex > 0 : i.value !== i.defaultValue)
      .map(i => ({ id: i.id, value: i.type === 'checkbox' ? i.checked : i.value, base: i.dataset.base }));
    return { wheels, pieces, open, vals };
  }
  async function putTyped(t) {
    for (const id of t.wheels) await wheelBox(id.slice(3));
    t.pieces.forEach(id => pieceBox(id.slice(3)));
    t.open.forEach(id => { const b = document.getElementById(id); if (b) b.hidden = false; });
    t.vals.forEach(v => { const i = document.getElementById(v.id); if (!i) return;
      if (i.type === 'checkbox') i.checked = v.value; else i.value = v.value;
      if (v.base !== undefined) i.dataset.base = v.base; const more = i.closest('details'); if (more) more.open = true; });
  }
  function pieceBox(id) {
    const bx = document.getElementById('art-' + id); if (!bx) return;
    if (!bx.querySelector('.piecebox')) bx.querySelector('.more1').insertAdjacentHTML('afterend', `<div class="piecebox"><label for="pc-${e(id)}">What is the piece?</label><input type="text" id="pc-${e(id)}" maxlength="200" placeholder="Spoon from Niagara"><div class="row"><button type="button" data-piecesend="${e(id)}">Add the piece</button></div><p class="mut">The photo of everything stays as it is.</p></div>`);
  }
  function frames(d, fs, arts, art) {
    return `<ul class="pfr">${fs.map(f => `<li>
      <span class="frame" data-view="${e(f.id)}">${showable(f) ? '' : `<span class="doc" aria-hidden="true">${f.mime === 'application/pdf' ? 'PDF' : '🖼️'}</span>`}<span class="fn">${showable(f) ? '' : e((f.original_name || '').slice(0, 28))}</span></span>
      <span class="cap">${e(roleTxt(f))}${f.repeat_of ? ' · <span class="s unk">sent twice</span>' : ''}</span>
      <button type="button" class="q sm" data-dl="${e(f.id)}">Open original</button>
      ${mover(f, arts, art)}</li>`).join('')}</ul>`;
  }
  // One thing on its own: its sides large, side by side where there is room, one at a time where there isn't.
  function looks(fs) {
    return `<div class="look n${Math.min(fs.length, 3)}">${fs.length > 1 ? `<div class="row sides" role="group" aria-label="Sides">${fs.map((f, i) => `<button type="button" class="q" data-side="${e(f.id)}" aria-pressed="${!i}">${e(roleTxt(f))}</button>`).join('')}</div>` : ''}
      <ul class="pfr big">${fs.map((f, i) => `<li data-of="${e(f.id)}"${i ? '' : ' class="on"'}>${showable(f) ? `<button type="button" class="frame" data-view="${e(f.id)}" data-big="${e(f.id)}" aria-label="Enlarge ${e(roleTxt(f))}"></button>`
        : `<span class="frame"><span class="doc">${f.mime === 'application/pdf' ? 'PDF' : 'No preview'}</span><button type="button" class="q" data-dl="${e(f.id)}">Open original</button></span>`}<span class="cap">${fs.length > 1 ? e(roleTxt(f)) + ' · ' : ''}<span class="mut">${e(f.original_name || '')}</span>${f.repeat_of ? ' · <span class="s unk">sent twice</span>' : ''}</span></li>`).join('')}</ul></div>`;
  }
  const mover = (f, arts, art) => `<label class="sr" for="mv-${e(f.id)}">Where this picture belongs</label>
      <select id="mv-${e(f.id)}" data-mv="${e(f.id)}"><option value="">Move or mark…</option>
        ${Object.entries(ROLE).map(([k, l]) => `<option value="role:${k}">Mark as ${e(l)}</option>`).join('')}
        ${arts.filter(x => !art || x.id !== art.id).map((x, i) => `<option value="art:${e(x.id)}">Move to ${e(ed(x, 'title') || (detail() && filesOf(detail(), x)[0]?.original_name) || (KIND[x.kind] || KIND.other)[1] + ' ' + (i + 1))}</option>`).join('')}
        <option value="own">Make it its own thing</option></select>`;
  function artCard(a, d, b, x, i, arts, parent, from) {
    const k = KIND[ed(x, 'kind')] || KIND.other, fs = filesOf(d, x);
    const heed = priv(b, 'living') !== 'no' || priv(b, 'children') !== 'no';   // said yes or not sure: shown first, not last
    const mine = l => l.from_artifact_id === x.id || l.to_artifact_id === x.id;
    const conf = d.links.filter(l => mine(l) && l.state === 'confirmed');
    const other = l => { const oa = d.arts.find(y => y.id === otherArt(l)), ob = oa && d.batches.find(y => y.id === oa.batch_id);
      return oa ? `“${e(ed(oa, 'title') || (KIND[oa.kind] || KIND.other)[1])}” from ${e(ob ? nameOf(ob) : 'the family')}` : l.to_person_id ? 'a person in the archive' : 'something already in the archive'; };
    const otherArt = l => l.from_artifact_id === x.id ? l.to_artifact_id : l.from_artifact_id;
    const rows = comparisons(a,d,x.id);
    const weak = rows.filter(r => !r.hits.length);
    const renderMatch = r => compareCard(x,r,other({from_artifact_id:x.id,to_artifact_id:r.other}));
    const T = [['title', 'Called'], ['date_text', 'When'], ['place_text', 'Where'], ['people_text', 'Who'], ['memory_text', 'Memory'], ['difference_note', 'How it’s different']];
        return `<section class="box part${parent ? ' kid' : ''}" id="art-${e(x.id)}" aria-labelledby="ah-${e(x.id)}">
      <h2 id="ah-${e(x.id)}"><span aria-hidden="true">${k[0]}</span> <span class="nm">${parent ? 'Piece of ' + e(ed(parent, 'title') || 'a collection') + ': ' : ''}${e(ed(x, 'title') || k[1])}</span></h2>
      ${fs.length ? looks(fs) : ''}
      <div class="words">${heed ? from : ''}<dl class="kvl said">${T.filter(([f]) => x[f] || (x.editorial && x.editorial[f])).map(([f, l]) => `<dt>${l}</dt><dd>${x.editorial && x.editorial[f] != null && x.editorial[f] !== x[f] ? `${e(x.editorial[f])} <span class="mut">${x[f] ? `(your wording; sent as “${e(x[f])}”)` : '(added by you)'}</span>` : e(x[f])}</dd>`).join('') || '<dt class="none1">No words came with it.</dt>'}</dl>
      ${x.suggestion_kind === 'add_relative' && x.suggestion && (Array.isArray(x.suggestion.people) || Array.isArray(x.suggestion.changes)) ? `<div class="sugg"><p><b>${e(SK.add_relative)}</b></p>${relChain(x)}</div>`
        : x.suggestion_kind ? `<div class="sugg"><p><b>${e(SK[x.suggestion_kind] || 'A suggestion')}</b></p><dl class="kvl">${sugRows(x.suggestion || {})}</dl><p class="mut">Accepting it doesn’t change the archive by itself. Add it the usual way when you’re happy with it.</p></div>` : ''}
      <button type="button" class="pen" data-edit="${e(x.id)}" aria-label="Edit your wording for this thing">✎ <span>Edit</span></button>
      <div class="edbox" id="ed-${e(x.id)}" hidden>${T.map(([f, l]) => `<label for="e-${f}-${e(x.id)}">${l}</label>${f === 'memory_text' ? `<textarea id="e-${f}-${e(x.id)}" data-f="${f}" data-base="${e(ed(x, f) || '')}">${e(ed(x, f) || '')}</textarea>` : `<input type="text" id="e-${f}-${e(x.id)}" data-f="${f}" data-base="${e(ed(x, f) || '')}" value="${e(ed(x, f) || '')}">`}`).join('')}
        <div class="row"><button type="button" data-save="${e(x.id)}">Save wording</button><button type="button" class="q" data-cancel="${e(x.id)}">Cancel</button></div></div>
      ${rows.filter(r => r.hits.length).map(renderMatch).join('')}
      ${weak.length ? `<details class="compare-more"><summary>${pl(weak.length, 'possible connection', 'possible connections')} to check</summary>
        <p>Similar layouts can look alike. Look for different names, ingredients or handwritten notes.</p>
        ${weak.map(renderMatch).join('')}</details>` : ''}
      ${conf.length ? `<p class="mut">Connected: ${conf.map(l => `${e(REL[l.relation] || l.relation)}, ${other(l)}${l.note ? ` (“${e(l.note)}”)` : ''}`).join('; ')}</p>` : ''}
      ${heed ? '' : from}
      <details class="more1"><summary>More</summary>
        ${fs.map(f => `<div class="row"><span class="fl">${e(roleTxt(f))}</span><button type="button" class="q" data-dl="${e(f.id)}">Open original</button>${mover(f, arts, x)}</div>`).join('')}
        <div class="acts row"><button type="button" class="q" data-con="${e(x.id)}">Connect…</button>
        ${ed(x, 'kind') === 'collection' && !parent ? `<button type="button" class="q" data-piece="${e(x.id)}">Point out a piece</button>` : ''}</div></details>
      <div class="askbox" id="ask-${e(x.id)}" hidden><label for="aq-${e(x.id)}">Your question for ${e(nameOf(b))}</label><textarea id="aq-${e(x.id)}" maxlength="2000"></textarea><div class="row"><button type="button" data-asksend="${e(x.id)}">Save question</button></div><p class="mut">Saved with this. Nothing is sent, so pass it on yourself.</p></div>
      <div class="conbox" id="con-${e(x.id)}" hidden><label for="cr-${e(x.id)}">How is it connected?</label><select id="cr-${e(x.id)}">${Object.entries(REL).filter(([r]) => r !== 'same_file').map(([r, l]) => `<option value="${r}">${e(l)}</option>`).join('')}</select>
        <label for="ct-${e(x.id)}">To</label><select id="ct-${e(x.id)}"><option value="">Nothing else (a note or question about this one)</option>${d.arts.filter(y => y.id !== x.id).slice(0, 300).map(y => { const yb = d.batches.find(z => z.id === y.batch_id); return `<option value="${e(y.id)}">${e(ed(y, 'title') || (KIND[y.kind] || KIND.other)[1])}, from ${e(yb ? nameOf(yb) : '')}</option>`; }).join('')}</select>
        <label for="cn-${e(x.id)}">Note</label><input type="text" id="cn-${e(x.id)}" maxlength="1000" placeholder="Grandma always doubled the cinnamon">
        <div class="row"><button type="button" data-consend="${e(x.id)}">Save connection</button></div></div></div>
    </section>`;
  }
  async function paint(root, files) {
    for (const el of root.querySelectorAll('[data-view]')) {
      if (el.closest('.compare-more:not([open])') || el.querySelector('img') || !el.isConnected) continue;
      const f = files.find(x => x.id === el.dataset.view); if (!f || !showable(f)) continue;
      const u = await viewUrl(f.id); if (!u || !el.isConnected) continue;
      const img = new Image(); img.alt = roleTxt(f) + (f.original_name ? ', ' + f.original_name : ''); img.src = u;
      img.onerror = () => { el.innerHTML = `<span class="doc" aria-hidden="true">🖼️</span><span class="fn">${e((f.original_name || '').slice(0, 28))}</span>`; };
      el.innerHTML = ''; el.appendChild(img);
    }
  }
  const sayP = (t, bad) => { const s = document.getElementById('psay'); if (!s) return; s.classList.toggle('clash', !!bad); s.setAttribute('role', bad ? 'alert' : 'status'); s.textContent = t; };
  async function rpc(name, args, ok) {
    const { error } = await X.sb.rpc(name, args);
    if (error) { sayP('That didn’t save. Please try again.'); return false; }
    if (ok) sayP(ok); return true;
  }
  const curArc = () => X.arc();
  async function again(focusSel, saved) {
    const a = curArc(), id = location.hash.split('/').pop();
    if (await batch(a, id, { saved }) === false) { sayP('Saved, but the page couldn’t refresh. Your other words are still here.'); return false; }
    if (focusSel) { const el = document.querySelector(focusSel); el && el.focus(); }
    return true;
  }
  // Something to put right, in the line beside the buttons.
  const sayBy = (id, text) => sayP(text, true);
  // What the database holds for one item right now, so a second keeper never saves over the first without seeing it.
  async function fresh(id) {
    const { data, error } = await X.sb.from('contribution_artifact').select('*').eq('id', id).limit(1);
    return error || !data || !data[0] ? null : data[0];
  }
  // One change at a time, in the order they were pressed: a quick second press waits for the first to finish.
  let turn = Promise.resolve();
  const inTurn = job => (turn = turn.then(job, job));
  async function review(id, action, message, pressed) {
    const seen = artOf(id) || pressed, now = await fresh(id);
    if (!seen || !now) { sayBy(id, 'That didn’t save. Please try again.'); return false; }
    if (now.status !== seen.status || String(now.reviewed_at || '') !== String(seen.reviewed_at || '')) {
      const name = (STATUS[now.status] || STATUS.awaiting_review)[1];
      if (await again()) sayBy(id, `Another keeper changed this while you had it open. It’s now marked “${name}”. Nothing of yours was saved. Press again if you still want to change it.`);
      return false;
    }
    if (!await rpc('pond_review', message ? { p_artifact: id, p_action: action, p_message: message } : { p_artifact: id, p_action: action })) { sayBy(id, 'That didn’t save. Please try again.'); return false; }
    return true;
  }
  async function saveWords(id) {
    const bx = document.getElementById('ed-' + id); if (!bx) return;
    const ed_ = {}, clash = [];
    const changed = [...bx.querySelectorAll('[data-f]')].filter(i => i.value.trim() !== i.dataset.base.trim());
    if (!changed.length) { sayBy(id, 'Nothing has changed yet.'); return true; }
    const now = await fresh(id); if (!now) { sayBy(id, 'That didn’t save. Your words are still here. Please try again.'); return; }
    changed.forEach(i => { const f = i.dataset.f, theirs = String(ed(now, f) || ''), mine = i.value.trim();
      if (theirs.trim() !== i.dataset.base.trim() && theirs.trim() !== mine) { clash.push(`${bx.querySelector(`label[for="${CSS.escape(i.id)}"]`).textContent}: “${theirs || 'left empty'}”`); i.dataset.base = theirs; }
      ed_[f] = mine; });
    if (clash.length) { sayBy(id, `Another keeper saved this while you were typing. ${clash.join('. ')}. Your words are still in the boxes. Press Save wording again to use yours instead.`); return; }
    if (!await rpc('pond_edit', { p_artifact: id, p_editorial: ed_ })) { sayBy(id, 'That didn’t save. Your words are still here. Please try again.'); return; }
    if (await again(`[data-edit="${CSS.escape(id)}"]`, 'ed-' + id)) { sayP('Your wording is saved. What they sent is kept too.'); return true; }
  }

  document.addEventListener('click', async ev => {
    const t = ev.target.closest('button'); if (!t || !X || !document.querySelector('.part, .famp, .pondl')) return;
    const d = t.dataset;
    if (d.dl) { const epoch=X.access?.epoch(); if(!available(epoch))return; t.disabled = true; const u = await viewUrl(d.dl, true); t.disabled = false; if (!available(epoch)||!t.isConnected)return; if (u) { const l = document.createElement('a'); l.href = u; l.rel = 'noopener noreferrer'; l.target = '_blank'; l.click(); } else sayP('Couldn’t open the original. Please try again.'); }
    else if (d.go !== undefined && STEP && !STEP.busy) { if (!d.go) return; const to = d.go, was = t.getAttribute('aria-label'), x = artOf(to); STEP.at = to; if (x) STEP.group = stateOf(x) === 'deferred' ? 'deferred' : 'awaiting_review'; STEP.last = null; STEP.from = 0;
      await show(null, was ? `.stepbar [aria-label="${was}"]:not(:disabled), .stepbar [data-go]` : to === 'all' ? '.box [data-go]' : '.stepbar [data-go]:not(:disabled)'); scrollTo(0, 0); }
    else if (d.side) { const w = t.closest('.look'); w.querySelectorAll('[data-side]').forEach(s => s.setAttribute('aria-pressed', s === t)); w.querySelectorAll('[data-of]').forEach(l => l.classList.toggle('on', l.dataset.of === d.side)); }
    else if (d.big) { const im = t.querySelector('img'); if (!im) return; const g = document.getElementById('zoomDlg'), z = document.getElementById('zImg'); z.src = im.src; z.alt = im.alt; z.classList.remove('full'); g.dataset.from = '';
      document.getElementById('zT').textContent = t.closest('.part').querySelector('h2 .nm').textContent; document.getElementById('zC').innerHTML = '<button type="button" class="q" data-full aria-pressed="false">Actual size</button>'; g.classList.add('pondz'); g.showModal(); document.getElementById('zX').focus(); g.addEventListener('close', () => { g.classList.remove('pondz'); z.classList.remove('full'); z.removeAttribute('src'); t.isConnected && t.focus({ preventScroll: true }); }, { once: true }); }
    else if (d.full !== undefined) { const on = document.getElementById('zImg').classList.toggle('full'); t.setAttribute('aria-pressed', on); }
    // A second quick press must never decide the next picture: presses wait for the save, and for half a second after.
    else if (d.act) { if (!STEP || STEP.busy || Date.now() < STEP.from) return; await inTurn(() => decide(d.art, d.act, null)); }
    else if (d.ask) { const bx = document.getElementById('ask-' + d.ask); bx.hidden = !bx.hidden; if (!bx.hidden) bx.querySelector('textarea').focus(); }
    else if (d.asksend) { const m = (document.getElementById('aq-' + d.asksend).value || '').trim(); if (!m) { sayP('Type your question first.'); return; }
      await inTurn(() => decide(d.asksend, 'needs_clarification', m)); }
    else if (d.con) { const bx = document.getElementById('con-' + d.con); bx.hidden = !bx.hidden; if (!bx.hidden) bx.querySelector('select').focus(); }
    else if (d.consend) { const id = d.consend, rel = document.getElementById('cr-' + id).value, to = document.getElementById('ct-' + id).value || null, note = document.getElementById('cn-' + id).value.trim() || null;
      if (await rpc('pond_link', { p_from: id, p_relation: rel, p_to_artifact: to, p_note: note })) { if (await again(`#art-${CSS.escape(id)} [data-con]`, 'con-' + id)) sayP('Connection saved.'); } }
    else if (d.lk || d.pair) {
      const id = d.first || d.pair, select = document.getElementById('rel-' + id);
      const reject = d.st === 'rejected', rel = reject ? null : select?.value;
      if (!reject && !rel) { sayP('Choose how they are connected first.'); select?.focus(); return; }
      const note = document.getElementById('ln-' + id)?.value.trim() || null;
      const buttons = t.closest('.sug').querySelectorAll('button');
      buttons.forEach(el => el.disabled = true);
      try {
        if (d.pair) {
          if (!await rpc('pond_link', {p_from:d.from,p_relation:rel,p_to_artifact:d.to,p_note:note})) return;
        } else {
          for (const link of d.lk.split(',')) {
            if (!await rpc('pond_decide_link', {p_link:link,p_state:d.st,p_relation:rel,p_note:note})) {
              sayP('Couldn’t finish saving. Reload to check which connections were saved.'); return;
            }
          }
        }
        if (await again()) sayP(reject ? 'Marked not related. Both are kept.' : 'Kept both, connected.');
      } finally { buttons.forEach(el => el.disabled = false); }
    }
    else if (d.edit) { const bx = document.getElementById('ed-' + d.edit); bx.hidden = !bx.hidden; if (!bx.hidden) bx.querySelector('input,textarea').focus(); }
    else if (d.cancel) { document.getElementById('ed-' + d.cancel).hidden = true; document.querySelector(`[data-edit="${CSS.escape(d.cancel)}"]`).focus(); }
    else if (d.save) { t.disabled = true; try { await inTurn(() => saveWords(d.save)); } finally { t.disabled = false; } }
    else if (d.piece) { pieceBox(d.piece); document.getElementById('pc-' + d.piece)?.focus(); }
    else if (d.wheelopen) { await wheelBox(d.wheelopen); }
    else if (d.wheelapply) { await wheelApply(d.wheelapply, t); }
    else if (d.piecesend) { const id = d.piecesend, v = document.getElementById('pc-' + id).value.trim(); if (!v) { sayP('Type what the piece is.'); return; }
      if (await rpc('pond_new_item', { p_parent: id, p_kind: 'treasure', p_title: v })) { if (await again(`#art-${CSS.escape(id)} [data-piece]`, 'pc-' + id)) sayP(`Piece added: ${v}.`); } }
  });
  document.addEventListener('change', async ev => {
    const s = ev.target.closest('select[data-mv]'); if (!s || !s.value) return;
    const v = s.value, fid = s.dataset.mv; let args = { p_file: fid };
    if (v.startsWith('role:')) args.p_part_role = v.slice(5); else if (v.startsWith('art:')) args.p_artifact = v.slice(4); else args.p_artifact = null;
    if (v.startsWith('role:')) { const f = detail()?.files.find(x => x.id === fid); args.p_artifact = f ? f.artifact_id : null; }
    if (await rpc('pond_set_file', args)) { if (await again(`#mv-${CSS.escape(fid)}`)) sayP('Picture moved.'); }
  });

  // ---------- "Add to Wheel": an explicit keeper step after review (keeper slices 0035) ----------
  // Per person: add as new, or it is someone already here (matches the keeper may see), or don't add. A person whose
  // proposed parent is not added is kept as a grandchild waiting for a parent, never attached elsewhere.
  const artOf = id => detail()?.arts.find(y => y.id === id);
  async function wheelBox(id) {
    const x = artOf(id), bx = document.getElementById('wb-' + id); if (!x || !bx) return;
    bx.hidden = !bx.hidden; if (bx.hidden) return;
    const done = await X.sb.from('family_change').select('id, result, created_at').eq('archive_id', x.archive_id).eq('action', 'apply_suggestion').filter('request->>artifact', 'eq', id).limit(1);
    if (x!==artOf(id)||!bx.isConnected) return;
    if (done.error) { bx.textContent='We couldn’t check whether this was already added. Close this panel and try again.'; return; }
    if (done.data && done.data.length) { bx.innerHTML = `<p class="saved" role="status" tabindex="-1">Already added to the Wheel on ${e(new Date(done.data[0].created_at).toLocaleDateString())}.</p>`; bx.firstChild.focus(); return; }
    const ps = x.suggestion.people || [], cs = x.suggestion.changes || [];
    const finds = await Promise.all(ps.map(q => X.sb.rpc('family_find', { p_archive: x.archive_id, p_name: q.name || '' })));
    if (x!==artOf(id)||!bx.isConnected) return;
    if (finds.some(f => f.error)) { bx.textContent = 'We couldn’t check for existing people. Close this panel and try again.'; return; }
    bx.innerHTML = `<fieldset class="wb"><legend>What should be added?</legend>${ps.map((q, i) => { const m = (finds[i].data || []);
      return `<div class="f"><label for="wb-${e(id)}-${e(q.ref)}">${e(q.name || 'No name')}</label><select id="wb-${e(id)}-${e(q.ref)}" data-ref="${e(q.ref)}">
        <option value="">Choose what to do</option><option value="create">Add as a new person</option>${m.map(p => `<option value="link:${e(p.id)}">Same person as ${e(p.name)}${p.parents && p.parents.length ? ', child of ' + e(p.parents.join(' and ')) : ''}</option>`).join('')}
        <option value="skip">Don’t add</option></select></div>`; }).join('')}
      ${cs.length ? `<label class="f chk"><input type="checkbox" id="wbc-${e(id)}"> ${changeLabel(cs, (x.suggestion.anchor || {}).label || 'this person')}</label>` : ''}
      <p class="mut">Nothing is joined together unless you pick it. If you don’t add someone’s parent, their child waits as a grandchild with the parent not named.</p>
      <div class="row"><button type="button" data-wheelapply="${e(id)}">Add to Wheel</button></div><p role="status" id="wbs-${e(id)}"></p></fieldset>`;
    (bx.querySelector('select, input') || bx).focus();
  }
  async function wheelApply(id, btn) {
    const x = artOf(id), bx = document.getElementById('wb-' + id), st = document.getElementById('wbs-' + id); if (!x || !bx) return;
    const missing = [...bx.querySelectorAll('select[data-ref]')].find(s => !s.value);
    if (missing) { st.textContent = 'Choose what to do for each person first.'; missing.focus(); return; }
    const plan = Object.create(null); bx.querySelectorAll('select[data-ref]').forEach(s => { const v = s.value; plan[s.dataset.ref] = v.startsWith('link:') ? { action: 'link', person_id: v.slice(5) } : { action: v }; });
    const cb = document.getElementById('wbc-' + id); if (cb) plan.changes = cb.checked ? 'apply' : 'skip';
    if (!Object.values(plan).some(v => v === 'apply' || (v && v.action && v.action !== 'skip'))) { st.textContent = 'Nothing selected. The Wheel hasn’t changed.'; return; }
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
    if(!a?.keeper||X.arc()?.id!==a.id||decodeURIComponent(location.hash)!=='#a/'+a.code+'/family')return;
    const valid = begin(a,'family');
    if (!valid())return;
    const [inv, con] = await Promise.all([
      sb.from('archive_invitation').select('id, note, email_lock, expires_at, uses, max_uses, revoked_at, created_at, purpose').eq('archive_id', a.id).eq('purpose', 'contribute').order('created_at', { ascending: false }),
      sb.from('archive_contributor').select('*').eq('archive_id', a.id).order('created_at', { ascending: false })]);
    if (!valid()) return;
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
      if (!valid()) return;
      const { data: code, error } = await sb.rpc('create_invitation', { p_archive: a.id, p_purpose: 'contribute', p_email: m, p_days: 30, p_note: n || null });
      if (!valid()) return;
      if (error || !code) { er.textContent = 'That didn’t work. Please try again.'; er.hidden = false; return; }
      const link = `https://fourfrogs.family/join/#${code}`, msg = `Hi${n ? ' ' + n.trim().split(/\s+/)[0] : ''}! Here’s your link to add photos, recipes and memories to our family archive: ${link}\nIt works once, with this email: ${m}. You’ll choose a password, then tap Add something.`;
      family(a, `<section class="box made" id="made" tabindex="-1"><h2>Invite link for ${e(n || m)}</h2><p class="mut">Copy it now: for safety it is shown only once.</p>
        <label for="mkL">Link</label><input id="mkL" type="text" readonly value="${e(link)}"><div class="row"><button type="button" data-copy="mkL">Copy link</button></div>
        <label for="mkM">A message you can send</label><textarea id="mkM" readonly rows="4">${e(msg)}</textarea><div class="row"><button type="button" class="q" data-copy="mkM">Copy message</button></div>
        <p class="mut">Setting it up for them (“just do it for me”)? Open the link on their phone with them and type their email and a password they choose.</p><p id="cpS" class="mut" role="status"></p></section>`).then(() => document.getElementById('made')?.focus());
    });
  }
  document.addEventListener('click', async ev => {
    const t = ev.target.closest('button'); if (!t || !X || !document.querySelector('.famp')) return;
    const a = curArc(), d = t.dataset, stamp=sequence, opEpoch=X.access?.epoch();
    const stillHere=()=>available(opEpoch)&&stamp===sequence && t.isConnected && a?.keeper && X.aal2() &&
      !document.hidden && !document.body.inert && X.arc()?.id===a.id && decodeURIComponent(location.hash)==='#a/'+a.code+'/family';
    if (!stillHere())return;
    if (d.copy) { const el = document.getElementById(d.copy); el.select(); let ok = false; try { await navigator.clipboard.writeText(el.value); ok = true; } catch { try { ok = document.execCommand('copy'); } catch {} } const s = document.getElementById('cpS') || document.getElementById('rcS'); if (s) s.textContent = ok ? 'Copied.' : 'Select the text and copy it.'; }
    if (d.revoke) { const { error } = await X.sb.rpc('revoke_invitation', { p_invitation: d.revoke }); family(a, error ? '<p class="err" role="alert">That didn’t work. Please try again.</p>' : '<p class="saved" role="status">Invite stopped. The link no longer works.</p>'); }
    if (d.stop) { if (t.dataset.sure !== '1') { t.dataset.sure = '1'; t.textContent = `Yes, stop ${d.who} adding`; return; }
      const ok = (await X.sb.rpc('pond_revoke_contributor', { p_contributor: d.stop })).error == null; family(a, ok ? `<p class="saved" role="status">${e(d.who)} can no longer add things. What they already sent is kept.</p>` : '<p class="err" role="alert">That didn’t work. Please try again.</p>'); }
    if (d.rec) { t.disabled = true; const r = await FFF.fn('contribute', { op: 'recovery_link', contributor_id: d.rec }); t.disabled = false; if(!stillHere())return;
      if (!r.ok || !/^https:\/\//.test(r.data.url || '')) { family(a, '<p class="err" role="alert">Couldn’t make a sign-in link. Please try again.</p>'); return; }
      family(a, `<section class="box made" id="made" tabindex="-1"><h2>New sign-in link</h2><p class="mut">Works once. Pass it on privately (text or email to them only). They open it and choose a new password.</p><label for="rcL">Link</label><input id="rcL" type="text" readonly value="${e(r.data.url)}"><div class="row"><button type="button" data-copy="rcL">Copy link</button></div><p id="rcS" class="mut" role="status"></p></section>`).then(() => document.getElementById('made')?.focus()); }
  });

  return { init(x) { X = x; }, invalidate, list, batch, family, newCount };
})();
