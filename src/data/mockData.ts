import type {
  AccessRequest,
  ActivityItem,
  AuditEvent,
  BusFactorRisk,
  ClusterResourceState,
  CommitEntry,
  ContributorStat,
  DailyPipelineStat,
  EngineerImpactProfile,
  IncidentItem,
  MergeRequestItem,
  PipelineRun,
  ProjectItem,
  RunnerNode,
  ServiceUptimeItem,
  StorageCleanupCandidate,
  TeamProductionMetric,
  UpgradeStep,
  UserAccount,
  VulnerabilityItem,
} from "../types/dashboard"

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const CLUSTER_INFO = {
  instanceName: "gitlab.corp.internal",
  edition: "GitLab Enterprise Edition",
  currentVersion: "17.8.7",
  targetVersion: "18.5.2",
  postgresVersion: "16.4",
  redisVersion: "7.2.5",
  gitalyNodes: 3,
  maintenanceWindow: "2026-12-06 02:00 ~ 05:30 KST",
  storageQuotaMb: 4 * 1024 * 1024, // 4 TB
}

// 90 days of deterministic pipeline telemetry
export const DAILY_PIPELINES: DailyPipelineStat[] = (() => {
  const rand = mulberry32(20261130)
  const arr: DailyPipelineStat[] = []
  const baseDate = new Date("2026-11-30T00:00:00Z")
  for (let i = 89; i >= 0; i--) {
    const d = new Date(baseDate)
    d.setUTCDate(baseDate.getUTCDate() - i)
    const day = d.getUTCDay()
    const isWeekend = day === 0 || day === 6
    const volume = isWeekend
      ? Math.round(45 + rand() * 38)
      : Math.round(215 + rand() * 95 + (89 - i) * 0.45)
    const failRatio = 0.032 + rand() * 0.048 + (i === 4 || i === 18 ? 0.045 : 0)
    const cancelRatio = 0.015 + rand() * 0.02
    const failed = Math.max(1, Math.round(volume * failRatio))
    const canceled = Math.max(0, Math.round(volume * cancelRatio))
    const success = Math.max(10, volume - failed - canceled)
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0")
    const dd = String(d.getUTCDate()).padStart(2, "0")
    arr.push({
      date: `${d.getUTCFullYear()}-${mm}-${dd}`,
      label: `${mm}/${dd}`,
      success,
      failed,
      canceled,
      p50Min: Number((4.8 + rand() * 2.1 + (isWeekend ? -0.6 : 0.4)).toFixed(1)),
      p95Min: Number((12.4 + rand() * 5.2 + (i === 4 ? 3.8 : 0)).toFixed(1)),
    })
  }
  return arr
})()

// 52 weeks x 7 days contribution heatmap (364 days)
export const YEAR_HEATMAP: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[] = (() => {
  const rand = mulberry32(88421)
  const out: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[] = []
  const end = new Date("2026-11-30T00:00:00Z")
  for (let i = 363; i >= 0; i--) {
    const d = new Date(end)
    d.setUTCDate(end.getUTCDate() - i)
    const dow = d.getUTCDay()
    const isWeekend = dow === 0 || dow === 6
    const wave = Math.sin(i / 18) * 18
    const raw = isWeekend
      ? Math.max(0, Math.round(rand() * 28 - 6))
      : Math.max(8, Math.round(74 + wave + rand() * 88))
    const level: 0 | 1 | 2 | 3 | 4 =
      raw === 0 ? 0 : raw < 45 ? 1 : raw < 95 ? 2 : raw < 145 ? 3 : 4
    out.push({
      date: d.toISOString().slice(0, 10),
      count: raw,
      level,
    })
  }
  return out
})()

// 7 days x 24 hours commit heatmap
export const HOURLY_HEATMAP: number[][] = (() => {
  const rand = mulberry32(31415)
  const days = ["월", "화", "수", "목", "금", "토", "일"]
  return days.map((_, di) => {
    const weekend = di >= 5
    return Array.from({ length: 24 }, (_, h) => {
      if (weekend) {
        if (h >= 11 && h <= 22) return Math.round(rand() * 14)
        return Math.round(rand() * 3)
      }
      if (h >= 10 && h <= 18) return Math.round(22 + rand() * 44 + (h === 15 || h === 16 ? 18 : 0))
      if (h >= 19 && h <= 22) return Math.round(8 + rand() * 20)
      if (h === 9) return Math.round(12 + rand() * 18)
      return Math.round(rand() * 5)
    })
  })
})()

