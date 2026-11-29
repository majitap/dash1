import React, { useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  CircleArrowUp,
  HardDrive,
  Sparkles,
  Trash2,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { CLUSTER_INFO, STORAGE_MONTHLY_TREND } from "../data/mockData"
import { cn, fmtSizeMb } from "../lib/format"
import { useDash } from "../store/DashContext"
import {
  MetricCard,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

type TabKey = "storage" | "upgrade"

const BREAKING_CHANGES = [
  { version: "18.0", title: "구 러너 등록 토큰 완전 제거", impact: "구버전 러너 3대 인증 토큰 재등록 필요", status: "조치 필요" },
  { version: "18.0", title: "CI only/except 키워드 폐기", impact: "7개 저장소 rules: 문법 전환 진행 중", status: "진행 중" },
  { version: "18.2", title: "PostgreSQL 14 지원 종료", impact: "현재 PostgreSQL 16.4 운영 중", status: "충족됨" },
]

export function StorageUpgradeView() {
  const { cleanupCandidates, runStorageCleanup, upgradeSteps, toggleUpgradeCheck, theme } = useDash()
  const [tab, setTab] = useState<TabKey>("storage")

  const reclaimedMb = cleanupCandidates.filter((c) => c.cleaned).reduce((a, c) => a + c.sizeMb, 0)
  const reclaimableMb = cleanupCandidates.filter((c) => !c.cleaned).reduce((a, c) => a + c.sizeMb, 0)

  const baseUsedGb = 2503 - Math.round(reclaimedMb / 1024)
  const quotaGb = Math.round(CLUSTER_INFO.storageQuotaMb / 1024)
  const usedPct = Math.round((baseUsedGb / quotaGb) * 100)

  const segments = [
    { label: "컨테이너 레지스트리", gb: 938 - Math.round(reclaimedMb * 0.35 / 1024), color: "#4F46E5" },
    { label: "Git 저장소", gb: 684, color: "#0EA5E9" },
    { label: "CI 아티팩트", gb: 615 - Math.round(reclaimedMb * 0.45 / 1024), color: "#F59E0B" },
    { label: "패키지 · LFS", gb: 266 - Math.round(reclaimedMb * 0.2 / 1024), color: "#10B981" },
  ]

  const totalChecks = upgradeSteps.reduce((a, s) => a + s.checklist.length, 0)
  const doneChecks = upgradeSteps.reduce((a, s) => a + s.checklist.filter((c) => c.done).length, 0)
  const upgradePct = Math.round((doneChecks / totalChecks) * 100)

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
  const axisColor = theme === "dark" ? "#7b8ca4" : "#64748b"

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="총 스토리지 사용량"
          value={`${(baseUsedGb / 1024).toFixed(2)} TB`}
          delta={`할당량 ${usedPct}%`}
          deltaPositive={usedPct < 80}
          subtext={`총 ${(quotaGb / 1024).toFixed(1)} TB 중`}
          icon={<HardDrive className="size-[18px]" />}
        />
        <MetricCard
          label="즉시 회수 가능 용량"
          value={fmtSizeMb(reclaimableMb)}
          delta={reclaimedMb > 0 ? `${fmtSizeMb(reclaimedMb)} 확보됨` : "원클릭 정리"}
          deltaPositive
          subtext="만료 아티팩트 · 태그"
          icon={<Sparkles className="size-[18px]" />}
        />
        <MetricCard
          label="현재 → 목표 버전"
          value={`v${CLUSTER_INFO.currentVersion}`}
          delta={`목표 v${CLUSTER_INFO.targetVersion}`}
          deltaPositive
          subtext="무중단 롤링 업그레이드"
          icon={<CircleArrowUp className="size-[18px]" />}
        />
        <MetricCard
          label="업그레이드 준비율"
          value={`${upgradePct}%`}
          delta={`${doneChecks}/${totalChecks} 완료`}
          deltaPositive={upgradePct >= 50}
          subtext={CLUSTER_INFO.maintenanceWindow}
          icon={<CheckCircle2 className="size-[18px]" />}
        />
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "storage", label: "스토리지 · 정리", badge: cleanupCandidates.filter((c) => !c.cleaned).length },
          { value: "upgrade", label: "버전 업그레이드 플래너" },
        ]}
      />

      {tab === "storage" ? (
        <div className="space-y-5">
          {/* Segmented Volume Bar */}
          <section className="surface-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-[16px] font-bold text-[var(--text-primary)]">스토리지 유형별 볼륨 점유</h3>
                <p className="text-[13px] text-[var(--text-muted)]">
                  여유 공간 {fmtSizeMb((quotaGb - baseUsedGb) * 1024)} 남음 (업그레이드 권장 30% 이상 충족)
                </p>
              </div>
              <span className="font-mono text-[14px] font-bold text-[var(--text-primary)] tabular-nums">
                {baseUsedGb.toLocaleString("ko-KR")} GB / {quotaGb.toLocaleString("ko-KR")} GB
              </span>
            </div>

            <div className="flex h-4 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] gap-[2px]">
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  title={`${seg.label}: ${seg.gb} GB`}
                  style={{ width: `${(seg.gb / quotaGb) * 100}%`, backgroundColor: seg.color }}
                  className="h-full transition-all duration-500 first:rounded-l-full"
                />
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                    {seg.label}
                  </div>
                  <div className="mt-1 font-mono text-[15px] font-bold text-[var(--text-primary)] tabular-nums">
                    {seg.gb} GB
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Monthly Growth */}
            <section className="surface-card xl:col-span-6 p-5 sm:p-6">
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">월별 스토리지 증가 추이 (GB)</h3>
              <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-4">
                컨테이너 레지스트리와 CI 아티팩트가 전체 증가의 72%를 차지합니다
              </p>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={STORAGE_MONTHLY_TREND} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid var(--border-hairline)",
                        background: "var(--bg-surface)",
                        fontSize: 12.5,
                      }}
                    />
                    <Area type="monotone" dataKey="registryGb" name="레지스트리" stackId="1" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.25} />
                    <Area type="monotone" dataKey="repoGb" name="Git 저장소" stackId="1" stroke="#0EA5E9" fill="#0EA5E9" fillOpacity={0.25} />
                    <Area type="monotone" dataKey="artifactsGb" name="CI 아티팩트" stackId="1" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.25} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* One-Click Cleanup */}
            <section className="surface-card xl:col-span-6 overflow-hidden">
              <div className="p-5 border-b border-[var(--border-hairline)]">
                <h3 className="text-[16px] font-bold text-[var(--text-primary)]">만료 스토리지 정리 후보</h3>
                <p className="text-[13px] text-[var(--text-muted)]">
                  정리 실행 시 확보 용량이 상단 볼륨 바에 즉시 반영됩니다
                </p>
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {cleanupCandidates.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <div className="font-mono text-[13px] font-bold text-[var(--text-primary)] truncate">
                        {c.projectPath}
                      </div>
                      <div className="text-[12px] text-[var(--text-muted)]">
                        {c.category} · {c.ageDays}일 경과
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-[13px] font-bold text-[var(--text-primary)] tabular-nums">
                        {fmtSizeMb(c.sizeMb)}
                      </span>
                      {c.cleaned ? (
                        <StatusBadge label="정리 완료" tone="success" />
                      ) : (
                        <button
                          type="button"
                          onClick={() => runStorageCleanup(c.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 text-[12px] font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                          정리 실행
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Upgrade Path Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {upgradeSteps.map((step) => {
              const stepDone = step.checklist.filter((c) => c.done).length
              const allDone = stepDone === step.checklist.length
              return (
                <section key={step.version} className="surface-card p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-[18px] font-extrabold text-[var(--text-primary)]">
                        v{step.version}
                      </span>
                      <StatusBadge
                        label={allDone ? "준비 완료" : step.kind === "target" ? "목표 버전" : "필수 경유"}
                        tone={allDone ? "success" : step.kind === "target" ? "accent" : "warning"}
                      />
                    </div>
                    <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{step.notes}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {step.highlights.map((h) => (
                        <span
                          key={h}
                          className="rounded-lg bg-[var(--bg-subtle)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--text-secondary)]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
                    <div className="flex justify-between text-[12px] font-semibold text-[var(--text-muted)] mb-1">
                      <span>체크리스트</span>
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">
                        {stepDone}/{step.checklist.length}
                      </span>
                    </div>
                    {step.checklist.map((item) => (
                      <label
                        key={item.id}
                        className="flex items-start gap-2.5 rounded-xl p-2 hover:bg-[var(--bg-subtle)]/60 cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => toggleUpgradeCheck(step.version, item.id)}
                          className="mt-0.5 size-4 rounded border-slate-300 accent-indigo-600 cursor-pointer"
                        />
                        <span
                          className={cn(
                            "text-[13px] leading-snug",
                            item.done
                              ? "line-through text-[var(--text-muted)]"
                              : "text-[var(--text-primary)] font-medium"
                          )}
                        >
                          {item.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </section>
              )
            })}
          </div>

          {/* Breaking Changes */}
          <section className="surface-card p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="size-4 text-amber-500" />
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">호환성 변경 사항 (Breaking Changes)</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {BREAKING_CHANGES.map((b) => (
                <div
                  key={b.title}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-4"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[12px] font-bold text-indigo-600 dark:text-indigo-400">
                      GitLab {b.version}
                    </span>
                    <StatusBadge
                      label={b.status}
                      tone={b.status === "충족됨" ? "success" : b.status === "진행 중" ? "info" : "warning"}
                    />
                  </div>
                  <div className="text-[14px] font-bold text-[var(--text-primary)]">{b.title}</div>
                  <p className="mt-1 text-[12.5px] text-[var(--text-muted)]">{b.impact}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
