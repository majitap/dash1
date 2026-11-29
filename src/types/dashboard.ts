export type PageId =
  | "overview"
  | "infra"
  | "cicd"
  | "team"
  | "governance"
  // Legacy / deep-link aliases mapped cleanly inside DashContext
  | "pipelines"
  | "runners"
  | "incidents"
  | "impact"
  | "commits"
  | "merge-requests"
  | "projects"
  | "users-access"
  | "security-audit"
  | "storage-upgrade"

export type HubId = "overview" | "infra" | "cicd" | "team" | "governance"

export interface ClusterResourceState {
  cpuPct: number
  memPct: number
  diskPct: number
  nvmeIopsPct: number
  pgPoolPct: number
  redisMemPct: number
  networkMbps: number
  queueDepth: number
  nodes: {
    name: string
    role: string
    status: "healthy" | "degraded" | "critical"
    cpuPct: number
    memPct: number
    diskPct: number
  }[]
}

export type QuadrantType = "ace" | "hero" | "solo" | "quiet"

export interface EngineerImpactProfile {
  id: number
  name: string
  handle: string
  department: string
  role: string
  avatarColor: string
  quadrant: QuadrantType
  productionImpactScore: number // 0-100 (X axis)
  reviewCollabScore: number // 0-100 (Y axis)
  prodDeploys30d: number
  mergedMRs30d: number
  reviewsGiven30d: number
  avgReviewResponseHr: number
  codeSurvivalPct: number // % surviving 21d without revert/rework
  tinyCommitRatioPct: number // <5 lines trivial commit %
  rubberStampPct: number // <60s no-comment approval %
  afterHoursPct: number // 22:00+ or weekend %
  netLinesDelta: number // additions - deletions (negative = cleaner)
  statusNote?: string // e.g. "정상 활동" | "신규 온보딩" | "설계 집중" | "확인 필요"
  primaryService: string
}

export interface TeamProductionMetric {
  team: string
  members: number
  prodImpactScore: number
  weeklyDeploys: number
  changeFailurePct: number
  codeSurvivalPct: number
  avgLeadTimeHr: number
  mix: {
    feat: number
    fix: number
    refactor: number
    infra: number
  }
}

export interface BusFactorRisk {
  projectPath: string
  ownerName: string
  ownerDept: string
  ownershipPct: number
  activeContributors: number
  riskLevel: "high" | "medium"
  note: string
}

export type PipelineStatus = "success" | "failed" | "running" | "canceled"
export type StageStatus = "success" | "failed" | "running" | "skipped" | "pending"

export interface PipelineStage {
  name: string
  label: string
  status: StageStatus
  durationSec: number
  jobs: { name: string; status: StageStatus; durationSec: number }[]
}

export interface PipelineRun {
  id: number
  ref: string
  sha: string
  projectPath: string
  projectGroup: string
  title: string
  author: string
  authorDept: string
  status: PipelineStatus
  durationSec: number
  startedMinutesAgo: number
  trigger: "push" | "merge_request" | "schedule" | "manual"
  runnerTag: string
  stages: PipelineStage[]
  logSnippet: string[]
}

export interface DailyPipelineStat {
  date: string
  label: string
  success: number
  failed: number
  canceled: number
  p50Min: number
  p95Min: number
}

export type RunnerStatus = "online" | "paused" | "offline" | "draining"
export type ExecutorType = "kubernetes" | "docker+machine" | "shell" | "macos-vm"

export interface RunnerNode {
  id: string
  name: string
  region: string
  executor: ExecutorType
  status: RunnerStatus
  version: string
  versionCurrent: boolean
  activeJobs: number
  maxJobs: number
  cpuPct: number
  memPct: number
  jobs7d: number[]
  tags: string[]
  lastContactSec: number
  avgQueueSec: number
}

export type IncidentSeverity = "S1" | "S2" | "S3"
export type IncidentStatus = "investigating" | "mitigated" | "resolved"

export interface IncidentTimelineEntry {
  time: string
  actor: string
  message: string
}

