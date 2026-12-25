import { Download } from "lucide-react";
import { Ring } from "../animations";
import type { Scan } from "../../types";
import { warning, useText } from "../../locales";
import { download } from "../../utils/download";
export function Warning() {
  const t = useText();
  return (
    <div className="warning">
      {t("", "ডেমো ফলাফল — এআই মডেল যুক্ত নেই। ")}
      {warning}
    </div>
  );
}
export default function Report({ scan }: { scan: Scan }) {
  const t = useText(),
    good = scan.result === "genuine";
  const title = good
    ? t("Real Currency", "আসল টাকা")
    : t("Fake Currency", "জাল টাকা");
  const labels = [
    t("Print texture", "ছাপার বুনন"),
    t("Pattern alignment", "নকশার বিন্যাস"),
    t("Edge detail", "প্রান্তের সূক্ষ্মতা"),
  ];
  const detail =
    "৳" +
    scan.amount +
    " · " +
    scan.ms / 1000 +
    t("s simulated", " সেকেন্ড ডেমো");
  function report() {
    download(
      "demo-" + scan.id + ".txt",
      [
        "TakaSense AI · " + scan.id,
        warning,
        new Date(scan.date).toLocaleString(),
        title,
        detail,
        scan.confidence + "% " + t("demo confidence", "ডেমো আস্থা"),
        ...labels.map((l, i) => l + " — " + scan.features[i] + "%"),
      ].join("\n"),
    );
  }
  return (
    <div className={good ? "positive" : "negative"}>
      <Warning />
      <div className="row my-5">
        <Ring value={scan.confidence} />
        <div>
          <h3>{title}</h3>
          <small>
            {t("Demo confidence", "ডেমো আস্থা")} · {detail}
          </small>
        </div>
      </div>
      <h4>{t("Simulated feature matches", "ডেমো বৈশিষ্ট্যের মিল")}</h4>
      {labels.map((l, i) => (
        <div className="mt-3" key={i}>
          <small className="flex justify-between">
            {l}
            <b>{scan.features[i]}%</b>
          </small>
          <div className="track">
            <i style={{ width: scan.features[i] + "%" }} />
          </div>
        </div>
      ))}
      <button className="btn w-full mt-6" onClick={report}>
        <Download />
        {t("Download Demo Report", "ডেমো রিপোর্ট ডাউনলোড")}
      </button>
    </div>
  );
}
