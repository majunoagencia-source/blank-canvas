// Recent activity kept on this device only until the Supabase connection stores it.
export type Activity = { tool: string; label: string; at: string };
const KEY = "criarte.activity";

export function readActivity(): Activity[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Activity[];
  } catch {
    return [];
  }
}

export function logActivity(tool: string, label: string) {
  if (typeof window === "undefined") return;
  const list = [{ tool, label, at: new Date().toISOString() }, ...readActivity()].slice(0, 8);
  localStorage.setItem(KEY, JSON.stringify(list));
}
