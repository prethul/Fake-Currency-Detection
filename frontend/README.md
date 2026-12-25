# TakaSense AI

A browser-only thesis demo for Uttara University. No backend, database, authentication or trained model runs here. The Python project in the parent folder is separate.

## Local development

Use Node 22.12+ or Node 24 with npm. From this frontend directory run

```sh
npm install
npm run dev -- --host 127.0.0.1
```

Open http://127.0.0.1:5173. Choose Try Live Demo, select an outcome and click Analyze Currency. Either side is sufficient. All sessions simulate a ৳500 example for five seconds, regardless of the image. Confidence and feature values illustrate the UI only. Rotate and zoom change the preview. No verdict can be inferred.

Camera access needs browser permission and localhost or HTTPS. For testing on a phone, use an HTTPS preview. Switching appears when the browser exposes multiple cameras. Images stay in memory. Only demo metadata persists in localStorage. Clear history deletes the records for this origin.

## Build and deploy

```sh
npm run build
npm run preview
```

In Vercel, select **frontend** as the root directory, Vite as the framework, **npm run build** as the build command and **dist** as the output. The included rewrite supports direct route loads. No environment variables or secrets are required.

For the optional desktop smoke test, install Chrome and run `node smoke.mjs` with the development server running. The test uses an isolated browser context and a synthetic camera.

## Integration boundary

The Detector uses src/services/mockDetectionService.ts through the typed DetectionService interface. A future FastAPI adapter can send front and back image blobs as multipart form data to POST /api/predict. Omit the simulated outcome and separate any validated prediction types and records from demo data. No request is made today.

Research team — Dipto Howlader Prethul, Abdullah Bin Shawon and Sumaiya Akter, Department of Computer Science and Engineering, Uttara University.
