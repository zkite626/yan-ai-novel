import { BookFeatureSection } from "@/components/books/book-feature-section";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BookToolsSectionPage({
  params,
}: {
  params: Promise<{ bookId: string; section: string }>;
}) {
  const { bookId, section } = await params;
  if (section === "ops") {
    redirect(`/books/import?bookId=${encodeURIComponent(bookId)}`);
  }
  return <BookFeatureSection bookId={bookId} section={section} />;
}
