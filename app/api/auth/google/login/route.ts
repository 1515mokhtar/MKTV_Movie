import { NextResponse } from 'next/server';

// Ancien flux OAuth Google cote Next : desactive.
// Le nouveau flux utilise Firebase Authentication (client) puis POST /auth/google/login sur l'API.
function gone() {
  return NextResponse.json(
    { error: 'Deprecated. Use Firebase signInWithPopup and POST /auth/google/login on the Auth API.' },
    { status: 410 }
  );
}
export async function GET() { return gone(); }
export async function POST() { return gone(); }
