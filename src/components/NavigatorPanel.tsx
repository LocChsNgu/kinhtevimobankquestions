import type { OptionKey, Question } from "../types/quiz";

interface NavigatorPanelProps {
  questions: Question[];
  currentIndex: number;
  answers: Record<number, OptionKey>;
  flaggedIds: Set<number>;
  revealAnswers: boolean;
  onSelectIndex: (index: number) => void;
  title?: string;
  showHeader?: boolean;
}

export function NavigatorPanel({
  questions,
  currentIndex,
  answers,
  flaggedIds,
  revealAnswers,
  onSelectIndex,
  title = "Danh sách câu hỏi",
  showHeader = true,
}: NavigatorPanelProps) {
  return (
    <div>
      {showHeader && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>{title}</h2>
          <span className="tabular-nums" style={{ fontSize: "0.8125rem", color: "var(--ink-secondary)" }}>
            {Object.keys(answers).filter((id) => questions.some((q) => q.id === Number(id))).length}/
            {questions.length}
          </span>
        </div>
      )}

      <div className="nav-grid" role="navigation" aria-label="Điều hướng nhanh theo số câu">
        {questions.map((q, idx) => {
          const picked = answers[q.id];
          let status: "idle" | "answered" | "correct" | "wrong" | "unmarked" = "idle";
          if (revealAnswers && picked) {
            if (q.answer === null) status = "unmarked";
            else status = picked === q.answer ? "correct" : "wrong";
          } else if (picked) {
            status = "answered";
          } else if (q.answer === null) {
            status = "unmarked";
          }

          const isFlagged = flaggedIds.has(q.id);
          return (
            <button
              key={q.id}
              type="button"
              className="nav-cell tabular-nums"
              data-current={idx === currentIndex ? "true" : "false"}
              data-status={status}
              onClick={() => onSelectIndex(idx)}
              aria-label={`Câu ${q.number}${picked ? `, đã chọn ${picked}` : ", chưa làm"}${
                isFlagged ? ", đã đánh dấu" : ""
              }`}
              aria-current={idx === currentIndex ? "step" : undefined}
            >
              {q.number}
              {isFlagged && <span className="nav-cell-flag-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="legend-grid" aria-hidden="true">
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--navy-tint)", borderColor: "var(--navy)" }} />
          <span>Đã chọn</span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--bg-canvas)" }} />
          <span>Chưa làm</span>
        </div>
        {revealAnswers && (
          <>
            <div className="legend-item">
              <span className="legend-swatch" style={{ background: "var(--correct-bg)", borderColor: "var(--correct-ink)" }} />
              <span>Đúng</span>
            </div>
            <div className="legend-item">
              <span className="legend-swatch" style={{ background: "var(--wrong-bg)", borderColor: "var(--wrong-ink)" }} />
              <span>Sai</span>
            </div>
          </>
        )}
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--bg-canvas)", borderStyle: "dashed" }} />
          <span>Chưa có đáp án</span>
        </div>
        <div className="legend-item">
          <span
            className="legend-swatch"
            style={{ background: "var(--accent-fill)", borderColor: "var(--accent-fill)", borderRadius: "50%" }}
          />
          <span>Đánh dấu xem lại</span>
        </div>
      </div>
    </div>
  );
}
