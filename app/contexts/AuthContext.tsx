"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { auth } from "@/lib/firebase";
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { ApiError, authAPI, userAPI, getToken, removeToken, isTokenExpired, setToken, verifyTokenWithAPI, User } from "@/lib/api-auth";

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
  authError: string | null;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const GOOGLE_REDIRECT_PENDING_KEY = "google_login_redirect_pending";

function readSession(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Storage can be blocked in private mode; the flow still works without the flag.
  }
}

function removeSession(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Ignore blocked storage.
  }
}

// Firebase signInWithPopup calls window.open directly. Some browsers and in-app
// webviews remove window.open, and some extensions replace it. Detect this and
// use the Firebase redirect flow instead.
function isPopupAvailable(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.open !== "function") return false;
  try {
    return Function.prototype.toString.call(window.open).includes("[native code]");
  } catch {
    return true;
  }
}

function isPopupEnvironmentError(error: any): boolean {
  if (error?.code === "auth/operation-not-supported-in-this-environment") return true;
  if (error?.code === "auth/popup-blocked") return true;
  return /window\.open is not a function|open is not a function/i.test(String(error?.message || ""));
}

// Ready-to-display message for each Google sign-in failure.
function friendlyGoogleError(error: any): string {
  const code = String(error?.code || "");
  switch (code) {
    case "auth/unauthorized-domain":
      return "Google sign-in is not allowed for this website. Add this domain to the Firebase Authorized domains.";
    case "auth/popup-blocked":
      return "The browser blocked the Google popup. Allow popups for this site and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/operation-not-supported-in-this-environment":
      return "Google sign-in is not supported in this browser.";
    case "auth/network-request-failed":
      return "Network error during Google sign-in. Check your connection and try again.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using another sign-in method.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
  }
  if (error instanceof ApiError) {
    if (error.status === 401) return "The server rejected the Google session. Please try again.";
    if (error.status === 0) return error.message;
    if (error.status >= 500) return "The sign-in server is unavailable right now. Please try again.";
    return error.message;
  }
  const message = String(error?.message || "");
  if (/Invalid Firebase ID token/i.test(message)) return "The server rejected the Google session. Please try again.";
  return message || "Google sign-in failed. Please try again.";
}

// Firebase consumes the redirect result only once per page load. Share the
// promise so React re-renders or double effects cannot read it twice.
let redirectResultPromise: Promise<{ user: FirebaseUser | null; error: any }> | null = null;

function readRedirectResult(): Promise<{ user: FirebaseUser | null; error: any }> {
  if (!redirectResultPromise) {
    redirectResultPromise = getRedirectResult(auth)
      .then((result) => ({ user: result?.user ?? null, error: null as any }))
      .catch((error) => ({ user: null as FirebaseUser | null, error }));
  }
  return redirectResultPromise;
}

