import { getTimeline, rebuildTimeline } from "@/lib/server/services/timeline-service";

export async function GET(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const url = new URL(request.url);
  const rebuild = url.searchParams.get("rebuild") === "1";

  const events = rebuild ? await rebuildTimeline(bookId) : await getTimeline(bookId);
  return Response.json({ events });
}
