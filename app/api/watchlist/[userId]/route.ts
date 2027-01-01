import { NextResponse } from 'next/server';

// Route desactivee : la watchlist privee passe uniquement par l'API Express securisee.
export async function GET() {
  return NextResponse.json({ error: 'Deprecated. Use GET /watchlist on the Auth API with a Bearer token.' }, { status: 410 });
}
export async function POST() {
  return NextResponse.json({ error: 'Deprecated. Use POST /watchlist on the Auth API with a Bearer token.' }, { status: 410 });
}
export async function DELETE() {
  return NextResponse.json({ error: 'Deprecated. Use DELETE /watchlist/:movieId on the Auth API with a Bearer token.' }, { status: 410 });
}
