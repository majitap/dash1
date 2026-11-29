import React, { useMemo, useState } from "react"
import {
  AlertTriangle,
  Award,
  Flame,
  Moon,
  Radar,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
  UserX,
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
  MetricCard,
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
    color: "#4F46E5",
    tone: "success",
    desc: "직접 프로덕션 배포를 주도하면서 팀 코드 리뷰 속도까지 끌어올리는 핵심 인력",
  },
  hero: {
    label: "언성 히어로",
    color: "#0EA5E9",
    tone: "info",
    desc: "커밋량보다 리뷰·아키텍처·보안 가드로 팀 생산성을 지탱하는 리드급 기여자",
  },
  solo: {
    label: "솔로 빌더",
    color: "#F59E0B",
    tone: "warning",
    desc: "개인 구현 속도는 빠르지만 타인 MR 리뷰·협업 참여 비중은 낮은 패턴",
  },
  quiet: {
    label: "저활동 · 확인 필요",
    color: "#E11D48",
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

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.07)"
  const axisColor = theme === "dark" ? "#7b8ca4" : "#64748b"

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-indigo-600 dark:text-indigo-400">
            <Radar className="size-4" />
            <span>GitLab 프로덕션 임팩트 · 협업 · 허수 활동 분석</span>
          </div>
          <h2 className="mt-1 text-[23px] sm:text-[25px] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
            생산성 · 기여 레이더 (Impact & Engagement)
          </h2>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
            단순 커밋 횟수가 아니라 프로덕션 배포 완주, 코드 생존율, 리뷰 기여도 및 허수 패턴을 입체적으로 분석합니다
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="프로덕션 기여 1위 팀"
          value={TEAM_PRODUCTION_METRICS[0].team}
          delta={`임팩트 ${TEAM_PRODUCTION_METRICS[0].prodImpactScore}점`}
          deltaPositive
          subtext={`주 ${TEAM_PRODUCTION_METRICS[0].weeklyDeploys}회 배포 · 실패율 ${TEAM_PRODUCTION_METRICS[0].changeFailurePct}%`}
          icon={<TrendingUp className="size-[18px]" />}
        />
        <MetricCard
          label="전사 평균 코드 생존율"
          value={`${avgSurvival.toFixed(1)}%`}
          delta="+2.4%p"
          deltaPositive
          subtext="배포 21일 후 무롤백 유지율"
          icon={<UserCheck className="size-[18px]" />}
        />
        <MetricCard
          label="핵심 에이스 · 언성 히어로"
          value={`${aceCount}명 / 3명`}
          delta="전사 상위 62%"
          deltaPositive
          subtext="생산 + 리뷰 동시 견인"
          icon={<Sparkles className="size-[18px]" />}
        />
        <MetricCard
          label="저활동 · 허수 활동 감지"
          value={`${quietProfiles.length}명`}
          delta={`버스팩터 위험 ${BUS_FACTOR_RISKS.filter((b) => b.riskLevel === "high").length}건`}
          deltaPositive={false}
          subtext="1:1 체크인 · 맥락 확인 권장"
          icon={<UserX className="size-[18px]" />}
        />
      </div>

      {/* Weekly Engineering Awards (Fun + High Signal) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {WEEKLY_AWARDS.map((aw) => (
          <div
            key={aw.badge}
            className="surface-card p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <StatusBadge label={aw.badge} tone={aw.tone} dot={false} />
              <Award className="size-4 text-amber-500 shrink-0" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[16px] font-extrabold text-[var(--text-primary)]">{aw.winner}</span>
                <span className="text-[12px] text-[var(--text-muted)]">{aw.dept}</span>
              </div>
              <div className="mt-1 font-mono text-[12.5px] font-bold text-indigo-600 dark:text-indigo-400">
                {aw.metric}
              </div>
              <p className="mt-1 text-[12px] text-[var(--text-secondary)] leading-snug">{aw.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Main Row: 4-Quadrant Activity Scatter Matrix (7) + Individual Ranked List (5) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">
                엔지니어 활동 4사분면 매트릭스 (생산 × 리뷰)
              </h3>
              <p className="text-[13px] text-[var(--text-muted)]">
                점을 클릭하면 개인별 코드 생존율·허수 커밋·도장찍기 리뷰 상세 드로어가 열립니다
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

          <div className="relative h-[320px] w-full">
            {/* Quadrant corner watermarks */}
            <div className="pointer-events-none absolute top-3 left-14 z-10 rounded-md bg-sky-500/10 px-2 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300">
              언성 히어로 (리뷰·가드 중심)
            </div>
            <div className="pointer-events-none absolute top-3 right-5 z-10 rounded-md bg-indigo-500/12 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
              핵심 에이스 (생산↑ · 협업↑)
            </div>
            <div className="pointer-events-none absolute bottom-10 left-14 z-10 rounded-md bg-rose-500/10 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
              저활동 · 확인 필요
            </div>
            <div className="pointer-events-none absolute bottom-10 right-5 z-10 rounded-md bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
              솔로 빌더 (개인 속도↑)
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 24, right: 18, bottom: 16, left: -8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis
                  type="number"
                  dataKey="productionImpactScore"
                  name="프로덕션 임팩트"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "프로덕션 임팩트 스코어 →",
                    position: "insideBottom",
                    offset: -8,
                    fill: axisColor,
                    fontSize: 11.5,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="reviewCollabScore"
                  name="리뷰 · 협업"
                  domain={[0, 100]}
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ZAxis type="number" dataKey="prodDeploys30d" range={[90, 320]} />
                <ReferenceLine x={55} stroke={gridStroke} strokeWidth={1.8} strokeDasharray="5 5" />
                <ReferenceLine y={55} stroke={gridStroke} strokeWidth={1.8} strokeDasharray="5 5" />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null
                    const p = payload[0].payload as EngineerImpactProfile
                    return (
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-xl text-[12.5px]">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-[var(--text-primary)]">{p.name}</span>
                          <span className="text-[11.5px] text-[var(--text-muted)]">{p.department}</span>
                        </div>
                        <div className="space-y-0.5 font-mono text-[12px] tabular-nums">
                          <div>프로덕션 임팩트: <strong>{p.productionImpactScore}점</strong> (배포 {p.prodDeploys30d}회)</div>
                          <div>리뷰·협업: <strong>{p.reviewCollabScore}점</strong> (리뷰 {p.reviewsGiven30d}건)</div>
                          <div>코드 생존율: <strong className="text-emerald-600 dark:text-emerald-400">{p.codeSurvivalPct}%</strong></div>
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
                      fillOpacity={0.88}
                      stroke="var(--bg-surface)"
                      strokeWidth={2}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Individual Impact Ranking List */}
        <section className="surface-card xl:col-span-5 p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">개인별 프로덕션 기여 요약</h3>
              <p className="text-[13px] text-[var(--text-muted)]">클릭하여 상세 활동 · 허수 지표 조회</p>
            </div>
            <span className="font-mono text-[12px] text-[var(--text-muted)]">
              {filteredProfiles.length}명
            </span>
          </div>

          <div className="flex-1 max-h-[340px] overflow-y-auto pr-1 space-y-2">
            {[...filteredProfiles]
              .sort((a, b) => b.productionImpactScore - a.productionImpactScore)
              .map((p) => {
                const qm = QUADRANT_META[p.quadrant]
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    className="w-full flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 hover:bg-[var(--bg-subtle)] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarDot name={p.name} color={p.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13.5px] font-bold text-[var(--text-primary)]">{p.name}</span>
                          <span className="text-[11.5px] text-[var(--text-muted)] truncate">{p.department}</span>
                        </div>
                        <div className="text-[11.5px] text-[var(--text-muted)] truncate">{p.statusNote}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <StatusBadge label={qm.label} tone={qm.tone} dot={false} />
                      <span className="font-mono text-[14px] font-extrabold text-[var(--text-primary)] w-8 text-right tabular-nums">
                        {p.productionImpactScore}
                      </span>
                    </div>
                  </button>
                )
              })}
          </div>
        </section>
      </div>

      {/* Team Production Contribution Ranking & Investment Mix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 overflow-hidden">
          <div className="p-5 border-b border-[var(--border-hairline)]">
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">팀별 프로덕션 기여도 & DORA 순위</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              어느 팀이 가장 빠르고 안정적으로 프로덕션 가치를 생산하는지 비교합니다
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 text-[12px] font-semibold text-[var(--text-muted)]">
                  <th className="py-3 pl-5 pr-3">팀 (인원)</th>
                  <th className="py-3 px-3">임팩트 점수</th>
                  <th className="py-3 px-3">주간 배포</th>
                  <th className="py-3 px-3">변경 실패율</th>
                  <th className="py-3 pl-3 pr-5 text-right">코드 생존율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px] tabular-nums">
                {TEAM_PRODUCTION_METRICS.map((t, idx) => (
                  <tr key={t.team} className="hover:bg-[var(--bg-subtle)]/40">
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-bold text-[var(--text-muted)]">#{idx + 1}</span>
                        <span className="font-bold text-[var(--text-primary)]">{t.team}</span>
                        <span className="text-[12px] text-[var(--text-muted)]">({t.members}명)</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 min-w-[130px]">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-extrabold text-indigo-600 dark:text-indigo-400 w-7">
                          {t.prodImpactScore}
                        </span>
                        <ProgressBar pct={t.prodImpactScore} colorClass="bg-indigo-500" heightClass="h-1.5" />
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono font-semibold text-[var(--text-primary)]">
                      {t.weeklyDeploys}회/주
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge
                        label={`${t.changeFailurePct}%`}
                        tone={t.changeFailurePct <= 4 ? "success" : t.changeFailurePct <= 6 ? "warning" : "danger"}
                        dot={false}
                      />
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {t.codeSurvivalPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Team Investment Balance (Feature vs Fix vs Refactor vs Infra) */}
        <section className="surface-card xl:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">팀별 투자 믹스 (Investment Balance)</h3>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-4">
              신규 기능 생산 vs 버그 대응 · 기술부채 · 인프라 투자 비중
            </p>
            <div className="flex flex-wrap gap-3 text-[12px] mb-5">
              {[
                { label: "신규 기능 (feat)", color: "#4F46E5" },
                { label: "버그 수정 (fix)", color: "#F59E0B" },
                { label: "기술부채 (refactor)", color: "#10B981" },
                { label: "인프라 (infra)", color: "#0EA5E9" },
              ].map((l) => (
                <span key={l.label} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: l.color }} />
                  {l.label}
                </span>
              ))}
            </div>

            <div className="space-y-4">
              {TEAM_PRODUCTION_METRICS.map((t) => (
                <div key={t.team}>
                  <div className="flex items-center justify-between text-[13px] mb-1.5">
                    <span className="font-bold text-[var(--text-primary)]">{t.team}</span>
                    <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                      기능 {t.mix.feat}% · 버그 {t.mix.fix}%
                    </span>
                  </div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] gap-[2px]">
                    <div style={{ width: `${t.mix.feat}%`, backgroundColor: "#4F46E5" }} title={`신규 기능 ${t.mix.feat}%`} />
                    <div style={{ width: `${t.mix.fix}%`, backgroundColor: "#F59E0B" }} title={`버그 수정 ${t.mix.fix}%`} />
                    <div style={{ width: `${t.mix.refactor}%`, backgroundColor: "#10B981" }} title={`기술부채 ${t.mix.refactor}%`} />
                    <div style={{ width: `${t.mix.infra}%`, backgroundColor: "#0EA5E9" }} title={`인프라 ${t.mix.infra}%`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 3-Tab Intelligence Watchlist: 저활동 / 허수 활동 / 버스 팩터 & 번아웃 */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-5 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">
              조직 리스크 · 저활동 · 허수 활동 레이더
            </h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              생산성 저하 신호, 숫자 부풀리기 패턴, 1인 지식 독점 및 번아웃 위험을 조기에 포착합니다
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
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 hover:bg-[var(--bg-subtle)]/40 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <AvatarDot name={p.name} color={p.avatarColor} size="md" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14.5px] font-bold text-[var(--text-primary)]">{p.name}</span>
                      <span className="text-[12.5px] text-[var(--text-muted)]">{p.department} · {p.role}</span>
                      <StatusBadge label={p.statusNote || "확인 필요"} tone="warning" />
                    </div>
                    <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                      최근 30일 프로덕션 배포 <strong className="font-mono">{p.prodDeploys30d}회</strong> ·
                      머지 MR <strong className="font-mono">{p.mergedMRs30d}건</strong> ·
                      리뷰 참여 <strong className="font-mono">{p.reviewsGiven30d}건</strong> (평균 응답 {p.avgReviewResponseHr}시간)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    상세 활동 보기
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      pushToast({
                        title: `${p.name}님 1:1 체크인 메모 등록`,
                        description: "팀장 대시보드 체크인 목록에 추가되었습니다.",
                      })
                    }
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-[12.5px] font-semibold text-white cursor-pointer"
                  >
                    1:1 체크인 등록
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {watchTab === "gaming" && (
          <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {gamingProfiles.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelected(p)}
                className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.04] p-4 space-y-3 cursor-pointer hover:border-amber-500/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <AvatarDot name={p.name} color={p.avatarColor} size="sm" />
                    <div>
                      <div className="text-[14px] font-bold text-[var(--text-primary)]">{p.name}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">{p.department}</div>
                    </div>
                  </div>
                  <AlertTriangle className="size-4 text-amber-500" />
                </div>

                <div className="space-y-2.5 text-[12.5px]">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--text-secondary)]">5줄 미만 미세 커밋 비중</span>
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                        {p.tinyCommitRatioPct}%
                      </span>
                    </div>
                    <ProgressBar pct={p.tinyCommitRatioPct} colorClass="bg-amber-500" heightClass="h-1.5" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-[var(--text-secondary)]">도장찍기(1분 내 무코멘트 승인)</span>
                      <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                        {p.rubberStampPct}%
                      </span>
                    </div>
                    <ProgressBar pct={p.rubberStampPct} colorClass="bg-rose-500" heightClass="h-1.5" />
                  </div>
                </div>
                <p className="text-[12px] text-[var(--text-muted)]">
                  전사 평균: 미세 커밋 9% · 도장찍기 6%
                </p>
              </div>
            ))}
          </div>
        )}

        {watchTab === "bus-burnout" && (
          <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Bus Factor */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--text-primary)]">
                <ShieldAlert className="size-4 text-rose-500" />
                버스 팩터 · 지식 독점 경보 (1인 의존 저장소)
              </div>
              {BUS_FACTOR_RISKS.map((b) => (
                <div
                  key={b.projectPath}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 p-4"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-[13.5px] font-bold text-[var(--text-primary)]">
                      {b.projectPath}
                    </span>
                    <StatusBadge
                      label={`단독 점유 ${b.ownershipPct}%`}
                      tone={b.riskLevel === "high" ? "danger" : "warning"}
                    />
                  </div>
                  <div className="text-[12.5px] text-[var(--text-secondary)]">
                    핵심 담당: <strong>{b.ownerName}</strong> ({b.ownerDept}) · 활성 기여자 {b.activeContributors}명
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--text-muted)]">{b.note}</p>
                </div>
              ))}
            </div>

            {/* Burnout / After-hours Radar */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--text-primary)]">
                <Moon className="size-4 text-indigo-500" />
                야간 · 주말 집중 기여 (번아웃 주의 레이더)
              </div>
              {burnoutProfiles.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelected(p)}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 p-4 cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <AvatarDot name={p.name} color={p.avatarColor} size="sm" />
                      <div>
                        <span className="text-[13.5px] font-bold text-[var(--text-primary)]">{p.name}</span>
                        <span className="ml-2 text-[12px] text-[var(--text-muted)]">{p.department}</span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 font-mono text-[12px] font-bold text-rose-600 dark:text-rose-300">
                      <Flame className="size-3" />
                      야간·주말 {p.afterHoursPct}%
                    </span>
                  </div>
                  <ProgressBar pct={p.afterHoursPct * 2.5} colorClass="bg-rose-500" heightClass="h-1.5" />
                  <p className="mt-2 text-[12px] text-[var(--text-muted)]">
                    주요 서비스: <span className="font-mono">{p.primaryService}</span> · 30일 배포 {p.prodDeploys30d}회 (전사 야간 평균 11%)
                  </p>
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
        subtitle={selected ? `${selected.department} · ${selected.role} · 주력: ${selected.primaryService}` : ""}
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
            <div className="rounded-2xl bg-[var(--bg-subtle)]/60 p-4 border border-[var(--border-hairline)] text-[13px] text-[var(--text-secondary)]">
              {QUADRANT_META[selected.quadrant].desc}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[var(--border-hairline)] p-3.5">
                <div className="text-[12px] text-[var(--text-muted)]">프로덕션 임팩트</div>
                <div className="mt-1 font-mono text-[22px] font-extrabold text-indigo-600 dark:text-indigo-400">
                  {selected.productionImpactScore}점
                </div>
                <div className="text-[11.5px] text-[var(--text-muted)]">
                  30일 배포 {selected.prodDeploys30d}회 · 머지 {selected.mergedMRs30d}건
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border-hairline)] p-3.5">
                <div className="text-[12px] text-[var(--text-muted)]">리뷰 · 협업 스코어</div>
                <div className="mt-1 font-mono text-[22px] font-extrabold text-sky-600 dark:text-sky-400">
                  {selected.reviewCollabScore}점
                </div>
                <div className="text-[11.5px] text-[var(--text-muted)]">
                  리뷰 {selected.reviewsGiven30d}건 · 평균 {selected.avgReviewResponseHr}시간 응답
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] p-4 space-y-3.5">
              <h4 className="text-[13.5px] font-bold text-[var(--text-primary)]">품질 · 진정성 세부 지표</h4>
              {[
                { label: "코드 생존율 (21일 무롤백)", val: `${selected.codeSurvivalPct}%`, pct: selected.codeSurvivalPct, color: "bg-emerald-500" },
                { label: "미세 커밋(<5줄) 비율", val: `${selected.tinyCommitRatioPct}%`, pct: selected.tinyCommitRatioPct, color: selected.tinyCommitRatioPct > 25 ? "bg-amber-500" : "bg-indigo-500" },
                { label: "도장찍기 리뷰 비율", val: `${selected.rubberStampPct}%`, pct: selected.rubberStampPct, color: selected.rubberStampPct > 20 ? "bg-rose-500" : "bg-indigo-500" },
                { label: "야간 · 주말 활동 비중", val: `${selected.afterHoursPct}%`, pct: selected.afterHoursPct * 2.5, color: selected.afterHoursPct >= 20 ? "bg-rose-500" : "bg-sky-500" },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between text-[12.5px] mb-1">
                    <span className="text-[var(--text-secondary)]">{m.label}</span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">{m.val}</span>
                  </div>
                  <ProgressBar pct={m.pct} colorClass={m.color} heightClass="h-1.5" />
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[var(--bg-subtle)]/50 px-4 py-3 flex items-center justify-between text-[13px]">
              <span className="text-[var(--text-secondary)]">최근 30일 순 코드 증감량</span>
              <span
                className={cn(
                  "font-mono font-bold",
                  selected.netLinesDelta < 0
                    ? "text-emerald-600 dark:text-emerald-400"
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
