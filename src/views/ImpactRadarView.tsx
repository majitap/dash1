import React, { useMemo, useState } from "react"
import {
  AlertTriangle,
  Flame,
  Moon,
  ShieldAlert,
} from "lucide-react"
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
  AvatarDot,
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
    color: "#1E4B7A",
    tone: "info",
    desc: "직접 프로덕션 배포를 주도하면서 팀 코드 리뷰 속도까지 끌어올리는 핵심 인력",
  },
  hero: {
    label: "언성 히어로",
    color: "#157A4F",
    tone: "success",
    desc: "커밋량보다 리뷰·아키텍처·보안 가드로 팀 생산성을 지탱하는 리드급 기여자",
  },
  solo: {
    label: "솔로 빌더",
    color: "#B45309",
    tone: "warning",
    desc: "개인 구현 속도는 빠르지만 타인 MR 리뷰·협업 참여 비중은 낮은 패턴",
  },
  quiet: {
    label: "저활동 · 확인 필요",
    color: "#C81E32",
    tone: "danger",
    desc: "최근 2~4주간 프로덕션 머지 및 리뷰 활동 모두 하위권 (온보딩·휴가·블로킹 점검 대상)",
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

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.07)" : "rgba(20,22,26,0.08)"
  const axisColor = theme === "dark" ? "#76808f" : "#6e747e"

  return (
    <div className="space-y-5">
      {/* Header — zero kicker */}
      <div>
        <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
          생산성 · 기여 레이더
        </h2>
        <p className="text-[13px] text-[var(--text-muted)]">
          단순 커밋 횟수가 아니라 프로덕션 배포 완주, 코드 생존율, 리뷰 기여도 및 허수 패턴을 분석합니다
        </p>
      </div>

      {/* Unified 4-Col Summary Ledger */}
      <section className="surface-card grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        <div className="p-4 sm:p-5 border-t-2 border-t-[var(--brand-ember)] sm:border-t-0">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">프로덕션 기여 1위 팀</div>
          <div className="mt-1.5 text-[22px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {TEAM_PRODUCTION_METRICS[0].team}
          </div>
          <div className="mt-1 font-mono text-[12px] text-[var(--text-muted)]">
            임팩트 {TEAM_PRODUCTION_METRICS[0].prodImpactScore}점 · 주 {TEAM_PRODUCTION_METRICS[0].weeklyDeploys}회 배포
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">전사 평균 코드 생존율</div>
          <div className="mt-1.5 font-mono text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
            {avgSurvival.toFixed(1)}%
          </div>
          <div className="mt-1 text-[12px] text-emerald-700 dark:text-emerald-400">
            21일 무롤백 유지율 (+2.4%p)
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">핵심 에이스 · 언성 히어로</div>
          <div className="mt-1.5 font-mono text-[24px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] tabular-nums">
            {aceCount}명 / {heroCount}명
          </div>
          <div className="mt-1 text-[12px] text-[var(--text-muted)]">생산과 리뷰를 동시 견인</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">저활동 · 버스팩터 주의</div>
          <div className="mt-1.5 font-mono text-[24px] font-semibold tracking-[-0.02em] text-rose-700 dark:text-rose-400 tabular-nums">
            {quietProfiles.length}명 · {BUS_FACTOR_RISKS.filter((b) => b.riskLevel === "high").length}건
          </div>
          <div className="mt-1 text-[12px] text-[var(--text-muted)]">맥락 확인 · 교차 리뷰 권장</div>
        </div>
      </section>

      {/* Editorial Horizontal Weekly Awards Strip (unified divide-x bar) */}
      <section className="surface-card grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        {WEEKLY_AWARDS.map((aw) => (
          <div key={aw.badge} className="p-4 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge label={aw.badge} tone={aw.tone} dot={false} />
              <span className="text-[11.5px] text-[var(--text-muted)]">{aw.dept}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-[15px] font-semibold text-[var(--text-primary)]">{aw.winner}</span>
              <span className="font-mono text-[11.5px] font-medium text-[var(--accent)] truncate">{aw.metric}</span>
            </div>
            <p className="text-[12px] text-[var(--text-secondary)] leading-snug">{aw.desc}</p>
          </div>
        ))}
      </section>

      {/* Main Row: 4-Quadrant Scatter Matrix (7) + Individual List (5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                엔지니어 활동 4사분면 (생산 임팩트 × 리뷰 협업)
              </h3>
              <p className="text-[12px] text-[var(--text-muted)]">
                점을 클릭하면 코드 생존율·허수 커밋·도장찍기 리뷰 상세가 열립니다
              </p>
            </div>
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

          <div className="relative h-[310px] w-full">
            <div className="pointer-events-none absolute top-2 left-12 z-10 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              언성 히어로 (리뷰·가드)
            </div>
            <div className="pointer-events-none absolute top-2 right-4 z-10 text-[11px] font-medium text-[var(--accent)]">
              핵심 에이스 (생산↑ · 협업↑)
            </div>
            <div className="pointer-events-none absolute bottom-12 left-12 z-10 text-[11px] font-medium text-rose-700 dark:text-rose-400">
              저활동 · 확인 필요
            </div>
            <div className="pointer-events-none absolute bottom-12 right-4 z-10 text-[11px] font-medium text-amber-800 dark:text-amber-400">
              솔로 빌더 (개인 속도↑)
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 22, right: 16, bottom: 16, left: -12 }}>
                <CartesianGrid strokeDasharray="2 3" stroke={gridStroke} />
                <XAxis
                  type="number"
                  dataKey="productionImpactScore"
                  name="프로덕션 임팩트"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "프로덕션 임팩트 스코어 →",
                    position: "insideBottom",
                    offset: -8,
                    fill: axisColor,
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="reviewCollabScore"
                  name="리뷰 · 협업"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ZAxis type="number" dataKey="prodDeploys30d" range={[80, 260]} />
                <ReferenceLine x={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                <ReferenceLine y={55} stroke={gridStroke} strokeWidth={1.5} strokeDasharray="4 4" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const p = payload[0].payload as EngineerImpactProfile
                    return (
                      <div className="rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 shadow-md text-[12px]">
                        <div className="font-semibold text-[var(--text-primary)] mb-1">
                          {p.name} <span className="font-normal text-[var(--text-muted)]">· {p.department}</span>
                        </div>
                        <div className="space-y-0.5 font-mono text-[11.5px] tabular-nums">
                          <div>임팩트: <strong>{p.productionImpactScore}점</strong> (배포 {p.prodDeploys30d}회)</div>
                          <div>리뷰·협업: <strong>{p.reviewCollabScore}점</strong> ({p.reviewsGiven30d}건)</div>
                          <div>생존율: <strong className="text-emerald-700 dark:text-emerald-400">{p.codeSurvivalPct}%</strong></div>
                        </div>
                      </div>
                    )
                  }}
                />
                <Scatter
                  data={filteredProfiles}
                  onClick={(node) => {
                    if (node && node.payload) {
                      setSelected(node.payload as EngineerImpactProfile)
                    }
                  }}
                  className="cursor-pointer"
                >
                  {filteredProfiles.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={QUADRANT_META[entry.quadrant].color}
                      fillOpacity={0.9}
                      stroke="var(--bg-surface)"
                      strokeWidth={1.5}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Flat Ranked Engineer List — zero nested boxes */}
        <section className="surface-card xl:col-span-5 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-hairline)]">
            <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">개인별 프로덕션 기여 요약</h3>
            <span className="font-mono text-[12px] text-[var(--text-muted)]">{filteredProfiles.length}명</span>
          </div>

          <div className="flex-1 max-h-[345px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
            {[...filteredProfiles]
              .sort((a, b) => b.productionImpactScore - a.productionImpactScore)
              .map((p) => {
                const qm = QUADRANT_META[p.quadrant]
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    className="w-full flex items-center justify-between gap-3 px-5 py-2.5 text-left hover:bg-[var(--bg-subtle)]/45 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarDot name={p.name} color={qm.color} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[var(--text-primary)]">{p.name}</span>
                          <span className="text-[11.5px] text-[var(--text-muted)] truncate">{p.department}</span>
                        </div>
                        <div className="text-[11.5px] text-[var(--text-muted)] truncate">{p.statusNote}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <StatusBadge label={qm.label} tone={qm.tone} dot={false} />
                      <span className="font-mono text-[13.5px] font-semibold text-[var(--text-primary)] w-7 text-right tabular-nums">
                        {p.productionImpactScore}
                      </span>
                    </div>
                  </button>
                )
              })}
          </div>
        </section>
      </div>

      {/* Team Production Ranking & Investment Mix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-hairline)]">
            <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">팀별 프로덕션 기여도 · DORA 순위</h3>
            <p className="text-[12px] text-[var(--text-muted)]">
              팀별 배포 속도, 변경 실패율, 코드 생존율 비교
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 text-[11.5px] font-medium text-[var(--text-muted)]">
                  <th className="py-2.5 pl-5 pr-3">팀 (인원)</th>
                  <th className="py-2.5 px-3">임팩트 점수</th>
                  <th className="py-2.5 px-3">주간 배포</th>
                  <th className="py-2.5 px-3">변경 실패율</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">코드 생존율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13px] tabular-nums">
                {TEAM_PRODUCTION_METRICS.map((t, idx) => (
                  <tr key={t.team} className="hover:bg-[var(--bg-subtle)]/35">
                    <td className="py-3 pl-5 pr-3">
                      <span className="font-mono text-[11.5px] text-[var(--text-muted)] mr-2">{idx + 1}.</span>
                      <span className="font-semibold text-[var(--text-primary)]">{t.team}</span>
                      <span className="ml-1.5 text-[11.5px] text-[var(--text-muted)]">({t.members}명)</span>
                    </td>
                    <td className="py-3 px-3 min-w-[130px]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[var(--accent)] w-6">
                          {t.prodImpactScore}
                        </span>
                        <ProgressBar pct={t.prodImpactScore} colorClass="bg-[#1e4b7a] dark:bg-[#5d95ce]" heightClass="h-1.5" />
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[var(--text-primary)]">{t.weeklyDeploys}회/주</td>
                    <td className="py-3 px-3">
                      <StatusBadge
                        label={`${t.changeFailurePct}%`}
                        tone={t.changeFailurePct <= 4 ? "success" : t.changeFailurePct <= 6 ? "warning" : "danger"}
                        dot={false}
                      />
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {t.codeSurvivalPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface-card xl:col-span-5 p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">팀별 투자 믹스</h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5 mb-3.5">
              신규 기능 생산 vs 버그 대응 · 기술부채 · 인프라 비중
            </p>
            <div className="flex flex-wrap gap-3 text-[11.5px] mb-4">
              {[
                { label: "신규 기능", color: "#1E4B7A" },
                { label: "버그 수정", color: "#D97706" },
                { label: "기술부채", color: "#157A4F" },
                { label: "인프라", color: "#6E747E" },
              ].map((l) => (
                <span key={l.label} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="size-2 rounded-[2px]" style={{ backgroundColor: l.color }} />
                  {l.label}
                </span>
              ))}
            </div>

            <div className="space-y-3.5">
              {TEAM_PRODUCTION_METRICS.map((t) => (
                <div key={t.team}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="font-medium text-[var(--text-primary)]">{t.team}</span>
                    <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                      기능 {t.mix.feat}% · 버그 {t.mix.fix}%
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)] gap-[1px]">
                    <div style={{ width: `${t.mix.feat}%`, backgroundColor: "#1E4B7A" }} title={`신규 기능 ${t.mix.feat}%`} />
                    <div style={{ width: `${t.mix.fix}%`, backgroundColor: "#D97706" }} title={`버그 수정 ${t.mix.fix}%`} />
                    <div style={{ width: `${t.mix.refactor}%`, backgroundColor: "#157A4F" }} title={`기술부채 ${t.mix.refactor}%`} />
                    <div style={{ width: `${t.mix.infra}%`, backgroundColor: "#6E747E" }} title={`인프라 ${t.mix.infra}%`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 3-Tab Intelligence Watchlist */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
              저활동 · 허수 활동 · 조직 리스크 레이더
            </h3>
            <p className="text-[12px] text-[var(--text-muted)]">
              생산성 저하 신호, 숫자 부풀리기 패턴, 1인 지식 독점 및 번아웃 위험 탐지
            </p>
          </div>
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
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[var(--bg-subtle)]/35 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AvatarDot name={p.name} color="#C81E32" size="sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">{p.name}</span>
                      <span className="text-[12px] text-[var(--text-muted)]">{p.department} · {p.role}</span>
                      <StatusBadge label={p.statusNote || "확인 필요"} tone="warning" dot={false} />
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
                      30일 배포 <strong className="font-mono">{p.prodDeploys30d}회</strong> ·
                      머지 MR <strong className="font-mono">{p.mergedMRs30d}건</strong> ·
                      리뷰 참여 <strong className="font-mono">{p.reviewsGiven30d}건</strong> (평균 응답 {p.avgReviewResponseHr}시간)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    className="rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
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
                    className="rounded-[5px] bg-[#14161a] dark:bg-[#eceef2] px-3 py-1.5 text-[12px] font-medium text-white dark:text-[#14161a] hover:opacity-90 cursor-pointer"
                  >
                    1:1 체크인
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {watchTab === "gaming" && (
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-hairline)]">
            {gamingProfiles.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelected(p)}
                className="p-5 space-y-3 hover:bg-[var(--bg-subtle)]/35 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">{p.name}</div>
                    <div className="text-[11.5px] text-[var(--text-muted)]">{p.department}</div>
                  </div>
                  <AlertTriangle className="size-4 text-amber-600" />
                </div>

                <div className="space-y-2.5 text-[12px]">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--text-secondary)]">5줄 미만 미세 커밋 비중</span>
                      <span className="font-mono font-semibold text-amber-800 dark:text-amber-300">
                        {p.tinyCommitRatioPct}%
                      </span>
                    </div>
                    <ProgressBar pct={p.tinyCommitRatioPct} colorClass="bg-amber-600" heightClass="h-1.5" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--text-secondary)]">도장찍기 (1분 내 무코멘트 승인)</span>
                      <span className="font-mono font-semibold text-rose-700 dark:text-rose-400">
                        {p.rubberStampPct}%
                      </span>
                    </div>
                    <ProgressBar pct={p.rubberStampPct} colorClass="bg-[#c81e32]" heightClass="h-1.5" />
                  </div>
                </div>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  전사 기준: 미세 커밋 9% · 도장찍기 6%
                </p>
              </div>
            ))}
          </div>
        )}

        {watchTab === "bus-burnout" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-hairline)]">
            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="px-5 py-3 bg-[var(--bg-subtle)]/40 flex items-center gap-2 text-[12.5px] font-semibold text-[var(--text-primary)]">
                <ShieldAlert className="size-3.5 text-rose-700 dark:text-rose-400" />
                버스 팩터 · 1인 지식 독점 저장소
              </div>
              {BUS_FACTOR_RISKS.map((b) => (
                <div key={b.projectPath} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[13px] font-semibold text-[var(--text-primary)]">
                      {b.projectPath}
                    </span>
                    <StatusBadge
                      label={`단독 점유 ${b.ownershipPct}%`}
                      tone={b.riskLevel === "high" ? "danger" : "warning"}
                      dot={false}
                    />
                  </div>
                  <div className="mt-1 text-[12px] text-[var(--text-secondary)]">
                    핵심 담당: <strong>{b.ownerName}</strong> ({b.ownerDept}) · 활성 기여자 {b.activeContributors}명
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">{b.note}</p>
                </div>
              ))}
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              <div className="px-5 py-3 bg-[var(--bg-subtle)]/40 flex items-center gap-2 text-[12.5px] font-semibold text-[var(--text-primary)]">
                <Moon className="size-3.5 text-[var(--accent)]" />
                야간 · 주말 집중 기여 (번아웃 주의)
              </div>
              {burnoutProfiles.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className="px-5 py-3.5 hover:bg-[var(--bg-subtle)]/35 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div>
                      <span className="text-[13px] font-semibold text-[var(--text-primary)]">{p.name}</span>
                      <span className="ml-2 text-[12px] text-[var(--text-muted)]">{p.department}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-rose-700 dark:text-rose-400">
                      <Flame className="size-3" />
                      야간·주말 {p.afterHoursPct}%
                    </span>
                  </div>
                  <ProgressBar pct={p.afterHoursPct * 2.5} colorClass="bg-[#c81e32]" heightClass="h-1.5" />
                  <p className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">
                    <span className="font-mono">{p.primaryService}</span> · 30일 배포 {p.prodDeploys30d}회 (전사 야간 평균 11%)
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Individual Impact Drawer */}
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
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed border-b border-[var(--border-hairline)] pb-4">
              {QUADRANT_META[selected.quadrant].desc}
            </p>

            <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-[6px]">
              <div className="p-3.5">
                <div className="text-[11.5px] text-[var(--text-muted)]">프로덕션 임팩트</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[var(--accent)]">
                  {selected.productionImpactScore}점
                </div>
                <div className="text-[11.5px] text-[var(--text-muted)]">
                  30일 배포 {selected.prodDeploys30d}회 · 머지 {selected.mergedMRs30d}건
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11.5px] text-[var(--text-muted)]">리뷰 · 협업</div>
                <div className="mt-1 font-mono text-[22px] font-semibold text-[var(--text-primary)]">
                  {selected.reviewCollabScore}점
                </div>
                <div className="text-[11.5px] text-[var(--text-muted)]">
                  리뷰 {selected.reviewsGiven30d}건 · 평균 {selected.avgReviewResponseHr}시간
                </div>
              </div>
            </div>

            <div className="space-y-3.5 pt-1">
              <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">품질 · 활동 진정성 지표</h4>
              {[
                { label: "코드 생존율 (21일 무롤백)", val: `${selected.codeSurvivalPct}%`, pct: selected.codeSurvivalPct, color: "bg-emerald-700 dark:bg-emerald-400" },
                { label: "미세 커밋(<5줄) 비율", val: `${selected.tinyCommitRatioPct}%`, pct: selected.tinyCommitRatioPct, color: selected.tinyCommitRatioPct > 25 ? "bg-amber-600" : "bg-[#1e4b7a] dark:bg-[#5d95ce]" },
                { label: "도장찍기 리뷰 비율", val: `${selected.rubberStampPct}%`, pct: selected.rubberStampPct, color: selected.rubberStampPct > 20 ? "bg-[#c81e32]" : "bg-[#1e4b7a] dark:bg-[#5d95ce]" },
                { label: "야간 · 주말 활동 비중", val: `${selected.afterHoursPct}%`, pct: selected.afterHoursPct * 2.5, color: selected.afterHoursPct >= 20 ? "bg-[#c81e32]" : "bg-slate-500" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[12.5px] mb-1">
                    <span className="text-[var(--text-secondary)]">{m.label}</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{m.val}</span>
                  </div>
                  <ProgressBar pct={m.pct} colorClass={m.color} heightClass="h-1.5" />
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-4 flex items-center justify-between text-[13px]">
              <span className="text-[var(--text-secondary)]">최근 30일 순 코드 증감량</span>
              <span
                className={cn(
                  "font-mono font-semibold",
                  selected.netLinesDelta < 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-[var(--text-primary)]"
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
