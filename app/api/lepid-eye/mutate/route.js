import { handleRecordRequest } from "@/server/lepidEye/http";

export function POST(request) {
  return handleRecordRequest(request, "mutate");
}
