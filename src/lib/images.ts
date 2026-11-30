import { getSupabase } from "@/lib/supabase";
export const IMAGE_BUCKET = "criarte-product-images";
export type ImageProject = {
  id: string;
  object_path: string;
  settings: Record<string, unknown>;
  created_at: string;
  signedUrl?: string;
};
export function ownsImagePath(userId: string, path: string): boolean {
  return path.startsWith(userId + "/") && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/.test(path);
}
export async function saveImageProject(
  userId: string,
  blob: Blob,
  settings: Record<string, unknown>,
) {
  if (blob.type !== "image/jpeg" || blob.size > 6291456)
    throw new Error("A foto exportada precisa ser JPG com até 6 MB.");
  const sb = getSupabase();
  if (!sb) throw new Error("Conta indisponível");
  const id = crypto.randomUUID(),
    path = `${userId}/${id}.jpg`;
  const upload = await sb.storage
    .from(IMAGE_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (upload.error) throw upload.error;
  const result = await sb
    .from("image_projects")
    .insert({ id, user_id: userId, object_path: path, settings })
    .select("id")
    .single();
  if (result.error || !result.data) {
    // Reconcile a lost response before cleaning up this newly uploaded object.
    const check = await sb
      .from("image_projects")
      .select("id")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (check.data) return;
    if (!check.error) await sb.storage.from(IMAGE_BUCKET).remove([path]);
    throw result.error ?? new Error("Não foi possível registrar a foto.");
  }
}
export async function listImageProjects(userId: string, page: number) {
  const sb = getSupabase();
  if (!sb) throw new Error("Conta indisponível");
  const { data, error } = await sb
    .from("image_projects")
    .select("id,object_path,settings,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(page * 12, page * 12 + 12);
  if (error) throw error;
  const items = (data ?? []).slice(0, 12) as ImageProject[];
  const paths = items.map((item) => item.object_path).filter((path) => ownsImagePath(userId, path));
  if (paths.length) {
    const signed = await sb.storage.from(IMAGE_BUCKET).createSignedUrls(paths, 300);
    if (signed.error) throw signed.error;
    for (const item of items) {
      const value = signed.data?.find((url) => url.path === item.object_path);
      if (value?.signedUrl) item.signedUrl = value.signedUrl;
    }
  }
  return { items, hasNext: (data?.length ?? 0) > 12 };
}
export async function downloadImageProject(userId: string, path: string) {
  if (!ownsImagePath(userId, path)) throw new Error("Foto indisponível");
  const sb = getSupabase();
  if (!sb) throw new Error("Conta indisponível");
  const { data, error } = await sb.storage.from(IMAGE_BUCKET).download(path);
  if (error || !data) throw error ?? new Error("Foto indisponível");
  return data;
}
