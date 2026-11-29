import React, { useMemo, useState } from "react"
import {
  CheckCircle2,
  Flame,
  GitBranch,
  GitCommitHorizontal,
  Trophy,
  Users,
} from "lucide-react"
import { CONTRIBUTORS, HOURLY_HEATMAP, RECENT_COMMITS } from "../data/mockData"
import { cn, fmtInt, fmtRelativeTime } from "../lib/format"
import {
  AvatarDot,
  MetricCard,
  ProgressBar,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

type PeriodKey = "week" | "4w" | "12w"

const DAYS = ["월", "화", "수", "목", "금", "토", "일"]

export function CommitsView() {
  const [period, setPeriod] = useState<PeriodKey>("week")

  const sorted = useMemo(() => {
    const key = period === "week" ? "commitsWeek" : period === "4w" ? "commits4w" : "commits12w"
    return [...CONTRIBUTORS].sort((a, b) => b[key] - a[key])
  }, [period])

  const getCount = (c: (typeof CONTRIBUTORS)[number]) =>
    period === "week" ? c.commitsWeek : period === "4w" ? c.commits4w : c.commits12w

  const totalCommits = sorted.reduce((a, c) => a + getCount(c), 0)
  const topStreak = Math.max(...CONTRIBUTORS.map((c) => c.streakDays))

  const podiumOrder = [sorted[1], sorted[0], sorted[2]] // 2nd, 1st, 3rd

  return (
    <div className="space-y-6">
      {/* Header & Period Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--text-primary)]">
            엔지니어링 커밋 & 기여 분석
          </h2>
          <p className="text-[13px] text-[var(--text-muted)]">
            기간별 기여자 순위, 연속 커밋 스트릭 및 시간대 집중 패턴
          </p>
        </div>
        <SegmentedTabs
          value={period}
          onChange={setPeriod}
          options={[
            { value: "week", label: "이번 주" },
            { value: "4w", label: "최근 4주" },
            { value: "12w", label: "최근 12주" },
          ]}
        />
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="선택 기간 총 커밋"
          value={fmtInt(totalCommits)}
          delta="+9.2%"
          deltaPositive
          subtext="상위 10명 합산 기준"
          icon={<GitCommitHorizontal className="size-[18px]" />}
        />
        <MetricCard
          label="최장 연속 커밋 스트릭"
          value={`${topStreak}일`}
          delta="박서연"
          deltaPositive
          subtext="프론트엔드팀"
          icon={<Flame className="size-[18px]" />}
        />
        <MetricCard
          label="GPG 서명 커밋 비율"
          value="91.4%"
          delta="+3.1%p"
          deltaPositive
          subtext="보안 정책 준수"
          icon={<CheckCircle2 className="size-[18px]" />}
        />
        <MetricCard
          label="활발한 기여자 수"
          value="68명"
          delta="전체 74명 중 92%"
          deltaPositive
          subtext="주 1회 이상 커밋"
          icon={<Users className="size-[18px]" />}
        />
      </div>

      {/* Podium + Rank 4~10 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Top 3 Podium */}
        <section className="surface-card xl:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">TOP 3 기여자 포디움</h3>
              <p className="text-[13px] text-[var(--text-muted)]">커밋 수 및 코드 리뷰 기여 기준</p>
            </div>
            <Trophy className="size-5 text-amber-500" />
          </div>

          <div className="grid grid-cols-3 items-end gap-3 pt-4">
            {podiumOrder.map((c, idx) => {
              const rank = idx === 1 ? 1 : idx === 0 ? 2 : 3
              const heightClass = rank === 1 ? "h-40" : rank === 2 ? "h-32" : "h-26"
              return (
                <div key={c.id} className="flex flex-col items-center text-center">
                  <AvatarDot name={c.name} color={c.avatarColor} size={rank === 1 ? "lg" : "md"} />
                  <div className="mt-2 text-[13.5px] font-bold text-[var(--text-primary)]">{c.name}</div>
                  <div className="text-[11.5px] text-[var(--text-muted)] truncate max-w-full">
                    {c.department}
                  </div>
                  <div
                    className={cn(
                      "mt-3 w-full rounded-t-[6px] p-3 flex flex-col items-center justify-between border border-b-0",
                      heightClass,
                      rank === 1
                        ? "bg-[#1e4b7a]/10 border-[#1e4b7a]/25 dark:bg-[#5d95ce]/14 dark:border-[#5d95ce]/25"
                        : "bg-[var(--bg-subtle)]/75 border-[var(--border-hairline)]"
                    )}
                  >
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-mono text-[11px] font-bold",
                        rank === 1
                          ? "bg-[#1e4b7a] text-white"
                          : "bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      )}
                    >
                      #{rank}
                    </span>
                    <div>
                      <div className="font-mono text-[20px] font-extrabold text-[var(--text-primary)] tabular-nums">
                        {getCount(c)}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">커밋</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Leaderboard 4~10 */}
        <section className="surface-card xl:col-span-7 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">기여자 리더보드 (4 ~ 10위)</h3>
              <p className="text-[13px] text-[var(--text-muted)]">주간 리뷰 수 · 스트릭 · 주력 저장소</p>
            </div>
          </div>

          <div className="space-y-3">
            {sorted.slice(3).map((c, idx) => {
              const rank = idx + 4
              const pct = Math.round((getCount(c) / getCount(sorted[0])) * 100)
              return (
                <div
                  key={c.id}
                  className="flex items-center gap-3.5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/30 px-3.5 py-2.5"
                >
                  <span className="w-5 text-center font-mono text-[12.5px] font-bold text-[var(--text-muted)]">
                    {rank}
                  </span>
                  <AvatarDot name={c.name} color={c.avatarColor} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="truncate">
                        <span className="text-[13.5px] font-bold text-[var(--text-primary)]">{c.name}</span>
                        <span className="ml-2 text-[12px] text-[var(--text-muted)]">{c.department}</span>
                        <span className="hidden sm:inline ml-2 font-mono text-[11.5px] text-[var(--text-muted)]">
                          · {c.primaryProject}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="hidden sm:inline text-[12px] text-[var(--text-muted)]">
                          리뷰 {c.reviewsWeek}건
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-amber-600 dark:text-amber-400">
                          <Flame className="size-3" />
                          {c.streakDays}일
                        </span>
                        <span className="font-mono text-[13.5px] font-bold text-[var(--text-primary)] w-10 text-right">
                          {getCount(c)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar pct={pct} colorClass="bg-[#1e4b7a] dark:bg-[#5d95ce]" heightClass="h-1.5" />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* 7x24 Hourly Commit Pattern Heatmap */}
      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">요일 · 시간대별 커밋 패턴</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              평일 14:00 ~ 17:00에 배포·커밋이 가장 집중됩니다 (야간 커밋 비중 9.4%)
            </p>
          </div>
          <span className="font-mono text-[12px] text-[var(--text-muted)]">KST (UTC+9)</span>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px] space-y-1.5">
            <div className="grid grid-cols-[36px_repeat(24,minmax(0,1fr))] gap-1 text-center font-mono text-[11px] text-[var(--text-muted)] mb-1">
              <span />
              {Array.from({ length: 24 }, (_, h) => (
                <span key={h}>{h % 3 === 0 ? `${h}시` : ""}</span>
              ))}
            </div>
            {HOURLY_HEATMAP.map((row, di) => (
              <div key={DAYS[di]} className="grid grid-cols-[36px_repeat(24,minmax(0,1fr))] gap-1 items-center">
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">{DAYS[di]}</span>
                {row.map((val, hi) => {
                  const intensity =
                    val < 5 ? 0 : val < 18 ? 1 : val < 34 ? 2 : val < 52 ? 3 : 4
                  return (
                    <div
                      key={hi}
                      title={`${DAYS[di]}요일 ${hi}:00 — ${val} 커밋`}
                      className={cn(
                        "h-6 rounded-md transition-transform hover:scale-110",
                        intensity === 0 && "bg-slate-200/70 dark:bg-slate-800/80",
                        intensity === 1 && "bg-[#bdd3e7] dark:bg-[#1e354d]",
                        intensity === 2 && "bg-[#7ba7d0] dark:bg-[#2a547d]",
                        intensity === 3 && "bg-[#1e4b7a] dark:bg-[#5d95ce] dark:bg-[#1e4b7a]",
                        intensity === 4 && "bg-[#1a436e] dark:bg-[#77afe6]"
                      )}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Commits Feed */}
      <section className="surface-card overflow-hidden">
        <div className="p-5 border-b border-[var(--border-hairline)]">
          <h3 className="text-[16px] font-bold text-[var(--text-primary)]">최근 커밋 피드</h3>
          <p className="text-[13px] text-[var(--text-muted)]">전사 주요 저장소의 최신 커밋과 GPG 서명 여부</p>
        </div>
        <div className="divide-y divide-[var(--border-hairline)]">
          {RECENT_COMMITS.map((cm) => (
            <div
              key={cm.sha}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--bg-subtle)]/40 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[12px] font-bold text-[var(--accent)]">
                    {cm.sha}
                  </span>
                  <span className="font-mono text-[12.5px] font-semibold text-[var(--text-primary)]">
                    {cm.projectPath}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    <GitBranch className="size-3" />
                    {cm.branch}
                  </span>
                  {cm.verified && <StatusBadge label="Verified" tone="success" dot={false} />}
                </div>
                <p className="mt-1 text-[13.5px] text-[var(--text-primary)] truncate">{cm.message}</p>
              </div>
              <div className="flex items-center gap-4 shrink-0 text-[12.5px] tabular-nums">
                <span className="font-mono">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">+{cm.additions}</span>
                  {" / "}
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">-{cm.deletions}</span>
                </span>
                <div className="text-right">
                  <div className="font-semibold text-[var(--text-primary)]">{cm.author}</div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">{fmtRelativeTime(cm.minutesAgo)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
