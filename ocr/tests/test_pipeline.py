from __future__ import annotations

import io
import json
import os
import sys
import unittest

import numpy as np

TESTS = os.path.dirname(os.path.abspath(__file__))
OCR = os.path.dirname(TESTS)
sys.path.insert(0, OCR)
sys.path.insert(0, TESTS)

from fixtures import DMG_CENTER, PANEL_X0, FakeReader, build  # noqa: E402
from PIL import Image  # noqa: E402
from rivals_ocr.imaging import ImageError, decode  # noqa: E402
from rivals_ocr.layout import (  # noqa: E402
    DamageColumn,
    Row,
    ScoreboardError,
    analyze,
    parse_row,
    read_score_number,
    refine_rows,
)
from rivals_ocr.pipeline import _confirm_score, scan_image  # noqa: E402
from rivals_ocr.recognize import TextLine  # noqa: E402

ROWS = [
    {"username": "sniperking", "damage": 12345, "team": "gold"},
    {"username": "ZeroHero", "damage": 0, "team": "gold"},
    {"username": "ghostwalker", "damage": 812, "team": "gold"},
    {"username": "purplepal", "damage": 4321, "team": "purple"},
    {"username": "nightowl", "damage": 77, "team": "purple"},
]


def run(rows=None, blank=(), **options):
    png, spec = build(rows if rows is not None else ROWS, **options)
    return scan_image(png, FakeReader(spec, blank))


def row_by_name(result, username):
    return next(row for row in result["rows"] if row["username"] == username)


class ExtractionTests(unittest.TestCase):
    def test_usernames_and_order(self):
        result = run()
        self.assertEqual(
            [row["username"] for row in result["rows"]],
            ["sniperking", "ZeroHero", "ghostwalker", "purplepal", "nightowl"],
        )

    def test_damage_values(self):
        result = run()
        self.assertEqual(
            [row["damage"] for row in result["rows"]], [12345, 0, 812, 4321, 77]
        )
        self.assertEqual(row_by_name(result, "purplepal")["rawDamageText"], "4,321")

    def test_zero_damage_is_a_real_value(self):
        result = run()
        zero = row_by_name(result, "ZeroHero")
        self.assertEqual(zero["damage"], 0)
        self.assertGreater(zero["damageConfidence"], 0)
        self.assertNotIn(
            "damage_unreadable", [issue["code"] for issue in zero["issues"]]
        )

    def test_team_colours(self):
        result = run()
        self.assertEqual([row["teamSlot"] for row in result["rows"]], [0, 0, 0, 1, 1])
        self.assertEqual([row["color"] for row in result["rows"]], ["gold"] * 3 + ["purple"] * 2)

    def test_team_colours_follow_the_layout_not_the_order(self):
        rows = [
            {"username": "purplepal", "damage": 100, "team": "purple"},
            {"username": "nightowl", "damage": 200, "team": "purple"},
            {"username": "sniperking", "damage": 300, "team": "gold"},
        ]
        result = run(rows)
        self.assertEqual([row["teamSlot"] for row in result["rows"]], [1, 1, 0])

    def test_bad_ocr_username_is_passed_through_unchanged(self):
        rows = [{"username": "sniperking", "damage": 10, "team": "gold", "ocr_username": "sniperk1ng"}]
        result = run(rows)
        self.assertEqual(result["rows"][0]["username"], "sniperk1ng")

    def test_low_confidence_username_is_flagged(self):
        rows = [{"username": "sniperking", "damage": 10, "team": "gold", "username_conf": 0.4}]
        result = run(rows)
        codes = [issue["code"] for issue in result["rows"][0]["issues"]]
        self.assertIn("low_confidence", codes)

    def test_issues_never_include_machine_guessed_values(self):
        # A missing damage cell stays null; it is never turned into a zero.
        rows = [{"username": "sniperking", "damage": None, "team": "gold"}]
        result = run(rows)
        self.assertIsNone(result["rows"][0]["damage"])
        codes = [issue["code"] for issue in result["rows"][0]["issues"]]
        self.assertIn("damage_unreadable", codes)


