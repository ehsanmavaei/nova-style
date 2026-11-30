import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/seo/app-url";

export default function robots(): MetadataRoute.Robots {
  const base = appBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/fa/", "/en/", "/fa", "/en"],
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/fa/cart",
          "/en/cart",
          "/fa/checkout",
          "/en/checkout",
          "/fa/account",
          "/en/account",
          "/fa/login",
          "/en/login",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}