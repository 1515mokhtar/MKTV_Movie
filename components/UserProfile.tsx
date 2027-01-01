"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/app/contexts/AuthContext"
import { userAPI } from "@/lib/api-auth"

export default function UserProfile() {
  const { user, loading, refreshUser } = useAuth()
  const [name, setName] = useState("")
  const [preferences, setPreferences] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name || user.displayName || "")
      setPreferences((user as any).preferences || "")
    }
  }, [user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    try {
      setSaving(true)
      await userAPI.updateUser(user.id, { name, preferences } as any)
      await refreshUser().catch(() => null)
      alert("Profile updated successfully!")
    } catch (error) {
      console.error("Profile update failed:", error instanceof Error ? error.message : "unknown error")
      alert("Profile update failed. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div>Loading profile...</div>
  }

  if (!user) {
    return <div>Please sign in to view your profile.</div>
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-300">
          Name
        </label>
        <input
          type="text"
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
      </div>
      <div>
        <label htmlFor="preferences" className="block text-sm font-medium text-gray-300">
          Preferences
        </label>
        <textarea
          id="preferences"
          value={preferences}
          onChange={(e) => setPreferences(e.target.value)}
          className="mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="bg-indigo-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {saving ? "Saving..." : "Update Profile"}
      </button>
    </form>
  )
}
