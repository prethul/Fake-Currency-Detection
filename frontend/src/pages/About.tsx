import { useText } from "../locales";
import { Architecture } from "./Home";
export default function About() {
  const t = useText();
  return (
    <section className="page about">
      <div className="eyebrow">{t("Thesis research", "থিসিস গবেষণা")}</div>
      <h2>
        {t(
          "An Automated Fake Currency Detection System Using Deep Learning and Convolutional Neural Networks.",
          "ডিপ লার্নিং এবং কনভলিউশনাল নিউরাল নেটওয়ার্ক ব্যবহার করে জাল মুদ্রা শনাক্তকরণের স্বয়ংক্রিয় ব্যবস্থা।",
        )}
      </h2>
      <p>
        {t(
          "TakaSense AI explores whether photographs of Bangladeshi banknotes can help distinguish genuine notes from counterfeits. Uploaded photos use a locally trained EfficientNet-B0 classifier. The illustrated sample uses simulated results.",
          "বাংলাদেশি নোটের ছবি থেকে আসল ও জাল নোট আলাদা করা যায় কি না তা নিয়ে এই গবেষণা। আপলোড করা ছবি স্থানীয় EfficientNet-B0 মডেল দিয়ে বিশ্লেষণ করা হয়। নমুনা চিত্রের ফলাফল সিমুলেটেড।",
        )}
      </p>
      <div className="grid md:grid-cols-2 gap-5 my-8">
        {[
          [
            t("Research objectives", "গবেষণার লক্ষ্য"),
            t(
              "Identify informative visual features, study errors across denominations and test sensitivity to lighting and camera angle.",
              "গুরুত্বপূর্ণ দৃশ্যমান বৈশিষ্ট্য খোঁজা, বিভিন্ন মূল্যের নোটে ভুল বিশ্লেষণ ও আলো এবং ক্যামেরার কোণের প্রভাব পরীক্ষা করা।",
            ),
          ],
          [
            t("Proposed methodology", "প্রস্তাবিত পদ্ধতি"),
            t(
              "Collect labeled images, separate physical notes across splits, train a CNN and evaluate false acceptances and rejections on held-out notes.",
              "লেবেলযুক্ত ছবি সংগ্রহ, প্রতিটি নোট একটিমাত্র সেটে রাখা, সিএনএন প্রশিক্ষণ এবং আলাদা পরীক্ষায় ভুল গ্রহণ ও প্রত্যাখ্যান পরিমাপ।",
            ),
          ],
        ].map(([title, desc]) => (
          <div className="panel" key={title}>
            <h3>{title}</h3>
            <p>{desc}</p>
          </div>
        ))}
      </div>
      <Architecture />
      <h3>{t("Planned technology stack", "পরিকল্পিত প্রযুক্তি")}</h3>
      <p>
        React · TypeScript · Vite · Tailwind CSS · Framer Motion · Recharts ·
        Python · FastAPI · PyTorch
      </p>
      <h3 className="mt-10">{t("Research team", "গবেষক দল")}</h3>
      <p>
        {t(
          "Uttara University · Department of Computer Science and Engineering",
          "উত্তরা বিশ্ববিদ্যালয় · কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং বিভাগ",
        )}
      </p>
      <div className="grid md:grid-cols-3 gap-3 mt-5">
        {["Dipto Howlader Prethul", "Abdullah Bin Shawon", "Sumaiya Akter"].map(
          (name) => (
            <strong className="panel" key={name}>
              {name}
            </strong>
          ),
        )}
      </div>
    </section>
  );
}
