#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/{LanDiscovery,DiagnosticPolicy,RemotePolicy,LegacyCrypto,SessionPolicy,ValueFrames,LoginPolicy}.java tests/LanDiscoveryTest.java tests/LegacyCryptoTest.java tests/SessionPolicyTest.java tests/ValueFramesTest.java tests/LoginPolicyTest.java
java -cp "$tmp" LanDiscoveryTest
java -cp "$tmp" LegacyCryptoTest
java -cp "$tmp" SessionPolicyTest
java -cp "$tmp" ValueFramesTest

java -cp "$tmp" LoginPolicyTest

mkdir -p /tmp/lox-station-tests
javac -d /tmp/lox-station-tests app/src/main/java/sk/loxdiagnostic/app/StationPolicy.java tests/StationPolicyTest.java
java -cp /tmp/lox-station-tests sk.loxdiagnostic.app.StationPolicyTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/BackupCrypto.java tests/BackupCryptoTest.java
java -cp "$tmp" sk.loxdiagnostic.app.BackupCryptoTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/DiagnosticBody.java tests/DiagnosticBodyTest.java
java -cp "$tmp" sk.loxdiagnostic.app.DiagnosticBodyTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/ReconnectPolicy.java tests/ReconnectPolicyTest.java
java -cp "$tmp" sk.loxdiagnostic.app.ReconnectPolicyTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/RestorePolicy.java tests/RestorePolicyTest.java
java -cp "$tmp" sk.loxdiagnostic.app.RestorePolicyTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/{LanDiscovery,BackgroundPolicy}.java tests/BackgroundPolicyTest.java
java -cp "$tmp" sk.loxdiagnostic.app.BackgroundPolicyTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/LogTransfer.java tests/LogTransferTest.java
java -cp "$tmp" sk.loxdiagnostic.app.LogTransferTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/ScanIntegrity.java tests/ScanIntegrityTest.java
java -cp "$tmp" sk.loxdiagnostic.app.ScanIntegrityTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/DebugReceiver.java tests/DebugReceiverTest.java
java -cp "$tmp" sk.loxdiagnostic.app.DebugReceiverTest

javac -d "$tmp" app/src/main/java/sk/loxdiagnostic/app/{DiagnosticPolicy,ServicePolicy}.java tests/ServicePolicyTest.java
java -cp "$tmp" sk.loxdiagnostic.app.ServicePolicyTest
