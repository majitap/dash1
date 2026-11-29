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
  HubTabs,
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
    darkColor: "#f2f2f3",
    lightColor: "#141414",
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

type ImpactTab = "teams" | "quadrant" | "risks"
type WatchTab = "quiet" | "gaming" | "bus-burnout"

export function ImpactRadarView() {
  const { theme, pushToast } = useDash()
  const [impactTab, setImpactTab] = useState<ImpactTab>("teams")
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

  const gridStroke = theme === "dark" ? "#202026" : "#eceef2"
  const axisColor = theme === "dark" ? "#8b8b96" : "#6c6c6c"

  return (
    <div className="space-y-6">
      {/* Summary 4-Cell Grid */}
      <section className="surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] overflow-hidden">
        <div className="p-5">
          <div className="text-[13px] text-[var(--text-secondary)]">프로덕션 기여 1위 팀</div>
          <div className="mt-2.5 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {TEAM_PRODUCTION_METRICS[0].team}
          </div>
          <div className="mt-2 font-mono text-[12.5px] text-[var(--text-muted)]">
            임팩트 {TEAM_PRODUCTION_METRICS[0].prodImpactScore}점 · 주 {TEAM_PRODUCTION_METRICS[0].weeklyDeploys}회 배포
          </div>
        </div>
        <div className="p-5">
          <div className="text-[13px] text-[var(--text-secondary)]">평균 코드 생존율</div>
          <div className="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
            {avgSurvival.toFixed(1)}%
          </div>
          <div className="mt-2 font-mono text-[12.5px] text-[#16a34a] dark:text-[#22c55e]">
            21일 무롤백 +2.4%p
          </div>
        </div>
        <div className="p-5">
          <div className="text-[13px] text-[var(--text-secondary)]">에이스 / 언성 히어로</div>
          <div className="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
            {aceCount} / {heroCount}명
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)]">생산 · 리뷰 동시 견인</div>
        </div>
        <div className="p-5">
          <div className="text-[13px] text-[var(--text-secondary)]">저활동 / 버스팩터</div>
          <div className="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#dc2626] dark:text-[#f87171] tabular-nums">
            {quietProfiles.length}명 · {BUS_FACTOR_RISKS.filter((b) => b.riskLevel === "high").length}건
          </div>
          <div className="mt-2 text-[13px] text-[var(--text-muted)]">1:1 확인 · 교차 리뷰 권장</div>
        </div>
      </section>

      {/* Clean 3-Tab Progressive Focus */}
      <HubTabs
        value={impactTab}
        onChange={setImpactTab}
        tabs={[
          { value: "teams", label: "팀별 기여 · 주간 하이라이트" },
          { value: "quadrant", label: "개인 활동 4사분면", count: ENGINEER_IMPACT_PROFILES.length },
          { value: "risks", label: "저활동 · 허수 · 리스크", count: quietProfiles.length + BUS_FACTOR_RISKS.length },
        ]}
      />

      {/* Tab 1: 팀별 기여 · 주간 하이라이트 */}
      {impactTab === "teams" && (
        <div className="space-y-5">
          <section className="surface-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] overflow-hidden">
            {WEEKLY_AWARDS.map((aw) => (
              <div key={aw.badge} className="p-5">
                <div className="flex items-center justify-between text-[12.5px] text-[var(--text-muted)]">
                  <span>{aw.badge}</span>
                  <span>{aw.dept}</span>
                </div>
                <div className="mt-2 text-[16px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                  {aw.winner}
                </div>
                <div className="mt-0.5 font-mono text-[12.5px] text-[var(--text-secondary)]">
                  {aw.metric}
                </div>
                <p className="mt-1.5 text-[13px] text-[var(--text-muted)] leading-relaxed">{aw.desc}</p>
              </div>
            ))}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="surface-card lg:col-span-7 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border-hairline)]">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">팀별 프로덕션 기여 순위</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[12.5px] text-[var(--text-muted)]">
                      <th className="py-3 pl-5 pr-3 font-medium">팀</th>
                      <th className="py-3 px-3 text-right font-medium">임팩트</th>
                      <th className="py-3 px-3 text-right font-medium">주간 배포</th>
                      <th className="py-3 px-3 text-right font-medium">변경 실패율</th>
                      <th className="py-3 pl-3 pr-5 text-right font-medium">코드 생존율</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[14px] tabular-nums">
                    {TEAM_PRODUCTION_METRICS.map((t, idx) => (
                      <tr key={t.team} className="hover:bg-[var(--bg-hover)]">
                        <td className="py-3.5 pl-5 pr-3">
                          <span className="font-mono text-[12.5px] text-[var(--text-muted)] mr-2.5">{idx + 1}</span>
                          <span className="font-medium text-[var(--text-primary)]">{t.team}</span>
                          <span className="ml-2 text-[12.5px] text-[var(--text-muted)]">{t.members}명</span>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-semibold text-[var(--text-primary)]">
                          {t.prodImpactScore}점
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[var(--text-secondary)]">
                          {t.weeklyDeploys}회
                        </td>
                        <td
                          className={cn(
                            "py-3.5 px-3 text-right font-mono",
                            t.changeFailurePct > 6
                              ? "font-semibold text-[#dc2626] dark:text-[#f87171]"
                              : "text-[var(--text-secondary)]"
                          )}
                        >
                          {t.changeFailurePct}%
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono text-[var(--text-primary)]">
                          {t.codeSurvivalPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="surface-card lg:col-span-5 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">팀별 투자 믹스</h2>
                <div className="flex items-center gap-3 text-[12px] text-[var(--text-muted)]">
                  <span><span className="inline-block size-2 rounded-[1px] bg-[var(--text-primary)] mr-1" />기능</span>
                  <span><span className="inline-block size-2 rounded-[1px] bg-[#f59e0b] mr-1" />버그</span>
                  <span><span className="inline-block size-2 rounded-[1px] bg-[var(--text-secondary)] mr-1" />개선</span>
                  <span><span className="inline-block size-2 rounded-[1px] bg-[var(--border-strong)] mr-1" />인프라</span>
                </div>
              </div>

              <div className="space-y-4">
                {TEAM_PRODUCTION_METRICS.map((t) => (
                  <div key={t.team}>
                    <div className="flex items-center justify-between text-[13.5px] mb-1.5">
                      <span className="font-medium text-[var(--text-primary)]">{t.team}</span>
                      <span className="font-mono text-[12.5px] text-[var(--text-muted)] tabular-nums">
                        기능 {t.mix.feat}% · 버그 {t.mix.fix}%
                      </span>
                    </div>
                    <div className="flex h-2 w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)] gap-[1px]">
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
        </div>
      )}

      {/* Tab 2: 개인 활동 4사분면 */}
      {impactTab === "quadrant" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="surface-card lg:col-span-7 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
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

            <div className="relative h-[340px] w-full">
              <div className="pointer-events-none absolute top-2 left-14 z-10 text-[12px] text-[var(--text-muted)]">
                언성 히어로
              </div>
              <div className="pointer-events-none absolute top-2 right-3 z-10 text-[12px] font-medium text-[var(--text-primary)]">
                핵심 에이스
              </div>
              <div className="pointer-events-none absolute bottom-12 left-14 z-10 text-[12px] text-[#dc2626] dark:text-[#f87171]">
                저활동
              </div>
              <div className="pointer-events-none absolute bottom-12 right-3 z-10 text-[12px] text-[var(--text-muted)]">
                솔로 빌더
              </div>

              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 22, right: 16, bottom: 18, left: -12 }}>
                  <CartesianGrid strokeDasharray="2 3" stroke={gridStroke} />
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
                      offset: -10,
                      fill: axisColor,
                      fontSize: 12,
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
                  <ZAxis type="number" dataKey="prodDeploys30d" range={[75, 220]} />
                  <ReferenceLine x={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                  <ReferenceLine y={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null
                      const p = payload[0].payload as EngineerImpactProfile
                      return (
                        <div className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono text-[12.5px]">
                          <div className="font-sans font-semibold text-[var(--text-primary)] mb-1">
                            {p.name} · {p.department}
                          </div>
                          <div className="space-y-0.5 text-[var(--text-secondary)]">
                            <div>임팩트 {p.productionImpactScore}점 (배포 {p.prodDeploys30d}회)</div>
                            <div>리뷰 {p.reviewCollabScore}점 ({p.reviewsGiven30d}건)</div>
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
                        fillOpacity={0.9}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="surface-card lg:col-span-5 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]">
              <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">개인별 기여 순위</h2>
              <span className="text-[12.5px] text-[var(--text-muted)]">클릭하여 상세 보기</span>
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
              {[...filteredProfiles]
                .sort((a, b) => b.productionImpactScore - a.productionImpactScore)
                .map((p) => {
                  const qm = QUADRANT_META[p.quadrant]
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelected(p)}
                      className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[14px]">
                          <span className="font-semibold text-[var(--text-primary)]">{p.name}</span>
                          <span className="text-[12.5px] text-[var(--text-muted)]">{p.department}</span>
                        </div>
                        <div className="text-[12.5px] text-[var(--text-muted)] truncate">{p.statusNote}</div>
                      </div>
                      <div className="flex items-center gap-3.5 shrink-0 tabular-nums">
                        <StatusBadge label={qm.label} tone={qm.tone} dot={p.quadrant === "quiet"} />
                        <span className="font-mono text-[14.5px] font-semibold text-[var(--text-primary)] w-8 text-right">
                          {p.productionImpactScore}
                        </span>
                      </div>
                    </button>
                  )
                })}
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: 저활동 · 허수 · 리스크 */}
      {impactTab === "risks" && (
        <section className="surface-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border-hairline)]">
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">조직 리스크 · 저활동 점검</h2>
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
                  className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-[var(--bg-hover)]/60"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5 text-[14.5px]">
                      <span className="font-semibold text-[var(--text-primary)]">{p.name}</span>
                      <span className="text-[13px] text-[var(--text-muted)]">{p.department}</span>
                      <span className="text-[13px] font-medium text-[#d97706] dark:text-[#fbbf24]">
                        {p.statusNote}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                      30일 배포 {p.prodDeploys30d}회 · 머지 {p.mergedMRs30d}건 · 리뷰 {p.reviewsGiven30d}건 · 응답 {p.avgReviewResponseHr}시간
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 text-[13px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelected(p)}
                      className="rounded-[5px] border border-[var(--border-hairline)] px-3 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      상세 보기
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        pushToast({
                          title: `${p.name}님 1:1 체크인 등록`,
                          description: "팀장 체크인 목록에 기록되었습니다.",
                        })
                      }
                      className="rounded-[5px] bg-[var(--text-primary)] px-3 py-1.5 font-medium text-[var(--bg-canvas)] hover:opacity-88 cursor-pointer"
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
                  <tr className="border-b border-[var(--border-hairline)] text-[12.5px] text-[var(--text-muted)]">
                    <th className="py-3 pl-5 pr-3 font-medium">구성원</th>
                    <th className="py-3 px-3 text-right font-medium">미세 커밋 &lt;5줄 (평균 9%)</th>
                    <th className="py-3 px-3 text-right font-medium">도장찍기 승인 (평균 6%)</th>
                    <th className="py-3 pl-3 pr-5 text-right font-medium">상세</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-[14px] tabular-nums">
                  {gamingProfiles.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="py-3.5 pl-5 pr-3">
                        <span className="font-semibold text-[var(--text-primary)]">{p.name}</span>
                        <span className="ml-2 text-[13px] text-[var(--text-muted)]">{p.department}</span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#d97706] dark:text-[#fbbf24]">
                        {p.tinyCommitRatioPct}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#dc2626] dark:text-[#f87171]">
                        {p.rubberStampPct}%
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(p)}
                          className="text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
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
                <div className="px-5 py-3 text-[13px] font-semibold text-[var(--text-secondary)] bg-[var(--bg-canvas)]/50">
                  버스 팩터 · 1인 의존 저장소
                </div>
                {BUS_FACTOR_RISKS.map((b) => (
                  <div key={b.projectPath} className="px-5 py-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-[14px] font-semibold text-[var(--text-primary)]">
                        {b.projectPath}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[13.5px] font-semibold",
                          b.riskLevel === "high"
                            ? "text-[#dc2626] dark:text-[#f87171]"
                            : "text-[#d97706] dark:text-[#fbbf24]"
                        )}
                      >
                        단독 {b.ownershipPct}%
                      </span>
                    </div>
                    <div className="mt-1 text-[13px] text-[var(--text-muted)]">
                      {b.ownerName} ({b.ownerDept}) · {b.note}
                    </div>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                <div className="px-5 py-3 text-[13px] font-semibold text-[var(--text-secondary)] bg-[var(--bg-canvas)]/50">
                  야간 · 주말 집중 기여 (평균 11%)
                </div>
                {burnoutProfiles.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelected(p)}
                    className="px-5 py-4 flex items-baseline justify-between gap-3 hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <div>
                      <span className="text-[14px] font-semibold text-[var(--text-primary)]">{p.name}</span>
                      <span className="ml-2 font-mono text-[12.5px] text-[var(--text-muted)]">
                        {p.primaryService}
                      </span>
                    </div>
                    <span className="font-mono text-[14px] font-semibold text-[#dc2626] dark:text-[#f87171] tabular-nums">
                      {p.afterHoursPct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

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
            <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
              {QUADRANT_META[selected.quadrant].desc}
            </p>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-[6px]">
              <div className="p-4">
                <div className="text-[12.5px] text-[var(--text-muted)]">프로덕션 임팩트</div>
                <div className="mt-1 font-mono text-[24px] font-semibold text-[var(--text-primary)]">
                  {selected.productionImpactScore}점
                </div>
                <div className="font-mono text-[12px] text-[var(--text-muted)]">
                  배포 {selected.prodDeploys30d}회 · 머지 {selected.mergedMRs30d}건
                </div>
              </div>
              <div className="p-4">
                <div className="text-[12.5px] text-[var(--text-muted)]">리뷰 · 협업</div>
                <div className="mt-1 font-mono text-[24px] font-semibold text-[var(--text-primary)]">
                  {selected.reviewCollabScore}점
                </div>
                <div className="font-mono text-[12px] text-[var(--text-muted)]">
                  리뷰 {selected.reviewsGiven30d}건 · 응답 {selected.avgReviewResponseHr}시간
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {[
                { label: "코드 생존율 (21일 무롤백)", val: `${selected.codeSurvivalPct}%`, pct: selected.codeSurvivalPct, color: "bg-[#22c55e]" },
                { label: "미세 커밋 (<5줄)", val: `${selected.tinyCommitRatioPct}%`, pct: selected.tinyCommitRatioPct, color: selected.tinyCommitRatioPct > 25 ? "bg-[#f59e0b]" : "bg-[var(--text-secondary)]" },
                { label: "도장찍기 승인", val: `${selected.rubberStampPct}%`, pct: selected.rubberStampPct, color: selected.rubberStampPct > 20 ? "bg-[#ef4444]" : "bg-[var(--text-secondary)]" },
                { label: "야간 · 주말 활동", val: `${selected.afterHoursPct}%`, pct: selected.afterHoursPct * 2.5, color: selected.afterHoursPct >= 20 ? "bg-[#ef4444]" : "bg-[var(--text-muted)]" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[13.5px] mb-1.5">
                    <span className="text-[var(--text-secondary)]">{m.label}</span>
                    <span className="font-mono font-medium text-[var(--text-primary)]">{m.val}</span>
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
