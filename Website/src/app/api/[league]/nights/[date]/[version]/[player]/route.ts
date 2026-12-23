import { getPlayerFiles } from "@/data/repository";
import { dataResponse, FOREVER } from "@/lib/dataResponse";

/** One player's research on that night, and the player across from him. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[league]/nights/[date]/[version]/[player]">) {
  const { league, date, version, player } = await params;
  return dataResponse(await getPlayerFiles(league, date, version, player).catch(() => null), version === "saved" ? null : FOREVER);
}
