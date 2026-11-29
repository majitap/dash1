import React, { useMemo, useState } from "react"
import {
  Cpu,
  Pause,
  Play,
  RefreshCw,
  Search,
  Server,
  Timer,
  AlertTriangle,
} from "lucide-react"
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { fmtInt } from "../lib/format"
import { useDash } from "../store/DashContext"
import type { ExecutorType, RunnerStatus } from "../types/dashboard"
import {
  MetricCard,
  ProgressBar,
  SegmentedTabs,
  Sparkline,
  StatusBadge,
} from "../components/ui/Primitives"

const EXECUTOR_COLORS: Record<ExecutorType, string> = {
  kubernetes: "#1E4B7A",
  "docker+machine": "#0EA5E9",
  "macos-vm": "#10B981",
  shell: "#F59E0B",
}

export function RunnersView() {
  const { runners, setRunnerStatus, restartRunner } = useDash()
  const [statusFilter, setStatusFilter] = useState<"all" | RunnerStatus>("all")
  const [query, setQuery] = useState("")

  const onlineRunners = runners.filter((r) => r.status === "online")
  const totalSlots = onlineRunners.reduce((a, r) => a + r.maxJobs, 0)
  const activeSlots = onlineRunners.reduce((a, r) => a + r.activeJobs, 0)
  const avgQueue =
    onlineRunners.reduce((a, r) => a + r.avgQueueSec, 0) / Math.max(1, onlineRunners.length)
  const outdatedCount = runners.filter((r) => !r.versionCurrent).length

  const executorBreakdown = useMemo(() => {
    const map = new Map<ExecutorType, number>()
    runners.forEach((r) => {
      const jobs = r.jobs7d.reduce((a, b) => a + b, 0)
      map.set(r.executor, (map.get(r.executor) || 0) + jobs)
    })
    return Array.from(map.entries()).map(([name, value]) => ({
      name,
      value,
      color: EXECUTOR_COLORS[name],
    }))
  }, [runners])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return runners.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false
      if (!q) return true
      return (
        r.name.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [runners, statusFilter, query])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="활성 러너 슬롯"
          value={`${activeSlots} / ${totalSlots}`}
          delta={`가동률 ${totalSlots ? Math.round((activeSlots / totalSlots) * 100) : 0}%`}
          subtext={`온라인 ${onlineRunners.length}대`}
          icon={<Server className="size-[18px]" />}
        />
        <MetricCard
          label="평균 잡 대기 시간"
          value={`${avgQueue.toFixed(1)}초`}
          delta="목표 15초 이내"
          deltaPositive={avgQueue <= 15}
          subtext="K8s 오토스케일 활성"
          icon={<Timer className="size-[18px]" />}
        />
        <MetricCard
          label="평균 클러스터 CPU"
          value={`${Math.round(onlineRunners.reduce((a, r) => a + r.cpuPct, 0) / Math.max(1, onlineRunners.length))}%`}
          delta="안정 구간"
          deltaPositive
          subtext="실시간 텔레메트리 연동"
          icon={<Cpu className="size-[18px]" />}
        />
        <MetricCard
          label="버전 업데이트 필요"
          value={`${outdatedCount}대`}
          delta={outdatedCount > 0 ? "17.8.2 권장" : "전체 최신"}
          deltaPositive={outdatedCount === 0}
          subtext="구버전 러너 점검"
          icon={<AlertTriangle className="size-[18px]" />}
        />
      </div>

      {/* Executor Breakdown + Regional Load */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-5 p-5 sm:p-6">
          <h3 className="text-[16px] font-bold text-[var(--text-primary)]">실행기별 7일 잡 처리 비율</h3>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-4">
            Kubernetes · Docker Machine · macOS VM · Shell
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="h-[190px] w-[190px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={executorBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {executorBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => [`${fmtInt(v)} 잡`, "7일 처리량"]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border-hairline)",
                      background: "var(--bg-surface)",
                      fontSize: 12.5,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 w-full space-y-3">
              {executorBreakdown.map((item) => {
                const total = executorBreakdown.reduce((a, b) => a + b.value, 0)
                const pct = Math.round((item.value / total) * 100)
                return (
                  <div key={item.name} className="flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-2 font-mono text-[var(--text-primary)]">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-mono font-bold text-[var(--text-secondary)] tabular-nums">
                      {fmtInt(item.value)} ({pct}%)
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="surface-card xl:col-span-7 p-5 sm:p-6">
          <h3 className="text-[16px] font-bold text-[var(--text-primary)]">노드별 리소스 포화도 요약</h3>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-4">
            CPU 및 메모리 사용률이 80%를 초과하는 노드를 우선 모니터링합니다
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {runners.slice(0, 6).map((r) => (
              <div
                key={r.id}
                className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-[12.5px] font-bold text-[var(--text-primary)] truncate">
                    {r.name}
                  </span>
                  <span className="font-mono text-[11.5px] text-[var(--text-muted)]">{r.region}</span>
                </div>
                <div className="space-y-2 text-[12px]">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--text-muted)]">CPU</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">{r.cpuPct}%</span>
                    </div>
                    <ProgressBar pct={r.cpuPct} colorClass={r.cpuPct > 80 ? "bg-rose-500" : "bg-[#1e4b7a] dark:bg-[#5d95ce]"} heightClass="h-1.5" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--text-muted)]">메모리</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">{r.memPct}%</span>
                    </div>
                    <ProgressBar pct={r.memPct} colorClass={r.memPct > 80 ? "bg-amber-500" : "bg-sky-500"} heightClass="h-1.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Runner Fleet Table */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-5 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">전체 러너 플릿 제어</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              일시중지 · 재개 · 재시작 버튼은 클러스터 상태와 감사 로그에 즉시 반영됩니다
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="size-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="러너명, 리전, 태그 검색..."
                className="w-52 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 pl-8 pr-3 py-1.5 text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <SegmentedTabs
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: "전체" },
                { value: "online", label: "온라인" },
                { value: "paused", label: "일시중지" },
                { value: "offline", label: "오프라인" },
              ]}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 text-[12px] font-semibold text-[var(--text-muted)]">
                <th className="py-3 pl-5 pr-3">러너 / 리전</th>
                <th className="py-3 px-3">상태</th>
                <th className="py-3 px-3">버전</th>
                <th className="py-3 px-3">슬롯 / 부하</th>
                <th className="py-3 px-3">7일 추이</th>
                <th className="py-3 pl-3 pr-5 text-right">원격 제어</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--bg-subtle)]/45 transition-colors">
                  <td className="py-3.5 pl-5 pr-3">
                    <div className="font-mono text-[13px] font-bold text-[var(--text-primary)]">{r.name}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11.5px] text-[var(--text-muted)]">{r.region}</span>
                      {r.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-secondary)]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <StatusBadge
                      label={
                        r.status === "online"
                          ? "온라인"
                          : r.status === "paused"
                          ? "일시중지"
                          : r.status === "draining"
                          ? "드레인"
                          : "오프라인"
                      }
                      tone={r.status === "online" ? "success" : r.status === "offline" ? "danger" : "warning"}
                      pulse={r.status === "online"}
                    />
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <span className="font-mono text-[12.5px] font-semibold text-[var(--text-primary)]">
                      v{r.version}
                    </span>
                    {!r.versionCurrent && (
                      <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        업데이트 권장
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 min-w-[170px] tabular-nums">
                    <div className="flex justify-between text-[12px] mb-1">
                      <span className="text-[var(--text-muted)]">슬롯 {r.activeJobs}/{r.maxJobs}</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">CPU {r.cpuPct}%</span>
                    </div>
                    <ProgressBar
                      pct={Math.round((r.activeJobs / r.maxJobs) * 100)}
                      colorClass={r.cpuPct > 80 ? "bg-rose-500" : "bg-[#1e4b7a] dark:bg-[#5d95ce]"}
                      heightClass="h-1.5"
                    />
                  </td>
                  <td className="py-3.5 px-3">
                    <Sparkline data={r.jobs7d} color={EXECUTOR_COLORS[r.executor]} width={82} height={28} />
                  </td>
                  <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {r.status === "online" ? (
                        <button
                          type="button"
                          onClick={() => setRunnerStatus(r.id, "paused")}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                          <Pause className="size-3" />
                          일시중지
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRunnerStatus(r.id, "online")}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                        >
                          <Play className="size-3" />
                          재개
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => restartRunner(r.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--border-strong)] cursor-pointer"
                        title="러너 재시작"
                      >
                        <RefreshCw className="size-3" />
                        재시작
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
