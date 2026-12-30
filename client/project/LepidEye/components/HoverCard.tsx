import type { useHoverCard } from "../hooks/useHoverCard";
import type { useEditor } from "../hooks/useEditor";
export default function HoverCard({ hover, edit }: { hover: ReturnType<typeof useHoverCard>; edit: ReturnType<typeof useEditor>["edit"] | null }) {
  const { keep, leave, dismiss } = hover;
  const card = hover.card!;
  return <div className="lepid-eye-tooltip" style={{ left: card.x, top: card.y }} onMouseEnter={keep} onMouseLeave={leave}>
    <strong>{card.title}</strong>
    {card.lines.map((line, i) => <div key={i}>{line}</div>)}
    {edit && card.id != null && <button className="tooltip-edit-btn" onClick={() => { edit(card.type!, card.id!); dismiss(); }}>修改此项</button>}
  </div>;
}
