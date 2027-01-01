import type { StatId } from "@/data/types";
import type { BoardSample } from "@/lib/research/broadcast/boardSample";
import type { DefenseGroup } from "@/lib/research/oppRanks";
import { STAT_FAMILIES, STAT_IDS } from "@/lib/research/stats";

/** Other names for each NBA club, by its full name so a college club with the same nickname is left alone. */
export const TEAM_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "Atlanta Hawks": ["hawks", "atlanta"],
  "Boston Celtics": ["celts", "celtics"],
  "Brooklyn Nets": ["bkn", "brk", "bk", "bkln"],
  "Charlotte Hornets": ["hornets", "buzz city", "cho"],
  "Chicago Bulls": ["chitown", "chi town"],
  "Cleveland Cavaliers": ["cavs", "cavaliers", "theland"],
  "Dallas Mavericks": ["mavs", "mffl"],
  "Denver Nuggets": ["nugs", "mile high"],
  "Detroit Pistons": ["motor city", "bad boys"],
  "Golden State Warriors": ["gsw", "gs", "dubs", "dub nation", "warriors", "bay area", "san francisco"],
  "Houston Rockets": ["clutch city", "h town"],
  "Indiana Pacers": ["indy", "indianapolis"],
  "LA Clippers": ["clips", "clippers", "los angeles", "la"],
  "Los Angeles Clippers": ["clips", "la"],
  "Los Angeles Lakers": ["la", "showtime", "lake show", "lakeshow"],
  "Memphis Grizzlies": ["grizz", "griz", "grizzly"],
  "Miami Heat": ["south beach", "heatles"],
  "Milwaukee Bucks": ["milw", "mke", "fear deer"],
  "Minnesota Timberwolves": ["wolves", "twolves", "t wolves", "minny", "minneapolis"],
  "New Orleans Pelicans": ["pels", "nola", "no", "nor"],
  "New York Knicks": ["ny", "nyc", "knickerbockers", "nicks"],
  "Oklahoma City Thunder": ["okc", "oklahoma", "okla"],
  "Orlando Magic": ["orl"],
  "Philadelphia 76ers": ["sixers", "sixer", "philly", "phila", "76"],
  "Phoenix Suns": ["pho", "valley"],
  "Portland Trail Blazers": ["blazers", "trailblazers", "rip city", "pdx"],
  "Sacramento Kings": ["sac", "sactown", "light beam"],
  "San Antonio Spurs": ["sa", "gospursgo"],
  "Toronto Raptors": ["raps", "we north"],
  "Utah Jazz": ["utah", "salt lake", "slc"],
  "Washington Wizards": ["wiz", "wsh", "dc", "was"],
};

