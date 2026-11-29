import React, { useMemo, useState } from "react"
import {
  CheckCircle2,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react"
import { useDash } from "../store/DashContext"
import type { AuditEvent } from "../types/dashboard"
import {
  MetricCard,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

type TabKey = "security" | "audit"

const COMPLIANCE_CHECKS = [
  { label: "전사 SAML/OIDC SSO 강제 및 로컬 로그인 차단", pass: true, detail: "전체 12개 그룹 적용 완료" },
  { label: "Protected Branch Push-Rule · Secret Detection 게이트", pass: true, detail: "커밋 단계 시크릿 자동 차단 활성" },
  { label: "컨테이너 이미지 서명(Cosign) 및 Trivy Critical 차단", pass: true, detail: "운영 클러스터 Admission 연동" },
  { label: "신규 입사·외주 계정 7일 이내 2FA 등록", pass: false, detail: "미등록 계정 2명 알림 발송됨" },
]

export function SecurityAuditView() {
  const { vulnerabilities, auditEvents, updateVulnerabilityStatus } = useDash()
  const [tab, setTab] = useState<TabKey>("security")
  const [auditCat, setAuditCat] = useState<"all" | AuditEvent["category"]>("all")
  const [auditQuery, setAuditQuery] = useState("")

  const openCrit = vulnerabilities.filter((v) => v.severity === "critical" && v.status !== "resolved").length
  const openHigh = vulnerabilities.filter((v) => v.severity === "high" && v.status !== "resolved").length
  const deniedAudits = auditEvents.filter((e) => e.result === "denied").length

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase()
    return auditEvents.filter((e) => {
      if (auditCat !== "all" && e.category !== auditCat) return false
      if (!q) return true
      return (
        e.actor.toLowerCase().includes(q) ||
        e.action.toLowerCase().includes(q) ||
        e.target.toLowerCase().includes(q)
      )
    })
  }, [auditEvents, auditCat, auditQuery])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent={openCrit > 0}
          label="미해결 Critical 취약점"
          value={`${openCrit}건`}
          delta={openCrit > 0 ? "정책 게이트 차단 중" : "위험 0건"}
          deltaPositive={openCrit === 0}
          subtext={`High 미해결 ${openHigh}건`}
          icon={<ShieldAlert className="size-[18px]" />}
        />
        <MetricCard
          label="컴플라이언스 충족률"
          value="95.4%"
          delta="ISO 27001 / ISMS-P"
          deltaPositive
          subtext="4개 핵심 통제 중 3개 완전 충족"
          icon={<ShieldCheck className="size-[18px]" />}
        />
        <MetricCard
          label="실시간 감사 로그"
          value={`${auditEvents.length}건`}
          delta="불변 저장소 보존"
          deltaPositive
          subtext="콘솔 작업 즉시 기록"
          icon={<ScrollText className="size-[18px]" />}
        />
        <MetricCard
          label="차단된 비인가 시도"
          value={`${deniedAudits}건`}
          delta="자동 IP 차단 적용"
          deltaPositive={deniedAudits <= 1}
          subtext="최근 24시간 기준"
          icon={<CheckCircle2 className="size-[18px]" />}
        />
      </div>

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "security", label: "취약점 · 컴플라이언스", badge: openCrit + openHigh },
          { value: "audit", label: "감사 로그 스트림", badge: auditEvents.length },
        ]}
      />

      {tab === "security" ? (
        <div className="space-y-5">
          <section className="surface-card overflow-hidden">
            <div className="p-5 border-b border-[var(--border-hairline)]">
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">스캐너 탐지 취약점 목록</h3>
              <p className="text-[13px] text-[var(--text-muted)]">
                Dependency · Container · Secret · SAST · DAST 통합 리포트 — 상태를 즉시 업데이트할 수 있습니다
              </p>
            </div>
            <div className="divide-y divide-[var(--border-hairline)]">
              {vulnerabilities.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <StatusBadge
                        label={v.severity.toUpperCase()}
                        tone={
                          v.severity === "critical"
                            ? "danger"
                            : v.severity === "high"
                            ? "warning"
                            : "info"
                        }
                      />
                      <span className="font-mono text-[12px] font-bold text-[var(--text-primary)]">{v.cve}</span>
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {v.scanner}
                      </span>
                      <span className="font-mono text-[12px] text-indigo-600 dark:text-indigo-400">
                        {v.projectPath}
                      </span>
                    </div>
                    <div className="text-[14px] font-bold text-[var(--text-primary)]">{v.title}</div>
                    <div className="mt-1 font-mono text-[12px] text-[var(--text-muted)]">
                      대상: {v.packageName} · {v.detectedDaysAgo}일 전 탐지
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge
                      label={
                        v.status === "resolved" ? "해결됨" : v.status === "in-review" ? "검토 중" : "미조치"
                      }
                      tone={v.status === "resolved" ? "success" : v.status === "in-review" ? "info" : "neutral"}
                    />
                    {v.status !== "resolved" && (
                      <button
                        type="button"
                        onClick={() => updateVulnerabilityStatus(v.id, "resolved")}
                        className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                      >
                        해결 처리
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <h3 className="text-[16px] font-bold text-[var(--text-primary)] mb-4">보안 거버넌스 컴플라이언스 점검</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {COMPLIANCE_CHECKS.map((chk) => (
                <div
                  key={chk.label}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-4"
                >
                  <div>
                    <div className="text-[13.5px] font-bold text-[var(--text-primary)]">{chk.label}</div>
                    <div className="mt-1 text-[12.5px] text-[var(--text-muted)]">{chk.detail}</div>
                  </div>
                  <StatusBadge label={chk.pass ? "충족" : "주의"} tone={chk.pass ? "success" : "warning"} />
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-5 border-b border-[var(--border-hairline)]">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">실시간 감사 로그 (Audit Stream)</h3>
              <p className="text-[13px] text-[var(--text-muted)]">
                대시보드에서 실행한 권한 승인 · 러너 제어 · 취약점 조치 내역이 실시간으로 누적됩니다
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="size-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={auditQuery}
                  onChange={(e) => setAuditQuery(e.target.value)}
                  placeholder="행위자, 작업, 대상 검색..."
                  className="w-52 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 pl-8 pr-3 py-1.5 text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500"
                />
              </div>
              <SegmentedTabs
                value={auditCat}
                onChange={setAuditCat}
                options={[
                  { value: "all", label: "전체" },
                  { value: "permission", label: "권한" },
                  { value: "security", label: "보안" },
                  { value: "runner", label: "러너" },
                  { value: "pipeline", label: "파이프라인" },
                ]}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 text-[12px] font-semibold text-[var(--text-muted)]">
                  <th className="py-3 pl-5 pr-3">시각</th>
                  <th className="py-3 px-3">행위자</th>
                  <th className="py-3 px-3">작업 내용</th>
                  <th className="py-3 px-3">대상</th>
                  <th className="py-3 pl-3 pr-5 text-right">결과 / IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
                {filteredAudit.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[var(--bg-subtle)]/45">
                    <td className="py-3.5 pl-5 pr-3 font-mono text-[12.5px] text-[var(--text-muted)] whitespace-nowrap">
                      {ev.timestamp}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="font-bold text-[var(--text-primary)]">{ev.actor}</span>
                      <span className="ml-1.5 text-[11.5px] text-[var(--text-muted)]">({ev.actorRole})</span>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-[var(--text-primary)]">{ev.action}</td>
                    <td className="py-3.5 px-3 font-mono text-[12.5px] text-[var(--text-secondary)]">
                      {ev.target}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <span className="font-mono text-[11.5px] text-[var(--text-muted)]">{ev.ip}</span>
                        <StatusBadge
                          label={ev.result === "success" ? "성공" : "차단"}
                          tone={ev.result === "success" ? "success" : "danger"}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
