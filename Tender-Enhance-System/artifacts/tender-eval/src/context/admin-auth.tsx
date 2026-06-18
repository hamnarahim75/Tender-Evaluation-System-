import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { setAuthTokenGetter } from "@workspace/api-client-react";

interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
}

interface AdminAuthState {
  user: AdminUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

interface AdminAuthContextType extends AdminAuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [, setLocation] = useLocation();

  const token = () => localStorage.getItem("admin_token");

  // Register auth token getter for API client
  useEffect(() => {
    setAuthTokenGetter(() => token());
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
        localStorage.removeItem("admin_token");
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
    if (data.user.role !== "admin") {
      throw new Error("Access denied: Admin privileges required");
    }
    localStorage.setItem("admin_token", data.token);
    setUser(data.user);
    setLocation("/admin/dashboard");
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
    localStorage.removeItem("admin_token");
    setUser(null);
    setLocation("/admin/login");
  };

  const value: AdminAuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === "admin",
    login,
    logout,
    checkAuth,
  };

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}

export function useAdminToken() {
  return () => localStorage.getItem("admin_token");
}
