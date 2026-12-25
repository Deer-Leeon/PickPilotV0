import { getLiveMatchup } from "@/data/repository";
import { dataResponse } from "@/lib/dataResponse";

/** The night's live scores and the opened NBA game's tape. An open live Matchup asks for this every few seconds. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  const game = url.searchParams.get("game");
  if (!date || !game) return dataResponse(null, null);
  return dataResponse(await getLiveMatchup(date, game), null);
}
