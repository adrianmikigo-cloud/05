#!/usr/bin/env python3
"""CITY REBORN — local bridge (static server + generation API, stdlib only).

The GitHub Pages build is read-only: it can show the archive and download the
restorations, but it cannot run an image model without a key in the browser.
This bridge gives the same static app a real backend on your machine:

    export GEMINI_API_KEY="..."          # or OPENAI_API_KEY / ComfyUI
    python3 tools/city_reborn_server.py  # → http://127.0.0.1:8765/city-reborn/

Endpoints (all CORS-open, JSON in/out):

  GET  /api/health                      provider + coverage
  GET  /api/catalog                     freshly published catalog
  POST /api/ingest     (multipart)      file, city, district, date, titles, notes, horizon, vanishing
  POST /api/assign     {plate,city,district,districtNote}
  POST /api/generate   {plate,variant}  variant = historical|modern|future|all
  POST /api/publish

Generation is synchronous and can take a minute per variant — the app shows
per-variant progress and calls the endpoint once per variant.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import sys
import tempfile
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import city_reborn as cr  # noqa: E402


class Handler(SimpleHTTPRequestHandler):
    server_version = "CityReborn/1.0"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(cr.ROOT), **kwargs)

    # ── plumbing ────────────────────────────────────────────────────────────
    def log_message(self, fmt, *args):  # keep the console readable
        if "/api/" in (self.path or ""):
            super().log_message(fmt, *args)

    def _json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        # allow the Arena preview / any origin to drive the local API
        if not self.path.startswith("/api/"):
            self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def _body(self) -> bytes:
        length = int(self.headers.get("Content-Length") or 0)
        return self.rfile.read(length) if length else b""

    def _multipart(self, body: bytes) -> tuple[dict, dict]:
        """Minimal multipart/form-data parser → (fields, files{name:(filename, bytes)})."""
        ctype = self.headers.get("Content-Type", "")
        if "boundary=" not in ctype:
            raise ValueError("expected multipart/form-data")
        boundary = ctype.split("boundary=", 1)[1].strip().strip('"').encode()
        fields, files = {}, {}
        for raw in body.split(b"--" + boundary):
            if not raw or raw in (b"--", b"--\r\n", b"\r\n"):
                continue
            if raw.startswith(b"\r\n"):
                raw = raw[2:]
            if raw.endswith(b"\r\n"):
                raw = raw[:-2]
            head, _, data = raw.partition(b"\r\n\r\n")
            disposition = ""
            for line in head.decode("utf-8", "replace").split("\r\n"):
                if line.lower().startswith("content-disposition:"):
                    disposition = line
            name = self._param(disposition, "name")
            if not name:
                continue
            filename = self._param(disposition, "filename")
            if filename:
                files[name] = (filename, data)
            else:
                fields[name] = data.decode("utf-8", "replace")
        return fields, files

    @staticmethod
    def _param(disposition: str, key: str) -> str:
        marker = f'{key}="'
        if marker not in disposition:
            return ""
        rest = disposition.split(marker, 1)[1]
        return rest.split('"', 1)[0]

    # ── routes ──────────────────────────────────────────────────────────────
    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path
        if path == "/api/health":
            db = cr.load()
            return self._json({
                "ok": True,
                "providers": cr.configured_providers(),
                "plates": len(db["plates"]),
                "ready": sum(1 for p in db["plates"] for v in (p.get("variants") or {}).values()
                             if v.get("status") == "ready"),
                "variants": list(cr.VARIANTS),
            })
        if path == "/api/catalog":
            db = cr.load()
            result = cr.publish(db)
            return self._json(result["catalog"])
        if path in ("/city-reborn", "/city-reborn/"):
            self.path = "/city-reborn/index.html"
        return super().do_GET()

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path
        try:
            if path == "/api/ingest":
                return self._ingest()
            if path == "/api/assign":
                return self._assign()
            if path == "/api/generate":
                return self._generate()
            if path == "/api/publish":
                result = cr.publish(cr.load())
                return self._json({"ok": True, "stats": result["catalog"]["stats"],
                                   "problems": result["problems"]})
        except FileNotFoundError as exc:
            return self._json({"ok": False, "error": f"file not found: {exc}"}, 404)
        except SystemExit as exc:  # provider/config errors from city_reborn
            return self._json({"ok": False, "error": str(exc.code or exc)}, 503)
        except Exception as exc:  # noqa: BLE001 — surface the real message to the UI
            return self._json({"ok": False, "error": f"{type(exc).__name__}: {exc}"}, 500)
        return self._json({"ok": False, "error": f"unknown endpoint {path}"}, 404)

    # ── handlers ────────────────────────────────────────────────────────────
    def _ingest(self):
        fields, files = self._multipart(self._body())
        if "file" not in files:
            return self._json({"ok": False, "error": "no file field"}, 400)
        filename, data = files["file"]
        suffix = pathlib.Path(filename).suffix.lower() or ".png"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(data)
            tmp_path = pathlib.Path(tmp.name)
        try:
            plate_id, target, meta = cr.ingest_file(
                tmp_path,
                city=(fields.get("city") or "warsaw").strip(),
                district=(fields.get("district") or "inne").strip(),
                district_note=fields.get("districtNote", ""),
                date=fields.get("date", ""),
                title_pl=fields.get("titlePl", ""),
                title_en=fields.get("titleEn", ""),
                note_pl=fields.get("notePl", ""),
                note_en=fields.get("noteEn", ""),
                horizon=float(fields["horizon"]) if fields.get("horizon") else None,
                vanishing=float(fields["vanishing"]) if fields.get("vanishing") else None,
            )
        finally:
            tmp_path.unlink(missing_ok=True)
        return self._json({"ok": True, "plate": plate_id, "source": target, "meta": meta})

    def _assign(self):
        payload = json.loads(self._body() or b"{}")
        db = cr.load()
        plate = cr.find_plate(db, payload.get("plate", ""))
        if payload.get("city"):
            plate["city"] = payload["city"]
        if payload.get("district"):
            plate["district"] = payload["district"]
        if "districtNote" in payload:
            plate["districtNote"] = payload["districtNote"]
        cr.save(db)
        result = cr.publish(db)
        return self._json({"ok": True, "place": cr.place_label(db, plate),
                           "stats": result["catalog"]["stats"]})

    def _generate(self):
        payload = json.loads(self._body() or b"{}")
        db = cr.load()
        plate = cr.find_plate(db, payload.get("plate", ""))
        wanted = payload.get("variant", "all")
        keys = list(cr.VARIANTS) if wanted == "all" else [wanted]
        done = []
        for key in keys:
            done.append(cr.generate_one(db, plate, key, payload.get("provider"), bool(payload.get("force"))))
            cr.save(db)
        result = cr.publish(db)
        return self._json({"ok": True, "variants": done, "stats": result["catalog"]["stats"],
                           "problems": result["problems"]})


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="CITY REBORN local bridge")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--host", default="0.0.0.0")
    args = parser.parse_args(argv)

    providers = cr.configured_providers()
    print("CITY REBORN — local bridge")
    print(f"  app        http://127.0.0.1:{args.port}/city-reborn/")
    print(f"  providers  {', '.join(providers) if providers else 'NONE — the archive works, generation is disabled'}")
    if not providers:
        print(cr.CONFIG_GUIDE)
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    server.daemon_threads = True
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nstopped")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
