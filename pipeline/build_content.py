"""Build the lesson content the app downloads.

Reads   pipeline/modules/*.yaml       the lessons: grammar, words, exercises, reading, writing
        german-nouns (Python package) articles and plurals from Wiktionary
Writes  pipeline/content.sqlite       all words in one database, for checking with SQL
        public/content/<level>.json   one lesson pack per level

Articles are never guessed. If the open data has no clear answer for a noun,
or a lesson is incomplete, the build stops and says what to fix.

Set up: pip install pytest pyyaml
        pip install --no-deps german-nouns==1.2.5
        (--no-deps because only its data file is used, not its parsing tools)
Run:    python pipeline/build_content.py
"""

import csv
import hashlib
import json
import re
import sqlite3
from collections import defaultdict
from importlib import resources
from pathlib import Path

import yaml

HERE = Path(__file__).parent
MODULES = HERE / "modules"
DATABASE = HERE / "content.sqlite"
PACKS = HERE.parent / "public" / "content"

LEVELS = ["A1", "A2", "B1"]
ARTICLES = {"m": "der", "f": "die", "n": "das"}
POS = {"nouns": "noun", "verbs": "verb", "other": "other"}

SOURCES = [
    {
        "id": "german-nouns",
        "name": "german-nouns by Gregor Weichbrodt, from Wiktionary",
        "url": "https://github.com/gambolputty/german-nouns",
        "licence": "CC BY-SA 4.0",
        "usedFor": "Articles and plural forms",
    },
]


class ContentError(Exception):
    """A lesson or the open data needs a fix before it can ship."""


def load_nouns():
    """Return the open noun data as {word: [{"genders": [...], "plurals": [...]}]}."""
    nouns = defaultdict(list)
    path = resources.files("german_nouns").joinpath("nouns.csv")
    with path.open(encoding="utf-8") as file:
        for row in csv.DictReader(file):
            # Skip surnames and place names that are spelled like the noun.
            if row["pos"] != "Substantiv":
                continue
            nouns[row["lemma"]].append(
                {
                    "genders": [row[k] for k in ("genus", "genus 1", "genus 2") if row[k]],
                    "plurals": [
                        row[k]
                        for k in ("nominativ plural", "nominativ plural 1", "nominativ plural 2")
                        if row[k]
                    ],
                }
            )
    return nouns


def resolve_noun(lemma, gender, number, nouns):
    """Return (article, plural) for one noun, or raise ContentError."""
    entries = nouns.get(lemma, [])
    if not entries:
        raise ContentError(f"{lemma}: not found in the open noun data")

    if number == "plural only":
        return "die", None

    found = sorted({g for entry in entries for g in entry["genders"]})
    if gender:
        if gender not in found:
            raise ContentError(f"{lemma}: the lesson says '{gender}', the open data says {found}")
    elif len(found) == 1:
        gender = found[0]
    else:
        raise ContentError(f"{lemma}: several genders {found}, add one, for example [m]")

    if number == "no plural":
        return ARTICLES[gender], None

    for entry in entries:
        if gender in entry["genders"] and entry["plurals"]:
            return ARTICLES[gender], entry["plurals"][0]
    raise ContentError(f"{lemma}: no plural found, add [no plural] if that is right")


def split_pair(text):
    """Split "Deutsch = English" into its two halves."""
    parts = text.split(" = ") if isinstance(text, str) else []
    if len(parts) != 2:
        raise ContentError(f"'{text}': expected one ' = ' between German and English")
    return parts[0].strip(), parts[1].strip()


def build_word(text, group, level, nouns):
    """Read one entry such as "Tee [m, no plural] = tea" or "gehen (ist gegangen) = to go"."""
    german, meaning = split_pair(text)
    match = re.fullmatch(r"([^\[(]+?)(?: \[(.+)\])?(?: \((.+)\))?", german)
    if not match:
        raise ContentError(f"'{text}': cannot read this word")
    lemma, flags, forms = match.groups()
    flags = flags.split(", ") if flags else []
    unknown = set(flags) - {"m", "f", "n", "no plural", "plural only"}
    if unknown:
        raise ContentError(f"{lemma}: unknown note {sorted(unknown)}")
    gender = next((f for f in flags if f in ARTICLES), "")
    number = next((f for f in flags if f not in ARTICLES), "")

    pos = POS[group]
    article = plural = None
    if pos == "noun":
        article, plural = resolve_noun(lemma, gender, number, nouns)
    return {
        # The ID must never change once released: saved progress will point to it.
        "id": f"{pos}-{lemma.lower().replace(' ', '-')}",
        "lemma": lemma,
        "pos": pos,
        "article": article,
        "plural": plural,
        "pluralOnly": number == "plural only",
        "forms": forms,
        "meaning": meaning,
        "level": level,
    }


