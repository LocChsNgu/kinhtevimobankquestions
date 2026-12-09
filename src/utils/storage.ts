import type { PersistedState, ThemeMode } from "../types/quiz";

const STORAGE_KEY = "kinh_te_vi_mo_mock_test_v1";

export const DEFAULT_PERSISTED_STATE: PersistedState = {
  theme: "light",
  practiceAnswers: {},
  practiceFlagged: [],
  practiceIndex: 0,
  practiceInstantCheck: true,
  examHistory: [],
};

export function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const theme: ThemeMode = parsed.theme === "dark" ? "dark" : "light";
    return {
      theme,
      practiceAnswers:
        parsed.practiceAnswers && typeof parsed.practiceAnswers === "object"
          ? parsed.practiceAnswers
          : {},
      practiceFlagged: Array.isArray(parsed.practiceFlagged) ? parsed.practiceFlagged : [],
      practiceIndex:
        typeof parsed.practiceIndex === "number" && parsed.practiceIndex >= 0
          ? parsed.practiceIndex
          : 0,
      practiceInstantCheck:
        typeof parsed.practiceInstantCheck === "boolean" ? parsed.practiceInstantCheck : true,
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode restrictions safely.
  }
}
