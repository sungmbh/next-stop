#!/usr/bin/env bash
# Compares every published file with the live site. Retries while the new version spreads.
set -euo pipefail
site=$1 url=$2 got=$(mktemp)
for try in 1 2 3 4 5 6; do
  bad=()
  while IFS= read -r file; do
    path=$file; [ "$file" = index.html ] && path=
    curl -fsSL --max-time 60 -H 'Cache-Control: no-cache' -o "$got" "$url/$path?check=$(date +%s)" \
      && cmp -s "$site/$file" "$got" || bad+=("$file")
  done < <(cd "$site" && find . -type f ! -name _headers -printf '%P\n' | sort)
  if [ ${#bad[@]} -eq 0 ]; then echo "The live site matches main."; exit 0; fi
  echo "Try $try: ${#bad[@]} files differ: ${bad[*]:0:8}"
  [ "$try" = 6 ] || sleep "${RETRY_WAIT:-15}"
done
echo "::error::The live site does not match main."
exit 1
