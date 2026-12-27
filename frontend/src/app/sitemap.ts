import type { MetadataRoute } from "next";

const SITE_URL = "https://www.cscskb.online";

// Keep this list limited to canonical, public pages that provide information
// about the service or the operator. Utility/admin/preview pages are omitted.
const publicPages = [
  { path: "/", priority: 1, changeFrequency: "daily" as const },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/contact", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/privacy", priority: 0.4, changeFrequency: "yearly" as const },
  { path: "/disclaimer", priority: 0.4, changeFrequency: "yearly" as const },
  { path: "/jobs-exams", priority: 0.7, changeFrequency: "daily" as const },
  { path: "/tata-water", priority: 0.7, changeFrequency: "monthly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.map(({ path, priority, changeFrequency }) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency,
    priority,
  }));
}
