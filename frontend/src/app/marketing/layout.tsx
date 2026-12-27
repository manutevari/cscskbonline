import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Marketing Admin | CSCSKB Online",
  robots: { index: false, follow: false },
};

export default function MarketingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
