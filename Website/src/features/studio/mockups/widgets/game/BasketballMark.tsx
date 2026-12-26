/** A basketball, filled in the club's colour. Size it with a class. */
export function BasketballMark({ className, color }: { className?: string; color: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill={color} />
      <circle cx="12" cy="12" r="10" fill="none" stroke="#1a120c" strokeWidth="1.35" />
      <path d="M12 2.2v19.6M2.2 12h19.6" fill="none" stroke="#1a120c" strokeWidth="1.25" />
      <path d="M4.6 5.2c2.7 2.1 4.2 4.5 4.2 6.8s-1.5 4.7-4.2 6.8" fill="none" stroke="#1a120c" strokeWidth="1.25" />
      <path d="M19.4 5.2c-2.7 2.1-4.2 4.5-4.2 6.8s1.5 4.7 4.2 6.8" fill="none" stroke="#1a120c" strokeWidth="1.25" />
      <path d="M8.2 6.1c1.4-1.5 3.4-2.3 5.4-2.1" fill="none" stroke="#fff6e8" strokeOpacity="0.45" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/** The same ball, drawn in a chart at `x`,`y` with radius `r`. */
export function BasketballMarkAt({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  const seam = Math.max(1.05, r * 0.18);
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={color} />
      <circle r={r} fill="none" stroke="#1a120c" strokeWidth={seam} />
      <path d={`M0 ${-r} V${r} M${-r} 0 H${r}`} fill="none" stroke="#1a120c" strokeWidth={seam} />
      <path d={`M${-r * 0.62} ${-r * 0.72} C${-r * 0.16} ${-r * 0.4} ${-r * 0.16} ${r * 0.4} ${-r * 0.62} ${r * 0.72}`} fill="none" stroke="#1a120c" strokeWidth={seam} />
      <path d={`M${r * 0.62} ${-r * 0.72} C${r * 0.16} ${-r * 0.4} ${r * 0.16} ${r * 0.4} ${r * 0.62} ${r * 0.72}`} fill="none" stroke="#1a120c" strokeWidth={seam} />
      <path d={`M${-r * 0.28} ${-r * 0.62} C${-r * 0.05} ${-r * 0.78} ${r * 0.28} ${-r * 0.78} ${r * 0.48} ${-r * 0.58}`} fill="none" stroke="#fff6e8" strokeOpacity="0.45" strokeWidth={seam * 0.7} strokeLinecap="round" />
    </g>
  );
}
