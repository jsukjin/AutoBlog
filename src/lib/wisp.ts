import { config } from "@/config";
import {
  buildWispClient,
  GetPostsResult,
  GetPostResult,
  GetRelatedPostsResult,
  GetTagsResult,
} from "@wisp-cms/client";

const remoteWisp = buildWispClient({
  blogId: config.blogId,
});

const WISP_API_BASE = "https://www.wisp.blog/api/v1";

async function getFresh<T>(path: string): Promise<T> {
  const response = await fetch(`${WISP_API_BASE}/${config.blogId}${path}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Wisp API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const wisp = {
  async getPosts(options: { limit?: number | "all"; page?: number; query?: string; tags?: string[] } = {}) {
    if (!config.blogId) {
      return { posts: [], pagination: { page: 1, limit: options.limit || 6, totalPages: 1, nextPage: null, prevPage: null } };
    }
    const params = new URLSearchParams();
    if (options.page) params.set("page", String(options.page));
    if (options.limit) params.set("limit", String(options.limit));
    if (options.query) params.set("query", options.query);
    options.tags?.forEach((tag) => params.append("tag", tag));
    return getFresh<GetPostsResult>(`/posts?${params.toString()}`);
  },
  async getPost(slug: string) {
    if (!config.blogId) return { post: null };
    return getFresh<GetPostResult>(`/posts/${encodeURIComponent(slug)}`);
  },
  async getRelatedPosts({ slug, limit = 4 }: { slug: string; limit?: number }) {
    if (!config.blogId) return { posts: [] };
    return getFresh<GetRelatedPostsResult>(`/posts/${encodeURIComponent(slug)}/related?limit=${limit}`);
  },
  async getTags() {
    if (!config.blogId) return { tags: [] };
    return getFresh<GetTagsResult>(`/tags`);
  },
  async getComments(input: any) {
    return remoteWisp.getComments(input);
  },
  async createComment(input: any) {
    return remoteWisp.createComment(input);
  },
};

export type { GetPostsResult, GetPostResult };
