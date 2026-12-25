import {
  motion,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "framer-motion";
import { ScanFace, Activity } from "lucide-react";
import { Ring } from "../animations";
import { useText } from "../../locales";
import note from "../../assets/note.svg";
export default function HeroScan() {
  const t = useText(),
    x = useMotionValue(0),
    y = useMotionValue(0),
    rotateX = useSpring(y),
    rotateY = useSpring(x),
    skip = useReducedMotion();
  return (
    <div
      className="scene"
      onPointerMove={(e) => {
        if (skip) return;
        const b = e.currentTarget.getBoundingClientRect();
        x.set(18 * ((e.clientX - b.left) / b.width - 0.5));
        y.set(15 * (0.5 - (e.clientY - b.top) / b.height));
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <div className="orbit" />
      <div className="orbit inner" />
      {Array.from({ length: 26 }, (_, i) => (
        <i
          className="particle"
          key={i}
          style={{
            left: ((i * 37) % 99) + "%",
            top: ((i * 71) % 93) + "%",
            animationDelay: -i * 0.47 + "s",
          }}
        />
      ))}
      <div className="scope">
        {[0, 1, 2, 3].map((i) => (
          <i key={i} />
        ))}
      </div>
      <motion.div
        className="floatNote"
        style={{ rotateX, rotateY, rotateZ: -9 }}
        animate={skip ? {} : { y: [-5, 6, -5] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <img src={note} alt={t("Sample banknote", "নমুনা নোট")} />
        {[0, 1, 2].map((i) => (
          <b key={i} />
        ))}
      </motion.div>
      <motion.div
        className="laser"
        animate={skip ? {} : { top: ["27%", "71%", "27%"] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="chip topChip">
        <ScanFace />
        {t("Feature detection", "বৈশিষ্ট্য শনাক্তকরণ")}
      </div>
      <div className="chip bottomChip">
        <Ring value={86} />
        <div>
          <strong>{t("AI analysis", "এআই বিশ্লেষণ")}</strong>
          <small>
            <Activity size={14} />
            {t("Simulated scan", "ডেমো স্ক্যান")}
          </small>
        </div>
      </div>
    </div>
  );
}
