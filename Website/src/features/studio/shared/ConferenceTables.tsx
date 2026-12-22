import type { ConferenceTable as Table } from "@/lib/research/studio/conferenceTable";
import { ConferenceTable } from "./ConferenceTable";

/** One conference table, or two side by side once the box is 672px wide. */
export function ConferenceTables({ tables, selectedAbbr }: { tables: readonly Table[]; selectedAbbr: string | null }) {
  if (tables.length === 0) return null;
  return (
    <div className="@container">
      <div className={tables.length > 1 ? "grid items-start gap-4 @2xl:grid-cols-2" : "grid"}>
        {tables.map((table) => (
          <ConferenceTable key={table.conference} table={table} selectedAbbr={selectedAbbr} />
        ))}
      </div>
    </div>
  );
}
