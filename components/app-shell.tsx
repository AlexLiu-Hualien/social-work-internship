"use client"

import { useMemo, useState } from "react"
import { useAuth } from "./auth-context"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Building2, LogOut, ClipboardList, Bell, Users } from 'lucide-react'
import { OrganizationList } from "./organization/organization-list"
import { AdminPanel } from "./admin/admin-panel"
import { NotificationsPanel } from "./notifications/notifications-panel"
import { StatsBar } from "./stats-bar"

export function AppShell() {
  const { session, logout } = useAuth()
  const [tab, setTab] = useState<string>("orgs")

  const roleLabel = useMemo(() => {
    if (!session) return ""
    return session.role === "student" ? "學生" : session.role === "teacher" ? "老師" : "管理員"
  }, [session])

  const isStaff = session?.role !== "student"

  return (
    <div className="min-h-[100vh] flex flex-col">
      <header className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <Building2 className="h-5 w-5" />
          <div className="font-semibold">實習登記與分發系統（原型）</div>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">{session?.name}（{roleLabel}）</span>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4 mr-1" />
              登出
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 bg-neutral-50">
        <div className="max-w-6xl mx-auto px-4 py-4 space-y-4">
          <StatsBar />
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className={isStaff ? "grid grid-cols-4 w-full" : "grid grid-cols-3 w-full"}>
              <TabsTrigger value="orgs">
                <Building2 className="h-4 w-4 mr-2" />
                機構管理
              </TabsTrigger>
              <TabsTrigger value="registrations">
                <ClipboardList className="h-4 w-4 mr-2" />
                登記狀況
              </TabsTrigger>
              {isStaff && (
                <TabsTrigger value="admin">
                  <Users className="h-4 w-4 mr-2" />
                  管理與確認
                </TabsTrigger>
              )}
              <TabsTrigger value="notifications">
                <Bell className="h-4 w-4 mr-2" />
                通知中心
              </TabsTrigger>
            </TabsList>

            <TabsContent value="orgs" className="mt-4">
              <OrganizationList mode="manage" />
            </TabsContent>

            <TabsContent value="registrations" className="mt-4">
              <OrganizationList mode="register" />
            </TabsContent>

            {isStaff && (
              <TabsContent value="admin" className="mt-4">
                <AdminPanel />
              </TabsContent>
            )}

            <TabsContent value="notifications" className="mt-4">
              <NotificationsPanel />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  )
}
