import { useText } from "../../locales";
import type { Prediction } from "../../services/localDetection";
import { Download } from "lucide-react";
import { download } from "../../utils/download";

export default function PredictionReport({ value }: { value: Prediction }) {
  const t = useText();
  const conflict = value.some((x) => x.result !== value[0].result);
  const warnings = {
    framing: t(
      "Uncertain. Retake a square close-up at least 224 × 224 pixels.",
      "অনুমান অনিশ্চিত। অন্তত ২২৪ × ২২৪ পিক্সেলের বর্গাকার ক্লোজ-আপ দিন।",
    ),
    unsupported: t(
      "Uncertain. The model did not recognize a Bangladeshi note.",
      "অনুমান অনিশ্চিত। মডেল ছবিটিকে বাংলাদেশি নোট হিসেবে শনাক্ত করতে পারেনি।",
    ),
    uncertain: t(
      "Uncertain. The prediction failed additional checks. Retake an upright photo in even light.",
      "অনুমান অনিশ্চিত। বাড়তি যাচাইয়ে ফল নিশ্চিত হয়নি। সমান আলোতে সোজা করে আবার ছবি তুলুন।",
    ),
  };
  const rows = value.map(({ side, result, warning }) => {
    const prefix =
      value.length === 1
        ? ""
        : side === "front"
          ? t("Front · ", "সামনে · ")
          : t("Back · ", "পেছনে · ");
    const title =
      prefix + (result === "real" ? t("Real", "আসল") : t("Fake", "জাল"));
    return { side, title, result, note: warning ? warnings[warning] : "" };
  });
  const message = conflict
    ? t(
        "The two sides disagree. Do not rely on either prediction.",
        "দুই পাশের ফল ভিন্ন। কোনো অনুমানের ওপর নির্ভর করবেন না।",
      )
    : t(
        "A photo cannot confirm authenticity. Check the physical note.",
        "শুধু ছবি দিয়ে সত্যতা নিশ্চিত করা যায় না। নোটটি সরাসরি যাচাই করুন।",
      );
  return (
    <div className="empty">
      <small>EfficientNet-B0 · {t("Model prediction", "মডেলের অনুমান")}</small>
      {rows.map(({ side, title, result, note }) => (
        <div key={side}>
          <h3
            className={
              note || conflict
                ? "text-amber-500"
                : result === "real"
                  ? "positive"
                  : "negative"
            }
          >
            {title}
          </h3>
          {note && <p>{note}</p>}
        </div>
      ))}
      <p>{message}</p>
      <button
        className="btn"
        onClick={() =>
          download(
            "prediction.txt",
            [
              "TakaSense AI · EfficientNet-B0",
              new Date().toISOString(),
              ...rows.flatMap((r) => [r.title, r.note]),
              message,
            ]
              .filter(Boolean)
              .join("\n"),
          )
        }
      >
        <Download />
        {t("Download report", "রিপোর্ট ডাউনলোড")}
      </button>
    </div>
  );
}
