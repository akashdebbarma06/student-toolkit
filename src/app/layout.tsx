import type { Metadata } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/providers/session-provider";

export const metadata: Metadata = {
  title: "Student Toolkit — Free Tools for Students",
  description:
    "Simple, free tools for students starting with an academic cover page maker and PDF exporter.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-800">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
