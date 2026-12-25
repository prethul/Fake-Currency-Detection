import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { motion } from "framer-motion";
import { useText } from "../../locales";
export default function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    t = useText();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="panel"
      >
        <div className="flex justify-between items-center mb-4">
          <h3>{title}</h3>
          <button onClick={close} aria-label={t("Close", "বন্ধ করুন")}>
            <X />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  );
}
