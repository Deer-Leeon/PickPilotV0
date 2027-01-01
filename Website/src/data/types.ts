/**
 * Domain types.
 *
 * These are the shapes the UI reads. They mirror the tables described in
 * docs/DATABASE.md, flattened the way an API would return them. When the real
 * backend exists, its responses should match these types so no component has
 * to change.
 */

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------

export type LeagueId = "nba" | "cbb";

export interface League {
  id: LeagueId;
  name: string;
  emoji: string;
  /** "2026-27" */
  seasonLabel: string;
  /** "'26-'27" */
  seasonShortLabel: string;
  /** Number of teams, which is also the worst possible rank. */
  teamCount: number;
}

export interface Venue {
  name: string;
  city: string;
  /** Postal abbreviation when the feed posted one. Absent when it did not. */
  state?: string;
}

export interface Team {
  /** Lower-case abbreviation, e.g. "bos". */
  id: string;
  leagueId: LeagueId;
  abbr: string;
  city: string;
  nickname: string;
  fullName: string;
  /** Primary brand colour. */
  color: string;
  /** Key the media layer turns into a logo URL. */
  logoKey: string | null;
  venue: Venue | null;
  /** Saved conference name. Absent when the feed left it blank. */
  conference?: string;
}

export type Position = "PG" | "SG" | "SF" | "PF" | "C" | "G" | "F";
/** The five positions that defense-versus-position ranks exist for. */
export type MatchupPosition = "PG" | "SG" | "SF" | "PF" | "C";
export type PositionGroup = "guards" | "wings" | "bigs";

export interface Player {
  /** URL slug, e.g. "jayson-tatum". */
  id: string;
  leagueId: LeagueId;
  teamId: string;
  name: string;
  position: Position;
  matchupPosition: MatchupPosition;
  positionGroup: PositionGroup;
  role: "starter" | "bench";
  /** Order within the role: 0-4 for starters (PG to C), then bench. */
  depthOrder: number;
  /** Key the media layer turns into a headshot URL. */
  headshotKey: string | null;
}

export type BookId = "FD" | "DK" | "MGM" | "CZR" | "PIN" | "FAN" | "BR" | "PRX" | "BAL" | "BW" | "RB" | "PP" | "UD";

/** One posted college player prop. `playerId` is the box-score id, without the `cbb-` prefix. */
export interface CollegeProp {
  gameId: string;
  date: string;
  playerId: string;
  stat: "PTS" | "REB" | "AST" | "3PM" | "PA" | "PR" | "RA" | "PRA";
  line: number;
  over: number;
  under: number;
  book: BookId;
  live?: true;
}

/** A sportsbook whose prices the app compares. Its colours are brand data, like a team's. */
export interface Sportsbook {
  id: BookId;
  /** "FanDuel" */
  name: string;
  /** Brand fill for the book's tile, as hex. */
  color: string;
  /** The tile's text colour, readable on `color`. */
  onColor: string;
}

// ---------------------------------------------------------------------------
// Games and game markets
// ---------------------------------------------------------------------------

export interface TeamRecord {
  wins: number;
  losses: number;
}

export interface GameTeam {
  team: Team;
  record: TeamRecord;
  /**
   * Points scored. Null, or absent, unless the game is final: a scheduled
   * 0–0 from a feed is not a score.
   */
  score?: number | null;
  /**
   * AP rank from the last poll published before tip. Absent when the club
   * was unranked or no earlier poll was saved.
   */
  rank?: number;
}

/** One side of a market at its best available price. American odds. */
export interface MarketSide {
  /** Spread or total points. Null for moneyline. */
  line: number | null;
  price: number;
  book: BookId;
  /** True when this side carries the best line on the board (emerald dot). */
  isBest: boolean;
}

export interface GameMarkets {
  spread: { away: MarketSide; home: MarketSide };
  moneyline: { away: MarketSide; home: MarketSide };
  total: { over: MarketSide; under: MarketSide };
}

export type GameStatus = "scheduled" | "live" | "final" | "postponed";

export interface Game {
  /** URL slug, e.g. "nyk-bos". */
  id: string;
  leagueId: LeagueId;
  /** Slate date in the league's local calendar, "2026-11-13". */
  date: string;
  /** Tip time as an ISO timestamp (UTC). */
  startsAt: string;
  status: GameStatus;
  network: string;
  venue: Venue;
  away: GameTeam;
  home: GameTeam;
  /** Null when no line was saved before tip. A missing line is not a price of 0. */
  markets: GameMarkets | null;
  /** The saved opening line. Null when none was saved. Games and the map leave this unread. */
  openMarkets?: GameMarkets | null;
  /** Which saved file the prices came from. Absent when there is no line. */
  lineFeed?: "odds" | "bdl";
  /** True when the saved BallDontLie line came from its current feed, so it is not the opening one. */
  lineLive?: true;
  /** Saved college neutral flag. True or false when posted. Absent when the feed left it blank. */
  neutral?: boolean;
  /** The saved live clock. Absent unless the game is on and the feed named one. */
  liveClock?: { period: number; clock: string; status: string; sampledAt: number };
}

