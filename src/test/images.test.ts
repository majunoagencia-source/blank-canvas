import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadImageProject, ownsImagePath, saveImageProject } from "@/lib/images";
const mocks = vi.hoisted(() => ({
  upload: vi.fn(),
  remove: vi.fn(),
  single: vi.fn(),
  maybeSingle: vi.fn(),
  from: vi.fn(),
  download: vi.fn(),
}));
vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    storage: {
      from: () => ({ upload: mocks.upload, remove: mocks.remove, download: mocks.download }),
    },
    from: mocks.from,
  }),
}));
const owner = "92cb3414-7089-4f3a-b4b5-4a752eb08031",
  path = owner + "/92cb3414-7089-4f3a-b4b5-4a752eb08301.jpg";
afterEach(() => vi.resetAllMocks());
describe("Private saved photos", () => {
  it("does not request another account's image or a traversal path", async () => {
    expect(ownsImagePath(owner, path)).toBe(true);
    expect(ownsImagePath("another", path)).toBe(false);
    expect(ownsImagePath(owner, owner + "/../other.jpg")).toBe(false);
    await expect(downloadImageProject("another", path)).rejects.toThrow();
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it("does not upload an unsupported format", async () => {
    await expect(
      saveImageProject(owner, new Blob(["image"], { type: "text/html" }), {}),
    ).rejects.toThrow();
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it("cleans up a newly uploaded image only when metadata is confirmed absent", async () => {
    mocks.upload.mockResolvedValue({ error: null });
    mocks.single.mockResolvedValue({ data: null, error: new Error("insert failed") });
    mocks.maybeSingle.mockResolvedValue({ data: null, error: null });
    mocks.remove.mockResolvedValue({ error: null });
    const chain = { eq: vi.fn().mockReturnThis(), maybeSingle: mocks.maybeSingle };
    mocks.from.mockReturnValue({
      insert: () => ({ select: () => ({ single: mocks.single }) }),
      select: () => chain,
    });
    await expect(
      saveImageProject(owner, new Blob(["image"], { type: "image/jpeg" }), {}),
    ).rejects.toThrow();
    expect(mocks.remove).toHaveBeenCalledOnce();
    expect(mocks.upload.mock.calls[0]?.[0]).toMatch(new RegExp("^" + owner + "/"));
  });
  it("preserves the uploaded object if the metadata response was lost but the row exists", async () => {
    mocks.upload.mockResolvedValue({ error: null });
    mocks.single.mockResolvedValue({ data: null, error: new Error("response lost") });
    mocks.maybeSingle.mockResolvedValue({ data: { id: "saved" }, error: null });
    const chain = { eq: vi.fn().mockReturnThis(), maybeSingle: mocks.maybeSingle };
    mocks.from.mockReturnValue({
      insert: () => ({ select: () => ({ single: mocks.single }) }),
      select: () => chain,
    });
    await saveImageProject(owner, new Blob(["image"], { type: "image/jpeg" }), {});
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
