import type { OptionKey, Question, QuestionChart } from "../types/quiz";
import { OPTION_KEYS } from "../utils/exam";
import {
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlagIcon,
  InfoCircleIcon,
  XCircleIcon,
  ZoomInIcon,
} from "./Icons";

interface QuestionCardProps {
  question: Question;
  displayPosition: number;
  totalInList: number;
  selectedOption?: OptionKey;
  isFlagged: boolean;
  showFeedback: boolean;
  disabledSelection?: boolean;
  swapDirection?: "next" | "prev" | null;
  onAnimationClear?: () => void;
  onSelectOption: (key: OptionKey) => void;
  onToggleFlag: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  onOpenChart: (chart: QuestionChart) => void;
  showKeyboardHint?: boolean;
}

export function QuestionCard({
  question,
  displayPosition,
  totalInList,
  selectedOption,
  isFlagged,
  showFeedback,
  disabledSelection = false,
  swapDirection = null,
  onAnimationClear,
  onSelectOption,
  onToggleFlag,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  onOpenChart,
  showKeyboardHint = false,
}: QuestionCardProps) {
  const isUnmarkedInScan = question.answer === null;
  const isUserCorrect =
    showFeedback && selectedOption && question.answer !== null && selectedOption === question.answer;
  const isUserWrong =
    showFeedback && selectedOption && question.answer !== null && selectedOption !== question.answer;

  const swapClass =
    swapDirection === "next"
      ? "paper-card question-swap-next"
      : swapDirection === "prev"
        ? "paper-card question-swap-prev"
        : "paper-card";

  return (
    <article
      className={swapClass}
      onAnimationEnd={onAnimationClear}
      aria-label={`Câu ${question.number}`}
    >
      <div className="question-header">
        <div className="question-meta-left">
          <span className="question-num-tag tabular-nums">Câu {question.number}</span>
          <span className="page-ref tabular-nums">
            ({displayPosition}/{totalInList} · Trang gốc {question.printedPage})
          </span>

          {isUnmarkedInScan && (
            <span className="status-badge status-badge-warn">
              <InfoCircleIcon />
              Chưa có đáp án trong bản scan
            </span>
          )}

          {isUserCorrect && (
            <span className="status-badge status-badge-correct">
              <CheckCircleIcon />
              Đúng theo bản scan
            </span>
          )}

          {isUserWrong && (
            <span className="status-badge status-badge-wrong">
              <XCircleIcon />
              Chưa khớp đáp án bản scan ({question.answer})
            </span>
          )}
        </div>

        <button
          type="button"
          className="flag-btn"
          aria-pressed={isFlagged}
          onClick={onToggleFlag}
        >
          <FlagIcon filled={isFlagged} />
          <span>{isFlagged ? "Đã đánh dấu" : "Đánh dấu"}</span>
        </button>
      </div>

      {question.sharedContext && <p className="stimulus-note">{question.sharedContext}</p>}

      {question.table && (
        <div className="data-table-wrap">
          <table className="data-table">
            {question.table.caption && (
              <caption className="options-legend">{question.table.caption}</caption>
            )}
            <thead>
              <tr>
                {question.table.headers.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {question.table.rows.map((row, rIdx) => (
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

      {question.chart && (
        <figure className="chart-figure">
          <button
            type="button"
            className="chart-trigger"
            onClick={() => onOpenChart(question.chart!)}
            aria-label={`Phóng to ${question.chart.caption}`}
          >
            <img
              src={question.chart.src}
              alt={question.chart.caption}
              width={question.chart.width}
              height={question.chart.height}
            />
          </button>
          <figcaption className="chart-caption-row">
            <span>{question.chart.caption}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ minHeight: 36, padding: "0 8px" }}
              onClick={() => onOpenChart(question.chart!)}
            >
              <ZoomInIcon />
              <span>Phóng to</span>
            </button>
          </figcaption>
        </figure>
      )}

      <p className="question-stem">{question.stem}</p>

      <fieldset className="options-fieldset">
        <legend className="options-legend">Chọn phương án cho Câu {question.number}</legend>
        <div className="options-list">
          {OPTION_KEYS.map((key) => {
            const optionText = question.options[key];
            if (!optionText) return null;

            const isSelected = selectedOption === key;
            const isCorrectKey = question.answer === key;

            let dataState: "idle" | "selected" | "correct" | "wrong" = "idle";
            let stateTag: string | null = null;

            if (showFeedback) {
              if (isCorrectKey && isSelected) {
                dataState = "correct";
                stateTag = "Đúng";
              } else if (isCorrectKey) {
                dataState = "correct";
                stateTag = "Đáp án scan";
              } else if (isSelected) {
                dataState = question.answer === null ? "selected" : "wrong";
                stateTag = question.answer === null ? "Đã chọn" : "Bạn chọn";
              }
            } else if (isSelected) {
              dataState = "selected";
            }

            return (
              <button
                key={key}
                type="button"
                className="option-btn"
                data-state={dataState}
                aria-pressed={isSelected}
                disabled={disabledSelection}
                onClick={() => onSelectOption(key)}
              >
                <span className="option-key">{key}</span>
                <span className="option-text">{optionText}</span>
                {stateTag && <span className="option-state-tag">{stateTag}</span>}
              </button>
            );
          })}
        </div>
      </fieldset>

      {showFeedback && question.crossedOut.length > 0 && question.answer && (
        <p style={{ margin: "14px 0 0", fontSize: "0.8125rem", color: "var(--ink-secondary)" }}>
          Ghi chú bản scan: có dấu gạch bỏ ở phương án {question.crossedOut.join(", ")} trước khi
          khoanh {question.answer}.
        </p>
      )}

      {(onPrev || onNext) && (
        <div className="question-footer-nav">
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              className="btn"
              onClick={onPrev}
              disabled={!hasPrev}
            >
              <ChevronLeftIcon />
              <span>Câu trước</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onNext}
              disabled={!hasNext}
            >
              <span>Câu tiếp</span>
              <ChevronRightIcon />
            </button>
          </div>

          {showKeyboardHint && (
            <span className="keyboard-hint">
              Phím tắt: A-D hoặc 1-4 chọn đáp án · Mũi tên trái/phải chuyển câu · F đánh dấu
            </span>
          )}
        </div>
      )}
    </article>
  );
}