export const INITIAL_PIPELINES: PipelineRun[] = [
  {
    id: 48921,
    ref: "main",
    sha: "8f3c91a",
    projectPath: "backend/payment-service",
    projectGroup: "backend",
    title: "feat: 토스페이먼츠 멱등성 키 검증 및 재시도 백오프 적용",
    author: "김도현",
    authorDept: "결제플랫폼팀",
    status: "failed",
    durationSec: 492,
    startedMinutesAgo: 7,
    trigger: "push",
    runnerTag: "k8s-prod-apne2",
    stages: [
      {
        name: "build",
        label: "빌드",
        status: "success",
        durationSec: 118,
        jobs: [
          { name: "gradle:assemble", status: "success", durationSec: 84 },
          { name: "docker:build-push", status: "success", durationSec: 34 },
        ],
      },
      {
        name: "test",
        label: "테스트",
        status: "failed",
        durationSec: 264,
        jobs: [
          { name: "unit-test", status: "success", durationSec: 96 },
          { name: "integration-pg-test", status: "failed", durationSec: 168 },
        ],
      },
      {
        name: "security",
        label: "보안 스캔",
        status: "skipped",
        durationSec: 0,
        jobs: [
          { name: "semgrep-sast", status: "skipped", durationSec: 0 },
          { name: "trivy-container", status: "skipped", durationSec: 0 },
        ],
      },
      {
        name: "deploy",
        label: "배포",
        status: "skipped",
        durationSec: 0,
        jobs: [{ name: "helm:upgrade-prod", status: "skipped", durationSec: 0 }],
      },
    ],
    logSnippet: [
      "[02:51:12] Running with gitlab-runner 17.8.2 on k8s-prod-apne2-03",
      "[02:51:15] Pulling docker image registry.corp.internal/ci/jdk21-gradle:8.10 ...",
      "[02:52:41] > Task :payment-core:integrationTest",
      "[02:53:48] IdempotencyRetrySpec > 동시 승인 요청 시 중복 차감 방지 FAILED",
      "[02:53:49]   java.util.concurrent.TimeoutException: Redis lock wait exceeded 5000ms",
      "[02:53:51] ERROR: Job failed: command terminated with exit code 1",
    ],
  },
  {
    id: 48920,
    ref: "main",
    sha: "c41b02e",
    projectPath: "frontend/web-console",
    projectGroup: "frontend",
    title: "perf: 대시보드 번들 코드 스플리팅 및 차트 지연 로딩",
    author: "박서연",
    authorDept: "프론트엔드팀",
    status: "running",
    durationSec: 214,
    startedMinutesAgo: 4,
    trigger: "merge_request",
    runnerTag: "k8s-web-spot",
    stages: [
      {
        name: "build",
        label: "빌드",
        status: "success",
        durationSec: 78,
        jobs: [
          { name: "pnpm:install-build", status: "success", durationSec: 64 },
          { name: "typecheck", status: "success", durationSec: 14 },
        ],
      },
      {
        name: "test",
        label: "테스트",
        status: "success",
        durationSec: 82,
        jobs: [
          { name: "vitest-unit", status: "success", durationSec: 36 },
          { name: "playwright-smoke", status: "success", durationSec: 46 },
        ],
      },
      {
        name: "security",
        label: "보안 스캔",
        status: "running",
        durationSec: 54,
        jobs: [
          { name: "dependency-audit", status: "success", durationSec: 18 },
          { name: "container-scan", status: "running", durationSec: 36 },
        ],
      },
      {
        name: "deploy",
        label: "배포",
        status: "pending",
        durationSec: 0,
        jobs: [{ name: "cdn:deploy-preview", status: "pending", durationSec: 0 }],
      },
    ],
    logSnippet: [
      "[02:55:02] Running with gitlab-runner 17.8.2 on k8s-web-spot-07",
      "[02:55:38] dist/assets/index-B9x2K.js  168.4 kB | gzip: 54.1 kB",
      "[02:56:44] Playwright smoke suite: 24 passed (46.2s)",
      "[02:57:18] Scanning image registry.corp.internal/web/console:c41b02e ...",
    ],
  },
  {
    id: 48919,
    ref: "main",
    sha: "2a9e5f1",
    projectPath: "platform/gateway-api",
    projectGroup: "platform",
    title: "fix: gRPC keepalive 타임아웃 조정 및 서킷브레이커 메트릭 추가",
    author: "이준호",
    authorDept: "플랫폼팀",
    status: "success",
    durationSec: 286,
    startedMinutesAgo: 18,
    trigger: "push",
    runnerTag: "k8s-prod-apne2",
    stages: [
      { name: "build", label: "빌드", status: "success", durationSec: 62, jobs: [{ name: "go:build", status: "success", durationSec: 62 }] },
      { name: "test", label: "테스트", status: "success", durationSec: 94, jobs: [{ name: "go:test-race", status: "success", durationSec: 94 }] },
      { name: "security", label: "보안 스캔", status: "success", durationSec: 48, jobs: [{ name: "gosec-trivy", status: "success", durationSec: 48 }] },
      { name: "deploy", label: "배포", status: "success", durationSec: 82, jobs: [{ name: "argo:canary-sync", status: "success", durationSec: 82 }] },
    ],
    logSnippet: [
      "[02:41:08] go test -race ./... — ok (94.1s)",
      "[02:43:10] Trivy scan: 0 CRITICAL, 0 HIGH",
      "[02:45:54] ArgoCD canary rollout 100% healthy. Job succeeded.",
    ],
  },
  {
    id: 48918,
    ref: "release/v2.14",
    sha: "9d1044b",
    projectPath: "backend/order-service",
    projectGroup: "backend",
    title: "chore: 주문 취소 이벤트 Kafka 컨슈머 파티션 리밸런싱",
    author: "최민지",
    authorDept: "커머스백엔드팀",
    status: "success",
    durationSec: 412,
    startedMinutesAgo: 34,
    trigger: "merge_request",
    runnerTag: "k8s-prod-apne2",
    stages: [
      { name: "build", label: "빌드", status: "success", durationSec: 122, jobs: [{ name: "maven:package", status: "success", durationSec: 122 }] },
      { name: "test", label: "테스트", status: "success", durationSec: 156, jobs: [{ name: "junit-suite", status: "success", durationSec: 156 }] },
      { name: "security", label: "보안 스캔", status: "success", durationSec: 64, jobs: [{ name: "dependency-check", status: "success", durationSec: 64 }] },
      { name: "deploy", label: "배포", status: "success", durationSec: 70, jobs: [{ name: "helm:staging", status: "success", durationSec: 70 }] },
    ],
    logSnippet: [
      "[02:25:12] Tests run: 842, Failures: 0, Errors: 0, Skipped: 3",
      "[02:32:04] Staging deployment verified. Job succeeded.",
    ],
  },
  {
    id: 48917,
    ref: "feat/vector-ranker",
    sha: "5e7b2a9",
    projectPath: "data/feature-store",
    projectGroup: "data",
    title: "feat: 실시간 추천 피처 벡터 캐싱 파이프라인",
    author: "정우성",
    authorDept: "데이터엔지니어링팀",
    status: "failed",
    durationSec: 538,
    startedMinutesAgo: 52,
    trigger: "merge_request",
    runnerTag: "docker-gpu-ml",
    stages: [
      { name: "build", label: "빌드", status: "success", durationSec: 145, jobs: [{ name: "poetry:wheel", status: "success", durationSec: 145 }] },
      { name: "test", label: "테스트", status: "success", durationSec: 198, jobs: [{ name: "pytest-feature", status: "success", durationSec: 198 }] },
      { name: "security", label: "보안 스캔", status: "failed", durationSec: 195, jobs: [{ name: "trivy-python", status: "failed", durationSec: 195 }] },
      { name: "deploy", label: "배포", status: "skipped", durationSec: 0, jobs: [{ name: "mlflow:register", status: "skipped", durationSec: 0 }] },
    ],
    logSnippet: [
      "[02:14:22] Trivy found 1 CRITICAL vulnerability in urllib3==2.0.4 (CVE-2026-4120)",
      "[02:14:23] Policy gate blocked pipeline progression.",
    ],
  },
  {
    id: 48916,
    ref: "main",
    sha: "f12d880",
    projectPath: "mobile/ios-app",
    projectGroup: "mobile",
    title: "release: iOS 4.18.0 TestFlight 자동 배포 및 dSYM 업로드",
    author: "한지윤",
    authorDept: "모바일팀",
    status: "success",
    durationSec: 742,
    startedMinutesAgo: 78,
    trigger: "schedule",
    runnerTag: "macos-m3-arm64",
    stages: [
      { name: "build", label: "빌드", status: "success", durationSec: 340, jobs: [{ name: "xcodebuild:archive", status: "success", durationSec: 340 }] },
      { name: "test", label: "테스트", status: "success", durationSec: 215, jobs: [{ name: "xctest-ui", status: "success", durationSec: 215 }] },
      { name: "security", label: "보안 스캔", status: "success", durationSec: 65, jobs: [{ name: "mobsf-check", status: "success", durationSec: 65 }] },
      { name: "deploy", label: "배포", status: "success", durationSec: 122, jobs: [{ name: "fastlane:testflight", status: "success", durationSec: 122 }] },
    ],
    logSnippet: [
      "[01:48:11] Archive succeeded on macos-m3-01",
      "[01:53:40] Uploaded build 4.18.0 (1422) to TestFlight.",
    ],
  },
  {
    id: 48915,
    ref: "main",
    sha: "3c8e7a0",
    projectPath: "platform/infra-terraform",
    projectGroup: "platform",
    title: "infra: 서울 리전 EKS 노드그룹 Karpenter 프로비저너 업그레이드",
    author: "강태훈",
    authorDept: "SRE팀",
    status: "success",
    durationSec: 198,
    startedMinutesAgo: 105,
    trigger: "manual",
    runnerTag: "k8s-infra-ops",
    stages: [
      { name: "build", label: "검증", status: "success", durationSec: 34, jobs: [{ name: "terraform:fmt-validate", status: "success", durationSec: 34 }] },
      { name: "test", label: "플랜", status: "success", durationSec: 78, jobs: [{ name: "terraform:plan", status: "success", durationSec: 78 }] },
      { name: "security", label: "정책검사", status: "success", durationSec: 44, jobs: [{ name: "tfsec-opa", status: "success", durationSec: 44 }] },
      { name: "deploy", label: "적용", status: "success", durationSec: 42, jobs: [{ name: "terraform:apply", status: "success", durationSec: 42 }] },
    ],
    logSnippet: [
      "[01:16:02] Plan: 2 to add, 4 to change, 0 to destroy.",
      "[01:17:44] Apply complete! Resources: 2 added, 4 changed, 0 destroyed.",
    ],
  },
  {
    id: 48914,
    ref: "hotfix/search-oom",
    sha: "7a41cc2",
    projectPath: "backend/search-indexer",
    projectGroup: "backend",
    title: "fix: 대용량 인덱싱 배치 청크 크기 제한으로 OOM 해결",
    author: "윤재혁",
    authorDept: "검색플랫폼팀",
    status: "canceled",
    durationSec: 88,
    startedMinutesAgo: 142,
    trigger: "push",
    runnerTag: "k8s-prod-apne2",
    stages: [
      { name: "build", label: "빌드", status: "success", durationSec: 88, jobs: [{ name: "cargo:build-release", status: "success", durationSec: 88 }] },
      { name: "test", label: "테스트", status: "skipped", durationSec: 0, jobs: [{ name: "cargo:test", status: "skipped", durationSec: 0 }] },
      { name: "security", label: "보안 스캔", status: "skipped", durationSec: 0, jobs: [{ name: "cargo-audit", status: "skipped", durationSec: 0 }] },
      { name: "deploy", label: "배포", status: "skipped", durationSec: 0, jobs: [{ name: "helm:deploy", status: "skipped", durationSec: 0 }] },
    ],
    logSnippet: [
      "[00:37:19] Pipeline canceled automatically: superseded by newer commit.",
    ],
  },
  {
    id: 48913,
    ref: "main",
    sha: "e02a49c",
    projectPath: "platform/auth-service",
    projectGroup: "platform",
    title: "security: OIDC PKCE 강제 적용 및 Refresh Token 로테이션",
    author: "오현우",
    authorDept: "보안엔지니어링팀",
    status: "success",
    durationSec: 235,
    startedMinutesAgo: 185,
    trigger: "push",
    runnerTag: "k8s-prod-apne2",
    stages: [
      { name: "build", label: "빌드", status: "success", durationSec: 54, jobs: [{ name: "go:build", status: "success", durationSec: 54 }] },
      { name: "test", label: "테스트", status: "success", durationSec: 88, jobs: [{ name: "oidc-e2e", status: "success", durationSec: 88 }] },
      { name: "security", label: "보안 스캔", status: "success", durationSec: 42, jobs: [{ name: "gosec-secret", status: "success", durationSec: 42 }] },
      { name: "deploy", label: "배포", status: "success", durationSec: 51, jobs: [{ name: "argo:sync-prod", status: "success", durationSec: 51 }] },
    ],
    logSnippet: ["[23:58:10] All security checks passed. Production rollout complete."],
  },
]

export const FAILURE_BY_STAGE = [
  { stage: "통합 테스트", count: 38, ratio: 41 },
  { stage: "보안/정책 게이트", count: 22, ratio: 24 },
  { stage: "컨테이너 빌드", count: 16, ratio: 17 },
  { stage: "린트 · 타입체크", count: 11, ratio: 12 },
  { stage: "배포 · Helm", count: 6, ratio: 6 },
]

