import React, { useMemo, useState } from "react"
import {
  CheckCircle2,
  Clock,
  PhoneCall,
  Send,
  ShieldCheck,
  Siren,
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
import { MTTR_MONTHLY, SERVICE_UPTIME } from "../data/mockData"
import { cn } from "../lib/format"
import { useDash } from "../store/DashContext"
import type { IncidentItem, IncidentSeverity, IncidentStatus } from "../types/dashboard"
import {
  AvatarDot,
  Drawer,
  MetricCard,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

const STATUS_LABEL: Record<IncidentStatus, { label: string; tone: "danger" | "warning" | "success" }> = {
  investigating: { label: "조사 중", tone: "danger" },
  mitigated: { label: "완화됨", tone: "warning" },
  resolved: { label: "해결 완료", tone: "success" },
}

export function IncidentsView() {
  const { incidents, updateIncidentStatus, theme } = useDash()
  const [sevFilter, setSevFilter] = useState<"all" | IncidentSeverity>("all")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [note, setNote] = useState("")

  const selected: IncidentItem | null = useMemo(
    () => incidents.find((i) => i.id === selectedId) ?? null,
    [incidents, selectedId]
  )

  const filtered = useMemo(
    () => (sevFilter === "all" ? incidents : incidents.filter((i) => i.severity === sevFilter)),
    [incidents, sevFilter]
  )

  const activeCount = incidents.filter((i) => i.status !== "resolved").length
  const avgUptime =
    SERVICE_UPTIME.reduce((a, s) => a + s.uptimePct, 0) / SERVICE_UPTIME.length

  const gridStroke = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)"
  const axisColor = theme === "dark" ? "#7b8ca4" : "#64748b"

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent={activeCount > 0}
          label="진행 중 인시던트"
          value={`${activeCount}건`}
          delta={activeCount === 0 ? "전체 정상" : "온콜 대응 중"}
          deltaPositive={activeCount === 0}
          subtext={`총 ${incidents.length}건 중 미해결`}
          icon={<Siren className="size-[18px]" />}
        />
        <MetricCard
          label="평균 복구 시간 (MTTR)"
          value="26분"
          delta="-50% (6개월)"
          deltaPositive
          subtext="목표 35분 이내 달성"
          icon={<Clock className="size-[18px]" />}
          sparkData={MTTR_MONTHLY.map((m) => m.mttrMin)}
          sparkColor="#10B981"
        />
        <MetricCard
          label="90일 코어 평균 가용성"
          value={`${avgUptime.toFixed(2)}%`}
          delta="SLA 99.90%"
          deltaPositive
          subtext="6개 핵심 서비스 평균"
          icon={<ShieldCheck className="size-[18px]" />}
        />
        <MetricCard
          label="현재 Primary 온콜"
          value="강태훈"
          delta="응답 < 5분"
          deltaPositive
          subtext="Secondary: 이준호 · SRE팀"
          icon={<PhoneCall className="size-[18px]" />}
        />
      </div>

      {/* 90-Day Service Availability + Monthly MTTR */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="surface-card xl:col-span-7 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">
                서비스별 90일 가용성 (SLA Status)
              </h3>
              <p className="text-[13px] text-[var(--text-muted)]">
                각 세그먼트는 최근 90일의 일별 서비스 상태를 나타냅니다
              </p>
            </div>
            <StatusBadge label="99.9% SLA 준수" tone="success" />
          </div>

          <div className="space-y-4">
            {SERVICE_UPTIME.map((svc) => (
              <div key={svc.name}>
                <div className="flex items-center justify-between text-[13px] mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--text-primary)]">{svc.name}</span>
                    <span className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                      {svc.tier}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[12.5px] tabular-nums">
                    <span className="text-[var(--text-muted)]">{svc.latencyMs}ms</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {svc.uptimePct.toFixed(2)}%
                    </span>
                  </div>
                </div>
                <div className="flex gap-[2px] h-5">
                  {svc.days90.map((st, idx) => (
                    <span
                      key={idx}
                      title={`${90 - idx}일 전: ${st === "ok" ? "정상" : st === "degraded" ? "부분 지연" : "장애"}`}
                      className={cn(
                        "flex-1 rounded-[2px] h-full transition-opacity hover:opacity-75",
                        st === "ok" && "bg-emerald-500/80 dark:bg-emerald-500/75",
                        st === "degraded" && "bg-amber-400",
                        st === "outage" && "bg-rose-500"
                      )}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-card xl:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">월별 MTTR 개선 추이</h3>
            <p className="text-[13px] text-[var(--text-muted)] mt-0.5 mb-4">
              자동 롤백 및 런북 정비로 평균 복구 시간 절반 단축
            </p>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={MTTR_MONTHLY} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mttrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} unit="분" />
                  <Tooltip
                    formatter={(v: number) => [`${v}분`, "평균 MTTR"]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid var(--border-hairline)",
                      background: "var(--bg-surface)",
                      fontSize: 12.5,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="mttrMin"
                    stroke="#10B981"
                    strokeWidth={2.4}
                    fill="url(#mttrGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 rounded-[6px] bg-[var(--bg-subtle)]/60 p-3.5 border border-[var(--border-hairline)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AvatarDot name="강태훈" color="#14B8A6" />
              <div>
                <div className="text-[13px] font-bold text-[var(--text-primary)]">
                  SRE 온콜 로테이션 #48주차
                </div>
                <div className="text-[12px] text-[var(--text-muted)]">
                  Primary 강태훈 · Secondary 이준호
                </div>
              </div>
            </div>
            <StatusBadge label="대기 중" tone="success" />
          </div>
        </section>
      </div>

      {/* Incident List */}
      <section className="surface-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-[var(--border-hairline)]">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">인시던트 타임라인 및 대응 기록</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              항목을 클릭하여 타임라인을 확인하고 상태를 직접 전환할 수 있습니다
            </p>
          </div>
          <SegmentedTabs
            value={sevFilter}
            onChange={setSevFilter}
            options={[
              { value: "all", label: "전체" },
              { value: "S1", label: "S1 긴급" },
              { value: "S2", label: "S2 주요" },
              { value: "S3", label: "S3 일반" },
            ]}
          />
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          {filtered.map((inc) => {
            const st = STATUS_LABEL[inc.status]
            return (
              <div
                key={inc.id}
                onClick={() => setSelectedId(inc.id)}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 hover:bg-[var(--bg-subtle)]/45 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className={cn(
                        "rounded-md px-2 py-0.5 font-mono text-[11.5px] font-bold",
                        inc.severity === "S1" && "bg-rose-500 text-white",
                        inc.severity === "S2" && "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                        inc.severity === "S3" && "bg-slate-500/15 text-[var(--text-secondary)]"
                      )}
                    >
                      {inc.severity}
                    </span>
                    <span className="font-mono text-[12.5px] font-bold text-[var(--text-muted)]">
                      {inc.id}
                    </span>
                    <StatusBadge label={st.label} tone={st.tone} pulse={inc.status === "investigating"} />
                    <span className="text-[12px] text-[var(--text-muted)]">{inc.service}</span>
                  </div>
                  <h4 className="text-[14.5px] font-bold text-[var(--text-primary)]">{inc.title}</h4>
                  <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{inc.impact}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <div className="text-right text-[12px] text-[var(--text-muted)]">
                    <div className="font-semibold text-[var(--text-primary)]">{inc.owner}</div>
                    <div className="font-mono">{inc.startedAt}</div>
                  </div>
                  {inc.status !== "resolved" && (
                    <button
                      type="button"
                      onClick={() => updateIncidentStatus(inc.id, "resolved")}
                      className="inline-flex items-center gap-1.5 rounded-[5px] border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" />
                      해결 처리
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Incident Triage Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.id ?? ""}
        subtitle={selected ? `${selected.service} · ${selected.startedAt}` : ""}
        badge={
          selected && (
            <StatusBadge
              label={STATUS_LABEL[selected.status].label}
              tone={STATUS_LABEL[selected.status].tone}
              pulse={selected.status === "investigating"}
            />
          )
        }
        footer={
          selected && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {(["investigating", "mitigated", "resolved"] as IncidentStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateIncidentStatus(selected.id, st)}
                    className={cn(
                      "rounded-[5px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer",
                      selected.status === st
                        ? "bg-[#1e4b7a] text-white"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    )}
                  >
                    {STATUS_LABEL[st].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-[5px] border border-[var(--border-hairline)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                닫기
              </button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-6">
            <div>
              <h4 className="text-[15.5px] font-bold text-[var(--text-primary)]">{selected.title}</h4>
              <p className="mt-2 text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                {selected.summary}
              </p>
            </div>

            <div>
              <h5 className="text-[13.5px] font-bold text-[var(--text-primary)] mb-3">대응 타임라인</h5>
              <div className="relative pl-5 space-y-4 before:absolute before:left-[6px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[var(--border-hairline)]">
                {selected.timeline.map((entry, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-[20px] top-1.5 size-3 rounded-full bg-[#1e4b7a] dark:bg-[#5d95ce] ring-4 ring-[var(--bg-surface)]" />
                    <div className="flex items-center gap-2 text-[12px] text-[var(--text-muted)]">
                      <span className="font-mono font-bold text-[var(--text-primary)]">{entry.time}</span>
                      <span>·</span>
                      <span>{entry.actor}</span>
                    </div>
                    <p className="mt-0.5 text-[13.5px] text-[var(--text-secondary)]">{entry.message}</p>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!note.trim()) return
                updateIncidentStatus(selected.id, selected.status, note.trim())
                setNote("")
              }}
              className="flex items-center gap-2 pt-2"
            >
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="대응 현황 코멘트 기록..."
                className="flex-1 rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3.5 py-2 text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#14161a] dark:bg-[#eceef2] hover:opacity-90 px-3.5 py-2 text-[13px] font-semibold text-white dark:text-[#14161a] cursor-pointer"
              >
                <Send className="size-3.5" />
                기록
              </button>
            </form>
          </div>
        )}
      </Drawer>
    </div>
  )
}
