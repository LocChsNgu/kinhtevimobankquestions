export function LoadingState() {
  return (
    <section className="status-panel" aria-busy="true" aria-label="Đang tải dữ liệu đề thi">
      <h2 style={{ margin: "0 0 16px", fontFamily: "var(--font-serif)", fontSize: "1.25rem" }}>
        Đang tải ngân hàng câu hỏi...
      </h2>
      <div className="skeleton-line" style={{ width: "85%", marginInline: "auto" }} />
      <div className="skeleton-line" style={{ width: "70%", marginInline: "auto" }} />
      <div className="skeleton-line" style={{ width: "60%", marginInline: "auto", marginBottom: 0 }} />
    </section>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <section className="status-panel" role="status">
      <h2 style={{ margin: "0 0 8px", fontFamily: "var(--font-serif)", fontSize: "1.25rem" }}>
        {title}
      </h2>
      <p style={{ margin: "0 0 18px", color: "var(--ink-secondary)" }}>{description}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </section>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <section className="status-panel" role="alert">
      <h2 style={{ margin: "0 0 8px", fontFamily: "var(--font-serif)", fontSize: "1.25rem", color: "var(--wrong-ink)" }}>
        Không thể tải dữ liệu câu hỏi
      </h2>
      <p style={{ margin: "0 0 18px", color: "var(--ink-secondary)" }}>{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Thử tải lại
      </button>
    </section>
  );
}
