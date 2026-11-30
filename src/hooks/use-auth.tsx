import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured, type Profile } from "@/lib/supabase";

type AuthState = {
  configured: boolean;
  loading: boolean;
  user: User | null;
  profile: Profile | null;
  profileError: string | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  async function loadProfile(u: User | null) {
    const sb = getSupabase();
    if (!sb || !u) return setProfile(null);
    const { data, error } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
    setProfileError(error ? "Não foi possível ler seu perfil. Verifique a tabela profiles." : null);
    setProfile((data as Profile | null) ?? null);
  }

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return setLoading(false);
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      const u = session?.user ?? null;
      setUser(u);
      setTimeout(() => void loadProfile(u), 0);
    });
    sb.auth.getUser().then(async ({ data }) => {
      setUser(data.user);
      await loadProfile(data.user);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value: AuthState = {
    configured: isSupabaseConfigured,
    loading,
    user,
    profile,
    profileError,
    refreshProfile: () => loadProfile(user),
    signOut: async () => {
      await getSupabase()?.auth.signOut();
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
