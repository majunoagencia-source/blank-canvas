import { BusinessProfile } from "@/components/criarte/BusinessProfile";
import { ProductCatalog } from "@/components/criarte/ProductCatalog";
import { SavedLibrary } from "@/components/criarte/SavedLibrary";
import { useAuthForm } from "@/components/criarte/useAuthForm";
import { AccountOverview } from "@/components/criarte/AccountOverview";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle, SupabasePending } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { getSupabase } from "@/lib/supabase";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/perfil")({
  head: () => pageHead("Meu perfil", "Seu perfil e dados do negócio."),
  component: Page,
});

function Page() {
  const { configured, user, profile, profileError, refreshProfile, signOut } = useAuth();
  const { busy, msg, submit } = useAuthForm();
  const [f, setF] = useState({ full_name: "", business_name: "", segment: "", city: "" });
  useEffect(() => {
    if (!profile) {
      setF({ full_name: "", business_name: "", segment: "", city: "" });
      return;
    }
    if (profile)
      setF({
        full_name: profile.full_name ?? "",
        business_name: profile.business_name ?? "",
        segment: profile.segment ?? "",
        city: profile.city ?? "",
      });
  }, [profile]);
  return (
    <AppShell>
      <PageTitle
        title={profile?.onboarded ? "Meu perfil" : "Conte sobre seu negócio"}
        desc="Esses dados personalizam suas ferramentas."
      />
      {!configured ? (
        <SupabasePending />
      ) : !user ? (
        <p>
          Você precisa{" "}
          <Link to="/entrar" className="text-primary underline">
            entrar
          </Link>{" "}
          para ver seu perfil.
        </p>
      ) : (
        <form
          className="grid max-w-xl gap-4 rounded-2xl border bg-card p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            await submit(async () => {
              const { data, error } = await getSupabase()!
                .from("profiles")
                .upsert({
                  id: user.id,
                  full_name: f.full_name.trim(),
                  business_name: f.business_name.trim(),
                  segment: f.segment.trim(),
                  city: f.city.trim(),
                  onboarded: true,
                })
                .select("id");
              if (error || !data?.length) toast.error("Não foi possível salvar o perfil.");
              else {
                toast.success("Perfil salvo!");
                await refreshProfile();
              }
            });
          }}
        >
          {msg && (
            <p role="alert" className="text-sm text-destructive">
              {msg.text}
            </p>
          )}
          {profileError && <p className="text-sm text-destructive">{profileError}</p>}
          <div>
            <Label htmlFor="n">Seu nome</Label>
            <Input
              id="n"
              required
              maxLength={120}
              autoComplete="name"
              value={f.full_name}
              onChange={(e) => setF({ ...f, full_name: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="b">Nome do negócio</Label>
            <Input
              id="b"
              required
              maxLength={160}
              autoComplete="organization"
              value={f.business_name}
              onChange={(e) => setF({ ...f, business_name: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="s">Segmento</Label>
            <Input
              id="s"
              maxLength={120}
              placeholder="Artesanato, confeitaria, papelaria…"
              value={f.segment}
              onChange={(e) => setF({ ...f, segment: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="c">Cidade</Label>
            <Input
              id="c"
              maxLength={120}
              autoComplete="address-level2"
              value={f.city}
              onChange={(e) => setF({ ...f, city: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Salvando..." : "Salvar"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void signOut().catch(() => toast.error("Não foi possível sair. Tente novamente."));
              }}
            >
              Sair
            </Button>
          </div>
        </form>
      )}
      {user && <BusinessProfile key={user.id} userId={user.id} />}
      {user && <ProductCatalog key={user.id} userId={user.id} />}
      <AccountOverview />
      {user && <SavedLibrary key={user.id} userId={user.id} />}
    </AppShell>
  );
}
