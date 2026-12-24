import { describe, expect, it } from "vitest";
import type { InjuryReportEntry, InjuryStatus, Team } from "@/data/types";
import type { MockupLastFiveClub } from "./mockupLastFive";
import type { MockupStandingClub } from "./mockupStandings";
import { heaviestInjury, matchupPreview, previewClub, previewHeadline, previewText, standOutParagraph } from "./preview";

function team(id: string, nickname: string): Team {
  return { id, leagueId: "nba", abbr: id.toUpperCase(), city: nickname, nickname, fullName: nickname, color: "#000000", logoKey: id, venue: null };
}

const hornets = team("cha", "Hornets");
const wizards = team("was", "Wizards");

function standing(club: Team, wins: number, losses: number): MockupStandingClub {
  return { team: club, conference: "East", conferenceRank: 9, record: { wins, losses }, home: null, road: null };
}

function lastFive(club: Team): MockupLastFiveClub {
  const game = (score: number, opponentScore: number): MockupLastFiveClub["games"][number] => ({
    id: `${club.id}-${score}`,
    date: "2026-12-10",
    opponentId: "mia",
    opponentAbbr: "MIA",
    opponentLogoKey: null,
    atHome: true,
    score,
    opponentScore,
    result: score > opponentScore ? "win" : "loss",
    spread: -2.5,
    mark: "hit" as const,
  });
  return { team: club, games: [game(110, 100), game(99, 104), game(101, 96)], record: { hits: 2, misses: 1 } };
}

function entry(playerName: string, status: InjuryStatus, minutes: number | null, extra: Partial<InjuryReportEntry> = {}): InjuryReportEntry {
  return {
    id: `inj-${playerName}`,
    teamId: "was",
    playerId: null,
    playerName,
    position: "G",
    status,
    injury: "Left Ankle Sprain",
    impactNote: null,
    headshotKey: null,
    minutes,
    points: minutes === null ? null : 20.1,
    averagesSeason: minutes === null ? null : 2026,
    withoutHim: null,
    ...extra,
  };
}

const bare = (club: Team) => previewClub(club, {});

describe("previewHeadline", () => {
  it("names the favourite and his chance", () => {
    expect(previewHeadline(bare(hornets), bare(wizards), { away: 38.2, home: 61.8 })).toBe("Wizards 61.8% to beat the Hornets");
    expect(previewHeadline(bare(hornets), bare(wizards), { away: 55, home: 45 })).toBe("Hornets 55.0% to beat the Wizards");
  });

  it("calls an even line even", () => {
    expect(previewHeadline(bare(hornets), bare(wizards), { away: 50, home: 50 })).toBe("Hornets and Wizards even at 50.0%");
  });

  it("falls back to the records, then the names, when no line was saved", () => {
    const away = previewClub(hornets, { standing: standing(hornets, 12, 14) });
    const home = previewClub(wizards, { standing: standing(wizards, 9, 17) });
    expect(previewHeadline(away, home, null)).toBe("Hornets (12-14) at Wizards (9-17)");
    expect(previewHeadline(bare(hornets), bare(wizards), null)).toBe("Hornets at Wizards");
  });

  it("puts neither club at home on a neutral site, and leaves a win chance alone", () => {
    const away = previewClub(hornets, { standing: standing(hornets, 12, 14) });
    expect(previewHeadline(away, bare(wizards), null, true)).toBe("Hornets (12-14) vs. Wizards");
    expect(previewHeadline(bare(hornets), bare(wizards), { away: 38.2, home: 61.8 }, true)).toBe("Wizards 61.8% to beat the Hornets");
  });
});

