import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import {
  INITIAL_ACCESS_REQUESTS,
  INITIAL_ACTIVITIES,
  INITIAL_AUDIT_EVENTS,
  INITIAL_CLEANUP_CANDIDATES,
  INITIAL_CLUSTER_RESOURCES,
  INITIAL_INCIDENTS,
  INITIAL_MRS,
  INITIAL_PIPELINES,
  INITIAL_PROJECTS,
  INITIAL_RUNNERS,
  INITIAL_UPGRADE_STEPS,
  INITIAL_USERS,
  INITIAL_VULNERABILITIES,
} from "../data/mockData"
import type {
  AccessRequest,
  ActivityItem,
  AuditEvent,
  ClusterResourceState,
  HubId,
  IncidentItem,
  IncidentStatus,
  MergeRequestItem,
  PageId,
  PipelineRun,
  ProjectItem,
  RunnerNode,
  RunnerStatus,
  StorageCleanupCandidate,
  ToastMessage,
  UpgradeStep,
  UserAccount,
  VulnerabilityItem,
} from "../types/dashboard"

interface DashContextValue {
  activePage: PageId
  activeHub: HubId
  activeSubTab: string
  setActivePage: (page: PageId) => void
  setSubTab: (tab: string) => void
  theme: "light" | "dark"
  toggleTheme: () => void
  liveMode: boolean
  toggleLiveMode: () => void
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void

  pipelines: PipelineRun[]
  runners: RunnerNode[]
  clusterResources: ClusterResourceState
  incidents: IncidentItem[]
  mrs: MergeRequestItem[]
  projects: ProjectItem[]
  users: UserAccount[]
  accessRequests: AccessRequest[]
  vulnerabilities: VulnerabilityItem[]
  auditEvents: AuditEvent[]
  cleanupCandidates: StorageCleanupCandidate[]
  upgradeSteps: UpgradeStep[]
  activities: ActivityItem[]
  toasts: ToastMessage[]

  pushToast: (toast: Omit<ToastMessage, "id">) => void
  dismissToast: (id: string) => void

  retryPipeline: (id: number) => void
  triggerNewPipeline: (projectPath?: string) => void
  setRunnerStatus: (id: string, status: RunnerStatus) => void
  restartRunner: (id: string) => void
  updateIncidentStatus: (id: string, status: IncidentStatus, note?: string) => void
  approveMR: (iid: number) => void
  nudgeMR: (iid: number) => void
  handleAccessRequest: (id: string, decision: "approve" | "reject") => void
  updateVulnerabilityStatus: (id: string, status: VulnerabilityItem["status"]) => void
  runStorageCleanup: (id: string) => void
  toggleUpgradeCheck: (version: string, checkId: string) => void
}

const DashContext = createContext<DashContextValue | null>(null)

function nowStamp(): string {
  const d = new Date()
  const hh = String(d.getHours()).padStart(2, "0")
  const mm = String(d.getMinutes()).padStart(2, "0")
  return `2026-11-30 ${hh}:${mm}`
}

const VALID_PAGES: PageId[] = [
  "overview",
  "infra",
  "cicd",
  "team",
  "governance",
  "pipelines",
  "runners",
  "incidents",
  "impact",
  "commits",
  "merge-requests",
  "projects",
  "users-access",
  "security-audit",
  "storage-upgrade",
]

function resolveHubAndTab(page: PageId): { hub: HubId; subTab: string } {
  switch (page) {
    case "overview":
      return { hub: "overview", subTab: "overview" }
    case "infra":
    case "incidents":
      return { hub: "infra", subTab: "incidents" }
    case "runners":
      return { hub: "infra", subTab: "runners" }
    case "storage-upgrade":
      return { hub: "infra", subTab: "storage" }
    case "cicd":
    case "pipelines":
      return { hub: "cicd", subTab: "pipelines" }
    case "merge-requests":
      return { hub: "cicd", subTab: "mrs" }
    case "projects":
      return { hub: "cicd", subTab: "projects" }
    case "team":
    case "impact":
      return { hub: "team", subTab: "impact" }
    case "commits":
      return { hub: "team", subTab: "commits" }
    case "governance":
    case "users-access":
      return { hub: "governance", subTab: "users-access" }
    case "security-audit":
      return { hub: "governance", subTab: "security-audit" }
    default:
      return { hub: "overview", subTab: "overview" }
  }
}

