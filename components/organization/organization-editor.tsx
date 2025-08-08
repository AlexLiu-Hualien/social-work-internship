"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Info, Calendar } from 'lucide-react'
import { useAuth } from "../auth-context"
import {
  type Organization,
  acquireLock,
  releaseLock,
  updateOrganization,
  useStore,
} from "@/lib/datastore"
import { toast } from "@/hooks/use-toast"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SocialWorkField } from "@/lib/types"

type Props = {
  org: Organization
  onClose: () => void
}

const FIELD_OPTIONS: SocialWorkField[] = [
  "兒童",
  "青少年與學校",
  "婦女與家庭",
  "老人",
  "身心障礙",
  "一般醫療",
  "精神醫療",
  "其他",
]

export function OrganizationEditor({ org, onClose }: Props) {
  const { session } = useAuth()
  const current = useStore((s) => s.orgs.find((o) => o.id === org.id))
  const [name, setName] = useState(current?.name || "")
  const [address, setAddress] = useState(current?.address || "")
  const [email, setEmail] = useState(current?.contactEmail || "")
  const [desc, setDesc] = useState(current?.description || "")
  const [deadline, setDeadline] = useState<string>(current?.proposalDeadline || "")
  const [field, setField] = useState<SocialWorkField>(current?.socialWorkField || "其他")
  const [hasSW2Y, setHasSW2Y] = useState<boolean>(!!current?.hasQualifiedSocialWorker2y)
  const [hadGender, setHadGender] = useState<boolean>(!!current?.hadGenderIncidentIn2y)
  const [hadAccident, setHadAccident] = useState<boolean>(!!current?.hadMajorOccupationalAccidentIn2y)

  const lockedByOther = !!current?.lock?.lockedBy && current.lock.lockedBy !== session?.userId

  useEffect(() => {
    if (!session) return
    const ok = acquireLock(org.id, session)
    if (!ok) {
      toast({ description: `${current?.lock?.lockedByName || "其他使用者"} 正在編輯中` })
    }

    const onBeforeUnload = () => {
      releaseLock(org.id, session.userId, true)
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => {
      releaseLock(org.id, session.userId)
      window.removeEventListener("beforeunload", onBeforeUnload)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [org.id, session?.userId])

  useEffect(() => {
    setName(current?.name || "")
    setAddress(current?.address || "")
    setEmail(current?.contactEmail || "")
    setDesc(current?.description || "")
    setDeadline(current?.proposalDeadline || "")
    setField((current?.socialWorkField as SocialWorkField) || "其他")
    setHasSW2Y(!!current?.hasQualifiedSocialWorker2y)
    setHadGender(!!current?.hadGenderIncidentIn2y)
    setHadAccident(!!current?.hadMajorOccupationalAccidentIn2y)
  }, [
    current?.name,
    current?.address,
    current?.contactEmail,
    current?.description,
    current?.proposalDeadline,
    current?.socialWorkField,
    current?.hasQualifiedSocialWorker2y,
    current?.hadGenderIncidentIn2y,
    current?.hadMajorOccupationalAccidentIn2y,
  ])

  const disabled = lockedByOther

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            編輯機構
            {current?.lock?.lockedBy && (
              <Badge variant={lockedByOther ? "destructive" : "secondary"} className="text-xs">
                <Info className="h-3.5 w-3.5 mr-1" />
                {lockedByOther ? `${current.lock.lockedByName} 正在編輯中` : "已取得鎖定"}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">機構名稱</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} disabled={disabled} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">地址</Label>
              <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} disabled={disabled} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">聯絡 Email</Label>
              <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={disabled} />
            </div>

            {/* 新增：社工領域（在聯絡 Email 後面） */}
            <div className="space-y-2">
              <Label>社工領域</Label>
              <Select value={field} onValueChange={(v) => setField(v as SocialWorkField)}>
                <SelectTrigger>
                  <SelectValue placeholder="選擇領域" />
                </SelectTrigger>
                <SelectContent>
                  {FIELD_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="desc">描述</Label>
              <Textarea id="desc" value={desc} onChange={(e) => setDesc(e.target.value)} disabled={disabled} />
            </div>
          </div>

          {/* 計劃書收件截止日期 */}
          <div className="space-y-2">
            <Label htmlFor="deadline" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              計劃書收件截止日期
            </Label>
            <Input
              id="deadline"
              type="date"
              value={deadline || ""}
              onChange={(e) => setDeadline(e.target.value)}
              disabled={disabled}
            />
            <div className="text-xs text-muted-foreground">格式：YYYY-MM-DD，留空表示未設定。</div>
          </div>

          {/* 資格與風險（有/無 單選） */}
          <div className="border-t pt-3">
            <div className="text-sm font-medium mb-2">資格與風險</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>是否有兩年以上資歷的合格社工</Label>
                <RadioGroup
                  className="flex items-center gap-6"
                  value={hasSW2Y ? "yes" : "no"}
                  onValueChange={(v) => setHasSW2Y(v === "yes")}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem id="sw-yes" value="yes" disabled={disabled} />
                    <Label htmlFor="sw-yes" className="font-normal">有</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem id="sw-no" value="no" disabled={disabled} />
                    <Label htmlFor="sw-no" className="font-normal">無</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>兩年內是否有發生性平事件</Label>
                <RadioGroup
                  className="flex items-center gap-6"
                  value={hadGender ? "yes" : "no"}
                  onValueChange={(v) => setHadGender(v === "yes")}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem id="gender-yes" value="yes" disabled={disabled} />
                    <Label htmlFor="gender-yes" className="font-normal">有</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem id="gender-no" value="no" disabled={disabled} />
                    <Label htmlFor="gender-no" className="font-normal">無</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label>兩年內是否有發生重大職災</Label>
                <RadioGroup
                  className="flex items-center gap-6"
                  value={hadAccident ? "yes" : "no"}
                  onValueChange={(v) => setHadAccident(v === "yes")}
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem id="acc-yes" value="yes" disabled={disabled} />
                    <Label htmlFor="acc-yes" className="font-normal">有</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem id="acc-no" value="no" disabled={disabled} />
                    <Label htmlFor="acc-no" className="font-normal">無</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>
              關閉
            </Button>
            <Button
              disabled={disabled}
              onClick={() => {
                if (!session) return
                updateOrganization(
                  org.id,
                  {
                    name,
                    address,
                    contactEmail: email,
                    description: desc,
                    proposalDeadline: deadline || null,
                    socialWorkField: field,
                    hasQualifiedSocialWorker2y: hasSW2Y,
                    hadGenderIncidentIn2y: hadGender,
                    hadMajorOccupationalAccidentIn2y: hadAccident,
                  },
                  session
                )
                toast({ description: "已儲存並發送通知（見通知中心）" })
                onClose()
              }}
            >
              儲存
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
