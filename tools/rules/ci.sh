#!/usr/bin/env bash
# One part of the standing rules check on GitHub (called by .github/workflows/standing-rules.yml). SITE, PART, REF and BODY
# come in as environment variables, never pasted into a command.
set -uo pipefail
W=$PWD/get; R=$W/rules/tools/rules; ORG=https://github.com/fourfrogs-family
declare -A NAME=([gh]=georgeson-hiam [hl]=harris-ledford-archive [mv]=mustermann-vandersample [brand]=fourfrogs-family.github.io)
die() { echo "::error title=Standing rules::$1"; exit 2; }
N=${NAME[$SITE]:-}; [ -n "$N" ] || die "unknown site"
printf '%s' "$BODY" > "$W/body.txt"
git -C "$W/change" rev-parse -q --verify HEAD^2 >/dev/null || die "this is not a pull request merged onto main"
mkdir -p "$W/head" "$W/base"
git -C "$W/change" worktree add -q --detach "$W/head/$N" HEAD && git -C "$W/change" worktree add -q --detach "$W/base/$N" HEAD^1 || die "could not lay out the two versions"
H=$W/head/$N; B=$W/base/$N
get() { git clone -q --depth 1 "$ORG/${NAME[$1]}" "$W/$2/${NAME[$1]}" || die "could not fetch ${NAME[$1]}"; }
browser() { (cd "$W" && npm init -y >/dev/null && npm i --silent --no-audit --no-fund --ignore-scripts playwright@1.63.0 && npx playwright install chromium >/dev/null) || die "could not install the browser"; }
out=$W/out.txt; code=0
OWN=$( [ "$SITE" = brand ] && git -C "$W/change" diff --name-only HEAD^1 HEAD -- tools/rules .github/workflows/standing-rules.yml || true)
if [ -n "$OWN" ]; then   # this change is judged by its own version of the rules, so a person has to look
  echo "::warning title=Rules changed in this pull request::It is checked by its own version of the rules. 06 reads the changes to: $(echo $OWN)"
  echo "**Rules changed in this pull request.** It is checked by its own version of them, so 06 reads the changes to: $(echo $OWN)" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
fi
look() { node "$R/standing_rules.js" --site "$SITE" --base "$B" --head "$H" --body "$W/body.txt" --all "$@"; }
if [ "$SITE" = brand ]; then
  # the shared engine draws the archives' pages, so they are opened with it too, but only when it changed
  ENGINE=$(git -C "$W/change" diff --name-only HEAD^1 HEAD | grep -E '^(assets/|fonts/|[^/]+\.(js|css|woff2)$)' || true)
  case "$PART" in
    "The Wheel"|"Map and stories") if [ -n "$ENGINE" ]; then browser; for s in gh hl mv; do get $s live; done; A="gh=$W/live/${NAME[gh]},hl=$W/live/${NAME[hl]},mv=$W/live/${NAME[mv]}"
      if [ "$PART" = "The Wheel" ]; then look --archives "$A" --only '^Wheel' > "$out"; else look --archives "$A" --only '^(Map|Disc|Myst|Photo|Across|Cal)' > "$out"; fi; code=$?; else echo "Nothing shared with the archives changed." > "$out"; fi ;;
    "Every page") browser; look --only '^ /' > "$out"; code=$? ;;
    "Navigation") browser; node "$R/existing_checks.js" --site brand --base "$B" --head "$H" --brand "$H" --part pages > "$out"; code=$? ;;
    *) node "$R/existing_checks.js" --site brand --base "$B" --head "$H" --brand "$H" --part quick --body "$W/body.txt" > "$out"; code=$? ;;
  esac
else
  case "$PART" in
    "Words and matching archives") S=""; for s in gh hl mv; do [ $s = "$SITE" ] && continue; d=$W/sib/${NAME[$s]}
        git clone -q --filter=blob:none --no-checkout --depth 1 --no-single-branch "$ORG/${NAME[$s]}" "$d" || die "could not fetch ${NAME[$s]}"; S="$S,$s=$d"; done
      node "$R/existing_checks.js" --site "$SITE" --base "$B" --head "$H" --part quick --siblings "${S#,}" --ref "$REF" --body "$W/body.txt" > "$out"; code=$? ;;
    *) browser; get brand live; L=$W/live/${NAME[brand]}   # the shared engine as it is live today
      case "$PART" in
        "The Wheel") look --brand "$L" --only '^Wheel' > "$out"; code=$? ;;
        "Map and stories") look --brand "$L" --only '^(Map|Disc|Myst|Photo|Across|Cal)' > "$out"; code=$? ;;
        "Every page") look --brand "$L" --only '^ /' > "$out"; code=$? ;;
        *) ln -s "$W/node_modules" "$L/node_modules"; node "$R/existing_checks.js" --site "$SITE" --base "$B" --head "$H" --brand "$L" --part pages > "$out"; code=$? ;;
      esac ;;
  esac
fi
cat "$out"
{ case $code in 0) echo "### $PART: passes";; 1) echo "### $PART: breaks a standing rule";; *) echo "### $PART: could not be checked";; esac; echo '```'; head -c 60000 "$out"; echo; echo '```'; } >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
[ $code = 0 ] || echo "::error title=Standing rules, $PART::$( [ $code = 1 ] && echo 'This change breaks a standing rule. The list is above, and what each rule means is in tools/rules/README.md in the main site.' || echo 'This part could not be checked, so it does not count as passed.')"
exit $code
