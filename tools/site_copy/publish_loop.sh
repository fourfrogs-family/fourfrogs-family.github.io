#!/usr/bin/env bash
# Publish the founder's saved Help-answer edits, checking about once a minute (Halley, 15 Dec 2026:
# an edit saved at 1:09 pm wasn't live by 1:10 pm because GitHub ran the 15-minute schedule only every
# ~90 minutes). One run keeps checking for LOOP_MINUTES, then ends; the hourly schedule always has the
# next run waiting, so there is no gap. Run by .github/workflows/site-copy.yml from a copy outside the
# checkout, because each round resets the checkout to the latest main.
# SITE_COPY_HOSTS / SITE_COPY_PORT / SITE_COPY_DB / SITE_COPY_USER override the pooler only for local tests.
# Needs: PGPASSWORD (site_copy_reader), GH_TOKEN, a checkout of main with push credentials.
set -uo pipefail
LOOP_MINUTES=${LOOP_MINUTES:-1}
EVERY=${EVERY:-60}
end=$(( $(date +%s) + LOOP_MINUTES * 60 ))
fails=0
Q="select coalesce(json_agg(s order by s.id), '[]') from (select distinct on (item) id, item, title, body, summary, shown, created_at from public.site_copy_edit order by item, id desc) s"
git config user.name "Four Frogs site copy"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

read_edits() {
  local H
  for H in ${SITE_COPY_HOSTS:-aws-0-us-west-2.pooler.supabase.com aws-1-us-west-2.pooler.supabase.com}; do
    # verify-full: the pooler must present a certificate from Supabase Root 2021 CA for its own name.
    if psql "host=$H port=${SITE_COPY_PORT:-5432} dbname=${SITE_COPY_DB:-postgres} user=${SITE_COPY_USER:-site_copy_reader.nxxbizvubhudwqahkgbg} sslmode=verify-full sslrootcert=tools/site_copy/supabase-prod-ca-2021.crt connect_timeout=10" \
         -At -v ON_ERROR_STOP=1 -c "$Q" > "$RUNNER_TEMP/edits.json" 2>"$RUNNER_TEMP/err"; then return 0; fi
  done
  return 1
}

publish_once() {
  git fetch -q origin main && git reset -q --hard origin/main || return 2
  if ! read_edits; then
    echo "::warning::Could not read saved edits (wrong password, pooler unreachable, or certificate check failed: see platform docs/site-copy-runbook.md)"
    sed 's/password=[^ ]*//' "$RUNNER_TEMP/err"; return 2
  fi
  python3 -I tools/site_copy/apply.py "$RUNNER_TEMP/edits.json" > "$RUNNER_TEMP/applied.txt" || return 1
  [ -s "$RUNNER_TEMP/applied.txt" ] || return 0
  cat "$RUNNER_TEMP/applied.txt"
  python3 -I tools/faq/build_faq.py || return 1
  python3 -I tools/about/build_about.py || return 1
  python3 -I -c "import re; t=open('about/index.html',encoding='utf-8').read(); tags=re.findall(r'<script[^>]*>', t, re.I); src=sorted(re.sub(r'\?.*', '', u) for u in re.findall(r'<script[^>]*?src=\"([^\"]*)', t, re.I)); assert t.count('class=\"ph\"')==1 and src==['/assets/engine/v1.9.0/ff-footer.js','/assets/feedback/ff-feedback.js','/assets/site-header/site-header.js'] and len(tags)==len(src)+1 and t.rstrip().endswith('</html>') and 'ff-footer.js' in t, 'about page'" || return 1
  # The layout comes from the generator's template; text can't change it. Sanity checks on the result:
  python3 -I -c "import json,re,sys; t=open('faq/index.html',encoding='utf-8').read(); m=re.search(r'<script type=\"application/json\" id=\"faq-index\">(.*?)</script>', t, re.S); assert m and '<' not in m.group(1), 'search index'; json.loads(m.group(1)); assert t.rstrip().endswith('</html>') and 'ff-footer.js' in t, 'page end'" || return 1
  for f in faq/q/*/index.html; do [ "$(grep -o 'class="ph q"' "$f" | wc -l)" = 1 ] || { echo "::error::$f lost its question row"; return 1; }; done
  # Only the bank, the Help pages and the About page may change. Anything else stops the run.
  other=$(git status --porcelain | awk '{print $2}' | grep -v -E '^(tools/faq/bank\.json|faq/|about/(index\.html|text\.json)$)' || true)
  [ -z "$other" ] || { echo "::error::Unexpected changes: $other"; return 1; }
  git add tools/faq/bank.json faq about/index.html about/text.json
  { echo "Site copy: founder edits from admin"; echo; sed 's/^/- /' "$RUNNER_TEMP/applied.txt"; } > "$RUNNER_TEMP/msg"
  git commit -q -F "$RUNNER_TEMP/msg" || return 1
  git push -q origin HEAD:main || { echo "::warning::Push refused (main moved); trying again next round."; return 2; }
  gh api -X POST "repos/${GITHUB_REPOSITORY}/pages/builds" --silent || echo "::warning::Pages build request refused; the push itself normally starts one."
  echo "Published at $(date -u +%H:%M:%SZ)."
  return 0
}

while :; do
  publish_once; rc=$?
  if [ $rc = 1 ]; then echo "::error::Publishing stopped: the edit or the rebuild failed a check. Nothing was published."; exit 1; fi
  if [ $rc = 2 ]; then fails=$((fails+1)); [ $fails -ge 5 ] && { echo "::error::5 rounds in a row failed."; exit 1; }; else fails=0; fi
  [ $(( $(date +%s) + EVERY )) -lt $end ] || break
  sleep "$EVERY"
done
echo "Done checking."
