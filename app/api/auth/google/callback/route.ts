import { NextResponse } from 'next/server';

// Ancien callback OAuth Google cote Next : desactive.
// Le backend verifie maintenant directement l'ID token Firebase via Firebase Admin SDK.
function gone() {
  return NextResponse.json(
    { error: 'Deprecated. Use Firebase signInWithPopup and POST /auth/google/login on the Auth API.' },
    { status: 410 }
  );
}
export async function GET() { return gone(); }
export async function POST() { return gone(); }
