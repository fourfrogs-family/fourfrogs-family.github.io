# Shared archive engine

Served once from fourfrogs.family at `/assets/engine/<version>/` (Halley's card, 12 Dec 2026;
CTO conditions; URL plan U12 by 00b). v1.0.0 = ff-footer.js, family-lines.js, tree-list.js,
journeys.js, journeys.css, forms.css. Brand migrations pages keep their own migrations/journeys.css.
v1.9.1 (16 Dec 2026) = add-relative.js only (v1.8.0's copy plus one question): adding a "Brother or sister" asks "Do they have the
same parents as …?" (both / only one, by name when the card knows both parents / not sure; nothing chosen = not sure), so a
half-sibling is never taken for a full one (G1 QC brief §1, 15 Dec). The answer goes to the keeper as `sharedParents` and as a
line in the note. Archives point only their add-relative.js at v1.9.1; every other engine file keeps its version.
v1.7.4 (15 Dec 2026) = v1.7.3 with one map-layers.js change: Play only ever plays what is picked under "Show on map"
(Halley 15 Dec: four journeys picked, Play seemed to play them all). A journey's card plays that journey; the list's
"Play all N" plays every picked journey in date order; the map's own play button does the same while anything is picked.
While one plays, everything else on the map fades back.
v1.7.2 (14 Dec 2026) = v1.7.1 with one branch-share.js change: under ?share= the maps are cut to the shared branches
too (journey pages' JM_DATA and the Map of moves layers, FF_MAP_LAYERS); a layer left empty leaves the Show on map menu.
v1.7.1 (14 Dec 2026) = v1.7.0 with one map-layers.js change: showing a journey no longer switches the map to the Four Frogs
style; the map keeps whichever style is selected (Halley 14 Dec).
v1.7.0 (14 Dec 2026) = v1.6.1 with one ff-footer.js change: footer adds Prices (brand and archives); a real family's
archive (not mustermann-vandersample) shows "Want one for your family?" -> /family-and-friends/ in place of Join the waitlist.
v1.6.1 (14 Dec 2026) = v1.6.0 + two Council map-review repairs (14 Dec): journeys.js opens a chosen journey's story
without moving it, Play starts it (M09); map-layers.js raises the bar that holds the "Show on map" menu while it is open,
so the story strip can't cover it (M01).

v1.6.0 (14 Dec 2026) = v1.5.1 unchanged + map-layers.js + ff-land.json: the Map of moves gets a "Four Frogs" map style
(green land on a purple sea, the journey maps' look; land outline from Natural Earth, public domain, drawn on the visitor's
screen, no tiles) and "Show on map", which lays every journey map and the graveyards over the family lines, with a list
beside the map, a card per journey and Play (Halley, 13-14 Dec 2026: "move onto the main map"; card A step 2). Each archive
writes its data with tools/map_layers_14dec.js and wires storymap.html with tools/finds_nav_13dec.py (section 6).
v1.3.0 (13 Dec 2026) = v1.2.1 + place-names.js: one way to show a place in every archive (Halley: place names break
what should be sitewide rules). FFPlace.short() for cards, map lines and lists ("Doyon, North Dakota"); FFPlace.full() for a
person's facts (keeps today's name in brackets). One name, no "A / B"; Township, County and states spelled out; town then state
(U.S.) or country/region (elsewhere), the Calendar's rule. journeys.js uses it when the page loads place-names.js in its head.
Display only: data and sources keep the record's spelling. Each archive wires it with tools/place_names_install.py.
v1.2.1 (13 Dec 2026) = v1.2.0 with no "Showing the … branches" banner on share links (Halley: "header needs to go away").
v1.1.0 (13 Dec 2026) = v1.0.1 (brand PR 92) unchanged + branch-share.js: "share just these branches" (Halley: the whole
archive with just two branches, for cousins). A link `<archive>/?share=hiam,berg` cuts every page down to
those branches for the visit; the home page's "Share just some branches" box makes the link. Each archive
wires its pages with its own tools/branch_share_install.py. It tidies, it does not lock: the full archive
stays public at its usual address.
v1.2.0 (13 Dec 2026) = v1.1.0 unchanged + add-relative.js: "+ Add a child" and "+ Add a relative" on a
person's Wheel card (Halley: add a child, mother, grandma, grandchild, also when one of the grandchild's
parents is not known). It opens one card on the same page and sends a suggestion to the keeper's review
sheet (Apps Script kind "person", Code.gs version 4); nothing on the site changes by itself. Without
data-endpoint it is a practice form. Each archive wires it with its own tools/add_relative_install.py.

Rules
- A published version is never edited. A fix ships as a new folder (v1.0.1, v1.1.0 …).
- Each repo moves to a new version in its own small PR:
  `python3 -I tools/engine/pin_engine.py <repo-dir> <version>` (`--check` reports only).
- Merge the brand repo first and wait until Pages serves the new folder before merging archives.
- 06 tests one release across all three archives. C7 runs the condition report
  (handbook tools/c7-live-check) after merge.
- The archives no longer hold their own copies (removed 12 Dec 2026). Older one-shot port tools
  (tools/storymap/pages_lines*.py, tools/forms_port_12dec.py, tools/across_page_12dec.py) still
  write local file names or copy files: after any rerun, delete copied engine files and run
  pin_engine.py. tools/ff_footer_install.py is retired.