export interface IncidentItem {
  id: string
  title: string
  severity: IncidentSeverity
  status: IncidentStatus
  service: string
  owner: string
  startedAt: string
  durationMin: number
  impact: string
  summary: string
  timeline: IncidentTimelineEntry[]
}

export interface ServiceUptimeItem {
  name: string
  tier: string
  uptimePct: number
  latencyMs: number
  days90: Array<"ok" | "degraded" | "outage">
}

export interface ContributorStat {
  id: number
  name: string
  handle: string
  department: string
  role: string
  avatarColor: string
  commitsWeek: number
  commits4w: number
  commits12w: number
  streakDays: number
  reviewsWeek: number
  linesAdded: number
  linesRemoved: number
  primaryProject: string
}

export interface CommitEntry {
  sha: string
  message: string
  projectPath: string
  author: string
  authorDept: string
  branch: string
  minutesAgo: number
  additions: number
  deletions: number
  verified: boolean
}

export type MRStatus = "open" | "approved" | "merged" | "draft"

export interface MergeRequestItem {
  iid: number
  title: string
  projectPath: string
  author: string
  reviewer: string
  status: MRStatus
  pipeline: PipelineStatus
  additions: number
  deletions: number
  comments: number
  ageHours: number
  approvals: number
  requiredApprovals: number
  labels: string[]
  sourceBranch: string
  targetBranch: string
  summary: string
}

export type Visibility = "private" | "internal" | "public"

export interface ProjectItem {
  id: number
  name: string
  group: string
  path: string
  description: string
  language: string
  visibility: Visibility
  stars: number
  openMRs: number
  openIssues: number
  pipelineSuccess30d: number
  avgPipelineMin: number
  commits30d: number
  weeklyCommits: number[]
  storageMb: {
    repository: number
    artifacts: number
    registry: number
    packages: number
    lfs: number
  }
  vulns: { critical: number; high: number; medium: number; low: number }
  maintainers: string[]
  lastActivityMinAgo: number
  archived?: boolean
}

export type UserAccountStatus = "active" | "new" | "leaving" | "blocked" | "pending"

export interface UserAccount {
  id: number
  name: string
  handle: string
  email: string
  department: string
  role: "Owner" | "Maintainer" | "Developer" | "Reporter" | "Guest"
  status: UserAccountStatus
  twoFactor: boolean
  lastActiveDaysAgo: number
  joinedAt: string
  projectsCount: number
}

export interface AccessRequest {
  id: string
  requester: string
  department: string
  targetGroup: string
  currentRole: string
  requestedRole: "Maintainer" | "Owner" | "Developer"
  reason: string
  requiresTwoPerson: boolean
  approvalsCount: number
  status: "pending" | "approved" | "rejected"
  requestedAt: string
  expiresInDays?: number
}

export interface VulnerabilityItem {
  id: string
  cve: string
  title: string
  severity: "critical" | "high" | "medium" | "low"
  scanner: "SAST" | "Container" | "Dependency" | "Secret" | "DAST"
  projectPath: string
  packageName: string
  detectedDaysAgo: number
  status: "open" | "in-review" | "resolved"
}

export interface AuditEvent {
  id: string
  timestamp: string
  actor: string
  actorRole: string
  category: "auth" | "permission" | "runner" | "pipeline" | "security" | "system"
  action: string
  target: string
  ip: string
  result: "success" | "denied"
}

export interface StorageCleanupCandidate {
  id: string
  projectPath: string
  category: "CI 아티팩트" | "컨테이너 태그" | "오래된 패키지" | "미사용 LFS"
  sizeMb: number
  ageDays: number
  cleaned: boolean
}

export interface UpgradeStep {
  version: string
  kind: "required-stop" | "target"
  releaseDate: string
  notes: string
  highlights: string[]
  checklist: { id: string; label: string; done: boolean }[]
}

export interface ActivityItem {
  id: string
  type: "deploy" | "incident" | "security" | "access" | "mr"
  actor: string
  title: string
  target: string
  minutesAgo: number
  status: "good" | "warning" | "critical" | "info"
}

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone?: "default" | "success" | "warning" | "danger"
}
