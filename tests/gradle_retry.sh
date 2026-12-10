#!/usr/bin/env bash
set -euo pipefail
log=$(mktemp); trap 'rm -f "$log"' EXIT
for attempt in 1 2 3; do
  if gradle "$@" --no-daemon 2>&1 | tee "$log"; then exit 0; fi
  if [[ "$attempt" == 3 ]] || ! grep -Eq 'status code 429|Too Many Requests' "$log"; then exit 1; fi
  sleep "$((attempt * 15))"
done
