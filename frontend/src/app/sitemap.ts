import type { MetadataRoute } from "next";

const SITE_URL = "https://www.cscskb.online";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/about",
    "/contact",
    "/privacy",
    "/disclaimer",
    "/jobs-exams",
    "/tata-water",
    "/document-tools",
  ];

  return paths.map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority: path === "/" ? 1 : path === "/about" || path === "/contact" || path === "/privacy" || path === "/disclaimer" ? 0.6 : 0.7,
  }));
}
