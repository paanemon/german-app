"""Build the lesson content the app downloads.

Reads   pipeline/a1_seed.csv          the word list: word, meaning, topic
        german-nouns (Python package) articles and plurals from Wiktionary
Writes  pipeline/content.sqlite       everything in one database, for checking with SQL
        public/content/a1.json        the lesson pack the app loads

Articles are never guessed. If the open data has no clear answer for a noun,
the build stops and says which row to fix.

Set up: pip install pytest
        pip install --no-deps german-nouns==1.2.5
        (--no-deps because only its data file is used, not its parsing tools)
Run:    python pipeline/build_content.py
"""

import csv
import hashlib
import json
import sqlite3
from collections import defaultdict
from importlib import resources
from pathlib import Path

HERE = Path(__file__).parent
SEED = HERE / "a1_seed.csv"
DATABASE = HERE / "content.sqlite"
PACK = HERE.parent / "public" / "content" / "a1.json"

ARTICLES = {"m": "der", "f": "die", "n": "das"}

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
    """The word list or the open data needs a fix before it can ship."""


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

    if number == "plural_only":
        return "die", None

    found = sorted({g for entry in entries for g in entry["genders"]})
    if gender:
        if gender not in found:
            raise ContentError(f"{lemma}: the list says '{gender}', the open data says {found}")
    elif len(found) == 1:
        gender = found[0]
    else:
        raise ContentError(f"{lemma}: several genders {found}, set one in the gender column")

    if number == "no_plural":
        return ARTICLES[gender], None

    for entry in entries:
        if gender in entry["genders"] and entry["plurals"]:
            return ARTICLES[gender], entry["plurals"][0]
    raise ContentError(f"{lemma}: no plural found, set number to no_plural if that is right")


def build_words(seed_rows, nouns):
    words, seen = [], set()
    for row in seed_rows:
        # The ID must never change once released: saved progress will point to it.
        word_id = f"{row['pos']}-{row['lemma'].lower()}"
        if word_id in seen:
            raise ContentError(f"{row['lemma']}: listed twice")
        seen.add(word_id)

        article = plural = None
        if row["pos"] == "noun":
            article, plural = resolve_noun(row["lemma"], row["gender"], row["number"], nouns)

        words.append(
            {
                "id": word_id,
                "lemma": row["lemma"],
                "pos": row["pos"],
                "article": article,
                "plural": plural,
                "pluralOnly": row["number"] == "plural_only",
                "meaning": row["meaning"],
                "topic": row["topic"],
                "level": "A1",
            }
        )
    return words


def save_database(words):
    DATABASE.unlink(missing_ok=True)
    with sqlite3.connect(DATABASE) as db:
        db.execute(
            """CREATE TABLE word (
                id TEXT PRIMARY KEY, lemma TEXT NOT NULL,
                pos TEXT NOT NULL CHECK (pos IN ('noun', 'verb', 'other')),
                article TEXT CHECK (article IN ('der', 'die', 'das')),
                plural TEXT, plural_only INTEGER NOT NULL,
                meaning_en TEXT NOT NULL CHECK (meaning_en <> ''),
                topic TEXT NOT NULL, level_code TEXT NOT NULL,
                CHECK ((pos = 'noun') = (article IS NOT NULL)))"""
        )
        db.executemany(
            """INSERT INTO word VALUES
               (:id, :lemma, :pos, :article, :plural, :pluralOnly, :meaning, :topic, :level)""",
            words,
        )


def main():
    with SEED.open(encoding="utf-8", newline="") as file:
        words = build_words(csv.DictReader(file), load_nouns())
    save_database(words)

    version = hashlib.sha256(json.dumps(words, ensure_ascii=False).encode()).hexdigest()[:8]
    pack = {"level": "A1", "version": version, "sources": SOURCES, "words": words}
    PACK.parent.mkdir(parents=True, exist_ok=True)
    PACK.write_text(json.dumps(pack, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(words)} words written to {PACK.relative_to(HERE.parent)}, version {version}")


if __name__ == "__main__":
    main()
