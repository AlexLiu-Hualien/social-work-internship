export type EditLock = {
  lockedBy: string
  lockedByName: string
  lockedAt: number // ms
  ttlMs: number
}

export type SocialWorkField =
  | "兒童"
  | "青少年與學校"
  | "婦女與家庭"
  | "老人"
  | "身心障礙"
  | "一般醫療"
  | "精神醫療"
  | "其他"

export type Organization = {
  id: string
  name: string
  address: string
  contactEmail: string
  description: string

  // 有/無 資訊
  hasQualifiedSocialWorker2y: boolean
  hadGenderIncidentIn2y: boolean
  hadMajorOccupationalAccidentIn2y: boolean

  // 新增：社工領域（下拉選）
  socialWorkField?: SocialWorkField

  // 新增：計劃書收件截止日期（YYYY-MM-DD）
  proposalDeadline?: string | null

  lastEditedBy?: string
  lastEditedByName?: string
  lastEditedAt?: number
  lock?: EditLock | null
}

export type User = {
  id: string
  name: string
  email: string
  role: "student" | "teacher" | "admin"
  approved?: boolean
  passwordSalt?: string
  passwordHash?: string
}

export type Registration = {
  orgId: string
  confirmed?: boolean
}

export type NotificationItem = {
  id: string
  orgId: string
  orgName: string
  recipients: string[] // emails
  diff: { field: string; before: string; after: string }[]
  createdAt: number
}

export type AppState = {
  users: User[]
  orgs: Organization[]
  registrations: Record<string, Registration | undefined> // studentId -> registration
  notifications: NotificationItem[]
}
