import type { LeaderRow, StatId, Team } from "@/data/types";
import { isPickem } from "@/lib/research/propBooks";

/** The part of a leader row the board and its Stand Outs read. */
export type LeaderBoardRow = Pick<
  LeaderRow,
  "id" | "kind" | "category" | "name" | "headshotKey" | "matchupLabel" | "propLabel" | "line" | "gameId" | "date" | "hits" | "sample" | "lastFive" | "lastTen" | "price" | "book" | "grade" | "target"
> & { team: Pick<Team, "abbr" | "color"> };

type PackedPlayer = [playerId: string, name: string, headshotKey: string | null, team: number, matchupLabel: string, gameId: string];

type PackedProp = [
  player: number,
  id: string,
  stat: StatId,
  category: LeaderRow["category"],
  propLabel: string,
  line: number | null,
  hits: number,
  sample: number,
  /** The last ten, oldest first: "1" for a hit. The last five are its end. */
  form: string,
  price: number,
  book: LeaderRow["book"],
  grade: LeaderRow["grade"],
];

/** One night's posted player props, with each club and each player written once. */
export interface PackedLeaderBoard {
  date: string;
  teams: [abbr: string, color: string][];
  players: PackedPlayer[];
  props: PackedProp[];
}

const RECENT = 5;

/** Whether the board lists a row. Team lines and props with no price stay off, except on a pick'em site. */
export function listedLeader(row: Pick<LeaderRow, "kind" | "price" | "book">): boolean {
  return row.kind === "player" && (row.price !== 0 || isPickem(row.book));
}

/** Leaves out the rows the board never lists. */
export function packLeaderBoard(date: string, rows: readonly LeaderRow[]): PackedLeaderBoard {
  const board: PackedLeaderBoard = { date, teams: [], players: [], props: [] };
  const teams = new Map<string, number>();
  const players = new Map<string, number>();
  for (const row of rows) {
    if (row.target.kind !== "player" || !listedLeader(row)) continue;
    const { playerId, stat } = row.target;
    const team = teams.get(row.team.id) ?? board.teams.push([row.team.abbr, row.team.color]) - 1;
    teams.set(row.team.id, team);
    const key = `${playerId}|${row.gameId}`;
    const player = players.get(key) ?? board.players.push([playerId, row.name, row.headshotKey, team, row.matchupLabel, row.gameId]) - 1;
    players.set(key, player);
    board.props.push([player, row.id, stat, row.category, row.propLabel, row.line, row.hits, row.sample, row.lastTen.map(Number).join(""), row.price, row.book, row.grade]);
  }
  return board;
}

export function unpackLeaderBoard({ date, teams, players, props }: PackedLeaderBoard): LeaderBoardRow[] {
  const clubs = teams.map(([abbr, color]) => ({ abbr, color }));
  return props.flatMap(([player, id, stat, category, propLabel, line, hits, sample, form, price, book, grade]) => {
    const who = players[player];
    const team = who && clubs[who[3]];
    if (!who || !team) return [];
    const [playerId, name, headshotKey, , matchupLabel, gameId] = who;
    const lastTen = [...form].map((hit) => hit === "1");
    return [{ id, kind: "player" as const, category, name, team, headshotKey, matchupLabel, propLabel, line, gameId, date, hits, sample, lastFive: lastTen.slice(-RECENT), lastTen, price, book, grade, target: { kind: "player" as const, playerId, stat } }];
  });
}
