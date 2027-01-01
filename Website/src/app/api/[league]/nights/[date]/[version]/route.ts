import { getNightBoard } from "@/data/repository";
import { dataResponse, FOREVER } from "@/lib/dataResponse";
import { lacksUnderPrice } from "@/lib/research/broadcast/boardRowPack";

/** One night's Players board, before that night is opened. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[league]/nights/[date]/[version]">) {
  const { league, date, version } = await params;
  const board = await getNightBoard(league, date, version).catch(() => null);
  // A board still waiting for some of its prices is asked for again.
  const whole = version !== "saved" && !board?.rows.some(lacksUnderPrice);
  return dataResponse(board, whole ? FOREVER : null);
}
