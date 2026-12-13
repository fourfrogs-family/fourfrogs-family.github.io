# Shared archive engine

Served once from fourfrogs.family at `/assets/engine/<version>/` (Halley's card, 12 Dec 2026;
CTO conditions; URL plan U12 by 00b). v1.0.0 = ff-footer.js, family-lines.js, tree-list.js,
journeys.js, journeys.css, forms.css. Brand migrations pages keep their own migrations/journeys.css.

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

## v1.0.1 (13 Dec 2026)
journeys.js only (the other five files are byte-identical to v1.0.0). Move cards no longer show
"How: Not recorded" and no longer repeat "The way: Our best guess, drawn dotted." on every card;
the map key explains the dotted line once. Founder request, 13 Dec 2026.
