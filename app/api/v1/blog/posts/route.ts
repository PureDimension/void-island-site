import { blogService } from "@/server/blog/service";
import { parsePostQuery } from "@/server/blog/postQuery";
import { respond } from "@/server/http/errors";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return respond(() => blogService.list(parsePostQuery(new URL(request.url).searchParams)));
}
