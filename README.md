# Banknote image classification with PyTorch

Use **notebooks/currency_detection_pytorch.ipynb** to review the analysis, compare validation runs, inspect the final test report and try an image. No server or website is involved.

**Held-out result for this run.** Fine-tuned EfficientNet-B0 classified 1,221 of 1,224 images correctly (99.75%). It classified all six Indian images as real, including all three fakes. Indian fake recall was 0/3 and four-class macro F1 was 0.667. The overall false acceptance rate of 3/513 (0.58%) hides this failure. Do not use this model to accept Indian notes.

The 1,218 Bangladesh images come from 93 linked groups and contributed no errors on this split. Closely related views and source-specific capture conditions limit generalization. Only six Indian fake training examples were available. More independent counterfeits, matched capture conditions and a new external holdout are needed before assessing a revised model.

Run `python verify.py` to check the split, stored predictions, confusion matrix and standalone inference without another test pass.

## Windows and VS Code

Python 3.11 was selected from the installed interpreters. The isolated environment on F: uses CPU PyTorch. The existing system Python was left unchanged. Use the existing .venv when available. For a clean setup in PowerShell run the following from the workspace.

```powershell
Set-Location 'F:\fake currency detection'
New-Item -ItemType Directory -Force .tmp | Out-Null
$env:TEMP="$PWD\.tmp"
$env:TMP=$env:TEMP
$env:MPLCONFIGDIR="$PWD\.tmp\mpl"
$env:IPYTHONDIR="$PWD\.tmp\ipython"
$env:JUPYTER_RUNTIME_DIR="$PWD\.tmp"
$env:TORCH_HOME="$PWD\.torch"
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --no-cache-dir -r requirements-lock.txt
python -m pip check
python -m ipykernel install --sys-prefix --name currency --display-name "Currency (Python 3.11)"
code .\notebooks\currency_detection_pytorch.ipynb
```

Choose **Select Kernel → Python Environments → .venv\Scripts\python.exe** in VS Code and use **Run All**. If PowerShell blocks activation, use .\.venv\Scripts\python.exe in place of python. The lock file captures the tested environment. requirements.txt lists direct dependencies for a compatible alternative environment. Leave room on F: for Python, the pretrained weights, and about 1.8 GB of memory-mapped arrays. The system drive ran out of temporary space during setup, so the commands above use F:.

For headless execution in the activated environment use

```powershell
python -m nbconvert --to notebook --execute --inplace --ExecutePreprocessor.timeout=-1 notebooks/currency_detection_pytorch.ipynb
```

## Use the saved network

For a local file picker, run only the **Try your own images** cell near the top of the notebook with the project kernel. Click **Upload images** and select one or more JPG, PNG or WebP files. Predictions run automatically without training. Clear the output before sharing the notebook if the photos are private.

```powershell
python predict.py "Dataset\500_dataset\500_s1.jpg"
```

This example demonstrates inference on an existing source image. It is not an independent assessment. In the notebook set IMAGE_PATH in section 5 to any supported image. The standalone function predict.classify accepts a path and an optional checkpoint. It only requires predict.py, preprocessing.py, model_architecture.py, the .pth file, PyTorch, Torchvision and Pillow. It does not access the datasets or download pretrained weights. Use trusted checkpoints. The pickle is optional metadata and need never be loaded.

## Reproduce the experiment

The notebook uses review mode once models/evaluation_report.json exists. This avoids training again or reusing test data for selection. The initial run invokes the same modules as the commands below. Run these only for a fresh experiment with empty output folders. Archive existing data, reports and models outputs together before starting a separate experiment. Reusing this holdout after seeing test results cannot provide another independent assessment.

```powershell
python scan.py
python audit.py
python plots.py
python training.py
python evaluation.py
```

The final command ranks checkpoints on validation data, exports models/currency_detection_model.pth automatically, verifies reload and runs the held-out test once. The notebook and CLI are alternative ways to execute the same work. If you removed `data/rgb.npy`, run `python scan.py` before running the audit, plotting, training or evaluation scripts individually. Notebook review and standalone inference work without this cache.

The training script caches the official EfficientNet-B0 weights under .torch/hub/checkpoints and requires network access on first use if weights are missing.

### Audit and labels

- The project root can be set via CURRENCY_ROOT. The scanner accepts archive (4) or archive(4), Dataset and JaalTaka case-insensitively. Files are never moved. Paths are relative to the root.
- The [JaalTaka publication](https://pmc.ncbi.nlm.nih.gov/articles/PMC12774690/) describes six segment views per note. The local folders contain 802 real and 588 fake note IDs. Closely matched sets mean these IDs cannot all be assumed independent.
- The owner confirmed 19 Indian references as genuine and 12 corresponding examples as fake. Matching serials and framing support grouping derivatives with their originals. These apparent edits do not establish performance on physical counterfeits. See reports/indian_review.jpg. The feature crops have no verified authenticity and are excluded.
- SHA-256 detects identical bytes. Perceptual DCT hashes within four bits are review candidates. As common note layouts collide, the link rule also requires normalized grayscale correlation above 0.95 or a shared source. Six-view comparisons above 0.94 link repeated Bangladesh folders even when individual hashes differ. Both sides of conflicting Bangladesh components are quarantined. No uncertain file is deleted. See data/near_review.csv, note_matches.csv, and ambiguous_images.csv. To inspect linked groups in the notebook, use `df[df.group.duplicated(keep=False)]` after loading `dataset_manifest.csv`.
- The 8,601 JPEGs include 138 redundant byte copies. Of 385 review rows, 199 are feature crops and 186 belong to conflicting groups. These counts overlap the byte copies. All files decoded. The 8,185 eligible images contain 4,740 Bangladesh real, 3,414 Bangladesh fake, 19 India real and 12 India fake examples.
- The seeded split minimizes relative class-count errors across groups. It reserves distinct fake-bearing sources from both Indian denominations for validation and testing. The resulting training, validation and test sizes are 5,731, 1,230 and 1,224. The Indian fake split is 6/3/3 to preserve denomination coverage. Only two independent fake-bearing Indian sources appear in each holdout. One image changes Indian fake recall by 33 percentage points. Collect more independent notes and use grouped cross-validation for more stable development estimates.

### Training and interpretation

Edit training.CFG for optimization, audit.LABELS and SOURCES for verified provenance, and preprocessing.py for the shared image transform. Regenerate caches after any source or preprocessing change. The feature cache assumes EfficientNet-B0 with a 224-pixel input. The description in model_config.json and the shared decode function capture JPEG draft decoding, EXIF orientation, RGB conversion, neutral padding, scaling and ImageNet normalization.

The small CNN sees newly augmented examples on each draw. Transfer learning uses a fixed seeded augmented training pass through frozen blocks to control CPU cost. The last projection block and classifier are fine-tuned. The validation pass is deterministic. For both architectures a tempered inverse-frequency sampler balances training without additional loss weights. This cannot compensate for missing independent Indian observations. The plateau scheduler, gradient clipping and early stopping limit optimization. Rankings use validation macro F1, fake recall, accuracy and loss in that order. The confidence warning uses the fifth percentile of correct validation scores. Softmax is uncalibrated.

See reports/training_history.csv, comparison.csv, classification_report.txt, test_predictions.csv, reload_check.json and models/evaluation_report.json. Country and authenticity use the winning four-way label. False acceptance is the fraction of fake images classified as real. Multiple views share physical sources, so the image metrics are correlated. Bangladesh close-ups and Indian whole-note framing create a country shortcut. Test new cameras, matched framing and independently sourced counterfeits before relying on these predictions. This experiment cannot authenticate money physically or legally.
