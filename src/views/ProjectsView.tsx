import React, { useMemo, useState } from "react"
import {
  FolderGit2,
  GitPullRequest,
  LayoutGrid,
  List,
  Lock,
  Search,
  ShieldAlert,
  Star,
} from "lucide-react"
import { cn, fmtRelativeTime, fmtSizeMb } from "../lib/format"
import { useDash } from "../store/DashContext"
import type { ProjectItem, Visibility } from "../types/dashboard"
import {
  Drawer,
  SegmentedTabs,
  Sparkline,
  StatusBadge,
} from "../components/ui/Primitives"

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178C6",
  Go: "#00ADD8",
  Kotlin: "#7F52FF",
  Java: "#EA580C",
  Python: "#3572A5",
  Swift: "#F05138",
  Rust: "#CE422B",
  HCL: "#5C4EE5",
  YAML: "#64748B",
}

const VIS_LABEL: Record<Visibility, string> = {
  private: "비공개",
  internal: "사내 공개",
  public: "전체 공개",
}

export function ProjectsView() {
  const { projects, triggerNewPipeline } = useDash()
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")
  const [visFilter, setVisFilter] = useState<"all" | Visibility>("all")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<ProjectItem | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return projects.filter((p) => {
      if (visFilter !== "all" && p.visibility !== visFilter) return false
      if (!q) return true
      return (
        p.path.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.language.toLowerCase().includes(q)
      )
    })
  }, [projects, visFilter, query])

  const langCounts = useMemo(() => {
    const map = new Map<string, number>()
    projects.forEach((p) => map.set(p.language, (map.get(p.language) || 0) + 1))
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [projects])

  const totalStorageOf = (p: ProjectItem) =>
    p.storageMb.repository +
    p.storageMb.artifacts +
    p.storageMb.registry +
    p.storageMb.packages +
    p.storageMb.lfs

  return (
    <div className="space-y-6">
      {/* Language Composition Strip */}
      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--text-primary)]">
              전사 저장소 언어 분포 ({projects.length}개 활성 프로젝트)
            </h3>
            <p className="text-[13px] text-[var(--text-muted)]">
              TypeScript · Go · Kotlin · Python 기반 마이크로서비스 아키텍처
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-[5px] bg-[var(--bg-subtle)] p-1 border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold cursor-pointer",
                viewMode === "grid"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                  : "text-[var(--text-muted)]"
              )}
            >
              <LayoutGrid className="size-3.5" />
              카드
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold cursor-pointer",
                viewMode === "table"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs"
                  : "text-[var(--text-muted)]"
              )}
            >
              <List className="size-3.5" />
              테이블
            </button>
          </div>
        </div>

        <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] gap-[2px]">
          {langCounts.map(([lang, count]) => (
            <div
              key={lang}
              title={`${lang}: ${count}개`}
              style={{
                width: `${(count / projects.length) * 100}%`,
                backgroundColor: LANG_COLORS[lang] || "#64748B",
              }}
              className="h-full first:rounded-l-full last:rounded-r-full"
            />
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px]">
          {langCounts.map(([lang, count]) => (
            <span key={lang} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: LANG_COLORS[lang] || "#64748B" }}
              />
              <span className="font-semibold text-[var(--text-primary)]">{lang}</span>
              <span className="text-[var(--text-muted)] font-mono">{count}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative max-w-sm w-full">
          <Search className="size-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="저장소 경로, 설명, 언어 검색..."
            className="w-full rounded-[5px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-4 py-2 text-[13.5px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
        <SegmentedTabs
          value={visFilter}
          onChange={setVisFilter}
          options={[
            { value: "all", label: "전체" },
            { value: "private", label: "비공개" },
            { value: "internal", label: "사내 공개" },
            { value: "public", label: "전체 공개" },
          ]}
        />
      </div>

      {/* Card Grid or Table */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              onClick={() => setSelected(p)}
              className="surface-card surface-card-interactive p-5 flex flex-col justify-between gap-4 cursor-pointer hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FolderGit2 className="size-4 text-[var(--accent)] shrink-0" />
                    <span className="font-mono text-[14px] font-bold text-[var(--text-primary)] truncate">
                      {p.path}
                    </span>
                  </div>
                  <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-muted)] shrink-0">
                    {VIS_LABEL[p.visibility]}
                  </span>
                </div>
                <p className="mt-2 text-[13px] text-[var(--text-secondary)] line-clamp-2">
                  {p.description}
                </p>
              </div>

              <div className="flex items-end justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-3 text-[12px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: LANG_COLORS[p.language] || "#64748B" }}
                      />
                      {p.language}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <GitPullRequest className="size-3" /> {p.openMRs}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Star className="size-3" /> {p.stars}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[12px]">
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      CI {p.pipelineSuccess30d}%
                    </span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="font-mono text-[var(--text-muted)]">{fmtSizeMb(totalStorageOf(p))}</span>
                  </div>
                </div>
                <Sparkline
                  data={p.weeklyCommits}
                  color={LANG_COLORS[p.language] || "#1E4B7A"}
                  width={76}
                  height={28}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 text-[12px] font-semibold text-[var(--text-muted)]">
                  <th className="py-3 pl-5 pr-3">저장소</th>
                  <th className="py-3 px-3">언어 / 공개</th>
                  <th className="py-3 px-3">CI 성공률</th>
                  <th className="py-3 px-3">오픈 MR</th>
                  <th className="py-3 px-3">스토리지</th>
                  <th className="py-3 pl-3 pr-5 text-right">최근 활동</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[13.5px]">
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSelected(p)}
                    className="hover:bg-[var(--bg-subtle)]/45 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="font-mono font-bold text-[var(--text-primary)]">{p.path}</div>
                      <div className="text-[12px] text-[var(--text-muted)]">{p.description}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: LANG_COLORS[p.language] || "#64748B" }}
                        />
                        {p.language}
                      </span>
                      <div className="text-[11.5px] text-[var(--text-muted)]">{VIS_LABEL[p.visibility]}</div>
                    </td>
                    <td className="py-3.5 px-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {p.pipelineSuccess30d}%
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[var(--text-primary)]">{p.openMRs}건</td>
                    <td className="py-3.5 px-3 font-mono text-[var(--text-secondary)]">
                      {fmtSizeMb(totalStorageOf(p))}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right text-[12.5px] text-[var(--text-muted)]">
                      {fmtRelativeTime(p.lastActivityMinAgo)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Project Deep-Dive Drawer */}
      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.path ?? ""}
        subtitle={selected?.description}
        badge={
          selected && (
            <StatusBadge
              label={VIS_LABEL[selected.visibility]}
              tone={selected.visibility === "private" ? "neutral" : "info"}
              dot={false}
            />
          )
        }
        footer={
          selected && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] text-[var(--text-muted)]">
                메인테이너: <strong className="text-[var(--text-primary)]">{selected.maintainers.join(", ")}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  triggerNewPipeline(selected.path)
                  setSelected(null)
                }}
                className="rounded-[5px] bg-[#14161a] dark:bg-[#eceef2] hover:opacity-90 px-4 py-2 text-[13px] font-semibold text-white dark:text-[#14161a] cursor-pointer"
              >
                파이프라인 실행
              </button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-[6px] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[12px] text-[var(--text-muted)]">30일 CI 성공률</div>
                <div className="mt-1 font-mono text-[18px] font-extrabold text-emerald-600 dark:text-emerald-400">
                  {selected.pipelineSuccess30d}%
                </div>
              </div>
              <div className="rounded-[6px] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[12px] text-[var(--text-muted)]">평균 빌드</div>
                <div className="mt-1 font-mono text-[18px] font-extrabold text-[var(--text-primary)]">
                  {selected.avgPipelineMin}분
                </div>
              </div>
              <div className="rounded-[6px] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[12px] text-[var(--text-muted)]">30일 커밋</div>
                <div className="mt-1 font-mono text-[18px] font-extrabold text-[var(--text-primary)]">
                  {selected.commits30d}
                </div>
              </div>
            </div>

            <div className="rounded-[6px] border border-[var(--border-hairline)] p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[13.5px] font-bold text-[var(--text-primary)]">스토리지 세부 점유</span>
                <span className="font-mono text-[13px] font-bold text-[var(--text-primary)]">
                  {fmtSizeMb(totalStorageOf(selected))}
                </span>
              </div>
              <div className="space-y-2 text-[13px]">
                {[
                  ["컨테이너 레지스트리", selected.storageMb.registry],
                  ["CI 아티팩트", selected.storageMb.artifacts],
                  ["Git LFS", selected.storageMb.lfs],
                  ["패키지 레지스트리", selected.storageMb.packages],
                  ["Git 저장소", selected.storageMb.repository],
                ].map(([label, mb]) => (
                  <div key={label as string} className="flex justify-between">
                    <span className="text-[var(--text-secondary)]">{label}</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {fmtSizeMb(mb as number)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[6px] border border-[var(--border-hairline)] p-4">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="size-4 text-rose-500" />
                <span className="text-[13.5px] font-bold text-[var(--text-primary)]">보안 취약점 요약</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center font-mono">
                <div className="rounded-[5px] bg-rose-500/10 p-2.5">
                  <div className="text-[11px] text-rose-600 dark:text-rose-300">Critical</div>
                  <div className="text-[17px] font-extrabold text-rose-600 dark:text-rose-300">
                    {selected.vulns.critical}
                  </div>
                </div>
                <div className="rounded-[5px] bg-amber-500/10 p-2.5">
                  <div className="text-[11px] text-amber-700 dark:text-amber-300">High</div>
                  <div className="text-[17px] font-extrabold text-amber-700 dark:text-amber-300">
                    {selected.vulns.high}
                  </div>
                </div>
                <div className="rounded-[5px] bg-sky-500/10 p-2.5">
                  <div className="text-[11px] text-sky-700 dark:text-sky-300">Medium</div>
                  <div className="text-[17px] font-extrabold text-sky-700 dark:text-sky-300">
                    {selected.vulns.medium}
                  </div>
                </div>
                <div className="rounded-[5px] bg-[var(--bg-subtle)] p-2.5">
                  <div className="text-[11px] text-[var(--text-muted)]">Low</div>
                  <div className="text-[17px] font-extrabold text-[var(--text-primary)]">
                    {selected.vulns.low}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[12.5px] text-[var(--text-muted)]">
              <Lock className="size-3.5" />
              <span>기본 브랜치 보호 · 2인 이상 코드 리뷰 승인 필수</span>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
