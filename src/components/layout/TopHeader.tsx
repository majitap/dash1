import React, { useEffect, useRef, useState } from "react"
import { Bell, Menu, Moon, Radio, Search, Sun } from "lucide-react"
import { cn, fmtRelativeTime } from "../../lib/format"
import { useDash } from "../../store/DashContext"
import { NAV_ITEMS } from "./Sidebar"

export function TopHeader({ onOpenMobile }: { onOpenMobile: () => void }) {
  const {
    activePage,
    setActivePage,
    theme,
    toggleTheme,
    liveMode,
    toggleLiveMode,
    setCommandOpen,
    activities,
    incidents,
    accessRequests,
  } = useDash()

  const [notifOpen, setNotifOpen] = useState(false)
  const popRef = useRef<HTMLDivElement>(null)

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0]
  const unreadCount =
    incidents.filter((i) => i.status !== "resolved").length +
    accessRequests.filter((r) => r.status === "pending").length

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener("mousedown", onDocClick)
    return () => document.removeEventListener("mousedown", onDocClick)
  }, [])

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex h-full max-w-[1520px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden flex size-8 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] text-[var(--text-secondary)] cursor-pointer"
            aria-label="메뉴 열기"
          >
            <Menu className="size-4" />
          </button>

          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] truncate">
              {currentNav.label}
            </h1>
            <span className="hidden md:inline text-[var(--border-strong)]">/</span>
            <span className="hidden md:inline text-[12.5px] text-[var(--text-muted)] truncate">
              {currentNav.subtitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex items-center gap-2 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[12.5px] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)] transition-colors cursor-pointer"
          >
            <Search className="size-3.5" />
            <span className="hidden sm:inline">검색 · 이동</span>
            <kbd className="hidden sm:inline-flex items-center rounded-[3px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-1 font-mono text-[10.5px] text-[var(--text-muted)]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleLiveMode}
            title="실시간 텔레메트리 토글"
            className={cn(
              "hidden md:inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer",
              liveMode
                ? "border-emerald-700/25 bg-emerald-700/8 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
            )}
          >
            <Radio className={cn("size-3.5", liveMode && "animate-pulse")} />
            <span>{liveMode ? "실시간" : "고정"}</span>
          </button>

          <div className="relative" ref={popRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative flex size-8 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              aria-label="알림"
            >
              <Bell className="size-3.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-[4px] bg-[#c81e32] font-mono text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="animate-modal absolute right-0 mt-1.5 w-[340px] rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-lg overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-3.5 py-2.5">
                  <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                    운영 알림
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    미확인 {unreadCount}건
                  </span>
                </div>
                <div className="max-h-[320px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
                  {activities.slice(0, 6).map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false)
                        if (act.type === "incident") setActivePage("incidents")
                        else if (act.type === "access") setActivePage("users-access")
                        else if (act.type === "security") setActivePage("security-audit")
                        else if (act.type === "mr") setActivePage("merge-requests")
                        else setActivePage("pipelines")
                      }}
                      className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-[var(--bg-subtle)]/70 transition-colors cursor-pointer"
                    >
                      <span
                        className={cn(
                          "mt-1.5 size-1.5 shrink-0 rounded-full",
                          act.status === "critical" && "bg-rose-600",
                          act.status === "warning" && "bg-amber-600",
                          act.status === "good" && "bg-emerald-600",
                          act.status === "info" && "bg-[#1e4b7a]"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-medium text-[var(--text-primary)] leading-snug">
                          {act.title}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                          {act.target} · {fmtRelativeTime(act.minutesAgo)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex size-8 items-center justify-center rounded-[5px] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="테마 전환"
            title={theme === "light" ? "다크 모드로 전환" : "라이트 모드로 전환"}
          >
            {theme === "light" ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
          </button>

          <div className="hidden xl:flex items-center gap-2 pl-2 ml-1 border-l border-[var(--border-hairline)]">
            <span className="flex size-7 items-center justify-center rounded-[5px] bg-[#1e4b7a] text-[11px] font-semibold text-white">
              지원
            </span>
            <div className="leading-tight">
              <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">김지원</div>
              <div className="text-[11px] text-[var(--text-muted)]">플랫폼 리드</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
