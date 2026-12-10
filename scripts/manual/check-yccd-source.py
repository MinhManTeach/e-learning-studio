"""Usage: python check-yccd-source.py /path/to/ct-toan-2018.pdf
Requires PyMuPDF. Verifies catalogue quotes on their cited PDF pages.
"""
import hashlib
import json
from pathlib import Path
import re
import sys
import pymupdf

catalog = json.loads((Path(__file__).resolve().parents[2] / "src/curriculum/math2018.json").read_text())
source = Path(sys.argv[1])
assert hashlib.sha256(source.read_bytes()).hexdigest() == catalog["source"]["sha256"], "Source PDF hash differs"
pdf = pymupdf.open(source)
normalize = lambda text: re.sub(r"\s+", "", text)
count = 0
for topic in catalog["topics"]:
    text = normalize(pdf[topic["page"] - 1].get_text())
    for outcome in topic["outcomes"]:
        assert normalize(outcome) in text, (topic["id"], topic["page"], outcome)
        count += 1
print(f'{len(catalog["topics"])} topics, {count} outcomes verified against their cited pages; source SHA-256 matched')
