import { setActivityOwner } from "@/lib/activity";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
  const currentUser = useRef<string | null>(null);
  const request = useRef(0);
  const mounted = useRef(false);

  async function loadProfile(u: User | null) {
    const version = ++request.current;
    const sb = getSupabase();
    if (!sb || !u) {
      setProfile(null);
      setProfileError(null);
      return;
    }
    try {
      const { data, error } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
      if (!mounted.current || version !== request.current || currentUser.current !== u.id) return;
      if (error) throw error;
      setProfile((data as Profile | null) ?? null);
      setProfileError(null);
    } catch {
      if (!mounted.current || version !== request.current || currentUser.current !== u.id) return;
      setProfile(null);
      setProfileError("Não foi possível ler seu perfil. Tente novamente.");
    }
  }

  useEffect(() => {
    mounted.current = true;
    let active = true;
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    let eventVersion = 0;
    const applyUser = (u: User | null) => {
      if (!active) return;
      if (currentUser.current !== (u?.id ?? null)) {
        ++request.current;
        setProfile(null);
        setProfileError(null);
      }
      setActivityOwner(u?.id ?? null);
      currentUser.current = u?.id ?? null;
      setUser(u);
      setLoading(false);
    };
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      ++eventVersion;
      const u = session?.user ?? null;
      applyUser(u);
      // Keep database calls outside the synchronous auth callback.
      setTimeout(() => {
        if (active && currentUser.current === (u?.id ?? null)) void loadProfile(u);
      }, 0);
    });
    const version = eventVersion;
    void sb.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active || version !== eventVersion) return;
        applyUser(error ? null : data.user);
        void loadProfile(error ? null : data.user);
      })
      .catch(() => {
        if (!active || version !== eventVersion) return;
        applyUser(null);
        setProfileError("Não foi possível verificar sua sessão. Tente novamente.");
      });
    return () => {
      active = false;
      mounted.current = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        configured: isSupabaseConfigured,
        loading,
        user,
        profile,
        profileError,
        refreshProfile: () => loadProfile(user),
        signOut: async () => {
          const { error } = await getSupabase()!.auth.signOut();
          if (error) throw error;
          ++request.current;
          setActivityOwner(null);
          currentUser.current = null;
          setUser(null);
          setProfile(null);
          setProfileError(null);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
