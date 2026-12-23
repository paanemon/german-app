import json
from collections import Counter

import pytest

from build_content import (
    PACKS,
    ContentError,
    build_exercise,
    build_packs,
    build_word,
    load_nouns,
    resolve_noun,
)

NOUNS = {
    "Tisch": [{"genders": ["m"], "plurals": ["Tische"]}],
    "Tee": [{"genders": ["m"], "plurals": ["Tees"]}, {"genders": ["n"], "plurals": ["Tees"]}],
    "Obst": [{"genders": ["n"], "plurals": []}],
}


@pytest.fixture(scope="module")
def packs():
    return build_packs(load_nouns())


def test_article_and_plural_come_from_the_data():
    assert resolve_noun("Tisch", "", "", NOUNS) == ("der", "Tische")


def test_an_unclear_gender_stops_the_build():
    with pytest.raises(ContentError, match="several genders"):
        resolve_noun("Tee", "", "", NOUNS)
    assert resolve_noun("Tee", "m", "no plural", NOUNS) == ("der", None)


def test_a_wrong_gender_in_the_lesson_stops_the_build():
    with pytest.raises(ContentError, match="open data says"):
        resolve_noun("Tisch", "f", "", NOUNS)


def test_a_missing_plural_stops_the_build():
    with pytest.raises(ContentError, match="no plural"):
        resolve_noun("Obst", "", "", NOUNS)


def test_a_word_entry_is_read_with_its_notes():
    tea = build_word("Tee [m, no plural] = tea", "nouns", "A1", NOUNS)
    assert (tea["id"], tea["article"], tea["plural"]) == ("noun-tee", "der", None)
    wash = build_word("sich waschen (hat sich gewaschen) = to wash", "verbs", "A2", NOUNS)
    assert (wash["lemma"], wash["forms"]) == ("sich waschen", "hat sich gewaschen")


@pytest.mark.parametrize(
    "raw",
    [
        {"gap": "Ich heiße Anna.", "hint": "x", "a": "y", "why": "z"},
        {"choose": "?", "of": ["a", "a", "b"], "why": "z"},
        {"order": "Ich bin da.", "also": ["Da bin er."], "en": "x", "why": "z"},
        {"choose": "?", "of": ["a", "b", "c"]},
    ],
)
def test_an_incomplete_exercise_stops_the_build(raw):
    with pytest.raises(ContentError):
        build_exercise(raw, "test")


def test_meanings_are_unique_within_a_level(packs):
    # The word quiz takes wrong answers from the same level, so two equal meanings would clash.
    for pack in packs:
        words = [w for m in pack["modules"] for w in m["words"]]
        repeated = [k for k, n in Counter((w["pos"], w["meaning"]) for w in words).items() if n > 1]
        assert repeated == []


def test_the_released_packs_match_the_lessons(packs):
    for pack in packs:
        released = json.loads((PACKS / f"{pack['level'].lower()}.json").read_text(encoding="utf-8"))
        assert released == json.loads(json.dumps(pack))
