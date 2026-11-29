import React, { useMemo, useState } from "react"
import { ArrowRight, Moon, Play, Search, Sun } from "lucide-react"
import { useDash } from "../../store/DashContext"
import type { PageId } from "../../types/dashboard"

const QUICK_ROUTES: { id: PageId; label: string; group: string }[] = [
  { id: "overview", label: "현황 (실시간 요약)", group: "현황" },
  { id: "incidents", label: "인시던트 · 90일 SLA", group: "인프라 · 장애" },
  { id: "runners", label: "러너 클러스터 제어", group: "인프라 · 장애" },
  { id: "storage-upgrade", label: "스토리지 정리 · 버전 업그레이드", group: "인프라 · 장애" },
  { id: "pipelines", label: "파이프라인 · DAG 로그", group: "CI/CD · 코드" },
  { id: "merge-requests", label: "머지 리퀘스트 대기열", group: "CI/CD · 코드" },
  { id: "projects", label: "전사 프로젝트 카탈로그", group: "CI/CD · 코드" },
  { id: "impact", label: "생산성 · 기여 레이더 (4사분면)", group: "팀 · 생산성" },
  { id: "commits", label: "커밋 리더보드 · 시간대 패턴", group: "팀 · 생산성" },
  { id: "users-access", label: "사용자 · 2인 권한 결재", group: "보안 · 권한" },
  { id: "security-audit", label: "보안 취약점 · 감사 로그", group: "보안 · 권한" },
]

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    setActivePage,
    toggleTheme,
    theme,
    triggerNewPipeline,
    projects,
    incidents,
  } = useDash()
  const [query, setQuery] = useState("")

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const navMatches = QUICK_ROUTES.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || n.group.toLowerCase().includes(q) || n.id.includes(q)
    )
    const projectMatches = projects
      .filter((p) => q && (p.path.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)))
      .slice(0, 4)
    const incidentMatches = incidents
      .filter((i) => q && (i.id.toLowerCase().includes(q) || i.title.toLowerCase().includes(q)))
      .slice(0, 3)
    return { navMatches, projectMatches, incidentMatches }
  }, [query, projects, incidents])

  if (!commandOpen) return null

  const close = () => {
    setCommandOpen(false)
    setQuery("")
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0 bg-black/50" onClick={close} />
      <div className="animate-modal relative z-10 w-full max-w-[540px] overflow-hidden rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
          <Search className="size-4 text-[var(--text-muted)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="메뉴, 프로젝트, 인시던트 검색..."
            className="w-full bg-transparent text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="rounded-[4px] bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {!query && (
            <div>
              <div className="px-2.5 py-1 text-[12px] font-medium text-[var(--text-muted)]">빠른 실행</div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerNewPipeline("platform/gateway-api")
                    close()
                  }}
                  className="w-full flex items-center justify-between rounded-[5px] px-2.5 py-2 text-[13.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Play className="size-3.5 text-[var(--text-secondary)]" />
                    수동 파이프라인 트리거 (platform/gateway-api)
                  </span>
                  <ArrowRight className="size-3.5 text-[var(--text-muted)]" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toggleTheme()
                    close()
                  }}
                  className="w-full flex items-center justify-between rounded-[5px] px-2.5 py-2 text-[13.5px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    {theme === "light" ? <Moon className="size-3.5 text-[var(--text-secondary)]" /> : <Sun className="size-3.5 text-[#f59e0b]" />}
                    {theme === "light" ? "다크 모드로 전환" : "라이트 모드로 전환"}
                  </span>
                  <ArrowRight className="size-3.5 text-[var(--text-muted)]" />
                </button>
              </div>
            </div>
          )}

          {results.navMatches.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[12px] font-medium text-[var(--text-muted)]">화면 이동</div>
              <div className="space-y-0.5">
                {results.navMatches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActivePage(item.id)
                      close()
                    }}
                    className="w-full flex items-center justify-between rounded-[5px] px-2.5 py-2 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{item.label}</span>
                      <span className="text-[12px] text-[var(--text-muted)]">{item.group}</span>
                    </span>
                    <ArrowRight className="size-3.5 text-[var(--text-muted)] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.projectMatches.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[12px] font-medium text-[var(--text-muted)]">프로젝트</div>
              {results.projectMatches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePage("projects")
                    close()
                  }}
                  className="w-full flex items-center justify-between rounded-[5px] px-2.5 py-2 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <div>
                    <div className="font-mono text-[13px] font-medium text-[var(--text-primary)]">{p.path}</div>
                    <div className="text-[12px] text-[var(--text-muted)]">{p.description}</div>
                  </div>
                  <span className="text-[12px] text-[var(--text-muted)]">{p.language}</span>
                </button>
              ))}
            </div>
          )}

          {results.incidentMatches.length > 0 && (
            <div>
              <div className="px-2.5 py-1 text-[12px] font-medium text-[var(--text-muted)]">인시던트</div>
              {results.incidentMatches.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    setActivePage("incidents")
                    close()
                  }}
                  className="w-full flex items-center justify-between rounded-[5px] px-2.5 py-2 text-left hover:bg-[var(--bg-hover)] cursor-pointer"
                >
                  <div className="truncate">
                    <span className="font-mono text-[12.5px] font-semibold text-[#ef4444] mr-2">{inc.id}</span>
                    <span className="text-[13px] text-[var(--text-primary)]">{inc.title}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
