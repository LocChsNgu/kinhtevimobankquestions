import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { QuestionChart } from "../types/quiz";
import { CloseIcon } from "./Icons";

interface ChartModalProps {
  chart: QuestionChart | null;
  onClose: () => void;
}

export function ChartModal({ chart, onClose }: ChartModalProps) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!chart) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [chart, onClose]);

  return (
    <AnimatePresence>
      {chart && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="modal-panel modal-panel-wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chart-modal-title"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <h2
                id="chart-modal-title"
                style={{ margin: 0, fontSize: "1.0625rem", fontFamily: "var(--font-serif)" }}
              >
                {chart.caption}
              </h2>
              <button
                type="button"
                className="btn btn-icon"
                onClick={onClose}
                aria-label="Đóng đồ thị"
              >
                <CloseIcon />
              </button>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: 12,
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
              }}
            >
              <img
                src={chart.src}
                alt={chart.caption}
                width={chart.width}
                height={chart.height}
                style={{ width: "100%", height: "auto", marginInline: "auto" }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
