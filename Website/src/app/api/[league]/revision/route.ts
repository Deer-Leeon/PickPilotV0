import { getNbaRevision } from "@/data/repository";
import { dataResponse } from "@/lib/dataResponse";

/** The newest published revision. An open page asks for this every few seconds, so everyone shares one answer for two of them. */
export async function GET(_request: Request, { params }: RouteContext<"/api/[league]/revision">) {
  await params;
  return dataResponse({ revision: await getNbaRevision() }, { shared: 2, browser: 0 });
}
