import hashlib
import io
import os
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import pandas as pd
from PIL import Image, ImageOps

def discover():
    base = Path(os.getenv("CURRENCY_ROOT", ".")).resolve()
    for root in [base, *base.parents]:
        dirs = {p.name.lower().replace(" ", ""): p for p in root.iterdir() if p.is_dir()}
        if {"archive(4)", "jaaltaka", "dataset"} <= dirs.keys():
            return root, [dirs[k] for k in ("archive(4)", "dataset", "jaaltaka")]
    raise FileNotFoundError("Set CURRENCY_ROOT to the project directory")

ROOT, FOLDERS = discover()
DATA, REPORTS, MODELS = [ROOT / x for x in ("data", "reports", "models")]
for folder in (DATA, REPORTS, MODELS):
    folder.mkdir(exist_ok=True)
SIZE = 224
CACHE = DATA / "rgb.npy"
DCT = np.cos(np.pi / 32 * np.arange(8)[:, None] * (np.arange(32) + .5))

def phash(im):
    gray = np.asarray(im.convert('L').resize((32, 32), Image.Resampling.LANCZOS))
    coeff = DCT @ gray @ DCT.T
    return np.packbits(coeff > np.median(coeff)).tobytes().hex()

def rgb(im):
    im = ImageOps.exif_transpose(im)
    if 'A' in im.getbands() or 'transparency' in im.info:
        bg = Image.new("RGB", im.size, (128,)*3)
        rgba = im.convert("RGBA")
        bg.paste(rgba, mask=rgba.getchannel("A"))
        return bg
    return im.convert("RGB")

def prepare(im):
    return ImageOps.pad(rgb(im), (SIZE, SIZE), method=Image.Resampling.BILINEAR, color=(128,)*3)

def decode(im):
    im.draft('RGB', (SIZE, SIZE))
    im.load()
    return prepare(im)

def scan():
    paths = sorted(p for folder in FOLDERS for p in folder.rglob('*')
                   if p.is_file() and p.suffix.lower() in {'.jpg','.jpeg','.png','.bmp','.webp'})
    cache = np.lib.format.open_memmap(CACHE, mode='w+', dtype='uint8', shape=(len(paths),SIZE,SIZE,3))
    def inspect(item):
        idx, path = item
        row = dict(idx=idx, path=path.relative_to(ROOT).as_posix(), error='')
        try:
            raw = path.read_bytes()
            row['sha256'] = hashlib.sha256(raw).hexdigest()
            with Image.open(io.BytesIO(raw)) as im:
                row.update(width=im.width, height=im.height, format=im.format, mode=im.mode)
                if im.format not in ('JPEG','PNG','WEBP','BMP'):
                    raise ValueError('Unsupported format')
                preview = decode(im)
                row['phash'] = phash(ImageOps.exif_transpose(im))
        except (OSError, ValueError, Image.DecompressionBombError, SyntaxError) as exc:
            row['error'] = str(exc)
        else:
            cache[idx] = np.asarray(preview)
        return row
    rows = []
    with ThreadPoolExecutor(5) as pool:
        for row in pool.map(inspect, enumerate(paths)):
            rows.append(row)
            if len(rows)%500 == 0:
                print(len(rows), flush=True)
    cache.flush()
    pd.DataFrame(rows).to_csv(DATA/'scan.csv', index=False)
    print(len(rows), 'scanned')

if __name__ == '__main__':
    scan()
