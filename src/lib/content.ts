import {readFile, readdir} from "node:fs/promises";
import {join} from "node:path";
import {marked} from "marked";

export type ContentPost = {id: string; title: string; slug: string; excerpt?: string; categorySlug: string; categoryTitle: string; categoryDescription?: string; coverImageUrl?: string; bodyMarkdown: string; publishedAt: string};
export type ContentCategory = {id: string; title: string; slug: string; description?: string};
const postsDirectory = join(process.cwd(), ".content-repo", "posts");

function parseFrontmatter(source: string) {
  const match = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/);
  if (!match) throw new Error("MDX post is missing YAML frontmatter");
  const metadata: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([A-Za-z][A-Za-z0-9_]*):\s*(.*)$/);
    if (field) metadata[field[1]] = field[2].replace(/^['"]|['"]$/g, "").trim();
  }
  return {metadata, body: match[2]};
}

async function readPosts(): Promise<ContentPost[]> {
  let files: string[];
  try { files = await readdir(postsDirectory, {recursive: true}) as string[]; } catch { return []; }
  const posts: Array<ContentPost | null> = await Promise.all(files.filter((file) => file.endsWith(".mdx")).map(async (file): Promise<ContentPost | null> => {
    const {metadata, body} = parseFrontmatter(await readFile(join(postsDirectory, file), "utf8"));
    if (metadata.status !== "published") return null;
    if (!metadata.title || !metadata.slug || !metadata.category) throw new Error(`Published MDX post is missing fields: ${file}`);
    return {id: file, title: metadata.title, slug: metadata.slug, excerpt: metadata.excerpt,
      categorySlug: metadata.category, categoryTitle: metadata.categoryTitle || metadata.category, categoryDescription: metadata.categoryDescription,
      coverImageUrl: metadata.image, bodyMarkdown: body, publishedAt: metadata.publishedAt || new Date(0).toISOString()};
  }));
  return posts.filter((post): post is ContentPost => post !== null).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
export async function getPublishedPosts(limit = 100, category?: string) { return (await readPosts()).filter((post) => !category || post.categorySlug === category).slice(0, limit); }
export async function getPublishedPost(slug: string) { const normalized = decodeURIComponent(slug).normalize("NFC"); return (await readPosts()).find((post) => post.slug.normalize("NFC") === normalized) || null; }
export async function getContentCategories(): Promise<ContentCategory[]> {
  const categories = new Map<string, ContentCategory>();
  for (const post of await readPosts()) if (!categories.has(post.categorySlug)) categories.set(post.categorySlug, {id: post.categorySlug, title: post.categoryTitle, slug: post.categorySlug, description: post.categoryDescription});
  return [...categories.values()].sort((a, b) => a.title.localeCompare(b.title));
}
export async function renderMarkdown(markdown: string) { return marked.parse(markdown); }
