/* Wheel Explore + Edit mode run (founder directive 15 Dec 2026). Not served (tools/).
 * The FICTIONAL Mustermann-Vandersample Wheel (archive checkout served as https://fourfrogs.family/mustermann-vandersample/)
 * against database archive "MVW" (platform seed 11; the harness maps the page to it). Georgeson and Harris Wheels are loaded only to check that the shared
 * file shows nothing and asks for nothing there (no real family data goes anywhere).
 *   TARGET=local | sandbox   (see lib.js / ui-run.js header). OUT = screenshots + results.json.
 */
const L = require('./lib.js');
const { fs, path, chromium, TARGET, OUT, AXE, REST, U, results, check, session, rest, open, shot } = L;
const MV = 'f0000000-0000-4000-8000-0000000000c2';
const PAGE = 'https://fourfrogs.family/mustermann-vandersample/wheel.html';
const D = {
  graph: () => rest('/rpc/family_graph', { method: 'POST', body: JSON.stringify({ p_archive: MV }) }),
  byName: async n => (await D.graph()).people.filter(p => p.name === n),
  pid: async legacy => (await D.graph()).people.find(p => p.legacy_id === legacy),
  person: async id => rest('/rpc/family_person', { method: 'POST', body: JSON.stringify({ p_archive: MV, p_person: id }) }),
  art: async () => (await rest(`/contribution_artifact?select=id,batch_id,suggestion,status&archive_id=eq.${MV}&suggestion_kind=eq.add_relative&order=created_at.desc&limit=5`))[0],
  revokeEditor: () => rest(`/archive_membership?archive_id=eq.${MV}&user_id=eq.${U.editor}&status=eq.active`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'ended', ended_at: new Date().toISOString() }) }),
};
async function go(browser, who, aal, opts = {}) {
  const o = await open(browser, who, aal, opts);
  await o.ctx.route(/script\.google\.com|googletagmanager|google-analytics/, r => r.abort());
  o.sbReq = []; o.page.on('request', r => { if (/supabase|local-sb/.test(r.url())) o.sbReq.push(r.url()); });
  await o.page.goto(opts.url || PAGE, { waitUntil: 'load' });
  await o.page.waitForTimeout(who ? 2500 : 1800);
  return o;
}
const slice = async (page, ahn) => { await page.locator(`path.wedge-path[data-ahn="${ahn}"]`).dispatchEvent('click'); await page.waitForTimeout(500); };
const txt = (page, sel) => page.locator(sel).innerText().catch(() => '');
const fill = async (page, sel, v) => { await page.fill(sel, v); await page.waitForTimeout(80); };
const pick = (page, name, val) => page.check(`input[name=${name}][value="${val}"]`);
async function addPerson(page, rel, name, o = {}) {
  if (rel) await page.click(`[data-ffwe-add="${rel}"]`);
  await page.waitForSelector('#ffwe-an'); await fill(page, '#ffwe-an', name); await page.waitForTimeout(450);
  if (o.age) await pick(page, 'ffwe-aa', o.age); if (o.living) await pick(page, 'ffwe-al', o.living);
  if (o.aud && await page.locator(`input[name=ffwe-aw][value=${o.aud}]`).count()) await pick(page, 'ffwe-aw', o.aud);
  if (o.type) await page.selectOption('#ffwe-at', o.type);
  if (o.via !== undefined) await pick(page, 'ffwe-via', o.via);
  if (o.existing) await page.check(`input[name=ffwe-ex][value="${o.existing}"]`);
  await page.click('#ffwe-aok'); await page.waitForSelector('#ffwe-okh, #ffwe-aerr:not(:empty)', { timeout: 15000 });
  return (await txt(page, '#ffwe-okh')) || (await txt(page, '#ffwe-aerr'));
}

