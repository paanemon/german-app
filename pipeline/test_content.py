import csv
import json

import pytest

from build_content import PACK, SEED, ContentError, build_words, load_nouns, resolve_noun

NOUNS = {
    "Tisch": [{"genders": ["m"], "plurals": ["Tische"]}],
    "Tee": [{"genders": ["m"], "plurals": ["Tees"]}, {"genders": ["n"], "plurals": ["Tees"]}],
    "Obst": [{"genders": ["n"], "plurals": []}],
}


def test_article_and_plural_come_from_the_data():
    assert resolve_noun("Tisch", "", "", NOUNS) == ("der", "Tische")


def test_an_unclear_gender_stops_the_build():
    with pytest.raises(ContentError, match="several genders"):
        resolve_noun("Tee", "", "", NOUNS)
    assert resolve_noun("Tee", "m", "no_plural", NOUNS) == ("der", None)


def test_a_wrong_gender_in_the_list_stops_the_build():
    with pytest.raises(ContentError, match="open data says"):
        resolve_noun("Tisch", "f", "", NOUNS)


def test_a_missing_plural_stops_the_build():
    with pytest.raises(ContentError, match="no plural"):
        resolve_noun("Obst", "", "", NOUNS)


def test_a_repeated_word_stops_the_build():
    row = {"lemma": "gut", "pos": "other", "meaning": "good", "topic": "x", "gender": "", "number": ""}
    with pytest.raises(ContentError, match="listed twice"):
        build_words([row, row], NOUNS)


def test_the_released_pack_matches_the_word_list():
    with SEED.open(encoding="utf-8", newline="") as file:
        expected = build_words(csv.DictReader(file), load_nouns())
    assert json.loads(PACK.read_text(encoding="utf-8"))["words"] == expected
