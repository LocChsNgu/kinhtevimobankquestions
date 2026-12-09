import type { ExamConfig, ExamResultSummary, OptionKey, Question } from "../types/quiz";

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildExamQuestions(allQuestions: Question[], config: ExamConfig): Question[] {
  const pool = allQuestions.filter((q) => {
    if (!q.complete) return false;
    if (!config.includeUnmarked && q.answer === null) return false;
    return true;
  });

  const ordered = config.shuffleQuestions ? shuffleArray(pool) : pool;
  if (config.size === "all") return ordered;

  const limit = Number(config.size);
  return ordered.slice(0, Math.min(limit, ordered.length));
}

export function evaluateExam(
  questions: Question[],
  answers: Record<number, OptionKey>,
  elapsedSeconds: number
): ExamResultSummary {
  let gradableCount = 0;
  let unmarkedCount = 0;
  let answeredGradableCount = 0;
  let correctCount = 0;
  let wrongCount = 0;

  for (const q of questions) {
    if (q.answer === null) {
      unmarkedCount += 1;
      continue;
    }
    gradableCount += 1;
    const picked = answers[q.id];
    if (!picked) continue;
    answeredGradableCount += 1;
    if (picked === q.answer) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  const skippedGradableCount = gradableCount - answeredGradableCount;
  const accuracyPercent =
    gradableCount > 0 ? Math.round((correctCount / gradableCount) * 1000) / 10 : null;

  return {
    totalQuestions: questions.length,
    gradableCount,
    unmarkedCount,
    answeredGradableCount,
    correctCount,
    wrongCount,
    skippedGradableCount,
    accuracyPercent,
    elapsedSeconds,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];
