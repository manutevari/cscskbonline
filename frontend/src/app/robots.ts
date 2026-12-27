import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Keep crawlers able to read page-level noindex metadata. Restrict
        // only API and administrative endpoints that are not public content.
        disallow: ["/api/", "/admin/", "/dashboard/"],
      },
    ],
    sitemap: "https://www.cscskb.online/sitemap.xml",
    host: "https://www.cscskb.online",
  };
}
