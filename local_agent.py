#!/usr/bin/env python3
"""Independent local read-only Miniserver availability observer. Python 3.10+."""
import argparse
import hashlib
import http.client
import ipaddress
import json
import os
import re
import sqlite3
import time
from pathlib import Path

PRIVATE = tuple(ipaddress.ip_network(x) for x in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))
MAX_BODY = 65536
MAX_ROWS = 100000

def validate_target(host, port, expected):
    ip = ipaddress.IPv4Address(host)
    if not any(ip in net for net in PRIVATE) or not 1 <= port <= 65535:
        raise ValueError("Use an explicit private IPv4 address and valid port.")
    if not re.fullmatch(r"[a-f0-9]{64}", expected):
        raise ValueError("Expected identity must be a SHA-256 hash.")
    return str(ip)

def serial_hash(serial):
    normalized = serial.replace(":", "").upper()
    if not re.fullmatch(r"[0-9A-F]{12}", normalized):
        raise ValueError("Invalid serial.")
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()

def parse_identity(body):
    try:
        ll = json.loads(body)["LL"]
        if str(ll.get("Code", ll.get("code"))) != "200" or not re.fullmatch(r"/?(?:j?dev/)?cfg/api", ll.get("control", "")):
            return None
        value = ll["value"]
        if isinstance(value, str):
            # Some firmware emits a JSON-like dictionary with single quotes.
            # Extract only the two documented fields; never eval a response.
            pairs = {}
            for key in ("version", "snr"):
                matches = re.findall(r"""["']""" + key + r"""["']\s*:\s*["']([^"']{1,100})["']""", value)
                if len(matches) != 1:
                    return None
                pairs[key] = matches[0]
            value = pairs
        version, serial = value["version"], value["snr"]
        if not re.fullmatch(r"[0-9]+(?:\.[0-9]+){1,4}", version):
            return None
        return serial_hash(serial)
    except (ValueError, KeyError, TypeError, AttributeError):
        return None

def probe(host, port, expected, timeout=3):
    host = validate_target(host, port, expected)
    start = time.monotonic()
    conn = http.client.HTTPConnection(host, port, timeout=timeout)
    try:
        conn.request("GET", "/jdev/cfg/api", headers={"Accept": "application/json", "Connection": "close"})
        res = conn.getresponse()
        if res.status != 200:
            return ("auth" if res.status in (401, 403) else "unverified", None)
        body = res.read(MAX_BODY + 1)
        if len(body) > MAX_BODY:
            return "unverified", None
        actual = parse_identity(body)
        if actual and actual != expected:
            return "identity-mismatch", None
        if actual == expected:
            return "response", round((time.monotonic() - start) * 1000)
        return "unverified", None
    except (OSError, http.client.HTTPException):
        return "unverified", None
    finally:
        conn.close()

def connect(path):
    if not Path(path).exists():
        fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        os.close(fd)
    db = sqlite3.connect(path)
    db.execute("CREATE TABLE IF NOT EXISTS observations (id INTEGER PRIMARY KEY, target TEXT NOT NULL, session TEXT NOT NULL, t INTEGER NOT NULL, state TEXT NOT NULL, latency INTEGER)")
    db.execute("CREATE INDEX IF NOT EXISTS target_time ON observations(target,t)")
    return db

def store(db, target, session, t, state, latency=None, retention_days=30):
    if not re.fullmatch(r"[a-f0-9]{64}", target) or state not in {"start", "stop", "response", "auth", "unverified", "identity-mismatch"}:
        raise ValueError("Invalid observation.")
    with db:
        db.execute("INSERT INTO observations(target,session,t,state,latency) VALUES(?,?,?,?,?)", (target, session, t, state, latency))
        db.execute("DELETE FROM observations WHERE t < ?", (t-retention_days*86400000,))
        db.execute("DELETE FROM observations WHERE id IN (SELECT id FROM observations ORDER BY id DESC LIMIT -1 OFFSET ?)", (MAX_ROWS,))

def export(db, expected, limit=5000):
    if not re.fullmatch(r"[a-f0-9]{64}", expected):
        raise ValueError("Invalid identity.")
    rows = db.execute("SELECT session,t,state,latency FROM observations WHERE target=? ORDER BY id DESC LIMIT ?", (expected,min(5000,max(1,limit)))).fetchall()
    return {"schema":1,"source":"manual-local-agent-export","device":expected,"observations":[{"session":s,"t":t,"state":k,"latency":v} for s,t,k,v in reversed(rows)],"notice":"Local HTTP API observation only, not a confirmed hardware outage. Manual import is not authenticated."}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    h = sub.add_parser("hash"); h.add_argument("serial")
    r = sub.add_parser("watch"); r.add_argument("--host",required=True); r.add_argument("--port",type=int,default=80); r.add_argument("--expected",required=True); r.add_argument("--db",required=True); r.add_argument("--interval",type=int,default=60); r.add_argument("--hours",type=int,default=24); r.add_argument("--retention",type=int,default=30)
    e = sub.add_parser("export"); e.add_argument("--db",required=True); e.add_argument("--expected",required=True)
    a = p.parse_args()
    if a.cmd == "hash":
        print(serial_hash(a.serial)); return
    if a.cmd == "export":
        with connect(a.db) as db: print(json.dumps(export(db,a.expected),indent=2))
        return
    host = validate_target(a.host,a.port,a.expected)
    if not 30<=a.interval<=3600 or not 1<=a.hours<=168 or not 1<=a.retention<=90:
        p.error("Interval 30–3600 s, duration 1–168 h, retention 1–90 days.")
    import uuid
    session=uuid.uuid4().hex; now=lambda: int(time.time()*1000)
    # First response must prove the configured identity before sampling.
    state,latency=probe(host,a.port,a.expected)
    if state!="response":
        p.error("Initial identity not verified; no monitoring started.")
    with connect(a.db) as db:
        store(db,a.expected,session,now(),"start",retention_days=a.retention)
        deadline=time.monotonic()+a.hours*3600
        try:
            while time.monotonic()<deadline:
                store(db,a.expected,session,now(),state,latency,a.retention)
                if state=="identity-mismatch": break
                time.sleep(min(a.interval,max(0,deadline-time.monotonic())))
                if time.monotonic()>=deadline: break
                state,latency=probe(host,a.port,a.expected)
        except KeyboardInterrupt:
            pass
        finally:
            store(db,a.expected,session,now(),"stop",retention_days=a.retention)

if __name__=="__main__":
    main()