function getInitialPage(): PageId {
  if (typeof window === "undefined") return "overview"
  const hash = window.location.hash.replace(/^#\/?/, "") as PageId
  return VALID_PAGES.includes(hash) ? hash : "overview"
}

export function DashProvider({ children }: { children: React.ReactNode }) {
  const [activePage, setActivePageState] = useState<PageId>(getInitialPage)
  const initialResolved = resolveHubAndTab(activePage)
  const [activeHub, setActiveHub] = useState<HubId>(initialResolved.hub)
  const [activeSubTab, setActiveSubTab] = useState<string>(initialResolved.subTab)
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "dark"
    const saved = window.localStorage.getItem("dash1-theme-v2")
    return saved === "light" ? "light" : "dark"
  })
  const [liveMode, setLiveMode] = useState(true)
  const [commandOpen, setCommandOpen] = useState(false)

  const [pipelines, setPipelines] = useState<PipelineRun[]>(INITIAL_PIPELINES)
  const [runners, setRunners] = useState<RunnerNode[]>(INITIAL_RUNNERS)
  const [clusterResources, setClusterResources] = useState<ClusterResourceState>(INITIAL_CLUSTER_RESOURCES)
  const [incidents, setIncidents] = useState<IncidentItem[]>(INITIAL_INCIDENTS)
  const [mrs, setMrs] = useState<MergeRequestItem[]>(INITIAL_MRS)
  const [projects] = useState<ProjectItem[]>(INITIAL_PROJECTS)
  const [users] = useState<UserAccount[]>(INITIAL_USERS)
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>(INITIAL_ACCESS_REQUESTS)
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityItem[]>(INITIAL_VULNERABILITIES)
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(INITIAL_AUDIT_EVENTS)
  const [cleanupCandidates, setCleanupCandidates] = useState<StorageCleanupCandidate[]>(INITIAL_CLEANUP_CANDIDATES)
  const [upgradeSteps, setUpgradeSteps] = useState<UpgradeStep[]>(INITIAL_UPGRADE_STEPS)
  const [activities, setActivities] = useState<ActivityItem[]>(INITIAL_ACTIVITIES)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const setActivePage = useCallback((page: PageId) => {
    const resolved = resolveHubAndTab(page)
    setActivePageState(page)
    setActiveHub(resolved.hub)
    setActiveSubTab(resolved.subTab)
    if (typeof window !== "undefined") {
      window.location.hash = page === "overview" ? "" : `#/${page}`
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }, [])

  const setSubTab = useCallback((tab: string) => {
    setActiveSubTab(tab)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }, [])

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace(/^#\/?/, "") as PageId
      const target = VALID_PAGES.includes(h) ? h : "overview"
      const resolved = resolveHubAndTab(target)
      setActivePageState(target)
      setActiveHub(resolved.hub)
      setActiveSubTab(resolved.subTab)
    }
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (theme === "dark") root.classList.add("dark")
    else root.classList.remove("dark")
    window.localStorage.setItem("dash1-theme-v2", theme)
  }, [theme])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCommandOpen((prev) => !prev)
      } else if (e.key === "Escape") {
        setCommandOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  // Gentle realistic telemetry jitter when Live Mode is active
  useEffect(() => {
    if (!liveMode) return
    const timer = window.setInterval(() => {
      setRunners((prev) =>
        prev.map((r) => {
          if (r.status !== "online") return r
          const deltaCpu = Math.round((Math.random() - 0.5) * 6)
          const deltaMem = Math.round((Math.random() - 0.5) * 4)
          return {
            ...r,
            cpuPct: Math.min(96, Math.max(22, r.cpuPct + deltaCpu)),
            memPct: Math.min(94, Math.max(26, r.memPct + deltaMem)),
            lastContactSec: Math.max(1, (r.lastContactSec + 2) % 7),
          }
        })
      )
      setClusterResources((prev) => ({
        ...prev,
        cpuPct: Math.min(92, Math.max(38, prev.cpuPct + Math.round((Math.random() - 0.5) * 4))),
        memPct: Math.min(92, Math.max(48, prev.memPct + Math.round((Math.random() - 0.5) * 3))),
        nvmeIopsPct: Math.min(96, Math.max(42, prev.nvmeIopsPct + Math.round((Math.random() - 0.5) * 5))),
        pgPoolPct: Math.min(88, Math.max(34, prev.pgPoolPct + Math.round((Math.random() - 0.5) * 4))),
        networkMbps: Math.max(680, prev.networkMbps + Math.round((Math.random() - 0.5) * 140)),
        queueDepth: Math.max(0, Math.min(12, prev.queueDepth + Math.round((Math.random() - 0.48) * 2))),
        nodes: prev.nodes.map((n) => ({
          ...n,
          cpuPct: Math.min(96, Math.max(24, n.cpuPct + Math.round((Math.random() - 0.5) * 4))),
          memPct: Math.min(94, Math.max(32, n.memPct + Math.round((Math.random() - 0.5) * 3))),
        })),
      }))
    }, 4500)
    return () => window.clearInterval(timer)
  }, [liveMode])

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3800)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const appendAudit = useCallback(
    (category: AuditEvent["category"], action: string, target: string) => {
      const evt: AuditEvent = {
        id: `AUD-${Math.floor(8813 + Math.random() * 900)}`,
        timestamp: nowStamp(),
        actor: "김지원",
        actorRole: "Owner",
        category,
        action,
        target,
        ip: "10.24.10.08",
        result: "success",
      }
      setAuditEvents((prev) => [evt, ...prev])
    },
    []
  )

  const appendActivity = useCallback((item: Omit<ActivityItem, "id" | "minutesAgo">) => {
    setActivities((prev) => [{ ...item, id: `act-${Date.now()}`, minutesAgo: 0 }, ...prev.slice(0, 11)])
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"))
  }, [])

  const toggleLiveMode = useCallback(() => {
    setLiveMode((prev) => {
      const next = !prev
      pushToast({
        title: next ? "실시간 텔레메트리 활성화" : "실시간 텔레메트리 일시정지",
        description: next ? "러너 부하 및 클러스터 지표가 4.5초 주기로 갱신됩니다." : "현재 스냅샷 상태가 고정되었습니다.",
      })
      return next
    })
  }, [pushToast])

  const retryPipeline = useCallback(
    (id: number) => {
      const target = pipelines.find((p) => p.id === id)
      if (!target) return
      setPipelines((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status: "running",
                startedMinutesAgo: 0,
                stages: p.stages.map((s) =>
                  s.status === "failed" || s.status === "skipped"
                    ? {
                        ...s,
                        status: s.status === "failed" ? "running" : "pending",
                        jobs: s.jobs.map((j) => ({
                          ...j,
                          status: j.status === "failed" ? "running" : j.status === "skipped" ? "pending" : j.status,
                        })),
                      }
                    : s
                ),
                logSnippet: [...p.logSnippet, `[${nowStamp().slice(11)}] Retrying failed job on ${p.runnerTag} ...`],
              }
            : p
        )
      )
      pushToast({
        title: `파이프라인 #${id} 재실행 시작`,
        description: `${target.projectPath} 실패 잡을 다시 실행하고 있습니다.`,
        tone: "default",
      })
      appendAudit("pipeline", "실패 파이프라인 재실행", `#${id} (${target.projectPath})`)

      window.setTimeout(() => {
        setPipelines((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  status: "success",
                  stages: p.stages.map((s) => ({
                    ...s,
                    status: "success",
                    durationSec: s.durationSec || 52,
                    jobs: s.jobs.map((j) => ({ ...j, status: "success", durationSec: j.durationSec || 41 })),
                  })),
                  logSnippet: [
                    ...p.logSnippet,
                    `[${nowStamp().slice(11)}] Integration test passed (retry #1). All stages succeeded.`,
                  ],
                }
              : p
          )
        )
        pushToast({
          title: `파이프라인 #${id} 성공 완료`,
          description: `${target.projectPath} 배포 파이프라인이 정상 통과했습니다.`,
          tone: "success",
        })
        appendActivity({
          type: "deploy",
          actor: "김지원",
          title: `파이프라인 #${id} 재실행 성공`,
          target: target.projectPath,
          status: "good",
        })
      }, 2400)
    },
    [pipelines, pushToast, appendAudit, appendActivity]
  )

  const triggerNewPipeline = useCallback(
    (projectPath = "platform/gateway-api") => {
      const nextId = Math.max(...pipelines.map((p) => p.id)) + 1
      const newRun: PipelineRun = {
        id: nextId,
        ref: "main",
        sha: Math.random().toString(16).slice(2, 9),
        projectPath,
        projectGroup: projectPath.split("/")[0] || "platform",
        title: "manual: 운영 콘솔 수동 검증 파이프라인 트리거",
        author: "김지원",
        authorDept: "플랫폼팀",
        status: "running",
        durationSec: 18,
        startedMinutesAgo: 0,
        trigger: "manual",
        runnerTag: "k8s-prod-apne2",
        stages: [
          { name: "build", label: "빌드", status: "running", durationSec: 18, jobs: [{ name: "build:app", status: "running", durationSec: 18 }] },
          { name: "test", label: "테스트", status: "pending", durationSec: 0, jobs: [{ name: "test:suite", status: "pending", durationSec: 0 }] },
          { name: "security", label: "보안 스캔", status: "pending", durationSec: 0, jobs: [{ name: "trivy-scan", status: "pending", durationSec: 0 }] },
          { name: "deploy", label: "배포", status: "pending", durationSec: 0, jobs: [{ name: "helm:sync", status: "pending", durationSec: 0 }] },
        ],
        logSnippet: [`[${nowStamp().slice(11)}] Triggered manual pipeline #${nextId} for ${projectPath}`],
      }
      setPipelines((prev) => [newRun, ...prev])
      pushToast({
        title: `새 파이프라인 #${nextId} 실행됨`,
        description: `${projectPath} (main) 빌드가 k8s-prod-apne2 러너에 할당되었습니다.`,
        tone: "success",
      })
      appendAudit("pipeline", "수동 파이프라인 트리거", `#${nextId} (${projectPath})`)
      appendActivity({
        type: "deploy",
        actor: "김지원",
        title: `수동 파이프라인 #${nextId} 트리거`,
        target: projectPath,
        status: "info",
      })
    },
    [pipelines, pushToast, appendAudit, appendActivity]
  )

  const setRunnerStatus = useCallback(
    (id: string, status: RunnerStatus) => {
      const target = runners.find((r) => r.id === id)
      if (!target) return
      setRunners((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                activeJobs: status === "paused" || status === "offline" ? 0 : Math.max(4, Math.round(r.maxJobs * 0.5)),
                cpuPct: status === "online" ? 56 : status === "draining" ? 32 : 6,
                memPct: status === "online" ? 51 : 22,
              }
            : r
        )
      )
      const labelMap: Record<RunnerStatus, string> = {
        online: "가동 재개",
        paused: "일시중지",
        draining: "드레인 전환",
        offline: "오프라인",
      }
      pushToast({
        title: `${target.name} ${labelMap[status]}`,
        description: `러너 상태가 '${labelMap[status]}'로 변경되었습니다.`,
        tone: status === "online" ? "success" : "warning",
      })
      appendAudit("runner", `러너 상태 변경 (${labelMap[status]})`, target.name)
    },
    [runners, pushToast, appendAudit]
  )

  const restartRunner = useCallback(
    (id: string) => {
      const target = runners.find((r) => r.id === id)
      if (!target) return
      setRunners((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status: "online", cpuPct: 38, memPct: 42, activeJobs: Math.min(r.maxJobs, 5), lastContactSec: 1 }
            : r
        )
      )
      pushToast({
        title: `${target.name} 재시작 완료`,
        description: "헬스체크 통과 및 신규 잡 수신 준비 완료.",
        tone: "success",
      })
      appendAudit("runner", "러너 프로세스 재시작", target.name)
    },
    [runners, pushToast, appendAudit]
  )

  const updateIncidentStatus = useCallback(
    (id: string, status: IncidentStatus, note?: string) => {
      const target = incidents.find((i) => i.id === id)
      if (!target) return
      const statusLabel: Record<IncidentStatus, string> = {
        investigating: "조사 중",
        mitigated: "완화됨",
        resolved: "해결 완료",
      }
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === id
            ? {
                ...inc,
                status,
                timeline: [
                  ...inc.timeline,
                  {
                    time: nowStamp().slice(11),
                    actor: "김지원",
                    message: note || `인시던트 상태를 '${statusLabel[status]}'로 전환했습니다.`,
                  },
                ],
              }
            : inc
        )
      )
      if (id === "INC-2026-114" && (status === "mitigated" || status === "resolved")) {
        setClusterResources((prev) => ({
          ...prev,
          nvmeIopsPct: status === "resolved" ? 48 : 66,
          nodes: prev.nodes.map((n) =>
            n.name === "gitaly-02"
              ? {
                  ...n,
                  status: status === "resolved" ? "healthy" : "degraded",
                  cpuPct: status === "resolved" ? 54 : 71,
                  memPct: status === "resolved" ? 63 : 74,
                }
              : n
          ),
        }))
      }
      pushToast({
        title: `${id} → ${statusLabel[status]}`,
        description: target.title,
        tone: status === "resolved" ? "success" : "warning",
      })
      appendAudit("system", `인시던트 상태 전환 (${statusLabel[status]})`, id)
      appendActivity({
        type: "incident",
        actor: "김지원",
        title: `${id} 상태 '${statusLabel[status]}' 전환`,
        target: target.service,
        status: status === "resolved" ? "good" : "warning",
      })
    },
    [incidents, pushToast, appendAudit, appendActivity]
  )

  const approveMR = useCallback(
    (iid: number) => {
      const target = mrs.find((m) => m.iid === iid)
      if (!target) return
      setMrs((prev) =>
        prev.map((m) => {
          if (m.iid !== iid) return m
          const nextApprovals = Math.min(m.requiredApprovals, m.approvals + 1)
          return {
            ...m,
            approvals: nextApprovals,
            status: nextApprovals >= m.requiredApprovals ? "approved" : m.status,
          }
        })
      )
      pushToast({
        title: `MR !${iid} 코드 리뷰 승인`,
        description: `${target.projectPath} — 승인 요건이 반영되었습니다.`,
        tone: "success",
      })
      appendActivity({
        type: "mr",
        actor: "김지원",
        title: `MR !${iid} 리뷰 승인`,
        target: target.projectPath,
        status: "good",
      })
    },
    [mrs, pushToast, appendActivity]
  )

  const nudgeMR = useCallback(
    (iid: number) => {
      const target = mrs.find((m) => m.iid === iid)
      if (!target) return
      pushToast({
        title: `${target.reviewer}님에게 리뷰 리마인드 발송`,
        description: `Slack DM으로 MR !${iid} 리뷰 요청 알림을 보냈습니다.`,
      })
    },
    [mrs, pushToast]
  )

  const handleAccessRequest = useCallback(
    (id: string, decision: "approve" | "reject") => {
      const target = accessRequests.find((r) => r.id === id)
      if (!target) return
      setAccessRequests((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r
          if (decision === "reject") return { ...r, status: "rejected" }
          const nextCount = r.approvalsCount + 1
          const done = !r.requiresTwoPerson || nextCount >= 2
          return { ...r, approvalsCount: nextCount, status: done ? "approved" : "pending" }
        })
      )
      const label = decision === "approve" ? "승인" : "거절"
      pushToast({
        title: `권한 요청 ${id} ${label} 처리`,
        description: `${target.requester} → ${target.targetGroup} (${target.requestedRole})`,
        tone: decision === "approve" ? "success" : "warning",
      })
      appendAudit("permission", `접근 권한 요청 ${label}`, `${id} · ${target.requester} (${target.targetGroup})`)
      appendActivity({
        type: "access",
        actor: "김지원",
        title: `접근 요청 ${id} ${label}`,
        target: `${target.requester} · ${target.targetGroup}`,
        status: decision === "approve" ? "good" : "warning",
      })
    },
    [accessRequests, pushToast, appendAudit, appendActivity]
  )

  const updateVulnerabilityStatus = useCallback(
    (id: string, status: VulnerabilityItem["status"]) => {
      const target = vulnerabilities.find((v) => v.id === id)
      if (!target) return
      setVulnerabilities((prev) => prev.map((v) => (v.id === id ? { ...v, status } : v)))
      pushToast({
        title: `${target.cve} 상태 변경`,
        description: status === "resolved" ? "취약점이 해결 처리되었습니다." : "보안 검토 중으로 지정되었습니다.",
        tone: status === "resolved" ? "success" : "default",
      })
      appendAudit("security", `취약점 상태 변경 (${status})`, `${target.cve} · ${target.projectPath}`)
    },
    [vulnerabilities, pushToast, appendAudit]
  )

  const runStorageCleanup = useCallback(
    (id: string) => {
      const target = cleanupCandidates.find((c) => c.id === id)
      if (!target || target.cleaned) return
      setCleanupCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, cleaned: true } : c)))
      pushToast({
        title: `스토리지 ${(target.sizeMb / 1024).toFixed(1)} GB 정리 완료`,
        description: `${target.projectPath} (${target.category}) 만료 객체가 삭제되었습니다.`,
        tone: "success",
      })
      appendAudit("system", "스토리지 만료 객체 정리", `${target.projectPath} (${(target.sizeMb / 1024).toFixed(1)} GB)`)
    },
    [cleanupCandidates, pushToast, appendAudit]
  )

  const toggleUpgradeCheck = useCallback((version: string, checkId: string) => {
    setUpgradeSteps((prev) =>
      prev.map((step) =>
        step.version === version
          ? {
              ...step,
              checklist: step.checklist.map((item) =>
                item.id === checkId ? { ...item, done: !item.done } : item
              ),
            }
          : step
      )
    )
  }, [])

  const value = useMemo<DashContextValue>(
    () => ({
      activePage,
      activeHub,
      activeSubTab,
      setActivePage,
      setSubTab,
      theme,
      toggleTheme,
      liveMode,
      toggleLiveMode,
      commandOpen,
      setCommandOpen,
      pipelines,
      runners,
      clusterResources,
      incidents,
      mrs,
      projects,
      users,
      accessRequests,
      vulnerabilities,
      auditEvents,
      cleanupCandidates,
      upgradeSteps,
      activities,
      toasts,
      pushToast,
      dismissToast,
      retryPipeline,
      triggerNewPipeline,
      setRunnerStatus,
      restartRunner,
      updateIncidentStatus,
      approveMR,
      nudgeMR,
      handleAccessRequest,
      updateVulnerabilityStatus,
      runStorageCleanup,
      toggleUpgradeCheck,
    }),
    [
      activePage,
      activeHub,
      activeSubTab,
      setActivePage,
      setSubTab,
      theme,
      toggleTheme,
      liveMode,
      toggleLiveMode,
      commandOpen,
      setCommandOpen,
      pipelines,
      runners,
      clusterResources,
      incidents,
      mrs,
      projects,
      users,
      accessRequests,
      vulnerabilities,
      auditEvents,
      cleanupCandidates,
      upgradeSteps,
      activities,
      toasts,
      pushToast,
      dismissToast,
      retryPipeline,
      triggerNewPipeline,
      setRunnerStatus,
      restartRunner,
      updateIncidentStatus,
      approveMR,
      nudgeMR,
      handleAccessRequest,
      updateVulnerabilityStatus,
      runStorageCleanup,
      toggleUpgradeCheck,
    ]
  )

  return <DashContext.Provider value={value}>{children}</DashContext.Provider>
}

export function useDash() {
  const ctx = useContext(DashContext)
  if (!ctx) throw new Error("useDash must be used inside DashProvider")
  return ctx
}
