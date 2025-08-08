"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "../auth-context"
import { useStore, confirmStudentAssignment, unregisterFromOrg, approveUser, removeUser, removeStudent } from "@/lib/datastore"
import { ShieldCheck, Check, X, FileDown, Trash2 } from 'lucide-react'
import { toast } from "@/hooks/use-toast"
import * as XLSX from "xlsx"

export function AdminPanel() {
  const { session } = useAuth()
  const { users, registrations, orgs } = useStore((s) => ({
    users: s.users,
    registrations: s.registrations,
    orgs: s.orgs,
  }))

  // 權限守門：僅老師/管理員
  if (!session || session.role === "student") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>管理與確認</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          僅限老師與管理員使用此頁面。
        </CardContent>
      </Card>
    )
  }

  const students = useMemo(() => users.filter((u) => u.role === "student"), [users])
  const pendingTeachers = useMemo(
    () => users.filter((u) => u.role === "teacher" && u.approved === false),
    [users]
  )

  const exportRows = useMemo(() => {
    return students
      .map((s) => {
        const reg = registrations[s.id]
        if (!reg?.orgId) return null
        const org = orgs.find((o) => o.id === reg.orgId)
        return {
          "學生姓名": s.name,
          "機構全稱": org?.name || "",
          "領域": org?.socialWorkField || "",
          "機構地址": org?.address || "",
          "計劃書截止日期": org?.proposalDeadline || "",
        }
      })
      .filter(Boolean) as Array<Record<string, string>>
  }, [students, registrations, orgs])

  function handleExport() {
    try {
      const headers = ["學生姓名", "機構全稱", "領域", "機構地址", "計劃書截止日期"] as const
      const ws = XLSX.utils.json_to_sheet(exportRows, { header: headers as unknown as string[] })
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, "登記狀況")
      const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" })
      const blob = new Blob([wbout], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      })
      const date = new Date().toISOString().slice(0, 10)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `登記狀況_${date}.xlsx`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error("Export failed:", err)
      toast({ description: "匯出失敗，請稍後再試。" })
    }
  }

  return (
    <div className="space-y-6">
      {session?.role === "admin" && (
        <Card>
          <CardHeader>
            <CardTitle>帳號審核（老師）</CardTitle>
          </CardHeader>
          <CardContent>
            {pendingTeachers.length === 0 ? (
              <div className="text-sm text-muted-foreground">目前沒有待審核的老師帳號</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>姓名</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>狀態</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingTeachers.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium">{t.name}</TableCell>
                        <TableCell>{t.email}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">待核可</Badge>
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              approveUser(t.id)
                              toast({ description: `已核可老師帳號：${t.name}` })
                            }}
                          >
                            <Check className="h-4 w-4 mr-1" />
                            核可
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              removeUser(t.id)
                              toast({ description: `已刪除申請：${t.name}` })
                            }}
                          >
                            <X className="h-4 w-4 mr-1" />
                            刪除
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>學生名單與最終分配確認</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={exportRows.length === 0}
              aria-label="匯出登記狀況 Excel"
              title="匯出 Excel"
            >
              <FileDown className="h-4 w-4 mr-2" />
              匯出 Excel
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>學生</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>目前登記機構</TableHead>
                  <TableHead>狀態</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s) => {
                  const reg = registrations[s.id]
                  const org = orgs.find((o) => o.id === reg?.orgId)
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.email}</TableCell>
                      <TableCell>{org?.name || "—"}</TableCell>
                      <TableCell>
                        {reg?.confirmed ? (
                          <Badge variant="default">已確認</Badge>
                        ) : reg?.orgId ? (
                          <Badge variant="secondary">待確認</Badge>
                        ) : (
                          <Badge variant="outline">未登記</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!reg?.orgId || reg?.confirmed}
                          onClick={() => {
                            if (!reg?.orgId) return
                            confirmStudentAssignment(s.id, reg.orgId, session!)
                            toast({ description: `已確認 ${s.name} 分配至「${org?.name}」` })
                          }}
                        >
                          <ShieldCheck className="h-4 w-4 mr-1" />
                          最終確認
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={!reg?.orgId}
                          onClick={() => {
                            unregisterFromOrg(s.id, session!)
                            toast({ description: `已為 ${s.name} 取消登記` })
                          }}
                        >
                          取消登記
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            const ok = confirm(`確定要刪除學生帳號「${s.name}」？此動作無法復原。`)
                            if (!ok) return
                            removeStudent(s.id, session!)
                            toast({ description: `已刪除學生帳號：${s.name}` })
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          刪除帳號
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
