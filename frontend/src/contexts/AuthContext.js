import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { authAPI } from '../utils/api';
import toast from 'react-hot-toast';

// Auth context
const AuthContext = createContext();

// Auth reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_USER':
      return { ...state, user: action.payload, loading: false };
    case 'SET_SUBSCRIPTION':
      return { ...state, subscription: action.payload };
    case 'LOGOUT':
      return { ...state, user: null, subscription: null, loading: false };
    default:
      return state;
  }
};

// Initial state
const initialState = {
  user: null,
  subscription: null,
  loading: true,
};

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check if user is logged in on app start
  useEffect(() => {
    let mounted = true;
    
    const initializeAuth = async () => {
      try {
        await checkAuthStatus();
      } catch (error) {
        console.error('Auth initialization failed:', error);
        if (mounted) {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const checkAuthStatus = async () => {
    console.log('🔍 Checking auth status...');
    const token = localStorage.getItem('token');
    
    if (!token) {
      console.log('❌ No token found, setting loading to false');
      dispatch({ type: 'SET_LOADING', payload: false });
      return;
    }

    console.log('🔑 Token found, checking with backend...');

    try {
      // Add timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Auth check timeout')), 10000)
      );
      
      const response = await Promise.race([
        authAPI.getProfile(),
        timeoutPromise
      ]);
      
      console.log('✅ Auth check successful, user authenticated');
      dispatch({ type: 'SET_USER', payload: response.data.user });
      dispatch({ type: 'SET_SUBSCRIPTION', payload: response.data.subscription });
    } catch (error) {
      console.error('❌ Auth check failed:', error.message);
      // Don't remove token here if we get network errors, only for actual auth failures
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('🚫 Authentication failed, removing token');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } else {
        console.log('🌐 Network error, keeping token');
      }
      dispatch({ type: 'LOGOUT' });
    }
  };

  const login = async (credentials) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const response = await authAPI.login(credentials);
      
      const { token, user, subscription } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      dispatch({ type: 'SET_USER', payload: user });
      dispatch({ type: 'SET_SUBSCRIPTION', payload: subscription });
      
      toast.success('Login successful!');
      return { success: true };
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      const message = error.response?.data?.message || 'Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const register = async (userData) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const response = await authAPI.register(userData);
      
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      dispatch({ type: 'SET_USER', payload: user });
      
      toast.success('Registration successful!');
      return { success: true };
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false });
      const message = error.response?.data?.message || 'Registration failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    dispatch({ type: 'LOGOUT' });
    toast.success('Logged out successfully');
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await authAPI.updateProfile(profileData);
      dispatch({ type: 'SET_USER', payload: response.data.user });
      toast.success('Profile updated successfully');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Profile update failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const updateSubscription = (subscription) => {
    dispatch({ type: 'SET_SUBSCRIPTION', payload: subscription });
  };

  const value = {
    user: state.user,
    subscription: state.subscription,
    loading: state.loading,
    login,
    register,
    logout,
    updateProfile,
    updateSubscription,
    checkAuthStatus,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
