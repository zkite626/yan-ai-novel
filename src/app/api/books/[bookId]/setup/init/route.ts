import { saveSetup } from "@/lib/server/services/studio-service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  await saveSetup(bookId, "characters", { characters: [] });
  await saveSetup(bookId, "world", { world: {} });
  await saveSetup(bookId, "events", { events: [] });
  return Response.json({ ok: true });
}
