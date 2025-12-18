// Authentication Service - JWT Token Management

const TOKEN_KEY = 'recommendweb_token';
const USER_KEY = 'recommendweb_user';

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  isAdmin: boolean;
  role: string;
  createdAt?: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: AuthUser;
  error?: string;
  refreshed?: boolean;
}


// Save token and user to localStorage
export function saveAuth(token: string, user: AuthUser): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('[auth] Failed to save auth:', err);
  }
}

// Get stored token
export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (err) {
    return null;
  }
}

// Get stored user
export function getStoredUser(): AuthUser | null {
  try {
    const userData = localStorage.getItem(USER_KEY);
    return userData ? JSON.parse(userData) : null;
  } catch (err) {
    return null;
  }
}

// Clear auth data (logout)
export function clearAuth(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch (err) {
    console.error('[auth] Failed to clear auth:', err);
  }
}

// Check if user is authenticated (has valid token)
export function isAuthenticated(): boolean {
  return !!getToken();
}

// Verify token with server and get user info
export async function verifySession(): Promise<AuthResponse> {
  const token = getToken();
  
  if (!token) {
    return { success: false, error: 'No token found' };
  }
  
  try {
    const response = await fetch('/api/auth/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    
    if (!response.ok || !data.success) {
      // Token invalid or expired, clear auth
      clearAuth();
      return { success: false, error: data.error || 'Session expired' };
    }
    
    // If token was refreshed, save new token
    if (data.token && data.refreshed) {
      saveAuth(data.token, data.user);
    }
    
    return { success: true, user: data.user, token: data.token };
  } catch (err) {
    console.error('[auth] Session verification failed:', err);
    return { success: false, error: 'Network error' };
  }
}

// Login
export async function login(email: string, password: string): Promise<AuthResponse> {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    
    if (!response.ok || !data.success) {
      return { success: false, error: data.error || 'Login failed' };
    }
    
    // Save auth data
    if (data.token && data.user) {
      saveAuth(data.token, data.user);
    }
    
    return { success: true, token: data.token, user: data.user };
  } catch (err) {
    console.error('[auth] Login failed:', err);
    return { success: false, error: 'Network error' };
  }
}

// Logout
export async function logout(): Promise<void> {
  const token = getToken();
  
  // Call logout endpoint (optional, for audit logging)
  if (token) {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (err) {
      // Ignore errors, we're logging out anyway
    }
  }
  
  clearAuth();
}

// Register (returns token for auto-login)
export async function register(email: string, password: string, username: string, agreedToTerms: boolean): Promise<AuthResponse> {
  if (!agreedToTerms) {
    return { success: false, error: '利用規約とプライバシーポリシーへの同意が必要です。' };
  }
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, username })
    });
    
    const data = await response.json();
    
    if (!response.ok || !data.success) {
      return { success: false, error: data.error || 'Registration failed' };
    }
    
    // Save auth data for auto-login
    if (data.token && data.user) {
      saveAuth(data.token, data.user);
    }
    
    return { success: true, token: data.token, user: data.user };
  } catch (err) {
    console.error('[auth] Registration failed:', err);
    return { success: false, error: 'Network error' };
  }
}

// Get auth header for API requests
export function getAuthHeader(): Record<string, string> {
  const token = getToken();
  if (token) {
    return { 'Authorization': `Bearer ${token}` };
  }
  return {};
}

// Profile update interface
export interface ProfileUpdateData {
  username?: string;
  avatar?: string | null;
  bio?: string;
}

export interface ProfileResponse {
  success: boolean;
  user?: {
    id: string;
    email: string;
    username: string;
    avatar: string | null;
    bio: string;
    updatedAt?: string;
  };
  token?: string;
  error?: string;
}

// Update user profile
export async function updateProfile(data: ProfileUpdateData): Promise<ProfileResponse> {
  const token = getToken();
  
  if (!token) {
    return { success: false, error: '認証が必要です' };
  }
  
  try {
    const response = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    
    const result = await response.json();
    
    if (!response.ok || !result.success) {
      return { success: false, error: result.error || 'プロフィール更新に失敗しました' };
    }
    
    // Update stored user with new data
    if (result.token && result.user) {
      const storedUser = getStoredUser();
      if (storedUser) {
        const updatedUser: AuthUser = {
          ...storedUser,
          username: result.user.username
        };
        saveAuth(result.token, updatedUser);
      }
    }
    
    return { success: true, user: result.user, token: result.token };
  } catch (err) {
    console.error('[auth] Profile update failed:', err);
    return { success: false, error: 'ネットワークエラー' };
  }
}

// --- Content Reporting ---

import { ReportReason } from '../types';

export interface ReportData {
  targetId: string;
  targetType: 'product' | 'user' | 'comment';
  reason: ReportReason;
  description?: string;
}

export interface ReportResponse {
  success: boolean;
  error?: string;
}

// Submit a report
export async function submitReport(reportData: ReportData): Promise<ReportResponse> {
  const token = getToken();
  if (!token) {
    return { success: false, error: '通報するにはログインが必要です。' };
  }

  try {
    const response = await fetch('/api/report', {
      method: 'POST',
      headers: getAuthHeader(),
      body: JSON.stringify(reportData),
    });

    const result = await response.json();
    return result as ReportResponse;

  } catch (err) {
    console.error('[report] Failed to submit report:', err);
    return { success: false, error: 'ネットワークエラーにより通報に失敗しました。' };
  }
}

// Change password
export async function changePassword(currentPassword: string, newPassword: string): Promise<AuthResponse> {
  const token = getToken();
  
  if (!token) {
    return { success: false, error: '認証が必要です' };
  }
  
  try {
    const response = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    
    const data = await response.json();
    
    if (!response.ok || !data.success) {
      return { success: false, error: data.error || 'パスワード変更に失敗しました' };
    }
    
    return { success: true };
  } catch (err) {
    console.error('[auth] Password change failed:', err);
    return { success: false, error: 'ネットワークエラー' };
  }
}
