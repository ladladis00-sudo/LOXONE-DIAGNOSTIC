"""Compile the actual PicoC source with socket/time mocks, no network traffic.

Usage: python tests/test_quido_recovery.py [compiler [compiler-prefix-args...]]
For example: python tests/test_quido_recovery.py /path/to/zig cc
"""
from pathlib import Path
import os, shutil, subprocess, sys, tempfile
root=Path(__file__).resolve().parents[1]
compiler=sys.argv[1:] or [shutil.which('cc') or shutil.which('gcc') or 'clang']
source=Path(os.environ.get('QDIAG_SOURCE',root/'integrations/quido/input_recovery.c')).read_text(encoding='utf-8')
source=source.split('/* QDIAG_ENTRY */')[0]
harness=(root/'tests/quido_host.c').read_text(encoding='utf-8').replace('/* QDIAG_SOURCE */',source)
cases=['healthy','drop-enable-request','drop-enable-ack','fragmented','outage','quido-reboot','malformed','coalesced-click','truncated','read-failure','open-failure','write-failure','short-write','clock-rollback','silent-peer','delayed-ack','legacy-relay-ack','ten-inputs','text-telemetry']
with tempfile.TemporaryDirectory(prefix='quido-host-') as tmp:
    p=Path(tmp);(p/'test.c').write_text(harness,encoding='utf-8')
    exe=p/('quido-tests.exe' if os.name=='nt' else 'quido-tests')
    subprocess.run([*compiler,'-std=c99','-Wall','-Wextra','-Werror',str(p/'test.c'),'-o',str(exe)],check=True)
    actual=[]
    for case in cases:
        run=subprocess.run([str(exe),case],check=True,capture_output=True,text=True)
        actual.extend(line for line in run.stdout.splitlines() if line.startswith('QDIAG/1 '))
        print(case)
    assert actual, 'Missing actual script telemetry'
    subprocess.run(['node','-e',"const Q=require('./quido');let s='';process.stdin.on('data',x=>s+=x);process.stdin.on('end',()=>{const r=Q.analyze(s);if(!r.records.length||Q.bridges(r)[0].status!=='observed')process.exit(1);console.log('PASS: C telemetry -> app parser contract');});"],input='\n'.join(actual),text=True,cwd=root,check=True)
print(f'PASS: {len(cases)} Quido recovery fault scenarios (mocked host, not hardware certification).')
