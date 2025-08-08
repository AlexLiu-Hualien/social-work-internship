"use client"

import { useSyncExternalStore } from "react"
import {
  type AppState,
  type Organization,
  type User,
  type NotificationItem,
  type SocialWorkField,
} from "./types"
import { type Session } from "@/components/auth-context"

// --- Crypto helpers (browser) ---
async function sha256Hex(text: string): Promise<string> {
  const enc = new TextEncoder().encode(text)
  const buf = await crypto.subtle.digest("SHA-256", enc)
  const arr = Array.from(new Uint8Array(buf))
  return arr.map((b) => b.toString(16).padStart(2, "0")).join("")
}
function randomSaltHex(bytes = 16): string {
  const a = new Uint8Array(bytes)
  crypto.getRandomValues(a)
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("")
}

const BC_NAME = "internship-app/bc"
const LS_KEY = "internship-app/state"
const LOCK_TTL_MS = 90_000

type Listener = (s: AppState) => void

let listeners: Listener[] = []
let currentState: AppState = hydrate()

function subscribe(listener: Listener) {
  listeners.push(listener)
  return () => {
    listeners = listeners.filter((l) => l !== listener)
  }
}

function getSnapshot(): AppState {
  return currentState
}
function getServerSnapshot(): AppState {
  return currentState
}

function hydrate(): AppState {
  if (typeof window === "undefined") {
    return initialState()
  }
  const raw = localStorage.getItem(LS_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as AppState
      return migrate(parsed)
    } catch {
      return initialState()
    }
  }
  const init = initialState()
  localStorage.setItem(LS_KEY, JSON.stringify(init))
  return init
}

function migrate(s: AppState): AppState {
  const validFields: SocialWorkField[] = [
    "兒童",
    "青少年與學校",
    "婦女與家庭",
    "老人",
    "身心障礙",
    "一般醫療",
    "精神醫療",
    "其他",
  ]
  s.orgs = s.orgs.map((o: any) => {
    const hasQualifiedSocialWorker2y =
      typeof o.hasQualifiedSocialWorker2y === "boolean" ? o.hasQualifiedSocialWorker2y : false
    const hadGenderIncidentIn2y = typeof o.hadGenderIncidentIn2y === "boolean" ? o.hadGenderIncidentIn2y : false
    const hadMajorOccupationalAccidentIn2y =
      typeof o.hadMajorOccupationalAccidentIn2y === "boolean" ? o.hadMajorOccupationalAccidentIn2y : false
    const proposalDeadline =
      typeof o.proposalDeadline === "string" || o.proposalDeadline === null ? o.proposalDeadline : null
    const socialWorkField: SocialWorkField =
      validFields.includes(o.socialWorkField) ? o.socialWorkField : "其他"

    return {
      ...o,
      hasQualifiedSocialWorker2y,
      hadGenderIncidentIn2y,
      hadMajorOccupationalAccidentIn2y,
      proposalDeadline,
      socialWorkField,
    }
  })
  s.users = s.users.map((u) => ({ ...u, approved: u.approved ?? true }))
  return s
}

function initialUsers(): User[] {
  return [
    { id: "stu_1", name: "王同學", email: "stu1@example.com", role: "student", approved: true },
    { id: "stu_2", name: "李同學", email: "stu2@example.com", role: "student", approved: true },
    { id: "stu_3", name: "張同學", email: "stu3@example.com", role: "student", approved: true },
    { id: "t_admin", name: "實習行政老師", email: "admin-teacher@example.com", role: "teacher", approved: true },
    { id: "t_ta", name: "助教", email: "ta@example.com", role: "teacher", approved: true },
    { id: "admin_liu", name: "劉弘毅", email: "liu@example.com", role: "admin", approved: true },
  ]
}

function initialOrgs(): Organization[] {
  return [
    {
      id: "org_a",
      name: "陽光社福基金會",
      address: "台北市大安區仁愛路 1 段 100 號",
      contactEmail: "contact@sun.org",
      description: "提供社區關懷與服務，學習個案工作、活動設計。",
      hasQualifiedSocialWorker2y: true,
      hadGenderIncidentIn2y: false,
      hadMajorOccupationalAccidentIn2y: false,
      socialWorkField: "兒童",
      proposalDeadline: "2025-08-31",
      lock: null,
    },
    {
      id: "org_b",
      name: "晨曦關懷協會",
      address: "新北市板橋區文化路 200 號",
      contactEmail: "hi@dawn.org",
      description: "長照與社區資源連結，適合對高齡服務有興趣的同學。",
      hasQualifiedSocialWorker2y: false,
      hadGenderIncidentIn2y: false,
      hadMajorOccupationalAccidentIn2y: true,
      socialWorkField: "老人",
      proposalDeadline: null,
      lock: null,
    },
  ]
}

function initialState(): AppState {
  return {
    users: initialUsers(),
    orgs: initialOrgs(),
    registrations: {},
    notifications: [],
  }
}

