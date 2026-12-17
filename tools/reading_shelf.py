"""Create an optional on-demand text collection. Run after tools/corpus.py."""
import argparse
import gzip
import hashlib
import json
import sqlite3
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlparse

from corpus import SOURCES

GROUPS = [
    ("sux", "Sümerce", "Sumerian"), ("akk", "Akadca", "Akkadian"),
    ("ebl", "Eblaca", "Eblaite"), ("mix", "Diğer çivi yazıları", "Other cuneiform"),
    ("arc", "Aramice", "Aramaic"), ("heb", "İbranice", "Hebrew"),
    ("sic", "Sicilya yazıtları", "Sicilian inscriptions"),
    ("grc", "Yunanca belgeler", "Greek documents"), ("la", "Latince belgeler", "Latin documents"),
    ("cop", "Kıptîce", "Coptic"), ("ar", "Arapça", "Arabic"),
    ("lit", "Edebî papirüsler", "Literary papyri"), ("other", "Diğer belgeler", "Other documents"),
]


def group(source, lang):
    if source == "CDLI":
        return {"Sumerian": "sux", "Akkadian": "akk", "Eblaite": "ebl"}.get(lang, "mix")
    if source == "OSHB":
        return "arc" if "Aramaic" in lang else "heb"
    if source == "ISicily":
        return "sic"
    if source == "DCLP":
        return "lit"
    return lang if lang in ("grc", "la", "cop", "ar") else "other"


def dump(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def build(dbdir, out, full):
    out.mkdir(exist_ok=True, parents=True)
    catalog = {k: dict(key=k, tr=tr, en=en, chunks=[], sample=[], count=0) for k, tr, en in GROUPS}
    pending = defaultdict(list)
    size = defaultdict(int)
    if full:
        (out / "shelf").mkdir(exist_ok=False)

    def flush(k):
        if not pending[k]:
            return
        if full:
            raw = dump(pending[k]).encode()
            packed = gzip.compress(raw, compresslevel=6, mtime=0)
            name = k + "-" + hashlib.sha256(packed).hexdigest()[:16] + ".json.gz"
            (out / "shelf" / name).write_bytes(packed)
            catalog[k]["chunks"].append({"file": name, "count": len(pending[k]), "bytes": len(packed),
                                         "lo": pending[k][0]["ref"], "hi": pending[k][-1]["ref"]})
        pending[k] = []
        size[k] = 0

    for section in ["Clay", "Manuscripts", "Papyri"]:
        path = dbdir / (section + ".sqlite")
        if not path.is_file():
            raise FileNotFoundError(path)
        with sqlite3.connect(path) as db:
            for r in db.execute("""SELECT id,source,ref,title,language,period,place,accession,
                       met_object,reading,translation,url FROM readings ORDER BY CASE WHEN source='CDLI' THEN ref END,id"""):
                rid, source, ref, title, lang, period, place, no, met, reading, trans, url = r
                if urlparse(url).hostname not in {"cdli.earth", "github.com", "sicily.classics.ox.ac.uk", "papyri.info"}:
                    raise ValueError("Source URL mismatch")
                k = group(source, lang)
                item = dict(id=source+"-"+str(rid), source=source, ref=ref, title=title.strip(),
                            lang=lang, period=period, place=place, accession=no, met=met,
                            reading=reading, translation=trans, url=url)
                bucket = catalog[k]
                bucket["count"] += 1
                # Prefer short, readable examples in the portable preview. Keep the full text intact.
                if ref in {"P233915", "P108698", "P108702", "P108704", "Gen.1.1"} or (k == "ar" and ref == "1000281") or (len(bucket["sample"]) < 8 and
                        14 <= len(reading) <= 320 and len(trans) < 360 and
                        sum(c.isalpha() for c in reading) >= 10 and reading.count("[…]") < 5):
                    bucket["sample"].append(item)
                if size[k] and (size[k] + len(dump(item).encode()) > 3000000 or len(pending[k]) >= 2200):
                    flush(k)
                pending[k].append(item)
                size[k] += len(dump(item).encode())
        db.close()
    for k in catalog:
        flush(k)
    doc = {"credits": {s: dict(credit=d[1], terms=d[2]) for s, d in SOURCES.items()},
           "groups": [g for g in catalog.values() if g["count"]]}
    with (out / "shelf.json").open("w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("records", sum(g["count"] for g in doc["groups"]), "samples", sum(len(g["sample"]) for g in doc["groups"]))
    for g in doc["groups"]:
        if full and sum(p["count"] for p in g["chunks"]) != g["count"]:
            raise ValueError("Incomplete group " + g["key"])
        print(g["key"], g["count"], len(g["sample"]), len(g["chunks"]))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("databases", type=Path)
    cli.add_argument("destination", type=Path)
    cli.add_argument("--full", action="store_true")
    options = cli.parse_args()
    build(options.databases, options.destination, options.full)
