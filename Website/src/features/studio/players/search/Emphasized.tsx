import { emphasize, type Span } from "@/lib/search/normalize";

/** A name with the letters the search matched picked out. */
export function Emphasized({ text, spans }: { text: string; spans: readonly Span[] }) {
  if (spans.length === 0) return text;
  return emphasize(text, spans).map((piece, index) =>
    piece.hit ? (
      <mark key={index} className="bg-transparent font-bold text-accent-fg">
        {piece.text}
      </mark>
    ) : (
      <span key={index}>{piece.text}</span>
    ),
  );
}
