import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, SupabasePending } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/entrar")({
  head: () => pageHead("Entrar", "Acesse sua conta Criarte Vendas."),
  component: Page,
});

function Page() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <AuthCard title="Entrar">
      {!isSupabaseConfigured && <SupabasePending />}
      <form className="mt-4 space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const sb = getSupabase(); if (!sb) return;
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) setErr("E-mail ou senha incorretos."); else nav({ to: "/perfil" });
      }}>
        <div><Label htmlFor="e">E-mail</Label><Input id="e" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><Label htmlFor="p">Senha</Label><Input id="p" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <Button type="submit" className="w-full" disabled={!isSupabaseConfigured}>Entrar</Button>
      </form>
      <div className="mt-4 flex justify-between text-sm"><Link to="/cadastro" className="text-primary">Criar conta</Link><Link to="/recuperar-senha" className="text-primary">Esqueci a senha</Link></div>
    </AuthCard>
  );
}
