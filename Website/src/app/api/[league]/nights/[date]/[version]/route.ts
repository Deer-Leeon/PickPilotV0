import { getNightBoard } from "@/data/repository";
import { dataResponse, FOREVER } from "@/lib/dataResponse";

/** One night's Players board, before that night is opened. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[league]/nights/[date]/[version]">) {
  const { league, date, version } = await params;
  return dataResponse(await getNightBoard(league, date, version).catch(() => null), version === "saved" ? null : FOREVER);
}
