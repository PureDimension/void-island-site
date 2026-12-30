import { blogService } from "@/server/blog/service";
import { respond } from "@/server/http/errors";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: { params: Promise<{ section: string; slug: string }> }) {
  return respond(async () => {
    const { section, slug } = await params;
    return blogService.detail(section, slug);
  });
}
