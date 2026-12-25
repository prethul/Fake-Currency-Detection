import PredictionReport from "../components/scanner/PredictionReport";
import { predict, type Prediction } from "../services/localDetection";
import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ImageUp,
  Camera,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Trash2,
  ScanLine,
  RefreshCcw,
  Scan,
  Image as Photo,
} from "lucide-react";
import { motion } from "framer-motion";
import { useText } from "../locales";
import type { Outcome, Scan as Result } from "../types";
import { mockDetection } from "../services/mockDetectionService";
import CameraDialog from "../components/scanner/Camera";
import Report from "../components/scanner/Report";
import { usePreview } from "../hooks/usePreview";
import artwork from "../assets/note.svg?raw";
const sample = new Blob([artwork], { type: "image/svg+xml" });
type Side = "front" | "back";
export default function Detector({
  onResult,
}: {
  onResult: (r: Result) => void;
}) {
  const t = useText(),
    [params] = useSearchParams(),
    file = useRef<HTMLInputElement>(null),
    output = useRef<HTMLDivElement>(null);
  const [side, change] = useState<Side>("front"),
    [images, set] = useState<Partial<Record<Side, Blob>>>(
      params.has("demo") ? { front: sample } : {},
    );
  const [camera, open] = useState(false),
    [error, fail] = useState(""),
    [zoom, resize] = useState(1),
    [angle, rotate] = useState(0);
  const [progress, update] = useState(-1),
    [result, show] = useState<Result>(),
    [outcome, pick] = useState<Outcome>("genuine");
  const [prediction, display] = useState<Prediction>();
  const demo = Object.values(images).includes(sample);
  const controller = useRef<AbortController | null>(null),
    busy = progress >= 0,
    preview = usePreview(images[side]);
  const [drag, over] = useState(false);
  useEffect(() => () => controller.current?.abort(), []);
  function reset() {
    display(undefined);
    show(undefined);
    fail("");
    resize(1);
    rotate(0);
  }
  function select(blob?: Blob) {
    open(false);
    reset();
    set(
      blob === sample || demo ? { [side]: blob } : { ...images, [side]: blob },
    );
  }
  async function upload(blob?: File) {
    if (!blob || busy) return;
    reset();
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(blob.type) ||
      blob.size > 10 * 1024 * 1024
    ) {
      fail(
        t(
          "Choose a JPG, PNG or WebP up to 10 MB.",
          "১০ এমবি পর্যন্ত JPG, PNG বা WebP দিন।",
        ),
      );
      return;
    }
    const image = new Image(),
      url = URL.createObjectURL(blob);
    try {
      image.src = url;
      await image.decode();
      select(blob);
    } catch {
      fail(t("Cannot read this image.", "ছবিটি পড়া যাচ্ছে না।"));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function run() {
    const abort = new AbortController();
    controller.current = abort;
    display(undefined);
    fail("");
    update(0);
    show(undefined);
    if (innerWidth < 900) output.current?.scrollIntoView({ block: "start" });
    try {
      if (!demo) {
        display(
          await predict(
            Object.values(images).filter((b): b is Blob => !!b),
            abort.signal,
          ),
        );
        return;
      }
      const r = await mockDetection.analyze(
        { ...images, outcome },
        update,
        abort.signal,
      );
      show(r);
      onResult(r);
    } catch {
      if (!abort.signal.aborted)
        fail(
          t(
            "No prediction. Check the local model server and upload a valid photo.",
            "ফল পাওয়া যায়নি। লোকাল মডেল সার্ভার ও ছবি পরীক্ষা করুন।",
          ),
        );
    } finally {
      update(-1);
    }
  }
  const stages = [
    t("Preparing image", "ছবি প্রস্তুত হচ্ছে"),
    t("Image preprocessing", "ছবি প্রক্রিয়াকরণ"),
    t("Extracting visual features", "বৈশিষ্ট্য নির্ণয়"),
    t("Running simulated CNN analysis", "ডেমো সিএনএন বিশ্লেষণ"),
    t("Generating demo report", "ডেমো রিপোর্ট তৈরি হচ্ছে"),
  ];
  return (
    <section className="page">
      <div className="eyebrow">
        {demo
          ? t("Sample demo", "নমুনা ডেমো")
          : t("Local CNN · Bangladesh", "লোকাল সিএনএন · বাংলাদেশ")}
      </div>
      <h2>{t("Currency detector", "মুদ্রা শনাক্তকরণ")}</h2>
      <p>
        {demo
          ? t(
              "Sample illustration only. Upload your own photo to switch to model prediction.",
              "এটি নমুনা ডেমো। মডেল চালাতে নিজের ছবি দিন।",
            )
          : t(
              "Use a nearly square close-up of a Bangladeshi note, at least 224 × 224 pixels. The model checks four rotations. Full-note photos and other currencies are unsupported.",
              "বাংলাদেশি নোটের একটি অংশের প্রায় বর্গাকার ছবি দিন (অন্তত ২২৪ × ২২৪ পিক্সেল)। মডেল চার দিক থেকে যাচাই করে। সম্পূর্ণ নোট বা অন্য দেশের মুদ্রার ছবি সমর্থিত নয়।",
            )}
      </p>
      <div className="workspace">
        <fieldset className="panel min-w-0" disabled={busy}>
          <h3>{t("Image input", "নোটের ছবি")}</h3>
          <div className="switch">
            {(["front", "back"] as const).map((s) => (
              <button
                key={s}
                aria-pressed={side === s}
                onClick={() => {
                  change(s);
                  resize(1);
                  rotate(0);
                  fail("");
                }}
              >
                {s === "front" ? t("Front", "সামনে") : t("Back", "পেছনে")}
                {images[s] ? " ✓" : ""}
              </button>
            ))}
          </div>
          <input
            hidden
            type="file"
            ref={file}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <div
            className={"drop " + (drag ? "drag" : "")}
            onDragOver={(e) => {
              e.preventDefault();
              over(true);
            }}
            onDragLeave={() => over(false)}
            onDrop={(e) => {
              e.preventDefault();
              over(false);
              upload(e.dataTransfer.files[0]);
            }}
          >
            {preview ? (
              <img
                src={preview}
                alt={t("Preview", "পূর্বরূপ")}
                style={{
                  transform: "rotate(" + angle + "deg) scale(" + zoom + ")",
                }}
              />
            ) : (
              <>
                <ImageUp className="bob" size={42} />
                <h4>
                  {t("Drag and drop a banknote photo", "নোটের ছবি টেনে আনুন")}
                </h4>
                <small>JPG, JPEG, PNG, WEBP · ≤ 10 MB</small>
              </>
            )}
          </div>
          {preview && (
            <div className="row justify-center">
              {(
                [
                  [
                    ZoomOut,
                    t("Zoom out", "ছোট করুন"),
                    () => resize(Math.max(0.4, zoom - 0.2)),
                  ],
                  [
                    ZoomIn,
                    t("Zoom in", "বড় করুন"),
                    () => resize(Math.min(3, zoom + 0.2)),
                  ],
                  [RotateCw, t("Rotate", "ঘোরান"), () => rotate(angle + 90)],
                  [Trash2, t("Remove", "সরান"), () => select()],
                ] as const
              ).map(([Icon, label, click]) => (
                <button
                  key={label}
                  title={label}
                  aria-label={label}
                  onClick={click}
                >
                  <Icon />
                </button>
              ))}
            </div>
          )}
          {error && (
            <p role="alert" className="negative">
              {error}
            </p>
          )}
          <div className="row inputActions">
            <button className="btn" onClick={() => file.current?.click()}>
              <ImageUp />
              {preview ? t("Replace", "বদলান") : t("Upload Image", "ছবি দিন")}
            </button>
            <button className="btn" onClick={() => open(true)}>
              <Camera />
              {t("Open Camera", "ক্যামেরা খুলুন")}
            </button>
          </div>
          <button className="link mx-auto" onClick={() => select(sample)}>
            <Photo />
            {t("Try Sample Demo", "নমুনা ডেমো দেখুন")}
          </button>
          {demo && (
            <>
              <h4>{t("Preview demo outcome · ৳500", "ডেমো ফল বাছুন · ৳৫০০")}</h4>
              <div className="switch">
                {(["genuine", "counterfeit"] as const).map((o) => (
                  <button
                    key={o}
                    aria-pressed={outcome === o}
                    onClick={() => {
                      pick(o);
                      show(undefined);
                    }}
                  >
                    {o === "genuine"
                      ? t("Real Currency", "আসল টাকা")
                      : t("Fake Currency", "জাল টাকা")}
                  </button>
                ))}
              </div>
            </>
          )}{" "}
          <button
            className="primary w-full"
            disabled={!images.front && !images.back}
            onClick={run}
          >
            <ScanLine />
            {t("Analyze Currency", "মুদ্রা বিশ্লেষণ করুন")}
          </button>
        </fieldset>
        <div className="panel output" ref={output}>
          <h3>{t("Analysis results", "বিশ্লেষণের ফলাফল")}</h3>
          {result || prediction ? (
            <>
              {result ? (
                <Report scan={result} />
              ) : (
                prediction && <PredictionReport value={prediction} />
              )}
              <button
                className="primary w-full mt-3"
                onClick={() => {
                  set({});
                  reset();
                  change("front");
                  window.scrollTo(0, 0);
                }}
              >
                <RefreshCcw />
                {t("Scan Again", "আবার স্ক্যান")}
              </button>
            </>
          ) : (
            <div className="empty" role="status">
              <div className="scanner">
                <Scan size={104} strokeWidth={1} />
                <b>৳</b>
                <i />
              </div>
              {error ? (
                <p className="negative">{error}</p>
              ) : busy && !demo ? (
                <h3>
                  {t(
                    "Analyzing with EfficientNet-B0…",
                    "মডেল ছবি বিশ্লেষণ করছে…",
                  )}
                </h3>
              ) : busy ? (
                <>
                  <h3>{stages[Math.min(4, Math.floor(progress / 20))]}</h3>
                  <p>
                    {t("Simulation", "ডেমো")} · {progress}%
                  </p>
                  <div className="track w-full">
                    <motion.i animate={{ width: progress + "%" }} />
                  </div>
                </>
              ) : (
                <>
                  <h3>{t("Ready to scan", "স্ক্যানের জন্য প্রস্তুত")}</h3>
                  <p>
                    {t(
                      "Add a photo of either side, then select Analyze Currency.",
                      "যেকোনো এক পাশের ছবি দিয়ে মুদ্রা বিশ্লেষণ করুন।",
                    )}
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      {camera && <CameraDialog close={() => open(false)} select={select} />}
    </section>
  );
}
