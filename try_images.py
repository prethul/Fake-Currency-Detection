"""Local photo picker independent of VS Code and Jupyter."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import tkinter as tk
from tkinter import filedialog, ttk

from PIL import Image, ImageOps, ImageTk


def load():
    from predict import CHECKPOINT, load_model
    return load_model(CHECKPOINT)


def check(path, model):
    from predict import classify_image
    result = classify_image(path, *model)
    with Image.open(path) as image:
        image.thumbnail((520, 270))
        preview = ImageOps.exif_transpose(image).convert("RGB")
    return result, preview


class PhotoPicker:
    def __init__(self, root):
        self.root = root
        self.worker = ThreadPoolExecutor(max_workers=1)
        self.model = self.worker.submit(load)
        self.photos = {}
        root.title("Banknote image classifier")
        root.minsize(650, 560)
        frame = ttk.Frame(root, padding=20)
        frame.pack(fill="both", expand=True)
        ttk.Label(frame, text="Check banknote photos", font=("Segoe UI", 17, "bold")).pack(anchor="w")
        self.button = ttk.Button(frame, text="Choose images...", command=self.choose)
        self.button.pack(anchor="w", pady=10)
        self.status = ttk.Label(frame, text="Loading model... You can choose photos now.")
        self.status.pack(anchor="w")
        self.table = ttk.Treeview(frame, columns=("country", "label", "score"), height=5, selectmode="browse")
        for key, title, width in zip(("#0", "country", "label", "score"),
                                     ("File", "Country", "Prediction", "Score"), (220, 110, 170, 90)):
            self.table.heading(key, text=title, anchor="w")
            self.table.column(key, width=width)
        self.table.pack(fill="x", pady=10)
        self.table.bind("<<TreeviewSelect>>", self.preview)
        self.image = ttk.Label(frame, text="Select a result to see the photo.")
        self.image.pack(expand=True)
        ttk.Label(frame, text="A Real prediction cannot verify authenticity. All three Indian test fakes were missed.",
                  foreground="#994020").pack(anchor="w", pady=8)
        self.ready()

    def ready(self):
        if not self.model.done():
            self.root.after(80, self.ready)
        elif self.model.exception():
            self.status.config(text=str(self.model.exception()), wraplength=570)
            self.button.config(state="disabled")
        elif not self.table.get_children():
            self.status.config(text="Ready. Choose one or more photos.")

    def choose(self):
        paths = filedialog.askopenfilenames(filetypes=[("Photos", "*.jpg *.jpeg *.png *.webp *.bmp")])
        if paths:
            self.start(paths)

    def start(self, paths):
        self.table.delete(*self.table.get_children())
        self.photos.clear()
        self.image.config(image="", text="")
        self.button.config(state="disabled")
        jobs = []
        for path in paths:
            row = self.table.insert("", "end", text=Path(path).name, values=("", "Waiting", ""))
            jobs.append((row, self.worker.submit(lambda p=path: check(p, self.model.result()))))
        self.poll(jobs, 0)

    def poll(self, jobs, index):
        if index == len(jobs):
            self.status.config(text="Finished. Select a row to view the photo or error.")
            self.button.config(state="normal")
            return
        row, job = jobs[index]
        if not job.done():
            message = f"Checking {index+1} of {len(jobs)}..." if self.model.done() else "Loading model..."
            self.status.config(text=message)
            self.root.after(60, self.poll, jobs, index)
            return
        try:
            result, self.photos[row] = job.result()
            label = result["authenticity"] + (" (low confidence)" if result["low_confidence"] else "")
            self.table.item(row, values=(result["country"], label, f"{result['confidence']:.2%}"))
        except Exception as exc:
            self.photos[row] = str(exc)
            self.table.item(row, values=("", "Error", ""))
        if index == 0:
            self.table.selection_set(row)
        self.root.after(1, self.poll, jobs, index+1)

    def preview(self, event):
        photo = self.photos.get(self.table.focus() if not self.table.selection() else self.table.selection()[0])
        if isinstance(photo, Image.Image):
            self.current = ImageTk.PhotoImage(photo)
            self.image.config(image=self.current, text="")
        else:
            self.image.config(image="", text=photo or "", wraplength=560)


if __name__ == "__main__":
    window = tk.Tk()
    app = PhotoPicker(window)
    window.mainloop()
    app.worker.shutdown(wait=False, cancel_futures=True)
