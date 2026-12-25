import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
export function Reveal({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ y: 16, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true }}
      transition={{ delay, duration: 0.4 }}
    >
      {children}
    </motion.div>
  );
}
export function Count({ value }: { value: number }) {
  const [n, set] = useState(0),
    skip = useReducedMotion();
  useEffect(() => {
    const a = animate(0, value, { duration: 0.7, onUpdate: set });
    return () => a.stop();
  }, [value]);
  return <>{(skip ? value : n).toFixed(Number.isInteger(value) ? 0 : 1)}</>;
}
export function Ring({ value }: { value: number }) {
  return (
    <div className="ring">
      <svg viewBox="0 0 80 80">
        <circle
          cx="40"
          cy="40"
          r="35"
          fill="none"
          stroke="currentColor"
          opacity=".16"
          strokeWidth="5"
        />
        <motion.circle
          cx="40"
          cy="40"
          r="35"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: value / 100 }}
          transition={{ duration: 1 }}
        />
      </svg>
      <span>
        <Count value={value} />%
      </span>
    </div>
  );
}
