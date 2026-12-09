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


class TestFooDBImport(unittest.TestCase):
    """Synthetische Testdaten (keine echten FooDB-Werte) im FooDB-CSV-Format."""

    def setUp(self):
        import tempfile
        self.tmp = Path(tempfile.mkdtemp()) / "foodb_2020_04_07_csv"
        self.tmp.mkdir()
        (self.tmp / "Food.csv").write_text("id,name,name_scientific,food_group,public_id\n1,Testfrucht,Fructus testi,Fruits,FOOD90001\n2,Andere,,Vegetables,FOOD90002\n")
        (self.tmp / "Compound.csv").write_text(
            "id,public_id,name,cas_number,moldb_inchi\n"
            "10,FDB900001,Stoff A,,\n"                       # über FooDB-ID
            "11,FDB900002,Stoff B,111-11-1,\n"               # über CAS
            "12,FDB900003,Stoff C,,InChI=1S/C2H6O/c1-2-3/h3H,2H2,1H3\n"  # über InChI-Kern
            "13,FDB900004,Stoff D,999-99-9,\n")              # ohne Gegenstück
        (self.tmp / "Content.csv").write_text(
            "id,source_id,source_type,food_id,citation_type,standard_content\n"
            "1,10,Compound,1,DATABASE,1.0\n2,11,Compound,1,EXPERIMENTAL,\n3,12,Compound,1,DATABASE,\n"
            "4,13,Compound,1,DATABASE,\n5,10,Nutrient,1,DATABASE,\n6,11,Compound,1,PREDICTED,\n7,10,Compound,2,DATABASE,\n")
        self.entities = [{"molecules": [
            {"pubchem_id": 1, "fooddb_id": "FDB900001"},
            {"pubchem_id": 2, "cas_id": "222-22-2@111-11-1"},
            {"pubchem_id": 3, "inchi": "InChI=1S/C2H6O/c1-2-3/h3H,2H2,1H3/t1-/m0/s1"},
        ]}]

    def test_hilfen(self):
        from import_foodb import cas_liste, inchi_kern, spalte
        self.assertEqual(cas_liste("74-79-3@4455-52-1 x"), ["74-79-3", "4455-52-1"])
        self.assertEqual(inchi_kern("InChI=1S/C2H6O/c1-2-3/h3H/t1-"), "C2H6O/c1-2-3")
        self.assertEqual(spalte(["ID", "Moldb_Inchi"], "inchi"), "Moldb_Inchi")

    def test_extrahiere(self):
        from import_foodb import extrahiere, loese_lebensmittel, lade_lebensmittel
        le = lade_lebensmittel(self.tmp.parent)
        self.assertEqual(loese_lebensmittel("testfrucht", le)["public_id"], "FOOD90001")
        d = extrahiere(self.tmp.parent, {"test": "FOOD90001"}, self.entities)
        e = d["zutaten"]["test"]
        self.assertEqual({c: v["weg"] for c, v in e["cids"].items()}, {"1": "FooDB-ID", "2": "CAS", "3": "InChI"})
        self.assertEqual(e["nicht_zugeordnet"], 1)
        self.assertEqual(e["zeilen"], 4)  # Nährstoff, vorhergesagter Gehalt und anderes Lebensmittel nicht gezählt
        self.assertEqual(sorted(d["molekuele"]), ["1", "2", "3"])


if __name__ == "__main__":
    unittest.main()
