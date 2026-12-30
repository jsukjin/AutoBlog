import {GetPostsResult, GetPostResult, GetRelatedPostsResult, GetTagsResult} from "@wisp-cms/client";
import {getContentCategories, getPublishedPost, getPublishedPosts, renderMarkdown} from "@/lib/content";
import type {ContentPost} from "@/lib/content";

async function toPost(post: ContentPost): Promise<GetPostsResult["posts"][number]> {
  const publishedAt = new Date(post.publishedAt);
  return {id: post.id, createdAt: publishedAt, teamId: "content-git", description: post.excerpt || "", title: post.title,
    content: post.bodyMarkdown ? String(await renderMarkdown(post.bodyMarkdown)) : "", slug: post.slug,
    image: post.coverImageUrl || null, authorId: "content-repo-author", updatedAt: publishedAt, publishedAt,
    tags: [{id: post.categorySlug, name: post.categoryTitle}], author: {id: "content-repo-author", name: "Kurt", image: "/logo.png"}} as GetPostsResult["posts"][number];
}
export const wisp = {
  async getPosts(options: {limit?: number | "all"; page?: number; query?: string; tags?: string[]} = {}) {
    const category = options.tags?.[0];
    const all = await getPublishedPosts(100, category);
    const filtered = options.query ? all.filter((post) => `${post.title} ${post.excerpt || ""}`.toLowerCase().includes(options.query!.toLowerCase())) : all;
    const limit = options.limit === "all" ? Math.max(filtered.length, 1) : Number(options.limit || 6);
    const page = options.page || 1;
    const posts = await Promise.all(filtered.slice((page - 1) * limit, page * limit).map(toPost));
    return {posts, pagination: {page, limit, totalPages: Math.max(1, Math.ceil(filtered.length / limit)), nextPage: page * limit < filtered.length ? page + 1 : null, prevPage: page > 1 ? page - 1 : null}} as GetPostsResult;
  },
  async getPost(slug: string) { const post = await getPublishedPost(slug); return {post: post ? await toPost(post) : null} as GetPostResult; },
  async getRelatedPosts({slug, limit = 4}: {slug: string; limit?: number}) {
    const related = await Promise.all((await getPublishedPosts(100)).filter((post) => post.slug !== slug).slice(0, limit).map(async (post) => ({...await toPost(post), distance: 0})));
    return {posts: related} as GetRelatedPostsResult;
  },
  async getTags() {
    const categories = await getContentCategories();
    return {tags: categories.map((item) => ({id: item.slug, name: item.title})), pagination: {page: 1, limit: categories.length, totalPages: 1, totalTags: categories.length, nextPage: null, prevPage: null}} as GetTagsResult;
  },
  async getCategories() { return getContentCategories(); },
  async getComments(_input?: unknown) { return {config: {enabled: false, allowUrls: false, allowNested: false, signUpMessage: null}, comments: [], pagination: {page: 1, limit: 0, totalPages: 0, totalComments: 0}}; },
  async createComment(_input?: unknown) { return {success: false, message: "Comments are disabled for Git-managed content."}; },
};
export type {GetPostsResult, GetPostResult};
