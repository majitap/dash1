import React, { useMemo, useState } from "react"
import {
  BellRing,
  CheckCircle2,
  Clock,
  GitMerge,
  GitPullRequest,
  MessageSquare,
  Search,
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
import { WEEKLY_MR_THROUGHPUT } from "../data/mockData"
import { useDash } from "../store/DashContext"
import type { MRStatus, MergeRequestItem } from "../types/dashboard"
import {
  Drawer,
  MetricCard,
  ProgressBar,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

const MR_META: Record<MRStatus, { label: string; tone: "info" | "success" | "accent" | "neutral" }> = {
  open: { label: "리뷰 대기", tone: "info" },
  approved: { label: "승인 완료", tone: "success" },
  merged: { label: "머지됨", tone: "accent" },
  draft: { label: "드래프트", tone: "neutral" },
}

export function MergeRequestsView() {
  const { mrs, approveMR, nudgeMR, theme } = useDash()
  const [filter, setFilter] = useState<"all" | MRStatus>("all")
  const [query, setQuery] = useState("")
  const [selectedIid, setSelectedIid] = useState<number | null>(null)

  const selected: MergeRequestItem | null = useMemo(
    () => mrs.find((m) => m.iid === selectedIid) ?? null,
    [mrs, selectedIid]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return mrs.filter((m) => {
      if (filter !== "all" && m.status !== filter) return false
      if (!q) return true
      return (
        m.title.toLowerCase().includes(q) ||
        m.projectPath.toLowerCase().includes(q) ||
        m.author.toLowerCase().includes(q) ||
        m.reviewer.toLowerCase().includes(q)
      )
    })
  }, [mrs, filter, query])

  const openCount = mrs.filter((m) => m.status === "open").length
  const approvedCount = mrs.filter((m) => m.status === "approved").length
  const staleMRs = mrs.filter((m) => m.status === "open" && m.ageHours >= 48)

  const reviewerLoad = useMemo(() => {
    const map = new Map<string, number>()
    mrs.forEach((m) => {
      if (m.status === "open" || m.status === "draft") {
        map.set(m.reviewer, (map.get(m.reviewer) || 0) + 1)
      }
    })
    return [
      { name: "박서연", pending: (map.get("박서연") || 0) + 3, avgHours: 4.2 },
      { name: "최민지", pending: (map.get("최민지") || 0) + 4, avgHours: 6.8 },
      { name: "이준호", pending: (map.get("이준호") || 0) + 3, avgHours: 5.1 },
      { name: "강태훈", pending: (map.get("강태훈") || 0) + 2, avgHours: 3.9 },
      { name: "김도현", pending: (map.get("김도현") || 0) + 2, avgHours: 7.4 },
    ]
  }, [mrs])

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
  const axisColor = theme === "dark" ? "#7b8ca4" : "#64748b"

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="주간 머지 처리량"
          value="84건"
          delta="+6.3%"
          deltaPositive
          subtext="오픈 82건 대비 순감"
          icon={<GitMerge className="size-[18px]" />}
        />
        <MetricCard
          label="평균 머지 리드타임"
          value="13.6시간"
          delta="-2.1시간"
          deltaPositive
          subtext="첫 리뷰 응답 3.8시간"
          icon={<Clock className="size-[18px]" />}
          sparkData={WEEKLY_MR_THROUGHPUT.map((w) => w.leadHours)}
          sparkColor="#10B981"
        />
        <MetricCard
          label="리뷰 대기 · 승인 완료"
          value={`${openCount} / ${approvedCount}`}
          delta="즉시 머지 가능"
          deltaPositive
          subtext="열린 MR 현황"
          icon={<GitPullRequest className="size-[18px]" />}
        />
        <MetricCard
          label="48시간 이상 정체 MR"
          value={`${staleMRs.length}건`}
          delta={staleMRs.length > 0 ? "리마인드 권장" : "정체 없음"}
          deltaPositive={staleMRs.length === 0}
          subtext="리뷰 병목 감지"
          icon={<BellRing className="size-[18px]" />}
        />
      </div>

      {/* Throughput Chart + Reviewer Load */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 p-5 sm:p-6">
          <h3 className="text-[16px] font-bold text-[var(--text-primary)]">주간 MR 오픈 · 머지 처리량</h3>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-4">
            최근 6주간 코드 리뷰 소화 속도 추이
          </p>
          <div className="h-[235px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKLY_MR_THROUGHPUT} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="week" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid var(--border-hairline)",
                    background: "var(--bg-surface)",
                    fontSize: 12.5,
                  }}
                />
                <Bar dataKey="opened" name="신규 오픈" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="merged" name="머지 완료" fill="#1E4B7A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card xl:col-span-5 p-5 sm:p-6">
          <h3 className="text-[16px] font-bold text-[var(--text-primary)]">리뷰어별 대기열 부하</h3>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-5">
            리뷰 편중을 줄이기 위해 대기 MR과 평균 응답시간을 추적합니다
          </p>
          <div className="space-y-4">
            {reviewerLoad.map((rv) => (
              <div key={rv.name}>
                <div className="flex items-center justify-between text-[13px] mb-1.5">
                  <span className="font-bold text-[var(--text-primary)]">{rv.name}</span>
                  <span className="font-mono text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                    대기 {rv.pending}건 · 평균 {rv.avgHours}시간
                  </span>
                </div>
                <ProgressBar
                  pct={Math.min(100, rv.pending * 16)}
                  colorClass={rv.pending >= 5 ? "bg-amber-500" : "bg-[#1e4b7a] dark:bg-[#5d95ce]"}
                />
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* MR Queue Table */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-5 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">머지 리퀘스트 대기열</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              행을 클릭해 변경 내역을 확인하고 즉시 승인 또는 리뷰어 리마인드를 보낼 수 있습니다
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="size-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="제목, 저장소, 리뷰어 검색..."
                className="w-52 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 pl-8 pr-3 py-1.5 text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <SegmentedTabs
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "전체" },
                { value: "open", label: "리뷰 대기" },
                { value: "approved", label: "승인됨" },
                { value: "merged", label: "머지됨" },
              ]}
            />
          </div>
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          {filtered.map((m) => {
            const meta = MR_META[m.status]
            const isStale = m.status === "open" && m.ageHours >= 48
            return (
              <div
                key={m.iid}
                onClick={() => setSelectedIid(m.iid)}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 hover:bg-[var(--bg-subtle)]/45 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-[12.5px] font-bold text-[var(--accent)]">
                      !{m.iid}
                    </span>
                    <StatusBadge label={meta.label} tone={meta.tone} />
                    {isStale && <StatusBadge label={`${m.ageHours}시간 정체`} tone="warning" />}
                    <span className="font-mono text-[12px] text-[var(--text-muted)]">{m.projectPath}</span>
                  </div>
                  <h4 className="text-[14.5px] font-bold text-[var(--text-primary)]">{m.title}</h4>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12.5px] text-[var(--text-muted)]">
                    <span>작성: <strong className="text-[var(--text-secondary)]">{m.author}</strong></span>
                    <span>리뷰어: <strong className="text-[var(--text-secondary)]">{m.reviewer}</strong></span>
                    <span className="font-mono">
                      <span className="text-emerald-600 dark:text-emerald-400">+{m.additions}</span>{" "}
                      <span className="text-rose-600 dark:text-rose-400">-{m.deletions}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="size-3.5" />
                      {m.comments}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <span className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-[12px] font-semibold text-[var(--text-primary)] tabular-nums">
                    승인 {m.approvals}/{m.requiredApprovals}
                  </span>
                  {m.status === "open" && (
                    <>
                      <button
                        type="button"
                        onClick={() => approveMR(m.iid)}
                        className="inline-flex items-center gap-1 rounded-[5px] bg-[#14161a] dark:bg-[#eceef2] hover:opacity-90 px-3 py-1.5 text-[12.5px] font-semibold text-white dark:text-[#14161a] cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" />
                        승인
                      </button>
                      <button
                        type="button"
                        onClick={() => nudgeMR(m.iid)}
                        className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <BellRing className="size-3.5" />
                        넛지
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* MR Review Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedIid(null)}
        title={selected ? `MR !${selected.iid}` : ""}
        subtitle={selected ? `${selected.projectPath} · ${selected.sourceBranch} → ${selected.targetBranch}` : ""}
        badge={selected && <StatusBadge label={MR_META[selected.status].label} tone={MR_META[selected.status].tone} />}
        footer={
          selected && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] text-[var(--text-muted)]">
                승인 요건: <strong className="font-mono text-[var(--text-primary)]">{selected.approvals}/{selected.requiredApprovals}</strong>
              </span>
              <div className="flex items-center gap-2">
                {selected.status === "open" && (
                  <>
                    <button
                      type="button"
                      onClick={() => nudgeMR(selected.iid)}
                      className="rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-[13px] font-semibold text-[var(--text-secondary)] cursor-pointer"
                    >
                      리뷰어 리마인드
                    </button>
                    <button
                      type="button"
                      onClick={() => approveMR(selected.iid)}
                      className="rounded-[5px] bg-[#14161a] dark:bg-[#eceef2] hover:opacity-90 px-4 py-2 text-[13px] font-semibold text-white dark:text-[#14161a] cursor-pointer"
                    >
                      리뷰 승인하기
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <div>
              <h4 className="text-[16px] font-bold text-[var(--text-primary)]">{selected.title}</h4>
              <p className="mt-2 text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                {selected.summary}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[6px] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[12px] text-[var(--text-muted)]">작성자 / 담당 리뷰어</div>
                <div className="mt-1 text-[14px] font-bold text-[var(--text-primary)]">
                  {selected.author} → {selected.reviewer}
                </div>
              </div>
              <div className="rounded-[6px] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[12px] text-[var(--text-muted)]">코드 변경량</div>
                <div className="mt-1 font-mono text-[14px] font-bold">
                  <span className="text-emerald-600 dark:text-emerald-400">+{selected.additions}</span>{" "}
                  <span className="text-rose-600 dark:text-rose-400">-{selected.deletions}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {selected.labels.map((lb) => (
                <span
                  key={lb}
                  className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 font-mono text-[12px] font-medium text-[var(--text-secondary)]"
                >
                  {lb}
                </span>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
