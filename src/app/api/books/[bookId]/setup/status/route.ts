import { getSetup } from "@/lib/server/services/studio-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const types = ["characters", "world", "events"] as const;

  const status: Record<string, boolean> = {};
  for (const type of types) {
    const data = await getSetup(bookId, type);
    status[type] = JSON.stringify(data) !== JSON.stringify(type === "world" ? { world: {} } : { [type]: [] });
  }

  return Response.json({ status });
}
