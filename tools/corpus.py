"""Build searchable scholarly snapshots outside the app. Python 3.11+ with SQLite FTS5."""
import argparse
import csv
import hashlib
import json
import re
import sqlite3
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from urllib.request import urlopen

# Archive byte streams may change when recompressed. Pin the Git commit as well.
INPUTS = {
    "cdli": ("cdli-gh/data", "d66b12b065af39a57d640576b4c7e098db5dac7f",
             "cdliatf_unblocked.atf", "2896ec253767fa07fcaa5424af6fc25d6a047dc30b99c95f99d57ce75384d836"),
    "cdlicat": ("cdli-gh/data", "d66b12b065af39a57d640576b4c7e098db5dac7f",
                "cdli_cat.csv", "2e3232f75325b61c4d1e788d4d8c074c6230a947aed422110f9f35a6e353d09c"),
    "met": ("metmuseum/openaccess", "db75f3399deff7274a286bee74f7eb966af0411a",
            "MetObjects.csv", "99d96fda7b978afd491516022bc4ad7f1e8d8ccf2620ebdf7827457071a1d288"),
    "oshb": ("openscriptures/morphhb", "db6c5c9b46b8f39346f10915ddb1a70dcd429901", "", ""),
    "isicilyzip": ("ISicily/ISicily", "baab6679196e9281716de86af73a26c43d681041", "", ""),
    "papzip": ("papyri/idp.data", "a2b0321e2c41c3c8a888e2b42e0681a2b2ac5e33", "", ""),
}
SOURCES = {
    "CDLI": ("cdli", "Cuneiform Digital Library Initiative, https://cdli.earth. Text reuse under academic practice. No photographs or drawings.", "https://cdli.earth/terms-of-use"),
    "Met": ("met", "The Metropolitan Museum of Art, Open Access object metadata, CC0. Accession matches are candidates.", "https://www.metmuseum.org/hubs/open-access"),
    "OSHB": ("oshb", "Original work of the Open Scriptures Hebrew Bible available at https://github.com/openscriptures/morphhb. WLC text public domain. OSHB annotations CC BY 4.0.", "https://creativecommons.org/licenses/by/4.0/"),
    "ISicily": ("isicilyzip", "I.Sicily, Jonathan Prag and contributors, University of Oxford and Crossreads. https://doi.org/10.5281/zenodo.2556743. EpiDoc text, CC BY 4.0.", "https://creativecommons.org/licenses/by/4.0/"),
    "DDbDP": ("papzip", "Duke Databank of Documentary Papyri and contributors via Papyri.info / DC3. CC BY 3.0.", "https://creativecommons.org/licenses/by/3.0/"),
    "DCLP": ("papzip", "Digital Corpus of Literary Papyri, LDAB (Trismegistos) and contributors via Papyri.info / DC3. CC BY 3.0.", "https://creativecommons.org/licenses/by/3.0/"),
}
GROUPS = {"Clay": ["CDLI", "Met"], "Manuscripts": ["OSHB", "ISicily"], "Papyri": ["DDbDP", "DCLP"]}
LANG = "{http://www.w3.org/XML/1998/namespace}lang"


def obtain(directory, key, fetch):
    repo, rev, filename, digest = INPUTS[key]
    url = (f"https://media.githubusercontent.com/media/{repo}/{rev}/{filename}" if filename
           else f"https://codeload.github.com/{repo}/zip/{rev}")
    path = directory / key
    if fetch and not path.exists():
        with urlopen(url, timeout=180) as src, path.with_suffix(".part").open("wb") as out:
            while block := src.read(1 << 20):
                out.write(block)
        Path(out.name).replace(path)
    with path.open("rb") as f:
        actual = hashlib.file_digest(f, "sha256").hexdigest()
    if digest:
        if actual != digest:
            raise ValueError(f"Source digest changed for {key}")
    else:
        with zipfile.ZipFile(path) as z:
            if z.comment.decode() != rev:
                raise ValueError(f"Unexpected source revision for {key}")
    return {"input": key, "url": url, "revision": rev, "sha256": actual}


def accession(value):
    """Only normalize zero-padded, wholly numeric components."""
    if re.fullmatch(r"[0-9]+(?:\.[0-9]+)+", value):
        return ".".join(str(int(i)) for i in value.split("."))
    return None


def clay_metadata(folder):
    museum = defaultdict(list)
    with (folder / "met").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if r["Department"] not in {"Ancient Near Eastern Art", "Ancient West Asian Art"} or r["Is Public Domain"] != "True":
                continue
            key = accession(r["Object Number"])
            if key:
                museum[key].append((r["Object ID"], r["Title"], r["Object Number"]))
    catalog = {}
    counts = Counter()
    with (folder / "cdlicat").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if not r["id_text"].isdigit():
                continue
            key = None
            if r["collection"].startswith("Metropolitan Museum of Art, New York") and r["museum_no"].startswith("MMA "):
                key = accession(r["museum_no"][4:])
                if key:
                    counts[key] += 1
            pid = "P" + r["id_text"].zfill(6)
            catalog[pid] = (r["language"], r["period"], r["provenience"], r["museum_no"], key)
    return catalog, {k: v[0] for k, v in museum.items() if counts[k] == len(v) == 1}


