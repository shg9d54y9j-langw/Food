"""Kleine Tests für Pipeline-Hilfsfunktionen. Aufruf: python3 -m unittest pipeline/test_pipeline.py"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from build import level, parse_threshold, split_desc  # noqa: E402


class TestHelpers(unittest.TestCase):
    def test_split_desc(self):
        self.assertEqual(split_desc("Green@fruity@ green "), ["green", "fruity"])
        self.assertEqual(split_desc("Apple Peel, Peach"), ["apple peel", "peach"])
        self.assertEqual(split_desc(None), [])
        # lange Anmerkungssätze werden verworfen
        self.assertEqual(split_desc("sweet@can help to reduce the bitter character of certain flavors"), ["sweet"])

    def test_level(self):
        bounds = (1, 5, 12)
        self.assertEqual([level(v, bounds) for v in (0, 1, 4.9, 5, 11.9, 12, 80)], [0, 1, 1, 2, 2, 3, 3])

    def test_parse_threshold(self):
        self.assertAlmostEqual(parse_threshold("Odor threshold in water: 0.5 ppm"), 500.0)
        self.assertAlmostEqual(parse_threshold("detection in water 32 ppb"), 32.0)
        self.assertAlmostEqual(parse_threshold("2 µg/L in water"), 2.0)
        self.assertIsNone(parse_threshold("Odor threshold in air: 0.1 ppm"))
        self.assertIsNone(parse_threshold("characteristic odor"))


if __name__ == "__main__":
    unittest.main()
