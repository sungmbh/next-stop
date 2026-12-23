#!/usr/bin/env bash
# Copies the committed app files, without the assistants' rules or this automation.
set -euo pipefail
out=$1
[ ! -e "$out" ] || { echo "$out already exists"; exit 1; }
mkdir -p "$out"
git archive HEAD | tar -x -C "$out"
rm -rf "$out/.github" "$out/AGENTS.md" "$out/CLAUDE.md"
for need in index.html app.js app.css _headers; do
  [ -s "$out/$need" ] || { echo "$need is missing; not publishing"; exit 1; }
done
echo "$(find "$out" -type f | wc -l) files ready"
