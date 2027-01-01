import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Personal Data Request | CSCSKB Online",
  description: "Submit a privacy access, correction, or deletion request to CSCSKB Online.",
  robots: { index: false, follow: false },
};

export default function PersonalDataRequestLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
