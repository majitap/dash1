import React, { useMemo, useState } from "react"
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Flame,
  GitPullRequest,
  HardDrive,
  Play,
  Radar,
  Server,
  ShieldCheck,
  Siren,
  Workflow,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  CLUSTER_INFO,
  CONTRIBUTORS,
  DAILY_PIPELINES,
  TEAM_PRODUCTION_METRICS,
  YEAR_HEATMAP,
} from "../data/mockData"
import { cn, fmtInt, fmtPct, fmtRelativeTime } from "../lib/format"
import { useDash } from "../store/DashContext"
import {
  AvatarDot,
  MetricCard,
  ProgressBar,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

type RangeKey = "7d" | "14d" | "30d" | "90d"
type FeedFilter = "all" | "deploy" | "incident" | "security" | "access"

function RadialGauge({
  pct,
  label,
  sublabel,
  color = "#4F46E5",
}: {
  pct: number
  label: string
  sublabel: string
  color?: string
}) {
  const safe = Math.min(100, Math.max(0, pct))
  const r = 46
  const circ = Math.PI * r // semicircle length (~144.5)
  const offset = circ - (safe / 100) * circ

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg viewBox="0 0 120 72" className="w-[144px] h-[84px] overflow-visible">
        <path
          d="M 14 64 A 46 46 0 0 1 106 64"
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M 14 64 A 46 46 0 0 1 106 64"
          fill="none"
          stroke={color}
          strokeWidth="11"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute bottom-1 flex flex-col items-center">
        <span className="font-mono text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
          {label}
        </span>
        <span className="mt-1 text-[11.5px] font-medium text-[var(--text-muted)]">{sublabel}</span>
      </div>
    </div>
  )
}

