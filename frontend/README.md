# TakaSense AI

The local detector sends uploaded or captured photos to the loopback Python process. The illustrated sample alone uses simulated labels. Only demo metadata enters history. Neither server nor UI saves uploaded photos.

## Run locally

On this Windows workstation double-click **Start TakaSense.cmd** in the project root. For manual startup, use the project Python environment described in the root README. The trained models/currency_detection_model.pth and models/web_guard.pt are required. Run **python web_api.py** from the project root. In a second terminal use Node 22.12+ or 24 and run these commands from frontend.

```sh
npm install
npm run dev -- --host 127.0.0.1 --strictPort
```

Open http://127.0.0.1:5173/detector. Camera access requires browser permission. Vite dev and preview proxy POST /api/predict to 127.0.0.1:8765. Each request contains one raw JPEG, PNG or WebP file (10 MiB, 25 MP maximum). Rotation and zoom are preview controls. Both sides must agree when supplied together. Model errors never substitute demo predictions.

## Evaluation

Run **python web_model.py** from the project root to refit the guard and regenerate reports/web_validation.json. Restart the API after changing weights or the guard. The existing fine-tuned EfficientNet-B0 stays frozen. The guard learns one normalized feature centroid per Bangladesh class from 300 train images each. It requires the nearest class to agree with the network, similarity above the training class's lower 2.5th percentile and the original validation-derived confidence threshold. Other classes go to manual review. This is a heuristic, not a guarantee against unfamiliar images.

The JaalTaka validation split contains related segment photos. This is development data previously used for checkpoint selection. The numbers do not estimate accuracy on independent physical notes, full-note photos, Indian notes or new camera conditions. Never use an image prediction alone to accept money.

## Checks

Run **npm run build** and **npm run preview**. With both local services running, Chrome installed and the original validation photos available, **node smoke.mjs** tests upload, model responses, simulated camera, sample demo and history. The static Vercel build alone cannot run PyTorch. Keep this development server on loopback.

Research team — Dipto Howlader Prethul, Abdullah Bin Shawon and Sumaiya Akter, Uttara University.
