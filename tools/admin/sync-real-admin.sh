#!/bin/sh
# Copy the one admin page (source of truth: platform app/tester/admin/index.html) to /admin/ here.
# The page itself picks the real database when served at /admin/. Only change made here: supabase-js
# comes from our own copy (/keeper/vendor/) instead of the jsDelivr CDN.
# Usage: tools/admin/sync-real-admin.sh /path/to/platform
set -eu
SRC="$1/app/tester/admin/index.html"
sed 's#https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js#/keeper/vendor/supabase-2.45.4.js#' "$SRC" > admin/index.html
grep -q '/keeper/vendor/supabase-2.45.4.js' admin/index.html
echo "admin/index.html <- $SRC ($(cd "$1" && git rev-parse --short HEAD))"
