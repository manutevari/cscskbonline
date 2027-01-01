import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Smart Print & PDF Document Tools | CSCSKB Online",
  description: "Use CSCSKB Online's browser-based document utility for print preparation and PDF tasks.",
  robots: { index: false, follow: false },
};

export default function DocumentToolsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