/** The rail and the slip only need who plays, and when. Scores and prices stay on the page. */
export interface ShellGame {
  id: string;
  date: string;
  startsAt: string;
  away: { team: Team };
  home: { team: Team };
}

export interface SlateDate {
  date: string;
  /**
   * The night the pages open on. One date: today when it has games,
   * otherwise the next night that does.
   */
  isToday: boolean;
  /** This date is today in Eastern time, and it has games. */
  live: boolean;
  gameCount: number;
}

/** A team or game trend that backs a line, e.g. 8-3 against the spread. */
export interface TrendRecord {
  wins: number;
  losses: number;
  /** "ATS", "O/U", "1H ATS", "1Q O/U", "SU" */
  label: string;
}

type GameLineMarket = "spread" | "total" | "moneyline" | "h1_spread" | "q1_total";
export type GameLineSide = "away" | "home" | "over" | "under";

export interface GameLineOffer {
  /** Stable key, e.g. "nyk-bos:spread:away". */
  id: string;
  gameId: string;
  market: GameLineMarket;
  side: GameLineSide;
  /** "NYK Knicks +4.5", "Over 224.5 Points" */
  title: string;
  /** Short form for the research slip, e.g. "Knicks +4.5 Spread". */
  slipTitle: string;
  price: number;
  book: BookId;
  trend: TrendRecord;
  isBest: boolean;
}

export interface GameLines {
  gameId: string;
  consensusTotal: number;
  spread: GameLineOffer[];
  total: GameLineOffer[];
  derivatives: GameLineOffer[];
  moneyline: GameLineOffer[];
}

// ---------------------------------------------------------------------------
// Team comparison
// ---------------------------------------------------------------------------

export type StatWindow = "l3" | "l5" | "season";
export type RadarAxis = "off" | "def" | "pace" | "threes" | "reb" | "tov";
export type TeamStatKey = "pts" | "fgPct" | "fg3Pct" | "reb" | "ast" | "tov" | "pace";

export interface RankedValue {
  value: number;
  /** 1 is best in the league. */
  rank: number;
}

export interface TeamWindowProfile {
  /** League rank on each radar axis. */
  radar: Record<RadarAxis, number>;
  /** What the team produces. */
  offense: Record<TeamStatKey, RankedValue>;
  /** What the team allows. */
  defense: Record<TeamStatKey, RankedValue>;
}

/** Team comparison's samples: the club's latest 3, 5, 10 or 20 games, this season, and last season. */
export type ComparisonWindow = "l3" | "l5" | "l10" | "l20" | "season" | "prior";

/**
 * One club over every comparison sample. A recent window is null when the club
 * has fewer saved games this season than the window takes. `prior` is null
 * when last season is not saved.
 */
export type TeamProfile = { season: TeamWindowProfile } & Record<Exclude<ComparisonWindow, "season">, TeamWindowProfile | null>;

// ---------------------------------------------------------------------------
// Player stats, props and research
// ---------------------------------------------------------------------------

export type StatId =
  | "PTS" | "AST" | "REB" | "3PM" | "PA" | "PR" | "RA" | "PRA"
  | "FTA" | "TOV" | "DD" | "TD" | "STL" | "BLK" | "SB" | "PF"
  | "FSPP" | "FSUD" | "Q1PTS" | "Q1REB" | "Q1AST" | "H1PTS";

/** Letter grade for a prop. Always computed on the server, never in the UI. */
export type Grade = "A" | "A-" | "B+" | "B" | "C" | "D+" | "D" | "F";

export interface PriceQuote {
  /** American odds. 0 on a pick'em site, which posts a line and no price. */
  price: number;
  book: BookId;
}

export interface PlayerProp {
  playerId: string;
  gameId: string;
  stat: StatId;
  line: number;
  /** Best over price among the user's books. */
  over: PriceQuote;
  /** Null when only the over, or Yes, is offered. */
  under: PriceQuote | null;
  /** A milestone: reaching the whole number above `line`. */
  milestone?: true;
  grade: Grade | null;
  /** The prop shown next to the player in lineups and rotation tables. */
  isFeatured: boolean;
}

