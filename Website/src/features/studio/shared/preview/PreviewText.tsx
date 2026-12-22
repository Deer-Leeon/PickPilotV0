import { PhoneFold } from "@/components/ui/PhoneFold";
import { cn } from "@/lib/cn";
import type { PreviewText as PreviewTextValue } from "@/lib/research/studio/preview";

/** The preview's one-line headline, then its sentences, folded on a phone so the prices stay on the first screen. */
export function PreviewText({ preview, className }: { preview: PreviewTextValue; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="wrap-break-word text-name font-semibold text-fg">{preview.headline}</p>
      {preview.sentences.length > 0 ? (
        <PhoneFold openLabel="Read preview" closeLabel="Hide preview" className="mt-2">
          <div className="flex flex-col gap-2">
            {preview.sentences.map((sentence) => (
              <p key={sentence} className="wrap-break-word text-body text-fg-soft">
                {sentence}
              </p>
            ))}
            <p className="text-caption text-fg-faint">Written from the figures on this page.</p>
          </div>
        </PhoneFold>
      ) : null}
    </div>
  );
}
