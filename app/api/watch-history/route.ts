import { NextResponse } from 'next/server';

// Route desactivee : l'historique prive passe uniquement par l'API Express securisee.
export async function GET() {
  return NextResponse.json({ error: 'Deprecated. Use GET /watch-history on the Auth API with a Bearer token.' }, { status: 410 });
}
export async function POST() {
  return NextResponse.json({ error: 'Deprecated. Use POST /watch-history on the Auth API with a Bearer token.' }, { status: 410 });
}
export async function DELETE() {
  return NextResponse.json({ error: 'Deprecated. Use DELETE /watch-history on the Auth API with a Bearer token.' }, { status: 410 });
}
