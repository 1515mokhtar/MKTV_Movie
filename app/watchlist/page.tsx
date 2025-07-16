"use client"

import { useEffect, useState } from "react"
import { collection, query, where, getDocs, deleteDoc, doc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useAuth } from "@/hooks/use-auth"
import { useToast } from "@/hooks/use-toast"
import { Loader2, X, Image as ImageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import Image from "next/image"
import Link from "next/link"
import { formatDistanceToNow, isValid } from "date-fns"
import { fr } from "date-fns/locale"
import { Input } from "@/components/ui/input"
import { useTranslation } from 'react-i18next'

const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p/w500"

interface WatchlistItem {
  id: string
  userId: string
  movieId: string
  title: string
  posterPath: string
  addedAt: string
  releaseDate: string
  rating: number
  genres: string[]
  description: string
  duration: string
  urlmovie: string
  type: string // 'movie' or 'series'
}

const formatDate = (dateString: string) => {
  try {
    const date = new Date(dateString)
    if (!isValid(date)) {
      return "Date inconnue"
    }
    return formatDistanceToNow(date, { addSuffix: true, locale: fr })
  } catch (error) {
    console.error("Error formatting date:", error)
    return "Date inconnue"
  }
}

const getTMDBImageUrl = (posterPath: string): string => {
  if (!posterPath) return "/placeholder.svg"
  if (posterPath.startsWith("http")) return posterPath
  return `${TMDB_IMAGE_BASE_URL}${posterPath}`
}

export default function WatchlistPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({})
  const [imagesLoaded, setImagesLoaded] = useState<Record<string, boolean>>({})
  const [movieToDelete, setMovieToDelete] = useState<WatchlistItem | null>(null)
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null)
  const [selectedTab, setSelectedTab] = useState<'movies' | 'series'>('movies')
  const [search, setSearch] = useState("")
  const { t } = useTranslation('common')

  // Charger la watchlist depuis Firebase
  const loadWatchlist = async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const q = query(collection(db, "watchlist"), where("userId", "==", user.id))
      const querySnapshot = await getDocs(q)
      const watchlistData: WatchlistItem[] = querySnapshot.docs.map(docSnap => {
        const data = docSnap.data()
        return {
          id: docSnap.id,
          userId: data.userId || user.id,
          movieId: data.movieId || "",
          title: data.title || "Film sans titre",
          posterPath: data.posterPath || "",
          addedAt: data.addedAt || new Date().toISOString(),
          releaseDate: data.releaseDate || "",
          rating: data.rating || 0,
          genres: Array.isArray(data.genres) ? data.genres : [],
          description: data.description || "",
          duration: data.duration || "",
          urlmovie: data.urlmovie || "",
          type: data.type || "movie" // Default to 'movie' if not specified
        }
      })
      setWatchlist(watchlistData)
    } catch (error) {
      console.error("Error loading watchlist from Firebase:", error)
      setError("Erreur lors du chargement de votre watchlist")
    } finally {
      setLoading(false)
    }
  }

  // Supprimer un film de la watchlist dans Firebase
  const removeFromWatchlist = async (movieId: string) => {
    if (!user || deletingItemId === movieId) return
    try {
      setDeletingItemId(movieId)
      await new Promise(resolve => setTimeout(resolve, 300))
      // Find the document with this movieId for this user
      const q = query(collection(db, "watchlist"), where("userId", "==", user.id), where("movieId", "==", movieId))
      const querySnapshot = await getDocs(q)
      for (const docSnap of querySnapshot.docs) {
        await deleteDoc(doc(db, "watchlist", docSnap.id))
      }
      setWatchlist(watchlist.filter(item => item.movieId !== movieId))
      toast({
        title: "Film retiré",
        description: "Le film a été retiré de votre watchlist",
      })
    } catch (error) {
      console.error("Error removing from watchlist in Firebase:", error)
      toast({
        title: "Erreur",
        description: "Une erreur est survenue lors de la suppression du film",
        variant: "destructive"
      })
    } finally {
      setDeletingItemId(null)
    }
  }

  useEffect(() => {
    loadWatchlist()
  }, [user])

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Connectez-vous</h1>
          <p className="text-gray-400 mb-6">
            Vous devez être connecté pour voir votre watchlist
          </p>
          <Button asChild>
            <Link href="/login">Se connecter</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <X className="h-12 w-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold mb-4">Erreur</h1>
          <p className="text-gray-400 mb-6">{error}</p>
          <Button onClick={loadWatchlist}>Réessayer</Button>
        </div>
      </div>
    )
  }

  if (watchlist.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Votre watchlist est vide</h1>
          <p className="text-gray-400 mb-6">
            Ajoutez des films à votre watchlist pour les retrouver ici
          </p>
          <Button asChild>
            <Link href="/movies">Découvrir des films</Link>
          </Button>
        </div>
      </div>
    )
  }

  const movies = watchlist.filter(item => item.type === 'movie')
  const series = watchlist.filter(item => item.type === 'series')

  // Filter by search
  const filteredMovies = movies.filter(item => item.title.toLowerCase().includes(search.toLowerCase()))
  const filteredSeries = series.filter(item => item.title.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('watchlist.title', 'Ma Watchlist')}</h1>
      <div className="mb-4 max-w-md">
        <Input
          type="text"
          placeholder={t('watchlist.searchPlaceholder', 'Search your watchlist...')}
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full"
        />
      </div>
      <div className="flex gap-2 mb-6">
        <Button onClick={() => setSelectedTab('movies')} variant={selectedTab === 'movies' ? 'default' : 'outline'}>
          {t('watchlist.moviesTab', 'Movies')}
        </Button>
        <Button onClick={() => setSelectedTab('series')} variant={selectedTab === 'series' ? 'default' : 'outline'}>
          {t('watchlist.seriesTab', 'Series')}
        </Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
        {(selectedTab === 'movies' ? filteredMovies : filteredSeries).map((item) => (
          <Card 
            key={item.id} 
            className={`bg-gray-900 border-gray-800 transition-all duration-300 ease-in-out ${
              deletingItemId === item.movieId ? 'opacity-0 transform scale-95' : ''
            }`}
          >
            <CardContent className="p-4">
              <div className="relative aspect-[2/3] mb-4 bg-gray-800 rounded-lg overflow-hidden">
                {!imagesLoaded[item.movieId] && !imageErrors[item.movieId] && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                )}
                {imageErrors[item.movieId] ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                    <ImageIcon className="h-12 w-12 text-gray-600" />
                  </div>
                ) : (
                  <Image
                    src={getTMDBImageUrl(item.posterPath)}
                    alt={item.title}
                    fill
                    className={`object-cover transition-opacity duration-300 ${
                      imagesLoaded[item.movieId] ? 'opacity-100' : 'opacity-0'
                    }`}
                    onError={() => setImageErrors(prev => ({ ...prev, [item.movieId]: true }))}
                    onLoad={() => setImagesLoaded(prev => ({ ...prev, [item.movieId]: true }))}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    priority={false}
                    loading="lazy"
                  />
                )}
              </div>
              <h2 className="font-semibold mb-2 line-clamp-1">{item.title}</h2>
              <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                {item.releaseDate && <span>{item.releaseDate}</span>}
                {item.duration && (
                  <>
                    <span>•</span>
                    <span>{item.duration}</span>
                  </>
                )}
              </div>
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                  onClick={() => setMovieToDelete(item)}
                  disabled={deletingItemId === item.movieId}
                >
                  {t('watchlist.remove', 'Retirer')}
                </Button>
                <Button asChild variant="ghost" size="sm" className="text-blue-500 hover:text-blue-600 hover:bg-blue-500/10">
                  <Link href={item.type === 'series' ? `/series/${item.movieId}` : `/movies/${item.movieId}`}>
                    {t('watchlist.details', 'Détails')}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

