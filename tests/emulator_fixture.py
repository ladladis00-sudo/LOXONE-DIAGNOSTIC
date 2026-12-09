#!/usr/bin/env python3
"""Synthetic endpoint for Android emulator tests; never exposes real Miniserver data."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != "/jdev/cfg/api":
            self.send_error(404)
            return
        if self.headers.get("Authorization"):
            self.send_error(400)
            return
        raw = json.dumps({"LL": {"control":"dev/cfg/api","Code":"200","value":{"version":"15.0.1","snr":"504F00112233"}}}).encode()
        self.send_response(200)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1",18888),Handler).serve_forever()
