import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari, Outfit } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import GlobalAssistants from "@/components/GlobalAssistants";
import DocumentToolsShortcut from "@/components/DocumentToolsShortcut";
import NewYearSplash from "@/components/NewYearSplash";
import NewYearMarquee from "@/components/NewYearMarquee";
import NewYearSideFireworks from "@/components/NewYearSideFireworks";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export const metadata: Metadata = {
  metadataBase: new URL("https://www.cscskb.online"),
  title: "Ankit Tiwari CSC Center Shikohabad | AI शिक्षा और सरकारी सेवाएं",
  description:
    "cscskb.online पर AI आधारित शिक्षा, स्मार्ट डॉक्यूमेंट टूल्स और आधार, पैन कार्ड, प्रमाण पत्र, आयुष्मान कार्ड व PM-KISAN जैसी सरकारी सेवाओं की सरल हिंदी जानकारी और मार्गदर्शन प्राप्त करें।",
  keywords: [
    "Ankit Tiwari CSC Center Shikohabad",
    "CSC Center Shikohabad",
    "AI Knowledge Assistant",
    "सरकारी सेवाएं शिकोहाबाद",
    "Aadhaar PAN Ayushman PM-KISAN",
    "Smart PDF Document Tools",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "hi_IN",
    url: "https://www.cscskb.online/",
    siteName: "Ankit Tiwari CSC Center Shikohabad",
    title: "Ankit Tiwari CSC Center Shikohabad | AI शिक्षा और सरकारी सेवाएं",
    description:
      "AI शिक्षा, स्मार्ट डॉक्यूमेंट टूल्स और सरकारी सेवाओं की सरल हिंदी जानकारी व मार्गदर्शन।",
  },
  twitter: {
    card: "summary",
    title: "Ankit Tiwari CSC Center Shikohabad | AI शिक्षा और सरकारी सेवाएं",
    description:
      "AI शिक्षा, स्मार्ट डॉक्यूमेंट टूल्स और सरकारी सेवाओं की सरल हिंदी जानकारी व मार्गदर्शन।",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi" className={`${outfit.variable} ${devanagari.variable}`}>
      <head>
        <meta name="google-adsense-account" content="ca-pub-9259849546872526" />
      </head>
      <body>
        <NewYearSplash />
        <NewYearSideFireworks />
        <NewYearMarquee />
        <Script
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9259849546872526"
          strategy="afterInteractive"
          crossOrigin="anonymous"
        />
        {process.env.NEXT_PUBLIC_GA_ID ? (
          <>
            <Script
              src={"https://www.googletagmanager.com/gtag/js?id=" + process.env.NEXT_PUBLIC_GA_ID}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){window.dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}');`}
            </Script>
          </>
        ) : null}
        {children}
        <GlobalAssistants />
        <DocumentToolsShortcut />
      </body>
    </html>
  );
}
