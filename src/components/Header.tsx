import type { AppMode, ThemeMode } from "../types/quiz";
import { MoonIcon, SunIcon } from "./Icons";

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  totalCompleteCount: number;
}

const TABS: { id: AppMode; label: string }[] = [
  { id: "practice", label: "Luyện tập" },
  { id: "exam", label: "Thi thử" },
  { id: "bank", label: "Ngân hàng câu" },
];

export function Header({
  mode,
  onModeChange,
  theme,
  onToggleTheme,
  totalCompleteCount,
}: HeaderProps) {
  const activeIdx = TABS.findIndex((t) => t.id === mode);
  const leftPct = (activeIdx * 100) / TABS.length;
  const rightPct = ((TABS.length - 1 - activeIdx) * 100) / TABS.length;
  const clipPath = `inset(0 ${rightPct.toFixed(3)}% 0 ${leftPct.toFixed(3)}% round 6px)`;

  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="header-top-row">
          <div className="brand-block">
            <h1 className="brand-title">Kinh tế Vi mô</h1>
            <p className="brand-subtitle">
              Ngân hàng đề trắc nghiệm nguyên bản ({totalCompleteCount} câu hoàn chỉnh)
            </p>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={onToggleTheme}
            aria-pressed={theme === "dark"}
            aria-label={
              theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"
            }
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            <span>{theme === "dark" ? "Sáng" : "Tối"}</span>
          </button>
        </div>

        <nav aria-label="Chế độ làm bài" style={{ flexShrink: 0 }}>
          <div className="mode-tabs-wrap">
            <div className="mode-tabs-list">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={mode === tab.id ? "page" : undefined}
                  className="mode-tab-btn"
                  onClick={() => onModeChange(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mode-tabs-overlay" style={{ clipPath }} aria-hidden="true">
              {TABS.map((tab) => (
                <span key={tab.id} className="mode-tab-active-item">
                  {tab.label}
                </span>
              ))}
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
