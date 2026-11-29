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
  { label: string; darkColor: string; lightColor: string; tone: "success" | "info" | "warning" | "danger"; desc: string }
> = {
  ace: {
    label: "핵심 에이스",
    darkColor: "#ededed",
    lightColor: "#171717",
    tone: "info",
    desc: "프로덕션 배포를 주도하면서 팀 코드 리뷰 속도까지 끌어올리는 핵심 기여자",
  },
  hero: {
    label: "언성 히어로",
    darkColor: "#22c55e",
    lightColor: "#16a34a",
    tone: "success",
    desc: "리뷰와 아키텍처·보안 가드로 팀 전체의 배포 안정성을 지키는 리드급 기여자",
  },
  solo: {
    label: "솔로 빌더",
    darkColor: "#f59e0b",
    lightColor: "#d97706",
    tone: "warning",
    desc: "개인 구현 속도는 빠르지만 타인 MR 리뷰·협업 참여는 상대적으로 낮은 패턴",
  },
  quiet: {
    label: "저활동",
    darkColor: "#ef4444",
    lightColor: "#dc2626",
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

  const gridStroke = theme === "dark" ? "#1e1e1e" : "#ededed"
  const axisColor = theme === "dark" ? "#666666" : "#8a8a8a"

  return (
    <div className="space-y-5">
      <div className="flex items-baseline gap-3">
        <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
          생산성 · 기여
        </h1>
        <span className="text-[12.5px] text-[var(--text-muted)]">
          프로덕션 배포 · 코드 생존율 · 리뷰 협업 · 허수 패턴
        </span>
      </div>

      {/* Joined 4-cell Summary Grid */}
      <section className="surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] overflow-hidden">
        <div className="p-4">
          <div className="text-[12px] text-[var(--text-muted)]">프로덕션 기여 1위</div>
          <div className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {TEAM_PRODUCTION_METRICS[0].team}
          </div>
          <div className="mt-1.5 font-mono text-[11.5px] text-[var(--text-muted)]">
            임팩트 {TEAM_PRODUCTION_METRICS[0].prodImpactScore} · 주 {TEAM_PRODUCTION_METRICS[0].weeklyDeploys}회 배포
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[var(--text-muted)]">평균 코드 생존율</div>
          <div className="mt-2 font-mono text-[24px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
            {avgSurvival.toFixed(1)}%
          </div>
          <div className="mt-1.5 font-mono text-[11.5px] text-[#16a34a] dark:text-[#22c55e]">
            21d 무롤백 +2.4%p
          </div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[var(--text-muted)]">에이스 / 언성 히어로</div>
          <div className="mt-2 font-mono text-[24px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
            {aceCount} / {heroCount}
          </div>
          <div className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">생산 · 리뷰 동시 견인</div>
        </div>
        <div className="p-4">
          <div className="text-[12px] text-[var(--text-muted)]">저활동 / 버스팩터</div>
          <div className="mt-2 font-mono text-[24px] font-semibold leading-none tracking-[-0.03em] text-[#dc2626] dark:text-[#ef4444] tabular-nums">
            {quietProfiles.length}명 · {BUS_FACTOR_RISKS.filter((b) => b.riskLevel === "high").length}건
          </div>
          <div className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">1:1 확인 · 교차 리뷰 권장</div>
        </div>
      </section>

      {/* Joined 4-cell Weekly Highlights Strip */}
      <section className="surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] overflow-hidden">
        {WEEKLY_AWARDS.map((aw) => (
          <div key={aw.badge} className="p-4">
            <div className="flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
              <span>{aw.badge}</span>
              <span>{aw.dept}</span>
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[14.5px] font-semibold text-[var(--text-primary)]">{aw.winner}</span>
              <span className="font-mono text-[11.5px] text-[var(--text-secondary)] truncate">{aw.metric}</span>
            </div>
            <p className="mt-1 text-[12px] text-[var(--text-muted)] leading-snug">{aw.desc}</p>
          </div>
        ))}
      </section>

      {/* 4-Quadrant Scatter (7) + Individual List (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="surface-card lg:col-span-7 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">
              활동 4사분면 (생산 임팩트 × 리뷰 협업)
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

          <div className="relative h-[300px] w-full">
            <div className="pointer-events-none absolute top-2 left-10 z-10 font-mono text-[11px] text-[var(--text-muted)]">
              언성 히어로
            </div>
            <div className="pointer-events-none absolute top-2 right-3 z-10 font-mono text-[11px] text-[var(--text-primary)]">
              핵심 에이스
            </div>
            <div className="pointer-events-none absolute bottom-12 left-10 z-10 font-mono text-[11px] text-[#dc2626] dark:text-[#ef4444]">
              저활동
            </div>
            <div className="pointer-events-none absolute bottom-12 right-3 z-10 font-mono text-[11px] text-[var(--text-muted)]">
              솔로 빌더
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 14, bottom: 16, left: -14 }}>
                <CartesianGrid strokeDasharray="2 3" stroke={gridStroke} />
                <XAxis
                  type="number"
                  dataKey="productionImpactScore"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "프로덕션 임팩트 →",
                    position: "insideBottom",
                    offset: -8,
                    fill: axisColor,
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="reviewCollabScore"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ZAxis type="number" dataKey="prodDeploys30d" range={[65, 200]} />
                <ReferenceLine x={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                <ReferenceLine y={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const p = payload[0].payload as EngineerImpactProfile
                    return (
                      <div className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11.5px]">
                        <div className="font-sans font-semibold text-[var(--text-primary)] mb-1">
                          {p.name} · {p.department}
                        </div>
                        <div className="space-y-0.5 text-[var(--text-secondary)]">
                          <div>임팩트 {p.productionImpactScore} (배포 {p.prodDeploys30d})</div>
                          <div>리뷰 {p.reviewCollabScore} ({p.reviewsGiven30d}건)</div>
                          <div>생존율 {p.codeSurvivalPct}%</div>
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
                      fill={theme === "dark" ? QUADRANT_META[entry.quadrant].darkColor : QUADRANT_META[entry.quadrant].lightColor}
                      fillOpacity={0.88}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card lg:col-span-5 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-hairline)]">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">개인별 기여 순위</h2>
            <span className="font-mono text-[11.5px] text-[var(--text-muted)]">{filteredProfiles.length}명</span>
          </div>

          <div className="max-h-[330px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {[...filteredProfiles]
              .sort((a, b) => b.productionImpactScore - a.productionImpactScore)
              .map((p) => {
                const qm = QUADRANT_META[p.quadrant]
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[12.5px]">
                        <span className="font-medium text-[var(--text-primary)]">{p.name}</span>
                        <span className="text-[11.5px] text-[var(--text-muted)]">{p.department}</span>
                      </div>
                      <div className="text-[11.5px] text-[var(--text-muted)] truncate">{p.statusNote}</div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <StatusBadge label={qm.label} tone={qm.tone} dot={p.quadrant === "quiet"} />
                      <span className="font-mono text-[13px] font-semibold text-[var(--text-primary)] w-7 text-right">
                        {p.productionImpactScore}
                      </span>
                    </div>
                  </button>
                )
              })}
          </div>
        </section>
      </div>

      {/* Team Ranking (7) + Monochrome Investment Mix (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="surface-card lg:col-span-7 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border-hairline)]">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">팀별 프로덕션 기여</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11.5px] text-[var(--text-muted)]">
                  <th className="py-2 pl-4 pr-3 font-medium">팀</th>
                  <th className="py-2 px-3 text-right font-medium">임팩트</th>
                  <th className="py-2 px-3 text-right font-medium">주간 배포</th>
                  <th className="py-2 px-3 text-right font-medium">변경 실패율</th>
                  <th className="py-2 pl-3 pr-4 text-right font-medium">코드 생존율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[12.5px] tabular-nums">
                {TEAM_PRODUCTION_METRICS.map((t, idx) => (
                  <tr key={t.team} className="hover:bg-[var(--bg-hover)]">
                    <td className="py-2.5 pl-4 pr-3">
                      <span className="font-mono text-[11.5px] text-[var(--text-muted)] mr-2">{idx + 1}</span>
                      <span className="font-medium text-[var(--text-primary)]">{t.team}</span>
                      <span className="ml-1.5 text-[11.5px] text-[var(--text-muted)]">{t.members}명</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-[var(--text-primary)]">
                      {t.prodImpactScore}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[var(--text-secondary)]">
                      {t.weeklyDeploys}/w
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-mono",
                        t.changeFailurePct > 6
                          ? "font-semibold text-[#dc2626] dark:text-[#ef4444]"
                          : "text-[var(--text-secondary)]"
                      )}
                    >
                      {t.changeFailurePct}%
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right font-mono text-[var(--text-primary)]">
                      {t.codeSurvivalPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface-card lg:col-span-5 p-4">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[13px] font-medium text-[var(--text-primary)]">팀별 투자 믹스</h2>
            <div className="flex items-center gap-2.5 font-mono text-[11px] text-[var(--text-muted)]">
              <span><span className="inline-block size-2 rounded-[1px] bg-[var(--text-primary)] mr-1" />기능</span>
              <span><span className="inline-block size-2 rounded-[1px] bg-[#f59e0b] mr-1" />버그</span>
              <span><span className="inline-block size-2 rounded-[1px] bg-[var(--text-secondary)] mr-1" />개선</span>
              <span><span className="inline-block size-2 rounded-[1px] bg-[var(--border-strong)] mr-1" />인프라</span>
            </div>
          </div>

          <div className="space-y-3.5">
            {TEAM_PRODUCTION_METRICS.map((t) => (
              <div key={t.team}>
                <div className="flex items-center justify-between text-[12px] mb-1">
                  <span className="text-[var(--text-primary)]">{t.team}</span>
                  <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                    feat {t.mix.feat}% · fix {t.mix.fix}%
                  </span>
                </div>
                <div className="flex h-1.5 w-full overflow-hidden rounded-[1px] bg-[var(--bg-subtle)] gap-[1px]">
                  <div style={{ width: `${t.mix.feat}%` }} className="bg-[var(--text-primary)]" />
                  <div style={{ width: `${t.mix.fix}%` }} className="bg-[#f59e0b]" />
                  <div style={{ width: `${t.mix.refactor}%` }} className="bg-[var(--text-secondary)]" />
                  <div style={{ width: `${t.mix.infra}%` }} className="bg-[var(--border-strong)]" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 3-Tab Risk & Anti-Gaming Watchlist */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[var(--border-hairline)]">
          <h2 className="text-[13px] font-medium text-[var(--text-primary)]">
            저활동 · 허수 활동 · 리스크 점검
          </h2>
          <SegmentedTabs
            value={watchTab}
            onChange={setWatchTab}
            options={[
              { value: "quiet", label: "저활동", badge: quietProfiles.length },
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
                className="px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[var(--bg-hover)]/60"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-medium text-[var(--text-primary)]">{p.name}</span>
                    <span className="text-[12px] text-[var(--text-muted)]">{p.department}</span>
                    <span className="font-mono text-[11.5px] text-[#d97706] dark:text-[#f59e0b]">
                      {p.statusNote}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                    30d 배포 {p.prodDeploys30d} · 머지 {p.mergedMRs30d} · 리뷰 {p.reviewsGiven30d} · 응답 {p.avgReviewResponseHr}h
                  </div>
                </div>
                <div className="flex items-center gap-2 text-[12px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    className="rounded-[4px] border border-[var(--border-hairline)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    상세
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      pushToast({
                        title: `${p.name}님 1:1 체크인 등록`,
                        description: "팀장 체크인 목록에 기록되었습니다.",
                      })
                    }
                    className="rounded-[4px] bg-[var(--text-primary)] px-2.5 py-1 font-medium text-[var(--bg-canvas)] hover:opacity-88 cursor-pointer"
                  >
                    1:1 등록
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
                <tr className="border-b border-[var(--border-hairline)] text-[11.5px] text-[var(--text-muted)]">
                  <th className="py-2 pl-4 pr-3 font-medium">구성원</th>
                  <th className="py-2 px-3 text-right font-medium">미세 커밋 &lt;5줄 (평균 9%)</th>
                  <th className="py-2 px-3 text-right font-medium">도장찍기 승인 (평균 6%)</th>
                  <th className="py-2 pl-3 pr-4 text-right font-medium">상세</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[12.5px] tabular-nums">
                {gamingProfiles.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="py-2.5 pl-4 pr-3">
                      <span className="font-medium text-[var(--text-primary)]">{p.name}</span>
                      <span className="ml-2 text-[11.5px] text-[var(--text-muted)]">{p.department}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium text-[#d97706] dark:text-[#f59e0b]">
                      {p.tinyCommitRatioPct}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-medium text-[#dc2626] dark:text-[#ef4444]">
                      {p.rubberStampPct}%
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(p)}
                        className="font-mono text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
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
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="px-4 py-2 text-[11.5px] font-medium text-[var(--text-muted)] bg-[var(--bg-canvas)]/60">
                버스 팩터 · 1인 의존 저장소
              </div>
              {BUS_FACTOR_RISKS.map((b) => (
                <div key={b.projectPath} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[12.5px] font-medium text-[var(--text-primary)]">
                      {b.projectPath}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-[12px] font-semibold",
                        b.riskLevel === "high"
                          ? "text-[#dc2626] dark:text-[#ef4444]"
                          : "text-[#d97706] dark:text-[#f59e0b]"
                      )}
                    >
                      {b.ownershipPct}%
                    </span>
                  </div>
                  <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                    {b.ownerName} ({b.ownerDept}) · {b.note}
                  </div>
                </div>
              ))}
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="px-4 py-2 text-[11.5px] font-medium text-[var(--text-muted)] bg-[var(--bg-canvas)]/60">
                야간 · 주말 집중 기여 (평균 11%)
              </div>
              {burnoutProfiles.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className="px-4 py-3 flex items-baseline justify-between gap-3 hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <div>
                    <span className="text-[12.5px] font-medium text-[var(--text-primary)]">{p.name}</span>
                    <span className="ml-2 font-mono text-[11.5px] text-[var(--text-muted)]">
                      {p.primaryService}
                    </span>
                  </div>
                  <span className="font-mono text-[12.5px] font-semibold text-[#dc2626] dark:text-[#ef4444] tabular-nums">
                    {p.afterHoursPct}%
                  </span>
                </div>
              ))}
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
          <div className="space-y-5">
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
              {QUADRANT_META[selected.quadrant].desc}
            </p>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-[6px]">
              <div className="p-3.5">
                <div className="text-[11.5px] text-[var(--text-muted)]">프로덕션 임팩트</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[var(--text-primary)]">
                  {selected.productionImpactScore}
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  배포 {selected.prodDeploys30d} · 머지 {selected.mergedMRs30d}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11.5px] text-[var(--text-muted)]">리뷰 · 협업</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[var(--text-primary)]">
                  {selected.reviewCollabScore}
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  리뷰 {selected.reviewsGiven30d} · 응답 {selected.avgReviewResponseHr}h
                </div>
              </div>
            </div>

            <div className="space-y-3.5">
              {[
                { label: "코드 생존율 (21d 무롤백)", val: `${selected.codeSurvivalPct}%`, pct: selected.codeSurvivalPct, color: "bg-[#22c55e]" },
                { label: "미세 커밋 (<5줄)", val: `${selected.tinyCommitRatioPct}%`, pct: selected.tinyCommitRatioPct, color: selected.tinyCommitRatioPct > 25 ? "bg-[#f59e0b]" : "bg-[var(--text-secondary)]" },
                { label: "도장찍기 승인", val: `${selected.rubberStampPct}%`, pct: selected.rubberStampPct, color: selected.rubberStampPct > 20 ? "bg-[#ef4444]" : "bg-[var(--text-secondary)]" },
                { label: "야간 · 주말 활동", val: `${selected.afterHoursPct}%`, pct: selected.afterHoursPct * 2.5, color: selected.afterHoursPct >= 20 ? "bg-[#ef4444]" : "bg-[var(--text-muted)]" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[12.5px] mb-1">
                    <span className="text-[var(--text-secondary)]">{m.label}</span>
                    <span className="font-mono font-medium text-[var(--text-primary)]">{m.val}</span>
                  </div>
                  <ProgressBar pct={m.pct} colorClass={m.color} />
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-3.5 flex items-center justify-between text-[12.5px]">
              <span className="text-[var(--text-secondary)]">최근 30일 순 코드 증감</span>
              <span
                className={cn(
                  "font-mono font-medium",
                  selected.netLinesDelta < 0 ? "text-[#16a34a] dark:text-[#22c55e]" : "text-[var(--text-primary)]"
                )}
              >
                {selected.netLinesDelta > 0 ? `+${selected.netLinesDelta.toLocaleString("ko-KR")}` : selected.netLinesDelta.toLocaleString("ko-KR")}줄
              </span>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
