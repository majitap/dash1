import React, { useState } from "react"
import { CommandPalette } from "./components/layout/CommandPalette"
import { Sidebar } from "./components/layout/Sidebar"
import { ToastStack } from "./components/layout/ToastStack"
import { TopHeader } from "./components/layout/TopHeader"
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
  const { activePage } = useDash()
  const [mobileOpen, setMobileOpen] = useState(false)

  const renderView = () => {
    switch (activePage) {
      case "overview":
        return <OverviewView />
      case "pipelines":
        return <PipelinesView />
      case "runners":
        return <RunnersView />
      case "incidents":
        return <IncidentsView />
      case "impact":
        return <ImpactRadarView />
      case "commits":
        return <CommitsView />
      case "merge-requests":
        return <MergeRequestsView />
      case "projects":
        return <ProjectsView />
      case "users-access":
        return <UsersAccessView />
      case "security-audit":
        return <SecurityAuditView />
      case "storage-upgrade":
        return <StorageUpgradeView />
      default:
        return <OverviewView />
    }
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader onOpenMobile={() => setMobileOpen(true)} />
        <main className="flex-1 mx-auto w-full max-w-[1480px] px-4 sm:px-6 lg:px-8 py-6 pb-14">
          {renderView()}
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
