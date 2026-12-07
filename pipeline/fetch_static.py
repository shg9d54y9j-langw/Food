"""Lädt die statischen Rohdaten einmalig nach pipeline/raw/ (mit Prüfung, ob schon vorhanden).

- Ahn et al. 2011, Supplementary Information (PDF) und Datasets 2 und 3 (CSV, gezippt), Springer Nature ESM-Server
- USDA FoodData Central, SR Legacy (CSV, April 2018), CC0
"""
import io
import zipfile

from common import RAW, http_get

AHN = "https://static-content.springer.com/esm/art%3A10.1038%2Fsrep00196/MediaObjects/41598_2011_BFsrep00196_MOESM{}_ESM.{}"
FDC = "https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip"


def main() -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    if not (RAW / "s1.pdf").exists():
        (RAW / "s1.pdf").write_bytes(http_get(AHN.format(1, "pdf")))
    for n, name in ((2, "srep00196-s2.csv"), (3, "srep00196-s3.csv")):
        if not (RAW / name).exists():
            with zipfile.ZipFile(io.BytesIO(http_get(AHN.format(n, "zip")))) as z:
                (RAW / name).write_bytes(z.read(name))
            print(f"✓ {name}")
    target = RAW / "fdc_sr"
    if not (target / "food.csv").exists():
        with zipfile.ZipFile(io.BytesIO(http_get(FDC))) as z:
            target.mkdir(exist_ok=True)
            for info in z.infolist():
                if info.filename.endswith(".csv"):
                    (target / info.filename.split("/")[-1]).write_bytes(z.read(info))
        print("✓ FDC SR Legacy")
    print("Statische Rohdaten vorhanden.")


if __name__ == "__main__":
    main()
