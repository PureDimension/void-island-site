import { handleRead } from "@/server/project/lepid-eye/readHttp";

export function GET(request: Request) {
  return handleRead(request, "statistics");
}
