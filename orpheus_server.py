"""Serve Studio on this computer only, with same-origin Orpheus inference."""
import json
import threading
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from orpheus_engine import synthesize

ROOT = Path(__file__).resolve().parent
FILES = {"index.html":"text/html", "app.js":"application/javascript", "qwen.html":"text/html", "qwen.js":"application/javascript", "LICENSE-studio.txt":"text/plain"}
LOCK = threading.Lock()

class Handler(BaseHTTPRequestHandler):
    def send(self, data, mime, status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(data)

    def allowed(self):
        return self.headers.get("Host") in ("127.0.0.1:7861","localhost:7861")

    def do_GET(self):
        if not self.allowed(): return self.send(b"Forbidden","text/plain",403)
        name = self.path.split("?")[0].lstrip("/") or "index.html"
        if name not in FILES: return self.send(b"Not found","text/plain",404)
        self.send((ROOT/name).read_bytes(), FILES[name]+"; charset=utf-8")

    def do_POST(self):
        if not self.allowed() or self.headers.get("Origin") not in ("http://127.0.0.1:7861","http://localhost:7861") or self.path != "/api/orpheus":
            return self.send(b"Forbidden","text/plain",403)
        try:
            n=int(self.headers.get("Content-Length",0))
            if n<1 or n>50000: raise ValueError("Invalid request size.")
            p=json.loads(self.rfile.read(n))
            with LOCK: data=synthesize(p["text"],p["voice"])
            self.send(data,"audio/wav")
        except Exception as e:
            self.send(json.dumps({"error":str(e)}).encode(),"application/json",400)

if __name__ == "__main__":
    print("Open http://127.0.0.1:7861 in your browser. First generation downloads model weights.")
    ThreadingHTTPServer(("127.0.0.1",7861),Handler).serve_forever()
