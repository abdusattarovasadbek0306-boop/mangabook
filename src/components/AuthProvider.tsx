"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

export interface ClientUser {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
  pro_until: string | null;
  is_pro: boolean;
}

export interface ClientQuota {
  is_pro: boolean;
  daily_limit: number;
  used_today: number;
  remaining: number;
  read_chapter_ids_today: number[];
  reset_in_seconds: number;
  date_tashkent: string;
}

export interface SiteSettingsPublic {
  site_name: string;
  pro_price: string;
  daily_free_limit: number;
  rating_scale: number;
  telegram_username: string;
}

interface AuthContextValue {
  user: ClientUser | null;
  quota: ClientQuota | null;
  settings: SiteSettingsPublic;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  setQuotaDirectly: (q: ClientQuota) => void;
}

const defaultSettings: SiteSettingsPublic = {
  site_name: "MANGABOOK",
  pro_price: "20 000",
  daily_free_limit: 7,
  rating_scale: 10,
  telegram_username: "",
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  quota: null,
  settings: defaultSettings,
  loading: true,
  refresh: async () => {},
  logout: async () => {},
  setQuotaDirectly: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [quota, setQuota] = useState<ClientQuota | null>(null);
  const [settings, setSettings] = useState<SiteSettingsPublic>(defaultSettings);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setQuota(data.quota ?? null);
        if (data.settings) setSettings(data.settings);
      }
    } catch (e) {
      console.error("Auth refresh failed:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
  }, [refresh]);

  const setQuotaDirectly = useCallback((q: ClientQuota) => {
    setQuota(q);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, quota, settings, loading, refresh, logout, setQuotaDirectly }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