/**
 * Opponent ranks used by matchup filters. 1 is the toughest defense, 30 the
 * softest. "dvp" is defense versus the player's own position.
 */
export type OppRankMetric =
  | "dvp"
  | "pnr"
  | "defRtg"
  | "pace"
  | "iso"
  | "transition"
  | "ftRate"
  | "rebAllowed"
  | "zoneAtb3"
  | "zoneRim"
  | "paintPts"
  | "pullUp"
  | "catchShoot"
  | "corner3";

export type OppRanks = Record<OppRankMetric, number | null>;

/** One ranking window packed the same way as the season-to-date fields. */
export interface RankWindowPack {
  dvp: number | null;
  ranks?: string;
  def?: string;
}

export interface RankWindows {
  l5: RankWindowPack;
  l10: RankWindowPack;
  l15: RankWindowPack;
}

export interface PlayerGameLogEntry {
  id: string;
  /** "2026-10-22" */
  date: string;
  opponentAbbr: string;
  /** The opponent's logo key. Null when the team is not known. */
  opponentLogoKey: string | null;
  isHome: boolean;
  /** Full days off before this game. 0 is the second night of a back-to-back. */
  restDays: number;
  min: number;
  pts: number;
  reb: number;
  ast: number;
  threes: number;
  fgm: number;
  fga: number;
  fg3m: number;
  fg3a: number;
  ftm: number;
  fta: number | null;
  pf: number | null;
  /** Absent or null when the box score did not give it, or he sat out that period. */
  stl?: number | null;
  blk?: number | null;
  tov?: number | null;
  q1p?: number | null;
  q1r?: number | null;
  q1a?: number | null;
  h1p?: number | null;
  /** Usage rate, percent. Null when the feed did not give one. */
  usg: number | null;
  /** Opponent ranks as they stood on the day of the game. */
  oppRanks: OppRanks;
  /** The opponent's rank against each other stat, packed by `statDefense`. */
  def?: string;
  /** The other F3 opponent ranks, packed by `packFilterRanks`. */
  ranks?: string;
  /** L5, L10 and L15 entering ranks. All stays on `oppRanks.dvp`, `def` and `ranks`. */
  rankWindows?: RankWindows;
  /** The opponent's whole-season ranks by play type, packed by `playTypeRanks`. They never follow the ranking window. */
  playRanks?: string;
  /** True for a playoff game. Absent when the schedule did not say. */
  postseason?: boolean;
  /** His team's final score. Null when the schedule had none. */
  teamScore?: number | null;
  /** The opponent's final score. Null when the schedule had none. */
  oppScore?: number | null;
  /** Drives to the basket. Null when tracking was not saved. */
  drives?: number | null;
  /** Minutes he held the ball. Null when tracking was not saved. */
  timeOfPoss?: number | null;
  /** Site ids of teammates inside tenure who did not play. */
  teammatesOut: string[];
  /** Site ids of teammates inside tenure who played. Absent on a file packed before F5. */
  teammatesWith?: string[];
}

/** A game his team played without him. The chart keeps the night and draws no bar. */
export interface MissedGame {
  id: string;
  date: string;
  opponentAbbr: string;
  opponentLogoKey: string | null;
  isHome: boolean;
}

/** The player's next game, shown as the dashed "Tonight" bar. */
export interface UpcomingGameContext {
  gameId: string;
  date: string;
  opponentAbbr: string;
  isHome: boolean;
  restDays: number;
  /** Null when no minutes or shot projection was saved. */
  projectedMin: number | null;
  projectedFga: number | null;
  oppRanks: OppRanks;
  def?: string;
  /** The other F3 opponent ranks, packed by `packFilterRanks`. */
  ranks?: string;
  /** L5, L10 and L15 entering ranks. All stays on `oppRanks.dvp`, `def` and `ranks`. */
  rankWindows?: RankWindows;
  /** The opponent's whole-season ranks by play type, packed by `playTypeRanks`. */
  playRanks?: string;
  /** The day those ranks were read, "2027-01-01". */
  playRanksAsOf?: string;
  teammatesOut: string[];
}

export type ProfileScope = "l5" | "season";
export type ShotZoneId = "atb3" | "rim" | "mid" | "lc3" | "rc3" | "paint";
export type ShotTypeId = "pullUp" | "rim" | "catchShoot";
export type PlayTypeId = "pnrHandler" | "iso" | "transition" | "spotUp" | "postUp";

export interface ShotZoneSplit {
  zone: ShotZoneId;
  /** Share of the player's shots, whole percent. A scope sums to 100. */
  share: number;
  fgPct: number;
  /** Tonight's opponent's rank defending this zone. Null when it was not saved. */
  oppRank: number | null;
}

