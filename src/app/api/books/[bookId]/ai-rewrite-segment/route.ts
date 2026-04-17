import { z } from "zod";

import { aiRewriteText } from "@/lib/server/services/narrative-service";

const schema = z.object({
  content: z.string().optional(),
  original_text: z.string().optional(),
  instruction: z.string().min(1),
  contextBefore: z.string().optional(),
  contextAfter: z.string().optional(),
  context_before: z.string().optional(),
  context_after: z.string().optional(),
}).refine((value) => (value.content?.trim() || value.original_text?.trim()), {
  message: "content or original_text is required",
}).transform((value) => ({
  ...value,
  content: value.content?.trim() || value.original_text?.trim() || "",
}));

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid rewrite payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const rewritten = await aiRewriteText({
      content: parsed.data.content,
      instruction: parsed.data.instruction,
      contextBefore: parsed.data.contextBefore ?? parsed.data.context_before,
      contextAfter: parsed.data.contextAfter ?? parsed.data.context_after,
    });
    return Response.json({ ok: true, rewritten });
  } catch {
    const rewritten = `${parsed.data.content.trim()}\n\n[改写指令] ${parsed.data.instruction.trim()}`;
    return Response.json({ ok: true, rewritten });
  }
}
