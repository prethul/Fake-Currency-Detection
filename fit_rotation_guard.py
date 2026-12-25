"""Fit an orientation-invariant second check on training groups only."""
import random
import torch
from web_model import ROOT, LABELS, WebModel, dataset

def fit():
    train = dataset("train")
    rng = random.Random(91)
    model = WebModel(training=True)
    samples = []
    for target, label in enumerate(LABELS):
        rows = [r for r in train if r["label"] == label]
        rng.shuffle(rows)
        by_source = {r["source"]: r for r in rows}
        samples.extend((target, r) for r in rng.sample(list(by_source.values()), 160))
    embeddings = []
    for offset in range(0, len(samples), 4):
        x = [model.prepare(ROOT / r["path"]) for _, r in samples[offset:offset+4]]
        _, features = model.encode([img.rot90(k, (1, 2)) for img in x for k in range(4)])
        embeddings.append(features.reshape(len(x), 4, -1).mean(1))
    x = torch.cat(embeddings)
    y = torch.tensor([2*t - 1 for t, _ in samples], dtype=x.dtype)
    # Regularized least squares on the mean of four normalized embeddings.
    mu = x.mean(0)
    x = x - mu
    w = x.T @ torch.linalg.solve(x @ x.T + .1 * torch.eye(len(y)), y)
    torch.save({"mu": mu, "weight": w}, ROOT / "models/rotation_guard.pt")

if __name__ == "__main__":
    fit()
