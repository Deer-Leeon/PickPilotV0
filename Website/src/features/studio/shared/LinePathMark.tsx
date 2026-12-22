/** The open under a Matchup price. It is a reading, not a slip button. */
export function LinePathCaption({ text }: { text: string | null }) {
  if (!text) return <span />;
  const parts = text.split(" ");
  const juice = parts.length === 3 ? parts[2] : null;
  const line = juice ? `${parts[0]} ${parts[1]}` : text;
  return (
    <p data-fit="line" className="self-start text-center text-caption tabular-nums text-fg-muted">
      <span className="block whitespace-nowrap">{line}</span>
      {juice ? <span className="block whitespace-nowrap">{juice}</span> : null}
    </p>
  );
}

/** One note when the opening line and the latest save cannot be compared. */
export function LinePathNote({ text }: { text: string | null }) {
  if (!text) return null;
  return <p className="text-caption text-fg-muted">{text}</p>;
}

/**
 * The three opens under one club's prices. They sit in their own row, so a
 * two-line spread caption cannot shrink that square.
 */
export function LinePathCaptionRow({
  spread,
  moneyline,
  total,
  layout,
}: {
  spread: string | null;
  moneyline: string | null;
  total: string | null;
  layout: "stack" | "table";
}) {
  const cells = (
    <>
      <LinePathCaption text={spread} />
      <LinePathCaption text={moneyline} />
      <LinePathCaption text={total} />
    </>
  );
  if (layout === "stack") return <div className="mt-1 grid grid-cols-3 gap-1.5">{cells}</div>;
  return (
    <>
      <span />
      {cells}
    </>
  );
}
