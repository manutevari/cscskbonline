import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Courses Catalog Preview | CSCSKB Online",
  description: "Preview course categories and check official providers for current availability, fees, and eligibility.",
  robots: { index: false, follow: false },
};

export default function CoursesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
