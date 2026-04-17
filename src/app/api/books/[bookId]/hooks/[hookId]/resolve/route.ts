import { resolveHook } from "@/lib/server/services/narrative-service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ bookId: string; hookId: string }> },
) {
  const { bookId, hookId } = await context.params;
  const hook = await resolveHook(bookId, hookId);
  if (!hook) {
    return Response.json({ error: "Hook not found" }, { status: 404 });
  }
  return Response.json({ hook });
}
