#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/{LanDiscovery,DiagnosticPolicy,RemotePolicy}.java tests/LanDiscoveryTest.java
java -cp "$tmp" LanDiscoveryTest