export function OverviewView() {
  const {
    setActivePage,
    pipelines,
    runners,
    clusterResources,
    incidents,
    mrs,
    accessRequests,
    vulnerabilities,
    activities,
    triggerNewPipeline,
    updateIncidentStatus,
    theme,
  } = useDash()

  const [range, setRange] = useState<RangeKey>("30d")
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("all")
  const [hoveredCell, setHoveredCell] = useState<{ date: string; count: number } | null>(null)

  const chartSlice = useMemo(() => {
    const count = range === "7d" ? 7 : range === "14d" ? 14 : range === "30d" ? 30 : 90
    return DAILY_PIPELINES.slice(-count)
  }, [range])

  const last7 = DAILY_PIPELINES.slice(-7)
  const prev7 = DAILY_PIPELINES.slice(-14, -7)
  const rate7 =
    (last7.reduce((a, b) => a + b.success, 0) /
      last7.reduce((a, b) => a + b.success + b.failed, 0)) *
    100
  const ratePrev7 =
    (prev7.reduce((a, b) => a + b.success, 0) /
      prev7.reduce((a, b) => a + b.success + b.failed, 0)) *
    100
  const rateDelta = rate7 - ratePrev7

  const onlineRunners = runners.filter((r) => r.status === "online")
  const pausedRunners = runners.filter((r) => r.status === "paused" || r.status === "draining")
  const offlineRunners = runners.filter((r) => r.status === "offline")
  const busySlots = onlineRunners.reduce((a, r) => a + r.activeJobs, 0)
  const totalSlots = onlineRunners.reduce((a, r) => a + r.maxJobs, 0)
  const slotUtilPct = totalSlots > 0 ? Math.round((busySlots / totalSlots) * 100) : 0
  const avgQueueSec =
    onlineRunners.reduce((a, r) => a + r.avgQueueSec, 0) / Math.max(1, onlineRunners.length)

  const openIncidents = incidents.filter((i) => i.status !== "resolved")
  const openS1 = openIncidents.find((i) => i.severity === "S1")
  const openS2Count = openIncidents.filter((i) => i.severity === "S2").length
  const pendingAccess = accessRequests.filter((r) => r.status === "pending").length
  const openCriticalVulns = vulnerabilities.filter((v) => v.severity === "critical" && v.status !== "resolved").length
  const staleMRs = mrs.filter((m) => m.status === "open" && m.ageHours >= 48).length
  const failedPipelines = pipelines.filter((p) => p.status === "failed").length

  const totalYearCommits = useMemo(() => YEAR_HEATMAP.reduce((a, c) => a + c.count, 0), [])
  const heatmapWeeks = useMemo(() => {
    const weeks: typeof YEAR_HEATMAP[] = []
    for (let i = 0; i < YEAR_HEATMAP.length; i += 7) {
      weeks.push(YEAR_HEATMAP.slice(i, i + 7))
    }
    return weeks
  }, [])

  const filteredActivities = useMemo(
    () => (feedFilter === "all" ? activities : activities.filter((a) => a.type === feedFilter)),
    [activities, feedFilter]
  )

  const executorSummary = useMemo(() => {
    const types = [
      { key: "kubernetes", label: "Kubernetes" },
      { key: "docker+machine", label: "Docker" },
      { key: "macos-vm", label: "macOS M3" },
      { key: "shell", label: "Shell" },
    ] as const
    return types.map(({ key, label }) => {
      const list = runners.filter((r) => r.executor === key)
      const active = list.reduce((a, r) => a + r.activeJobs, 0)
      const max = list.reduce((a, r) => a + r.maxJobs, 0)
      return { label, active, max, pct: max > 0 ? Math.round((active / max) * 100) : 0 }
    })
  }, [runners])

  const attentionItems = [
    ...(openS1
      ? [
          {
            title: `${openS1.id} · ${openS1.service} 레이턴시 급증`,
            desc: openS1.impact,
            badge: "S1 진행 중",
            tone: "danger" as const,
            action: () => setActivePage("incidents"),
          },
        ]
      : []),
    ...(pendingAccess > 0
      ? [
          {
            title: `권한 승인 요청 ${pendingAccess}건 대기 중`,
            desc: "고권한(Maintainer/Owner) 2인 결재 검토 필요",
            badge: "결재 필요",
            tone: "accent" as const,
            action: () => setActivePage("users-access"),
          },
        ]
      : []),
    ...(openCriticalVulns > 0
      ? [
          {
            title: `Critical 보안 취약점 ${openCriticalVulns}건 미조치`,
            desc: "data/feature-store · CVE-2026-4120 정책 게이트 차단",
            badge: "보안 경보",
            tone: "danger" as const,
            action: () => setActivePage("security-audit"),
          },
        ]
      : []),
    ...(staleMRs > 0
      ? [
          {
            title: `48시간 이상 정체된 MR ${staleMRs}건`,
            desc: "리뷰어 리마인드 또는 담당자 재배정 권장",
            badge: "리뷰 지연",
            tone: "warning" as const,
            action: () => setActivePage("merge-requests"),
          },
        ]
      : []),
    ...(failedPipelines > 0
      ? [
          {
            title: `최근 실패 파이프라인 ${failedPipelines}건`,
            desc: "DAG 로그 확인 후 원클릭 재실행 가능",
            badge: "CI 확인",
            tone: "warning" as const,
            action: () => setActivePage("pipelines"),
          },
        ]
      : []),
  ]

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
  const axisColor = theme === "dark" ? "#7b8ca4" : "#64748b"

  return (
    <div className="space-y-6">
      {/* Executive Header Strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--text-muted)]">
            <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
              {CLUSTER_INFO.instanceName}
            </span>
            <span>·</span>
            <span>{CLUSTER_INFO.edition} {CLUSTER_INFO.currentVersion}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              가용성 99.97%
            </span>
          </div>
          <h2 className="mt-1 text-[24px] sm:text-[26px] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
            실시간 인프라 상태 & 엔지니어링 컨트롤 플레인
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => triggerNewPipeline("platform/gateway-api")}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-sm shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Play className="size-3.5 fill-current" />
            파이프라인 실행
          </button>
          <button
            type="button"
            onClick={() => setActivePage("impact")}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/8 hover:bg-indigo-500/15 px-4 py-2.5 text-[13.5px] font-semibold text-indigo-700 dark:text-indigo-300 transition-all cursor-pointer"
          >
            <Radar className="size-4" />
            생산성 · 기여 레이더
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* PRIMARY LIVE OPS COMMAND DECK: 장애 상황 · 현재 자원 사용률 · 러너 가동률 */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 1. 실시간 장애 상황 (Live Incident Status) */}
        <section
          className={cn(
            "xl:col-span-4 rounded-[20px] border p-5 flex flex-col justify-between gap-4 transition-all",
            openS1
              ? "border-rose-500/35 bg-gradient-to-b from-rose-500/[0.08] via-[var(--bg-surface)] to-[var(--bg-surface)] shadow-md shadow-rose-500/5"
              : "surface-card"
          )}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-xl",
                    openS1
                      ? "bg-rose-500 text-white shadow-xs"
                      : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  )}
                >
                  {openS1 ? <Siren className="size-4" /> : <CheckCircle2 className="size-4" />}
                </span>
                <div>
                  <h3 className="text-[15px] font-bold text-[var(--text-primary)]">실시간 장애 상황</h3>
                  <p className="text-[12px] text-[var(--text-muted)]">코어 서비스 6종 실시간 헬스</p>
                </div>
              </div>
              <StatusBadge
                label={openS1 ? `S1 긴급 1 · S2 ${openS2Count}` : openIncidents.length > 0 ? `S2 완화 ${openIncidents.length}` : "전 서비스 정상"}
                tone={openS1 ? "danger" : openIncidents.length > 0 ? "warning" : "success"}
                pulse={Boolean(openS1)}
              />
            </div>

            {openS1 ? (
              <div className="mt-4 rounded-2xl border border-rose-500/25 bg-rose-500/[0.07] dark:bg-rose-500/[0.12] p-3.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-300">
                    {openS1.id} · {openS1.service}
                  </span>
                  <span className="font-mono font-semibold text-rose-600 dark:text-rose-300">
                    경과 {openS1.durationMin}분
                  </span>
                </div>
                <p className="mt-1 text-[13.5px] font-bold text-[var(--text-primary)] leading-snug">
                  {openS1.title}
                </p>
                <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                  온콜: {openS1.owner} · {openS1.impact}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateIncidentStatus(openS1.id, "mitigated", "개요 콘솔에서 트래픽 우회 완화 처리")}
                    className="flex-1 rounded-xl border border-rose-500/30 bg-[var(--bg-surface)] py-1.5 text-[12px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                  >
                    완화 전환
                  </button>
                  <button
                    type="button"
                    onClick={() => updateIncidentStatus(openS1.id, "resolved", "개요 콘솔에서 정상 복구 확인 완료")}
                    className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-1.5 text-[12px] font-semibold text-white cursor-pointer"
                  >
                    복구 완료
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.07] p-3.5">
                <div className="text-[13.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  긴급(S1) 장애 없음 · 모든 핵심 경로 정상
                </div>
                <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                  최근 30일 평균 복구 시간(MTTR) 26분 · 현재 Primary 온콜: 강태훈
                </p>
              </div>
            )}

            {/* 6 Core Nodes Health Pills */}
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              {clusterResources.nodes.map((node) => (
                <div
                  key={node.name}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 px-2.5 py-2 text-[12px]"
                >
                  <span className="font-mono font-semibold text-[var(--text-primary)] truncate">
                    {node.name}
                  </span>
                  <span
                    className={cn(
                      "size-2 shrink-0 rounded-full",
                      node.status === "healthy" && "bg-emerald-500",
                      node.status === "degraded" && "bg-amber-500",
                      node.status === "critical" && "bg-rose-500 animate-ping"
                    )}
                    title={node.status}
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage("incidents")}
            className="w-full inline-flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--border-hairline)]/60 px-3.5 py-2 text-[12.5px] font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span>인시던트 대응 콘솔 · 90일 SLA 보기</span>
            <ChevronRight className="size-4 text-[var(--text-muted)]" />
          </button>
        </section>

        {/* 2. 현재 자원 사용률 (Live Infrastructure Resource Utilization) */}
        <section className="surface-card xl:col-span-4 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
                  <Cpu className="size-4" />
                </span>
                <div>
                  <h3 className="text-[15px] font-bold text-[var(--text-primary)]">현재 클러스터 자원 사용률</h3>
                  <p className="text-[12px] text-[var(--text-muted)]">GitLab Core · Gitaly · PostgreSQL · Redis</p>
                </div>
              </div>
              <span className="font-mono text-[12px] font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                {fmtInt(clusterResources.networkMbps)} Mbps
              </span>
            </div>

            {/* 4 Key Resource Gauges */}
            <div className="space-y-3.5">
              {[
                {
                  label: "클러스터 CPU 사용률",
                  sub: "전체 128 vCPU 할당",
                  pct: clusterResources.cpuPct,
                  color: clusterResources.cpuPct > 80 ? "bg-rose-500" : "bg-indigo-500",
                },
                {
                  label: "클러스터 메모리 사용률",
                  sub: "364 GB / 512 GB RAM",
                  pct: clusterResources.memPct,
                  color: clusterResources.memPct > 82 ? "bg-amber-500" : "bg-sky-500",
                },
                {
                  label: "Gitaly NVMe IOPS 부하",
                  sub: clusterResources.nvmeIopsPct > 75 ? "gitaly-02 포화 주의" : "정상 처리 구간",
                  pct: clusterResources.nvmeIopsPct,
                  color: clusterResources.nvmeIopsPct > 78 ? "bg-rose-500" : "bg-emerald-500",
                },
                {
                  label: "PostgreSQL 커넥션 풀 · 디스크",
                  sub: `PG 풀 ${clusterResources.pgPoolPct}% · 스토리지 ${clusterResources.diskPct}%`,
                  pct: clusterResources.pgPoolPct,
                  color: "bg-violet-500",
                },
              ].map((res) => (
                <div key={res.label}>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <div>
                      <span className="text-[13px] font-bold text-[var(--text-primary)]">{res.label}</span>
                      <span className="ml-2 text-[11.5px] text-[var(--text-muted)]">{res.sub}</span>
                    </div>
                    <span
                      className={cn(
                        "font-mono text-[13.5px] font-extrabold tabular-nums",
                        res.pct > 80 ? "text-rose-600 dark:text-rose-400" : "text-[var(--text-primary)]"
                      )}
                    >
                      {res.pct}%
                    </span>
                  </div>
                  <ProgressBar pct={res.pct} colorClass={res.color} heightClass="h-2" />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border-hairline)] text-center">
            <div className="rounded-xl bg-[var(--bg-subtle)]/55 py-2 px-2">
              <div className="text-[11px] text-[var(--text-muted)]">Redis 캐시</div>
              <div className="font-mono text-[13.5px] font-bold text-[var(--text-primary)] tabular-nums">
                {clusterResources.redisMemPct}%
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)]/55 py-2 px-2">
              <div className="text-[11px] text-[var(--text-muted)]">스토리지</div>
              <div className="font-mono text-[13.5px] font-bold text-[var(--text-primary)] tabular-nums">
                {clusterResources.diskPct}%
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-subtle)]/55 py-2 px-2">
              <div className="text-[11px] text-[var(--text-muted)]">Sidekiq 큐</div>
              <div className="font-mono text-[13.5px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {clusterResources.queueDepth}건
              </div>
            </div>
          </div>
        </section>

        {/* 3. 러너 가동률 (Live Runner Fleet Utilization) */}
        <section className="surface-card xl:col-span-4 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                  <Server className="size-4" />
                </span>
                <div>
                  <h3 className="text-[15px] font-bold text-[var(--text-primary)]">실시간 러너 가동률</h3>
                  <p className="text-[12px] text-[var(--text-muted)]">평균 대기 {avgQueueSec.toFixed(1)}초 · 슬롯 점유</p>
                </div>
              </div>
              <StatusBadge label={`온라인 ${onlineRunners.length}/${runners.length}`} tone="success" pulse />
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <RadialGauge
                pct={slotUtilPct}
                label={`${slotUtilPct}%`}
                sublabel={`${busySlots} / ${totalSlots} 슬롯`}
                color={slotUtilPct > 85 ? "#E11D48" : "#4F46E5"}
              />
              <div className="flex-1 space-y-2 text-[12.5px]">
                <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-3 py-1.5">
                  <span className="font-medium text-emerald-700 dark:text-emerald-300">온라인 가동</span>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {onlineRunners.length}대
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-amber-500/10 px-3 py-1.5">
                  <span className="font-medium text-amber-800 dark:text-amber-300">일시중지</span>
                  <span className="font-mono font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                    {pausedRunners.length}대
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-rose-500/10 px-3 py-1.5">
                  <span className="font-medium text-rose-700 dark:text-rose-300">오프라인</span>
                  <span className="font-mono font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                    {offlineRunners.length}대
                  </span>
                </div>
              </div>
            </div>

            {/* Per-Executor Live Bars */}
            <div className="mt-3 space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
              {executorSummary.map((ex) => (
                <div key={ex.label} className="grid grid-cols-[84px_1fr_52px] items-center gap-2.5 text-[12px]">
                  <span className="font-semibold text-[var(--text-secondary)] truncate">{ex.label}</span>
                  <ProgressBar
                    pct={ex.pct}
                    colorClass={ex.pct > 80 ? "bg-amber-500" : "bg-indigo-500"}
                    heightClass="h-1.5"
                  />
                  <span className="font-mono font-bold text-right text-[var(--text-primary)] tabular-nums">
                    {ex.active}/{ex.max}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage("runners")}
            className="w-full inline-flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--border-hairline)]/60 px-3.5 py-2 text-[12.5px] font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span>러너 플릿 원격 제어 (일시중지 · 재시작)</span>
            <ChevronRight className="size-4 text-[var(--text-muted)]" />
          </button>
        </section>
      </div>

      {/* 4 Secondary Operational & Engineering KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="CI/CD 파이프라인 성공률 (7일)"
          value={fmtPct(rate7)}
          delta={`${rateDelta >= 0 ? "+" : ""}${rateDelta.toFixed(1)}%p`}
          deltaPositive={rateDelta >= 0}
          subtext="전주 대비"
          icon={<Workflow className="size-[18px]" />}
          sparkData={DAILY_PIPELINES.slice(-14).map((d) =>
            Number(((d.success / (d.success + d.failed)) * 100).toFixed(1))
          )}
          onClick={() => setActivePage("pipelines")}
        />
        <MetricCard
          label="주간 머지 · 프로덕션 배포"
          value="84건"
          delta="+12.4%"
          deltaPositive
          subtext="평균 리드타임 13.6시간"
          icon={<GitPullRequest className="size-[18px]" />}
          sparkData={[58, 66, 71, 64, 79, 84]}
          sparkColor="#10B981"
          onClick={() => setActivePage("merge-requests")}
        />
        <MetricCard
          label="프로덕션 기여 1위 팀"
          value={TEAM_PRODUCTION_METRICS[0].team}
          delta={`임팩트 ${TEAM_PRODUCTION_METRICS[0].prodImpactScore}점`}
          deltaPositive
          subtext={`주 ${TEAM_PRODUCTION_METRICS[0].weeklyDeploys}회 배포 · 생존율 ${TEAM_PRODUCTION_METRICS[0].codeSurvivalPct}%`}
          icon={<Radar className="size-[18px]" />}
          onClick={() => setActivePage("impact")}
        />
        <MetricCard
          label="보안 · 거버넌스 준수율"
          value="94.2%"
          delta={openCriticalVulns > 0 ? `Critical ${openCriticalVulns}건` : "위험 0건"}
          deltaPositive={openCriticalVulns === 0}
          subtext={`2FA 준수 · 결재 대기 ${pendingAccess}건`}
          icon={<ShieldCheck className="size-[18px]" />}
          sparkData={[89, 90, 91, 92, 93.4, 94.2]}
          sparkColor="#F59E0B"
          onClick={() => setActivePage("security-audit")}
        />
      </div>

      {/* Main Bento Row: Pipeline Area Chart (8) + Action Center (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-8 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                CI/CD 파이프라인 실행 추이
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                일별 성공·실패 실행 건수 및 중앙값(P50) 빌드 시간
              </p>
            </div>
            <SegmentedTabs
              value={range}
              onChange={setRange}
              options={[
                { value: "7d", label: "7일" },
                { value: "14d", label: "14일" },
                { value: "30d", label: "30일" },
                { value: "90d", label: "90일" },
              ]}
            />
          </div>

          <div className="h-[265px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSlice} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradSuccess" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F46E5" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#4F46E5" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="gradFailed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E11D48" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#E11D48" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const d = payload[0].payload
                    const total = d.success + d.failed + d.canceled
                    const rate = ((d.success / (d.success + d.failed)) * 100).toFixed(1)
                    return (
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xl text-[12.5px]">
                        <div className="font-mono font-bold text-[var(--text-primary)] mb-1.5">
                          {d.date} · 총 {fmtInt(total)}건
                        </div>
                        <div className="space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-5">
                            <span className="text-[var(--text-secondary)]">성공</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {fmtInt(d.success)}건 ({rate}%)
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-5">
                            <span className="text-[var(--text-secondary)]">실패</span>
                            <span className="font-bold text-rose-600 dark:text-rose-400">{d.failed}건</span>
                          </div>
                          <div className="flex items-center justify-between gap-5">
                            <span className="text-[var(--text-secondary)]">P50 / P95</span>
                            <span className="font-mono font-semibold text-[var(--text-primary)]">
                              {d.p50Min}분 / {d.p95Min}분
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="success"
                  name="성공"
                  stroke="#4F46E5"
                  strokeWidth={2.2}
                  fill="url(#gradSuccess)"
                />
                <Area
                  type="monotone"
                  dataKey="failed"
                  name="실패"
                  stroke="#E11D48"
                  strokeWidth={1.8}
                  fill="url(#gradFailed)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Action Center */}
        <section className="surface-card xl:col-span-4 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                즉시 확인 필요
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                운영 개입이 권장되는 우선 항목
              </p>
            </div>
            <span className="rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[12px] font-bold text-rose-600 dark:text-rose-300 tabular-nums">
              {attentionItems.length}건
            </span>
          </div>

          <div className="flex-1 space-y-2.5">
            {attentionItems.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl bg-[var(--bg-subtle)]/70 p-6 text-center">
                <ShieldCheck className="size-8 text-emerald-500 mb-2" />
                <div className="text-[14px] font-bold text-[var(--text-primary)]">모든 항목이 정상입니다</div>
                <p className="text-[12.5px] text-[var(--text-muted)] mt-1">
                  미해결 장애나 긴급 승인 대기 항목이 없습니다.
                </p>
              </div>
            ) : (
              attentionItems.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={item.action}
                  className="w-full group flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 hover:bg-[var(--bg-subtle)] p-3.5 text-left transition-all cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <StatusBadge label={item.badge} tone={item.tone} />
                    </div>
                    <div className="text-[13.5px] font-bold text-[var(--text-primary)] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {item.title}
                    </div>
                    <div className="text-[12px] text-[var(--text-muted)] mt-0.5 truncate">
                      {item.desc}
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-[var(--text-muted)] mt-1 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Node-level Live Resource Matrix (6) + Real-time Activity Stream (6) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-6 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                핵심 인프라 노드별 실시간 자원
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                CPU · 메모리 · 디스크 점유율 실시간 스냅샷
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-600 dark:text-emerald-400">
              <Activity className="size-3.5" />
              실시간 연동
            </span>
          </div>

          <div className="space-y-2.5">
            {clusterResources.nodes.map((node) => (
              <div
                key={node.name}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[13px] font-bold text-[var(--text-primary)]">
                      {node.name}
                    </span>
                    <span className="ml-2 text-[12px] text-[var(--text-muted)]">{node.role}</span>
                  </div>
                  <StatusBadge
                    label={node.status === "healthy" ? "정상" : node.status === "degraded" ? "주의" : "과부하"}
                    tone={node.status === "healthy" ? "success" : node.status === "degraded" ? "warning" : "danger"}
                    pulse={node.status === "critical"}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 text-[12px] tabular-nums">
                  <div>
                    <div className="flex justify-between text-[var(--text-muted)] mb-1">
                      <span>CPU</span>
                      <span className="font-mono font-bold text-[var(--text-primary)]">{node.cpuPct}%</span>
                    </div>
                    <ProgressBar pct={node.cpuPct} colorClass={node.cpuPct > 80 ? "bg-rose-500" : "bg-indigo-500"} heightClass="h-1.5" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[var(--text-muted)] mb-1">
                      <span>RAM</span>
                      <span className="font-mono font-bold text-[var(--text-primary)]">{node.memPct}%</span>
                    </div>
                    <ProgressBar pct={node.memPct} colorClass={node.memPct > 80 ? "bg-amber-500" : "bg-sky-500"} heightClass="h-1.5" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[var(--text-muted)] mb-1">
                      <span className="inline-flex items-center gap-0.5">
                        <HardDrive className="size-3" />
                        Disk
                      </span>
                      <span className="font-mono font-bold text-[var(--text-primary)]">{node.diskPct}%</span>
                    </div>
                    <ProgressBar pct={node.diskPct} colorClass="bg-emerald-500" heightClass="h-1.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live Activity Feed */}
        <section className="surface-card xl:col-span-6 p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                최근 운영 활동 스트림
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                배포 · 장애 · 보안 · 권한 변경 실시간 기록
              </p>
            </div>
            <SegmentedTabs
              value={feedFilter}
              onChange={setFeedFilter}
              options={[
                { value: "all", label: "전체" },
                { value: "deploy", label: "배포" },
                { value: "incident", label: "장애" },
                { value: "security", label: "보안" },
              ]}
            />
          </div>

          <div className="flex-1 divide-y divide-[var(--border-hairline)]">
            {filteredActivities.slice(0, 6).map((act) => (
              <div key={act.id} className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0">
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={cn(
                      "mt-1.5 size-2.5 shrink-0 rounded-full ring-4",
                      act.status === "critical" && "bg-rose-500 ring-rose-500/15",
                      act.status === "warning" && "bg-amber-500 ring-amber-500/15",
                      act.status === "good" && "bg-emerald-500 ring-emerald-500/15",
                      act.status === "info" && "bg-indigo-500 ring-indigo-500/15"
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-[var(--text-primary)] leading-snug">
                      {act.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text-secondary)]">{act.actor}</span> ·{" "}
                      <span className="font-mono">{act.target}</span>
                    </p>
                  </div>
                </div>
                <span className="text-[12px] text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                  {fmtRelativeTime(act.minutesAgo)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Row: 52-Week Contribution Heatmap (7) + Weekly Commit Leaders (5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                연간 52주 엔지니어링 기여 히트맵
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                최근 1년 총 <span className="font-bold text-[var(--text-primary)] tabular-nums">{fmtInt(totalYearCommits)}</span>개 커밋 ·{" "}
                {hoveredCell ? (
                  <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                    {hoveredCell.date} ({hoveredCell.count} 커밋)
                  </span>
                ) : (
                  "셀에 마우스를 올려 일별 커밋 수를 확인하세요"
                )}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
              <span>적음</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className={cn(
                    "size-3 rounded-[3px]",
                    lvl === 0 && "bg-slate-200/80 dark:bg-slate-800",
                    lvl === 1 && "bg-indigo-200 dark:bg-indigo-950",
                    lvl === 2 && "bg-indigo-400/80 dark:bg-indigo-800",
                    lvl === 3 && "bg-indigo-500 dark:bg-indigo-600",
                    lvl === 4 && "bg-indigo-700 dark:bg-indigo-400"
                  )}
                />
              ))}
              <span>많음</span>
            </div>
          </div>

          <div className="w-full py-1">
            <div className="grid grid-cols-[repeat(52,minmax(0,1fr))] gap-[3px]">
              {heatmapWeeks.map((week, wi) => (
                <div key={wi} className="grid grid-rows-7 gap-[3px]">
                  {week.map((cell) => (
                    <button
                      key={cell.date}
                      type="button"
                      onMouseEnter={() => setHoveredCell({ date: cell.date, count: cell.count })}
                      onMouseLeave={() => setHoveredCell(null)}
                      title={`${cell.date}: ${cell.count} 커밋`}
                      className={cn(
                        "w-full aspect-square rounded-[2.5px] transition-transform hover:scale-125 focus:outline-none",
                        cell.level === 0 && "bg-slate-200/75 dark:bg-slate-800/90",
                        cell.level === 1 && "bg-indigo-200 dark:bg-indigo-950",
                        cell.level === 2 && "bg-indigo-400/80 dark:bg-indigo-800",
                        cell.level === 3 && "bg-indigo-500 dark:bg-indigo-600",
                        cell.level === 4 && "bg-indigo-700 dark:bg-indigo-400"
                      )}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between pt-3 border-t border-[var(--border-hairline)] text-[12.5px] text-[var(--text-muted)]">
            <span>가장 활발한 요일: <strong className="text-[var(--text-primary)]">목요일 (평균 142건)</strong></span>
            <button
              type="button"
              onClick={() => setActivePage("impact")}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              팀 · 개인 기여 레이더 분석
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </section>

        {/* Weekly Commit Leaders */}
        <section className="surface-card xl:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                이번 주 커밋 TOP 5
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
                전사 기여자 활동 및 연속 커밋 스트릭
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage("commits")}
              className="text-[12.5px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              전체 순위
            </button>
          </div>

          <div className="space-y-3.5">
            {CONTRIBUTORS.slice(0, 5).map((c, idx) => {
              const pct = Math.round((c.commitsWeek / CONTRIBUTORS[0].commitsWeek) * 100)
              return (
                <div key={c.id} className="flex items-center gap-3">
                  <span className="w-4 text-center font-mono text-[12.5px] font-bold text-[var(--text-muted)]">
                    {idx + 1}
                  </span>
                  <AvatarDot name={c.name} color={c.avatarColor} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate">
                        <span className="text-[13.5px] font-bold text-[var(--text-primary)]">
                          {c.name}
                        </span>
                        <span className="ml-2 text-[12px] text-[var(--text-muted)]">
                          {c.department}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                          <Flame className="size-3" />
                          {c.streakDays}일
                        </span>
                        <span className="font-mono text-[13px] font-bold text-[var(--text-primary)] tabular-nums">
                          {c.commitsWeek}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar pct={pct} colorClass={idx === 0 ? "bg-indigo-500" : "bg-indigo-400/75"} heightClass="h-1.5" />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
