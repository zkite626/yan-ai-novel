import { getThreadStatus } from "@/lib/server/services/narrative-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const status = await getThreadStatus(bookId);
  return Response.json({ status });
}
