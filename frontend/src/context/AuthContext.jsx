import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

const USER_STORAGE_KEY = 'chest_rush_user';
const TOKEN_STORAGE_KEY = 'chest_rush_token';
const LOCAL_MATCHES_KEY = 'chest_rush_local_matches';

function createLocalGuest(username = null, avatar = 'cyber-knight') {
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return {
    userId: `guest_${Date.now().toString(36)}_${suffix}`,
    username: username || `Arcade_${suffix}`,
    avatar,
    isGuest: true,
    totalGames: 0,
    totalWins: 0,
    createdAt: new Date().toISOString(),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [matches, setMatches] = useState(() => {
    try {
      const raw = localStorage.getItem(LOCAL_MATCHES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [authConfig, setAuthConfig] = useState({ googleConfigured: false, dbConnected: false });
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    if (nextToken !== undefined) setToken(nextToken);
    try {
      if (nextUser) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      else localStorage.removeItem(USER_STORAGE_KEY);

      if (nextToken) localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      else if (nextToken === null) localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const cfg = await api.getAuthConfig();
      setAuthConfig(cfg);
    } catch {
      // offline or backend unreachable
    }

    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (activeToken) {
      try {
        const data = await api.getMyProfile();
        persistSession(data.user, activeToken);
        if (Array.isArray(data.matches)) {
          setMatches(data.matches);
        }
        setLoading(false);
        return;
      } catch {
        // Keep local user if offline
      }
    }

    // Ensure a valid guest user always exists for seamless play
    setUser((prev) => {
      if (prev) return prev;
      const guest = createLocalGuest();
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(guest));
      return guest;
    });
    setLoading(false);
  }, [persistSession]);

  useEffect(() => {
    // Handle Google OAuth redirect token in URL query string
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    if (urlToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, urlToken);
      setToken(urlToken);
      params.delete('token');
      const newUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', newUrl);
    }
    refreshProfile();
  }, [refreshProfile]);

  const continueAsGuest = async ({ username, avatar } = {}) => {
    const cleanName = username?.trim() || user?.username;
    const chosenAvatar = avatar || user?.avatar || 'cyber-knight';

    try {
      const res = await api.guestLogin({
        userId: user?.isGuest ? user.userId : undefined,
        username: cleanName,
        avatar: chosenAvatar,
      });
      persistSession(res.user, res.token);
      return res.user;
    } catch {
      // Works 100% offline even when server is not running
      const localGuest = createLocalGuest(cleanName, chosenAvatar);
      persistSession(localGuest, null);
      return localGuest;
    }
  };

  const updateProfile = async ({ username, avatar, preferences }) => {
    const updatedLocal = {
      ...(user || createLocalGuest()),
      ...(username ? { username: username.trim().slice(0, 20) } : {}),
      ...(avatar ? { avatar } : {}),
      ...(preferences ? { preferences } : {}),
    };

    try {
      if (token) {
        const res = await api.updateMyProfile({ username, avatar, preferences });
        persistSession(res.user, res.token || token);
        return res.user;
      }
      const res = await api.guestLogin({
        userId: updatedLocal.userId,
        username: updatedLocal.username,
        avatar: updatedLocal.avatar,
      });
      persistSession(res.user, res.token);
      return res.user;
    } catch {
      persistSession(updatedLocal, token);
      return updatedLocal;
    }
  };

  const recordLocalOrRemoteMatch = async (matchPayload) => {
    const isWin = matchPayload.winner?.userId === user?.userId;
    const localRecord = {
      matchId: `local_${Date.now()}`,
      ...matchPayload,
      createdAt: new Date().toISOString(),
    };

    setMatches((prev) => {
      const next = [localRecord, ...prev].slice(0, 25);
      try {
        localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (user) {
      const nextUser = {
        ...user,
        totalGames: (user.totalGames || 0) + 1,
        totalWins: (user.totalWins || 0) + (isWin ? 1 : 0),
      };
      persistSession(nextUser, token);
    }

    if (token) {
      try {
        const res = await api.saveOfflineMatch(matchPayload);
        if (res.user) persistSession(res.user, token);
      } catch {
        // Offline match saved locally; ignore network error
      }
    }
  };

  const signInWithGoogleRedirect = () => {
    const base = api.getApiBase();
    window.location.href = `${base}/api/auth/google`;
  };

  const logout = () => {
    const guest = createLocalGuest();
    persistSession(guest, null);
    setMatches([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        matches,
        authConfig,
        loading,
        continueAsGuest,
        updateProfile,
        recordLocalOrRemoteMatch,
        signInWithGoogleRedirect,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
