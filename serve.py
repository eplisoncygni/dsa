#!/usr/bin/env python3
"""Zero-dependency local server for DSA Mastery.
Serves static files on http://localhost:8000 and auto-syncs progress to ./progress.json
so Antigravity can read your progress directly during coaching sessions.
"""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
PROGRESS_PATH = os.path.join(ROOT, "progress.json")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/progress":
            data = "{}"
            if os.path.exists(PROGRESS_PATH):
                with open(PROGRESS_PATH, "r", encoding="utf-8") as f:
                    data = f.read() or "{}"
            payload = data.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] == "/api/progress":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8")
            parsed = json.loads(raw)
            tmp = PROGRESS_PATH + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(parsed, f, indent=2)
            os.replace(tmp, PROGRESS_PATH)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"ok":true}')
            return
        self.send_error(404)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    print(f"DSA Mastery running at http://localhost:{port}  (syncing to {PROGRESS_PATH})")
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
