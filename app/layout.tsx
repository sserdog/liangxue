import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "两学通｜高等教育学与心理学刷题",
  description: "两学通：980题逐题解析、错题复习与学习报告。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
