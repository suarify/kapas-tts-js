#!/usr/bin/env python3
"""Serve the Kapas pages locally and open the browser.

    python serve.py

Picks the first free port from 8160 upward, so it never fails because of a
leftover server. Everything is static, no build step.
"""
from __future__ import annotations

import socket
import threading
import time
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        # Local testing: always serve fresh files so a cached page cannot hide
        # a fix, and so audio-test.html is never a stale build.
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):  # quieter, one line per request
        print("  " + (fmt % args))


def free_port(start: int = 8160) -> int:
    for port in range(start, start + 40):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                s.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise SystemExit("No free port between 8160 and 8199")


def main() -> None:
    port = free_port()
    noise = f"http://127.0.0.1:{port}/localonly-noise.html"
    ab = f"http://127.0.0.1:{port}/localonly-denoise.html"
    tts = f"http://127.0.0.1:{port}/index.html"
    print()
    print("Kapas local server")
    print(f"  noise reference : {noise}")
    print(f"  denoiser A/B    : {ab}")
    print(f"  TTS page        : {tts}")
    print("  Ctrl+C to stop")
    print()

    def open_later() -> None:
        time.sleep(0.8)
        try:
            webbrowser.open(noise)
        except Exception:
            pass

    threading.Thread(target=open_later, daemon=True).start()
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nstopped")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
