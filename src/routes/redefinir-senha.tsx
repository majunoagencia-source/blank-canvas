import { useAuth } from "@/hooks/use-auth";
import { useAuthForm } from "@/components/criarte/useAuthForm";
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
  const { user, loading } = useAuth();
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const { busy, msg, setMsg, submit } = useAuthForm();
  return (
    <AuthCard title="Nova senha">
      {!isSupabaseConfigured && <SupabasePending />}
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await submit(async () => {
            if (!user) {
              setMsg({
                ok: false,
                text: "Abra o link enviado para seu e-mail ou solicite um novo link.",
              });
              return;
            }
            if (password !== confirmation) {
              setMsg({ ok: false, text: "As senhas precisam ser iguais." });
              return;
            }
            const sb = getSupabase();
            if (!sb) throw new Error("Supabase indisponível");
            const { error } = await sb.auth.updateUser({ password });
            if (error) setMsg({ ok: false, text: "Link expirado ou inválido. Peça um novo." });
            else nav({ to: "/" });
          });
        }}
      >
        <div>
          <Label htmlFor="p">Nova senha</Label>
          <Input
            id="p"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="confirmation">Confirme a nova senha</Label>
          <Input
            id="confirmation"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </div>
        {!loading && !user && (
          <p role="status" className="text-sm">
            Abra o link de recuperação recebido por e-mail.{" "}
            <a href="/recuperar-senha" className="underline">
              Solicitar novo link
            </a>
          </p>
        )}
        {msg && (
          <p role="alert" className="text-sm text-destructive">
            {msg.text}
          </p>
        )}
        <Button
          type="submit"
          className="w-full"
          disabled={!isSupabaseConfigured || busy || loading || !user}
        >
          Salvar senha
        </Button>
      </form>
    </AuthCard>
  );
}
