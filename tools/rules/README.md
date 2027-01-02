# Standing rules, checked on every pull request

Halley, 30 Dec 2026: "it feels like all the rules we built are not being paid attention to upon new changes". The rules
existed, but most checks had to be remembered and run by hand. Now GitHub runs them on every pull request in the three
archives and the main site, and a pull request that breaks one turns red.

| Rule | Halley's words or source | Checked by | Proven on (fails before, passes after) |
|---|---|---|---|
| **STAGE** The Wheel, map or picture keeps its size and place while you step through | "should NOT change as you navigate" (30 Dec); fixed rule (13 Dec) | standing_rules.js | gh 338, live 31 Dec: fails (the Wheel changes by 44 px at 1400 wide). gh 364: passes on computers |
| **BUTTONS** A control never moves or resizes while you step through | "I HATE MOVING BUTTONS" (30 Dec) | standing_rules.js, nav_position_check.js, nav_controls_check.js | gh 318: the Tag button slid 206 px before, not after. Header, 31 Dec: at 320 px with Bigger text the family name flickered by itself; fails before, passes after |
| **ROW** Buttons side by side match | 30 Dec, Discoveries | standing_rules.js | gh 368: fails before, passes after |
| **REPEAT** No words that repeat what a control shows | "the chart should tell you what it is" (30 Dec) | standing_rules.js | live 31 Dec: fails; gh 364: passes |
| **TEXT** Nothing under 15 px | 26 Dec | standing_rules.js, text_floor_26dec.py | gh 299: 14 px before, none after |
| **HEAD** No page heading over 20 px; content does not slide down the page | 13 and 14 Dec | standing_rules.js, compact_header_check.js | main site 213: /app/ 22 px before, passes after |
| **ASK** No questions outside Family Mysteries, hide and seek and Help | 25 Dec | no_questions_25dec.py, standing_rules.js | gh 345 put six back on 30 Dec: fails; the version before it: passes |
| **ID** No internal numbers or process notes | 12 Dec | visitor_text.py, standing_rules.js | 31 Dec test: a record number put on Family Mysteries fails |
| **SAME** The three archives stay the same | 11 Dec | existing_checks.js | gh 364 without its two partners fails; with them, passes |
| **TAP** 44 px, nothing on top | Bible 09, 06 | standing_rules.js | new breaks only; the older small ones are listed |
| **SAYS** The pull request says what moves or looks different, and the rule it touches | 30 Dec | existing_checks.js, standing_rules.js | 31 Dec test: "nothing" fails when something moved, passes when nothing did |
| **NAMES** Names keep whole in every script; no lone initials, doubled or invented surnames | 31 Dec; "The short name the family chose" (1 Jan 2027) | names_lead_test.js (archives), search_scripts_check.js (main site) | search_scripts_check: 5 failures on the file before main site 273, none after |
| **ELSEWHERE** A change to how names, dates, places or sharing work says what a family elsewhere could lose | Teach Us: "Show it when a change is affected" (1 Jan 2027) | existing_checks.js | main site 273 and gh 391: red without the line, green with it. Main site 274 (app links): not asked |
| **HEADS** No picture frame cuts off a head | "no bad cropping like this should happen" (2 Jan 2027) | heads_check.js, picture_heads_2jan.py (archives) | live 2 Jan, with the marks added: 80 places fail (mv 51, gh 18, hl 11); with the fix, none |
| Words, links, versions, places, private things | each script's own header | the scripts in each archive's tools/ | |

Every other `tools/` script with `--check` in an archive runs too. If one passes on the live version and not on the change, it is
listed as "an earlier fix may have been undone".

**Only a new break turns a pull request red.** A break that is already live is listed. If the change touches that very thing
and it is still wrong afterwards, it counts as new: whoever changes it leaves it right.

**Every pull request carries two lines**, and 06's verdict and the publish card repeat them:

    What moves or looks different: the picker moves to its own row under Depth; the Wheel is 10 px shorter
    Standing rule it touches: the Wheel never changes size

Each run prints the measured list, so the line is copied from it, not remembered.

A change to how names, dates, places or sharing work carries a third. The check asks for it only then, and never for data, tools or
version stamps. "Nothing, because ..." is a fair answer:

    What a family elsewhere could lose: a Tamil initial could be shown as if it were someone's name; this keeps it with the name

**An exception** is one line in the pull request, with Halley's own go-ahead. It is printed on every run and 06 confirms it:

    Rule exception: STAGE. Halley, 31 Dec: "her words"

**Anything that would turn a pull request red is looked at twice**, on both versions, and counts only if it is there both times.
What was seen once is listed, so a real fault that comes and goes is still visible.
The older scripts are run a second time too. A complaint there is the page and the rule, not the words the page showed, so a changed
footer word does not make an old complaint new. For the main site's header script the log names the page address and the rule.

**Which result counts:** the one called "Standing rules" (in the archives "rules / Standing rules"). It is green only when all
five parts are. A pull request that conflicts with main gets no run at all until the conflict is fixed, so its result stays
"waiting". A pull request that changes these rules is checked by its own version of them; the run says so, and 06 reads it.

**After a change here is published**, move the pin in the three archives (both lines) to the commit on main, never to a commit on a
branch: a branch commit can disappear and would take every archive's check with it.

**By hand**, from this repository, with the archives checked out beside it:

    node tools/rules/standing_rules.js --site gh --base LIVE --head CHANGE            # LIVE and CHANGE are checkouts
    node tools/rules/standing_rules.js --site gh --head LIVE --only "Wheel"           # everything wrong today
    node tools/rules/existing_checks.js --site gh --base LIVE --head CHANGE --part quick

**A new standing rule** is not done until it is here: add it to one of the scripts, run it on the version that broke it (it
must fail) and on the fix (it must pass), and add the row above. Then move the pinned commit in the three archives'
`.github/workflows/standing-rules.yml`.

The Wheel is also walked before its fonts arrive, because wider letters must not push it. A page that will not open, a button that
is gone or a copy that is missing counts as "could not be checked", never as a pass.

**A new picture** needs one line in the archive's tools/picture_heads.json: where the heads are, or that nobody is in it. Look at the
picture; face finders took a forearm for a face. Until then it is shown whole and the check is red. HEADS can't see family-only
pictures that load from the private store.

**Not measured by a machine:** whether words are compelling, whether a page has a point of view, Safari, Firefox, real phones,
and screen readers. 06 still looks at those. The logs are public, so nothing here prints page text or anyone's name.
