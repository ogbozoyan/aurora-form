import argparse
import base64
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "docs" / "design"
PUBLIC_DIRECTORIES = ("crm", "platform", "site", "assets")
PUBLIC_TYPES = {".html", ".js", ".css", ".webmanifest", ".svg", ".webp", ".jpg", ".png", ".ttf", ".woff2", ".txt"}


def read_catalog(filename):
    return json.loads((ROOT / filename).read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))


def manifests():
    routes = {entry["id"]: entry["file"] for entry in read_catalog("routes.js")}
    for lang in ("ru", "en"):
        messages = read_catalog(f"{lang}.js")
        icons = [{"src": f"assets/{file}.png", "sizes": size, "type": "image/png", "purpose": purpose}
                 for file, size, purpose in (("app-192", "192x192", "any"), ("app-512", "512x512", "any"),
                                             ("app-maskable-512", "512x512", "maskable"))]
        entries = [("platform/02", "screen.s16.title"), ("platform/01.01", "manifest.workspaces"), ("site/01", "manifest.agencySite")]
        manifest = {
            "id": "./", "name": messages["manifest.name"], "short_name": messages["common.auroraPrototypes"],
            "description": messages["manifest.description"], "lang": lang, "start_url": "./screens.html",
            "scope": "./", "display": "standalone", "theme_color": "#17243d", "background_color": "#f5f7fb",
            "icons": icons, "shortcuts": [{"name": messages[key], "url": "./" + routes[screen]} for screen, key in entries],
        }
        filename = "manifest.webmanifest" if lang == "ru" else "manifest.en.webmanifest"
        yield filename, json.dumps(manifest, ensure_ascii=False, indent=2) + "\n"


def inventory(generated):
    entries = {}
    files = list(ROOT.iterdir())
    for directory in PUBLIC_DIRECTORIES:
        files.extend((ROOT / directory).rglob("*"))
    for file in sorted(files):
        if not file.is_file() or file.suffix not in PUBLIC_TYPES or file.name in {"sw.js", "precache.js"}:
            continue
        name = file.relative_to(ROOT).as_posix()
        entries[name] = file.read_bytes()
    entries.update({name: value.encode("utf-8") for name, value in generated.items()})
    hashes = {name: "sha256-" + base64.b64encode(hashlib.sha256(value).digest()).decode("ascii")
              for name, value in sorted(entries.items())}
    encoded = json.dumps(hashes, separators=(",", ":")).encode("utf-8")
    version = hashlib.sha256((ROOT / "sw.js").read_bytes() + b"\0" + encoded).hexdigest()
    return "const precache = " + json.dumps({"version": version, "files": hashes}, ensure_ascii=False, indent=2) + ";\n"


def main():
    parser = argparse.ArgumentParser(description="Generate both localized PWA manifests and the offline catalog.")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = dict(manifests())
    output["precache.js"] = inventory(output)
    for filename, contents in output.items():
        file = ROOT / filename
        if args.check:
            if not file.is_file() or file.read_text(encoding="utf-8") != contents:
                parser.exit(1, f"Outdated {filename}. Run python3 scripts/generate-precache.py from the project root.\n")
        else:
            file.write_text(contents, encoding="utf-8")


if __name__ == "__main__":
    main()
