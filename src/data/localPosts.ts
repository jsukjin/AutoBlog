import { post as wispPost } from "@/content/wisp/01-wisp-blog-template-test/post";
import { post as automationPost } from "@/content/automation/02-blog-automation-workflow-test/post";
import { post as r2Post } from "@/content/cloudflare/03-cloudflare-r2-image-test/post";

const author = { id: "kurt-author", name: "Kurt", image: "/logo.png" };

function buildPost(input: typeof wispPost) {
  const date = new Date(input.publishedAt);
  return {
    ...input,
    id: `local-${input.slug}`,
    distance: 0,
    teamId: "local",
    authorId: author.id,
    author,
    tags: input.tags.map((name) => ({ id: `tag-${name}`, name })),
    createdAt: date,
    updatedAt: date,
    publishedAt: date,
  };
}

export const localPosts = [buildPost(wispPost), buildPost(automationPost), buildPost(r2Post)];
