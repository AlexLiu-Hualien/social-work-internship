"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useAuth, type Role } from "./auth-context"
import { usersCatalog, signupWithPassword, authenticateByName } from "@/lib/datastore"
import { UserCircle2, LockKeyhole, LogIn } from 'lucide-react'
import { toast } from "@/hooks/use-toast"

export function Login() {
  const { login } = useAuth()

  // Sign in state
  const [signinName, setSigninName] = useState("")
  const [signinPassword, setSigninPassword] = useState("")
  const [pending, setPending] = useState(false)

  // Sign up state
  // Only allow "student" or "teacher" from UI
  const [role, setRole] = useState<Role>("student")
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")

  const samples = useMemo(() => {
    const all = usersCatalog()
    return {
      student: all.filter((u) => u.role === "student"),
      teacher: all.filter((u) => u.role === "teacher"),
      // admin is not listed for quick login (must use password)
    }
  }, [])

  async function handleSignIn() {
    try {
      setPending(true)
      const session = await authenticateByName(signinName.trim(), signinPassword)
      if (!session) {
        toast({ description: "登入失敗：姓名或密碼錯誤，或帳號尚未核可" })
        return
      }
      login(session)
    } finally {
      setPending(false)
    }
  }

  async function handleSignUp() {
    const nm = name.trim()
    if (!nm) {
      toast({ description: "請輸入姓名" })
      return
    }
    if (password.length < 6) {
      toast({ description: "密碼至少需 6 個字元" })
      return
    }
    if (password !== confirm) {
      toast({ description: "兩次密碼不一致" })
      return
    }
    const exists = usersCatalog().some((u) => u.name === nm)
    if (exists) {
      toast({ description: "此姓名已被註冊，請改用其他姓名" })
      return
    }
    const selectedRole = role === "admin" ? "student" : role // guard
    try {
      setPending(true)
      const user = await signupWithPassword({
        name: nm,
        email: email.trim() || `${nm}@example.com`,
        role: selectedRole,
        password,
      })
      if (user.role === "teacher" && user.approved === false) {
        toast({ description: "已送出申請，需由管理員核可後方可登入。" })
        // Clear fields
        setName("")
        setEmail("")
        setPassword("")
        setConfirm("")
        return
      }
      // Auto sign-in for students
      login({
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <Card className="w-full max-w-[680px] shadow-lg">
      <CardHeader className="space-y-2">
        <CardTitle className="flex items-center gap-2">
          <UserCircle2 className="h-5 w-5" />
          實習登記與分發系統（原型）
        </CardTitle>
        <CardDescription>
          使用「姓名＋密碼」登入。管理員僅限「劉弘毅」。老師新帳號需管理員核可。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Tabs defaultValue="signin" className="w-full">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="signin">登入</TabsTrigger>
            <TabsTrigger value="signup">建立帳號</TabsTrigger>
          </TabsList>

          <TabsContent value="signin" className="mt-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signin-name">姓名</Label>
                <Input
                  id="signin-name"
                  placeholder="例如：王小明 或 劉弘毅"
                  value={signinName}
                  onChange={(e) => setSigninName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signin-password">密碼</Label>
                <Input
                  id="signin-password"
                  type="password"
                  placeholder="請輸入密碼"
                  value={signinPassword}
                  onChange={(e) => setSigninPassword(e.target.value)}
                />
              </div>
              <Button className="w-full" onClick={handleSignIn} disabled={pending}>
                <LogIn className="h-4 w-4 mr-2" />
                使用姓名＋密碼登入
              </Button>
            </div>

            <div className="mt-6 border-t pt-4 space-y-3">
              <div className="text-sm text-muted-foreground">
                或使用範例帳號快速登入（無密碼，僅供測試）
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-muted-foreground mb-2">學生</div>
                  <div className="grid grid-cols-1 gap-2">
                    {samples.student.map((u) => (
                      <Button
                        key={u.id}
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => login({ userId: u.id, name: u.name, email: u.email, role: u.role })}
                      >
                        <UserCircle2 className="h-4 w-4 mr-2" />
                        {u.name}
                      </Button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-2">老師</div>
                  <div className="grid grid-cols-1 gap-2">
                    {samples.teacher.map((u) => (
                      <Button
                        key={u.id}
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => login({ userId: u.id, name: u.name, email: u.email, role: u.role })}
                      >
                        <UserCircle2 className="h-4 w-4 mr-2" />
                        {u.name}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                注意：管理員帳號不提供快速登入，請使用密碼登入。
              </div>
            </div>
          </TabsContent>

          <TabsContent value="signup" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>角色</Label>
                <Select value={role} onValueChange={(v: Role) => setRole(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="選擇角色" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">學生</SelectItem>
                    <SelectItem value="teacher">老師（需管理員核可）</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">姓名</Label>
                <Input id="name" placeholder="王小明" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email（可選）</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="user@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">密碼</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="至少 6 碼"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="confirm">確認密碼</Label>
                <Input
                  id="confirm"
                  type="password"
                  placeholder="再次輸入密碼"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            </div>

            <Button className="w-full mt-4" onClick={handleSignUp} disabled={pending}>
              <LockKeyhole className="h-4 w-4 mr-2" />
              建立帳號
            </Button>

            <div className="text-xs text-muted-foreground mt-3">
              老師帳號將送交管理員核可；學生帳號建立後會自動登入。此原型僅將雜湊保存於本機儲存。
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
