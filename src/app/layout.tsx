import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MarkTrial | Track. Verify. Trust.",
    template: "%s | MarkTrial",
  },
  description:
    "A demonstration platform for academic assessment tracking and accountability.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