export const INITIAL_RUNNERS: RunnerNode[] = [
  {
    id: "rnr-01",
    name: "k8s-prod-apne2-01",
    region: "ap-northeast-2a",
    executor: "kubernetes",
    status: "online",
    version: "17.8.2",
    versionCurrent: true,
    activeJobs: 18,
    maxJobs: 24,
    cpuPct: 74,
    memPct: 68,
    jobs7d: [142, 168, 155, 189, 204, 88, 112],
    tags: ["prod", "k8s", "high-mem"],
    lastContactSec: 2,
    avgQueueSec: 4.2,
  },
  {
    id: "rnr-02",
    name: "k8s-prod-apne2-02",
    region: "ap-northeast-2b",
    executor: "kubernetes",
    status: "online",
    version: "17.8.2",
    versionCurrent: true,
    activeJobs: 15,
    maxJobs: 24,
    cpuPct: 62,
    memPct: 59,
    jobs7d: [134, 159, 171, 162, 195, 76, 98],
    tags: ["prod", "k8s", "arm64"],
    lastContactSec: 3,
    avgQueueSec: 3.8,
  },
  {
    id: "rnr-03",
    name: "k8s-web-spot-01",
    region: "ap-northeast-2c",
    executor: "kubernetes",
    status: "online",
    version: "17.8.2",
    versionCurrent: true,
    activeJobs: 12,
    maxJobs: 20,
    cpuPct: 58,
    memPct: 52,
    jobs7d: [110, 128, 134, 145, 160, 42, 51],
    tags: ["frontend", "spot", "playwright"],
    lastContactSec: 1,
    avgQueueSec: 5.1,
  },
  {
    id: "rnr-04",
    name: "docker-gpu-ml-01",
    region: "ap-northeast-2a",
    executor: "docker+machine",
    status: "online",
    version: "17.8.2",
    versionCurrent: true,
    activeJobs: 7,
    maxJobs: 8,
    cpuPct: 86,
    memPct: 82,
    jobs7d: [44, 52, 61, 58, 72, 31, 48],
    tags: ["gpu", "ml", "python"],
    lastContactSec: 4,
    avgQueueSec: 14.6,
  },
  {
    id: "rnr-05",
    name: "macos-m3-arm64-01",
    region: "idc-seoul-rack4",
    executor: "macos-vm",
    status: "online",
    version: "17.8.2",
    versionCurrent: true,
    activeJobs: 4,
    maxJobs: 6,
    cpuPct: 69,
    memPct: 64,
    jobs7d: [28, 35, 32, 41, 46, 12, 18],
    tags: ["ios", "macos", "xcode16"],
    lastContactSec: 5,
    avgQueueSec: 18.2,
  },
  {
    id: "rnr-06",
    name: "docker-autoscale-02",
    region: "ap-northeast-2b",
    executor: "docker+machine",
    status: "online",
    version: "17.6.1",
    versionCurrent: false,
    activeJobs: 9,
    maxJobs: 16,
    cpuPct: 54,
    memPct: 49,
    jobs7d: [82, 91, 88, 102, 114, 34, 41],
    tags: ["docker", "general"],
    lastContactSec: 6,
    avgQueueSec: 6.4,
  },
  {
    id: "rnr-07",
    name: "shell-infra-ops-01",
    region: "ap-northeast-2a",
    executor: "shell",
    status: "paused",
    version: "17.5.3",
    versionCurrent: false,
    activeJobs: 0,
    maxJobs: 4,
    cpuPct: 8,
    memPct: 24,
    jobs7d: [18, 22, 16, 21, 14, 2, 0],
    tags: ["terraform", "ops-restricted"],
    lastContactSec: 12,
    avgQueueSec: 2.1,
  },
  {
    id: "rnr-08",
    name: "docker-legacy-build-03",
    region: "idc-pangyo-02",
    executor: "docker+machine",
    status: "offline",
    version: "17.4.0",
    versionCurrent: false,
    activeJobs: 0,
    maxJobs: 10,
    cpuPct: 0,
    memPct: 0,
    jobs7d: [48, 42, 39, 12, 0, 0, 0],
    tags: ["legacy", "java8"],
    lastContactSec: 18420,
    avgQueueSec: 0,
  },
]

export const INITIAL_INCIDENTS: IncidentItem[] = [
  {
    id: "INC-2026-114",
    title: "Gitaly-02 스토리지 노드 읽기 레이턴시 급증 (p99 > 1.8s)",
    severity: "S1",
    status: "investigating",
    service: "Gitaly Cluster",
    owner: "강태훈 (SRE 온콜)",
    startedAt: "2026-11-30 02:32 KST",
    durationMin: 27,
    impact: "backend 그룹 git clone / CI fetch 지연 발생 (약 18% 요청 영향)",
    summary:
      "대규모 리팩토링 브랜치의 동시 CI 체크아웃과 야간 GC 작업이 겹치며 Gitaly-02 NVMe IOPS 포화가 감지되었습니다. 트래픽을 Gitaly-01/03으로 부분 우회하고 git-pack 동시성 상한을 조정 중입니다.",
    timeline: [
      { time: "02:32", actor: "Prometheus Alert", message: "Gitaly-02 p99 RPC latency 1,840ms 임계치 초과 경보 발송" },
      { time: "02:35", actor: "강태훈", message: "온콜 인지 및 장애 대응 채널(#inc-114) 개설" },
      { time: "02:44", actor: "이준호", message: "야간 git-repack cron 일시 중지 및 읽기 트래픽 40% 분산 적용" },
      { time: "02:53", actor: "강태훈", message: "p99 레이턴시 1.8s → 640ms로 하강 추세 확인, 안정화 모니터링 중" },
    ],
  },
  {
    id: "INC-2026-113",
    title: "Container Registry 태그 삭제 가비지 컬렉션 지연",
    severity: "S2",
    status: "mitigated",
    service: "Container Registry",
    owner: "김지원 (인프라 리드)",
    startedAt: "2026-11-29 19:10 KST",
    durationMin: 58,
    impact: "레지스트리 이미지 푸시는 정상이나 만료 태그 자동 정리 작업이 지연됨",
    summary:
      "메타데이터 DB 커넥션 풀 상한에 도달하여 온라인 GC 워커가 재시도 루프에 진입했습니다. 커넥션 풀을 64 → 128로 증설 후 정상 처리 속도로 복귀했습니다.",
    timeline: [
      { time: "19:10", actor: "Registry Monitor", message: "Online GC backlog 12,000건 초과 감지" },
      { time: "19:28", actor: "김지원", message: "PostgreSQL 레지스트리 커넥션 풀 증설 배포" },
      { time: "20:08", actor: "김지원", message: "백로그 정상 소진 확인 — 완화 상태 전환" },
    ],
  },
  {
    id: "INC-2026-112",
    title: "macOS M3 러너 Xcode 시뮬레이터 디스크 부족",
    severity: "S3",
    status: "resolved",
    service: "CI Runner Fleet",
    owner: "한지윤 (모바일팀)",
    startedAt: "2026-11-27 14:22 KST",
    durationMin: 31,
    impact: "ios-app UI 테스트 잡 3건 실패",
    summary: "DerivedData 캐시 누적 정리 스크립트 실행 및 7일 자동 TTL 정책 적용으로 해결 완료.",
    timeline: [
      { time: "14:22", actor: "CI Bot", message: "macos-m3-arm64-01 디스크 사용률 96% 경고" },
      { time: "14:53", actor: "한지윤", message: "DerivedData 148GB 정리 및 자동 크론 등록 완료" },
    ],
  },
  {
    id: "INC-2026-111",
    title: "SSO OIDC IdP 인증서 갱신 중 간헐적 502 응답",
    severity: "S2",
    status: "resolved",
    service: "GitLab Web / Auth",
    owner: "오현우 (보안팀)",
    startedAt: "2026-11-22 11:05 KST",
    durationMin: 18,
    impact: "신규 웹 로그인 시도 약 4분간 재시도 필요 (기존 세션·SSH 무영향)",
    summary: "JWKS 캐시 TTL 만료 전 강제 리로드 수행하여 즉시 정상화.",
    timeline: [
      { time: "11:05", actor: "Auth Gateway", message: "OIDC 서명 검증 실패율 8% 감지" },
      { time: "11:23", actor: "오현우", message: "JWKS 캐시 플러시 및 정상 로그인 확인" },
    ],
  },
]

export const SERVICE_UPTIME: ServiceUptimeItem[] = (() => {
  const rand = mulberry32(9901)
  const makeDays = (degradedIdx: number[], outageIdx: number[] = []) =>
    Array.from({ length: 90 }, (_, i) =>
      outageIdx.includes(i) ? "outage" : degradedIdx.includes(i) ? "degraded" : "ok"
    ) as Array<"ok" | "degraded" | "outage">
  void rand
  return [
    { name: "GitLab Web & API", tier: "Core", uptimePct: 99.98, latencyMs: 42, days90: makeDays([81]) },
    { name: "Gitaly Storage Cluster", tier: "Core", uptimePct: 99.91, latencyMs: 128, days90: makeDays([34, 89]) },
    { name: "CI/CD Runner Fleet", tier: "Compute", uptimePct: 99.95, latencyMs: 64, days90: makeDays([52, 86]) },
    { name: "Container Registry", tier: "Storage", uptimePct: 99.96, latencyMs: 55, days90: makeDays([88]) },
    { name: "GitLab Pages CDN", tier: "Edge", uptimePct: 100.0, latencyMs: 19, days90: makeDays([]) },
    { name: "Geo DR Mirror (Tokyo)", tier: "DR", uptimePct: 99.99, latencyMs: 38, days90: makeDays([17]) },
  ]
})()

export const MTTR_MONTHLY = [
  { month: "6월", mttrMin: 52, incidents: 6 },
  { month: "7월", mttrMin: 44, incidents: 5 },
  { month: "8월", mttrMin: 39, incidents: 4 },
  { month: "9월", mttrMin: 34, incidents: 5 },
  { month: "10월", mttrMin: 29, incidents: 3 },
  { month: "11월", mttrMin: 26, incidents: 4 },
]

