import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Free Passport Photo Sheet Maker & Browser PDF Editor | CSCSKB Online",
  description:
    "Create passport and ID photo sheets, collages, and edit PDF, PNG, or JPG files in your browser. Set A4/A3 sizes and custom margins. Hindi and English support.",
  alternates: { canonical: "/document-tools" },
  openGraph: {
    title: "Free Passport Photo Sheet Maker & Browser PDF Editor | CSCSKB Online",
    description:
      "Make passport-size and ID photo sheets, collages, and browser-based document edits with export options.",
    url: "https://www.cscskb.online/document-tools",
    siteName: "CSCSKB Online",
    type: "website",
  },
};

export default function DocumentToolsLayout({ children }: { children: ReactNode }) {
  return children;
}
