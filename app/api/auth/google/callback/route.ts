import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, doc, setDoc } from 'firebase/firestore';
import jwt from 'jsonwebtoken';

interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  picture: string;
  verified_email: boolean;
}

async function getGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch user info from Google');
  }

  return response.json();
}

async function exchangeCodeForToken(code: string): Promise<string> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000'}/api/auth/google/callback`;

  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth not properly configured');
  }

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    console.error('Token exchange error:', errorData);
    throw new Error('Failed to exchange code for token');
  }

  const data = await response.json();
  return data.access_token;
}

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();

    if (!code) {
      return NextResponse.json({ error: 'Authorization code is required' }, { status: 400 });
    }

    // Exchange authorization code for access token
    const accessToken = await exchangeCodeForToken(code);

    // Get user info from Google
    const googleUserInfo = await getGoogleUserInfo(accessToken);

    // Check if user exists in our database
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', googleUserInfo.email));
    const querySnapshot = await getDocs(q);

    let user;
    let isNewUser = false;

    if (querySnapshot.empty) {
      // Create new user
      isNewUser = true;
      const newUser = {
        name: googleUserInfo.name,
        email: googleUserInfo.email,
        profilePicture: googleUserInfo.picture,
        emailVerified: googleUserInfo.verified_email,
        authProvider: 'google',
        googleId: googleUserInfo.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const userDocRef = await addDoc(usersRef, newUser);
      user = {
        id: userDocRef.id,
        ...newUser,
      };
    } else {
      // User exists, update their information
      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      
      // Update user data with latest Google info
      const updatedUser = {
        ...userData,
        name: googleUserInfo.name,
        profilePicture: googleUserInfo.picture,
        emailVerified: googleUserInfo.verified_email,
        googleId: googleUserInfo.id,
        updatedAt: new Date().toISOString(),
      };

      await setDoc(doc(db, 'users', userDoc.id), updatedUser);
      user = {
        id: userDoc.id,
        ...updatedUser,
      };
    }

    // Generate JWT token
    const jwtSecret = process.env.JWT_SECRET || 'your-secret-key';
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        authProvider: 'google'
      },
      jwtSecret,
      { expiresIn: '7d' }
    );

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
        emailVerified: user.emailVerified,
      },
      isNewUser,
    });
  } catch (error) {
    console.error('Google callback error:', error);
    return NextResponse.json({ error: 'Authentication failed' }, { status: 500 });
  }
} 