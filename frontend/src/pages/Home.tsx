import { Link } from "react-router-dom";
import { useState } from "react";
import {
  ScanLine,
  Play,
  Sparkles,
  ImageUp,
  SlidersHorizontal,
  BrainCircuit,
  ClipboardCheck,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import { useText } from "../locales";
import { Reveal } from "../components/animations";
import HeroScan from "../components/scanner/HeroScan";
import { amounts } from "../data";
import note from "../assets/note.svg?raw";
export default function Home() {
  const t = useText();
  return (
    <>
      <section className="hero">
        <div>
          <div className="badge">
            <Sparkles size={16} />
            {t("AI-Powered Currency Verification", "এআই চালিত মুদ্রা যাচাই")}
          </div>
          <h1>
            {t("Detect Fake", "জাল নোট")} <em>{t("Currency", "শনাক্ত করুন")}</em>
            <br />
            {t("With Intelligent", "বুদ্ধিমান")} <em>{t("AI.", "এআই দিয়ে।")}</em>
          </h1>
          <p>
            {t(
              "An intelligent currency verification system designed to identify counterfeit Bangladeshi banknotes using Deep Learning and Convolutional Neural Networks.",
              "ডিপ লার্নিং ও কনভলিউশনাল নিউরাল নেটওয়ার্ক ব্যবহার করে বাংলাদেশের জাল নোট শনাক্ত করার জন্য পরিকল্পিত একটি বুদ্ধিমান মুদ্রা যাচাই ব্যবস্থা।",
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link className="btn primary" to="/detector">
              <ScanLine />
              {t("Scan Currency", "স্ক্যান করুন")}
            </Link>
            <Link className="btn" to="/detector?demo=1">
              <Play size={17} />
              {t("Try Live Demo", "ডেমো দেখুন")}
            </Link>
          </div>
          <small className="privacy">
            <ShieldCheck size={16} />
            {t(
              "Private by design · Images stay on your device",
              "গোপনীয়তা সুরক্ষিত · ছবি আপনার ডিভাইসেই থাকে",
            )}
          </small>
        </div>
        <HeroScan />
      </section>
      <Workflow />
    </>
  );
}
export function Workflow() {
  const t = useText();
  const steps = [
    [
      ImageUp,
      t("Upload Currency", "ছবি দিন"),
      t(
        "Choose a banknote image or capture one with your camera.",
        "নোটের ছবি বাছুন বা ক্যামেরা দিয়ে তুলুন।",
      ),
    ],
    [
      SlidersHorizontal,
      t("Image Preprocessing", "ছবি প্রস্তুতি"),
      t(
        "Resize the image and normalize its color values.",
        "ছবির আকার ও রঙের মান সমন্বয় করা হবে।",
      ),
    ],
    [
      BrainCircuit,
      t("CNN Feature Extraction", "বৈশিষ্ট্য নির্ণয়"),
      t(
        "Learn patterns in the edges, textures and printed details.",
        "প্রান্ত, বুনন ও ছাপার সূক্ষ্ম নকশা শিখবে সিএনএন।",
      ),
    ],
    [
      ClipboardCheck,
      t("Classification Result", "শ্রেণিবিন্যাস"),
      t(
        "Present a predicted class and a confidence score.",
        "সম্ভাব্য শ্রেণি ও আস্থার স্কোর দেখানো হবে।",
      ),
    ],
  ] as const;
  return (
    <section className="workflow">
      <div className="eyebrow">
        {t("Proposed workflow", "প্রস্তাবিত প্রক্রিয়া")}
      </div>
      <h2>
        {t("How It", "যেভাবে")} <em>{t("Works", "কাজ করে")}</em>
      </h2>
      <div className="steps">
        {steps.map(([Icon, name, desc], i) => (
          <Reveal key={i} delay={i * 0.09}>
            <div className="step">
              <Icon />
              <span>0{i + 1}</span>
            </div>
            <h3>{name}</h3>
            <p>{desc}</p>
          </Reveal>
        ))}
      </div>
      <Architecture />
      <div className="eyebrow">{t("Planned support", "পরিকল্পিত সহায়তা")}</div>
      <h2>{t("Bangladeshi banknotes", "বাংলাদেশি ব্যাংকনোট")}</h2>
      <div className="gallery">
        {amounts.map((n, i) => (
          <motion.figure
            whileHover={{ rotateY: -12, rotateZ: 3, y: -6 }}
            key={n}
          >
            <img
              alt={"৳" + n + " SAMPLE"}
              style={{
                filter:
                  "hue-rotate(" + [80, 154, 232, 310, 56, 0, 122][i] + "deg)",
              }}
              src={
                "data:image/svg+xml;charset=utf-8," +
                encodeURIComponent(
                  note
                    .replaceAll(">500<", ">" + n + "<")
                    .replaceAll(
                      "৫০০",
                      n.toLocaleString("bn", { useGrouping: false }),
                    )
                    .replace("FIVE HUNDRED TAKA", "SAMPLE • " + n + " TAKA"),
                )
              }
            />
            <figcaption>৳{n}</figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}
export function Architecture() {
  const t = useText(),
    [active, set] = useState(0);
  const layers = [
    [
      t("Input Image", "ইনপুট ছবি"),
      t(
        "Each pixel contributes red, green and blue values to the network.",
        "প্রতি পিক্সেলের লাল, সবুজ ও নীল মান নেটওয়ার্কে যায়।",
      ),
    ],
    [
      t("Convolution", "কনভলিউশন"),
      t(
        "Sliding filters respond to local details such as fine lines.",
        "ফিল্টার সূক্ষ্ম রেখার মতো স্থানীয় বৈশিষ্ট্য খোঁজে।",
      ),
    ],
    [
      t("Pooling", "পুলিং"),
      t(
        "Summarize nearby responses into smaller feature maps.",
        "কাছাকাছি মান থেকে ছোট বৈশিষ্ট্য মানচিত্র তৈরি হয়।",
      ),
    ],
    [
      t("Fully Connected Layer", "পূর্ণ সংযুক্ত স্তর"),
      t(
        "Combine learned features into scores for each class.",
        "শেখা বৈশিষ্ট্য একত্র করে প্রতিটি শ্রেণির স্কোর তৈরি হয়।",
      ),
    ],
    [
      t("Classification", "শ্রেণিবিন্যাস"),
      t(
        "Compare class scores to select a proposed label. Only the illustrated demo skips inference.",
        "স্কোর তুলনা করে শ্রেণি বাছাই করা হয়। শুধু নমুনা ডেমোতে মডেল চলে না।",
      ),
    ],
  ];
  return (
    <div className="panel architecture">
      <h3>{t("Explore the proposed CNN", "প্রস্তাবিত সিএনএন দেখুন")}</h3>
      <div className="layers">
        {layers.map(([label], i) => (
          <div key={i}>
            <button aria-pressed={i === active} onClick={() => set(i)}>
              {label}
            </button>
            {i < 4 && <ChevronRight size={16} />}
          </div>
        ))}
      </div>
      <p aria-live="polite">{layers[active][1]}</p>
    </div>
  );
}
