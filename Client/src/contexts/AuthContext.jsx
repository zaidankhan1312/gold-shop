// frontend/src/contexts/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/authApi';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('goldchain_token'));
  const [loading, setLoading] = useState(true);

  // IMPORTANT: Try to restore user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('goldchain_user');
    const storedToken = localStorage.getItem('goldchain_token');
    
    if (storedToken && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        setToken(storedToken);
        setLoading(false);
        // Still verify with backend in background
        verifyUserWithBackend(storedToken);
      } catch (e) {
        console.error('Failed to parse stored user', e);
        setLoading(false);
      }
    } else if (storedToken) {
      setToken(storedToken);
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const verifyUserWithBackend = async (currentToken) => {
    try {
      const res = await authAPI.getMe();
      const userData = { ...res.data.user, role: res.data.role };
      setUser(userData);
      localStorage.setItem('goldchain_user', JSON.stringify(userData));
    } catch (err) {
      // If backend verification fails, clear localStorage
      if (err.response?.status === 401) {
        localStorage.removeItem('goldchain_token');
        localStorage.removeItem('goldchain_user');
        setToken(null);
        setUser(null);
      }
    }
  };

  const fetchUser = async () => {
    try {
      const res = await authAPI.getMe();
      const userData = { ...res.data.user, role: res.data.role };
      setUser(userData);
      localStorage.setItem('goldchain_user', JSON.stringify(userData));
    } catch (err) {
      console.error('Failed to fetch user', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { token: newToken, user: newUser } = res.data;
    localStorage.setItem('goldchain_token', newToken);
    localStorage.setItem('goldchain_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    return newUser;
  };

  const logout = () => {
    localStorage.removeItem('goldchain_token');
    localStorage.removeItem('goldchain_user');
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};