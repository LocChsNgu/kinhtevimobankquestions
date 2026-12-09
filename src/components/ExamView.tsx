import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  ExamConfig,
  ExamResultSummary,
  ExamSizePreset,
  ExamTimePreset,
  OptionKey,
  PersistedState,
  Question,
  QuestionChart,
} from "../types/quiz";
import { buildExamQuestions, evaluateExam, formatDuration } from "../utils/exam";
import { ConfirmModal } from "./ConfirmModal";
import { ClockIcon, GridIcon } from "./Icons";
import { MobileNavSheet } from "./MobileNavSheet";
import { NavigatorPanel } from "./NavigatorPanel";
import { QuestionCard } from "./QuestionCard";
import { EmptyState } from "./StatusViews";

interface ExamViewProps {
  questions: Question[];
  examHistory: PersistedState["examHistory"];
  onRecordHistory: (entry: PersistedState["examHistory"][number]) => void;
  onOpenChart: (chart: QuestionChart) => void;
  onToast: (message: string) => void;
}

type ExamStage = "setup" | "active" | "result";
type ReviewFilter = "all" | "wrong" | "correct" | "skipped" | "unmarked";

export function ExamView({
  questions,
  examHistory,
  onRecordHistory,
  onOpenChart,
  onToast,
}: ExamViewProps) {
  const [stage, setStage] = useState<ExamStage>("setup");

  // Setup configuration
  const [size, setSize] = useState<ExamSizePreset>("40");
  const [timePreset, setTimePreset] = useState<ExamTimePreset>("45");
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [includeUnmarked, setIncludeUnmarked] = useState(false);

  // Active exam state
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, OptionKey>>({});
  const [flaggedIds, setFlaggedIds] = useState<Set<number>>(new Set());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swapDirection, setSwapDirection] = useState<"next" | "prev" | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);

  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Result state
  const [resultSummary, setResultSummary] = useState<ExamResultSummary | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [reviewIndex, setReviewIndex] = useState(0);

  const completeCount = useMemo(() => questions.filter((q) => q.complete).length, [questions]);
  const markedCompleteCount = useMemo(
    () => questions.filter((q) => q.complete && q.answer !== null).length,
    [questions]
  );

  const finalizeExam = useCallback(
    (autoSubmitted = false) => {
      const actualElapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const summary = evaluateExam(examQuestions, answers, actualElapsed);
      setResultSummary(summary);
      setReviewFilter("all");
      setReviewIndex(0);
      setSubmitConfirmOpen(false);
      setMobileSheetOpen(false);
      setStage("result");

      onRecordHistory({
        id: String(Date.now()),
        completedAt: Date.now(),
        totalQuestions: summary.totalQuestions,
        correctCount: summary.correctCount,
        gradableCount: summary.gradableCount,
        accuracyPercent: summary.accuracyPercent,
        elapsedSeconds: summary.elapsedSeconds,
      });

      onToast(autoSubmitted ? "Hết giờ làm bài, hệ thống đã tự nộp bài." : "Đã nộp bài thi.");
    },
    [startedAt, examQuestions, answers, onRecordHistory, onToast]
  );

  // Accurate clock tick based on wall-clock delta
  useEffect(() => {
    if (stage !== "active") return;

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setElapsedSeconds(elapsed);
      if (durationSeconds !== null && elapsed >= durationSeconds) {
        finalizeExam(true);
      }
    };

    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [stage, startedAt, durationSeconds, finalizeExam]);

  const startExam = () => {
    const config: ExamConfig = {
      size,
      durationMinutes: timePreset === "unlimited" ? null : Number(timePreset),
      shuffleQuestions,
      includeUnmarked,
    };
    const built = buildExamQuestions(questions, config);
    if (built.length === 0) {
      onToast("Không tìm thấy câu hỏi phù hợp để tạo đề.");
      return;
    }

    setExamQuestions(built);
    setAnswers({});
    setFlaggedIds(new Set());
    setCurrentIndex(0);
    setSwapDirection(null);
    setResultSummary(null);
    setStartedAt(Date.now());
    setElapsedSeconds(0);
    setDurationSeconds(config.durationMinutes !== null ? config.durationMinutes * 60 : null);
    setStage("active");
  };

  // Keyboard navigation during active exam
  useEffect(() => {
    if (stage !== "active" || submitConfirmOpen || mobileSheetOpen) return;
    const activeQ = examQuestions[currentIndex];
    if (!activeQ) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const keyUpper = e.key.toUpperCase();
      const numMap: Record<string, OptionKey> = { "1": "A", "2": "B", "3": "C", "4": "D" };
      if (keyUpper === "A" || keyUpper === "B" || keyUpper === "C" || keyUpper === "D") {
        if (activeQ.options[keyUpper as OptionKey]) {
          setAnswers((prev) => ({ ...prev, [activeQ.id]: keyUpper as OptionKey }));
        }
      } else if (numMap[e.key]) {
        const mapped = numMap[e.key];
        if (activeQ.options[mapped]) {
          setAnswers((prev) => ({ ...prev, [activeQ.id]: mapped }));
        }
      } else if (e.key === "ArrowRight" && currentIndex < examQuestions.length - 1) {
        setSwapDirection(null);
        setCurrentIndex((i) => i + 1);
      } else if (e.key === "ArrowLeft" && currentIndex > 0) {
        setSwapDirection(null);
        setCurrentIndex((i) => i - 1);
      } else if (keyUpper === "F") {
        setFlaggedIds((prev) => {
          const next = new Set(prev);
          if (next.has(activeQ.id)) next.delete(activeQ.id);
          else next.add(activeQ.id);
          return next;
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, submitConfirmOpen, mobileSheetOpen, examQuestions, currentIndex]);

  const filteredReviewQuestions = useMemo(() => {
    if (stage !== "result") return [];
    return examQuestions.filter((q) => {
      const picked = answers[q.id];
      if (reviewFilter === "wrong") {
        return Boolean(picked && q.answer !== null && picked !== q.answer);
      }
      if (reviewFilter === "correct") {
        return Boolean(picked && q.answer !== null && picked === q.answer);
      }
      if (reviewFilter === "skipped") {
        return !picked && q.answer !== null;
      }
      if (reviewFilter === "unmarked") {
        return q.answer === null;
      }
      return true;
    });
  }, [stage, examQuestions, answers, reviewFilter]);

  if (stage === "setup") {
    const previewCount =
      size === "all"
        ? includeUnmarked
          ? completeCount
          : markedCompleteCount
        : Math.min(Number(size), includeUnmarked ? completeCount : markedCompleteCount);

    return (
      <section aria-label="Thiết lập đề thi thử">
        <div className="setup-grid">
          <div className="paper-card">
            <h2 style={{ margin: "0 0 8px", fontFamily: "var(--font-serif)", fontSize: "1.375rem" }}>
              Thiết lập bài thi thử tính giờ
            </h2>
            <p style={{ margin: "0 0 22px", color: "var(--ink-secondary)" }}>
              Tạo đề thi ngẫu nhiên hoặc theo thứ tự nguyên bản từ {completeCount} câu hoàn chỉnh
              trong tài liệu gốc.
            </p>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 600, marginBottom: 10 }}>Số lượng câu hỏi</div>
              <div className="preset-row" role="group" aria-label="Chọn số lượng câu hỏi">
                {(
                  [
                    { value: "40", label: "40 câu" },
                    { value: "60", label: "60 câu" },
                    { value: "all", label: `Tất cả (${includeUnmarked ? completeCount : markedCompleteCount} câu)` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className="preset-btn"
                    aria-pressed={size === item.value}
                    onClick={() => {
                      setSize(item.value);
                      if (item.value === "40") setTimePreset("45");
                      if (item.value === "60") setTimePreset("60");
                      if (item.value === "all") setTimePreset("unlimited");
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 600, marginBottom: 10 }}>Thời gian làm bài</div>
              <div className="preset-row" role="group" aria-label="Chọn thời gian làm bài">
                {(
                  [
                    { value: "45", label: "45 phút" },
                    { value: "60", label: "60 phút" },
                    { value: "90", label: "90 phút" },
                    { value: "unlimited", label: "Không giới hạn" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className="preset-btn"
                    aria-pressed={timePreset === item.value}
                    onClick={() => setTimePreset(item.value)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 36 }}>
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  style={{ width: 18, height: 18 }}
                />
                <span>Trộn ngẫu nhiên thứ tự câu hỏi trong đề</span>
              </label>

              <label style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 36 }}>
                <input
                  type="checkbox"
                  checked={includeUnmarked}
                  onChange={(e) => setIncludeUnmarked(e.target.checked)}
                  style={{ width: 18, height: 18 }}
                />
                <span>
                  Bao gồm 13 câu chưa có đáp án khoanh trong bản scan (không tính vào mẫu số điểm)
                </span>
              </label>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-primary" onClick={startExam}>
                Bắt đầu làm đề ({previewCount} câu)
              </button>
              <span style={{ fontSize: "0.875rem", color: "var(--ink-secondary)" }}>
                Đáp án chỉ hiện sau khi bạn bấm Nộp bài.
              </span>
            </div>
          </div>

          <aside className="paper-card" aria-label="Lịch sử làm đề gần đây">
            <h3 style={{ margin: "0 0 12px", fontFamily: "var(--font-serif)", fontSize: "1.125rem" }}>
              Lịch sử thi thử
            </h3>
            {examHistory.length === 0 ? (
              <p style={{ margin: 0, fontSize: "0.9375rem", color: "var(--ink-secondary)" }}>
                Chưa có lượt thi nào được lưu trên trình duyệt này. Hoàn thành một đề thi để xem kết
                quả tại đây.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {examHistory.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "var(--radius-md)",
                      background: "var(--bg-canvas)",
                      border: "1px solid var(--border)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div className="tabular-nums" style={{ fontWeight: 700 }}>
                        {item.correctCount}/{item.gradableCount} câu đúng
                        {item.accuracyPercent !== null ? ` (${item.accuracyPercent}%)` : ""}
                      </div>
                      <div style={{ fontSize: "0.8125rem", color: "var(--ink-secondary)" }}>
                        {item.totalQuestions} câu · {formatDuration(item.elapsedSeconds)}
                      </div>
                    </div>
                    <span className="tabular-nums" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
                      {new Date(item.completedAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </section>
    );
  }

  if (stage === "active") {
    const activeQ = examQuestions[currentIndex];
    const answeredCount = Object.keys(answers).length;
    const unansweredCount = examQuestions.length - answeredCount;
    const remainingSeconds =
      durationSeconds !== null ? Math.max(0, durationSeconds - elapsedSeconds) : null;
    const isLowTime = remainingSeconds !== null && remainingSeconds <= 300;
    const progressFraction =
      examQuestions.length > 0 ? answeredCount / examQuestions.length : 0;

    return (
      <section aria-label="Đang làm bài thi thử">
        <div className="toolbar-strip">
          <div className="toolbar-group">
            <span
              className="status-badge tabular-nums"
              style={{
                background: isLowTime ? "var(--wrong-bg)" : "var(--bg-recessed)",
                color: isLowTime ? "var(--wrong-ink)" : "var(--ink-primary)",
                borderColor: isLowTime ? "var(--wrong-border)" : "var(--border)",
                fontSize: "0.9375rem",
                padding: "6px 12px",
              }}
            >
              <ClockIcon />
              {remainingSeconds !== null
                ? `Còn lại: ${formatDuration(remainingSeconds)}`
                : `Đã làm: ${formatDuration(elapsedSeconds)}`}
            </span>

            <span className="tabular-nums" style={{ fontSize: "0.9375rem", color: "var(--ink-secondary)" }}>
              Đã chọn: <strong>{answeredCount}/{examQuestions.length}</strong>
            </span>
          </div>

          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setSubmitConfirmOpen(true)}
            >
              Nộp bài
            </button>
          </div>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-label="Số câu đã trả lời"
          aria-valuemin={0}
          aria-valuemax={examQuestions.length}
          aria-valuenow={answeredCount}
        >
          <div
            className="progress-fill"
            style={{ transform: `scaleX(${progressFraction})` }}
          />
        </div>

        <div className="workbench-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
            <div className="mobile-nav-trigger-bar">
              <span className="tabular-nums" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                Câu {currentIndex + 1}/{examQuestions.length} (Gốc: Câu {activeQ.number})
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setMobileSheetOpen(true)}
              >
                <GridIcon />
                <span>Danh sách câu</span>
              </button>
            </div>

            <QuestionCard
              question={activeQ}
              displayPosition={currentIndex + 1}
              totalInList={examQuestions.length}
              selectedOption={answers[activeQ.id]}
              isFlagged={flaggedIds.has(activeQ.id)}
              showFeedback={false}
              swapDirection={swapDirection}
              onAnimationClear={() => setSwapDirection(null)}
              onSelectOption={(key) => setAnswers((prev) => ({ ...prev, [activeQ.id]: key }))}
              onToggleFlag={() =>
                setFlaggedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(activeQ.id)) next.delete(activeQ.id);
                  else next.add(activeQ.id);
                  return next;
                })
              }
              hasPrev={currentIndex > 0}
              hasNext={currentIndex < examQuestions.length - 1}
              onPrev={() => {
                if (currentIndex > 0) {
                  setSwapDirection("prev");
                  setCurrentIndex((i) => i - 1);
                }
              }}
              onNext={() => {
                if (currentIndex < examQuestions.length - 1) {
                  setSwapDirection("next");
                  setCurrentIndex((i) => i + 1);
                }
              }}
              onOpenChart={onOpenChart}
              showKeyboardHint
            />
          </div>

          <aside className="navigator-sidebar" aria-label="Phiếu tô đáp án">
            <NavigatorPanel
              questions={examQuestions}
              currentIndex={currentIndex}
              answers={answers}
              flaggedIds={flaggedIds}
              revealAnswers={false}
              onSelectIndex={(idx) => {
                setSwapDirection(null);
                setCurrentIndex(idx);
              }}
            />
          </aside>
        </div>

        <MobileNavSheet
          open={mobileSheetOpen}
          title="Phiếu điều hướng bài thi"
          onClose={() => setMobileSheetOpen(false)}
        >
          <NavigatorPanel
            questions={examQuestions}
            currentIndex={currentIndex}
            answers={answers}
            flaggedIds={flaggedIds}
            revealAnswers={false}
            showHeader={false}
            onSelectIndex={(idx) => {
              setSwapDirection(null);
              setCurrentIndex(idx);
              setMobileSheetOpen(false);
            }}
          />
        </MobileNavSheet>

        <ConfirmModal
          open={submitConfirmOpen}
          title="Xác nhận nộp bài thi?"
          description={`Bạn đã chọn ${answeredCount}/${examQuestions.length} câu (còn ${unansweredCount} câu bỏ trống). Sau khi nộp, hệ thống sẽ đối chiếu ngay với đáp án khoanh trong bản scan.`}
          confirmLabel="Nộp bài ngay"
          onConfirm={() => finalizeExam(false)}
          onCancel={() => setSubmitConfirmOpen(false)}
        />
      </section>
    );
  }

  // Stage: result
  const safeReviewIdx =
    filteredReviewQuestions.length === 0
      ? 0
      : Math.min(reviewIndex, filteredReviewQuestions.length - 1);
  const reviewQuestion = filteredReviewQuestions[safeReviewIdx] ?? null;

  return (
    <section aria-label="Kết quả bài thi thử">
      {resultSummary && (
        <div className="paper-card" style={{ marginBottom: 24 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 16,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 6px", fontFamily: "var(--font-serif)", fontSize: "1.375rem" }}>
                Kết quả đối chiếu bản scan
              </h2>
              <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
                Thời gian làm bài: <strong className="tabular-nums">{formatDuration(resultSummary.elapsedSeconds)}</strong>
                {resultSummary.unmarkedCount > 0 &&
                  ` · ${resultSummary.unmarkedCount} câu chưa có đáp án trong bản scan không tính vào điểm`}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setStage("setup")}
            >
              Tạo đề thi mới
            </button>
          </div>

          <div className="summary-metrics">
            <div className="metric-box">
              <div className="metric-value tabular-nums" style={{ color: "var(--correct-ink)" }}>
                {resultSummary.correctCount}/{resultSummary.gradableCount}
              </div>
              <div className="metric-label">Số câu đúng</div>
            </div>
            <div className="metric-box">
              <div className="metric-value tabular-nums">
                {resultSummary.accuracyPercent !== null ? `${resultSummary.accuracyPercent}%` : "0%"}
              </div>
              <div className="metric-label">Tỷ lệ chính xác</div>
            </div>
            <div className="metric-box">
              <div className="metric-value tabular-nums" style={{ color: "var(--wrong-ink)" }}>
                {resultSummary.wrongCount}
              </div>
              <div className="metric-label">Câu làm sai</div>
            </div>
            <div className="metric-box">
              <div className="metric-value tabular-nums">
                {resultSummary.skippedGradableCount}
              </div>
              <div className="metric-label">Câu bỏ trống</div>
            </div>
          </div>

          <div className="preset-row" role="group" aria-label="Lọc câu khi xem lại">
            {(
              [
                { value: "all", label: `Tất cả (${examQuestions.length})` },
                { value: "wrong", label: `Làm sai (${resultSummary.wrongCount})` },
                { value: "correct", label: `Làm đúng (${resultSummary.correctCount})` },
                { value: "skipped", label: `Bỏ trống (${resultSummary.skippedGradableCount})` },
                ...(resultSummary.unmarkedCount > 0
                  ? [
                      {
                        value: "unmarked" as const,
                        label: `Chưa có đáp án scan (${resultSummary.unmarkedCount})`,
                      },
                    ]
                  : []),
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                className="preset-btn"
                aria-pressed={reviewFilter === tab.value}
                onClick={() => {
                  setReviewFilter(tab.value);
                  setReviewIndex(0);
                  setSwapDirection(null);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!reviewQuestion ? (
        <EmptyState
          title="Không có câu nào trong nhóm xem lại này"
          description="Thử chuyển sang mục khác để kiểm tra chi tiết từng câu trong bài vừa làm."
          actionLabel="Xem tất cả câu"
          onAction={() => {
            setReviewFilter("all");
            setReviewIndex(0);
          }}
        />
      ) : (
        <div className="workbench-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 14, minWidth: 0 }}>
            <div className="mobile-nav-trigger-bar">
              <span className="tabular-nums" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                Xem lại {safeReviewIdx + 1}/{filteredReviewQuestions.length} (Câu {reviewQuestion.number})
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setMobileSheetOpen(true)}
              >
                <GridIcon />
                <span>Danh sách câu</span>
              </button>
            </div>

            <QuestionCard
              question={reviewQuestion}
              displayPosition={safeReviewIdx + 1}
              totalInList={filteredReviewQuestions.length}
              selectedOption={answers[reviewQuestion.id]}
              isFlagged={flaggedIds.has(reviewQuestion.id)}
              showFeedback
              disabledSelection
              swapDirection={swapDirection}
              onAnimationClear={() => setSwapDirection(null)}
              onSelectOption={() => {}}
              onToggleFlag={() =>
                setFlaggedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(reviewQuestion.id)) next.delete(reviewQuestion.id);
                  else next.add(reviewQuestion.id);
                  return next;
                })
              }
              hasPrev={safeReviewIdx > 0}
              hasNext={safeReviewIdx < filteredReviewQuestions.length - 1}
              onPrev={() => {
                if (safeReviewIdx > 0) {
                  setSwapDirection("prev");
                  setReviewIndex(safeReviewIdx - 1);
                }
              }}
              onNext={() => {
                if (safeReviewIdx < filteredReviewQuestions.length - 1) {
                  setSwapDirection("next");
                  setReviewIndex(safeReviewIdx + 1);
                }
              }}
              onOpenChart={onOpenChart}
            />
          </div>

          <aside className="navigator-sidebar" aria-label="Danh sách câu xem lại">
            <NavigatorPanel
              questions={filteredReviewQuestions}
              currentIndex={safeReviewIdx}
              answers={answers}
              flaggedIds={flaggedIds}
              revealAnswers
              onSelectIndex={(idx) => {
                setSwapDirection(null);
                setReviewIndex(idx);
              }}
              title="Chi tiết bài thi"
            />
          </aside>
        </div>
      )}

      <MobileNavSheet
        open={mobileSheetOpen}
        title="Chi tiết các câu đã làm"
        onClose={() => setMobileSheetOpen(false)}
      >
        <NavigatorPanel
          questions={filteredReviewQuestions}
          currentIndex={safeReviewIdx}
          answers={answers}
          flaggedIds={flaggedIds}
          revealAnswers
          showHeader={false}
          onSelectIndex={(idx) => {
            setSwapDirection(null);
            setReviewIndex(idx);
            setMobileSheetOpen(false);
          }}
        />
      </MobileNavSheet>
    </section>
  );
}
