import { createContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export const AuthProvider = ({ children }) => {
  // Solve: Initialize state directly from localStorage
  // This prevents the "setUser" error because we don't need to call it inside useEffect
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("userInfo");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const raw = localStorage.getItem("userInfo");
        setUser(raw ? JSON.parse(raw) : null);
      } catch {
        setUser(null);
      }
    };

    window.addEventListener("storage", syncFromStorage);
    const onVis = () => {
      if (document.visibilityState === "visible") syncFromStorage();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.removeEventListener("storage", syncFromStorage);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // 2. Login Function
  const login = async (email, password) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email: normalizedEmail,
        password,
      });
      setUser(data);
      localStorage.setItem('userInfo', JSON.stringify(data)); 
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Login failed' };
    }
  };

  // 3. Register Function
  const register = async (name, email, password, role) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/register`, {
        name,
        email: normalizedEmail,
        password,
        role,
      });
      setUser(data);
      localStorage.setItem('userInfo', JSON.stringify(data));
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Registration failed' };
    }
  };

  // 4. Logout Function
  const logout = () => {
    localStorage.removeItem('userInfo');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;