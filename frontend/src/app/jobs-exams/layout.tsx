import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jobs & Exams Dashboard | CSCSKB Online",
  description: "A recruitment and examination reference dashboard. Always confirm dates, eligibility, fees, and vacancies from linked official notifications.",
  robots: { index: false, follow: true },
};

export default function JobsExamsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
