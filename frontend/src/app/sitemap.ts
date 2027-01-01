import type { MetadataRoute } from "next";

const SITE_URL = "https://www.cscskb.online";

// Index only established public pages. Dashboard, preview, tool, and form
// routes are intentionally omitted while they remain thin or utility-focused.
const publicPages = [
  { path: "/", priority: 1, changeFrequency: "daily" as const },
  { path: "/about", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/contact", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/privacy", priority: 0.4, changeFrequency: "yearly" as const },
  { path: "/disclaimer", priority: 0.4, changeFrequency: "yearly" as const },
  { path: "/tata-water", priority: 0.7, changeFrequency: "monthly" as const },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.map(({ path, priority, changeFrequency }) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency,
    priority,
  }));
}