describe("heaviestInjury", () => {
  it("weighs minutes by status, so a player out outweighs a questionable one with more minutes", () => {
    const picked = heaviestInjury([entry("Q Player", "QUESTIONABLE", 34), entry("O Player", "OUT", 20)], 2026);
    expect(picked?.name).toBe("O Player");
    expect(picked?.status).toBe("out");
  });

  it("lets a questionable starter outweigh a player out with few minutes", () => {
    expect(heaviestInjury([entry("Q Player", "QUESTIONABLE", 34), entry("O Player", "OUT", 10)], 2026)?.name).toBe("Q Player");
  });

  it("breaks a tie by name and skips a player with no minute figure", () => {
    expect(heaviestInjury([entry("Zed", "OUT", 20), entry("Ann", "OUT", 20)], 2026)?.name).toBe("Ann");
    expect(heaviestInjury([entry("Unknown", "OUT", null)], 2026)).toBeNull();
    expect(heaviestInjury([], 2026)).toBeNull();
  });

  it("says when the averages come from last season, and quotes the leading scorer only when the split exists", () => {
    const older = heaviestInjury([entry("Old", "OUT", 31.2, { averagesSeason: 2025 })], 2026);
    expect(older?.averages).toBe("31.2 min · 20.1 pts · last season");
    expect(older?.without).toBeNull();
    const split = heaviestInjury(
      [entry("Trae Young", "OUT", 31.2, { withoutHim: { playerId: "ad", playerName: "Anthony Davis", together: 22.1, togetherGames: 14, without: 21.5, withoutGames: 6 } })],
      2026,
    );
    expect(split?.without).toBe("Davis 22.1 to 21.5 points, 6 games without");
  });
});

describe("previewText", () => {
  it("adds one sentence per club with a weighed absence, and none for an empty report", () => {
    const away = previewClub(hornets, { injuries: { entries: [], season: 2026 } });
    const home = previewClub(wizards, {
      injuries: {
        entries: [entry("Trae Young", "OUT", 31.2, { withoutHim: { playerId: "ad", playerName: "Anthony Davis", together: 22.1, togetherGames: 14, without: 21.5, withoutGames: 6 } })],
        season: 2026,
      },
    });
    const { sentences } = previewText({ away, home, win: null });
    expect(sentences).toEqual([
      "The Hornets visit the Wizards.",
      "Trae Young is out for the Wizards (31.2 min · 20.1 pts); Davis 22.1 to 21.5 points, 6 games without.",
    ]);
  });

  it("writes Stand Outs one short paragraph, with an absence named by status", () => {
    const away = previewClub(hornets, { injuries: { entries: [], season: 2026 } });
    const home = previewClub(wizards, {
      injuries: {
        entries: [entry("Trae Young", "OUT", 31.2, { withoutHim: { playerId: "ad", playerName: "Anthony Davis", together: 22.1, togetherGames: 14, without: 21.5, withoutGames: 6 } })],
        season: 2026,
      },
    });
    expect(standOutParagraph(previewText({ away, home, win: null }))).toBe(
      "Hornets at Wizards. The Hornets visit the Wizards. Trae Young is out for the Wizards.",
    );
  });

  it("says the clubs meet at a neutral site instead of one visiting the other", () => {
    const { headline, sentences } = previewText({ away: bare(hornets), home: bare(wizards), win: null, neutral: true });
    expect(headline).toBe("Hornets vs. Wizards");
    expect(sentences[0]).toBe("The Hornets and the Wizards meet at a neutral site.");
  });

  it("names a school without an article and with a singular verb", () => {
    const school = (club: Team) => previewClub(club, { school: true });
    const zags = team("gonz", "Gonzaga");
    const spartans = team("msu", "Michigan St");
    expect(previewText({ away: school(zags), home: school(spartans), win: null }).sentences[0]).toBe("Gonzaga visits Michigan St.");
    expect(previewText({ away: school(zags), home: school(spartans), win: null, neutral: true }).sentences[0]).toBe(
      "Gonzaga and Michigan St meet at a neutral site.",
    );
    expect(previewHeadline(school(zags), school(spartans), { away: 48.9, home: 51.1 })).toBe("Michigan St 51.1% to beat Gonzaga");
  });

  it("puts the AP rank in front of a ranked club", () => {
    const away = previewClub(hornets, { standing: { ...standing(hornets, 12, 14), rank: 14 }, school: true });
    const home = previewClub(wizards, { standing: { ...standing(wizards, 9, 17), rank: 1 }, school: true });
    expect(previewHeadline(away, home, null, true)).toBe("14 Hornets (12-14) vs. 1 Wizards (9-17)");
    expect(previewText({ away, home, win: null, neutral: true }).sentences[0]).toBe(
      "14 Hornets (12-14, 9th East) and 1 Wizards (9-17, 9th East) meet at a neutral site.",
    );
  });
});