export const CONTRIBUTORS: ContributorStat[] = [
  { id: 1, name: "박서연", handle: "@seoyeon.park", department: "프론트엔드팀", role: "Staff Engineer", avatarColor: "#1E4B7A", commitsWeek: 46, commits4w: 164, commits12w: 448, streakDays: 24, reviewsWeek: 18, linesAdded: 4820, linesRemoved: 2140, primaryProject: "frontend/web-console" },
  { id: 2, name: "이준호", handle: "@junho.lee", department: "플랫폼팀", role: "Principal SRE", avatarColor: "#0EA5E9", commitsWeek: 41, commits4w: 152, commits12w: 412, streakDays: 19, reviewsWeek: 24, linesAdded: 3690, linesRemoved: 1840, primaryProject: "platform/gateway-api" },
  { id: 3, name: "김도현", handle: "@dohyun.kim", department: "결제플랫폼팀", role: "Senior Backend", avatarColor: "#10B981", commitsWeek: 37, commits4w: 138, commits12w: 386, streakDays: 15, reviewsWeek: 14, linesAdded: 4120, linesRemoved: 1510, primaryProject: "backend/payment-service" },
  { id: 4, name: "최민지", handle: "@minji.choi", department: "커머스백엔드팀", role: "Tech Lead", avatarColor: "#F59E0B", commitsWeek: 32, commits4w: 121, commits12w: 344, streakDays: 11, reviewsWeek: 21, linesAdded: 2980, linesRemoved: 1290, primaryProject: "backend/order-service" },
  { id: 5, name: "정우성", handle: "@woosung.jung", department: "데이터엔지니어링팀", role: "ML Engineer", avatarColor: "#8B5CF6", commitsWeek: 29, commits4w: 115, commits12w: 318, streakDays: 14, reviewsWeek: 9, linesAdded: 5340, linesRemoved: 980, primaryProject: "data/feature-store" },
  { id: 6, name: "한지윤", handle: "@jiyun.han", department: "모바일팀", role: "iOS Lead", avatarColor: "#EC4899", commitsWeek: 26, commits4w: 102, commits12w: 295, streakDays: 9, reviewsWeek: 16, linesAdded: 3410, linesRemoved: 1620, primaryProject: "mobile/ios-app" },
  { id: 7, name: "강태훈", handle: "@taehoon.kang", department: "SRE팀", role: "Infra Architect", avatarColor: "#14B8A6", commitsWeek: 24, commits4w: 96, commits12w: 274, streakDays: 12, reviewsWeek: 19, linesAdded: 1940, linesRemoved: 1120, primaryProject: "platform/infra-terraform" },
  { id: 8, name: "윤재혁", handle: "@jaehyuk.yoon", department: "검색플랫폼팀", role: "Rust Engineer", avatarColor: "#F97316", commitsWeek: 21, commits4w: 88, commits12w: 256, streakDays: 7, reviewsWeek: 11, linesAdded: 2780, linesRemoved: 1450, primaryProject: "backend/search-indexer" },
  { id: 9, name: "오현우", handle: "@hyunwoo.oh", department: "보안엔지니어링팀", role: "Security Lead", avatarColor: "#E11D48", commitsWeek: 19, commits4w: 79, commits12w: 229, streakDays: 8, reviewsWeek: 15, linesAdded: 1620, linesRemoved: 890, primaryProject: "platform/auth-service" },
  { id: 10, name: "송하은", handle: "@haeun.song", department: "프론트엔드팀", role: "Design Systems", avatarColor: "#2B5C8F", commitsWeek: 17, commits4w: 74, commits12w: 210, streakDays: 10, reviewsWeek: 13, linesAdded: 2410, linesRemoved: 1760, primaryProject: "frontend/design-system" },
]

export const RECENT_COMMITS: CommitEntry[] = [
  { sha: "8f3c91a", message: "feat: 토스페이먼츠 멱등성 키 검증 및 재시도 백오프 적용", projectPath: "backend/payment-service", author: "김도현", authorDept: "결제플랫폼팀", branch: "main", minutesAgo: 7, additions: 184, deletions: 42, verified: true },
  { sha: "c41b02e", message: "perf: 대시보드 번들 코드 스플리팅 및 차트 지연 로딩", projectPath: "frontend/web-console", author: "박서연", authorDept: "프론트엔드팀", branch: "perf/split-charts", minutesAgo: 12, additions: 96, deletions: 138, verified: true },
  { sha: "2a9e5f1", message: "fix: gRPC keepalive 타임아웃 조정 및 서킷브레이커 메트릭 추가", projectPath: "platform/gateway-api", author: "이준호", authorDept: "플랫폼팀", branch: "main", minutesAgo: 19, additions: 72, deletions: 18, verified: true },
  { sha: "9d1044b", message: "chore: 주문 취소 이벤트 Kafka 컨슈머 파티션 리밸런싱", projectPath: "backend/order-service", author: "최민지", authorDept: "커머스백엔드팀", branch: "release/v2.14", minutesAgo: 36, additions: 112, deletions: 64, verified: true },
  { sha: "5e7b2a9", message: "feat: 실시간 추천 피처 벡터 캐싱 파이프라인", projectPath: "data/feature-store", author: "정우성", authorDept: "데이터엔지니어링팀", branch: "feat/vector-ranker", minutesAgo: 54, additions: 428, deletions: 51, verified: false },
  { sha: "f12d880", message: "release: iOS 4.18.0 TestFlight 자동 배포 및 dSYM 업로드", projectPath: "mobile/ios-app", author: "한지윤", authorDept: "모바일팀", branch: "main", minutesAgo: 81, additions: 34, deletions: 12, verified: true },
  { sha: "3c8e7a0", message: "infra: 서울 리전 EKS 노드그룹 Karpenter 프로비저너 업그레이드", projectPath: "platform/infra-terraform", author: "강태훈", authorDept: "SRE팀", branch: "main", minutesAgo: 109, additions: 215, deletions: 140, verified: true },
]

export const INITIAL_MRS: MergeRequestItem[] = [
  {
    iid: 1482,
    title: "feat: 결제 정산 배치 파티셔닝 및 Dead Letter Queue 도입",
    projectPath: "backend/payment-service",
    author: "김도현",
    reviewer: "최민지",
    status: "open",
    pipeline: "success",
    additions: 412,
    deletions: 128,
    comments: 9,
    ageHours: 52,
    approvals: 1,
    requiredApprovals: 2,
    labels: ["priority::high", "payments", "backend"],
    sourceBranch: "feat/settlement-dlq",
    targetBranch: "main",
    summary: "일 정산 배치 지연 문제를 해소하기 위해 PG사별 파티션을 분리하고 실패 건을 DLQ로 격리 재처리합니다.",
  },
  {
    iid: 1479,
    title: "perf: 디자인 시스템 데이터 테이블 가상 스크롤 적용",
    projectPath: "frontend/design-system",
    author: "송하은",
    reviewer: "박서연",
    status: "approved",
    pipeline: "success",
    additions: 286,
    deletions: 94,
    comments: 5,
    ageHours: 14,
    approvals: 2,
    requiredApprovals: 2,
    labels: ["performance", "ui"],
    sourceBranch: "perf/virtual-table",
    targetBranch: "main",
    summary: "10,000행 이상 테이블 렌더링 시 프레임 드롭을 18fps에서 60fps로 개선합니다.",
  },
  {
    iid: 1476,
    title: "security: Gitaly mTLS 인증서 자동 로테이션 헬름 차트 반영",
    projectPath: "platform/k8s-manifests",
    author: "오현우",
    reviewer: "강태훈",
    status: "open",
    pipeline: "running",
    additions: 148,
    deletions: 32,
    comments: 4,
    ageHours: 8,
    approvals: 1,
    requiredApprovals: 2,
    labels: ["security", "infra"],
    sourceBranch: "sec/gitaly-mtls",
    targetBranch: "main",
    summary: "cert-manager를 통해 Gitaly 내부 RPC 통신용 mTLS 인증서를 30일 주기로 자동 갱신합니다.",
  },
  {
    iid: 1471,
    title: "refactor: 레거시 검색 쿼리 파서 Rust nom v8 마이그레이션",
    projectPath: "backend/search-indexer",
    author: "윤재혁",
    reviewer: "이준호",
    status: "open",
    pipeline: "failed",
    additions: 894,
    deletions: 712,
    comments: 16,
    ageHours: 96,
    approvals: 0,
    requiredApprovals: 2,
    labels: ["stale", "refactor", "rust"],
    sourceBranch: "refactor/nom-v8",
    targetBranch: "main",
    summary: "한글 형태소 복합 쿼리 파싱 속도를 2.4배 높이기 위한 파서 엔진 교체 작업입니다.",
  },
  {
    iid: 1468,
    title: "feat: 실시간 이상거래 탐지 ML 피처 파이프라인 추가",
    projectPath: "data/feature-store",
    author: "정우성",
    reviewer: "김도현",
    status: "draft",
    pipeline: "failed",
    additions: 632,
    deletions: 48,
    comments: 3,
    ageHours: 78,
    approvals: 0,
    requiredApprovals: 2,
    labels: ["ml", "wip"],
    sourceBranch: "feat/fds-features",
    targetBranch: "main",
    summary: "실시간 Kafka 스트림에서 5분 윈도우 집계 피처를 생성해 Redis에 적재합니다.",
  },
  {
    iid: 1465,
    title: "feat: iOS SwiftUI 네비게이션 스택 메모리 누수 패치",
    projectPath: "mobile/ios-app",
    author: "한지윤",
    reviewer: "박서연",
    status: "merged",
    pipeline: "success",
    additions: 74,
    deletions: 61,
    comments: 6,
    ageHours: 22,
    approvals: 2,
    requiredApprovals: 2,
    labels: ["bug", "mobile"],
    sourceBranch: "fix/nav-leak",
    targetBranch: "main",
    summary: "상품 상세 → 결제 전환 시 클로저 강한 참조 순환을 해제합니다.",
  },
  {
    iid: 1461,
    title: "chore: GitLab CI 공통 보안 스캐너 템플릿 v3.2 배포",
    projectPath: "infra/ci-templates",
    author: "이준호",
    reviewer: "오현우",
    status: "merged",
    pipeline: "success",
    additions: 124,
    deletions: 82,
    comments: 7,
    ageHours: 36,
    approvals: 2,
    requiredApprovals: 2,
    labels: ["ci-cd", "security"],
    sourceBranch: "chore/scanner-v32",
    targetBranch: "main",
    summary: "전사 18개 저장소가 참조하는 공통 Trivy + Semgrep 템플릿을 최신 규칙셋으로 갱신합니다.",
  },
]

