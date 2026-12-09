import { useMemo, useState } from "react";
import type { DatasetMetadata, Question, QuestionChart } from "../types/quiz";
import { OPTION_KEYS } from "../utils/exam";
import { FlagIcon, InfoCircleIcon, ZoomInIcon } from "./Icons";
import { EmptyState } from "./StatusViews";

interface QuestionBankViewProps {
  metadata: DatasetMetadata;
  questions: Question[];
  flaggedIds: Set<number>;
  onToggleFlag: (questionId: number) => void;
  onOpenChart: (chart: QuestionChart) => void;
}

type BankFilter = "all" | "marked" | "unmarked" | "media" | "flagged";

export function QuestionBankView({
  metadata,
  questions,
  flaggedIds,
  onToggleFlag,
  onOpenChart,
}: QuestionBankViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<BankFilter>("all");
  const [showAnswers, setShowAnswers] = useState(true);

  const completeQuestions = useMemo(() => questions.filter((q) => q.complete), [questions]);
  const incompleteFragments = useMemo(() => questions.filter((q) => !q.complete), [questions]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchTerm.trim().toLowerCase();
    return completeQuestions.filter((q) => {
      if (filter === "marked" && q.answer === null) return false;
      if (filter === "unmarked" && q.answer !== null) return false;
      if (filter === "media" && !q.table && !q.chart) return false;
      if (filter === "flagged" && !flaggedIds.has(q.id)) return false;

      if (!qLower) return true;
      if (`câu ${q.number}`.includes(qLower) || String(q.number) === qLower) return true;
      if (q.stem.toLowerCase().includes(qLower)) return true;
      return OPTION_KEYS.some((k) => (q.options[k] ?? "").toLowerCase().includes(qLower));
    });
  }, [completeQuestions, filter, flaggedIds, searchTerm]);

  return (
    <section aria-label="Ngân hàng câu hỏi nguyên bản">
      <div className="toolbar-strip">
        <div className="toolbar-group" style={{ flex: "1 1 360px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1 1 240px" }}>
            <label htmlFor="bank-search-input" style={{ fontSize: "0.875rem", fontWeight: 600, whiteSpace: "nowrap" }}>
              Tìm kiếm:
            </label>
            <input
              id="bank-search-input"
              type="search"
              className="input-control"
              style={{ width: "100%", minWidth: 160 }}
              placeholder="Nhập số câu hoặc từ khóa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <label htmlFor="bank-filter-select" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
              Lọc:
            </label>
            <select
              id="bank-filter-select"
              className="select-control"
              value={filter}
              onChange={(e) => setFilter(e.target.value as BankFilter)}
            >
              <option value="all">Tất cả ({metadata.completeCount} câu)</option>
              <option value="marked">Có đáp án scan ({metadata.markedCount})</option>
              <option value="unmarked">Chưa có đáp án scan ({metadata.unmarkedCount})</option>
              <option value="media">Có bảng / đồ thị</option>
              <option value="flagged">Đã đánh dấu ({flaggedIds.size})</option>
            </select>
          </div>
        </div>

        <div className="toolbar-group">
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minHeight: 44,
              fontSize: "0.9375rem",
            }}
          >
            <input
              type="checkbox"
              checked={showAnswers}
              onChange={(e) => setShowAnswers(e.target.checked)}
              style={{ width: 18, height: 18 }}
            />
            <span>Hiện đáp án bản scan</span>
          </label>
          <a href="#missing-pages-archive" className="btn btn-sm">
            Phần thiếu trang (22-24)
          </a>
        </div>
      </div>

      <p style={{ margin: "0 0 16px", fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
        Đang hiển thị <strong className="tabular-nums">{filteredQuestions.length}</strong> /{" "}
        <strong className="tabular-nums">{completeQuestions.length}</strong> câu hoàn chỉnh trích xuất
        nguyên bản từ {metadata.sourceFile}.
      </p>

      {filteredQuestions.length === 0 ? (
        <EmptyState
          title="Không tìm thấy câu hỏi phù hợp"
          description="Không có câu hỏi nào khớp với từ khóa hoặc bộ lọc đang chọn."
          actionLabel="Đặt lại bộ lọc"
          onAction={() => {
            setSearchTerm("");
            setFilter("all");
          }}
        />
      ) : (
        <div className="bank-list">
          {filteredQuestions.map((q) => {
            const isFlagged = flaggedIds.has(q.id);
            return (
              <article key={q.id} className="bank-item" aria-label={`Câu ${q.number}`}>
                <div className="question-header" style={{ marginBottom: 12, paddingBottom: 10 }}>
                  <div className="question-meta-left">
                    <span className="question-num-tag tabular-nums">Câu {q.number}</span>
                    <span className="page-ref tabular-nums">Trang gốc {q.printedPage}</span>
                    {q.answer === null && (
                      <span className="status-badge status-badge-warn">
                        <InfoCircleIcon />
                        Chưa có đáp án trong bản scan
                      </span>
                    )}
                    {showAnswers && q.answer !== null && (
                      <span className="status-badge status-badge-correct">
                        Đáp án scan: {q.answer}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="flag-btn"
                    aria-pressed={isFlagged}
                    onClick={() => onToggleFlag(q.id)}
                  >
                    <FlagIcon filled={isFlagged} />
                    <span>{isFlagged ? "Đã đánh dấu" : "Đánh dấu"}</span>
                  </button>
                </div>

                {q.sharedContext && <p className="stimulus-note">{q.sharedContext}</p>}

                {q.table && (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          {q.table.headers.map((header) => (
                            <th key={header} scope="col">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {q.table.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="tabular-nums">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {q.chart && (
                  <figure className="chart-figure">
                    <button
                      type="button"
                      className="chart-trigger"
                      onClick={() => onOpenChart(q.chart!)}
                      aria-label={`Phóng to ${q.chart.caption}`}
                    >
                      <img
                        src={q.chart.src}
                        alt={q.chart.caption}
                        width={q.chart.width}
                        height={q.chart.height}
                      />
                    </button>
                    <figcaption className="chart-caption-row">
                      <span>{q.chart.caption}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ minHeight: 36, padding: "0 8px" }}
                        onClick={() => onOpenChart(q.chart!)}
                      >
                        <ZoomInIcon />
                        <span>Phóng to</span>
                      </button>
                    </figcaption>
                  </figure>
                )}

                <p className="question-stem" style={{ fontSize: "1.0625rem", marginBottom: 8 }}>
                  {q.stem}
                </p>

                <div className="bank-options-compact">
                  {OPTION_KEYS.map((key) => {
                    const text = q.options[key];
                    if (!text) return null;
                    const isAnswer = showAnswers && q.answer === key;
                    return (
                      <div
                        key={key}
                        className="bank-option-row"
                        data-is-answer={isAnswer ? "true" : "false"}
                      >
                        <strong>{key})</strong> {text}
                      </div>
                    );
                  })}
                </div>

                {showAnswers && q.crossedOut.length > 0 && q.answer && (
                  <p style={{ margin: "10px 0 0", fontSize: "0.8125rem", color: "var(--ink-secondary)" }}>
                    Ghi chú bản scan: gạch bỏ {q.crossedOut.join(", ")} trước khi khoanh {q.answer}.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <section
        id="missing-pages-archive"
        className="paper-card"
        style={{ marginTop: 28 }}
        aria-label="Phần bị thiếu trang trong bản scan gốc"
      >
        <h2 style={{ margin: "0 0 8px", fontFamily: "var(--font-serif)", fontSize: "1.25rem" }}>
          Tài liệu gốc: Phần bị thiếu trang trong {metadata.sourceFile} (Trang 22-24)
        </h2>
        <p style={{ margin: "0 0 18px", color: "var(--ink-secondary)" }}>
          Trong file PDF gốc gồm {metadata.totalPdfPages} trang, các trang in{" "}
          <strong>{metadata.missingPages.join(", ")}</strong> không có mặt (tương ứng{" "}
          <strong>Câu {metadata.missingQuestionNumbers}</strong>). Hai phần câu hỏi bị cắt ở ranh
          giới trang 21 và trang 25 được lưu nguyên bản dưới đây để đối chiếu:
        </p>

        <div className="bank-list">
          {incompleteFragments.map((frag) => (
            <article
              key={frag.id}
              style={{
                padding: 16,
                borderRadius: "var(--radius-md)",
                background: "var(--bg-canvas)",
                border: "1px dashed var(--border-strong)",
              }}
            >
              <div className="question-meta-left" style={{ marginBottom: 10 }}>
                <span className="question-num-tag tabular-nums">Câu {frag.number}</span>
                <span className="page-ref tabular-nums">Trang gốc {frag.printedPage}</span>
                <span className="status-badge status-badge-warn">Không hoàn chỉnh</span>
              </div>

              {frag.incompleteReason && (
                <p style={{ margin: "0 0 10px", fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                  {frag.incompleteReason}
                </p>
              )}

              {frag.stem && (
                <p className="question-stem" style={{ fontSize: "1rem", marginBottom: 8 }}>
                  {frag.stem}
                </p>
              )}

              {Object.keys(frag.options).length > 0 && (
                <div className="bank-options-compact">
                  {OPTION_KEYS.map((key) => {
                    const text = frag.options[key];
                    if (!text) return null;
                    return (
                      <div key={key} className="bank-option-row">
                        <strong>{key})</strong> {text}
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