export interface ShotTypeSplit {
  type: ShotTypeId;
  share: number;
  fga: number;
  /** Effective FG% for jumpers, plain FG% at the rim. */
  efficiencyPct: number;
  efficiencyLabel: "eFG" | "FG";
  ppg: number;
  oppRank: number;
}

export interface PlayTypeSplit {
  type: PlayTypeId;
  share: number;
  ppg: number;
  /** Points per possession. */
  ppp: number;
  oppRank: number;
}

export interface PlayerShotProfile {
  zones: Record<ProfileScope, ShotZoneSplit[]>;
  shotTypes: Record<ProfileScope, ShotTypeSplit[]>;
  playTypes: Record<ProfileScope, PlayTypeSplit[]>;
}

/** A comparable player's points line and result against tonight's opponent. */
export interface SimilarPlayerComp {
  /** His page id, so the row can open him. */
  playerId: string;
  date: string;
  playerName: string;
  teamAbbr: string;
  headshotKey: string | null;
  line: number;
  actual: number;
}

export type InjuryStatus = "OUT" | "DOUBTFUL" | "QUESTIONABLE" | "PROBABLE";

export interface InjuryReportEntry {
  id: string;
  teamId: string;
  /** His player id, the same one the lineups use. Null when the report names someone with no player record. */
  playerId: string | null;
  playerName: string;
  position: Position;
  status: InjuryStatus;
  injury: string;
  /** Sourced note on who benefits. Null when the feed has none. */
  impactNote: string | null;
  headshotKey: string | null;
  /**
   * Minutes per game. This season when he has played, otherwise last season.
   * Null when neither season has a game. Never zero for a player who did not play.
   */
  minutes: number | null;
  /** Points per game, from the same season as `minutes`. Null when that season has no game. */
  points: number | null;
  /** The season `minutes` and `points` come from. Null when neither season has a game. */
  averagesSeason: number | null;
  /** How the club's leading scorer has done in the games he missed. Null below three games on either side. */
  withoutHim: TeammateWithout | null;
}

/** One teammate's points per game with the injured player and without him, this season. */
export interface TeammateWithout {
  playerId: string;
  playerName: string;
  /** Points per game in the games both played. */
  together: number;
  togetherGames: number;
  /** Points per game in the team's games the injured player missed. */
  without: number;
  withoutGames: number;
}

// ---------------------------------------------------------------------------
// View bundles returned by the repository
// ---------------------------------------------------------------------------

export interface StatAverages {
  pts: number;
  reb: number;
  ast: number;
}

/**
 * Samples the matchup's player sections can show.
 * L5, L10, L20 and season stay inside 2026-27. "l20" is the last 20 games
 * he played in it. Head to head counts both saved seasons. "prior" is 2025-26.
 */
export type MatchupSample = "h2h" | "l5" | "l10" | "l20" | "season" | "prior";

/** Averages for one sample. Null averages mean he has no games in it, never a zero line. */
export interface SampleLine {
  averages: StatAverages | null;
  games: number;
}

/** A player row in lineups, rotation tables and roster lists. */
export interface RotationPlayer {
  player: Player;
  averages: Record<StatWindow, StatAverages>;
  /** Head to head, recent form, this season and last season. */
  samples: Record<MatchupSample, SampleLine>;
  /** Null when no prop is posted for the player. */
  featuredProp: PlayerProp | null;
  /** Season hit rate on the featured prop's over. */
  featuredHits: { hits: number; total: number } | null;
}

/** A rotation player without his averages, which only Matchup draws. */
export type BoardPlayer = Omit<RotationPlayer, "averages" | "samples">;

export interface GameRoster<P = RotationPlayer> {
  team: Team;
  starters: P[];
  bench: P[];
  injuries: InjuryReportEntry[];
}

export interface GameRosters<P = RotationPlayer> {
  gameId: string;
  lineupStatus: "confirmed" | "projected";
  away: GameRoster<P>;
  home: GameRoster<P>;
}

/** A real game's roster built from the saved pull. Finals carry none of the current injury list. */
/** One player's line in a club's game, for the starters against bench split. A missing minute stays null. */
export interface BenchGameLine {
  min: number | null;
  pts: number;
  starter: boolean;
}

/** One of a club's played games, every player who appeared for it. */
export interface BenchGame {
  date: string;
  lines: BenchGameLine[];
}

/** Minutes and points per game for one group. */
export interface BenchGroup {
  min: number;
  pts: number;
}

