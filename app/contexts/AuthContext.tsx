"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import { GoogleAuthProvider, signInWithPopup, signOut as firebaseSignOut } from "firebase/auth";
import { authAPI, userAPI, getToken, removeToken, isTokenExpired, setToken, verifyTokenWithAPI, User } from "@/lib/api-auth";

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string, country?: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshUser: () => Promise<User | null>;
  loading: boolean;
  showLoginPopup: boolean;
  setShowLoginPopup: (show: boolean) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  // Load the connected user's profile from the secured API (GET /user/me).
  const refreshUser = async (): Promise<User | null> => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return null;
    }
    const currentUser = await userAPI.getCurrentUser();
    setUser(currentUser);
    return currentUser;
  };

  // Check token validity and auto-logout if expired
  const checkTokenValidity = async (): Promise<boolean> => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      setUser(null);
      return false;
    }

    // Always verify with backend for security
    const isValid = await verifyTokenWithAPI(token);
    if (!isValid) {
      removeToken();
      setUser(null);
      setShowLoginPopup(true);
      setLoading(false);
      return false;
    }

    try {
      const currentUser = await userAPI.getCurrentUser();
      setUser(currentUser);
      return true;
    } catch (error) {
      console.error("Profile loading failed:", error instanceof Error ? error.message : "unknown error");
      removeToken();
      setUser(null);
      setShowLoginPopup(true);
      return false;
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
        // Clear any previous Firebase web session to keep one identity.
        await firebaseSignOut(auth).catch(() => {});
        // Load the profile from GET /user/me so the Navbar updates at once.
        const profileLoaded = await checkTokenValidity();
        if (!profileLoaded) {
          setShowLoginPopup(false);
          throw new Error("Unable to load your profile. Please try again.");
        }
      }
      setShowLoginPopup(false);
    } catch (error) {
      console.error("Login error:", error instanceof Error ? error.message : "unknown error");
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const idToken = await result.user.getIdToken();

      // The backend verifies the Firebase ID token with Firebase Admin SDK.
      const response = await authAPI.googleLogin(idToken);
      if (response.token) {
        setToken(response.token);
        const profileLoaded = await checkTokenValidity();
        if (!profileLoaded) {
          setShowLoginPopup(false);
          throw new Error("Unable to load your profile. Please try again.");
        }
      }
      setShowLoginPopup(false);
    } catch (error: any) {
      console.error("Google login error:", error?.code || error?.message || "unknown error");
      if (error?.code === "auth/popup-closed-by-user") {
        throw new Error("Google login cancelled");
      }
      if (error?.code === "auth/popup-blocked") {
        throw new Error("Popup blocked. Please allow popups for this site.");
      }
      throw error;
    }
  };

  const register = async (name: string, email: string, password: string, country?: string) => {
    try {
      await authAPI.register(name, email, password, country);
    } catch (error) {
      console.error("Registration error:", error instanceof Error ? error.message : "unknown error");
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error("Logout API error:", error instanceof Error ? error.message : "unknown error");
    } finally {
      // Clear API and Firebase sessions even if the API call fails.
      try {
        await firebaseSignOut(auth);
      } catch (_) {
        // Firebase session may not exist for email/password users.
      }
      removeToken();
      setUser(null);
      setShowLoginPopup(false);
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await authAPI.forgotPassword(email);
    } catch (error) {
      console.error("Password reset error:", error instanceof Error ? error.message : "unknown error");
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
      refreshUser,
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
