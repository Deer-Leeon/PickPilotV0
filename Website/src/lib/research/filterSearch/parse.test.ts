import { describe, expect, it } from "vitest";
import { NBA_TEAMS } from "@/data/fixtures/nba/teams";
import { CLUBS } from "./clubs";
import { parseQuery } from "./parse";

const mates = [
  { id: "derrick-white", name: "Derrick White" },
  { id: "jaylen-brown", name: "Jaylen Brown" },
  { id: "jalen-williams", name: "Jalen Williams" },
  { id: "jaylin-williams", name: "Jaylin Williams" },
  { id: "karl-anthony-towns", name: "Karl-Anthony Towns" },
  { id: "de-aaron-fox", name: "De'Aaron Fox" },
];

/** One line for a parsed phrase: tokens, then seasons, count, unknown words and unclear names when there are any. */
function read(query: string): string {
  const { tokens, seasons, count, unknown, unclear, mentioned } = parseQuery(query, { mates, tonight: "MIA" });
  return [
    tokens.join(" "),
    seasons ? `s=${seasons.join("+")}` : "",
    count ? `n=${count}` : "",
    unknown.length ? `?${unknown.join("/")}` : "",
    unclear.length ? `which=${unclear.map((item) => item.options.join("/")).join(",")}` : "",
    mentioned.length ? `named=${mentioned.join("/")}` : "",
  ].filter(Boolean).join(" ");
}

const PHRASES: readonly [string, string][] = [
  // The plan's own examples
  ["away vs top 10 defense", "away defRtg:1~10"],
  ["bad transition d at home", "transition:21~30 home"],
  ["30+ min no blowouts", "min:30~ noblowout"],
  ["fga 15-25 last 20", "fga:15~25 n=20"],
  ["b2b without white 25/26", "b2b out:derrick-white s=2025"],
  ["fast pace", "pace:21~30"],
  ["slow pace", "pace:1~10"],
  ["vs celtics", "opp:BOS"],
  ["isolaton", "iso:~"],
  ["rebunds", "reb:~"],
  // Names and nicknames
  ["dvp", "dvp:~"],
  ["usage", "usg:~"],
  ["back-to-back", "b2b"],
  ["pick and roll", "pnrHandler:~"],
  ["pnr ball handler", "pnrHandler:~"],
  ["restri", "ra:~"],
  ["minute", "min:~"],
  ["above the break", "atb3:~"],
  ["3pt att allowed", "fg3aAllow:~"],
  ["3 point attempts 8+", "fg3a:8~"],
  ["threes 3+", "fg3m:3~"],
  ["h2h", "opp:MIA"],
  ["1 on 1", "iso:~"],
  // Figures
  ["over 30 minutes", "min:30.1~"],
  ["over 20 points", "pts:21~"],
  ["over 20.5 points", "pts:21~"],
  ["under 5 rebounds", "reb:~4"],
  ["at least 5 assists", "ast:5~"],
  ["at most 3 fouls", "pf:~3"],
  ["between 20 and 30 points", "pts:20~30"],
  ["from 20 to 30 pts", "pts:20~30"],
  ["30 or more min", "min:30~"],
  ["min 30 plus", "min:30~"],
  ["pts 10 or less", "pts:~10"],
  ["30min 20pts", "min:30~ pts:20~"],
  ["min >= 30", "min:30~"],
  ["pts < 20", "pts:~19"],
  ["min over 20 under 30", "min:20.1~29.9"],
  ["30+ min 20+ pts", "min:30~ pts:20~"],
  ["min 30+ pts 20+", "min:30~ pts:20~"],
  ["transition 30+ min 20+ pts", "transition:~ min:30~ pts:20~"],
  ["defense 1-10 min 30", "defRtg:1~10 min:30~"],
  ["fg% 50+", "fg:50~"],
  ["margin -10 to 5", "margin:-10~5"],
  ["game total over 220.5", "total:221~"],
  ["time of possession 5.5+", "poss:5.5~"],
  // Grades
  ["worst 5 defense", "defRtg:26~30"],
  ["bottom 10 pace", "pace:21~30"],
  ["defense #21-#30", "defRtg:21~30"],
  ["weak iso defense", "iso:21~30"],
  ["tough defense vs position", "dvp:1~10"],
  ["pace fast", "pace:21~30"],
  ["bad defense fast pace", "defRtg:21~30 pace:21~30"],
  ["top 10 rim protection away", "ra:1~10 away"],
  ["soft post up defense, 20+ pts", "postUp:21~30 pts:20~"],
  ["average defense", "defRtg:11~20"],
  // Splits, seasons, counts
  ["playoffs 24/25", "playoffs s=2024"],
  ["regular season last season", "regular s=2025"],
  ["24/25 and 25/26", "s=2024+2025"],
  ["2024-25 away", "away s=2024"],
  ["all seasons home", "home s=2024+2025+2026"],
  ["last 2 seasons", "s=2025+2026"],
  ["l15 away", "away n=15"],
  ["last 5 games", "n=5"],
  ["20 games at home", "home n=20"],
  ["fga 24-25", "fga:24~25"],
  ["24-25", "s=2024"],
  ["wins at home", "margin:1~ home"],
  ["close games", "noblowout"],
  // Clubs
  ["at boston", "away opp:BOS"],
  ["@ nuggets", "away opp:DEN"],
  ["vs min", "opp:MIN"],
  ["celtics or heat", "opp:BOS opp:MIA"],
  ["vs celtics and heat", "opp:BOS opp:MIA"],
  ["against los angeles", "which=LAC/LAL"],
  ["warriers", "opp:GSW"],
  // Teammates
  ["with brown", "with:jaylen-brown"],
  ["no white", "out:derrick-white"],
  ["white out", "out:derrick-white"],
  ["withuot white", "out:derrick-white"],
  ["without white and brown", "out:derrick-white out:jaylen-brown"],
  ["without white with brown", "out:derrick-white with:jaylen-brown"],
  ["w/o fox", "out:de-aaron-fox"],
  ["without kat", "out:karl-anthony-towns"],
  ["without williams", "which=jalen-williams/jaylin-williams"],
  ["without jalen williams", "out:jalen-williams"],
  ["white", "named=derrick-white"],
  // Nothing is guessed
  ["zzzz", "?zzzz"],
  ["away banana", "away ?banana"],
  ["tough", "?tough"],
  ["home or b2b", "home b2b ?or"],
  ["no pace", "?no pace"],
  ["high usage", "usg:~ ?high"],
  ["top 40 defense", "defRtg:~ ?top/40"],
  ["35+", "?35+"],
  ["", ""],
];

describe("parseQuery", () => {
  it.each(PHRASES)("%s", (query, expected) => {
    expect(read(query)).toBe(expected);
  });

  it("covers every saved club", () => {
    expect(Object.keys(CLUBS).sort()).toEqual(NBA_TEAMS.map((team) => team.abbr).sort());
    for (const team of NBA_TEAMS) expect(read(`vs ${team.nickname}`)).toBe(`opp:${team.abbr}`);
  });
});
