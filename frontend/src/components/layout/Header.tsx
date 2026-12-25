import { Link, NavLink, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { Menu, X, Sun, Moon, ScanLine, Languages } from "lucide-react";
import { motion } from "framer-motion";
import { useText } from "../../locales";
export default function Header({
  bn,
  light,
  language,
  theme,
}: {
  bn: boolean;
  light: boolean;
  language: () => void;
  theme: () => void;
}) {
  const t = useText(),
    [open, set] = useState(false),
    loc = useLocation();
  useEffect(() => set(false), [loc.key]);
  return (
    <header>
      <Link className="brand" to="/">
        <svg width="39" height="42" viewBox="0 0 40 42" aria-hidden>
          <path fill="#10b981" d="M20 1L38 8V19Q38 33 20 41Q2 33 2 19V8Z" />
          <rect
            x="7"
            y="11"
            width="26"
            height="17"
            rx="4"
            fill="#06271f"
            stroke="#b4ffe6"
            strokeWidth="1.4"
          />
          <text x="20" y="25" textAnchor="middle" fontSize="15" fill="white">
            ৳
          </text>
        </svg>
        TakaSense <em>AI</em>
      </Link>
      <nav className={open ? "open" : ""}>
        {[
          ["/", t("Home", "হোম")],
          ["/detector", t("Detector", "ডিটেক্টর")],
          ["/how-it-works", t("How It Works", "কার্যপদ্ধতি")],
          ["/history", t("Scan History", "স্ক্যান ইতিহাস")],
          ["/about", t("About", "পরিচিতি")],
        ].map(([to, title]) => (
          <NavLink key={to} to={to}>
            {({ isActive }) => (
              <>
                {title}
                {isActive && <motion.i layoutId="active" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="actions">
        <button onClick={language} aria-label="English / বাংলা">
          <Languages size={18} />
          {bn ? "EN" : "বাংলা"}
        </button>
        <button aria-label={t("Change theme", "থিম বদলান")} onClick={theme}>
          {light ? <Moon /> : <Sun />}
        </button>
        <Link className="btn primary" to="/detector">
          <ScanLine />
          {t("Scan Currency", "স্ক্যান করুন")}
        </Link>
        <button
          className="menu"
          aria-label={t("Menu", "মেনু")}
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
