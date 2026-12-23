import { getSearchIndex } from "@/data/repository";
import { dataResponse } from "@/lib/dataResponse";

/** Every player the search can open, and who is trending each night. Loaded when the search is opened. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[league]/search">) {
  const { league } = await params;
  return dataResponse(await getSearchIndex(league), { shared: 300, browser: 300 });
}
