#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/{LanDiscovery,DiagnosticPolicy,RemotePolicy,LegacyCrypto,SessionPolicy}.java tests/LanDiscoveryTest.java tests/LegacyCryptoTest.java tests/SessionPolicyTest.java
java -cp "$tmp" LanDiscoveryTest
java -cp "$tmp" LegacyCryptoTest
java -cp "$tmp" SessionPolicyTest
