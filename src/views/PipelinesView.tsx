import React, { useMemo, useState } from "react"
import {
  CheckCircle2,
  Clock,
  GitBranch,
  Play,
  RotateCcw,
  Search,
  Terminal,
  Workflow,
  XCircle,
} from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { DAILY_PIPELINES, FAILURE_BY_STAGE } from "../data/mockData"
import { cn, fmtDuration, fmtInt, fmtPct, fmtRelativeTime } from "../lib/format"
import { useDash } from "../store/DashContext"
import type { PipelineRun, PipelineStatus } from "../types/dashboard"
import {
  Drawer,
  MetricCard,
  ProgressBar,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

const STATUS_META: Record<PipelineStatus, { label: string; tone: "success" | "danger" | "info" | "neutral" }> = {
  success: { label: "성공", tone: "success" },
  failed: { label: "실패", tone: "danger" },
  running: { label: "실행 중", tone: "info" },
  canceled: { label: "취소됨", tone: "neutral" },
}

export function PipelinesView() {
  const { pipelines, retryPipeline, triggerNewPipeline, theme } = useDash()
  const [statusFilter, setStatusFilter] = useState<"all" | PipelineStatus>("all")
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const selectedPipeline: PipelineRun | null = useMemo(
    () => pipelines.find((p) => p.id === selectedId) ?? null,
    [pipelines, selectedId]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pipelines.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false
      if (!q) return true
      return (
        p.projectPath.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.author.toLowerCase().includes(q) ||
        String(p.id).includes(q)
      )
    })
  }, [pipelines, statusFilter, query])

  const last14 = DAILY_PIPELINES.slice(-14)
  const successCount = last14.reduce((a, b) => a + b.success, 0)
  const failedCount = last14.reduce((a, b) => a + b.failed, 0)
  const successRate = (successCount / (successCount + failedCount)) * 100
  const avgP50 = last14.reduce((a, b) => a + b.p50Min, 0) / last14.length
  const avgP95 = last14.reduce((a, b) => a + b.p95Min, 0) / last14.length
  const runningNow = pipelines.filter((p) => p.status === "running").length

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
  const axisColor = theme === "dark" ? "#7b8ca4" : "#64748b"

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="14일 파이프라인 성공률"
          value={fmtPct(successRate)}
          delta={`${fmtInt(successCount)}건 통과`}
          subtext={`실패 ${failedCount}건`}
          icon={<CheckCircle2 className="size-[18px]" />}
        />
        <MetricCard
          label="P50 중앙 소요 시간"
          value={`${avgP50.toFixed(1)}분`}
          delta="-0.7분"
          deltaPositive
          subtext="지난 14일 평균"
          icon={<Clock className="size-[18px]" />}
          sparkData={last14.map((d) => d.p50Min)}
          sparkColor="#1E4B7A"
        />
        <MetricCard
          label="P95 상위 소요 시간"
          value={`${avgP95.toFixed(1)}분`}
          delta="SLA 20분 이내"
          deltaPositive
          subtext="iOS / ML 잡 포함"
          icon={<Workflow className="size-[18px]" />}
          sparkData={last14.map((d) => d.p95Min)}
          sparkColor="#0EA5E9"
        />
        <MetricCard
          label="실행 중 · 실패 대기"
          value={`${runningNow} / ${pipelines.filter((p) => p.status === "failed").length}`}
          delta="즉시 재실행 가능"
          deltaPositive={pipelines.filter((p) => p.status === "failed").length === 0}
          subtext="실행 중 / 실패 건수"
          icon={<XCircle className="size-[18px]" />}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-8 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">
                최근 14일 일별 파이프라인 결과
              </h3>
              <p className="text-[13px] text-[var(--text-muted)]">
                성공(인디고) · 실패(로즈) 일별 분포
              </p>
            </div>
            <button
              type="button"
              onClick={() => triggerNewPipeline("frontend/web-console")}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#1E4B7A] hover:bg-[#163A5F] px-3.5 py-2 text-[13px] font-semibold text-white cursor-pointer transition-colors"
            >
              <Play className="size-3.5 fill-current" />
              신규 실행
            </button>
          </div>
          <div className="h-[245px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last14} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: theme === "dark" ? "rgba(255,255,255,0.04)" : "rgba(79,70,229,0.05)" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border-hairline)",
                    background: "var(--bg-surface)",
                    fontSize: 12.5,
                  }}
                />
                <Bar dataKey="success" name="성공" stackId="a" fill="#1E4B7A" radius={[0, 0, 4, 4]} />
                <Bar dataKey="failed" name="실패" stackId="a" fill="#E11D48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card xl:col-span-4 p-5 sm:p-6">
          <h3 className="text-[16px] font-bold text-[var(--text-primary)]">실패 원인 스테이지 분석</h3>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-5">
            최근 30일 실패 잡 93건 기준
          </p>
          <div className="space-y-4">
            {FAILURE_BY_STAGE.map((item, idx) => (
              <div key={item.stage}>
                <div className="flex items-center justify-between text-[13px] mb-1.5">
                  <span className="font-semibold text-[var(--text-primary)]">{item.stage}</span>
                  <span className="font-mono text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                    {item.count}건 ({item.ratio}%)
                  </span>
                </div>
                <ProgressBar
                  pct={item.ratio * 2}
                  colorClass={idx === 0 ? "bg-rose-500" : idx === 1 ? "bg-amber-500" : "bg-[#1e4b7a] dark:bg-[#5d95ce]"}
                />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Pipelines Table */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-5 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">최근 파이프라인 실행 목록</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              행을 클릭하면 우측에서 스테이지 DAG와 실행 로그를 상세히 볼 수 있습니다
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="size-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="프로젝트, 커밋, 작성자 검색..."
                className="w-56 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 pl-8 pr-3 py-1.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <SegmentedTabs
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: "전체" },
                { value: "success", label: "성공" },
                { value: "failed", label: "실패", badge: pipelines.filter((p) => p.status === "failed").length },
                { value: "running", label: "실행 중" },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 text-[12px] font-semibold text-[var(--text-muted)]">
                <th className="py-3 pl-5 pr-3">상태</th>
                <th className="py-3 px-3">파이프라인 · 커밋</th>
                <th className="py-3 px-3">스테이지 DAG</th>
                <th className="py-3 px-3">작성자</th>
                <th className="py-3 px-3">소요 시간</th>
                <th className="py-3 pl-3 pr-5 text-right">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
              {filtered.map((p) => {
                const meta = STATUS_META[p.status]
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className="hover:bg-[var(--bg-subtle)]/50 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                      <StatusBadge label={meta.label} tone={meta.tone} pulse={p.status === "running"} />
                    </td>
                    <td className="py-3.5 px-3 min-w-[260px]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-bold text-[var(--accent)]">
                          #{p.id}
                        </span>
                        <span className="font-mono text-[12.5px] font-semibold text-[var(--text-primary)]">
                          {p.projectPath}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                          <GitBranch className="size-3" />
                          {p.ref}
                        </span>
                      </div>
                      <div className="mt-1 text-[13px] text-[var(--text-secondary)] truncate max-w-[420px]">
                        {p.title}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {p.stages.map((st, idx) => (
                          <React.Fragment key={st.name}>
                            <span
                              title={`${st.label}: ${st.status}`}
                              className={cn(
                                "flex size-6 items-center justify-center rounded-full text-[11px] font-bold",
                                st.status === "success" && "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                                st.status === "failed" && "bg-rose-500/15 text-rose-600 dark:text-rose-400",
                                st.status === "running" && "bg-sky-500/15 text-sky-600 dark:text-sky-400 animate-pulse",
                                (st.status === "skipped" || st.status === "pending") &&
                                  "bg-slate-500/12 text-[var(--text-muted)]"
                              )}
                            >
                              {st.status === "success"
                                ? "✓"
                                : st.status === "failed"
                                ? "✕"
                                : st.status === "running"
                                ? "●"
                                : "–"}
                            </span>
                            {idx < p.stages.length - 1 && (
                              <span className="h-[1.5px] w-3 bg-[var(--border-strong)]" />
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-[var(--text-primary)]">{p.author}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">{fmtRelativeTime(p.startedMinutesAgo)}</div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                      {fmtDuration(p.durationSec)}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {p.status === "failed" ? (
                        <button
                          type="button"
                          onClick={() => retryPipeline(p.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#1e4b7a]/30 dark:border-[#5d95ce]/35 bg-[#1e4b7a]/10 px-2.5 py-1 text-[12px] font-semibold text-[#1e4b7a] dark:text-[#93c0ee] hover:bg-[#1e4b7a]/18 cursor-pointer"
                        >
                          <RotateCcw className="size-3" />
                          재실행
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          className="rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          DAG 보기
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pipeline DAG Inspector Drawer */}
      <Drawer
        open={Boolean(selectedPipeline)}
        onClose={() => setSelectedId(null)}
        title={selectedPipeline ? `파이프라인 #${selectedPipeline.id}` : ""}
        subtitle={
          selectedPipeline
            ? `${selectedPipeline.projectPath} · ${selectedPipeline.ref} (${selectedPipeline.sha})`
            : ""
        }
        badge={
          selectedPipeline && (
            <StatusBadge
              label={STATUS_META[selectedPipeline.status].label}
              tone={STATUS_META[selectedPipeline.status].tone}
              pulse={selectedPipeline.status === "running"}
            />
          )
        }
        footer={
          selectedPipeline && (
            <div className="flex items-center justify-between gap-3">
              <div className="text-[12.5px] text-[var(--text-muted)]">
                러너 태그: <span className="font-mono font-semibold text-[var(--text-primary)]">{selectedPipeline.runnerTag}</span>
              </div>
              <div className="flex items-center gap-2">
                {selectedPipeline.status === "failed" && (
                  <button
                    type="button"
                    onClick={() => retryPipeline(selectedPipeline.id)}
                    className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#1E4B7A] hover:bg-[#163A5F] px-4 py-2 text-[13px] font-semibold text-white cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                    실패 잡 재실행
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-[13px] font-semibold text-[var(--text-secondary)] cursor-pointer"
                >
                  닫기
                </button>
              </div>
            </div>
          )
        }
      >
        {selectedPipeline && (
          <div className="space-y-6">
            <div className="rounded-[6px] bg-[var(--bg-subtle)]/60 p-4 border border-[var(--border-hairline)]">
              <div className="text-[14px] font-bold text-[var(--text-primary)]">{selectedPipeline.title}</div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-[var(--text-muted)]">
                <span>작성자: <strong className="text-[var(--text-primary)]">{selectedPipeline.author}</strong> ({selectedPipeline.authorDept})</span>
                <span>소요 시간: <strong className="font-mono text-[var(--text-primary)]">{fmtDuration(selectedPipeline.durationSec)}</strong></span>
              </div>
            </div>

            {/* Visual Stage DAG */}
            <div>
              <h4 className="text-[13.5px] font-bold text-[var(--text-primary)] mb-3">스테이지 실행 그래프 (DAG)</h4>
              <div className="space-y-3">
                {selectedPipeline.stages.map((st, idx) => (
                  <div
                    key={st.name}
                    className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="flex size-5 items-center justify-center rounded-md bg-[var(--bg-subtle)] font-mono text-[11px] font-bold text-[var(--text-muted)]">
                          {idx + 1}
                        </span>
                        <span className="text-[13.5px] font-bold text-[var(--text-primary)]">{st.label}</span>
                      </div>
                      <span className="font-mono text-[12px] text-[var(--text-muted)]">
                        {st.durationSec > 0 ? fmtDuration(st.durationSec) : "대기/스킵"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {st.jobs.map((job) => (
                        <div
                          key={job.name}
                          className="flex items-center justify-between rounded-[5px] bg-[var(--bg-subtle)]/65 px-3 py-2 text-[12.5px]"
                        >
                          <span className="font-mono font-medium text-[var(--text-primary)] truncate">
                            {job.name}
                          </span>
                          <StatusBadge
                            label={
                              job.status === "success"
                                ? `${job.durationSec}초`
                                : job.status === "failed"
                                ? "실패"
                                : job.status === "running"
                                ? "실행"
                                : "스킵"
                            }
                            tone={
                              job.status === "success"
                                ? "success"
                                : job.status === "failed"
                                ? "danger"
                                : job.status === "running"
                                ? "info"
                                : "neutral"
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Log Viewer */}
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <Terminal className="size-4 text-[var(--text-muted)]" />
                <h4 className="text-[13.5px] font-bold text-[var(--text-primary)]">잡 실행 콘솔 로그</h4>
              </div>
              <div className="rounded-[6px] bg-[#0B1020] p-4 font-mono text-[12px] leading-relaxed text-slate-200 overflow-x-auto border border-slate-800">
                {selectedPipeline.logSnippet.map((line, i) => (
                  <div
                    key={i}
                    className={cn(
                      line.includes("ERROR") || line.includes("FAILED") || line.includes("CRITICAL")
                        ? "text-rose-400 font-semibold"
                        : line.includes("succeeded") || line.includes("passed") || line.includes("complete")
                        ? "text-emerald-400"
                        : "text-slate-300"
                    )}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
