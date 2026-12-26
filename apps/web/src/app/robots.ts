import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://lifeos-ebon-delta.vercel.app"
  ).replace(/\/$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/features", "/universe", "/privacy", "/terms"],
        disallow: [
          "/app",
          "/tasks",
          "/goals",
          "/habits",
          "/journal",
          "/finance",
          "/business",
          "/workspaces",
          "/second-brain",
          "/documents",
          "/analytics",
          "/future-simulator",
          "/backups",
          "/settings",
          "/security",
          "/hobbies",
          "/profiles",
          "/api",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
