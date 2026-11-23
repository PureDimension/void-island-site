export default function HoverCard({
  hoverCard,
  keepHoverCardOpen,
  closeHoverCard,
  isCreator,
  openEditorFromRecord,
  setHoverCard
}) {
  return <div className="lepid-eye-tooltip" style={{
    left: `${hoverCard.x}px`,
    top: `${hoverCard.y}px`
  }} onMouseEnter={keepHoverCardOpen} onMouseLeave={closeHoverCard}>
          <strong>{hoverCard.title}</strong>
          {hoverCard.lines.map((line, index) => <div key={`${hoverCard.type}-${index}`}>{line}</div>)}
          {isCreator && hoverCard.editTarget ? <button type="button" className="tooltip-edit-btn" onClick={() => {
      openEditorFromRecord(hoverCard.editTarget.entity, hoverCard.editTarget.id);
      setHoverCard(null);
    }}>
              修改此项
            </button> : null}
        </div>;
}
