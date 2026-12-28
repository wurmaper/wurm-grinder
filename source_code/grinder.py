"""
grinder.py - Local launcher for the Grinder calculator (builds into Grinder.exe).

The calculator is a web page that uses a Web Worker, which browsers refuse to
run from file://. This serves the app/ folder on 127.0.0.1 only and opens it in
the default browser. Standard library only.

Usage:
    python grinder.py
"""

import http.server
import json
import os
import sys
import threading
import time
import urllib.request
import webbrowser

APP_VERSION = "1.0.2"
APP_ID = "wurm-grinder"
PORTS = range(8765, 8775)       # the updater looks for a running copy here too
IDLE_TIMEOUT = 600              # seconds without a heartbeat before the .exe quits
WATCHDOG_STEP = 5
FROZEN = getattr(sys, "frozen", False)
BASE_DIR = os.path.dirname(os.path.abspath(sys.executable if FROZEN else __file__))
APP_DIR = os.path.join(BASE_DIR, "app")

idle_seconds = 0


class Handler(http.server.SimpleHTTPRequestHandler):
    # Fixed types: Windows takes them from the registry, where .js is often wrong.
    extensions_map = {
        "": "application/octet-stream",
        ".html": "text/html; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP_DIR, **kwargs)

    def log_message(self, *args):
        pass                    # the windowed .exe has no console to write to

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_json(self, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        global idle_seconds
        if self.path == "/api/ping":
            idle_seconds = 0
            self.send_json({"app": APP_ID, "version": APP_VERSION})
        else:
            super().do_GET()

    def do_POST(self):
        # The custom header keeps other web pages from closing the program.
        if self.path == "/api/shutdown" and self.headers.get("X-Grinder") == "1":
            self.send_json({"ok": True})
            threading.Thread(target=self.server.shutdown, daemon=True).start()
        else:
            self.send_error(404)


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    # On Windows address reuse would let two programs share one port.
    allow_reuse_address = os.name != "nt"


def is_grinder(port):
    """True when a copy of this program already answers on the port."""
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/ping", timeout=1) as r:
            return json.load(r).get("app") == APP_ID
    except (OSError, ValueError, AttributeError):
        return False


def start_server():
    """Return (server, port); server is None if a copy is already running."""
    for port in PORTS:
        try:
            return Server(("127.0.0.1", port), Handler), port
        except OSError:
            if is_grinder(port):
                return None, port
    return None, None


def watchdog(server):
    """Quit once no tab has pinged for a while. Counts its own steps rather than
    clock time, so waking the computer from sleep does not end the program."""
    global idle_seconds
    while idle_seconds < IDLE_TIMEOUT:
        time.sleep(WATCHDOG_STEP)
        idle_seconds += WATCHDOG_STEP
    server.shutdown()


def fail(message):
    if FROZEN and os.name == "nt":
        import ctypes
        ctypes.windll.user32.MessageBoxW(0, message, "Grinder", 0x10)
    else:
        print(message)
    sys.exit(1)


def main():
    if not os.path.exists(os.path.join(APP_DIR, "index.html")):
        fail("The app folder is missing.\n\nIf you started the program from inside "
             "the ZIP archive, extract the whole archive to a folder first.")
    server, port = start_server()
    if port is None:
        fail(f"Ports {PORTS[0]}-{PORTS[-1]} are all in use by other programs.")
    url = f"http://127.0.0.1:{port}/"
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    if server is None:
        return
    if FROZEN:
        threading.Thread(target=watchdog, args=(server,), daemon=True).start()
    else:
        print(f"Grinder {APP_VERSION} is running at {url} - press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    server.server_close()


if __name__ == "__main__":
    main()
