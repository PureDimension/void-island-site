import { blogService } from "@/server/blog/service";
import { respond } from "@/server/http/errors";

export const dynamic = "force-dynamic";

export function GET(request) {
  return respond(() => blogService.sections());
}