(async () => {
  const browser = await chromium.launch();

  // ---------------- signed-out visitor: Explore only, nothing asked of the database
  let v = await go(browser, null);
  await slice(v.page, 5);
  check('E1', !(await v.page.locator('#ffwe-btn').count()) && !v.sbReq.length, 'signed-out visitor: no edit control, no database request', v.sbReq.length + ' requests');
  check('E1b', (await v.page.locator('#dossier-content .ffwe-quiet a.share-open-btn').count()) === 1 && !(await v.page.locator('#dossier-content .wc-l1 > .wc-acts a.share-open-btn, #dossier-content .wc-sec a.share-open-btn').count()),
    'Explore card: "+ Add a date" moved down beside "Know something about…"');
  await shot(v.page, 'e1-explore-visitor-1280');
  await v.ctx.close();

  // ---------------- other roles: right control or none
  for (const [who, aal, want, id] of [['member', 'aal1', 'Suggest changes', 'E2'], ['contrib', 'aal1', 'Suggest changes', 'E3'], ['other', 'aal2', null, 'E4']]) {
    const o = await go(browser, who, aal); const t = await txt(o.page, '#ffwe-btn');
    check(id, want ? t.includes(want) : !(await o.page.locator('#ffwe-btn').count()), `${who}: ${want ? '"' + want + '"' : 'no control'}`, t);
    await o.ctx.close();
  }

  // ---------------- keeper: Edit Wheel, add June's children and grandchild
  let k = await go(browser, 'keeper', 'aal2');
  const bt = await txt(k.page, '#ffwe-btn');
  const inBar = await k.page.evaluate(() => !!document.querySelector('#wh-bar .tlb-row > #ffwe-btn'));
  check('E5', bt.includes('Edit Wheel') && inBar, 'keeper: "Edit Wheel" sits with the Wheel controls', bt);
  await slice(k.page, 4);
  const before = await k.page.evaluate(() => ({ sel: state.selectedAhn, root: state.rootAhn, tf: (document.querySelector('#chart-container svg g') || {}).getAttribute ? document.querySelector('#chart-container svg g').getAttribute('transform') : '' }));
  await k.page.click('#ffwe-btn');
  check('E5b', await k.page.evaluate(() => document.body.classList.contains('ffwe-on') && document.getElementById('ffwe-btn').getAttribute('aria-pressed') === 'true' && getComputedStyle(document.getElementById('ffwe-tag')).display !== 'none'),
    'Edit mode is unmistakable: pressed control, "Editing" tag, coloured edge');
  await slice(k.page, 5);
  await k.page.waitForSelector('#ffwe-name');
  const f0 = await k.page.evaluate(() => ({ n: document.getElementById('ffwe-name').value, b: document.getElementById('ffwe-bdate').value, p: document.getElementById('ffwe-bplace').value }));
  check('E6', f0.n === 'June Lefaux' && /1921/.test(f0.b) && /St\. Louis/.test(f0.p), 'tapping June opens her edit panel on the Wheel page, filled in', JSON.stringify(f0));
  await shot(k.page, 'e6-edit-panel-june-1280');
  let m = await addPerson(k.page, 'child', 'Robin Mustermann', { age: 'adult', living: 'living', aud: 'family' });
  check('E7', /Robin was added as June’s child/.test(m), 'keeper adds Robin as June\'s child', m);
  await shot(k.page, 'e7-added-robin-1280');
  await k.page.click('#ffwe-n1');
  m = await addPerson(k.page, null, 'Kit Mustermann', { age: 'minor', living: 'living' });
  check('E7b', /Kit was added as Robin’s child/.test(m), 'right away: "Add Robin\'s child" adds Kit', m);
  await k.page.click('#ffwe-n2');
  m = await addPerson(k.page, null, 'Lee Mustermann', { age: 'adult', living: 'living', aud: 'family' });
  check('E7c', /Lee was added as June’s child/.test(m), '"Add another child of June" adds Lee', m);
  const june = await D.pid('P200'), g1 = await D.graph();
  const robin = g1.people.find(p => p.name === 'Robin Mustermann'), kit = g1.people.find(p => p.name === 'Kit Mustermann'), lee = g1.people.find(p => p.name === 'Lee Mustermann');
  check('E7d', robin && kit && lee && g1.links.some(l => l.parent === june.id && l.child === robin.id) && g1.links.some(l => l.parent === robin.id && l.child === kit.id)
    && g1.links.some(l => l.parent === june.id && l.child === lee.id) && kit.audience === 'keepers', 'saved in the database: June→Robin→Kit, June→Lee; Kit (under 18) private to keepers');
  // grandchild with the parent not known
  await k.page.click('#ffwe-n3'); await k.page.waitForSelector('#ffwe-name');
  m = await addPerson(k.page, 'grandchild', 'Wren Mustermann', { via: '' });
  check('E7e', /Wren was added as June’s grandchild, waiting for a parent/.test(m), 'grandchild with the parent not known waits; never made June\'s child', m);
  const g2 = await D.graph(), wren = g2.people.find(p => p.name === 'Wren Mustermann');
  check('E7f', wren && !g2.links.some(l => l.child === wren.id) && g2.claims.some(c => c.descendant === wren.id && c.ancestor === june.id), 'Wren: open claim under June, no parent link');

  // facts: edit work, add a source; earlier value kept
  await k.page.click('#ffwe-n3'); await k.page.waitForSelector('#ffwe-name');
  await fill(k.page, '#ffwe-job', 'School nurse'); await fill(k.page, '#ffwe-source', 'Her nursing badge');
  await k.page.click('#ffwe-save'); await k.page.waitForFunction(() => /Saved/.test((document.getElementById('ffwe-st') || {}).textContent || ''), null, { timeout: 15000 });
  const pj = await D.person(june.id);
  check('E8', pj.facts.some(f => f.kind === 'occupation' && f.value === 'School nurse' && f.note === 'Her nursing badge') && pj.facts.some(f => f.kind === 'source'), 'Save changes: work + where it is from saved');
  // birth date disagreement
  await fill(k.page, '#ffwe-bdate', '4 June 1921'); await k.page.check('#ffwe-keepb'); await k.page.click('#ffwe-save');
  await k.page.waitForFunction(() => /Saved/.test((document.getElementById('ffwe-st') || {}).textContent || ''), null, { timeout: 15000 });
  await fill(k.page, '#ffwe-bdate', '5 June 1921'); await k.page.click('#ffwe-save');
  await k.page.waitForFunction(() => /Saved/.test((document.getElementById('ffwe-st') || {}).textContent || ''), null, { timeout: 15000 });
  const pj2 = await D.person(june.id);
  check('E8b', pj2.facts.filter(f => f.kind === 'birth').length === 1 && pj2.earlier >= 1, 'a later correction supersedes; earlier versions kept, not deleted', 'earlier ' + pj2.earlier);

  // unsaved changes are never lost by a tap
  await fill(k.page, '#ffwe-detail', 'Loved the county fair');
  await slice(k.page, 4);
  const g = await k.page.evaluate(() => ({ guard: !document.getElementById('ffwe-guard').hidden, still: document.getElementById('ffwe-name') && document.getElementById('ffwe-name').value, sel: state.selectedAhn }));
  check('E9', g.guard && g.still === 'June Lefaux' && g.sel === 5, 'tapping another person with unsaved changes asks first and stays on June', JSON.stringify(g));
  await k.page.reload({ waitUntil: 'load' }); await k.page.waitForTimeout(2500);
  await k.page.click('#ffwe-btn'); await slice(k.page, 5); await k.page.waitForSelector('#ffwe-detail');
  check('E9b', (await k.page.inputValue('#ffwe-detail')) === 'Loved the county fair', 'after a reload the unsaved words come back');
  await k.page.click('#ffwe-undo'); await k.page.waitForSelector('#ffwe-detail');
  check('E9c', (await k.page.inputValue('#ffwe-detail')) === '', '"Discard changes" clears them');

  // Done editing: back to Explore, same person, same zoom and branch
  await slice(k.page, 4); await k.page.waitForSelector('#ffwe-name');
  await k.page.click('#ffwe-done'); await k.page.waitForTimeout(600);
  const after = await k.page.evaluate(() => ({ on: document.body.classList.contains('ffwe-on'), card: !!document.querySelector('#dossier-content .wc-card'), sel: state.selectedAhn, root: state.rootAhn }));
  check('E10', !after.on && after.card && after.sel === 4 && after.root === before.root, '"Done editing": back to exploring Walt\'s card, same Wheel', JSON.stringify(after));
  await slice(k.page, 5);
  const kidsTxt = await txt(k.page, '#dossier-content .wc-children');
  check('E11', /Robin Mustermann/.test(kidsTxt) && /Lee Mustermann/.test(kidsTxt), 'Explore: June\'s Children list shows Robin and Lee from the family record', kidsTxt.replace(/\n/g, ' / ').slice(0, 140));
  await shot(k.page, 'e11-explore-june-children-1280');

  // parents, siblings, partners, other relatives, empty slot
  await k.page.click('#ffwe-btn'); await slice(k.page, 4); await k.page.waitForSelector('#ffwe-name');
  await k.page.click('[data-ffwe-add="partner"]'); await fill(k.page, '#ffwe-an', 'June Lefaux'); await k.page.waitForTimeout(700);
  const jm = await k.page.locator(`input[name=ffwe-ex][value="${june.id}"]`).count();
  m = await addPerson(k.page, null, 'June Lefaux', { existing: june.id, type: 'marriage' });
  check('E12', jm === 1 && /June was added as Walter’s partner|June was added as Walt’s partner|added as .*partner/.test(m), 'partner: "Is this someone already in the family?" links June, no second June', m);
  await k.page.click('#ffwe-n3'); await k.page.waitForSelector('#ffwe-name');
  m = await addPerson(k.page, 'sibling', 'Hilda Mustermann', { living: 'deceased', age: 'adult', via: 'all' });
  const walt = await D.pid('P100'), pw = await D.person(walt.id);
  check('E12b', pw.siblings.some(s => s.name === 'Hilda Mustermann'), 'sibling with the same parents: Hilda is Otto and Clara\'s child', m);
  await k.page.click('#ffwe-n3'); await k.page.waitForSelector('#ffwe-name');
  m = await addPerson(k.page, 'other', 'Lotte Brandt', { type: 'cousin', living: 'deceased' });
  const pw2 = await D.person(walt.id);
  check('E12c', pw2.claims.some(c => c.label === 'cousin' && c.name === 'Lotte Brandt'), 'another relative (cousin) kept as a relation, not a parent link', m);
  // an empty slot: Sam & Theo's private parents aside, find a person whose father is not found yet
  // this example Wheel is complete to the depth shown, so open a "not found yet" parent slot one ring further out
  const emptyAhn = await k.page.evaluate(() => Object.keys(ANCESTORS).map(Number).map(a => a * 2).find(a => !ANCESTORS[a] && !ANCESTORS[Math.floor(a / 2)].private && Math.floor(a / 2) > 7));
  if (emptyAhn) {
    await k.page.evaluate(a => selectAncestor(a, true), emptyAhn); await k.page.waitForSelector('#ffwe-an');
    const childLeg = await k.page.evaluate(a => ANCESTORS[Math.floor(a / 2)].pid, emptyAhn);
    m = await addPerson(k.page, null, 'Unknown-test Parent', { living: 'deceased', type: 'biological_parent' });
    const cp = await D.person((await D.pid(childLeg)).id);
    check('E12d', cp.parents.some(p => p.name === 'Unknown-test Parent'), 'an empty slot offers "Add X\'s father/mother" and saves the parent link', 'slot ' + emptyAhn + ' ' + m);
  } else check('E12d', false, 'empty slot found on the Wheel');
  check('E13', !k.errs.length, 'no page errors for the keeper', k.errs.slice(0, 2).join(' | '));
  // keyboard: Tab reaches the control; Escape closes an add form and returns focus
  await k.page.click('#ffwe-done').catch(() => {});
  await k.ctx.close();

  // ---------------- sign out and back in: everything is still there
  k = await go(browser, 'keeper', 'aal2');
  await k.page.click('#ffwe-btn'); await slice(k.page, 5); await k.page.waitForSelector('#ffwe-name');
  const back = await k.page.evaluate(() => ({ job: document.getElementById('ffwe-job').value, kids: [...document.querySelectorAll('.ffwe ul.fam li')].map(l => l.textContent).join('|') }));
  check('E14', back.job === 'School nurse' && /Robin Mustermann/.test(back.kids) && /Lee Mustermann/.test(back.kids) && /Wren Mustermann/.test(back.kids), 'after signing out and back in: changes and new people are there', JSON.stringify(back).slice(0, 160));
  // keyboard
  await k.page.click('[data-ffwe-add="child"]'); await k.page.keyboard.press('Escape');
  check('E15', await k.page.evaluate(() => !document.querySelector('.ffwe .addf') && document.activeElement && document.activeElement.getAttribute('data-ffwe-add') === 'child'), 'keyboard: Escape closes the add form and returns focus to its button');
  await k.page.focus('#ffwe-btn'); await k.page.keyboard.press('Enter'); await k.page.waitForTimeout(300);
  check('E15b', await k.page.evaluate(() => !document.body.classList.contains('ffwe-on')), 'keyboard: Enter on "Done editing" returns to Explore');
  await k.page.keyboard.press('Enter'); await k.page.waitForTimeout(200); await slice(k.page, 5); await k.page.waitForSelector('#ffwe-name');
  if (fs.existsSync(AXE)) {
    await k.page.addScriptTag({ path: AXE });
    const ax = await k.page.evaluate(async () => (await axe.run(document.querySelector('.ffwe'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(x => x.id + ':' + x.nodes.length));
    check('E16', !ax.length, 'axe (WCAG 2.2 AA rules) on the edit panel: no violations', ax.join(', '));
  } else check('E16', false, 'axe available');
  await k.ctx.close();

  // ---------------- contributor: same panel, ends in "Send for review"
  const c = await go(browser, 'contrib', 'aal1');
  await c.page.click('#ffwe-btn'); await slice(c.page, 5); await c.page.waitForSelector('#ffwe-name');
  check('E17', (await txt(c.page, '#ffwe-save')) === 'Send for review' && /Suggest changes for June/.test(await txt(c.page, '#ffwe-h')), 'contributor gets the same panel, ending in "Send for review"');
  m = await addPerson(c.page, 'child', 'Max Mustermann', { age: 'adult', living: 'living' });
  check('E17b', /Max is in your suggestion as June’s child/.test(m), 'nothing saved yet: Max is in the suggestion', m);
  await c.page.click('#ffwe-n1'); m = await addPerson(c.page, null, 'Pip Mustermann', { age: 'minor', living: 'living' });
  await c.page.click('#ffwe-n3'); await fill(c.page, '#ffwe-job', 'Army nurse and school nurse'); await fill(c.page, '#ffwe-source', 'I am her niece');
  await c.page.click('#ffwe-save'); await c.page.waitForSelector('.ffwe .ok b', { timeout: 20000 });
  const rc = await txt(c.page, '.ffwe .ok b');
  const a = await D.art();
  check('E17c', /^[A-Z0-9-]{4,}/.test(rc) && a && a.suggestion.v === 2 && a.suggestion.people.length === 2 && a.suggestion.changes.length >= 1 && !(await D.byName('Max Mustermann')).length,
    'Send for review: real receipt, one item with Max → Pip and the change; nothing on the Wheel yet', rc);
  await shot(c.page, 'e17-contributor-sent-1280');
  check('E17d', !c.sbReq.some(u => /family_graph|family_person|person_fact/.test(u)), 'the contributor\'s page never reads the family record');
  await c.ctx.close();

  // ---------------- keeper review in the Frog Pond, then Add to Wheel
  const pk = await go(browser, 'keeper', 'aal2', { url: `https://fourfrogs.family/account/#a/MVW/pond/${a.batch_id}` });
  await pk.page.waitForSelector(`#art-${a.id} .chain`, { timeout: 20000 });
  const ch = await txt(pk.page, `#art-${a.id} .sugg`);
  check('E18', /Changes for June/.test(ch) && /Max Mustermann/.test(ch) && /Pip Mustermann/.test(ch) && /I am her niece/.test(ch), 'Pond shows the change, the chain and the source', ch.replace(/\n/g, ' / ').slice(0, 160));
  await pk.page.click(`#art-${a.id} [data-act=accept]`); await pk.page.waitForSelector(`[data-wheelopen="${a.id}"]`);
  await pk.page.click(`[data-wheelopen="${a.id}"]`); await pk.page.waitForSelector(`#wbc-${a.id}`);
  const choices = pk.page.locator(`#wb-${a.id} select[data-ref]`);
  check('E18a', (await choices.count()) === 2 && (await choices.evaluateAll(xs => xs.every(x => !x.value))), 'no new or existing person preselected');
  for (const choice of await choices.all()) await choice.selectOption('create');
  await pk.page.check(`#wbc-${a.id}`); await pk.page.click(`[data-wheelapply="${a.id}"]`); await pk.page.waitForSelector(`#wb-${a.id} .saved`);
  const pj3 = await D.person(june.id), g3 = await D.graph(), max = g3.people.find(p => p.name === 'Max Mustermann'), pip = g3.people.find(p => p.name === 'Pip Mustermann');
  check('E18b', max && pip && g3.links.some(l => l.parent === june.id && l.child === max.id) && g3.links.some(l => l.parent === max.id && l.child === pip.id)
    && pj3.facts.some(f => f.kind === 'occupation' && f.value === 'Army nurse and school nurse'), 'accepted and applied: Max and Pip on June\'s branch, change recorded');
  await shot(pk.page, 'e18-pond-applied-1280');
  await pk.ctx.close();

  // ---------------- revoked keeper mid-edit
  const ed = await go(browser, 'editor', 'aal2');
  await ed.page.click('#ffwe-btn'); await slice(ed.page, 5); await ed.page.waitForSelector('#ffwe-name');
  await D.revokeEditor();
  await fill(ed.page, '#ffwe-detail', 'Should not save'); await ed.page.click('#ffwe-save');
  await ed.page.waitForFunction(() => /rights may have changed/.test((document.getElementById('ffwe-st') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
  const pj4 = await D.person(june.id);
  check('E19', /rights may have changed/.test(await txt(ed.page, '#ffwe-st')) && !pj4.facts.some(f => f.value === 'Should not save'), 'keeper revoked while editing: save refused, told plainly, nothing written');
  await ed.ctx.close();

  // ---------------- phone
  const ph = await go(browser, 'keeper', 'aal2', { ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } });
  const phb = await ph.page.evaluate(() => { const b = document.getElementById('ffwe-btn'); return b && b.parentNode.id; });
  await ph.page.click('#ffwe-btn'); await slice(ph.page, 5); await ph.page.waitForSelector('#ffwe-name');
  const sw = await ph.page.evaluate(() => document.documentElement.scrollWidth);
  const small = await ph.page.evaluate(() => [...document.querySelectorAll('.ffwe button, .ffwe input[type=text], #ffwe-btn')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).map(b => b.id || b.textContent.trim()).slice(0, 5));
  check('E20', phb === 'wh-toggle-row' && sw <= 390, 'phone: the control sits on the always-visible row; no sideways scroll', phb + ' ' + sw);
  check('E20b', !small.length, 'phone: edit controls at least 44 px tall', small.join(', '));
  await shot(ph.page, 'e20-phone-edit-390');
  await ph.ctx.close();

  // 06 F-we-a: phone + Bigger text, a person's card is already open as a sheet. The control must still be
  // reachable (moved into the sheet), a real tap must hit it, and it goes back to the row when the sheet closes.
  for (const w of [390, 320]) {
    const bt = await go(browser, 'keeper', 'aal2', { ctx: { viewport: { width: w, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, init: () => { try { localStorage.setItem('ff-bigger-text', '1'); } catch (e) {} } });
    await bt.page.evaluate(() => document.documentElement.classList.add('ff-big'));
    await slice(bt.page, 5); await bt.page.waitForTimeout(400);
    const hit = await bt.page.evaluate(() => {
      const b = document.getElementById('ffwe-btn'); if (!b) return { ok: false, why: 'no button' };
      const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { ok: !!el && (el === b || b.contains(el)), host: b.parentNode.id, h: Math.round(r.height), inView: r.top >= 0 && r.bottom <= innerHeight, sw: document.documentElement.scrollWidth };
    });
    let tapped = false;
    try { await bt.page.tap('#ffwe-btn', { timeout: 4000 }); await bt.page.waitForSelector('#ffwe-name', { timeout: 5000 }); tapped = true; } catch (e) {}
    check('E20c' + w, hit.ok && hit.inView && hit.h >= 44 && hit.sw <= w && tapped, `phone ${w} + Bigger text, card open: Edit Wheel visible on the sheet, tap reaches it, edit panel opens for the same person`, JSON.stringify(hit) + ' tapped=' + tapped);
    if (w === 320) await shot(bt.page, 'e20c-phone-bigger-card-open-320');
    await bt.page.tap('#ffwe-btn').catch(() => {}); await bt.page.waitForTimeout(300);
    await bt.page.evaluate(() => { const c = document.getElementById('close-dossier-mobile') || document.getElementById('close-dossier'); if (c) c.click(); });
    await bt.page.waitForTimeout(600);
    const back = await bt.page.evaluate(() => { const b = document.getElementById('ffwe-btn'); return b && b.parentNode.id; });
    check('E20d' + w, back === 'wh-toggle-row' && !(await bt.page.locator('#ffwe-sheetrow').count()), `phone ${w}: card closed, control back on the toggle row`, back);
    await bt.ctx.close();
  }

  // ---------------- G1 QC §2: name edits keep the cursor and accented characters (incl. the live match search)
  {
    const ac = await go(browser, 'keeper', 'aal2');
    await ac.page.click('#ffwe-btn'); await slice(ac.page, 5); await ac.page.waitForSelector('#ffwe-name');
    const caret = async (sel, start, text, at) => {
      await ac.page.fill(sel, start); await ac.page.focus(sel);
      await ac.page.evaluate(([s, a]) => { const e = document.querySelector(s); e.setSelectionRange(a, a); }, [sel, at]);
      await ac.page.keyboard.type(text, { delay: 40 }); await ac.page.waitForTimeout(900);
      return ac.page.evaluate(s => { const e = document.querySelector(s); return { v: e.value, c: e.selectionStart, f: document.activeElement === e }; }, sel);
    };
    const r1 = await caret('#ffwe-name', 'Jos Mller', 'é Ž', 3);
    await ac.page.click('[data-ffwe-add="child"]'); await ac.page.waitForSelector('#ffwe-an');
    const r2 = await caret('#ffwe-an', 'Zo Nuez', 'ë Ñ', 2);
    const nfc = s => s.normalize('NFC');
    await ac.page.fill('#ffwe-an', 'Pen\u0303a'); await ac.page.waitForTimeout(900);
    const sent = []; ac.page.on('request', r => { if (/family_find/.test(r.url())) sent.push(r.postData() || ''); });
    await ac.page.type('#ffwe-an', ' '); await ac.page.waitForTimeout(1200);
    check('E22c', sent.length && sent.every(b => JSON.parse(b).p_name === 'Pe\u00f1a'), 'a name typed with a combining accent is searched in one form (NFC)', sent.join(' | '));
    check('E22', r1.v === nfc('José Ž Mller') && r1.c === 6 && r1.f, 'name edit: typing accents mid-name keeps the characters, the cursor and focus', JSON.stringify(r1));
    check('E22b', r2.v === nfc('Zoë Ñ Nuez') && r2.c === 5 && r2.f, 'add-person name: live match search does not move the cursor or drop accents', JSON.stringify(r2));
    await ac.ctx.close();
  }

  // ---------------- the two family archives: the shared file is there, shows nothing, asks nothing
  for (const [repo, id] of [['georgeson-hiam', 'E21'], ['harris-ledford-archive', 'E21b']]) {
    for (const who of [null, 'keeper']) {
      const o = await go(browser, who, 'aal2', { url: `https://fourfrogs.family/${repo}/wheel.html` });
      const loaded = await o.page.evaluate(() => !!window.FFWheelEdit);
      const famReq = o.sbReq.filter(u => /family_|person_fact/.test(u));
      check(id + (who ? 'k' : 'v'), loaded && !(await o.page.locator('#ffwe-btn').count()) && !famReq.length && !o.errs.some(x => /ff-wheel-edit/.test(x)),
        `${repo} Wheel, ${who || 'signed out'}: edit layer loaded, no control (no editable record there yet), no family request`);
      await o.ctx.close();
    }
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ target: TARGET, at: new Date().toISOString(), results }, null, 1));
  console.log(`${results.filter(r => r.ok).length}/${results.length} PASS`);
})().catch(x => { console.error(x); process.exit(1); });
