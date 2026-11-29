import React, { useMemo, useState } from "react"
import {
  Check,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
  X,
} from "lucide-react"
import { useDash } from "../store/DashContext"
import type { UserAccountStatus } from "../types/dashboard"
import {
  MetricCard,
  SegmentedTabs,
  StatusBadge,
} from "../components/ui/Primitives"

type TabKey = "approvals" | "users" | "matrix"

const ROLE_MATRIX = [
  { capability: "인스턴스 설정 · SSO · 감사 정책", owner: true, maintainer: false, developer: false, reporter: false },
  { capability: "그룹 멤버 추가 · 역할 변경", owner: true, maintainer: true, developer: false, reporter: false },
  { capability: "보호 브랜치(main) 푸시 및 머지 승인", owner: true, maintainer: true, developer: false, reporter: false },
  { capability: "CI/CD 시크릿 변수 및 보호 환경 배포", owner: true, maintainer: true, developer: false, reporter: false },
  { capability: "일반 브랜치 푸시 · MR 생성 · 파이프라인 실행", owner: true, maintainer: true, developer: true, reporter: false },
  { capability: "코드 읽기 · 이슈 생성 · 아티팩트 다운로드", owner: true, maintainer: true, developer: true, reporter: true },
]

export function UsersAccessView() {
  const { users, accessRequests, handleAccessRequest } = useDash()
  const [tab, setTab] = useState<TabKey>("approvals")
  const [userFilter, setUserFilter] = useState<"all" | UserAccountStatus>("all")

  const pendingReqs = accessRequests.filter((r) => r.status === "pending")
  const twoFaCount = users.filter((u) => u.twoFactor).length
  const twoFaRate = Math.round((twoFaCount / users.length) * 100)

  const filteredUsers = useMemo(
    () => (userFilter === "all" ? users : users.filter((u) => u.status === userFilter)),
    [users, userFilter]
  )

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          accent
          label="접근 권한 결재 대기"
          value={`${pendingReqs.length}건`}
          delta={pendingReqs.length > 0 ? "2인 승인 포함" : "처리 완료"}
          deltaPositive={pendingReqs.length === 0}
          subtext="고권한 부여 시 이중 결재"
          icon={<UserCog className="size-[18px]" />}
        />
        <MetricCard
          label="전체 활성 계정"
          value={`${users.filter((u) => u.status === "active" || u.status === "new").length}명`}
          delta="신규 2명 · 퇴사 예정 1명"
          deltaPositive
          subtext="SSO/SCIM 자동 동기화"
          icon={<Users className="size-[18px]" />}
        />
        <MetricCard
          label="2FA 보안 등록률"
          value={`${twoFaRate}%`}
          delta={`${twoFaCount}/${users.length}명`}
          deltaPositive={twoFaRate >= 85}
          subtext="신규·외주 계정 강제 적용"
          icon={<ShieldCheck className="size-[18px]" />}
        />
        <MetricCard
          label="인스턴스 Owner 수"
          value={`${users.filter((u) => u.role === "Owner").length}명`}
          delta="최소 권한 원칙 준수"
          deltaPositive
          subtext="분기별 정기 권한 검토"
          icon={<UserCheck className="size-[18px]" />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          options={[
            { value: "approvals", label: "접근 권한 결재", badge: pendingReqs.length },
            { value: "users", label: "조직 계정 · 2FA" },
            { value: "matrix", label: "역할별 권한 매트릭스" },
          ]}
        />
      </div>

      {tab === "approvals" && (
        <section className="surface-card overflow-hidden">
          <div className="p-5 border-b border-[var(--border-hairline)]">
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">권한 승격 및 임시 접근 결재함</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              Maintainer 이상 권한 요청은 2인 승인 완료 시 자동 부여되며 감사 로그에 기록됩니다
            </p>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {accessRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-mono text-[12px] font-bold text-indigo-600 dark:text-indigo-400">
                      {req.id}
                    </span>
                    <StatusBadge
                      label={
                        req.status === "pending"
                          ? "결재 대기"
                          : req.status === "approved"
                          ? "승인 완료"
                          : "반려됨"
                      }
                      tone={
                        req.status === "pending"
                          ? "warning"
                          : req.status === "approved"
                          ? "success"
                          : "danger"
                      }
                    />
                    {req.requiresTwoPerson && (
                      <StatusBadge
                        label={`2인 승인 (${req.approvalsCount}/2)`}
                        tone="accent"
                        dot={false}
                      />
                    )}
                    {req.expiresInDays && (
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--text-muted)]">
                        {req.expiresInDays}일 후 자동 만료
                      </span>
                    )}
                  </div>
                  <div className="text-[14.5px] font-bold text-[var(--text-primary)]">
                    {req.requester} ({req.department}) →{" "}
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">{req.targetGroup}</span>
                    <span className="ml-2 text-[13px] font-semibold text-[var(--text-secondary)]">
                      [{req.currentRole} → {req.requestedRole}]
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{req.reason}</p>
                </div>

                {req.status === "pending" ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAccessRequest(req.id, "approve")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-[13px] font-semibold text-white cursor-pointer"
                    >
                      <Check className="size-3.5" />
                      {req.requiresTwoPerson && req.approvalsCount === 0 ? "1차 승인" : "최종 승인"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAccessRequest(req.id, "reject")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3.5 py-2 text-[13px] font-semibold text-rose-700 dark:text-rose-300 cursor-pointer"
                    >
                      <X className="size-3.5" />
                      반려
                    </button>
                  </div>
                ) : (
                  <span className="text-[12.5px] text-[var(--text-muted)]">{req.requestedAt} 처리</span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "users" && (
        <section className="surface-card overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 border-b border-[var(--border-hairline)]">
            <div>
              <h3 className="text-[16px] font-bold text-[var(--text-primary)]">조직 계정 및 2FA 현황</h3>
              <p className="text-[13px] text-[var(--text-muted)]">입사자 · 퇴사 예정자 · 차단 계정 상태 관리</p>
            </div>
            <SegmentedTabs
              value={userFilter}
              onChange={setUserFilter}
              options={[
                { value: "all", label: "전체" },
                { value: "active", label: "활성" },
                { value: "new", label: "신규 입사" },
                { value: "leaving", label: "퇴사 예정" },
                { value: "blocked", label: "차단" },
              ]}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 text-[12px] font-semibold text-[var(--text-muted)]">
                  <th className="py-3 pl-5 pr-3">사용자</th>
                  <th className="py-3 px-3">부서 / 역할</th>
                  <th className="py-3 px-3">계정 상태</th>
                  <th className="py-3 px-3">2FA</th>
                  <th className="py-3 pl-3 pr-5 text-right">입사일</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-[var(--bg-subtle)]/45 transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="font-bold text-[var(--text-primary)]">
                        {u.name}{" "}
                        <span className="font-mono text-[12px] font-normal text-[var(--text-muted)]">
                          {u.handle}
                        </span>
                      </div>
                      <div className="text-[12px] text-[var(--text-muted)]">{u.email}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="text-[var(--text-primary)] font-medium">{u.department}</div>
                      <div className="font-mono text-[12px] text-indigo-600 dark:text-indigo-400">{u.role}</div>
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge
                        label={
                          u.status === "active"
                            ? "활성"
                            : u.status === "new"
                            ? "신규 입사"
                            : u.status === "leaving"
                            ? "퇴사 예정"
                            : u.status === "blocked"
                            ? "차단됨"
                            : "초대 대기"
                        }
                        tone={
                          u.status === "active"
                            ? "success"
                            : u.status === "new"
                            ? "info"
                            : u.status === "leaving"
                            ? "warning"
                            : "danger"
                        }
                      />
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge
                        label={u.twoFactor ? "활성화" : "미등록"}
                        tone={u.twoFactor ? "success" : "danger"}
                      />
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono text-[12.5px] text-[var(--text-muted)]">
                      {u.joinedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "matrix" && (
        <section className="surface-card overflow-hidden">
          <div className="p-5 border-b border-[var(--border-hairline)]">
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">GitLab 역할별 표준 권한 매트릭스</h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              사내 보안 거버넌스 정책 v2.4 기준 역할 경계 정의
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 text-[12px] font-semibold text-[var(--text-muted)]">
                  <th className="py-3 pl-5 pr-3">권한 항목</th>
                  <th className="py-3 px-4 text-center">Owner</th>
                  <th className="py-3 px-4 text-center">Maintainer</th>
                  <th className="py-3 px-4 text-center">Developer</th>
                  <th className="py-3 pl-4 pr-5 text-center">Reporter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
                {ROLE_MATRIX.map((row) => (
                  <tr key={row.capability}>
                    <td className="py-3.5 pl-5 pr-3 font-medium text-[var(--text-primary)]">
                      {row.capability}
                    </td>
                    {[row.owner, row.maintainer, row.developer, row.reporter].map((ok, i) => (
                      <td key={i} className="py-3.5 px-4 text-center">
                        {ok ? (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-[12px]">
                            ✓
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)]">–</span>
                        )}
                      </td>
                    ))}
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
