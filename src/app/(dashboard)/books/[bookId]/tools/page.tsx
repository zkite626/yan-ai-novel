import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BookToolsPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;
  redirect(`/books/${bookId}/tools/creative`);
}