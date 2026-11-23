import { blogService } from "@/server/blog/service";
import { parsePostQuery } from "@/server/http/validation";
import { respond } from "@/server/http/errors";

export const dynamic = "force-dynamic";

export function GET(request) {
  return respond(() => blogService.list(parsePostQuery(new URL(request.url).searchParams)));
}