export const WEEKLY_MR_THROUGHPUT = [
  { week: "10/19", merged: 58, opened: 64, leadHours: 19.4 },
  { week: "10/26", merged: 66, opened: 69, leadHours: 17.8 },
  { week: "11/02", merged: 71, opened: 74, leadHours: 16.2 },
  { week: "11/09", merged: 64, opened: 68, leadHours: 18.1 },
  { week: "11/16", merged: 79, opened: 81, leadHours: 14.9 },
  { week: "11/23", merged: 84, opened: 82, leadHours: 13.6 },
]

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: 201, name: "web-console", group: "frontend", path: "frontend/web-console",
    description: "엔터프라이즈 운영 콘솔 및 고객 관리 포털", language: "TypeScript", visibility: "private",
    stars: 54, openMRs: 7, openIssues: 24, pipelineSuccess30d: 97.4, avgPipelineMin: 5.2, commits30d: 214,
    weeklyCommits: [42, 48, 51, 46, 58, 62, 55, 64],
    storageMb: { repository: 640, artifacts: 18400, registry: 26800, packages: 3200, lfs: 280 },
    vulns: { critical: 0, high: 1, medium: 4, low: 9 }, maintainers: ["박서연", "송하은"], lastActivityMinAgo: 4,
  },
  {
    id: 202, name: "payment-service", group: "backend", path: "backend/payment-service",
    description: "결제 승인, 환불, 정산 및 PG 연동 핵심 코어", language: "Kotlin", visibility: "private",
    stars: 41, openMRs: 5, openIssues: 18, pipelineSuccess30d: 93.8, avgPipelineMin: 8.6, commits30d: 186,
    weeklyCommits: [38, 41, 44, 52, 47, 49, 43, 51],
    storageMb: { repository: 890, artifacts: 24200, registry: 31500, packages: 4100, lfs: 120 },
    vulns: { critical: 0, high: 2, medium: 5, low: 11 }, maintainers: ["김도현", "최민지"], lastActivityMinAgo: 7,
  },
  {
    id: 203, name: "gateway-api", group: "platform", path: "platform/gateway-api",
    description: "엣지 API 게이트웨이, 트래픽 라우팅 및 속도 제한", language: "Go", visibility: "internal",
    stars: 68, openMRs: 3, openIssues: 11, pipelineSuccess30d: 99.1, avgPipelineMin: 4.4, commits30d: 162,
    weeklyCommits: [34, 39, 36, 42, 45, 38, 44, 49],
    storageMb: { repository: 420, artifacts: 9600, registry: 19200, packages: 620, lfs: 40 },
    vulns: { critical: 0, high: 0, medium: 2, low: 5 }, maintainers: ["이준호", "강태훈"], lastActivityMinAgo: 18,
  },
  {
    id: 204, name: "order-service", group: "backend", path: "backend/order-service",
    description: "주문 생성·취소·재고 차감 오케스트레이션 서비스", language: "Java", visibility: "private",
    stars: 35, openMRs: 6, openIssues: 29, pipelineSuccess30d: 96.2, avgPipelineMin: 7.4, commits30d: 158,
    weeklyCommits: [31, 35, 40, 38, 44, 41, 39, 46],
    storageMb: { repository: 1120, artifacts: 28900, registry: 34200, packages: 5400, lfs: 190 },
    vulns: { critical: 0, high: 1, medium: 6, low: 14 }, maintainers: ["최민지", "김도현"], lastActivityMinAgo: 34,
  },
  {
    id: 205, name: "feature-store", group: "data", path: "data/feature-store",
    description: "실시간 추천·FDS ML 피처 스토어 및 서빙 API", language: "Python", visibility: "private",
    stars: 47, openMRs: 4, openIssues: 15, pipelineSuccess30d: 91.5, avgPipelineMin: 11.2, commits30d: 144,
    weeklyCommits: [28, 33, 29, 36, 41, 37, 42, 39],
    storageMb: { repository: 540, artifacts: 32400, registry: 41800, packages: 1800, lfs: 12400 },
    vulns: { critical: 1, high: 2, medium: 7, low: 8 }, maintainers: ["정우성"], lastActivityMinAgo: 52,
  },
  {
    id: 206, name: "ios-app", group: "mobile", path: "mobile/ios-app",
    description: "iOS 고객용 네이티브 앱 (SwiftUI · TCA)", language: "Swift", visibility: "private",
    stars: 39, openMRs: 5, openIssues: 21, pipelineSuccess30d: 95.8, avgPipelineMin: 12.6, commits30d: 138,
    weeklyCommits: [26, 31, 34, 30, 38, 35, 33, 41],
    storageMb: { repository: 1480, artifacts: 44600, registry: 0, packages: 2200, lfs: 28600 },
    vulns: { critical: 0, high: 0, medium: 3, low: 6 }, maintainers: ["한지윤"], lastActivityMinAgo: 78,
  },
  {
    id: 207, name: "infra-terraform", group: "platform", path: "platform/infra-terraform",
    description: "멀티리전 AWS/GCP 클라우드 인프라 IaC 모듈", language: "HCL", visibility: "private",
    stars: 52, openMRs: 2, openIssues: 8, pipelineSuccess30d: 98.9, avgPipelineMin: 3.3, commits30d: 112,
    weeklyCommits: [22, 26, 24, 29, 31, 27, 28, 33],
    storageMb: { repository: 280, artifacts: 4200, registry: 0, packages: 120, lfs: 0 },
    vulns: { critical: 0, high: 0, medium: 1, low: 2 }, maintainers: ["강태훈", "이준호"], lastActivityMinAgo: 105,
  },
  {
    id: 208, name: "search-indexer", group: "backend", path: "backend/search-indexer",
    description: "초저지연 한글 형태소 검색 인덱싱 엔진", language: "Rust", visibility: "internal",
    stars: 63, openMRs: 3, openIssues: 9, pipelineSuccess30d: 94.6, avgPipelineMin: 9.1, commits30d: 108,
    weeklyCommits: [21, 24, 28, 25, 30, 27, 31, 28],
    storageMb: { repository: 490, artifacts: 14800, registry: 16400, packages: 900, lfs: 160 },
    vulns: { critical: 0, high: 1, medium: 2, low: 4 }, maintainers: ["윤재혁"], lastActivityMinAgo: 142,
  },
  {
    id: 209, name: "auth-service", group: "platform", path: "platform/auth-service",
    description: "전사 SSO/OIDC 통합 인증 및 세션 권한 게이트웨이", language: "Go", visibility: "private",
    stars: 44, openMRs: 2, openIssues: 6, pipelineSuccess30d: 99.4, avgPipelineMin: 3.9, commits30d: 96,
    weeklyCommits: [19, 22, 24, 21, 26, 23, 25, 29],
    storageMb: { repository: 310, artifacts: 8400, registry: 14200, packages: 450, lfs: 20 },
    vulns: { critical: 0, high: 0, medium: 1, low: 3 }, maintainers: ["오현우", "이준호"], lastActivityMinAgo: 185,
  },
  {
    id: 210, name: "design-system", group: "frontend", path: "frontend/design-system",
    description: "전사 UI 컴포넌트 라이브러리 · 디자인 토큰 · Storybook", language: "TypeScript", visibility: "public",
    stars: 128, openMRs: 4, openIssues: 12, pipelineSuccess30d: 98.7, avgPipelineMin: 4.1, commits30d: 124,
    weeklyCommits: [24, 28, 32, 29, 35, 31, 34, 36],
    storageMb: { repository: 390, artifacts: 11200, registry: 6800, packages: 4800, lfs: 420 },
    vulns: { critical: 0, high: 0, medium: 2, low: 5 }, maintainers: ["송하은", "박서연"], lastActivityMinAgo: 210,
  },
  {
    id: 211, name: "ci-templates", group: "infra", path: "infra/ci-templates",
    description: "전사 표준 CI/CD 파이프라인 및 보안 스캐너 템플릿", language: "YAML", visibility: "internal",
    stars: 76, openMRs: 1, openIssues: 4, pipelineSuccess30d: 99.8, avgPipelineMin: 1.8, commits30d: 64,
    weeklyCommits: [12, 14, 16, 15, 18, 14, 19, 17],
    storageMb: { repository: 95, artifacts: 1200, registry: 0, packages: 0, lfs: 0 },
    vulns: { critical: 0, high: 0, medium: 0, low: 1 }, maintainers: ["이준호", "강태훈"], lastActivityMinAgo: 320,
  },
  {
    id: 212, name: "android-app", group: "mobile", path: "mobile/android-app",
    description: "Android 고객용 네이티브 앱 (Jetpack Compose)", language: "Kotlin", visibility: "private",
    stars: 34, openMRs: 4, openIssues: 17, pipelineSuccess30d: 96.4, avgPipelineMin: 10.4, commits30d: 129,
    weeklyCommits: [25, 29, 31, 28, 34, 33, 36, 38],
    storageMb: { repository: 1240, artifacts: 36800, registry: 0, packages: 3100, lfs: 19400 },
    vulns: { critical: 0, high: 1, medium: 3, low: 7 }, maintainers: ["한지윤"], lastActivityMinAgo: 380,
  },
]

