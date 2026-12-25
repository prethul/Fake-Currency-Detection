import { useState } from "react";
import { Link } from "react-router-dom";
import { History as Clock, Download, Trash2, Eye } from "lucide-react";
import type { Scan } from "../types";
import { useText, warning } from "../locales";
import { amounts } from "../data";
import { Count } from "../components/animations";
import Chart from "../components/dashboard/Chart";
import Report, { Warning } from "../components/scanner/Report";
import Modal from "../components/common/Modal";
import { download } from "../utils/download";
function dateKey(time: number) {
  const d = new Date(time);
  return new Date(time - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export default function History({
  records,
  save,
}: {
  records: Scan[];
  save: (rows: Scan[], msg: string) => void;
}) {
  const t = useText(),
    [query, search] = useState(""),
    [amount, filter] = useState(""),
    [outcome, choose] = useState(""),
    [date, pick] = useState("");
  const [detail, view] = useState<Scan>(),
    [clear, confirm] = useState(false);
  const labels = {
    genuine: t("Real Currency", "আসল টাকা"),
    counterfeit: t("Fake Currency", "জাল টাকা"),
  };
  const rows = records.filter(
    (r) =>
      (!date || dateKey(r.date) === date) &&
      (!amount || +amount === r.amount) &&
      (!outcome || outcome === r.result) &&
      [r.id, r.amount, r.result, labels[r.result]]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const genuine = rows.filter((r) => r.result === "genuine").length;
  const stats = [
    rows.length,
    genuine,
    rows.length - genuine,
    +(
      rows.reduce((sum, r) => sum + r.confidence, 0) / (rows.length || 1)
    ).toFixed(1),
  ];
  function csv() {
    download(
      "takasense-demo.csv",
      [
        "ID,Date,BDT,Demo result,Demo confidence (%),Notice",
        ...rows.map((r) =>
          [
            r.id,
            new Date(r.date).toISOString(),
            r.amount,
            labels[r.result],
            r.confidence,
            warning,
          ].join(","),
        ),
      ].join("\r\n"),
    );
  }
  return (
    <section className="page">
      <h2>{t("Demo scan history", "ডেমো স্ক্যান ইতিহাস")}</h2>
      <p>
        {t(
          "Model predictions are private and excluded from demo history.",
          "মডেলের অনুমান গোপন থাকে এবং ডেমো ইতিহাসে রাখা হয় না।",
        )}
      </p>
      {records.length === 0 ? (
        <div className="empty panel mt-8">
          <Clock size={56} />
          <h3>{t("No demo scans yet", "এখনো কোনো ডেমো স্ক্যান নেই")}</h3>
          <p>
            {t(
              "This browser saves demo details only. Your images are never saved here.",
              "এই ব্রাউজারে শুধু ডেমো তথ্য সংরক্ষিত হয়। ছবি রাখা হয় না।",
            )}
          </p>
          <Link className="btn primary" to="/detector?demo=1">
            {t("Try Live Demo", "ডেমো দেখুন")}
          </Link>
        </div>
      ) : (
        <>
          <Warning />
          <div className="filters">
            <input
              aria-label={t("Search", "খুঁজুন")}
              placeholder={t("Search ID or value", "আইডি বা মূল্য খুঁজুন")}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label={t("Denomination", "মূল্য")}
              value={amount}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">{t("All denominations", "সব মূল্য")}</option>
              {amounts.map((n) => (
                <option key={n} value={n}>
                  ৳{n}
                </option>
              ))}
            </select>
            <select
              aria-label={t("Result", "ফলাফল")}
              value={outcome}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">{t("All results", "সব ফলাফল")}</option>
              <option value="genuine">{labels.genuine}</option>
              <option value="counterfeit">{labels.counterfeit}</option>
            </select>
            <input
              type="date"
              aria-label={t("Scan date", "স্ক্যানের তারিখ")}
              value={date}
              onChange={(e) => pick(e.target.value)}
            />
            <button
              onClick={() => {
                pick("");
                search("");
                filter("");
                choose("");
              }}
            >
              {t("Reset", "রিসেট")}
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              t("Total demo scans", "মোট ডেমো স্ক্যান"),
              labels.genuine,
              labels.counterfeit,
              t("Avg. demo confidence", "গড় ডেমো আস্থা"),
            ].map((title, i) => (
              <div className="panel" key={i}>
                <small>{title}</small>
                <h3 className={["", "positive", "negative", ""][i]}>
                  <Count value={stats[i]} />
                  {i === 3 ? "%" : ""}
                </h3>
              </div>
            ))}
          </div>
          <div className="panel mt-5">
            {rows.length ? (
              <Chart rows={rows} />
            ) : (
              <p>{t("No matching scans", "কোনো মিল নেই")}</p>
            )}
            <div className="row flex-wrap">
              <button className="btn" disabled={!rows.length} onClick={csv}>
                <Download />
                {t("Export CSV", "CSV ডাউনলোড")}
              </button>
              <button className="negative" onClick={() => confirm(true)}>
                {t("Clear history", "ইতিহাস মুছুন")}
              </button>
            </div>
            {rows.map((r) => (
              <div key={r.id} className="record">
                <div>
                  #{r.id}
                  <small className="block">
                    {new Date(r.date).toLocaleString(t("en-GB", "bn-BD"))}
                  </small>
                </div>
                <span>৳{r.amount}</span>
                <strong
                  className={r.result === "genuine" ? "positive" : "negative"}
                >
                  {labels[r.result]} · {r.confidence}%
                </strong>
                <div className="flex">
                  <button
                    aria-label={t("Details", "বিস্তারিত")}
                    onClick={() => view(r)}
                  >
                    <Eye />
                  </button>
                  <button
                    aria-label={t("Delete", "মুছুন")}
                    onClick={() =>
                      save(
                        records.filter((v) => v.id !== r.id),
                        t("Record deleted", "তথ্য মুছে ফেলা হয়েছে"),
                      )
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            ))}
          </div>
          {detail && (
            <Modal title={"#" + detail.id} close={() => view(undefined)}>
              <Report scan={detail} />
            </Modal>
          )}
          {clear && (
            <Modal
              title={t("Delete all demo history?", "সব ডেমো মুছবেন?")}
              close={() => confirm(false)}
            >
              <div className="row">
                <button className="btn" onClick={() => confirm(false)}>
                  {t("Cancel", "বাতিল")}
                </button>
                <button
                  className="negative"
                  onClick={() => {
                    save([], t("History cleared", "ইতিহাস মুছে ফেলা হয়েছে"));
                    confirm(false);
                  }}
                >
                  {t("Delete all", "সব মুছুন")}
                </button>
              </div>
            </Modal>
          )}
        </>
      )}
    </section>
  );
}