function persist() {
  if (typeof window !== "undefined") {
    localStorage.setItem(LS_KEY, JSON.stringify(currentState))
  }
}

const bc = typeof window !== "undefined" ? new BroadcastChannel(BC_NAME) : null
bc?.addEventListener("message", (ev) => {
  const data = ev.data as { type: string; payload?: any }
  if (data.type === "sync") {
    currentState = data.payload as AppState
    listeners.forEach((l) => l(currentState))
  }
})

function broadcast() {
  persist()
  bc?.postMessage({ type: "sync", payload: currentState })
  listeners.forEach((l) => l(currentState))
}

// Public selector-like hook
export function useStore<T>(selector: (s: AppState) => T): T {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return selector(snapshot)
}

export function usersCatalog() {
  return currentState.users
}

// Auth
export async function signupWithPassword(input: {
  name: string
  email: string
  role: User["role"]
  password: string
}): Promise<User> {
  const isTeacher = input.role === "teacher"
  const salt = randomSaltHex()
  const hash = await sha256Hex(`${salt}:${input.password}`)
  const id = "u_" + Math.random().toString(36).slice(2, 9)
  const user: User = {
    id,
    name: input.name,
    email: input.email,
    role: input.role,
    approved: isTeacher ? false : true,
    passwordSalt: salt,
    passwordHash: hash,
  }
  currentState.users.push(user)
  broadcast()
  return user
}

export async function authenticateByName(name: string, password: string) {
  const nm = name.trim()
  if (!nm) return null

  if (nm === "劉弘毅") {
    if (password === "0912636823") {
      const admin = currentState.users.find((u) => u.name === "劉弘毅" && u.role === "admin")
      return admin
        ? { userId: admin.id, name: admin.name, email: admin.email, role: admin.role as "admin" }
        : { userId: "admin_liu", name: "劉弘毅", email: "liu@example.com", role: "admin" as const }
    }
    return null
  }

  const user = currentState.users.find((u) => u.name === nm)
  if (!user) return null
  if (user.role === "teacher" && user.approved === false) {
    return null
  }
  if (!user.passwordSalt || !user.passwordHash) {
    return null
  }
  const hash = await sha256Hex(`${user.passwordSalt}:${password}`)
  if (hash !== user.passwordHash) return null
  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  } as const
}

// Admin actions
export function approveUser(userId: string) {
  const idx = currentState.users.findIndex((u) => u.id === userId)
  if (idx === -1) return
  currentState.users[idx].approved = true
  broadcast()
}

// 保留：用於刪除申請（老師帳號等，原有功能）
export function removeUser(userId: string) {
  const u = currentState.users.find((x) => x.id === userId)
  if (!u) return
  if (u.role === "admin" && u.name === "劉弘毅") {
    return
  }
  currentState.users = currentState.users.filter((x) => x.id !== userId)
  for (const [sid] of Object.entries(currentState.registrations)) {
    if (sid === userId) currentState.registrations[sid] = undefined
  }
  broadcast()
}

// 新增：僅限老師/管理員刪除學生帳號
export function removeStudent(userId: string, by: Session) {
  if (by.role === "student") return
  const target = currentState.users.find((u) => u.id === userId)
  if (!target) return
  if (target.role !== "student") return
  currentState.users = currentState.users.filter((u) => u.id !== userId)
  if (currentState.registrations[userId]) {
    currentState.registrations[userId] = undefined
  }
  broadcast()
}

// CRUD: Organizations
export function createOrganization(
  input: Pick<Organization, "name" | "address" | "contactEmail" | "description">,
  editor: Session
): Organization {
  const id = "org_" + Math.random().toString(36).slice(2, 9)
  const org: Organization = {
    id,
    ...input,
    hasQualifiedSocialWorker2y: false,
    hadGenderIncidentIn2y: false,
    hadMajorOccupationalAccidentIn2y: false,
    socialWorkField: "其他",
    proposalDeadline: null,
    lastEditedBy: editor.userId,
    lastEditedByName: editor.name,
    lastEditedAt: Date.now(),
    lock: null,
  }
  currentState.orgs.push(org)
  broadcast()
  return org
}

export function deleteOrganization(id: string, editor: Session) {
  currentState.orgs = currentState.orgs.filter((o) => o.id !== id)
  for (const [sid, reg] of Object.entries(currentState.registrations)) {
    if (reg?.orgId === id) {
      currentState.registrations[sid] = undefined
    }
  }
  broadcast()
}

function toDisplay(val: unknown): string {
  if (typeof val === "boolean") return val ? "是" : "否"
  if (val === null || val === undefined || val === "") return "（空）"
  return String(val)
}

