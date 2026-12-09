# Local monitoring agent — experimental
Run on an always-on trusted local computer with Python 3.10+, e.g. a small home server. No cloud, passwords, writes to Loxone, or remote control. One explicitly selected RFC1918 IPv4 endpoint, matching expected serial hash, no redirect, no proxy, fixed GET /jdev/cfg/api. HTTP is not encrypted/authenticated, so this is not cryptographic device authentication; use only on a trusted LAN. API reachability is not hardware health.
```sh
python3 local_agent.py hash YOUR_SERIAL
python3 local_agent.py watch --host YOUR_PRIVATE_IP --expected YOUR_64_CHAR_HASH --db lox-local.sqlite --interval 60 --hours 24
python3 local_agent.py export --db lox-local.sqlite --expected YOUR_64_CHAR_HASH > observations.json
```
The database stores only pseudonymous installation identity, session, timestamp, response category and latency. It is local and not encrypted; protect its directory. Retention 1–90 days, up to 100,000 rows, export up to 5,000. Stops if a different device responds; unverified responses are not confirmed outages. Runtime is at most 168 hours per launch; after reboot or process termination monitoring must be restarted by the owner or their local service manager. Gaps remain gaps. No Android background monitoring or notification delivery claim. Real hardware tests required.
```sh
python3 -m unittest discover -s tests -p test_local_agent.py
```
