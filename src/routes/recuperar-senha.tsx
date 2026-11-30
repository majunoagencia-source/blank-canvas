import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, SupabasePending } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/recuperar-senha")({
  head: () => pageHead("Recuperar senha", "Receba um link para criar uma nova senha."),
  component: Page,
});

function Page() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <AuthCard title="Recuperar senha">
      {!isSupabaseConfigured && <SupabasePending />}
      <form className="mt-4 space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const sb = getSupabase(); if (!sb) return;
        await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/redefinir-senha" });
        setMsg("Se o e-mail existir, você receberá um link em instantes.");
      }}>
        <div><Label htmlFor="e">E-mail</Label><Input id="e" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {msg && <p className="text-sm">{msg}</p>}
        <Button type="submit" className="w-full" disabled={!isSupabaseConfigured}>Enviar link</Button>
      </form>
      <Link to="/entrar" className="mt-4 block text-sm text-primary">Voltar</Link>
    </AuthCard>
  );
}
