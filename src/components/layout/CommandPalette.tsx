import React, { useMemo, useState } from "react"
import { ArrowRight, Moon, Play, Search, Sun } from "lucide-react"
import { useDash } from "../../store/DashContext"
import { NAV_ITEMS } from "./Sidebar"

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
    const navMatches = NAV_ITEMS.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || n.subtitle.toLowerCase().includes(q) || n.id.includes(q)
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
      <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]" onClick={close} />
      <div className="animate-modal relative z-10 w-full max-w-[560px] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
          <Search className="size-4 text-[var(--text-muted)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="페이지, 프로젝트, 인시던트 검색 또는 빠른 작업..."
            className="w-full bg-transparent text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <kbd className="rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {/* Quick Actions */}
          {!query && (
            <div>
              <div className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">빠른 실행</div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    triggerNewPipeline("platform/gateway-api")
                    close()
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Play className="size-4 text-indigo-500" />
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
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    {theme === "light" ? <Moon className="size-4 text-indigo-500" /> : <Sun className="size-4 text-amber-500" />}
                    {theme === "light" ? "다크 모드로 전환" : "라이트 모드로 전환"}
                  </span>
                  <ArrowRight className="size-3.5 text-[var(--text-muted)]" />
                </button>
              </div>
            </div>
          )}

          {/* Pages */}
          {results.navMatches.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">메뉴 이동</div>
              <div className="space-y-0.5">
                {results.navMatches.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActivePage(item.id)
                        close()
                      }}
                      className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="size-4 text-[var(--text-muted)] shrink-0" />
                        <span className="text-[13.5px] font-medium text-[var(--text-primary)]">{item.label}</span>
                        <span className="text-[12px] text-[var(--text-muted)] truncate">{item.subtitle}</span>
                      </span>
                      <ArrowRight className="size-3.5 text-[var(--text-muted)] shrink-0" />
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Projects */}
          {results.projectMatches.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">프로젝트</div>
              {results.projectMatches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePage("projects")
                    close()
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <div>
                    <div className="font-mono text-[13px] font-semibold text-[var(--text-primary)]">{p.path}</div>
                    <div className="text-[12px] text-[var(--text-muted)]">{p.description}</div>
                  </div>
                  <span className="text-[11.5px] font-medium text-[var(--text-muted)]">{p.language}</span>
                </button>
              ))}
            </div>
          )}

          {/* Incidents */}
          {results.incidentMatches.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">인시던트</div>
              {results.incidentMatches.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => {
                    setActivePage("incidents")
                    close()
                  }}
                  className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <div className="truncate">
                    <span className="font-mono text-[12px] font-bold text-rose-500 mr-2">{inc.id}</span>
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
