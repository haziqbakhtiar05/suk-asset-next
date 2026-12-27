import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SPAB SUK Johor — Sistem Pemantauan & Penempatan Aset",
  description: "Sistem Pemantauan dan Penempatan Aset Alih Jabatan Setiausaha Kerajaan Johor",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ms" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
