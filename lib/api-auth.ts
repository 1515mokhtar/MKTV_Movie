import API_BASE_URL from './api_auth.config';

// Types for API responses
export interface User {
  id: string;
  name: string;
  email: string;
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

// API request helper
const apiRequest = async (
  endpoint: string,
  options: RequestInit = {}
): Promise<any> => {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const fullUrl = `${API_BASE_URL}${endpoint}`;
  console.log('API Request:', {
    url: fullUrl,
    method: options.method || 'GET',
    headers,
    body: options.body
  });

  const response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  console.log('API Response:', {
    url: fullUrl,
    status: response.status,
    statusText: response.statusText,
    ok: response.ok
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('API Error:', {
      url: fullUrl,
      status: response.status,
      errorData
    });
    throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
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

  // Login user
  login: async (email: string, password: string): Promise<LoginResponse> => {
    console.log('Attempting login for:', email);
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    
    console.log('Login response:', response);
    
    // Store token on successful login
    if (response.token) {
      setToken(response.token);
      console.log('Token stored successfully');
    }
    
    return response;
  },

  // Google OAuth login
  googleLogin: async (): Promise<LoginResponse> => {
    console.log('Initiating Google OAuth login');
    const response = await apiRequest('/auth/google/login', {
      method: 'POST',
    });
    
    console.log('Google login response:', response);
    
    // Store token on successful login
    if (response.token) {
      setToken(response.token);
      console.log('Google token stored successfully');
    }
    
    return response;
  },

  // Google OAuth callback
  googleCallback: async (code: string): Promise<LoginResponse> => {
    console.log('Processing Google OAuth callback');
    const response = await apiRequest('/auth/google/callback', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    
    console.log('Google callback response:', response);
    
    // Store token on successful login
    if (response.token) {
      setToken(response.token);
      console.log('Google callback token stored successfully');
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
      console.error('Logout API error:', error);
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

  // Get current user (using token)
  getCurrentUser: async (): Promise<User> => {
    const token = getToken();
    if (!token) throw new Error('No token');
    // Decode the userId from the JWT token
    const payload = JSON.parse(atob(token.split('.')[1]));
    const userId = payload.userId || payload.id || payload.user_id || payload.sub;
    if (!userId) throw new Error('No userId in token');
    return await userAPI.getUser(userId);
  },

  // Update user
  updateUser: async (userId: string, userData: Partial<User>): Promise<User> => {
    return apiRequest(`/user/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  },

  // Get user connection history
  getConnectionHistory: async (userId: string): Promise<ConnectionLog[]> => {
    return apiRequest(`/user/${userId}/connections`, {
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

export const verifyTokenWithAPI = async (token: string): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/verify`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.ok;
  } catch {
    return false;
  }
}; 