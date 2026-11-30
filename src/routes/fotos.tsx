import { ImageGallery } from "@/components/criarte/ImageGallery";
import { saveImageProject } from "@/lib/images";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell, PageTitle } from "@/components/criarte/AppShell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { logActivity } from "@/lib/activity";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/fotos")({
  head: () => pageHead("Estúdio de fotos", "Ajuste luz, cor e corte das fotos dos seus produtos."),
  component: Page,
});

type Adj = {
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
  square: boolean;
};
const DEFAULT: Adj = { brightness: 100, contrast: 100, saturate: 100, warmth: 0, square: false };

function Page() {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false),
    [galleryVersion, setGalleryVersion] = useState(0);
  const savePending = useRef(false);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [name, setName] = useState("foto");
  const [a, setA] = useState<Adj>(DEFAULT);
  const uploadVersion = useRef(0);
  useEffect(
    () => () => {
      ++uploadVersion.current;
    },
    [],
  );
  useEffect(() => {
    ++uploadVersion.current;
    setImg(null);
    setName("foto");
    setA(DEFAULT);
  }, [user?.id]);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !img) return;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sw = a.square ? side : img.naturalWidth;
    const sh = a.square ? side : img.naturalHeight;
    const scale = Math.min(1, 1600 / Math.max(sw, sh));
    c.width = Math.round(sw * scale);
    c.height = Math.round(sh * scale);
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.filter = `brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturate}%) sepia(${a.warmth}%)`;
    ctx.drawImage(
      img,
      (img.naturalWidth - sw) / 2,
      (img.naturalHeight - sh) / 2,
      sw,
      sh,
      0,
      0,
      c.width,
      c.height,
    );
  }, [img, a]);

  function onFile(f: File | undefined) {
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 15 * 1024 * 1024) {
      toast.error("Escolha uma foto JPG, PNG ou WebP de até 15 MB.");
      return;
    }
    const version = ++uploadVersion.current;
    const url = URL.createObjectURL(f);
    const i = new Image();
    i.onload = () => {
      URL.revokeObjectURL(url);
      if (version !== uploadVersion.current) return;
      if (i.naturalWidth * i.naturalHeight > 40_000_000) {
        toast.error("A foto é grande demais. Use até 40 megapixels.");
        return;
      }
      setName(f.name.replace(/\.[^.]+$/, ""));
      setA(DEFAULT);
      setImg(i);
    };
    i.onerror = () => {
      URL.revokeObjectURL(url);
      if (version === uploadVersion.current) toast.error("Não foi possível abrir essa imagem.");
    };
    i.src = url;
    setA(DEFAULT);
  }

  const sliders: {
    key: "brightness" | "contrast" | "saturate" | "warmth";
    label: string;
    min: number;
    max: number;
  }[] = [
    { key: "brightness", label: "Brilho", min: 50, max: 150 },
    { key: "contrast", label: "Contraste", min: 50, max: 150 },
    { key: "saturate", label: "Saturação", min: 0, max: 200 },
    { key: "warmth", label: "Tom quente", min: 0, max: 60 },
  ];

  return (
    <AppShell>
      <PageTitle
        title="Estúdio de fotos"
        desc="A edição acontece no seu aparelho. A imagem só é enviada ao clicar em Salvar na conta."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid min-h-72 place-items-center overflow-hidden rounded-2xl border bg-muted p-3">
          {img ? (
            <canvas
              ref={canvas}
              className="max-h-[70vh] max-w-full rounded-lg"
              aria-label="Prévia da foto"
            />
          ) : (
            <p className="text-sm text-muted-foreground">Escolha uma foto para começar.</p>
          )}
        </div>
        <div className="space-y-5 rounded-2xl border bg-card p-5">
          <div>
            <Label htmlFor="file">Foto do produto</Label>
            <input
              id="file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="mt-2 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-secondary-foreground"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </div>
          {sliders.map((s) => (
            <div key={s.key}>
              <div className="flex justify-between text-sm">
                <span>{s.label}</span>
                <span className="text-muted-foreground">{a[s.key]}</span>
              </div>
              <Slider
                aria-label={s.label}
                className="mt-2"
                min={s.min}
                max={s.max}
                value={[a[s.key]]}
                onValueChange={(v) => setA({ ...a, [s.key]: v[0] ?? a[s.key] })}
                disabled={!img}
              />
            </div>
          ))}
          <Button
            variant="outline"
            className="w-full"
            disabled={!img}
            onClick={() => setA({ ...a, square: !a.square })}
          >
            {a.square ? "Voltar ao formato original" : "Cortar quadrado (feed)"}
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={!img} onClick={() => setA(DEFAULT)}>
              Desfazer
            </Button>
            <Button
              className="flex-1"
              disabled={!img}
              onClick={() => {
                const c = canvas.current;
                if (!c) return;
                const link = document.createElement("a");
                link.download = `${name}-criarte.jpg`;
                link.href = c.toDataURL("image/jpeg", 0.92);
                link.click();
                logActivity("Foto", name);
              }}
            >
              Baixar foto
            </Button>
          </div>
          {user && (
            <Button
              variant="outline"
              className="w-full"
              disabled={!img || saving}
              onClick={async () => {
                if (savePending.current || !canvas.current) return;
                savePending.current = true;
                setSaving(true);
                try {
                  const blob = await new Promise<Blob>((resolve, reject) =>
                    canvas.current!.toBlob(
                      (value) =>
                        value ? resolve(value) : reject(new Error("Exportação indisponível")),
                      "image/jpeg",
                      0.92,
                    ),
                  );
                  await saveImageProject(user.id, blob, { name, adjustments: a });
                  setGalleryVersion((value) => value + 1);
                  toast.success("Foto salva na sua conta!");
                } catch {
                  toast.error(
                    "Não foi possível salvar a foto. Sua edição continua disponível para baixar.",
                  );
                } finally {
                  savePending.current = false;
                  setSaving(false);
                }
              }}
            >
              {saving ? "Salvando foto..." : "Salvar na conta"}
            </Button>
          )}
          {!user && (
            <p className="text-xs text-muted-foreground">
              Entre para salvar fotos na sua conta. Você pode editar e baixar sem entrar.
            </p>
          )}
        </div>
      </div>
      {user && (
        <ImageGallery
          key={user.id}
          userId={user.id}
          refresh={galleryVersion}
          onOpen={(blob, label) => onFile(new File([blob], label + ".jpg", { type: "image/jpeg" }))}
        />
      )}
    </AppShell>
  );
}
