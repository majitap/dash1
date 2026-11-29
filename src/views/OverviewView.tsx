import React, { useMemo, useState } from "react"
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import {
  CLUSTER_INFO,
  DAILY_PIPELINES,
  YEAR_HEATMAP,
} from "../data/mockData"
import { cn, fmtInt, fmtPct, fmtRelativeTime } from "../lib/format"
import { useDash } from "../store/DashContext"
import { SegmentedTabs, StatusBadge } from "../components/ui/Primitives"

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
            code: "S1",
            urgent: true,
            title: `${openS1.id} · ${openS1.service} 읽기 레이턴시 급증`,
            meta: `${openS1.owner} · ${openS1.durationMin}m`,
            action: () => setActivePage("incidents"),
          },
        ]
      : []),
    ...(openCriticalVulns > 0
      ? [
          {
            code: "SEC",
            urgent: true,
            title: `Critical 취약점 ${openCriticalVulns}건 (CVE-2026-4120)`,
            meta: "data/feature-store",
            action: () => setActivePage("security-audit"),
          },
        ]
      : []),
    ...(pendingAccess > 0
      ? [
          {
            code: "IAM",
            urgent: false,
            title: `접근 권한 승인 대기 ${pendingAccess}건`,
            meta: "2인 승인 필요",
            action: () => setActivePage("users-access"),
          },
        ]
      : []),
    ...(staleMRs > 0
      ? [
          {
            code: "MR",
            urgent: false,
            title: `48시간 이상 정체된 MR ${staleMRs}건`,
            meta: "리뷰 지연",
            action: () => setActivePage("merge-requests"),
          },
        ]
      : []),
    ...(failedPipelines > 0
      ? [
          {
            code: "CI",
            urgent: false,
            title: `최근 실패 파이프라인 ${failedPipelines}건`,
            meta: "재실행 가능",
            action: () => setActivePage("pipelines"),
          },
        ]
      : []),
  ]

  // Pure Vercel Analytics monochrome primary stroke + semantic red failure line
  const linePrimary = theme === "dark" ? "#ededed" : "#171717"
  const lineFailed = theme === "dark" ? "#ef4444" : "#dc2626"
  const gridStroke = theme === "dark" ? "#1e1e1e" : "#ededed"
  const axisColor = theme === "dark" ? "#666666" : "#8a8a8a"

  return (
    <div className="space-y-5">
      {/* Compact Linear / Vercel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            개요
          </h1>
          <span className="font-mono text-[12px] text-[var(--text-muted)]">
            v{CLUSTER_INFO.currentVersion} · 가용성 99.97%
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePage("impact")}
            className="h-8 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] px-3 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            생산성 · 기여
          </button>
          <button
            type="button"
            onClick={() => triggerNewPipeline("platform/gateway-api")}
            className="h-8 rounded-[5px] bg-[var(--text-primary)] hover:opacity-88 px-3.5 text-[12.5px] font-medium text-[var(--bg-canvas)] transition-opacity cursor-pointer"
          >
            파이프라인 실행
          </button>
        </div>
      </div>

      {/* Slim Monochrome S1 Incident Strip (red dot + crisp actions only) */}
      {openS1 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 rounded-[6px] border border-[#ef4444]/35 bg-[#ef4444]/[0.06] px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px]">
            <StatusBadge label="S1" tone="danger" pulse />
            <span className="font-mono text-[12px] text-[var(--text-muted)]">{openS1.id}</span>
            <span className="font-medium text-[var(--text-primary)]">{openS1.title}</span>
            <span className="font-mono text-[11.5px] text-[var(--text-muted)]">
              ({openS1.durationMin}m · {openS1.owner})
            </span>
          </div>
          <div className="flex items-center gap-2 text-[12px] shrink-0">
            <button
              type="button"
              onClick={() => updateIncidentStatus(openS1.id, "mitigated", "개요에서 완화 전환")}
              className="rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              완화
            </button>
            <button
              type="button"
              onClick={() => updateIncidentStatus(openS1.id, "resolved", "개요에서 복구 완료 처리")}
              className="rounded-[4px] bg-[#dc2626] hover:bg-[#b91c1c] px-2.5 py-1 font-medium text-white cursor-pointer"
            >
              복구 완료
            </button>
            <button
              type="button"
              onClick={() => setActivePage("incidents")}
              className="px-1.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              상세 →
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* VERCEL OBSERVABILITY JOINED 4-CELL LIVE STATUS GRID               */}
      {/* ================================================================= */}
      <section className="surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] overflow-hidden">
        {/* 1. 장애 현황 */}
        <div
          onClick={() => setActivePage("incidents")}
          className="p-4 hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>장애 현황</span>
            <span className="font-mono">MTTR 26m</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={cn(
                "font-mono text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums",
                openS1 ? "text-[#dc2626] dark:text-[#ef4444]" : "text-[var(--text-primary)]"
              )}
            >
              {openIncidents.length === 0 ? "정상" : `S1 ${openS1 ? 1 : 0}`}
            </span>
            {openS2Count > 0 && (
              <span className="font-mono text-[12px] text-[var(--text-muted)]">
                · S2 완화 {openS2Count}
              </span>
            )}
          </div>
          <div className="mt-2 font-mono text-[11.5px] text-[var(--text-muted)]">
            노드 {clusterResources.nodes.filter((n) => n.status === "healthy").length}/6 정상
          </div>
        </div>

        {/* 2. 클러스터 자원 사용률 */}
        <div className="p-4">
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>자원 사용률</span>
            <span className="font-mono tabular-nums">{fmtInt(clusterResources.networkMbps)} Mbps</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)]">
              {clusterResources.cpuPct}%
            </span>
            <span className="text-[11.5px] text-[var(--text-muted)]">CPU</span>
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">
              RAM {clusterResources.memPct}%
            </span>
          </div>
          <div className="mt-2 font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
            IOPS{" "}
            <span className={cn(clusterResources.nvmeIopsPct >= 80 && "text-[#dc2626] dark:text-[#ef4444] font-semibold")}>
              {clusterResources.nvmeIopsPct}%
            </span>
            {" · "}PG {clusterResources.pgPoolPct}% · Redis {clusterResources.redisMemPct}%
          </div>
        </div>

        {/* 3. 러너 가동률 */}
        <div
          onClick={() => setActivePage("runners")}
          className="p-4 hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>러너 가동률</span>
            <span className="font-mono tabular-nums">대기 {avgQueueSec.toFixed(1)}s</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)]">
              {slotUtilPct}%
            </span>
            <span className="text-[12px] text-[var(--text-muted)]">
              {busySlots}/{totalSlots} 슬롯
            </span>
          </div>
          <div className="mt-2 font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
            온라인 {onlineRunners.length} · 중지 {pausedRunners.length} · 오프라인 {offlineRunners.length}
          </div>
        </div>

        {/* 4. CI/CD 성공률 */}
        <div
          onClick={() => setActivePage("pipelines")}
          className="p-4 hover:bg-[var(--bg-hover)]/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>파이프라인 (7d)</span>
            <span
              className={cn(
                "font-mono tabular-nums",
                rateDelta >= 0 ? "text-[#16a34a] dark:text-[#22c55e]" : "text-[#dc2626] dark:text-[#ef4444]"
              )}
            >
              {rateDelta >= 0 ? "+" : ""}{rateDelta.toFixed(1)}%p
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-[24px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)]">
              {fmtPct(rate7)}
            </span>
            <span className="text-[12px] text-[var(--text-muted)]">
              P50 {avgP50.toFixed(1)}m
            </span>
          </div>
          <div className="mt-2 font-mono text-[11.5px] text-[var(--text-muted)]">
            주간 머지 84건 · 디스크 {clusterResources.diskPct}%
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* INFRASTRUCTURE NODES (7) + RUNNER FLEET (5) — LINEAR CRISP TABLES */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="surface-card lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-hairline)]">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">클러스터 노드 자원</h2>
            <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
              Sidekiq 큐 {clusterResources.queueDepth}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11.5px] text-[var(--text-muted)]">
                  <th className="py-2 pl-4 pr-3 font-medium">노드</th>
                  <th className="py-2 px-3 font-medium">상태</th>
                  <th className="py-2 px-3 text-right font-medium">CPU</th>
                  <th className="py-2 px-3 text-right font-medium">메모리</th>
                  <th className="py-2 pl-3 pr-4 text-right font-medium">디스크</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[12.5px] tabular-nums">
                {clusterResources.nodes.map((node) => (
                  <tr key={node.name} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-2.5 pl-4 pr-3">
                      <span className="font-mono font-medium text-[var(--text-primary)]">{node.name}</span>
                      <span className="ml-2 text-[11.5px] text-[var(--text-muted)]">{node.role}</span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StatusBadge
                        label={node.status === "healthy" ? "정상" : node.status === "degraded" ? "주의" : "과부하"}
                        tone={node.status === "healthy" ? "success" : node.status === "degraded" ? "warning" : "danger"}
                        pulse={node.status === "critical"}
                      />
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono",
                        node.cpuPct >= 80
                          ? "font-semibold text-[#dc2626] dark:text-[#ef4444]"
                          : "text-[var(--text-primary)]"
                      )}
                    >
                      {node.cpuPct}%
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono",
                        node.memPct >= 82
                          ? "font-semibold text-[#d97706] dark:text-[#f59e0b]"
                          : "text-[var(--text-secondary)]"
                      )}
                    >
                      {node.memPct}%
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono text-[var(--text-muted)]">
                      {node.diskPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface-card lg:col-span-5 flex flex-col justify-between overflow-hidden">
          <div>
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-hairline)]">
              <h2 className="text-[13px] font-medium text-[var(--text-primary)]">러너 실행기별 가동</h2>
              <button
                type="button"
                onClick={() => setActivePage("runners")}
                className="font-mono text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                제어 →
              </button>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11.5px] text-[var(--text-muted)]">
                  <th className="py-2 pl-4 pr-3 font-medium">실행기</th>
                  <th className="py-2 px-3 text-right font-medium">온라인</th>
                  <th className="py-2 px-3 text-right font-medium">슬롯</th>
                  <th className="py-2 pl-3 pr-4 text-right font-medium">가동률</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[12.5px] tabular-nums">
                {executorSummary.map((ex) => (
                  <tr key={ex.label} className="hover:bg-[var(--bg-hover)] transition-colors">
                    <td className="py-2.5 pl-4 pr-3 font-mono text-[var(--text-primary)]">{ex.label}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-[var(--text-muted)]">
                      {ex.online}/{ex.total}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[var(--text-secondary)]">
                      {ex.active}/{ex.max}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 pl-3 pr-4 text-right font-mono font-medium",
                        ex.pct >= 80
                          ? "text-[#dc2626] dark:text-[#ef4444]"
                          : "text-[var(--text-primary)]"
                      )}
                    >
                      {ex.pct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>구버전 러너 {runners.filter((r) => !r.versionCurrent).length}대</span>
            <button
              type="button"
              onClick={() => setActivePage("storage-upgrade")}
              className="hover:text-[var(--text-primary)] cursor-pointer"
            >
              업그레이드 계획 →
            </button>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* VERCEL ANALYTICS MONOCHROME LINE CHART (8) + ACTION QUEUE (4)     */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="surface-card lg:col-span-8 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">파이프라인 실행 추이</h2>
            <SegmentedTabs
              value={range}
              onChange={setRange}
              options={[
                { value: "7d", label: "7d" },
                { value: "14d", label: "14d" },
                { value: "30d", label: "30d" },
                { value: "90d", label: "90d" },
              ]}
            />
          </div>

          <div className="h-[225px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSlice} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const d = payload[0].payload
                    const rate = ((d.success / (d.success + d.failed)) * 100).toFixed(1)
                    return (
                      <div className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-[12px] font-mono">
                        <div className="text-[var(--text-muted)] mb-1">{d.date}</div>
                        <div className="space-y-0.5 tabular-nums">
                          <div className="flex justify-between gap-4">
                            <span className="text-[var(--text-secondary)]">성공</span>
                            <span className="text-[var(--text-primary)]">{fmtInt(d.success)} ({rate}%)</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-[var(--text-secondary)]">실패</span>
                            <span className="text-[#ef4444]">{d.failed}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-[var(--text-secondary)]">P50</span>
                            <span className="text-[var(--text-secondary)]">{d.p50Min}m</span>
                          </div>
                        </div>
                      </div>
                    )
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="success"
                  name="성공"
                  stroke={linePrimary}
                  strokeWidth={1.7}
                  dot={false}
                  activeDot={{ r: 3.5 }}
                />
                <Line
                  type="monotone"
                  dataKey="failed"
                  name="실패"
                  stroke={lineFailed}
                  strokeWidth={1.4}
                  dot={false}
                  activeDot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card lg:col-span-4 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-hairline)]">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">확인 필요</h2>
            <span className="font-mono text-[11.5px] text-[var(--text-muted)]">{attentionItems.length}</span>
          </div>

          <div className="flex-1 divide-y divide-[var(--border-hairline)]">
            {attentionItems.length === 0 ? (
              <div className="p-5 text-[12.5px] text-[var(--text-muted)]">확인 필요 항목 없음</div>
            ) : (
              attentionItems.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={item.action}
                  className="w-full px-4 py-2.5 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[12.5px]">
                      <span
                        className={cn(
                          "font-mono text-[11px] font-semibold w-7 shrink-0",
                          item.urgent ? "text-[#dc2626] dark:text-[#ef4444]" : "text-[var(--text-muted)]"
                        )}
                      >
                        {item.code}
                      </span>
                      <span className="text-[var(--text-primary)] truncate">{item.title}</span>
                    </div>
                    <div className="pl-9 text-[11.5px] text-[var(--text-muted)] truncate">{item.meta}</div>
                  </div>
                  <span className="font-mono text-[11.5px] text-[var(--text-muted)] shrink-0">→</span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* MONOCHROME 52-WEEK HEATMAP (7) + EVENT STREAM (5)                 */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="surface-card lg:col-span-7 p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-[13px] font-medium text-[var(--text-primary)]">연간 커밋 밀도</h2>
              <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                {hoveredCell
                  ? `${hoveredCell.date} · ${hoveredCell.count}`
                  : `${fmtInt(totalYearCommits)} commits`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActivePage("impact")}
              className="font-mono text-[11.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              생산성 분석 →
            </button>
          </div>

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
                      "w-full aspect-square rounded-[1.5px] focus:outline-none",
                      cell.level === 0 && "bg-[#efefef] dark:bg-[#191919]",
                      cell.level === 1 && "bg-[#d4d4d4] dark:bg-[#303030]",
                      cell.level === 2 && "bg-[#a3a3a3] dark:bg-[#575757]",
                      cell.level === 3 && "bg-[#525252] dark:bg-[#9e9e9e]",
                      cell.level === 4 && "bg-[#171717] dark:bg-[#ededed]"
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card lg:col-span-5 flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-[var(--border-hairline)]">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">최근 이벤트</h2>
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
            {filteredActivities.slice(0, 5).map((act) => (
              <div key={act.id} className="px-4 py-2.5 flex items-baseline justify-between gap-3">
                <div className="min-w-0 truncate">
                  <span className="text-[12.5px] text-[var(--text-primary)]">{act.title}</span>
                  <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">{act.target}</span>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap tabular-nums">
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
