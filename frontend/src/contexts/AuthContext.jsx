
// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from '../services/api'; // Import your API

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });
  const [loggingOut, setLoggingOut] = useState(false); // 🆕 Add loading state
  // ✅ UPDATED: Proper logout with backend call
  const logout = async () => {
    try {
      setLoggingOut(true); // 🆕 Show loading
      // 1️⃣ Call backend logout endpoint
      await authAPI.logout();
      console.log('✅ Backend logout successful');
    } catch (error) {
      console.error('⚠️ Backend logout failed:', error);
      // Continue with frontend logout even if backend fails
    } finally {
      // 2️⃣ Clear frontend storage
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setUser(null);
      setLoggingOut(false); // 🆕 Hide loading
      // 3️⃣ Redirect to login
      window.location.href = "/login";
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) setUser(JSON.parse(stored));
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, logout , loggingOut}}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);