function diffOrg(before: Organization, after: Organization) {
  const fields: (keyof Organization)[] = [
    "name",
    "address",
    "contactEmail",
    "description",
    "hasQualifiedSocialWorker2y",
    "hadGenderIncidentIn2y",
    "hadMajorOccupationalAccidentIn2y",
    "socialWorkField",
    "proposalDeadline",
  ]
  const diffs: { field: string; before: string; after: string }[] = []
  for (const f of fields) {
    const bStr = toDisplay(before[f])
    const aStr = toDisplay(after[f])
    if (bStr !== aStr) {
      diffs.push({
        field: fieldLabel(f),
        before: bStr,
        after: aStr,
      })
    }
  }
  return diffs
}

function fieldLabel(f: keyof Organization) {
  switch (f) {
    case "name":
      return "名稱"
    case "address":
      return "地址"
    case "contactEmail":
      return "聯絡 Email"
    case "description":
      return "描述"
    case "hasQualifiedSocialWorker2y":
      return "具二年以上資歷之合格社工"
    case "hadGenderIncidentIn2y":
      return "近兩年曾發生性平事件"
    case "hadMajorOccupationalAccidentIn2y":
      return "近兩年曾發生重大職災"
    case "socialWorkField":
      return "社工領域"
    case "proposalDeadline":
      return "計劃書收件截止日期"
    default:
      return String(f)
  }
}

export function updateOrganization(
  id: string,
  patch: Partial<
    Pick<
      Organization,
      | "name"
      | "address"
      | "contactEmail"
      | "description"
      | "hasQualifiedSocialWorker2y"
      | "hadGenderIncidentIn2y"
      | "hadMajorOccupationalAccidentIn2y"
      | "socialWorkField"
      | "proposalDeadline"
    >
  >,
  editor: Session
) {
  const idx = currentState.orgs.findIndex((o) => o.id === id)
  if (idx === -1) return
  const before = { ...currentState.orgs[idx] }
  currentState.orgs[idx] = {
    ...currentState.orgs[idx],
    ...patch,
    lastEditedBy: editor.userId,
    lastEditedByName: editor.name,
    lastEditedAt: Date.now(),
  }
  const diffs = diffOrg(before, currentState.orgs[idx])
  if (diffs.length > 0) {
    notifyOrgChanged(currentState.orgs[idx], diffs)
  }
  broadcast()
}

// Edit Lock
export function acquireLock(orgId: string, editor: Session): boolean {
  const org = currentState.orgs.find((o) => o.id === orgId)
  if (!org) return false
  const now = Date.now()
  if (org.lock && now - org.lock.lockedAt > (org.lock.ttlMs || LOCK_TTL_MS)) {
    org.lock = null
  }
  if (org.lock && org.lock.lockedBy !== editor.userId) {
    broadcast()
    return false
  }
  org.lock = {
    lockedBy: editor.userId,
    lockedByName: editor.name,
    lockedAt: now,
    ttlMs: LOCK_TTL_MS,
  }
  broadcast()
  return true
}

export function releaseLock(orgId: string, userId: string, force = false) {
  const org = currentState.orgs.find((o) => o.id === orgId)
  if (!org) return
  if (!org.lock) return
  if (org.lock.lockedBy === userId || force) {
    org.lock = null
    broadcast()
  }
}

// Registration
export function registerForOrg(studentId: string, orgId: string) {
  const existing = currentState.registrations[studentId]
  if (existing && existing.orgId !== orgId) {
    return
  }
  currentState.registrations[studentId] = { orgId, confirmed: false }
  broadcast()
}

export function unregisterFromOrg(studentId: string, by?: Session) {
  if (by) {
    if (by.role === "student" && by.userId !== studentId) {
      return
    }
  }
  currentState.registrations[studentId] = undefined
  broadcast()
}

export function confirmStudentAssignment(studentId: string, orgId: string, by: Session) {
  const reg = currentState.registrations[studentId]
  if (!reg || reg.orgId !== orgId) return
  reg.confirmed = true
  broadcast()
}

// Notifications (mock email)
function notifyOrgChanged(org: Organization, diffs: NotificationItem["diff"]) {
  const students = Object.entries(currentState.registrations)
    .filter(([, r]) => r?.orgId === org.id)
    .map(([sid]) => currentState.users.find((u) => u.id === sid))
  const staff = currentState.users.filter((u) => u.role === "teacher" || u.role === "admin")
  const recipients = Array.from(
    new Set([...students.filter(Boolean) as User[], ...staff].map((u) => u.email))
  )

  const item: NotificationItem = {
    id: "ntf_" + Math.random().toString(36).slice(2, 9),
    orgId: org.id,
    orgName: org.name,
    recipients,
    diff: diffs,
    createdAt: Date.now(),
  }
  currentState.notifications.push(item)

  // eslint-disable-next-line no-console
  console.log("[Email] 機構資訊異動", {
    to: recipients,
    org: org.name,
    diff: diffs,
  })
  broadcast()
}

// Hook-friendly getters
export { type Organization } from "./types"
