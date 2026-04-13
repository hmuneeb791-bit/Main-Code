"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authAPI } from "./api";

interface User { id: number; email: string; username: string; created_at: string; }
interface AuthCtx {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]     = useState<User | null>(null);
  const [token, setToken]   = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const t = localStorage.getItem("token");
    if (t) {
      setToken(t);
      authAPI.me().then((r) => setUser(r.data)).catch(() => {
        localStorage.removeItem("token");
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const r = await authAPI.login({ email, password });
    const t = r.data.access_token;
    localStorage.setItem("token", t);
    setToken(t);
    const me = await authAPI.me();
    setUser(me.data);
    router.push("/dashboard");
  };

  const signup = async (email: string, username: string, password: string) => {
    const r = await authAPI.signup({ email, username, password });
    const t = r.data.access_token;
    localStorage.setItem("token", t);
    setToken(t);
    const me = await authAPI.me();
    setUser(me.data);
    router.push("/dashboard");
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
