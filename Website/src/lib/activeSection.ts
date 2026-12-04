/** A section's top edge, in pixels from the top of its scroll area's visible box. */
export interface SectionTop<T extends string> {
  id: T;
  top: number;
}

/**
 * The section being read: the last one whose top has reached the reading
 * line (the bottom of a sticky header, plus a little). Scrolled to the very
 * end, the last section counts, so a short one at the bottom can still be
 * reached. Sections come in page order.
 */
export function activeSection<T extends string>(sections: readonly SectionTop<T>[], line: number, atBottom: boolean): T | null {
  if (sections.length === 0) return null;
  if (atBottom) return sections[sections.length - 1].id;
  let active = sections[0].id;
  for (const section of sections) {
    if (section.top <= line) active = section.id;
  }
  return active;
}
