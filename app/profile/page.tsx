"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { Mail, LogOut, Edit, Clock, Monitor } from "lucide-react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PhoneConfirmation } from "@/components/phone-confirmation"
import { useAuth } from "@/app/contexts/AuthContext"
import { userAPI, ConnectionLog } from "@/lib/api-auth"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default function ProfilePage() {
  const [editOpen, setEditOpen] = useState(false)
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [birthday, setBirthday] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [phoneConfirmationOpen, setPhoneConfirmationOpen] = useState(false)
  const [connectionHistory, setConnectionHistory] = useState<ConnectionLog[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const router = useRouter()
  const { user: authUser, logout, loading: authLoading, refreshUser } = useAuth()
  const [user, setUser] = useState<any>(authUser ?? null)

  useEffect(() => {
    if (authUser) {
      setUser(authUser)
      setFullName(authUser.name || authUser.displayName || "")
      setEmail(authUser.email || "")
      setBirthday((authUser as any).birthday || "")
      setPhoneNumber((authUser as any).phoneNumber || "")
      loadConnectionHistory(authUser.id)
    } else {
      setUser(null)
    }
  }, [authUser])

  useEffect(() => {
    if (!authLoading && !authUser) {
      router.replace("/login")
    }
  }, [authLoading, authUser, router])

  const loadConnectionHistory = async (_userId: string) => {
    setLoadingHistory(true)
    try {
      const history = await userAPI.getConnectionHistory(_userId)
      setConnectionHistory(Array.isArray(history) ? history : [])
    } catch (error) {
      console.error("Failed to load connection history:", error instanceof Error ? error.message : "unknown error")
      setConnectionHistory([])
    } finally {
      setLoadingHistory(false)
    }
  }

  const handleSignOut = async () => {
    try {
      await logout()
      router.push("/")
      toast.success("Logged out successfully")
    } catch (error) {
      console.error("Logout error:", error)
      toast.error("Logout failed")
    }
  }

  const handleEditProfile = async () => {
    if (!user) return

    try {
      const payload: Record<string, string> = {
        name: fullName,
        email,
      }
      if (birthday.trim()) payload.birthday = birthday.trim()
      if (phoneNumber.trim()) payload.phoneNumber = phoneNumber.trim()

      const updated = await userAPI.updateUser(user.id, payload)

      // Update local state and sync the global context/Navbar.
      setUser(updated ?? { ...user, ...payload })
      await refreshUser().catch(() => null)
      toast.success("Profile updated successfully!")
      setEditOpen(false)
    } catch (error) {
      console.error("Profile update failed:", error instanceof Error ? error.message : "unknown error")
      toast.error("Failed to update profile. Please try again.")
    }
  }

  const handlePhoneConfirmation = () => {
    setPhoneConfirmationOpen(true)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return isNaN(date.getTime()) ? "N/A" : date.toLocaleString()
  }

  const formatDay = (dateString?: string) => {
    if (!dateString) return ""
    const date = new Date(dateString)
    return isNaN(date.getTime()) ? String(dateString) : date.toLocaleDateString()
  }

  if (authLoading || (!authUser && !user)) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <Card>
          <CardHeader className="flex flex-col items-center gap-4">
            <Skeleton className="w-24 h-24 rounded-full" />
            <Skeleton className="h-8 w-[200px]" />
          </CardHeader>
          <CardContent className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <Skeleton key={i} className="h-6 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const displayName = user.name || user.displayName || user.email || "User"
  const avatarSrc = user.photoURL || user.profilePicture || undefined
  const planLabels: Record<string, string> = {
    free: "Free Plan",
    standard: "Standard Plan",
    premium: "Premium Plan",
    enterprise: "Enterprise",
  }
  const profileDetails = [
    { label: "Plan", value: user.planType ? (planLabels[user.planType] || user.planType) : "" },
    { label: "Rôle", value: user.role || "" },
    { label: "Pays", value: user.country || "" },
    { label: "Téléphone", value: user.phoneNumber || "" },
    { label: "Date de naissance", value: formatDay(user.birthday) },
    { label: "Membre depuis", value: formatDay(user.createdAt) },
  ].filter((detail) => detail.value)

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-6">
      {/* Profile Card */}
      <Card className="w-full">
        <CardHeader className="flex flex-col items-center gap-4">
          <Avatar className="w-24 h-24">
            <AvatarImage src={avatarSrc} alt={displayName} />
            <AvatarFallback>
              {displayName
                .split(" ")
                .map((n: string) => n[0])
                .join("")
                .toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="text-center">
            <CardTitle className="text-2xl">{displayName}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center gap-2">
            <Mail className="text-muted-foreground" />
            <span>{user.email || "Email non disponible"}</span>
          </div>
          {profileDetails.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto pt-2">
              {profileDetails.map((detail) => (
                <div key={detail.label} className="rounded-lg border bg-muted/40 px-4 py-2 text-sm">
                  <div className="text-xs text-muted-foreground">{detail.label}</div>
                  <div className="font-medium break-words">{detail.value}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row gap-4 justify-center">
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Edit className="mr-2 h-4 w-4" /> Edit Profile
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Profile</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Full Name</Label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                  />
                </div>
                <div>
                  <Label>Birthday</Label>
                  <Input
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Phone Number</Label>
                  <Input
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Enter your phone number"
                  />
                  <Button
                    variant="outline"
                    className="mt-2"
                    onClick={handlePhoneConfirmation}
                  >
                    Confirm Phone Number
                  </Button>
                </div>
                <Button onClick={handleEditProfile}>Save Changes</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Button variant="destructive" onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" /> Sign Out
          </Button>
        </CardFooter>
      </Card>

      {/* Connection History Card */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" /> Connection History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : connectionHistory.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Device</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {connectionHistory.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4" />
                        <span className={`capitalize ${
                          log.type === 'login' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {log.type}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(log.timestamp)}</TableCell>
                    <TableCell>{log.ip || 'N/A'}</TableCell>
                    <TableCell>{log.userAgent || 'N/A'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No connection history available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Phone Confirmation Popup */}
      <PhoneConfirmation
        open={phoneConfirmationOpen}
        onOpenChange={setPhoneConfirmationOpen}
        phoneNumber={phoneNumber}
        onSuccess={() => {
          toast.success("Phone number confirmed successfully!")
          setPhoneConfirmationOpen(false)
        }}
      />
    </div>
  )
}
