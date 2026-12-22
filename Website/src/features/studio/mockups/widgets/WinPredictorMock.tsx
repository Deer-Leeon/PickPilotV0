import { formatWeekdayDate } from "@/lib/format";
import { winPredictor, type MockupWin } from "@/lib/research/studio/mockupWin";
import { WinPredictorPair } from "../../shared/win/WinPredictorPair";

/** Both clubs' win chance from the saved moneyline, as a ring between them. */
export function WinPredictorMock({ line }: { line: MockupWin | undefined }) {
  const reading = line ? winPredictor(line) : null;
  if (!line || !reading) {
    return <p className="mt-5 text-body text-fg-muted">No line was saved before tip.</p>;
  }
  const matchup = `${reading.away.team.abbr} @ ${reading.home.team.abbr}`;
  return (
    <div className="@container mt-5">
      <WinPredictorPair reading={reading} selected={line.side} />
      <p className="mt-5 text-caption text-fg-subtle">The market&apos;s view: the saved moneyline with the vig taken out.</p>
      {line.gameDate ? (
        <p className="text-caption text-fg-faint">
          {matchup} · {formatWeekdayDate(line.gameDate)}
        </p>
      ) : null}
    </div>
  );
}
