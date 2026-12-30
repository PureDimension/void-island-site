import { blogService } from "@/server/blog/service";
import { respond } from "@/server/http/errors";

export const dynamic = "force-dynamic";

export function GET() {
  return respond(() => blogService.sections());
}
