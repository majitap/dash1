import React from "react"
import { Menu, Moon, Search, Sun } from "lucide-react"
import { cn } from "../../lib/format"
import { useDash } from "../../store/DashContext"

export function TopHeader({ onOpenMobile }: { onOpenMobile: () => void }) {
  const { theme, toggleTheme, liveMode, toggleLiveMode, setCommandOpen } = useDash()

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-3 flex-1 max-w-sm">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden flex size-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="메뉴 열기"
          >
            <Menu className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
          >
            <Search className="size-3.5 shrink-0" />
            <span className="flex-1 text-left">프로젝트, 파이프라인, 메뉴 검색...</span>
            <kbd className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)]">⌘K</kbd>
          </button>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={toggleLiveMode}
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                liveMode ? "bg-emerald-500" : "bg-slate-400"
              )}
            />
            <span>{liveMode ? "자동 갱신 중" : "갱신 일시정지"}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex size-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="테마 전환"
            title={theme === "light" ? "다크 모드" : "라이트 모드"}
          >
            {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </button>
        </div>
      </div>
    </header>
  )
}
