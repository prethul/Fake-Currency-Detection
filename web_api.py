"""Loopback-only inference for the local Vite application."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from io import BytesIO
import json
from PIL import Image
from web_model import WebModel


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/api/health":
            return self.reply(200, {"ready": True})
        self.reply(404, {})

    def do_POST(self):
        if self.path != "/api/predict":
            return self.reply(404, {})
        if self.headers.get_content_type() not in ("image/jpeg", "image/png", "image/webp"):
            return self.reply(415, {})
        try:
            self.connection.settimeout(15)
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 10 * 1024**2:
                return self.reply(413, {})
            result = model.predict(BytesIO(self.rfile.read(size)))
        except (ValueError, OSError, SyntaxError, Image.DecompressionBombError):
            return self.reply(400, {"error": "invalid_image"})
        self.reply(200, {"result": result, "model": "EfficientNet-B0"})


if __name__ == "__main__":
    model = WebModel()
    with HTTPServer(("127.0.0.1", 8765), Handler) as server:
        print("Local inference ready", flush=True)
        server.serve_forever()
