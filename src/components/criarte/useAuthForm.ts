import { useRef, useState } from "react";
export function useAuthForm() {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMsg(null);
    try {
      await action();
    } catch {
      setMsg({ ok: false, text: "Não foi possível conectar. Tente novamente." });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { busy, msg, setMsg, submit };
}
