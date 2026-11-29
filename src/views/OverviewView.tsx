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
            category: "S1 장애",
            urgent: true,
            title: `${openS1.id} · ${openS1.service} 읽기 레이턴시 급증`,
            meta: `${openS1.owner} · ${openS1.durationMin}분 경과`,
            action: () => setActivePage("incidents"),
          },
        ]
      : []),
    ...(openCriticalVulns > 0
      ? [
          {
            category: "보안",
            urgent: true,
            title: `Critical 취약점 ${openCriticalVulns}건 (CVE-2026-4120)`,
            meta: "data/feature-store 정책 게이트 차단",
            action: () => setActivePage("security-audit"),
          },
        ]
      : []),
    ...(pendingAccess > 0
      ? [
          {
            category: "권한 결재",
            urgent: false,
            title: `접근 권한 승인 요청 ${pendingAccess}건 대기`,
            meta: "2인 승인 검토 필요",
            action: () => setActivePage("users-access"),
          },
        ]
      : []),
    ...(staleMRs > 0
      ? [
          {
            category: "리뷰 지연",
            urgent: false,
            title: `48시간 이상 정체된 MR ${staleMRs}건`,
            meta: "리뷰어 리마인드 권장",
            action: () => setActivePage("merge-requests"),
          },
        ]
      : []),
    ...(failedPipelines > 0
      ? [
          {
            category: "CI 실패",
            urgent: false,
            title: `최근 실패 파이프라인 ${failedPipelines}건`,
            meta: "실패 잡 재실행 가능",
            action: () => setActivePage("pipelines"),
          },
        ]
      : []),
  ]

  const linePrimary = theme === "dark" ? "#60a5fa" : "#2563eb"
  const lineFailed = theme === "dark" ? "#fb7185" : "#e11d48"
  const gridStroke = theme === "dark" ? "#1f232b" : "#f0f1f4"
  const axisColor = theme === "dark" ? "#6e7785" : "#8b95a1"

  return (
    <div className="space-y-11">
      {/* Page Title Row — pure Toss / Stripe calm header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)] leading-tight">
            개요
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
            {CLUSTER_INFO.instanceName} · {CLUSTER_INFO.edition} {CLUSTER_INFO.currentVersion} · 가용성 99.97%
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setActivePage("impact")}
            className="text-[13.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            생산성 · 기여 보기
          </button>
          <button
            type="button"
            onClick={() => triggerNewPipeline("platform/gateway-api")}
            className="rounded-lg bg-[#191f28] dark:bg-[#f2f4f7] hover:opacity-88 px-4 py-2 text-[13.5px] font-semibold text-white dark:text-[#191f28] transition-opacity cursor-pointer"
          >
            파이프라인 실행
          </button>
        </div>
      </div>

      {/* Calm Inline S1 Notice Strip — no heavy border box */}
      {openS1 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-lg bg-[#fff5f6] dark:bg-rose-500/10 px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px]">
            <StatusBadge label="S1 장애 진행 중" tone="danger" pulse />
            <span className="font-semibold text-[var(--text-primary)]">{openS1.title}</span>
            <span className="text-[var(--text-muted)]">
              {openS1.owner} · {openS1.durationMin}분 경과
            </span>
          </div>
          <div className="flex items-center gap-4 text-[13px] font-medium shrink-0">
            <button
              type="button"
              onClick={() => updateIncidentStatus(openS1.id, "mitigated", "개요에서 완화 전환")}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              완화 전환
            </button>
            <button
              type="button"
              onClick={() => updateIncidentStatus(openS1.id, "resolved", "개요에서 복구 완료 처리")}
              className="text-[#e11d48] dark:text-[#fb7185] font-semibold hover:underline cursor-pointer"
            >
              복구 완료
            </button>
            <button
              type="button"
              onClick={() => setActivePage("incidents")}
              className="text-[var(--accent)] hover:underline cursor-pointer"
            >
              상세 →
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4 UNBOXED BIG NUMBERS: 장애 상황 · 자원 사용률 · 러너 가동률 · CI/CD */}
      {/* ================================================================= */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 pb-8 border-b border-[var(--border-hairline)]">
        {/* 1. 장애 현황 */}
        <div
          onClick={() => setActivePage("incidents")}
          className="cursor-pointer group"
        >
          <div className="text-[13px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
            현재 장애 현황
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span
              className={cn(
                "text-[32px] font-bold leading-none tracking-[-0.035em] tabular-nums",
                openS1 ? "text-[#e11d48] dark:text-[#fb7185]" : "text-[var(--text-primary)]"
              )}
            >
              {openIncidents.length === 0 ? "정상" : `S1 ${openS1 ? 1 : 0}건`}
            </span>
            {openS2Count > 0 && (
              <span className="text-[13px] font-medium text-[var(--text-muted)]">
                S2 완화 {openS2Count}
              </span>
            )}
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)]">
            코어 노드 {clusterResources.nodes.filter((n) => n.status === "healthy").length}/6 정상 · MTTR 26분
          </div>
        </div>

        {/* 2. 클러스터 자원 */}
        <div>
          <div className="text-[13px] font-medium text-[var(--text-muted)]">
            클러스터 자원 사용률
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-[32px] font-bold leading-none tracking-[-0.035em] text-[var(--text-primary)]">
              {clusterResources.cpuPct}%
            </span>
            <span className="text-[13px] text-[var(--text-muted)]">CPU</span>
            <span className="text-[14px] font-semibold text-[var(--text-secondary)] ml-1">
              RAM {clusterResources.memPct}%
            </span>
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
            IOPS{" "}
            <span className={cn(clusterResources.nvmeIopsPct >= 80 && "text-[#e11d48] dark:text-[#fb7185] font-semibold")}>
              {clusterResources.nvmeIopsPct}%
            </span>{" "}
            · PG {clusterResources.pgPoolPct}% · {fmtInt(clusterResources.networkMbps)} Mbps
          </div>
        </div>

        {/* 3. 러너 가동률 */}
        <div
          onClick={() => setActivePage("runners")}
          className="cursor-pointer group"
        >
          <div className="text-[13px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
            러너 가동률
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-[32px] font-bold leading-none tracking-[-0.035em] text-[var(--text-primary)]">
              {slotUtilPct}%
            </span>
            <span className="text-[13px] text-[var(--text-muted)]">
              {busySlots} / {totalSlots} 슬롯
            </span>
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)] tabular-nums">
            온라인 {onlineRunners.length} · 중지 {pausedRunners.length} · 오프라인 {offlineRunners.length} · 대기 {avgQueueSec.toFixed(1)}초
          </div>
        </div>

        {/* 4. CI/CD 성공률 */}
        <div
          onClick={() => setActivePage("pipelines")}
          className="cursor-pointer group"
        >
          <div className="text-[13px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
            파이프라인 성공률
          </div>
          <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
            <span className="text-[32px] font-bold leading-none tracking-[-0.035em] text-[var(--text-primary)]">
              {fmtPct(rate7)}
            </span>
            <span
              className={cn(
                "text-[13px] font-medium",
                rateDelta >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-[#e11d48] dark:text-[#fb7185]"
              )}
            >
              {rateDelta >= 0 ? "+" : ""}{rateDelta.toFixed(1)}%p
            </span>
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)] tabular-nums">
            최근 7일 · 중앙 소요 {avgP50.toFixed(1)}분 · 주간 머지 84건
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* INFRASTRUCTURE NODES + RUNNER FLEET (CLEAN BORDERLESS TABLES)     */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-8 border-b border-[var(--border-hairline)]">
        {/* Left: Core Infrastructure Nodes (7 cols) — NO progress bars! */}
        <section className="lg:col-span-7">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              클러스터 노드 자원
            </h2>
            <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
              Sidekiq 큐 {clusterResources.queueDepth} · Redis {clusterResources.redisMemPct}% · 디스크 {clusterResources.diskPct}%
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4 font-medium">노드</th>
                  <th className="py-2.5 px-3 font-medium">상태</th>
                  <th className="py-2.5 px-3 text-right font-medium">CPU</th>
                  <th className="py-2.5 px-3 text-right font-medium">메모리</th>
                  <th className="py-2.5 pl-3 text-right font-medium">디스크</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px] tabular-nums">
                {clusterResources.nodes.map((node) => (
                  <tr key={node.name} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                    <td className="py-3 pr-4">
                      <span className="font-mono text-[13px] font-medium text-[var(--text-primary)]">
                        {node.name}
                      </span>
                      <span className="ml-2 text-[12px] text-[var(--text-muted)]">{node.role}</span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusBadge
                        label={node.status === "healthy" ? "정상" : node.status === "degraded" ? "주의" : "과부하"}
                        tone={node.status === "healthy" ? "success" : node.status === "degraded" ? "warning" : "danger"}
                        dot={node.status !== "healthy"}
                        pulse={node.status === "critical"}
                      />
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-mono",
                        node.cpuPct >= 80
                          ? "font-semibold text-[#e11d48] dark:text-[#fb7185]"
                          : "text-[var(--text-primary)]"
                      )}
                    >
                      {node.cpuPct}%
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-mono",
                        node.memPct >= 82
                          ? "font-semibold text-[#d97706] dark:text-[#fbbf24]"
                          : "text-[var(--text-secondary)]"
                      )}
                    >
                      {node.memPct}%
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-[var(--text-muted)]">
                      {node.diskPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right: Runner Executors (5 cols) — clean tabular numbers */}
        <section className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                러너 실행기별 가동
              </h2>
              <button
                type="button"
                onClick={() => setActivePage("runners")}
                className="text-[12.5px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                전체 관리 →
              </button>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3 font-medium">실행기</th>
                  <th className="py-2.5 px-3 text-right font-medium">온라인</th>
                  <th className="py-2.5 px-3 text-right font-medium">슬롯</th>
                  <th className="py-2.5 pl-3 text-right font-medium">가동률</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px] tabular-nums">
                {executorSummary.map((ex) => (
                  <tr key={ex.label} className="hover:bg-[var(--bg-subtle)]/60 transition-colors">
                    <td className="py-3 pr-3 font-medium text-[var(--text-primary)]">{ex.label}</td>
                    <td className="py-3 px-3 text-right font-mono text-[var(--text-muted)]">
                      {ex.online}/{ex.total}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[var(--text-secondary)]">
                      {ex.active}/{ex.max}
                    </td>
                    <td
                      className={cn(
                        "py-3 pl-3 text-right font-mono font-semibold",
                        ex.pct >= 80
                          ? "text-[#e11d48] dark:text-[#fb7185]"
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

          <div className="mt-5 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[12.5px] text-[var(--text-muted)]">
            <span>구버전 러너 {runners.filter((r) => !r.versionCurrent).length}대 업데이트 권장</span>
            <button
              type="button"
              onClick={() => setActivePage("storage-upgrade")}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              업그레이드 계획
            </button>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* PRIMARY CHART DIRECTLY ON PURE WHITE (clean thin stroke)          */}
      {/* ================================================================= */}
      <section className="pb-8 border-b border-[var(--border-hairline)]">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            파이프라인 실행 추이
          </h2>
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

        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartSlice} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisColor, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                minTickGap={26}
              />
              <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null
                  const d = payload[0].payload
                  const rate = ((d.success / (d.success + d.failed)) * 100).toFixed(1)
                  return (
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-lg text-[12.5px]">
                      <div className="font-mono text-[12px] text-[var(--text-muted)] mb-1">{d.date}</div>
                      <div className="space-y-0.5 tabular-nums">
                        <div className="flex justify-between gap-5">
                          <span className="text-[var(--text-secondary)]">성공</span>
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {fmtInt(d.success)} ({rate}%)
                          </span>
                        </div>
                        <div className="flex justify-between gap-5">
                          <span className="text-[var(--text-secondary)]">실패</span>
                          <span className="font-mono font-semibold text-[#e11d48] dark:text-[#fb7185]">
                            {d.failed}건
                          </span>
                        </div>
                        <div className="flex justify-between gap-5">
                          <span className="text-[var(--text-secondary)]">P50</span>
                          <span className="font-mono text-[var(--text-secondary)]">{d.p50Min}분</span>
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
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="failed"
                name="실패"
                stroke={lineFailed}
                strokeWidth={1.6}
                dot={false}
                activeDot={{ r: 3.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* ================================================================= */}
      {/* ACTION ITEMS (5) + RECENT EVENTS (7) — CLEAN BORDERLESS LISTS     */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-8 border-b border-[var(--border-hairline)]">
        <section className="lg:col-span-5">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              확인 필요
            </h2>
            <span className="font-mono text-[12px] text-[var(--text-muted)]">{attentionItems.length}건</span>
          </div>

          <div className="divide-y divide-[var(--border-hairline)]">
            {attentionItems.length === 0 ? (
              <p className="py-6 text-[13.5px] text-[var(--text-muted)]">
                즉시 확인이 필요한 항목이 없습니다.
              </p>
            ) : (
              attentionItems.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={item.action}
                  className="w-full py-3.5 text-left hover:bg-[var(--bg-subtle)]/50 transition-colors cursor-pointer flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[13.5px]">
                      <span
                        className={cn(
                          "text-[12px] font-semibold shrink-0",
                          item.urgent ? "text-[#e11d48] dark:text-[#fb7185]" : "text-[var(--text-muted)]"
                        )}
                      >
                        {item.category}
                      </span>
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {item.title}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-[var(--text-muted)]">{item.meta}</div>
                  </div>
                  <span className="text-[12.5px] text-[var(--text-muted)] shrink-0">→</span>
                </button>
              ))
            )}
          </div>
        </section>

        <section className="lg:col-span-7">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              최근 활동
            </h2>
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

          <div className="divide-y divide-[var(--border-hairline)]">
            {filteredActivities.slice(0, 6).map((act) => (
              <div key={act.id} className="py-3 flex items-baseline justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                    {act.title}
                  </span>
                  <span className="ml-2 text-[12.5px] text-[var(--text-muted)]">
                    {act.actor} · <span className="font-mono">{act.target}</span>
                  </span>
                </div>
                <span className="font-mono text-[12px] text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                  {fmtRelativeTime(act.minutesAgo)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* 52-WEEK COMMIT DENSITY (UNBOXED, DIRECTLY ON WHITE)               */}
      {/* ================================================================= */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              연간 커밋 활동
            </h2>
            <span className="text-[13px] text-[var(--text-muted)] tabular-nums">
              {hoveredCell
                ? `${hoveredCell.date} · ${hoveredCell.count}건`
                : `최근 1년 ${fmtInt(totalYearCommits)}건`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActivePage("impact")}
            className="text-[13px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            팀 · 개인 기여 분석 →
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
                    "w-full aspect-square rounded-[2px] focus:outline-none",
                    cell.level === 0 && "bg-[#f1f3f5] dark:bg-[#1a1d24]",
                    cell.level === 1 && "bg-[#dbeafe] dark:bg-[#172554]",
                    cell.level === 2 && "bg-[#93c5fd] dark:bg-[#1d4ed8]",
                    cell.level === 3 && "bg-[#3b82f6] dark:bg-[#3b82f6]",
                    cell.level === 4 && "bg-[#1d4ed8] dark:bg-[#93c5fd]"
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
