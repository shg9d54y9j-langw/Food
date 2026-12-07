"""Kleine Tests für Pipeline-Hilfsfunktionen. Aufruf: python3 -m unittest pipeline/test_pipeline.py"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from build import konnektivitaet, level, parse_threshold, split_desc, stereo_kanon  # noqa: E402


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
        # ohne Medium (meist Luft, AIHA) wird verworfen
        self.assertIsNone(parse_threshold("Detection odor threshold from AIHA (mean = 0.14 ppm)"))
        self.assertIsNone(parse_threshold("Odor threshold= 0.009 ppm"))
        # gemischte Angabe: nur der Wasser-Teil zählt
        self.assertAlmostEqual(parse_threshold("Odor threshold (water) 0.021 mg/L (w/v); odor threshold (air) 0.084 ppm (v/v)"), 21.0)
        # Exponentenschreibweise
        self.assertAlmostEqual(parse_threshold("1.00X10+2 mg/L liquid (detection in water, purity not specified)"), 100000.0)
        self.assertAlmostEqual(parse_threshold("4.5x10-3 ppm in water"), 4.5)
        self.assertAlmostEqual(parse_threshold("In air is 0.076 ppm and in water is 0.25 mg/L."), 250.0)
        self.assertAlmostEqual(parse_threshold("0.4 mg/l (detection in water)"), 400.0)
        self.assertIsNone(parse_threshold("thresholds in water were reported as 100 and 50 ppb, respectively."))
        self.assertIsNone(parse_threshold("Detection threshold: 6.25x10-1 ppm, 6.25x10-2 ppm and 8.30x10+1 ppm /Medium water/"))
        self.assertIsNone(parse_threshold("from 1.9x10-4 mg/L to 43.5 ppm in water"))

    def test_stereo(self):
        rac = "InChI=1S/C10H18O/c1-5-10(4,11)8-6-7-9(2)3/h5,7,11H,1,6,8H2,2-4H3"
        plus = rac + "/t10-/m0/s1"
        minus = rac + "/t10-/m1/s1"
        self.assertEqual(konnektivitaet(plus), konnektivitaet(rac))
        mol = lambda cid, inchi, fp: {"pubchem_id": str(cid), "inchi": inchi, "flavor_profile": fp}
        # ähnlich beschrieben → zusammengeführt zum häufigsten CID
        ents = {"a": {"molecules": [mol(1, rac, "floral@citrus")]}, "b": {"molecules": [mol(1, rac, "floral@citrus"), mol(2, plus, "floral@sweet@citrus")]}}
        kanon, isomere, _ = stereo_kanon(ents)
        self.assertEqual(kanon, {2: 1})
        self.assertEqual(isomere, {1: [2]})
        # zwei festgelegte Formen ohne gemeinsamen Deskriptor (je ≥ 3) → getrennt
        ents = {"a": {"molecules": [mol(2, plus, "orange@citrus@fresh")]}, "b": {"molecules": [mol(3, minus, "pine@turpentine@harsh")]}}
        self.assertEqual(stereo_kanon(ents)[0], {})


if __name__ == "__main__":
    unittest.main()
