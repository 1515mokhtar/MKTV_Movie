import { useState, useEffect } from 'react'
import { userAPI, getToken, removeToken, isTokenExpired, User } from '@/lib/api-auth'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      const token = getToken()
      
      if (!token) {
        setLoading(false)
        return
      }

      if (isTokenExpired(token)) {
        removeToken()
        setUser(null)
        setLoading(false)
        return
      }

      try {
        const currentUser = await userAPI.getCurrentUser()
        setUser(currentUser)
      } catch (error) {
        console.error('Auth check failed:', error)
        removeToken()
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  return { user, loading }
} 