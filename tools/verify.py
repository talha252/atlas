"""Offline validation and reproducible evidence checks for Yazı Atlası."""

from __future__ import annotations

import argparse
import hashlib
import unicodedata
import json
from pathlib import Path
from typing import Annotated, Literal

from pydantic import (
    BaseModel, ConfigDict, Field, HttpUrl, StringConstraints, model_validator,
)

DEFAULT_FILE = Path(__file__).resolve().parents[1] / "content" / "collection.json"
REDHOUSE = "REDHOUSE-1890"
Text = Annotated[str, StringConstraints(min_length=1, pattern=r"\S")]


class Record(BaseModel):
    # Do not strip, normalize or reverse an edition's original characters.
    model_config = ConfigDict(strict=True, extra="allow")


class Loc(Record):
    tr: Text
    en: Text


class Source(Record):
    label: Text
    url: HttpUrl
    locator: Text
    family: Annotated[str, StringConstraints(pattern=r"^[A-Z][A-Z0-9_-]*$")]
    year: int | None = None

    @model_validator(mode="after")
    def secure_link(self) -> Source:
        if self.url.scheme != "https" or self.url.username or self.url.password:
            raise ValueError("source must be an HTTPS URL without credentials")
        return self


WordId = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9-]*$")]


class Word(Record):
    id: WordId
    latin: Text
    glyph: str
    lang: Literal["ar", "tr", "ota", "he", "arc", "root", "compare", "verse", "book", "city"]
    gloss: Loc
    aliases: list[Text]
    suffix: str


class Link(Record):
    id: Annotated[str, StringConstraints(pattern=r"^C-[0-9]{3}$")]
    view: Literal["loans", "compare", "records"]
    origin: WordId = Field(alias="from")
    to: WordId
    type: Literal["formation", "loan", "comparison", "inflection", "attestation", "publication"]
    refs: list[Text] = Field(min_length=1)
    explanation: Loc


class Graph(Record):
    version: Text
    sources: dict[Annotated[str, StringConstraints(pattern=r"^[A-Za-z][A-Za-z0-9_-]*$")], Source]
    words: list[Word] = Field(min_length=1)
    links: list[Link] = Field(min_length=1)


class Token(Record):
    glyph: Text
    reading: Text
    name: Text
    gloss: Loc
    info: Loc
    ref: Text


class Check(Record):
    question: Loc
    choices: list[Loc] = Field(min_length=2)
    correct: int = Field(ge=0)
    hint: Loc
    explanation: Loc
    ref: Text

    @model_validator(mode="after")
    def validate_answers(self) -> Check:
        if self.correct >= len(self.choices):
            raise ValueError("correct must be a zero-based choice index")
        for locale in ("tr", "en"):
            distinct = {getattr(c, locale).strip() for c in self.choices}
            if len(distinct) < len(self.choices):
                raise ValueError(f"duplicate choices in {locale}")
        return self


class Case(Record):
    id: Text
    title: Loc
    language: Loc
    guided: bool
    context: Loc
    caution: Loc
    label: Loc
    translation: Loc
    date: Loc
    description: Loc
    keywords: list[Text]
    art: Text
    minutes: int = Field(gt=0)
    kind: Literal["text", "inscription", "manuscript", "lexicon"]
    year: int | None
    places: list[Text]
    refs: list[Text] = Field(min_length=1)
    tokens: list[Token] = Field(min_length=1)
    checks: list[Check] = Field(min_length=1)


class Collection(Record):
    version: Text
    sources: dict[Text, Source]
    cases: list[Case] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_links(self) -> Collection:
        ids = set()
        for case in self.cases:
            if case.id in ids:
                raise ValueError(f"duplicate case ID {case.id!r}")
            ids.add(case.id)
            refs = set(case.refs) | {t.ref for t in case.tokens} | {c.ref for c in case.checks}
            missing = refs - self.sources.keys()
            if missing:
                raise ValueError(f"{case.id} has unknown sources {sorted(missing)}")
        return self

    def case(self, case_id: str) -> Case:
        for case in self.cases:
            if case.id == case_id:
                return case
        raise ValueError(f"missing case {case_id!r}")


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key {key!r}")
        result[key] = value
    return result


def load(path: Path = DEFAULT_FILE) -> tuple[Collection, str]:
    raw = path.read_bytes()
    data = json.loads(raw, object_pairs_hook=unique_keys)
    return Collection.model_validate(data), hashlib.sha256(raw).hexdigest()


def publication_families(
    book: Collection, cutoff: int, excluded: frozenset[str] = frozenset()
) -> list[str]:
    """Dated mektep references only. A mirror never counts twice."""
    sources = (book.sources[key] for key in book.case("mektep").refs)
    return sorted({
        s.family for s in sources
        if s.year is not None and s.year <= cutoff and s.family not in excluded
    })


