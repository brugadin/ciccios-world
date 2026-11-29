"""Serve the packaged game from a stable loopback origin for controller play."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import subprocess
import webbrowser
from threading import Timer
from build import GAME_TITLE

def main():
    project = Path(__file__).resolve().parents[1]
    root = project / "dist"
    if not all((root / file).is_file() for file in ("index.html","dino/index.html","crocodile/index.html")):
        subprocess.run([sys.executable, str(project / "build.py")], check=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    with ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        url = f"http://localhost:{server.server_port}/crocodile/"
        print(f"{GAME_TITLE} is ready at {url}", flush=True)
        print("Press Ctrl+C in this window to end the server.", flush=True)
        Timer(.4, webbrowser.open, args=(url,)).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
