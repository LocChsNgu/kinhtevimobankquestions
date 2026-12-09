import { useEffect, useMemo, useState } from "react";
import type { OptionKey, PracticeFilter, Question, QuestionChart } from "../types/quiz";
import { ConfirmModal } from "./ConfirmModal";
import { GridIcon } from "./Icons";
import { MobileNavSheet } from "./MobileNavSheet";
import { NavigatorPanel } from "./NavigatorPanel";
import { QuestionCard } from "./QuestionCard";
import { EmptyState } from "./StatusViews";

interface PracticeViewProps {
  questions: Question[];
  answers: Record<number, OptionKey>;
  flaggedIds: Set<number>;
  currentIndex: number;
  instantCheck: boolean;
  onSelectAnswer: (questionId: number, key: OptionKey) => void;
  onToggleFlag: (questionId: number) => void;
  onChangeIndex: (index: number) => void;
  onToggleInstantCheck: (val: boolean) => void;
  onResetPractice: () => void;
  onOpenChart: (chart: QuestionChart) => void;
}

const FILTER_OPTIONS: { value: PracticeFilter; label: string }[] = [
  { value: "all", label: "Tất cả câu hoàn chỉnh" },
  { value: "unanswered", label: "Chưa làm" },
  { value: "flagged", label: "Đã đánh dấu xem lại" },
  { value: "wrong", label: "Đã làm sai" },
  { value: "media", label: "Có bảng số liệu / đồ thị" },
  { value: "unmarked", label: "Chưa có đáp án trong bản scan" },
];

