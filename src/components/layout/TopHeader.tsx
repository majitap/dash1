import React, { useEffect, useRef, useState } from "react"
import {
  Bell,
  Menu,
  Moon,
  Radio,
  Search,
  Sun,
} from "lucide-react"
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
    <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/82 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile trigger + Context Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden flex size-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
            aria-label="메뉴 열기"
          >
            <Menu className="size-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[16.5px] font-bold tracking-[-0.02em] text-[var(--text-primary)] truncate">
                {currentNav.label}
              </h1>
              <span className="hidden md:inline-block text-[var(--border-strong)]">/</span>
              <p className="hidden md:block text-[13px] text-[var(--text-muted)] truncate">
                {currentNav.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Search, Live toggle, Notifications, Theme, User */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] text-[var(--text-muted)] shadow-2xs hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)] transition-all cursor-pointer"
          >
            <Search className="size-3.5" />
            <span className="hidden sm:inline">빠른 검색 · 이동...</span>
            <kbd className="hidden sm:inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={toggleLiveMode}
            title="실시간 텔레메트리 토글"
            className={cn(
              "hidden md:inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12.5px] font-semibold transition-all cursor-pointer",
              liveMode
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
            )}
          >
            <Radio className={cn("size-3.5", liveMode && "animate-pulse")} />
            <span>{liveMode ? "실시간" : "일시정지"}</span>
          </button>

          {/* Notifications */}
          <div className="relative" ref={popRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative flex size-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
              aria-label="알림"
            >
              <Bell className="size-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="animate-modal absolute right-0 mt-2 w-[340px] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
                  <span className="text-[13.5px] font-bold text-[var(--text-primary)]">
                    운영 알림 · 최근 이벤트
                  </span>
                  <span className="text-[11.5px] font-semibold text-indigo-600 dark:text-indigo-400">
                    미확인 {unreadCount}건
                  </span>
                </div>
                <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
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
                      className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-[var(--bg-subtle)]/70 transition-colors cursor-pointer"
                    >
                      <span
                        className={cn(
                          "mt-1.5 size-2 shrink-0 rounded-full",
                          act.status === "critical" && "bg-rose-500",
                          act.status === "warning" && "bg-amber-500",
                          act.status === "good" && "bg-emerald-500",
                          act.status === "info" && "bg-indigo-500"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
                          {act.title}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                          {act.target} · {fmtRelativeTime(act.minutesAgo)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex size-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
            aria-label="테마 전환"
            title={theme === "light" ? "다크 모드로 전환" : "라이트 모드로 전환"}
          >
            {theme === "light" ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </button>

          {/* Operator Profile */}
          <div className="hidden xl:flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1 pl-1.5 pr-3">
            <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#4F46E5] to-[#6366F1] text-[11.5px] font-bold text-white">
              지원
            </span>
            <div className="leading-tight">
              <div className="text-[12.5px] font-bold text-[var(--text-primary)]">김지원</div>
              <div className="text-[11px] text-[var(--text-muted)]">플랫폼 리드</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
