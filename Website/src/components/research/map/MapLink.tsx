import { createElement, type AnchorHTMLAttributes, type ReactNode, type SVGProps } from "react";

type MapLinkProps = SVGProps<SVGAElement> & { children?: ReactNode };

/**
 * A link drawn inside the map. TypeScript only types `<a>` as HTML, and the
 * map's parent makes this one SVG, so a click can follow the address.
 */
export function MapLink({ children, ...props }: MapLinkProps) {
  return createElement("a", props as AnchorHTMLAttributes<HTMLAnchorElement>, children);
}
