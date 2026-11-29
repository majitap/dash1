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
  { id: "overview", label: "개요", subtitle: "장애 현황 · 클러스터 자원 · 러너 가동률", icon: LayoutDashboard, group: "모니터링" },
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

  const badgeFor = (id: PageId): { count: number; tone: "danger" | "warning" | "neutral" } | null => {
    if (id === "incidents" && openS1Count > 0) return { count: openS1Count, tone: "danger" }
    if (id === "users-access" && pendingAccessCount > 0) return { count: pendingAccessCount, tone: "neutral" }
    if (id === "merge-requests" && staleMRCount > 0) return { count: staleMRCount, tone: "warning" }
    return null
  }

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] text-[#d8dde6] border-r border-white/[0.07]">
      {/* Brand header — committed dark graphite shell */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-white/[0.07]">
        <button
          type="button"
          onClick={() => {
            setActivePage("overview")
            onCloseMobile()
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="flex size-7 items-center justify-center rounded-[5px] bg-[#22262e] border border-white/10">
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
              <path d="M12 19.5L6.5 11h11L12 19.5z" fill="#E24329" />
              <path d="M12 19.5L6.5 11H3.6L12 19.5z" fill="#FC6D26" />
              <path d="M12 19.5L17.5 11h2.9L12 19.5z" fill="#FCA326" />
              <path
                d="M3.6 11L5.4 5.5a.4.4 0 01.76 0L8.1 11H3.6zm16.8 0l-1.8-5.5a.4.4 0 00-.76 0L15.9 11h4.5z"
                fill="#FFFFFF"
              />
            </svg>
          </span>
          <div className="leading-none">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-semibold tracking-[-0.015em] text-white">
                GitLab Ops
              </span>
              <span className="font-mono text-[10.5px] text-[#8f98a6]">
                {CLUSTER_INFO.currentVersion}
              </span>
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-[#788291]">
              {CLUSTER_INFO.instanceName}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden flex size-7 items-center justify-center rounded-[5px] text-[#8f98a6] hover:bg-white/10"
          aria-label="메뉴 닫기"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-5">
        {GROUPS.map((group) => (
          <div key={group}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium text-[#6f7887]">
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
                      "w-full flex items-center justify-between gap-2 rounded-[5px] px-2.5 py-1.5 text-[13px] transition-colors cursor-pointer",
                      active
                        ? "bg-[var(--bg-sidebar-active)] text-white font-semibold"
                        : "text-[#9da6b5] hover:bg-[var(--bg-sidebar-hover)] hover:text-[#e6ebf2] font-normal"
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={cn(
                          "size-[15px] shrink-0",
                          active ? "text-[#e86335]" : "text-[#788291]"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badge && (
                      <span
                        className={cn(
                          "inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-[4px] px-1 font-mono text-[10.5px] font-semibold tabular-nums",
                          badge.tone === "danger" && "bg-[#c81e32] text-white",
                          badge.tone === "warning" && "bg-amber-500/20 text-amber-300",
                          badge.tone === "neutral" && "bg-white/10 text-[#cbd2dc]"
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

      {/* Compact Cluster Status Footer */}
      <div className="px-3.5 py-3 border-t border-white/[0.07]">
        <button
          type="button"
          onClick={() => {
            setActivePage("storage-upgrade")
            onCloseMobile()
          }}
          className="w-full text-left group cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="text-[#a5aebc] group-hover:text-white transition-colors">
              v{CLUSTER_INFO.targetVersion} 업그레이드 준비
            </span>
            <span className="font-mono font-semibold text-[#e6ebf2] tabular-nums">
              {upgradePct}%
            </span>
          </div>
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-[2px] bg-white/10">
            <div
              className="h-full bg-[#e86335] transition-all duration-500"
              style={{ width: `${upgradePct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] text-[#788291]">
            <span>PG {CLUSTER_INFO.postgresVersion} · Gitaly ×{CLUSTER_INFO.gitalyNodes}</span>
            <span className="text-emerald-400">OK</span>
          </div>
        </button>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:block w-[236px] shrink-0 sticky top-0 h-screen">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={onCloseMobile} />
          <aside className="relative z-10 w-[252px] h-full">{content}</aside>
        </div>
      )}
    </>
  )
}
