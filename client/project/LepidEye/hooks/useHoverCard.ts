import { useCallback, useEffect, useRef, useState } from "react";

export type Detail = { type?: "event" | "plan"; id?: number; title: string; lines: string[] };

export function useHoverCard() {
  const [card, setCard] = useState<(Detail & { x: number; y: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const keep = useCallback(() => clearTimeout(timer.current), []);
  useEffect(() => keep, [keep]);
  const leave = useCallback(() => {
    keep();
    timer.current = setTimeout(() => setCard(null), 120);
  }, [keep]);
  const show = useCallback((event: React.MouseEvent<HTMLElement>, detail: Detail) => {
    keep();
    const r = event.currentTarget.getBoundingClientRect();
    const x = r.right + 304 <= window.innerWidth - 12 ? r.right + 12 : Math.max(12, r.left - 304);
    const y = Math.max(12, Math.min(r.top + Math.min(18, Math.max(8, r.height / 3)), window.innerHeight - 228));
    setCard({ ...detail, x, y });
  }, [keep]);
  return { card, show, leave, keep, dismiss: () => setCard(null) };
}
