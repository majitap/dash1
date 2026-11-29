import React, { useState } from "react"
import { CommandPalette } from "./components/layout/CommandPalette"
import { Sidebar } from "./components/layout/Sidebar"
import { ToastStack } from "./components/layout/ToastStack"
import { TopHeader } from "./components/layout/TopHeader"
import { HubTabs } from "./components/ui/Primitives"
import { DashProvider, useDash } from "./store/DashContext"
import { CommitsView } from "./views/CommitsView"
import { ImpactRadarView } from "./views/ImpactRadarView"
import { IncidentsView } from "./views/IncidentsView"
import { MergeRequestsView } from "./views/MergeRequestsView"
import { OverviewView } from "./views/OverviewView"
import { PipelinesView } from "./views/PipelinesView"
import { ProjectsView } from "./views/ProjectsView"
import { RunnersView } from "./views/RunnersView"
import { SecurityAuditView } from "./views/SecurityAuditView"
import { StorageUpgradeView } from "./views/StorageUpgradeView"
import { UsersAccessView } from "./views/UsersAccessView"

function Shell() {
  const { activeHub, activeSubTab, setSubTab, incidents, runners, pipelines, mrs, accessRequests, vulnerabilities } =
    useDash()
  const [mobileOpen, setMobileOpen] = useState(false)

  const openIncidentsCount = incidents.filter((i) => i.status !== "resolved").length
  const pausedOrOfflineRunners = runners.filter((r) => r.status !== "online").length
  const failedPipelinesCount = pipelines.filter((p) => p.status === "failed").length
  const openMRCount = mrs.filter((m) => m.status === "open").length
  const pendingAccessCount = accessRequests.filter((r) => r.status === "pending").length
  const openVulnCount = vulnerabilities.filter((v) => v.status !== "resolved").length

  const renderHub = () => {
    switch (activeHub) {
      case "overview":
        return <OverviewView />

      case "infra": {
        const tab = ["incidents", "runners", "storage"].includes(activeSubTab) ? activeSubTab : "incidents"
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                인프라 · 장애
              </h1>
              <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
                실시간 장애 대응, 러너 클러스터 제어, 스토리지 및 업그레이드 관리
              </p>
            </div>
            <HubTabs
              value={tab}
              onChange={setSubTab}
              tabs={[
                { value: "incidents", label: "인시던트 · SLA", count: openIncidentsCount },
                { value: "runners", label: "러너 클러스터", count: pausedOrOfflineRunners },
                { value: "storage", label: "스토리지 · 업그레이드" },
              ]}
            />
            {tab === "incidents" && <IncidentsView />}
            {tab === "runners" && <RunnersView />}
            {tab === "storage" && <StorageUpgradeView />}
          </div>
        )
      }

      case "cicd": {
        const tab = ["pipelines", "mrs", "projects"].includes(activeSubTab) ? activeSubTab : "pipelines"
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                CI/CD · 코드
              </h1>
              <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
                파이프라인 실행·DAG 로그, 코드 리뷰 대기열, 전사 저장소 현황
              </p>
            </div>
            <HubTabs
              value={tab}
              onChange={setSubTab}
              tabs={[
                { value: "pipelines", label: "파이프라인", count: failedPipelinesCount },
                { value: "mrs", label: "머지 리퀘스트", count: openMRCount },
                { value: "projects", label: "프로젝트" },
              ]}
            />
            {tab === "pipelines" && <PipelinesView />}
            {tab === "mrs" && <MergeRequestsView />}
            {tab === "projects" && <ProjectsView />}
          </div>
        )
      }

      case "team": {
        const tab = ["impact", "commits"].includes(activeSubTab) ? activeSubTab : "impact"
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                팀 · 생산성
              </h1>
              <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
                팀·개인 프로덕션 기여도, 활동 4사분면, 저활동·허수 감지기 및 커밋 패턴
              </p>
            </div>
            <HubTabs
              value={tab}
              onChange={setSubTab}
              tabs={[
                { value: "impact", label: "생산성 · 기여 레이더" },
                { value: "commits", label: "커밋 리더보드 · 패턴" },
              ]}
            />
            {tab === "impact" && <ImpactRadarView />}
            {tab === "commits" && <CommitsView />}
          </div>
        )
      }

      case "governance": {
        const tab = ["users-access", "security-audit"].includes(activeSubTab) ? activeSubTab : "users-access"
        return (
          <div className="space-y-6">
            <div>
              <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                보안 · 권한
              </h1>
              <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
                2인 접근 권한 결재, 계정·2FA 준수, 취약점 스캐너 및 감사 로그
              </p>
            </div>
            <HubTabs
              value={tab}
              onChange={setSubTab}
              tabs={[
                { value: "users-access", label: "사용자 · 권한 결재", count: pendingAccessCount },
                { value: "security-audit", label: "보안 · 감사 로그", count: openVulnCount },
              ]}
            />
            {tab === "users-access" && <UsersAccessView />}
            {tab === "security-audit" && <SecurityAuditView />}
          </div>
        )
      }

      default:
        return <OverviewView />
    }
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 mx-auto w-full max-w-[1240px] px-5 sm:px-8 py-7 pb-20">
          {renderHub()}
        </main>
      </div>
      <CommandPalette />
      <ToastStack />
    </div>
  )
}

export default function App() {
  return (
    <DashProvider>
      <Shell />
    </DashProvider>
  )
}
