'use client'

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function GoogleLoginPopup() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleGoogleLogin = async () => {
      try {
        setLoading(true);
        
        // Get the authorization code from URL parameters
        const code = searchParams.get('code');
        const error = searchParams.get('error');
        
        if (error) {
          throw new Error(error);
        }
        
        if (!code) {
          // No code means we need to initiate the OAuth flow
          const response = await fetch('/api/auth/google/login', {
            method: 'POST',
          });
          
          if (!response.ok) {
            throw new Error('Failed to initiate Google login');
          }
          
          const data = await response.json();
          
          // Redirect to Google OAuth
          window.location.href = data.authUrl;
          return;
        }
        
        // We have a code, exchange it for a token
        const response = await fetch('/api/auth/google/callback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ code }),
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Authentication failed');
        }
        
        const data = await response.json();
        
        // Send success message to parent window
        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_LOGIN_SUCCESS',
            token: data.token,
            user: data.user,
            isNewUser: data.isNewUser,
          }, window.location.origin);
        }
        
        // Close popup
        window.close();
        
      } catch (error: any) {
        console.error('Google login error:', error);
        setError(error.message || 'Authentication failed');
        
        // Send error message to parent window
        if (window.opener) {
          window.opener.postMessage({
            type: 'GOOGLE_LOGIN_ERROR',
            error: error.message || 'Authentication failed',
          }, window.location.origin);
        }
        
        // Close popup after a short delay
        setTimeout(() => {
          window.close();
        }, 3000);
      } finally {
        setLoading(false);
      }
    };

    handleGoogleLogin();
  }, [searchParams]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Connecting to Google...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Authentication Failed</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <p className="text-sm text-gray-500">This window will close automatically...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Authentication successful!</p>
        <p className="text-sm text-gray-500">Redirecting...</p>
      </div>
    </div>
  );
} 