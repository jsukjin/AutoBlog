import { config } from "@/config";
import {
  buildWispClient,
  GetPostsResult,
  GetPostResult,
} from "@wisp-cms/client";
import { localPosts } from "@/data/localPosts";

const remoteWisp = buildWispClient({
  blogId: config.blogId,
});

const localTags = localPosts.flatMap((post) => post.tags);

// Keep the Wisp CMS connection while providing local test posts until a Wisp blog ID is configured.
export const wisp = {
  async getPosts(options: { limit?: number | "all"; page?: number; query?: string; tags?: string[] } = {}) {
    let remote: any = { posts: [], pagination: { page: 1, limit: options.limit || 6, totalPages: 1, nextPage: null, prevPage: null } };
    try {
      remote = await remoteWisp.getPosts(options as any);
    } catch {
      // The local test posts keep the site usable before Wisp credentials are configured.
    }
    const query = options.query?.toLowerCase();
    const local = localPosts.filter((post) =>
      (!options.tags || options.tags.some((tag) => post.tags.some((item) => item.name === tag))) &&
      (!query || `${post.title} ${post.description} ${post.tags.map((tag) => tag.name).join(" ")}`.toLowerCase().includes(query))
    );
    const posts = [...local, ...(remote.posts || [])];
    const limit = options.limit === "all" ? posts.length : Number(options.limit || 6);
    const page = Number(options.page || 1);
    const start = (page - 1) * limit;
    const pagePosts = posts.slice(start, start + limit);
    return {
      posts: pagePosts,
      pagination: {
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(posts.length / limit)),
        nextPage: start + limit < posts.length ? page + 1 : null,
        prevPage: page > 1 ? page - 1 : null,
      },
    };
  },
  async getPost(slug: string) {
    const local = localPosts.find((post) => post.slug === slug);
    if (local) return { post: local };
    return remoteWisp.getPost(slug);
  },
  async getRelatedPosts({ slug, limit = 4 }: { slug: string; limit?: number }) {
    const local = localPosts.filter((post) => post.slug !== slug).slice(0, limit);
    try {
      const remote = await remoteWisp.getRelatedPosts({ slug, limit });
      return { posts: [...local, ...(remote.posts || [])].slice(0, limit) };
    } catch {
      return { posts: local };
    }
  },
  async getTags() {
    try {
      const remote = await remoteWisp.getTags();
      const tags = [...localTags, ...(remote.tags || [])];
      return { tags: tags.filter((tag, index) => tags.findIndex((item) => item.name === tag.name) === index) };
    } catch {
      return { tags: localTags };
    }
  },
  async getComments(input: any) {
    return remoteWisp.getComments(input);
  },
  async createComment(input: any) {
    return remoteWisp.createComment(input);
  },
};

export type { GetPostsResult, GetPostResult };
