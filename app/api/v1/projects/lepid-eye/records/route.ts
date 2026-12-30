import { handleRecordRequest } from "@/server/project/lepid-eye/writeHttp";

export function POST(request: Request) {
  return handleRecordRequest(request);
}