FOUR_V_FOUR = [
    {"username": "Alpha", "handle": "alpha_one", "damage": 1665, "team": "gold"},
    {"username": "Bravo", "handle": "bravo_two", "damage": 1653, "team": "gold"},
    {"username": "Charlie", "damage": 1595, "team": "purple"},
    {"username": "Delta", "damage": 1524, "team": "gold"},
    {"username": "Echo", "damage": 1097, "team": "purple"},
    {"username": "Foxtrot", "damage": 1078, "team": "purple"},
]


class MultiPlayerTests(unittest.TestCase):
    """A 4v4 board, where team-mates share one continuous colour stripe."""

    def test_every_player_on_a_shared_stripe_is_its_own_row(self):
        result = run(FOUR_V_FOUR, gap=0)
        self.assertEqual(len(result["rows"]), len(FOUR_V_FOUR))
        self.assertEqual(
            [row["damage"] for row in result["rows"]],
            [1665, 1653, 1595, 1524, 1097, 1078],
        )
        self.assertEqual(
            [row["color"] for row in result["rows"]],
            ["gold", "gold", "purple", "gold", "purple", "purple"],
        )

    def test_the_roblox_handle_is_the_username(self):
        # The roster is indexed by the @handle, not by the display name above it.
        result = run(FOUR_V_FOUR, gap=0)
        self.assertEqual(
            [row["username"] for row in result["rows"]],
            ["alpha_one", "bravo_two", "Charlie", "Delta", "Echo", "Foxtrot"],
        )

    def test_an_obscured_player_in_a_shared_stripe_is_still_reported(self):
        result = run(FOUR_V_FOUR, gap=0, blank=("row:1",))
        self.assertEqual(len(result["rows"]), len(FOUR_V_FOUR))
        obscured = result["rows"][1]
        self.assertIsNone(obscured["username"])
        self.assertIn("row_obscured", [issue["code"] for issue in obscured["issues"]])


class RowRefinementTests(unittest.TestCase):
    def test_two_players_on_one_stripe_are_split_by_their_text(self):
        rows = [Row(0, 100, 220, 0, 100, "gold", 1.0)]
        lines = [
            TextLine("a", 0.9, (0, 106, 40, 126)),
            TextLine("1", 0.9, (60, 106, 90, 126)),
            TextLine("b", 0.9, (0, 166, 40, 186)),
            TextLine("2", 0.9, (60, 166, 90, 186)),
        ]
        refined = refine_rows(rows, lines)
        self.assertEqual([(row.y0, row.y1) for row in refined], [(100, 146), (146, 220)])
        self.assertTrue(all(row.color == "gold" for row in refined))

    def test_a_row_cut_by_the_bottom_edge_is_ignored(self):
        rows = [
            Row(0, 0, 60, 0, 100, "gold", 1.0),
            Row(1, 60, 120, 0, 100, "gold", 1.0),
            Row(2, 120, 143, 0, 100, "purple", 1.0),
        ]
        refined = refine_rows(rows, [])
        self.assertEqual([(row.y0, row.y1) for row in refined], [(0, 60), (60, 120)])

    def test_a_row_without_text_keeps_its_band(self):
        rows = [Row(0, 0, 60, 0, 100, "gold", 1.0), Row(1, 60, 120, 0, 100, "purple", 1.0)]
        self.assertEqual(len(refine_rows(rows, [])), 2)


class ScoreTests(unittest.TestCase):
    def test_winner_from_scores(self):
        result = run()
        self.assertEqual([team["score"] for team in result["teams"]], [5, 3])
        self.assertEqual(result["winnerSlot"], 0)

    def test_winner_for_purple(self):
        result = run(gold_score=2, purple_score=5)
        self.assertEqual(result["winnerSlot"], 1)

    def test_tie_requires_confirmation(self):
        result = run(gold_score=4, purple_score=4)
        self.assertIsNone(result["winnerSlot"])
        self.assertIn("score_ambiguous", [issue["code"] for issue in result["issues"]])

    def test_noise_around_a_score_is_tolerated(self):
        # A colour block merged into the detection ("\u25a15") is still a score.
        png, spec = build(ROWS)
        spec["regions"]["score:gold"][0]["text"] = "\u25a15"
        result = scan_image(png, FakeReader(spec))
        self.assertEqual([team["score"] for team in result["teams"]], [5, 3])
        self.assertEqual(result["winnerSlot"], 0)

    def test_unreadable_scores_leave_the_winner_blank(self):
        result = run(read_scores=False)
        self.assertEqual([team["score"] for team in result["teams"]], [None, None])
        self.assertIsNone(result["winnerSlot"])
        self.assertIn("score_ambiguous", [issue["code"] for issue in result["issues"]])

    def test_header_missing_marks_damage_missing(self):
        result = run(header_text=None)
        self.assertTrue(all(row["damage"] is None for row in result["rows"]))
        self.assertIn(
            "header_unreadable", [issue["code"] for issue in result["issues"]]
        )


