import { getCausalChain } from "@/lib/server/services/narrative-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const causalChain = await getCausalChain(bookId);
  return Response.json({ causalChain });
}
