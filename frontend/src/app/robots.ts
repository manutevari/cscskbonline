import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/dashboard/",
          "/marketing/",
          "/privacy/data-deletion",
          "/document-tools/",
          "/jobs-preview/",
        ],
      },
    ],
    sitemap: "https://www.cscskb.online/sitemap.xml",
    host: "https://www.cscskb.online",
  };
}
