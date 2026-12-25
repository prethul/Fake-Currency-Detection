import { useText } from "../../locales";
import type { Prediction } from "../../services/localDetection";
import { Download } from "lucide-react";
import { download } from "../../utils/download";
export default function PredictionReport({ value }: { value: Prediction }) {
  const t = useText();
  const title =
    value === "real"
      ? t("Real Currency", "আসল টাকা")
      : value === "fake"
        ? t("Fake Currency", "জাল টাকা")
        : t("Manual review needed", "নিজে যাচাই করুন");
  const message =
    value === "review"
      ? t(
          "No reliable verdict. The photo may be too small, too wide, or produce inconsistent results. Retake a square close-up in even light.",
          "নির্ভরযোগ্য সিদ্ধান্ত পাওয়া যায়নি। ছবি ছোট, বেশি লম্বা বা বিভিন্ন দিকে ফল ভিন্ন হতে পারে। সমান আলোতে নোটের অংশের বর্গাকার ছবি তুলুন।",
        )
      : t(
          "Experimental image prediction only. A photo cannot verify authenticity. Check the physical note before accepting it.",
          "এটি ছবিভিত্তিক গবেষণামূলক অনুমান। শুধু ছবি দিয়ে সত্যতা নিশ্চিত করা যায় না। গ্রহণের আগে নোটটি সরাসরি যাচাই করুন।",
        );
  return (
    <div className="empty">
      <small>EfficientNet-B0 · {t("Model prediction", "মডেলের অনুমান")}</small>
      <h3
        className={
          value === "real"
            ? "positive"
            : value === "fake"
              ? "negative"
              : "text-amber-500"
        }
      >
        {title}
      </h3>
      <p>{message}</p>
      <button
        className="btn"
        onClick={() =>
          download(
            "prediction.txt",
            [
              "TakaSense AI · EfficientNet-B0",
              new Date().toISOString(),
              title,
              message,
            ].join("\n"),
          )
        }
      >
        <Download />
        {t("Download report", "রিপোর্ট ডাউনলোড")}
      </button>
    </div>
  );
}
