import { getRelationships } from "@/lib/server/services/narrative-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const relationships = await getRelationships(bookId);
  return Response.json({ relationships });
}
