import { useEffect, useState } from "react";
import { CloseIcon } from "./Icons";

interface ToastProps {
  message: string | null;
  onDismiss: () => void;
}

export function Toast({ message, onDismiss }: ToastProps) {
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!message) {
      setClosing(false);
      return;
    }

    let remaining = 3200;
    let lastTick = Date.now();
    let timerId: number | undefined;
    let closeTimer: number | undefined;

    const schedule = () => {
      timerId = window.setTimeout(() => {
        setClosing(true);
        closeTimer = window.setTimeout(onDismiss, 380);
      }, remaining);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (timerId !== undefined) window.clearTimeout(timerId);
        remaining = Math.max(400, remaining - (Date.now() - lastTick));
      } else {
        lastTick = Date.now();
        schedule();
      }
    };

    schedule();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      if (closeTimer !== undefined) window.clearTimeout(closeTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [message, onDismiss]);

  if (!message) return null;

  return (
    <div className="toast-region" role="status" aria-live="polite">
      <div className="toast-card" data-closing={closing ? "true" : "false"}>
        <span>{message}</span>
        <button
          type="button"
          className="btn-ghost"
          style={{
            minHeight: 32,
            minWidth: 32,
            padding: 4,
            border: "none",
            borderRadius: 4,
            color: "inherit",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          aria-label="Đóng thông báo"
          onClick={() => {
            setClosing(true);
            window.setTimeout(onDismiss, 250);
          }}
        >
          <CloseIcon />
        </button>
      </div>
    </div>
  );
}
