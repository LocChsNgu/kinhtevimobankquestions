export type OptionKey = "A" | "B" | "C" | "D";

export type AnswerStatus = "marked" | "unmarked" | "incomplete";

export interface QuestionTable {
  caption: string | null;
  headers: string[];
  rows: string[][];
}

export interface QuestionChart {
  src: string;
  caption: string;
  width: number;
  height: number;
}

export interface Question {
  id: number;
  number: number;
  printedPage: number;
  pdfPage: number;
  stem: string;
  options: Partial<Record<OptionKey, string>>;
  answer: OptionKey | null;
  answerStatus: AnswerStatus;
  crossedOut: OptionKey[];
  complete: boolean;
  incompleteReason?: string;
  table: QuestionTable | null;
  chart: QuestionChart | null;
  sharedContext: string | null;
}

export interface DatasetMetadata {
  title: string;
  sourceFile: string;
  totalPdfPages: number;
  printedPageRange: string;
  missingPages: number[];
  missingQuestionNumbers: string;
  totalExtractedEntries: number;
  completeCount: number;
  markedCount: number;
  unmarkedCount: number;
  incompleteCount: number;
}

export interface QuestionDataset {
  metadata: DatasetMetadata;
  questions: Question[];
}

export type AppMode = "practice" | "exam" | "bank";

export type ThemeMode = "light" | "dark";

export type PracticeFilter = "all" | "unanswered" | "flagged" | "wrong" | "media" | "unmarked";

export type ExamSizePreset = "40" | "60" | "all";

export type ExamTimePreset = "45" | "60" | "90" | "unlimited";

export interface ExamConfig {
  size: ExamSizePreset;
  durationMinutes: number | null;
  shuffleQuestions: boolean;
  includeUnmarked: boolean;
}

export interface ExamSession {
  id: string;
  startedAt: number;
  completedAt: number | null;
  config: ExamConfig;
  questionIds: number[];
  answers: Record<number, OptionKey>;
  flaggedIds: number[];
}

export interface ExamResultSummary {
  totalQuestions: number;
  gradableCount: number;
  unmarkedCount: number;
  answeredGradableCount: number;
  correctCount: number;
  wrongCount: number;
  skippedGradableCount: number;
  accuracyPercent: number | null;
  elapsedSeconds: number;
}

export interface PersistedState {
  theme: ThemeMode;
  practiceAnswers: Record<number, OptionKey>;
  practiceFlagged: number[];
  practiceIndex: number;
  practiceInstantCheck: boolean;
  examHistory: {
    id: string;
    completedAt: number;
    totalQuestions: number;
    correctCount: number;
    gradableCount: number;
    accuracyPercent: number | null;
    elapsedSeconds: number;
  }[];
}
