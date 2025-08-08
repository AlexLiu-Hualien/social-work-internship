"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"

export type Role = "student" | "teacher" | "admin"
export type Session = {
  userId: string
  name: string
  email: string
  role: Role
}

type AuthContextType = {
  session: Session | null
  login: (s: Session) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  login: () => {},
  logout: () => {},
})

const LS_KEY = "internship-app/session"

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      try {
        setSession(JSON.parse(raw))
      } catch {}
    }
  }, [])

  const login = (s: Session) => {
    setSession(s)
    if (typeof window !== "undefined") {
      localStorage.setItem(LS_KEY, JSON.stringify(s))
    }
  }

  const logout = () => {
    setSession(null)
    if (typeof window !== "undefined") {
      localStorage.removeItem(LS_KEY)
    }
  }

  const value = useMemo(() => ({ session, login, logout }), [session])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
