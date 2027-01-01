import { useState, useEffect, useCallback, useRef } from 'react'
import { apiRequest } from '@/lib/api-auth'
import { useAuth } from './use-auth'

export interface WatchHistoryItem {
  id: string
  movieId: string
  videoId?: string
  movieName: string
  thumbnail?: string
  watchedAt: Date
  lastWatched?: Date
  progress: number
  currentTime?: number
  duration?: number
  watchPath?: string
  mediaType?: 'movie' | 'series'
}

export interface WatchMetadata {
  movieId: string
  movieName: string
  thumbnail?: string
  watchPath?: string
  mediaType?: 'movie' | 'series'
}

interface WatchProgress {
  progress: number
  currentTime: number
  duration: number
  lastWatched: Date
}

interface UseWatchHistoryProps {
  videoId?: string
  onProgressLoad?: (progress: WatchProgress) => void
  autoSaveInterval?: number // in milliseconds
}

export function useWatchHistory({
  videoId = '',
  onProgressLoad,
  autoSaveInterval = 10000 // 10 seconds default
}: UseWatchHistoryProps = {}) {
  const { user } = useAuth()
  const [history, setHistory] = useState<WatchHistoryItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const lastSavedTime = useRef<number>(0)
  const saveTimeout = useRef<NodeJS.Timeout | null>(null)
  const onProgressLoadRef = useRef(onProgressLoad)
  onProgressLoadRef.current = onProgressLoad

  const fetchWatchHistory = useCallback(async () => {
    if (!user) {
      setHistory([])
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      const data = await apiRequest('/watch-history')
      const historyData = (Array.isArray(data) ? data : []).map((item: any) => ({
        ...item,
        movieId: item.movieId || item.videoId || item.id,
        videoId: item.videoId || item.movieId || item.id,
        movieName: item.movieName || '',
        progress: typeof item.progress === 'number' ? item.progress : 0,
        watchedAt: item.watchedAt ? new Date(item.watchedAt) : new Date(item.lastWatched || 0),
        lastWatched: item.lastWatched ? new Date(item.lastWatched) : item.watchedAt ? new Date(item.watchedAt) : undefined,
      })) as WatchHistoryItem[]

      setHistory(historyData)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch watch history')
    } finally {
      setIsLoading(false)
    }
  }, [user])

  // Record that the user started watching a movie/episode without overwriting saved progress.
  const recordWatch = useCallback(async (movieData: WatchMetadata) => {
    if (!user || !movieData.movieId) return

    try {
      await apiRequest('/watch-history', {
        method: 'POST',
        body: JSON.stringify(movieData),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update watch history')
    }
  }, [user])

  const deleteHistoryItem = useCallback(async (targetVideoId: string) => {
    if (!user || !targetVideoId) return

    try {
      await apiRequest(`/watch-history/${encodeURIComponent(targetVideoId)}`, { method: 'DELETE' })
      await fetchWatchHistory()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete watch history item')
      throw err
    }
  }, [user, fetchWatchHistory])

  const updateProgress = useCallback(async (movieData: {
    movieId: string
    movieName: string
    thumbnail?: string
    progress: number
    watchPath?: string
    mediaType?: 'movie' | 'series'
  }) => {
    if (!user) return

    try {
      await apiRequest('/watch-history', {
        method: 'POST',
        body: JSON.stringify(movieData),
      })
      await fetchWatchHistory()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update watch history')
    }
  }, [user, fetchWatchHistory])

  const clearHistory = async () => {
    if (!user) return

    try {
      await apiRequest('/watch-history', { method: 'DELETE' })
      await fetchWatchHistory()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear watch history')
      throw err
    }
  }

  // Load saved progress via the authenticated API
  const loadProgress = useCallback(async () => {
    if (!user || !videoId) return

    try {
      setIsLoading(true)
      const data = await apiRequest(`/watch-history/${encodeURIComponent(videoId)}`)

      if (data && data.exists) {
        const progress: WatchProgress = {
          progress: data.progress || 0,
          currentTime: data.currentTime || 0,
          duration: data.duration || 0,
          lastWatched: data.lastWatched ? new Date(data.lastWatched) : new Date(),
        }

        onProgressLoadRef.current?.(progress)
        lastSavedTime.current = data.currentTime || 0
      }
    } catch (err) {
      console.error('Error loading watch progress:', err)
      setError('Failed to load watch progress')
    } finally {
      setIsLoading(false)
    }
  }, [user, videoId])

  // Save progress through the authenticated API.
  // With a duration, currentTime is in seconds. Without a duration, the first value is a percentage.
  const saveProgress = useCallback(async (currentTime: number, duration: number) => {
    if (!user || !videoId) return

    try {
      const hasDuration = duration > 0
      const safeTime = Math.max(0, currentTime || 0)
      const progress = hasDuration
        ? Math.min(100, Math.max(0, (safeTime / duration) * 100))
        : Math.min(100, Math.max(0, safeTime))

      if (hasDuration && Math.abs(lastSavedTime.current - safeTime) < 1) return

      const body: Record<string, any> = {
        videoId,
        movieId: videoId,
        progress,
      }
      if (hasDuration) {
        body.currentTime = safeTime
        body.duration = duration
      }

      await apiRequest('/watch-history', {
        method: 'POST',
        body: JSON.stringify(body),
      })

      if (hasDuration) lastSavedTime.current = safeTime
    } catch (err) {
      console.error('Error saving watch progress:', err)
      setError('Failed to save watch progress')
    }
  }, [user, videoId])

  const startAutoSave = useCallback((currentTime: number, duration: number) => {
    if (saveTimeout.current) {
      clearTimeout(saveTimeout.current)
    }

    saveTimeout.current = setTimeout(() => {
      saveProgress(currentTime, duration)
    }, autoSaveInterval)
  }, [saveProgress, autoSaveInterval])

  useEffect(() => {
    return () => {
      if (saveTimeout.current) {
        clearTimeout(saveTimeout.current)
      }
    }
  }, [])

  useEffect(() => {
    if (user) {
      fetchWatchHistory()
    } else {
      setHistory([])
      setIsLoading(false)
    }
  }, [user, fetchWatchHistory])

  return {
    history,
    isLoading,
    loading: isLoading,
    error,
    updateProgress,
    recordWatch,
    deleteHistoryItem,
    refreshHistory: fetchWatchHistory,
    clearHistory,
    loadProgress,
    saveProgress,
    startAutoSave,
  }
}
