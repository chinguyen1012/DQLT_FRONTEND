import api from '@/lib/api';
import { SessionUser } from '@/lib/types';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

type AuthContextValue = {
  user: SessionUser | null;
  loading: boolean;
  setUser: (user: SessionUser | null) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  setUser: () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const setUser = useCallback((next: SessionUser | null) => {
    setUserState(next);
    if (typeof window === 'undefined') return;
    if (!next) localStorage.removeItem('user');
    else localStorage.setItem('user', JSON.stringify(next));
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const raw = localStorage.getItem('user');
    if (!token) {
      setLoading(false);
      return;
    }
    if (raw) {
      try {
        setUserState(JSON.parse(raw) as SessionUser);
      } catch {
        localStorage.removeItem('user');
      }
    }
    api
      .get<SessionUser>('/users/me')
      .then((res) => {
        setUserState(res.data);
        localStorage.setItem('user', JSON.stringify(res.data));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUserState(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
