import React from "react"
import { Menu, Moon, Search, Sun } from "lucide-react"
import { CLUSTER_INFO } from "../../data/mockData"
import { cn } from "../../lib/format"
import { useDash } from "../../store/DashContext"
import { NAV_ITEMS } from "./Sidebar"

export function TopHeader({ onOpenMobile }: { onOpenMobile: () => void }) {
  const { activeHub, theme, toggleTheme, liveMode, toggleLiveMode, setCommandOpen } = useDash()
  const current = NAV_ITEMS.find((n) => n.id === activeHub) || NAV_ITEMS[0]

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/92 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-2.5 min-w-0 text-[14px]">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden flex size-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label="메뉴 열기"
          >
            <Menu className="size-4" />
          </button>

          <span className="hidden sm:inline font-mono text-[13px] text-[var(--text-muted)]">
            {CLUSTER_INFO.instanceName}
          </span>
          <span className="hidden sm:inline text-[var(--border-strong)]">/</span>
          <span className="font-semibold text-[var(--text-primary)] truncate">{current.label}</span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex h-8 items-center gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Search className="size-3.5 text-[var(--text-muted)]" />
            <span className="hidden sm:inline">검색</span>
            <kbd className="font-mono text-[11px] text-[var(--text-muted)]">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={toggleLiveMode}
            className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-[13px] text-[var(--text-secondary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <span
              className={cn(
                "size-2 rounded-full",
                liveMode ? "bg-[#22c55e]" : "bg-[var(--text-muted)]"
              )}
            />
            <span>{liveMode ? "실시간" : "고정"}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex size-8 items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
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
