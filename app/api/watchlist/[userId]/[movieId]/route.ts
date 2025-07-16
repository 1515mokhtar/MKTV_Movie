import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';

// GET - Check if item is in watchlist
export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string; movieId: string } }
) {
  try {
    const { userId, movieId } = params;
    
    if (!userId || !movieId) {
      return NextResponse.json({ error: 'User ID and Movie ID are required' }, { status: 400 });
    }

    const watchlistRef = collection(db, 'watchlist');
    const q = query(
      watchlistRef, 
      where('userId', '==', userId),
      where('movieId', '==', movieId)
    );
    const querySnapshot = await getDocs(q);
    
    const isInWatchlist = !querySnapshot.empty;
    
    return NextResponse.json({ isInWatchlist });
  } catch (error) {
    console.error('Error checking watchlist:', error);
    return NextResponse.json({ error: 'Failed to check watchlist' }, { status: 500 });
  }
}

// DELETE - Remove item from watchlist
export async function DELETE(
  request: NextRequest,
  { params }: { params: { userId: string; movieId: string } }
) {
  try {
    const { userId, movieId } = params;
    
    if (!userId || !movieId) {
      return NextResponse.json({ error: 'User ID and Movie ID are required' }, { status: 400 });
    }

    const watchlistRef = collection(db, 'watchlist');
    const q = query(
      watchlistRef, 
      where('userId', '==', userId),
      where('movieId', '==', movieId)
    );
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return NextResponse.json({ error: 'Item not found in watchlist' }, { status: 404 });
    }

    // Delete the first matching document (should only be one)
    const docToDelete = querySnapshot.docs[0];
    await deleteDoc(doc(db, 'watchlist', docToDelete.id));
    
    return NextResponse.json({ message: 'Item removed from watchlist' });
  } catch (error) {
    console.error('Error removing from watchlist:', error);
    return NextResponse.json({ error: 'Failed to remove from watchlist' }, { status: 500 });
  }
} 