export const INITIAL_USERS: UserAccount[] = [
  { id: 1, name: "김지원", handle: "@jiwon.kim", email: "jiwon.kim@corp.internal", department: "플랫폼팀", role: "Owner", status: "active", twoFactor: true, lastActiveDaysAgo: 0, joinedAt: "2023-03-02", projectsCount: 19 },
  { id: 2, name: "박서연", handle: "@seoyeon.park", email: "seoyeon.park@corp.internal", department: "프론트엔드팀", role: "Maintainer", status: "active", twoFactor: true, lastActiveDaysAgo: 0, joinedAt: "2023-07-10", projectsCount: 8 },
  { id: 3, name: "이준호", handle: "@junho.lee", email: "junho.lee@corp.internal", department: "플랫폼팀", role: "Owner", status: "active", twoFactor: true, lastActiveDaysAgo: 0, joinedAt: "2022-11-14", projectsCount: 16 },
  { id: 4, name: "김도현", handle: "@dohyun.kim", email: "dohyun.kim@corp.internal", department: "결제플랫폼팀", role: "Maintainer", status: "active", twoFactor: true, lastActiveDaysAgo: 0, joinedAt: "2024-01-15", projectsCount: 6 },
  { id: 5, name: "최민지", handle: "@minji.choi", email: "minji.choi@corp.internal", department: "커머스백엔드팀", role: "Maintainer", status: "active", twoFactor: true, lastActiveDaysAgo: 0, joinedAt: "2023-05-22", projectsCount: 7 },
  { id: 6, name: "정우성", handle: "@woosung.jung", email: "woosung.jung@corp.internal", department: "데이터엔지니어링팀", role: "Developer", status: "active", twoFactor: true, lastActiveDaysAgo: 0, joinedAt: "2024-04-01", projectsCount: 5 },
  { id: 7, name: "오현우", handle: "@hyunwoo.oh", email: "hyunwoo.oh@corp.internal", department: "보안엔지니어링팀", role: "Owner", status: "active", twoFactor: true, lastActiveDaysAgo: 0, joinedAt: "2023-09-04", projectsCount: 14 },
  { id: 8, name: "신예린", handle: "@yerin.shin", email: "yerin.shin@corp.internal", department: "프론트엔드팀", role: "Developer", status: "new", twoFactor: true, lastActiveDaysAgo: 1, joinedAt: "2026-11-18", projectsCount: 3 },
  { id: 9, name: "배성민", handle: "@sungmin.bae", email: "sungmin.bae@corp.internal", department: "데이터엔지니어링팀", role: "Developer", status: "new", twoFactor: false, lastActiveDaysAgo: 2, joinedAt: "2026-11-25", projectsCount: 2 },
  { id: 10, name: "임현석", handle: "@hyunseok.lim", email: "hyunseok.lim@corp.internal", department: "커머스백엔드팀", role: "Developer", status: "leaving", twoFactor: true, lastActiveDaysAgo: 4, joinedAt: "2023-02-06", projectsCount: 5 },
  { id: 11, name: "조수빈", handle: "@subin.cho", email: "subin.cho@corp.internal", department: "외주협력사", role: "Reporter", status: "blocked", twoFactor: false, lastActiveDaysAgo: 38, joinedAt: "2025-08-11", projectsCount: 1 },
  { id: 12, name: "류다은", handle: "@daeun.ryu", email: "daeun.ryu@corp.internal", department: "모바일팀", role: "Developer", status: "pending", twoFactor: false, lastActiveDaysAgo: 0, joinedAt: "2026-11-29", projectsCount: 0 },
]

export const INITIAL_ACCESS_REQUESTS: AccessRequest[] = [
  {
    id: "REQ-904",
    requester: "김도현",
    department: "결제플랫폼팀",
    targetGroup: "platform/k8s-manifests",
    currentRole: "Developer",
    requestedRole: "Maintainer",
    reason: "결제 서비스 신규 카나리 배포 매니페스트 직접 승인 및 롤백 권한 필요 (14일 임시)",
    requiresTwoPerson: true,
    approvalsCount: 1,
    status: "pending",
    requestedAt: "2시간 전",
    expiresInDays: 14,
  },
  {
    id: "REQ-903",
    requester: "신예린",
    department: "프론트엔드팀",
    targetGroup: "frontend/design-system",
    currentRole: "Reporter",
    requestedRole: "Developer",
    reason: "신규 입사 온보딩 — 디자인 토큰 컴포넌트 PR 작성 권한",
    requiresTwoPerson: false,
    approvalsCount: 0,
    status: "pending",
    requestedAt: "5시간 전",
  },
  {
    id: "REQ-902",
    requester: "정우성",
    department: "데이터엔지니어링팀",
    targetGroup: "infra/ci-templates",
    currentRole: "Developer",
    requestedRole: "Owner",
    reason: "GPU 러너 전용 CI 템플릿 배포 변수 관리",
    requiresTwoPerson: true,
    approvalsCount: 0,
    status: "pending",
    requestedAt: "어제",
    expiresInDays: 7,
  },
  {
    id: "REQ-899",
    requester: "한지윤",
    department: "모바일팀",
    targetGroup: "mobile/ios-app",
    currentRole: "Developer",
    requestedRole: "Maintainer",
    reason: "iOS 릴리즈 브랜치 보호 규칙 및 Fastlane 시크릿 관리",
    requiresTwoPerson: true,
    approvalsCount: 2,
    status: "approved",
    requestedAt: "3일 전",
  },
]

export const INITIAL_VULNERABILITIES: VulnerabilityItem[] = [
  { id: "VULN-412", cve: "CVE-2026-4120", title: "urllib3 프록시 헤더 리다이렉트 시 Authorization 토큰 노출", severity: "critical", scanner: "Dependency", projectPath: "data/feature-store", packageName: "urllib3 2.0.4", detectedDaysAgo: 1, status: "open" },
  { id: "VULN-411", cve: "CVE-2026-3891", title: "Spring WebFlux 요청 헤더 파싱 메모리 소진 (DoS)", severity: "high", scanner: "Dependency", projectPath: "backend/payment-service", packageName: "spring-webflux 6.1.8", detectedDaysAgo: 3, status: "in-review" },
  { id: "VULN-410", cve: "CWE-798", title: "스테이징 테스트 픽스처 내 AWS 임시 키 패턴 탐지", severity: "high", scanner: "Secret", projectPath: "backend/payment-service", packageName: "src/test/fixtures.kt", detectedDaysAgo: 2, status: "open" },
  { id: "VULN-409", cve: "CVE-2026-3412", title: "Alpine OpenSSL 3.1.4 원격 인증서 체인 검증 취약점", severity: "high", scanner: "Container", projectPath: "data/feature-store", packageName: "openssl 3.1.4-r1", detectedDaysAgo: 5, status: "open" },
  { id: "VULN-408", cve: "CWE-79", title: "마크다운 미리보기 HTML Sanitizer 우회 가능성", severity: "high", scanner: "SAST", projectPath: "frontend/web-console", packageName: "components/MarkdownView.tsx", detectedDaysAgo: 4, status: "in-review" },
  { id: "VULN-407", cve: "CVE-2026-2988", title: "Netty HTTP/2 Rapid Reset 회귀 패치 누락", severity: "medium", scanner: "Dependency", projectPath: "backend/order-service", packageName: "netty-codec-http2 4.1.104", detectedDaysAgo: 8, status: "open" },
  { id: "VULN-406", cve: "CWE-200", title: "GraphQL 에러 스택트레이스 스테이징 응답 노출", severity: "medium", scanner: "DAST", projectPath: "platform/gateway-api", packageName: "graphql/handler.go", detectedDaysAgo: 11, status: "resolved" },
]

export const INITIAL_AUDIT_EVENTS: AuditEvent[] = [
  { id: "AUD-8812", timestamp: "2026-11-30 02:53", actor: "강태훈", actorRole: "SRE", category: "runner", action: "러너 트래픽 분산", target: "gitaly-02 → gitaly-01/03", ip: "10.24.18.42", result: "success" },
  { id: "AUD-8811", timestamp: "2026-11-30 02:18", actor: "오현우", actorRole: "Owner", category: "security", action: "MR 승인 정책 강화", target: "platform/auth-service (2인 필수)", ip: "10.24.12.19", result: "success" },
  { id: "AUD-8810", timestamp: "2026-11-30 01:44", actor: "김지원", actorRole: "Owner", category: "permission", action: "임시 Maintainer 연장", target: "한지윤 · mobile/ios-app (+14일)", ip: "10.24.10.08", result: "success" },
  { id: "AUD-8809", timestamp: "2026-11-29 23:51", actor: "unknown_bot", actorRole: "External", category: "auth", action: "Personal Access Token 인증 실패 (5회)", target: "API /v4/projects", ip: "185.220.101.44", result: "denied" },
  { id: "AUD-8808", timestamp: "2026-11-29 21:15", actor: "이준호", actorRole: "Owner", category: "system", action: "CI 아티팩트 기본 보존 기간 변경", target: "인스턴스 전역 (30일 → 14일)", ip: "10.24.10.14", result: "success" },
  { id: "AUD-8807", timestamp: "2026-11-29 19:28", actor: "김지원", actorRole: "Owner", category: "system", action: "레지스트리 DB 풀 확장", target: "registry-pg-pool (64 → 128)", ip: "10.24.10.08", result: "success" },
  { id: "AUD-8806", timestamp: "2026-11-29 17:02", actor: "최민지", actorRole: "Maintainer", category: "pipeline", action: "프로덕션 배포 보호 태그 실행", target: "backend/order-service v2.14.0", ip: "10.24.31.77", result: "success" },
]