/** Nicknames people type for a player, by his full name. */
export const PLAYER_ALIASES: Readonly<Record<string, readonly string[]>> = {
  "Shai Gilgeous-Alexander": ["sga", "shai"],
  "Karl-Anthony Towns": ["kat"],
  "Anthony Davis": ["ad", "brow"],
  "Anthony Edwards": ["ant", "antman", "ant man"],
  "Victor Wembanyama": ["wemby", "alien"],
  "Giannis Antetokounmpo": ["greek freak", "freak", "yanis"],
  "LeBron James": ["bron", "king james", "lbj", "king"],
  "Stephen Curry": ["steph", "chef curry", "chef", "wardell"],
  "Chris Paul": ["cp3", "pointgod"],
  "Kevin Durant": ["kd", "easy money", "durantula", "slim reaper"],
  "Nikola Jokic": ["joker", "honey"],
  "Luka Doncic": ["luka magic", "wonderboy"],
  "Jayson Tatum": ["jt"],
  "Jaylen Brown": ["jb"],
  "Jalen Brunson": ["captain clutch", "body brunson"],
  "Jalen Williams": ["jdub", "j dub"],
  "Jaylin Williams": ["jwill", "j will"],
  "Jaren Jackson Jr.": ["jjj", "trip j"],
  "Michael Porter Jr.": ["mpj"],
  "Kevin Porter Jr.": ["kpj"],
  "Kentavious Caldwell-Pope": ["kcp"],
  "Nickeil Alexander-Walker": ["naw"],
  "Dorian Finney-Smith": ["dfs"],
  "Tim Hardaway Jr.": ["thj"],
  "Wendell Carter Jr.": ["wcj"],
  "Derrick Jones Jr.": ["djj"],
  "Trayce Jackson-Davis": ["tjd"],
  "Gary Payton II": ["gp2", "young glove"],
  "Paul George": ["pg13", "pg"],
  "Russell Westbrook": ["russ", "brodie", "why not"],
  "Damian Lillard": ["dame", "dame time", "dame dolla"],
  "James Harden": ["beard"],
  "Kawhi Leonard": ["klaw", "kawhi"],
  "Joel Embiid": ["process", "jojo"],
  "Devin Booker": ["book", "dbook", "d book"],
  "Donovan Mitchell": ["spida", "spider"],
  "Trae Young": ["ice trae"],
  "Tyrese Haliburton": ["hali", "haliban"],
  "LaMelo Ball": ["melo"],
  "Lonzo Ball": ["zo"],
  "Kyrie Irving": ["kai", "uncle drew"],
  "Jimmy Butler": ["jimmy buckets", "buckets", "himmy"],
  "Draymond Green": ["dray"],
  "Klay Thompson": ["captain america", "captain klay"],
  "De'Aaron Fox": ["swipa", "swipa fox"],
  "Domantas Sabonis": ["domas"],
  "D'Angelo Russell": ["dlo", "d lo"],
  "Fred VanVleet": ["fvv", "steady freddy"],
  "Kristaps Porzingis": ["kp", "unicorn", "tingus pingus"],
  "Nikola Vucevic": ["vooch", "vuc"],
  "Alperen Sengun": ["alpi", "baby jokic"],
  "Pascal Siakam": ["spicy p"],
  "Lauri Markkanen": ["finnisher"],
  "Brandon Ingram": ["bi"],
  "Darius Garland": ["dg"],
  "DeMar DeRozan": ["deebo"],
  "Immanuel Quickley": ["iq"],
  "Mitchell Robinson": ["mitch rob"],
  "Robert Williams III": ["timelord", "time lord", "rob williams"],
  "Donte DiVincenzo": ["ragu"],
  "Kyle Kuzma": ["kuz"],
  "Kyle Anderson": ["slo mo", "slomo"],
  "Ivica Zubac": ["zu"],
  "Nicolas Claxton": ["nic claxton", "clax"],
  "Jarrett Allen": ["fro"],
  "Ja Morant": ["g12"],
  "Tyrese Maxey": ["mad max"],
  "Paolo Banchero": ["p5"],
  "Franz Wagner": ["franz"],
  "Moritz Wagner": ["moe wagner", "mo wagner"],
  "Herbert Jones": ["herb jones", "herb"],
  "Luguentz Dort": ["lu dort", "dorture chamber"],
  "Isaiah Hartenstein": ["ihart", "i hart"],
  "Alex Caruso": ["carushow", "bald mamba"],
  "Jusuf Nurkic": ["nurk", "bosnian beast"],
  "Jonas Valanciunas": ["jv"],
  "Brandin Podziemski": ["podz"],
  "Jonathan Kuminga": ["jk"],
  "Anfernee Simons": ["ant simons"],
  "Carlton Carrington": ["bub carrington", "bub"],
  "Nah'Shon Hyland": ["bones", "bones hyland"],
  "Ronald Holland II": ["ron holland"],
  "Alexandre Sarr": ["alex sarr"],
  "Sandro Mamukelashvili": ["mamu"],
  "Cameron Johnson": ["cam johnson"],
  "Cameron Boozer": ["cam boozer"],
  "Cam Thomas": ["cameron thomas"],
  "Derrick White": ["dwhite", "d white", "buffalo"],
  "Austin Reaves": ["ar15", "hillbilly kobe"],
  "Bam Adebayo": ["bam"],
  "Cooper Flagg": ["coop"],
  "Zaccharie Risacher": ["zach risacher"],
  "Doug McDermott": ["dougie mcbuckets"],
  "Georges Niang": ["minivan"],
  "Isaiah Stewart": ["beef stew"],
  "Jalen Duren": ["jd"],
  "Cade Cunningham": ["motorcade"],
  "Scottie Barnes": ["scotty barnes"],
  "Dejounte Murray": ["dj murray"],
  "Trey Murphy III": ["tm3"],
  "Miles McBride": ["deuce", "deuce mcbride"],
  "Jose Alvarado": ["grand theft alvarado"],
  "Paul Reed": ["bball paul"],
  "Kelly Oubre Jr.": ["tsunami papi"],
  "Bogdan Bogdanovic": ["bogey"],
  "Bobby Portis": ["bobby buckets"],
  "Dyson Daniels": ["great barrier thief"],
  "Rudy Gobert": ["stifle tower"],
  "Kevon Looney": ["loon"],
  "Patrick Williams": ["pwill"],
  "Julius Randle": ["jules randle"],
};

