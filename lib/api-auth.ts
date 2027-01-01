import API_BASE_URL from './api_auth.config';

// Types for API responses
export interface User {
  id: string;
  uid: string;
  name: string;
  displayName?: string;
  email: string;
  photoURL?: string;
  profilePicture?: string;
  preferences?: string;
  birthday?: string;
  phoneNumber?: string;
  country?: string;
  planType?: string;
  planExpiration?: string;
  role?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
  message: string;
}

export interface RegisterResponse {
  message: string;
  userId: string;
}

export interface ConnectionLog {
  id: string;
  userId: string;
  type: 'login' | 'logout';
  timestamp: string;
  ip?: string;
  userAgent?: string;
}

// Token management
export const getToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('auth_token');
  }
  return null;
};

export const setToken = (token: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('auth_token', token);
  }
};

export const removeToken = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth_token');
  }
};

// Check if token is expired
export const isTokenExpired = (token: string): boolean => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Date.now() / 1000;
    return payload.exp < currentTime;
  } catch {
    return true;
  }
};

// Error with the HTTP status, so callers can tell a rejected session (401/403)
// from a temporary network or server failure (status 0 or 5xx).
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// API request helper (authenticated with the application JWT)
export const apiRequest = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<any> => {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (error) {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(errorData.message || `HTTP error! status: ${response.status}`, response.status);
  }

  if (response.status === 204) return null;
  return response.json().catch(() => null);
};

// Authentication API calls
export const authAPI = {
  // Register a new user
  register: async (name: string, email: string, password: string, country?: string): Promise<RegisterResponse> => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, country }),
    });
  },

  // Login user (email/password)
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (response.token) {
      setToken(response.token);
    }

    return response;
  },

  // Google login: Firebase client sign-in produces an ID token, verified by the API
  googleLogin: async (idToken: string): Promise<LoginResponse> => {
    const response = await apiRequest('/auth/google/login', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });

    if (response.token) {
      setToken(response.token);
    }

    return response;
  },

  // Logout user
  logout: async (): Promise<void> => {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout API error:', error instanceof Error ? error.message : 'unknown error');
    } finally {
      // Always remove token from localStorage
      removeToken();
    }
  },

  // Forgot password
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  // Reset password with token
  resetPassword: async (token: string, newPassword: string): Promise<{ message: string }> => {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  },

  // Verify reset token
  verifyResetToken: async (token: string): Promise<{ valid: boolean }> => {
    return apiRequest(`/auth/reset-password/${token}`, {
      method: 'GET',
    });
  },
};

// User API calls
export const userAPI = {
  // Get user by ID
  getUser: async (userId: string): Promise<User> => {
    return apiRequest(`/user/${userId}`, {
      method: 'GET',
    });
  },

  // Get the authenticated user's profile
  getCurrentUser: async (): Promise<User> => {
    return await apiRequest('/user/me');
  },

  // Update only the authenticated user's profile
  updateUser: async (_userId: string, userData: Partial<User>): Promise<User> => {
    return apiRequest('/user/me', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  // Get only the authenticated user's connection history
  getConnectionHistory: async (_userId: string): Promise<ConnectionLog[]> => {
    return apiRequest('/user/me/connections', {
      method: 'GET',
    });
  },
};

// Token validation helper
export const validateToken = async (): Promise<boolean> => {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    removeToken();
    return false;
  }

  try {
    await userAPI.getCurrentUser();
    return true;
  } catch {
    removeToken();
    return false;
  }
}; 

// 'valid': the API accepted the token.
// 'invalid': the API rejected the token (401/403/404): the session is over.
// 'unreachable': network error or server error (5xx): the session must be kept.
export type TokenCheckResult = 'valid' | 'invalid' | 'unreachable';

export const verifyTokenWithAPI = async (token: string): Promise<TokenCheckResult> => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/verify`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    if (response.ok) return 'valid';
    if (response.status === 401 || response.status === 403 || response.status === 404) return 'invalid';
    return 'unreachable';
  } catch {
    return 'unreachable';
  }
}; 