// When the redirect returns, Firebase restores the user a moment later on some
// browsers. Wait for it before deciding that the sign-in failed.
function waitForFirebaseUser(timeoutMs: number): Promise<FirebaseUser | null> {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (firebaseUser: FirebaseUser | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      unsubscribe();
      resolve(firebaseUser ?? auth.currentUser ?? null);
    };
    const timer = setTimeout(() => finish(auth.currentUser ?? null), timeoutMs);
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => finish(firebaseUser));
  });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLoginPopup, setShowLoginPopup] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = () => setAuthError(null);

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

  // Restore the saved session. A rejected token ends the session; a temporary
  // network or server failure keeps the token and shows a message instead.
  const restoreSession = async (): Promise<boolean> => {
    const token = getToken();
    if (!token) {
      setUser(null);
      return false;
    }

    const check = await verifyTokenWithAPI(token);

    if (check === "invalid") {
      removeToken();
      setUser(null);
      setShowLoginPopup(true);
      return false;
    }

    try {
      const currentUser = await userAPI.getCurrentUser();
      if (!currentUser) {
        throw new ApiError("Your profile could not be loaded. Please try again.", 500);
      }
      setUser(currentUser);
      setAuthError(null);
      return true;
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 500;
      console.error("Profile loading failed:", error instanceof Error ? error.message : "unknown error");
      if (status === 401 || status === 403 || status === 404) {
        removeToken();
        setUser(null);
        setShowLoginPopup(true);
        return false;
      }
      // Temporary failure: keep the token, do not send the user back to login.
      setAuthError("Cannot load your profile right now. Your session is kept. Please try again.");
      return false;
    }
  };

  // Check token validity and auto-logout only when the token is truly invalid.
  const checkTokenValidity = async (): Promise<boolean> => {
    try {
      return await restoreSession();
    } finally {
      setLoading(false);
    }
  };

  // Exchange the Firebase ID token with the Auth API and load the profile.
  const completeGoogleSignIn = async (firebaseUser: FirebaseUser) => {
    const idToken = await firebaseUser.getIdToken();

    // The backend verifies the Firebase ID token with Firebase Admin SDK.
    const response = await authAPI.googleLogin(idToken);
    if (!response || !response.token) {
      throw new Error("The server did not return a session for your Google account.");
    }
    setToken(response.token);

    const profile = await userAPI.getCurrentUser();
    if (!profile || !profile.id) {
      throw new Error("Your profile could not be loaded. Please try again.");
    }
    setUser(profile);
    setShowLoginPopup(false);
    setAuthError(null);
  };

  // Finish the Google redirect flow after the browser returns to the app.
  const finishGoogleRedirect = async (): Promise<FirebaseUser | null> => {
    const redirectPending = readSession(GOOGLE_REDIRECT_PENDING_KEY) === "1";
    const { user: redirectUser, error } = await readRedirectResult();

    if (error) {
      // Example: auth/unauthorized-domain, auth/network-request-failed.
      console.error("Google redirect login error:", error?.code || error?.message || "unknown error");
      await firebaseSignOut(auth).catch(() => {});
      setAuthError(friendlyGoogleError(error));
      removeSession(GOOGLE_REDIRECT_PENDING_KEY);
      return null;
    }

    let firebaseUser = redirectUser;
    if (!firebaseUser && redirectPending) {
      firebaseUser = await waitForFirebaseUser(4000);
    }

    if (!firebaseUser) {
      if (redirectPending) {
        setAuthError("Google sign-in did not complete. Please try again.");
      }
      removeSession(GOOGLE_REDIRECT_PENDING_KEY);
      return null;
    }

    try {
      await completeGoogleSignIn(firebaseUser);
      removeSession(GOOGLE_REDIRECT_PENDING_KEY);
      return firebaseUser;
    } catch (loginError) {
      console.error("Google redirect login error:", loginError instanceof Error ? loginError.message : "unknown error");
      await firebaseSignOut(auth).catch(() => {});
      setAuthError(friendlyGoogleError(loginError));
      removeSession(GOOGLE_REDIRECT_PENDING_KEY);
      return null;
    }
  };

  useEffect(() => {
    let cancelled = false;

    const initAuth = async () => {
      // 1. A Google redirect may be returning. Finish it before anything else.
      const firebaseUser = await finishGoogleRedirect();
      if (cancelled) return;

      if (firebaseUser) {
        setLoading(false);
        if (typeof window !== "undefined" && window.location.pathname === "/login") {
          window.location.replace("/");
        }
        return;
      }

      // 2. Otherwise restore the saved session.
      await checkTokenValidity();
    };

    initAuth();

    // Check token every 5 minutes
    const interval = setInterval(() => {
      const token = getToken();
      if (token && isTokenExpired(token)) {
        removeToken();
        setUser(null);
        setShowLoginPopup(true);
      }
    }, 5 * 60 * 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await authAPI.login(email, password);
      if (!response || !response.token) {
        throw new Error("The server did not return a session.");
      }
      setToken(response.token);
      // Clear any previous Firebase web session to keep one identity.
      await firebaseSignOut(auth).catch(() => {});
      // Load the profile from GET /user/me so the Navbar updates at once.
      const profileLoaded = await checkTokenValidity();
      if (!profileLoaded) {
        setShowLoginPopup(false);
        throw new Error("Unable to load your profile. Please try again.");
      }
      setShowLoginPopup(false);
    } catch (error) {
      console.error("Login error:", error instanceof Error ? error.message : "unknown error");
      throw error;
    }
  };

  const startGoogleRedirect = async (provider: GoogleAuthProvider) => {
    writeSession(GOOGLE_REDIRECT_PENDING_KEY, "1");
    await setPersistence(auth, browserLocalPersistence);
    await signInWithRedirect(auth, provider);
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();

    // No usable window.open (webview, mobile browser, extension): use redirect.
    if (!isPopupAvailable()) {
      await startGoogleRedirect(provider);
      return;
    }

    try {
      await setPersistence(auth, browserLocalPersistence);
      const result = await signInWithPopup(auth, provider);
      await completeGoogleSignIn(result.user);
    } catch (error: any) {
      console.error("Google login error:", error?.code || error?.message || "unknown error");
      if (isPopupEnvironmentError(error)) {
        await startGoogleRedirect(provider);
        return;
      }
      if (error?.code === "auth/popup-closed-by-user" || error?.code === "auth/cancelled-popup-request") {
        // No automatic retry after a user cancellation.
        throw new Error(friendlyGoogleError(error));
      }
      // The API exchange or the profile load failed: clear the Firebase web user.
      await firebaseSignOut(auth).catch(() => {});
      throw new Error(friendlyGoogleError(error));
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
      setAuthError(null);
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
      setShowLoginPopup,
      authError,
      clearAuthError
    }}>
      {loading ? (
        <div className="min-h-screen flex items-center justify-center" role="status" aria-live="polite">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="sr-only">Loading</span>
        </div>
      ) : children}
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
