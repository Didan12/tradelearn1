import type { MetadataRoute } from "next";
import { ARTICLES } from "@/content/articles";
import { LESSONS } from "@/content/course";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL || "http://localhost:3000";
  return ["", "/learn", "/markets", "/videos", "/books", "/traders", "/analysis", "/community", "/about", "/guidelines", "/risk", "/privacy", ...LESSONS.map((l) => `/learn/${l.slug}`), ...ARTICLES.map((a) => `/markets/${a.slug}`)].map((p) => ({ url: base + p }));
}
