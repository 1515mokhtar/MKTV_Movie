"use client"

import { useState } from "react"
import { useWatchHistory } from "@/hooks/use-watch-history"
import { useAuth } from "@/hooks/use-auth"
import { formatDistanceToNow, isValid } from "date-fns"
import { fr } from "date-fns/locale"
import Link from "next/link"
import Image from "next/image"
import { Loader2, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"

export default function HistoryPage() {
  const { user, loading: authLoading } = useAuth()
  const { history, loading, error, clearHistory, deleteHistoryItem } = useWatchHistory()
  const { toast } = useToast()
  const [clearing, setClearing] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleClearHistory = async () => {
    if (clearing) return
    try {
      setClearing(true)
      await clearHistory()
      toast({
        title: "Historique effacé",
        description: "Votre historique de visionnage a été effacé avec succès.",
      })
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible d'effacer l'historique. Veuillez réessayer.",
        variant: "destructive"
      })
    } finally {
      setClearing(false)
    }
  }

  const handleDeleteItem = async (item: { videoId?: string; id: string; movieId: string }) => {
    const targetId = item.videoId || item.movieId || item.id
    if (!targetId || deletingId) return
    try {
      setDeletingId(targetId)
      await deleteHistoryItem(targetId)
      toast({
        title: "Élément supprimé",
        description: "Cet élément a été retiré de votre historique.",
      })
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer cet élément. Veuillez réessayer.",
        variant: "destructive"
      })
    } finally {
      setDeletingId(null)
    }
  }

  const formatWatchedAt = (date: Date) => {
    if (!isValid(date)) return "Date inconnue"
    return `Vu il y a ${formatDistanceToNow(date, { locale: fr })}`
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-black text-white p-8">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-black text-white p-8">
        <h1 className="text-2xl font-bold mb-6">Historique de visionnage</h1>
        <div className="text-center py-16 space-y-4">
          <p className="text-gray-400">Connectez-vous pour voir votre historique de visionnage.</p>
          <Button asChild>
            <Link href="/login">Se connecter</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black text-white p-8">
        <div className="text-red-500 text-center">
          Error loading watch history: {error}
        </div>
      </div>
    )
  }

  if (!history.length) {
    return (
      <div className="min-h-screen bg-black text-white p-8">
        <h1 className="text-2xl font-bold mb-6">Historique de visionnage</h1>
        <div className="text-gray-400 text-center">
          Vous n'avez pas encore d'historique de visionnage
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="flex items-center justify-between mb-6 gap-4">
        <h1 className="text-2xl font-bold">Historique de visionnage</h1>
        <Button 
          variant="destructive" 
          size="sm"
          onClick={handleClearHistory}
          disabled={clearing}
          className="gap-2"
        >
          {clearing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          Effacer l'historique
        </Button>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {history.map((item) => {
          const targetId = item.videoId || item.movieId || item.id
          const href = item.watchPath || `/watch/${item.movieId}`
          return (
            <div key={item.id} className="group relative">
              <Link href={href} className="block">
                <div className="relative aspect-video rounded-lg overflow-hidden mb-2 bg-gray-900">
                  <Image
                    src={item.thumbnail || "/placeholder.svg"}
                    alt={item.movieName || "Vidéo"}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                    <div className="w-full bg-gray-700 rounded-full h-1.5">
                      <div 
                        className="bg-red-600 h-1.5 rounded-full" 
                        style={{ width: `${Math.min(100, Math.max(0, item.progress || 0))}%` }}
                      />
                    </div>
                  </div>
                </div>
                <h3 className="font-medium text-sm line-clamp-1 pr-8">{item.movieName || "Vidéo sans titre"}</h3>
                <p className="text-gray-400 text-xs">
                  {formatWatchedAt(item.watchedAt)}
                  {typeof item.progress === "number" && item.progress > 0 ? ` • ${Math.round(item.progress)}% regardé` : ""}
                </p>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Supprimer cet élément"
                onClick={() => handleDeleteItem(item)}
                disabled={deletingId === targetId}
                className="absolute top-2 right-2 h-8 w-8 bg-black/60 text-white hover:bg-red-600 hover:text-white"
              >
                {deletingId === targetId ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </Button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
