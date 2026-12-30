import { respond } from "@/server/http/errors";
import { getManual } from "@/server/project/aether/manuals";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: { params: Promise<{ manual: string }> }) {
  return respond(async () => getManual((await params).manual));
}
