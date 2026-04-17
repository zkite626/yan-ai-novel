import { deleteBook, getBook } from "@/lib/server/book-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const book = await getBook(bookId);

  if (!book) {
    return Response.json({ error: "Book not found" }, { status: 404 });
  }

  return Response.json({ book });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const deleted = await deleteBook(bookId);
  if (!deleted) {
    return Response.json({ error: "Book not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
