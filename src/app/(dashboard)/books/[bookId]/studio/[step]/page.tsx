import { notFound, redirect } from "next/navigation";

import { StudioWorkbench } from "@/components/studio/studio-workbench";

export const dynamic = "force-dynamic";

const MODULE_TO_STEP = {
  project: 1,
  characters: 2,
  world: 3,
  outline: 4,
  writing: 5,
  audit: 6,
} as const;

const LEGACY_STEP_TO_MODULE = {
  1: "project",
  2: "characters",
  3: "world",
  4: "outline",
  5: "writing",
  6: "audit",
  7: "audit",
} as const;

export default async function StudioStepPage({
  params,
}: {
  params: Promise<{ bookId: string; step: string }>;
}) {
  const { bookId, step } = await params;

  if (step === "publish") {
    redirect(`/books/${bookId}/studio/audit`);
  }

  const legacyNumber = Number(step);
  if (Number.isInteger(legacyNumber) && legacyNumber >= 1 && legacyNumber <= 7) {
    const moduleSlug = LEGACY_STEP_TO_MODULE[legacyNumber as keyof typeof LEGACY_STEP_TO_MODULE];
    redirect(`/books/${bookId}/studio/${moduleSlug}`);
  }

  const stepNumber = MODULE_TO_STEP[step as keyof typeof MODULE_TO_STEP];

  if (!stepNumber) {
    notFound();
  }

  return <StudioWorkbench bookId={bookId} step={stepNumber} />;
}
