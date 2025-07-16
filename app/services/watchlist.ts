// services/watchlist.ts

export const watchlistService = {
  async checkInWatchlist(userId: string, movieId: string) {
    try {
      console.log("Checking watchlist status:", { userId, movieId })
      const response = await fetch(`/api/watchlist/${userId}/${movieId}`)
      console.log("Check watchlist response:", response)
      
      if (response.ok) {
        const data = await response.json()
        return data.isInWatchlist
      }
      return false
    } catch (error) {
      console.log("Movie not in watchlist or error:", error)
      return false
    }
  },

  async addToWatchlist(userId: string, item: any) {
    try {
      // Determine if it's a movie or series based on the data structure
      const isSeries = item.name !== undefined; // Series have 'name', movies have 'title'
      
      const watchlistItem = {
        userId,
        movieId: item.id,
        title: isSeries ? item.name : item.title,
        posterPath: item.poster_path,
        addedAt: new Date().toISOString(),
        releaseDate: isSeries ? item.first_air_date : item.release_date || "",
        rating: item.vote_average || 0,
        genres: item.genres?.map((g: any) => g.name) || [],
        description: item.overview || "",
        duration: isSeries 
          ? (item.episode_run_time?.[0] ? `${item.episode_run_time[0]} min` : "")
          : (item.runtime ? `${item.runtime} min` : ""),
        urlmovie: isSeries ? `/series/${item.id}` : `/movies/${item.id}`,
        type: isSeries ? 'series' : 'movie'
      }

      console.log("Adding to watchlist:", watchlistItem)
      const response = await fetch(`/api/watchlist/${userId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(watchlistItem)
      })
      console.log("Add to watchlist response:", response)
      
      if (!response.ok) {
        throw new Error(`Failed to add to watchlist: ${response.status}`)
      }
      
      return response.json()
    } catch (error) {
      console.error("Error adding to watchlist:", error)
      throw error
    }
  },

  async removeFromWatchlist(userId: string, movieId: string) {
    try {
      console.log("Removing from watchlist:", { userId, movieId })
      const response = await fetch(`/api/watchlist/${userId}/${movieId}`, {
        method: 'DELETE',
      })
      console.log("Remove from watchlist response:", response)
      
      if (!response.ok) {
        throw new Error(`Failed to remove from watchlist: ${response.status}`)
      }
      
      return response.json()
    } catch (error) {
      console.error("Error removing from watchlist:", error)
      throw error
    }
  },

  async getWatchlist(userId: string) {
    try {
      const response = await fetch(`/api/watchlist/${userId}`)
      console.log("Watchlist API response:", response)
      
      if (!response.ok) {
        throw new Error(`Failed to fetch watchlist: ${response.status}`)
      }
      
      return response.json()
    } catch (error) {
      console.error("Error fetching watchlist:", error)
      throw error
    }
  }
}