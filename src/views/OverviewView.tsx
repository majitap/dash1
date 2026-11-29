import React, { useMemo, useState } from "react"
import {
  ArrowRight,
  ChevronRight,
  Play,
  Radar,
  Server,
  Siren,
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
  DAILY_PIPELINES,
  TEAM_PRODUCTION_METRICS,
  YEAR_HEATMAP,
} from "../data/mockData"
import { cn, fmtInt, fmtPct, fmtRelativeTime } from "../lib/format"
import { useDash } from "../store/DashContext"
import {
  ProgressBar,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

type RangeKey = "7d" | "14d" | "30d" | "90d"
type FeedFilter = "all" | "deploy" | "incident" | "security" | "access"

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
  const avgP50 = last7.reduce((a, b) => a + b.p50Min, 0) / last7.length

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
      { key: "docker+machine", label: "Docker Machine" },
      { key: "macos-vm", label: "macOS M3" },
      { key: "shell", label: "Shell" },
    ] as const
    return types.map(({ key, label }) => {
      const list = runners.filter((r) => r.executor === key)
      const active = list.reduce((a, r) => a + r.activeJobs, 0)
      const max = list.reduce((a, r) => a + r.maxJobs, 0)
      const online = list.filter((r) => r.status === "online").length
      return { label, active, max, online, total: list.length, pct: max > 0 ? Math.round((active / max) * 100) : 0 }
    })
  }, [runners])

  const attentionItems = [
    ...(openS1
      ? [
          {
            title: `${openS1.id} · ${openS1.service} 레이턴시 급증`,
            desc: openS1.impact,
            tag: "S1",
            tone: "danger" as const,
            action: () => setActivePage("incidents"),
          },
        ]
      : []),
    ...(openCriticalVulns > 0
      ? [
          {
            title: `Critical 취약점 ${openCriticalVulns}건 미조치`,
            desc: "data/feature-store · CVE-2026-4120 정책 게이트 차단",
            tag: "보안",
            tone: "danger" as const,
            action: () => setActivePage("security-audit"),
          },
        ]
      : []),
    ...(pendingAccess > 0
      ? [
          {
            title: `권한 승인 요청 ${pendingAccess}건 대기`,
            desc: "고권한(Maintainer/Owner) 2인 결재 검토 필요",
            tag: "결재",
            tone: "info" as const,
            action: () => setActivePage("users-access"),
          },
        ]
      : []),
    ...(staleMRs > 0
      ? [
          {
            title: `48시간 이상 정체된 MR ${staleMRs}건`,
            desc: "리뷰어 리마인드 또는 담당자 재배정 권장",
            tag: "MR",
            tone: "warning" as const,
            action: () => setActivePage("merge-requests"),
          },
        ]
      : []),
    ...(failedPipelines > 0
      ? [
          {
            title: `최근 실패 파이프라인 ${failedPipelines}건`,
            desc: "DAG 로그 확인 후 재실행 가능",
            tag: "CI",
            tone: "warning" as const,
            action: () => setActivePage("pipelines"),
          },
        ]
      : []),
  ]

  const steelColor = theme === "dark" ? "#5d95ce" : "#1e4b7a"
  const crimsonColor = theme === "dark" ? "#e54d5d" : "#c81e32"
  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(20,22,26,0.07)"
  const axisColor = theme === "dark" ? "#76808f" : "#6e747e"

  return (
    <div className="space-y-5">
      {/* Page Header — clean, zero kicker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            운영 현황 요약
          </h2>
          <p className="text-[13px] text-[var(--text-muted)]">
            {CLUSTER_INFO.instanceName} · {CLUSTER_INFO.edition} {CLUSTER_INFO.currentVersion} · 90일 평균 가용성 99.97%
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePage("impact")}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Radar className="size-3.5 text-[var(--text-secondary)]" />
            생산성 · 기여 레이더
          </button>
          <button
            type="button"
            onClick={() => triggerNewPipeline("platform/gateway-api")}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#14161a] dark:bg-[#eceef2] hover:opacity-90 px-3.5 py-1.5 text-[13px] font-medium text-white dark:text-[#14161a] transition-opacity cursor-pointer"
          >
            <Play className="size-3 fill-current" />
            파이프라인 실행
          </button>
        </div>
      </div>

      {/* Live S1 Incident Alert Bar (only when active) */}
      {openS1 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-[6px] border border-rose-700/25 bg-rose-700/[0.06] dark:border-rose-400/25 dark:bg-rose-400/[0.08] px-4 py-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Siren className="size-4 text-rose-700 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <StatusBadge label="S1 대응 중" tone="danger" pulse />
                <span className="font-mono font-semibold text-rose-800 dark:text-rose-300">
                  {openS1.id}
                </span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {openS1.title}
                </span>
              </div>
              <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                온콜 {openS1.owner} · 경과 {openS1.durationMin}분 · {openS1.impact}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => updateIncidentStatus(openS1.id, "mitigated", "개요에서 트래픽 우회 완화 전환")}
              className="rounded-[5px] border border-rose-700/30 bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-medium text-rose-800 dark:text-rose-300 hover:bg-rose-700/10 cursor-pointer"
            >
              완화 전환
            </button>
            <button
              type="button"
              onClick={() => updateIncidentStatus(openS1.id, "resolved", "개요에서 정상 복구 완료 처리")}
              className="rounded-[5px] bg-emerald-700 hover:bg-emerald-800 px-2.5 py-1 text-[12px] font-medium text-white cursor-pointer"
            >
              복구 완료
            </button>
            <button
              type="button"
              onClick={() => setActivePage("incidents")}
              className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              대응 콘솔
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* UNIFIED LIVE STATUS LEDGER: 장애 상황 · 자원 사용률 · 러너 가동률 · CI/CD */}
      {/* =================================================================== */}
      <section className="surface-card grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border-hairline)]">
        {/* Cell 1: 장애 상황 */}
        <div
          onClick={() => setActivePage("incidents")}
          className="p-4 sm:p-5 hover:bg-[var(--bg-subtle)]/40 transition-colors cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">실시간 장애 현황</span>
            <StatusBadge
              label={openS1 ? "S1 진행" : openIncidents.length > 0 ? "완화됨" : "정상"}
              tone={openS1 ? "danger" : openIncidents.length > 0 ? "warning" : "success"}
              pulse={Boolean(openS1)}
            />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[26px] font-semibold tracking-[-0.025em] text-[var(--text-primary)] tabular-nums">
                {openIncidents.length === 0 ? "0건" : `S1 ${openS1 ? 1 : 0} · S2 ${openS2Count}`}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>코어 6개 노드 중 {clusterResources.nodes.filter((n) => n.status === "healthy").length}개 정상</span>
              <span className="font-mono">MTTR 26분</span>
            </div>
          </div>
        </div>

        {/* Cell 2: 현재 자원 사용률 */}
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">클러스터 자원 사용률</span>
            <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
              {fmtInt(clusterResources.networkMbps)} Mbps
            </span>
          </div>
          <div className="space-y-2 tabular-nums">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                CPU {clusterResources.cpuPct}%
              </span>
              <span className="font-mono text-[13px] font-medium text-[var(--text-secondary)]">
                RAM {clusterResources.memPct}%
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-[11.5px]">
              <div>
                <div className="flex justify-between text-[var(--text-muted)] mb-1">
                  <span>NVMe IOPS</span>
                  <span className={cn("font-mono font-semibold", clusterResources.nvmeIopsPct > 78 ? "text-rose-700 dark:text-rose-400" : "text-[var(--text-primary)]")}>
                    {clusterResources.nvmeIopsPct}%
                  </span>
                </div>
                <ProgressBar
                  pct={clusterResources.nvmeIopsPct}
                  colorClass={clusterResources.nvmeIopsPct > 78 ? "bg-[#c81e32]" : "bg-[#1e4b7a] dark:bg-[#5d95ce]"}
                  heightClass="h-1"
                />
              </div>
              <div>
                <div className="flex justify-between text-[var(--text-muted)] mb-1">
                  <span>PG 풀</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">{clusterResources.pgPoolPct}%</span>
                </div>
                <ProgressBar pct={clusterResources.pgPoolPct} colorClass="bg-[#1e4b7a] dark:bg-[#5d95ce]" heightClass="h-1" />
              </div>
            </div>
          </div>
        </div>

        {/* Cell 3: 러너 가동률 */}
        <div
          onClick={() => setActivePage("runners")}
          className="p-4 sm:p-5 hover:bg-[var(--bg-subtle)]/40 transition-colors cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">실시간 러너 가동률</span>
            <span className="font-mono text-[11.5px] text-emerald-700 dark:text-emerald-400 font-medium">
              온라인 {onlineRunners.length}/{runners.length}
            </span>
          </div>
          <div className="space-y-2 tabular-nums">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-[26px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                {slotUtilPct}%
              </span>
              <span className="font-mono text-[12.5px] text-[var(--text-secondary)]">
                {busySlots} / {totalSlots} 슬롯
              </span>
            </div>
            <ProgressBar
              pct={slotUtilPct}
              colorClass={slotUtilPct > 85 ? "bg-[#c81e32]" : "bg-[#d94e1f] dark:bg-[#e86335]"}
              heightClass="h-1.5"
            />
            <div className="flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
              <span>평균 대기 {avgQueueSec.toFixed(1)}초</span>
              <span>중지 {pausedRunners.length} · 오프라인 {offlineRunners.length}</span>
            </div>
          </div>
        </div>

        {/* Cell 4: CI/CD 파이프라인 & 생산 기여 */}
        <div
          onClick={() => setActivePage("pipelines")}
          className="p-4 sm:p-5 hover:bg-[var(--bg-subtle)]/40 transition-colors cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">CI/CD 성공률 (7일)</span>
            <span className={cn("font-mono text-[11.5px] font-medium tabular-nums", rateDelta >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>
              {rateDelta >= 0 ? "+" : ""}{rateDelta.toFixed(1)}%p
            </span>
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-[26px] font-semibold tracking-[-0.025em] text-[var(--text-primary)] tabular-nums">
                {fmtPct(rate7)}
              </span>
              <span className="font-mono text-[12.5px] text-[var(--text-secondary)]">
                P50 {avgP50.toFixed(1)}분
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>주간 머지 84건</span>
              <span>1위: {TEAM_PRODUCTION_METRICS[0].team}</span>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* INFRASTRUCTURE NODES TABLE (7) + RUNNER EXECUTOR CAPACITY (5)       */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]">
            <div>
              <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                핵심 인프라 노드 자원 상태
              </h3>
              <p className="text-[12px] text-[var(--text-muted)]">
                Sidekiq 대기 큐 {clusterResources.queueDepth}건 · Redis 메모리 {clusterResources.redisMemPct}% · 전체 디스크 {clusterResources.diskPct}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage("storage-upgrade")}
              className="text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              스토리지 관리
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 text-[11.5px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pl-5 pr-3">노드 / 역할</th>
                  <th className="py-2.5 px-3">상태</th>
                  <th className="py-2.5 px-3 w-[125px]">CPU</th>
                  <th className="py-2.5 px-3 w-[125px]">메모리</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">디스크</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
                {clusterResources.nodes.map((node) => (
                  <tr key={node.name} className="hover:bg-[var(--bg-subtle)]/35 transition-colors">
                    <td className="py-2.5 pl-5 pr-3">
                      <div className="font-mono text-[12.5px] font-semibold text-[var(--text-primary)]">
                        {node.name}
                      </div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">{node.role}</div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StatusBadge
                        label={node.status === "healthy" ? "정상" : node.status === "degraded" ? "주의" : "과부하"}
                        tone={node.status === "healthy" ? "success" : node.status === "degraded" ? "warning" : "danger"}
                        pulse={node.status === "critical"}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar
                          pct={node.cpuPct}
                          colorClass={node.cpuPct > 80 ? "bg-[#c81e32]" : "bg-[#1e4b7a] dark:bg-[#5d95ce]"}
                          heightClass="h-1.5"
                        />
                        <span className="font-mono text-[12px] w-8 text-right text-[var(--text-primary)]">
                          {node.cpuPct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <ProgressBar
                          pct={node.memPct}
                          colorClass={node.memPct > 82 ? "bg-amber-600" : "bg-slate-500 dark:bg-slate-400"}
                          heightClass="h-1.5"
                        />
                        <span className="font-mono text-[12px] w-8 text-right text-[var(--text-primary)]">
                          {node.memPct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono text-[12.5px] text-[var(--text-secondary)]">
                      {node.diskPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Runner Fleet Breakdown (flat divided sheet) */}
        <section className="surface-card xl:col-span-5 flex flex-col justify-between overflow-hidden">
          <div>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]">
              <div>
                <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                  실행기별 러너 가동 현황
                </h3>
                <p className="text-[12px] text-[var(--text-muted)]">
                  전체 {totalSlots}슬롯 중 {busySlots}개 작업 실행 중
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage("runners")}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                <Server className="size-3.5" />
                플릿 제어
              </button>
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              {executorSummary.map((ex) => (
                <div key={ex.label} className="px-5 py-3.5">
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--text-primary)]">{ex.label}</span>
                      <span className="font-mono text-[11.5px] text-[var(--text-muted)]">
                        ({ex.online}/{ex.total}대 온라인)
                      </span>
                    </div>
                    <span className="font-mono text-[12.5px] font-semibold text-[var(--text-primary)] tabular-nums">
                      {ex.active}/{ex.max} 슬롯 ({ex.pct}%)
                    </span>
                  </div>
                  <ProgressBar
                    pct={ex.pct}
                    colorClass={ex.pct > 80 ? "bg-[#c81e32]" : "bg-[#1e4b7a] dark:bg-[#5d95ce]"}
                    heightClass="h-1.5"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 px-5 py-3 flex items-center justify-between text-[12px]">
            <span className="text-[var(--text-secondary)]">
              구버전 러너 <strong>{runners.filter((r) => !r.versionCurrent).length}대</strong> 업데이트 필요
            </span>
            <button
              type="button"
              onClick={() => setActivePage("runners")}
              className="font-medium text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              상세 보기 →
            </button>
          </div>
        </section>
      </div>

      {/* =================================================================== */}
      {/* PIPELINE TREND CHART (8) + ACTION QUEUE (4)                         */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-8 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                CI/CD 파이프라인 실행 추이
              </h3>
              <p className="text-[12px] text-[var(--text-muted)]">
                일별 성공 · 실패 건수 및 P50 소요 시간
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

          <div className="h-[248px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSlice} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="steelGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={steelColor} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={steelColor} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="crimsonGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={crimsonColor} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={crimsonColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis tick={{ fill: axisColor, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const d = payload[0].payload
                    const total = d.success + d.failed + d.canceled
                    const rate = ((d.success / (d.success + d.failed)) * 100).toFixed(1)
                    return (
                      <div className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 shadow-md text-[12px]">
                        <div className="font-mono font-semibold text-[var(--text-primary)] mb-1">
                          {d.date} · 총 {fmtInt(total)}건
                        </div>
                        <div className="space-y-0.5 tabular-nums">
                          <div className="flex justify-between gap-4">
                            <span className="text-[var(--text-secondary)]">성공</span>
                            <span className="font-mono font-semibold text-[var(--accent)]">
                              {fmtInt(d.success)} ({rate}%)
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-[var(--text-secondary)]">실패</span>
                            <span className="font-mono font-semibold text-rose-700 dark:text-rose-400">
                              {d.failed}건
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-[var(--text-secondary)]">P50 / P95</span>
                            <span className="font-mono text-[var(--text-primary)]">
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
                  stroke={steelColor}
                  strokeWidth={2}
                  fill="url(#steelGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="failed"
                  name="실패"
                  stroke={crimsonColor}
                  strokeWidth={1.6}
                  fill="url(#crimsonGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Flat Action Queue — zero nested cards */}
        <section className="surface-card xl:col-span-4 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]">
            <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">즉시 확인 항목</h3>
            <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
              {attentionItems.length}건
            </span>
          </div>

          <div className="flex-1 divide-y divide-[var(--border-hairline)]">
            {attentionItems.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[var(--text-muted)]">
                긴급 대응이나 승인 대기 항목이 없습니다.
              </div>
            ) : (
              attentionItems.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={item.action}
                  className="w-full flex items-start justify-between gap-3 px-5 py-3 text-left hover:bg-[var(--bg-subtle)]/45 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge label={item.tag} tone={item.tone} dot={false} />
                      <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)] truncate">{item.desc}</p>
                  </div>
                  <ChevronRight className="size-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* =================================================================== */}
      {/* 52-WEEK HEATMAP (7) + LIVE ACTIVITY LOG (5)                         */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                연간 52주 엔지니어링 커밋 밀도
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
                최근 1년 총 <span className="font-mono font-semibold text-[var(--text-primary)]">{fmtInt(totalYearCommits)}</span>건 ·{" "}
                {hoveredCell ? (
                  <span className="font-mono font-semibold text-[var(--accent)]">
                    {hoveredCell.date} ({hoveredCell.count}건)
                  </span>
                ) : (
                  "셀에 커서를 올려 일별 커밋 수를 확인하세요"
                )}
              </p>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <span>적음</span>
              {[0, 1, 2, 3, 4].map((lvl) => (
                <span
                  key={lvl}
                  className={cn(
                    "size-2.5 rounded-[2px]",
                    lvl === 0 && "bg-[#e7e5de] dark:bg-[#222730]",
                    lvl === 1 && "bg-[#bdd3e7] dark:bg-[#1e354d]",
                    lvl === 2 && "bg-[#7ba7d0] dark:bg-[#2a547d]",
                    lvl === 3 && "bg-[#3871a8] dark:bg-[#447cb3]",
                    lvl === 4 && "bg-[#1a436e] dark:bg-[#77afe6]"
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
                        "w-full aspect-square rounded-[2px] focus:outline-none",
                        cell.level === 0 && "bg-[#e7e5de] dark:bg-[#222730]",
                        cell.level === 1 && "bg-[#bdd3e7] dark:bg-[#1e354d]",
                        cell.level === 2 && "bg-[#7ba7d0] dark:bg-[#2a547d]",
                        cell.level === 3 && "bg-[#3871a8] dark:bg-[#447cb3]",
                        cell.level === 4 && "bg-[#1a436e] dark:bg-[#77afe6]"
                      )}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>최고 활동 요일: <strong className="text-[var(--text-primary)]">목요일 (평균 142건)</strong></span>
            <button
              type="button"
              onClick={() => setActivePage("impact")}
              className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              팀 · 개인 기여 레이더
              <ArrowRight className="size-3.5" />
            </button>
          </div>
        </section>

        <section className="surface-card xl:col-span-5 flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[var(--border-hairline)]">
            <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">최근 운영 이벤트</h3>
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
              <div key={act.id} className="flex items-start justify-between gap-3 px-5 py-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={cn(
                      "mt-1.5 size-1.5 shrink-0 rounded-full",
                      act.status === "critical" && "bg-[#c81e32]",
                      act.status === "warning" && "bg-amber-600",
                      act.status === "good" && "bg-emerald-600",
                      act.status === "info" && "bg-[#1e4b7a] dark:bg-[#5d95ce]"
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--text-primary)] leading-snug">
                      {act.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                      {act.actor} · <span className="font-mono">{act.target}</span>
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11.5px] text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                  {fmtRelativeTime(act.minutesAgo)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
