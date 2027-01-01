// services/watchlist.ts
import { apiRequest } from '@/lib/api-auth'

export const watchlistService = {
  async checkInWatchlist(_userId: string, movieId: string) {
    try {
      const response = await apiRequest(`/watchlist/${encodeURIComponent(movieId)}`)
      return !!response?.isInWatchlist
    } catch (error) {
      console.log('Movie not in watchlist or error:', error)
      return false
    }
  },

  async addToWatchlist(_userId: string, item: any) {
    const isSeries = item.name !== undefined // Series have 'name', movies have 'title'

    const watchlistItem = {
      movieId: String(item.id ?? item.movieId ?? ''),
      title: isSeries ? item.name : item.title,
      posterPath: item.poster_path || item.posterPath || '',
      releaseDate: isSeries ? item.first_air_date : item.release_date || '',
      rating: item.vote_average || 0,
      genres: item.genres?.map((g: any) => g.name) || [],
      description: item.overview || '',
      duration: isSeries
        ? (item.episode_run_time?.[0] ? `${item.episode_run_time[0]} min` : '')
        : (item.runtime ? `${item.runtime} min` : ''),
      urlmovie: isSeries ? `/series/${item.id}` : `/movies/${item.id}`,
      type: isSeries ? 'series' : 'movie',
    }

    return apiRequest('/watchlist', {
      method: 'POST',
      body: JSON.stringify(watchlistItem),
    })
  },

  async removeFromWatchlist(_userId: string, movieId: string) {
    return apiRequest(`/watchlist/${encodeURIComponent(movieId)}`, {
      method: 'DELETE',
    })
  },

  async getWatchlist(_userId?: string) {
    return apiRequest('/watchlist')
  },
}