class FailureTests(unittest.TestCase):
    def test_obscured_row_is_reported(self):
        result = run(blank=("row:2",))
        obscured = result["rows"][2]
        self.assertIsNone(obscured["username"])
        self.assertIsNone(obscured["damage"])
        codes = [issue["code"] for issue in obscured["issues"]]
        self.assertIn("row_obscured", codes)
        self.assertIn("damage_unreadable", codes)

    def test_ambiguous_team_colour(self):
        rows = [{"username": "sniperking", "damage": 10, "team": "mixed"}]
        result = run(rows)
        self.assertIsNone(result["rows"][0]["teamSlot"])
        codes = [issue["code"] for issue in result["rows"][0]["issues"]]
        self.assertIn("team_ambiguous", codes)

    def test_non_image_upload(self):
        with self.assertRaises(ImageError) as raised:
            decode(b"<html>not an image</html>")
        self.assertEqual(raised.exception.code, "unsupported_type")
        self.assertEqual(raised.exception.status, 415)

    def test_oversized_upload(self):
        png, _spec = build(ROWS)
        with self.assertRaises(ImageError) as raised:
            decode(png, max_bytes=1000)
        self.assertEqual(raised.exception.code, "too_large")
        self.assertEqual(raised.exception.status, 413)

    def test_oversized_dimensions(self):
        buffer = io.BytesIO()
        Image.new("RGB", (4200, 400), (20, 20, 20)).save(buffer, format="PNG")
        with self.assertRaises(ImageError) as raised:
            decode(buffer.getvalue(), max_dimension=4096)
        self.assertEqual(raised.exception.code, "invalid_image")

    def test_no_scoreboard_found(self):
        buffer = io.BytesIO()
        Image.new("RGB", (900, 600), (40, 40, 44)).save(buffer, format="PNG")
        with self.assertRaises(ScoreboardError):
            scan_image(buffer.getvalue(), FakeReader({"regions": {}}))


class DocumentTests(unittest.TestCase):
    def test_document_matches_the_contract(self):
        result = run()
        self.assertEqual(result["version"], 1)
        self.assertEqual(result["image"], {"width": 1280, "height": 760})
        self.assertEqual([team["color"] for team in result["teams"]], ["gold", "purple"])
        self.assertEqual([team["slot"] for team in result["teams"]], [0, 1])
        self.assertIsInstance(result["rows"], list)
        self.assertIsInstance(result["issues"], list)
        for row in result["rows"]:
            self.assertEqual(
                set(row),
                {
                    "index",
                    "teamSlot",
                    "color",
                    "username",
                    "usernameConfidence",
                    "damage",
                    "damageConfidence",
                    "rawDamageText",
                    "issues",
                },
            )
        json.dumps(result)


class ScoreNumeralTests(unittest.TestCase):
    """A score is a confident numeral; art beside it is not a score.

    On the cropped 1v1 board the purple box was located without its numeral, and
    its avatar tile came back as "2" at 59 %, which was taken as the score and
    named the wrong winner.
    """

    def test_a_coin_flip_read_of_art_is_refused(self):
        value, confidence = read_score_number([TextLine("2", 0.589, (0, 0, 22, 25))])
        self.assertIsNone(value)
        self.assertEqual(confidence, 0.0)

    def test_a_confident_numeral_is_the_score(self):
        value, confidence = read_score_number([TextLine("5", 0.97, (0, 0, 30, 42))])
        self.assertEqual(value, 5)
        self.assertAlmostEqual(confidence, 0.97, places=3)


