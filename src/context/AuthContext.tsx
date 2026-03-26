import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/api.service';
import { API_ENDPOINTS, AUTH_USER_TYPES } from '../config/api.config';
import { router } from 'expo-router';

export interface User {
  type?: string;
  accessToken?: string;
  refreshToken?: string;
  subscription?: boolean;
  admin?: { name?: string };
  employee?: { name?: string };
  email?: string;
  [key: string]: any;
}

export interface LoginResult {
  success: boolean;
  subscriptionActive?: boolean;
  role?: string | null;
  message?: string;
}

export interface AuthContextType {
  user: User | null;
  authRole: string | null;
  subscriptionActive: boolean;
  login: (credentials: any, rememberMe?: boolean) => Promise<LoginResult>;
  logout: () => Promise<void>;
  loading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEYS = {
  accessToken: 'accessToken',
  refreshToken: 'refreshToken',
  authUser: 'authUser',
};

const parseErrorMessage = (error: any, fallback = 'Something went wrong') => {
  return error?.response?.data?.message || error?.message || fallback;
};

const isValidUserType = (authData: User) => authData?.type ? AUTH_USER_TYPES.includes(authData.type) : false;

const getRoleFromAuthData = (authData: User | null) => {
  if (!authData) return null;
  if (authData.type === 'admin') return 'admin';
  if (authData.type === 'employee') return 'employee';
  if (authData.type === 'super_admin') return 'super_admin';
  return null;

};



export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authRole, setAuthRole] = useState<string | null>(null);
  const [subscriptionActive, setSubscriptionActive] = useState(true);

  useEffect(() => {
    void checkAuth();
  }, []);

  const persistAuth = async (authData: User, rememberMe = true) => {
    if (!rememberMe) return;

    try {
      if (authData?.accessToken) {
        await AsyncStorage.setItem(STORAGE_KEYS.accessToken, String(authData.accessToken));
      }
      if (authData?.refreshToken) {
        await AsyncStorage.setItem(STORAGE_KEYS.refreshToken, String(authData.refreshToken));
      }
      await AsyncStorage.setItem(STORAGE_KEYS.authUser, JSON.stringify(authData));
    } catch (e) {
      console.error('Failed to save auth data', e);
    }
  };

  const clearAuthState = async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.accessToken);
      await AsyncStorage.removeItem(STORAGE_KEYS.refreshToken);
      await AsyncStorage.removeItem(STORAGE_KEYS.authUser);
    } catch (e) {
      console.error('Failed to clear auth state', e);
    }

    setUser(null);
    setAuthRole(null);
    setSubscriptionActive(true);
    setIsAuthenticated(false);
  };

  const applyAuthData = (authData: User) => {
    const role = getRoleFromAuthData(authData);
    setUser(authData);
    setAuthRole(role);
    setSubscriptionActive(authData?.subscription !== false);
    setIsAuthenticated(Boolean(role));
  };

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.accessToken);
      const authUserStr = await AsyncStorage.getItem(STORAGE_KEYS.authUser);

      if (!token || !authUserStr) {
        setLoading(false);
        return;
      }

      const storedUser: User = JSON.parse(authUserStr);
      applyAuthData(storedUser);

      const autoLoginResponse = await apiService.get(API_ENDPOINTS.AUTO_LOGIN);
      const serverAuthData: User = autoLoginResponse?.data;

      if (!serverAuthData || !isValidUserType(serverAuthData)) {
        throw new Error('Invalid user type');
      }

      // Keep token from local storage if auto-login response does not include it.
      if (!serverAuthData.accessToken && storedUser?.accessToken) {
        serverAuthData.accessToken = storedUser.accessToken;
      }

      applyAuthData(serverAuthData);
      await persistAuth(serverAuthData, true);
    } catch (_) {
      await clearAuthState();
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials: any, rememberMe = true): Promise<LoginResult> => {
    try {
      const response = await apiService.post(API_ENDPOINTS.LOGIN, credentials);
      const authData: User = response?.data;

      if (!authData || !isValidUserType(authData)) {
        return { success: false, message: 'Invalid user type' };
      }

      applyAuthData(authData);
      await persistAuth(authData, rememberMe);

      return {
        success: true,
        subscriptionActive: authData?.subscription !== false,
        role: getRoleFromAuthData(authData),
      };
    } catch (error) {
      return {
        success: false,
        message: parseErrorMessage(error, 'Login failed'),
      };
    }
  };

  const logout = async () => {
    await clearAuthState();
    router.replace('/login');
  };

  const value: AuthContextType = {
    user,
    authRole,
    subscriptionActive,
    login,
    logout,
    loading,
    isAuthenticated,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
