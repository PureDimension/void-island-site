import { proxySession } from "@/server/identity/session";

async function session(request: Request, { params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  if (project !== "aether" && project !== "lepidEye") return new Response(null, { status: 404 });
  return proxySession(request, project);
}

export { session as GET, session as POST, session as DELETE };
