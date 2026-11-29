import React from "react"
import {
  CircleArrowUp,
  FolderGit2,
  GitCommitHorizontal,
  GitPullRequest,
  LayoutDashboard,
  Radar,
  Server,
  ShieldCheck,
  Siren,
  UserCog,
  Workflow,
  X,
} from "lucide-react"
import { CLUSTER_INFO } from "../../data/mockData"
import { cn } from "../../lib/format"
import { useDash } from "../../store/DashContext"
import type { PageId } from "../../types/dashboard"

export interface NavEntry {
  id: PageId
  label: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
  group: "모니터링" | "엔지니어링" | "거버넌스 · 인프라"
}

export const NAV_ITEMS: NavEntry[] = [
  { id: "overview", label: "개요", subtitle: "GitLab 인프라 상태와 핵심 지표 요약", icon: LayoutDashboard, group: "모니터링" },
  { id: "pipelines", label: "파이프라인", subtitle: "CI/CD 실행 추이, 스테이지 DAG 및 실패 분석", icon: Workflow, group: "모니터링" },
  { id: "runners", label: "러너 클러스터", subtitle: "실행기 용량, CPU/메모리 부하 및 원격 제어", icon: Server, group: "모니터링" },
  { id: "incidents", label: "인시던트 · SLA", subtitle: "실시간 장애 대응, 온콜 및 90일 가용성", icon: Siren, group: "모니터링" },

  { id: "impact", label: "생산성 · 기여 레이더", subtitle: "팀·개인 프로덕션 기여, 4사분면 및 허수·저활동 분석", icon: Radar, group: "엔지니어링" },
  { id: "commits", label: "커밋 · 기여", subtitle: "기여자 리더보드, 스트릭 및 시간대 패턴", icon: GitCommitHorizontal, group: "엔지니어링" },
  { id: "merge-requests", label: "머지 리퀘스트", subtitle: "코드 리뷰 대기열, 리드타임 및 리뷰어 부하", icon: GitPullRequest, group: "엔지니어링" },
  { id: "projects", label: "프로젝트", subtitle: "전사 저장소 카탈로그, 언어 구성 및 건강도", icon: FolderGit2, group: "엔지니어링" },

  { id: "users-access", label: "사용자 · 권한", subtitle: "계정·2FA 현황, 2인 승인 결재 및 역할 정책", icon: UserCog, group: "거버넌스 · 인프라" },
  { id: "security-audit", label: "보안 · 감사", subtitle: "취약점 스캐너 탐지, 컴플라이언스 및 감사 로그", icon: ShieldCheck, group: "거버넌스 · 인프라" },
  { id: "storage-upgrade", label: "스토리지 · 업그레이드", subtitle: "디스크 점유율 정리 및 무중단 버전 업그레이드", icon: CircleArrowUp, group: "거버넌스 · 인프라" },
]

const GROUPS: NavEntry["group"][] = ["모니터링", "엔지니어링", "거버넌스 · 인프라"]

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean
  onCloseMobile: () => void
}) {
  const { activePage, setActivePage, incidents, accessRequests, mrs, upgradeSteps } = useDash()

  const openS1Count = incidents.filter((i) => i.severity === "S1" && i.status !== "resolved").length
  const pendingAccessCount = accessRequests.filter((r) => r.status === "pending").length
  const staleMRCount = mrs.filter((m) => m.status === "open" && m.ageHours >= 48).length

  const totalChecks = upgradeSteps.reduce((acc, s) => acc + s.checklist.length, 0)
  const doneChecks = upgradeSteps.reduce((acc, s) => acc + s.checklist.filter((c) => c.done).length, 0)
  const upgradePct = Math.round((doneChecks / totalChecks) * 100)

  const badgeFor = (id: PageId): { count: number; tone: "danger" | "warning" | "accent" } | null => {
    if (id === "incidents" && openS1Count > 0) return { count: openS1Count, tone: "danger" }
    if (id === "users-access" && pendingAccessCount > 0) return { count: pendingAccessCount, tone: "accent" }
    if (id === "merge-requests" && staleMRCount > 0) return { count: staleMRCount, tone: "warning" }
    return null
  }

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-hairline)]">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => {
            setActivePage("overview")
            onCloseMobile()
          }}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#3730A3] shadow-sm shadow-indigo-600/25">
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
              <path d="M12 19.5L6.5 11h11L12 19.5z" fill="#FC6D26" />
              <path d="M12 19.5L6.5 11H3.6L12 19.5z" fill="#FCA326" />
              <path d="M12 19.5L17.5 11h2.9L12 19.5z" fill="#E24329" />
              <path
                d="M3.6 11L5.4 5.5a.4.4 0 01.76 0L8.1 11H3.6zm16.8 0l-1.8-5.5a.4.4 0 00-.76 0L15.9 11h4.5z"
                fill="#FFFFFF"
              />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                GitLab Ops
              </span>
              <span className="rounded-md bg-indigo-500/12 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-indigo-600 dark:text-indigo-300">
                DASH1
              </span>
            </div>
            <div className="text-[11.5px] text-[var(--text-muted)] font-mono">
              v{CLUSTER_INFO.currentVersion} EE
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden flex size-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
          aria-label="메뉴 닫기"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {GROUPS.map((group) => (
          <div key={group}>
            <div className="px-3 mb-1.5 text-[11.5px] font-semibold tracking-[0.02em] text-[var(--text-muted)]">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon
                const active = activePage === item.id
                const badge = badgeFor(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActivePage(item.id)
                      onCloseMobile()
                    }}
                    className={cn(
                      "w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] transition-all cursor-pointer",
                      active
                        ? "bg-[var(--accent-soft)] text-indigo-700 dark:text-indigo-300 font-semibold shadow-[inset_0_0_0_1px_rgba(79,70,229,0.16)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] font-medium"
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          "size-[17px] shrink-0",
                          active ? "text-indigo-600 dark:text-indigo-400" : "text-[var(--text-muted)]"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badge && (
                      <span
                        className={cn(
                          "inline-flex items-center justify-center min-w-[20px] h-5 rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                          badge.tone === "danger" && "bg-rose-500 text-white",
                          badge.tone === "warning" && "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                          badge.tone === "accent" && "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                        )}
                      >
                        {badge.count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Cluster Health Footer */}
      <div className="p-3.5 border-t border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => {
            setActivePage("storage-upgrade")
            onCloseMobile()
          }}
          className="w-full rounded-2xl bg-[var(--bg-subtle)] hover:bg-[var(--border-hairline)]/60 p-3.5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[var(--text-primary)]">v18.5.2 업그레이드</span>
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
              {upgradePct}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-300/60 dark:bg-slate-700/80">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-500"
              style={{ width: `${upgradePct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
            <span>PG {CLUSTER_INFO.postgresVersion} · Gitaly ×{CLUSTER_INFO.gitalyNodes}</span>
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              정상
            </span>
          </div>
        </button>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]" onClick={onCloseMobile} />
          <aside className="relative z-10 w-[272px] h-full">{content}</aside>
        </div>
      )}
    </>
  )
}
