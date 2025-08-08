"use client"

import { useStore } from "@/lib/datastore"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export function NotificationsPanel() {
  const { notifications } = useStore((s) => ({ notifications: s.notifications }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>通知中心（模擬 Email 記錄）</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {notifications.length === 0 && <div className="text-sm text-muted-foreground">目前沒有通知</div>}
        {notifications
          .slice()
          .reverse()
          .map((n) => (
            <div key={n.id} className="rounded-md border p-3 bg-white">
              <div className="flex items-center justify-between">
                <div className="font-medium">機構資訊異動通知</div>
                <div className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              <div className="mt-1 text-sm">
                機構：<span className="font-semibold">{n.orgName}</span>
              </div>
              <div className="mt-2">
                <div className="text-xs text-muted-foreground mb-1">收件人：</div>
                <div className="flex flex-wrap gap-1">
                  {n.recipients.map((r) => (
                    <Badge key={r} variant="secondary">{r}</Badge>
                  ))}
                </div>
              </div>
              <div className="mt-3">
                <div className="text-xs text-muted-foreground mb-1">變更項目（前 → 後）：</div>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {n.diff.map((d, idx) => (
                    <li key={idx}>
                      <span className="font-medium">{d.field}</span>：{d.before || "（空）"} → {d.after || "（空）"}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
      </CardContent>
    </Card>
  )
}
