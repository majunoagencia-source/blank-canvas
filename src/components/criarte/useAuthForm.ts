import { useState } from "react";
export function useAuthForm() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return { busy, setBusy, msg, setMsg };
}
