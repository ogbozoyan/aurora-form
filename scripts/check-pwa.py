import json
import re
import struct
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin


ROOT = Path(__file__).resolve().parents[1] / "docs" / "design"
MANIFEST = ROOT / "manifest.webmanifest"


class Entry(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.url = page.as_uri()
        self.links = {}
        self.scripts = []
        self.viewports = []
        self.screen = None
        self.feed(page.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "link" and attrs.get("href"):
            for rel in attrs.get("rel", "").lower().split():
                self.links.setdefault(rel, []).append(urljoin(self.url, attrs["href"]))
        if tag == "script" and attrs.get("src"):
            self.scripts.append(urljoin(self.url, attrs["src"]))
        if tag == "meta" and attrs.get("name", "").lower() == "viewport":
            self.viewports.append(attrs.get("content", ""))
        if tag == "body":
            self.screen = attrs.get("data-screen")


def usable_viewport(viewports):
    if len(viewports) != 1:
        return False
    settings = {}
    for parameter in re.split("[,;]", viewports[0].lower()):
        key, _, value = parameter.partition("=")
        settings[key.strip()] = value.strip()
    try:
        can_zoom = float(settings.get("maximum-scale", "10")) >= 2
    except ValueError:
        return False
    return (
        settings.get("width") == "device-width"
        and settings.get("viewport-fit") == "cover"
        and settings.get("user-scalable") not in {"0", "no", "false"}
        and can_zoom
    )


def main():
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    catalog = (ROOT / "routes.js").read_text(encoding="utf-8")
    records = json.loads(catalog[catalog.index("["):catalog.rindex("]") + 1])
    mapped = {item["file"]: item["id"] for item in records}
    pages = sorted(page for product in ("crm", "platform", "site") for page in (ROOT / product).glob("[0-9][0-9]-*/*.html"))
    numbered = {page.relative_to(ROOT).as_posix() for page in pages if re.match(r"^\d+(?:\.\d+)*-", page.name)}
    entries = [ROOT / "index.html", ROOT / "screens.html", *pages]
    errors = []
    if len(set(mapped.values())) != len(records) or len(mapped) != len(records):
        errors.append("Duplicate page ID or filename in routes.js")
    if numbered != set(mapped):
        errors.append("Catalog and numbered HTML files differ: " + ", ".join(sorted(numbered ^ set(mapped))))
    for page in entries:
        entry = Entry(page)
        problems = []
        path = page.relative_to(ROOT)
        if path.as_posix() in numbered:
            screen_id = f"{path.parts[0]}/{page.name.split('-', 1)[0]}"
            if entry.screen != screen_id or mapped.get(path.as_posix()) != screen_id:
                problems.append("product, filename, data-screen and catalog ID must agree")
        if entry.links.get("manifest") != [MANIFEST.as_uri()]:
            problems.append("expected one link to the shared manifest")
        if not usable_viewport(entry.viewports):
            problems.append("viewport must use device width, cover the safe area and allow zoom to 200%")
        if (ROOT / "pwa.js").as_uri() not in entry.scripts or (ROOT / "styles.css").as_uri() not in entry.links.get("stylesheet", []):
            problems.append("missing PWA script or stylesheet")
        if (ROOT / "assets" / "apple-touch-icon.png").as_uri() not in entry.links.get("apple-touch-icon", []):
            problems.append("missing shared Apple touch icon")
        if problems:
            errors.append(f"{page.relative_to(ROOT)}: " + ", ".join(problems))
    if manifest.get("display") != "standalone" or urljoin(MANIFEST.as_uri(), manifest.get("scope", "")) != ROOT.as_uri() + "/":
        errors.append("Expected standalone display and scope covering the design directory")
    start = urljoin(MANIFEST.as_uri(), manifest.get("start_url", ""))
    if start not in {page.as_uri() for page in entries}:
        errors.append("start_url does not point to an HTML entry")
    available_sizes = set()
    for icon in manifest.get("icons", []):
        if icon.get("type") != "image/png":
            continue
        path = ROOT / icon["src"]
        if not path.is_file():
            errors.append(f"Missing PNG: {icon['src']}")
            continue
        with path.open("rb") as file:
            header = file.read(24)
        if not header.startswith(b"\x89PNG\r\n\x1a\n") or len(header) < 24:
            errors.append(f"Invalid PNG: {icon['src']}")
            continue
        size = "%dx%d" % struct.unpack(">II", header[16:24])
        if size not in icon.get("sizes", "").split():
            errors.append(f"Incorrect PNG dimensions: {icon['src']}")
        available_sizes.add(size)
    if not {"192x192", "512x512"} <= available_sizes:
        errors.append("The manifest needs both 192x192 and 512x512 icons")
    for lang, filename in (("ru", "manifest.webmanifest"), ("en", "manifest.en.webmanifest")):
        variant = json.loads((ROOT / filename).read_text(encoding="utf-8"))
        if variant.get("lang") != lang or any(not (ROOT / item["url"]).is_file() for item in variant["shortcuts"]):
            errors.append(f"{filename}: wrong language or broken shortcuts")
    if errors:
        sys.exit("\n".join(errors))
    print(f"{len(records)} catalog IDs, {len(entries)} HTML entries, two standalone manifests.")


if __name__ == "__main__":
    main()
