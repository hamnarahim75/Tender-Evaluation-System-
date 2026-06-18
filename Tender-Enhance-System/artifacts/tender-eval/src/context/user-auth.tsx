import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { setAuthTokenGetter } from "@workspace/api-client-react";

interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "evaluator" | "viewer";
  status: string;
}

interface UserAuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface UserAuthContextType extends UserAuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const UserAuthContext = createContext<UserAuthContextType | null>(null);

export function UserAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setLocation] = useLocation();

  const token = () => localStorage.getItem("user_token");

  // Register auth token getter for API client - priority to user_token, then admin_token
  useEffect(() => {
    setAuthTokenGetter(() => {
      const t = token();
      const adminT = localStorage.getItem("admin_token");
      return t || adminT || null;
    });
  }, []);

  const checkAuth = useCallback(async () => {
    const t = token();
    if (!t) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        localStorage.removeItem("user_token");
        setUser(null);
      }
    } catch {
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Login failed");
    }
    localStorage.setItem("user_token", data.token);
    setUser(data.user);
    setLocation("/dashboard");
  };

  const logout = async () => {
    const t = token();
    if (t) {
      try {
        await fetch("/api/auth/logout", {
          headers: { Authorization: `Bearer ${t}` },
        });
      } catch {
        // ignore
      }
    }
    localStorage.removeItem("user_token");
    setUser(null);
    setLocation("/signin");
  };

  const value: UserAuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    checkAuth,
  };

  return <UserAuthContext.Provider value={value}>{children}</UserAuthContext.Provider>;
}

export function useUserAuth() {
  const ctx = useContext(UserAuthContext);
  if (!ctx) throw new Error("useUserAuth must be used within UserAuthProvider");
  return ctx;
}