/** Words for each stat. Several words are written with single spaces. */
export const STAT_WORDS: Readonly<Partial<Record<StatId, readonly string[]>>> = Object.fromEntries(STAT_IDS.map((stat) => [stat, STAT_FAMILIES[stat].words]));

export const POSITION_WORDS: Readonly<Record<DefenseGroup, readonly string[]>> = {
  guards: ["guard", "guards", "backcourt", "point guard", "point guards", "shooting guard", "shooting guards"],
  wings: ["forward", "forwards", "wing", "wings", "fwd", "small forward", "small forwards", "power forward", "power forwards"],
  bigs: ["center", "centers", "centre", "centres", "big", "bigs", "big men", "big man"],
};

/** Position codes, which count only beside another word. */
export const POSITION_CODES: Readonly<Record<string, DefenseGroup>> = { pg: "guards", sg: "guards", sf: "wings", pf: "wings" };

export const STATUS_WORDS: Readonly<Record<"live" | "final" | "scheduled", readonly string[]>> = {
  live: ["live", "in progress", "playing now"],
  final: ["final", "finals", "finished", "completed"],
  scheduled: ["upcoming", "scheduled", "later"],
};

export const HOT_WORDS = ["hot", "hottest", "best", "top", "streak", "streaks", "hit rate", "hitrate", "trending"] as const;

const lastGames = (count: number, word: string) => [`l${count}`, `l ${count}`, `last${count}`, `last ${count}`, `last ${word}`, `past ${count}`, `past ${word}`];

/** Words for each sample of games. */
export const SAMPLE_WORDS: Readonly<Record<BoardSample, readonly string[]>> = {
  l5: lastGames(5, "five"),
  l10: lastGames(10, "ten"),
  l15: lastGames(15, "fifteen"),
  l20: lastGames(20, "twenty"),
  season: ["season", "this season", "full season", "whole season", "entire season", "all season"],
};

/** Sunday first. Short forms count only beside another word. */
export const WEEKDAY_WORDS: readonly (readonly string[])[] = [
  ["sunday"],
  ["monday"],
  ["tuesday", "tues"],
  ["wednesday"],
  ["thursday", "thurs", "thur"],
  ["friday"],
  ["saturday"],
];
export const WEEKDAY_SHORT = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

export const MONTH_WORDS: readonly (readonly string[])[] = [
  ["jan", "january"],
  ["feb", "february"],
  ["mar", "march"],
  ["apr", "april"],
  ["may"],
  ["jun", "june"],
  ["jul", "july"],
  ["aug", "august"],
  ["sep", "sept", "september"],
  ["oct", "october"],
  ["nov", "november"],
  ["dec", "december"],
];

export const DAY_OFFSET_WORDS: Readonly<Record<string, number>> = {
  today: 0,
  tonight: 0,
  tomorrow: 1,
  tmrw: 1,
  tmr: 1,
  tomorow: 1,
  tommorow: 1,
  tommorrow: 1,
  yesterday: -1,
  yday: -1,
};

/** Words between the two sides of a matchup. */
export const VERSUS_WORDS = new Set(["vs", "v", "versus", "at", "against", "facing"]);

/** Words that carry no meaning in a search. */
export const FILLER_WORDS = new Set(["the", "and", "of", "for", "on", "in", "game", "games", "player", "players", "team", "prop", "props", "line", "lines", "over", "under", "matchup", "stats", "stat", "show", "me"]);
