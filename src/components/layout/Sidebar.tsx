import React from "react"
import {
  Activity,
  GitBranch,
  LayoutGrid,
  Shield,
  Users,
  X,
} from "lucide-react"
import { CLUSTER_INFO } from "../../data/mockData"
import { cn } from "../../lib/format"
import { useDash } from "../../store/DashContext"
import type { HubId, PageId } from "../../types/dashboard"

export interface NavEntry {
  id: HubId
  label: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
}

/**
 * 5 clean, self-explanatory top-level hubs (all 11 detailed modules live inside clean tabs)
 */
export const NAV_ITEMS: NavEntry[] = [
  { id: "overview", label: "현황", subtitle: "장애 · 자원 · 러너 실시간 요약", icon: LayoutGrid },
  { id: "infra", label: "인프라 · 장애", subtitle: "인시던트 · 러너 · 스토리지", icon: Activity },
  { id: "cicd", label: "CI/CD · 코드", subtitle: "파이프라인 · 머지 리퀘스트 · 프로젝트", icon: GitBranch },
  { id: "team", label: "팀 · 생산성", subtitle: "생산성 레이더 · 커밋 활동", icon: Users },
  { id: "governance", label: "보안 · 권한", subtitle: "권한 결재 · 취약점 · 감사 로그", icon: Shield },
]

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean
  onCloseMobile: () => void
}) {
  const { activeHub, setActivePage, incidents, accessRequests } = useDash()

  const hasOpenS1 = incidents.some((i) => i.severity === "S1" && i.status !== "resolved")
  const pendingAccess = accessRequests.filter((r) => r.status === "pending").length

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)]">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between px-5 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => {
            setActivePage("overview")
            onCloseMobile()
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex size-6 items-center justify-center rounded-[5px] bg-[var(--text-primary)] text-[var(--bg-canvas)] font-mono text-[12px] font-bold">
            G
          </span>
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            GitLab Ops
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden flex size-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
          aria-label="메뉴 닫기"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Just 5 Spacious, Ultra-Clear Navigation Items */}
      <nav className="flex-1 px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeHub === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActivePage(item.id as PageId)
                onCloseMobile()
              }}
              className={cn(
                "w-full flex items-center justify-between rounded-[6px] px-3 py-2.5 text-[14px] transition-colors cursor-pointer",
                active
                  ? "bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] font-normal"
              )}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={cn(
                    "size-[16px] shrink-0",
                    active ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === "infra" && hasOpenS1 && (
                <span className="size-2 rounded-full bg-[#ef4444]" title="S1 장애 진행 중" />
              )}
              {item.id === "governance" && pendingAccess > 0 && (
                <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                  {pendingAccess}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Quiet Version Line */}
      <div className="px-5 py-3.5 border-t border-[var(--border-hairline)] font-mono text-[12px] text-[var(--text-muted)] flex items-center justify-between">
        <span className="truncate">v{CLUSTER_INFO.currentVersion}</span>
        <span>EE</span>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:block w-[224px] shrink-0 sticky top-0 h-screen">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} />
          <aside className="relative z-10 w-[244px] h-full">{content}</aside>
        </div>
      )}
    </>
  )
}
