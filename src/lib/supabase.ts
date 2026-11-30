import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The user's own (external) Supabase project. Only public values: URL + publishable/anon key.
const url =
  (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ||
  "https://uiqrhpxaftzzebwixajz.supabase.co";
const key =
  (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ||
  "sb_publishable_Fyk5eiVWyftSPtpsAElvBQ_xOtY973S";

export const isSupabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured || typeof window === "undefined") return null;
  if (!client)
    client = createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

export type Profile = {
  id: string;
  full_name: string | null;
  business_name: string | null;
  segment: string | null;
  city: string | null;
  credits: number | null;
  onboarded: boolean | null;
};
