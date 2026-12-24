import { getStudioPulse } from "@/data/repository";
import { dataResponse } from "@/lib/dataResponse";

/** The newest published revision and when its prices were last confirmed. An open page asks for this every few seconds, so everyone shares one answer for two of them. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[league]/revision">) {
  const { league } = await params;
  return dataResponse(await getStudioPulse(league), { shared: 2, browser: 0 });
}
