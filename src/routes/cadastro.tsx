import { useAuthForm } from "@/components/criarte/useAuthForm";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, SupabasePending } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/cadastro")({
  head: () => pageHead("Criar conta", "Crie sua conta Criarte Vendas."),
  component: Page,
});

function Page() {
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const { busy, msg, setMsg, submit } = useAuthForm();
  return (
    <AuthCard title="Criar conta">
      {!isSupabaseConfigured && <SupabasePending />}
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await submit(async () => {
            const sb = getSupabase();
            if (!sb) throw new Error("Supabase indisponível");
            const { data, error } = await sb.auth.signUp({
              email: f.email.trim(),
              password: f.password,
              options: {
                emailRedirectTo: window.location.origin + "/perfil",
                data: { full_name: f.name.trim() },
              },
            });
            if (!error && data.session) {
              await nav({ to: "/perfil" });
              return;
            }
            if (!error) setRegisteredEmail(f.email.trim());
            setMsg({
              ok: !error,
              text: error
                ? "Não foi possível criar a conta. Verifique os dados e tente novamente."
                : "Confira seu e-mail para confirmar a conta.",
            });
          });
        }}
      >
        <div>
          <Label htmlFor="n">Nome</Label>
          <Input
            id="n"
            maxLength={120}
            autoComplete="name"
            required
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="e">E-mail</Label>
          <Input
            id="e"
            type="email"
            autoComplete="email"
            required
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="p">Senha</Label>
          <Input
            id="p"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
          />
        </div>
        {msg && (
          <p role="status" className={msg.ok ? "text-sm" : "text-sm text-destructive"}>
            {msg.text}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={!isSupabaseConfigured || busy}>
          Criar conta
        </Button>
      </form>
      {registeredEmail && (
        <Button
          className="mt-4 w-full"
          variant="outline"
          disabled={busy}
          onClick={() => {
            void submit(async () => {
              const sb = getSupabase();
              if (!sb) throw new Error("Supabase indisponível");
              const { error } = await sb.auth.resend({
                type: "signup",
                email: registeredEmail,
                options: { emailRedirectTo: window.location.origin + "/perfil" },
              });
              setMsg({
                ok: !error,
                text: error
                  ? "Não foi possível reenviar agora. Aguarde um minuto e tente novamente."
                  : "Se a conta precisar de confirmação, você receberá um novo e-mail.",
              });
            });
          }}
        >
          Reenviar confirmação por e-mail
        </Button>
      )}
      <Link to="/entrar" className="mt-4 block text-sm text-primary">
        Já tenho conta
      </Link>
    </AuthCard>
  );
}
