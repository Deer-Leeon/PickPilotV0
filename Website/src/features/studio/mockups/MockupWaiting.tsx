import { card, sectionTitle } from "../shared/styles";

/** A catalog tab with no drawing yet, and the data it is waiting for. */
export function MockupWaiting({ label, reason }: { label: string; reason: string | undefined }) {
  return (
    <section className={`${card} px-5 py-8`}>
      <h2 className={sectionTitle}>{label}</h2>
      <p className="mt-2 text-body font-semibold text-fg">Waiting for data</p>
      {reason ? <p className="mt-1 text-body text-fg-muted">{reason}</p> : null}
    </section>
  );
}