export const INITIAL_CLEANUP_CANDIDATES: StorageCleanupCandidate[] = [
  { id: "CLN-01", projectPath: "mobile/ios-app", category: "CI 아티팩트", sizeMb: 28400, ageDays: 45, cleaned: false },
  { id: "CLN-02", projectPath: "data/feature-store", category: "컨테이너 태그", sizeMb: 24600, ageDays: 62, cleaned: false },
  { id: "CLN-03", projectPath: "backend/order-service", category: "CI 아티팩트", sizeMb: 19200, ageDays: 38, cleaned: false },
  { id: "CLN-04", projectPath: "mobile/android-app", category: "미사용 LFS", sizeMb: 14800, ageDays: 90, cleaned: false },
  { id: "CLN-05", projectPath: "frontend/web-console", category: "컨테이너 태그", sizeMb: 12100, ageDays: 34, cleaned: false },
  { id: "CLN-06", projectPath: "backend/payment-service", category: "오래된 패키지", sizeMb: 8900, ageDays: 75, cleaned: false },
]

export const STORAGE_MONTHLY_TREND = [
  { month: "6월", repoGb: 512, artifactsGb: 410, registryGb: 620, otherGb: 185 },
  { month: "7월", repoGb: 548, artifactsGb: 465, registryGb: 688, otherGb: 204 },
  { month: "8월", repoGb: 580, artifactsGb: 512, registryGb: 742, otherGb: 219 },
  { month: "9월", repoGb: 618, artifactsGb: 548, registryGb: 810, otherGb: 235 },
  { month: "10월", repoGb: 649, artifactsGb: 582, registryGb: 874, otherGb: 248 },
  { month: "11월", repoGb: 684, artifactsGb: 615, registryGb: 938, otherGb: 266 },
]

export const INITIAL_UPGRADE_STEPS: UpgradeStep[] = [
  {
    version: "17.11.7",
    kind: "required-stop",
    releaseDate: "2026-06-11",
    notes: "필수 경유 버전. 배치 백그라운드 마이그레이션 100% 완료 후 다음 단계로 진행합니다.",
    highlights: ["CI/CD 카탈로그 GA", "레지스트리 메타데이터 DB 기본 활성화", "Gitaly cgroups v2 격리"],
    checklist: [
      { id: "17.11-1", label: "전체 PostgreSQL & Gitaly 볼륨 스냅샷 백업", done: true },
      { id: "17.11-2", label: "배치 백그라운드 마이그레이션 큐 비움 확인", done: true },
      { id: "17.11-3", label: "스테이징 클러스터 17.11.7 무중단 리허설 완료", done: true },
    ],
  },
  {
    version: "18.2.8",
    kind: "required-stop",
    releaseDate: "2026-08-20",
    notes: "메이저 필수 경유 버전. 구 러너 등록 토큰 제거 및 PostgreSQL 16 필수 요구사항 점검.",
    highlights: ["러너 인증 토큰 전환 필수", "PostgreSQL 16.4 필수화", "only/except 키워드 경고"],
    checklist: [
      { id: "18.2-1", label: "구 등록 토큰 사용 러너 3대 인증 토큰으로 재등록", done: true },
      { id: "18.2-2", label: "7개 저장소 .gitlab-ci.yml only/except → rules 전환", done: false },
      { id: "18.2-3", label: "Zero-Downtime 롤링 업그레이드 실행 및 헬스체크", done: false },
    ],
  },
  {
    version: "18.5.2",
    kind: "target",
    releaseDate: "2026-10-22",
    notes: "최종 목표 버전. 업그레이드 직후 전체 Runner Fleet을 18.5.x로 롤링 업데이트합니다.",
    highlights: ["MR 승인 정책 v2", "Trivy 컨테이너 스캐닝 속도 2배 향상", "Geo 복제 실시간 지연 대시보드"],
    checklist: [
      { id: "18.5-1", label: "GitLab 코어 18.5.2 패키지 롤링 배포", done: false },
      { id: "18.5-2", label: "Kubernetes/macOS 러너 18.5.x 동기화", done: false },
      { id: "18.5-3", label: "스모크 테스트(로그인·Push·CI·Registry) 및 공지", done: false },
    ],
  },
]

export const INITIAL_ACTIVITIES: ActivityItem[] = [
  { id: "act-1", type: "incident", actor: "강태훈", title: "S1 Gitaly-02 레이턴시 트래픽 분산 적용", target: "INC-2026-114", minutesAgo: 6, status: "critical" },
  { id: "act-2", type: "deploy", actor: "김도현", title: "파이프라인 #48921 통합 테스트 실패", target: "backend/payment-service", minutesAgo: 7, status: "warning" },
  { id: "act-3", type: "deploy", actor: "이준호", title: "ArgoCD 프로덕션 카나리 100% 배포 완료", target: "platform/gateway-api", minutesAgo: 18, status: "good" },
  { id: "act-4", type: "mr", actor: "박서연", title: "MR !1479 디자인 시스템 가상 스크롤 승인", target: "frontend/design-system", minutesAgo: 29, status: "info" },
  { id: "act-5", type: "security", actor: "오현우", title: "CVE-2026-4120 정책 게이트 차단", target: "data/feature-store", minutesAgo: 52, status: "critical" },
  { id: "act-6", type: "access", actor: "김지원", title: "임시 Maintainer 권한 14일 연장 승인", target: "mobile/ios-app", minutesAgo: 74, status: "good" },
]

export const INITIAL_CLUSTER_RESOURCES: ClusterResourceState = {
  cpuPct: 64,
  memPct: 71,
  diskPct: 61,
  nvmeIopsPct: 84,
  pgPoolPct: 58,
  redisMemPct: 49,
  networkMbps: 1420,
  queueDepth: 4,
  nodes: [
    { name: "gitlab-web-01..03", role: "Web · API · Sidekiq", status: "healthy", cpuPct: 52, memPct: 64, diskPct: 41 },
    { name: "gitaly-01 / 03", role: "Git RPC Storage (Primary)", status: "healthy", cpuPct: 61, memPct: 68, diskPct: 62 },
    { name: "gitaly-02", role: "Git RPC Storage (S1 영향)", status: "critical", cpuPct: 89, memPct: 86, diskPct: 74 },
    { name: "pg-patroni-primary", role: "PostgreSQL 16.4 HA", status: "healthy", cpuPct: 48, memPct: 73, diskPct: 58 },
    { name: "redis-sentinel-cluster", role: "Cache & Job Queue", status: "healthy", cpuPct: 34, memPct: 49, diskPct: 28 },
    { name: "registry-meta-01..02", role: "Container Registry", status: "degraded", cpuPct: 67, memPct: 76, diskPct: 66 },
  ],
}

