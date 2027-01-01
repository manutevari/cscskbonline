import type { MetadataRoute } from "next";

const SITE_URL = "https://www.cscskb.online";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/about",
    "/contact",
    "/privacy",
    "/privacy-policy",
    "/disclaimer",
    "/terms",
    "/jobs-exams",
    "/tata-water",
    "/document-tools",
    "/services/aadhaar-update-shikohabad",
    "/services/pan-card-shikohabad",
    "/services/up-certificates-shikohabad",
    "/services/pm-kisan-ayushman-shikohabad",
    "/services/voter-id-shikohabad",
  ];

  return paths.map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority:
      path === "/" ? 1 :
      path.startsWith("/services/") ? 0.75 :
      ["/about", "/contact", "/privacy", "/disclaimer", "/terms"].includes(path) ? 0.6 : 0.7,
  }));
}
