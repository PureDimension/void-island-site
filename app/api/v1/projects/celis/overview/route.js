import { getOverview } from "@/server/project/celis/service";
import { respond } from "@/server/http/errors";

export const dynamic = "force-dynamic";

export function GET() {
  return respond(() => getOverview());
}
