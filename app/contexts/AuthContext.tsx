"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { authAPI, userAPI, getToken, removeToken, isTokenExpired, validateToken, User, setToken, verifyTokenWithAPI } from "@/lib/api-auth";

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string, country?: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  loading: boolean;
  showLoginPopup: boolean;
  setShowLoginPopup: (show: boolean) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  // Check token validity and auto-logout if expired
  const checkTokenValidity = async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      setUser(null);
      return;
    }

    // Always verify with backend for security
    const isValid = await verifyTokenWithAPI(token);
    if (!isValid) {
      removeToken();
      setUser(null);
      setShowLoginPopup(true);
      setLoading(false);
      return;
    }

    try {
      const currentUser = await userAPI.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error("Token validation failed:", error);
      removeToken();
      setUser(null);
      setShowLoginPopup(true);
    } finally {
      setLoading(false);
    }
  };

  // Set up token expiry check interval
  useEffect(() => {
    checkTokenValidity();

    // Check token every 5 minutes
    const interval = setInterval(() => {
      const token = getToken();
      if (token && isTokenExpired(token)) {
        removeToken();
        setUser(null);
        setShowLoginPopup(true);
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await authAPI.login(email, password);
      if (response.token) {
        setToken(response.token);
        console.log('LOGIN: token saved to localStorage:', response.token);
        // Immediately verify and fetch user info after login
        await checkTokenValidity();
      }
      setShowLoginPopup(false);
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    try {
      // Open Google OAuth popup
      const width = 500;
      const height = 600;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      const popup = window.open(
        `${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000'}/auth/google/login`,
        'google-login',
        `width=${width},height=${height},left=${left},top=${top}`
      );

      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }

      // Listen for message from popup
      const response = await new Promise((resolve, reject) => {
        const handleMessage = (event: MessageEvent) => {
          if (event.origin !== (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000')) {
            return;
          }

          if (event.data.type === 'GOOGLE_LOGIN_SUCCESS') {
            window.removeEventListener('message', handleMessage);
            popup.close();
            resolve(event.data);
          } else if (event.data.type === 'GOOGLE_LOGIN_ERROR') {
            window.removeEventListener('message', handleMessage);
            popup.close();
            reject(new Error(event.data.error));
          }
        };

        window.addEventListener('message', handleMessage);

        // Check if popup was closed manually
        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            window.removeEventListener('message', handleMessage);
            reject(new Error('Login cancelled'));
          }
        }, 1000);
      });

      // Handle successful Google login
      if (response.token) {
        setToken(response.token);
        console.log('GOOGLE LOGIN: token saved to localStorage:', response.token);
        await checkTokenValidity();
      }
      setShowLoginPopup(false);
    } catch (error) {
      console.error("Google login error:", error);
      throw error;
    }
  };

  const register = async (name: string, email: string, password: string, country?: string) => {
    try {
      await authAPI.register(name, email, password, country);
    } catch (error) {
      console.error("Registration error:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
      setUser(null);
      setShowLoginPopup(false);
    } catch (error) {
      console.error("Logout error:", error);
      // Even if API call fails, clear local state
      removeToken();
      setUser(null);
      setShowLoginPopup(false);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await authAPI.forgotPassword(email);
    } catch (error) {
      console.error("Password reset error:", error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      loginWithGoogle,
      register,
      logout, 
      resetPassword, 
      loading,
      showLoginPopup,
      setShowLoginPopup
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
