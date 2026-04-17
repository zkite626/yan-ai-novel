import { z } from "zod";

import { readJson, writeJson } from "@/lib/server/services/io";

interface CareerSystem {
  id: string;
  name: string;
  levels: string[];
  description?: string;
}

const payloadSchema = z.object({
  systems: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        levels: z.array(z.string().min(1)).min(1),
        description: z.string().optional(),
      }),
    )
    .min(1),
});

function careerPath(bookId: string): string {
  return `${bookId}/setup/careers.json`;
}

function defaults(): { systems: CareerSystem[] } {
  return {
    systems: [
      {
        id: "xiuxian",
        name: "修仙境界",
        levels: ["炼气", "筑基", "金丹", "元婴", "化神"],
        description: "经典修仙成长阶梯",
      },
    ],
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const data = await readJson<{ systems: CareerSystem[] }>(careerPath(bookId), defaults());
  return Response.json(data);
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = payloadSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid careers payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  await writeJson(careerPath(bookId), parsed.data);
  return Response.json(parsed.data);
}