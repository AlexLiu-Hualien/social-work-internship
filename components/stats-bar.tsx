"use client"

import { Card } from "@/components/ui/card"
import { useStore } from "@/lib/datastore"

export function StatsBar() {
  const { orgs, registrations } = useStore((s) => ({
    orgs: s.orgs,
    registrations: s.registrations,
  }))

  const studentsCount = new Set(Object.keys(registrations)).size
  const totalRegs = Object.keys(registrations).length

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <Card className="p-3">
        <div className="text-sm text-muted-foreground">機構數</div>
        <div className="text-2xl font-semibold">{orgs.length}</div>
      </Card>
      <Card className="p-3">
        <div className="text-sm text-muted-foreground">登記學生數</div>
        <div className="text-2xl font-semibold">{studentsCount}</div>
      </Card>
      <Card className="p-3">
        <div className="text-sm text-muted-foreground">總登記筆數</div>
        <div className="text-2xl font-semibold">{totalRegs}</div>
      </Card>
      <Card className="p-3">
        <div className="text-sm text-muted-foreground">尚未分配（未最終確認）</div>
        <div className="text-2xl font-semibold">
          {
            Object.values(registrations).filter((r) => r && r.confirmed !== true)
              .length
          }
        </div>
      </Card>
    </div>
  )
}
