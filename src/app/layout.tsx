import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI HERITAGE – Học cùng di sản",
  description: "Nền tảng hỗ trợ học sinh tìm hiểu di sản và giáo viên tổ chức hoạt động học tập.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
