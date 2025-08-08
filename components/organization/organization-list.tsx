"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Plus, Users, Pencil, Trash2, CheckCircle2, Info, AlertTriangle, Calendar, Tag } from 'lucide-react'
import { OrganizationEditor } from "./organization-editor"
import { useAuth } from "../auth-context"
import {
  useStore,
  type Organization,
  createOrganization,
  deleteOrganization,
  registerForOrg,
  unregisterFromOrg,
} from "@/lib/datastore"
import { cn } from "@/lib/utils"
import { toast } from "@/hooks/use-toast"

type Props = {
  mode?: "manage" | "register"
}

export function OrganizationList({ mode = "manage" }: Props) {
  const { session } = useAuth()
  const { orgs, registrations, users } = useStore((s) => ({
    orgs: s.orgs,
    registrations: s.registrations,
    users: s.users,
  }))
  const [query, setQuery] = useState("")
  const [editing, setEditing] = useState<Organization | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return orgs
    return orgs.filter((o) =>
      [o.name, o.address, o.contactEmail, o.description, o.proposalDeadline || "", o.socialWorkField || ""].some(
        (f) => (f || "").toLowerCase().includes(q)
      )
    )
  }, [query, orgs])

  const myReg = session ? registrations[session.userId] : undefined

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input placeholder="搜尋機構（名稱、地址、Email、描述、領域、截止日）" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button onClick={() => setQuery("")} variant="outline">
          清除
        </Button>
        {mode === "manage" && (
          <Button
            className="ml-auto"
            onClick={() => {
              const o = createOrganization(
                {
                  name: "新機構",
                  address: "",
                  contactEmail: "",
                  description: "",
                },
                session!
              )
              setEditing(o)
            }}
          >
            <Plus className="h-4 w-4 mr-1" />
            新增機構
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((o) => {
          const registrants = Object.entries(registrations)
            .filter(([, r]) => r?.orgId === o.id)
            .map(([sid]) => sid)
          const registrantNames = registrants.map((sid) => users.find((u) => u.id === sid)?.name || sid)

          return (
            <Card key={o.id} className="relative">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      {o.name}
                      {o.lock?.lockedBy && (
                        <Badge variant="destructive" className="text-xs">
                          <Info className="h-3.5 w-3.5 mr-1" />
                          {o.lock.lockedByName} 正在編輯中
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {o.address || "尚未填寫地址"}
                    </CardDescription>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <div>最後編輯：{o.lastEditedByName || "—"}</div>
                    <div>{o.lastEditedAt ? new Date(o.lastEditedAt).toLocaleString() : "—"}</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm text-neutral-700">{o.description || "尚未填寫描述"}</div>

                {/* 截止日期與社工領域 */}
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span>收件截止：</span>
                    <span className="font-medium">{o.proposalDeadline || "未設定"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    <span>社工領域：</span>
                    <Badge variant="secondary">{o.socialWorkField || "其他"}</Badge>
                  </div>
                </div>

                {/* 資格與風險標示 */}
                <div className="flex flex-wrap gap-2">
                  <Badge variant={o.hasQualifiedSocialWorker2y ? "secondary" : "outline"}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                    具合格社工（2年以上）：{o.hasQualifiedSocialWorker2y ? "是" : "否"}
                  </Badge>
                  {o.hadGenderIncidentIn2y ? (
                    <Badge variant="destructive">
                      <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                      近兩年曾發生性平事件
                    </Badge>
                  ) : (
                    <Badge variant="outline">性平事件：否</Badge>
                  )}
                  {o.hadMajorOccupationalAccidentIn2y ? (
                    <Badge variant="destructive">
                      <AlertTriangle className="h-3.5 w-3.5 mr-1" />
                      近兩年曾發生重大職災
                    </Badge>
                  ) : (
                    <Badge variant="outline">重大職災：否</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4" />
                  <span>登記人數：</span>
                  <Badge variant="secondary">{registrants.length}</Badge>
                  <span className="ml-2 text-muted-foreground">
                    {registrantNames.length > 0 ? registrantNames.join("、") : "尚無人登記"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {mode === "manage" && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => setEditing(o)}
                        variant={o.lock?.lockedBy && o.lock.lockedBy !== session?.userId ? "secondary" : "default"}
                        disabled={!!o.lock?.lockedBy && o.lock.lockedBy !== session?.userId}
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        編輯
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const ok = confirm(`確定要刪除「${o.name}」？`)
                          if (!ok) return
                          deleteOrganization(o.id, session!)
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        刪除
                      </Button>
                    </>
                  )}

                  {mode === "register" && session?.role === "student" && (
                    <>
                      {myReg?.orgId === o.id ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            unregisterFromOrg(session.userId, session!)
                            toast({ description: "已取消登記" })
                          }}
                        >
                          取消登記
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className={cn("", !!myReg?.orgId && "opacity-60 cursor-not-allowed")}
                          onClick={() => {
                            const already = myReg?.orgId
                            if (already && already !== o.id) {
                              toast({ description: "每位學生限登記一個機構，請先取消原登記。" })
                              return
                            }
                            registerForOrg(session.userId, o.id)
                            toast({ description: `已登記「${o.name}」` })
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-1" />
                          登記
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {editing && <OrganizationEditor org={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