export function PracticeView({
  questions,
  answers,
  flaggedIds,
  currentIndex,
  instantCheck,
  onSelectAnswer,
  onToggleFlag,
  onChangeIndex,
  onToggleInstantCheck,
  onResetPractice,
  onOpenChart,
}: PracticeViewProps) {
  const [filter, setFilter] = useState<PracticeFilter>("all");
  const [swapDirection, setSwapDirection] = useState<"next" | "prev" | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const completeQuestions = useMemo(() => questions.filter((q) => q.complete), [questions]);

  const filteredQuestions = useMemo(() => {
    return completeQuestions.filter((q) => {
      if (filter === "unanswered") return !answers[q.id];
      if (filter === "flagged") return flaggedIds.has(q.id);
      if (filter === "wrong") {
        const picked = answers[q.id];
        return Boolean(picked && q.answer !== null && picked !== q.answer);
      }
      if (filter === "media") return Boolean(q.table || q.chart);
      if (filter === "unmarked") return q.answer === null;
      return true;
    });
  }, [completeQuestions, filter, answers, flaggedIds]);

  const safeIndex =
    filteredQuestions.length === 0
      ? 0
      : Math.min(Math.max(0, currentIndex), filteredQuestions.length - 1);
  const activeQuestion = filteredQuestions[safeIndex] ?? null;

  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let gradableAnswered = 0;
    for (const q of completeQuestions) {
      const picked = answers[q.id];
      if (!picked) continue;
      answered += 1;
      if (q.answer !== null) {
        gradableAnswered += 1;
        if (picked === q.answer) correct += 1;
      }
    }
    return { answered, correct, gradableAnswered };
  }, [completeQuestions, answers]);

  // Keyboard shortcuts stay free of entrance motion per /animate rules.
  useEffect(() => {
    if (!activeQuestion) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (mobileSheetOpen || resetConfirmOpen) return;

      const keyUpper = e.key.toUpperCase();
      const numMap: Record<string, OptionKey> = { "1": "A", "2": "B", "3": "C", "4": "D" };
      if (keyUpper === "A" || keyUpper === "B" || keyUpper === "C" || keyUpper === "D") {
        if (activeQuestion.options[keyUpper as OptionKey]) {
          onSelectAnswer(activeQuestion.id, keyUpper as OptionKey);
        }
      } else if (numMap[e.key]) {
        const mapped = numMap[e.key];
        if (activeQuestion.options[mapped]) {
          onSelectAnswer(activeQuestion.id, mapped);
        }
      } else if (e.key === "ArrowRight") {
        if (safeIndex < filteredQuestions.length - 1) {
          setSwapDirection(null);
          onChangeIndex(safeIndex + 1);
        }
      } else if (e.key === "ArrowLeft") {
        if (safeIndex > 0) {
          setSwapDirection(null);
          onChangeIndex(safeIndex - 1);
        }
      } else if (keyUpper === "F") {
        onToggleFlag(activeQuestion.id);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [
    activeQuestion,
    safeIndex,
    filteredQuestions.length,
    mobileSheetOpen,
    resetConfirmOpen,
    onSelectAnswer,
    onChangeIndex,
    onToggleFlag,
  ]);

  const progressFraction =
    completeQuestions.length > 0 ? stats.answered / completeQuestions.length : 0;

  return (
    <section aria-label="Chế độ luyện tập">
      <div className="toolbar-strip">
        <div className="toolbar-group">
          <label htmlFor="practice-filter-select" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
            Bộ lọc:
          </label>
          <select
            id="practice-filter-select"
            className="select-control"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as PracticeFilter);
              setSwapDirection(null);
              onChangeIndex(0);
            }}
          >
            {FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minHeight: 44,
              padding: "0 10px",
              fontSize: "0.9375rem",
            }}
          >
            <input
              type="checkbox"
              checked={instantCheck}
              onChange={(e) => onToggleInstantCheck(e.target.checked)}
              style={{ width: 18, height: 18 }}
            />
            <span>Hiện đáp án ngay khi chọn</span>
          </label>
        </div>

        <div className="toolbar-group">
          <span className="tabular-nums" style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
            Đã làm: <strong>{stats.answered}/{completeQuestions.length}</strong>
            {stats.gradableAnswered > 0 && (
              <>
                {" · "}Đúng: <strong>{stats.correct}/{stats.gradableAnswered}</strong>
              </>
            )}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            disabled={stats.answered === 0 && flaggedIds.size === 0}
            onClick={() => setResetConfirmOpen(true)}
          >
            Xóa tiến độ
          </button>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-label="Tiến độ luyện tập"
        aria-valuemin={0}
        aria-valuemax={completeQuestions.length}
        aria-valuenow={stats.answered}
      >
        <div
          className="progress-fill"
          style={{ transform: `scaleX(${progressFraction})` }}
        />
      </div>

      {!activeQuestion ? (
        <EmptyState
          title="Không có câu hỏi nào khớp bộ lọc"
          description="Bộ lọc hiện tại chưa có câu hỏi nào phù hợp. Hãy quay lại toàn bộ danh sách để tiếp tục."
          actionLabel="Đặt lại bộ lọc"
          onAction={() => {
            setFilter("all");
            onChangeIndex(0);
          }}
        />
      ) : (
        <div className="workbench-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
            <div className="mobile-nav-trigger-bar">
              <span className="tabular-nums" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                Câu {activeQuestion.number} ({safeIndex + 1}/{filteredQuestions.length})
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setMobileSheetOpen(true)}
              >
                <GridIcon />
                <span>Mở danh sách câu</span>
              </button>
            </div>

            <QuestionCard
              question={activeQuestion}
              displayPosition={safeIndex + 1}
              totalInList={filteredQuestions.length}
              selectedOption={answers[activeQuestion.id]}
              isFlagged={flaggedIds.has(activeQuestion.id)}
              showFeedback={instantCheck && Boolean(answers[activeQuestion.id])}
              swapDirection={swapDirection}
              onAnimationClear={() => setSwapDirection(null)}
              onSelectOption={(key) => onSelectAnswer(activeQuestion.id, key)}
              onToggleFlag={() => onToggleFlag(activeQuestion.id)}
              hasPrev={safeIndex > 0}
              hasNext={safeIndex < filteredQuestions.length - 1}
              onPrev={() => {
                if (safeIndex > 0) {
                  setSwapDirection("prev");
                  onChangeIndex(safeIndex - 1);
                }
              }}
              onNext={() => {
                if (safeIndex < filteredQuestions.length - 1) {
                  setSwapDirection("next");
                  onChangeIndex(safeIndex + 1);
                }
              }}
              onOpenChart={onOpenChart}
              showKeyboardHint
            />
          </div>

          <aside className="navigator-sidebar" aria-label="Bảng câu hỏi luyện tập">
            <NavigatorPanel
              questions={filteredQuestions}
              currentIndex={safeIndex}
              answers={answers}
              flaggedIds={flaggedIds}
              revealAnswers={instantCheck}
              onSelectIndex={(idx) => {
                setSwapDirection(null);
                onChangeIndex(idx);
              }}
            />
          </aside>
        </div>
      )}

      <MobileNavSheet
        open={mobileSheetOpen}
        title="Danh sách câu luyện tập"
        onClose={() => setMobileSheetOpen(false)}
      >
        <NavigatorPanel
          questions={filteredQuestions}
          currentIndex={safeIndex}
          answers={answers}
          flaggedIds={flaggedIds}
          revealAnswers={instantCheck}
          showHeader={false}
          onSelectIndex={(idx) => {
            setSwapDirection(null);
            onChangeIndex(idx);
            setMobileSheetOpen(false);
          }}
        />
      </MobileNavSheet>

      <ConfirmModal
        open={resetConfirmOpen}
        title="Xóa toàn bộ tiến độ luyện tập?"
        description="Thao tác này sẽ xóa các phương án đã chọn và các câu đã đánh dấu trong chế độ luyện tập. Lịch sử thi thử vẫn được giữ nguyên."
        confirmLabel="Xóa tiến độ"
        onConfirm={() => {
          onResetPractice();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </section>
  );
}
