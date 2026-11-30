// Activity is local to this browser and isolated by account. It never changes credits.
export type Activity = { tool: string; label: string; at: string };
const KEY = "criarte.activity.v2";
let owner: string | null = null;
export function setActivityOwner(userId: string | null) {
  owner = userId;
}
function key() {
  return `${KEY}:${owner ?? "guest"}`;
}
export function readActivity(): Activity[] {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key()) ?? "[]");
    return Array.isArray(value)
      ? value
          .filter(
            (item): item is Activity =>
              Boolean(item) &&
              typeof item.tool === "string" &&
              typeof item.label === "string" &&
              typeof item.at === "string" &&
              Number.isFinite(Date.parse(item.at)),
          )
          .slice(0, 50)
      : [];
  } catch {
    return [];
  }
}
export function logActivity(tool: string, label: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      key(),
      JSON.stringify(
        [{ tool, label, at: new Date().toISOString() }, ...readActivity()].slice(0, 50),
      ),
    );
    window.dispatchEvent(new Event("criarte:activity"));
  } catch {
    /* A disabled/full local store must not break a commercial tool. */
  }
}
