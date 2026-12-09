import { useCallback, useEffect, useMemo, useState } from "react";
import { ChartModal } from "./components/ChartModal";
import { Header } from "./components/Header";
import { PracticeView } from "./components/PracticeView";
import { ExamView } from "./components/ExamView";
import { QuestionBankView } from "./components/QuestionBankView";
import { ErrorState, LoadingState } from "./components/StatusViews";
import { Toast } from "./components/Toast";
import type {
  AppMode,
  OptionKey,
  PersistedState,
  QuestionChart,
  QuestionDataset,
} from "./types/quiz";
import { loadPersistedState, savePersistedState } from "./utils/storage";

type LoadStatus = "loading" | "ready" | "error";

export function App() {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadPersistedState());
  const [mode, setMode] = useState<AppMode>("practice");
  const [dataset, setDataset] = useState<QuestionDataset | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [activeChart, setActiveChart] = useState<QuestionChart | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const fetchDataset = useCallback(async () => {
    setLoadStatus("loading");
    setErrorMsg("");
    try {
      const res = await fetch("/data/questions.json");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: Không thể đọc file dữ liệu câu hỏi.`);
      }
      const data = (await res.json()) as QuestionDataset;
      if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("Dữ liệu câu hỏi rỗng hoặc không đúng định dạng.");
      }
      setDataset(data);
      setLoadStatus("ready");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi tải ngân hàng câu hỏi."
      );
      setLoadStatus("error");
    }
  }, []);

  useEffect(() => {
    void fetchDataset();
  }, [fetchDataset]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", persisted.theme);
    savePersistedState(persisted);
  }, [persisted]);

  const flaggedSet = useMemo(() => new Set(persisted.practiceFlagged), [persisted.practiceFlagged]);

  const handleToggleTheme = () => {
    setPersisted((prev) => ({
      ...prev,
      theme: prev.theme === "light" ? "dark" : "light",
    }));
  };

  const handleSelectPracticeAnswer = useCallback((questionId: number, key: OptionKey) => {
    setPersisted((prev) => ({
      ...prev,
      practiceAnswers: { ...prev.practiceAnswers, [questionId]: key },
    }));
  }, []);

  const handleToggleFlag = useCallback((questionId: number) => {
    setPersisted((prev) => {
      const exists = prev.practiceFlagged.includes(questionId);
      return {
        ...prev,
        practiceFlagged: exists
          ? prev.practiceFlagged.filter((id) => id !== questionId)
          : [...prev.practiceFlagged, questionId],
      };
    });
  }, []);

  const handleResetPractice = useCallback(() => {
    setPersisted((prev) => ({
      ...prev,
      practiceAnswers: {},
      practiceFlagged: [],
      practiceIndex: 0,
    }));
    setToastMsg("Đã xóa toàn bộ tiến độ luyện tập.");
  }, []);

  const handleRecordHistory = useCallback((entry: PersistedState["examHistory"][number]) => {
    setPersisted((prev) => ({
      ...prev,
      examHistory: [entry, ...prev.examHistory].slice(0, 20),
    }));
  }, []);

  const handleModeChange = useCallback((nextMode: AppMode) => {
    setMode(nextMode);
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="app-shell">
      <a href="#main-workspace" className="skip-link">
        Chuyển tới nội dung chính
      </a>

      <Header
        mode={mode}
        onModeChange={handleModeChange}
        theme={persisted.theme}
        onToggleTheme={handleToggleTheme}
        totalCompleteCount={dataset?.metadata.completeCount ?? 250}
      />

      <main id="main-workspace" className="main-content">
        <div className="container">
          {loadStatus === "loading" && <LoadingState />}
          {loadStatus === "error" && (
            <ErrorState message={errorMsg} onRetry={() => void fetchDataset()} />
          )}
          {loadStatus === "ready" && dataset && (
            <>
              {mode === "practice" && (
                <PracticeView
                  questions={dataset.questions}
                  answers={persisted.practiceAnswers}
                  flaggedIds={flaggedSet}
                  currentIndex={persisted.practiceIndex}
                  instantCheck={persisted.practiceInstantCheck}
                  onSelectAnswer={handleSelectPracticeAnswer}
                  onToggleFlag={handleToggleFlag}
                  onChangeIndex={(index) =>
                    setPersisted((prev) => ({ ...prev, practiceIndex: index }))
                  }
                  onToggleInstantCheck={(val) =>
                    setPersisted((prev) => ({ ...prev, practiceInstantCheck: val }))
                  }
                  onResetPractice={handleResetPractice}
                  onOpenChart={setActiveChart}
                />
              )}

              {mode === "exam" && (
                <ExamView
                  questions={dataset.questions}
                  examHistory={persisted.examHistory}
                  onRecordHistory={handleRecordHistory}
                  onOpenChart={setActiveChart}
                  onToast={setToastMsg}
                />
              )}

              {mode === "bank" && (
                <QuestionBankView
                  metadata={dataset.metadata}
                  questions={dataset.questions}
                  flaggedIds={flaggedSet}
                  onToggleFlag={handleToggleFlag}
                  onOpenChart={setActiveChart}
                />
              )}
            </>
          )}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            Nguồn trích xuất nguyên bản: <strong>scanned.pdf</strong> (27 trang scan, trang in 1-30,
            thiếu trang 22-24).
          </span>
          <span>
            Dữ liệu giữ nguyên văn bản gốc; {dataset?.metadata.unmarkedCount ?? 13} câu chưa khoanh
            đáp án trong bản scan được đánh dấu riêng.
          </span>
        </div>
      </footer>

      <ChartModal chart={activeChart} onClose={() => setActiveChart(null)} />
      <Toast message={toastMsg} onDismiss={() => setToastMsg(null)} />
    </div>
  );
}

export default App;
