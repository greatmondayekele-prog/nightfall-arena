#!/usr/bin/env bash
# Restore binary assets (art, icons, mipmaps) from assets-base64/*.b64
# Binaries are stored as base64 text so they can be pushed through
# text-only tooling. Run from repo root before building.
set -euo pipefail
cd "$(dirname "$0")/.."
count=0
while IFS= read -r -d '' f; do
  out="${f#assets-base64/}"
  out="${out%.b64}"
  mkdir -p "$(dirname "$out")"
  base64 -d "$f" > "$out"
  count=$((count+1))
done < <(find assets-base64 -name '*.b64' -print0)
echo "Decoded $count binary assets."
