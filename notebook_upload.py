"""Local image picker for the banknote notebook."""
from io import BytesIO

import ipywidgets as widgets
from IPython.display import display
from PIL import Image, ImageOps

from model_architecture import load_model
from predict import CHECKPOINT, classify_image


def upload_panel():
    if not CHECKPOINT.is_file():
        return widgets.Label("Train and export the model first, then rerun this cell.")

    picker = widgets.FileUpload(
        accept=".jpg,.jpeg,.png,.webp", multiple=True, description="Upload images"
    )
    results = widgets.Output()
    loaded = None

    def show_predictions(change):
        nonlocal loaded
        files = change["new"]
        if not files:
            return
        picker.disabled = True
        results.clear_output(wait=True)
        try:
            with results:
                if loaded is None:
                    loaded = load_model(CHECKPOINT)
                for file in files:
                    print(file["name"])
                    try:
                        with BytesIO(file["content"]) as stream:
                            with Image.open(stream) as image:
                                image.thumbnail((460, 240))
                                preview = ImageOps.exif_transpose(image).convert("RGB")
                            stream.seek(0)
                            result = classify_image(stream, *loaded)
                    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
                        print("Cannot read this image. Try a valid JPG, PNG or WebP.\n")
                        continue
                    display(preview)
                    print(f"{result['country']} · {result['authenticity']} · model score {result['confidence']:.2%}")
                    if result["low_confidence"]:
                        print("Low confidence. Review manually.")
                    if result["country"] == "India":
                        print("Unreliable for Indian notes. All three test fakes were missed.")
                    print()
        finally:
            picker.value = ()
            picker.disabled = False

    picker.observe(show_predictions, names="value")
    return widgets.VBox([picker, results])
