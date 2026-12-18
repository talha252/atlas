"""Offline repository checks that need neither browser state nor external services."""
import ast
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFLICT = re.compile(r"^(?:<{7} |={7}$|>{7} |\|{7} )", re.MULTILINE)
REFERENCE = re.compile(r"`((?:src|tests|tools|content|docs|research|public)/[\w./-]+)`")


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key {key!r}")
        result[key] = value
    return result


def bad_constant(value):
    raise ValueError(f"non-standard JSON value {value}")


def pairs_in(value, path="$"):
    """A bilingual record may also contain artwork, coordinates or identifiers."""
    if isinstance(value, list):
        return sum(pairs_in(v, f"{path}[{i}]") for i, v in enumerate(value))
    if not isinstance(value, dict):
        return 0
    bilingual = "tr" in value or "en" in value
    if bilingual:
        for lang in ("tr", "en"):
            field = value.get(lang)
            if not isinstance(field, str) or not field.strip():
                raise ValueError(f"empty or missing {path}.{lang}")
    return int(bilingual) + sum(pairs_in(v, f"{path}.{k}") for k, v in value.items())


def check_markdown(file, source):
    for ref in REFERENCE.findall(source):
        target = (ROOT / ref).resolve()
        if not target.is_relative_to(ROOT) or not target.exists():
            raise ValueError(f"missing project reference {ref}")
    for href in re.findall(r"\]\(([^)]+)\)", source):
        if href.startswith(("https://", "http://", "mailto:")):
            continue
        path, _, fragment = href.partition("#")
        target = (file.parent / path).resolve() if path else file
        if not target.is_relative_to(ROOT) or not target.is_file():
            raise ValueError(f"missing relative link {href}")
        if fragment and target.suffix == ".md":
            headings = re.findall(r"^#+ (.*)$", target.read_text(encoding="utf8"), re.M)
            slugs = {re.sub(r"[^\w -]", "", title.lower()).replace(" ", "-") for title in headings}
            if fragment not in slugs:
                raise ValueError(f"missing Markdown heading {href}")


def inspect_file(file, source):
    if CONFLICT.search(source) or "\x00" in source:
        raise ValueError("unresolved conflict or NUL byte")
    if file.suffix in (".json", ".ipynb"):
        data = json.loads(source, object_pairs_hook=unique_keys, parse_constant=bad_constant)
        if file.is_relative_to(ROOT / "content"):
            return pairs_in(data)
    elif file.suffix == ".py":
        ast.parse(source, filename=str(file))
    elif file.suffix == ".md":
        check_markdown(file, source)
    return 0


def main():
    files = {ROOT / name for name in ("package.json", "package-lock.json", "tsconfig.json",
             "STATUS.md", "index.html", "README.md", "ROADMAP.md", "public/docs/guide.css")}
    for directory in ("src", "content", "docs", "research", "tests", "tools", ".github"):
        files.update(file for file in (ROOT / directory).rglob("*") if file.is_file() and
                     file.suffix in {".py", ".mjs", ".ts", ".tsx", ".css", ".md", ".html", ".ipynb",
                                     ".json", ".txt", ".yml", ".yaml"})
    pairs, errors = 0, []
    for file in sorted(files):
        try:
            pairs += inspect_file(file, file.read_text(encoding="utf8"))
        except (OSError, ValueError, SyntaxError) as exc:
            errors.append(f"{file.relative_to(ROOT)} — {exc}")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Source checks passed for {len(files)} files and {pairs} Turkish/English pairs.")


if __name__ == "__main__":
    main()
