"""Index a reviewed local set of unmodified PDF editions for personal study."""
import hashlib
import json
import shutil
import sys
import unicodedata
from pathlib import Path

import fitz

from gutenberg import write


def build(source, output):
    books = json.loads((Path(__file__).resolve().parents[1] / "content/books.json").read_text())
    output.mkdir(parents=True, exist_ok=True)
    for vol in books["focus"]:
        key = str(vol["id"])
        original = source / (key + "-pdf.pdf")
        if hashlib.sha256(original.read_bytes()).hexdigest() != vol["sha256"]:
            raise ValueError(f"Edition changed for {key}")
        with fitz.open(original) as document:
            if document.is_encrypted or document.is_repaired or len(document) != vol["pages"]:
                raise ValueError(f"Page mismatch for {key}")
            texts = [" ".join(unicodedata.normalize("NFKC", p.get_text()).split()) for p in document]
            write(output / (key + ".json.gz"), texts)
            page = document[vol["page"] - 1]
            page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3)).save(str(output / (key + ".png")))
        shutil.copyfile(original, output / (key + ".pdf"))


if __name__ == "__main__":
    build(*map(Path, sys.argv[1:]))