export const ENGINEER_IMPACT_PROFILES: EngineerImpactProfile[] = [
  {
    id: 1, name: "박서연", handle: "@seoyeon.park", department: "프론트엔드팀", role: "Staff Engineer", avatarColor: "#1E4B7A",
    quadrant: "ace", productionImpactScore: 94, reviewCollabScore: 91, prodDeploys30d: 28, mergedMRs30d: 34,
    reviewsGiven30d: 46, avgReviewResponseHr: 2.1, codeSurvivalPct: 96.4, tinyCommitRatioPct: 6, rubberStampPct: 4,
    afterHoursPct: 14, netLinesDelta: 1240, statusNote: "핵심 에이스", primaryService: "frontend/web-console",
  },
  {
    id: 2, name: "이준호", handle: "@junho.lee", department: "플랫폼팀", role: "Principal SRE", avatarColor: "#0EA5E9",
    quadrant: "ace", productionImpactScore: 88, reviewCollabScore: 95, prodDeploys30d: 24, mergedMRs30d: 29,
    reviewsGiven30d: 58, avgReviewResponseHr: 1.8, codeSurvivalPct: 97.2, tinyCommitRatioPct: 5, rubberStampPct: 2,
    afterHoursPct: 22, netLinesDelta: -840, statusNote: "핵심 에이스 · 리뷰 1위", primaryService: "platform/gateway-api",
  },
  {
    id: 3, name: "김도현", handle: "@dohyun.kim", department: "결제플랫폼팀", role: "Senior Backend", avatarColor: "#10B981",
    quadrant: "ace", productionImpactScore: 91, reviewCollabScore: 76, prodDeploys30d: 22, mergedMRs30d: 31,
    reviewsGiven30d: 32, avgReviewResponseHr: 4.3, codeSurvivalPct: 93.8, tinyCommitRatioPct: 9, rubberStampPct: 7,
    afterHoursPct: 29, netLinesDelta: 2480, statusNote: "번아웃 주의 (야근 29%)", primaryService: "backend/payment-service",
  },
  {
    id: 4, name: "최민지", handle: "@minji.choi", department: "커머스백엔드팀", role: "Tech Lead", avatarColor: "#F59E0B",
    quadrant: "hero", productionImpactScore: 66, reviewCollabScore: 93, prodDeploys30d: 14, mergedMRs30d: 19,
    reviewsGiven30d: 52, avgReviewResponseHr: 2.9, codeSurvivalPct: 95.1, tinyCommitRatioPct: 7, rubberStampPct: 3,
    afterHoursPct: 12, netLinesDelta: -420, statusNote: "언성 히어로 (멘토·리뷰)", primaryService: "backend/order-service",
  },
  {
    id: 5, name: "강태훈", handle: "@taehoon.kang", department: "SRE팀", role: "Infra Architect", avatarColor: "#14B8A6",
    quadrant: "hero", productionImpactScore: 62, reviewCollabScore: 86, prodDeploys30d: 16, mergedMRs30d: 18,
    reviewsGiven30d: 44, avgReviewResponseHr: 2.4, codeSurvivalPct: 98.1, tinyCommitRatioPct: 4, rubberStampPct: 3,
    afterHoursPct: 31, netLinesDelta: -1120, statusNote: "심야 온콜 · 레거시 정리", primaryService: "platform/infra-terraform",
  },
  {
    id: 6, name: "오현우", handle: "@hyunwoo.oh", department: "보안엔지니어링팀", role: "Security Lead", avatarColor: "#E11D48",
    quadrant: "hero", productionImpactScore: 54, reviewCollabScore: 84, prodDeploys30d: 11, mergedMRs30d: 14,
    reviewsGiven30d: 41, avgReviewResponseHr: 3.5, codeSurvivalPct: 97.6, tinyCommitRatioPct: 5, rubberStampPct: 1,
    afterHoursPct: 9, netLinesDelta: 310, statusNote: "보안 게이트 수호자", primaryService: "platform/auth-service",
  },
  {
    id: 7, name: "정우성", handle: "@woosung.jung", department: "데이터엔지니어링팀", role: "ML Engineer", avatarColor: "#8B5CF6",
    quadrant: "solo", productionImpactScore: 84, reviewCollabScore: 38, prodDeploys30d: 19, mergedMRs30d: 26,
    reviewsGiven30d: 11, avgReviewResponseHr: 14.2, codeSurvivalPct: 86.5, tinyCommitRatioPct: 18, rubberStampPct: 12,
    afterHoursPct: 19, netLinesDelta: 4120, statusNote: "솔로 빌더 (리뷰 참여 확대 권장)", primaryService: "data/feature-store",
  },
  {
    id: 8, name: "윤재혁", handle: "@jaehyuk.yoon", department: "검색플랫폼팀", role: "Rust Engineer", avatarColor: "#F97316",
    quadrant: "solo", productionImpactScore: 79, reviewCollabScore: 44, prodDeploys30d: 15, mergedMRs30d: 21,
    reviewsGiven30d: 14, avgReviewResponseHr: 11.6, codeSurvivalPct: 91.2, tinyCommitRatioPct: 11, rubberStampPct: 8,
    afterHoursPct: 16, netLinesDelta: 1590, statusNote: "단독 코어 개발 집중", primaryService: "backend/search-indexer",
  },
  {
    id: 9, name: "한지윤", handle: "@jiyun.han", department: "모바일팀", role: "iOS Lead", avatarColor: "#EC4899",
    quadrant: "ace", productionImpactScore: 81, reviewCollabScore: 78, prodDeploys30d: 14, mergedMRs30d: 24,
    reviewsGiven30d: 35, avgReviewResponseHr: 3.9, codeSurvivalPct: 94.5, tinyCommitRatioPct: 8, rubberStampPct: 5,
    afterHoursPct: 11, netLinesDelta: 890, statusNote: "모바일 릴리즈 리드", primaryService: "mobile/ios-app",
  },
  {
    id: 10, name: "송하은", handle: "@haeun.song", department: "프론트엔드팀", role: "Design Systems", avatarColor: "#2B5C8F",
    quadrant: "ace", productionImpactScore: 74, reviewCollabScore: 72, prodDeploys30d: 18, mergedMRs30d: 22,
    reviewsGiven30d: 29, avgReviewResponseHr: 4.1, codeSurvivalPct: 95.8, tinyCommitRatioPct: 7, rubberStampPct: 4,
    afterHoursPct: 8, netLinesDelta: -2160, statusNote: "코드 다이어트 1위 (-2,160줄)", primaryService: "frontend/design-system",
  },
  {
    id: 11, name: "배성민", handle: "@sungmin.bae", department: "데이터엔지니어링팀", role: "Developer", avatarColor: "#64748B",
    quadrant: "quiet", productionImpactScore: 22, reviewCollabScore: 19, prodDeploys30d: 1, mergedMRs30d: 3,
    reviewsGiven30d: 2, avgReviewResponseHr: 26.4, codeSurvivalPct: 82.0, tinyCommitRatioPct: 42, rubberStampPct: 35,
    afterHoursPct: 2, netLinesDelta: 140, statusNote: "신규 온보딩 · 확인 필요", primaryService: "data/etl-pipelines",
  },
  {
    id: 12, name: "임현석", handle: "@hyunseok.lim", department: "커머스백엔드팀", role: "Developer", avatarColor: "#94A3B8",
    quadrant: "quiet", productionImpactScore: 14, reviewCollabScore: 16, prodDeploys30d: 0, mergedMRs30d: 1,
    reviewsGiven30d: 3, avgReviewResponseHr: 38.5, codeSurvivalPct: 79.0, tinyCommitRatioPct: 54, rubberStampPct: 62,
    afterHoursPct: 0, netLinesDelta: 48, statusNote: "최근 14일 머지 0건 (인수인계·퇴사 예정)", primaryService: "backend/order-service",
  },
  {
    id: 13, name: "장민호", handle: "@minho.jang", department: "검색플랫폼팀", role: "Developer", avatarColor: "#78716C",
    quadrant: "quiet", productionImpactScore: 28, reviewCollabScore: 24, prodDeploys30d: 2, mergedMRs30d: 4,
    reviewsGiven30d: 5, avgReviewResponseHr: 29.0, codeSurvivalPct: 81.4, tinyCommitRatioPct: 48, rubberStampPct: 55,
    afterHoursPct: 3, netLinesDelta: 220, statusNote: "허수 커밋·도장찍기 비율 높음", primaryService: "backend/search-indexer",
  },
]

export const TEAM_PRODUCTION_METRICS: TeamProductionMetric[] = [
  {
    team: "플랫폼 · SRE팀", members: 11, prodImpactScore: 93, weeklyDeploys: 31, changeFailurePct: 2.1,
    codeSurvivalPct: 97.4, avgLeadTimeHr: 9.2, mix: { feat: 36, fix: 18, refactor: 16, infra: 30 },
  },
  {
    team: "프론트엔드팀", members: 12, prodImpactScore: 90, weeklyDeploys: 28, changeFailurePct: 3.4,
    codeSurvivalPct: 95.9, avgLeadTimeHr: 11.4, mix: { feat: 58, fix: 19, refactor: 18, infra: 5 },
  },
  {
    team: "결제플랫폼팀", members: 9, prodImpactScore: 86, weeklyDeploys: 19, changeFailurePct: 4.8,
    codeSurvivalPct: 93.6, avgLeadTimeHr: 14.8, mix: { feat: 48, fix: 29, refactor: 15, infra: 8 },
  },
  {
    team: "커머스백엔드팀", members: 14, prodImpactScore: 81, weeklyDeploys: 22, changeFailurePct: 5.2,
    codeSurvivalPct: 92.1, avgLeadTimeHr: 16.5, mix: { feat: 44, fix: 34, refactor: 14, infra: 8 },
  },
  {
    team: "데이터 · ML팀", members: 10, prodImpactScore: 76, weeklyDeploys: 14, changeFailurePct: 7.4,
    codeSurvivalPct: 88.3, avgLeadTimeHr: 21.2, mix: { feat: 52, fix: 24, refactor: 10, infra: 14 },
  },
  {
    team: "모바일팀", members: 10, prodImpactScore: 79, weeklyDeploys: 8, changeFailurePct: 3.9,
    codeSurvivalPct: 94.7, avgLeadTimeHr: 18.0, mix: { feat: 54, fix: 26, refactor: 16, infra: 4 },
  },
]

export const BUS_FACTOR_RISKS: BusFactorRisk[] = [
  {
    projectPath: "data/feature-store", ownerName: "정우성", ownerDept: "데이터엔지니어링팀",
    ownershipPct: 86, activeContributors: 2, riskLevel: "high",
    note: "최근 6개월 핵심 피처 서빙 커밋의 86%가 1인 집중 — 교차 리뷰 및 페어링 권장",
  },
  {
    projectPath: "backend/search-indexer", ownerName: "윤재혁", ownerDept: "검색플랫폼팀",
    ownershipPct: 81, activeContributors: 2, riskLevel: "high",
    note: "Rust 형태소 파서 코어 유지보수 인원 1명 — 부재 시 긴급 핫픽스 지연 위험",
  },
  {
    projectPath: "mobile/ios-app", ownerName: "한지윤", ownerDept: "모바일팀",
    ownershipPct: 68, activeContributors: 3, riskLevel: "medium",
    note: "릴리즈 자동화·서명 파이프라인 권한이 리드 1인에게 편중",
  },
]

export const WEEKLY_AWARDS = [
  {
    badge: "프로덕션 MVP",
    winner: "박서연",
    dept: "프론트엔드팀",
    metric: "임팩트 94점 · 코드 생존율 96.4%",
    desc: "이번 달 프로덕션 배포 28건 무롤백 달성",
    tone: "accent" as const,
  },
  {
    badge: "리뷰 소방수",
    winner: "이준호",
    dept: "플랫폼팀",
    metric: "리뷰 58건 · 평균 응답 1.8시간",
    desc: "전사 MR 병목을 가장 빠르게 해소한 핵심 리뷰어",
    tone: "info" as const,
  },
  {
    badge: "코드 청소부",
    winner: "송하은",
    dept: "프론트엔드팀",
    metric: "순 삭제 -2,160줄",
    desc: "레거시 스타일과 중복 컴포넌트를 대거 제거해 번들 경량화",
    tone: "success" as const,
  },
  {
    badge: "심야의 수호자",
    winner: "강태훈",
    dept: "SRE팀",
    metric: "S1 트래픽 분산 · MTTR 26분",
    desc: "야간 Gitaly 장애 초동 대응 및 무중단 우회 조치 완료",
    tone: "warning" as const,
  },
]
