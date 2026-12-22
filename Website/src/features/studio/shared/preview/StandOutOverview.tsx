import { standOutParagraph, type PreviewText } from "@/lib/research/studio/preview";

/** Matchup's overview as one paragraph at the top of Stand Outs. */
export function StandOutOverview({ preview }: { preview: PreviewText }) {
  return <p className="wrap-break-word px-4 pt-0 pb-2 text-label leading-snug text-fg-soft">{standOutParagraph(preview)}</p>;
}
