type SanityQueryResponse<T> = {
  result: T;
};

export type SanityPost = {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  categorySlug?: string;
  categoryTitle?: string;
  coverImageUrl?: string;
  bodyMarkdown?: string;
  reviewStatus?: "needs_review" | "approved" | "rejected";
  generatedBy?: string;
  generationId?: string;
  sourceUrls?: string[];
  _createdAt?: string;
  _updatedAt?: string;
};

export type SanityCategory = {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  order?: number;
  isActive?: boolean;
};

// Project ID and dataset are public Sanity identifiers. Keeping safe defaults
// lets the Vercel deployment read published posts even before env vars are set.
const projectId = process.env.SANITY_PROJECT_ID || "6q43sdo9";
const dataset = process.env.SANITY_DATASET || "production";
const apiVersion = (process.env.SANITY_API_VERSION || "2025-02-19").replace(/^v/, "");

export const sanityConfigured = Boolean(projectId);

function queryUrl(query: string, params: Record<string, unknown>) {
  if (!projectId) throw new Error("SANITY_PROJECT_ID is not configured");
  const url = new URL(`https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}`);
  url.searchParams.set("query", query);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(`$${key}`, JSON.stringify(value));
  }
  return url;
}

export async function sanityQuery<T>(query: string, params: Record<string, unknown> = {}) {
  const response = await fetch(queryUrl(query, params), {
    cache: "no-store",
    headers: process.env.SANITY_API_TOKEN
      ? { Authorization: `Bearer ${process.env.SANITY_API_TOKEN}` }
      : undefined,
  });
  if (!response.ok) {
    throw new Error(`Sanity query failed (${response.status})`);
  }
  return (await response.json() as SanityQueryResponse<T>).result;
}

// Only approved documents are returned to the public site. Drafts stay in Studio.
export function getApprovedSanityPosts(limit = 20, category?: string) {
  return sanityQuery<SanityPost[]>(
    `*[_type == "post" && reviewStatus == "approved" && !(_id in path("drafts.**")) && (!defined($category) || category->slug.current == $category || category == $category)] | order(_createdAt desc)[0...$limit]{_id,title,"slug":slug.current,excerpt,"categorySlug":coalesce(category->slug.current, category),"categoryTitle":coalesce(category->title, category),coverImageUrl,bodyMarkdown,reviewStatus,generatedBy,generationId,sourceUrls,_createdAt,_updatedAt}`,
    { limit, category: category || null },
  );
}

export function getApprovedSanityPost(slug: string) {
  const normalizedSlug = decodeURIComponent(slug);
  return sanityQuery<SanityPost | null>(
    `*[_type == "post" && reviewStatus == "approved" && slug.current == $slug && !(_id in path("drafts.**"))][0]{_id,title,"slug":slug.current,excerpt,"categorySlug":coalesce(category->slug.current, category),"categoryTitle":coalesce(category->title, category),coverImageUrl,bodyMarkdown,reviewStatus,generatedBy,generationId,sourceUrls,_createdAt,_updatedAt}`,
    { slug: normalizedSlug },
  );
}

export function getSanityCategories() {
  return sanityQuery<SanityCategory[]>(
    `*[_type == "category" && isActive != false && !(_id in path("drafts.**"))] | order(order asc, title asc){_id,title,"slug":slug.current,description,order,isActive}`,
  );
}
