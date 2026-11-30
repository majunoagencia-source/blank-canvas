import { useAuthForm } from "@/components/criarte/useAuthForm";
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
  const { busy, msg, setMsg, submit } = useAuthForm();
  return (
    <AuthCard title="Recuperar senha">
      {!isSupabaseConfigured && <SupabasePending />}
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await submit(async () => {
            const sb = getSupabase();
            if (!sb) throw new Error("Supabase indisponível");
            const { error } = await sb.auth.resetPasswordForEmail(email.trim(), {
              redirectTo: window.location.origin + "/redefinir-senha",
            });
            setMsg({
              ok: !error,
              text: error
                ? "Não foi possível enviar o link agora. Tente novamente em instantes."
                : "Se o e-mail existir, você receberá um link em instantes.",
            });
          });
        }}
      >
        <div>
          <Label htmlFor="e">E-mail</Label>
          <Input
            id="e"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {msg && (
          <p role="status" className={msg.ok ? "text-sm" : "text-sm text-destructive"}>
            {msg.text}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={!isSupabaseConfigured || busy}>
          Enviar link
        </Button>
      </form>
      <Link to="/entrar" className="mt-4 block text-sm text-primary">
        Voltar
      </Link>
    </AuthCard>
  );
}
