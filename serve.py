"""Serve Catfish Atlas Phase 1 on the local preview port."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

SITE = Path(__file__).resolve().parent / "site"
OSS = b"https://tz-mykkai-site.oss-cn-hangzhou.aliyuncs.com/catfish-atlas/v2/"


class OfflineHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/" or path.endswith((".html", ".js", ".css")):
            file = Path(self.translate_path(path))
            if path == "/":
                file = file / "index.html"
            if file.is_file():
                import io

                data = file.read_bytes().replace(OSS, b"/oss-v2/")
                self.send_response(200)
                self.send_header("Content-Type", self.guess_type(str(file)))
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                return io.BytesIO(data)
        return super().send_head()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8769)
    args = parser.parse_args()
    handler = partial(OfflineHandler, directory=str(SITE))
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Serving Catfish Atlas on http://127.0.0.1:{args.port}/", flush=True)
        server.serve_forever()
