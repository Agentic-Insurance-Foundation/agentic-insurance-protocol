import type { MetadataRoute } from "next";
import { CONTEXT_HREF, JOIN_HREF, SITE_URL, SUBMIT_HREF } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", CONTEXT_HREF, JOIN_HREF, SUBMIT_HREF].map((href) => ({ url: `${SITE_URL}${href}` }));
}
