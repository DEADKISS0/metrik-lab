'use client'

import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { BugReportButton } from '@/components/shared/bug-report-button'
import { SidebarProvider, useSidebar } from '@/contexts/SidebarContext'

function DashboardShell({ children }: { children: React.ReactNode }) {
  const { width } = useSidebar()
  return (
    <div className="min-h-screen">
      <div className="app-bg" aria-hidden />
      <Sidebar />
      <div className="transition-all duration-300" style={{ paddingLeft: width }}>
        <Topbar />
        <main className="p-6 max-w-[1600px] mx-auto">{children}</main>
      </div>
      <BugReportButton />
    </div>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <DashboardShell>{children}</DashboardShell>
    </SidebarProvider>
  )
}