def blocks(f):
    part = []
    for line in f:
        if re.match(r"^&\s*P\d+", line) and part:
            yield "".join(part)
            part = []
        part.append(line)
    if part:
        yield "".join(part)


def clay(folder, stats):
    meta, links = clay_metadata(folder)
    with (folder / "cdli").open(encoding="utf-8-sig", newline="") as f:
        for record in blocks(f):
            first = re.match(r"^&\s*(P\d+)[ \t]*=?[ \t]*([^\r\n]*)", record)
            if not first:
                raise ValueError(record[:60])
            pid, label = first.groups()
            if len(pid) != 7:
                stats["noncanonical_id"] += 1
                continue
            lang, date, place, number, k = meta.get(pid, ("", "", "", "", None))
            lines = re.findall(r"^[^\s@#&$>=<]{1,28}\.[ \t]+.+", record, re.M)
            if not lines:
                stats["no_numbered_line"] += 1
                continue
            tags = re.findall(r"^#atf:\s*lang[ \t]+(\S+)", record, re.M)
            translation = "\n".join(re.findall(r"^#tr\.[\w-]+:.*", record, re.M))
            met, title, object_no = links.get(k, ("", "", ""))
            yield ("CDLI", pid, label.strip(), lang, date, place, number, met, title,
                   "\n".join(lines), translation, record, "https://cdli.earth/artifacts/" + str(int(pid[1:])),
                   json.dumps({"atf_lang": tags, "met_accession": object_no}, ensure_ascii=False))


def tag(node):
    return node.tag.split("}")[-1]


def clean(s):
    return " ".join(s.split())


def text(node):
    return clean("".join(node.itertext())) if node is not None else ""


def display(node):
    """Search derivative. Keep the XML as authority for interventions and alternatives."""
    kind = tag(node)
    if kind in ("note", "head", "fw"):
        return ""
    if kind in ("choice", "app"):
        for best in ("orig", "sic", "lem", "abbr", "reg", "corr", "rdg"):
            e = node.find("{*}" + best)
            if e is not None:
                return display(e)
    if kind in ("lb", "cb", "pb"):
        return "\n"
    if kind == "gap":
        return "[…]"
    data = (node.text or "") + "".join(display(c) + (c.tail or "") for c in node)
    marks = {"supplied": "[]", "ex": "()", "unclear": "⸢⸣", "del": "⟦⟧", "add": "⟨⟩"}
    if kind in marks:
        a, b = marks[kind]
        return a + data + b
    return data


def scriptures(folder, stats):
    with zipfile.ZipFile(folder / "oshb") as z:
        for file in z.namelist():
            if "/wlc/" not in file or not file.endswith(".xml") or file.endswith("VerseMap.xml"):
                continue
            root = ET.fromstring(z.read(file))
            for verse in root.iterfind(".//{*}verse"):
                key = verse.get("osisID")
                words = [w for w in verse if tag(w) == "w"]
                if not key or not words:
                    stats["empty_verse"] += 1
                    continue
                langs = {w.get("morph", "")[:1] for w in words}
                lang = "/".join(l for c, l in [("H", "Hebrew"), ("A", "Aramaic")] if c in langs)
                body = " ".join(text(w).replace("/", "") for w in words)
                ref = file.split("/", 1)[1]
                href = "https://github.com/openscriptures/morphhb/blob/" + INPUTS["oshb"][1] + "/" + ref
                yield ("OSHB", key, key, lang, "", "", "", "", "", body, "",
                       ET.tostring(verse, encoding="unicode"), href, json.dumps({"file": ref}))


