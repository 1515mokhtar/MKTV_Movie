import { useEffect, useState } from 'react'
import { apiRequest } from '@/lib/api-auth'
import { useAuth } from '@/hooks/use-auth'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import Image from 'next/image'
import Link from 'next/link'
import { Clock, Loader2 } from 'lucide-react'

interface WatchHistoryItem {
  id: string
  movieId: string
  videoId?: string
  movieName: string
  thumbnail?: string
  progress: number
  currentTime: number
  duration: number
  lastWatched: Date
  watchPath?: string
}

export function WatchHistoryList() {
  const { user } = useAuth()
  const [history, setHistory] = useState<WatchHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchHistory = async () => {
      if (!user) {
        setHistory([])
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const data = await apiRequest('/watch-history')
        const historyData = (Array.isArray(data) ? data : []).map((item: any) => ({
          id: item.id,
          movieId: item.movieId || item.videoId || item.id,
          videoId: item.videoId,
          movieName: item.movieName || '',
          thumbnail: item.thumbnail || '',
          progress: typeof item.progress === 'number' ? item.progress : 0,
          currentTime: typeof item.currentTime === 'number' ? item.currentTime : 0,
          duration: typeof item.duration === 'number' ? item.duration : 0,
          lastWatched: item.lastWatched ? new Date(item.lastWatched) : (item.watchedAt ? new Date(item.watchedAt) : new Date()),
          watchPath: typeof item.watchPath === 'string' ? item.watchPath : '',
        })) as WatchHistoryItem[]

        setHistory(historyData)
        setError(null)
      } catch (err) {
        console.error('Error fetching watch history:', err)
        setError('Failed to load watch history')
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [user])

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-red-500 text-center py-4">
        {error}
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div className="text-gray-400 text-center py-4">
        Aucun historique de visionnage
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {history.map((item) => (
        <Link
          key={item.id}
          href={item.watchPath || `/watch/${item.movieId}`}
          className="flex items-center gap-3 group"
        >
          <div className="relative w-16 h-9 rounded overflow-hidden flex-shrink-0">
            <Image
              src={item.thumbnail || "/placeholder.svg"}
              alt={item.movieName}
              fill
              className="object-cover"
            />
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-700">
              <div
                className="h-full bg-primary"
                style={{ width: `${item.progress}%` }}
              />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium truncate group-hover:text-primary transition-colors">
              {item.movieName || 'Vidéo sans titre'}
            </h4>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Clock className="h-3 w-3" />
              <span>
                {formatDistanceToNow(item.lastWatched, {
                  addSuffix: true,
                  locale: fr
                })}
              </span>
              <span>•</span>
              <span>
                {Math.floor(item.progress)}% regardé
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )
}
