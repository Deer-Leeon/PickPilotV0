import { Fragment, type ReactNode } from "react";

/** Figures joined by " · ". Each figure stays on one line; a narrow box wraps between them. */
export function FigureLine({ figures }: { figures: readonly ReactNode[] }) {
  return (
    <>
      {figures.map((figure, index) => (
        <Fragment key={index}>
          {index > 0 ? " · " : null}
          <span className="whitespace-nowrap">{figure}</span>
        </Fragment>
      ))}
    </>
  );
}
