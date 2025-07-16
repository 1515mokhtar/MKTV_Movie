import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';

// GET - Get user's watchlist
export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = params;
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const watchlistRef = collection(db, 'watchlist');
    const q = query(watchlistRef, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    
    const watchlist = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    return NextResponse.json(watchlist);
  } catch (error) {
    console.error('Error fetching watchlist:', error);
    return NextResponse.json({ error: 'Failed to fetch watchlist' }, { status: 500 });
  }
}

// POST - Add item to watchlist
export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = params;
    const body = await request.json();
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    if (!body.movieId || !body.title) {
      return NextResponse.json({ error: 'Movie ID and title are required' }, { status: 400 });
    }

    // Check if item already exists in watchlist
    const watchlistRef = collection(db, 'watchlist');
    const q = query(
      watchlistRef, 
      where('userId', '==', userId),
      where('movieId', '==', body.movieId)
    );
    const existingItem = await getDocs(q);

    if (!existingItem.empty) {
      return NextResponse.json({ error: 'Item already in watchlist' }, { status: 409 });
    }

    // Add item to watchlist
    const watchlistItem = {
      userId,
      movieId: body.movieId,
      title: body.title,
      posterPath: body.posterPath || '',
      addedAt: body.addedAt || new Date().toISOString(),
      releaseDate: body.releaseDate || '',
      rating: body.rating || 0,
      genres: body.genres || [],
      description: body.description || '',
      duration: body.duration || '',
      urlmovie: body.urlmovie || '',
      type: body.type || 'movie'
    };

    const docRef = await addDoc(watchlistRef, watchlistItem);
    
    return NextResponse.json({ 
      id: docRef.id,
      ...watchlistItem 
    }, { status: 201 });
  } catch (error) {
    console.error('Error adding to watchlist:', error);
    return NextResponse.json({ error: 'Failed to add to watchlist' }, { status: 500 });
  }
} 