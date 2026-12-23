import {
  GetPostsResult,
  GetPostResult,
  GetRelatedPostsResult,
  GetTagsResult,
} from "@wisp-cms/client";
import { marked } from "marked";
import {
  getApprovedSanityPost,
  getApprovedSanityPosts,
  getSanityCategories,
  type SanityPost,
} from "@/lib/sanity";

// Compatibility adapter: existing components keep their shape while Sanity
// becomes the only content source for the public blog.
function toPost(post: SanityPost): GetPostsResult["posts"][number] {
  const createdAt = new Date(post._createdAt || Date.now());
  const updatedAt = new Date(post._updatedAt || post._createdAt || Date.now());
  return {
    id: post._id,
    createdAt,
    teamId: "sanity",
    description: post.excerpt || "",
    title: post.title,
    // Sanity stores the editorial body as Markdown. The existing template
    // renders HTML, so convert it at the server boundary before rendering.
    content: post.bodyMarkdown ? marked.parse(post.bodyMarkdown) : "",
    slug: post.slug,
    image: post.coverImageUrl || null,
    authorId: "sanity-author",
    updatedAt,
    publishedAt: createdAt,
    tags: post.categorySlug ? [{ id: post.categorySlug, name: post.categorySlug }] : [],
    author: { id: "sanity-author", name: "Kurt", image: "/logo.png" },
  } as GetPostsResult["posts"][number];
}

export const wisp = {
  async getPosts(options: { limit?: number | "all"; page?: number; query?: string; tags?: string[] } = {}) {
    const category = options.tags?.[0];
    const all = await getApprovedSanityPosts(100, category);
    const filtered = options.query
      ? all.filter((post) => `${post.title} ${post.excerpt || ""}`.toLowerCase().includes(options.query!.toLowerCase()))
      : all;
    const limit = options.limit === "all" ? Math.max(filtered.length, 1) : Number(options.limit || 6);
    const page = options.page || 1;
    const posts = filtered.slice((page - 1) * limit, page * limit).map(toPost);
    return {
      posts,
      pagination: {
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
        nextPage: page * limit < filtered.length ? page + 1 : null,
        prevPage: page > 1 ? page - 1 : null,
      },
    } as GetPostsResult;
  },
  async getPost(slug: string) {
    const post = await getApprovedSanityPost(slug);
    return { post: post ? toPost(post) : null } as GetPostResult;
  },
  async getRelatedPosts({ slug, limit = 4 }: { slug: string; limit?: number }) {
    const posts = (await getApprovedSanityPosts(100))
      .filter((post) => post.slug !== slug)
      .slice(0, limit)
      .map((post) => ({ ...toPost(post), distance: 0 }));
    return { posts } as GetRelatedPostsResult;
  },
  async getTags() {
    const categories = await getSanityCategories();
    return {
      tags: categories.map((item) => ({ id: item.slug, name: item.slug })),
      pagination: { page: 1, limit: categories.length, totalPages: 1, totalTags: categories.length, nextPage: null, prevPage: null },
    } as GetTagsResult;
  },
  async getCategories() {
    return getSanityCategories();
  },
  async getComments(_input?: unknown) {
    return {
      config: { enabled: false, allowUrls: false, allowNested: false, signUpMessage: null },
      comments: [],
      pagination: { page: 1, limit: 0, totalPages: 0, totalComments: 0 },
    };
  },
  async createComment(_input?: unknown) {
    return { success: false, message: "Comments are disabled while Sanity is the content source." };
  },
};

export type { GetPostsResult, GetPostResult };
