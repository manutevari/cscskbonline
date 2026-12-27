import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jobs & Exams Assistant Preview | CSCSKB Online",
  description: "A demonstration preview of document checklists and recruitment assistance features.",
  robots: { index: false, follow: false },
};

export default function JobsPreviewLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
