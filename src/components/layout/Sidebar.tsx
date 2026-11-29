import React from "react"
import { X } from "lucide-react"
import { CLUSTER_INFO } from "../../data/mockData"
import { cn } from "../../lib/format"
import { useDash } from "../../store/DashContext"
import type { PageId } from "../../types/dashboard"

export interface NavEntry {
  id: PageId
  label: string
  subtitle: string
  group: "모니터링" | "엔지니어링" | "운영 · 관리"
}

export const NAV_ITEMS: NavEntry[] = [
  { id: "overview", label: "개요", subtitle: "장애 현황 · 자원 사용률 · 러너 가동률", group: "모니터링" },
  { id: "incidents", label: "인시던트", subtitle: "장애 대응 · 90일 가용성", group: "모니터링" },
  { id: "runners", label: "러너 클러스터", subtitle: "러너 가동률 · 실행기 제어", group: "모니터링" },
  { id: "pipelines", label: "파이프라인", subtitle: "CI/CD 추이 · 스테이지 로그", group: "모니터링" },

  { id: "impact", label: "생산성 · 기여", subtitle: "팀·개인 프로덕션 기여 분석", group: "엔지니어링" },
  { id: "merge-requests", label: "머지 리퀘스트", subtitle: "코드 리뷰 대기열 · 리드타임", group: "엔지니어링" },
  { id: "commits", label: "커밋", subtitle: "커밋 리더보드 · 시간대 패턴", group: "엔지니어링" },
  { id: "projects", label: "프로젝트", subtitle: "저장소 카탈로그 · 언어 구성", group: "엔지니어링" },

  { id: "users-access", label: "사용자 · 권한", subtitle: "계정 · 2FA · 접근 결재", group: "운영 · 관리" },
  { id: "security-audit", label: "보안 · 감사", subtitle: "취약점 · 감사 로그", group: "운영 · 관리" },
  { id: "storage-upgrade", label: "스토리지 · 업그레이드", subtitle: "용량 정리 · 버전 계획", group: "운영 · 관리" },
]

const GROUPS: NavEntry["group"][] = ["모니터링", "엔지니어링", "운영 · 관리"]

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean
  onCloseMobile: () => void
}) {
  const { activePage, setActivePage, incidents, accessRequests } = useDash()

  const hasOpenS1 = incidents.some((i) => i.severity === "S1" && i.status !== "resolved")
  const pendingAccess = accessRequests.filter((r) => r.status === "pending").length

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)]">
      {/* Minimal Stripe / Toss Brand Header */}
      <div className="flex h-14 items-center justify-between px-5">
        <button
          type="button"
          onClick={() => {
            setActivePage("overview")
            onCloseMobile()
          }}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <span className="text-[15px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
            GitLab Ops
          </span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {CLUSTER_INFO.currentVersion}
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden flex size-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          aria-label="메뉴 닫기"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Text-First Quiet Navigation — zero icon clutter */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-6">
        {GROUPS.map((group) => (
          <div key={group}>
            <div className="px-2.5 mb-1.5 text-[11.5px] font-medium text-[var(--text-muted)]">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const active = activePage === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActivePage(item.id)
                      onCloseMobile()
                    }}
                    className={cn(
                      "w-full flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13.5px] transition-colors cursor-pointer",
                      active
                        ? "bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]/60 font-normal"
                    )}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.id === "incidents" && hasOpenS1 && (
                      <span className="size-1.5 rounded-full bg-[#e11d48]" title="S1 진행 중" />
                    )}
                    {item.id === "users-access" && pendingAccess > 0 && (
                      <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                        {pendingAccess}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Quiet single-line footer — no ad card */}
      <div className="px-5 py-3.5 border-t border-[var(--border-hairline)] font-mono text-[11.5px] text-[var(--text-muted)]">
        {CLUSTER_INFO.instanceName}
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:block w-[220px] shrink-0 sticky top-0 h-screen">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/30" onClick={onCloseMobile} />
          <aside className="relative z-10 w-[236px] h-full">{content}</aside>
        </div>
      )}
    </>
  )
}
