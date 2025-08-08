"use client"

import { useEffect } from "react"
import { AppShell } from "@/components/app-shell"
import { AuthProvider, useAuth } from "@/components/auth-context"
import { Login } from "@/components/login"

export default function Page() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  )
}

function Root() {
  const { session } = useAuth()

  useEffect(() => {
    // no-op. can add analytics.
  }, [])

  if (!session) {
    return (
      <main className="min-h-[100vh] flex items-center justify-center bg-neutral-50">
        <Login />
      </main>
    )
  }

  return <AppShell />
}