def epigraphy(folder, stats, source, archive):
    prefix = "inscriptions" if source == "ISicily" else source
    base_dir = archive.namelist()[0] + prefix + '/'
    for file in archive.namelist():
        if not file.endswith(".xml") or not file.startswith(base_dir):
            continue
        try:
            root = ET.fromstring(archive.read(file))
        except ET.ParseError:
            stats[source + "_parse_error"] += 1
            continue
        editions = root.findall(".//{*}div[@type='edition']")
        if source == "ISicily":
            editions = [d for d in editions if d.get("subtype", "primary") == "primary"]
        readings = []
        for d in editions:
            for p in d.iterfind(".//{*}ab"):
                readings.extend(clean(x) for x in display(p).splitlines() if clean(x))
        body = "\n".join(readings)
        if not any(c.isalpha() for c in body):
            stats[source + "_no_readable_edition"] += 1
            continue
        def get(key):
            return text(root.find(".//{*}idno[@type='" + key + "']"))
        if source == "ISicily" and Path(file).stem != text(root.find(".//{*}idno[@type='filename']")):
            stats[source + "_id_conflict"] += 1
            continue
        lang = "/".join(sorted({d.get(LANG) for d in editions if d.get(LANG)}))
        if not lang:
            language = root.find(".//{*}textLang")
            lang = language.get("mainLang", "") if language is not None else ""
        label = text(root.find(".//{*}titleStmt/{*}title"))
        key = get("filename") or Path(file).stem
        field = file.split("/", 1)[1]
        base = "https://github.com/{}/blob/{}/".format(*INPUTS[SOURCES[source][0]][:2])
        href = base + field
        if source == "ISicily":
            href = "https://sicily.classics.ox.ac.uk/inscription/" + key
        elif source == "DCLP" and get("dclp").isdigit():
            href = "https://papyri.info/dclp/" + get("dclp")
        elif source == "DDbDP" and get("ddb-hybrid"):
            href = "https://papyri.info/ddbdp/" + get("ddb-hybrid")
        blocks_xml = "\n".join(ET.tostring(d, encoding="unicode") for d in editions)
        translation = "\n".join(text(d) for d in root.findall(".//{*}div[@type='translation']"))
        yield (source, key, label, lang, text(root.find(".//{*}origDate")),
               text(root.find(".//{*}origPlace")), get("invNo"), "", "", body, translation,
               blocks_xml, href, json.dumps({"file": field, "tm": get("TM"),
                                            "rights": text(root.find(".//{*}availability"))}, ensure_ascii=False))


def build(folder, out, group, fetch=False):
    sources = GROUPS[group]
    keys = list(dict.fromkeys(SOURCES[s][0] for s in sources))
    if "CDLI" in sources:
        keys.append("cdlicat")
    inputs = [obtain(folder, k, fetch) for k in keys]
    dest = out / (group + ".sqlite")
    stats = Counter()
    with sqlite3.connect(dest) as db:
        db.executescript("""
          CREATE TABLE sources (source TEXT PRIMARY KEY, credit TEXT, terms TEXT);
          CREATE TABLE readings (
            id INTEGER PRIMARY KEY, source TEXT REFERENCES sources, ref TEXT, title TEXT, language TEXT,
            period TEXT, place TEXT, accession TEXT, met_object TEXT, met_title TEXT, reading TEXT,
            translation TEXT, source_text TEXT, url TEXT, details TEXT);
          CREATE VIRTUAL TABLE search USING fts5(title,reading,translation,content='readings',content_rowid='id',detail=column);
        """)
        for s in sources:
            db.execute("INSERT INTO sources VALUES(?,?,?)", (s, *SOURCES[s][1:]))
        def insert(rows):
            db.executemany("INSERT INTO readings VALUES(NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", rows)
        if group == "Clay":
            insert(clay(folder, stats))
        elif group == "Manuscripts":
            insert(scriptures(folder, stats))
            with zipfile.ZipFile(folder / "isicilyzip") as z:
                insert(epigraphy(folder, stats, "ISicily", z))
        else:
            with zipfile.ZipFile(folder / "papzip") as z:
                for s in sources:
                    insert(epigraphy(folder, stats, s, z))
        db.executescript("""
          CREATE INDEX ref_index ON readings(source,ref);
          CREATE INDEX lang_index ON readings(language);
          INSERT INTO search(search) VALUES('rebuild');
          INSERT INTO search(search,rank) VALUES('integrity-check',1);
        """)
        if db.execute("PRAGMA integrity_check").fetchone() != ("ok",):
            raise ValueError("Corrupt SQLite database")
        counts = db.execute("""SELECT source, COUNT(*), COUNT(DISTINCT ref),
          SUM(translation<>''), SUM(met_object<>'') FROM readings GROUP BY source""").fetchall()
        if not counts or not db.execute("SELECT 1 FROM readings WHERE length(reading)>1").fetchone():
            raise ValueError("No readings imported")
        if group == "Clay" and not db.execute("SELECT 1 FROM readings WHERE ref='P233915' AND met_object='324015'").fetchone():
            raise ValueError("Known Met accession match is absent")
        print(counts, stats, flush=True)
        summary = {"sources": {s: SOURCES[s][1:] for s in sources}, "inputs": inputs,
                   "excluded": stats, "columns": ["source", "records", "distinct_refs", "with_translation", "met_candidates"],
                   "totals": counts}
        (out / (group + ".json")).write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
    db.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("group", choices=GROUPS)
    cli.add_argument("cache", type=Path)
    cli.add_argument("output", type=Path)
    cli.add_argument("--fetch", action="store_true", help="download missing pinned inputs")
    args = cli.parse_args()
    for directory in (args.cache, args.output):
        directory.mkdir(exist_ok=True, parents=True)
    build(args.cache, args.output, args.group, args.fetch)