/** Starters against the bench over a sample of a club's games. */
export interface BenchDepth {
  games: number;
  /** The starters' share of the club's minutes, 0 to 1. */
  starterMinShare: number;
  starters: BenchGroup;
  bench: BenchGroup;
}

/** The samples Bench offers: the last 10 games and the season. */
export type BenchSample = Extract<MatchupSample, "l10" | "season">;

/** A club's bench depth in each sample. Null when the sample has no qualifying games. */
export type ClubBenchDepth = Record<BenchSample, BenchDepth | null>;

/** One player's totals in a club's Scoring share sample. */
export interface ClubSharePlayer {
  id: string;
  name: string;
  pts: number;
  reb: number;
  ast: number;
  /** Null when none of his boxes in the sample recorded a three. A made zero is 0. */
  fg3m: number | null;
}

/** A club's played games in one sample, and each player who logged minutes. */
export interface ClubShareSample {
  games: number;
  players: ClubSharePlayer[];
}

/** A club's Scoring share in each matchup sample. Null when the sample has no played games. */
export type ClubShare = Record<MatchupSample, ClubShareSample | null>;

export interface RealMatchupSource {
  rosters: GameRosters;
  /** True once the current injury list has been saved. */
  injuriesSaved: boolean;
  /** Whether the saved five actually played. Null when no lineup was saved. */
  lineupSource: "actual" | "projected" | null;
}

/** One game with its players. */
export interface SlateGamePlayers {
  game: Game;
  rosters: GameRosters;
}

export interface GameMatchup<P = RotationPlayer> {
  rosters: GameRosters<P>;
  /** Null when the team ranks were not saved. */
  comparison: { away: TeamProfile; home: TeamProfile } | null;
  /** The player the "Prop Research" shortcut opens. */
  spotlightPlayer: Player | null;
}

/** The one team figure the Players page reads: how the club ranks on defense. */
interface DefenseRank {
  season: { radar: Pick<TeamProfile["season"]["radar"], "def"> };
}

/** A game as the Players page holds it. */
export type NightMatchup = Omit<GameMatchup<BoardPlayer>, "comparison"> & { comparison: { away: DefenseRank; home: DefenseRank } | null };

export interface PlayerResearch {
  player: Player;
  team: Team;
  opponent: Team;
  game: Game;
  isHome: boolean;
  props: PlayerProp[];
  /** Completed games in 2026-27, oldest first. A game he missed is not here. */
  gameLog: PlayerGameLogEntry[];
  /** Completed games in 2025-26, oldest first. Empty when the game is not in 2026-27. A game he missed is not here. */
  priorLog: PlayerGameLogEntry[];
  /** Completed games in 2024-25, oldest first. Empty when the game is not in 2026-27. A game he missed is not here. */
  olderLog: PlayerGameLogEntry[];
  /** Team games in the season on screen he did not play, oldest first. */
  missedLog: MissedGame[];
  upcoming: UpcomingGameContext;
  shotProfile: PlayerShotProfile;
  similar: SimilarPlayerComp[];
  /** The OUT teammate the "without" filter refers to, if any. */
  teammateOut: InjuryReportEntry | null;
  rosters: GameRosters<BoardPlayer>;
}

export type LeaderCategory = StatId | "COMBO" | "TEAM";

export interface LeaderRow {
  id: string;
  kind: "player" | "team";
  category: LeaderCategory;
  name: string;
  team: Team;
  headshotKey: string | null;
  /** "vs NYK" or "@ BOS" */
  matchupLabel: string;
  /** "Over 28.5 PTS" or "CLE -7.5 Spread" */
  propLabel: string;
  /** Button text before the price: "OVER", "-7.5", or "O 231.5". */
  slipShort: string;
  /** Player position. Team lines have none. */
  position: Position | null;
  /** The prop, spread, or total number. */
  line: number | null;
  /** Means of the logged stat for each window. Team trends have none. */
  averages: { season: number | null; l5: number | null; l10: number | null } | null;
  /** Text for the research slip. */
  slipTitle: string;
  slipSubtitle: string;
  /** The slate game this prop or line belongs to. */
  gameId: string;
  /** Slate date of that game, "2026-11-14". */
  date: string;
  hits: number;
  sample: number;
  /** Most recent five results, oldest first. */
  lastFive: boolean[];
  /** Most recent ten results, oldest first. Shorter when the log is shorter. */
  lastTen: boolean[];
  price: number;
  book: BookId;
  grade: Grade | null;
  /** Where the row links to. */
  target:
    | { kind: "player"; playerId: string; stat: StatId }
    | { kind: "game"; gameId: string };
}
