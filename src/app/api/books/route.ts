import { z } from "zod";

import { createBook, listBooks } from "@/lib/server/book-service";

const createBookSchema = z.object({
  title: z.string().min(1),
  genre: z.string().min(1),
  theme: z.string().max(200).optional(),
  narrativePerspective: z.string().max(120).optional(),
  targetChapters: z.number().int().positive().max(2000),
  targetWords: z.number().int().positive().max(50000000).optional(),
  targetWordsPerChapter: z.number().int().positive().max(100000).optional(),
  synopsis: z.string().max(8000).optional(),
});

export async function GET() {
  const books = await listBooks();
  return Response.json({ books });
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = createBookSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid payload",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const book = await createBook(parsed.data);
  return Response.json({ book }, { status: 201 });
}
