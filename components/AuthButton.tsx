"use client"

import { useState } from "react"
import { useAuth } from "@/app/contexts/AuthContext"
import { motion } from "framer-motion"

export default function AuthButton() {
  const { user, loginWithGoogle, logout } = useAuth()
  const [error, setError] = useState<string | null>(null)

  const signIn = async () => {
    try {
      await loginWithGoogle()
      setError(null)
    } catch (error: any) {
      console.error("Error signing in with Google", error)
      if (error?.code === "auth/unauthorized-domain") {
        setError("Unauthorized domain. Please ensure you're using localhost:3000 or my-local-movies.com:3000")
      } else {
        setError(error?.message || "An error occurred while signing in. Please try again.")
      }
    }
  }

  const handleSignOut = async () => {
    try {
      await logout()
      setError(null)
    } catch (error) {
      console.error("Error signing out", error)
      setError("An error occurred while signing out. Please try again.")
    }
  }

  if (user) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center space-x-4"
      >
        <span>{user.name || user.email}</span>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleSignOut}
          className="bg-primary text-text px-4 py-2 rounded"
        >
          Sign Out
        </motion.button>
      </motion.div>
    )
  }

  return (
    <div className="flex flex-col items-end">
      <motion.button
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={signIn}
        className="bg-primary text-text px-4 py-2 rounded"
      >
        Sign In with Google
      </motion.button>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-accent text-sm mt-2"
        >
          {error}
        </motion.p>
      )}
    </div>
  )
}