describe("matchupPreview", () => {
  it("quotes the records, the last five, the rest and the win chance", () => {
    const text = matchupPreview({
      away: hornets,
      home: wizards,
      standings: { away: standing(hornets, 12, 14), home: standing(wizards, 9, 17) },
      lastFive: { away: lastFive(hornets), home: lastFive(wizards) },
      rest: { away: { team: hornets, restDays: 0, recent: 3, window: [] }, home: { team: wizards, restDays: 2, recent: 2, window: [] } },
      injuries: { away: [], home: [entry("Trae Young", "DOUBTFUL", 30)], season: 2026 },
      win: { away: 61.8, home: 38.2 },
    });
    expect(text.headline).toBe("Hornets 61.8% to beat the Wizards");
    expect(text.sentences[0]).toBe("The Hornets (12-14, 9th East) visit the Wizards (9-17, 9th East).");
    expect(text.sentences[1]).toBe(
      "In their last five, the Hornets won 2 of 3 and covered 2–1, and the Wizards won 2 of 3 and covered 2–1. The Hornets are on a back-to-back, and the Wizards have 2 days of rest.",
    );
    expect(text.sentences[2]).toBe("Trae Young is doubtful for the Wizards (30.0 min · 20.1 pts).");
  });

  it("leaves rest out for a club with no rest figure", () => {
    const text = matchupPreview({
      away: hornets,
      home: wizards,
      standings: { away: null, home: null },
      lastFive: { away: null, home: null },
      rest: { away: { team: hornets, restDays: null, recent: 0, window: [] }, home: null },
      injuries: null,
      win: null,
    });
    expect(text.sentences.join(" ")).not.toMatch(/rest|back-to-back/i);
  });

  it("leaves injuries out when the page does not show the report", () => {
    const text = matchupPreview({
      away: hornets,
      home: wizards,
      standings: { away: null, home: null },
      lastFive: { away: null, home: null },
      rest: null,
      injuries: null,
      win: null,
    });
    expect(text).toEqual({ headline: "Hornets at Wizards", sentences: ["The Hornets visit the Wizards."] });
  });

  it("names college clubs as schools, says Neutral from the flag, and never invents a win chance", () => {
    const duke = team("cbb-150", "Duke");
    const unc = team("cbb-153", "North Carolina");
    const text = matchupPreview({
      away: duke,
      home: unc,
      standings: {
        away: { team: duke, rank: 4, conference: "Atlantic Coast", conferenceRank: 2, record: { wins: 8, losses: 1 }, home: null, road: null },
        home: { team: unc, rank: 12, conference: "Atlantic Coast", conferenceRank: 5, record: { wins: 7, losses: 2 }, home: null, road: null },
      },
      lastFive: { away: null, home: null },
      rest: null,
      injuries: null,
      win: null,
      school: true,
      neutral: true,
    });
    expect(text.headline).toBe("4 Duke (8-1) vs. 12 North Carolina (7-2)");
    expect(text.sentences[0]).toBe("4 Duke (8-1, 2nd Atlantic Coast) and 12 North Carolina (7-2, 5th Atlantic Coast) meet at a neutral site.");
    expect(text.headline).not.toMatch(/%/);
    expect(text.sentences.join(" ")).not.toMatch(/%/);
  });
});
