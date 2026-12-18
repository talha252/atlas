"""Render the public handbook from reviewed Markdown. Requires Pandoc 3."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "public/docs"
INVENTORY = ROOT / "content/public-files.json"
# Markdown links open the default loopback server, HTML links use the deployed origin.
SITE = "http://127.0.0.1:5173"
PAGES = {
    "docs/development.md": ("index", "developer", "Developer guide"),
    "docs/handover.md": ("handover", "handover", "Developer handover"),
    "docs/quality.md": ("quality", "quality", "Verification and open issues"),
    "docs/owner.md": ("owner", "owner", "Owner checklist"),
    "ROADMAP.md": ("roadmap", "roadmap", "Project planning"),
    "research/FACSIMILES.md": ("sources", "sources", "Editorial reference"),
    "docs/okuma.md": ("okuma", "turkish", "Okuma rehberi"),
    "docs/reading.md": ("reading", "english", "Reader guide"),
}


def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def plate(opening, tr):
    """Use the same region data and pixels as the reader, in physical order."""
    if opening:
        source = next(o for o in load("content/facsimiles.json")["objects"] if o["id"] == "orkhon")
        names = ("above", "blue", "sky")
        words = [next(r for r in source["regions"] if r["id"] == name) for name in names]
        page = source["pages"][0]
        image, w, h = page["image"], page["width"], page["height"]
        chosen = "sky"
        caption = ("D1 · Sağdan sola ilk üç grup. Çerçeve teŋri sözcüğünü gösteriyor."
                   if tr else "E1 · The first three groups read from right to left. The frame marks teŋri.")
    else:
        source = next(e for e in load("content/east.json") if e["id"] == "orkhon-e2")
        words = source["words"][7:10]
        image, w, h = source["images"][0], 8100, 1680
        chosen = "quarters"
        caption = "E2 · Groups 8–10, right to left. The frame marks the selected occurrence, group 9."
    links, boxes = [], []
    for word in reversed(words):
        x, y, width, height = [round(n * d) for n, d in zip(word["boxes"][0], [w, h, w, h])]
        boxes.append((x, y, width, height))
        current = word["id"] == chosen
        if current:
            rect = f'<rect x="{x}" y="{y}" width="{width}" height="{height}" fill="none" stroke="#ffcf88" stroke-width="3" vector-effect="non-scaling-stroke"/>'
        route = f'/#/line/{source["id"]}/{word["id"]}'
        attr = ' aria-current="true"' if current else ""
        links.append(f'<a href="{route}"{attr}>{html.escape(word["latin"])}</a>')
    left = min(b[0] for b in boxes) - 12
    top = min(b[1] for b in boxes) - 12
    width = max(b[0] + b[2] for b in boxes) + 12 - left
    height = max(b[1] + b[3] for b in boxes) + 12 - top
    columns = " ".join(f"{b[2]}fr" for b in boxes)
    return f'''<figure>
<svg viewBox="{left} {top} {width} {height}" aria-hidden="true">
<image href="/{image}.webp" width="{w}" height="{h}"/>{rect}
</svg>
<div class="plate-words" style="grid-template-columns:{columns}">{"".join(links)}</div>
<figcaption>{caption} <a href="/docs/sources.html">Radloff XVIII · Penn Libraries</a></figcaption>
</figure>'''


def label_cells(match):
    # Show column names above values when a wide table stacks on a phone.
    table = match.group()
    labels = re.findall(r"<th\b[^>]*>(.*?)</th>", table, re.S)
    if len(labels) <= 2:
        return table
    def row(m):
        def cell(c):
            i = next(cols)
            label = html.escape(re.sub(r"<[^>]+>", "", labels[i]), quote=True)
            return '<td data-label="' + label + '"' if i else "<td"
        cols = iter(range(len(labels)))
        return re.sub(r"<td\b", cell, m.group())
    return re.sub(r"<tr\b.*?</tr>", row, table, flags=re.S)


def render(src, section, heading):
    original = (ROOT / src).read_text(encoding="utf-8")
    title, body = original.split("\n", 1)
    assert title.startswith("# ")
    tr = section == "turkish"
    version = load("package.json")["version"]
    def repo_link(m):
        label, path = m.groups()
        resolved = ((ROOT / src).parent / path).resolve().relative_to(ROOT).as_posix()
        if not (ROOT / resolved).is_file():
            raise ValueError(f"Missing reference in {src}: {path}")
        if resolved == "README.md":
            return f"[{label}](/docs/index.html)"
        if resolved in PAGES:
            return f"[{label}](/docs/{PAGES[resolved][0]}.html)"
        return f"{label} (" + chr(96) + resolved + chr(96) + ")"
    body = re.sub(r"\[([^\[\]\n]+)\]\(([^:#)]+)\)", repo_link, body)
    body = body.replace(SITE + "/#/", "/#/")
    result = subprocess.run([
        "pandoc", "--from=gfm", "--to=html5", "--wrap=none", "--standalone",
        "--toc", "--toc-depth=2", "--template=" + str(ROOT / "docs/template.html"),
        "-V", "lang=" + ("tr" if tr else "en"), "-V", "pagetitle=" + title[2:],
        "-V", "heading=" + heading, "-V", "appver=" + version, "-V", section + "=true",
    ], input=body, text=True, capture_output=True, check=True)
    # The template has desktop and mobile tables of contents. Their hrefs
    # point at shared headings, so avoid duplicating Pandoc's auxiliary IDs.
    page = re.sub(r' id="toc-[^"]+"', '', result.stdout)
    for token in ("opening", "quarters"):
        marker = f"<!-- plate-{token} -->"
        if marker in body:
            if marker not in page:
                raise ValueError(f"Lost plate in {src}")
            page = page.replace(marker, plate(token == "opening", tr))
    page = re.sub(r"<table\b.*?</table>", label_cells, page, flags=re.S)
    ids = re.findall(r'\sid="([^"]+)"', page)
    if len(set(ids)) != len(ids):
        raise ValueError(f"Duplicate section in {src}")
    for anchor in re.findall(r'href="#([^/"][^"]*)"', page):
        if f'id="{anchor}"' not in page:
            raise ValueError(f"Missing section {anchor} in {src}")
    return page.encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the checked-in pages without writing.")
    check = parser.parse_args().check
    outputs = {name + ".html": render(src, section, heading)
               for src, (name, section, heading) in PAGES.items()}
    outputs["guide.css"] = (DEST / "guide.css").read_bytes()
    inventory = load(INVENTORY)
    stale = []
    for name, data in outputs.items():
        path = DEST / name
        key = "docs/" + name
        digest = hashlib.sha256(data).hexdigest()
        if not path.is_file() or path.read_bytes() != data or inventory.get(key) != digest:
            stale.append(key)
            if not check:
                if name.endswith(".html"):
                    path.write_bytes(data)
                inventory[key] = digest
    if check and stale:
        raise SystemExit("Regenerate documentation: " + ", ".join(stale))
    if stale:
        INVENTORY.write_text(json.dumps(inventory, indent=2, sort_keys=True, ensure_ascii=False) + "\n",
                             encoding="utf-8")
    print(f"Verified {len(PAGES)} handbook pages and stylesheet. Updated {len(stale)} files.")


if __name__ == "__main__":
    main()
