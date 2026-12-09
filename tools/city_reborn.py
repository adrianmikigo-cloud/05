#!/usr/bin/env python3
"""CITY REBORN — AI war-damage restoration pipeline (stdlib only).

The archival photograph is the *reference*, never the subject: the pipeline
keeps the camera position, street axis, building footprints and landmarks and
asks an image model for the same place, rebuilt.

    python3 tools/city_reborn.py doctor
    python3 tools/city_reborn.py ingest photo.png --city warsaw --district inne \
        --date 1945 --title-pl "Warszawa — ulica w gruzach" --title-en "Warsaw — street in ruins"
    python3 tools/city_reborn.py prompts warsaw-1945-street-01
    python3 tools/city_reborn.py generate warsaw-1945-street-01 --variant all
    python3 tools/city_reborn.py assign warsaw-1945-street-01 --district srodmiescie
    python3 tools/city_reborn.py publish
    python3 tools/city_reborn.py list

Where things live
-----------------
city-reborn/data/plates.json   source of truth: cities, districts, plates, provenance
city-reborn/data/catalog.json  derived (dimensions, hashes, counts) — what the app loads
city-reborn/source/<city>/<district>/<plate>.<ext>
city-reborn/restored/<plate>/<variant>.<ext>

Image generation providers (set ONE of these, never commit a key):

  GEMINI_API_KEY          Google AI Studio key  → gemini-2.5-flash-image (default)
  OPENAI_API_KEY          OpenAI key            → gpt-image-1
  CITY_REBORN_COMFY_URL   local/remote ComfyUI  → CITY_REBORN_COMFY_WORKFLOW=<api.json>

Optional: CITY_REBORN_PROVIDER=gemini|openai|comfyui (default: first configured),
CITY_REBORN_GEMINI_MODEL=..., CITY_REBORN_OPENAI_MODEL=..., CITY_REBORN_TIMEOUT=180.

If no provider is configured the command exits with code 3 and prints exactly
what to set — it never falls back to stock imagery.
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import hashlib
import json
import mimetypes
import os
import pathlib
import re
import shutil
import struct
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / "city-reborn"
DATA = APP / "data"
PLATES = DATA / "plates.json"
CATALOG = DATA / "catalog.json"
INDEX = DATA / "index.json"          # light public contract: no variants, no thumbs
SOURCE = APP / "source"
RESTORED = APP / "restored"
PROVENANCE = DATA / "provenance"      # one dossier per plate: provenance/<plate-id>.json
PROMPTS = DATA / "prompts"            # one frozen prompt file per plate/variant

VARIANTS = {
    "historical": "Historical Restoration",
    "modern": "Modern Restoration",
    "future": "Future City",
}

# ── The preservation lock: the same place, never a new city ──────────────────
PRESERVE = (
    "Use the attached archival photograph as a strict geometric reference. Keep the camera "
    "position, focal length, framing, horizon line and the one-point perspective identical. "
    "Keep the street width and direction, the building footprints, storey heights, rooflines, "
    "cornices, window rhythm, the street furniture and lamp posts, and the people, in exactly "
    "the same places. Do not invent a different street, do not move any building, do not turn "
    "this into another city. Where a fragment is destroyed beyond recovery, rebuild it so it is "
    "architecturally consistent with the surviving fragments around it."
)

STYLE = {
    "historical": (
        "Restore the street to its historical appearance, as it stood before the war. Rebuild the "
        "facades in the local pre-war style: lime-plastered eclectic and neoclassical townhouses in "
        "cream, ochre and pale grey, restored stucco window surrounds, quoins and cornices, "
        "wrought-iron balconies, steep red-tile and weathered copper roofs with dormers, timber "
        "shopfronts with canvas awnings, granite cobblestones, repaired stone sidewalks, cast-iron "
        "street lamps and overhead tram wires. Period-appropriate details only. Calm early-spring "
        "afternoon light."
    ),
    "modern": (
        "Restore the street today, keeping the city's character. Same massing and cornice lines, "
        "cleaned stone and warm plaster facades, tall windows with slim dark frames, discreet "
        "recessed balconies and glass loggias, a few contemporary ground-floor shopfronts with dark "
        "steel and large glazing, cafe tables and awnings, granite-banded asphalt, smooth sidewalks "
        "with tactile strips, modern LED lighting on the historic lamp posts, young street trees in "
        "grates, a bicycle lane, benches and planters. Bright natural daylight, clean and lived-in."
    ),
    "future": (
        "Show the same street in 2050: a green, human-scaled future city. The historic street walls "
        "stay at street level with their cornices and window rhythm intact; light timber-and-glass "
        "upper storeys are set back above them, with planted terraces and cascading greenery, "
        "photovoltaic canopies and slim solar awnings, a timber-and-glass tram shelter, permeable "
        "paving with grass joints and rain gardens, tall street trees, warm low-level lighting, "
        "benches and bike parking. Calm pedestrians and children. Golden late-afternoon light."
    ),
}

CAMERA = (
    "Ultra photorealistic architectural photography, 50mm lens at eye level, natural daylight, "
    "fine detail, cinematic colour grading, professional city photography, no text, no watermark, "
    "no CGI look, same landscape framing and aspect ratio as the reference photograph."
)


# ── helpers ──────────────────────────────────────────────────────────────────
def now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def sha256_file(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def image_meta(path: pathlib.Path) -> dict:
    """Width/height/format from the header — PNG, JPEG and WebP, no Pillow."""
    with path.open("rb") as fh:
        head = fh.read(64)
        if head[:8] == b"\x89PNG\r\n\x1a\n":
            width, height = struct.unpack(">II", head[16:24])
            bit_depth, colour_type = head[24], head[25]
            channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}.get(colour_type, 3)
            grey = colour_type in (0, 4)
            return {
                "format": "png",
                "width": width,
                "height": height,
                "bitDepth": bit_depth,
                "channels": channels,
                "colour": "monochrome" if grey else "rgb",
            }
        if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
            fh.seek(12)
            while True:
                chunk = fh.read(8)
                if len(chunk) < 8:
                    break
                fourcc, size = chunk[:4], struct.unpack("<I", chunk[4:])[0]
                if fourcc == b"VP8X":
                    flags = fh.read(4)
                    width = 1 + int.from_bytes(fh.read(3), "little")
                    height = 1 + int.from_bytes(fh.read(3), "little")
                    return {"format": "webp", "width": width, "height": height,
                            "bitDepth": 8, "channels": 4, "colour": "rgb"}
                fh.seek(size + (size & 1), 1)
            raise ValueError(f"unsupported WebP header: {path}")
        if head[:2] == b"\xff\xd8":
            fh.seek(2)
            while True:
                marker = fh.read(2)
                if len(marker) < 2 or marker[0] != 0xFF:
                    break
                code = marker[1]
                if code in (0xD8, 0xD9):
                    continue
                length = struct.unpack(">H", fh.read(2))[0]
                if code in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    precision, height, width = struct.unpack(">BHH", fh.read(5))
                    channels = fh.read(1)[0]
                    return {"format": "jpeg", "width": width, "height": height,
                            "bitDepth": precision, "channels": channels,
                            "colour": "monochrome" if channels == 1 else "rgb"}
                fh.seek(length - 2, 1)
            raise ValueError(f"unsupported JPEG header: {path}")
    raise ValueError(f"unsupported image format: {path}")


def enrich(path: pathlib.Path) -> dict:
    meta = image_meta(path)
    meta["bytes"] = path.stat().st_size
    meta["sha256"] = sha256_file(path)
    meta["aspect"] = round(meta["width"] / meta["height"], 4) if meta["height"] else None
    meta["orientation"] = ("landscape" if (meta["aspect"] or 0) > 1.02
                           else "portrait" if (meta["aspect"] or 0) < 0.98 else "square")
    return meta


def build_thumbs(db: dict | None = None) -> dict:
    """WebP previews next to every published PNG (the full PNG stays the master).

    The gallery grid otherwise downloads 2.7 MB per card. With ImageMagick the
    previews are built here; without it the app simply falls back to the PNG,
    so a missing `convert` never breaks the build (Pages has no reachable CDN
    budget to spend on thumbnails).
    """
    converter = shutil.which("convert")
    made, sizes = 0, {320: 0, 640: 0, 1280: 0}
    if not converter:
        return {"converter": None, "made": 0, "sizes": sizes, "reused": 0,
                "note": "ImageMagick not found — catalog.json records no thumbs; the app uses the PNGs"}
    pngs = [ROOT / p["source"] for p in (db or {}).get("plates", []) if p.get("source")]
    pngs += [path for path in RESTORED.rglob("*.png")]
    for png in pngs:
        if not png.is_file():
            continue
        for width in sizes:
            out = png.with_name(f"{png.stem}-{width}.webp")
            if out.is_file() and out.stat().st_mtime >= png.stat().st_mtime:
                sizes[width] += 1
                continue
            proc = subprocess.run(
                [converter, str(png), "-resize", f"{width}x", "-quality", "82",
                 "-define", "webp:method=6", str(out)],
                capture_output=True, text=True)
            if proc.returncode == 0 and out.is_file():
                made += 1
                sizes[width] += 1
            else:
                print(f"  ! thumb failed: {rel(png)} @{width}: {proc.stderr.strip()[:160]}",
                      file=sys.stderr)
    return {"converter": "imagemagick", "made": made, "reused": sum(sizes.values()) - made,
            "sizes": {k: v for k, v in sizes.items() if v},
            "note": "suffix -<width>.webp is derived, never edited; rebuild with tools/city_reborn.py publish"}


def thumb_of(path: pathlib.Path, width: int = 640) -> str:
    """The -<width>.webp twin of a published PNG, or '' when it was not built."""
    candidate = path.with_name(f"{path.stem}-{width}.webp")
    return rel(candidate) if candidate.is_file() else ""


def translit(text: str) -> str:
    table = str.maketrans({
        "ą": "a", "ć": "c", "ę": "e", "ł": "l", "ń": "n", "ó": "o", "ś": "s", "ź": "z", "ż": "z",
        "Ą": "a", "Ć": "c", "Ę": "e", "Ł": "l", "Ń": "n", "Ó": "o", "Ś": "s", "Ź": "z", "Ż": "z",
    })
    text = text.translate(table)
    text = re.sub(r"[^A-Za-z0-9]+", "-", text).strip("-").lower()
    return re.sub(r"-{2,}", "-", text) or "plate"


def load() -> dict:
    if not PLATES.is_file():
        return {"version": 1, "project": "CITY REBORN", "cities": {}, "districts": {}, "plates": []}
    return json.loads(PLATES.read_text(encoding="utf-8"))


def save(db: dict) -> None:
    DATA.mkdir(parents=True, exist_ok=True)
    PLATES.write_text(json.dumps(db, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def find_plate(db: dict, plate_id: str) -> dict:
    for plate in db["plates"]:
        if plate["id"] == plate_id:
            return plate
    raise SystemExit(f"ERROR: no plate with id {plate_id!r} (try: python3 tools/city_reborn.py list)")


def rel(path: pathlib.Path) -> str:
    return path.relative_to(ROOT).as_posix()


def title_of(plate: dict, lang: str = "pl") -> str:
    value = plate.get("title")
    if isinstance(value, dict):
        return value.get(lang) or value.get("en") or value.get("pl") or plate["id"]
    return value or plate["id"]


def district_key(db: dict, key: str) -> str:
    """CITY REBORN district key → WARSAW MAP district id (empty = no claim).

    The two projects keep their own vocabularies; `districtNote` explains
    `inne`. This is the *only* translation table, and it is explicit — a key
    that is not listed here stays empty rather than being guessed.
    """
    return (db.get("districtKeys") or {}).get(key, "")


def place_label(db: dict, plate: dict, lang: str = "pl") -> str:
    city = db["cities"].get(plate.get("city", ""), {})
    district = db["districts"].get(plate.get("district", ""), {})
    parts = [city.get(lang) or city.get("en") or plate.get("city", ""),
             district.get(lang) or district.get("en") or plate.get("district", "")]
    return " · ".join(p for p in parts if p)


# ── prompts ──────────────────────────────────────────────────────────────────
def compose_prompt(style: str, camera: str = CAMERA, preserve: str = PRESERVE,
                   perspective: str = "", context: str = "", extra: str = "",
                   variant_label: str = "") -> str:
    """Deterministic prompt assembly — the single place prompts are born.

    A frozen prompt file (data/prompts/<plate>/<variant>.json) stores the same
    blocks, so a dossier can be replayed with the exact words even after the
    global STYLE / CAMERA text changes.
    """
    tail = f" Variant: {variant_label}." if variant_label else ""
    return f"{preserve}{perspective}{context}{extra} {style} {camera}{tail}"


def prompt_parts(db: dict, plate: dict) -> dict:
    """The plate-specific blocks that a frozen prompt stores alongside the copy."""
    place = place_label(db, plate, "en")
    when = plate.get("date") or ""
    guides = plate.get("guides") or {}
    perspective = ""
    if guides:
        bits = []
        if guides.get("horizon") is not None:
            bits.append(f"horizon at {round(guides['horizon'] * 100)}% of the frame height")
        if guides.get("vanishingX") is not None:
            bits.append(f"vanishing point at {round(guides['vanishingX'] * 100)}% of the frame width")
        if bits:
            perspective = " Perspective lock: " + ", ".join(bits) + "."
    note = (plate.get("note") or {}).get("en") if isinstance(plate.get("note"), dict) else plate.get("note")
    context = f" Location: {place}, {when}." if place or when else ""
    extra = f" Archival note: {note}." if note else ""
    return {"preserve": PRESERVE, "perspective": perspective, "context": context,
            "extra": extra, "camera": CAMERA}


def build_prompt(db: dict, plate: dict, variant: str) -> str:
    if variant not in STYLE:
        raise SystemExit(f"ERROR: unknown variant {variant!r} (choose: {', '.join(VARIANTS)})")
    parts = prompt_parts(db, plate)
    return compose_prompt(STYLE[variant], parts["camera"], parts["preserve"],
                          parts["perspective"], parts["context"], parts["extra"],
                          VARIANTS[variant])


# ── providers ────────────────────────────────────────────────────────────────
def http_json(url: str, payload: dict, headers: dict, timeout: int) -> dict:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=body, method="POST",
                                 headers={"Content-Type": "application/json", **headers})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode("utf-8"))


def call_gemini(prompt: str, image_path: pathlib.Path, out: pathlib.Path, timeout: int) -> dict:
    key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not set")
    model = os.environ.get("CITY_REBORN_GEMINI_MODEL", "gemini-2.5-flash-image")
    mime = mimetypes.guess_type(image_path.name)[0] or "image/png"
    payload = {
        "contents": [{"role": "user", "parts": [
            {"text": prompt},
            {"inline_data": {"mime_type": mime, "data": base64.b64encode(image_path.read_bytes()).decode()}},
        ]}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }
    data = http_json(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        payload, {"x-goog-api-key": key}, timeout)
    for candidate in data.get("candidates", []):
        for part in candidate.get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                out.write_bytes(base64.b64decode(inline["data"]))
                return {"provider": "gemini", "model": model,
                        "mime": inline.get("mimeType") or inline.get("mime_type") or "image/png"}
    raise RuntimeError(f"Gemini returned no image: {json.dumps(data)[:400]}")


def _multipart(fields: dict, file_field: str, file_path: pathlib.Path) -> tuple[bytes, str]:
    boundary = "----cityreborn" + hashlib.sha1(os.urandom(16)).hexdigest()
    chunks: list[bytes] = []
    for name, value in fields.items():
        chunks.append(f"--{boundary}\r\nContent-Disposition: form-data; name=\"{name}\"\r\n\r\n{value}\r\n".encode())
    mime = mimetypes.guess_type(file_path.name)[0] or "image/png"
    chunks.append(
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"{file_field}\"; "
        f"filename=\"{file_path.name}\"\r\nContent-Type: {mime}\r\n\r\n".encode())
    chunks.append(file_path.read_bytes())
    chunks.append(f"\r\n--{boundary}--\r\n".encode())
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def call_openai(prompt: str, image_path: pathlib.Path, out: pathlib.Path, timeout: int) -> dict:
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        raise RuntimeError("OPENAI_API_KEY is not set")
    model = os.environ.get("CITY_REBORN_OPENAI_MODEL", "gpt-image-1")
    body, content_type = _multipart(
        {"model": model, "prompt": prompt, "size": "auto", "input_fidelity": "high", "n": "1"},
        "image", image_path)
    req = urllib.request.Request("https://api.openai.com/v1/images/edits", data=body, method="POST",
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": content_type})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        data = json.loads(res.read().decode("utf-8"))
    items = data.get("data") or []
    if not items or not items[0].get("b64_json"):
        raise RuntimeError(f"OpenAI returned no image: {json.dumps(data)[:400]}")
    out.write_bytes(base64.b64decode(items[0]["b64_json"]))
    return {"provider": "openai", "model": model, "mime": "image/png"}


def call_comfyui(prompt: str, image_path: pathlib.Path, out: pathlib.Path, timeout: int) -> dict:
    base = (os.environ.get("CITY_REBORN_COMFY_URL") or "").rstrip("/")
    workflow_path = os.environ.get("CITY_REBORN_COMFY_WORKFLOW")
    if not base:
        raise RuntimeError("CITY_REBORN_COMFY_URL is not set")
    if not workflow_path or not pathlib.Path(workflow_path).is_file():
        raise RuntimeError("CITY_REBORN_COMFY_WORKFLOW must point at a ComfyUI API workflow JSON")
    template = pathlib.Path(workflow_path).read_text(encoding="utf-8")
    image_b64 = base64.b64encode(image_path.read_bytes()).decode()
    graph = json.loads(template.replace("{{PROMPT}}", json.dumps(prompt)[1:-1]).replace("{{IMAGE}}", image_b64))
    submitted = http_json(f"{base}/prompt", {"prompt": graph, "client_id": "city-reborn"}, {}, timeout)
    prompt_id = submitted.get("prompt_id")
    if not prompt_id:
        raise RuntimeError(f"ComfyUI rejected the workflow: {json.dumps(submitted)[:400]}")
    deadline = dt.datetime.now().timestamp() + timeout
    history = {}
    while dt.datetime.now().timestamp() < deadline:
        with urllib.request.urlopen(f"{base}/history/{prompt_id}", timeout=30) as res:
            history = json.loads(res.read().decode("utf-8"))
        if prompt_id in history:
            break
        import time
        time.sleep(2)
    node = next(iter(history.get(prompt_id, {}).get("outputs", {}).values()), None)
    if not node or not node.get("images"):
        raise RuntimeError("ComfyUI produced no image")
    image = node["images"][0]
    query = urllib.parse.urlencode({"filename": image["filename"], "subfolder": image.get("subfolder", ""),
                                    "type": image.get("type", "output")})
    with urllib.request.urlopen(f"{base}/view?{query}", timeout=60) as res:
        out.write_bytes(res.read())
    return {"provider": "comfyui", "model": "workflow", "mime": "image/png"}


PROVIDERS = {"gemini": call_gemini, "openai": call_openai, "comfyui": call_comfyui}


def configured_providers() -> list[str]:
    found = []
    if os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY"):
        found.append("gemini")
    if os.environ.get("OPENAI_API_KEY"):
        found.append("openai")
    if os.environ.get("CITY_REBORN_COMFY_URL") and os.environ.get("CITY_REBORN_COMFY_WORKFLOW"):
        found.append("comfyui")
    return found


CONFIG_GUIDE = """\
No image model is connected — generation is disabled (this is deliberate: no stock fillers).