def audit_graph(book: Collection, graph: Graph, table: dict[str, str]) -> dict:
    if graph.sources.keys() & book.sources.keys():
        raise ValueError("graph source IDs must not shadow collection sources")
    sources = book.sources | graph.sources
    family_by_url = {}
    for source in sources.values():
        url = str(source.url).split("#", 1)[0]
        if family_by_url.setdefault(url, source.family) != source.family:
            raise ValueError(f"conflicting source families for {url}")
    words = {w.id: w for w in graph.words}
    links = {edge.id: edge for edge in graph.links}
    if len(words) != len(graph.words) or len(links) != len(graph.links):
        raise ValueError("duplicate graph word or claim ID")
    for word in words.values():
        for char in word.glyph:
            if table.get(char) != unicodedata.name(char):
                raise ValueError(f"{word.id} has a missing or incorrect Unicode name for {char!r}")
    for lesson, word_ids in [("mektep", ("maktab", "mekteb", "mektep")), ("kitabi", ("kitabi", "root"))]:
        tokens = {t.glyph for t in book.case(lesson).tokens}
        for key in word_ids:
            if key not in words or (words[key].glyph or words[key].latin) not in tokens:
                raise ValueError(f"graph form {key} disagrees with {lesson}")

    support = {}
    touched = set()
    for edge in graph.links:
        pair = {edge.origin, edge.to}
        if len(pair) != 2 or not pair <= words.keys():
            raise ValueError(f"{edge.id} has invalid endpoints")
        touched.update(pair)
        if set(edge.refs) - sources.keys() or len(edge.refs) != len(set(edge.refs)):
            raise ValueError(f"{edge.id} has unknown or repeated sources")
        support[edge.id] = {sources[key].family for key in edge.refs}
    if touched != words.keys():
        raise ValueError(f"unconnected words {sorted(words.keys() - touched)}")

    for key, expected in {
        "C-025": ("mekteb", "attestation", "redhouse"),
        "C-035": ("redhouse", "publication", "istanbul"),
        "C-026": ("maktab", "loan", "mektep"),
    }.items():
        link = links.get(key)
        if not link or (link.origin, link.type, link.to) != expected:
            raise ValueError(f"missing or incorrect claim {key}")
    if any("redhouse" not in links[key].refs for key in ("C-025", "C-035")):
        raise ValueError("Redhouse claims must reference the dated dictionary")
    if "tdk" not in links["C-026"].refs or "istanbul" not in book.case("mektep").places:
        raise ValueError("missing TDK origin evidence or publication city")

    # Only the dated lexicon is filtered. Other evidence retains its own temporal scope.
    def visible(cutoff: int, excluded: frozenset[str] = frozenset()) -> set[str]:
        hidden = {REDHOUSE} - set(publication_families(book, cutoff, excluded))
        return {key for key, families in support.items() if families - hidden}

    early = visible(1800)
    late = visible(1890)
    without = visible(1890, frozenset({REDHOUSE}))
    if late - early != {"C-025", "C-035"} or early != without or "C-026" not in early:
        raise ValueError("unexpected graph change under the Redhouse filter")
    return {
        "version": graph.version, "words": len(words), "claims": len(links),
        "extra_sources": len(graph.sources), "total_sources": len(sources),
        "added_in_1890": sorted(late - early), "removed_without_redhouse": sorted(late - without),
        "remaining_loan_families": sorted(support["C-026"] - {REDHOUSE}),
    }


def audit(book: Collection) -> dict:
    """Check the pilot's agreed invariants. This does not verify historical truth."""
    table = json.loads((DEFAULT_FILE.parent / "characters.json").read_bytes(), object_pairs_hook=unique_keys)
    chars = {c for case in book.cases for t in case.tokens for c in t.glyph}
    for case in book.cases:
        sign = getattr(case, "sign", None)
        if sign:
            chars.add(sign["glyph"])
            if sign["ref"] not in case.refs or sign["name"] != unicodedata.name(sign["glyph"]):
                raise ValueError("invalid sign or reference")
    for char in chars:
        if table.get(char) != unicodedata.name(char):
            raise ValueError(f"missing or incorrect Unicode name for {char!r}")
    book.case("aga")
    book.case("kitabi")
    refs = book.case("mektep").refs
    if not {"redhouse", "tdk"}.issubset(refs):
        raise ValueError("mektep must reference redhouse and tdk")
    red = book.sources["redhouse"]
    if (red.family, red.year) != (REDHOUSE, 1890) or book.sources["tdk"].family == REDHOUSE:
        raise ValueError("expected Redhouse (1890) and a distinct TDK family")

    before = publication_families(book, 1800)
    after = publication_families(book, 1890)
    without = publication_families(book, 1890, frozenset({REDHOUSE}))
    if REDHOUSE in before or after.count(REDHOUSE) != 1 or REDHOUSE in without:
        raise ValueError("Redhouse publication filter failed")

    # Inject a second access path into a disposable copy to test independence.
    trial = book.model_copy(deep=True)
    trial.sources["__mirror__"] = red.model_copy()
    trial.case("mektep").refs.append("__mirror__")
    if publication_families(trial, 1890) != after:
        raise ValueError("a mirror inflated the number of publication families")

    word = "".join(token.glyph for token in book.case("tengri").tokens)
    units = len(word.encode("utf-16-le")) // 2
    if (word, len(word), units, word[3:4]) != ("𐱅𐰭𐰼𐰃", 4, 8, "𐰃"):
        raise ValueError("unexpected Orkhon sequence or offsets")
    raw = (DEFAULT_FILE.parent / "roots.json").read_bytes()
    graph = Graph.model_validate(json.loads(raw, object_pairs_hook=unique_keys))
    return {
        "graph": {**audit_graph(book, graph, table), "sha256": hashlib.sha256(raw).hexdigest()},
        "publication_families": {"1800": before, "1890": after, "1890_no_redhouse": without},
        "orkhon": {"word": word, "code_points": len(word), "utf16_units": units,
                   "last_sign": f"U+{ord(word[3]):04X}"},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", type=Path, default=DEFAULT_FILE)
    args = parser.parse_args()
    try:
        book, digest = load(args.path)
        report = audit(book)
    except (OSError, ValueError) as error:
        parser.error(str(error))
    print(json.dumps({
        "version": book.version, "sha256": digest, "cases": len(book.cases),
        "sources": len(book.sources), **report,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
