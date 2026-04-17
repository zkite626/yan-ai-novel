import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yan-ai-novel",
  description: "AI 辅助长篇小说创作平台",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased" data-theme="system" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