Pick ONE provider and export its key before running `generate`:

  # Google Gemini (default model: gemini-2.5-flash-image — best fidelity on archival photos)
  export GEMINI_API_KEY="..."                     # https://aistudio.google.com/apikey
  export CITY_REBORN_GEMINI_MODEL="gemini-2.5-flash-image"   # optional

  # OpenAI
  export OPENAI_API_KEY="..."                     # https://platform.openai.com/api-keys
  export CITY_REBORN_OPENAI_MODEL="gpt-image-1"   # optional

  # local ComfyUI (img2img workflow in API format)
  export CITY_REBORN_COMFY_URL="http://127.0.0.1:8188"
  export CITY_REBORN_COMFY_WORKFLOW="/path/to/workflow_api.json"   # {{PROMPT}} / {{IMAGE}} placeholders

Optional: CITY_REBORN_PROVIDER=gemini|openai|comfyui, CITY_REBORN_TIMEOUT=180.

Then:  python3 tools/city_reborn.py generate <plate-id> --variant all
Or wire the same key into the local bridge:  python3 tools/city_reborn_server.py
"""


# ── publish ──────────────────────────────────────────────────────────────────
ALLOW_LIST = ROOT / "tools" / "pages-keep-png.txt"
ALLOW_MARKER = "# ── CITY REBORN — maintained by tools/city_reborn.py publish ──"


def sync_pages_allowlist() -> int:
    """Make sure every CITY REBORN PNG survives the Pages artifact.

    tools/build_pages_artifact.py drops any PNG that is not listed in
    tools/pages-keep-png.txt (the repository keeps ~1.4 GiB of masters that the
    site never serves). Plates and restorations are new PNGs, so publish keeps a
    dedicated, sorted block in that list up to date.
    """
    if not ALLOW_LIST.is_file():
        return 0
    text = ALLOW_LIST.read_text(encoding="utf-8")
    head, sep, tail = text.partition(ALLOW_MARKER)
    base = head.rstrip("\n")
    # wpisy spoza bloku CITY REBORN (plansze, kadry HD, wzorzec stylu) muszą przeżyć
    # regenerację — wcześniej ten krok je kasował i deploy publikował 404.
    tail_lines = tail.splitlines()
    # Komentarze i wpisy trzymamy osobno: sortowanie razem przestawiało komentarz
    # między nazwami plików. Komentarze niosą powód zmian w budżecie Pages,
    # więc każdy deploy je przepisywał i mieszał. Wpisy CITY REBORN idą na koniec.
    tail_comments = [ln for ln in tail_lines if ln.startswith("#")]
    keep_other = [ln for ln in tail_lines
                  if ln.strip() and not ln.startswith("#") and not ln.startswith("city-reborn/")]
    pngs = sorted(set(rel(path) for path in APP.rglob("*.png")) | set(keep_other))
    block = [ALLOW_MARKER] + tail_comments + pngs
    # Pusta linia oddziela blok CITY REBORN od wpisów reszty serwisu. Bez tego
    # każdy deploy dopisywał/usował jedną linię i lista drgała w git status.
    base = base.rstrip("\n")
    ALLOW_LIST.write_text(base + "\n\n" + "\n".join(block) + "\n", encoding="utf-8")
    return len(pngs)


def stable_stamp(target: pathlib.Path, fresh: dict) -> str:
    """Keep the previous `generated` when the new payload is otherwise identical."""
    if not target.is_file():
        return ""
    try:
        current = json.loads(target.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return ""
    def strip(data: dict) -> dict:
        # `publishedPngs` is added by sync_pages_allowlist after the file is
        # written, so it is not part of the payload we compare.
        body = {k: v for k, v in data.items() if k != "generated"}
        if isinstance(body.get("stats"), dict):
            body["stats"] = {k: v for k, v in body["stats"].items() if k != "publishedPngs"}
        return body

    def canonical(data: dict) -> str:
        # The payload goes through the same serialisation as the file itself
        # (int thumb sizes become strings on disk), so the comparison is exact.
        return json.dumps(json.loads(json.dumps(strip(data))), sort_keys=True, ensure_ascii=False)

    return (current.get("generated") or "") if canonical(current) == canonical(fresh) else ""


def build_index(catalog: dict, db: dict) -> dict:
    """The light public contract: what exists, where, and how much of it.

    `catalog.json` is for the archive UI (variants, thumbs, dossiers). This file
    is for *other* projects — WARSAW MAP, the game, a paper — that need the list
    of plates and their anchors without downloading the heavy payload.
    Nothing here is invented: an empty field stays empty.
    """
    plates = []
    for plate in catalog.get("plates", []):
        variants = [v for v in plate.get("variants", []) if v.get("status") == "ready"]
        plates.append({
            "id": plate["id"],
            "city": plate.get("city", ""),
            "district": plate.get("district", ""),
            "districtKey": district_key(db, plate.get("district", "")),
            "date": plate.get("date", ""),
            "title": plate.get("title"),
            "place": plate.get("place", ""),
            "ready": len(variants),
            "variants": [v["key"] for v in variants],
            "storyPlace": plate.get("storyPlace", ""),
            "mapPlace": plate.get("mapPlace", ""),
            "sourceUrl": plate.get("sourceUrl", ""),
        })
    keys = {}
    for key, label in (db.get("districts") or {}).items():
        keys[key] = {"pl": label.get("pl", key), "en": label.get("en", key),
                     "districtKey": district_key(db, key)}
    return {
        "schema": "city-reborn/index@1",
        "generated": catalog.get("generated"),
        "project": catalog.get("project", "CITY REBORN"),
        "note": catalog.get("note"),
        "cities": catalog.get("cities", {}),
        "districts": keys,
        "plates": plates,
        "stats": {
            "plates": len(plates),
            "readyVariants": sum(p["ready"] for p in plates),
            "withSource": sum(1 for p in plates if p["sourceUrl"]),
            "withMapPlace": sum(1 for p in plates if p["mapPlace"]),
            "withStoryPlace": sum(1 for p in plates if p["storyPlace"]),
        },
    }


def publish(db: dict) -> dict:
    plates = []
    problems = []
    thumbs = build_thumbs(db)
    for plate in db["plates"]:
        source = ROOT / plate["source"]
        if not source.is_file():
            problems.append(f"{plate['id']}: missing source {plate['source']}")
            continue
        entry = dict(plate)
        entry["title"] = plate.get("title") if isinstance(plate.get("title"), dict) else {
            "pl": plate.get("title") or plate["id"], "en": plate.get("title") or plate["id"]}
        entry["storyPlace"] = plate.get("storyPlace", "")
        entry["mapPlace"] = plate.get("mapPlace", "")
        entry["sourceMeta"] = enrich(source)
        entry["sourceThumb"] = thumb_of(source, 640)
        entry["place"] = place_label(db, plate)
        variants = []
        for key, label in VARIANTS.items():
            record = (plate.get("variants") or {}).get(key) or {}
            item = {"key": key, "label": label, "status": record.get("status", "pending")}
            if record.get("file"):
                target = ROOT / record["file"]
                if target.is_file():
                    item.update({
                        "file": record["file"],
                        "thumb": thumb_of(target, 640),
                        "meta": enrich(target),
                        "generated": record.get("generated"),
                        "provider": record.get("provider"),
                        "model": record.get("model"),
                        "prompt": record.get("prompt"),
                        "promptVersion": record.get("promptVersion", 1),
                        "promptFile": record.get("promptFile"),
                        "outputSha256": record.get("outputSha256"),
                    })
                    item["status"] = "ready"
                else:
                    problems.append(f"{plate['id']}/{key}: missing file {record['file']}")
                    item["status"] = "missing"
            variants.append(item)
        entry["variants"] = variants
        history = {}
        for key, items in (plate.get("history") or {}).items():
            kept = [h for h in items if not h.get("archived") or (ROOT / h["archived"]).is_file()]
            if kept:
                history[key] = kept
        entry["history"] = history
        entry["historyCount"] = sum(len(v) for v in history.values())
        entry["ready"] = sum(1 for v in variants if v["status"] == "ready")
        dossier_path = write_dossier(db, plate)
        entry["dossier"] = rel(dossier_path)
        entry["dossierSha256"] = sha256_file(dossier_path)
        plates.append(entry)

    catalog = {
        "generated": now_iso(),
        "project": db.get("project", "CITY REBORN"),
        "version": db.get("version", 1),
        "note": "AI reconstructions are hypotheses of rebuilding, not documentation.",
        "cities": db.get("cities", {}),
        "districts": db.get("districts", {}),
        "plates": plates,
        "stats": {
            "plates": len(plates),
            "readyVariants": sum(p["ready"] for p in plates),
            "cities": len({p.get("city") for p in plates if p.get("city")}),
        },
    }
    catalog["thumbs"] = thumbs
    DATA.mkdir(parents=True, exist_ok=True)
    stamp = stable_stamp(CATALOG, catalog)
    if stamp:
        catalog["generated"] = stamp
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    index = build_index(catalog, db)
    stamp = stable_stamp(INDEX, index)
    if stamp:
        index["generated"] = stamp
    INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    catalog["stats"]["publishedPngs"] = sync_pages_allowlist()
    return {"catalog": catalog, "problems": problems, "thumbs": thumbs}


# ── commands ─────────────────────────────────────────────────────────────────
def cmd_doctor(args) -> int:
    providers = configured_providers()
    print("CITY REBORN — environment")
    print(f"  python           {sys.version.split()[0]}")
    print(f"  plates.json      {'yes' if PLATES.is_file() else 'missing'}")
    print(f"  providers        {', '.join(providers) if providers else 'NONE'}")
    if not providers:
        print()
        print(CONFIG_GUIDE)
    if PLATES.is_file():
        db = load()
        total = sum(len(p.get("variants") or {}) for p in db["plates"])
        ready = sum(1 for p in db["plates"] for v in (p.get("variants") or {}).values()
                    if v.get("status") == "ready")
        print(f"  plates           {len(db['plates'])} ({ready}/{total} variants ready)")
    return 0


def cmd_list(args) -> int:
    db = load()
    if not db["plates"]:
        print("No plates yet. Add one: python3 tools/city_reborn.py ingest <photo>")
        return 0
    for plate in db["plates"]:
        ready = sum(1 for v in (plate.get("variants") or {}).values() if v.get("status") == "ready")
        print(f"{plate['id']:38} {place_label(db, plate):28} {ready}/3  {title_of(plate)}")
    return 0


def ingest_file(src: pathlib.Path, *, city="warsaw", district="inne", district_note="", date="",
                title_pl="", title_en="", note_pl="", note_en="", horizon=None, vanishing=None,
                plate_id=None, db=None, source_url="", source_archive="", source_credit="",
                source_license="", story_place="", map_place="") -> tuple[str, str, dict]:
    """Copy a photograph into the archive and register it. Returns (id, rel_path, image_meta)."""
    if not src.is_file():
        raise FileNotFoundError(src)
    db = db if db is not None else load()
    meta = image_meta(src)
    if city not in db["cities"]:
        db["cities"][city] = {"pl": city, "en": city}
    if district not in db["districts"]:
        db["districts"][district] = {"pl": district, "en": district}
    base = plate_id or translit(f"{city}-{date or ''}-{title_en or title_pl or src.stem}")
    candidate, n = base, 2
    existing = {p["id"] for p in db["plates"]}
    while candidate in existing:
        candidate = f"{base}-{n}"
        n += 1
    target_dir = SOURCE / city / district
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / f"{candidate}{src.suffix.lower()}"
    target.write_bytes(src.read_bytes())
    db["plates"].append({
        "id": candidate,
        "city": city,
        "district": district,
        "districtNote": district_note,
        "date": date,
        "title": {"pl": title_pl or src.stem, "en": title_en or title_pl or src.stem},
        "note": {"pl": note_pl, "en": note_en},
        "source": rel(target),
        "sourceHash": sha256_file(target),
        "sourceUrl": source_url,
        "sourceArchive": source_archive,
        "sourceCredit": source_credit,
        "sourceLicense": source_license,
        "storyPlace": story_place,
        "mapPlace": map_place,
        "guides": ({"horizon": horizon, "vanishingX": vanishing} if (horizon is not None or vanishing is not None) else {}),
        "added": now_iso(),
        "variants": {},
    })
    save(db)
    publish(db)
    return candidate, rel(target), meta


def cmd_ingest(args) -> int:
    src = pathlib.Path(args.image).expanduser()
    if not src.is_file():
        print(f"ERROR: {src} does not exist", file=sys.stderr)
        return 1
    plate_id, target, meta = ingest_file(
        src, city=args.city, district=args.district, district_note=args.district_note, date=args.date,
        title_pl=args.title_pl, title_en=args.title_en, note_pl=args.note_pl, note_en=args.note_en,
        horizon=args.horizon, vanishing=args.vanishing, plate_id=args.id,
        source_url=args.source_url, source_archive=args.source_archive,
        source_credit=args.source_credit, source_license=args.source_license,
        story_place=args.story_place, map_place=args.map_place)
    print(f"ingested {plate_id}: {meta['width']}×{meta['height']} {meta['format']} → {target}")
    print(f"next: python3 tools/city_reborn.py generate {plate_id} --variant all")
    return 0


def cmd_assign(args) -> int:
    db = load()
    plate = find_plate(db, args.plate)
    if args.city:
        if args.city not in db["cities"]:
            print(f"ERROR: unknown city {args.city!r} — add it to city-reborn/data/plates.json", file=sys.stderr)
            return 1
        plate["city"] = args.city
    if args.district:
        if args.district not in db["districts"]:
            print(f"ERROR: unknown district {args.district!r} — add it to city-reborn/data/plates.json", file=sys.stderr)
            return 1
        plate["district"] = args.district
    if args.district_note is not None:
        plate["districtNote"] = args.district_note
    save(db)
    publish(db)
    print(f"{plate['id']} → {place_label(db, plate)}")
    return 0


def cmd_prompts(args) -> int:
    db = load()
    plate = find_plate(db, args.plate)
    for key in VARIANTS:
        print(f"\n=== {key} · {VARIANTS[key]} ===\n")
        print(build_prompt(db, plate, key))
    return 0


def provider_model(provider: str) -> str:
    """The model name a provider would use right now (for the cache key)."""
    if provider == "gemini":
        return os.environ.get("CITY_REBORN_GEMINI_MODEL", "gemini-2.5-flash-image")
    if provider == "openai":
        return os.environ.get("CITY_REBORN_OPENAI_MODEL", "gpt-image-1")
    return "workflow"


def cache_key(db: dict, plate: dict, variant: str) -> str:
    """Content key for the generation cache: the photograph + variant + exact prompt.

    Same photo, same variant, same words → the previous output is reused, so a
    rebuild never burns tokens. The model that produced it stays recorded in the
    frozen prompt and in the dossier; `generate --force` asks for a fresh render
    with the currently connected model instead of the cache.
    """
    payload = json.dumps({
        "source": plate.get("sourceHash") or "",
        "variant": variant,
        "promptVersion": 1,
        "prompt": build_prompt(db, plate, variant),
    }, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]


def find_cached(db: dict, plate: dict, variant: str, force: bool = False) -> pathlib.Path | None:
    """A previous output with the same content key, read from its frozen prompt."""
    if force or not PROMPTS.is_dir():
        return None
    key = cache_key(db, plate, variant)
    for frozen in PROMPTS.glob(f"*/{variant}.json"):
        try:
            record = json.loads(frozen.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if record.get("cacheKey") != key:
            continue
        output = record.get("output")
        if output and (ROOT / output).is_file():
            return ROOT / output
    return None


def write_frozen_prompt(db: dict, plate: dict, variant: str, provider: str, model: str,
                        output: pathlib.Path) -> dict:
    """Freeze the exact prompt + blocks of a finished variant next to its dossier."""
    parts = prompt_parts(db, plate)
    meta = enrich(output)
    frozen = {
        "plate": plate["id"],
        "variant": variant,
        "label": VARIANTS[variant],
        "promptVersion": 1,
        "cacheKey": cache_key(db, plate, variant),
        "prompt": build_prompt(db, plate, variant),
        "blocks": {"style": STYLE[variant], **parts},
        "source": plate["source"],
        "sourceHash": plate.get("sourceHash"),
        "provider": provider,
        "model": model,
        "output": rel(output),
        "outputMeta": {k: v for k, v in meta.items() if k != "sha256"},
        "outputSha256": meta["sha256"],
        "generated": now_iso(),
    }
    target = PROMPTS / plate["id"] / f"{variant}.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(frozen, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return frozen


def archive_output(plate: dict, variant: str, target: pathlib.Path, record: dict) -> str:
    """Keep the previous PNG + its frozen prompt when a variant is overwritten.

    A regeneration never destroys evidence: the old file moves to
    restored/<plate>/history/<variant>-<timestamp>.png and its dossier entry
    keeps pointing at it. Returns the archived path ("" when there was nothing).
    """
    if not target.is_file() or not record.get("file"):
        return ""
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    history_dir = RESTORED / plate["id"] / "history"
    history_dir.mkdir(parents=True, exist_ok=True)
    archived = history_dir / f"{variant}-{stamp}.png"
    shutil.copy2(target, archived)
    frozen = record.get("promptFile")
    if frozen:
        frozen_path = ROOT / frozen
        if frozen_path.is_file():
            shutil.copy2(frozen_path, history_dir / f"{variant}-{stamp}.json")
    return rel(archived)


def history_entry(record: dict, *, archived: str, reason: str) -> dict:
    return {
        "generated": record.get("generated"),
        "provider": record.get("provider"),
        "model": record.get("model"),
        "promptVersion": record.get("promptVersion", 1),
        "sha256": record.get("outputSha256"),
        "file": record.get("file"),
        "archived": archived,
        "promptFile": record.get("promptFile"),
        "reason": reason,
        "supersededAt": now_iso(),
    }


def append_history(plate: dict, variant: str, entry: dict) -> None:
    bucket = plate.setdefault("history", {}).setdefault(variant, [])
    bucket.append(entry)


def generate_one(db: dict, plate: dict, variant: str, provider: str | None, force: bool,
                 reason: str = "") -> dict:
    record = (plate.setdefault("variants", {})).get(variant) or {}
    target = RESTORED / plate["id"] / f"{variant}.png"
    if record.get("status") == "ready" and target.is_file() and not force:
        return {"variant": variant, "status": "skipped", "file": record["file"]}
    available = configured_providers()
    if not available:
        raise SystemExit(CONFIG_GUIDE)
    chosen = provider if provider and provider != "auto" else available[0]
    if chosen not in PROVIDERS:
        raise SystemExit(f"ERROR: unknown provider {chosen!r}")
    if chosen not in available:
        raise SystemExit(f"ERROR: provider {chosen!r} is not configured (have: {', '.join(available)})")
    model = provider_model(chosen)
    cache_hit = False
    cached = find_cached(db, plate, variant, force)
    overwritten = bool(record.get("file")) and target.is_file()
    archived = archive_output(plate, variant, target, record) if (overwritten and force) else ""
    if overwritten and force:
        append_history(plate, variant, history_entry(record, archived=archived,
                                                     reason=reason or "force regenerate"))
    if cached:
        print(f"  · {variant}: cache hit → {rel(cached)}")
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(cached.read_bytes())
        info = {"provider": chosen, "model": model, "cache": True}
        cache_hit = True
    else:
        timeout = int(os.environ.get("CITY_REBORN_TIMEOUT", "180"))
        prompt = build_prompt(db, plate, variant)
        target.parent.mkdir(parents=True, exist_ok=True)
        print(f"  · {variant}: {chosen} → {rel(target)}")
        info = PROVIDERS[chosen](prompt, ROOT / plate["source"], target, timeout)
        if info.get("provider") not in (None, chosen):
            chosen = info["provider"]
        model = info.get("model") or model
    frozen = write_frozen_prompt(db, plate, variant, chosen, model, target)
    if not overwritten:
        # first generation of this variant: nothing was replaced, just dated
        pass
    plate["variants"][variant] = {
        "file": rel(target),
        "status": "ready",
        "generated": frozen["generated"],
        "provider": chosen,
        "model": model,
        "prompt": frozen["prompt"],
        "promptVersion": frozen["promptVersion"],
        "promptFile": rel(PROMPTS / plate["id"] / f"{variant}.json"),
        "outputSha256": frozen["outputSha256"],
    }
    return {"variant": variant, "status": "ready", "file": rel(target),
            "provider": chosen, "cacheKey": frozen["cacheKey"],
            "cached": cache_hit, "archived": archived}


def build_dossier(db: dict, plate: dict) -> dict:
    """The portable record of one plate: what went in, what came out, how, when.

    Written by `publish` and downloadable from the app ("Pobierz dossier").
    It carries only repo-relative paths and the frozen prompts, so it can be
    archived next to the images and audited without this tool.
    """
    variants = []
    for key in VARIANTS:
        record = (plate.get("variants") or {}).get(key) or {}
        entry = {"key": key, "label": VARIANTS[key], "status": record.get("status", "pending")}
        if record.get("file") and (ROOT / record["file"]).is_file():
            target = ROOT / record["file"]
            entry.update({
                "file": record["file"],
                "meta": enrich(target),
                "generated": record.get("generated"),
                "provider": record.get("provider"),
                "model": record.get("model"),
                "promptVersion": record.get("promptVersion", 1),
                "prompt": record.get("prompt"),
                "promptFile": record.get("promptFile"),
                "outputSha256": record.get("outputSha256") or enrich(target)["sha256"],
            })
        variants.append(entry)
    frozen = {}
    for key, record in (plate.get("variants") or {}).items():
        path = record.get("promptFile")
        if path and (ROOT / path).is_file():
            try:
                frozen[key] = json.loads((ROOT / path).read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                pass
    return {
        "schema": "city-reborn/dossier@1",
        "project": db.get("project", "CITY REBORN"),
        "disclaimer": ("AI reconstructions are hypotheses of rebuilding, not conservation "
                       "documentation. The archival photograph remains the reference and "
                       "the subject of record."),
        "generated": now_iso(),
        "plate": {
            "id": plate["id"],
            "city": plate.get("city"),
            "cityLabel": (db.get("cities", {}).get(plate.get("city", "")) or {}).get("pl"),
            "district": plate.get("district"),
            "districtLabel": (db.get("districts", {}).get(plate.get("district", "")) or {}).get("pl"),
            "districtNote": plate.get("districtNote", ""),
            "date": plate.get("date", ""),
            "title": plate.get("title"),
            "note": plate.get("note"),
            "placed": place_label(db, plate),
            "added": plate.get("added"),
            "storyPlace": plate.get("storyPlace", ""),
            "mapPlace": plate.get("mapPlace", ""),
            "source": {
                "file": plate.get("source"),
                "url": plate.get("sourceUrl", ""),
                "archive": plate.get("sourceArchive", ""),
                "credit": plate.get("sourceCredit", ""),
                "license": plate.get("sourceLicense", ""),
                "hash": plate.get("sourceHash"),
                "meta": enrich(ROOT / plate["source"]) if (ROOT / plate["source"]).is_file() else None,
            },
            "guides": plate.get("guides") or {},
        },
        "variants": variants,
        "history": plate.get("history") or {},
        "frozenPrompts": frozen,
        "promptVersions": 1,
        "tool": "tools/city_reborn.py",
    }


def write_dossier(db: dict, plate: dict) -> pathlib.Path:
    """Write the dossier and sign it.

    The signature is the sha256 of the dossier body *without* the signature
    field, so a dossier can be verified by anyone with a shell: delete the
    `signature.sha256` line, hash the file, compare. It answers "has this record
    been edited after the fact?" without needing this tool.
    """
    dossier = build_dossier(db, plate)
    target = PROVENANCE / f"{plate['id']}.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    # Publish is idempotent: a re-run that changes nothing keeps the old stamp,
    # so the signature — and the whole working tree — stays exactly the same.
    if target.is_file():
        try:
            current = json.loads(target.read_text(encoding="utf-8"))
            if current.get("signature"):
                pinned = {k: v for k, v in current.items() if k not in ("signature", "generated")}
                fresh = {k: v for k, v in dossier.items() if k not in ("signature", "generated")}
                if pinned == fresh:
                    return target
                dossier["generated"] = current.get("generated") or dossier.get("generated")
        except (OSError, json.JSONDecodeError):
            pass
    body = json.dumps({k: v for k, v in dossier.items() if k != "signature"},
                      ensure_ascii=False, indent=2) + "\n"
    digest = hashlib.sha256(body.encode("utf-8")).hexdigest()
    dossier["signature"] = {
        "algorithm": "sha256",
        "scope": "this file without the signature field",
        "sha256": digest,
        "bytes": len(body.encode("utf-8")),
    }
    target.write_text(json.dumps(dossier, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return target


def dossier_signature_ok(target: pathlib.Path) -> bool:
    """Re-derive the signature from the file on disk (used by the gate)."""
    try:
        dossier = json.loads(target.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return False
    recorded = (dossier.get("signature") or {}).get("sha256")
    if not recorded:
        return False
    body = json.dumps({k: v for k, v in dossier.items() if k != "signature"},
                      ensure_ascii=False, indent=2) + "\n"
    return hashlib.sha256(body.encode("utf-8")).hexdigest() == recorded


def plates_to_generate(db: dict, args) -> list[dict]:
    """Which plates `generate` works on: one id, one city, or all of them."""
    if getattr(args, "all", False):
        return list(db["plates"])
    if getattr(args, "city", None):
        chosen = [p for p in db["plates"] if p.get("city") == args.city]
        if not chosen:
            raise SystemExit(f"ERROR: no plates in city {args.city!r}")
        return chosen
    return [find_plate(db, args.plate)]


def cmd_generate(args) -> int:
    db = load()
    plates = plates_to_generate(db, args)
    wanted = list(VARIANTS) if args.variant == "all" else [args.variant]
    total = {"ready": 0, "skipped": 0, "failed": 0}
    for plate in plates:
        print(f"{plate['id']}: {len(wanted)} variant(s)")
        for key in wanted:
            try:
                item = generate_one(db, plate, key, args.provider, args.force, args.reason)
            except SystemExit:
                raise
            except Exception as exc:  # noqa: BLE001 — one broken variant must not kill the batch
                total["failed"] += 1
                print(f"  ! {plate['id']}/{key}: {type(exc).__name__}: {exc}", file=sys.stderr)
                continue
            total["ready" if item["status"] == "ready" else "skipped"] += 1
            save(db)
    result = publish(db)
    for problem in result["problems"]:
        print(f"  ! {problem}", file=sys.stderr)
    print(f"catalog: {rel(CATALOG)} — {result['catalog']['stats']['readyVariants']} variants ready "
          f"(generated {total['ready']}, skipped {total['skipped']}, failed {total['failed']})")
    return 1 if total["failed"] else 0


def cmd_verify(args) -> int:
    """Verify the archive like a stranger would: hashes, signatures, prompts."""
    db = load()
    catalog = json.loads(CATALOG.read_text(encoding="utf-8")) if CATALOG.is_file() else {}
    by_id = {p["id"]: p for p in catalog.get("plates", [])}
    problems = []
    checked = 0
    for plate in db["plates"]:
        pid = plate["id"]
        source = ROOT / plate["source"]
        if not source.is_file():
            problems.append(f"{pid}: brak zdjęcia źródłowego")
        elif sha256_file(source) != plate.get("sourceHash"):
            problems.append(f"{pid}: hash zdjęcia źródłowego nie zgadza się")
        for key, record in (plate.get("variants") or {}).items():
            if record.get("status") != "ready":
                continue
            file = ROOT / record.get("file", "")
            if not file.is_file():
                problems.append(f"{pid}/{key}: brak pliku wariantu")
                continue
            checked += 1
            if record.get("outputSha256") and sha256_file(file) != record["outputSha256"]:
                problems.append(f"{pid}/{key}: hash wyniku nie zgadza się")
            if record.get("promptFile") and not (ROOT / record["promptFile"]).is_file():
                problems.append(f"{pid}/{key}: brak zamrożonego promptu")
        dossier = PROVENANCE / f"{pid}.json"
        if not dossier.is_file():
            problems.append(f"{pid}: brak dossier")
        elif not dossier_signature_ok(dossier):
            problems.append(f"{pid}: sygnatura dossier nie zgadza się (plik edytowany po publikacji?)")
        published = (by_id.get(pid) or {}).get("dossierSha256")
        if published and dossier.is_file() and sha256_file(dossier) != published:
            problems.append(f"{pid}: dossier w katalogu ma inny hash niż plik")
    if args.json:
        print(json.dumps({"ok": not problems, "checkedVariants": checked, "plates": len(db["plates"]),
                          "problems": problems}, ensure_ascii=False, indent=1))
    else:
        print(f"płyty: {len(db['plates'])}   warianty sprawdzone: {checked}")
        for problem in problems:
            print(f"  ! {problem}")
        print("OK — każdy hash i podpis się zgadza" if not problems else f"{len(problems)} problem(ów)")
    return 1 if problems else 0


def cmd_history(args) -> int:
    db = load()
    plates = ([p for p in db["plates"] if p.get("city") == args.city] if args.city
              else [find_plate(db, args.plate)])
    for plate in plates:
        print(f"{plate['id']}")
        any_entry = False
        for key in VARIANTS:
            items = (plate.get("history") or {}).get(key) or []
            if not items:
                continue
            any_entry = True
            print(f"  {key}")
            for item in items:
                archived = item.get("archived") or "—"
                print(f"    {item.get('supersededAt', '?')}  {item.get('model') or '—':22}"
                      f"  {item.get('reason') or '—'}  → {archived}")
        if not any_entry:
            print("  (brak historii — wariant nie był jeszcze nadpisywany)")
    return 0


def cmd_dossier(args) -> int:
    db = load()
    if getattr(args, "all", False):
        plates = db["plates"]
    elif getattr(args, "city", None):
        plates = [p for p in db["plates"] if p.get("city") == args.city]
    else:
        plates = [find_plate(db, args.plate)]
    for plate in plates:
        target = write_dossier(db, plate)
        print(f"dossier: {rel(target)}")
    return 0


def cmd_publish(args) -> int:
    db = load()
    result = publish(db)
    stats = result["catalog"]["stats"]
    print(f"catalog: {rel(CATALOG)} — {stats['plates']} plates, {stats['readyVariants']} variants ready")
    for problem in result["problems"]:
        print(f"  ! {problem}", file=sys.stderr)
    return 1 if result["problems"] else 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="city_reborn", description="CITY REBORN — AI war-damage restoration pipeline")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("doctor", help="show configuration and coverage").set_defaults(func=cmd_doctor)
    sub.add_parser("list", help="list plates").set_defaults(func=cmd_list)
    sub.add_parser("publish", help="rebuild data/catalog.json").set_defaults(func=cmd_publish)

    p = sub.add_parser("ingest", help="add a source photograph")
    p.add_argument("image")
    p.add_argument("--id")
    p.add_argument("--city", default="warsaw")
    p.add_argument("--district", default="inne")
    p.add_argument("--district-note", default="")
    p.add_argument("--date", default="")
    p.add_argument("--title-pl", default="")
    p.add_argument("--title-en", default="")
    p.add_argument("--note-pl", default="")
    p.add_argument("--note-en", default="")
    p.add_argument("--horizon", type=float, help="0..1 — horizon line in the frame")
    p.add_argument("--vanishing", type=float, help="0..1 — vanishing point across the frame")
    p.add_argument("--source-url", default="", help="link to the public archive record")
    p.add_argument("--source-archive", default="", help="archive name, e.g. NAC / szukajwarchiwach")
    p.add_argument("--source-credit", default="", help="author / collection credit line")
    p.add_argument("--source-license", default="", help="licence of the archival photograph")
    p.add_argument("--story-place", default="",
                   help="atlas place id in FIVE VOICES (cinematic/), e.g. most or zajezdnia")
    p.add_argument("--map-place", default="",
                   help="location id in WARSAW MAP (warsaw-map/data/locations.json), e.g. pkin")
    p.set_defaults(func=cmd_ingest)

    p = sub.add_parser("assign", help="assign a plate to a city / district")
    p.add_argument("plate")
    p.add_argument("--city")
    p.add_argument("--district")
    p.add_argument("--district-note")
    p.set_defaults(func=cmd_assign)

    p = sub.add_parser("prompts", help="print the exact prompts for a plate")
    p.add_argument("plate")
    p.set_defaults(func=cmd_prompts)

    p = sub.add_parser("generate", help="generate restoration variants (one plate, a city, or all)")
    p.add_argument("plate", nargs="?", help="plate id (omit with --city or --all)")
    p.add_argument("--city", help="every plate of this city")
    p.add_argument("--all", action="store_true", help="every plate in the archive")
    p.add_argument("--variant", choices=[*VARIANTS, "all"], default="all")
    p.add_argument("--provider", default="auto")
    p.add_argument("--force", action="store_true", help="regenerate even if a file exists (skips the cache)")
    p.add_argument("--reason", default="", help="why this regeneration happens (kept in the history)")
    p.set_defaults(func=cmd_generate)

    p = sub.add_parser("verify", help="verify hashes and dossier signatures")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_verify)

    p = sub.add_parser("history", help="show superseded variant generations")
    p.add_argument("plate", nargs="?")
    p.add_argument("--city")
    p.set_defaults(func=cmd_history)

    p = sub.add_parser("dossier", help="write provenance/<plate>.json (one plate, a city, or all)")
    p.add_argument("plate", nargs="?")
    p.add_argument("--city")
    p.add_argument("--all", action="store_true")
    p.set_defaults(func=cmd_dossier)

    args = parser.parse_args(argv)
    try:
        return args.func(args)
    except SystemExit as exc:
        if isinstance(exc.code, str):
            print(exc.code, file=sys.stderr)
            return 3
        raise


if __name__ == "__main__":
    raise SystemExit(main())
