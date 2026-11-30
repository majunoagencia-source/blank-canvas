import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, SupabasePending } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => pageHead("Nova senha", "Defina sua nova senha."),
  component: Page,
});

function Page() {
  const nav = useNavigate();
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <AuthCard title="Nova senha">
      {!isSupabaseConfigured && <SupabasePending />}
      <form className="mt-4 space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const sb = getSupabase(); if (!sb) return;
        const { error } = await sb.auth.updateUser({ password });
        if (error) setErr("Link expirado ou inválido. Peça um novo."); else nav({ to: "/" });
      }}>
        <div><Label htmlFor="p">Nova senha</Label><Input id="p" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <Button type="submit" className="w-full" disabled={!isSupabaseConfigured}>Salvar senha</Button>
      </form>
    </AuthCard>
  );
}
