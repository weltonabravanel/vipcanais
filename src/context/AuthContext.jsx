import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import seedUsers from '../data/users.json';

const STORAGE_KEY = 'brasilplay_auth_session_v1';
const USERS_KEY = 'brasilplay_users_v1';

const AuthContext = createContext(null);

function normalizeUsers(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.users)) return data.users;
  return [];
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem(USERS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return normalizeUsers(seedUsers);
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });

  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (_) {}
  }, [users]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_) {}
  }, [user]);

  const openLoginModal = (onSuccess = null) => {
    setPendingAction(() => (typeof onSuccess === 'function' ? onSuccess : null));
    setIsLoginOpen(true);
  };

  const closeLoginModal = () => {
    setIsLoginOpen(false);
    setPendingAction(null);
  };

  const login = async (username, password) => {
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    const found = users.find(
      (u) =>
        String(u.username || u.user || u.email || '').trim().toLowerCase() === cleanUser &&
        String(u.password || '') === cleanPass
    );

    if (!found) {
      return { ok: false, message: 'Usuário ou senha inválidos.' };
    }

    const sessionUser = {
      id: found.id ?? cleanUser,
      username: found.username || found.user || found.email,
      name: found.name || found.username || 'Usuário',
      role: found.role || 'user',
      loggedAt: new Date().toISOString(),
    };

    setUser(sessionUser);
    setIsLoginOpen(false);

    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      action(sessionUser);
    }

    return { ok: true, user: sessionUser };
  };

  const logout = () => {
    setUser(null);
  };

  const requireAuth = (callback) => {
    if (user) {
      return callback(user);
    }
    openLoginModal(callback);
    return null;
  };

  const value = useMemo(
    () => ({
      user,
      users,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      isLoginOpen,
      login,
      logout,
      openLoginModal,
      closeLoginModal,
      requireAuth,
      setUsers,
    }),
    [user, users, isLoginOpen, pendingAction]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  }
  return ctx;
}
