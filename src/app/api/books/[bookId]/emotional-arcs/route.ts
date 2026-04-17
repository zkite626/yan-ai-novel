import { getEmotionalArcs } from "@/lib/server/services/narrative-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const emotionalArcs = await getEmotionalArcs(bookId);
  return Response.json({ emotionalArcs });
}
