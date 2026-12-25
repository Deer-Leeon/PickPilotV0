import { describe, expect, it } from "vitest";
import { getCbbClubBoxes, getCbbPolls, getRealGames } from "@/data/repository";
import { collegeTeamBoxLines, collegeTeamResearch } from "@/lib/research/studio/collegeTeam";
import { clubNights, toScheduleNight } from "@/lib/research/team/teamLog";

async function collegeClub(teamId: string) {
  const games = await getRealGames("cbb");
  const team = games.flatMap((game) => [game.away.team, game.home.team]).find((club) => club.id === teamId) ?? null;
  if (!team) return null;
  const [club, polls] = await Promise.all([getCbbClubBoxes(team.id), getCbbPolls()]);
  const logs = club?.logs ?? null;
  const boxes = collegeTeamBoxLines(team, games, logs);
  const abbr = Object.fromEntries(games.flatMap((game) => [[game.away.team.id, game.away.team.abbr], [game.home.team.id, game.home.team.abbr]]));
  const nights = clubNights(team.id, games.map(toScheduleNight), boxes);
  return { team, nights, college: collegeTeamResearch({ team, schedule: games, logs, polls, nights, abbr }) };
}

describe("college Team load", () => {
  it("opens Michigan State from the college seed, with box figures", async () => {
    const data = await collegeClub("cbb-127");
    expect(data?.team.fullName).toBe("Michigan State Spartans");
    expect(data?.nights.some((night) => night.pts !== null)).toBe(true);
    expect(data?.college.figures.pts.value).not.toBeNull();
  });

  it("opens a college club with no saved box, and leaves the box columns blank", async () => {
    const data = await collegeClub("cbb-2010");
    expect(data?.team.fullName).toBe("Alabama A&M Bulldogs");
    expect(data?.nights.every((night) => night.pts === null && night.reb === null && night.ast === null)).toBe(true);
    expect(data?.college.figures.reb.value).toBeNull();
  });

  it("returns null for an unknown college club", async () => {
    expect(await collegeClub("cbb-missing")).toBeNull();
  });
});
