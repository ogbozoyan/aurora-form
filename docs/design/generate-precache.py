import argparse
import base64
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "precache.js"
PUBLIC_FILES = (
    "index.html", "screens.html", "manifest.webmanifest", "*.css", "*.js",
    "pages/*.html", "pages/*.css", "pages/*.js",
    "references/*.html", "references/*.css", "references/*.js",
    "assets/fonts/*-OFL.txt",
    "skills/minimal/SKILL.md", "skills/minimal/DESIGN.md", "skills/minimal/LICENSE",
)
ASSET_TYPES = {".svg", ".webp", ".png", ".jpg", ".jpeg", ".avif", ".ico", ".ttf", ".woff", ".woff2"}


def render():
    files = {file for pattern in PUBLIC_FILES for file in ROOT.glob(pattern) if file.is_file()}
    files.update(file for file in (ROOT / "assets").rglob("*") if file.is_file() and file.suffix.lower() in ASSET_TYPES)
    files.difference_update({ROOT / "sw.js", OUTPUT})
    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    required = {"index.html", "screens.html", "pwa.js", "pwa.css"}
    required.update(icon["src"] for icon in manifest["icons"])
    missing = sorted(name for name in required if (ROOT / name) not in files)
    if missing:
        raise SystemExit("Missing offline resources: " + ", ".join(missing))
    entries = {}
    for file in sorted(files):
        digest = hashlib.sha256(file.read_bytes()).digest()
        entries[file.relative_to(ROOT).as_posix()] = "sha256-" + base64.b64encode(digest).decode("ascii")
    encoded = json.dumps(entries, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    version = hashlib.sha256((ROOT / "sw.js").read_bytes() + b"\0" + encoded).hexdigest()
    inventory = {"version": version, "files": entries}
    return "const precache = " + json.dumps(inventory, ensure_ascii=False, indent=2) + ";\n"


def main():
    parser = argparse.ArgumentParser(description="Generate the offline inventory for the static Aurora Form mockups.")
    parser.add_argument("--check", action="store_true", help="Check the current inventory without writing files.")
    args = parser.parse_args()
    expected = render()
    if args.check:
        if not OUTPUT.is_file() or OUTPUT.read_text(encoding="utf-8") != expected:
            parser.exit(1, "Offline inventory is out of date. Run generate-precache.py.\n")
    else:
        OUTPUT.write_text(expected, encoding="utf-8")


if __name__ == "__main__":
    main()
