import { posts } from "@/lib/content";
import { buildSearchIndex } from "@/lib/search";

// Built once, with the site. The browser search reads this file; nothing here
// runs per request.
export const dynamic = "force-static";

export function GET() {
  return Response.json(buildSearchIndex(posts));
}