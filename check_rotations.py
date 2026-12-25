"""Paired orientation stress check on development photos, not an independent test."""
from collections import Counter
import json
import random

from web_model import WebModel, dataset, LABELS, ROOT


def check():
    model = WebModel()
    report = {}
    for label in LABELS:
        rows = [r for r in dataset("validation") if r["label"] == label]
        picks = [rows[0]] + random.Random(2).sample(rows[1:], 47)
        counts = {key: Counter() for key in ("original", "rotated_90", "consensus")}
        for i, row in enumerate(picks):
            votes, margin = model.orientations(model.prepare(ROOT / row["path"]))
            final = model.consensus(votes, margin)
            if min(int(row["width"]), int(row["height"])) < 224 or max(int(row["width"]), int(row["height"])) > 1.5 * min(int(row["width"]), int(row["height"])):
                final = "review"
            if i == 0 or (label == LABELS[0] and votes[1] == "fake"):
                print(row["path"], votes, final, flush=True)
            for k in range(4):
                assert model.consensus(votes[k:] + votes[:k], margin) == model.consensus(votes, margin)
            counts["original"][votes[0]] += 1
            counts["rotated_90"][votes[1]] += 1
            counts["consensus"][final] += 1
        report[label] = counts
        print(label, counts, flush=True)
    (ROOT / "reports/orientation_check.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    check()
