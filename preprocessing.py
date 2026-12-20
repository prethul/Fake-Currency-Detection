"""Shared by data inspection, training and standalone inference."""
from PIL import Image, ImageOps

SIZE = 224
MEAN, STD = [.485,.456,.406], [.229,.224,.225]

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