class ScoreAgreementTests(unittest.TestCase):
    """The score is read twice, from where it is drawn and from the whole box.

    A single digit decides the winner: the 1-5 board was reported as a gold win
    because the badge's "1" came back as "7" from one crop.
    """

    def test_a_contradicted_score_is_not_the_score(self):
        self.assertEqual(_confirm_score((7, 0.99), (1, 0.99)), (None, 0.0))

    def test_a_score_both_looks_agree_on_is_kept(self):
        self.assertEqual(_confirm_score((5, 0.99), (5, 0.98)), (5, 0.99))

    def test_a_score_stands_when_the_other_crop_sees_no_numeral(self):
        self.assertEqual(_confirm_score((1, 0.999), (None, 0.0)), (1, 0.999))


class DisplayNameTests(unittest.TestCase):
    """A player who never set a handle prints only a display name.

    The detector also fires on the art beside that name, and a token of pure
    punctuation there used to join the name: a cropped 1v1 capture arrived with
    "# DeltaRat13" at 60 % confidence instead of "DeltaRat13" at 99 %.
    """

    def column(self):
        return DamageColumn(center=DMG_CENTER, tolerance=40.0, confidence=0.97)

    def test_a_symbol_beside_the_name_does_not_join_it(self):
        lines = [
            TextLine("#", 0.21, (PANEL_X0 + 20, 300, PANEL_X0 + 38, 324)),
            TextLine("DeltaRat13", 0.999, (PANEL_X0 + 42, 300, PANEL_X0 + 168, 324)),
            TextLine("930", 0.998, (DMG_CENTER - 30, 300, DMG_CENTER + 30, 324)),
        ]

        parsed = parse_row(lines, self.column(), 56)
        self.assertEqual(parsed.username, "DeltaRat13")
        # Dropping the symbol also stops it halving the name's confidence.
        self.assertAlmostEqual(parsed.username_confidence, 0.999, places=3)
        self.assertEqual(parsed.damage, 930)

    def test_a_symbol_glued_to_the_front_of_the_name_is_dropped(self):
        lines = [
            TextLine("#DeltaRat13", 0.6, (PANEL_X0 + 20, 300, PANEL_X0 + 168, 324)),
            TextLine("930", 0.99, (DMG_CENTER - 30, 300, DMG_CENTER + 30, 324)),
        ]

        self.assertEqual(parse_row(lines, self.column(), 56).username, "DeltaRat13")


def scenery_above_table() -> np.ndarray:
    """A table with a band of scenery near the top edge of the frame.

    The 788x596 1v1 capture from the report is a scoreboard drawn over the game
    world: the blurred blue background along the top edge is the same hue as the
    purple team, and reaches the colour and stripe floors as a 14 px band 289 px
    above the table. It has an OpenCV-style HSV layout, so `analyze` sees exactly
    what it saw on that screenshot.
    """
    width, height = 400, 300
    hsv = np.full((height, width, 3), (0, 0, 20), dtype=np.uint8)

    def paint(x0: int, y0: int, x1: int, y1: int, hue: int) -> None:
        hsv[y0:y1, x0:x1] = (hue, 200, 180)

    paint(0, 0, width, 14, 130)
    paint(60, 220, 340, 250, 21)
    paint(60, 250, 340, 280, 130)
    return hsv


class SceneryBandTests(unittest.TestCase):
    """Scenery along the frame edge is not a player row.

    Taken as the first row it put the header and the score strip outside the
    frame, so the crop collapsed, no DMG column was located and every damage
    cell, both scores and the winner came back blank.
    """

    def test_the_rows_are_the_table_not_the_scenery(self):
        layout = analyze(scenery_above_table())
        self.assertEqual([row.color for row in layout.rows], ["gold", "purple"])
        self.assertEqual(layout.table[1], 220)

    def test_the_header_above_the_table_is_kept(self):
        # Without it no DMG column is located, so damage is never read.
        self.assertIsNotNone(analyze(scenery_above_table()).header)


if __name__ == "__main__":
    unittest.main()
