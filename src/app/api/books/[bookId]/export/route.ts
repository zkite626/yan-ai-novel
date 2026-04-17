import { z } from "zod";

import { exportBook } from "@/lib/server/services/export-service";
import { getStorageAdapter } from "@/lib/storage";

const exportSchema = z.object({
  format: z.enum(["txt", "md"]).default("txt"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = exportSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid export payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const result = await exportBook(bookId, parsed.data.format);
  return Response.json({ result }, { status: 201 });
}

const formatQuerySchema = z.object({
  format: z.enum(["txt", "md"]).default("md"),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const searchParams = new URL(request.url).searchParams;
  const parsed = formatQuerySchema.safeParse({
    format: searchParams.get("format") ?? "md",
  });

  if (!parsed.success) {
    return Response.json({ error: "Invalid export format", issues: parsed.error.flatten() }, { status: 400 });
  }

  const result = await exportBook(bookId, parsed.data.format);
  const storage = getStorageAdapter();
  const content = await storage.readText(result.path);

  if (!content) {
    return Response.json({ error: "Export file not found" }, { status: 404 });
  }

  const fileName = `${bookId}.${parsed.data.format}`;
  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
  });
}
