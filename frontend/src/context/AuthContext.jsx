import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('medislot_token'));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('medislot_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem('medislot_user');
      localStorage.removeItem('medislot_token');
      return null;
    }
  });

  const role = user ? user.role : null;

  function login(userData, authToken) {
    localStorage.setItem('medislot_token', authToken);
    localStorage.setItem('medislot_user', JSON.stringify(userData));
    setToken(authToken);
    setUser(userData);
  }

  function logout() {
    localStorage.removeItem('medislot_token');
    localStorage.removeItem('medislot_user');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
