"""Local Bangladesh classifier with a fitted feature-space rejection rule."""
import csv
import json
import random
from pathlib import Path

import torch
from PIL import Image
from torch.nn.functional import normalize
from torchvision.transforms.functional import pil_to_tensor, normalize as standardize

from predict import CHECKPOINT, load_model, decode

ROOT = Path(__file__).resolve().parent
GUARD = ROOT / "models/web_guard.pt"
LABELS = ["Bangladesh_Real", "Bangladesh_Fake"]


class WebModel:
    def __init__(self, training=False):
        torch.set_num_threads(4)
        self.net, self.config = load_model(CHECKPOINT)
        if not training:
            self.guard = torch.load(GUARD, map_location="cpu", weights_only=True)
            self.rotation = torch.load(ROOT / "models/rotation_guard.pt", map_location="cpu", weights_only=True)

    def prepare(self, source):
        with Image.open(source) as image:
            if image.format not in ("JPEG", "PNG", "WEBP") or image.width * image.height > 25000000:
                raise ValueError("Unsupported photo")
            return standardize(pil_to_tensor(decode(image)).float()/255,
                               **self.config["normalization"])

    @torch.inference_mode()
    def encode(self, images):
        x = self.net.avgpool(self.net.features(torch.stack(images))).flatten(1)
        return self.net.classifier(x).softmax(1), normalize(x)

    def decide(self, scores, feature):
        index = int(scores.argmax())
        similarity = self.guard["centers"] @ feature
        if (index > 1 or scores[index] < self.config["warning_threshold"]
                or int(similarity.argmax()) != index
                or similarity[index] < self.guard["minimum"][index]):
            return "review"
        return ["real", "fake"][index]

    def _analyze(self, image):
        scores, features = self.encode([image.rot90(k, (1, 2)) for k in range(4)])
        margin = (features.mean(0) - self.rotation["mu"]) @ self.rotation["weight"]
        votes = [self.decide(p, f) for p, f in zip(scores, features)]
        return scores[0], votes, float(margin)

    def orientations(self, image):
        _, votes, margin = self._analyze(image)
        return votes, margin

    @staticmethod
    def consensus(votes, margin):
        # Opposing confident predictions always veto a classification.
        strong = [v for v in votes if v != "review"]
        if len(set(strong)) != 1:
            return "review"
        if strong[0] == "real" and margin < -0.5:
            return "real"
        if strong[0] == "fake" and len(strong) >= 2 and margin > 0.5:
            return "fake"
        return "review"

    def predict(self, stream):
        with Image.open(stream) as image:
            # The training captures are near-square note segments.
            small = min(image.size) < 224
            wide = max(image.size) > 1.5 * min(image.size)
        if hasattr(stream, "seek"):
            stream.seek(0)
        # Match the standalone classifier. Use rotation checks to flag uncertainty.
        scores, votes, margin = self._analyze(self.prepare(stream))
        index = int(scores.argmax())
        label = next(k for k, v in self.config["class_to_idx"].items() if v == index)
        country, result = label.lower().split("_")
        warning = None
        if small or wide:
            warning = "framing"
        elif country != "bangladesh":
            warning = "unsupported"
        elif votes[0] != result or self.consensus(votes, margin) != result:
            warning = "uncertain"
        return {"result": result, "warning": warning}


def dataset(split):
    with (ROOT / f"data/{split}_manifest.csv").open(encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def batches(model, rows):
    for i in range(0, len(rows), 16):
        batch = rows[i:i+16]
        scores, features = model.encode([model.prepare(ROOT/r["path"]) for r in batch])
        yield from zip(batch, scores, features)


def fit():
    model = WebModel(training=True)
    train = dataset("train")
    rng = random.Random(42)
    centers, minimum = [], []
    for label in LABELS:
        rows = rng.sample([r for r in train if r["label"] == label], 300)
        features = torch.stack([x for _, _, x in batches(model, rows)])
        center = normalize(features.mean(0), dim=0)
        centers.append(center)
        minimum.append(torch.quantile(features @ center, .025))
        print(label, minimum[-1].item(), flush=True)
    model.guard = dict(centers=torch.stack(centers), minimum=torch.stack(minimum))
    torch.save(model.guard, GUARD)
    validation = dataset("validation")
    assert not {r["group"] for r in train} & {r["group"] for r in validation}
    report = {}
    for row, scores, feature in batches(model, validation):
        counts = report.setdefault(row["label"], dict(real=0, fake=0, review=0))
        counts[model.decide(scores, feature)] += 1
    print(report)
    (ROOT/"reports/web_validation.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    fit()
