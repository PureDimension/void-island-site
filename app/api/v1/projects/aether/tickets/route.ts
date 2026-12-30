import { issueTicket } from "@/server/project/aether/tickets";

export const POST = (request: Request) => issueTicket(request, "temporary");
