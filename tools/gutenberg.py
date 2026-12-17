"""Build a local lookup table from the two official offline feeds. No book downloads."""
import csv
import gzip
import json
import re
import sys
import tarfile
from pathlib import Path


def pdf_ids(source):
    # Stream without extracting filenames or following external XML entities.
    with tarfile.open(source, "r|bz2", bufsize=1024000) as archive:
        for member in archive:
            if not member.isfile() or member.size > 8000000:
                continue
            data = archive.extractfile(member).read()
            if b"Public domain in the USA" not in data or b".pdf" not in data:
                continue
            identifier = re.search(rb'<pgterms:ebook rdf:about="ebooks/(\d+)"', data)
            if identifier and re.search(rb'<pgterms:file rdf:about="[^"]+\.pdf"', data):
                yield int(identifier[1])


def catalogue(stream, pdf):
    seen = set()
    for row in csv.DictReader(stream):
        if row["Type"] != "Text" or not row["Text#"].isdigit():
            continue
        number = int(row["Text#"])
        title = " ".join(row["Title"].split())
        if not title or number in seen:
            continue
        seen.add(number)
        yield dict(id=number, title=title, author=" ".join(row["Authors"].split()),
                   lang=row["Language"], pdf=number in pdf,
                   early="early works to 1800" in row["Subjects"].lower())


def write(path, obj):
    data = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode()
    path.write_bytes(gzip.compress(data, compresslevel=9, mtime=0))


if __name__ == "__main__":
    csv_path, rdf, folder = map(Path, sys.argv[1:])
    folder.mkdir(parents=True, exist_ok=True)
    ids = set(pdf_ids(rdf))
    with gzip.open(csv_path, "rt", encoding="utf-8-sig", newline="") as stream:
        rows = list(catalogue(stream, ids))
    write(folder / "catalog.json.gz", rows)
    print(len(rows), "titles,", sum(row["pdf"] for row in rows), "with PDF files")