def build_exercise(raw, where):
    """Turn one exercise into the shape the app uses. In "of", the first option is right."""
    if not raw.get("why"):
        raise ContentError(f"{where}: an exercise has no explanation (why)")
    if "gap" in raw:
        if raw["gap"].count("___") != 1 or not raw.get("hint") or not raw.get("a"):
            raise ContentError(f"{where}: '{raw['gap']}' needs one ___, a hint and an answer")
        return {"type": "gap", "prompt": raw["gap"], "hint": raw["hint"], "answer": raw["a"], "why": raw["why"]}
    if "choose" in raw:
        return {"type": "choose", "prompt": raw["choose"], **options(raw, where), "why": raw["why"]}
    if "order" in raw:
        accept = [raw["order"], *raw.get("also", [])]
        if any(sorted(words_of(a)) != sorted(words_of(accept[0])) for a in accept):
            raise ContentError(f"{where}: '{accept[0]}' and its alternatives use different words")
        return {"type": "order", "prompt": raw["en"], "answer": accept[0], "accept": accept, "why": raw["why"]}
    raise ContentError(f"{where}: unknown exercise {raw}")


def words_of(sentence):
    return re.sub(r"[.,!?]", "", sentence).split()


def options(raw, where):
    choices = raw["of"]
    if len(choices) != 3 or len(set(choices)) != 3 or not all(isinstance(c, str) for c in choices):
        raise ContentError(f"{where}: {choices} must be three different options")
    return {"options": choices, "answer": choices[0]}


def build_module(raw, level, number, nouns):
    where = f"{level} module {number}"
    for section in raw["grammar"]:
        table = section.get("table", [])
        if any(len(row) != len(table[0]) for row in table):
            raise ContentError(f"{where}: a row in '{section['heading']}' has the wrong length")
    return {
        "id": f"{level.lower()}-{number}",
        "level": level,
        "number": number,
        "title": raw["title"],
        "goal": raw["goal"],
        "grammar": [
            {
                "heading": s["heading"],
                "text": s["text"],
                "table": s.get("table", []),
                "examples": [split_pair(e) for e in s["examples"]],
            }
            for s in raw["grammar"]
        ],
        "words": [
            build_word(text, group, level, nouns)
            for group, entries in raw["words"].items()
            for text in entries
        ],
        "exercises": [build_exercise(e, where) for e in raw["exercises"]],
        "reading": {
            "title": raw["reading"]["title"],
            "text": raw["reading"]["text"],
            "help": [split_pair(h) for h in raw["reading"]["help"]],
            "questions": [{"prompt": q["q"], **options(q, where)} for q in raw["reading"]["questions"]],
        },
        "writing": raw["writing"],
    }


def build_packs(nouns):
    packs, seen = [], {}
    for level in LEVELS:
        lessons = yaml.safe_load((MODULES / f"{level.lower()}.yaml").read_text(encoding="utf-8"))
        modules = [build_module(raw, level, n, nouns) for n, raw in enumerate(lessons, 1)]
        for module in modules:
            for word in module["words"]:
                if word["id"] in seen:
                    raise ContentError(f"{word['lemma']}: in {seen[word['id']]} and {module['id']}")
                seen[word["id"]] = module["id"]
        version = hashlib.sha256(json.dumps(modules, ensure_ascii=False).encode()).hexdigest()[:8]
        packs.append({"level": level, "version": version, "sources": SOURCES, "modules": modules})
    return packs


def save_database(packs):
    DATABASE.unlink(missing_ok=True)
    with sqlite3.connect(DATABASE) as db:
        db.execute(
            """CREATE TABLE word (
                id TEXT PRIMARY KEY, module_id TEXT NOT NULL, lemma TEXT NOT NULL,
                pos TEXT NOT NULL CHECK (pos IN ('noun', 'verb', 'other')),
                article TEXT CHECK (article IN ('der', 'die', 'das')),
                plural TEXT, plural_only INTEGER NOT NULL, forms TEXT,
                meaning_en TEXT NOT NULL CHECK (meaning_en <> ''),
                level_code TEXT NOT NULL,
                CHECK ((pos = 'noun') = (article IS NOT NULL)))"""
        )
        db.executemany(
            """INSERT INTO word VALUES (:id, :module, :lemma, :pos, :article, :plural,
               :pluralOnly, :forms, :meaning, :level)""",
            [{**w, "module": m["id"]} for p in packs for m in p["modules"] for w in m["words"]],
        )


def main():
    packs = build_packs(load_nouns())
    save_database(packs)
    PACKS.mkdir(parents=True, exist_ok=True)
    for pack in packs:
        path = PACKS / f"{pack['level'].lower()}.json"
        path.write_text(json.dumps(pack, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        words = sum(len(m["words"]) for m in pack["modules"])
        print(f"{pack['level']}: {len(pack['modules'])} modules, {words} words, version {pack['version']}")


if __name__ == "__main__":
    main()
