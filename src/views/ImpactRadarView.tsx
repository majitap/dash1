import React, { useMemo, useState } from "react"
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts"
import {
  BUS_FACTOR_RISKS,
  ENGINEER_IMPACT_PROFILES,
  TEAM_PRODUCTION_METRICS,
  WEEKLY_AWARDS,
} from "../data/mockData"
import { cn } from "../lib/format"
import { useDash } from "../store/DashContext"
import type { EngineerImpactProfile, QuadrantType } from "../types/dashboard"
import {
  Drawer,
  ProgressBar,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

const QUADRANT_META: Record<
  QuadrantType,
  { label: string; color: string; tone: "success" | "info" | "warning" | "danger"; desc: string }
> = {
  ace: {
    label: "핵심 에이스",
    color: "#2563EB",
    tone: "info",
    desc: "프로덕션 배포를 주도하면서 팀 코드 리뷰 속도까지 끌어올리는 핵심 기여자",
  },
  hero: {
    label: "언성 히어로",
    color: "#059669",
    tone: "success",
    desc: "리뷰와 아키텍처·보안 가드로 팀 전체의 배포 안정성을 지키는 리드급 기여자",
  },
  solo: {
    label: "솔로 빌더",
    color: "#D97706",
    tone: "warning",
    desc: "개인 구현 속도는 빠르지만 타인 MR 리뷰·협업 참여는 상대적으로 낮은 패턴",
  },
  quiet: {
    label: "저활동",
    color: "#E11D48",
    tone: "danger",
    desc: "최근 2~4주간 프로덕션 머지와 리뷰 활동 모두 하위권 (온보딩·휴가·블로킹 확인 대상)",
  },
}

type WatchTab = "quiet" | "gaming" | "bus-burnout"

export function ImpactRadarView() {
  const { theme, pushToast } = useDash()
  const [quadFilter, setQuadFilter] = useState<"all" | QuadrantType>("all")
  const [watchTab, setWatchTab] = useState<WatchTab>("quiet")
  const [selected, setSelected] = useState<EngineerImpactProfile | null>(null)

  const filteredProfiles = useMemo(
    () =>
      quadFilter === "all"
        ? ENGINEER_IMPACT_PROFILES
        : ENGINEER_IMPACT_PROFILES.filter((p) => p.quadrant === quadFilter),
    [quadFilter]
  )

  const aceCount = ENGINEER_IMPACT_PROFILES.filter((p) => p.quadrant === "ace").length
  const heroCount = ENGINEER_IMPACT_PROFILES.filter((p) => p.quadrant === "hero").length
  const quietProfiles = ENGINEER_IMPACT_PROFILES.filter((p) => p.quadrant === "quiet")
  const gamingProfiles = ENGINEER_IMPACT_PROFILES.filter(
    (p) => p.tinyCommitRatioPct >= 30 || p.rubberStampPct >= 25
  )
  const burnoutProfiles = ENGINEER_IMPACT_PROFILES.filter((p) => p.afterHoursPct >= 20).sort(
    (a, b) => b.afterHoursPct - a.afterHoursPct
  )
  const avgSurvival =
    ENGINEER_IMPACT_PROFILES.reduce((a, p) => a + p.codeSurvivalPct, 0) /
    ENGINEER_IMPACT_PROFILES.length

  const gridStroke = theme === "dark" ? "#1f232b" : "#f0f1f4"
  const axisColor = theme === "dark" ? "#6e7785" : "#8b95a1"

  return (
    <div className="space-y-11">
      {/* Header */}
      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)] leading-tight">
          생산성 · 기여
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
          프로덕션 배포 기여, 코드 생존율, 리뷰 협업 및 저활동·허수 패턴을 함께 봅니다
        </p>
      </div>

      {/* 4 Unboxed Big Numbers */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 pb-8 border-b border-[var(--border-hairline)]">
        <div>
          <div className="text-[13px] font-medium text-[var(--text-muted)]">프로덕션 기여 1위 팀</div>
          <div className="mt-2 text-[26px] font-bold tracking-[-0.03em] text-[var(--text-primary)] leading-tight">
            {TEAM_PRODUCTION_METRICS[0].team}
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)] tabular-nums">
            임팩트 {TEAM_PRODUCTION_METRICS[0].prodImpactScore}점 · 주 {TEAM_PRODUCTION_METRICS[0].weeklyDeploys}회 배포
          </div>
        </div>
        <div>
          <div className="text-[13px] font-medium text-[var(--text-muted)]">평균 코드 생존율</div>
          <div className="mt-2 text-[32px] font-bold leading-none tracking-[-0.035em] text-[var(--text-primary)] tabular-nums">
            {avgSurvival.toFixed(1)}%
          </div>
          <div className="mt-2 text-[13px] text-emerald-600 dark:text-emerald-400">
            배포 21일 후 무롤백 (+2.4%p)
          </div>
        </div>
        <div>
          <div className="text-[13px] font-medium text-[var(--text-muted)]">에이스 · 언성 히어로</div>
          <div className="mt-2 text-[32px] font-bold leading-none tracking-[-0.035em] text-[var(--text-primary)] tabular-nums">
            {aceCount}명 / {heroCount}명
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)]">생산과 리뷰 동시 견인</div>
        </div>
        <div>
          <div className="text-[13px] font-medium text-[var(--text-muted)]">저활동 · 버스팩터 주의</div>
          <div className="mt-2 text-[32px] font-bold leading-none tracking-[-0.035em] text-[#e11d48] dark:text-[#fb7185] tabular-nums">
            {quietProfiles.length}명 · {BUS_FACTOR_RISKS.filter((b) => b.riskLevel === "high").length}건
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)]">1:1 확인 · 교차 리뷰 권장</div>
        </div>
      </section>

      {/* Clean Typographic Weekly Awards — NO icons, NO card boxes, NO colored pills */}
      <section className="pb-8 border-b border-[var(--border-hairline)]">
        <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)] mb-5">
          이번 주 하이라이트
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-5">
          {WEEKLY_AWARDS.map((aw) => (
            <div key={aw.badge}>
              <div className="text-[12px] font-medium text-[var(--text-muted)]">{aw.badge}</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[17px] font-bold text-[var(--text-primary)]">{aw.winner}</span>
                <span className="text-[12.5px] text-[var(--text-muted)]">{aw.dept}</span>
              </div>
              <div className="mt-1 font-mono text-[12.5px] font-medium text-[var(--accent)]">
                {aw.metric}
              </div>
              <p className="mt-1 text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
                {aw.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4-Quadrant Scatter Matrix (7) + Clean Individual Table (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-8 border-b border-[var(--border-hairline)]">
        <section className="lg:col-span-7">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              활동 4사분면 (생산 × 리뷰)
            </h2>
            <SegmentedTabs
              value={quadFilter}
              onChange={setQuadFilter}
              options={[
                { value: "all", label: "전체" },
                { value: "ace", label: "에이스" },
                { value: "hero", label: "히어로" },
                { value: "solo", label: "솔로" },
                { value: "quiet", label: "저활동" },
              ]}
            />
          </div>

          <div className="relative h-[320px] w-full">
            <div className="pointer-events-none absolute top-2 left-10 z-10 text-[11.5px] text-[var(--text-muted)]">
              언성 히어로
            </div>
            <div className="pointer-events-none absolute top-2 right-3 z-10 text-[11.5px] font-medium text-[var(--accent)]">
              핵심 에이스
            </div>
            <div className="pointer-events-none absolute bottom-12 left-10 z-10 text-[11.5px] text-[#e11d48] dark:text-[#fb7185]">
              저활동
            </div>
            <div className="pointer-events-none absolute bottom-12 right-3 z-10 text-[11.5px] text-[var(--text-muted)]">
              솔로 빌더
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 22, right: 14, bottom: 16, left: -14 }}>
                <CartesianGrid stroke={gridStroke} />
                <XAxis
                  type="number"
                  dataKey="productionImpactScore"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "프로덕션 임팩트 →",
                    position: "insideBottom",
                    offset: -8,
                    fill: axisColor,
                    fontSize: 11.5,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="reviewCollabScore"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ZAxis type="number" dataKey="prodDeploys30d" range={[70, 220]} />
                <ReferenceLine x={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                <ReferenceLine y={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const p = payload[0].payload as EngineerImpactProfile
                    return (
                      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-lg text-[12.5px]">
                        <div className="font-semibold text-[var(--text-primary)] mb-1">
                          {p.name} <span className="font-normal text-[var(--text-muted)]">· {p.department}</span>
                        </div>
                        <div className="space-y-0.5 font-mono text-[12px] tabular-nums">
                          <div>임팩트 {p.productionImpactScore}점 (배포 {p.prodDeploys30d}회)</div>
                          <div>리뷰 {p.reviewCollabScore}점 ({p.reviewsGiven30d}건)</div>
                          <div>코드 생존율 {p.codeSurvivalPct}%</div>
                        </div>
                      </div>
                    )
                  }}
                />
                <Scatter
                  data={filteredProfiles}
                  onClick={(node) => {
                    if (node && node.payload) setSelected(node.payload as EngineerImpactProfile)
                  }}
                  className="cursor-pointer"
                >
                  {filteredProfiles.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={QUADRANT_META[entry.quadrant].color}
                      fillOpacity={0.85}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Clean Borderless Engineer List */}
        <section className="lg:col-span-5">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              개인별 기여 순위
            </h2>
            <span className="text-[12px] text-[var(--text-muted)]">클릭하여 상세 보기</span>
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {[...filteredProfiles]
              .sort((a, b) => b.productionImpactScore - a.productionImpactScore)
              .map((p) => {
                const qm = QUADRANT_META[p.quadrant]
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-subtle)]/55 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{p.name}</span>
                        <span className="text-[12px] text-[var(--text-muted)]">{p.department}</span>
                      </div>
                      <div className="text-[12px] text-[var(--text-muted)] truncate">{p.statusNote}</div>
                    </div>
                    <div className="flex items-center gap-3.5 shrink-0 tabular-nums">
                      <StatusBadge label={qm.label} tone={qm.tone} dot={p.quadrant === "quiet"} />
                      <span className="font-mono text-[14px] font-bold text-[var(--text-primary)] w-7 text-right">
                        {p.productionImpactScore}
                      </span>
                    </div>
                  </button>
                )
              })}
          </div>
        </section>
      </div>

      {/* Team Production Table (7) + Clean Investment Mix (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-8 border-b border-[var(--border-hairline)]">
        <section className="lg:col-span-7">
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)] mb-4">
            팀별 프로덕션 기여
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pr-3 font-medium">팀</th>
                  <th className="py-2.5 px-3 text-right font-medium">임팩트</th>
                  <th className="py-2.5 px-3 text-right font-medium">주간 배포</th>
                  <th className="py-2.5 px-3 text-right font-medium">변경 실패율</th>
                  <th className="py-2.5 pl-3 text-right font-medium">코드 생존율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px] tabular-nums">
                {TEAM_PRODUCTION_METRICS.map((t, idx) => (
                  <tr key={t.team} className="hover:bg-[var(--bg-subtle)]/55 transition-colors">
                    <td className="py-3 pr-3">
                      <span className="font-mono text-[12px] text-[var(--text-muted)] mr-2">{idx + 1}</span>
                      <span className="font-semibold text-[var(--text-primary)]">{t.team}</span>
                      <span className="ml-1.5 text-[12px] text-[var(--text-muted)]">{t.members}명</span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-[var(--text-primary)]">
                      {t.prodImpactScore}점
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[var(--text-secondary)]">
                      {t.weeklyDeploys}회
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-mono",
                        t.changeFailurePct > 6
                          ? "font-semibold text-[#e11d48] dark:text-[#fb7185]"
                          : "text-[var(--text-secondary)]"
                      )}
                    >
                      {t.changeFailurePct}%
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-[var(--text-primary)]">
                      {t.codeSurvivalPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              팀별 투자 믹스
            </h2>
            <div className="flex items-center gap-3 text-[11.5px] text-[var(--text-muted)]">
              <span><span className="inline-block size-2 rounded-full bg-[#2563eb] mr-1" />기능</span>
              <span><span className="inline-block size-2 rounded-full bg-[#f59e0b] mr-1" />버그</span>
              <span><span className="inline-block size-2 rounded-full bg-[#10b981] mr-1" />개선</span>
              <span><span className="inline-block size-2 rounded-full bg-[#cbd5e1] dark:bg-[#475569] mr-1" />인프라</span>
            </div>
          </div>

          <div className="space-y-4">
            {TEAM_PRODUCTION_METRICS.map((t) => (
              <div key={t.team}>
                <div className="flex items-center justify-between text-[13px] mb-1.5">
                  <span className="font-medium text-[var(--text-primary)]">{t.team}</span>
                  <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                    기능 {t.mix.feat}% · 버그 {t.mix.fix}%
                  </span>
                </div>
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] gap-[2px]">
                  <div style={{ width: `${t.mix.feat}%` }} className="bg-[#2563eb]" />
                  <div style={{ width: `${t.mix.fix}%` }} className="bg-[#f59e0b]" />
                  <div style={{ width: `${t.mix.refactor}%` }} className="bg-[#10b981]" />
                  <div style={{ width: `${t.mix.infra}%` }} className="bg-[#cbd5e1] dark:bg-[#475569]" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 3-Tab Risk & Anti-Gaming Watchlist — Unboxed */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
          <h2 className="text-[16px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            저활동 · 허수 활동 · 리스크 점검
          </h2>
          <SegmentedTabs
            value={watchTab}
            onChange={setWatchTab}
            options={[
              { value: "quiet", label: "저활동 워치리스트", badge: quietProfiles.length },
              { value: "gaming", label: "허수 커밋 · 도장찍기", badge: gamingProfiles.length },
              { value: "bus-burnout", label: "버스 팩터 · 번아웃", badge: BUS_FACTOR_RISKS.length },
            ]}
          />
        </div>

        {watchTab === "quiet" && (
          <div className="divide-y divide-[var(--border-hairline)]">
            {quietProfiles.map((p) => (
              <div
                key={p.id}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[14px]">
                    <span className="font-semibold text-[var(--text-primary)]">{p.name}</span>
                    <span className="text-[13px] text-[var(--text-muted)]">{p.department}</span>
                    <span className="text-[12.5px] text-[#b45309] dark:text-[#fbbf24]">
                      {p.statusNote}
                    </span>
                  </div>
                  <div className="mt-1 text-[13px] text-[var(--text-secondary)] tabular-nums">
                    30일 배포 {p.prodDeploys30d}회 · 머지 {p.mergedMRs30d}건 · 리뷰 {p.reviewsGiven30d}건 (평균 응답 {p.avgReviewResponseHr}시간)
                  </div>
                </div>
                <div className="flex items-center gap-4 text-[13px] font-medium shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    상세 활동
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      pushToast({
                        title: `${p.name}님 1:1 체크인 등록`,
                        description: "팀장 체크인 목록에 기록되었습니다.",
                      })
                    }
                    className="text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    1:1 체크인 등록
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {watchTab === "gaming" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4 font-medium">구성원</th>
                  <th className="py-2.5 px-3 text-right font-medium">5줄 미만 미세 커밋 (평균 9%)</th>
                  <th className="py-2.5 px-3 text-right font-medium">도장찍기 승인 (평균 6%)</th>
                  <th className="py-2.5 pl-3 text-right font-medium">상세</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px] tabular-nums">
                {gamingProfiles.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/55">
                    <td className="py-3.5 pr-4">
                      <span className="font-semibold text-[var(--text-primary)]">{p.name}</span>
                      <span className="ml-2 text-[12.5px] text-[var(--text-muted)]">{p.department}</span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#b45309] dark:text-[#fbbf24]">
                      {p.tinyCommitRatioPct}%
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#e11d48] dark:text-[#fb7185]">
                      {p.rubberStampPct}%
                    </td>
                    <td className="py-3.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(p)}
                        className="text-[13px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        보기 →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {watchTab === "bus-burnout" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div>
              <div className="text-[13px] font-semibold text-[var(--text-secondary)] mb-3">
                버스 팩터 · 1인 의존 저장소
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {BUS_FACTOR_RISKS.map((b) => (
                  <div key={b.projectPath} className="py-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-[13.5px] font-semibold text-[var(--text-primary)]">
                        {b.projectPath}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[13px] font-semibold",
                          b.riskLevel === "high"
                            ? "text-[#e11d48] dark:text-[#fb7185]"
                            : "text-[#b45309] dark:text-[#fbbf24]"
                        )}
                      >
                        단독 점유 {b.ownershipPct}%
                      </span>
                    </div>
                    <div className="mt-1 text-[12.5px] text-[var(--text-secondary)]">
                      {b.ownerName} ({b.ownerDept}) · {b.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[13px] font-semibold text-[var(--text-secondary)] mb-3">
                야간 · 주말 집중 기여 (전사 평균 11%)
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {burnoutProfiles.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelected(p)}
                    className="py-3.5 flex items-baseline justify-between gap-3 hover:bg-[var(--bg-subtle)]/50 cursor-pointer"
                  >
                    <div>
                      <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{p.name}</span>
                      <span className="ml-2 text-[12.5px] text-[var(--text-muted)]">
                        {p.department} · <span className="font-mono">{p.primaryService}</span>
                      </span>
                    </div>
                    <span className="font-mono text-[13.5px] font-semibold text-[#e11d48] dark:text-[#fb7185] tabular-nums">
                      {p.afterHoursPct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Individual Engineer Impact Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} (${selected.handle})` : ""}
        subtitle={selected ? `${selected.department} · ${selected.role} · ${selected.primaryService}` : ""}
        badge={
          selected && (
            <StatusBadge
              label={QUADRANT_META[selected.quadrant].label}
              tone={QUADRANT_META[selected.quadrant].tone}
            />
          )
        }
      >
        {selected && (
          <div className="space-y-6">
            <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
              {QUADRANT_META[selected.quadrant].desc}
            </p>

            <div className="grid grid-cols-2 gap-6 py-4 border-y border-[var(--border-hairline)]">
              <div>
                <div className="text-[12px] text-[var(--text-muted)]">프로덕션 임팩트</div>
                <div className="mt-1 font-mono text-[26px] font-bold text-[var(--text-primary)]">
                  {selected.productionImpactScore}점
                </div>
                <div className="text-[12px] text-[var(--text-muted)]">
                  배포 {selected.prodDeploys30d}회 · 머지 {selected.mergedMRs30d}건
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[var(--text-muted)]">리뷰 · 협업</div>
                <div className="mt-1 font-mono text-[26px] font-bold text-[var(--text-primary)]">
                  {selected.reviewCollabScore}점
                </div>
                <div className="text-[12px] text-[var(--text-muted)]">
                  리뷰 {selected.reviewsGiven30d}건 · 평균 {selected.avgReviewResponseHr}시간
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {[
                { label: "코드 생존율 (21일 무롤백)", val: `${selected.codeSurvivalPct}%`, pct: selected.codeSurvivalPct, color: "bg-emerald-600" },
                { label: "미세 커밋(<5줄) 비율", val: `${selected.tinyCommitRatioPct}%`, pct: selected.tinyCommitRatioPct, color: selected.tinyCommitRatioPct > 25 ? "bg-amber-500" : "bg-[#2563eb]" },
                { label: "도장찍기 리뷰 비율", val: `${selected.rubberStampPct}%`, pct: selected.rubberStampPct, color: selected.rubberStampPct > 20 ? "bg-[#e11d48]" : "bg-[#2563eb]" },
                { label: "야간 · 주말 활동 비중", val: `${selected.afterHoursPct}%`, pct: selected.afterHoursPct * 2.5, color: selected.afterHoursPct >= 20 ? "bg-[#e11d48]" : "bg-slate-400" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[13px] mb-1.5">
                    <span className="text-[var(--text-secondary)]">{m.label}</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{m.val}</span>
                  </div>
                  <ProgressBar pct={m.pct} colorClass={m.color} />
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-4 flex items-center justify-between text-[13.5px]">
              <span className="text-[var(--text-secondary)]">최근 30일 순 코드 증감</span>
              <span
                className={cn(
                  "font-mono font-semibold",
                  selected.netLinesDelta < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--text-primary)]"
                )}
              >
                {selected.netLinesDelta > 0 ? `+${selected.netLinesDelta.toLocaleString("ko-KR")}` : selected.netLinesDelta.toLocaleString("ko-KR")}줄
                {selected.netLinesDelta < 0 && " (레거시 감축)"}
              </span>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
