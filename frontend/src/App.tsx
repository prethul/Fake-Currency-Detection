import { useState, useEffect, lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Routes, Route, useLocation } from "react-router-dom";
import { Locale } from "./locales";
import Header from "./components/layout/Header";
import Home, { Workflow } from "./pages/Home";
import Detector from "./pages/Detector";
import About from "./pages/About";
import { historyKey } from "./data";
import type { Scan } from "./types";
const History = lazy(() => import("./pages/History"));
export default function App() {
  const loc = useLocation();
  const [bn, language] = useState(false),
    [light, theme] = useState(false),
    [toast, notify] = useState("");
  const [records, set] = useState<Scan[]>(() => {
    try {
      const list = JSON.parse(localStorage.getItem(historyKey) || "[]");
      return Array.isArray(list) ? list.filter((r) => r?.demo === true) : [];
    } catch {
      return [];
    }
  });
  function save(rows: Scan[], message: string) {
    set(rows);
    try {
      localStorage.setItem(historyKey, JSON.stringify(rows));
      notify(message);
    } catch {
      notify(bn ? "ব্রাউজারে সংরক্ষণ করা যায়নি" : "Local storage unavailable");
    }
  }
  useEffect(() => {
    document.documentElement.lang = bn ? "bn" : "en";
    document.documentElement.classList.toggle("light", light);
  }, [bn, light]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.key]);
  useEffect(() => {
    const timer = setTimeout(() => notify(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <Locale.Provider value={bn}>
      <Header
        {...{ bn, light }}
        language={() => language(!bn)}
        theme={() => theme(!light)}
      />
      <AnimatePresence mode="wait">
        <motion.main
          key={loc.key}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <Suspense fallback={<div className="panel skeleton" />}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/how-it-works" element={<Workflow />} />
              <Route
                path="/detector"
                element={
                  <Detector
                    onResult={(r) =>
                      save(
                        [r, ...records],
                        bn ? "ডেমো সম্পন্ন" : "Demo completed",
                      )
                    }
                  />
                }
              />
              <Route
                path="/history"
                element={<History {...{ records, save }} />}
              />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </Suspense>
        </motion.main>
      </AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            className="toast"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
      <footer>
        © TakaSense AI{" "}
        <span>
          {bn
            ? "উত্তরা বিশ্ববিদ্যালয় · গবেষণা ডেমো"
            : "Uttara University · Research demo"}
        </span>
      </footer>
    </Locale.Provider>
  );
}
